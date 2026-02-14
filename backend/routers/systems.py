from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from settings import Settings
from databases.database import get_db, DATABASE_URL, engine


router = APIRouter(prefix="/system", tags=["system"])


@router.get("/env")
def read_environment_settings() -> dict:
	"""Return key environment variables loaded by Settings.

	Useful endpoint to verify that environment variables are correctly loaded
	from `.env` / process environment.
	"""

	settings = Settings.from_env()
	return {
		"BACKEND_DATABASE_BACKEND": settings.BACKEND_DATABASE_BACKEND,
		"DATABASE_URL": DATABASE_URL,
	}


@router.get("/db-check")
def database_health_check(db: Session = Depends(get_db)) -> dict:
	"""Simple health-check endpoint to ensure the database is reachable.

	It will attempt to acquire a connection from the engine. If it fails,
	FastAPI will raise an error and you will see it in the response.
	"""

	# A lightweight check: just ask the engine for a connection.
	with engine.connect() as connection:  # noqa: F841
		pass

	return {"database": "ok", "url": DATABASE_URL}
