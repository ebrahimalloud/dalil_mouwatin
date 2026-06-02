# ─────────────────────────────────────────────────────────────
#  routes/admin.py  —  Admin dashboard statistics endpoint
#
#  GET /api/admin/stats  (admin only)
#
#  Returns numbers and chart data for the admin dashboard:
#  total users, total services, total searches, estimated revenue,
#  subscription distribution, user growth over 30 days,
#  and services grouped by category.
# ─────────────────────────────────────────────────────────────

from fastapi import APIRouter, Depends
from app.database.mysql import get_db
from app.middleware.auth import require_admin

# All routes start with /api/admin
router = APIRouter(prefix="/api/admin", tags=["admin"])


@router.get("/stats")
def get_stats(db=Depends(get_db), _=Depends(require_admin)):
    """
    Collect all dashboard statistics in a single API call.
    The frontend displays these as stat cards and charts.
    """
    cursor = db.cursor(dictionary=True)

    # ── Stat 1: Total citizen users (exclude admins) ──────────
    cursor.execute("SELECT COUNT(*) as total FROM users WHERE role = 'user'")
    total_users = cursor.fetchone()["total"]

    # ── Stat 2: Total active services in the catalogue ────────
    cursor.execute("SELECT COUNT(*) as total FROM services WHERE active = TRUE")
    total_services = cursor.fetchone()["total"]

    # ── Stat 3: Sum of all users' search counts ───────────────
    cursor.execute("SELECT SUM(search_count) as total FROM users")
    row = cursor.fetchone()
    total_searches = row["total"] or 0   # SUM returns NULL if no rows; default to 0

    # ── Stat 4: Subscription distribution ────────────────────
    # How many users are on each pack (free / medium / premium)
    cursor.execute("""
        SELECT pack, COUNT(*) as count
        FROM users
        WHERE role = 'user'
        GROUP BY pack
    """)
    # Convert the rows into a simple dict: { "free": 10, "medium": 3, "premium": 1 }
    pack_dist = {r["pack"]: r["count"] for r in cursor.fetchall()}

    # ── Stat 5: User sign-up growth (last 30 days) ────────────
    # Gives us one data point per day — used for the line/area chart
    cursor.execute("""
        SELECT DATE(join_date) as date, COUNT(*) as count
        FROM users
        WHERE join_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
        GROUP BY DATE(join_date)
        ORDER BY date
    """)
    user_growth = cursor.fetchall()

    # ── Stat 6: Services per category ─────────────────────────
    # How many services exist in each category — used for the bar chart
    cursor.execute("""
        SELECT c.name_fr as category, COUNT(s.id) as count
        FROM categories c
        LEFT JOIN services s ON c.id = s.category_id AND s.active = TRUE
        GROUP BY c.id
        ORDER BY count DESC
    """)
    services_by_category = cursor.fetchall()

    # ── Stat 7: Estimated monthly revenue ────────────────────
    # Simple calculation: medium subscribers × 49 MAD + premium × 99 MAD
    revenue = (
        pack_dist.get("medium", 0)  * 49 +
        pack_dist.get("premium", 0) * 99
    )

    cursor.close()

    return {
        "total_users":           total_users,
        "total_services":        total_services,
        "total_searches":        total_searches,
        "revenue":               revenue,
        "pack_distribution":     pack_dist,
        # Convert date objects to ISO strings for JSON serialisation
        "user_growth":           [{"date": str(r["date"]), "count": r["count"]} for r in user_growth],
        "services_by_category":  services_by_category,
    }
