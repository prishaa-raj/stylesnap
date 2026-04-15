// AUTH MODULE

// ── REGISTER ──────────────────────────────────────────────────────────────────
const regForm = document.getElementById('registerForm');
if (regForm) {
  const btn = regForm.querySelector('button[type=submit]');
  if (btn) btn.addEventListener('click', handleRegister);
}
function handleRegister(e) {
  e.preventDefault();
  const name     = document.getElementById('name')?.value.trim();
  const email    = document.getElementById('email')?.value.trim();
  const password = document.getElementById('password')?.value;

  clearAlert();
  if (!name || !email || !password) { showAlert('Please fill in all fields.', 'error'); return; }
  if (password.length < 4)          { showAlert('Password must be at least 4 characters.', 'error'); return; }

  let users = JSON.parse(localStorage.getItem('users')) || [];
  if (users.find(u => u.email === email)) { showAlert('An account with this email already exists.', 'error'); return; }

  users.push({ name, email, password });
  localStorage.setItem('users', JSON.stringify(users));
  sessionStorage.setItem('justRegistered', '1');
  window.location.href = 'login.html';
}

// ── LOGIN ─────────────────────────────────────────────────────────────────────
const loginForm = document.getElementById('loginForm');
if (loginForm) {
  if (sessionStorage.getItem('justRegistered')) {
    sessionStorage.removeItem('justRegistered');
    showAlert('Account created! Please sign in.', 'success');
  }
  const btn = loginForm.querySelector('button[type=submit]');
  if (btn) btn.addEventListener('click', handleLogin);
}
function handleLogin(e) {
  e.preventDefault();
  const email    = document.getElementById('email')?.value.trim();
  const password = document.getElementById('password')?.value;

  clearAlert();
  if (!email || !password) { showAlert('Please enter your email and password.', 'error'); return; }

  const users = JSON.parse(localStorage.getItem('users')) || [];
  const user  = users.find(u => u.email === email && u.password === password);
  if (!user) { showAlert('Invalid email or password. Please try again.', 'error'); return; }

  localStorage.setItem('currentUser', JSON.stringify(user));
  sessionStorage.setItem('mixCount', '0');
  window.location.href = 'dashboard.html';
}

// Also handle Enter key on inputs
document.querySelectorAll('.form-input').forEach(inp => {
  inp.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      const btn = document.querySelector('button[type=submit]');
      if (btn) btn.click();
    }
  });
});

// ── ALERT HELPERS ─────────────────────────────────────────────────────────────
function showAlert(msg, type) {
  clearAlert();
  const el = document.createElement('div');
  el.className = `auth-alert auth-alert-${type}`;
  const icons = {
    error:   `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`,
    success: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>`
  };
  el.innerHTML = `${icons[type] || ''}${msg}`;
  const form = document.querySelector('.auth-form');
  if (form) form.insertBefore(el, form.firstChild);
}
function clearAlert() {
  document.querySelector('.auth-alert')?.remove();
}
