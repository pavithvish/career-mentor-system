
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


# ============================================================
# QUESTION OPTION RESPONSE
# ============================================================

class QuestionOptionResponse(BaseModel):

    option_id: int

    question_id: int

    option_label: str

    option_text: str

    technical_score: Optional[int] = None

    management_score: Optional[int] = None

    competency_score: Optional[int] = None

    model_config = ConfigDict(
        from_attributes=True
    )


# ============================================================
# QUESTION BASE
# ============================================================

class QuestionBase(BaseModel):

    competency_id: Optional[int] = None

    section: str

    difficulty: str

    scenario: str

    question_text: str

    source: Optional[str] = None

    reference: Optional[str] = None

    status: str


# ============================================================
# QUESTION CREATE
# ============================================================

class QuestionCreate(QuestionBase):
    pass


# ============================================================
# QUESTION UPDATE
# ============================================================

class QuestionUpdate(BaseModel):

    competency_id: Optional[int] = None

    section: Optional[str] = None

    difficulty: Optional[str] = None

    scenario: Optional[str] = None

    question_text: Optional[str] = None

    source: Optional[str] = None

    reference: Optional[str] = None

    status: Optional[str] = None


# ============================================================
# QUESTION RESPONSE
# ============================================================

class QuestionResponse(QuestionBase):

    question_id: int

    options: list[QuestionOptionResponse] = Field(
        default_factory=list
    )

    model_config = ConfigDict(
        from_attributes=True
    )
