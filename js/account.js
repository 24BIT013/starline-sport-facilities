const USERS_KEY = 'starline-demo-users-v1';
const SESSION_KEY = 'starline-demo-session-v1';
const ADMIN_EMAIL = 'admin@starline.demo';
const ADMIN_PASSWORD = 'starline123';
const $ = selector => document.querySelector(selector);
const loadUsers = () => { try { const users = JSON.parse(localStorage.getItem(USERS_KEY)); return Array.isArray(users) ? users : []; } catch (_) { return []; } };
function showView(name) {
  document.querySelectorAll('.account-view').forEach(view => view.classList.toggle('active', view.id === `${name}View`));
  document.querySelectorAll('[data-account-view]').forEach(tab => tab.classList.toggle('active', tab.dataset.accountView === name));
}
function message(element, value, isError = false) { element.textContent = value; element.classList.toggle('error', isError); }
document.querySelectorAll('[data-account-view]').forEach(button => button.addEventListener('click', () => showView(button.dataset.accountView)));
$('#registerForm').addEventListener('submit', event => {
  event.preventDefault(); const form = event.currentTarget; const info = $('#registerMessage');
  if (!form.reportValidity()) return;
  const name = $('#registerName').value.trim(); const email = $('#registerEmail').value.trim().toLowerCase(); const password = $('#registerPassword').value;
  if (password !== $('#registerConfirm').value) return message(info, 'Those passwords do not match.', true);
  if (email === ADMIN_EMAIL || loadUsers().some(user => user.email === email)) return message(info, 'An account with that email already exists.', true);
  const users = loadUsers(); users.push({ name, email, password, createdAt: new Date().toISOString() });
  localStorage.setItem(USERS_KEY, JSON.stringify(users)); localStorage.setItem(SESSION_KEY, JSON.stringify({ role: 'customer', name, email }));
  $('#profileName').textContent = `Welcome, ${name}`; $('#profileEmail').textContent = email; showView('profile');
});
$('#loginForm').addEventListener('submit', event => {
  event.preventDefault(); const form = event.currentTarget; const info = $('#loginMessage');
  if (!form.reportValidity()) return;
  const email = $('#loginEmail').value.trim().toLowerCase(); const password = $('#loginPassword').value;
  if (email === ADMIN_EMAIL && password === ADMIN_PASSWORD) {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ role: 'admin', name: 'Administrator', email })); location.href = 'admin.html'; return;
  }
  const user = loadUsers().find(item => item.email === email && item.password === password);
  if (!user) return message(info, 'Email or password is incorrect.', true);
  localStorage.setItem(SESSION_KEY, JSON.stringify({ role: 'customer', name: user.name, email: user.email }));
  $('#profileName').textContent = `Welcome, ${user.name}`; $('#profileEmail').textContent = user.email; showView('profile');
});
$('#logoutButton').addEventListener('click', () => { localStorage.removeItem(SESSION_KEY); showView('login'); });
try {
  const session = JSON.parse(localStorage.getItem(SESSION_KEY));
  if (session?.role === 'customer') { $('#profileName').textContent = `Welcome, ${session.name}`; $('#profileEmail').textContent = session.email; showView('profile'); }
  else if (session?.role === 'admin') location.href = 'admin.html';
} catch (_) { /* show the sign-in form */ }
