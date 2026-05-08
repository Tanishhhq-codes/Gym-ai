/**
 * workout.js
 * ──────────────────────────────────────────────────────────────────
 * Loads and renders the Today's Workout page.
 *
 * API calls:
 *   GET  /workouts/today  — personalised workout plan for today
 *   POST /workouts/log    — submit completed session
 *
 * State:
 *   currentWorkout  — cached today's workout object (used by markComplete)
 *
 * Dependencies: api.js, helpers.js, app.js (showToast, loadedPages)
 */

// Module-level state — holds today's workout so markComplete() can read it.
let currentWorkout = null;

// ── Page loader ───────────────────────────────────────────────────
async function loadWorkout() {
  const el = document.getElementById('page-workout');
  el.innerHTML = `<div class="page-loader">
    <div class="loading-spinner"></div> Generating your personalised workout…
  </div>`;

  try {
    const res = await apiFetch('/workouts/today');
    if (!res?.ok) {
      el.innerHTML = '<div style="padding:20px;color:var(--red)">Failed to load workout. Please try again.</div>';
      return;
    }

    const d = await res.json();
    currentWorkout = d;

    // ── Rest day ──────────────────────────────────────────────────
    if (d.type === 'rest') {
      el.innerHTML = `
        <div class="topbar">
          <div>
            <div class="page-title">Rest Day</div>
            <div class="page-sub">Recovery &amp; Growth</div>
          </div>
        </div>
        <div class="mot-banner">
          <div class="trainer-bubble">🛌</div>
          <div>
            <div class="mot-name">Alex says</div>
            <div class="mot-msg">${d.message || 'Rest is where the gains are made. Hydrate, sleep, and recover.'}</div>
          </div>
        </div>
        <div class="card">
          <div style="font-size:14px;color:var(--text2)">
            Your next training day is tomorrow. Use today to stretch, walk, and let your muscles rebuild.
          </div>
        </div>`;
      return;
    }

    // ── Training day ──────────────────────────────────────────────
    const split = d.split || '';

    el.innerHTML = `
      <div class="topbar">
        <div>
          <div class="page-title">${getSplitLabel(split)}</div>
          <div class="page-sub">${formatDate(new Date())}</div>
        </div>
      </div>

      <div class="mot-banner">
        <div class="trainer-bubble">🎯</div>
        <div>
          <div class="mot-name">Alex says</div>
          <div class="mot-msg">${d.motivation || "Every rep is an investment. Let's go!"}</div>
        </div>
      </div>

      <!-- Warm-up -->
      <div class="card section">
        <div class="card-title">Warm-up</div>
        <div style="display:flex;align-items:center;gap:12px;background:var(--blue-bg);
                    border:1px solid rgba(79,143,255,0.15);border-radius:var(--radius-sm);padding:12px 16px">
          <span style="font-size:20px">🚶</span>
          <div style="font-size:13px">
            <strong>${d.warm_up?.type || 'Treadmill Walk'}</strong> — 
            ${d.warm_up?.duration_minutes || 5} minutes. 
            ${d.warm_up?.notes || 'Keep a comfortable pace to raise your heart rate.'}
          </div>
        </div>
      </div>

      <!-- Exercises -->
      <div class="card section">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px">
          <div>
            <div style="font-family:'Syne',sans-serif;font-size:20px;font-weight:800">
              ${getSplitLabel(split)}
            </div>
            <div style="font-size:12px;color:var(--text3)">
              ~${d.estimated_duration_minutes || 55} min · ${(d.exercises || []).length} exercises
            </div>
          </div>
          <span class="split-badge ${getSplitCls(split)}">${split.toUpperCase()}</span>
        </div>

        ${(d.exercises || []).map(ex => `
          <div class="exercise-row">
            <div class="ex-name">${ex.name}</div>
            <div class="ex-meta">${ex.muscle_group} · target RPE ${ex.rpe_target || 7}</div>
            <div class="ex-pills">
              <span class="pill">${ex.sets} sets</span>
              <span class="pill">${ex.reps_target} reps</span>
              <span class="pill weight">${ex.weight_kg}kg</span>
              <span class="pill rpe">RPE ${ex.rpe_target || 7}</span>
            </div>
            ${(ex.progression_note || ex.form_cue)
              ? `<div class="ex-note">
                  ${ex.progression_note || ''}
                  ${ex.form_cue ? '· <em>' + ex.form_cue + '</em>' : ''}
                 </div>`
              : ''}
          </div>`
        ).join('')}
      </div>

      <!-- Cool-down -->
      <div class="card section">
        <div class="card-title">Cool-down</div>
        <div style="display:flex;align-items:center;gap:12px;background:var(--green-bg);
                    border:1px solid rgba(57,224,122,0.15);border-radius:var(--radius-sm);padding:12px 16px">
          <span style="font-size:20px">🧘</span>
          <div style="font-size:13px">
            <strong>${d.cool_down?.type || 'Stretching'}</strong> — 
            ${d.cool_down?.duration_minutes || 5} minutes. 
            ${d.cool_down?.notes || 'Focus on the muscles you trained today.'}
          </div>
        </div>
      </div>

      <!-- Complete button -->
      <div style="margin-top:8px">
        <button
          onclick="markComplete()"
          style="background:var(--green);border:none;border-radius:var(--radius-sm);
                 padding:13px 32px;font-family:'Syne',sans-serif;font-size:15px;font-weight:700;
                 color:#000;cursor:pointer;transition:all 0.15s"
          onmouseover="this.style.background='#2dd469'"
          onmouseout="this.style.background='var(--green)'">
          ✓ Mark Session Complete
        </button>
      </div>`;

  } catch (e) {
    el.innerHTML = `<div style="padding:20px;color:var(--red)">Error loading workout: ${e.message}</div>`;
  }
}

// ── Mark complete ─────────────────────────────────────────────────
/**
 * markComplete
 * Submits the completed workout session to the backend.
 * Assumes all sets were completed at target reps and weight.
 * Navigates to progress page on success.
 */
async function markComplete() {
  if (!currentWorkout?.exercises) return;

  const payload = {
    split:     currentWorkout.split,
    exercises: currentWorkout.exercises.map(ex => ({
      name: ex.name,
      sets: Array.from({ length: ex.sets }, () => ({
        reps_target:    ex.reps_target,
        reps_completed: ex.reps_target,
        weight_kg:      ex.weight_kg,
        rpe:            ex.rpe_target || 7,
      })),
    })),
    notes: '',
  };

  try {
    const res = await apiFetch('/workouts/log', {
      method: 'POST',
      body:   JSON.stringify(payload),
    });
    if (res?.ok) {
      showToast('✓ Session logged! Great work today.');
      // Force reload of progress and dashboard on next visit
      loadedPages.delete('progress');
      loadedPages.delete('dashboard');
      setTimeout(() => showPage('progress'), 1500);
    } else {
      showToast('Failed to log session — please try again.', 'var(--red)');
    }
  } catch (e) {
    showToast('Error: ' + e.message, 'var(--red)');
  }
}
