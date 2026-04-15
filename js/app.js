// ===== CORE UTILITIES =====

function getUserKey(k) {
  const u = JSON.parse(localStorage.getItem('currentUser'));
  return u ? k + '_' + u.email : k;
}
function getCurrentUser() {
  return JSON.parse(localStorage.getItem('currentUser'));
}

// ===== CATEGORY DEFINITIONS (FIXED) =====
// Tops: go on top half of body only
window.TOP_CATS    = ['Top','Shirt','T-Shirt','Kurthi','Sweater','Hoodie','Jacket','Blazer'];
// Bottoms: go on bottom half only
window.BOTTOM_CATS = ['Bottom','Jeans','Shorts','Skirt'];
// Full outfits: worn alone, never paired with another piece
window.FULL_CATS   = ['Saree','Dress','Ethnic'];

// ===== SESSION CHECK =====
const _cu = getCurrentUser();
if (!_cu) {
  const p = location.pathname;
  if (!p.includes('login') && !p.includes('register') && !p.endsWith('/') && !p.includes('index')) {
    location.href = 'login.html';
  }
}

// ===== LOGOUT =====
const _logoutBtn = document.getElementById('logout');
if (_logoutBtn) {
  _logoutBtn.onclick = () => {
    localStorage.removeItem('currentUser');
    location.href = '../index.html';
  };
}

// ===== MODAL =====
let _modalCb = null;
window.showModal = function(text, cb) {
  const modal = document.getElementById('deleteModal');
  if (!modal) return;
  document.getElementById('modalTitle').textContent = cb ? 'Confirm' : 'Notice';
  document.getElementById('deleteMessage').textContent = text;
  _modalCb = cb || null;
  modal.classList.add('open');
  const confirmBtn = document.getElementById('confirmDelete');
  const cancelBtn  = document.getElementById('cancelDelete');
  if (cb) { confirmBtn.style.display = 'inline-flex'; cancelBtn.textContent = 'Cancel'; }
  else    { confirmBtn.style.display = 'none';         cancelBtn.textContent = 'OK'; }
};
document.addEventListener('DOMContentLoaded', () => {
  const modal = document.getElementById('deleteModal');
  if (!modal) return;
  document.getElementById('cancelDelete').onclick  = () => modal.classList.remove('open');
  document.getElementById('confirmDelete').onclick = () => { if (_modalCb) _modalCb(); modal.classList.remove('open'); };
  document.getElementById('modalBackdrop').onclick = () => modal.classList.remove('open');
});

// ===== TOAST =====
window.showToast = function(msg, type='success') {
  let c = document.querySelector('.toast-container');
  if (!c) { c = document.createElement('div'); c.className='toast-container'; document.body.appendChild(c); }
  const icons = {
    success:`<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#5a9e78" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>`,
    error:`<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#d94f4f" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>`,
    warning:`<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#c27a5a" stroke-width="2.5"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/></svg>`
  };
  const t = document.createElement('div');
  t.className = `toast toast-${type}`;
  t.innerHTML = `${icons[type]||icons.success}<span>${msg}</span>`;
  c.appendChild(t);
  setTimeout(()=>{ t.style.opacity='0'; t.style.transform='translateX(16px)'; t.style.transition='all .3s'; setTimeout(()=>t.remove(),300); }, 3200);
};

// ===== COLOR MAP =====
window.COLOR_MAP = {
  Black:'#222',White:'#f5f5f5',Grey:'#808080','Light Grey':'#bdbdbd','Dark Grey':'#4a4a4a',
  Blue:'#1e90ff','Light Blue':'#87cefa','Dark Blue':'#0d47a1',Navy:'#001f3f',
  Red:'#e63946',Maroon:'#800000',Crimson:'#dc143c',
  Green:'#2a9d8f',Olive:'#708238',Mint:'#98d498',
  Yellow:'#ffbe0b',Mustard:'#d4a017',
  Pink:'#f48fb1','Hot Pink':'#ff1493',
  Purple:'#9c27b0',Lavender:'#e6e6fa',
  Orange:'#f77f00',Peach:'#ffb07c',
  Brown:'#8b4513',Chocolate:'#5c3317',
  Beige:'#f5f0dc',Cream:'#fffdd0',
  'Multi Color':'#b0a090'
};

// ===== NAVBAR SCROLL =====
window.addEventListener('scroll',()=>{
  const nb = document.getElementById('navbar');
  if(nb) nb.classList.toggle('scrolled', window.scrollY > 50);
});
