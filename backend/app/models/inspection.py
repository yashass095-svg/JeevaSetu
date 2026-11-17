from datetime import datetime
from typing import Literal

from pydantic import Field

from app.models.common import APIModel

InspectionDecision = Literal["suitable", "unsuitable"]


class Inspection(APIModel):
    id: str
    donation_id: str = Field(alias="donationId")
    inspector_id: str = Field(alias="inspectorId")
    decision: InspectionDecision
    notes: str
    inspected_at: datetime = Field(alias="inspectedAt")
