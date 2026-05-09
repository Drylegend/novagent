import faiss
import numpy as np
from sentence_transformers import SentenceTransformer
from app.database import SessionLocal, Paper
from app.scoring import recency_score, novelty_risk_score
from app.method_extraction import extract_keywords
from app.scoring import method_overlap_score
from app.graph import compute_centrality
#from app.citation import get_citation_score


# Load local embedding model
model = SentenceTransformer("all-MiniLM-L6-v2")

def build_faiss_index():
    db = SessionLocal()
    papers = db.query(Paper).filter(Paper.abstract != "", Paper.abstract != None).all()
    db.close()

    if not papers:
        return None

    texts = [paper.title + " " + paper.abstract for paper in papers]
    embeddings = model.encode(texts, convert_to_numpy=True)

    dimension = embeddings.shape[1]
    index = faiss.IndexFlatL2(dimension)
    index.add(embeddings)

    return index, papers


def semantic_search(query: str, top_k: int = 5):
    index_data = build_faiss_index()
    if index_data is None:
        return []

    index, papers = index_data

    query_embedding = model.encode([query], convert_to_numpy=True)
    distances, indices = index.search(query_embedding, min(top_k, len(papers)))

    results = []
    query_keywords = extract_keywords(query)
    centrality_dict = compute_centrality()

    max_centrality = max(centrality_dict.values()) if centrality_dict else 1

    for rank, idx in enumerate(indices[0]):
        paper = papers[idx]

        paper_text = paper.title + " " + paper.abstract
        paper_keywords = extract_keywords(paper_text)

        method_overlap = method_overlap_score(query_keywords, paper_keywords)

        # Convert L2 distance to similarity
        similarity_score = 1 / (1 + distances[0][rank])

        #citation_score = get_citation_score(paper.title)
        # normalize citation score
        #citation_score = citation_score / (1 + citation_score)

        recency = recency_score(paper.published)

        novelty_risk = (similarity_score * 0.7) + (method_overlap * 0.3)
        centrality_score = centrality_dict.get(paper.id, 0.0)
        centrality_score = centrality_dict.get(paper.id, 0.0)

        final_score = (
            0.35 * similarity_score +
            0.15 * recency +
            0.1 * method_overlap +
            0.2 * centrality_score -
            0.2 * novelty_risk
        )

        results.append({
            "title": paper.title,
            "abstract": paper.abstract,
            "published": paper.published,
            "semantic_score": float(similarity_score),
            "recency_score": float(recency),
            "method_overlap": float(method_overlap),
            "centrality_score": float(centrality_score),
            "novelty_risk": float(novelty_risk),
            "final_score": float(final_score)
        })

    
    results.sort(key=lambda x: x["final_score"], reverse=True)

    return results
