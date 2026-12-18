
from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from backend.app.database import get_db
from backend.app.models.user import User
from backend.app.routers.auth import get_current_admin


router = APIRouter(
    prefix="/api/admin",
    tags=["Administration"],
)


# ==================================================
# ADMIN DASHBOARD OVERVIEW
# GET /api/admin/dashboard
# ==================================================

@router.get("/dashboard")
async def admin_dashboard(
    current_admin: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    total_users = await db.scalar(
        select(func.count(User.id))
    )

    active_users = await db.scalar(
        select(func.count(User.id)).where(
            User.is_active.is_(True)
        )
    )

    admin_users = await db.scalar(
        select(func.count(User.id)).where(
            User.role == "admin"
        )
    )

    return {
        "admin": {
            "id": current_admin.id,
            "full_name": current_admin.full_name,
            "email": current_admin.email,
            "role": current_admin.role,
        },
        "statistics": {
            "total_users": total_users or 0,
            "active_users": active_users or 0,
            "admin_users": admin_users or 0,
        },
    }


# ==================================================
# LIST REGISTERED USERS
# GET /api/admin/users
# ==================================================

@router.get("/users")
async def list_users(
    current_admin: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.scalars(
        select(User).order_by(User.created_at.desc())
    )

    users = result.all()

    return [
        {
            "id": user.id,
            "full_name": user.full_name,
            "email": user.email,
            "phone": user.phone,
            "role": user.role,
            "is_active": user.is_active,
            "created_at": user.created_at,
        }
        for user in users
    ]
