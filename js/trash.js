// TRASH / RECYCLE BIN MODULE

let currentTab = 'clothes';

document.addEventListener('DOMContentLoaded', () => {
  renderClothes();
  renderOutfits();
  updateCounts();
});

function updateCounts() {
  const dc  = JSON.parse(localStorage.getItem(getUserKey('deletedClothes')))  || [];
  const dof = JSON.parse(localStorage.getItem(getUserKey('deletedOutfits')))  || [];
  document.getElementById('clothesCount').textContent  = dc.length  ? `(${dc.length})`  : '';
  document.getElementById('outfitsCount').textContent  = dof.length ? `(${dof.length})` : '';
}

window.switchTab = function(tab) {
  currentTab = tab;
  document.getElementById('clothesPanel').style.display  = tab === 'clothes' ? 'block' : 'none';
  document.getElementById('outfitsPanel').style.display  = tab === 'outfits' ? 'block' : 'none';
  document.getElementById('tabClothes').classList.toggle('active', tab === 'clothes');
  document.getElementById('tabOutfits').classList.toggle('active', tab === 'outfits');
};

// ─── CLOTHES ────────────────────────────────────────────────────────────────

function renderClothes() {
  const items = JSON.parse(localStorage.getItem(getUserKey('deletedClothes'))) || [];
  const grid  = document.getElementById('deletedClothesGrid');

  if (!items.length) {
    grid.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" opacity=".3"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a1 1 0 011-1h4a1 1 0 011 1v2"/></svg>
        <h3>Clothing bin is empty</h3><p>No deleted items here</p>
      </div>`; return;
  }

  grid.innerHTML = '';
  items.forEach((item, idx) => {
    const dot  = COLOR_MAP[item.color] || '#ccc';
    const card = document.createElement('div');
    card.className = 'cloth-card';
    card.innerHTML = `
      <div class="img-wrap">
        <img src="${item.image}" alt="${item.category}" loading="lazy">
        <div class="worn-badge" style="background:rgba(217,79,79,.12);color:var(--danger)">Deleted</div>
      </div>
      <div class="card-body">
        <span class="cat-tag" style="background:rgba(217,79,79,.12);color:var(--danger)">${item.category}</span>
        <div class="cloth-name">${item.color}</div>
        <div class="cloth-meta"><span>${item.occasion}</span></div>
        <div style="display:flex;gap:7px;margin-top:10px">
          <button onclick="restoreCloth(${idx})" class="btn btn-success btn-sm" style="flex:1">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 102.13-9.36L1 10"/></svg>
            Restore
          </button>
          <button onclick="deleteForeverCloth(${idx})" class="btn btn-danger btn-sm">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6"/></svg>
          </button>
        </div>
      </div>`;
    grid.appendChild(card);
  });
}

window.restoreCloth = function(idx) {
  let deleted = JSON.parse(localStorage.getItem(getUserKey('deletedClothes'))) || [];
  let clothes  = JSON.parse(localStorage.getItem(getUserKey('clothes')))        || [];
  const item   = deleted.splice(idx, 1)[0];
  clothes.push(item);
  localStorage.setItem(getUserKey('deletedClothes'), JSON.stringify(deleted));
  localStorage.setItem(getUserKey('clothes'),        JSON.stringify(clothes));
  renderClothes(); updateCounts();
  showToast(`${item.category} restored to wardrobe`, 'success');
};

window.deleteForeverCloth = function(idx) {
  showModal('Delete this item permanently? This cannot be undone.', () => {
    let deleted = JSON.parse(localStorage.getItem(getUserKey('deletedClothes'))) || [];
    const item  = deleted.splice(idx, 1)[0];
    localStorage.setItem(getUserKey('deletedClothes'), JSON.stringify(deleted));
    renderClothes(); updateCounts();
    showToast('Permanently deleted', 'error');
  });
};

// ─── OUTFITS ────────────────────────────────────────────────────────────────

function renderOutfits() {
  const items = JSON.parse(localStorage.getItem(getUserKey('deletedOutfits'))) || [];
  const grid  = document.getElementById('deletedOutfitsGrid');

  if (!items.length) {
    grid.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" opacity=".3"><path d="M3 3v5h5"/><path d="M3.05 13A9 9 0 106 5.3L3 8"/></svg>
        <h3>Outfit bin is empty</h3><p>No deleted outfits here</p>
      </div>`; return;
  }

  grid.innerHTML = '';
  items.forEach((outfit, idx) => {
    const card = document.createElement('div');
    card.className = 'history-card';

    let previewHTML = '';
    if (outfit.type === 'full' && outfit.full?.image) {
      previewHTML = `<div style="background:var(--warm)"><img src="${outfit.full.image}" alt="${outfit.full.category}" style="width:100%;height:150px;object-fit:cover;display:block"></div>`;
    } else {
      const imgs = [outfit.top, outfit.bottom].filter(p => p?.image);
      previewHTML = imgs.length
        ? `<div class="outfit-preview">${imgs.map(p=>`<img src="${p.image}" alt="${p.category||''}">`).join('')}</div>`
        : `<div style="height:100px;background:var(--warm);display:flex;align-items:center;justify-content:center;color:var(--muted);font-size:13px">No image</div>`;
    }

    let label = 'Outfit';
    if (outfit.type === 'full' && outfit.full) {
      label = `${outfit.full.color} ${outfit.full.category}`;
    } else {
      const parts = [];
      if (outfit.top?.color)    parts.push(`${outfit.top.color} ${outfit.top.category}`);
      if (outfit.bottom?.color) parts.push(`${outfit.bottom.color} ${outfit.bottom.category}`);
      if (parts.length) label = parts.join(' + ');
    }

    card.innerHTML = `
      ${previewHTML}
      <div class="card-info">
        <div class="outfit-label">${label}</div>
        <div class="outfit-date" style="color:var(--danger)">Deleted • ${new Date((outfit.date||outfit.deletedDate) + 'T12:00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})}</div>
        <div class="card-actions">
          <button onclick="restoreOutfit(${idx})" class="btn btn-success btn-sm" style="flex:1">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 102.13-9.36L1 10"/></svg>
            Restore
          </button>
          <button onclick="deleteForeverOutfit(${idx})" class="btn btn-danger btn-sm">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6"/></svg>
          </button>
        </div>
      </div>`;
    grid.appendChild(card);
  });
}

window.restoreOutfit = function(idx) {
  let deleted = JSON.parse(localStorage.getItem(getUserKey('deletedOutfits'))) || [];
  let history = JSON.parse(localStorage.getItem(getUserKey('outfitHistory')))   || [];
  const item  = deleted.splice(idx, 1)[0];
  delete item.deletedDate;
  history.push(item);
  localStorage.setItem(getUserKey('deletedOutfits'), JSON.stringify(deleted));
  localStorage.setItem(getUserKey('outfitHistory'),  JSON.stringify(history));
  renderOutfits(); updateCounts();
  showToast('Outfit restored to history', 'success');
};

window.deleteForeverOutfit = function(idx) {
  showModal('Delete this outfit permanently? This cannot be undone.', () => {
    let deleted = JSON.parse(localStorage.getItem(getUserKey('deletedOutfits'))) || [];
    deleted.splice(idx, 1);
    localStorage.setItem(getUserKey('deletedOutfits'), JSON.stringify(deleted));
    renderOutfits(); updateCounts();
    showToast('Permanently deleted', 'error');
  });
};

// ─── EMPTY BIN ───────────────────────────────────────────────────────────────

window.emptyBin = function() {
  const isClothes = currentTab === 'clothes';
  showModal(
    isClothes
      ? 'Permanently delete ALL deleted clothing? This cannot be undone.'
      : 'Permanently delete ALL deleted outfits? This cannot be undone.',
    () => {
      if (isClothes) {
        localStorage.setItem(getUserKey('deletedClothes'), JSON.stringify([]));
        renderClothes();
      } else {
        localStorage.setItem(getUserKey('deletedOutfits'), JSON.stringify([]));
        renderOutfits();
      }
      updateCounts();
      showToast('Bin emptied permanently', 'error');
    }
  );
};
