# ─────────────────────────────────────────────────────────────
#  middleware/auth.py  —  Authentication helpers
#
#  This module handles everything related to:
#  • Hashing and verifying passwords (bcrypt)
#  • Creating and decoding JWT tokens
#  • FastAPI dependencies that protect routes
#
#  How JWT works in this app:
#  1. User logs in → server creates a token with their ID + role
#  2. Client stores the token in localStorage
#  3. Client sends the token in every request: "Authorization: Bearer <token>"
#  4. Server verifies the token and reads the user's ID / role from it
# ─────────────────────────────────────────────────────────────

from datetime import datetime, timedelta
from typing import Optional
from jose import JWTError, jwt                     # JWT library
from passlib.context import CryptContext           # password hashing
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer  # reads "Bearer <token>" from header
from app.config import settings

# bcrypt context — used to hash passwords and verify them
# "deprecated=auto" automatically upgrades old hashes when users log in
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# OAuth2 scheme — tells FastAPI where to look for the token
# tokenUrl is the login endpoint path (shown in /docs)
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")


def hash_password(password: str) -> str:
    """
    Convert a plain-text password into a secure bcrypt hash.
    Example: "admin123"  →  "$2b$12$..."
    We NEVER store plain passwords in the database.
    """
    return pwd_context.hash(password)


def verify_password(plain: str, hashed: str) -> bool:
    """
    Check if a plain-text password matches a stored bcrypt hash.
    Returns True if they match, False otherwise.
    """
    return pwd_context.verify(plain, hashed)


def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    """
    Create a signed JWT token.
    The token contains the user's ID (sub), role, and pack.
    It expires after ACCESS_TOKEN_EXPIRE_MINUTES (default 24 hours).
    """
    to_encode = data.copy()                        # don't modify the original dict

    # Calculate expiry timestamp
    expire = datetime.utcnow() + (
        expires_delta or timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    )
    to_encode.update({"exp": expire})              # add expiry to the token payload

    # Sign and encode the token using our secret key
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def decode_token(token: str) -> dict:
    """
    Verify a JWT token's signature and decode its payload.
    Raises HTTP 401 if the token is invalid or expired.
    """
    try:
        return jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
        )


async def get_current_user(token: str = Depends(oauth2_scheme)):
    """
    FastAPI dependency: extracts and validates the JWT from the request header.
    Returns a dict with the user's id, role and pack.
    Usage in a route:  current_user = Depends(get_current_user)
    """
    payload = decode_token(token)              # will raise 401 if invalid

    user_id = payload.get("sub")               # "sub" (subject) = user ID in JWT standard
    if not user_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")

    return {
        "id":   int(user_id),
        "role": payload.get("role"),           # "admin" or "user"
        "pack": payload.get("pack"),           # "free", "medium" or "premium"
    }


async def require_admin(current_user: dict = Depends(get_current_user)):
    """
    FastAPI dependency: same as get_current_user but additionally checks
    that the user has the 'admin' role.
    Raises HTTP 403 if the user is not an admin.
    Usage:  _admin = Depends(require_admin)
    """
    if current_user.get("role") != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required",
        )
    return current_user
