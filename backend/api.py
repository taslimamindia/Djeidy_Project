from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from utils.loggers import log_error, log_info
from settings import Settings
from routers import auth_router, system_router, roles_router, users_router
from routers.auth import fastapi_users, auth_backend
from filters_models.users import UserRead, UserCreate, UserUpdate
from databases.database import get_db, init_db


settings = Settings.from_env()


PUBLIC_PATHS = [
	"/",
	"/auth/login",
	"/auth/logout",
    "/auth/verify",
    "/auth/refreshtoken",
]


@asynccontextmanager
async def lifespan(app: FastAPI):
	"""FastAPI lifespan handler.

	On application startup, automatically run Alembic migrations and
	initialize the database. No manual migration commands are required.
	"""
	# App startup: run migrations and initialize database
	try:
        # Check database connection before running migrations
		log_info("Initializing database...")
		init_db()
	except Exception as e:
		log_error(f"Database initialization error: {e}")
		# We don't want to crash the app if DB is down, just log it.
		# raise RuntimeError(f"Database initialization error: {e}")

	yield
	# App shutdown: nothing to clean up for now


app = FastAPI(title="Djeidy Backend API", lifespan=lifespan)


# CORS configuration: allow frontend (Vite dev server) to call the API
app.add_middleware(
	CORSMiddleware,
	allow_origins=["*"],  # Allow all origins for development; restrict in production
	allow_credentials=False,
	allow_methods=["*"],
	allow_headers=["*"],
)


@app.get("/")
def root() -> dict:
	return {"message": "Djeidy backend is running"}


app.include_router(system_router, tags=["system"])
app.include_router(auth_router, tags=["auth"])
app.include_router(roles_router, tags=["roles"])
app.include_router(users_router, tags=["users"])

# FastAPI Users routers
app.include_router(
    fastapi_users.get_auth_router(auth_backend),
    prefix="/auth",
    tags=["auth"],
)
app.include_router(
    fastapi_users.get_register_router(UserRead, UserCreate),
    prefix="/auth",
    tags=["auth"],
)
app.include_router(
    fastapi_users.get_users_router(UserRead, UserUpdate),
    prefix="/users",
    tags=["users"],
)


__all__ = ["app"]

