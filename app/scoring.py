from datetime import datetime

def recency_score(published_date: str):
    try:
        year = int(published_date[:4])
        current_year = datetime.now().year

        age = current_year - year
        score = 1 / (1 + age)

        return score
    except:
        return 0.0

def novelty_risk_score(similarity_score):
    # High similarity means high duplication risk
    return similarity_score

def method_overlap_score(query_keywords, paper_keywords):
    intersection = query_keywords.intersection(paper_keywords)
    union = query_keywords.union(paper_keywords)

    if len(union) == 0:
        return 0.0

    return len(intersection) / len(union)
