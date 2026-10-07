from typing import Optional

from pydantic import BaseModel, ConfigDict


class CompetencyScoreBase(BaseModel):

    attempt_id: int
    competency_id: int
    score: float


class CompetencyScoreCreate(
    CompetencyScoreBase
):
    pass


class CompetencyScoreUpdate(BaseModel):

    attempt_id: Optional[int] = None
    competency_id: Optional[int] = None
    score: Optional[float] = None


class CompetencyScoreResponse(
    CompetencyScoreBase
):

    competency_score_id: int

    model_config = ConfigDict(
        from_attributes=True
    )