# GymAI v3 — AI Personal Trainer
### A Senior Engineer's Complete Architecture Guide

---

## PROJECT STRUCTURE

```
gym_v3/
│
├── backend/                        ← FastAPI Python backend
│   ├── main.py                     ← App entry point, CORS, route registration
│   ├── config.py                   ← Environment settings (DB URL, secret keys)
│   │
│   ├── auth/
│   │   ├── jwt_handler.py          ← JWT creation + verification, get_current_user dep
│   │   └── password.py             ← bcrypt hash/verify wrappers
│   │
│   ├── database/
│   │   ├── models.py               ← SQLAlchemy ORM models (User, Workout, Progress…)
│   │   └── seed_data.py            ← Dev seed: gym equipment, exercises
│   │
│   ├── routes/
│   │   ├── users.py                ← POST /register, POST /login, GET /me
│   │   ├── workouts.py             ← GET /today, POST /log
│   │   ├── progress.py             ← GET /analytics
│   │   ├── diet.py                 ← GET /plan, POST /regenerate
│   │   ├── equipment.py            ← GET /gym
│   │   ├── ai_chat.py              ← POST /chat, GET /motivation
│   │   └── vision.py               ← POST /analyze (video), POST /frame (image)
│   │
│   ├── services/
│   │   ├── workout_generator.py    ← Rule-based personalised workout builder
│   │   ├── diet_planner.py         ← Macro calculator + meal plan generator
│   │   ├── analytics.py            ← Streak/consistency/strength calculators
│   │   ├── progression.py          ← Auto-progression: weight & reps adjustments
│   │   └── reminder_service.py     ← APScheduler background tasks
│   │
│   ├── vision/                     ← AI form analysis pipeline
│   │   ├── pose_detector.py        ← MediaPipe BlazePose wrapper
│   │   ├── angle_utils.py          ← Pure geometry: joint angle calculations
│   │   ├── exercise_analyzer.py    ← Rule engine + rep counter state machine
│   │   ├── exercise_library.py     ← Exercise database (muscles, cues, videos)
│   │   └── video_analysis_service.py ← Orchestrates full video → feedback pipeline
│   │
│   └── ai/
│       └── llm_client.py           ← Groq (Llama 3) API wrapper for chat + motivation
│
├── frontend/                       ← Vanilla HTML/CSS/JS single-page app
│   ├── index.html                  ← App shell: auth screens + page containers
│   │
│   ├── css/
│   │   └── styles.css              ← All styles: variables, layout, components
│   │
│   └── js/                         ← Modular JavaScript (no framework needed)
│       ├── api.js                  ← Base URL, token storage, apiFetch() wrapper
│       ├── auth.js                 ← Login, register, logout, session init
│       ├── helpers.js              ← Pure utility functions (no DOM deps)
│       ├── app.js                  ← SPA router: showPage(), loadPage(), showToast()
│       ├── dashboard.js            ← Dashboard page loader
│       ├── workout.js              ← Workout page loader + markComplete()
│       ├── progress.js             ← Progress page loader
│       ├── diet.js                 ← Diet page loader + regenerateDiet()
│       ├── equipment.js            ← Equipment page loader
│       ├── profile.js              ← Profile page loader
│       ├── form-analysis.js        ← Video upload + results renderer
│       └── chat.js                 ← AI coach chat UI + message history
│
├── requirements.txt
└── .env.example
```

---

## SYSTEM ARCHITECTURE: HOW EVERYTHING CONNECTS

```
USER'S BROWSER                    FASTAPI BACKEND                   EXTERNAL
─────────────────                 ─────────────────                 ────────
   index.html                         main.py
   │                                  │
   ├── css/styles.css                 ├── /api/v1/users      → SQLite DB (SQLAlchemy)
   │                                  ├── /api/v1/workouts   → workout_generator.py
   └── js/*.js                        ├── /api/v1/progress   → analytics.py
        │                             ├── /api/v1/diet       → diet_planner.py
        ├── api.js (fetch)            ├── /api/v1/equipment  → SQLite DB
        ├── auth.js (JWT)     ─────►  ├── /api/v1/ai/chat    ──────────────► Groq API
        ├── app.js (router)           │                                       (Llama 3)
        ├── dashboard.js              └── /api/v1/vision/analyze
        ├── workout.js                     │
        ├── diet.js                        ├── video_analysis_service.py
        ├── form-analysis.js               │    ├── extract_frames() [OpenCV]
        └── chat.js                        │    ├── detect_pose()    [MediaPipe]
                                           │    ├── angles_summary() [NumPy]
                                           │    └── analyze_exercise() [Rule engine]
                                           │
                                           └── Returns JSON: score, reps, issues, suggestions
```

---

## 1. COMPLETE SYSTEM FLOW: CAMERA → FEEDBACK

### Real-time webcam flow (browser-side):
```
1. User opens browser → navigator.mediaDevices.getUserMedia({video:true})
2. Video stream feeds into a <video> element
3. JavaScript draws each frame onto a <canvas> element
4. canvas.toBlob() captures a JPEG frame
5. POST /api/v1/vision/frame { image: file, exercise: "squat" }
6. Backend runs MediaPipe on the single JPEG
7. Returns JSON with angles, score, phase, feedback
8. JS updates the overlay on the canvas in real-time
```

### Video upload flow (implemented in this project):
```
1. User records a workout video on their phone
2. Uploads it via the Form Analysis page (drag-drop or file picker)
3. POST /api/v1/vision/analyze { video: file, exercise: "squat" }
4. Backend: extract_frames() samples every 3rd frame (OpenCV)
5. For each frame: detect_pose() → MediaPipe BlazePose
6. For each frame: angles_summary() → joint angles (NumPy math)
7. For each frame: analyze_exercise() → rule checks + rep counter update
8. aggregate_video_analysis() → summarise across all frames
9. Returns: { score, total_reps, top_issues, suggestions, all_angles_avg }
10. Frontend renders score ring, issue cards, suggestions
```

---

## 2. WHAT MEDIAPIPE BLAZEPOSE ACTUALLY OUTPUTS

MediaPipe BlazePose is a **pre-trained neural network** that:
- Takes a single image frame as input
- Outputs **33 body landmark positions**

### What a landmark IS:
Each landmark is a **3D point** with 4 values:
```python
landmark.x          # normalised x position [0.0 → 1.0] (left to right)
landmark.y          # normalised y position [0.0 → 1.0] (top to bottom)
landmark.z          # estimated depth (x is reference; z < 0 = closer to camera)
landmark.visibility # confidence score [0.0 → 1.0] (is this point visible?)
```

### What this project does with landmarks:
```python
# Convert normalised → pixel coordinates
output[name] = (landmark.x * frame_width, landmark.y * frame_height)
```

### CRITICAL: What MediaPipe does NOT know:
- ❌ It does NOT know what exercise is being performed
- ❌ It does NOT know what "good form" looks like
- ❌ It does NOT know if a knee is caving inward
- ❌ It cannot count reps by itself

**MediaPipe only detects WHERE body parts are. Your code does the rest.**

The "AI" in "AI form analysis" is:
- 60% MediaPipe (body part detection)
- 40% YOUR angle math + rule engine (the actual training intelligence)

---

## 3. LANDMARK PROCESSING: WHERE THE REAL LOGIC LIVES

### Step 1: Raw landmark positions (from MediaPipe)
```python
landmarks = {
    "left_knee":  (320.4, 580.1),   # pixel coords
    "left_hip":   (310.2, 400.5),
    "left_ankle": (318.9, 720.3),
    ...
}
```

### Step 2: Joint angle calculation (angle_utils.py)
```python
def calculate_angle(a, b, c):
    """
    Interior angle at joint B.
    Uses dot product: cos(θ) = (BA · BC) / (|BA| × |BC|)
    """
    ba = a - b     # vector from B to A (e.g. knee → hip)
    bc = c - b     # vector from B to C (e.g. knee → ankle)
    cos_angle = dot(ba, bc) / (norm(ba) * norm(bc))
    return degrees(acos(cos_angle))
```

### Step 3: Named angle wrappers
```python
# Standing tall: ~170°
# Parallel squat: ~90°
# Deep squat (ATG): ~60°
knee_angle = calculate_angle(hip, knee, ankle)

# Upright: ~170°
# Excessive forward lean: < 120°
hip_angle = calculate_angle(shoulder, hip, knee)

# How far the torso is from vertical (0° = perfectly upright)
back_lean = angle_between(torso_vector, vertical_vector)
```

---

## 4. EXERCISE DETECTION: STATE MACHINES + RULE ENGINE

### Rep counter (RepCounter class in exercise_analyzer.py):
```
State machine with 2 states:
  "up"   ← starting/finishing position
  "down" ← bottom of the movement

Transition rules for SQUAT:
  if state == "up" AND knee_angle <= 100°:  → transition to "down"
  if state == "down" AND knee_angle >= 155°: → transition to "up" + count++

This is NOT machine learning. It is a simple if/else state machine.
The thresholds (100°, 155°) are engineering decisions based on biomechanics.
```

### Why this is called a "state machine":
```
Frame 1: angle=165° → state="up"       (standing)
Frame 2: angle=150° → state="up"       (starting to descend)
Frame 3: angle=100° → state="down"     (TRANSITION: hit threshold)
Frame 4: angle=85°  → state="down"     (at the bottom)
Frame 5: angle=155° → state="up", count++ (TRANSITION: came back up, REP COUNTED!)
```

### Form checks (rule-based, not ML):
```python
# Shallow squat check:
if avg_knee_angle > 120:
    issue("DEPTH_INSUFFICIENT", "Not going deep enough", severity="error")

# Knee valgus (knees caving in) check:
knee_width  = abs(left_knee_x  - right_knee_x)
ankle_width = abs(left_ankle_x - right_ankle_x)
if (knee_width / ankle_width) < 0.75:
    issue("KNEE_VALGUS", "Knees collapsing inward", severity="error")

# Back lean check:
if back_lean_degrees > 40:
    issue("EXCESSIVE_FORWARD_LEAN", "Leaning too far forward", severity="error")
```

---

## 5. FORM ANALYSIS: MATHEMATICAL DETECTION

| Issue | Detection Method | Math |
|-------|-----------------|------|
| Shallow squat | Knee angle > threshold | `angle(hip, knee, ankle) > 120°` |
| Forward lean | Torso angle from vertical | `angle(torso_vector, [0,-1]) > 40°` |
| Knee valgus | Knee/ankle width ratio | `knee_width / ankle_width < 0.75` |
| Body swing (curl) | Back lean during curl | `back_lean > 20°` |
| Incomplete lockout | Joint angle at top | `hip_angle < 170°` at top of deadlift |
| Rounded back (DL) | Shoulder-hip alignment | Torso vector deviation > threshold |

**None of these require ML.** They are geometry + thresholds from biomechanics research.

---

## 6. REAL-TIME PROCESSING

### FPS and performance:
```
webcam → 30 fps input
MediaPipe model_complexity=1 → ~15-20ms per frame on modern CPU
→ Max ~50 fps on laptop (CPU), easily 30fps for real-time
→ model_complexity=0 (lite) → ~8ms → 60+ fps possible

OpenCV role:
- VideoCapture: open file or webcam stream
- cvtColor: BGR → RGB conversion (MediaPipe expects RGB)
- circle/line: draw skeleton overlay on frames
- VideoWriter: save annotated output video

Frame sampling in video upload:
- sample_interval=3 → analyse every 3rd frame
- 30fps video × 10sec = 300 frames → 100 analysed = fast enough
```

---

## 7. API ARCHITECTURE

### When APIs are needed:
- User auth (JWT must be server-side)
- Workout generation (requires user's full history + profile)
- AI chat (LLM API key must stay on server, never in browser)
- Video analysis (MediaPipe + OpenCV run on server CPU)

### When APIs are NOT needed:
- UI rendering (all done in the browser)
- Token storage (localStorage in browser)
- Angle calculations (could run in browser with MediaPipe.js)

### FastAPI request flow:
```
Browser → POST /api/v1/vision/analyze (multipart: video + exercise)
         → JWT verification (Depends(get_current_user))
         → video_bytes = await video.read()
         → analyze_video(video_bytes, exercise_name)
         → returns JSON in ~2-5 seconds for a 10-second video
```

---

## 8. MVP ARCHITECTURE DECISION: WHY THIS STACK

| Decision | Choice | Why |
|----------|--------|-----|
| Frontend | Vanilla HTML/CSS/JS | Zero build tooling, instant open in browser |
| Backend | FastAPI | Fastest Python API framework, auto docs at /docs |
| Pose detection | MediaPipe Python | Free, runs on CPU, 33 landmarks, best accuracy |
| Database | SQLite | Zero config, file-based, perfect for MVP |
| Auth | JWT (python-jose) | Stateless, works with any frontend |
| AI Chat | Groq (Llama 3) | Free tier, 500ms latency, no GPU needed |
| Deployment | Local first | Ship the learning, deploy later |

### What runs locally vs server:
```
LOCAL (your machine):           SERVER (deployment):
- FastAPI dev server            - FastAPI on Render/Railway (free tier)
- SQLite database file          - PostgreSQL (switch DATABASE_URL)
- MediaPipe CPU processing      - Same — no GPU needed for BlazePose
- Groq API calls (external)     - Same — Groq handles the LLM
```

---

## 9. DEPLOYMENT (CHEAPEST ARCHITECTURE)

### Free-tier deployment path:
```
Backend:  Railway.app or Render.com (free tier)
          → uvicorn backend.main:app --host 0.0.0.0 --port $PORT
          → Change DATABASE_URL to PostgreSQL (Railway provides free Postgres)
          → Set GROQ_API_KEY + SECRET_KEY in environment variables

Frontend: Any static host (Netlify, Vercel, GitHub Pages)
          → Just the /frontend/ folder
          → Change API = 'https://your-backend.railway.app/api/v1'

No GPU needed. MediaPipe runs fine on CPU.
Total monthly cost: $0 (within free tiers)
```

### Can MediaPipe run in the browser?
Yes — MediaPipe has a JavaScript version. But:
- The Python version is more accurate
- JS version has a larger bundle (~5MB)
- For MVP: server-side is simpler and more controllable

---

## 10. BRUTAL HONESTY: ACCURACY AND LIMITATIONS

### What this system can detect reliably:
✅ Squat depth (knee angle is geometrically straightforward)
✅ Rep counting (state machine works well for simple movements)
✅ Gross form errors (90° back lean is obvious from landmarks)
✅ Body symmetry differences (left vs right side comparison)

### What it CANNOT reliably detect:
❌ **Camera angle dependency** — works best from the side (sagittal plane).
   A front-facing camera gives different (misleading) knee angles.
❌ **Clothing** — baggy clothes obscure landmark positions.
❌ **Occlusion** — a hand blocking a knee confuses the detector.
❌ **Speed** — very fast reps blur between frames.
❌ **Bar path** — can't track where a barbell is moving.
❌ **Torque / force** — no way to detect muscle strain or fatigue.
❌ **Spinal curvature** — 2D side-view can't fully assess spinal position.

### Why AI fitness apps often fail:
1. They claim "AI" but use the same rule-based thresholds this project uses
2. Camera angle is never controlled — users film from random positions
3. "80% accuracy" means 1 in 5 reps gets wrong feedback — that's a lot
4. Form errors that matter (spinal shear, knee torque) require force plates + 3D motion capture

### Can this replace a real trainer?
**No.** A real trainer sees 3D movement, feels resistance patterns, adjusts in real-time,
spots compensatory patterns across the whole body, and understands your injury history.
This system is a useful **supplement** — like a mirror that also explains what it sees.

---

## 11. SCALING TO ADVANCED AI

### After MVP milestones:

**Phase 2 — Better models:**
- Replace BlazePose with MoveNet Lightning (faster) or BlazePose GHUM (more joints)
- Add temporal smoothing: Kalman filter on landmark positions to reduce jitter

**Phase 3 — Sequence models:**
```python
# LSTM for movement pattern classification
# Instead of: "if angle > threshold"
# Use: sequence of 30 frames → LSTM → "this is a good squat"
model = keras.Sequential([
    LSTM(64, input_shape=(30, 33*3)),  # 30 frames, 33 landmarks × xyz
    Dense(5, activation='softmax')     # 5 exercise classes
])
```

**Phase 4 — Custom datasets:**
- Record 1000 labelled squat videos (good/bad form)
- Train a classifier on top of MediaPipe landmarks
- This is how Kemtai, KAIA Health, and Sword Health work

**Phase 5 — AI voice coach:**
- `displayFaResults()` → TTS (browser Web Speech API, free)
- Or: send feedback text to ElevenLabs → stream audio response
- LLM generates the feedback text; TTS speaks it

---

## 12. DEVELOPMENT ROADMAP

### Week 1: Foundation
- [ ] `pip install -r requirements.txt`
- [ ] Copy `.env.example` → `.env`, set GROQ_API_KEY
- [ ] `uvicorn backend.main:app --reload`
- [ ] Open `frontend/index.html` in browser
- [ ] Register an account, verify JWT auth works
- [ ] Check `/docs` — explore all API endpoints

### Week 2: Vision pipeline
- [ ] Record yourself doing 5 squats (MP4 file)
- [ ] Upload to Form Analysis page
- [ ] Inspect the JSON response: angles, reps, issues
- [ ] Adjust `SQUAT_THRESHOLDS` in exercise_analyzer.py for your body
- [ ] Add a new exercise: copy `analyze_squat()` pattern for push-ups

### Week 3: Real-time webcam
- [ ] Add webcam capture to form-analysis.js (getUserMedia)
- [ ] Draw MediaPipe skeleton overlay on a <canvas>
- [ ] POST frames to `/vision/frame` every 100ms
- [ ] Display live angle readout and phase ("up"/"down")

### Week 4: Polish + deploy
- [ ] Deploy backend to Railway (free tier)
- [ ] Update `API` constant in api.js to production URL
- [ ] Deploy frontend to Netlify (drag-drop the /frontend/ folder)
- [ ] Test on mobile — does the camera work?

---

## 13. TOOL COMPARISON: CHOOSE YOUR POSE DETECTOR

| Tool | Speed (CPU) | Accuracy | License | Best For |
|------|-------------|----------|---------|---------|
| **MediaPipe BlazePose** | Fast (15ms) | High (33 pts, 3D) | Apache 2.0 | ✅ This MVP |
| MoveNet Lightning | Fastest (6ms) | Medium (17 pts, 2D) | Apache 2.0 | Mobile/real-time |
| MoveNet Thunder | Fast (15ms) | Good (17 pts, 2D) | Apache 2.0 | Accuracy-speed balance |
| OpenPose | Slow (100ms+) | High (25 pts) | Non-commercial | Research |
| YOLO-Pose | Medium (20ms) | Good (17 pts) | AGPL-3.0 | Multi-person |

**Why MediaPipe for this MVP:**
1. Free, Apache 2.0 — use in commercial products
2. Runs on CPU — no GPU or cloud required
3. 33 landmarks (most detailed) + z-depth
4. `pip install mediapipe` — one command, no CUDA setup
5. Built-in smoothing between frames
6. Actively maintained by Google

**When to switch:**
- Need < 10ms per frame on mobile → MoveNet Lightning
- Need to track multiple people → YOLO-Pose
- Need academic reproducibility → OpenPose

---

## 14. COST BREAKDOWN

### Student MVP (this project):
| Item | Cost |
|------|------|
| MediaPipe | Free |
| FastAPI + Python | Free |
| SQLite | Free |
| Groq API (free tier) | $0 (14,400 requests/day) |
| Railway/Render (free tier) | $0 |
| Development machine | Your laptop |
| **Total** | **$0/month** |

### Startup MVP (1,000 users):
| Item | Cost |
|------|------|
| Railway Starter | $5/month |
| PostgreSQL | $5/month |
| Groq API | ~$20/month |
| Video storage (if saving videos) | $5/month (Cloudflare R2) |
| **Total** | **~$35/month** |

### Production App (100,000 users):
| Item | Cost |
|------|------|
| AWS/GCP compute (2 vCPUs, 4GB RAM) | $80/month |
| PostgreSQL (RDS) | $30/month |
| Video processing queue (Celery + Redis) | $15/month |
| CDN + storage | $30/month |
| LLM API (OpenAI/Groq) | $200-500/month |
| **Total** | **~$400-700/month** |

Note: No GPU required at any tier. MediaPipe runs comfortably on CPU.

---

## 15. WHAT IS "FAKE AI" VS REAL AI IN FITNESS APPS

### What's hardcoded rule logic (NOT "AI"):
- ✅ Angle thresholds ("knee < 90° = deep enough")
- ✅ Rep counting state machine
- ✅ Back lean detection
- ✅ Workout progression rules ("add 2.5kg when RPE < 7 for 2 sessions")
- ✅ Macro calculations (these are just formulas)
- ✅ Meal plan templates with rotation

### What is genuinely AI/ML:
- ✅ MediaPipe BlazePose — trained neural network (Google, ~50M parameters)
- ✅ Groq Llama 3 — LLM generating coaching responses
- ✅ A future LSTM trained to classify "good squat" vs "bad squat"

### Marketing vs reality:
Many apps claiming "AI personal trainer" are:
1. MediaPipe (Google's AI) → their rule-based thresholds → "AI score"
2. Template meal plans → "AI nutrition" because it personalises macros
3. A decision tree for workout selection → "AI workout generator"

This project is honest about this. The intelligence is in:
- Good threshold values (biomechanics research)
- Thoughtful state machine design
- LLM-powered coaching (genuinely generative)

---

## QUICK START

```bash
# 1. Install dependencies
pip install -r requirements.txt

# 2. Set environment variables
cp .env.example .env
# Edit .env: add your GROQ_API_KEY

# 3. Start the backend
uvicorn backend.main:app --reload --port 8000

# 4. Open the frontend
# Simply open frontend/index.html in your browser
# (or run: python -m http.server 3000 inside /frontend/)

# 5. API documentation
open http://localhost:8000/docs
```

---

*Built with MediaPipe BlazePose + FastAPI + SQLite + Groq Llama 3*
*Architecture designed for clarity and learning — not premature abstraction*
