from typing import Optional

from pydantic import BaseModel, ConfigDict


class QuestionOptionBase(BaseModel):

    question_id: int
    option_label: str
    option_text: str

    technical_score: Optional[int] = None
    management_score: Optional[int] = None
    competency_score: Optional[int] = None


class QuestionOptionCreate(QuestionOptionBase):
    pass


class QuestionOptionUpdate(BaseModel):

    question_id: Optional[int] = None
    option_label: Optional[str] = None
    option_text: Optional[str] = None

    technical_score: Optional[int] = None
    management_score: Optional[int] = None
    competency_score: Optional[int] = None


class QuestionOptionResponse(QuestionOptionBase):

    option_id: int

    model_config = ConfigDict(
        from_attributes=True
    )