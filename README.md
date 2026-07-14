# CAC — Yelp Community Analysis & Recommender

A full-stack data science project built on the Yelp Open Dataset. It combines a **Two-Tower Neural Network recommender**, **Aspect-Based Sentiment Analysis (ABSA)**, **community growth forecasting**, and **influence spread simulation** — all served through a FastAPI backend and a Next.js frontend.

---

## Project Structure

```
CAC/
├── experiments/          # Model training scripts (run inside Docker)
│   ├── rstrain.py        # Model bake-off: Matrix Factorization, Two-Tower, Wide&Deep, NCF
│   ├── absapipeline.py   # ABSA pipeline using NMF + LLM topic naming
│   ├── sentiment_mapper.py
│   └── database.py
├── community_forecasting/
│   └── exploration.ipynb # Community detection + ARIMA growth forecasting
├── influence_forecasting/
│   └── influence_spread.ipynb # Graph-based influence cascade simulation
├── backend/              # FastAPI service
│   ├── main.py           # API routes
│   ├── engine.py         # Two-Tower inference
│   ├── database.py       # DuckDB queries over Parquet files
│   └── aspect_dictionaries.json
├── frontend/             # Next.js dashboard
├── data/                 # Yelp Parquet files (not tracked in git)
├── docker-compose.yml
└── requirements.txt      # Root-level deps for experiments container
```

---

## What Each Part Does

### 1. Recommender System (`experiments/rstrain.py`)

Trains and benchmarks four recommendation architectures on the Yelp review dataset:

| Model | Description |
|---|---|
| **Matrix Factorization** | Collaborative filtering via dot-product embeddings ("Netflix model") |
| **Two-Tower** | Separate user/business neural towers; winner deployed to production ("YouTube model") |
| **Wide & Deep** | Linear memorization + deep generalization ("Google Play model") |
| **Standard NCF** | Neural Collaborative Filtering; all features merged into one network |

**Feature engineering:**
- *User features:* review count, useful/funny/cool counts, `days_since_joined`
- *Business features:* lat/lon, multi-hot encoding of the top 50 Yelp categories

### 2. Aspect-Based Sentiment Analysis (`experiments/absapipeline.py`)

Discovers *why* users like a place, not just that they do:
- Uses **NMF** to extract latent aspects (e.g., Service, Price, Ambiance) from review text
- Uses a local **DeepSeek-R1** LLM (via Ollama) to name discovered topics automatically
- Outputs `aspect_dictionaries.json`, consumed by the backend's `/api/analyze` and `/api/businesses/{id}/aspect_summary` endpoints

### 3. Community Forecasting (`community_forecasting/exploration.ipynb`)

- Detects business communities using graph algorithms on the Yelp social/review graph
- Fits **ARIMA** models per community to forecast future community size / review volume
- Exposes results via `/api/communities` and `/api/community/{id}/timeseries`

### 4. Influence Spread (`influence_forecasting/influence_spread.ipynb`)

- Simulates word-of-mouth **information cascades** across the user graph
- Identifies top influencers and estimates business reach
- Powers the `/api/influence/*` endpoints

### 5. Production Stack (`backend/` + `frontend/`)

| Layer | Tech |
|---|---|
| Data | DuckDB over local Parquet files |
| Backend | FastAPI + PyTorch (Two-Tower inference) + VADER sentiment |
| Frontend | Next.js + Tailwind CSS + Shadcn/UI |
| Infrastructure | Docker Compose |

---

## Running the Project

The project has two phases that must be run **in order**:
1. **Notebooks** — generate the data files the backend depends on
2. **Docker Compose** — serve the full app using those files

---

### Prerequisites

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) installed and running
- [Python 3.11+](https://www.python.org/downloads/) installed
- Yelp dataset Parquet file at `data/yelp_academic_dataset_business.parquet`
- A `.env` file in the project root with your credentials (see `.env` section below)

---

### Phase 1 — Run the Notebooks

The notebooks detect communities, run forecasting, and simulate influence cascades. Their outputs are Parquet files that the backend reads at runtime. **Run these before starting Docker.**

#### Step 1 — Set up the Python virtual environment (first time only)

```bash
python -m venv .venv
```

Activate it:

- **Windows:** `.venv\Scripts\activate`
- **Mac/Linux:** `source .venv/bin/activate`

Then install dependencies:

```bash
pip install -r requirements.txt
```

To update an existing environment after pulling changes, just re-run:

```bash
pip install -r requirements.txt
```

#### Step 2 — Launch JupyterLab

```bash
python -m jupyter lab
```

> Make sure the virtual environment is activated before running this so JupyterLab uses the correct Python.

#### Step 3 — Run the notebooks in order

1. **`community_forecasting/exploration.ipynb`**  
   Detects Louvain communities, fits ARIMA forecasts, and writes outputs to `data/community/`.

2. **`influence_forecasting/influence_spread.ipynb`**  
   Simulates information cascades across the user graph and writes outputs to `data/influence/`.

Run all cells top to bottom in each notebook (`Run → Run All Cells`). Both must complete before starting the app.

---

### Phase 2 — Run the App

#### Step 4 — Start all services

```bash
docker compose up --build
```

This starts four containers:

| Container | Port | Purpose |
|---|---|---|
| `yelp_frontend` | 3000 | Next.js UI |
| `yelp_backend` | 8000 | FastAPI + recommender |
| `yelp_ollama` | 11434 | Local LLM (for ABSA pipeline) |
| `experiments` | — | Training environment (stays alive for manual runs) |

Open the app at **http://localhost:3000**.  
The API is available at **http://localhost:8000**.

#### Step 5 — Train the recommender model (first time or to retrain)

With the stack running, exec into the experiments container:

```bash
docker compose exec experiments python experiments/rstrain.py
```

This trains all four architectures, prints evaluation metrics, and saves the winning Two-Tower model artifacts that the backend loads at startup.

#### Step 6 — (Optional) Regenerate the ABSA dictionaries

Requires Ollama to be running:

```bash
docker compose exec experiments python experiments/absapipeline.py
```

#### Stop everything

```bash
docker compose down
```

---

## API Reference

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/users/{user_id}` | User profile + review history |
| GET | `/api/businesses/{biz_id}` | Business details + reviews |
| GET | `/api/recommendations/{user_id}` | Top 6 personalized recommendations |
| GET | `/api/businesses/{biz_id}/aspect_summary` | ABSA sentiment breakdown |
| POST | `/api/analyze` | Analyze a custom review text |
| GET | `/api/communities` | Top N communities |
| GET | `/api/community/{id}/timeseries` | Growth history + forecast |
| GET | `/api/trending` | Trending businesses |
| GET | `/api/influence/influencers` | Top influencer users |
| GET | `/api/influence/business-reach` | Businesses by estimated reach |
| GET | `/api/influence/cascade/{community_id}` | Cascade simulation steps |
| GET | `/api/demo_user` | Returns a valid demo user ID |
