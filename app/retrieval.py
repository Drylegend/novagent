import requests
import xml.etree.ElementTree as ET

ARXIV_API_URL = "http://export.arxiv.org/api/query"

def search_arxiv(query: str, max_results: int = 10):

    # Split query into words
    words = query.split()

    # Build AND-based search
    search_terms = " AND ".join([f"all:{word}" for word in words])

    params = {
        "search_query": search_terms,
        "start": 0,
        "max_results": max_results
    }

    response = requests.get(ARXIV_API_URL, params=params)

    if response.status_code != 200:
        raise Exception(f"arXiv API error: {response.status_code}")

    root = ET.fromstring(response.text)

    namespace = {"atom": "http://www.w3.org/2005/Atom"}

    papers = []

    for entry in root.findall("atom:entry", namespace):
        title = entry.find("atom:title", namespace)
        summary = entry.find("atom:summary", namespace)
        published = entry.find("atom:published", namespace)

        papers.append({
            "title": title.text.strip() if title is not None else "",
            "abstract": summary.text.strip() if summary is not None else "",
            "published": published.text if published is not None else ""
        })

    return papers
