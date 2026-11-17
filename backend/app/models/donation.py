from datetime import datetime
from typing import Literal

from pydantic import Field

from app.models.common import APIModel

DonationStatus = Literal[
    "pending_inspection",
    "suitable",
    "unsuitable",
    "available_for_ngo",
    "accepted",
    "picked_up",
    "distributed",
    "recovery_referred",
    "recovered",
]


class FoodDonation(APIModel):
    id: str
    donor_id: str = Field(alias="donorId")
    food_name: str = Field(alias="foodName")
    food_category: str = Field(alias="foodCategory")
    quantity: float = Field(gt=0)
    prepared_time: datetime = Field(alias="preparedTime")
    pickup_deadline: datetime = Field(alias="pickupDeadline")
    location: str
    latitude: float | None = None
    longitude: float | None = None
    status: DonationStatus
    created_at: datetime = Field(alias="createdAt")
