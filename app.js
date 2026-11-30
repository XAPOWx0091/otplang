let authMode = 'login';
let currentUser = null;
const TOKEN_KEY = 'warungotp_token';

// === GANTI INI SAMA URL BACKEND RAILWAY LU ===
// Contoh: https://warung-otp-xxx.up.railway.app
// Kalo frontend & backend jadi 1 di Railway, kosongin aja jadi ''
const API_BASE = "";

function apiUrl(path) {
  return API_BASE ? API_BASE + path : path;
}

function showAuth(mode) {
  authMode = mode;
  document.getElementById('landing').classList.add('hidden');
  document.getElementById('dashboard').classList.add('hidden');
  document.getElementById('auth').classList.remove('hidden');
  document.getElementById('authTitle').textContent = mode === 'login' ? 'Login akun' : 'Buat akun baru';
  document.getElementById('authSub').textContent = mode === 'login' ? 'Masuk untuk lanjut ke dashboard.' : 'Daftar akun untuk mulai menggunakan platform.';
  document.getElementById('authSubmit').innerHTML = (mode === 'login' ? 'Masuk' : 'Daftar akun') + ' <span>↗</span>';
  document.getElementById('authExtra').classList.toggle('hidden', mode === 'login');
  document.getElementById('registerFields').classList.toggle('hidden', mode === 'login');
  document.getElementById('loginUserLabel').classList.toggle('hidden', mode === 'register');
  document.getElementById('authUser').classList.toggle('hidden', mode === 'register');
  document.getElementById('authUser').required = mode === 'login';
  ['authName', 'authUsername', 'authEmail', 'authConfirm'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.required = mode === 'register';
  });
  document.getElementById('authPass').minLength = 8;
  document.getElementById('authSwitch').innerHTML = mode === 'login' ? 'Belum punya akun? <a onclick="showAuth(\'register\')">Daftar sekarang</a>' : 'Sudah punya akun? <a onclick="showAuth(\'login\')">Login</a>';
}

function backLanding() {
  localStorage.removeItem(TOKEN_KEY);
  currentUser = null;
  document.getElementById('auth').classList.add('hidden');
  document.getElementById('dashboard').classList.add('hidden');
  document.getElementById('landing').classList.remove('hidden');
}

async function submitAuth(e) {
  e.preventDefault();
  const submit = document.getElementById('authSubmit');
  submit.disabled = true;
  try {
    let payload;
    if (authMode === 'register') {
      const password = document.getElementById('authPass').value;
      if (password !== document.getElementById('authConfirm').value) { toast('Password dan konfirmasi tidak sama.'); return; }
      payload = { name: document.getElementById('authName').value, username: document.getElementById('authUsername').value, email: document.getElementById('authEmail').value, password };
    } else {
      payload = { usernameOrEmail: document.getElementById('authUser').value, password: document.getElementById('authPass').value };
    }
    // === FIX: pake API_BASE ===
    const res = await fetch(apiUrl(`/api/${authMode}`), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) });
    const data = await res.json().catch(() => ({ message: 'Respons server tidak valid.' }));
    if (!res.ok) throw new Error(data.message || 'Permintaan gagal.');
    localStorage.setItem(TOKEN_KEY, data.token);
    currentUser = data.user;
    showDashboard(data.user);
    toast(authMode === 'register' ? 'Pendaftaran berhasil!' : 'Login berhasil!');
  } catch (err) {
    toast(err.message || 'Server tidak dapat dihubungi.');
  } finally { submit.disabled = false; }
}

function showDashboard(user) {
  currentUser = user;
  document.getElementById('landing').classList.add('hidden');
  document.getElementById('auth').classList.add('hidden');
  document.getElementById('dashboard').classList.remove('hidden');
  const username = user.username || 'Member';
  document.getElementById('headerUsername').textContent = username;
  document.getElementById('profileName').textContent = user.name || username;
  document.getElementById('profileUsername').value = username;
  document.getElementById('profileEmail').value = user.email || '-';
  document.getElementById('profileAccountId').value = user.id || '-';
  document.getElementById('profileCreatedAt').value = user.createdAt ? new Date(user.createdAt).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }) : '-';
  goPage('overview');
}

async function restoreSession() {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) return;
  try {
    // === FIX: pake API_BASE ===
    const res = await fetch(apiUrl('/api/me'), { headers: { authorization: `Bearer ${token}` } });
    if (!res.ok) throw new Error('expired');
    const data = await res.json();
    showDashboard(data.user);
  } catch { localStorage.removeItem(TOKEN_KEY); }
}

function goPage(page) {
  document.querySelectorAll('.dash-view').forEach(v => v.classList.add('hidden'));
  const el = document.getElementById('view-' + page);
  if (el) el.classList.remove('hidden');
  document.querySelectorAll('.side-item[data-page]').forEach(b => b.classList.toggle('active', b.dataset.page === page));
  const labels = { overview: 'Dashboard', order: 'Order Nokos', active: 'Pesanan Aktif', history: 'Riwayat Pesanan', deposit: 'Deposit Saldo', deposits: 'Riwayat Deposit', profile: 'Profil Saya' };
  document.getElementById('crumb').textContent = labels[page] || page;
  document.getElementById('sidebar').classList.remove('open');
}
function toggleSidebar() { document.getElementById('sidebar').classList.toggle('open') }
function toggleMenu() { toast('Gunakan tombol Login atau Daftar untuk masuk.'); }
function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(window.toastTimer);
  window.toastTimer = setTimeout(() => t.classList.remove('show'), 2700)
}
document.addEventListener('DOMContentLoaded', restoreSession);