from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.auth.dependencies import get_current_student

from app.models.student import Student
from app.models.assessment_attempt import AssessmentAttempt

from app.services.dss_service import generate_dss_result


router = APIRouter(
    prefix="/dss",
    tags=["DSS"]
)


@router.post("/generate/{attempt_id}")
def generate_dss(
    attempt_id: int,
    db: Session = Depends(get_db),
    current_student: Student = Depends(get_current_student)
):

    # Verify that the attempt belongs to the logged-in student.
    attempt = db.query(AssessmentAttempt).filter(
        AssessmentAttempt.attempt_id == attempt_id,
        AssessmentAttempt.student_id == current_student.student_id
    ).first()

    if attempt is None:
        raise HTTPException(
            status_code=404,
            detail="Assessment attempt not found."
        )

    # Only allow DSS generation for active assessments.
    if attempt.status != "IN_PROGRESS":
        raise HTTPException(
            status_code=409,
            detail="This assessment is no longer in progress."
        )

    # Check the 30-minute assessment deadline.
    if attempt.attempt_date is None:
        raise HTTPException(
            status_code=409,
            detail="Assessment start time is missing."
        )

    from datetime import datetime, timedelta, timezone

    started_at = attempt.attempt_date

    if started_at.tzinfo is None:
        started_at = started_at.replace(tzinfo=timezone.utc)

    deadline = started_at + timedelta(minutes=30)

    if datetime.now(timezone.utc) >= deadline:
        attempt.status = "EXPIRED"
        db.commit()

        raise HTTPException(
            status_code=409,
            detail="Assessment time has expired."
        )

    # Generate DSS results.
    return generate_dss_result(
        db,
        attempt_id
    )