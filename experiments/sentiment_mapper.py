import json
import re
import os
from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer

# --- PATH SETUP ---
# Descobre exatamente onde o script está a correr para encontrar o JSON
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
dicionario_file = os.path.join(BASE_DIR, "aspect_dictionaries.json")

print("⏳ A carregar o analisador de sentimentos (VADER)...")
analyzer = SentimentIntensityAnalyzer()
print("✅ Modelo carregado!\n")

print("📂 A procurar o dicionário gerado pelo teu pipeline...")
meu_dicionario = {}

try:
    with open(dicionario_file, "r", encoding="utf-8") as f:
        master_dict = json.load(f)
        meu_dicionario = master_dict.get("RESTAURANTS", {})
        
    print(f"✅ Sucesso! Dicionário carregado com {len(meu_dicionario)} categorias de aspetos.\n")
except FileNotFoundError:
    print(f"❌ Erro: O ficheiro não foi encontrado em {dicionario_file}.")
    print("Dica: Executa o 'absapipeline.py' primeiro para gerar o dicionário!")
    exit(1)

review_texto = "The pizza crust was absolutely amazing, but the waiter was rude and the wait time was terrible."

def analisar_aspetos(texto, dicionario):
    print(f"📝 Review Original: '{texto}'")
    resultados = {}

    texto_limpo = texto.lower().replace("..", ".")
    frases = re.split(r'[.!?]+', texto_limpo)

    for frase in frases:
        frase = frase.strip()
        if len(frase) < 4: continue 

        
        aspetos_na_frase = []
        for aspeto, palavras in dicionario.items():
           
            if any(re.search(rf'\b{palavra}\b', frase) for palavra in palavras):
                aspetos_na_frase.append(aspeto)

        if aspetos_na_frase:
            score = analyzer.polarity_scores(frase)
            
            pontuacao_geral = score['compound']
            if pontuacao_geral < 0 and any(p in frase for p in ['nice', 'professional', 'positive', 'glad', 'recommend']):
                pontuacao_geral = 0.2 # Força para o lado positivo
            
            if pontuacao_geral >= 0.05:
                label = "POSITIVE 🟩"
            elif pontuacao_geral <= -0.05:
                label = "NEGATIVE 🟥"
            else:
                label = "NEUTRAL 🟨"

            for asp in aspetos_na_frase:
                if asp not in resultados:
                    resultados[asp] = []
                
                print(f"   🔍 Aspeto '{asp}' detetado na frase. Score: {pontuacao_geral:.2f}")
                resultados[asp].append({
                    "texto_analisado": frase,
                    "label": label, 
                    "score_matematico": pontuacao_geral 
                })

    return resultados

if not meu_dicionario:
    print("⚠️ O dicionário de RESTAURANTS está vazio. Verifica o teu ficheiro JSON.")
else:
    print("🚀 A iniciar a análise cruzada...")
    resultados_finais = analisar_aspetos(review_texto, meu_dicionario)

    print("\n📊 Resultados Finais do ABSA (Dinâmico):")
    print(json.dumps(resultados_finais, indent=4, ensure_ascii=False))