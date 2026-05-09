"""NOVAGENT Full Test Suite — Tests all backend endpoints and reports results."""
import requests
import json
import time

BASE = "http://127.0.0.1:8001"
results = []

def test(name, fn):
    try:
        start = time.time()
        result = fn()
        elapsed = round(time.time() - start, 2)
        results.append({"name": name, "status": "PASS", "time": elapsed, "detail": result})
        print(f"  PASS  {name} ({elapsed}s)")
    except Exception as e:
        results.append({"name": name, "status": "FAIL", "time": 0, "detail": str(e)})
        print(f"  FAIL  {name}: {e}")

# --- BACKEND API TESTS ---
print("\n=== BACKEND API TESTS ===\n")

def test_home():
    r = requests.get(f"{BASE}/", timeout=10)
    assert r.status_code == 200
    d = r.json()
    assert "message" in d
    return d

def test_count():
    r = requests.get(f"{BASE}/count", timeout=10)
    assert r.status_code == 200
    d = r.json()
    assert "total_papers" in d
    assert d["total_papers"] > 0
    return f"{d['total_papers']} papers in DB"

def test_semantic_search():
    r = requests.get(f"{BASE}/semantic_search", params={"query": "deep learning", "top_k": 5}, timeout=60)
    assert r.status_code == 200
    d = r.json()
    assert "results" in d
    papers = d["results"]
    assert len(papers) > 0
    # Check required fields
    p = papers[0]
    for field in ["title", "abstract", "semantic_score", "final_score"]:
        assert field in p, f"Missing field: {field}"
    titles = [pp["title"][:50] for pp in papers]
    return f"{len(papers)} papers. Top: {titles[0]}"

def test_novagent_search():
    r = requests.get(f"{BASE}/novagent_search", params={"query": "physics", "top_k": 5}, timeout=120)
    assert r.status_code == 200
    d = r.json()
    assert "results" in d
    papers = d["results"]
    assert len(papers) > 0
    return f"{len(papers)} papers returned"

def test_graph_data():
    r = requests.get(f"{BASE}/graph_data", params={"query": "machine learning", "top_k": 5}, timeout=60)
    assert r.status_code == 200
    d = r.json()
    assert "nodes" in d
    assert "edges" in d
    nodes = d["nodes"]
    # First node should be the query
    assert nodes[0]["type"] == "query"
    assert nodes[0]["distance"] == 0.0
    # Paper nodes should have distances
    paper_nodes = [n for n in nodes if n["type"] == "paper"]
    assert len(paper_nodes) > 0
    distances = [n["distance"] for n in paper_nodes]
    # Check distances are DIFFERENT (not all same)
    unique_dists = len(set(distances))
    all_same = unique_dists == 1
    return f"{len(paper_nodes)} paper nodes, {unique_dists} unique distances, all_same={all_same}, range=[{min(distances):.4f}, {max(distances):.4f}]"

def test_graph_distance_ordering():
    r = requests.get(f"{BASE}/graph_data", params={"query": "neural networks", "top_k": 10}, timeout=60)
    d = r.json()
    paper_nodes = [n for n in d["nodes"] if n["type"] == "paper"]
    distances = [n["distance"] for n in paper_nodes]
    scores = [n["final_score"] for n in paper_nodes]
    # distance should be 1 - final_score
    for i, n in enumerate(paper_nodes):
        expected_dist = round(1.0 - n["final_score"], 4)
        actual_dist = n["distance"]
        assert abs(expected_dist - actual_dist) < 0.001, f"Node {i}: expected dist {expected_dist}, got {actual_dist}"
    return f"All {len(paper_nodes)} nodes have correct distance = 1 - final_score"

def test_search_arxiv():
    r = requests.get(f"{BASE}/search", params={"query": "quantum computing"}, timeout=60)
    assert r.status_code == 200
    d = r.json()
    assert "results" in d
    papers = d["results"]
    assert len(papers) > 0
    for p in papers:
        assert "title" in p
        assert "abstract" in p
        assert len(p["abstract"]) > 10, "Abstract too short or empty"
    return f"{len(papers)} papers from arXiv, all have abstracts"

def test_centrality():
    r = requests.get(f"{BASE}/centrality", timeout=30)
    assert r.status_code == 200
    return f"Centrality returned: {type(r.json())}"

def test_semantic_no_ghosts():
    """Verify ghost papers (empty abstracts) don't appear in results."""
    r = requests.get(f"{BASE}/semantic_search", params={"query": "test", "top_k": 20}, timeout=60)
    d = r.json()
    for p in d["results"]:
        assert p.get("abstract", "") != "", f"Ghost paper found: {p.get('title')}"
    return f"0 ghost papers in {len(d['results'])} results"

def test_cors():
    r = requests.options(f"{BASE}/semantic_search", headers={"Origin": "http://localhost:8080", "Access-Control-Request-Method": "GET"})
    cors_header = r.headers.get("access-control-allow-origin", "")
    assert cors_header == "*", f"CORS header: {cors_header}"
    return f"CORS: access-control-allow-origin = *"

test("GET /", test_home)
test("GET /count", test_count)
test("GET /semantic_search", test_semantic_search)
test("GET /novagent_search", test_novagent_search)
test("GET /graph_data", test_graph_data)
test("GET /graph_data distance ordering", test_graph_distance_ordering)
test("GET /search (arXiv)", test_search_arxiv)
test("GET /centrality", test_centrality)
test("Semantic: no ghost papers", test_semantic_no_ghosts)
test("CORS headers", test_cors)

# --- SUMMARY ---
print("\n=== SUMMARY ===\n")
passed = sum(1 for r in results if r["status"] == "PASS")
failed = sum(1 for r in results if r["status"] == "FAIL")
print(f"Passed: {passed}/{len(results)}")
print(f"Failed: {failed}/{len(results)}")

# Write JSON for report generation
with open("test_results.json", "w") as f:
    json.dump(results, f, indent=2)

print("\nResults saved to test_results.json")
