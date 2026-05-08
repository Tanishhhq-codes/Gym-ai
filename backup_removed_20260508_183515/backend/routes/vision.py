from fastapi import APIRouter, UploadFile, File, Form, HTTPException, Depends, Query
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from backend.database.models import get_db, User
from backend.auth.jwt_handler import get_current_user

router = APIRouter()


@router.post("/analyze")
async def analyze_form_video(
    video: UploadFile = File(...),
    exercise: str = Form(...),
    max_frames: int = Form(90),
    current_user: User = Depends(get_current_user),
):
    """Upload a video and get AI form analysis. Requires valid JWT."""
    allowed_ext = {".mp4", ".mov", ".avi", ".webm"}
    import os
    ext = os.path.splitext(video.filename or "")[1].lower()
    if ext not in allowed_ext:
        raise HTTPException(status_code=400, detail=f"Unsupported file type '{ext}'. Use mp4, mov, or avi.")

    video_bytes = await video.read()
    if len(video_bytes) > 50 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Video too large — max 50 MB.")

    from backend.vision.video_analysis_service import analyze_video
    result = analyze_video(video_bytes, exercise_name=exercise, max_frames=max_frames)
    return JSONResponse(content=result)


@router.post("/frame")
async def analyze_form_frame(
    image: UploadFile = File(...),
    exercise: str = Form(...),
    current_user: User = Depends(get_current_user),
):
    image_bytes = await image.read()
    from backend.vision.video_analysis_service import analyze_single_frame
    result = analyze_single_frame(image_bytes, exercise_name=exercise)
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.get("/library")
def get_all_exercises(current_user: User = Depends(get_current_user)):
    from backend.vision.exercise_library import list_exercises
    return {"exercises": list_exercises(), "count": len(list_exercises())}


@router.get("/library/search")
def search_library(
    q: str = Query(...),
    current_user: User = Depends(get_current_user),
):
    from backend.vision.exercise_library import search_exercises
    results = search_exercises(q)
    return {"query": q, "results": results, "count": len(results)}


@router.get("/library/muscle/{muscle}")
def exercises_by_muscle(muscle: str, current_user: User = Depends(get_current_user)):
    from backend.vision.exercise_library import get_by_muscle
    results = get_by_muscle(muscle)
    if not results:
        raise HTTPException(status_code=404, detail=f"No exercises found for muscle: {muscle}")
    return {"muscle": muscle, "exercises": results}


@router.get("/library/{exercise_name}")
def get_exercise_detail(exercise_name: str, current_user: User = Depends(get_current_user)):
    from backend.vision.exercise_library import get_exercise
    ex = get_exercise(exercise_name)
    if not ex:
        raise HTTPException(status_code=404, detail=f"Exercise '{exercise_name}' not found.")
    return ex
