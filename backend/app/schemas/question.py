from typing import Optional

from pydantic import BaseModel, ConfigDict


class QuestionBase(BaseModel):

    competency_id: Optional[int] = None

    section: str

    difficulty: str

    scenario: str

    question_text: str

    source: Optional[str] = None

    reference: Optional[str] = None

    status: str


class QuestionCreate(QuestionBase):
    pass


class QuestionUpdate(BaseModel):

    competency_id: Optional[int] = None

    section: Optional[str] = None

    difficulty: Optional[str] = None

    scenario: Optional[str] = None

    question_text: Optional[str] = None

    source: Optional[str] = None

    reference: Optional[str] = None

    status: Optional[str] = None


class QuestionResponse(QuestionBase):

    question_id: int

    model_config = ConfigDict(
        from_attributes=True
    )