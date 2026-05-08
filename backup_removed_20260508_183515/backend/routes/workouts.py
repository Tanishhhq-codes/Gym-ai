from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List, Optional

from backend.database.models import get_db, WorkoutSession, User
from backend.auth.jwt_handler import get_current_user
from backend.services.workout_generator import (
    generate_next_workout,
    log_workout_session,
    get_last_sessions,
)

router = APIRouter()


class SetLog(BaseModel):
    reps_target: int
    reps_completed: int
    weight_kg: float
    rpe: Optional[int] = 7


class ExerciseLog(BaseModel):
    name: str
    sets: List[SetLog]


class WorkoutLogRequest(BaseModel):
    split: str
    exercises: List[ExerciseLog]
    notes: Optional[str] = ""


@router.get("/today")
def get_todays_workout(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        return generate_next_workout(db, current_user.id)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))


@router.post("/log")
def log_workout(
    workout: WorkoutLogRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return log_workout_session(db, current_user.id, workout.dict())


@router.get("/history")
def get_workout_history(
    limit: int = 10,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return get_last_sessions(db, current_user.id, limit=limit)


@router.get("/sessions")
def get_all_sessions(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    sessions = (
        db.query(WorkoutSession)
        .filter(WorkoutSession.user_id == current_user.id)
        .order_by(WorkoutSession.date.desc())
        .limit(30)
        .all()
    )
    return [
        {"id": s.id, "date": str(s.date), "split": s.split_type, "status": s.status}
        for s in sessions
    ]
