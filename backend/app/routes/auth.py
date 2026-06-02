# ─────────────────────────────────────────────────────────────
#  routes/auth.py  —  Authentication endpoints
#
#  POST /api/auth/register  — create a new citizen account
#  POST /api/auth/login     — login and receive a JWT token
#  GET  /api/auth/me        — get the current logged-in user's profile
# ─────────────────────────────────────────────────────────────

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, EmailStr              # EmailStr validates email format
from app.database.mysql import get_db
from app.middleware.auth import (
    hash_password, verify_password,
    create_access_token, oauth2_scheme, decode_token,
)

# All routes in this file will start with /api/auth
router = APIRouter(prefix="/api/auth", tags=["auth"])


# ── Request body schemas ────────────────────────────────────
class RegisterRequest(BaseModel):
    """Data the client sends when registering a new account."""
    name:     str
    email:    EmailStr    # Pydantic validates the email format automatically
    password: str


class LoginRequest(BaseModel):
    """Data the client sends when logging in."""
    email:    EmailStr
    password: str


# ── POST /api/auth/register ──────────────────────────────────
@router.post("/register", status_code=201)
def register(body: RegisterRequest, db=Depends(get_db)):
    """
    Create a new user account.
    Steps:
    1. Check the email is not already used
    2. Hash the password
    3. Insert the new user into the database
    4. Return a JWT token so the user is immediately logged in
    """
    cursor = db.cursor(dictionary=True)

    # Check for duplicate email — MySQL enforces UNIQUE but we give a nicer message
    cursor.execute("SELECT id FROM users WHERE email = %s", (body.email,))
    if cursor.fetchone():
        raise HTTPException(status_code=400, detail="Email already in use")

    # Hash the plain-text password before storing
    hashed = hash_password(body.password)

    # Insert the new user (role defaults to 'user', pack defaults to 'free')
    cursor.execute(
        "INSERT INTO users (name, email, password_hash) VALUES (%s, %s, %s)",
        (body.name, body.email, hashed),
    )
    db.commit()                              # save the changes

    user_id = cursor.lastrowid               # MySQL returns the new row's ID
    cursor.close()

    # Create a JWT with the new user's ID, role and pack
    token = create_access_token({
        "sub": str(user_id),
        "role": "user",
        "pack": "free",
    })

    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {"id": user_id, "name": body.name, "email": body.email, "role": "user", "pack": "free"},
    }


# ── POST /api/auth/login ────────────────────────────────────
@router.post("/login")
def login(body: LoginRequest, db=Depends(get_db)):
    """
    Log in an existing user.
    Steps:
    1. Find the user by email
    2. Verify the password against the stored bcrypt hash
    3. Check the account is active (not disabled by admin)
    4. Return a JWT token
    """
    cursor = db.cursor(dictionary=True)

    # Look up user by email
    cursor.execute("SELECT * FROM users WHERE email = %s", (body.email,))
    user = cursor.fetchone()
    cursor.close()

    # Wrong email OR wrong password — same generic message to prevent user enumeration
    if not user or not verify_password(body.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Incorrect email or password")

    # Blocked by admin
    if not user["active"]:
        raise HTTPException(status_code=403, detail="Account disabled")

    # Create token with user's current role and pack
    token = create_access_token({
        "sub":  str(user["id"]),
        "role": user["role"],
        "pack": user["pack"],
    })

    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id":    user["id"],
            "name":  user["name"],
            "email": user["email"],
            "role":  user["role"],
            "pack":  user["pack"],
        },
    }


# ── GET /api/auth/me ─────────────────────────────────────────
@router.get("/me")
def get_me(
    db=Depends(get_db),
    token: str = Depends(oauth2_scheme),   # read Bearer token from the request header
):
    """
    Return the profile of the currently logged-in user.
    The token is decoded to get the user ID, then we fetch from DB.
    """
    payload = decode_token(token)          # raises 401 if token is invalid/expired
    user_id = payload.get("sub")

    cursor = db.cursor(dictionary=True)
    cursor.execute(
        "SELECT id, name, email, role, pack, join_date, active, search_count FROM users WHERE id = %s",
        (user_id,),
    )
    user = cursor.fetchone()
    cursor.close()

    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    return user
