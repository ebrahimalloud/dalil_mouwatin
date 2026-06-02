# ─────────────────────────────────────────────────────────────
#  main.py  —  Application entry point
#
#  This file creates the FastAPI app, adds middleware (CORS),
#  registers all route modules, and runs startup/shutdown tasks.
#
#  To start the server:
#    uvicorn main:app --reload --port 8000
# ─────────────────────────────────────────────────────────────

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware  # allows the React app to call this API
from contextlib import asynccontextmanager          # used to run code at startup/shutdown

from app.config import settings                    # reads .env variables
from app.database.mysql import init_db             # creates tables + seeds data
from app.database.mongodb import close_mongo       # closes MongoDB connection on shutdown
from app.routes import auth, services, users, admin, chatbot   # all route modules


# ── Startup / shutdown handler ───────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Code inside the 'try' block runs BEFORE the server starts accepting requests.
    Code after 'yield' runs AFTER the server stops.
    """
    try:
        init_db()                                  # create tables, run migrations, seed data
        print("✅ MySQL database initialised")
    except Exception as e:
        # Don't crash if DB is temporarily unavailable; warn and continue
        print(f"⚠️  MySQL not available at startup: {e}")
    yield                                          # server is running — handle requests
    await close_mongo()                            # clean up MongoDB connection on shutdown


# ── Create the FastAPI application ───────────────────────────
app = FastAPI(
    title="Dalil Al Mouwatin API",
    description="REST API for the Moroccan Administrative Services Guide",
    version="1.0.0",
    lifespan=lifespan,                             # attach the startup/shutdown handler
)


# ── CORS middleware ──────────────────────────────────────────
# CORS (Cross-Origin Resource Sharing) allows the React frontend
# (running on localhost:3000 or a different domain) to call this API.
# Without this the browser would block all requests.
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        settings.FRONTEND_URL,                      # production URL from .env
        "http://localhost:3000",                     # React dev server
        "http://localhost:5173",                     # Vite dev server
        "https://*.namecheaphosting.com",            # Namecheap preview domains
        "https://*.up.railway.app",                  # Railway preview domains
    ],
    allow_origin_regex=r"https://.*\.(com|ma|net|org|app)$",  # any production domain
    allow_credentials=True,         # allow JWT cookies / Authorization headers
    allow_methods=["*"],            # allow GET, POST, PUT, DELETE …
    allow_headers=["*"],            # allow Content-Type, Authorization …
)


# ── Register route modules ───────────────────────────────────
# Each router handles a group of related endpoints
app.include_router(auth.router)       # /api/auth/*      — login, register, me
app.include_router(services.router)   # /api/services/*  — service catalogue
app.include_router(users.router)      # /api/users/*     — user management (admin)
app.include_router(admin.router)      # /api/admin/*     — dashboard statistics
app.include_router(chatbot.router)    # /api/chatbot/*   — AI chat messages


# ── Root & health endpoints ──────────────────────────────────
@app.get("/")
def root():
    """Simple welcome message — confirms the API is running."""
    return {"message": "Dalil Al Mouwatin API v1.0", "docs": "/docs"}


@app.get("/health")
def health():
    """Health-check endpoint — load balancers / monitoring call this."""
    return {"status": "ok"}
