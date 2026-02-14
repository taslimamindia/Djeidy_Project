from __future__ import annotations

from datetime import datetime

from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, String, func

from databases.database import Base


class Token(Base):
	"""Persisted access tokens for authentication.

	Each row represents one issued token so that it can be revoked explicitly.
	"""

	__tablename__ = "tokens"

	id = Column(Integer, primary_key=True, index=True)
	token = Column(String(512), unique=True, index=True, nullable=False)
	user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
	revoked = Column(Boolean, nullable=False, server_default="0")
	created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
	expires_at = Column(DateTime(timezone=True), nullable=True)

	def is_active(self, now: datetime | None = None) -> bool:
		now = now or datetime.utcnow()
		if self.revoked:
			return False
		if self.expires_at is not None and self.expires_at < now:
			return False
		return True
