from sqlalchemy.orm import Session

from app.models.assessment_attempt import AssessmentAttempt
from app.models.orientation_result import OrientationResult


def get_student_history(
    db: Session,
    student_id: int
):
    attempts = (
        db.query(AssessmentAttempt)
        .filter(
            AssessmentAttempt.student_id == student_id
        )
        .order_by(
            AssessmentAttempt.attempt_id.desc()
        )
        .all()
    )

    result = []

    for attempt in attempts:

        orientation = (
            db.query(OrientationResult)
            .filter(
                OrientationResult.attempt_id
                == attempt.attempt_id
            )
            .first()
        )

        result.append({
            "attempt_id": attempt.attempt_id,

            "attempt_date": (
                attempt.attempt_date.isoformat()
                if attempt.attempt_date
                else None
            ),

            "status": attempt.status,

            "orientation":
                orientation.orientation_result
                if orientation else None
        })

    return result