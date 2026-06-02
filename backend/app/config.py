# ─────────────────────────────────────────────────────────────
#  config.py  —  Application configuration
#
#  Reads environment variables from the .env file.
#  Every setting has a default value so the app starts even
#  without a .env file (useful in development).
#
#  Usage anywhere in the app:
#    from app.config import settings
#    print(settings.MYSQL_HOST)
# ─────────────────────────────────────────────────────────────

from pydantic_settings import BaseSettings   # reads and validates .env automatically


class Settings(BaseSettings):
    # ── JWT (JSON Web Token) — used to protect API endpoints ──
    SECRET_KEY: str = "dalil-mouwatin-secret-key-2024"  # change this in production!
    ALGORITHM:  str = "HS256"                           # signing algorithm
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440             # token lasts 24 hours (1440 min)

    # ── MySQL database ────────────────────────────────────────
    MYSQL_HOST:     str = "localhost"       # DB server address
    MYSQL_PORT:     int = 3306              # default MySQL port
    MYSQL_USER:     str = "root"            # DB username
    MYSQL_PASSWORD: str = ""               # DB password (empty = no password)
    MYSQL_DB:       str = "dalil_mouwatin" # database name

    # ── MongoDB database ──────────────────────────────────────
    # Used to store chatbot conversation logs (flexible JSON documents)
    MONGODB_URL: str = "mongodb://localhost:27017"
    MONGODB_DB:  str = "dalil_mouwatin_logs"

    # ── OpenAI (optional) ─────────────────────────────────────
    # If blank, the chatbot uses rule-based responses instead of GPT
    OPENAI_API_KEY: str = ""

    # ── Application ───────────────────────────────────────────
    FRONTEND_URL: str = "http://localhost:3000"  # used in CORS allowed origins

    class Config:
        env_file = ".env"   # tells Pydantic to read from a .env file if present


# Create a single shared instance — import this everywhere
settings = Settings()
