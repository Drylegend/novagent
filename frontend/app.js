import { fetchNovagentSearch, fetchGraphData, fetchPaperCount } from './api.js';

const body = document.body;
const themeBtn = document.getElementById('theme-toggle');
const homeView = document.getElementById('home-view');
const resultsView = document.getElementById('results-view');
const heroForm = document.getElementById('hero-search-form');
const heroInput = document.getElementById('hero-input');
const navForm = document.getElementById('nav-search-form');
const navInput = document.getElementById('nav-search-input');
const paperList = document.getElementById('paper-list');
const loadingState = document.getElementById('loading-state');
const emptyState = document.getElementById('empty-state');
const canvas = document.getElementById('graphCanvas');
const sortSelect = document.getElementById('sort-select');
const popup = document.getElementById('selected-popup');
const queryText = document.getElementById('query-text');
const matchCount = document.getElementById('match-count');

let isDark = localStorage.getItem('novagent_theme') === 'dark';
let currentPapers = [];
let graphData = null;
let selectedIdx = null;
let currentQuery = '';

// Theme
function applyTheme() {
    body.setAttribute('data-theme', isDark ? 'dark' : 'light');
    themeBtn.textContent = isDark ? '☀' : '☾';
    localStorage.setItem('novagent_theme', isDark ? 'dark' : 'light');
    if (graphData) drawGraph();
    drawPreview();
}
themeBtn.addEventListener('click', () => { isDark = !isDark; applyTheme(); });
applyTheme();

// DB count
(async () => {
    try { const c = await fetchPaperCount(); } catch(e) {}
})();

// CTA
document.getElementById('cta-start-btn')?.addEventListener('click', () => { heroInput.focus(); window.scrollTo({top:0,behavior:'smooth'}); });

// Search events
heroForm.addEventListener('submit', e => { e.preventDefault(); handleSearch(heroInput.value.trim()); });
navForm.addEventListener('submit', e => { e.preventDefault(); handleSearch(navInput.value.trim()); });
document.querySelectorAll('.hint-chip').forEach(c => c.addEventListener('click', () => handleSearch(c.dataset.query)));

// Popup close
document.getElementById('popup-close')?.addEventListener('click', () => {
    popup.classList.add('section-hidden');
    selectedIdx = null;
    document.querySelectorAll('.paper-card').forEach(c => c.classList.remove('selected'));
    drawGraph();
});

async function handleSearch(query) {
    if (!query) return;
    currentQuery = query;
    homeView.classList.remove('section-active'); homeView.classList.add('section-hidden');
    resultsView.classList.remove('section-hidden'); resultsView.classList.add('section-active');
    navInput.value = query; heroInput.value = query;
    queryText.textContent = `"${query}"`;

    paperList.innerHTML = '';
    loadingState.classList.remove('section-hidden');
    emptyState.classList.add('section-hidden');
    popup.classList.add('section-hidden');
    currentPapers = []; graphData = null; selectedIdx = null;
    drawGraph();

    try {
        const [papers, graph] = await Promise.all([
            fetchNovagentSearch(query, 10),
            fetchGraphData(query, 10)
        ]);
        currentPapers = papers || [];
        graphData = graph || null;
        loadingState.classList.add('section-hidden');

        if (currentPapers.length === 0) {
            emptyState.classList.remove('section-hidden');
            matchCount.textContent = '0';
        } else {
            matchCount.textContent = currentPapers.length;
            renderPapers(currentPapers);
            drawGraph();
        }
    } catch (err) {
        loadingState.classList.add('section-hidden');
        paperList.innerHTML = '<div class="state-msg">Backend offline. Start with: uvicorn app.main:app --port 8001</div>';
        console.error(err);
    }
}

// Sort
sortSelect.addEventListener('change', () => {
    currentPapers.sort((a, b) => (b[sortSelect.value] || 0) - (a[sortSelect.value] || 0));
    renderPapers(currentPapers);
});

// Render papers (Stitch style with match bars)
function renderPapers(papers) {
    paperList.innerHTML = papers.map((p, i) => {
        const matchPct = Math.round((p.final_score || 0) * 100);
        const semPct = Math.round((p.semantic_score || 0) * 100);
        const pubYear = p.published ? String(p.published).substring(0,4) : '';
        const venue = pubYear ? `SOURCE · ${pubYear}` : 'SOURCE';
        let fillColor = 'var(--node-low)';
        if (matchPct >= 20) fillColor = 'var(--node-high)';
        else if (matchPct >= 12) fillColor = 'var(--node-mid)';

        return `
        <div class="paper-card${selectedIdx===i?' selected':''}" data-idx="${i}">
          <div class="paper-venue">${venue}</div>
          <div class="paper-title">${p.title||'Untitled'}</div>
          <div class="paper-match-row">
            <span class="match-label">Match</span>
            <div class="match-bar"><div class="match-fill" style="width:${semPct}%;background:${fillColor}"></div></div>
            <span class="match-pct" style="color:${fillColor}">${semPct}%</span>
          </div>
          <div class="paper-actions">
            <button class="paper-action-btn">📌</button>
            <button class="paper-action-btn">↗</button>
            <button class="paper-action-btn details-btn" data-idx="${i}">Details</button>
          </div>
        </div>`;
    }).join('');

    document.querySelectorAll('.paper-card').forEach(card => {
        card.addEventListener('click', () => selectPaper(parseInt(card.dataset.idx)));
    });
}

function selectPaper(idx) {
    selectedIdx = idx;
    document.querySelectorAll('.paper-card').forEach(c => c.classList.remove('selected'));
    const el = document.querySelector(`[data-idx="${idx}"]`);
    if (el) { el.classList.add('selected'); el.scrollIntoView({behavior:'smooth',block:'nearest'}); }
    updatePopup();
    drawGraph();
}

function updatePopup() {
    if (selectedIdx === null || !currentPapers[selectedIdx]) { popup.classList.add('section-hidden'); return; }
    const p = currentPapers[selectedIdx];
    popup.classList.remove('section-hidden');
    document.getElementById('popup-title').textContent = p.title || 'Untitled';
    document.getElementById('popup-abstract').textContent = p.abstract || 'No abstract.';
    document.getElementById('popup-score').textContent = `Score ${(p.final_score||0).toFixed(3)}`;
    document.getElementById('popup-citations').textContent = `Sem: ${Math.round((p.semantic_score||0)*100)}%`;
}

// ========== GRAPH WITH DYNAMIC DISTANCES ==========
function drawGraph() {
    if (!canvas || canvas.offsetParent === null) return;
    const container = document.getElementById('canvas-container');
    const w = container.offsetWidth || 600;
    const h = container.offsetHeight || 400;
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);

    const dark = isDark;
    const highC = dark ? '#34D399' : '#1A9A8A';
    const midC = dark ? '#60A5FA' : '#3B82F6';
    const lowC = dark ? '#FBBF24' : '#F59E0B';
    const centerC = dark ? '#818CF8' : '#6C5CE7';
    const txtC = dark ? '#8B95B0' : '#5A6178';
    const lineC = dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
    const bgGrid = dark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)';

    const cx = w / 2;
    const cy = h / 2;
    const maxR = Math.min(w, h) / 2 - 40;

    if (!graphData || !graphData.nodes || graphData.nodes.length <= 1) {
        ctx.fillStyle = txtC; ctx.font = '13px Inter,sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('Search to see paper map', cx, cy);
        return;
    }

    const paperNodes = graphData.nodes.filter(n => n.type === 'paper');

    // Concentric distance rings
    const rings = [0.25, 0.5, 0.75, 1.0];
    rings.forEach(r => {
        ctx.beginPath(); ctx.arc(cx, cy, maxR * r, 0, Math.PI * 2);
        ctx.strokeStyle = bgGrid; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = txtC; ctx.font = '9px Inter,sans-serif'; ctx.textAlign = 'left';
        ctx.fillText((r).toFixed(2), cx + maxR * r + 4, cy - 4);
    });

    // Find min/max distance for DYNAMIC scaling
    let minDist = Infinity, maxDist = -Infinity;
    paperNodes.forEach(n => {
        const d = n.distance || 0.5;
        if (d < minDist) minDist = d;
        if (d > maxDist) maxDist = d;
    });
    const distRange = maxDist - minDist || 1;

    // Position nodes with DYNAMIC radius based on actual distance
    const positions = [];
    paperNodes.forEach((node, i) => {
        const rawDist = node.distance || 0.5;
        // Normalize distance to 0.1-1.0 range for visual spread
        const normalizedDist = 0.1 + ((rawDist - minDist) / distRange) * 0.9;
        const radius = normalizedDist * maxR;

        // Spread angles with golden angle for even distribution
        const goldenAngle = Math.PI * (3 - Math.sqrt(5));
        const angle = i * goldenAngle - Math.PI / 2;

        const x = cx + radius * Math.cos(angle);
        const y = cy + radius * Math.sin(angle);
        positions.push({ x, y, node, idx: i, radius, normalizedDist });
    });

    // Draw edges (lines from center to each node)
    positions.forEach(p => {
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(p.x, p.y);
        ctx.strokeStyle = lineC; ctx.lineWidth = 1; ctx.stroke();
    });

    // Draw nodes
    positions.forEach(p => {
        const score = p.node.final_score || 0;
        const pct = score * 100;
        let color = lowC;
        if (pct >= 20) color = highC;
        else if (pct >= 12) color = midC;

        const isSel = selectedIdx === p.idx;
        const nodeR = isSel ? 12 : (pct >= 20 ? 9 : pct >= 12 ? 7 : 5);

        // Glow for selected
        if (isSel) {
            ctx.beginPath(); ctx.arc(p.x, p.y, nodeR + 8, 0, Math.PI*2);
            ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.globalAlpha = 0.4; ctx.stroke(); ctx.globalAlpha = 1;
        }

        // Node
        ctx.beginPath(); ctx.arc(p.x, p.y, nodeR, 0, Math.PI*2);
        ctx.fillStyle = color; ctx.globalAlpha = isSel ? 1 : 0.85; ctx.fill(); ctx.globalAlpha = 1;

        // Label number
        ctx.font = `bold ${isSel?'11':'9'}px Inter,sans-serif`;
        ctx.fillStyle = isSel ? color : txtC;
        ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
        ctx.fillText(`${p.idx+1}`, p.x, p.y - nodeR - 4);

        // Show title for selected
        if (isSel) {
            const title = (p.node.label || '').substring(0, 40) + (p.node.label?.length > 40 ? '...' : '');
            ctx.font = '500 10px Inter,sans-serif';
            ctx.fillStyle = txtC; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
            ctx.fillText(title, p.x, p.y + nodeR + 6);
        }
    });

    // Center "YOUR QUERY" node
    ctx.beginPath(); ctx.arc(cx, cy, 20, 0, Math.PI*2);
    ctx.fillStyle = centerC; ctx.fill();

    // Outer ring
    ctx.beginPath(); ctx.arc(cx, cy, 28, 0, Math.PI*2);
    ctx.strokeStyle = centerC; ctx.globalAlpha = 0.2; ctx.lineWidth = 1.5; ctx.stroke(); ctx.globalAlpha = 1;

    // Diamond shape inside center
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.PI/4);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5;
    ctx.strokeRect(-6, -6, 12, 12);
    ctx.restore();

    ctx.font = 'bold 7px Inter,sans-serif'; ctx.fillStyle = '#fff';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('YOUR QUERY', cx, cy + 14);
}

// Canvas click
canvas.addEventListener('click', e => {
    if (!graphData?.nodes) return;
    const rect = canvas.getBoundingClientRect();
    const sx = canvas.width / rect.width, sy = canvas.height / rect.height;
    const mx = (e.clientX - rect.left) * sx, my = (e.clientY - rect.top) * sy;

    const cx = canvas.width/2, cy = canvas.height/2;
    const maxR = Math.min(canvas.width, canvas.height)/2 - 40;
    const paperNodes = graphData.nodes.filter(n => n.type === 'paper');

    let minDist = Infinity, maxDist = -Infinity;
    paperNodes.forEach(n => { const d = n.distance||0.5; if(d<minDist)minDist=d; if(d>maxDist)maxDist=d; });
    const distRange = maxDist - minDist || 1;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));

    for (let i = 0; i < paperNodes.length; i++) {
        const rawDist = paperNodes[i].distance || 0.5;
        const nd = 0.1 + ((rawDist - minDist) / distRange) * 0.9;
        const r = nd * maxR;
        const a = i * goldenAngle - Math.PI/2;
        const nx = cx + r * Math.cos(a), ny = cy + r * Math.sin(a);
        if (Math.sqrt((mx-nx)**2 + (my-ny)**2) < 18) { selectPaper(i); return; }
    }
});

// Preview graph (home page)
function drawPreview() {
    const pc = document.getElementById('previewCanvas');
    if (!pc) return;
    const w = pc.parentElement.offsetWidth || 300, h = 200;
    pc.width = w; pc.height = h;
    const ctx = pc.getContext('2d');
    ctx.clearRect(0,0,w,h);
    const cx=w/2,cy=h/2;
    const color = '#1A9A8A';

    // Random scatter dots
    for(let i=0;i<40;i++){
        const x=cx+(Math.random()-0.5)*w*0.8, y=cy+(Math.random()-0.5)*h*0.8;
        ctx.beginPath(); ctx.arc(x,y,2+Math.random()*3,0,Math.PI*2);
        ctx.fillStyle=color; ctx.globalAlpha=0.2+Math.random()*0.5; ctx.fill();
        if(Math.random()>0.6){
            ctx.beginPath(); ctx.moveTo(cx,cy); ctx.lineTo(x,y);
            ctx.strokeStyle=color; ctx.globalAlpha=0.08; ctx.lineWidth=0.5; ctx.stroke();
        }
        ctx.globalAlpha=1;
    }
    ctx.beginPath(); ctx.arc(cx,cy,6,0,Math.PI*2); ctx.fillStyle=color; ctx.fill();
}
setTimeout(drawPreview, 100);

// Resize
window.addEventListener('resize', () => {
    if (!resultsView.classList.contains('section-hidden')) drawGraph();
    drawPreview();
});

// Filter UI
document.getElementById('year-range')?.addEventListener('input', function() {
    document.getElementById('year-val').textContent = this.value;
});
document.querySelectorAll('.filter-chip').forEach(chip => {
    chip.addEventListener('click', function() {
        this.parentElement.querySelectorAll('.filter-chip').forEach(s => s.classList.remove('on'));
        this.classList.add('on');
    });
});

// Nav → home
document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', function() {
        document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
        this.classList.add('active');
        if (this.dataset.view === 'search') {
            resultsView.classList.add('section-hidden');
            homeView.classList.remove('section-hidden'); homeView.classList.add('section-active');
        }
    });
});
