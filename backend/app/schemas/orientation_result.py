from pydantic import BaseModel, ConfigDict
from typing import Optional


class OrientationResultBase(BaseModel):
    attempt_id: int
    technical_score: int
    management_score: int
    orientation_result: str


class OrientationResultCreate(OrientationResultBase):
    pass


class OrientationResultUpdate(BaseModel):
    attempt_id: Optional[int] = None
    technical_score: Optional[int] = None
    management_score: Optional[int] = None
    orientation_result: Optional[str] = None


class OrientationResultResponse(OrientationResultBase):
    orientation_result_id: int

    model_config = ConfigDict(from_attributes=True)