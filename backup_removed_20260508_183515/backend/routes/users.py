from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel, EmailStr
from typing import Optional
import uuid

from backend.database.models import get_db, User
from backend.auth.jwt_handler import get_current_user
from backend.database.seed_data import DEFAULT_GYM_ID
from backend.database.supabase_client import supabase_client

router = APIRouter()


# ── Schemas ──────────────────────────────────────────────────────

class RegisterRequest(BaseModel):
    name: str
    email: EmailStr
    password: str
    age: int
    weight_kg: float
    height_cm: float
    goal: str                  # muscle_gain | fat_loss | maintain | strength
    experience: str            # beginner | intermediate | advanced
    days_per_week: int = 4
    vegetarian: bool = False


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user_id: str
    name: str


class UserProfile(BaseModel):
    id: str
    name: str
    email: str
    age: Optional[int]
    weight_kg: Optional[float]
    height_cm: Optional[float]
    goal: Optional[str]
    experience: Optional[str]
    days_per_week: int
    vegetarian: bool


class UpdateProfileRequest(BaseModel):
    name: Optional[str] = None
    age: Optional[int] = None
    weight_kg: Optional[float] = None
    height_cm: Optional[float] = None
    goal: Optional[str] = None
    experience: Optional[str] = None
    days_per_week: Optional[int] = None
    vegetarian: Optional[bool] = None


# ── Endpoints ─────────────────────────────────────────────────────

@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(data: RegisterRequest, db: Session = Depends(get_db)):
    """Register a new user using Supabase Auth. Returns JWT on success."""
    existing = db.query(User).filter(User.email == data.email).first()
    if existing:
        raise HTTPException(status_code=409, detail="An account with this email already exists.")

    try:
        auth_response = supabase_client.auth.sign_up({
            "email": data.email,
            "password": data.password
        })
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
        
    if not auth_response.user:
        raise HTTPException(status_code=400, detail="Failed to create user in Supabase Auth.")

    user = User(
        id=auth_response.user.id,
        name=data.name,
        email=data.email,
        age=data.age,
        weight_kg=data.weight_kg,
        height_cm=data.height_cm,
        goal=data.goal,
        experience=data.experience,
        days_per_week=data.days_per_week,
        vegetarian=data.vegetarian,
        gym_id=DEFAULT_GYM_ID,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    return TokenResponse(
        access_token=auth_response.session.access_token if auth_response.session else "", 
        user_id=user.id, 
        name=user.name
    )


@router.post("/login", response_model=TokenResponse)
def login(data: LoginRequest, db: Session = Depends(get_db)):
    """Login with email + password using Supabase Auth. Returns JWT on success."""
    try:
        auth_response = supabase_client.auth.sign_in_with_password({
            "email": data.email,
            "password": data.password
        })
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=str(e),
        )
        
    if not auth_response.session:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication failed.",
        )

    user = db.query(User).filter(User.email == data.email).first()
    if not user:
        raise HTTPException(status_code=404, detail="User profile not found.")

    return TokenResponse(
        access_token=auth_response.session.access_token, 
        user_id=user.id, 
        name=user.name
    )


@router.get("/me", response_model=UserProfile)
def get_me(current_user: User = Depends(get_current_user)):
    """Return the authenticated user's profile."""
    return UserProfile(
        id=current_user.id,
        name=current_user.name,
        email=current_user.email,
        age=current_user.age,
        weight_kg=current_user.weight_kg,
        height_cm=current_user.height_cm,
        goal=current_user.goal,
        experience=current_user.experience,
        days_per_week=current_user.days_per_week,
        vegetarian=current_user.vegetarian,
    )


@router.patch("/me", response_model=UserProfile)
def update_me(
    data: UpdateProfileRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Update the authenticated user's profile."""
    for field, value in data.dict(exclude_none=True).items():
        setattr(current_user, field, value)
    db.commit()
    db.refresh(current_user)
    return UserProfile(
        id=current_user.id,
        name=current_user.name,
        email=current_user.email,
        age=current_user.age,
        weight_kg=current_user.weight_kg,
        height_cm=current_user.height_cm,
        goal=current_user.goal,
        experience=current_user.experience,
        days_per_week=current_user.days_per_week,
        vegetarian=current_user.vegetarian,
    )
