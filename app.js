/* IS Knowledge Search - app.js
 * Client-side fuzzy search over 1,110 IS knowledge items.
 *
 * Architecture (inspired by paper Section 7 + 4 reference papers):
 *   - Indexing: Fuse.js with weighted fields (paper specification)
 *   - Filtering: by knowledge type + chapter (DAVONI~1.PDF pattern)
 *   - Verbatim source citation: every result shows full source (paper contribution)
 *   - Detail modal: complete item metadata + keyphrases + example
 */

const STATE = {
  data: [],
  fuse: null,
  typeFilter: '',
  chapterFilter: '',
  // weighting mirrors paper Section 7 specification
  fuseOpts: {
    includeMatches: true,
    includeScore: true,
    threshold: 0.4,
    ignoreLocation: true,
    minMatchCharLength: 2,
    keys: [
      { name: 'name', weight: 0.4 },
      { name: 'content', weight: 0.3 },
      { name: 'keyphrase', weight: 0.15 },
      { name: 'related', weight: 0.1 },
      { name: 'chapter_name', weight: 0.05 },
    ],
  },
};

const TYPE_COLORS = {
  Concept: '#e3f2fd',
  Rule: '#ffebee',
  Method: '#e8f5e9',
  Problem: '#fff3e0',
  Function: '#f3e5f5',
  'Application Problem': '#fce4ec',
  Relation: '#e0f7fa',
};

// ----- Bootstrap -----
async function init() {
  try {
    const res = await fetch('./is_knowledge.json');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    STATE.data = await res.json();

    STATE.fuse = new Fuse(STATE.data, STATE.fuseOpts);

    buildTypeOptions();
    buildChapterOptions();
    buildTypeChips();
    runSearch();

    document.getElementById('q').addEventListener('input', debounce(runSearch, 150));
    document.getElementById('type-filter').addEventListener('change', e => {
      STATE.typeFilter = e.target.value;
      syncChips();
      runSearch();
    });
    document.getElementById('chapter-filter').addEventListener('change', e => {
      STATE.chapterFilter = e.target.value;
      runSearch();
    });
  } catch (err) {
    document.getElementById('result-summary').textContent = `Error loading data: ${err.message}`;
  }
}

// ----- UI builders -----
function buildTypeOptions() {
  const sel = document.getElementById('type-filter');
  const counts = countBy('type');
  for (const [type, n] of Object.entries(counts)) {
    const opt = document.createElement('option');
    opt.value = type;
    opt.textContent = `${type} (${n})`;
    sel.appendChild(opt);
  }
}

function buildChapterOptions() {
  const sel = document.getElementById('chapter-filter');
  const counts = countBy('chapter');
  for (const [ch, n] of Object.entries(counts).sort((a, b) => +a[0] - +b[0])) {
    const opt = document.createElement('option');
    opt.value = ch;
    opt.textContent = `Ch.${ch} (${n})`;
    sel.appendChild(opt);
  }
}

function buildTypeChips() {
  const wrap = document.getElementById('type-chips');
  const counts = countBy('type');
  const order = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);

  wrap.innerHTML = '';
  for (const type of order) {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'type-chip';
    chip.dataset.type = type;
    chip.innerHTML = `${type}<span class="badge-count">${counts[type]}</span>`;
    chip.addEventListener('click', () => {
      STATE.typeFilter = STATE.typeFilter === type ? '' : type;
      document.getElementById('type-filter').value = STATE.typeFilter;
      syncChips();
      runSearch();
    });
    wrap.appendChild(chip);
  }
}

function syncChips() {
  for (const el of document.querySelectorAll('.type-chip')) {
    el.classList.toggle('active', el.dataset.type === STATE.typeFilter);
  }
}

// ----- Search -----
function runSearch() {
  const q = document.getElementById('q').value.trim();
  let items;

  if (q) {
    items = STATE.fuse.search(q, { limit: 100 }).map(r => r.item);
  } else {
    items = STATE.data.slice();
  }

  if (STATE.typeFilter) items = items.filter(x => x.type === STATE.typeFilter);
  if (STATE.chapterFilter) items = items.filter(x => String(x.chapter) === STATE.chapterFilter);

  renderResults(items, q);
  const summary = document.getElementById('result-summary');
  summary.textContent = q
    ? `Showing ${items.length} of 1,110 items matching "${q}"${STATE.typeFilter ? ` (type: ${STATE.typeFilter})` : ''}${STATE.chapterFilter ? ` (Ch.${STATE.chapterFilter})` : ''}`
    : `Showing ${items.length} of 1,110 items${STATE.typeFilter ? ` (type: ${STATE.typeFilter})` : ''}${STATE.chapterFilter ? ` (Ch.${STATE.chapterFilter})` : ''}`;
}

function renderResults(items, query) {
  const root = document.getElementById('results');
  root.innerHTML = '';

  if (items.length === 0) {
    root.innerHTML = `
      <div class="col-12 no-results">
        <h5>No matches</h5>
        <p>Try a different keyword or clear filters.</p>
      </div>`;
    return;
  }

  for (const it of items) {
    const col = document.createElement('div');
    col.className = 'col-12 col-md-6 col-lg-4';
    col.innerHTML = `
      <article class="result-card" data-id="${it.id}">
        <span class="type-badge type-${slug(it.type)}">${it.type}</span>
        <div class="name">${highlight(it.name, query)}</div>
        <div class="chapter-tag">Ch.${it.chapter} · ${escapeHtml(it.chapter_name)} · §${escapeHtml(it.section_id)}</div>
        <div class="preview">${highlight(it.content, query)}</div>
        <div class="source">${escapeHtml(it.source)}</div>
      </article>`;
    col.querySelector('.result-card').addEventListener('click', () => openDetail(it));
    root.appendChild(col);
  }
}

// ----- Detail modal -----
function openDetail(it) {
  document.getElementById('detail-title').textContent = it.name;
  const badge = document.getElementById('detail-badge');
  badge.textContent = it.type;
  badge.style.background = TYPE_COLORS[it.type] || '#eee';
  badge.style.color = '#222';

  document.getElementById('detail-content').textContent = it.content || '—';
  document.getElementById('detail-keyphrase').textContent = it.keyphrase || '—';
  document.getElementById('detail-related').textContent = it.related || '—';
  document.getElementById('detail-example').textContent = it.example || '—';
  document.getElementById('detail-synonym').textContent = it.synonym || '—';
  document.getElementById('detail-abbr').textContent = it.abbreviation || '—';
  document.getElementById('detail-source').textContent = it.source;

  const modal = bootstrap.Modal.getOrCreateInstance(document.getElementById('detailModal'));
  modal.show();
}

// ----- Helpers -----
function countBy(field) {
  const out = {};
  for (const x of STATE.data) {
    const v = x[field] || 'Unknown';
    out[v] = (out[v] || 0) + 1;
  }
  return out;
}

function highlight(text, query) {
  if (!query || !text) return escapeHtml(text);
  const safe = escapeHtml(text);
  const tokens = query.split(/\s+/).filter(t => t.length >= 2);
  if (tokens.length === 0) return safe;
  const re = new RegExp(`(${tokens.map(escapeRegex).join('|')})`, 'gi');
  return safe.replace(re, '<mark>$1</mark>');
}

function escapeHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function slug(s) {
  return String(s || '').replace(/\s+/g, '');
}

function debounce(fn, ms) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
}

document.addEventListener('DOMContentLoaded', init);