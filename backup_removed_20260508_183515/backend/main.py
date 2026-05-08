import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from backend.database.models import Base, engine
from backend.routes import users, workouts, progress, diet, ai_chat, equipment
from backend.routes.vision import router as vision_router
from backend.services.reminder_service import start_scheduler

app = FastAPI(
    title="AI Gym Trainer API",
    version="3.0.0",
    description="Real AI personal trainer — no demo data, no fake responses.",
)

# ── CORS: allow all origins so the HTML frontend can call the API ──
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Create all DB tables on startup ──
Base.metadata.create_all(bind=engine)

# ── Serve exercise reference videos if folder exists ──
if os.path.isdir("exercise_videos"):
    app.mount(
        "/exercise_videos",
        StaticFiles(directory="exercise_videos"),
        name="exercise_videos",
    )

# ── Routes ────────────────────────────────────────────────────────
app.include_router(users.router,    prefix="/api/v1/users",    tags=["Auth & Users"])
app.include_router(workouts.router, prefix="/api/v1/workouts", tags=["Workouts"])
app.include_router(progress.router, prefix="/api/v1/progress", tags=["Progress"])
app.include_router(diet.router,     prefix="/api/v1/diet",     tags=["Diet"])
app.include_router(ai_chat.router,  prefix="/api/v1/ai",       tags=["AI Chat"])
app.include_router(equipment.router,prefix="/api/v1/equipment",tags=["Equipment"])
app.include_router(vision_router,   prefix="/api/v1/vision",   tags=["Vision & Library"])


@app.on_event("startup")
async def startup_event():
    from backend.database.seed_data import seed_database
    seed_database()
    start_scheduler()


@app.get("/")
def root():
    return {
        "status":  "AI Gym Trainer v3.0 is running",
        "docs":    "/docs",
        "auth":    "POST /api/v1/users/register  |  POST /api/v1/users/login",
    }
