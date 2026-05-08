/**
 * profile.js
 * ──────────────────────────────────────────────────────────────────
 * Loads and renders the Profile page.
 *
 * API calls:
 *   GET /users/me  — current user's full profile
 *
 * Dependencies: api.js
 */

async function loadProfile() {
  const el = document.getElementById('page-profile');

  try {
    const res = await apiFetch('/users/me');
    if (!res?.ok) {
      el.innerHTML = `
        <div class="topbar"><div><div class="page-title">Profile</div></div></div>
        <div style="padding:20px;color:var(--red)">Failed to load profile.</div>`;
      return;
    }

    const u        = await res.json();
    const initials = (u.name || '?')
      .split(' ')
      .map(p => p[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();

    const GOAL_LABELS = {
      muscle_gain: 'Muscle Gain',
      fat_loss:    'Fat Loss',
      strength:    'Strength',
      maintain:    'Maintain',
      tone:        'Toning',
    };
    const goalLabel = GOAL_LABELS[u.goal] || capitalize(u.goal || '—');

    // Alex's contextual assessment text based on experience level
    const firstName = u.name?.split(' ')[0] || 'You';
    const assessment = {
      beginner: `${firstName}'s in the adaptation phase — the most exciting time to train.
                 Focus on form, consistency, and building the habit.
                 Progress will come rapidly in the first 3 months.`,
      intermediate: `${firstName} has a solid foundation. Now it's about progressive overload,
                     smarter volume management, and dialling in nutrition to match training intensity.`,
      advanced: `${firstName}'s operating at a high level. Periodization, strategic deloads,
                 and precision nutrition are the levers now.`,
    }[u.experience] || `${firstName}'s profile is ready — complete workouts to get personalised insights.`;

    el.innerHTML = `
      <div class="topbar">
        <div>
          <div class="page-title">Profile</div>
          <div class="page-sub">Your athlete profile</div>
        </div>
      </div>

      <div class="profile-grid">
        <!-- Avatar card -->
        <div class="profile-card">
          <div class="prof-avatar">${initials}</div>
          <div class="prof-name">${u.name}</div>
          <div style="font-size:13px;color:var(--text3)">${u.email}</div>
          <div style="margin-top:8px;font-size:11px;padding:4px 12px;border-radius:20px;
                      background:var(--green-bg2);color:var(--green);
                      border:1px solid rgba(57,224,122,0.3)">
            ${goalLabel}
          </div>

          <!-- Mini stats row -->
          <div class="prof-stats">
            <div class="ps-item">
              <div class="ps-val">${u.age || '—'}</div>
              <div class="ps-lbl">Age</div>
            </div>
            <div class="ps-item">
              <div class="ps-val">${u.weight_kg || '—'}kg</div>
              <div class="ps-lbl">Weight</div>
            </div>
            <div class="ps-item">
              <div class="ps-val">${u.height_cm || '—'}cm</div>
              <div class="ps-lbl">Height</div>
            </div>
            <div class="ps-item">
              <div class="ps-val">${u.days_per_week}/wk</div>
              <div class="ps-lbl">Training</div>
            </div>
          </div>
        </div>

        <!-- Details + assessment -->
        <div>
          <div class="card section">
            <div class="card-title">Athlete Details</div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;font-size:14px">
              <div>
                <span style="color:var(--text3)">Experience:</span>
                <span style="text-transform:capitalize;margin-left:4px">${u.experience || '—'}</span>
              </div>
              <div>
                <span style="color:var(--text3)">Goal:</span>
                <span style="margin-left:4px">${goalLabel}</span>
              </div>
              <div>
                <span style="color:var(--text3)">Diet:</span>
                <span style="margin-left:4px">${u.vegetarian ? 'Vegetarian' : 'Non-Vegetarian'}</span>
              </div>
              <div>
                <span style="color:var(--text3)">Days/week:</span>
                <span style="margin-left:4px">${u.days_per_week}</span>
              </div>
            </div>
          </div>

          <div class="card section">
            <div class="card-title">Alex's Assessment</div>
            <div style="font-size:14px;color:var(--text2);line-height:1.6">
              ${assessment}
            </div>
          </div>
        </div>
      </div>`;

  } catch (e) {
    el.innerHTML = `<div style="padding:20px;color:var(--red)">Error loading profile: ${e.message}</div>`;
  }
}
