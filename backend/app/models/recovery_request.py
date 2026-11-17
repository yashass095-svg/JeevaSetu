from datetime import datetime
from typing import Literal

from pydantic import Field

from app.models.common import APIModel

RecoveryMethod = Literal["composting", "biodegradable_processing", "farming"]
RecoveryStatus = Literal["pending", "accepted", "recovered"]


class RecoveryRequest(APIModel):
    id: str
    donation_id: str = Field(alias="donationId")
    recovery_partner_id: str | None = Field(alias="recoveryPartnerId")
    recovery_method: RecoveryMethod = Field(alias="recoveryMethod")
    status: RecoveryStatus
    created_at: datetime = Field(alias="createdAt")
