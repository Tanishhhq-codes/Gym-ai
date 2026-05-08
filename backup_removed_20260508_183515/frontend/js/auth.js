/**
 * auth.js
 * ──────────────────────────────────────────────────────────────────
 * Handles all authentication flows and session management:
 *   - showScreen()        — toggle between login / register / app
 *   - doLogin()           — authenticate and obtain JWT
 *   - doRegister()        — create new account + auto-login
 *   - doLogout()          — clear session and return to login
 *   - loadUserProfile()   — fetch /users/me and cache result
 *   - updateSidebarUser() — update avatar + name in the sidebar
 *   - initApp()           — show the main app shell and load dashboard
 *
 * Dependencies: api.js (API, apiFetch, setToken, clearToken, setUser)
 */

// ── Screen router ─────────────────────────────────────────────────
/**
 * showScreen
 * Swap between the three top-level views: 'login' | 'register' | 'app'
 */
function showScreen(name) {
  document.getElementById('screen-login').style.display    = name === 'login'    ? 'flex' : 'none';
  document.getElementById('screen-register').style.display = name === 'register' ? 'flex' : 'none';
  document.getElementById('screen-app').style.display      = name === 'app'      ? 'flex' : 'none';
}

// ── Login ─────────────────────────────────────────────────────────
async function doLogin() {
  const btn   = document.getElementById('login-btn');
  const errEl = document.getElementById('login-error');
  errEl.classList.remove('show');

  const email    = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;

  if (!email || !password) {
    errEl.textContent = 'Please enter your email and password.';
    errEl.classList.add('show');
    return;
  }

  btn.disabled    = true;
  btn.textContent = 'Signing in…';

  try {
    const res = await fetch(`${API}/users/login`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ email, password }),
    });
    const data = await res.json();

    if (!res.ok) {
      errEl.textContent = data.detail || 'Login failed. Check your credentials.';
      errEl.classList.add('show');
      return;
    }

    setToken(data.access_token);
    await loadUserProfile();
    initApp();

  } catch {
    errEl.textContent = 'Cannot reach server. Make sure the backend is running on port 8000.';
    errEl.classList.add('show');
  } finally {
    btn.disabled    = false;
    btn.textContent = 'Sign In';
  }
}

// ── Register ──────────────────────────────────────────────────────
async function doRegister() {
  const btn   = document.getElementById('reg-btn');
  const errEl = document.getElementById('reg-error');
  errEl.classList.remove('show');

  const name       = document.getElementById('reg-name').value.trim();
  const email      = document.getElementById('reg-email').value.trim();
  const password   = document.getElementById('reg-password').value;
  const age        = parseInt(document.getElementById('reg-age').value);
  const weight_kg  = parseFloat(document.getElementById('reg-weight').value);
  const height_cm  = parseFloat(document.getElementById('reg-height').value);
  const days       = parseInt(document.getElementById('reg-days').value) || 4;
  const goal       = document.getElementById('reg-goal').value;
  const experience = document.getElementById('reg-experience').value;
  const vegetarian = document.getElementById('reg-veg').checked;

  if (!name || !email || !password || !age || !weight_kg || !height_cm) {
    errEl.textContent = 'Please fill in all required fields.';
    errEl.classList.add('show');
    return;
  }
  if (password.length < 6) {
    errEl.textContent = 'Password must be at least 6 characters.';
    errEl.classList.add('show');
    return;
  }

  btn.disabled    = true;
  btn.textContent = 'Creating account…';

  try {
    const res = await fetch(`${API}/users/register`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({
        name, email, password, age, weight_kg, height_cm,
        goal, experience, days_per_week: days, vegetarian,
      }),
    });
    const data = await res.json();

    if (!res.ok) {
      errEl.textContent = data.detail || 'Registration failed. Please try again.';
      errEl.classList.add('show');
      return;
    }

    setToken(data.access_token);
    await loadUserProfile();
    initApp();

  } catch {
    errEl.textContent = 'Cannot reach server. Make sure the backend is running on port 8000.';
    errEl.classList.add('show');
  } finally {
    btn.disabled    = false;
    btn.textContent = 'Create Account';
  }
}

// ── Logout ────────────────────────────────────────────────────────
function doLogout() {
  clearToken();
  // Reset chat state (defined in chat.js)
  if (typeof chatHistory !== 'undefined') chatHistory = [];
  if (typeof chatInitialized !== 'undefined') chatInitialized = false;
  showScreen('login');
}

// ── User profile ──────────────────────────────────────────────────
/**
 * loadUserProfile
 * Fetches the current user from /users/me, caches it in localStorage,
 * and updates the sidebar. Returns the user object.
 */
async function loadUserProfile() {
  const res = await apiFetch('/users/me');
  if (!res) return null;
  const user = await res.json();
  setUser(user);
  updateSidebarUser(user);
  return user;
}

/**
 * updateSidebarUser
 * Renders the user's initials and name in the sidebar bottom pill.
 */
function updateSidebarUser(user) {
  const initials = (user.name || '?')
    .split(' ')
    .map(p => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  document.getElementById('sidebar-avatar').textContent = initials;
  document.getElementById('sidebar-name').textContent   = user.name;
}

// ── App init ──────────────────────────────────────────────────────
/**
 * initApp
 * Called after a successful login or register.
 * Shows the main app shell and navigates to the dashboard.
 */
function initApp() {
  showScreen('app');
  showPage('dashboard');
}
