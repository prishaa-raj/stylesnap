// HISTORY MODULE

let allHistory = [];
let shown = [];

document.addEventListener('DOMContentLoaded', () => {
  allHistory = JSON.parse(localStorage.getItem(getUserKey('outfitHistory'))) || [];
  shown = [...allHistory];
  render(shown);
});

window.filterHistory = function(range, btn) {
  document.querySelectorAll('.chip').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  const now = new Date();
  if (range === 'all') {
    shown = [...allHistory];
  } else if (range === 'week') {
    const cut = new Date(); cut.setDate(cut.getDate() - 7);
    shown = allHistory.filter(h => new Date(h.date) >= cut);
  } else if (range === 'month') {
    const cut = new Date(); cut.setMonth(cut.getMonth() - 1);
    shown = allHistory.filter(h => new Date(h.date) >= cut);
  }
  render(shown);
};

function render(items) {
  const container = document.getElementById('historyContainer');
  const countEl   = document.getElementById('historyCount');
  if (countEl) countEl.textContent = `${items.length} outfit${items.length !== 1 ? 's' : ''}`;

  if (!items.length) {
    container.innerHTML = `
      <div class="history-empty">
        <div class="hem-img">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--muted)" stroke-width="1.2"><path d="M3 3v5h5"/><path d="M3.05 13A9 9 0 106 5.3L3 8"/><path d="M12 7v5l4 2"/></svg>
        </div>
        <h3>Your style diary is empty</h3>
        <p style="font-size:14px;margin-bottom:18px;">Wear outfits from your Wardrobe or generate combinations in Mix & Match to start tracking your looks</p>
        <a href="mixmatch.html" class="btn btn-primary btn-sm">Generate an Outfit →</a>
      </div>`;
    return;
  }

  // Group by date (newest first)
  const grouped = {};
  [...items].reverse().forEach(item => {
    if (!grouped[item.date]) grouped[item.date] = [];
    grouped[item.date].push(item);
  });

  container.innerHTML = '';

  Object.entries(grouped).forEach(([date, outfits]) => {
    // Date header
    const header = document.createElement('div');
    header.className = 'history-date-header';
    const d = new Date(date + 'T12:00:00');
    header.innerHTML = `
      <div class="date-circle">
        <span class="date-day">${d.getDate()}</span>
        <span class="date-month">${d.toLocaleDateString('en',{month:'short'})}</span>
      </div>
      <span class="date-text">${d.toLocaleDateString('en-IN',{weekday:'long', year:'numeric'})}</span>
      <div class="date-line"></div>
    `;
    container.appendChild(header);

    outfits.forEach(outfit => {
      const globalIdx = allHistory.findLastIndex(h =>
        h.date === outfit.date &&
        (h.top?.id === outfit.top?.id || (!h.top && !outfit.top)) &&
        (h.bottom?.id === outfit.bottom?.id || (!h.bottom && !outfit.bottom)) &&
        (h.full?.id === outfit.full?.id || (!h.full && !outfit.full))
      );
      container.appendChild(buildCard(outfit, globalIdx));
    });
  });
}

function buildCard(outfit, index) {
  const card = document.createElement('div');
  card.className = 'history-card';

  // Build preview images
  let previewHTML = '';
  if (outfit.type === 'full' && outfit.full?.image) {
    previewHTML = `<div style="background:var(--warm)"><img src="${outfit.full.image}" alt="${outfit.full.category}" style="width:100%;height:160px;object-fit:cover;display:block"></div>`;
  } else {
    const imgs = [outfit.top, outfit.bottom].filter(p => p?.image);
    if (imgs.length) {
      previewHTML = `<div class="outfit-preview">${imgs.map(p => `<img src="${p.image}" alt="${p.category||''}">`).join('')}</div>`;
    } else {
      previewHTML = `<div style="height:100px;background:var(--warm);display:flex;align-items:center;justify-content:center;color:var(--muted);font-size:13px">No image</div>`;
    }
  }

  // Label
  let label = 'Outfit';
  if (outfit.type === 'full' && outfit.full) {
    label = `${outfit.full.color} ${outfit.full.category}`;
  } else {
    const parts = [];
    if (outfit.top?.color && outfit.top?.category)    parts.push(`${outfit.top.color} ${outfit.top.category}`);
    if (outfit.bottom?.color && outfit.bottom?.category) parts.push(`${outfit.bottom.color} ${outfit.bottom.category}`);
    if (parts.length) label = parts.join(' + ');
  }

  card.innerHTML = `
    ${previewHTML}
    <div class="card-info">
      <div class="outfit-label">${label}</div>
      <div class="outfit-date">${new Date(outfit.date + 'T12:00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})}</div>
      <div class="card-actions">
        <button onclick="deleteOutfit(${index})" class="btn btn-danger btn-sm" style="flex:1">
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6"/></svg>
          Move to Bin
        </button>
      </div>
    </div>`;
  return card;
}

window.deleteOutfit = function(index) {
  showModal('Move this outfit to the Recycle Bin?', () => {
    allHistory = JSON.parse(localStorage.getItem(getUserKey('outfitHistory'))) || [];
    if (index < 0 || index >= allHistory.length) return;
    const removed = allHistory.splice(index, 1)[0];
    removed.deletedDate = new Date().toISOString().split('T')[0];

    let deletedOutfits = JSON.parse(localStorage.getItem(getUserKey('deletedOutfits'))) || [];
    deletedOutfits.push(removed);
    localStorage.setItem(getUserKey('outfitHistory'), JSON.stringify(allHistory));
    localStorage.setItem(getUserKey('deletedOutfits'), JSON.stringify(deletedOutfits));

    shown = [...allHistory];
    render(shown);
    showToast('Moved to Recycle Bin', 'warning');
  });
};
