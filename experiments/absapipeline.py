import os
import re
import json
import requests
import math
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.decomposition import NMF
from gensim.corpora.dictionary import Dictionary
from gensim.models.coherencemodel import CoherenceModel
import multiprocessing

from database import YelpDatabase

# --- PATH SETUP ---
BASE_DIR = os.path.dirname(os.path.abspath(__file__))

# --- CONFIGURATION (MODO ULTRA RÁPIDO) ---
top_categories = [
    "RESTAURANTS", "FOOD", "SHOPPING", "HOME SERVICES",
    "BEAUTY & SPAS", "NIGHTLIFE", "HEALTH & MEDICAL",
    "LOCAL SERVICES", "BARS"
]

NUM_TOP_WORDS = 100

# VELOCIDADE: Baixamos de 5000 para 3000
SAMPLE_SIZE = 500

OLLAMA_URL = os.environ.get("OLLAMA_URL", "http://localhost:11434")
MODEL_NAME = "deepseek-r1:1.5b"
MAX_LLM_RETRIES = 3

output_file = os.path.join(BASE_DIR, "aspect_dictionaries.json")

def ensure_ollama_model():
    print(f"🦙 Checking Ollama for model '{MODEL_NAME}'...", flush=True)
    try:
        r = requests.get(f"{OLLAMA_URL}/api/tags")
        models = [m['name'] for m in r.json().get('models', [])]
        if f"{MODEL_NAME}" not in models and f"{MODEL_NAME}:latest" not in models:
            print(f"⬇️ Pulling '{MODEL_NAME}'...", flush=True)
            requests.post(f"{OLLAMA_URL}/api/pull", json={"name": MODEL_NAME})
        print(f"✅ Model Ready.\n", flush=True)
    except Exception as e:
        print(f"❌ Ollama Error: {e}", flush=True)
        exit(1)

def query_ollama(prompt, context_name="Query", json_mode=False):
    payload = {
        "model": MODEL_NAME,
        "prompt": prompt,
        "stream": False,
        "format": "json" if json_mode else ""
    }
    try:
        r = requests.post(f"{OLLAMA_URL}/api/generate", json=payload, timeout=None)
        resp = r.json().get('response', "")
        clean_resp = re.sub(r'<think>.*?</think>', '', resp, flags=re.DOTALL).strip()
        return clean_resp
    except Exception as e:
        print(f"      ⚠️ API Call Failed: {e}", flush=True)
        return "{}"

def extract_json_array_from_text(text):
    text = text.replace('```json', '').replace('```', '').strip()
    
    match = re.search(r'\[\s*\{.*\}\s*\]', text, re.DOTALL)
    if match:
        try:
            data = json.loads(match.group())
            if isinstance(data, list):
                valid_items = []
                for item in data:
                    norm = {str(k).lower().replace(' ', '_'): v for k, v in item.items()}
                    if 'aspect_name' in norm and 'filtered_words' in norm:
                        valid_items.append(norm)
                if valid_items: return valid_items
        except:
            pass
            
    fallback_items = []
    blocos = re.findall(r'\{[^{}]*\}', text)
    
    for bloco in blocos:
        name_match = re.search(r'aspect_name["\'\s:]+([^"\'\n,}]+)', bloco, re.IGNORECASE)
        words_match = re.search(r'\[(.*?)\]', bloco, re.DOTALL)
        
        if name_match and words_match:
            name = name_match.group(1).strip()
            raw_words = words_match.group(1).split(',')
            words = [re.sub(r'[^a-zA-Z0-9\s]', '', w).strip() for w in raw_words]
            words = [w for w in words if w]
            
            if name and words:
                fallback_items.append({"aspect_name": name, "filtered_words": words})
                
    if fallback_items:
        return fallback_items
    return None

def test_llm_health():
    print("🩺 Running initial LLM health check...", flush=True)
    prompt = """System check. Return EXACTLY this JSON array and nothing else:
[{"aspect_name": "Ready", "filtered_words": ["ok"]}]"""

    for attempt in range(MAX_LLM_RETRIES):
        resp_text = query_ollama(prompt, context_name="Health-Check")
        print(f"   [DEBUG] Resposta Bruta: {resp_text[:150]}", flush=True)
        
        data = extract_json_array_from_text(resp_text)
        
        if data and isinstance(data, list) and len(data) > 0:
            print(f"   ✅ SUCCESS: LLM working!\n", flush=True)
            return True
            
        print(f"   🔄 Health check failed ({attempt+1}/{MAX_LLM_RETRIES})", flush=True)
        
    print("   ❌ LLM Health check failed.", flush=True)
    exit(1)

def find_optimal_topics_and_extract(df, category_name):
    texts = df['text'].dropna().astype(str).tolist()
    tokenized_texts = [re.findall(r'\b[a-z]{3,}\b', text.lower()) for text in texts]
    
    dictionary = Dictionary(tokenized_texts)
    dictionary.filter_extremes(no_below=5, no_above=0.9)
    
    tfidf_vectorizer = TfidfVectorizer(max_df=0.90, min_df=5, stop_words='english')
    tfidf_matrix = tfidf_vectorizer.fit_transform(texts)
    feature_names = tfidf_vectorizer.get_feature_names_out()

    best_k, best_coherence, best_model = 3, -1, None
    print(f"   🔍 Finding optimal topics for {category_name}...", flush=True)

    # VELOCIDADE: Cortámos os pesados. Só testa do K=4 ao K=7!
    for k in range(4, 8):
        nmf_model = NMF(n_components=k, random_state=42, init='nndsvd', max_iter=1000)
        nmf_model.fit(tfidf_matrix)

        topics_for_coherence = [[feature_names[i] for i in topic.argsort()[:-21:-1]] for topic in nmf_model.components_]
        
        cores_to_use = max(1, multiprocessing.cpu_count() - 1)
        cm = CoherenceModel(topics=topics_for_coherence, texts=tokenized_texts, dictionary=dictionary, coherence='c_v', processes=cores_to_use)
        
        coherence_score = cm.get_coherence()
        print(f"      -> Testando K={k} ... Coerência: {coherence_score:.4f}", flush=True)

        if not math.isnan(coherence_score) and coherence_score > best_coherence:
            best_coherence = coherence_score
            best_k = k
            best_model = nmf_model

    print(f"   ✅ Selected K={best_k} for {category_name}\n", flush=True)

    raw_topics = []
    for topic in best_model.components_:
        raw_topics.append([feature_names[i] for i in topic.argsort()[:-NUM_TOP_WORDS - 1:-1]])
    return raw_topics

def clean_and_name_all_clusters(category, raw_topic_word_lists):
    clusters_text = ""
    for i, words in enumerate(raw_topic_word_lists):
        clusters_text += f"Cluster {i+1}: {', '.join(words[:15])}\n"

    prompt = f"""You are a data taxonomist analyzing a {category} business.
I have {len(raw_topic_word_lists)} clusters of words. 
Invent ONE short category name (1 to 3 words) for EACH cluster.

{clusters_text}

Reply ONLY with a JSON array containing EXACTLY {len(raw_topic_word_lists)} objects.
Format:
[
  {{"aspect_name": "Customer Service", "filtered_words": ["staff", "rude", "nice"]}},
  {{"aspect_name": "Food Quality", "filtered_words": ["taste", "cold", "delicious"]}}
]"""

    for attempt in range(MAX_LLM_RETRIES):
        resp_text = query_ollama(prompt, context_name=f"Batch-{category}")
        data = extract_json_array_from_text(resp_text)
        
        if data and isinstance(data, list) and len(data) > 0:
            return data
            
        print(f"      🔄 JSON Parse Failed ({attempt+1}/{MAX_LLM_RETRIES})", flush=True)

    print("      ❌ IA falhou a formatação da lista. A usar nomes genéricos.", flush=True)
    fallback = []
    for i, words in enumerate(raw_topic_word_lists):
        fallback.append({"aspect_name": f"General Aspect {i+1}", "filtered_words": words[:15]})
    return fallback

if __name__ == "__main__":
    ensure_ollama_model()
    test_llm_health()

    db = YelpDatabase()
    master_aspect_dictionaries = {}

    for category in top_categories:
        print(f"\n{'='*50}")
        print(f"🚀 A PROCESSAR BASE DE DADOS PARA: {category}")
        print(f"{'='*50}\n", flush=True)

        df_reviews = db.get_reviews_by_category(category, SAMPLE_SIZE)
        if df_reviews.empty:
            print(f"⚠️ No reviews for {category}", flush=True)
            continue

        raw_topic_word_lists = find_optimal_topics_and_extract(df_reviews, category)

        print(f"      🧠 A enviar TODOS os {len(raw_topic_word_lists)} clusters para a IA de uma só vez...", flush=True)
        
        named_aspects = clean_and_name_all_clusters(category, raw_topic_word_lists)
        category_dicts = {}
        
        for aspect in named_aspects:
            name = aspect['aspect_name']
            words = aspect['filtered_words']
            category_dicts[name] = words
            print(f"      ✨ Sucesso! IA deu o nome: '{name}' ({len(words)} palavras)", flush=True)

        master_aspect_dictionaries[category] = category_dicts

        with open(output_file, "w", encoding="utf-8") as f:
            json.dump(master_aspect_dictionaries, f, indent=4)

    print(f"\n🎉 Pipeline complete! Master dictionary saved to: {output_file}", flush=True)