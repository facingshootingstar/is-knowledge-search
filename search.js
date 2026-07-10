// IS Knowledge Search - JavaScript with FlexSearch (BM25-like scoring)

// FlexSearch Document Index with BM25-like scoring
// Configuration: tokenize 'forward', resolution 9, and depth weighting for relevance

let knowledgeData = [];
let searchIndex = null;

// Initialize the application
async function init() {
    try {
        // Load knowledge data
        const response = await fetch('knowledge.json');
        knowledgeData = await response.json();
        
        // Initialize FlexSearch Document index with BM25-like scoring
        // ponytail: using FlexSearch Document for multi-field indexing with relevance tuning
        searchIndex = new FlexSearch.Document({
            document: {
                id: 'id',
                index: ['name', 'content', 'type', 'keyphrase', 'related_keyphrases'],
                store: ['name', 'content', 'type', 'chapter', 'chapter_name', 'keyphrase', 'related_keyphrases', 'example', 'source', 'section_id', 'synonym', 'abbreviation']
            },
            tokenize: 'forward',      // forward matching for prefix search
            resolution: 9,             // higher resolution = more precise ranking (BM25-like)
            cache: true,               // cache index for performance
            depth: true                // depth weighting for better relevance
        });
        
        // Add all documents to the index
        knowledgeData.forEach((item, idx) => {
            searchIndex.add({
                id: idx,
                name: item.name || '',
                content: item.content || '',
                type: item.type || '',
                keyphrase: item.keyphrase || '',
                related_keyphrases: item.related_keyphrases || '',
                // store full item for rendering
                ...item
            });
        });
        
        // Initial render - show first 20 items
        renderResults(knowledgeData.slice(0, 20));
        updateResultCount(knowledgeData.length);
        
        // Setup event listeners
        setupEventListeners();
        
    } catch (error) {
        console.error('Error loading knowledge data:', error);
        document.getElementById('results').innerHTML = `
            <div class="col-12 text-center py-5">
                <div class="alert alert-danger">
                    Error loading knowledge data. Please refresh the page.
                </div>
            </div>
        `;
    }
}

// Setup event listeners
function setupEventListeners() {
    // Search input
    const searchInput = document.getElementById('searchInput');
    let debounceTimer;
    searchInput.addEventListener('input', (e) => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => performSearch(), 150);
    });
    
    // Type filter
    document.getElementById('typeFilter').addEventListener('change', performSearch);
    
    // Chapter filter
    document.getElementById('chapterFilter').addEventListener('change', performSearch);
    
    // Clear button
    document.getElementById('clearBtn').addEventListener('click', clearFilters);
}

// Perform search with filters using FlexSearch
function performSearch() {
    const searchTerm = document.getElementById('searchInput').value.trim();
    const typeFilter = document.getElementById('typeFilter').value;
    const chapterFilter = document.getElementById('chapterFilter').value;
    
    let results = [];
    const startTime = performance.now();
    
    // Apply FlexSearch if there's a search term (min 2 chars)
    if (searchTerm.length >= 2) {
        // Search across all indexed fields
        const searchResults = searchIndex.search(searchTerm, {
            limit: 200,        // get more results for filtering
            enrich: true       // include search metadata
        });
        
        // Aggregate and deduplicate results from all field searches
        const resultMap = new Map();
        
        searchResults.forEach(fieldResult => {
            if (fieldResult.result) {
                fieldResult.result.forEach(res => {
                    if (!resultMap.has(res.id)) {
                        resultMap.set(res.id, {
                            id: res.id,
                            doc: res.doc,
                            score: 1
                        });
                    } else {
                        // Increment score for multi-field matches (BM25-like boost)
                        resultMap.get(res.id).score++;
                    }
                });
            }
        });
        
        // Sort by score (higher = better match) and extract docs
        results = Array.from(resultMap.values())
            .sort((a, b) => b.score - a.score)
            .map(r => r.doc);
        
    } else {
        // No search term - show all data sorted by original order
        results = [...knowledgeData];
    }
    
    // Apply type filter
    if (typeFilter) {
        results = results.filter(item => item.type === typeFilter);
    }
    
    // Apply chapter filter
    if (chapterFilter) {
        const chapterNum = parseInt(chapterFilter);
        results = results.filter(item => item.chapter === chapterNum);
    }
    
    const searchTime = performance.now() - startTime;
    
    // Render results
    if (results.length > 0) {
        document.getElementById('noResults').classList.add('d-none');
        document.getElementById('results').classList.remove('d-none');
        document.getElementById('results').classList.add('result-col');
        renderResults(results.slice(0, 50)); // Limit to 50 for performance
    } else {
        document.getElementById('results').innerHTML = '';
        document.getElementById('results').classList.remove('result-col');
        document.getElementById('noResults').classList.remove('d-none');
    }
    
    updateResultCount(results.length, searchTime);
}

// Render results
function renderResults(items) {
    const resultsContainer = document.getElementById('results');
    resultsContainer.innerHTML = '';
    
    items.forEach((item, index) => {
        const card = createKnowledgeCard(item, index);
        resultsContainer.appendChild(card);
    });
}

// Create knowledge card
function createKnowledgeCard(item, index) {
    const col = document.createElement('div');
    col.className = 'col-12';
    
    const card = document.createElement('div');
    card.className = 'knowledge-card';
    card.style.animationDelay = `${index * 0.03}s`;
    
    // Type badge class
    const typeClass = (item.type || '').replace(/\s+/g, '-');
    
    // Truncate content if too long
    let content = item.content || '';
    if (content.length > 200) {
        content = content.substring(0, 200) + '...';
    }
    
    card.innerHTML = `
        <div class="card-header-custom">
            <h5 class="card-title">${escapeHtml(item.name)}</h5>
            <span class="badge type-badge type-${typeClass}">${escapeHtml(item.type)}</span>
        </div>
        <div class="card-body-custom">
            ${highlightSearchTerms(escapeHtml(content))}
        </div>
        ${item.related_keyphrases ? `
        <div class="related-keywords">
            ${item.related_keyphrases.split(',').map(k => 
                `<span class="keyword-tag">${escapeHtml(k.trim())}</span>`
            ).join('')}
        </div>
        ` : ''}
        <div class="card-footer-custom">
            <div class="chapter-info">
                <span class="badge bg-light text-dark">Ch. ${item.chapter}</span>
                ${item.section_id ? `<span class="section-id">${escapeHtml(item.section_id)}</span>` : ''}
            </div>
            <div class="source-info">
                <small>${escapeHtml(item.source || item.chapter_name)}</small>
            </div>
        </div>
    `;
    
    // Add click handler to show full content
    card.addEventListener('click', () => showFullContent(item));
    card.style.cursor = 'pointer';
    
    col.appendChild(card);
    return col;
}

// Show full content in modal
function showFullContent(item) {
    const modal = document.createElement('div');
    modal.className = 'modal fade';
    modal.id = 'contentModal';
    modal.tabIndex = -1;
    modal.innerHTML = `
        <div class="modal-dialog modal-lg modal-dialog-scrollable">
            <div class="modal-content">
                <div class="modal-header">
                    <h5 class="modal-title">${escapeHtml(item.name)}</h5>
                    <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                </div>
                <div class="modal-body">
                    <div class="mb-3">
                        <span class="badge type-badge type-${(item.type || '').replace(/\s+/g, '-')}">${escapeHtml(item.type)}</span>
                        <span class="badge bg-secondary">Chapter ${item.chapter}</span>
                    </div>
                    
                    <div class="card mb-3">
                        <div class="card-header bg-light">
                            <strong>Content</strong>
                        </div>
                        <div class="card-body">
                            ${escapeHtml(item.content || 'No content available')}
                        </div>
                    </div>
                    
                    ${item.example ? `
                    <div class="card mb-3">
                        <div class="card-header bg-light">
                            <strong>Example</strong>
                        </div>
                        <div class="card-body">
                            ${escapeHtml(item.example)}
                        </div>
                    </div>
                    ` : ''}
                    
                    ${item.keyphrase || item.related_keyphrases ? `
                    <div class="card mb-3">
                        <div class="card-header bg-light">
                            <strong>Keyphrases</strong>
                        </div>
                        <div class="card-body">
                            ${item.keyphrase ? `<p><strong>Original:</strong> ${escapeHtml(item.keyphrase)}</p>` : ''}
                            ${item.related_keyphrases ? `<p><strong>Related:</strong> ${escapeHtml(item.related_keyphrases)}</p>` : ''}
                        </div>
                    </div>
                    ` : ''}
                    
                    <div class="source-citation">
                        <strong>Source:</strong> ${escapeHtml(item.source || `Watson, Information Systems: A Global Text, Chapter ${item.chapter}`)}
                    </div>
                    
                    ${item.synonym || item.abbreviation ? `
                    <div class="mt-3">
                        ${item.synonym ? `<p><strong>Synonym:</strong> ${escapeHtml(item.synonym)}</p>` : ''}
                        ${item.abbreviation ? `<p><strong>Abbreviation:</strong> ${escapeHtml(item.abbreviation)}</p>` : ''}
                    </div>
                    ` : ''}
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Close</button>
                </div>
            </div>
        </div>
    `;
    
    // Remove existing modal if any
    const existingModal = document.getElementById('contentModal');
    if (existingModal) {
        existingModal.remove();
    }
    
    document.body.appendChild(modal);
    
    // Initialize and show modal
    const bsModal = new bootstrap.Modal(modal);
    modal.addEventListener('hidden.bs.modal', () => modal.remove());
    bsModal.show();
}

// Highlight search terms in text
function highlightSearchTerms(text) {
    const searchTerm = document.getElementById('searchInput').value.trim();
    if (!searchTerm || searchTerm.length < 2) return text;
    
    const terms = searchTerm.split(/\s+/).filter(t => t.length >= 2);
    let result = text;
    
    terms.forEach(term => {
        const regex = new RegExp(`(${escapeRegex(term)})`, 'gi');
        result = result.replace(regex, '<span class="highlight">$1</span>');
    });
    
    return result;
}

// Update result count display
function updateResultCount(count, searchTime = null) {
    const countElement = document.getElementById('resultCount');
    const timeElement = document.getElementById('searchTime');
    
    countElement.textContent = `${count.toLocaleString()} result${count !== 1 ? 's' : ''}`;
    
    if (searchTime !== null) {
        timeElement.textContent = `in ${searchTime.toFixed(1)}ms`;
    } else {
        timeElement.textContent = '';
    }
}

// Clear all filters
function clearFilters() {
    document.getElementById('searchInput').value = '';
    document.getElementById('typeFilter').value = '';
    document.getElementById('chapterFilter').value = '';
    performSearch();
}

// Utility: Escape HTML
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Utility: Escape regex special characters
function escapeRegex(string) {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Initialize on DOM ready
document.addEventListener('DOMContentLoaded', init);
