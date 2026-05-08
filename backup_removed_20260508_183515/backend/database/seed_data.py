"""
seed_data.py
Seeds the default gym and equipment only.
No fake users — all users are created via real registration.
"""
import uuid
from backend.database.models import SessionLocal, Gym, GymEquipment, Exercise

DEFAULT_GYM_ID = "gym-fitzone-delhi-001"

GYM_EQUIPMENT = [
    {"machine_name": "Chest Press Machine",    "exercises_enabled": ["Machine Chest Press", "Incline Machine Press"]},
    {"machine_name": "Cable Machine",          "exercises_enabled": ["Cable Fly", "Tricep Pushdown", "Face Pull", "Cable Row", "Cable Curl", "Overhead Cable Tricep"]},
    {"machine_name": "Lat Pulldown Machine",   "exercises_enabled": ["Lat Pulldown", "Close-Grip Pulldown", "Straight-Arm Pulldown"]},
    {"machine_name": "Smith Machine",          "exercises_enabled": ["Smith Machine Squat", "Smith Machine Bench", "Smith Machine OHP", "Smith Romanian Deadlift"]},
    {"machine_name": "Leg Press Machine",      "exercises_enabled": ["Leg Press", "Calf Raises on Leg Press", "Narrow Stance Leg Press"]},
    {"machine_name": "Shoulder Press Machine", "exercises_enabled": ["Machine Shoulder Press", "Seated Rear Delt Fly"]},
    {"machine_name": "Dumbbells (up to 30kg)", "exercises_enabled": ["Dumbbell Curl", "Lateral Raise", "Dumbbell RDL", "Goblet Squat", "Dumbbell Bench Press", "Dumbbell Row", "Hammer Curl", "Dumbbell Lunge"]},
    {"machine_name": "Treadmill",              "exercises_enabled": ["Treadmill Walk", "Treadmill Run", "Incline Walk"]},
    {"machine_name": "Leg Curl Machine",       "exercises_enabled": ["Lying Leg Curl", "Seated Leg Curl"]},
    {"machine_name": "Leg Extension Machine",  "exercises_enabled": ["Leg Extension"]},
    {"machine_name": "Pec Deck Machine",       "exercises_enabled": ["Pec Deck Fly", "Rear Delt Pec Deck"]},
    {"machine_name": "Seated Row Machine",     "exercises_enabled": ["Seated Cable Row", "Chest-Supported Row"]},
]

EXERCISES = [
    ("Machine Chest Press", "chest",     "Chest Press Machine",    "beginner"),
    ("Lat Pulldown",        "back",      "Lat Pulldown Machine",   "beginner"),
    ("Cable Row",           "back",      "Cable Machine",          "beginner"),
    ("Dumbbell Row",        "back",      "Dumbbells (up to 30kg)", "beginner"),
    ("Machine Shoulder Press","shoulders","Shoulder Press Machine", "beginner"),
    ("Lateral Raise",       "shoulders", "Dumbbells (up to 30kg)", "beginner"),
    ("Face Pull",           "shoulders", "Cable Machine",          "intermediate"),
    ("Tricep Pushdown",     "arms",      "Cable Machine",          "beginner"),
    ("Dumbbell Curl",       "arms",      "Dumbbells (up to 30kg)", "beginner"),
    ("Hammer Curl",         "arms",      "Dumbbells (up to 30kg)", "beginner"),
    ("Leg Press",           "legs",      "Leg Press Machine",      "beginner"),
    ("Goblet Squat",        "legs",      "Dumbbells (up to 30kg)", "beginner"),
    ("Leg Extension",       "legs",      "Leg Extension Machine",  "beginner"),
    ("Lying Leg Curl",      "legs",      "Leg Curl Machine",       "beginner"),
    ("Calf Raises on Leg Press","legs",  "Leg Press Machine",      "beginner"),
    ("Dumbbell Bench Press","chest",     "Dumbbells (up to 30kg)", "beginner"),
    ("Smith Machine Squat", "legs",      "Smith Machine",          "intermediate"),
    ("Treadmill Walk",      "cardio",    "Treadmill",              "beginner"),
]


def seed_database():
    db = SessionLocal()
    try:
        # Only seed if gym doesn't exist yet
        existing = db.query(Gym).filter(Gym.id == DEFAULT_GYM_ID).first()
        if existing:
            return

        gym = Gym(id=DEFAULT_GYM_ID, name="FitZone Gym", location="Delhi, India")
        db.add(gym)

        for eq in GYM_EQUIPMENT:
            db.add(GymEquipment(
                id=str(uuid.uuid4()),
                gym_id=DEFAULT_GYM_ID,
                **eq
            ))

        for (name, muscle, equip, diff) in EXERCISES:
            existing_ex = db.query(Exercise).filter(Exercise.name == name).first()
            if not existing_ex:
                db.add(Exercise(
                    id=str(uuid.uuid4()),
                    name=name,
                    muscle_group=muscle,
                    equipment_required=equip,
                    difficulty=diff
                ))

        db.commit()
    except Exception as e:
        db.rollback()
        print(f"[Seed] Error: {e}")
    finally:
        db.close()
