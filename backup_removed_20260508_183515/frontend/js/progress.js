/**
 * progress.js
 * ──────────────────────────────────────────────────────────────────
 * Loads and renders the Progress page.
 *
 * API calls:
 *   GET /progress/analytics  — sessions, streak, consistency, strength data
 *
 * Dependencies: api.js, app.js
 */

async function loadProgress() {
  const el = document.getElementById('page-progress');

  try {
    const res = await apiFetch('/progress/analytics');

    if (!res?.ok) {
      el.innerHTML = `
        <div class="topbar">
          <div><div class="page-title">Progress</div></div>
        </div>
        <div class="card" style="padding:32px;text-align:center;color:var(--text2)">
          Complete some workout sessions to see your progress here.
        </div>`;
      return;
    }

    const d = await res.json();

    el.innerHTML = `
      <div class="topbar">
        <div>
          <div class="page-title">Progress</div>
          <div class="page-sub">Strength, consistency, and body changes</div>
        </div>
      </div>

      <!-- Key stats -->
      <div class="grid-4 section">
        <div class="stat-card">
          <div class="stat-label">Total Sessions</div>
          <div class="stat-value" style="color:var(--green)">${d.total_sessions_completed ?? 0}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Strength Gain</div>
          <div class="stat-value" style="color:var(--amber)">
            ${(d.strength_change_pct ?? 0) >= 0 ? '+' : ''}${d.strength_change_pct ?? 0}%
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Consistency</div>
          <div class="stat-value" style="color:var(--blue)">${d.consistency_pct ?? 0}%</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Current Streak</div>
          <div class="stat-value">${d.current_streak ?? 0}</div>
          <div class="stat-change">sessions</div>
        </div>
      </div>

      <!-- AI insights -->
      <div class="card section">
        <div class="card-title">Alex's Insights</div>
        ${(d.insights || []).length
          ? (d.insights).map(i =>
              `<div class="insight-item">
                <div class="insight-icon">${i.icon}</div>
                <div class="insight-text">${i.text}</div>
              </div>`).join('')
          : '<div style="font-size:13px;color:var(--text3);padding:8px 0">Complete more sessions to generate personalised insights.</div>'}
      </div>

      <!-- Strength trend table -->
      ${d.strength_data?.length ? `
      <div class="card section">
        <div class="card-title">Strength Trend</div>
        <div style="overflow-x:auto">
          <table style="width:100%;border-collapse:collapse;font-size:13px">
            <thead>
              <tr>
                <th style="text-align:left;padding:6px 8px;color:var(--text3);
                           font-size:11px;text-transform:uppercase;font-weight:600">Week</th>
                <th style="text-align:right;padding:6px 8px;color:var(--text3);
                           font-size:11px;text-transform:uppercase;font-weight:600">Strength Index</th>
              </tr>
            </thead>
            <tbody>
              ${d.strength_data.map(r => `
                <tr>
                  <td style="padding:8px;border-bottom:1px solid var(--border);color:var(--text2)">
                    ${r.week}
                  </td>
                  <td style="padding:8px;border-bottom:1px solid var(--border);
                             text-align:right;font-family:'Syne',sans-serif;
                             font-weight:700;color:var(--green)">
                    ${r.index}
                  </td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>` : ''}`;

  } catch (e) {
    el.innerHTML = `<div style="padding:20px;color:var(--red)">Error loading progress: ${e.message}</div>`;
  }
}
