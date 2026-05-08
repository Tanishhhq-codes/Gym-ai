from sqlalchemy import create_engine, Column, String, Integer, Float, Boolean, Date, DateTime, JSON, Text, ForeignKey
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, relationship
from datetime import datetime
import uuid
from backend.config import settings

engine = create_engine(
    settings.DATABASE_URL,
    connect_args={"check_same_thread": False}
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def new_uuid() -> str:
    return str(uuid.uuid4())


# ---------------------------------------------------------------------------
# User – stores hashed password for real auth
# ---------------------------------------------------------------------------
class User(Base):
    __tablename__ = "users"

    id            = Column(String, primary_key=True, default=new_uuid)
    name          = Column(String, nullable=False)
    email         = Column(String, unique=True, nullable=False, index=True)
    age           = Column(Integer)
    weight_kg     = Column(Float)
    height_cm     = Column(Float)
    goal          = Column(String, default="muscle_gain")   # muscle_gain | fat_loss | maintain | strength
    experience    = Column(String, default="beginner")      # beginner | intermediate | advanced
    gym_id        = Column(String, ForeignKey("gyms.id"), nullable=True)
    days_per_week = Column(Integer, default=4)
    vegetarian    = Column(Boolean, default=False)
    created_at    = Column(DateTime, default=datetime.utcnow)

    sessions   = relationship("WorkoutSession",  back_populates="user", cascade="all, delete-orphan")
    snapshots  = relationship("ProgressSnapshot", back_populates="user", cascade="all, delete-orphan")
    diet_plans = relationship("DietPlan",         back_populates="user", cascade="all, delete-orphan")
    gym        = relationship("Gym", back_populates="users")


# ---------------------------------------------------------------------------
class Gym(Base):
    __tablename__ = "gyms"

    id        = Column(String, primary_key=True, default=new_uuid)
    name      = Column(String, nullable=False)
    location  = Column(String)
    users     = relationship("User",         back_populates="gym")
    equipment = relationship("GymEquipment", back_populates="gym", cascade="all, delete-orphan")


class GymEquipment(Base):
    __tablename__ = "gym_equipment"

    id                = Column(String, primary_key=True, default=new_uuid)
    gym_id            = Column(String, ForeignKey("gyms.id"))
    machine_name      = Column(String, nullable=False)
    exercises_enabled = Column(JSON)          # ["Machine Chest Press", ...]
    gym               = relationship("Gym", back_populates="equipment")


class Exercise(Base):
    __tablename__ = "exercises"

    id                 = Column(String, primary_key=True, default=new_uuid)
    name               = Column(String, unique=True, nullable=False)
    muscle_group       = Column(String)
    equipment_required = Column(String)
    difficulty         = Column(String)
    video_cue          = Column(Text)


class WorkoutSession(Base):
    __tablename__ = "workout_sessions"

    id         = Column(String, primary_key=True, default=new_uuid)
    user_id    = Column(String, ForeignKey("users.id"), nullable=False)
    date       = Column(Date,     nullable=False)
    split_type = Column(String)
    status     = Column(String, default="planned")   # planned | completed | skipped
    notes      = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User",       back_populates="sessions")
    sets = relationship("WorkoutSet", back_populates="session", cascade="all, delete-orphan")


class WorkoutSet(Base):
    __tablename__ = "workout_sets"

    id             = Column(String, primary_key=True, default=new_uuid)
    session_id     = Column(String, ForeignKey("workout_sessions.id"), nullable=False)
    exercise_id    = Column(String, ForeignKey("exercises.id"), nullable=True)
    exercise_name  = Column(String, nullable=False)
    set_number     = Column(Integer)
    reps_target    = Column(Integer)
    reps_completed = Column(Integer)
    weight_kg      = Column(Float)
    rpe            = Column(Integer)

    session  = relationship("WorkoutSession", back_populates="sets")
    exercise = relationship("Exercise")


class ProgressSnapshot(Base):
    __tablename__ = "progress_snapshots"

    id                 = Column(String, primary_key=True, default=new_uuid)
    user_id            = Column(String, ForeignKey("users.id"), nullable=False)
    week_start         = Column(Date)
    body_weight_kg     = Column(Float)
    strength_index     = Column(Float)
    total_volume_kg    = Column(Float)
    sessions_completed = Column(Integer)
    sessions_planned   = Column(Integer)
    insights           = Column(Text)
    created_at         = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="snapshots")


class DietPlan(Base):
    __tablename__ = "diet_plans"

    id               = Column(String, primary_key=True, default=new_uuid)
    user_id          = Column(String, ForeignKey("users.id"), nullable=False)
    calories_target  = Column(Integer)
    protein_target_g = Column(Integer)
    carbs_target_g   = Column(Integer)
    fats_target_g    = Column(Integer)
    meals            = Column(JSON)
    vegetarian       = Column(Boolean, default=False)
    generated_at     = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="diet_plans")
