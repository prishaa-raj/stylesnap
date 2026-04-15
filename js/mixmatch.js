// ===== MIX & MATCH MODULE =====

const MAX_SESSION = 3;
let mixCount = parseInt(sessionStorage.getItem('mixCount') || '0');
let current  = null;

// ── Session tracking ──────────────────────────────────────────────────────────
// rejectedThisSession: pairs/fulls the user explicitly rejected — never show again this session
let rejectedThisSession = JSON.parse(sessionStorage.getItem('rejectedCombos') || '[]');
// sessionHistory: ALL outfits generated this session (so user can go back and wear a previous one)
let sessionHistory = JSON.parse(sessionStorage.getItem('sessionHistory') || '[]');

// ── COLOUR COMPATIBILITY MAP ──────────────────────────────────────────────────
const COLOR_COMPAT = {
  Black:       ['White','Grey','Light Grey','Red','Pink','Blue','Light Blue','Navy','Beige','Cream','Lavender','Crimson','Hot Pink','Mint','Olive','Maroon'],
  White:       ['Black','Navy','Blue','Dark Blue','Red','Green','Olive','Brown','Grey','Maroon','Mustard','Crimson'],
  Grey:        ['Black','White','Dark Grey','Light Grey','Blue','Navy','Pink','Lavender','Maroon','Red'],
  'Light Grey':['Black','White','Grey','Navy','Blue','Lavender','Pink','Maroon'],
  'Dark Grey': ['White','Light Grey','Blue','Pink','Red','Lavender'],
  Navy:        ['White','Cream','Beige','Light Blue','Grey','Light Grey','Red','Orange','Mustard'],
  Blue:        ['White','Cream','Beige','Grey','Light Grey','Brown','Navy','Dark Blue','Olive'],
  'Light Blue':['White','Navy','Dark Blue','Grey','Beige','Brown','Cream'],
  'Dark Blue': ['White','Cream','Beige','Light Blue','Grey','Orange','Mustard'],
  Red:         ['Black','White','Navy','Grey','Beige','Cream','Dark Grey'],
  Maroon:      ['White','Cream','Beige','Grey','Light Grey','Black','Olive','Mustard'],
  Crimson:     ['Black','White','Grey','Beige','Navy'],
  Green:       ['White','Cream','Beige','Brown','Navy','Black','Olive','Mustard'],
  Olive:       ['White','Cream','Beige','Brown','Black','Navy','Maroon','Mustard'],
  Mint:        ['White','Navy','Dark Blue','Grey','Beige'],
  Yellow:      ['White','Black','Navy','Grey','Brown'],
  Mustard:     ['White','Black','Navy','Brown','Olive','Maroon','Dark Grey'],
  Pink:        ['White','Black','Grey','Navy','Lavender','Beige','Cream','Light Blue'],
  'Hot Pink':  ['Black','White','Navy','Grey','Dark Grey'],
  Purple:      ['White','Black','Grey','Beige','Cream','Lavender'],
  Lavender:    ['White','Black','Grey','Purple','Light Blue','Pink','Beige'],
  Orange:      ['White','Black','Navy','Dark Blue','Brown','Beige','Cream'],
  Peach:       ['White','Beige','Cream','Brown','Olive','Navy'],
  Brown:       ['White','Cream','Beige','Green','Olive','Orange','Mustard','Peach'],
  Chocolate:   ['White','Cream','Beige','Mustard','Orange','Mint'],
  Beige:       ['White','Brown','Olive','Maroon','Navy','Blue','Green','Chocolate','Mustard'],
  Cream:       ['Brown','Navy','Maroon','Olive','Green','Chocolate','Mustard'],
  'Multi Color':['Black','White','Grey','Navy','Beige','Cream']
};

function getCompatScore(c1, c2) {
  if (!c1 || !c2) return 0;
  if (c1 === c2) return 1;
  const a = COLOR_COMPAT[c1] || [], b = COLOR_COMPAT[c2] || [];
  if (a.includes(c2) || b.includes(c1)) return 10;
  return a.filter(c => b.includes(c)).length > 0 ? 5 : 2;
}

// ── helper: build a rejection key from an outfit object ──────────────────────
function outfitKey(outfit) {
  if (outfit.type === 'pair') return `pair__${outfit.top.id}__${outfit.bottom.id}`;
  return `full__${outfit.full.id}`;
}

function saveRejected() {
  sessionStorage.setItem('rejectedCombos', JSON.stringify(rejectedThisSession));
}
function saveSessionHistory() {
  sessionStorage.setItem('sessionHistory', JSON.stringify(sessionHistory));
}

// ── INIT ──────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  updateSessionUI();
  populateAnchorList();
  document.getElementById('generateBtn').onclick = generate;

  // If there's a session history already (page reload), show the previous panel
  if (sessionHistory.length > 0) renderPreviousPanel();
});

// ── SESSION UI ────────────────────────────────────────────────────────────────
function updateSessionUI() {
  const left   = Math.max(0, MAX_SESSION - mixCount);
  const numEl  = document.getElementById('attemptsLeft');
  const pill   = document.getElementById('sessionPill');
  const locked = document.getElementById('lockedMsg');
  const btn    = document.getElementById('generateBtn');

  numEl.textContent = left;
  if (left === 0) {
    numEl.style.color = 'var(--danger)';
    if (pill) pill.style.borderColor = 'rgba(200,56,56,.3)';
    locked.style.display = 'block';
    btn.disabled = true;
  } else if (left === 1) {
    numEl.style.color = 'var(--terra)';
  }
}

// ── POPULATE ANCHOR LIST ──────────────────────────────────────────────────────
function populateAnchorList() {
  const clothes = JSON.parse(localStorage.getItem(getUserKey('clothes'))) || [];
  const sel = document.getElementById('anchorPiece');
  sel.innerHTML = '<option value="">None — generate freely</option>';

  const tops    = clothes.filter(c => TOP_CATS.includes(c.category));
  const bottoms = clothes.filter(c => BOTTOM_CATS.includes(c.category));

  if (tops.length) {
    const g = document.createElement('optgroup'); g.label = 'Tops';
    tops.forEach(c => { const o = document.createElement('option'); o.value = c.id; o.textContent = `${c.category} — ${c.color}`; g.appendChild(o); });
    sel.appendChild(g);
  }
  if (bottoms.length) {
    const g = document.createElement('optgroup'); g.label = 'Bottoms';
    bottoms.forEach(c => { const o = document.createElement('option'); o.value = c.id; o.textContent = `${c.category} — ${c.color}`; g.appendChild(o); });
    sel.appendChild(g);
  }
}

// ── GENERATE ──────────────────────────────────────────────────────────────────
function generate() {
  if (mixCount >= MAX_SESSION) {
    showToast('Session limit reached. Log out and back in for more.', 'error');
    return;
  }

  const occasion  = document.getElementById('occasionFilter').value;
  const topCat    = document.getElementById('categoryFilter').value;
  const bottomCat = document.getElementById('bottomFilter').value;
  const anchorId  = parseInt(document.getElementById('anchorPiece').value) || null;

  const clothes = JSON.parse(localStorage.getItem(getUserKey('clothes'))) || [];
  if (!clothes.length) { showToast('Add clothes to your wardrobe first!', 'error'); return; }

  // ── Build exclusion sets ──────────────────────────────────────────────────
  const history = JSON.parse(localStorage.getItem(getUserKey('outfitHistory'))) || [];

  // Already worn (ever saved to history)
  const wornPairs = new Set(
    history.filter(h => h.type === 'pair' && h.top?.id && h.bottom?.id)
           .map(h => `${h.top.id}__${h.bottom.id}`)
  );
  const wornFulls = new Set(
    history.filter(h => h.type === 'full' && h.full?.id).map(h => h.full.id)
  );

  // Rejected this session
  const rejectedPairs = new Set(
    rejectedThisSession.filter(k => k.startsWith('pair__')).map(k => k.replace('pair__', ''))
  );
  const rejectedFulls = new Set(
    rejectedThisSession.filter(k => k.startsWith('full__')).map(k => k.replace('full__', ''))
  );

  // Already generated this session (whether accepted, rejected, or just skipped with Try Another)
  // This prevents the SAME combo appearing twice in one session
  const shownPairs = new Set(
    sessionHistory.filter(o => o.type === 'pair').map(o => `${o.top.id}__${o.bottom.id}`)
  );
  const shownFulls = new Set(
    sessionHistory.filter(o => o.type === 'full').map(o => o.full.id)
  );

  // ── Validation ────────────────────────────────────────────────────────────
  if (occasion && !clothes.some(c => c.occasion === occasion)) {
    showModal(`No "${occasion}" clothes in your wardrobe.\n\nAdd some first or choose a different occasion.`, null); return;
  }
  if (topCat && !clothes.some(c => c.category === topCat)) {
    showModal(`No "${topCat}" found.\n\nAdd one or leave Top Category as "Any".`, null); return;
  }
  if (bottomCat && !clothes.some(c => c.category === bottomCat)) {
    showModal(`No "${bottomCat}" found.\n\nAdd one or leave Bottom Category as "Any".`, null); return;
  }

  // ── Build pools ───────────────────────────────────────────────────────────
  let tops    = clothes.filter(c => TOP_CATS.includes(c.category));
  let bottoms = clothes.filter(c => BOTTOM_CATS.includes(c.category));
  let fulls   = clothes.filter(c => FULL_CATS.includes(c.category));

  if (occasion) { tops = tops.filter(c => c.occasion === occasion); bottoms = bottoms.filter(c => c.occasion === occasion); fulls = fulls.filter(c => c.occasion === occasion); }
  if (topCat)    tops    = tops.filter(c => c.category === topCat);
  if (bottomCat) bottoms = bottoms.filter(c => c.category === bottomCat);

  // ── Anchor piece ──────────────────────────────────────────────────────────
  let anchoredTop = null, anchoredBottom = null;
  if (anchorId) {
    const anchor = clothes.find(c => c.id === anchorId);
    if (anchor) {
      if (TOP_CATS.includes(anchor.category)) {
        anchoredTop = anchor;
        bottoms = clothes.filter(c => BOTTOM_CATS.includes(c.category));
        if (occasion)  bottoms = bottoms.filter(c => c.occasion === occasion);
        if (bottomCat) bottoms = bottoms.filter(c => c.category === bottomCat);
      } else if (BOTTOM_CATS.includes(anchor.category)) {
        anchoredBottom = anchor;
        tops = clothes.filter(c => TOP_CATS.includes(c.category));
        if (occasion) tops = tops.filter(c => c.occasion === occasion);
        if (topCat)   tops = tops.filter(c => c.category === topCat);
      }
    }
  }

  if (!anchoredTop && !tops.length) {
    showModal((occasion ? `No tops with "${occasion}" occasion.` : topCat ? `No "${topCat}" in wardrobe.` : 'No tops in wardrobe.') + '\n\nAdjust filters or add more clothes.', null); return;
  }
  if (!anchoredBottom && !bottoms.length) {
    showModal((occasion ? `No bottoms with "${occasion}" occasion.` : bottomCat ? `No "${bottomCat}" in wardrobe.` : 'No bottoms in wardrobe.') + '\n\nAdjust filters or add more clothes.', null); return;
  }

  // ── Score & exclude ───────────────────────────────────────────────────────
  let outfit = null;

  if (tops.length && bottoms.length) {
    const topPool    = anchoredTop    ? [anchoredTop]    : tops;
    const bottomPool = anchoredBottom ? [anchoredBottom] : bottoms;

    let pairs = [];
    topPool.forEach(t => {
      bottomPool.forEach(b => {
        const pairId = `${t.id}__${b.id}`;
        if (wornPairs.has(pairId))     return; // already saved to history
        if (rejectedPairs.has(pairId)) return; // rejected this session
        if (shownPairs.has(pairId))    return; // already shown this session (even if skipped)
        const colorScore = getCompatScore(t.color, b.color);
        const freshScore = 10 - Math.min((t.timesWorn || 0) + (b.timesWorn || 0), 10);
        pairs.push({ top: t, bottom: b, score: colorScore * 2 + freshScore });
      });
    });

    if (!pairs.length) {
      const total = topPool.length * bottomPool.length;
      showModal(
        `No more new combinations available with these filters!\n\nAll ${total} possible combination${total > 1 ? 's' : ''} ${total === 1 ? 'has' : 'have'} already been shown, worn, or rejected.\n\nWhat you can do:\n• Change the occasion or category filter\n• Add more clothes to your wardrobe\n• Check the Previous Outfits panel below to wear one you liked`,
        null
      );
      return; // does NOT consume a session
    }

    pairs.sort((a, b) => b.score - a.score);
    const best   = pairs.slice(0, Math.min(5, pairs.length));
    const chosen = best[Math.floor(Math.random() * best.length)];
    outfit = { type: 'pair', top: chosen.top, bottom: chosen.bottom };

  } else if (fulls.length) {
    const available = fulls.filter(f =>
      !wornFulls.has(f.id) &&
      !rejectedFulls.has(String(f.id)) &&
      !shownFulls.has(f.id)
    );
    if (!available.length) {
      showModal(
        'No more new full outfits available with these filters!\n\nAll your full outfits have already been shown, worn, or rejected this session.\n\nCheck the Previous Outfits panel below, change your filters, or add more clothes.',
        null
      );
      return; // does NOT consume a session
    }
    const sorted = [...available].sort((a, b) => (a.timesWorn || 0) - (b.timesWorn || 0));
    const pool   = sorted.slice(0, Math.min(3, sorted.length));
    outfit = { type: 'full', full: pool[Math.floor(Math.random() * pool.length)] };

  } else {
    showModal('Not enough items to generate an outfit.\n\nYou need at least one Top + Bottom, or a full outfit (Saree/Dress/Ethnic).', null);
    return;
  }

  // ── Consume session & show ──────────
  current = outfit;
  mixCount++;
  sessionStorage.setItem('mixCount', mixCount);

  // Add to session history (for "view previous")
  sessionHistory.push({ ...outfit, sessionIndex: sessionHistory.length });
  saveSessionHistory();

  updateSessionUI();
  renderOutfit(outfit);
}

// ── RENDER OUTFIT ─────────────────
function renderOutfit(outfit, fromPrevious = false) {
  const stage = document.getElementById('outfitStage');
  stage.classList.add('active');

  const left = MAX_SESSION - mixCount;
  let piecesHTML = '', compatNote = '';

  if (outfit.type === 'pair') {
    const { top, bottom } = outfit;
    const td = COLOR_MAP[top.color]    || '#ccc';
    const bd = COLOR_MAP[bottom.color] || '#ccc';
    const score = getCompatScore(top.color, bottom.color);
    if      (score >= 10) compatNote = `<div class="compat-badge compat-great">✦ Great colour match</div>`;
    else if (score >= 5)  compatNote = `<div class="compat-badge compat-ok">~ Good combination</div>`;
    else                  compatNote = `<div class="compat-badge compat-bold">★ Bold / experimental</div>`;

    piecesHTML = `
      <div class="outfit-pieces">
        <div class="outfit-piece">
          <img src="${top.image}" alt="${top.category}">
          <div class="plabel">${top.category}</div>
          <div class="pcolor"><span class="color-swatch" style="background:${td}"></span>${top.color}</div>
        </div>
        <div class="outfit-plus">+</div>
        <div class="outfit-piece">
          <img src="${bottom.image}" alt="${bottom.category}" style="animation-delay:.08s">
          <div class="plabel">${bottom.category}</div>
          <div class="pcolor"><span class="color-swatch" style="background:${bd}"></span>${bottom.color}</div>
        </div>
      </div>
      ${compatNote}
      <div style="text-align:center;font-family:var(--font-head);font-size:14px;font-style:italic;color:var(--text-dim);margin-top:6px;">${top.occasion || 'Everyday'} look</div>`;
  } else {
    const { full } = outfit;
    const fd = COLOR_MAP[full.color] || '#ccc';
    piecesHTML = `
      <div class="outfit-pieces">
        <div class="outfit-piece">
          <img src="${full.image}" alt="${full.category}" style="width:200px;height:280px;">
          <div class="plabel">${full.category}</div>
          <div class="pcolor"><span class="color-swatch" style="background:${fd}"></span>${full.color}</div>
          <div style="margin-top:8px;font-size:11px;color:var(--sage);font-weight:800;letter-spacing:.06em;text-transform:uppercase;">✦ Complete Outfit</div>
        </div>
      </div>`;
  }

  const fromPrevBadge = fromPrevious
    ? `<div style="text-align:center;margin-bottom:12px;"><span style="display:inline-block;padding:4px 14px;background:var(--terra-l);color:var(--terra);border:1.5px solid rgba(160,80,24,.3);border-radius:100px;font-size:10px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;">↩ Restored from session</span></div>`
    : '';

  stage.innerHTML = `
    <div style="text-align:center;margin-bottom:8px;">
      <div class="occ-pill">✦ ${outfit.type === 'pair' ? (outfit.top?.occasion || 'Everyday') : (outfit.full?.occasion || 'Complete Look')}</div>
    </div>
    ${fromPrevBadge}
    ${piecesHTML}
    <div class="mix-actions">
      <button onclick="acceptOutfit()" class="btn btn-sage" style="padding:12px 28px;">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
        Wear This Outfit
      </button>
      ${!fromPrevious ? `
      <button onclick="generate()" class="btn btn-ghost" id="retryBtn" ${left <= 0 ? 'disabled' : ''}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 11-2.12-9.36L23 10"/></svg>
        Try Another ${left > 0 ? `(${left} left)` : '(none left)'}
      </button>
      <button onclick="rejectOutfit()" class="btn btn-danger btn-sm">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        Reject
      </button>` : ''}
    </div>`;

  // Always re-render the previous panel below
  renderPreviousPanel();
}

// ── PREVIOUS OUTFITS PANEL ────────────────────────────────────────────────────
function renderPreviousPanel() {
  // Remove existing panel if any
  const existing = document.getElementById('previousPanel');
  if (existing) existing.remove();

  if (sessionHistory.length === 0) return;

  // stageWrapper is the column div that contains outfitStage
  // We append the panel INSIDE stageWrapper, AFTER outfitStage
  const stageWrapper = document.getElementById('stageWrapper');
  if (!stageWrapper) return;

  const panel = document.createElement('div');
  panel.id = 'previousPanel';
  panel.style.cssText = 'margin-top:20px;';

  panel.innerHTML = `
    <div style="display:flex;align-items:center;gap:14px;margin-bottom:16px;cursor:pointer;user-select:none;" onclick="togglePreviousPanel()">
      <h3 style="font-family:var(--font-head);font-size:17px;color:var(--dark);font-weight:700;white-space:nowrap;display:flex;align-items:center;gap:8px;">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="flex-shrink:0"><path d="M3 3v5h5"/><path d="M3.05 13A9 9 0 106 5.3L3 8"/></svg>
        Previous Outfits This Session
        <span style="font-size:11px;font-weight:700;background:var(--blush);color:#fff;padding:2px 9px;border-radius:100px;">${sessionHistory.length}</span>
      </h3>
      <div style="flex:1;height:1px;background:var(--border);"></div>
      <span id="prevToggleIcon" style="font-size:11px;font-weight:700;color:var(--text-dim);padding:4px 12px;background:var(--warm);border:1.5px solid var(--border);border-radius:100px;white-space:nowrap;">Hide ▲</span>
    </div>
    <div id="prevPanelBody">
      <p style="font-size:12px;color:var(--text-dim);margin-bottom:14px;font-style:italic;">
        All outfits generated this session. Click <strong>↩ Wear This</strong> on any to bring it back to the stage and save it to your history.
      </p>
      <div id="prevGrid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:12px;"></div>
    </div>`;

  stageWrapper.appendChild(panel);

  // Populate grid
  const grid = panel.querySelector('#prevGrid');
  [...sessionHistory].reverse().forEach((outfit, ri) => {
    const realIdx    = sessionHistory.length - 1 - ri;
    const isRejected = rejectedThisSession.includes(outfitKey(outfit));

    const card = document.createElement('div');
    card.style.cssText = `
      background:#fff;
      border:1.5px solid ${isRejected ? 'rgba(200,56,56,.25)' : 'var(--border)'};
      border-radius:var(--radius-lg);
      overflow:hidden;
      transition:var(--tr);
      opacity:${isRejected ? '.55' : '1'};
    `;

    // Outfit images
    let imgHTML = '';
    if (outfit.type === 'pair') {
      imgHTML = `
        <div style="display:flex;height:110px;background:var(--warm);">
          <img src="${outfit.top.image}"    style="flex:1;object-fit:cover;" alt="${outfit.top.category}">
          <img src="${outfit.bottom.image}" style="flex:1;object-fit:cover;border-left:2px solid var(--cream);" alt="${outfit.bottom.category}">
        </div>`;
    } else {
      imgHTML = `
        <div style="height:110px;background:var(--warm);">
          <img src="${outfit.full.image}" style="width:100%;height:100%;object-fit:cover;" alt="${outfit.full.category}">
        </div>`;
    }

    const label = outfit.type === 'pair'
      ? `${outfit.top.color} ${outfit.top.category} + ${outfit.bottom.color} ${outfit.bottom.category}`
      : `${outfit.full.color} ${outfit.full.category}`;

    const occasion = outfit.type === 'pair'
      ? (outfit.top?.occasion || '')
      : (outfit.full?.occasion || '');

    // Action button / rejected badge
    const actionHTML = isRejected
      ? `<div style="padding:9px 10px;font-size:10px;font-weight:700;color:var(--danger);text-align:center;text-transform:uppercase;letter-spacing:.07em;background:rgba(200,56,56,.05);border-top:1px solid rgba(200,56,56,.15);">
           ✕ Rejected
         </div>`
      : `<button
           onclick="restorePreviousOutfit(${realIdx})"
           style="width:100%;padding:9px;font-size:12px;font-weight:700;background:var(--blush);color:#fff;border:none;cursor:pointer;font-family:var(--font-body);transition:background .2s;display:flex;align-items:center;justify-content:center;gap:6px;"
           onmouseover="this.style.background='var(--blush-d)'"
           onmouseout="this.style.background='var(--blush)'">
           <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M3 3v5h5"/><path d="M3.05 13A9 9 0 106 5.3L3 8"/></svg>
           Wear This
         </button>`;

    card.innerHTML = `
      ${imgHTML}
      <div style="padding:9px 11px;border-top:1px solid var(--border);">
        <div style="font-size:10px;font-weight:700;color:var(--text-dim);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" title="${label}">${label}</div>
        <div style="font-size:9px;color:var(--muted);margin-top:2px;text-transform:uppercase;letter-spacing:.06em;">${occasion || 'Outfit'} • #${realIdx + 1}</div>
      </div>
      ${actionHTML}`;

    grid.appendChild(card);
  });
}

window.togglePreviousPanel = function() {
  const body = document.getElementById('prevPanelBody');
  const icon = document.getElementById('prevToggleIcon');
  if (!body) return;
  const hidden = body.style.display === 'none';
  body.style.display = hidden ? 'block' : 'none';
  icon.textContent   = hidden ? 'Hide ▲' : 'Show ▼';
};

// ── RESTORE A PREVIOUS OUTFIT ─────────────────────────────────────────────────
window.restorePreviousOutfit = function(index) {
  const outfit = sessionHistory[index];
  if (!outfit) return;
  current = outfit;
  renderOutfit(outfit, true); // fromPrevious=true → hides Reject/Try Another
  // Scroll stage into view
  document.getElementById('outfitStage').scrollIntoView({ behavior: 'smooth', block: 'start' });
};

// ── ACCEPT / SAVE ─────────────────────────────────────────────────────────────
function acceptOutfit() {
  if (!current) return;
  const history = JSON.parse(localStorage.getItem(getUserKey('outfitHistory'))) || [];
  const cutoff  = new Date(); cutoff.setDate(cutoff.getDate() - 7);

  let alreadyWorn = null;
  if (current.type === 'pair') {
    alreadyWorn = history.find(h => new Date(h.date) >= cutoff && h.top?.id === current.top.id && h.bottom?.id === current.bottom.id);
  } else {
    alreadyWorn = history.find(h => new Date(h.date) >= cutoff && h.full?.id === current.full.id);
  }

  if (alreadyWorn) {
    showModal(
      `You wore this exact outfit on ${new Date(alreadyWorn.date + 'T12:00:00').toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' })}.\n\nWear it again today?`,
      saveOutfit
    );
  } else {
    saveOutfit();
  }
}

function saveOutfit() {
  if (!current) return;
  const today   = new Date().toISOString().split('T')[0];
  const history = JSON.parse(localStorage.getItem(getUserKey('outfitHistory'))) || [];
  const entry   = current.type === 'pair'
    ? { top: current.top, bottom: current.bottom, date: today, type: 'pair' }
    : { full: current.full, top: null, bottom: null, date: today, type: 'full' };
  history.push(entry);
  localStorage.setItem(getUserKey('outfitHistory'), JSON.stringify(history));

  let clothes = JSON.parse(localStorage.getItem(getUserKey('clothes'))) || [];
  const ids = current.type === 'pair' ? [current.top.id, current.bottom.id] : [current.full.id];
  clothes = clothes.map(c => { if (ids.includes(c.id)) c.timesWorn = (c.timesWorn || 0) + 1; return c; });
  localStorage.setItem(getUserKey('clothes'), JSON.stringify(clothes));
  showToast('Outfit saved to history! ✓', 'success');

  const extra = document.createElement('div');
  extra.style.cssText = 'margin-top:16px;padding:12px 18px;background:rgba(74,122,82,.1);border:1.5px solid rgba(74,122,82,.25);border-radius:12px;text-align:center;font-size:13px;color:var(--success);font-weight:700;';
  extra.innerHTML = `✓ Saved to History — <a href="history.html" style="color:var(--success);text-decoration:underline;text-underline-offset:3px;">View all outfits →</a>`;
  document.getElementById('outfitStage').appendChild(extra);
  current = null;
}

// ── REJECT ────────────────────────────────────────────────────────────────────
function rejectOutfit() {
  if (!current) return;

  // Add to rejected set so it's never generated again this session
  const key = outfitKey(current);
  if (!rejectedThisSession.includes(key)) {
    rejectedThisSession.push(key);
    saveRejected();
  }

  current = null;
  const stage = document.getElementById('outfitStage');
  stage.classList.remove('active');
  stage.innerHTML = `
    <div class="stage-empty-art">
      <div class="art-circles"><div class="c1"></div><div class="c2"></div>
        <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="var(--blush-d)" stroke-width="1.2">
          <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
        </svg>
      </div>
      <h3 style="font-family:var(--font-head);font-size:18px;color:var(--dark);">Outfit rejected</h3>
      <p style="font-size:13px;color:var(--text-dim);max-width:260px;line-height:1.6;">Not saved. This combination won't appear again this session.<br><br>Generate another, or scroll down to revisit previous outfits.</p>
    </div>`;

  showToast('Rejected — won\'t show this combo again', 'warning');

  // Re-render the previous panel to update rejected badge
  renderPreviousPanel();
}

window.rejectOutfit  = rejectOutfit;
window.acceptOutfit  = acceptOutfit;
