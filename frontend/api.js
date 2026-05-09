const BASE_URL = "http://127.0.0.1:8001";

/**
 * Fetches papers using novagent_search (DB first, arXiv if needed).
 * @param {string} query The search query string.
 * @param {number} topK Number of results to return.
 * @returns {Promise<Array>} Array of paper objects with scores.
 */
export async function fetchNovagentSearch(query, topK = 10) {
    const res = await fetch(`${BASE_URL}/novagent_search?query=${encodeURIComponent(query)}&top_k=${topK}`);
    if (!res.ok) throw new Error(`API error: ${res.status}`);
    const data = await res.json();
    return data.results || [];
}

/**
 * Fetches papers using semantic_search (DB only).
 * @param {string} query The search query string.
 * @param {number} topK Number of results to return.
 * @returns {Promise<Array>} Array of paper objects with scores.
 */
export async function fetchSemanticSearch(query, topK = 10) {
    const res = await fetch(`${BASE_URL}/semantic_search?query=${encodeURIComponent(query)}&top_k=${topK}`);
    if (!res.ok) throw new Error(`API error: ${res.status}`);
    const data = await res.json();
    return data.results || [];
}

/**
 * Fetches graph data with distance from query based on final_score.
 * @param {string} query The search query string.
 * @param {number} topK Number of results.
 * @returns {Promise<Object>} { nodes: [...], edges: [...] }
 */
export async function fetchGraphData(query, topK = 10) {
    const res = await fetch(`${BASE_URL}/graph_data?query=${encodeURIComponent(query)}&top_k=${topK}`);
    if (!res.ok) throw new Error(`API error: ${res.status}`);
    return await res.json();
}

/**
 * Fetches total paper count from DB.
 * @returns {Promise<number>}
 */
export async function fetchPaperCount() {
    const res = await fetch(`${BASE_URL}/count`);
    if (!res.ok) throw new Error(`API error: ${res.status}`);
    const data = await res.json();
    return data.total_papers || 0;
}

/**
 * Fetches papers from arXiv via /search endpoint.
 * @param {string} query The search query string.
 * @returns {Promise<Array>} Array of paper objects.
 */
export async function fetchArxivSearch(query) {
    const res = await fetch(`${BASE_URL}/search?query=${encodeURIComponent(query)}`);
    if (!res.ok) throw new Error(`API error: ${res.status}`);
    const data = await res.json();
    return data.results || [];
}
