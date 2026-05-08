import os
from dotenv import load_dotenv

load_dotenv()

class Settings:
    DATABASE_URL: str          = os.getenv("DATABASE_URL", "postgresql+psycopg2://postgres:password@localhost:5432/postgres")
    SUPABASE_URL: str          = os.getenv("SUPABASE_URL", "")
    SUPABASE_KEY: str          = os.getenv("SUPABASE_KEY", "")
    GROQ_API_KEY: str          = os.getenv("GROQ_API_KEY", "")
    GROQ_MODEL: str            = "llama3-8b-8192"
    SECRET_KEY: str            = os.getenv("SECRET_KEY", "CHANGE_ME_IN_PRODUCTION_USE_64_RANDOM_CHARS")
    ALGORITHM: str             = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "10080"))  # 7 days
    WEIGHT_INCREMENT_KG: float = 2.5
    WEIGHT_DECREMENT_KG: float = 2.5
    REP_SUCCESS_THRESHOLD: float  = 1.0
    REP_STRUGGLE_THRESHOLD: float = 0.8

settings = Settings()
