from __future__ import annotations

from dataclasses import dataclass
import os
from typing import Optional, Dict

from dotenv import load_dotenv


# Load .env from project root (if present)
load_dotenv()


@dataclass
class Settings:
    """Load environment variables for the backend.

    Currently supports:
    - `BACKEND_DATABASE`: database backend connection string or identifier

    Usage:
        settings = Settings.from_env()
        db = settings.BACKEND_DATABASE
    """

    DATABASE_NAME: Optional[str] = None
    DATABASE_HOST: Optional[str] = None
    DATABASE_PORT: Optional[int] = None
    DATABASE_USERNAME: Optional[str] = None
    DATABASE_PASSWORD: Optional[str] = None
    
    # Authentication / JWT settings
    SECRET_KEY: Optional[str] = None
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    ALGORITHM: Optional[str] = None

    # Optional admin user creation on startup (only used if both provided)
    ADMIN_USERNAME: Optional[str] = None
    ADMIN_PASSWORD: Optional[str] = None
    ADMIN_FIRSTNAME: Optional[str] = None
    ADMIN_LASTNAME: Optional[str] = None
    ADMIN_EMAIL: Optional[str] = None

    @classmethod
    def from_env(cls) -> "Settings":
        """Create a Settings instance using current environment variables.

        This will (re)load `.env` and then read values from the process environment,
        allowing overrides from the shell or CI environment.
        """
        load_dotenv()
        inst = cls()
        # populate additional fields from environment
        if inst.DATABASE_NAME is None:
            inst.DATABASE_NAME = os.getenv("BACKEND_DATABASE_NAME")
        if inst.DATABASE_HOST is None:
            inst.DATABASE_HOST = os.getenv("BACKEND_DATABASE_HOST")
        if inst.DATABASE_PORT is None:
            env_port = os.getenv("BACKEND_DATABASE_PORT")
            if env_port:
                try:
                    inst.DATABASE_PORT = int(env_port)
                except ValueError:
                    raise ValueError(f"Invalid BACKEND_DATABASE_PORT: {env_port!r} is not an integer")
        if inst.DATABASE_USERNAME is None:
            inst.DATABASE_USERNAME = os.getenv("BACKEND_DATABASE_USERNAME")
        if inst.DATABASE_PASSWORD is None:
            inst.DATABASE_PASSWORD = os.getenv("BACKEND_DATABASE_PASSWORD")

        if inst.SECRET_KEY is None:
            inst.SECRET_KEY = os.getenv("BACKEND_SECRET_KEY")

        env_expires = os.getenv("BACKEND_ACCESS_TOKEN_EXPIRE_MINUTES")
        if env_expires:
            try:
                inst.ACCESS_TOKEN_EXPIRE_MINUTES = int(env_expires)
            except Exception:
                pass

        alg = os.getenv("BACKEND_ALGORITHM")
        if alg:
            inst.ALGORITHM = alg

        inst.ADMIN_USERNAME = os.getenv("BACKEND_ADMIN_USERNAME")
        inst.ADMIN_PASSWORD = os.getenv("BACKEND_ADMIN_PASSWORD")
        inst.ADMIN_FIRSTNAME = os.getenv("BACKEND_ADMIN_FIRSTNAME")
        inst.ADMIN_LASTNAME = os.getenv("BACKEND_ADMIN_LASTNAME")
        inst.ADMIN_EMAIL = os.getenv("BACKEND_ADMIN_EMAIL")

        return inst

    def as_dict(self) -> Dict[str, Optional[str]]:
        return {
            "SECRET_KEY": self.SECRET_KEY,
            "ACCESS_TOKEN_EXPIRE_MINUTES": self.ACCESS_TOKEN_EXPIRE_MINUTES,
            "ALGORITHM": self.ALGORITHM,
            "ADMIN_USERNAME": self.ADMIN_USERNAME,
            "ADMIN_PASSWORD": self.ADMIN_PASSWORD,
            "ADMIN_FIRSTNAME": self.ADMIN_FIRSTNAME,
            "ADMIN_LASTNAME": self.ADMIN_LASTNAME,
            "ADMIN_EMAIL": self.ADMIN_EMAIL,
            "DATABASE_NAME": self.DATABASE_NAME,
            "DATABASE_HOST": self.DATABASE_HOST,
            "DATABASE_PORT": self.DATABASE_PORT,
            "DATABASE_USERNAME": self.DATABASE_USERNAME,
            "DATABASE_PASSWORD": self.DATABASE_PASSWORD,
        }


__all__ = ["Settings"]
