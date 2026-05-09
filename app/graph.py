import networkx as nx
from app.database import SessionLocal, Paper, Citation
from app.citation import get_paper_id, get_references

def build_citation_graph():
    db = SessionLocal()

    papers = db.query(Paper).all()
    citations = db.query(Citation).all()

    db.close()

    G = nx.DiGraph()

    for paper in papers:
        G.add_node(paper.id)

    for citation in citations:
        G.add_edge(citation.citing_paper_id, citation.cited_paper_id)

    return G

def compute_centrality():
    G = build_citation_graph()

    if len(G.nodes) == 0:
        return {}

    centrality = nx.pagerank(G)

    return centrality

def populate_citation_graph():
    db = SessionLocal()

    papers = db.query(Paper).all()
    processed = 0
    errors = 0

    for paper in papers:
        try:
            if not paper.paper_id:
                paper_id = get_paper_id(paper.title)
                paper.paper_id = paper_id
                db.commit()

            if not paper.paper_id:
                continue

            references = get_references(paper.paper_id)

            for ref in references[:10]:  # Limit to top 10 references for efficiency
                ref_id = ref["paperId"]
                ref_title = ref.get("title", "Unknown")

                cited_paper = db.query(Paper).filter(Paper.paper_id == ref_id).first()

                if not cited_paper:
                    # Insert lightweight structural node
                    cited_paper = Paper(
                        title=ref_title,
                        abstract="",
                        published="",
                        paper_id=ref_id
                    )
                    db.add(cited_paper)
                    db.commit()

                # Create citation edge
                existing = db.query(Citation).filter(
                    Citation.citing_paper_id == paper.id,
                    Citation.cited_paper_id == cited_paper.id
                ).first()

                if not existing:
                    new_edge = Citation(
                        citing_paper_id=paper.id,
                        cited_paper_id=cited_paper.id
                    )
                    db.add(new_edge)

            processed += 1
        except Exception as e:
            errors += 1
            print(f"Error processing paper '{paper.title}': {e}")
            db.rollback()
            continue

    db.commit()
    db.close()
    return {"processed": processed, "errors": errors}
