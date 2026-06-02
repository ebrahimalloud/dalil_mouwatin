from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional
from app.database.mysql import get_db
from app.middleware.auth import require_admin, hash_password

router = APIRouter(prefix="/api/users", tags=["users"])


class UserUpdate(BaseModel):
    name: Optional[str] = None
    pack: Optional[str] = None
    active: Optional[bool] = None
    role: Optional[str] = None


@router.get("")
def list_users(db=Depends(get_db), _=Depends(require_admin)):
    cursor = db.cursor(dictionary=True)
    cursor.execute(
        "SELECT id,name,email,role,pack,active,join_date,search_count FROM users ORDER BY join_date DESC"
    )
    users = cursor.fetchall()
    cursor.close()
    return users


@router.get("/{id}")
def get_user(id: int, db=Depends(get_db), _=Depends(require_admin)):
    cursor = db.cursor(dictionary=True)
    cursor.execute(
        "SELECT id,name,email,role,pack,active,join_date,search_count FROM users WHERE id=%s", (id,)
    )
    user = cursor.fetchone()
    cursor.close()
    if not user:
        raise HTTPException(status_code=404, detail="Utilisateur introuvable")
    return user


@router.put("/{id}")
def update_user(id: int, body: UserUpdate, db=Depends(get_db), _=Depends(require_admin)):
    cursor = db.cursor()
    updates, params = [], []
    if body.name is not None:
        updates.append("name=%s"); params.append(body.name)
    if body.pack is not None:
        if body.pack not in ("free", "medium", "premium"):
            raise HTTPException(status_code=400, detail="Pack invalide")
        updates.append("pack=%s"); params.append(body.pack)
    if body.active is not None:
        updates.append("active=%s"); params.append(body.active)
    if body.role is not None:
        updates.append("role=%s"); params.append(body.role)
    if not updates:
        raise HTTPException(status_code=400, detail="Aucune donnée à mettre à jour")
    params.append(id)
    cursor.execute(f"UPDATE users SET {', '.join(updates)} WHERE id=%s", params)
    db.commit()
    cursor.close()
    return {"message": "Utilisateur mis à jour"}


@router.delete("/{id}")
def delete_user(id: int, db=Depends(get_db), admin=Depends(require_admin)):
    if admin["id"] == id:
        raise HTTPException(status_code=400, detail="Impossible de supprimer votre propre compte")
    cursor = db.cursor()
    cursor.execute("DELETE FROM users WHERE id=%s", (id,))
    db.commit()
    cursor.close()
    return {"message": "Utilisateur supprimé"}
