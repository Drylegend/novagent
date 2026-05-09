# uvicorn app.main:app --reload --port 8001
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.retrieval import search_arxiv
from app.database import init_db, SessionLocal, Paper
from app.embeddings import semantic_search
from app.graph import compute_centrality, populate_citation_graph
from dotenv import load_dotenv
import os
import time

load_dotenv()

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

init_db()


def _save_papers_to_db(papers: list):
    """Save a list of paper dicts to the database, skipping duplicates."""
    db = SessionLocal()
    added = 0
    for paper in papers:
        existing = db.query(Paper).filter(Paper.title == paper["title"]).first()
        if not existing:
            new_paper = Paper(
                title=paper["title"],
                abstract=paper["abstract"],
                published=paper["published"]
            )
            db.add(new_paper)
            added += 1
    db.commit()
    db.close()
    return added


@app.get("/")
def home():
    return {"message": "NOVAGENT is running!"}


@app.get("/search")
def search(query: str):
    results = search_arxiv(query)
    _save_papers_to_db(results)
    return {"results": results}


@app.get("/semantic_search")
def semantic(query: str, top_k: int = 10):
    results = semantic_search(query, top_k=top_k)
    return {"results": results}


@app.get("/novagent_search")
def novagent(query: str, top_k: int = 10):
    # Step 1: Check DB first
    results = semantic_search(query, top_k=top_k)

    # Step 2: If DB doesn't have enough, fetch from arXiv
    if len(results) < top_k:
        needed = top_k * 2
        try:
            arxiv_papers = search_arxiv(query, max_results=needed)
            time.sleep(3)  # rate-limit delay to avoid arXiv 429
            added = _save_papers_to_db(arxiv_papers)
            if added > 0:
                results = semantic_search(query, top_k=top_k)
        except Exception as e:
            print(f"arXiv fetch warning: {e}")

    return {"results": results}


@app.get("/graph_data")
def graph_data(query: str, top_k: int = 10):
    """Returns graph nodes with distance = 1 - final_score."""
    results = semantic_search(query, top_k=top_k)

    nodes = [{"id": "query", "label": query, "distance": 0.0, "type": "query"}]
    edges = []

    for i, paper in enumerate(results):
        score = paper.get("final_score", 0.0)
        distance = round(1.0 - score, 4) if score <= 1.0 else 0.0

        nodes.append({
            "id": f"paper_{i}",
            "label": paper["title"],
            "distance": distance,
            "final_score": score,
            "semantic_score": paper.get("semantic_score", 0.0),
            "recency_score": paper.get("recency_score", 0.0),
            "published": paper.get("published", ""),
            "type": "paper"
        })
        edges.append({"source": "query", "target": f"paper_{i}", "weight": distance})

    return {"nodes": nodes, "edges": edges}


@app.get("/count")
def count():
    db = SessionLocal()
    total = db.query(Paper).count()
    db.close()
    return {"total_papers": total}


@app.get("/centrality")
def centrality():
    scores = compute_centrality()
    return scores


@app.get("/populate_graph")
def populate():
    result = populate_citation_graph()
    return {"message": "Citation graph populated", **result}

