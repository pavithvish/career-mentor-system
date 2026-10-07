from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.connection import get_db

from app.services.assessment_attempt_service import (
    AssessmentAttemptService
)

from app.schemas.assessment_attempt import (
    AssessmentAttemptCreate,
    AssessmentAttemptUpdate,
    AssessmentAttemptResponse
)

router = APIRouter(
    prefix="/assessment-attempts",
    tags=["Assessment Attempts"]
)


@router.get(
    "/",
    response_model=list[AssessmentAttemptResponse]
)
def get_attempts(
    db: Session = Depends(get_db)
):
    return AssessmentAttemptService.get_all_attempts(db)


@router.get(
    "/{attempt_id}",
    response_model=AssessmentAttemptResponse
)
def get_attempt(
    attempt_id: int,
    db: Session = Depends(get_db)
):

    attempt = AssessmentAttemptService.get_attempt_by_id(
        db,
        attempt_id
    )

    if attempt is None:
        raise HTTPException(
            status_code=404,
            detail="Assessment attempt not found."
        )

    return attempt


@router.post(
    "/",
    response_model=AssessmentAttemptResponse
)
def create_attempt(
    attempt: AssessmentAttemptCreate,
    db: Session = Depends(get_db)
):
    return AssessmentAttemptService.create_attempt(
        db,
        attempt
    )


@router.put(
    "/{attempt_id}",
    response_model=AssessmentAttemptResponse
)
def update_attempt(
    attempt_id: int,
    attempt: AssessmentAttemptUpdate,
    db: Session = Depends(get_db)
):

    updated_attempt = AssessmentAttemptService.update_attempt(
        db,
        attempt_id,
        attempt
    )

    if updated_attempt is None:
        raise HTTPException(
            status_code=404,
            detail="Assessment attempt not found."
        )

    return updated_attempt


@router.delete(
    "/{attempt_id}"
)
def delete_attempt(
    attempt_id: int,
    db: Session = Depends(get_db)
):

    deleted = AssessmentAttemptService.delete_attempt(
        db,
        attempt_id
    )

    if not deleted:
        raise HTTPException(
            status_code=404,
            detail="Assessment attempt not found."
        )

    return {
        "message": "Assessment attempt deleted successfully."
    }