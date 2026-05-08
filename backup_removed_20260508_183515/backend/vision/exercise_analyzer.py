"""
exercise_analyzer.py
─────────────────────────────────────────────────────
Analyses body landmarks for specific exercises and
returns structured feedback JSON.

Each analyzer function receives a SINGLE landmarks dict
(from pose_detector.detect_pose) and the accumulated
per-frame history list for rep counting.

Return schema
─────────────
{
  "exercise":    str,
  "issues":      [{"code": str, "message": str, "severity": "warning"|"error"}],
  "score":       int (0–100),
  "rep_count":   int,
  "angles":      { joint: float, ... },
  "suggestions": [str],
  "phase":       "up"|"down"|"lockout"   (current rep phase)
}
"""

from typing import Dict, List, Optional, Tuple
from backend.vision.angle_utils import (
    angles_summary,
    knee_angle, hip_angle, back_lean_angle,
    elbow_angle, shoulder_angle,
    midpoint, horizontal_distance, vertical_distance,
)


# ─────────────────────────────────────────────────────────────────
# THRESHOLDS  (all in degrees unless noted)
# ─────────────────────────────────────────────────────────────────
SQUAT_THRESHOLDS = {
    "min_depth_angle":      120,   # knee angle must be ≤ this for "deep enough"
    "parallel_angle":        90,   # target: hip crease below knee
    "back_lean_warning":     25,   # torso degrees from vertical → warning
    "back_lean_error":       40,   # torso degrees → error
    "knee_cave_ratio":      0.75,  # knee x / ankle x ratio; < this = caving
    "full_extension_angle": 160,   # knee at top
}

DEADLIFT_THRESHOLDS = {
    "back_lean_setup":       20,   # acceptable lean at setup
    "back_lean_error":       40,
    "hip_hinge_min":         60,   # hip angle at bottom
    "lockout_angle":        170,   # hip angle at top
}

BICEP_CURL_THRESHOLDS = {
    "full_curl_angle":       40,   # elbow at top of curl
    "full_extension_angle": 160,   # elbow at bottom
    "shoulder_sway_max":     20,   # degrees before we flag swinging
}

OVERHEAD_PRESS_THRESHOLDS = {
    "full_lockout":         170,   # elbow at top
    "start_angle":           90,   # elbow at rack position
}

LUNGE_THRESHOLDS = {
    "front_knee_min":        80,   # front knee angle (too open = not deep enough)
    "front_knee_max":       110,
    "back_knee_min":         80,
    "back_lean_max":         15,
}


# ─────────────────────────────────────────────────────────────────
# REP COUNTER  (simple state machine)
# ─────────────────────────────────────────────────────────────────

class RepCounter:
    """
    Detects full repetitions using a 3-state machine:
      idle → descending → ascending → idle (count++)

    Works for any exercise by tracking a configurable angle.
    """

    def __init__(self, down_threshold: float, up_threshold: float):
        self.down_threshold = down_threshold   # angle ≤ this = "at bottom"
        self.up_threshold   = up_threshold     # angle ≥ this = "at top"
        self.state          = "up"             # "up" | "down"
        self.count          = 0

    def update(self, angle: float) -> Tuple[int, str]:
        """
        Feed the current angle for this frame.

        Returns
        -------
        (count, phase)   where phase is "up" | "down"
        """
        if self.state == "up" and angle <= self.down_threshold:
            self.state = "down"
        elif self.state == "down" and angle >= self.up_threshold:
            self.state = "up"
            self.count += 1
        return self.count, self.state


# ─────────────────────────────────────────────────────────────────
# SCORING HELPER
# ─────────────────────────────────────────────────────────────────

def _compute_score(issues: List[dict]) -> int:
    """
    Deduct points from 100 based on issue severity.
    error   → -15 pts each
    warning → -7 pts each
    """
    score = 100
    for issue in issues:
        if issue["severity"] == "error":
            score -= 15
        elif issue["severity"] == "warning":
            score -= 7
    return max(0, min(100, score))


def _issue(code: str, message: str, severity: str = "warning") -> dict:
    return {"code": code, "message": message, "severity": severity}


# ─────────────────────────────────────────────────────────────────
# SQUAT ANALYZER
# ─────────────────────────────────────────────────────────────────

# Module-level rep counter for squats (reset when needed)
_squat_rep_counter = RepCounter(down_threshold=100, up_threshold=155)


def analyze_squat(landmarks: Dict, reset_counter: bool = False) -> dict:
    """
    Analyse a single frame of a squat.

    Parameters
    ----------
    landmarks     : dict from pose_detector.detect_pose()
    reset_counter : set True when starting a new video analysis

    Returns
    -------
    Structured feedback JSON dict (see module docstring).
    """
    global _squat_rep_counter
    if reset_counter:
        _squat_rep_counter = RepCounter(down_threshold=100, up_threshold=155)

    issues:      List[dict] = []
    suggestions: List[str]  = []
    th = SQUAT_THRESHOLDS

    # ── 1. Compute angles ──────────────────────────────────────────
    ang = angles_summary(landmarks)

    # Use average of left/right for bilateral exercises
    l_knee = ang.get("left_knee_angle",  180)
    r_knee = ang.get("right_knee_angle", 180)
    avg_knee = (l_knee + r_knee) / 2

    l_hip  = ang.get("left_hip_angle",  180)
    r_hip  = ang.get("right_hip_angle", 180)
    avg_hip = (l_hip + r_hip) / 2

    back_lean = ang.get("back_lean_deg", 0)

    # ── 2. Rep counting ────────────────────────────────────────────
    rep_count, phase = _squat_rep_counter.update(avg_knee)

    # ── 3. Depth check ─────────────────────────────────────────────
    if avg_knee > th["min_depth_angle"]:
        issues.append(_issue(
            "DEPTH_INSUFFICIENT",
            "Not going deep enough — aim to get your thighs parallel to the floor or below.",
            "error"
        ))
        suggestions.append("Focus on sitting back and down. Aim for thigh parallel or below.")

    elif avg_knee > th["parallel_angle"]:
        issues.append(_issue(
            "DEPTH_SHALLOW",
            "Good depth but try to hit parallel — hip crease level with or below the knee.",
            "warning"
        ))

    # ── 4. Back lean check ─────────────────────────────────────────
    if back_lean > th["back_lean_error"]:
        issues.append(_issue(
            "EXCESSIVE_FORWARD_LEAN",
            "Keep your back straight — you're leaning too far forward.",
            "error"
        ))
        suggestions.append("Brace your core. Look slightly upward. Push the floor away, not forward.")

    elif back_lean > th["back_lean_warning"]:
        issues.append(_issue(
            "SLIGHT_FORWARD_LEAN",
            "Slight forward lean detected — keep your chest up.",
            "warning"
        ))
        suggestions.append("Keep your chest tall and brace your abs throughout the movement.")

    # ── 5. Knee cave check ─────────────────────────────────────────
    l_knee_pt  = landmarks.get("left_knee")
    r_knee_pt  = landmarks.get("right_knee")
    l_ankle_pt = landmarks.get("left_ankle")
    r_ankle_pt = landmarks.get("right_ankle")

    if l_knee_pt and r_knee_pt and l_ankle_pt and r_ankle_pt:
        knee_width  = horizontal_distance(l_knee_pt,  r_knee_pt)
        ankle_width = horizontal_distance(l_ankle_pt, r_ankle_pt)
        if ankle_width > 0 and (knee_width / ankle_width) < th["knee_cave_ratio"]:
            issues.append(_issue(
                "KNEE_VALGUS",
                "Push your knees outward — they're collapsing inward (knee valgus).",
                "error"
            ))
            suggestions.append("Think 'spread the floor' with your feet. Drive knees over pinky toes.")

    # ── 6. Positive feedback ───────────────────────────────────────
    if not issues:
        suggestions.append("Excellent form! Maintain this technique as you add weight.")
    elif avg_knee <= th["parallel_angle"] and back_lean <= th["back_lean_warning"]:
        suggestions.append("Good depth! Work on keeping the same form as fatigue sets in.")

    score = _compute_score(issues)

    return {
        "exercise":    "squat",
        "issues":      issues,
        "score":       score,
        "rep_count":   rep_count,
        "phase":       phase,
        "angles": {
            "avg_knee_angle":  round(avg_knee, 1),
            "avg_hip_angle":   round(avg_hip, 1),
            "back_lean_deg":   round(back_lean, 1),
            "left_knee":       round(l_knee, 1),
            "right_knee":      round(r_knee, 1),
        },
        "suggestions": suggestions,
    }


# ─────────────────────────────────────────────────────────────────
# DEADLIFT ANALYZER
# ─────────────────────────────────────────────────────────────────

_deadlift_rep_counter = RepCounter(down_threshold=80, up_threshold=160)


def analyze_deadlift(landmarks: Dict, reset_counter: bool = False) -> dict:
    global _deadlift_rep_counter
    if reset_counter:
        _deadlift_rep_counter = RepCounter(down_threshold=80, up_threshold=160)

    issues:      List[dict] = []
    suggestions: List[str]  = []
    th = DEADLIFT_THRESHOLDS
    ang = angles_summary(landmarks)

    l_hip    = ang.get("left_hip_angle",  180)
    r_hip    = ang.get("right_hip_angle", 180)
    avg_hip  = (l_hip + r_hip) / 2
    back_lean = ang.get("back_lean_deg", 0)

    rep_count, phase = _deadlift_rep_counter.update(avg_hip)

    # Back rounding at setup / bottom
    if back_lean > th["back_lean_error"]:
        issues.append(_issue(
            "BACK_ROUNDING",
            "Back is rounding — keep a neutral spine throughout the lift.",
            "error"
        ))
        suggestions.append("Set your lats, brace your core, and maintain a neutral spine before pulling.")

    elif back_lean > th["back_lean_setup"]:
        issues.append(_issue(
            "SLIGHT_BACK_ROUNDING",
            "Slight back rounding — focus on neutral spine.",
            "warning"
        ))

    # Hip hinge depth
    if avg_hip > 120 and phase == "down":
        issues.append(_issue(
            "INSUFFICIENT_HIP_HINGE",
            "Not hinging at hips enough — push your hips back further.",
            "warning"
        ))
        suggestions.append("Think 'hips back, chest forward'. Push back into an imaginary wall behind you.")

    # Lockout
    if phase == "up" and avg_hip < th["lockout_angle"]:
        issues.append(_issue(
            "INCOMPLETE_LOCKOUT",
            "Not fully locking out at the top — squeeze glutes and stand tall.",
            "warning"
        ))

    if not issues:
        suggestions.append("Solid deadlift mechanics! Brace hard before every rep.")

    return {
        "exercise":    "deadlift",
        "issues":      issues,
        "score":       _compute_score(issues),
        "rep_count":   rep_count,
        "phase":       phase,
        "angles": {
            "avg_hip_angle":  round(avg_hip, 1),
            "back_lean_deg":  round(back_lean, 1),
        },
        "suggestions": suggestions,
    }


# ─────────────────────────────────────────────────────────────────
# BICEP CURL ANALYZER
# ─────────────────────────────────────────────────────────────────

_curl_rep_counter = RepCounter(down_threshold=60, up_threshold=150)


def analyze_bicep_curl(landmarks: Dict, reset_counter: bool = False) -> dict:
    global _curl_rep_counter
    if reset_counter:
        _curl_rep_counter = RepCounter(down_threshold=60, up_threshold=150)

    issues:      List[dict] = []
    suggestions: List[str]  = []
    th = BICEP_CURL_THRESHOLDS
    ang = angles_summary(landmarks)

    l_elbow = ang.get("left_elbow_angle",  160)
    r_elbow = ang.get("right_elbow_angle", 160)
    avg_elbow = (l_elbow + r_elbow) / 2
    back_lean = ang.get("back_lean_deg", 0)

    rep_count, phase = _curl_rep_counter.update(avg_elbow)

    # Full range of motion check
    if phase == "down" and avg_elbow < th["full_extension_angle"]:
        issues.append(_issue(
            "INCOMPLETE_EXTENSION",
            "Don't cut the rep short at the bottom — fully extend your arms.",
            "warning"
        ))
        suggestions.append("Lower the weight all the way down to full arm extension every rep.")

    if phase == "up" and avg_elbow > th["full_curl_angle"]:
        issues.append(_issue(
            "INCOMPLETE_CURL",
            "Curl higher — bring the weight up until your forearm is vertical.",
            "warning"
        ))

    # Body swinging
    if back_lean > th["shoulder_sway_max"]:
        issues.append(_issue(
            "BODY_SWING",
            "You're swinging your body to lift the weight — reduce the load and use strict form.",
            "error"
        ))
        suggestions.append("Pin your elbows to your sides. If you have to swing, the weight is too heavy.")

    if not issues:
        suggestions.append("Great curl mechanics! Keep the elbows fixed and the movement controlled.")

    return {
        "exercise":    "bicep_curl",
        "issues":      issues,
        "score":       _compute_score(issues),
        "rep_count":   rep_count,
        "phase":       phase,
        "angles": {
            "avg_elbow_angle": round(avg_elbow, 1),
            "back_lean_deg":   round(back_lean, 1),
        },
        "suggestions": suggestions,
    }


# ─────────────────────────────────────────────────────────────────
# OVERHEAD PRESS ANALYZER
# ─────────────────────────────────────────────────────────────────

_press_rep_counter = RepCounter(down_threshold=100, up_threshold=165)


def analyze_overhead_press(landmarks: Dict, reset_counter: bool = False) -> dict:
    global _press_rep_counter
    if reset_counter:
        _press_rep_counter = RepCounter(down_threshold=100, up_threshold=165)

    issues:      List[dict] = []
    suggestions: List[str]  = []
    th = OVERHEAD_PRESS_THRESHOLDS
    ang = angles_summary(landmarks)

    l_elbow = ang.get("left_elbow_angle",  90)
    r_elbow = ang.get("right_elbow_angle", 90)
    avg_elbow = (l_elbow + r_elbow) / 2
    back_lean = ang.get("back_lean_deg", 0)

    rep_count, phase = _press_rep_counter.update(avg_elbow)

    if phase == "up" and avg_elbow < th["full_lockout"]:
        issues.append(_issue(
            "INCOMPLETE_LOCKOUT",
            "Press to full lockout — extend your arms completely overhead.",
            "warning"
        ))

    if back_lean > 20:
        issues.append(_issue(
            "LOWER_BACK_ARCH",
            "Excessive lower back arch — brace your core and glutes throughout the press.",
            "error"
        ))
        suggestions.append("Tuck your ribs, brace hard, and avoid leaning back. Use a mirror or video to check.")

    if not issues:
        suggestions.append("Clean pressing mechanics! Stay braced and press in a straight vertical line.")

    return {
        "exercise":    "overhead_press",
        "issues":      issues,
        "score":       _compute_score(issues),
        "rep_count":   rep_count,
        "phase":       phase,
        "angles": {"avg_elbow_angle": round(avg_elbow, 1), "back_lean_deg": round(back_lean, 1)},
        "suggestions": suggestions,
    }


# ─────────────────────────────────────────────────────────────────
# LUNGE ANALYZER
# ─────────────────────────────────────────────────────────────────

_lunge_rep_counter = RepCounter(down_threshold=90, up_threshold=155)


def analyze_lunge(landmarks: Dict, reset_counter: bool = False) -> dict:
    global _lunge_rep_counter
    if reset_counter:
        _lunge_rep_counter = RepCounter(down_threshold=90, up_threshold=155)

    issues:      List[dict] = []
    suggestions: List[str]  = []
    th = LUNGE_THRESHOLDS
    ang = angles_summary(landmarks)

    # For lunges use the leading (front) leg — typically left for detection
    front_knee = ang.get("left_knee_angle", 180)
    back_lean  = ang.get("back_lean_deg", 0)

    rep_count, phase = _lunge_rep_counter.update(front_knee)

    if front_knee > th["front_knee_min"] and phase == "down":
        issues.append(_issue(
            "LUNGE_NOT_DEEP",
            "Step further forward — front knee should reach ~90 degrees.",
            "warning"
        ))

    if back_lean > th["back_lean_max"]:
        issues.append(_issue(
            "TORSO_LEAN",
            "Keep your torso upright — don't lean forward during the lunge.",
            "warning"
        ))
        suggestions.append("Keep chest tall, eyes forward. Think 'drop straight down, not forward'.")

    if not issues:
        suggestions.append("Great lunge form! Step consistently and control the descent.")

    return {
        "exercise":    "lunge",
        "issues":      issues,
        "score":       _compute_score(issues),
        "rep_count":   rep_count,
        "phase":       phase,
        "angles": {"front_knee_angle": round(front_knee, 1), "back_lean_deg": round(back_lean, 1)},
        "suggestions": suggestions,
    }


# ─────────────────────────────────────────────────────────────────
# DISPATCHER — route by exercise name
# ─────────────────────────────────────────────────────────────────

ANALYZERS = {
    "squat":          analyze_squat,
    "deadlift":       analyze_deadlift,
    "bicep_curl":     analyze_bicep_curl,
    "bicep curl":     analyze_bicep_curl,
    "overhead_press": analyze_overhead_press,
    "ohp":            analyze_overhead_press,
    "lunge":          analyze_lunge,
}


def analyze_exercise(exercise_name: str, landmarks: Dict,
                     reset_counter: bool = False) -> dict:
    """
    Route to the correct analyzer by name.

    Parameters
    ----------
    exercise_name : str  e.g. "squat", "deadlift", "bicep_curl"
    landmarks     : dict from pose_detector.detect_pose()
    reset_counter : bool — True to start a fresh rep count

    Returns
    -------
    Structured feedback dict (see module docstring).
    """
    key = exercise_name.lower().strip()
    analyzer = ANALYZERS.get(key)
    if analyzer is None:
        return {
            "exercise":    exercise_name,
            "issues":      [_issue("UNKNOWN_EXERCISE",
                                   f"No analyzer found for '{exercise_name}'.", "warning")],
            "score":       50,
            "rep_count":   0,
            "phase":       "unknown",
            "angles":      {},
            "suggestions": [f"Supported exercises: {', '.join(sorted(set(ANALYZERS.keys())))}"],
        }
    return analyzer(landmarks, reset_counter=reset_counter)


def aggregate_video_analysis(frame_results: List[dict]) -> dict:
    """
    Aggregate per-frame analysis results into a final video summary.

    Parameters
    ----------
    frame_results : list of dicts from analyze_exercise(), one per frame

    Returns
    -------
    {
      "exercise":         str,
      "total_reps":       int,
      "avg_score":        int,
      "final_score":      int,
      "top_issues":       [(code, count, message)],  sorted by frequency
      "all_angles_avg":   dict,
      "suggestions":      [str],
      "frame_count":      int,
    }
    """
    if not frame_results:
        return {"error": "No frames analysed"}

    from collections import Counter

    exercise  = frame_results[-1].get("exercise", "unknown")
    total_reps = frame_results[-1].get("rep_count", 0)
    scores     = [r.get("score", 0) for r in frame_results]
    avg_score  = int(sum(scores) / len(scores))

    # Count how often each issue code appears
    issue_counts: Counter = Counter()
    issue_messages: dict  = {}
    for r in frame_results:
        for iss in r.get("issues", []):
            code = iss["code"]
            issue_counts[code] += 1
            issue_messages[code] = iss["message"]

    top_issues = [
        {"code": code, "count": cnt, "message": issue_messages[code]}
        for code, cnt in issue_counts.most_common(5)
    ]

    # Average angles across frames
    angle_sums: dict  = {}
    angle_cnts: dict  = {}
    for r in frame_results:
        for k, v in r.get("angles", {}).items():
            angle_sums[k] = angle_sums.get(k, 0) + v
            angle_cnts[k] = angle_cnts.get(k, 0) + 1
    all_angles_avg = {k: round(angle_sums[k] / angle_cnts[k], 1) for k in angle_sums}

    # Gather unique suggestions
    seen_sugg = set()
    suggestions = []
    for r in frame_results:
        for s in r.get("suggestions", []):
            if s not in seen_sugg:
                seen_sugg.add(s)
                suggestions.append(s)

    return {
        "exercise":       exercise,
        "total_reps":     total_reps,
        "avg_score":      avg_score,
        "final_score":    avg_score,
        "top_issues":     top_issues,
        "all_angles_avg": all_angles_avg,
        "suggestions":    suggestions[:5],
        "frame_count":    len(frame_results),
    }
