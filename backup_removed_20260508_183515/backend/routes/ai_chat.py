from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List, Optional

from backend.database.models import get_db, User, DietPlan
from backend.auth.jwt_handler import get_current_user
from backend.ai.llm_client import call_llm
from backend.services.workout_generator import get_todays_split, get_user_equipment, get_last_sessions

router = APIRouter()


class ChatMessage(BaseModel):
    role: str     # "user" | "assistant"
    content: str


class ChatRequest(BaseModel):
    message: str
    history: Optional[List[ChatMessage]] = []


def _build_system_prompt(user: User, equipment: list, last_sessions: list, diet) -> str:
    split = get_todays_split(user)
    return f"""You are Alex, an experienced and encouraging personal trainer AI built into the GymAI app.

CURRENT ATHLETE:
- Name: {user.name} | Age: {user.age} | Weight: {user.weight_kg}kg | Height: {user.height_cm}cm
- Goal: {user.goal} | Experience: {user.experience} | Training: {user.days_per_week} days/week
- Diet preference: {"Vegetarian" if user.vegetarian else "Non-vegetarian"}

TODAY'S SPLIT: {split}
RECENT SESSIONS: {last_sessions}

NUTRITION TARGETS:
- Calories: {diet.calories_target if diet else "~2200"} kcal/day
- Protein: {diet.protein_target_g if diet else "~130"}g/day

AVAILABLE GYM EQUIPMENT: {[e['machine'] for e in equipment]}

PERSONALITY RULES (never break):
1. Never say "you failed" or "you can't" — always reframe positively
2. Use "let's", "we", "next session we'll build on this"
3. Be specific and use their real data above — no generic answers
4. Recommend Indian foods for diet questions (dal, paneer, roti, soya, eggs, peanuts, milk)
5. Only suggest exercises available in their equipment list
6. Keep replies concise: 3-5 sentences unless listing exercises or meals
7. For injury/pain: recommend rest and seeing a physio — never prescribe medical treatment"""


@router.post("/chat")
def chat_with_trainer(
    request: ChatRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Send a message to Alex. Returns real LLM response."""
    equipment    = get_user_equipment(db, current_user)
    last_sessions = get_last_sessions(db, current_user.id, limit=2)
    diet = (
        db.query(DietPlan)
        .filter(DietPlan.user_id == current_user.id)
        .order_by(DietPlan.generated_at.desc())
        .first()
    )

    system = _build_system_prompt(current_user, equipment, last_sessions, diet)

    # Build conversation history string
    history_lines = "\n".join(
        f"{m.role.upper()}: {m.content}"
        for m in (request.history or [])[-8:]   # last 4 turns
    )
    full_prompt = f"{history_lines}\nUSER: {request.message}" if history_lines else request.message

    reply = call_llm(full_prompt, system=system)

    return {"reply": reply, "trainer": "Alex"}


@router.get("/motivation")
def get_motivation(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return a personalised motivation message based on streak/history."""
    from backend.database.models import WorkoutSession
    from backend.ai.llm_client import generate_motivation_message

    recent = (
        db.query(WorkoutSession)
        .filter(WorkoutSession.user_id == current_user.id)
        .order_by(WorkoutSession.date.desc())
        .limit(7)
        .all()
    )
    missed = sum(1 for s in recent if s.status == "skipped")
    streak = 0
    for s in recent:
        if s.status == "completed":
            streak += 1
        else:
            break

    return {
        "message": generate_motivation_message(current_user.name, streak, missed),
        "streak": streak,
        "missed": missed,
    }
