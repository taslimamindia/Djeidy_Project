from __future__ import annotations

from typing import AsyncGenerator
from urllib.parse import quote_plus

from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker
from sqlalchemy.orm import declarative_base

from settings import Settings
from utils.loggers import log_error


settings = Settings.from_env()


def _get_database_url(async_mode: bool = True) -> str:
    """Build the SQLAlchemy URL for the MySQL database."""

    if (
        settings.DATABASE_NAME is None
        or settings.DATABASE_HOST is None
        or settings.DATABASE_PORT is None
        or settings.DATABASE_USERNAME is None
        or settings.DATABASE_PASSWORD is None
    ):
        raise RuntimeError(
            "Database configuration is incomplete. Please set all of the following environment variables: "
        )

    driver = "mysql+aiomysql" if async_mode else "mysql+pymysql"
    return f"{driver}://{quote_plus(settings.DATABASE_USERNAME)}:{quote_plus(settings.DATABASE_PASSWORD)}@{settings.DATABASE_HOST}:{settings.DATABASE_PORT}/{settings.DATABASE_NAME}"


DATABASE_URL = _get_database_url(async_mode=True)
SYNC_DATABASE_URL = _get_database_url(async_mode=False)

engine = create_async_engine(DATABASE_URL, future=True, pool_pre_ping=True)
AsyncSessionLocal = async_sessionmaker(
    expire_on_commit=False, class_=AsyncSession, bind=engine
)


# Declarative base for ORM models to inherit from
Base = declarative_base()


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """FastAPI dependency that yields an async database session."""

    async with AsyncSessionLocal() as session:
        yield session


def init_db() -> None:
    """Initialize the database using Alembic migrations.
    
    This function:
    1. Automatically detects changes in your SQLAlchemy models
    2. Generates migrations if needed
    3. Applies all pending migrations
    4. Creates the admin user if configured
    """
    from sqlalchemy import create_engine
    from sqlalchemy.orm import Session
    from models.users import User

    sync_engine = create_engine(SYNC_DATABASE_URL)

    # Run Alembic migrations (autogenerate + upgrade) before any data work
    try:
        # Import here to avoid circular imports during app startup
        from utils import auto_migrate  # type: ignore

        auto_migrate()
    except Exception as exc:  # pragma: no cover - defensive
        # Migration failures should be logged but must not block startup
        log_error(f"Database migration error: {exc}")
    
    # If admin credentials are not configured, nothing else to do
    if not (settings.ADMIN_USERNAME and settings.ADMIN_PASSWORD):
        return

    from utils.security import get_password_hash

    db: Session | None = None
    try:
        db = Session(sync_engine)

        admin = (
            db.query(User)
            .filter(User.username == settings.ADMIN_USERNAME)
            .first()
        )
        if admin is not None:
            return

        hashed = get_password_hash(settings.ADMIN_PASSWORD)
        admin = User(
            username=settings.ADMIN_USERNAME,
            email=settings.ADMIN_EMAIL,
            hashed_password=hashed,
            firstname=settings.ADMIN_FIRSTNAME.capitalize(),
            lastname=settings.ADMIN_LASTNAME.capitalize(),
            is_active=True,
            is_superuser=True,
            is_verified=True,
        )
        db.add(admin)
        db.commit()
    except Exception as e:
        # Do not break app startup; just log the problem
        log_error(f"Failed to ensure admin user exists: {e}")
    finally:
        if db is not None:
            db.close()