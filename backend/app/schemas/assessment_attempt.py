from pydantic import BaseModel, ConfigDict
from datetime import datetime
from typing import Optional


class AssessmentAttemptBase(BaseModel):
    student_id: int
    attempt_date: datetime
    status: str


class AssessmentAttemptCreate(AssessmentAttemptBase):
    pass


class AssessmentAttemptUpdate(BaseModel):
    status: Optional[str] = None


class AssessmentAttemptResponse(AssessmentAttemptBase):
    attempt_id: int

    model_config = ConfigDict(from_attributes=True)