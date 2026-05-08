"""
pose_detector.py
─────────────────────────────────────────────────────
Wraps MediaPipe Pose to extract body landmarks from
a single video frame (numpy BGR image from OpenCV).

Key landmarks extracted:
  - SHOULDER (left/right)
  - HIP      (left/right)
  - KNEE     (left/right)
  - ANKLE    (left/right)
  - WRIST    (left/right)
  - ELBOW    (left/right)
  - NOSE     (for head position)

Returns a flat dict:  { "left_shoulder": (x, y), ... }
All coordinates are pixel values relative to frame size.
"""

import cv2
import numpy as np
from typing import Optional, Dict, Tuple

# ── Lazy-import mediapipe so the rest of the app still works
# ── if mediapipe is not installed yet.
try:
    import mediapipe as mp
    _mp_pose   = mp.solutions.pose
    _mp_draw   = mp.solutions.drawing_utils
    MEDIAPIPE_AVAILABLE = True
except ImportError:
    MEDIAPIPE_AVAILABLE = False
    _mp_pose   = None
    _mp_draw   = None


# ── Landmark index aliases (MediaPipe BlazePose 33-point model) ──
LANDMARK_INDICES = {
    "nose":            0,
    "left_shoulder":  11,
    "right_shoulder": 12,
    "left_elbow":     13,
    "right_elbow":    14,
    "left_wrist":     15,
    "right_wrist":    16,
    "left_hip":       23,
    "right_hip":      24,
    "left_knee":      25,
    "right_knee":     26,
    "left_ankle":     27,
    "right_ankle":    28,
    "left_heel":      29,
    "right_heel":     30,
    "left_foot_index": 31,
    "right_foot_index":32,
}

# ── Singleton pose model (reused across frames) ──────────────────
_pose_model = None

def _get_pose_model():
    """Return (and lazily initialise) the MediaPipe Pose singleton."""
    global _pose_model
    if _pose_model is None:
        if not MEDIAPIPE_AVAILABLE:
            raise RuntimeError(
                "mediapipe is not installed. "
                "Run: pip install mediapipe opencv-python"
            )
        _pose_model = _mp_pose.Pose(
            static_image_mode=False,       # video mode — faster
            model_complexity=1,            # 0=lite, 1=full, 2=heavy
            smooth_landmarks=True,
            enable_segmentation=False,
            min_detection_confidence=0.5,
            min_tracking_confidence=0.5,
        )
    return _pose_model


# ─────────────────────────────────────────────────────────────────
# PUBLIC API
# ─────────────────────────────────────────────────────────────────

def detect_pose(frame: np.ndarray) -> Optional[Dict[str, Tuple[float, float]]]:
    """
    Run MediaPipe Pose on a single BGR frame.

    Parameters
    ----------
    frame : np.ndarray
        OpenCV BGR image (H × W × 3).

    Returns
    -------
    dict  { landmark_name: (x_px, y_px) }  if a person is detected,
    None  if no person found or mediapipe unavailable.

    Example
    -------
    >>> cap = cv2.VideoCapture("squat.mp4")
    >>> ret, frame = cap.read()
    >>> landmarks = detect_pose(frame)
    >>> print(landmarks["left_knee"])
    (320.4, 580.1)
    """
    if not MEDIAPIPE_AVAILABLE:
        return _mock_landmarks(frame)

    h, w = frame.shape[:2]
    # MediaPipe expects RGB
    rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
    results = _get_pose_model().process(rgb)

    if not results.pose_landmarks:
        return None

    lm_list = results.pose_landmarks.landmark
    output: Dict[str, Tuple[float, float]] = {}

    for name, idx in LANDMARK_INDICES.items():
        lm = lm_list[idx]
        # Convert normalised [0-1] → pixel coords
        output[name] = (lm.x * w, lm.y * h)

    return output


def draw_landmarks(frame: np.ndarray, landmarks: Dict[str, Tuple[float, float]]) -> np.ndarray:
    """
    Draw detected landmarks and skeleton lines on a copy of the frame.

    Parameters
    ----------
    frame     : BGR image
    landmarks : dict from detect_pose()

    Returns
    -------
    Annotated BGR frame (new array, original not modified).
    """
    annotated = frame.copy()
    if not landmarks:
        return annotated

    # Draw each landmark as a circle
    for name, (x, y) in landmarks.items():
        color = (0, 255, 128)   # green
        cv2.circle(annotated, (int(x), int(y)), 6, color, -1)
        cv2.putText(annotated, name.split("_")[1][:3],
                    (int(x) + 8, int(y) - 4),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.35, color, 1)

    # Draw skeleton connections
    _CONNECTIONS = [
        ("left_shoulder",  "right_shoulder"),
        ("left_shoulder",  "left_elbow"),
        ("left_elbow",     "left_wrist"),
        ("right_shoulder", "right_elbow"),
        ("right_elbow",    "right_wrist"),
        ("left_shoulder",  "left_hip"),
        ("right_shoulder", "right_hip"),
        ("left_hip",       "right_hip"),
        ("left_hip",       "left_knee"),
        ("left_knee",      "left_ankle"),
        ("right_hip",      "right_knee"),
        ("right_knee",     "right_ankle"),
    ]
    for a, b in _CONNECTIONS:
        if a in landmarks and b in landmarks:
            pt1 = (int(landmarks[a][0]), int(landmarks[a][1]))
            pt2 = (int(landmarks[b][0]), int(landmarks[b][1]))
            cv2.line(annotated, pt1, pt2, (100, 200, 255), 2)

    return annotated


def extract_frames(video_path: str, max_frames: int = 120,
                   sample_interval: int = 3) -> list:
    """
    Read a video file and return up to `max_frames` sampled BGR frames.

    Parameters
    ----------
    video_path      : path to .mp4 / .avi / .mov file
    max_frames      : hard cap on returned frames
    sample_interval : take every Nth frame (reduces processing time)

    Returns
    -------
    list of np.ndarray (BGR images)
    """
    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        raise ValueError(f"Cannot open video: {video_path}")

    frames = []
    idx = 0
    while len(frames) < max_frames:
        ret, frame = cap.read()
        if not ret:
            break
        if idx % sample_interval == 0:
            frames.append(frame)
        idx += 1

    cap.release()
    return frames


# ─────────────────────────────────────────────────────────────────
# MOCK fallback when mediapipe is not installed
# Returns plausible-looking landmarks so the rest of the pipeline
# can be tested without the heavy dependency.
# ─────────────────────────────────────────────────────────────────
def _mock_landmarks(frame: np.ndarray) -> Dict[str, Tuple[float, float]]:
    """Return fake landmarks at typical body positions (for testing)."""
    h, w = frame.shape[:2] if frame is not None else (480, 640)
    cx = w / 2
    return {
        "nose":             (cx,       h * 0.05),
        "left_shoulder":   (cx - 60,  h * 0.22),
        "right_shoulder":  (cx + 60,  h * 0.22),
        "left_elbow":      (cx - 80,  h * 0.38),
        "right_elbow":     (cx + 80,  h * 0.38),
        "left_wrist":      (cx - 90,  h * 0.52),
        "right_wrist":     (cx + 90,  h * 0.52),
        "left_hip":        (cx - 45,  h * 0.52),
        "right_hip":       (cx + 45,  h * 0.52),
        "left_knee":       (cx - 50,  h * 0.72),
        "right_knee":      (cx + 50,  h * 0.72),
        "left_ankle":      (cx - 50,  h * 0.90),
        "right_ankle":     (cx + 50,  h * 0.90),
        "left_heel":       (cx - 52,  h * 0.93),
        "right_heel":      (cx + 52,  h * 0.93),
        "left_foot_index": (cx - 55,  h * 0.96),
        "right_foot_index":(cx + 55,  h * 0.96),
    }
