"""
angle_utils.py
─────────────────────────────────────────────────────
Pure geometry helpers for joint-angle calculations.

No dependencies on mediapipe or opencv — only numpy.
This keeps the module fast and easily unit-testable.

All functions accept points as (x, y) tuples or
numpy arrays of shape (2,).
"""

import math
import numpy as np
from typing import Tuple, Union

# Type alias for a 2-D point
Point = Union[Tuple[float, float], np.ndarray]


# ─────────────────────────────────────────────────────────────────
# CORE ANGLE
# ─────────────────────────────────────────────────────────────────

def calculate_angle(a: Point, b: Point, c: Point) -> float:
    """
    Calculate the interior angle at joint B formed by the vectors
    B→A and B→C.

    Parameters
    ----------
    a : Point  – first endpoint  (e.g. hip)
    b : Point  – vertex / joint  (e.g. knee)   ← angle measured HERE
    c : Point  – second endpoint (e.g. ankle)

    Returns
    -------
    float  angle in degrees  [0 °, 180 °]

    Examples
    --------
    >>> calculate_angle((0, 0), (0, 1), (1, 1))
    90.0
    >>> calculate_angle((0, 2), (0, 1), (0, 0))
    180.0   # perfectly straight line
    """
    a = np.array(a, dtype=float)
    b = np.array(b, dtype=float)
    c = np.array(c, dtype=float)

    ba = a - b   # vector from B to A
    bc = c - b   # vector from B to C

    # Dot product formula:  cos θ = (ba · bc) / (|ba| × |bc|)
    cos_angle = np.dot(ba, bc) / (np.linalg.norm(ba) * np.linalg.norm(bc) + 1e-8)
    cos_angle = float(np.clip(cos_angle, -1.0, 1.0))   # guard numerical drift
    angle_rad = math.acos(cos_angle)
    return math.degrees(angle_rad)


# ─────────────────────────────────────────────────────────────────
# DERIVED ANGLES  (named wrappers used by exercise_analyzer.py)
# ─────────────────────────────────────────────────────────────────

def knee_angle(hip: Point, knee: Point, ankle: Point) -> float:
    """
    Angle at the knee joint.
    • ~170-180° = fully extended (standing)
    • ~90°       = parallel squat
    • <90°       = deep squat / ATG
    """
    return calculate_angle(hip, knee, ankle)


def hip_angle(shoulder: Point, hip: Point, knee: Point) -> float:
    """
    Angle at the hip joint.
    • ~170-180° = fully upright torso
    • < 90°     = deep forward lean
    Used to detect excessive torso lean during squats/deadlifts.
    """
    return calculate_angle(shoulder, hip, knee)


def back_lean_angle(shoulder: Point, hip: Point) -> float:
    """
    Angle of the torso relative to vertical.
    Computed from the vector shoulder→hip versus straight up (0, -1).

    Returns
    -------
    float  degrees from vertical  (0° = perfectly upright)
    """
    s = np.array(shoulder, dtype=float)
    h = np.array(hip,      dtype=float)
    torso_vec  = s - h                        # hip → shoulder
    vertical   = np.array([0.0, -1.0])       # pointing straight up

    cos_a = np.dot(torso_vec, vertical) / (np.linalg.norm(torso_vec) + 1e-8)
    cos_a = float(np.clip(cos_a, -1.0, 1.0))
    return math.degrees(math.acos(cos_a))


def elbow_angle(shoulder: Point, elbow: Point, wrist: Point) -> float:
    """Angle at the elbow — useful for curl / press form checks."""
    return calculate_angle(shoulder, elbow, wrist)


def shoulder_angle(elbow: Point, shoulder: Point, hip: Point) -> float:
    """
    Angle at the shoulder between the upper arm and torso.
    Used to check arm position during overhead press / lat raise.
    """
    return calculate_angle(elbow, shoulder, hip)


# ─────────────────────────────────────────────────────────────────
# UTILITY HELPERS
# ─────────────────────────────────────────────────────────────────

def midpoint(p1: Point, p2: Point) -> Tuple[float, float]:
    """Return the midpoint between two 2-D points."""
    p1, p2 = np.array(p1, dtype=float), np.array(p2, dtype=float)
    mid = (p1 + p2) / 2
    return (float(mid[0]), float(mid[1]))


def horizontal_distance(p1: Point, p2: Point) -> float:
    """Absolute horizontal (x-axis) distance between two points."""
    return abs(float(p1[0]) - float(p2[0]))


def vertical_distance(p1: Point, p2: Point) -> float:
    """Absolute vertical (y-axis) distance between two points."""
    return abs(float(p1[1]) - float(p2[1]))


def point_is_left_of(p1: Point, p2: Point) -> bool:
    """True if p1 is to the left of p2 (smaller x)."""
    return float(p1[0]) < float(p2[0])


def normalise_to_frame(point: Point, width: int, height: int) -> Tuple[float, float]:
    """Convert pixel coords → [0, 1] normalised coords."""
    return (float(point[0]) / width, float(point[1]) / height)


def angles_summary(landmarks: dict) -> dict:
    """
    Given a landmarks dict (from pose_detector.detect_pose), compute
    all key joint angles for both sides of the body.

    Returns
    -------
    dict  {
        "left_knee_angle":  float,
        "right_knee_angle": float,
        "left_hip_angle":   float,
        "right_hip_angle":  float,
        "left_elbow_angle": float,
        "right_elbow_angle":float,
        "back_lean_deg":    float,   # average of left/right
    }
    """
    result = {}

    # Knee angles
    for side in ("left", "right"):
        hip    = landmarks.get(f"{side}_hip")
        knee   = landmarks.get(f"{side}_knee")
        ankle  = landmarks.get(f"{side}_ankle")
        if hip and knee and ankle:
            result[f"{side}_knee_angle"] = knee_angle(hip, knee, ankle)

    # Hip angles
    for side in ("left", "right"):
        shoulder = landmarks.get(f"{side}_shoulder")
        hip      = landmarks.get(f"{side}_hip")
        knee     = landmarks.get(f"{side}_knee")
        if shoulder and hip and knee:
            result[f"{side}_hip_angle"] = hip_angle(shoulder, hip, knee)

    # Elbow angles
    for side in ("left", "right"):
        shoulder = landmarks.get(f"{side}_shoulder")
        elbow    = landmarks.get(f"{side}_elbow")
        wrist    = landmarks.get(f"{side}_wrist")
        if shoulder and elbow and wrist:
            result[f"{side}_elbow_angle"] = elbow_angle(shoulder, elbow, wrist)

    # Back lean (average of both shoulders/hips)
    ls = landmarks.get("left_shoulder")
    rs = landmarks.get("right_shoulder")
    lh = landmarks.get("left_hip")
    rh = landmarks.get("right_hip")
    if ls and rs and lh and rh:
        avg_shoulder = midpoint(ls, rs)
        avg_hip      = midpoint(lh, rh)
        result["back_lean_deg"] = back_lean_angle(avg_shoulder, avg_hip)

    return result
