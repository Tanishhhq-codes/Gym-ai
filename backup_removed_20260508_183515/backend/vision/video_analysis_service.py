"""
video_analysis_service.py
─────────────────────────────────────────────────────
High-level service that orchestrates:
  1. Frame extraction from uploaded video
  2. Pose detection on each frame
  3. Exercise-specific angle analysis
  4. Rep counting
  5. Result aggregation → final report

Used by the FastAPI route:
  POST /api/v1/vision/analyze
"""

import os
import tempfile
import uuid
from typing import Optional

from backend.vision.pose_detector    import extract_frames, detect_pose, _mock_landmarks
from backend.vision.exercise_analyzer import analyze_exercise, aggregate_video_analysis
from backend.vision.exercise_library  import get_exercise, get_exercise_card


# ─────────────────────────────────────────────────────────────────
# MAIN SERVICE FUNCTION
# ─────────────────────────────────────────────────────────────────

def analyze_video(
    video_bytes: bytes,
    exercise_name: str,
    max_frames: int = 90,
    sample_interval: int = 3,
) -> dict:
    """
    Full pipeline: bytes → frames → pose → analysis → report.

    Parameters
    ----------
    video_bytes    : raw video file bytes (from FastAPI UploadFile)
    exercise_name  : e.g. "squat", "deadlift", "bicep_curl"
    max_frames     : cap on frames to process (keep < 120 for speed)
    sample_interval: take every Nth frame

    Returns
    -------
    {
      "success":       bool,
      "exercise":      str,
      "total_reps":    int,
      "final_score":   int  (0-100),
      "top_issues":    list,
      "suggestions":   list,
      "all_angles_avg":dict,
      "frame_count":   int,
      "library_info":  dict,   (instructions, mistakes, cues)
      "error":         str     (only if success=False)
    }
    """

    # ── Write bytes to a temp file so OpenCV can read it ──────────
    tmp_path = None
    try:
        suffix = ".mp4"
        with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as tmp:
            tmp.write(video_bytes)
            tmp_path = tmp.name

        # ── Extract frames ────────────────────────────────────────
        try:
            frames = extract_frames(tmp_path, max_frames=max_frames,
                                    sample_interval=sample_interval)
        except ValueError as e:
            return _error_response(exercise_name, str(e))

        if not frames:
            return _error_response(exercise_name, "No frames could be extracted from the video.")

        # ── Run pose + analysis per frame ─────────────────────────
        frame_results = []
        first = True
        for frame in frames:
            lm = detect_pose(frame)
            if lm is None:
                continue    # skip frames where no person detected
            result = analyze_exercise(exercise_name, lm, reset_counter=first)
            frame_results.append(result)
            first = False

        if not frame_results:
            return _error_response(
                exercise_name,
                "Could not detect a person in the video. "
                "Ensure the full body is visible and lighting is adequate."
            )

        # ── Aggregate ─────────────────────────────────────────────
        summary = aggregate_video_analysis(frame_results)

        # ── Attach library info ───────────────────────────────────
        lib_info = _get_library_info(exercise_name)

        return {
            "success":        True,
            "exercise":       exercise_name,
            "total_reps":     summary["total_reps"],
            "final_score":    summary["final_score"],
            "avg_score":      summary["avg_score"],
            "top_issues":     summary["top_issues"],
            "suggestions":    summary["suggestions"],
            "all_angles_avg": summary["all_angles_avg"],
            "frame_count":    summary["frame_count"],
            "library_info":   lib_info,
        }

    finally:
        # Always clean up the temp file
        if tmp_path and os.path.exists(tmp_path):
            os.unlink(tmp_path)


def analyze_single_frame(
    frame_bytes: bytes,
    exercise_name: str,
) -> dict:
    """
    Analyse a single JPEG/PNG image frame (for real-time webcam use).

    Parameters
    ----------
    frame_bytes   : raw image bytes
    exercise_name : exercise to check

    Returns
    -------
    Single-frame analysis dict from exercise_analyzer.
    """
    import numpy as np
    import cv2

    nparr = np.frombuffer(frame_bytes, np.uint8)
    frame = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    if frame is None:
        return {"error": "Could not decode image frame."}

    lm = detect_pose(frame)
    if lm is None:
        return {"error": "No person detected in frame."}

    return analyze_exercise(exercise_name, lm)


def _get_library_info(exercise_name: str) -> dict:
    """Pull instructions and mistakes from the exercise library."""
    ex = get_exercise(exercise_name)
    if not ex:
        return {}
    return {
        "display_name":   ex.get("display_name", exercise_name),
        "instructions":   ex.get("instructions", []),
        "common_mistakes":ex.get("common_mistakes", []),
        "form_cues":      ex.get("form_cues", []),
        "video_url":      ex.get("video_url"),
        "sets_reps_guide":ex.get("sets_reps_guide"),
    }


def _error_response(exercise_name: str, message: str) -> dict:
    return {
        "success":      False,
        "exercise":     exercise_name,
        "error":        message,
        "total_reps":   0,
        "final_score":  0,
        "top_issues":   [],
        "suggestions":  ["Ensure the full body is visible in the video.",
                         "Good lighting and a side-on or front-on camera angle work best."],
        "library_info": _get_library_info(exercise_name),
    }
