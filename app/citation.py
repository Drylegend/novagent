import requests
import os

S2_API_KEY = os.getenv("S2_API_KEY")

BASE_SEARCH_URL = "https://api.semanticscholar.org/graph/v1/paper/search"
BASE_PAPER_URL = "https://api.semanticscholar.org/graph/v1/paper/"

headers = {
    "x-api-key": S2_API_KEY
}


def get_paper_id(title):
    params = {
        "query": title,
        "limit": 1,
        "fields": "paperId"
    }

    response = requests.get(BASE_SEARCH_URL, headers=headers, params=params)

    if response.status_code != 200:
        return None

    data = response.json()

    if "data" not in data or len(data["data"]) == 0:
        return None

    return data["data"][0].get("paperId")


def get_references(paper_id):
    url = f"{BASE_PAPER_URL}{paper_id}"

    params = {
        "fields": "references.paperId,references.title"
    }

    response = requests.get(url, headers=headers, params=params)

    if response.status_code != 200:
        return []

    data = response.json()

    references = data.get("references", [])

    return [
        {
            "paperId": ref.get("paperId"),
            "title": ref.get("title")
        }
        for ref in references if ref.get("paperId")
    ]

