from pydantic import BaseModel, ConfigDict
from typing import Optional


class ONetRequirementBase(BaseModel):
    career_id: int
    competency_id: int
    required_level: str
    importance_level: float


class ONetRequirementCreate(ONetRequirementBase):
    pass


class ONetRequirementUpdate(BaseModel):
    required_level: Optional[str] = None
    importance_level: Optional[float] = None


class ONetRequirementResponse(ONetRequirementBase):
    requirement_id: int

    model_config = ConfigDict(from_attributes=True)