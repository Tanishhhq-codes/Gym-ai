from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.database.models import get_db, User
from backend.auth.jwt_handler import get_current_user

router = APIRouter()


@router.get("/analytics")
def get_analytics(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    from backend.services.analytics import get_progress_analytics
    return get_progress_analytics(db, current_user.id)
