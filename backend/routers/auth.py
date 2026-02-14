from __future__ import annotations

import logging
from typing import Any, Dict, Optional

from fastapi import Depends, Request, APIRouter, HTTPException, status
from fastapi_users import BaseUserManager, FastAPIUsers, IntegerIDMixin, exceptions

# Setup logging
logger = logging.getLogger("uvicorn.error")
from fastapi_users.authentication import (
    AuthenticationBackend,
    JWTStrategy,
)
from fastapi_users.authentication.transport.bearer import BearerTransport
from fastapi_users.db import SQLAlchemyUserDatabase
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from pydantic import BaseModel

from databases.database import get_db
from models.users import User, Role
from filters_models.users import UserRead, UserCreate, UserUpdate
from settings import Settings


settings = Settings.from_env()

# 1. Transport & Strategy
bearer_transport = BearerTransport(tokenUrl="auth/login")

def get_jwt_strategy() -> JWTStrategy:
    return JWTStrategy(
        secret=settings.SECRET_KEY, 
        lifetime_seconds=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60
    )

auth_backend = AuthenticationBackend(
    name="jwt",
    transport=bearer_transport,
    get_strategy=get_jwt_strategy,
)

# 2. Database adapter
async def get_user_db(session: AsyncSession = Depends(get_db)):
    yield SQLAlchemyUserDatabase(session, User)

# 3. User Manager
class UserManager(IntegerIDMixin, BaseUserManager[User, int]):
    reset_password_token_secret = settings.SECRET_KEY
    verification_token_secret = settings.SECRET_KEY

    async def get_by_email(self, email: str) -> User:
        """Search for a user by email OR username.
        
        This allows the frontend login to accept either email or username in the 
        identifier field.
        """
        statement = select(User).where(
            or_(
                User.email == email,
                User.username == email
            )
        )
        result = await self.user_db.session.execute(statement)
        user = result.unique().scalar_one_or_none()
        
        if user is None:
            raise exceptions.UserNotExists()
        return user

    async def on_after_register(self, user: User, request: Optional[Request] = None):
        """Assign roles after registration if provided in the request body."""
        logger.info(f"User {user.id} has registered.")
        if request is None:
            return

        try:
            payload = await request.json()
            # Handle both 'role_ids' and 'roles'
            new_role_ids = payload.get("role_ids")
            if new_role_ids is None:
                new_role_ids = payload.get("roles")

            if new_role_ids:
                logger.info(f"Assigning initial roles {new_role_ids} to user {user.id}")
                session = self.user_db.session
                stmt = select(Role).where(Role.id.in_(new_role_ids))
                result = await session.execute(stmt)
                target_roles = result.scalars().all()
                user.roles = list(target_roles)
                
                session.add(user)
                await session.commit()
                await session.refresh(user)
        except Exception as e:
            logger.error(f"Failed to assign roles during registration for user {user.id}: {str(e)}")
            raise exceptions.UserCreateError(f"User created but failed to assign roles: {str(e)}")

    async def on_after_update(self, user: User, update_dict: Any, request: Optional[Request] = None):
        """Synchronize `user.roles` and handle first login password reset."""
        # Convert update_dict to a real dict if it's a Pydantic model
        data = update_dict
        if not isinstance(data, dict):
            try:
                data = data.dict(exclude_unset=True)
            except AttributeError:
                try:
                    data = dict(data)
                except (TypeError, ValueError):
                    data = {}

        session = self.user_db.session

        # 1. Handle roles
        new_role_ids = data.get("role_ids")

        if new_role_ids is not None:
            try:
                if not new_role_ids:
                    user.roles = []
                else:
                    stmt = select(Role).where(Role.id.in_(new_role_ids))
                    result = await session.execute(stmt)
                    target_roles = result.scalars().all()
                    user.roles = list(target_roles)
            except Exception as e:
                await session.rollback()
                logger.error(f"Failed to fetch roles for user {user.id}: {str(e)}")
                raise exceptions.UserUpdateError(f"Failed to update roles for user {user.id}: {str(e)}")
        
        # 2. Handle first login flag and optional password reset
        #
        # If "is_first_login" is provided in the update payload, keep the
        # database flag in sync so the frontend can reliably know whether a
        # first-login password change is required.
        if "is_first_login" in data:
            is_first_login_value = bool(data["is_first_login"])
            user.is_first_login = is_first_login_value

            # If an administrator explicitly (re)flags the account as
            # first login, reset the password to the default value so the
            # user can login with this temporary password before being
            # forced to change it.
            if is_first_login_value is True:
                user.hashed_password = self.password_helper.hash("0000")

        try:
            session.add(user)
            await session.commit()
            await session.refresh(user)
        except Exception as e:
            logger.error(f"Error committing updates for user {user.id}: {str(e)}")
            await session.rollback()

    async def create(self, user_create: UserCreate, safe: bool = False, request: Optional[Request] = None) -> User:
        """Override create to strip role_ids before database insertion."""
        user_dict = user_create.dict(exclude_unset=True)
        user_dict.pop("role_ids", None)
        user_dict.pop("roles", None)
        
        password = user_dict.pop("password")
        user_dict["hashed_password"] = self.password_helper.hash(password)
        
        created_user = await self.user_db.create(user_dict)
        await self.on_after_register(created_user, request)
        return created_user

    async def update(self, user_update: UserUpdate, user: User, safe: bool = False, request: Optional[Request] = None) -> User:
        """Override update to strip role_ids before database update."""
        user_dict = user_update.dict(exclude_unset=True)
        
        # Save extra fields for on_after_update
        extra_data = {}
        if "role_ids" in user_dict:
            extra_data["role_ids"] = user_dict.pop("role_ids")
        if "roles" in user_dict:
            extra_data["roles"] = user_dict.pop("roles")
        if "is_first_login" in user_dict:
            extra_data["is_first_login"] = user_dict["is_first_login"]

        if "password" in user_dict:
            password = user_dict.pop("password")
            user_dict["hashed_password"] = self.password_helper.hash(password)

        updated_user = await self.user_db.update(user, user_dict)
        await self.on_after_update(updated_user, extra_data, request)
        return updated_user

async def get_user_manager(user_db=Depends(get_user_db)):
    yield UserManager(user_db)

# 4. FastAPI Users instance
fastapi_users = FastAPIUsers[User, int](
    get_user_manager,
    [auth_backend],
)

# Helpers
current_active_user = fastapi_users.current_user(active=True)

# We export a router for backward compatibility with api.py, 
# but it will be empty or we can add specific routes here if needed.
# However, it's better to include fastapi-users routers directly in api.py.
router = APIRouter(prefix="/auth", tags=["auth"])

# Re-defining get_current_user for api.py compatibility if needed
def get_current_user(user: User = Depends(current_active_user)) -> User:
    return user


@router.get("/verify", response_model=UserRead)
def verify_current_user(current_user: User = Depends(get_current_user)):
    """Simple endpoint to check if the current token is still valid."""
    return current_user


class FirstLoginResetRequest(BaseModel):
    """Payload for first-login password reset via username or email."""

    identifier: str
    new_password: str


class FirstLoginCheckRequest(BaseModel):
    """Payload for first-login status check via username or email."""

    identifier: str


@router.post("/first-login-check", status_code=200)
async def first_login_check(
    payload: FirstLoginCheckRequest,
    user_manager: UserManager = Depends(get_user_manager),
):
    """Check that a user exists and is still in first-login state.

    This is used by the frontend to validate the identifier before
    redirecting to the dedicated change-password page.
    """

    try:
        user = await user_manager.get_by_email(payload.identifier)
    except exceptions.UserNotExists:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Utilisateur introuvable pour cette première connexion.",
        )

    # Interdire l'utilisation pour un compte inactif.
    if not getattr(user, "is_active", False):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Ce compte est désactivé.",
        )

    # N'autoriser que les comptes marqués en première connexion.
    if not getattr(user, "is_first_login", False):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Ce compte n'est pas en première connexion.",
        )

    return {
        "detail": "Compte en première connexion, vous pouvez définir un nouveau mot de passe.",
    }


@router.post("/first-login-reset", status_code=200)
async def first_login_reset(
    payload: FirstLoginResetRequest,
    user_manager: UserManager = Depends(get_user_manager),
):
    """Allow a user in first-login state to define a new password.

    The user is identified by email or username (same field as login).
    This endpoint only works if the target user is still flagged as
    `is_first_login` to avoid resetting passwords of normal accounts.
    """

    try:
        user = await user_manager.get_by_email(payload.identifier)
    except exceptions.UserNotExists:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Utilisateur introuvable pour cette première connexion.",
        )

    # Interdire le changement de mot de passe pour un compte inactif.
    if not getattr(user, "is_active", False):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Ce compte est désactivé.",
        )

    # Only allow this flow for accounts explicitly marked as first login.
    if not getattr(user, "is_first_login", False):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Ce compte n'est pas en première connexion.",
        )

    session = user_manager.user_db.session
    user.hashed_password = user_manager.password_helper.hash(payload.new_password)
    user.is_first_login = False

    session.add(user)
    await session.commit()
    await session.refresh(user)

    return {"detail": "Mot de passe mis à jour pour la première connexion."}


