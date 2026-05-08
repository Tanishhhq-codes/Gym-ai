/**
 * dashboard.js
 * ──────────────────────────────────────────────────────────────────
 * Loads and renders the Dashboard page.
 *
 * API calls:
 *   GET /ai/motivation       — today's personalised motivational message
 *   GET /progress/analytics  — stats: streak, consistency, strength trend
 *   GET /workouts/today      — preview of today's workout
 *
 * Dependencies: api.js, helpers.js
 */

async function loadDashboard() {
  // ── 1. Motivation banner ───────────────────────────────────────
  try {
    const res = await apiFetch('/ai/motivation');
    if (res?.ok) {
      const d = await res.json();
      const el = document.getElementById('dash-mot');
      if (el) el.textContent = d.message;
    }
  } catch { /* non-critical — fail silently */ }

  // ── 2. Progress stats ──────────────────────────────────────────
  try {
    const res = await apiFetch('/progress/analytics');
    if (res?.ok) {
      const d = await res.json();

      _setInner('ds-streak',       d.current_streak      ?? 0);
      _setInner('ds-consistency',  (d.consistency_pct    ?? 0) + '%');
      _setInner('ds-sessions',     d.total_sessions_completed ?? 0);

      // Strength index + trend arrow
      const sd = d.strength_data;
      if (sd?.length) {
        _setInner('ds-strength', sd[sd.length - 1].index);
        const pct   = d.strength_change_pct ?? 0;
        const chEl  = document.getElementById('ds-strength-change');
        if (chEl) {
          chEl.textContent = (pct >= 0 ? '▲ +' : '▼ ') + pct + '% since start';
          chEl.className   = 'stat-change ' + (pct >= 0 ? 'up' : 'down');
        }
      }

      // Insights list
      const insEl = document.getElementById('dash-insights');
      if (insEl) {
        const ins = d.insights || [];
        insEl.innerHTML = ins.length
          ? ins.map(i =>
              `<div class="insight-item">
                <div class="insight-icon">${i.icon}</div>
                <div class="insight-text">${i.text}</div>
              </div>`
            ).join('')
          : '<div style="font-size:13px;color:var(--text3)">Complete some sessions to see insights here.</div>';
      }
    }
  } catch (e) {
    console.warn('Dashboard stats error:', e);
  }

  // ── 3. Workout preview ─────────────────────────────────────────
  try {
    const res = await apiFetch('/workouts/today');
    if (res?.ok) {
      const d  = await res.json();
      const el = document.getElementById('dash-workout-preview');
      if (!el) return;

      if (d.type === 'rest') {
        el.innerHTML = `<div style="font-size:14px;color:var(--text2);padding:8px 0">
          🛌 Rest day today — recovery is part of the process.
        </div>`;
      } else {
        const split     = d.split || '';
        const exercises = (d.exercises || []).slice(0, 3);

        el.innerHTML = `
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px">
            <div style="font-family:'Syne',sans-serif;font-size:16px;font-weight:700">
              ${getSplitLabel(split)}
            </div>
            <span class="split-badge ${getSplitCls(split)}">${split.toUpperCase()}</span>
          </div>
          ${exercises.map(ex => `
            <div style="display:flex;justify-content:space-between;padding:6px 0;
                        border-bottom:1px solid var(--border);font-size:13px">
              <span>${ex.name}</span>
              <span style="color:var(--amber)">${ex.sets}×${ex.reps_target} @ ${ex.weight_kg}kg</span>
            </div>`
          ).join('')}
          ${d.exercises?.length > 3
            ? `<div style="font-size:12px;color:var(--text3);margin-top:8px">
                +${d.exercises.length - 3} more exercises
               </div>`
            : ''}`;
      }
    }
  } catch (e) {
    console.warn('Dashboard workout preview error:', e);
  }
}

// ── Private helper ─────────────────────────────────────────────────
function _setInner(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}
