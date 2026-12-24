from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.auth.dependencies import get_current_student

from app.models.student import Student
from app.models.assessment_attempt import AssessmentAttempt
from app.models.assessment_response import AssessmentResponse
from app.models.question_option import QuestionOption

from app.services.assessment_response_service import (
    AssessmentResponseService
)

from app.repositories.assessment_response_repository import (
    AssessmentResponseRepository
)

from app.schemas.assessment_response import (
    AssessmentResponseCreate,
    AssessmentResponseUpdate,
    AssessmentResponseResponse
)


router = APIRouter(
    prefix="/assessment-responses",
    tags=["Assessment Responses"]
)

ASSESSMENT_DURATION_MINUTES = 30


# ============================================================
# VERIFY ATTEMPT BELONGS TO STUDENT
# ============================================================

def get_owned_attempt(
    db: Session,
    attempt_id: int,
    student_id: int
):

    attempt = db.query(AssessmentAttempt).filter(
        AssessmentAttempt.attempt_id == attempt_id,
        AssessmentAttempt.student_id == student_id
    ).first()

    if attempt is None:
        raise HTTPException(
            status_code=404,
            detail="Assessment attempt not found."
        )

    return attempt


# ============================================================
# CHECK ASSESSMENT DEADLINE
# ============================================================
def ensure_attempt_is_open(
    attempt: AssessmentAttempt
):
    if attempt.status != "IN_PROGRESS":
        raise HTTPException(
            status_code=409,
            detail="This assessment is no longer in progress."
        )

    started_at = attempt.attempt_date

    if started_at is None:
        raise HTTPException(
            status_code=409,
            detail="Assessment start time is missing."
        )

    if started_at.tzinfo is None:
        started_at = started_at.replace(tzinfo=timezone.utc)

    deadline = started_at + timedelta(
        minutes=ASSESSMENT_DURATION_MINUTES
    )

    if datetime.now(timezone.utc) >= deadline:
        raise HTTPException(
            status_code=409,
            detail="Assessment time has expired."
        )

# ============================================================
# GET ALL RESPONSES
# ============================================================

@router.get(
    "/",
    response_model=list[AssessmentResponseResponse]
)
def get_responses(
    db: Session = Depends(get_db)
):

    return AssessmentResponseService.get_all_responses(db)


# ============================================================
# GET SAVED RESPONSES FOR AN ATTEMPT
# ============================================================

@router.get(
    "/attempt/{attempt_id}",
    response_model=list[AssessmentResponseResponse]
)
def get_attempt_responses(
    attempt_id: int,
    db: Session = Depends(get_db),
    current_student: Student = Depends(get_current_student)
):

    get_owned_attempt(
        db,
        attempt_id,
        current_student.student_id
    )

    return (
        db.query(AssessmentResponse)
        .filter(
            AssessmentResponse.attempt_id == attempt_id
        )
        .all()
    )


# ============================================================
# GET RESPONSE BY ID
# ============================================================

@router.get(
    "/{response_id}",
    response_model=AssessmentResponseResponse
)
def get_response(
    response_id: int,
    db: Session = Depends(get_db)
):

    response = AssessmentResponseService.get_response_by_id(
        db,
        response_id
    )

    if response is None:

        raise HTTPException(
            status_code=404,
            detail="Response not found."
        )

    return response


# ============================================================
# SAVE OR UPDATE ANSWER
# ============================================================

@router.post(
    "/",
    response_model=AssessmentResponseResponse
)
def create_response(
    response: AssessmentResponseCreate,
    db: Session = Depends(get_db),
    current_student: Student = Depends(get_current_student)
):

    attempt = get_owned_attempt(
        db,
        response.attempt_id,
        current_student.student_id
    )

    ensure_attempt_is_open(attempt)

    # Verify selected option belongs to this question.
    option = db.query(QuestionOption).filter(
        QuestionOption.option_id == response.option_id,
        QuestionOption.question_id == response.question_id
    ).first()

    if option is None:

        raise HTTPException(
            status_code=400,
            detail="Selected option does not belong to this question."
        )

    return AssessmentResponseService.create_response(
        db,
        response
    )


# ============================================================
# UPDATE RESPONSE
# ============================================================

@router.put(
    "/{response_id}",
    response_model=AssessmentResponseResponse
)
def update_response(
    response_id: int,
    response: AssessmentResponseUpdate,
    db: Session = Depends(get_db)
):

    updated_response = AssessmentResponseService.update_response(
        db,
        response_id,
        response
    )

    if updated_response is None:

        raise HTTPException(
            status_code=404,
            detail="Response not found."
        )

    return updated_response


# ============================================================
# DELETE RESPONSE
# ============================================================

@router.delete(
    "/{response_id}"
)
def delete_response(
    response_id: int,
    db: Session = Depends(get_db)
):

    deleted = AssessmentResponseService.delete_response(
        db,
        response_id
    )

    if not deleted:

        raise HTTPException(
            status_code=404,
            detail="Response not found."
        )

    return {
        "message": "Response deleted successfully."
    }