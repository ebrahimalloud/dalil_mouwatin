# ─────────────────────────────────────────────────────────────
#  routes/services.py
#  REST endpoints for the services catalogue.
#
#  Public endpoints (no login needed):
#    GET  /api/services                — list with filters + pagination
#    GET  /api/services/{id}           — single service detail
#    GET  /api/services/categories/all — list all categories
#
#  Admin-only endpoints (JWT + admin role required):
#    POST   /api/services              — create a new service
#    PUT    /api/services/{id}         — update an existing service
#    DELETE /api/services/{id}         — soft-delete (sets active=FALSE)
# ─────────────────────────────────────────────────────────────

import json
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from typing import Optional, List
from app.database.mysql import get_db
from app.middleware.auth import require_admin

# Register this router under the /api/services prefix
router = APIRouter(prefix="/api/services", tags=["services"])


# ── Request / Response schema ────────────────────────────────
class ServiceCreate(BaseModel):
    """
    Pydantic model — validates the JSON body when creating or updating a service.
    All fields except title_fr are optional so admins can fill them gradually.
    """
    category_id: Optional[int] = None

    icon: Optional[str] = "📋"

    # French content (required for title, optional for rest)
    title_fr:               str
    description_fr:         Optional[str] = ""
    steps_fr:               Optional[List[str]] = []
    required_documents_fr:  Optional[List[str]] = []

    # Arabic content
    title_ar:               Optional[str] = ""
    description_ar:         Optional[str] = ""
    steps_ar:               Optional[List[str]] = []
    required_documents_ar:  Optional[List[str]] = []

    # English content
    title_en:               Optional[str] = ""
    description_en:         Optional[str] = ""
    steps_en:               Optional[List[str]] = []
    required_documents_en:  Optional[List[str]] = []

    # Tamazight / Amazigh content
    title_ber:              Optional[str] = ""
    description_ber:        Optional[str] = ""
    steps_ber:              Optional[List[str]] = []
    required_documents_ber: Optional[List[str]] = []

    # Shared metadata (language-neutral)
    processing_time:    Optional[str] = ""
    fee:                Optional[str] = ""
    difficulty:         Optional[str] = "medium"
    legal_reference:    Optional[str] = ""
    tags:               Optional[List[str]] = []


# ── Helper: deserialise JSON columns ────────────────────────
def row_to_service(row: dict) -> dict:
    """
    MySQL stores JSON columns as raw strings.
    This function parses them back into Python lists before returning to the client.
    """
    json_fields = [
        "steps_fr", "steps_ar", "steps_en", "steps_ber",
        "required_documents_fr", "required_documents_ar",
        "required_documents_en", "required_documents_ber",
        "tags",
    ]
    for field in json_fields:
        if isinstance(row.get(field), str):     # if it's still a raw JSON string
            try:
                row[field] = json.loads(row[field])   # parse it into a Python list
            except Exception:
                row[field] = []               # if parsing fails, return empty list
    return row


# ── GET /api/services ─────────────────────────────────────────
@router.get("")
def list_services(
    q:           Optional[str] = Query(None),   # free-text search
    category_id: Optional[int] = Query(None),   # filter by category
    difficulty:  Optional[str] = Query(None),   # filter by difficulty level
    page:        int            = Query(1, ge=1),
    limit:       int            = Query(12, ge=1, le=50),
    db=Depends(get_db),
):
    """
    Returns a paginated list of active services.
    Supports optional filters: keyword search, category, difficulty.
    """
    cursor = db.cursor(dictionary=True)   # dictionary=True → rows as dicts not tuples

    # Build WHERE clause dynamically based on which filters are provided
    where = ["s.active = TRUE"]   # always exclude soft-deleted services
    params = []

    if q:
        # Search across French title, Arabic title, description and tags
        where.append("(s.title_fr LIKE %s OR s.title_ar LIKE %s OR s.description_fr LIKE %s OR s.tags LIKE %s)")
        like = f"%{q}%"            # wrap query in % for LIKE wildcard
        params += [like, like, like, like]

    if category_id:
        where.append("s.category_id = %s")
        params.append(category_id)

    if difficulty:
        where.append("s.difficulty = %s")
        params.append(difficulty)

    where_clause = "WHERE " + " AND ".join(where)   # join conditions with AND

    # First query: count total matching rows (needed for frontend pagination)
    cursor.execute(f"SELECT COUNT(*) as total FROM services s {where_clause}", params)
    total = cursor.fetchone()["total"]

    # Second query: fetch the actual page of results
    offset = (page - 1) * limit   # skip rows from previous pages
    cursor.execute(
        f"""SELECT s.*, c.name_fr as category_name, c.name_ar as category_name_ar
            FROM services s
            LEFT JOIN categories c ON s.category_id = c.id
            {where_clause}
            ORDER BY s.created_at DESC
            LIMIT %s OFFSET %s""",
        params + [limit, offset],
    )
    services = [row_to_service(r) for r in cursor.fetchall()]
    cursor.close()

    return {"data": services, "total": total, "page": page, "limit": limit}


# ── GET /api/services/{id} ────────────────────────────────────
@router.get("/{id}")
def get_service(id: int, db=Depends(get_db)):
    """Return full detail for a single service including all language variants."""
    cursor = db.cursor(dictionary=True)
    cursor.execute(
        """SELECT s.*, c.name_fr as category_name, c.name_ar as category_name_ar
           FROM services s
           LEFT JOIN categories c ON s.category_id = c.id
           WHERE s.id = %s AND s.active = TRUE""",
        (id,),
    )
    service = cursor.fetchone()
    cursor.close()

    if not service:
        raise HTTPException(status_code=404, detail="Service not found")

    return row_to_service(service)


# ── POST /api/services  (admin only) ─────────────────────────
@router.post("", status_code=201)
def create_service(body: ServiceCreate, db=Depends(get_db), _=Depends(require_admin)):
    """Create a new service. All language fields can be filled in."""
    cursor = db.cursor()

    def j(lst):
        """Convert Python list to JSON string for MySQL storage."""
        return json.dumps(lst or [], ensure_ascii=False)

    cursor.execute("""
        INSERT INTO services (
            category_id, icon,
            title_fr, title_ar, title_en, title_ber,
            description_fr, description_ar, description_en, description_ber,
            steps_fr, steps_ar, steps_en, steps_ber,
            required_documents_fr, required_documents_ar,
            required_documents_en, required_documents_ber,
            processing_time, fee, difficulty, legal_reference, tags
        ) VALUES (
            %s,%s, %s,%s,%s,%s, %s,%s,%s,%s,
            %s,%s,%s,%s, %s,%s,%s,%s,
            %s,%s,%s,%s,%s
        )
    """, (
        body.category_id, body.icon,
        body.title_fr, body.title_ar, body.title_en, body.title_ber,
        body.description_fr, body.description_ar, body.description_en, body.description_ber,
        j(body.steps_fr), j(body.steps_ar), j(body.steps_en), j(body.steps_ber),
        j(body.required_documents_fr), j(body.required_documents_ar),
        j(body.required_documents_en), j(body.required_documents_ber),
        body.processing_time, body.fee, body.difficulty,
        body.legal_reference, j(body.tags),
    ))
    db.commit()
    new_id = cursor.lastrowid   # MySQL returns the auto-incremented ID
    cursor.close()
    return {"id": new_id, "message": "Service created"}


# ── PUT /api/services/{id}  (admin only) ─────────────────────
@router.put("/{id}")
def update_service(id: int, body: ServiceCreate, db=Depends(get_db), _=Depends(require_admin)):
    """Update every field of an existing service."""
    cursor = db.cursor()

    def j(lst):
        return json.dumps(lst or [], ensure_ascii=False)

    cursor.execute("""
        UPDATE services SET
            category_id=%s, icon=%s,
            title_fr=%s, title_ar=%s, title_en=%s, title_ber=%s,
            description_fr=%s, description_ar=%s, description_en=%s, description_ber=%s,
            steps_fr=%s, steps_ar=%s, steps_en=%s, steps_ber=%s,
            required_documents_fr=%s, required_documents_ar=%s,
            required_documents_en=%s, required_documents_ber=%s,
            processing_time=%s, fee=%s, difficulty=%s, legal_reference=%s, tags=%s
        WHERE id=%s
    """, (
        body.category_id, body.icon,
        body.title_fr, body.title_ar, body.title_en, body.title_ber,
        body.description_fr, body.description_ar, body.description_en, body.description_ber,
        j(body.steps_fr), j(body.steps_ar), j(body.steps_en), j(body.steps_ber),
        j(body.required_documents_fr), j(body.required_documents_ar),
        j(body.required_documents_en), j(body.required_documents_ber),
        body.processing_time, body.fee, body.difficulty,
        body.legal_reference, j(body.tags),
        id,
    ))
    db.commit()
    cursor.close()
    return {"message": "Service updated"}


# ── DELETE /api/services/{id}  (admin only) ──────────────────
@router.delete("/{id}")
def delete_service(id: int, db=Depends(get_db), _=Depends(require_admin)):
    """
    Soft-delete: sets active=FALSE instead of removing the row.
    This preserves the data for audit/recovery purposes.
    """
    cursor = db.cursor()
    cursor.execute("UPDATE services SET active = FALSE WHERE id = %s", (id,))
    db.commit()
    cursor.close()
    return {"message": "Service deleted"}


# ── GET /api/services/categories/all ─────────────────────────
@router.get("/categories/all")
def list_categories(db=Depends(get_db)):
    """Return all categories with names in all four languages."""
    cursor = db.cursor(dictionary=True)
    cursor.execute("SELECT * FROM categories ORDER BY name_fr")
    cats = cursor.fetchall()
    cursor.close()
    return cats
