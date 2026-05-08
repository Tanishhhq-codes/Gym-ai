/**
 * equipment.js
 * ──────────────────────────────────────────────────────────────────
 * Loads and renders the Gym Equipment page.
 *
 * API calls:
 *   GET /equipment/gym  — list of machines and the exercises they enable
 *
 * Why this matters:
 *   The workout generator only selects exercises available on the
 *   gym's specific equipment. This page lets users see exactly what
 *   is available and understand why certain exercises appear.
 *
 * Dependencies: api.js
 */

async function loadEquipment() {
  const el = document.getElementById('page-equipment');

  try {
    const res = await apiFetch('/equipment/gym');

    if (!res?.ok) {
      el.innerHTML = `
        <div class="topbar">
          <div><div class="page-title">Gym Equipment</div></div>
        </div>
        <div class="card" style="padding:32px;text-align:center;color:var(--text2)">
          No equipment data found. Ask your gym manager to add equipment.
        </div>`;
      return;
    }

    const machines = await res.json();

    el.innerHTML = `
      <div class="topbar">
        <div>
          <div class="page-title">Gym Equipment</div>
          <div class="page-sub">Available machines · workouts are filtered to these</div>
        </div>
      </div>

      <!-- Summary bar -->
      <div class="card section" style="margin-bottom:20px">
        <div class="card-title">Your Gym</div>
        <div style="font-size:13px;color:var(--text2)">
          ${machines.length} machines available — all workouts are automatically
          tailored to the equipment listed below.
        </div>
      </div>

      <!-- Equipment grid -->
      <div class="equip-grid">
        ${machines.map(eq => `
          <div class="equip-card">
            <div style="font-weight:600;font-size:13px;margin-bottom:8px">
              ${eq.machine}
            </div>
            <div>
              ${(eq.exercises || []).map(e =>
                `<span class="equip-tag">${e}</span>`
              ).join('')}
            </div>
          </div>`).join('')}
      </div>`;

  } catch (e) {
    el.innerHTML = `<div style="padding:20px;color:var(--red)">Error loading equipment: ${e.message}</div>`;
  }
}
