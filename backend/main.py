from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer
from database import YelpDatabase
from engine import RecommenderAPI
import re
import json
import os

app = FastAPI()

@app.get("/api/debug_aspects")
def debug_aspects():
    return {"categorias_carregadas": list(aspect_dict.keys())}
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

db = YelpDatabase()
engine = RecommenderAPI()
analyzer = SentimentIntensityAnalyzer()

aspect_dict = {}
try:
    # Caminho absoluto para evitar erros q estavam dar
    file_path = os.path.join(os.getcwd(), "aspect_dictionaries.json")
    print(f"DEBUG: A tentar ler ficheiro em: {file_path}")
    
    with open(file_path, "r", encoding="utf-8") as f:
        aspect_dict = json.load(f)
    print(f"✅ Sucesso! Carreguei {len(aspect_dict)} categorias.")
except Exception as e:
    print(f"❌ ERRO FATAL AO CARREGAR JSON: {e}")
    # Isto vai mostrar no terminal do docker compose logs -f backend

@app.get("/api/businesses/{biz_id}")
def get_business(biz_id: str):
    biz = db.get_business(biz_id)
    if not biz: raise HTTPException(status_code=404)
    biz['categories'] = biz['categories'].split(', ') if biz.get('categories') else []
    # Convert stringified JSON to dict
    if isinstance(biz.get('attributes'), str): biz['attributes'] = json.loads(biz['attributes'])
    if isinstance(biz.get('hours'), str): biz['hours'] = json.loads(biz['hours'])
    biz['reviews'] = db.get_reviews_by_biz(biz_id)
    return biz

@app.get("/api/users/{user_id}")
def get_user(user_id: str):
    user = db.get_user(user_id)
    if not user: raise HTTPException(status_code=404)
    user['friends'] = user['friends'].split(', ') if user.get('friends') else []
    user['reviews'] = db.get_reviews_by_user(user_id)
    return user

@app.get("/api/recommendations/{user_id}")
def get_recommendations(user_id: str):
    user_data = db.get_user(user_id)
    if not user_data: raise HTTPException(status_code=404)
    
    candidates = db.get_candidate_businesses(limit=100)
    recs = engine.rank_businesses(user_data, candidates)
    
    for r in recs[:6]: # Return top 6
        r['categories'] = r['categories'].split(', ') if r.get('categories') else []
        if isinstance(r.get('attributes'), str): r['attributes'] = json.loads(r['attributes'])
    return {"recommendations": recs[:6]}

@app.get("/api/demo_user")
def get_demo_user():
    # engine.u_map is the array of valid string IDs from your joblib file
    # We grab index [0] to guarantee a 100% valid user
    return {"user_id": str(engine.u_map[0])}

# ── Community Forecasting ──────────────────────────────────────────────────

@app.get("/api/communities")
def get_communities(top_n: int = 10):
    communities = db.get_communities(top_n=top_n)
    return {"total_shown": len(communities), "communities": communities}

@app.get("/api/community/{community_id}/timeseries")
def get_community_timeseries(community_id: int):
    data = db.get_community_timeseries(community_id)
    if not data["history"]:
        raise HTTPException(status_code=404, detail="Community not found")
    return data

@app.get("/api/trending")
def get_trending(limit: int = 20):
    businesses = db.get_trending_businesses(limit=limit)
    return {"businesses": businesses}

# ── Influence Spread Forecasting ───────────────────────────────────────────

@app.get("/api/influence/influencers")
def get_influencers(top_n: int = 30):
    try:
        influencers = db.get_influencers(top_n=top_n)
        return {"total": len(influencers), "influencers": influencers}
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Influence data not yet generated: {e}")

@app.get("/api/influence/business-reach")
def get_business_reach(limit: int = 20):
    try:
        businesses = db.get_business_reach(limit=limit)
        return {"businesses": businesses}
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Influence data not yet generated: {e}")

@app.get("/api/influence/cascade/{community_id}")
def get_cascade(community_id: int):
    try:
        steps = db.get_cascade_steps(community_id)
        if not steps:
            raise HTTPException(status_code=404, detail="Community cascade data not found")
        return {"community_id": community_id, "steps": steps}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Influence data not yet generated: {e}")
    
@app.get("/api/businesses/{biz_id}/aspect_summary")
def get_business_aspect_summary(biz_id: str):
    biz = db.get_business(biz_id)
    if not biz: raise HTTPException(status_code=404)
    
    categorias_raw = biz.get('categories', [])
    # Garante que as categorias são separadas corretamente
    if isinstance(categorias_raw, str):
        categorias_lista = [c.strip() for c in categorias_raw.split(',')]
    else:
        categorias_lista = categorias_raw
        
    dicionario = {}
    categoria_final = "NENHUMA"
    
    for cat in categorias_lista:
        cat_str = str(cat).strip().lower()
        for cat_key in aspect_dict.keys():
            if cat_key.lower() == cat_str:
                dicionario = aspect_dict[cat_key]
                categoria_final = cat_key
                break
        if dicionario: break
            
    if not dicionario:
        return {"summary": {}, "categoria_usada": categoria_final}
        
    reviews = db.get_reviews_by_biz(biz_id)
    scores_acumulados = {}
    
    for rev in reviews:
        texto = rev.get("text", "").lower()
        if not texto: continue
        
        texto_limpo = texto.replace("...", ", ").replace("..", ", ")
        frases = re.split(r'[.!?]+', texto_limpo)
        
        for frase in frases:
            frase = frase.strip()
            if not frase: continue
            
            for aspeto, lista_palavras in dicionario.items():
                palavras_limpas = [p.strip().lower() for p in lista_palavras]
                if any(re.search(rf'\b{re.escape(p)}\b', frase) for p in palavras_limpas):
                    score = analyzer.polarity_scores(frase)
                    if aspeto not in scores_acumulados:
                        scores_acumulados[aspeto] = []
                    scores_acumulados[aspeto].append(score['compound'])
                    break 
                    
    resumo = {}
    for aspeto, lista_scores in scores_acumulados.items():
        media = sum(lista_scores) / len(lista_scores)
        resumo[aspeto] = {
            "score": media,
            "sentiment": "POSITIVE" if media >= 0.05 else "NEGATIVE" if media <= -0.05 else "NEUTRAL",
            "mentions": len(lista_scores)
        }
        
    return {"summary": resumo, "categoria_usada": categoria_final}


@app.post("/api/analyze")
def analyze_review(payload: dict):
    texto = payload.get("text", "").lower()
    
    categorias_raw = payload.get("category", [])
    # Garante que separamos as categorias se o React as enviar todas coladas
    if isinstance(categorias_raw, str):
        categorias_lista = [c.strip() for c in categorias_raw.split(',')]
    else:
        categorias_lista = categorias_raw

    dicionario = {}
    categoria_final = "NENHUMA"

    if categorias_lista:
        for cat in categorias_lista:
            cat_str = str(cat).strip().lower()
            for cat_key in aspect_dict.keys():
                if cat_key.lower() == cat_str:
                    dicionario = aspect_dict[cat_key]
                    categoria_final = cat_key
                    break
            if dicionario: break

    resultados = {}

    if dicionario:
        texto_limpo = texto.replace("...", ", ").replace("..", ", ")
        frases = re.split(r'[.!?]+', texto_limpo)

        for frase in frases:
            frase = frase.strip()
            if len(frase) < 4: continue

            for aspeto, lista_palavras in dicionario.items():
                palavras_limpas = [p.strip().lower() for p in lista_palavras]
                
                if any(re.search(rf'\b{re.escape(p)}\b', frase) for p in palavras_limpas):
                    score = analyzer.polarity_scores(frase)
                    pontuacao = score['compound']
                    
                    if pontuacao >= 0.05:
                        label = "POSITIVE"
                    elif pontuacao <= -0.05:
                        label = "NEGATIVE"
                    else:
                        label = "NEUTRAL"
                        
                    if aspeto not in resultados:
                        resultados[aspeto] = {
                            "sentiment": label,
                            "score": pontuacao
                        }
                    break 

    return {
        "analysis": resultados,
        "categoria_usada": categoria_final
    }