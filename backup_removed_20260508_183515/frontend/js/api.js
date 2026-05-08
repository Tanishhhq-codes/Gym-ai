/**
 * api.js
 * ──────────────────────────────────────────────────────────────────
 * Core layer for all HTTP communication with the FastAPI backend.
 *
 * Exports (globals used by every other module):
 *   API            - base URL string
 *   getToken()     - read JWT from localStorage
 *   setToken(t)    - write JWT to localStorage
 *   clearToken()   - remove JWT + cached user
 *   getUser()      - read cached user object
 *   setUser(u)     - write cached user object
 *   authHeaders()  - returns headers object with Bearer token
 *   apiFetch()     - authenticated fetch wrapper; auto-logout on 401
 */

// ── Base URL ──────────────────────────────────────────────────────
// Change this to your deployed backend URL before going to production.
const API = 'http://127.0.0.1:8000/api/v1';

// ── Token / User storage ──────────────────────────────────────────
function getToken() {
  return localStorage.getItem('gym_token');
}

function setToken(t) {
  localStorage.setItem('gym_token', t);
}

function clearToken() {
  localStorage.removeItem('gym_token');
  localStorage.removeItem('gym_user');
}

function getUser() {
  try {
    return JSON.parse(localStorage.getItem('gym_user') || 'null');
  } catch {
    return null;
  }
}

function setUser(u) {
  localStorage.setItem('gym_user', JSON.stringify(u));
}

// ── Auth headers ──────────────────────────────────────────────────
function authHeaders() {
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${getToken()}`,
  };
}

/**
 * apiFetch
 * Thin wrapper around fetch() that:
 *  1. Prepends the base API URL
 *  2. Injects Authorization header automatically
 *  3. Calls doLogout() on 401 Unauthorized (expired token)
 *
 * Usage:
 *   const res = await apiFetch('/workouts/today');
 *   const data = await res.json();
 */
async function apiFetch(path, opts = {}) {
  const url = API + path;
  const res = await fetch(url, {
    ...opts,
    headers: {
      ...(opts.headers || {}),
      ...authHeaders(),
    },
  });
  if (res.status === 401) {
    doLogout();
    return null;
  }
  return res;
}
