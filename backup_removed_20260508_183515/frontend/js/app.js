/**
 * app.js
 * ──────────────────────────────────────────────────────────────────
 * Client-side SPA page routing and global UI utilities.
 *
 * Exports:
 *   showPage(name)    — activate a page tab and lazy-load its data
 *   loadPage(name)    — dispatch to the correct loadXxx() function
 *   showToast(msg)    — display a temporary notification banner
 *
 * Dependencies: auth.js (initApp), and all page modules (dashboard.js etc.)
 */

// ── Page metadata ─────────────────────────────────────────────────
// Maps page IDs → header titles + subtitles rendered in the topbar.
const PAGE_META = {
  dashboard: { title: 'Dashboard',        sub: 'Your training overview' },
  workout:   { title: "Today's Workout",  sub: '' },
  progress:  { title: 'Progress',         sub: 'Strength, consistency, and body changes' },
  diet:      { title: 'Diet Plan',        sub: 'Personalised nutrition for your goal' },
  equipment: { title: 'Gym Equipment',    sub: 'Available machines at your gym' },
  analysis:  { title: 'Form Analysis',    sub: 'AI-powered pose detection and technique scoring' },
  profile:   { title: 'Profile',          sub: 'Your athlete profile' },
  chat:      { title: 'AI Coach',         sub: 'Ask anything about training, diet, and recovery' },
};

// Tracks which pages have been loaded to avoid redundant API calls.
let loadedPages = new Set();

// ── Page router ───────────────────────────────────────────────────
/**
 * showPage
 * 1. Hides all .page divs, shows the one with id="page-{name}"
 * 2. Updates the active nav-item highlight in the sidebar
 * 3. Lazy-loads the page's data on first visit
 * 4. Initialises chat on first open
 *
 * @param {string} name  - page identifier, e.g. 'dashboard', 'workout'
 */
function showPage(name) {
  // Swap visible page
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const pageEl = document.getElementById('page-' + name);
  if (pageEl) pageEl.classList.add('active');

  // Highlight nav item whose onclick contains this page name
  document.querySelectorAll('.nav-item').forEach(n => {
    const onclk = n.getAttribute('onclick') || '';
    n.classList.toggle('active', onclk.includes(`'${name}'`));
  });

  // Lazy-load page data (only on first visit)
  if (!loadedPages.has(name)) {
    loadedPages.add(name);
    loadPage(name);
  }

  // Initialise chat widget on first open
  if (name === 'chat' && typeof chatInitialized !== 'undefined' && !chatInitialized) {
    initChat();
  }
}

/**
 * loadPage
 * Dispatch table that calls the correct async loader for each page.
 * Each loadXxx() function is defined in its own JS module file.
 *
 * @param {string} name  - page identifier
 */
async function loadPage(name) {
  if (name === 'dashboard')  await loadDashboard();
  if (name === 'workout')    await loadWorkout();
  if (name === 'progress')   await loadProgress();
  if (name === 'diet')       await loadDiet();
  if (name === 'equipment')  await loadEquipment();
  if (name === 'profile')    await loadProfile();
  // 'analysis' and 'chat' pages are static HTML — no loader needed
}

// ── Toast notification ────────────────────────────────────────────
/**
 * showToast
 * Show a transient notification at the bottom of the screen.
 *
 * @param {string} msg    - message to display
 * @param {string} color  - CSS color for text/border (default: green)
 */
function showToast(msg, color = 'var(--green)') {
  const t = document.getElementById('toast');
  t.textContent     = msg;
  t.style.borderColor = color;
  t.style.color       = color;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 3000);
}
