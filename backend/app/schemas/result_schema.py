from pydantic import BaseModel


class CompetencyResult(BaseModel):
    competency_id: int
    competency_name: str
    score: float


class CareerRecommendation(BaseModel):
    career_id: int
    career_name: str
    suitability_score: float
    recommendation_rank: int


class ResultResponse(BaseModel):
    attempt_id: int
    orientation: str
    technical_score: int
    management_score: int
    competencies: list[CompetencyResult]
    careers: list[CareerRecommendation]