from pydantic import BaseModel, ConfigDict
from typing import Optional


class CareerResultBase(BaseModel):
    attempt_id: int
    career_id: int
    suitability_score: float
    recommendation_rank: int


class CareerResultCreate(CareerResultBase):
    pass


class CareerResultUpdate(BaseModel):
    attempt_id: Optional[int] = None
    career_id: Optional[int] = None
    suitability_score: Optional[float] = None
    recommendation_rank: Optional[int] = None


class CareerResultResponse(CareerResultBase):
    career_result_id: int

    model_config = ConfigDict(from_attributes=True)