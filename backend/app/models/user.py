from datetime import datetime
from typing import Literal

from pydantic import Field

from app.models.common import APIModel

UserRole = Literal["donor", "inspector", "ngo", "recovery", "admin"]


class User(APIModel):
    id: str
    name: str
    email: str
    role: UserRole
    phone: str
    location: str
    created_at: datetime = Field(alias="createdAt")
