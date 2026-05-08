"""
exercise_library.py
─────────────────────────────────────────────────────
Self-contained exercise knowledge base.

Stores instructions, common mistakes, muscles worked,
difficulty level, equipment, video references, and
form cues for every exercise in the gym equipment list.

Public API
──────────
  get_exercise(name)        → dict  (or None)
  list_exercises()          → list[str]
  search_exercises(query)   → list[dict]
  get_by_muscle(muscle)     → list[dict]
  get_by_equipment(machine) → list[dict]
  get_exercise_card(name)   → formatted markdown string
"""

from typing import Optional, List, Dict

# ─────────────────────────────────────────────────────────────────
# EXERCISE DATABASE
# Keys are lowercase, hyphen/space variants handled by get_exercise()
# ─────────────────────────────────────────────────────────────────

_LIBRARY: Dict[str, dict] = {

    # ── CHEST ─────────────────────────────────────────────────────

    "machine_chest_press": {
        "display_name":    "Machine Chest Press",
        "muscle_groups":   ["chest", "front_delts", "triceps"],
        "equipment":       "Chest Press Machine",
        "difficulty":      "beginner",
        "video_url":       "exercise_videos/machine_chest_press.mp4",
        "thumbnail":       "exercise_videos/thumbs/machine_chest_press.jpg",
        "sets_reps_guide": "3 × 8-12 reps",
        "instructions": [
            "Set the seat so your hands are at mid-chest height.",
            "Grip the handles at shoulder width — thumbs wrapped around.",
            "Drive through your palms to push the handles away from you.",
            "Extend until your arms are almost straight (don't lock out).",
            "Return slowly under control — 2-3 seconds on the way back.",
            "Keep your back flat against the pad throughout."
        ],
        "common_mistakes": [
            "Allowing the weight stack to touch between reps (loses tension).",
            "Flaring elbows too wide — keep them at 45-75° to your body.",
            "Craning the neck forward or lifting the head off the pad.",
            "Going too heavy and using momentum rather than muscle."
        ],
        "form_cues": [
            "Think 'squeeze the handles together' as you press.",
            "Keep your shoulders pinned back and down throughout.",
            "Exhale on the push, inhale on the return."
        ],
        "progression": "Add 2.5kg when you complete all reps with clean form for 2 sessions in a row.",
        "analyzer_key": None,
    },

    "dumbbell_bench_press": {
        "display_name":    "Dumbbell Bench Press",
        "muscle_groups":   ["chest", "front_delts", "triceps"],
        "equipment":       "Dumbbells (up to 30kg)",
        "difficulty":      "beginner",
        "video_url":       "exercise_videos/dumbbell_bench_press.mp4",
        "thumbnail":       "exercise_videos/thumbs/dumbbell_bench.jpg",
        "sets_reps_guide": "3 × 8-12 reps",
        "instructions": [
            "Lie on a flat bench holding a dumbbell in each hand at chest level.",
            "Position hands just outside your chest, palms facing forward.",
            "Press both dumbbells up and slightly inward until arms are extended.",
            "Lower slowly back to the starting position with elbows at ~45°.",
            "Touch the dumbbells together lightly at the top for a peak contraction."
        ],
        "common_mistakes": [
            "Letting the dumbbells wobble or drift apart.",
            "Bouncing the weights off your chest.",
            "Not touching the full range of motion at the bottom.",
            "Lifting hips off the bench."
        ],
        "form_cues": [
            "Imagine you're trying to bend the dumbbells toward each other.",
            "Keep your feet flat on the floor — don't bridge.",
            "Lower until the dumbbells reach chest level, not below."
        ],
        "progression": "Add 2kg per dumbbell when you complete all reps cleanly.",
        "analyzer_key": None,
    },

    # ── BACK ──────────────────────────────────────────────────────

    "lat_pulldown": {
        "display_name":    "Lat Pulldown",
        "muscle_groups":   ["lats", "biceps", "rear_delts"],
        "equipment":       "Lat Pulldown Machine",
        "difficulty":      "beginner",
        "video_url":       "exercise_videos/lat_pulldown.mp4",
        "thumbnail":       "exercise_videos/thumbs/lat_pulldown.jpg",
        "sets_reps_guide": "3 × 10-12 reps",
        "instructions": [
            "Sit down and lock your thighs under the pad — pull the pad snug.",
            "Grip the bar slightly wider than shoulder-width, palms facing away.",
            "Lean back slightly (~15°) and pull the bar to your upper chest.",
            "Think 'elbows to your back pockets' — drive them down and back.",
            "Hold the contraction for 1 second, then return slowly overhead.",
            "Fully extend your arms at the top — let your lats stretch."
        ],
        "common_mistakes": [
            "Pulling behind the neck — stresses cervical spine.",
            "Using momentum / swinging the torso too much.",
            "Not completing the full range — stopping short at the top.",
            "Gripping too wide — reduces lat engagement."
        ],
        "form_cues": [
            "Pull your elbows to your hips, not just down.",
            "Imagine cracking a walnut between your shoulder blades.",
            "The bar should touch your upper chest — not chin level."
        ],
        "progression": "Add 2.5kg when all reps hit the upper chest cleanly.",
        "analyzer_key": None,
    },

    "cable_row": {
        "display_name":    "Seated Cable Row",
        "muscle_groups":   ["lats", "mid_back", "biceps"],
        "equipment":       "Cable Machine",
        "difficulty":      "beginner",
        "video_url":       "exercise_videos/cable_row.mp4",
        "thumbnail":       "exercise_videos/thumbs/cable_row.jpg",
        "sets_reps_guide": "3 × 10-12 reps",
        "instructions": [
            "Sit upright with a slight forward lean. Feet on the platform.",
            "Grab the handle with both hands, arms fully extended.",
            "Retract your shoulder blades first — THEN pull with your arms.",
            "Row the handle to your lower chest/upper abdomen.",
            "Hold for 1 second, squeezing your shoulder blades together.",
            "Return with control — don't let the weight yank you forward."
        ],
        "common_mistakes": [
            "Rounding the lower back under load.",
            "Leaning back too far (using momentum).",
            "Pulling with arms first instead of initiating with the back.",
            "Not reaching full arm extension on the return."
        ],
        "form_cues": [
            "Lead with your elbows, not your hands.",
            "Keep your torso upright — minimal lean.",
            "Pull to your belly button, not your chest."
        ],
        "progression": "Add 2.5-5kg when you can do all reps with controlled form.",
        "analyzer_key": None,
    },

    "dumbbell_row": {
        "display_name":    "Dumbbell Row",
        "muscle_groups":   ["lats", "mid_back", "biceps"],
        "equipment":       "Dumbbells (up to 30kg)",
        "difficulty":      "beginner",
        "video_url":       "exercise_videos/dumbbell_row.mp4",
        "thumbnail":       "exercise_videos/thumbs/dumbbell_row.jpg",
        "sets_reps_guide": "3 × 10-12 reps each side",
        "instructions": [
            "Place your left knee and left hand on a bench for support.",
            "Hold the dumbbell in your right hand, arm hanging straight down.",
            "Keep your back flat and parallel to the floor.",
            "Row the dumbbell to your hip — elbow grazing your side.",
            "Lower slowly until the arm is fully extended.",
            "Complete all reps on one side before switching."
        ],
        "common_mistakes": [
            "Rotating the torso to swing the weight up.",
            "Pulling toward the chest instead of the hip.",
            "Not extending the arm fully at the bottom.",
            "Looking up and straining the neck."
        ],
        "form_cues": [
            "Think 'elbow to back pocket' not 'hand to armpit'.",
            "Keep your hips square — don't twist.",
            "Squeeze the lat hard at the top for 1 second."
        ],
        "progression": "Add 2kg per dumbbell when form stays perfect.",
        "analyzer_key": None,
    },

    # ── SHOULDERS ─────────────────────────────────────────────────

    "machine_shoulder_press": {
        "display_name":    "Machine Shoulder Press",
        "muscle_groups":   ["front_delts", "side_delts", "triceps"],
        "equipment":       "Shoulder Press Machine",
        "difficulty":      "beginner",
        "video_url":       "exercise_videos/machine_shoulder_press.mp4",
        "thumbnail":       "exercise_videos/thumbs/shoulder_press.jpg",
        "sets_reps_guide": "3 × 10-12 reps",
        "instructions": [
            "Adjust the seat so handles are at shoulder height.",
            "Grip the handles at shoulder width, elbows pointing forward.",
            "Press overhead until arms are almost fully extended.",
            "Lower slowly until upper arms are parallel to the floor.",
            "Keep your lower back against the pad — no arching."
        ],
        "common_mistakes": [
            "Arching the lower back excessively.",
            "Letting the handles drop below shoulder level between reps.",
            "Pressing at an angle instead of straight overhead.",
            "Holding the breath — exhale on the press."
        ],
        "form_cues": [
            "Brace your core before each rep.",
            "Drive straight up — imagine pressing through the ceiling.",
            "Keep your chin tucked — don't look up."
        ],
        "progression": "Add 2.5kg when all reps are completed with no back arch.",
        "analyzer_key": "overhead_press",
    },

    "lateral_raise": {
        "display_name":    "Lateral Raise",
        "muscle_groups":   ["side_delts"],
        "equipment":       "Dumbbells (up to 30kg)",
        "difficulty":      "beginner",
        "video_url":       "exercise_videos/lateral_raise.mp4",
        "thumbnail":       "exercise_videos/thumbs/lateral_raise.jpg",
        "sets_reps_guide": "3 × 12-15 reps",
        "instructions": [
            "Stand or sit holding a light dumbbell in each hand at your sides.",
            "With a slight bend in the elbows, raise both arms out to the sides.",
            "Stop at shoulder height — no higher.",
            "Hold at the top for 1 second, then lower slowly (3 seconds down).",
            "Keep your torso still — no swinging."
        ],
        "common_mistakes": [
            "Using too heavy a weight and swinging the body.",
            "Raising above shoulder height — strains AC joint.",
            "Dropping the weights too quickly — use the negative (down phase).",
            "Shrugging the shoulders up as you raise."
        ],
        "form_cues": [
            "Imagine pouring a jug of water as your arms reach the top (pinkies slightly higher).",
            "Lead with your elbows, not your wrists.",
            "Keep your traps relaxed — don't let them take over."
        ],
        "progression": "Add 1-2kg when you can do 15 clean reps with a 3-second lower.",
        "analyzer_key": None,
    },

    "face_pull": {
        "display_name":    "Face Pull",
        "muscle_groups":   ["rear_delts", "rotator_cuff", "mid_traps"],
        "equipment":       "Cable Machine",
        "difficulty":      "beginner",
        "video_url":       "exercise_videos/face_pull.mp4",
        "thumbnail":       "exercise_videos/thumbs/face_pull.jpg",
        "sets_reps_guide": "3 × 15 reps (lighter weight, higher reps)",
        "instructions": [
            "Set the cable pulley to head height. Attach a rope handle.",
            "Grab the rope with both hands, palms facing inward.",
            "Step back so your arms are fully extended toward the pulley.",
            "Pull the rope toward your face — hands separating as you pull.",
            "Finish with hands beside your ears, elbows flared outward.",
            "Return slowly — don't let the weight stack crash."
        ],
        "common_mistakes": [
            "Using too much weight and turning it into a row.",
            "Not separating the hands at the end of the pull.",
            "Leaning back to assist the movement.",
            "Pulling too low toward the chin — should be face level."
        ],
        "form_cues": [
            "Pull to your face, not your chin or neck.",
            "Elbows should end up higher than your wrists at the end.",
            "This is a shoulder health exercise — keep weights light."
        ],
        "progression": "Only increase weight when you can feel your rear delts working specifically.",
        "analyzer_key": None,
    },

    # ── ARMS ──────────────────────────────────────────────────────

    "dumbbell_curl": {
        "display_name":    "Dumbbell Bicep Curl",
        "muscle_groups":   ["biceps", "brachialis"],
        "equipment":       "Dumbbells (up to 30kg)",
        "difficulty":      "beginner",
        "video_url":       "exercise_videos/dumbbell_curl.mp4",
        "thumbnail":       "exercise_videos/thumbs/dumbbell_curl.jpg",
        "sets_reps_guide": "3 × 10-12 reps",
        "instructions": [
            "Stand with a dumbbell in each hand, arms fully extended at sides.",
            "Keep your upper arms completely still — pinned to your torso.",
            "Curl both dumbbells up together, rotating palms upward.",
            "Squeeze hard at the top — forearms touching biceps if possible.",
            "Lower slowly (3 seconds) back to full extension.",
            "Don't let elbows drift forward at the top."
        ],
        "common_mistakes": [
            "Swinging the body to lift the weight.",
            "Letting the elbows move forward and up.",
            "Not lowering to full extension — shortens the working range.",
            "Grip too loose — squeeze the handle."
        ],
        "form_cues": [
            "Imagine your elbows are nailed to your hips.",
            "Supinate (rotate) your wrists as you curl.",
            "Control the negative — slow it down on the way back."
        ],
        "progression": "Add 2kg per hand when you complete all reps without body swing.",
        "analyzer_key": "bicep_curl",
    },

    "tricep_pushdown": {
        "display_name":    "Tricep Pushdown",
        "muscle_groups":   ["triceps"],
        "equipment":       "Cable Machine",
        "difficulty":      "beginner",
        "video_url":       "exercise_videos/tricep_pushdown.mp4",
        "thumbnail":       "exercise_videos/thumbs/tricep_pushdown.jpg",
        "sets_reps_guide": "3 × 12-15 reps",
        "instructions": [
            "Attach a straight bar or rope to the high pulley.",
            "Stand facing the machine, gripping the bar with both hands.",
            "Keep your upper arms still — elbows tucked to your sides.",
            "Push the bar down until your arms are fully extended.",
            "Hold for 1 second, squeezing the triceps.",
            "Return slowly, letting elbows bend past 90° for a full stretch."
        ],
        "common_mistakes": [
            "Letting elbows flare out to the sides.",
            "Leaning over the bar and turning it into a push-press.",
            "Not reaching full extension at the bottom.",
            "Using too much weight and losing elbow position."
        ],
        "form_cues": [
            "Elbows stay glued to your sides throughout.",
            "Only your forearms should move.",
            "Think 'push the bar through the floor'."
        ],
        "progression": "Add 2.5-5kg when all reps hit full extension cleanly.",
        "analyzer_key": None,
    },

    "hammer_curl": {
        "display_name":    "Hammer Curl",
        "muscle_groups":   ["brachialis", "brachioradialis", "biceps"],
        "equipment":       "Dumbbells (up to 30kg)",
        "difficulty":      "beginner",
        "video_url":       "exercise_videos/hammer_curl.mp4",
        "thumbnail":       "exercise_videos/thumbs/hammer_curl.jpg",
        "sets_reps_guide": "3 × 10-12 reps",
        "instructions": [
            "Hold dumbbells at your sides with a neutral grip (palms facing each other).",
            "Keep upper arms still — curl both dumbbells up together.",
            "Do NOT rotate the wrists — palms face each other throughout.",
            "Lower slowly under control.",
            "Alternate sides or do both together."
        ],
        "common_mistakes": [
            "Rotating the wrists (turning it into a regular curl).",
            "Swinging the upper arms forward.",
            "Rushing the negative phase."
        ],
        "form_cues": [
            "Think 'hammer a nail' — neutral grip, straight up.",
            "Great for building arm thickness and forearm strength.",
            "Can be done seated for stricter form."
        ],
        "progression": "Add 2kg per hand when all reps are clean.",
        "analyzer_key": None,
    },

    # ── LEGS ──────────────────────────────────────────────────────

    "leg_press": {
        "display_name":    "Leg Press",
        "muscle_groups":   ["quads", "glutes", "hamstrings"],
        "equipment":       "Leg Press Machine",
        "difficulty":      "beginner",
        "video_url":       "exercise_videos/leg_press.mp4",
        "thumbnail":       "exercise_videos/thumbs/leg_press.jpg",
        "sets_reps_guide": "3 × 10-12 reps",
        "instructions": [
            "Set the seat so your knees form ~90° when the platform is at the bottom.",
            "Feet shoulder-width apart, toes slightly turned out.",
            "Brace your core and lower back against the pad.",
            "Lower the platform slowly until knees are at 90° or slightly below.",
            "Press through your heels to extend your legs — don't lock out.",
            "Never let your lower back peel off the pad."
        ],
        "common_mistakes": [
            "Letting your lower back round off the seat at the bottom.",
            "Placing feet too low (quad dominant) or too high (glute dominant) unintentionally.",
            "Locking out the knees at the top — keeps tension on the joint.",
            "Dropping the weight too fast and bouncing at the bottom."
        ],
        "form_cues": [
            "Push through the middle of your foot — not just toes or heels.",
            "Keep your knees tracking over your second and third toes.",
            "Breathe in on the way down, out on the push."
        ],
        "progression": "Add 5-10kg when you complete all reps with heels staying flat.",
        "analyzer_key": None,
    },

    "goblet_squat": {
        "display_name":    "Goblet Squat",
        "muscle_groups":   ["quads", "glutes", "core"],
        "equipment":       "Dumbbells (up to 30kg)",
        "difficulty":      "beginner",
        "video_url":       "exercise_videos/goblet_squat.mp4",
        "thumbnail":       "exercise_videos/thumbs/goblet_squat.jpg",
        "sets_reps_guide": "3 × 10-12 reps",
        "instructions": [
            "Hold one dumbbell vertically at chest level with both hands.",
            "Stand with feet shoulder-width apart, toes out 15-30°.",
            "Push your knees out and sit back and down simultaneously.",
            "Lower until your elbows touch your inner knees (parallel or below).",
            "Drive through your heels to stand — squeeze glutes at the top.",
            "Keep the dumbbell close to your chest throughout."
        ],
        "common_mistakes": [
            "Heels coming off the floor — indicates tight ankles.",
            "Knees caving inward — push them out.",
            "Torso folding forward excessively.",
            "Not reaching full depth."
        ],
        "form_cues": [
            "Use the weight as a counterbalance — it helps you sit back.",
            "Drive your knees out over your pinky toes.",
            "Think 'chest tall, hips down'."
        ],
        "progression": "Add 2-4kg when you consistently hit depth with elbows touching knees.",
        "analyzer_key": "squat",
    },

    "smith_machine_squat": {
        "display_name":    "Smith Machine Squat",
        "muscle_groups":   ["quads", "glutes", "hamstrings"],
        "equipment":       "Smith Machine",
        "difficulty":      "intermediate",
        "video_url":       "exercise_videos/smith_squat.mp4",
        "thumbnail":       "exercise_videos/thumbs/smith_squat.jpg",
        "sets_reps_guide": "3 × 8-10 reps",
        "instructions": [
            "Position the bar across your upper traps (just below the neck).",
            "Step feet slightly forward of the bar (unlike free squat).",
            "Take a shoulder-width stance with toes slightly out.",
            "Unhook the bar by rotating, then brace your core.",
            "Sit back and down, keeping your chest up.",
            "Descend to parallel — re-hook the bar with a rotation."
        ],
        "common_mistakes": [
            "Feet too far back — causes knee tracking issues.",
            "Letting knees cave in.",
            "Leaning too far forward.",
            "Relying on the machine guide and ignoring core bracing."
        ],
        "form_cues": [
            "Push your knees out hard throughout.",
            "Big breath in, brace, then descend.",
            "The machine guides the path — you still need to drive through your heels."
        ],
        "progression": "Add 2.5-5kg when you hit parallel cleanly for all reps.",
        "analyzer_key": "squat",
    },

    "leg_extension": {
        "display_name":    "Leg Extension",
        "muscle_groups":   ["quads"],
        "equipment":       "Leg Extension Machine",
        "difficulty":      "beginner",
        "video_url":       "exercise_videos/leg_extension.mp4",
        "thumbnail":       "exercise_videos/thumbs/leg_extension.jpg",
        "sets_reps_guide": "3 × 12-15 reps",
        "instructions": [
            "Adjust the seat back so your knees align with the pivot point.",
            "Position the pad just above the ankle.",
            "Extend both legs to straight, hold for 1 second at the top.",
            "Lower slowly — 3 seconds — to about 90° (not all the way to start).",
            "Feet can be neutral or toes-out to target different quad heads."
        ],
        "common_mistakes": [
            "Jerking the weight up — use a controlled extension.",
            "Not locking out at the top — defeats the purpose.",
            "Going full range to 0° on the return — stressful on the knee.",
            "Seat too far back — knee joint behind the pivot."
        ],
        "form_cues": [
            "Flex your quads hard at the top.",
            "Slow the negative down — that's where growth happens.",
            "Pair this with leg curl for balanced knee joint health."
        ],
        "progression": "Add 2.5-5kg when you complete all reps with a 1-second hold at the top.",
        "analyzer_key": None,
    },

    "lying_leg_curl": {
        "display_name":    "Lying Leg Curl",
        "muscle_groups":   ["hamstrings", "glutes"],
        "equipment":       "Leg Curl Machine",
        "difficulty":      "beginner",
        "video_url":       "exercise_videos/leg_curl.mp4",
        "thumbnail":       "exercise_videos/thumbs/leg_curl.jpg",
        "sets_reps_guide": "3 × 12 reps",
        "instructions": [
            "Lie face down on the machine. Align your knees with the pivot point.",
            "Position the pad just above your heels.",
            "Curl both legs up toward your glutes — as high as possible.",
            "Squeeze the hamstrings at the top for 1 second.",
            "Lower slowly (3 seconds) — don't let the weight crash."
        ],
        "common_mistakes": [
            "Hips lifting off the pad (using glutes instead of hamstrings).",
            "Not reaching full contraction at the top.",
            "Dropping the weight on the negative.",
            "Too wide a foot position."
        ],
        "form_cues": [
            "Drive your heels toward your glutes — not toward the ceiling.",
            "Keep hips pinned to the pad throughout.",
            "Plantarflex (point toes) slightly for a stronger contraction."
        ],
        "progression": "Add 2.5-5kg when you can do all reps without hip lift.",
        "analyzer_key": None,
    },

    "calf_raises_leg_press": {
        "display_name":    "Calf Raises (Leg Press)",
        "muscle_groups":   ["calves", "soleus"],
        "equipment":       "Leg Press Machine",
        "difficulty":      "beginner",
        "video_url":       "exercise_videos/calf_raises.mp4",
        "thumbnail":       "exercise_videos/thumbs/calf_raises.jpg",
        "sets_reps_guide": "4 × 15-20 reps",
        "instructions": [
            "Sit in the leg press, position only the balls of your feet on the lower edge of the platform.",
            "Extend your legs almost fully — a slight bend at the knee.",
            "Press through the balls of your feet to push the platform away.",
            "Lower the platform by dorsiflexing your ankles — maximum stretch.",
            "Full range of motion is critical for calf development."
        ],
        "common_mistakes": [
            "Not getting full stretch at the bottom.",
            "Bouncing — eliminates the eccentric benefit.",
            "Too narrow a range of motion.",
            "Using only the first quarter of the movement."
        ],
        "form_cues": [
            "Go all the way up, all the way down.",
            "Slow the stretch at the bottom.",
            "Calves respond well to high reps and full range."
        ],
        "progression": "Add weight when you can do 20 reps with full range of motion.",
        "analyzer_key": None,
    },

    "dumbbell_lunge": {
        "display_name":    "Dumbbell Lunge",
        "muscle_groups":   ["quads", "glutes", "hamstrings", "balance"],
        "equipment":       "Dumbbells (up to 30kg)",
        "difficulty":      "beginner",
        "video_url":       "exercise_videos/dumbbell_lunge.mp4",
        "thumbnail":       "exercise_videos/thumbs/dumbbell_lunge.jpg",
        "sets_reps_guide": "3 × 10 reps each leg",
        "instructions": [
            "Stand with a dumbbell in each hand at your sides.",
            "Step one foot forward — far enough that your back knee can reach the floor.",
            "Lower straight down until your back knee nearly touches the floor.",
            "Front knee stays behind your toes — don't let it track inward.",
            "Push through the front heel to stand and return to start."
        ],
        "common_mistakes": [
            "Short stride — front knee goes too far forward over toes.",
            "Knee caving inward on the front leg.",
            "Leaning the torso forward.",
            "Looking down — keep your gaze forward."
        ],
        "form_cues": [
            "Step far enough that your front shin is vertical.",
            "Think 'drop straight down, not forward'.",
            "Keep your torso upright — chest tall."
        ],
        "progression": "Add 2kg per dumbbell when you can do all reps with good balance.",
        "analyzer_key": "lunge",
    },

    # ── CARDIO ────────────────────────────────────────────────────

    "treadmill_walk": {
        "display_name":    "Treadmill Walk",
        "muscle_groups":   ["cardiovascular", "legs"],
        "equipment":       "Treadmill",
        "difficulty":      "beginner",
        "video_url":       None,
        "thumbnail":       None,
        "sets_reps_guide": "5-30 minutes",
        "instructions": [
            "Start at 5 km/h — comfortable walking pace.",
            "Increase incline to 3-8% for fat burn or cardio benefit.",
            "Keep your posture upright — don't hold the rails.",
            "Swing your arms naturally for balance and calorie burn.",
            "Cool down at 3 km/h flat for the last 2 minutes."
        ],
        "common_mistakes": [
            "Holding the hand rails — reduces calorie burn significantly.",
            "Looking down at your feet — keep gaze forward.",
            "Speed too high before body is warm."
        ],
        "form_cues": [
            "Walk at a pace where you can hold a conversation.",
            "For fat burning: incline walk is superior to jogging."
        ],
        "progression": "Increase incline or duration by 5% each week.",
        "analyzer_key": None,
    },
}


# ─────────────────────────────────────────────────────────────────
# NAME NORMALISER
# ─────────────────────────────────────────────────────────────────

def _normalise_name(name: str) -> str:
    """
    Convert any variation of an exercise name to the library key.
    e.g. "Lat Pulldown" → "lat_pulldown"
         "bicep curl"   → "dumbbell_curl"
    """
    clean = name.lower().strip().replace(" ", "_").replace("-", "_")

    # Common aliases
    aliases = {
        "lat_pulldown":            "lat_pulldown",
        "close_grip_pulldown":     "lat_pulldown",
        "pull_down":               "lat_pulldown",
        "bicep_curl":              "dumbbell_curl",
        "bicep curl":              "dumbbell_curl",
        "dumbbell_bicep_curl":     "dumbbell_curl",
        "db_curl":                 "dumbbell_curl",
        "cable_bicep_curl":        "dumbbell_curl",
        "bench_press":             "dumbbell_bench_press",
        "db_bench":                "dumbbell_bench_press",
        "chest_press":             "machine_chest_press",
        "machine_press":           "machine_chest_press",
        "shoulder_press":          "machine_shoulder_press",
        "ohp":                     "machine_shoulder_press",
        "overhead_press":          "machine_shoulder_press",
        "seated_cable_row":        "cable_row",
        "row":                     "cable_row",
        "one_arm_row":             "dumbbell_row",
        "single_arm_row":          "dumbbell_row",
        "squat":                   "goblet_squat",
        "smith_squat":             "smith_machine_squat",
        "leg_curl":                "lying_leg_curl",
        "hamstring_curl":          "lying_leg_curl",
        "calf_raises":             "calf_raises_leg_press",
        "calf_raise":              "calf_raises_leg_press",
        "tricep_pushdown":         "tricep_pushdown",
        "triceps_pushdown":        "tricep_pushdown",
        "tricep_cable_pushdown":   "tricep_pushdown",
        "hammer_curls":            "hammer_curl",
        "lunge":                   "dumbbell_lunge",
        "lunges":                  "dumbbell_lunge",
        "walking_lunge":           "dumbbell_lunge",
        "face_pulls":              "face_pull",
        "lateral_raises":          "lateral_raise",
        "side_raise":              "lateral_raise",
        "treadmill":               "treadmill_walk",
        "incline_walk":            "treadmill_walk",
    }
    return aliases.get(clean, clean)


# ─────────────────────────────────────────────────────────────────
# PUBLIC API
# ─────────────────────────────────────────────────────────────────

def get_exercise(name: str) -> Optional[dict]:
    """
    Retrieve full exercise data by name (case-insensitive, alias-aware).

    Parameters
    ----------
    name : str  e.g. "squat", "Lat Pulldown", "bicep curl"

    Returns
    -------
    dict  with all exercise data, or None if not found.

    Example
    -------
    >>> ex = get_exercise("bicep curl")
    >>> print(ex["display_name"])
    'Dumbbell Bicep Curl'
    """
    key = _normalise_name(name)
    return _LIBRARY.get(key)


def list_exercises() -> List[str]:
    """
    Return a sorted list of all exercise display names.

    Returns
    -------
    list[str]
    """
    return sorted(ex["display_name"] for ex in _LIBRARY.values())


def list_exercise_keys() -> List[str]:
    """Return raw library keys (for internal use)."""
    return sorted(_LIBRARY.keys())


def search_exercises(query: str) -> List[dict]:
    """
    Full-text search across exercise names, muscles, and equipment.

    Parameters
    ----------
    query : str  e.g. "chest", "beginner", "cable"

    Returns
    -------
    list of matching exercise dicts (display subset).
    """
    q = query.lower()
    results = []
    for key, ex in _LIBRARY.items():
        searchable = (
            ex["display_name"].lower() + " " +
            " ".join(ex["muscle_groups"]) + " " +
            ex["equipment"].lower() + " " +
            ex["difficulty"]
        )
        if q in searchable:
            results.append(_summary(key, ex))
    return results


def get_by_muscle(muscle: str) -> List[dict]:
    """
    Return all exercises targeting a specific muscle group.

    Parameters
    ----------
    muscle : str  e.g. "chest", "lats", "quads", "biceps"
    """
    m = muscle.lower().replace(" ", "_")
    return [
        _summary(k, v) for k, v in _LIBRARY.items()
        if any(m in mg for mg in v["muscle_groups"])
    ]


def get_by_equipment(machine: str) -> List[dict]:
    """
    Return all exercises for a given machine.

    Parameters
    ----------
    machine : str  e.g. "Cable Machine", "Dumbbells"
    """
    mach = machine.lower()
    return [
        _summary(k, v) for k, v in _LIBRARY.items()
        if mach in v["equipment"].lower()
    ]


def get_exercise_card(name: str) -> str:
    """
    Return a formatted markdown string for displaying exercise info.

    Parameters
    ----------
    name : str

    Returns
    -------
    Markdown string suitable for chatbot responses.
    """
    ex = get_exercise(name)
    if not ex:
        return f"❌ Exercise '{name}' not found in the library."

    lines = [
        f"## 🏋️ {ex['display_name']}",
        f"**Muscles:** {', '.join(ex['muscle_groups'])}  |  "
        f"**Equipment:** {ex['equipment']}  |  "
        f"**Level:** {ex['difficulty'].title()}",
        f"**Sets & Reps:** {ex['sets_reps_guide']}",
        "",
        "### 📋 Instructions",
    ]
    for i, step in enumerate(ex["instructions"], 1):
        lines.append(f"{i}. {step}")

    lines += ["", "### ⚠️ Common Mistakes"]
    for mistake in ex["common_mistakes"]:
        lines.append(f"- {mistake}")

    lines += ["", "### 💡 Form Cues"]
    for cue in ex["form_cues"]:
        lines.append(f"- {cue}")

    lines += ["", f"### 📈 Progression", ex["progression"]]

    if ex.get("video_url"):
        lines += ["", f"🎥 **Video:** `{ex['video_url']}`"]

    return "\n".join(lines)


def _summary(key: str, ex: dict) -> dict:
    """Return a lightweight summary dict (for list results)."""
    return {
        "key":          key,
        "name":         ex["display_name"],
        "muscles":      ex["muscle_groups"],
        "equipment":    ex["equipment"],
        "difficulty":   ex["difficulty"],
        "analyzer_key": ex.get("analyzer_key"),
        "video_url":    ex.get("video_url"),
    }
