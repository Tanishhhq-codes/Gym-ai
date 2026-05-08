/**
 * form-analysis.js
 * ──────────────────────────────────────────────────────────────────
 * Handles the Form Analysis page: exercise selection, video upload,
 * API call to the MediaPipe backend, and results rendering.
 *
 * Pipeline (how it works):
 *   User picks exercise → uploads video → POST /vision/analyze
 *   → backend runs MediaPipe BlazePose frame-by-frame
 *   → calculates joint angles per frame
 *   → state machine counts reps
 *   → aggregates issues/score across all frames
 *   → returns JSON → displayFaResults() renders it here
 *
 * API calls:
 *   POST /vision/analyze  — multipart form: video file + exercise name
 *
 * Dependencies: api.js, app.js (showToast)
 */

// ── Module state ──────────────────────────────────────────────────
let faFile     = null;   // the File object chosen by the user
let faExercise = '';     // currently selected exercise key

// ── Exercise reference cues ───────────────────────────────────────
// Shown in the UI when an exercise is selected so the user knows
// what good form looks like before uploading.
const EXERCISE_CUES = {
  squat: [
    'Stand with feet shoulder-width apart, toes slightly out.',
    'Sit back and down — keep chest tall throughout.',
    'Drive knees out over toes at all times.',
    'Lower until thighs are parallel to the floor or below.',
  ],
  deadlift: [
    'Hinge at hips, set your lats before pulling.',
    'Bar stays in contact with your legs throughout the lift.',
    'Lock out fully: hips forward, squeeze glutes at the top.',
    'Neutral spine at all times — no upper or lower rounding.',
  ],
  bicep_curl: [
    'Upper arms pinned to your sides — only forearms move.',
    'Supinate (rotate) wrists as you curl up.',
    'Control the negative phase — 3 seconds on the way down.',
    'No body swing — if you must swing, the weight is too heavy.',
  ],
  overhead_press: [
    'Brace core and glutes tightly before pressing.',
    'Press straight overhead — not forward or backward.',
    'Lock out fully at the top — arms fully extended.',
    'No excessive lower-back arch — ribs tucked.',
  ],
  lunge: [
    'Step far enough forward — front shin should be vertical.',
    'Drop straight down, not forward.',
    'Back knee should nearly touch the floor.',
    'Keep torso upright — chest tall throughout.',
  ],
};

// ── Exercise selector ─────────────────────────────────────────────
/**
 * faExSelect
 * Called when a user clicks an exercise button in the grid.
 * Updates the hidden input, highlights the active button,
 * and renders the reference cues panel.
 *
 * @param {string} val  — exercise key, e.g. 'squat'
 */
function faExSelect(val) {
  faExercise = val;
  document.getElementById('fa-exercise').value = val;

  // Highlight selected button
  document.querySelectorAll('.fa-ex-btn').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('onclick')?.includes(`'${val}'`));
  });

  updateFaBtn();

  // Render form cues
  const cues = EXERCISE_CUES[val] || [];
  const panel = document.getElementById('fa-ref-panel');
  if (panel) {
    panel.innerHTML = `
      <div class="card-title">Exercise Reference</div>
      <div style="font-family:'Syne',sans-serif;font-size:15px;font-weight:700;margin-bottom:12px">
        ${capitalize(val)}
      </div>
      <div style="font-size:12px;font-weight:600;color:var(--text3);
                  text-transform:uppercase;letter-spacing:0.6px;margin-bottom:8px">
        Key Form Cues
      </div>
      ${cues.map((c, i) => `
        <div style="display:flex;gap:8px;padding:6px 0;border-bottom:1px solid var(--border);font-size:13px">
          <span style="color:var(--green);font-weight:700">${i + 1}.</span>
          ${c}
        </div>`).join('')}`;
  }
}

// ── File input handler ────────────────────────────────────────────
/**
 * faFileSelect
 * Called when the user picks a file via the file input.
 * Stores the file and updates the drop-zone UI.
 *
 * @param {HTMLInputElement} input
 */
function faFileSelect(input) {
  const file = input.files?.[0];
  if (!file) return;

  faFile = file;

  const infoEl = document.getElementById('fa-filename');
  if (infoEl) {
    infoEl.style.display = 'block';
    infoEl.textContent   = `📹 ${file.name} (${(file.size / 1024 / 1024).toFixed(1)} MB)`;
  }

  const dropZone = document.getElementById('fa-drop-zone');
  if (dropZone) {
    dropZone.style.borderColor = 'var(--green)';
  }

  updateFaBtn();
}

// ── Drag-and-drop handler ─────────────────────────────────────────
/**
 * faDrop
 * Handle video file dropped onto the drop zone.
 *
 * @param {DragEvent} e
 */
function faDrop(e) {
  e.preventDefault();
  const file = e.dataTransfer.files[0];
  if (file?.type?.startsWith('video/')) {
    const dt = new DataTransfer();
    dt.items.add(file);
    const fileInput = document.getElementById('fa-file');
    fileInput.files = dt.files;
    faFileSelect(fileInput);
  }
}

// ── Analyse button state ──────────────────────────────────────────
/**
 * updateFaBtn
 * Enable the Analyse button only when both a file and an exercise
 * have been selected.
 */
function updateFaBtn() {
  const btn   = document.getElementById('fa-btn');
  const ready = !!(faFile && faExercise);
  btn.disabled       = !ready;
  btn.style.opacity  = ready ? '1' : '0.4';
  btn.style.cursor   = ready ? 'pointer' : 'not-allowed';
}

// ── Form analysis API call ────────────────────────────────────────
/**
 * faAnalyse
 * POSTs the video + exercise name to the FastAPI backend.
 * The backend runs MediaPipe on every Nth frame, calculates
 * joint angles, counts reps via a state machine, and returns
 * an aggregated result JSON.
 */
async function faAnalyse() {
  const btn = document.getElementById('fa-btn');
  btn.disabled    = true;
  btn.textContent = '⏳ Analysing…';

  const form = new FormData();
  form.append('video',    faFile);
  form.append('exercise', faExercise);

  try {
    const res = await fetch(`${API}/vision/analyze`, {
      method:  'POST',
      headers: { 'Authorization': `Bearer ${getToken()}` },
      body:    form,
    });

    if (!res.ok) {
      const err = await res.json();
      showToast('Analysis failed: ' + (err.detail || 'Unknown error'), 'var(--red)');
      return;
    }

    const data = await res.json();
    displayFaResults(data);

  } catch (e) {
    showToast('Error: ' + e.message, 'var(--red)');
  } finally {
    btn.disabled    = false;
    btn.textContent = '🔍 Analyse Again';
    updateFaBtn();
  }
}

// ── Results renderer ──────────────────────────────────────────────
/**
 * displayFaResults
 * Renders the aggregated analysis JSON into the results section.
 *
 * Result schema (from exercise_analyzer.aggregate_video_analysis):
 * {
 *   exercise, total_reps, avg_score, final_score,
 *   top_issues: [{code, count, message, severity}],
 *   all_angles_avg: {joint: float},
 *   suggestions: [str],
 *   frame_count
 * }
 *
 * @param {object} d  — result from /vision/analyze
 */
function displayFaResults(d) {
  const resultsEl = document.getElementById('fa-results');
  const score     = d.final_score ?? d.avg_score ?? 0;

  // Score colour
  const scoreColor = score >= 80 ? 'var(--green)'
                   : score >= 60 ? 'var(--amber)'
                   : 'var(--red)';

  const scoreLabel = score >= 80 ? '✅ Excellent form! Keep it up.'
                   : score >= 60 ? '⚠️ Good form with some areas to improve.'
                   : '❌ Several issues detected — work through the suggestions below.';

  resultsEl.style.display = 'block';
  resultsEl.innerHTML = `
    <!-- Score + summary stats -->
    <div class="grid-4 section">
      <div class="stat-card" style="display:flex;flex-direction:column;align-items:center;justify-content:center">
        <div class="stat-label">Form Score</div>
        <div style="font-family:'Syne',sans-serif;font-size:52px;font-weight:800;color:${scoreColor};
                    border:4px solid ${scoreColor};border-radius:50%;width:90px;height:90px;
                    display:flex;align-items:center;justify-content:center;margin:6px 0">
          ${score}
        </div>
        <div style="font-size:12px;color:var(--text3);text-align:center">${scoreLabel}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Reps Detected</div>
        <div class="stat-value" style="color:var(--green)">${d.total_reps ?? 0}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Frames Analysed</div>
        <div class="stat-value" style="color:var(--blue)">${d.frame_count ?? 0}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Issues Found</div>
        <div class="stat-value" style="color:${(d.top_issues?.length ?? 0) === 0 ? 'var(--green)' : 'var(--amber)'}">
          ${d.top_issues?.length ?? 0}
        </div>
      </div>
    </div>

    <div class="grid-2 section">
      <!-- Issues -->
      <div class="card">
        <div class="card-title">Form Issues</div>
        <div id="fa-issues-list">
          ${(d.top_issues || []).length === 0
            ? '<div style="color:var(--green);font-size:13px">✅ No major issues detected!</div>'
            : (d.top_issues || []).map(issue => `
                <div style="display:flex;gap:12px;align-items:flex-start;padding:10px 0;
                            border-bottom:1px solid var(--border)">
                  <span style="font-size:20px;flex-shrink:0">
                    ${issue.severity === 'error' ? '🔴' : '🟡'}
                  </span>
                  <div>
                    <div style="font-weight:500;font-size:13px">
                      ${capitalize(issue.code || '')}
                      <span style="font-size:11px;color:var(--text3);margin-left:6px">
                        × ${issue.count ?? 1} frames
                      </span>
                    </div>
                    <div style="margin-top:2px;color:var(--text2);font-size:13px">
                      ${issue.message || ''}
                    </div>
                  </div>
                </div>`).join('')}
        </div>
      </div>

      <!-- Suggestions -->
      <div class="card">
        <div class="card-title">Coach Suggestions</div>
        <div id="fa-suggestions-list">
          ${(d.suggestions || []).length === 0
            ? '<div style="font-size:13px;color:var(--text3)">No additional suggestions.</div>'
            : (d.suggestions || []).map(s => `
                <div style="display:flex;gap:10px;padding:8px 0;border-bottom:1px solid var(--border);font-size:13px">
                  <span style="color:var(--green);flex-shrink:0">💡</span>
                  <span style="color:var(--text2)">${s}</span>
                </div>`).join('')}
        </div>
      </div>
    </div>

    <!-- Joint angle averages -->
    ${Object.keys(d.all_angles_avg || {}).length > 0 ? `
    <div class="card section">
      <div class="card-title">Average Joint Angles</div>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:10px">
        ${Object.entries(d.all_angles_avg).map(([joint, angle]) => `
          <div style="background:var(--bg3);border:1px solid var(--border);border-radius:8px;
                      padding:10px 12px;text-align:center">
            <div style="font-family:'Syne',sans-serif;font-size:20px;font-weight:700;color:var(--amber)">
              ${angle}°
            </div>
            <div style="font-size:11px;color:var(--text3);margin-top:2px">
              ${capitalize(joint.replace(/_angle$/, '').replace(/_deg$/, ''))}
            </div>
          </div>`).join('')}
      </div>
    </div>` : ''}`;

  resultsEl.scrollIntoView({ behavior: 'smooth' });
}
