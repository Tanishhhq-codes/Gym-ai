from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.database.models import get_db, GymEquipment, User
from backend.auth.jwt_handler import get_current_user
from backend.database.seed_data import DEFAULT_GYM_ID

router = APIRouter()


@router.get("/gym")
def get_gym_equipment(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    gym_id = current_user.gym_id or DEFAULT_GYM_ID
    equipment = db.query(GymEquipment).filter(GymEquipment.gym_id == gym_id).all()
    return [
        {"id": e.id, "machine": e.machine_name, "exercises": e.exercises_enabled}
        for e in equipment
    ]
