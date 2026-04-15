// ===== WARDROBE MODULE =====

let clothes        = [];
let filtered       = [];
let wearModeActive = false;   // Wear mode toggle — hides wear buttons until enabled
let pendingWear    = null;    // { item, role: 'top'|'bottom' } — waiting for pair selection

// ─── INIT ────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  clothes  = JSON.parse(localStorage.getItem(getUserKey('clothes'))) || [];
  sortLeastWorn();
  filtered = [...clothes];
  display(filtered);

  // Image preview on upload
  document.getElementById('image').addEventListener('change', function () {
    const file = this.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = e => {
      document.getElementById('imgPreview').src = e.target.result;
      document.getElementById('previewWrap').style.display  = 'block';
      document.getElementById('fileWrapper').style.display  = 'none';
    };
    reader.readAsDataURL(file);
  });

  // Add clothing form
  document.getElementById('clothesForm').addEventListener('submit', e => {
    e.preventDefault();
    const file     = document.getElementById('image').files[0];
    const category = document.getElementById('category').value;
    const color    = document.getElementById('color').value;
    const occasion = document.getElementById('occasion').value;
    const style    = document.getElementById('styleTag').value.trim();

    if (!file || !category || !occasion) {
      showToast('Please fill in all required fields', 'error'); return;
    }
    const reader = new FileReader();
    reader.onload = function () {
      const item = {
        id: Date.now(), image: reader.result,
        category, color: color || 'Multi Color',
        occasion, style,
        timesWorn: 0,
        addedDate: new Date().toISOString().split('T')[0]
      };
      clothes.push(item);
      save();
      sortLeastWorn();
      filtered = [...clothes];
      display(filtered);
      showToast(`${category} added to wardrobe ✓`, 'success');
      document.getElementById('clothesForm').reset();
      clearPreview();
    };
    reader.readAsDataURL(file);
  });
});

// ─── SORTING ─────────────────────────────────────────────────────────────────
function sortLeastWorn() {
  clothes.sort((a, b) => (a.timesWorn || 0) - (b.timesWorn || 0));
}

function save() {
  localStorage.setItem(getUserKey('clothes'), JSON.stringify(clothes));
}

// ─── ADD PANEL TOGGLE ────────────────────────────────────────────────────────
function toggleAddPanel() {
  const panel = document.getElementById('addPanelWrap');
  const btn   = document.getElementById('toggleAddBtn');
  if (!panel) return;
  const hidden = panel.style.display === 'none';
  panel.style.display = hidden ? 'block' : 'none';
  btn.innerHTML = hidden
    ? `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg> Close`
    : `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg> Add New Piece`;
}

function clearPreview() {
  document.getElementById('imgPreview').src               = '';
  document.getElementById('previewWrap').style.display   = 'none';
  document.getElementById('fileWrapper').style.display   = 'flex';
  document.getElementById('image').value                 = '';
}

// ─── WEAR MODE TOGGLE ────────────────────────────────────────────────────────
// This is the "Start Wearing Session" button. Wear buttons only appear when this is ON.
window.toggleWearMode = function () {
  wearModeActive = !wearModeActive;
  const btn = document.getElementById('wearModeBtn');

  if (wearModeActive) {
    btn.innerHTML = `
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
        <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
      </svg> Exit Wear Mode`;
    btn.className = 'btn btn-danger btn-sm';
    showToast('Wear mode ON — click any item to wear it', 'success');
  } else {
    btn.innerHTML = `
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
        <polyline points="20 6 9 17 4 12"/>
      </svg> Log Today's Outfit`;
    btn.className = 'btn btn-sage btn-sm';
    pendingWear = null;
    showToast('Wear mode OFF', 'warning');
  }

  // Show/hide wear mode info strip
  const info = document.getElementById('wearModeInfo');
  if (info) info.style.display = wearModeActive ? 'block' : 'none';

  display(filtered);  // Redraw cards to show/hide wear buttons
};

// ─── DISPLAY GRID ────────────────────────────────────────────────────────────
function display(items) {
  const grid  = document.getElementById('wardrobeGrid');
  const count = document.getElementById('itemCount');
  if (count) count.textContent = `${items.length} ${items.length === 1 ? 'item' : 'items'}`;

  if (!items.length) {
    grid.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1">
        <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1">
          <path d="M20.38 3.46L16 2a4 4 0 01-8 0L3.62 3.46a2 2 0 00-1.34 2.23l.58 3.57a1 1 0 00.99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 002-2V10h2.15a1 1 0 00.99-.84l.58-3.57a2 2 0 00-1.34-2.23z"/>
        </svg>
        <h3>Nothing here yet</h3>
        <p>Click <strong>Add New Piece</strong> above to upload your first clothing item and start building your digital wardrobe</p>
      </div>`;
    return;
  }

  // Determine the minimum wear count among the current list to highlight least-worn
  const minWorn = Math.min(...items.map(i => i.timesWorn || 0));

  grid.innerHTML = '';
  items.forEach(item => {
    const dot     = COLOR_MAP[item.color] || '#ccc';
    const isFull  = FULL_CATS.includes(item.category);
    const isLeast = (item.timesWorn || 0) === minWorn;

    // Determine if this card is the "pending pair" target highlight
    const isPendingTarget = pendingWear &&
      ((pendingWear.role === 'top'    && BOTTOM_CATS.includes(item.category)) ||
       (pendingWear.role === 'bottom' && TOP_CATS.includes(item.category)));

    const card = document.createElement('div');
    card.className = 'cloth-card'
      + (isLeast  ? ' least-worn'      : '')
      + (isFull   ? ' full-outfit'     : '')
      + (isPendingTarget ? ' pick-target' : '');

    // Wear button — only visible in wear mode
    let wearBtnHTML = '';
    if (wearModeActive) {
      if (isFull) {
        // Full outfits: single wear button, no pair needed
        wearBtnHTML = `
          <button onclick="wearFull(${item.id})" class="btn btn-sm" style="flex:1;background:rgba(138,171,142,.9);color:#fff;font-size:11px;">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
            Wear Alone
          </button>`;
      } else if (pendingWear) {
        // In pair-picking mode — show "Pick as pair" on the correct role
        if (isPendingTarget) {
          wearBtnHTML = `
            <button onclick="pickPair(${item.id})" class="btn btn-sm" style="flex:1;background:var(--blush);color:#fff;font-size:11px;animation:pulse 1s infinite;">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              Pair with this
            </button>`;
        }
        // Non-target cards show nothing in pair-picking mode
      } else {
        // Normal wear mode — show wear button on tops/bottoms
        wearBtnHTML = `
          <button onclick="startWear(${item.id})" class="btn btn-sm" style="flex:1;background:rgba(255,255,255,.9);color:var(--dark);font-size:11px;">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
            Wear
          </button>`;
      }
    }

    card.innerHTML = `
      <div class="img-wrap">
        <img src="${item.image}" alt="${item.category}" loading="lazy">
        <div class="worn-badge">${item.timesWorn || 0}× worn</div>
        <div class="overlay">
          ${wearBtnHTML}
          <button onclick="deleteCloth(${item.id})" class="btn btn-sm" style="background:rgba(217,79,79,.85);color:#fff;padding:7px 10px;">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6"/></svg>
          </button>
        </div>
      </div>
      <div class="card-body">
        <span class="cat-tag">${isFull ? '✦ Full Outfit' : item.occasion}</span>
        <div class="cloth-name">${item.category}</div>
        <div class="cloth-meta">
          <span><span class="color-swatch" style="background:${dot}"></span>${item.color}</span>
          ${item.style ? `<span style="font-size:11px;color:var(--muted)">#${item.style}</span>` : ''}
        </div>
      </div>`;

    grid.appendChild(card);
  });

  // Banner if in pair-picking mode
  if (pendingWear) {
    const banner = document.createElement('div');
    banner.id = 'pairBanner';
    banner.style.cssText = `
      grid-column:1/-1; padding:14px 20px;
      background:var(--blush-l); border:1.5px solid var(--blush);
      border-radius:var(--radius-lg); display:flex;
      align-items:center; justify-content:space-between; gap:12px;
      font-size:13px; font-weight:700; color:var(--blush-d);`;
    const role    = pendingWear.role === 'top' ? 'bottom' : 'top';
    const roleStr = role === 'top' ? 'a Top' : 'a Bottom';
    banner.innerHTML = `
      <span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="vertical-align:middle;margin-right:6px"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
        Now pick ${roleStr} to pair with your <strong>${pendingWear.item.color} ${pendingWear.item.category}</strong>
      </span>
      <button onclick="cancelPendingWear()" class="btn btn-ghost btn-sm">Cancel</button>`;
    grid.prepend(banner);
  }
}

// ─── WEAR LOGIC ──────────────────────────────────────────────────────────────

// Called when user clicks "Wear" on a top or bottom
window.startWear = function (id) {
  if (!wearModeActive) return;
  const item = clothes.find(c => c.id === id);
  if (!item) return;

  const isTop    = TOP_CATS.includes(item.category);
  const isBottom = BOTTOM_CATS.includes(item.category);
  if (!isTop && !isBottom) return;

  const role    = isTop ? 'top' : 'bottom';
  const needRole = isTop ? 'bottom' : 'top';
  const needPool = isTop
    ? clothes.filter(c => BOTTOM_CATS.includes(c.category))
    : clothes.filter(c => TOP_CATS.includes(c.category));

  if (!needPool.length) {
    showModal(
      `You need at least one ${needRole === 'top' ? 'Top' : 'Bottom'} in your wardrobe to pair with this ${item.category}.\n\nTip: Add a ${needRole === 'top' ? 'top (Shirt, T-Shirt, etc.)' : 'bottom (Jeans, Skirt, etc.)'} to your wardrobe first.`,
      null
    );
    return;
  }

  // Enter pair-picking mode — user must now pick the matching piece
  pendingWear = { item, role };
  showToast(`Now pick a ${needRole} to pair with your ${item.color} ${item.category}`, 'warning');
  display(filtered);  // Redraw to show pair-target highlights
};

// Called when user clicks "Wear Alone" on a full outfit
window.wearFull = function (id) {
  if (!wearModeActive) return;
  const item = clothes.find(c => c.id === id);
  if (!item) return;

  const history = JSON.parse(localStorage.getItem(getUserKey('outfitHistory'))) || [];
  const cutoff  = new Date(); cutoff.setDate(cutoff.getDate() - 7);
  const recent  = history.find(h =>
    new Date(h.date) >= cutoff && h.full?.id === id
  );

  const doWear = () => confirmAndLogFull(item);

  if (recent) {
    showModal(
      `You already wore this ${item.category} on ${new Date(recent.date + 'T12:00:00').toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' })}. Wear it again today?`,
      doWear
    );
  } else {
    doWear();
  }
};

// Called when user clicks "Pair with this" on a bottom/top while in pair-picking mode
window.pickPair = function (id) {
  if (!pendingWear) return;
  const pairItem = clothes.find(c => c.id === id);
  if (!pairItem) return;

  const firstItem = pendingWear.item;
  const top    = pendingWear.role === 'top'    ? firstItem : pairItem;
  const bottom = pendingWear.role === 'bottom' ? firstItem : pairItem;

  pendingWear = null;

  // Check for week repeat
  const history = JSON.parse(localStorage.getItem(getUserKey('outfitHistory'))) || [];
  const cutoff  = new Date(); cutoff.setDate(cutoff.getDate() - 7);
  const recent  = history.find(h =>
    new Date(h.date) >= cutoff &&
    h.top?.id === top.id && h.bottom?.id === bottom.id
  );

  const doWear = () => confirmAndLogPair(top, bottom);

  if (recent) {
    showModal(
      `You already wore ${top.color} ${top.category} + ${bottom.color} ${bottom.category} on ${new Date(recent.date + 'T12:00:00').toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' })}.\n\nWear this combination again today?`,
      doWear
    );
  } else {
    // Show confirmation before logging
    showModal(
      `Confirm outfit:\n\n${top.color} ${top.category}\n+\n${bottom.color} ${bottom.category}\n\nMark this combination as worn today?`,
      doWear
    );
  }
};

window.cancelPendingWear = function () {
  pendingWear = null;
  display(filtered);
};

function confirmAndLogPair(top, bottom) {
  const today   = new Date().toISOString().split('T')[0];
  const history = JSON.parse(localStorage.getItem(getUserKey('outfitHistory'))) || [];
  history.push({ top, bottom, date: today, type: 'pair' });
  localStorage.setItem(getUserKey('outfitHistory'), JSON.stringify(history));

  // Increment wear counts
  clothes = clothes.map(c => {
    if (c.id === top.id || c.id === bottom.id) c.timesWorn = (c.timesWorn || 0) + 1;
    return c;
  });
  filtered = filtered.map(c => {
    if (c.id === top.id || c.id === bottom.id) c.timesWorn = (c.timesWorn || 0) + 1;
    return c;
  });
  save();
  sortLeastWorn();
  display(filtered);
  showToast(`Outfit logged: ${top.color} ${top.category} + ${bottom.color} ${bottom.category} ✓`, 'success');
}

function confirmAndLogFull(item) {
  const today   = new Date().toISOString().split('T')[0];
  const history = JSON.parse(localStorage.getItem(getUserKey('outfitHistory'))) || [];
  history.push({ full: item, top: null, bottom: null, date: today, type: 'full' });
  localStorage.setItem(getUserKey('outfitHistory'), JSON.stringify(history));

  clothes = clothes.map(c => {
    if (c.id === item.id) c.timesWorn = (c.timesWorn || 0) + 1;
    return c;
  });
  filtered = filtered.map(c => {
    if (c.id === item.id) c.timesWorn = (c.timesWorn || 0) + 1;
    return c;
  });
  save();
  sortLeastWorn();
  display(filtered);
  showToast(`${item.category} marked as worn today ✓`, 'success');
}

// ─── DELETE ──────────────────────────────────────────────────────────────────
function deleteCloth(id) {
  const item = clothes.find(c => c.id === id);
  showModal(`Move this ${item?.category || 'item'} to the Recycle Bin?`, () => {
    let deleted = JSON.parse(localStorage.getItem(getUserKey('deletedClothes'))) || [];
    deleted.push(item);
    localStorage.setItem(getUserKey('deletedClothes'), JSON.stringify(deleted));
    clothes  = clothes.filter(c => c.id !== id);
    filtered = filtered.filter(c => c.id !== id);
    if (pendingWear?.item.id === id) pendingWear = null;
    save();
    display(filtered);
    showToast('Moved to Recycle Bin', 'warning');
  });
}

// ─── FILTERS ─────────────────────────────────────────────────────────────────
window.filterClothes = function (type, btn) {
  document.querySelectorAll('.chip').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  if      (type === 'All')    filtered = [...clothes];
  else if (type === 'Top')    filtered = clothes.filter(c => TOP_CATS.includes(c.category));
  else if (type === 'Bottom') filtered = clothes.filter(c => BOTTOM_CATS.includes(c.category));
  else if (type === 'Full')   filtered = clothes.filter(c => FULL_CATS.includes(c.category));
  else                        filtered = clothes.filter(c => c.occasion === type);
  pendingWear = null;
  display(filtered);
};

window.searchClothes = function () {
  const q = document.getElementById('searchInput').value.toLowerCase().trim();
  filtered = q
    ? clothes.filter(c =>
        (c.color    || '').toLowerCase().includes(q) ||
        (c.category || '').toLowerCase().includes(q) ||
        (c.occasion || '').toLowerCase().includes(q) ||
        (c.style    || '').toLowerCase().includes(q))
    : [...clothes];
  pendingWear = null;
  display(filtered);
};
