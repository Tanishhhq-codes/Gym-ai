/**
 * diet.js
 * ──────────────────────────────────────────────────────────────────
 * Loads and renders the Diet Plan page.
 *
 * API calls:
 *   GET  /diet/plan       — personalised meal plan + macro targets
 *   POST /diet/regenerate — force-generate a new plan
 *
 * Dependencies: api.js, app.js (showToast, loadedPages, loadPage)
 */

// ── Page loader ───────────────────────────────────────────────────
async function loadDiet() {
  const el = document.getElementById('page-diet');

  try {
    const res = await apiFetch('/diet/plan');

    if (!res?.ok) {
      el.innerHTML = `
        <div class="topbar">
          <div><div class="page-title">Diet Plan</div></div>
        </div>
        <div class="card" style="padding:32px;text-align:center">
          <div style="color:var(--text2);margin-bottom:16px">No diet plan found.</div>
          <button onclick="regenerateDiet()"
                  style="background:var(--green);border:none;border-radius:8px;padding:10px 24px;
                         font-family:'Syne',sans-serif;font-weight:700;color:#000;cursor:pointer">
            Generate My Plan
          </button>
        </div>`;
      return;
    }

    const d = await res.json();

    // ── Macro calorie breakdown ────────────────────────────────────
    const protCal  = (d.protein_target_g || 0) * 4;
    const carbsCal = (d.carbs_target_g   || 0) * 4;
    const fatsCal  = (d.fats_target_g    || 0) * 9;
    const total    = protCal + carbsCal + fatsCal || 1;

    const macros = [
      { label: 'Protein', val: d.protein_target_g, unit: 'g', color: '#39e07a', cal: protCal  },
      { label: 'Carbs',   val: d.carbs_target_g,   unit: 'g', color: '#4f8fff', cal: carbsCal },
      { label: 'Fats',    val: d.fats_target_g,    unit: 'g', color: '#f5a623', cal: fatsCal  },
    ];

    el.innerHTML = `
      <div class="topbar">
        <div>
          <div class="page-title">Diet Plan</div>
          <div class="page-sub">Personalised nutrition for your goal</div>
        </div>
      </div>

      <!-- Top stats -->
      <div class="grid-3 section">
        <div class="stat-card">
          <div class="stat-label">Daily Calories</div>
          <div class="stat-value" style="color:var(--amber)">
            ${(d.calories_target || 0).toLocaleString()}
          </div>
          <div class="stat-change">kcal target</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Protein Target</div>
          <div class="stat-value" style="color:var(--green)">${d.protein_target_g || 0}g</div>
          <div class="stat-change">per day</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Diet Type</div>
          <div class="stat-value" style="font-size:18px;color:var(--blue)">
            ${d.vegetarian ? 'Vegetarian' : 'Non-Veg'}
          </div>
        </div>
      </div>

      <!-- Macro breakdown + tips -->
      <div class="grid-2 section">
        <div class="card">
          <div class="card-title">Macro Split</div>
          ${macros.map(m => {
            const pct = Math.round(m.cal / total * 100);
            return `<div class="macro-bar-row">
              <div class="macro-bar-label">
                <span style="color:${m.color}">${m.label}</span>
                <span style="color:var(--text2)">${m.val}${m.unit} (${pct}%)</span>
              </div>
              <div class="macro-bar-track">
                <div class="macro-bar-fill" style="width:${pct}%;background:${m.color}"></div>
              </div>
            </div>`;
          }).join('')}
        </div>

        <div class="card">
          <div class="card-title">Quick Tips</div>
          <div style="font-size:13px;color:var(--text2);display:flex;flex-direction:column;gap:8px">
            <div>💧 Drink 3–4 litres of water daily.</div>
            <div>⏱️ Eat protein within 30–60 min after training.</div>
            <div>🥜 Peanuts: excellent budget protein (7g per 30g).</div>
            <div>🌙 Warm milk before bed — slow-release overnight protein.</div>
          </div>
        </div>
      </div>

      <!-- Meal plan -->
      <div class="card section">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px">
          <div class="card-title" style="margin-bottom:0">Meal Plan</div>
          <button onclick="regenerateDiet()"
                  style="font-size:12px;padding:6px 14px;background:transparent;border:1px solid var(--border2);
                         border-radius:6px;color:var(--text2);cursor:pointer;font-family:inherit">
            ↺ Regenerate
          </button>
        </div>
        ${(d.meals || []).map(meal => `
          <div class="meal-card">
            <div class="meal-time">${meal.time}</div>
            <div>
              <div class="meal-name">${meal.emoji || '🍽️'} ${meal.name}</div>
              <div class="meal-items">
                ${Array.isArray(meal.items) ? meal.items.join(' · ') : (meal.items || '')}
              </div>
            </div>
            <div>
              <div class="meal-cal">${meal.calories} kcal</div>
              <div class="meal-prot">${meal.protein}g protein</div>
            </div>
          </div>`).join('')}
      </div>`;

  } catch (e) {
    el.innerHTML = `<div style="padding:20px;color:var(--red)">Error loading diet plan: ${e.message}</div>`;
  }
}

// ── Regenerate ────────────────────────────────────────────────────
/**
 * regenerateDiet
 * Triggers a fresh plan generation from the AI backend,
 * then reloads the diet page.
 */
async function regenerateDiet() {
  showToast('Regenerating your diet plan…');
  try {
    const res = await apiFetch('/diet/regenerate', { method: 'POST' });
    if (res?.ok) {
      loadedPages.delete('diet');
      await loadPage('diet');
      showToast('✓ Diet plan updated!');
    } else {
      showToast('Failed to regenerate — please try again.', 'var(--red)');
    }
  } catch (e) {
    showToast('Error: ' + e.message, 'var(--red)');
  }
}
