from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.database.models import get_db, User
from backend.auth.jwt_handler import get_current_user

router = APIRouter()


@router.get("/plan")
def get_diet_plan(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    from backend.services.diet_planner import get_or_create_diet_plan
    return get_or_create_diet_plan(db, current_user.id)


@router.post("/regenerate")
def regenerate_diet(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    from backend.services.diet_planner import regenerate_diet_plan
    return regenerate_diet_plan(db, current_user.id)
