from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.connection import get_db

from app.services.competency_score_service import (
    CompetencyScoreService
)

from app.schemas.competency_score import (
    CompetencyScoreCreate,
    CompetencyScoreUpdate,
    CompetencyScoreResponse
)


router = APIRouter(
    prefix="/competency-scores",
    tags=["Competency Scores"]
)


@router.get(
    "/",
    response_model=list[CompetencyScoreResponse]
)
def get_scores(
    db: Session = Depends(get_db)
):

    return CompetencyScoreService.get_all_scores(
        db
    )


@router.get(
    "/{competency_score_id}",
    response_model=CompetencyScoreResponse
)
def get_score(
    competency_score_id: int,
    db: Session = Depends(get_db)
):

    score = CompetencyScoreService.get_score_by_id(
        db,
        competency_score_id
    )

    if score is None:

        raise HTTPException(
            status_code=404,
            detail="Competency Score not found."
        )

    return score


@router.post(
    "/",
    response_model=CompetencyScoreResponse
)
def create_score(
    competency_score: CompetencyScoreCreate,
    db: Session = Depends(get_db)
):

    return CompetencyScoreService.create_score(
        db,
        competency_score
    )


@router.put(
    "/{competency_score_id}",
    response_model=CompetencyScoreResponse
)
def update_score(
    competency_score_id: int,
    competency_score: CompetencyScoreUpdate,
    db: Session = Depends(get_db)
):

    updated_score = CompetencyScoreService.update_score(
        db,
        competency_score_id,
        competency_score
    )

    if updated_score is None:

        raise HTTPException(
            status_code=404,
            detail="Competency Score not found."
        )

    return updated_score


@router.delete(
    "/{competency_score_id}"
)
def delete_score(
    competency_score_id: int,
    db: Session = Depends(get_db)
):

    deleted = CompetencyScoreService.delete_score(
        db,
        competency_score_id
    )

    if not deleted:

        raise HTTPException(
            status_code=404,
            detail="Competency Score not found."
        )

    return {
        "message": "Competency Score deleted successfully."
    }