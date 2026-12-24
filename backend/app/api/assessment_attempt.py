
from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.auth.dependencies import get_current_student

from app.models.student import Student
from app.models.assessment_attempt import AssessmentAttempt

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

ASSESSMENT_DURATION_MINUTES = 30


# ============================================================
# EXPIRE OVERDUE ASSESSMENTS
# ============================================================
def expire_overdue_attempts(
    db: Session,
    student_id: int
):
    current_time = datetime.now(timezone.utc)

    active_attempts = (
        db.query(AssessmentAttempt)
        .filter(
            AssessmentAttempt.student_id == student_id,
            AssessmentAttempt.status == "IN_PROGRESS"
        )
        .all()
    )

    updated = False

    for attempt in active_attempts:

        if attempt.attempt_date is None:
            continue

        started_at = attempt.attempt_date

        if started_at.tzinfo is None:
            started_at = started_at.replace(tzinfo=timezone.utc)

        expiry_time = started_at + timedelta(
            minutes=ASSESSMENT_DURATION_MINUTES
        )

        if current_time >= expiry_time:
            attempt.status = "EXPIRED"
            updated = True

    if updated:
        db.commit()


# ============================================================
# GET ALL ATTEMPTS
# ============================================================

@router.get(
    "/",
    response_model=list[AssessmentAttemptResponse]
)
def get_attempts(
    db: Session = Depends(get_db)
):
    return AssessmentAttemptService.get_all_attempts(db)


# ============================================================
# GET CURRENT STUDENT'S ACTIVE ATTEMPT
# ============================================================

@router.get(
    "/active",
    response_model=AssessmentAttemptResponse | None
)
def get_active_attempt(
    db: Session = Depends(get_db),
    current_student: Student = Depends(get_current_student)
):

    expire_overdue_attempts(
        db,
        current_student.student_id
    )

    return (
        db.query(AssessmentAttempt)
        .filter(
            AssessmentAttempt.student_id == current_student.student_id,
            AssessmentAttempt.status == "IN_PROGRESS"
        )
        .order_by(
            AssessmentAttempt.attempt_date.desc(),
            AssessmentAttempt.attempt_id.desc()
        )
        .first()
    )


# ============================================================
# GET COMPLETED ATTEMPTS BY STUDENT
# ============================================================

@router.get(
    "/student/{student_id}/completed",
    response_model=list[AssessmentAttemptResponse]
)
def get_completed_student_attempts(
    student_id: int,
    db: Session = Depends(get_db),
    current_student: Student = Depends(get_current_student)
):

    if student_id != current_student.student_id:
        raise HTTPException(
            status_code=403,
            detail="Access denied."
        )

    return AssessmentAttemptService.get_completed_by_student(
        db,
        student_id
    )


# ============================================================
# GET ATTEMPT BY ID
# ============================================================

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


# ============================================================
# CREATE ASSESSMENT ATTEMPT
# ============================================================

@router.post(
    "/",
    response_model=AssessmentAttemptResponse
)
def create_attempt(
    attempt: AssessmentAttemptCreate,
    db: Session = Depends(get_db),
    current_student: Student = Depends(get_current_student)
):

    if attempt.student_id != current_student.student_id:
        raise HTTPException(
            status_code=403,
            detail="Student ID does not match logged-in student."
        )

    # Expire previous attempts if their time has ended.
    expire_overdue_attempts(
        db,
        current_student.student_id
    )

    # Check whether the student still has an active attempt.
    existing = (
        db.query(AssessmentAttempt)
        .filter(
            AssessmentAttempt.student_id == current_student.student_id,
            AssessmentAttempt.status == "IN_PROGRESS"
        )
        .order_by(
            AssessmentAttempt.attempt_date.desc(),
            AssessmentAttempt.attempt_id.desc()
        )
        .first()
    )

    # Prevent multiple active attempts.
    if existing is not None:
        raise HTTPException(
            status_code=409,
            detail=(
                "You already have an assessment in progress. "
                "Resume that assessment."
            )
        )

    # Create a new assessment attempt.
    return AssessmentAttemptService.create_attempt(
        db,
        attempt
    )


# ============================================================
# UPDATE ATTEMPT
# ============================================================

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


# ============================================================
# DELETE ATTEMPT
# ============================================================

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
