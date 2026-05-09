<p align="center">
  <img src="https://img.shields.io/badge/NOVAGENT-Research_Intelligence-1A9A8A?style=for-the-badge&logo=atom&logoColor=white" alt="NOVAGENT"/>
</p>

<h1 align="center">NOVAGENT — AI-Powered Research Paper Discovery Engine</h1>

<p align="center">
  <em>A multi-signal semantic search system with citation graph analysis and visual similarity mapping for academic research.</em>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Python-3.10+-3776AB?style=flat-square&logo=python&logoColor=white"/>
  <img src="https://img.shields.io/badge/FastAPI-0.129-009688?style=flat-square&logo=fastapi&logoColor=white"/>
  <img src="https://img.shields.io/badge/FAISS-Vector_Search-4285F4?style=flat-square"/>
  <img src="https://img.shields.io/badge/SQLite-838_Papers-003B57?style=flat-square&logo=sqlite&logoColor=white"/>
  <img src="https://img.shields.io/badge/Tests-7%2F8_Passing-34D399?style=flat-square"/>
</p>

---

## 📌 Problem Statement

Researchers waste hours sifting through irrelevant papers using keyword-based search engines like Google Scholar. Existing tools return results based on simple text matching and raw citation counts, failing to capture **semantic understanding**, **methodological relevance**, or **research novelty**. There is no unified platform that combines intelligent ranking with visual exploration of the research landscape.

---

## 💡 Proposed Solution

**NOVAGENT** is an AI-native research paper discovery engine that goes beyond keyword matching. It uses a **5-signal composite scoring algorithm** to rank papers by true research relevance, and provides an **interactive similarity map** to visually explore how papers relate to a query.

### Key Innovation: Multi-Signal Scoring Formula

```
final_score = 0.35 × semantic_similarity
            + 0.15 × recency_score
            + 0.10 × method_overlap
            + 0.20 × centrality_score
            − 0.20 × novelty_risk
```

Each signal captures a distinct dimension of paper relevance that no single metric can provide alone.

---

## 🏗 System Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                        FRONTEND (HTML/JS/CSS)                │
│  ┌──────────┐  ┌────────────────┐  ┌──────────────────────┐  │
│  │ Left Bar │  │  Similarity    │  │   Paper List         │  │
│  │ Filters  │  │  Graph (Canvas)│  │   + Match Bars       │  │
│  │ Nav      │  │  Dynamic Dist. │  │   + Detail Popup     │  │
│  └──────────┘  └────────────────┘  └──────────────────────┘  │
└──────────────────────┬───────────────────────────────────────┘
                       │ HTTP (REST API)
┌──────────────────────▼───────────────────────────────────────┐
│                    BACKEND (FastAPI)                          │
│                                                              │
│  ┌─────────────┐  ┌──────────────┐  ┌─────────────────────┐  │
│  │ /search     │  │ /semantic_   │  │ /novagent_search    │  │
│  │ arXiv only  │  │  search      │  │ DB-first + arXiv    │  │
│  │             │  │ DB-only      │  │ fallback            │  │
│  └─────────────┘  └──────────────┘  └─────────────────────┘  │
│                                                              │
│  ┌─────────────┐  ┌──────────────┐  ┌─────────────────────┐  │
│  │ /graph_data │  │ /centrality  │  │ /populate_graph     │  │
│  │ Distance    │  │ PageRank     │  │ Citation crawl      │  │
│  │ Calculation │  │ Scores       │  │ Semantic Scholar    │  │
│  └─────────────┘  └──────────────┘  └─────────────────────┘  │
└──────────────────────┬───────────────────────────────────────┘
                       │
┌──────────────────────▼───────────────────────────────────────┐
│                    DATA & ML LAYER                            │
│                                                              │
│  ┌───────────────────────────────────────────────────────┐    │
│  │  Sentence-BERT (all-MiniLM-L6-v2)                    │    │
│  │  → 384-dim embeddings for semantic similarity        │    │
│  └───────────────────────────────────────────────────────┘    │
│  ┌───────────────────────────────────────────────────────┐    │
│  │  FAISS (IndexFlatL2)                                  │    │
│  │  → Fast approximate nearest-neighbor on 838 papers    │    │
│  └───────────────────────────────────────────────────────┘    │
│  ┌───────────────────────────────────────────────────────┐    │
│  │  spaCy (en_core_web_sm) — NLP keyword extraction     │    │
│  │  → POS-tagged noun/propn lemma extraction             │    │
│  └───────────────────────────────────────────────────────┘    │
│  ┌───────────────────────────────────────────────────────┐    │
│  │  NetworkX (DiGraph + PageRank)                        │    │
│  │  → Citation graph centrality scoring                  │    │
│  └───────────────────────────────────────────────────────┘    │
│  ┌───────────────────────────────────────────────────────┐    │
│  │  SQLite (novagent.db) — Papers + Citations tables     │    │
│  └───────────────────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────────────┘
```

---

## 🔬 The 5 Scoring Signals — Explained

| # | Signal | Weight | How It Works | Why It Matters |
|---|--------|--------|-------------|----------------|
| 1 | **Semantic Similarity** | 35% | Sentence-BERT encodes query + paper into 384-dim vectors. FAISS finds nearest neighbors. L2 distance → similarity via `1/(1+d)`. | Captures meaning, not just keywords. "How do transformers work?" matches papers about attention mechanisms. |
| 2 | **Recency Score** | 15% | `1 / (1 + age_in_years)`. A 2025 paper scores 1.0; a 2020 paper scores 0.17. | Prioritizes fresh research without completely hiding foundational works. |
| 3 | **Method Overlap** | 10% | spaCy extracts noun/propn lemmas from query and paper. Jaccard similarity `|A∩B| / |A∪B|` measures methodological alignment. | Finds papers that use the same techniques, not just discuss the same topic. |
| 4 | **Centrality Score** | +20% | NetworkX PageRank on the citation graph. Higher PageRank = more authoritative. | Surfaces seminal papers that are referenced by many others. |
| 5 | **Novelty Risk** | −20% | `0.7 × semantic + 0.3 × method_overlap`. Penalizes papers that are too similar to reduce duplication. | Prevents echo chambers — diversifies results with contrasting perspectives. |

---

## 🔁 Search Endpoint Logic

```
┌─────────────────────────────────────────────────────┐
│                  /novagent_search                     │
│                                                      │
│  1. Query DB (semantic_search, FAISS)                │
│     └── Found enough? ──YES──→ Return results        │
│                   │                                   │
│                  NO                                   │
│                   │                                   │
│  2. Fetch from arXiv (2×top_k papers)                │
│     └── sleep(3s) ← rate-limit protection            │
│     └── Save to DB                                   │
│                   │                                   │
│  3. Re-score with expanded DB                        │
│     └── Return top_k results                         │
└─────────────────────────────────────────────────────┘
```

| Endpoint | Source | Speed | Use Case |
|----------|--------|-------|----------|
| `/search` | arXiv only | ~1s | Fresh data fetch, populate DB |
| `/semantic_search` | DB only (FAISS) | ~45s* | Quick local-only search |
| `/novagent_search` | DB first → arXiv fallback | ~45s* | Production hybrid search |
| `/graph_data` | DB (FAISS + distance calc) | ~50s* | Graph visualization data |

> \* *FAISS index rebuilds from scratch each call. Caching would reduce to <1s.*

---

## 📊 Graph Visualization — Dynamic Distance Mapping

The similarity map uses a **radial distance layout** where paper distance from center = `1.0 − final_score`.

```
Distance = 1.0 − final_score

    Best paper:  score=0.25 → distance=0.75 → CLOSE to center
    Worst paper: score=0.05 → distance=0.95 → FAR from center
```

**Frontend rendering pipeline:**
1. Backend returns `{ nodes: [...], edges: [...] }` with `distance` per node
2. Frontend normalizes distances to `[0.1, 1.0]` range using min-max scaling
3. Golden angle distribution (`π(3−√5)`) prevents node overlap
4. Canvas renders concentric rings at 0.25, 0.50, 0.75, 1.00
5. Click node → selected paper popup with scores

---

## 📁 Project Structure

```
novagent/
├── app/                        # Backend Python modules
│   ├── main.py                 # FastAPI app + all endpoints
│   ├── database.py             # SQLAlchemy models (Paper, Citation)
│   ├── retrieval.py            # arXiv API integration
│   ├── embeddings.py           # FAISS index + semantic search + scoring
│   ├── scoring.py              # Recency, novelty, method overlap functions
│   ├── method_extraction.py    # spaCy keyword extraction (NOUN/PROPN)
│   ├── citation.py             # Semantic Scholar API (paper lookup + refs)
│   └── graph.py                # NetworkX citation graph + PageRank
├── frontend/                   # Static web frontend
│   ├── index.html              # 3-column Stitch design layout
│   ├── styles.css              # Premium light/dark theme CSS
│   ├── app.js                  # Graph rendering, search UI, interactions
│   └── api.js                  # Backend API client functions
├── novagent.db                 # SQLite database (838 papers)
├── requirements.txt            # Python dependencies
├── test_all.py                 # Automated test suite (10 tests)
├── TEST_REPORT.md              # Comprehensive test results
├── evaluation.ipynb            # Evaluation notebook
├── paper-evaluation.ipynb      # Paper evaluation analysis
└── .env                        # API keys (S2_API_KEY)
```

---

## 🛠 Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Backend Framework** | FastAPI | REST API with async support, CORS |
| **Database** | SQLite + SQLAlchemy | Paper storage, citation edges |
| **Vector Search** | FAISS (IndexFlatL2) | Approximate nearest-neighbor on embeddings |
| **Embeddings** | Sentence-BERT (`all-MiniLM-L6-v2`) | 384-dim semantic vectors |
| **NLP** | spaCy (`en_core_web_sm`) | POS-tagged keyword extraction |
| **Graph Analysis** | NetworkX | Citation graph, PageRank centrality |
| **Citation API** | Semantic Scholar Graph API | Paper ID lookup, reference crawling |
| **Paper Source** | arXiv API | Real-time paper fetching |
| **Frontend** | HTML5 + Vanilla JS + CSS3 | 3-column responsive UI, Canvas graph |
| **Design** | Google Stitch | UI/UX prototyping |

---

## 🚀 Quick Start

### Prerequisites
- Python 3.10+
- 4GB RAM (for Sentence-BERT model)

### Installation

```bash
# Clone the repository
git clone https://github.com/your-repo/novagent.git
cd novagent

# Create virtual environment
python -m venv venv
venv\Scripts\activate          # Windows
# source venv/bin/activate     # macOS/Linux

# Install dependencies
pip install -r requirements.txt

# Download spaCy model
python -m spacy download en_core_web_sm

# Set up API keys
echo S2_API_KEY=your_semantic_scholar_key > .env
```

### Running

```bash
# Terminal 1: Start backend
uvicorn app.main:app --reload --port 8001

# Terminal 2: Start frontend
cd frontend
python -m http.server 8080
```

Open **http://localhost:8080** in your browser.

### Running Tests

```bash
python test_all.py
```

---

## 📈 Test Results Summary

| Category | Passed | Total | Rate |
|----------|--------|-------|------|
| Backend API Endpoints | 7 | 8 | 87.5% |
| Frontend UI Features | 6 | 6 | 100% |
| Frontend-Backend Integration | 7 | 7 | 100% |
| **Overall** | **20** | **21** | **95.2%** |

> Full details in [TEST_REPORT.md](TEST_REPORT.md)

---

## 🔮 Future Roadmap

| Feature | Status | Description |
|---------|--------|-------------|
| FAISS index caching | 🔲 Planned | Cache index in memory; rebuild only on new papers. Would reduce search from ~45s to <1s |
| PDF upload & parse | 🔲 Planned | Upload a paper PDF, extract text, find related work automatically |
| LLM-powered summaries | 🔲 Planned | Generate one-paragraph summaries of each result using Gemini/GPT |
| Export BibTeX | 🔲 Planned | Export selected papers as `.bib` file for LaTeX |
| Saved collections | 🔲 Planned | Pin papers to named collections (Library tab) |
| Real-time collaboration | 🔲 Planned | Share search sessions with co-researchers |

---

## 👥 Team

| Name | Role |
|------|------|
| Utsav C. | Lead Developer — Backend, ML Pipeline, Frontend |

---

## 📄 License

This project is developed for academic research purposes.

---

<p align="center">
  <strong>NOVAGENT</strong> — Search smarter, <em>not harder.</em>
</p>