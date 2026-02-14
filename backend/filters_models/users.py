from __future__ import annotations
from typing import List, Optional
from fastapi_users import schemas
from pydantic import BaseModel


class RoleRead(BaseModel):
    id: int
    name: str
    description: Optional[str] = None

    class Config:
        from_attributes = True


class RoleCreate(BaseModel):
    name: str
    description: Optional[str] = None


class RoleUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None


class UserRead(schemas.BaseUser[int]):
    username: str
    firstname: str
    lastname: str
    is_first_login: bool
    roles: List[RoleRead] = []

    class Config:
        from_attributes = True


class UserCreate(schemas.BaseUserCreate):
    username: str
    firstname: str
    lastname: str
    is_first_login: Optional[bool] = True
    role_ids: Optional[List[int]] = None
    


class UserUpdate(schemas.BaseUserUpdate):
    username: Optional[str] = None
    firstname: Optional[str] = None
    lastname: Optional[str] = None
    is_first_login: Optional[bool] = None
    role_ids: Optional[List[int]] = None


class UserFilter(BaseModel):
    username: Optional[str] = None
    firstname: Optional[str] = None
    lastname: Optional[str] = None
    email: Optional[str] = None
    is_active: Optional[bool] = None
    is_superuser: Optional[bool] = None
    role_name: Optional[str] = None
