import spacy

nlp = spacy.load("en_core_web_sm")

def extract_keywords(text):
    doc = nlp(text.lower())

    keywords = set()

    for token in doc:
        if token.pos_ in ["NOUN", "PROPN"]:
            if not token.is_stop and token.is_alpha:
                keywords.add(token.lemma_)

    return keywords
