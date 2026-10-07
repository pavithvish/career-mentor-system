from pydantic import BaseModel, ConfigDict
from typing import Optional


class AssessmentResponseBase(BaseModel):
    attempt_id: int
    question_id: int
    option_id: int


class AssessmentResponseCreate(AssessmentResponseBase):
    pass


class AssessmentResponseUpdate(BaseModel):
    attempt_id: Optional[int] = None
    question_id: Optional[int] = None
    option_id: Optional[int] = None


class AssessmentResponseResponse(AssessmentResponseBase):
    response_id: int

    model_config = ConfigDict(from_attributes=True)