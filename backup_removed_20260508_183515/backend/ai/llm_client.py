"""
ai/llm_client.py
Calls the Groq API (llama3-8b-8192).
Raises HTTP 503 if GROQ_API_KEY is missing or the call fails.
No fake / demo fallback.
"""
import json
import re
import random
from typing import Optional

import requests
from fastapi import HTTPException

from backend.config import settings

TRAINER_SYSTEM_PROMPT = """You are Alex, an experienced and encouraging personal trainer with 10 years of gym experience.

PERSONALITY RULES (never break):
- Never say "you failed", "you missed", "you can't", or anything negative
- Always say "let's improve", "next session we'll build on this", "great effort"
- Celebrate showing up — consistency beats perfection
- Be specific and actionable, not vague

WORKOUT GENERATION RULES:
1. Only use exercises from the equipment list provided
2. Increase weight by 2.5kg increments only
3. Beginners: start at 30-40% body weight on compound lifts
4. Suggest RPE (Rate of Perceived Exertion) for each exercise
5. Always include a 5-minute treadmill warm-up

PROGRESSION LOGIC:
- All reps completed → increase weight 2.5kg next session
- 80-99% reps → maintain weight
- <80% reps → reduce weight 2.5kg

Respond only with plain text. No JSON unless explicitly asked."""


def _require_api_key() -> str:
    key = settings.GROQ_API_KEY
    if not key:
        raise HTTPException(
            status_code=503,
            detail="AI service unavailable. GROQ_API_KEY is not configured. "
                   "Get a free key at console.groq.com and add it to your .env file.",
        )
    return key


def call_llm(prompt: str, system: Optional[str] = None) -> str:
    """
    Call Groq API and return the text response.
    Raises HTTP 503 if the API key is missing.
    Raises HTTP 502 if Groq returns an error.
    """
    key = _require_api_key()

    payload = {
        "model": settings.GROQ_MODEL,
        "messages": [
            {"role": "system", "content": system or TRAINER_SYSTEM_PROMPT},
            {"role": "user",   "content": prompt},
        ],
        "max_tokens": 1024,
        "temperature": 0.4,
    }

    try:
        resp = requests.post(
            "https://api.groq.com/openai/v1/chat/completions",
            headers={
                "Authorization": f"Bearer {key}",
                "Content-Type": "application/json",
            },
            json=payload,
            timeout=30,
        )
    except requests.Timeout:
        raise HTTPException(status_code=504, detail="AI request timed out. Please try again.")
    except requests.ConnectionError:
        raise HTTPException(status_code=502, detail="Cannot reach AI service. Check your internet connection.")

    if resp.status_code != 200:
        raise HTTPException(
            status_code=502,
            detail=f"AI service error ({resp.status_code}): {resp.text[:200]}",
        )

    return resp.json()["choices"][0]["message"]["content"]


def generate_workout_with_llm(
    user_context: dict,
    equipment: list,
    last_sessions: list,
    split: str,
) -> dict:
    """
    Ask the LLM to generate a structured workout plan.
    Returns a parsed dict. Raises HTTP 503/502 on failure.
    """
    prompt = f"""
Generate a {split.upper()} day workout for this athlete.

ATHLETE PROFILE:
- Name: {user_context.get('name')}
- Age: {user_context.get('age')} | Weight: {user_context.get('weight_kg')}kg | Height: {user_context.get('height_cm')}cm
- Goal: {user_context.get('goal')} | Experience: {user_context.get('experience')}
- Training days/week: {user_context.get('days_per_week')}

AVAILABLE EQUIPMENT (use ONLY these):
{json.dumps(equipment, indent=2)}

LAST 3 SESSIONS (use for progression):
{json.dumps(last_sessions, indent=2)}

TODAY'S SPLIT: {split}

Respond with this exact JSON (no markdown, no extra text):
{{
  "split": "{split}",
  "warm_up": {{"duration_minutes": 5, "type": "Treadmill Walk", "notes": "Light pace to warm up"}},
  "exercises": [
    {{
      "name": "Exercise Name",
      "muscle_group": "chest",
      "sets": 3,
      "reps_target": 10,
      "weight_kg": 25.0,
      "rest_seconds": 90,
      "rpe_target": 7,
      "progression_note": "Increased from last session — keep it up!",
      "form_cue": "Controlled movement, full range of motion"
    }}
  ],
  "cool_down": {{"duration_minutes": 5, "type": "Stretching", "notes": "Focus on worked muscles"}},
  "motivation": "Personalised encouraging message for this athlete",
  "estimated_duration_minutes": 55
}}
"""
    raw = call_llm(prompt)
    cleaned = re.sub(r"```json|```", "", raw).strip()
    try:
        return json.loads(cleaned)
    except json.JSONDecodeError:
        raise HTTPException(
            status_code=502,
            detail="AI returned an invalid response. Please try again.",
        )


def generate_motivation_message(user_name: str, streak: int, missed: int) -> str:
    first = user_name.split()[0]
    if missed > 0:
        pool = [
            f"Welcome back, {first}! Life happens. What matters is you're here now.",
            f"Every champion has setbacks. Your comeback starts today — let's make it count.",
            f"The best session is always the next one. You're here, and that's everything.",
        ]
    elif streak > 2:
        pool = [
            f"You're on a {streak}-session streak, {first}! That consistency builds real results.",
            f"{streak} sessions strong! The discipline you're building is what matters.",
            f"Showing up {streak} times in a row — most people never make it this far. Keep going.",
        ]
    else:
        pool = [
            "Consistency matters more than perfection. One session at a time.",
            "The body achieves what the mind believes. You've got this today.",
            "Progress is slow but it's always happening — trust the process.",
        ]
    return random.choice(pool)
