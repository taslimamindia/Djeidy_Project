from __future__ import annotations

from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from databases.database import get_db
from models.users import User, Role
from filters_models.users import UserRead, UserFilter
from routers.auth import fastapi_users

router = APIRouter(prefix="/users", tags=["users"])

# Only superusers can list all users
current_superuser = fastapi_users.current_user(active=True, superuser=True)

@router.get("/", response_model=List[UserRead])
async def get_users(
    db: AsyncSession = Depends(get_db),
    filters: UserFilter = Depends(),
    _user: User = Depends(current_superuser)
):
    """Retrieve all users from the database with optional filtering."""
    query = select(User)
    
    if filters.username:
        query = query.where(User.username.ilike(f"%{filters.username}%"))
    if filters.firstname:
        query = query.where(User.firstname.ilike(f"%{filters.firstname}%"))
    if filters.lastname:
        query = query.where(User.lastname.ilike(f"%{filters.lastname}%"))
    if filters.email:
        query = query.where(User.email.ilike(f"%{filters.email}%"))
    if filters.is_active is not None:
        query = query.where(User.is_active == filters.is_active)
    if filters.is_superuser is not None:
        query = query.where(User.is_superuser == filters.is_superuser)
    
    if filters.role_name:
        query = query.join(User.roles).where(Role.name == filters.role_name)

    result = await db.execute(query)
    return result.scalars().unique().all()
