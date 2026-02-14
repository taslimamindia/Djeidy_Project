from __future__ import annotations

import os
from datetime import datetime, timedelta
from typing import Any, Dict, Optional

from passlib.context import CryptContext
from jose import jwt, JWTError

from settings import Settings


pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

settings = Settings.from_env()


def _get_jwt_secret() -> str:
    """Return a stable secret key for signing JWT tokens.

    Tokens must be signed and verified with the same secret. Using a
    random value here would make already-issued tokens impossible to
    verify later, so we enforce that a SECRET_KEY is configured.
    """
    if not settings.SECRET_KEY:
        raise RuntimeError("SECRET_KEY is not configured in the environment")
    return settings.SECRET_KEY


def _get_jwt_algorithm() -> str:
    """Return the JWT signing algorithm, with a safe default.

    If no algorithm is provided via settings, fall back to HS256.
    """
    return settings.ALGORITHM or "HS256"


def get_password_hash(password: str) -> str:
    """Hash a plaintext password using the configured password context."""
    return pwd_context.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify that a plaintext password matches the stored hash."""
    return pwd_context.verify(plain_password, hashed_password)


def create_access_token(data: Dict[str, Any], expires_delta: Optional[timedelta] = None) -> str:
    """Create a signed JWT access token.

    The `sub` (subject) claim should identify the user (e.g. username).
    An expiration time is always added to the token payload.
    """
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(
            minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES or 30,
        )
    to_encode.update({"exp": expire, "sub": data.get("sub")})
    secret = _get_jwt_secret()
    algorithm = _get_jwt_algorithm()
    return jwt.encode(to_encode, secret, algorithm=algorithm)


def decode_access_token(token: str) -> Dict[str, Any]:
    """Decode and validate a JWT access token.

    Raises `JWTError` if the token is invalid or expired.
    """
    secret = _get_jwt_secret()
    algorithm = _get_jwt_algorithm()
    try:
        payload = jwt.decode(token, secret, algorithms=[algorithm])
        return payload
    except JWTError:
        # Re-raise so callers can handle it in a consistent way
        raise JWTError("Invalid or expired token")
