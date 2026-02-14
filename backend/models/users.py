from __future__ import annotations

from fastapi_users.db import SQLAlchemyBaseUserTable
from sqlalchemy import Boolean, Column, Integer, String, DateTime, func, ForeignKey, Table
from sqlalchemy.orm import relationship

from databases.database import Base


# Table d'association pour le multi-rôle
user_roles = Table(
    "users_roles",
    Base.metadata,
    Column("user_id", Integer, ForeignKey("users.id", ondelete="CASCADE")),
    Column("role_id", Integer, ForeignKey("roles.id", ondelete="CASCADE")),
)


class Role(Base):
    """ This class represents the Role model in the database. It includes fields for the role name and description.
    """
    __tablename__ = "roles"
    
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    name = Column(String(50), unique=True, nullable=False)
    description = Column(String(255), nullable=True)

    def __repr__(self) -> str:
        return f"<Role name={self.name!r}>"


class User(SQLAlchemyBaseUserTable[int], Base):
    """ This class represents the User model in the database. It includes fields for username, email, hashed password, and creation timestamp.

    Attributs:
        id (int): The primary key of the user.
        username (str): The unique username of the user.
        email (str): The unique email of the user.
        hashed_password (str): The hashed password of the user.
        is_active (bool): Indicates if the user is active.
        is_superuser (bool): Indicates if the user is a superuser.
        is_verified (bool): Indicates if the user is verified.
        is_first_login (bool): Indicates if it's the user's first login.
        created_at (datetime): The timestamp when the user was created.
        updated_at (datetime): The timestamp when the user was last updated.

    Returns:
        _type_: _description_
    """
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    username = Column(String(45), nullable=False, unique=True, index=True)
    firstname = Column(String(45), nullable=False)
    lastname = Column(String(45), nullable=False)
    is_first_login = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    # Relation multi-rôles
    roles = relationship("Role", secondary=user_roles, lazy="joined")

    def __repr__(self) -> str:  # pragma: no cover - simple helper
        return f"<User id={self.id} username={self.username!r}>"