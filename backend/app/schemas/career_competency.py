from pydantic import BaseModel, ConfigDict
from typing import Optional


class CareerCompetencyBase(BaseModel):
    career_id: int
    competency_id: int
    required_weight: float
    required_level: str


class CareerCompetencyCreate(CareerCompetencyBase):
    pass


class CareerCompetencyUpdate(BaseModel):
    required_weight: Optional[float] = None
    required_level: Optional[str] = None


class CareerCompetencyResponse(CareerCompetencyBase):
    career_competency_id: int

    model_config = ConfigDict(from_attributes=True)