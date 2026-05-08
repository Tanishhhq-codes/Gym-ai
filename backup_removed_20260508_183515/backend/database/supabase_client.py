from supabase import create_client, Client
from backend.config import settings

def get_supabase() -> Client:
    if not settings.SUPABASE_URL or not settings.SUPABASE_KEY:
        raise ValueError("Supabase credentials not found in environment.")
    return create_client(settings.SUPABASE_URL, settings.SUPABASE_KEY)

supabase_client: Client = get_supabase() if settings.SUPABASE_URL and settings.SUPABASE_KEY else None
