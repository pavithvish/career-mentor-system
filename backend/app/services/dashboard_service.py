from sqlalchemy.orm import Session

from app.models.student import Student
from app.models.assessment_attempt import AssessmentAttempt
from app.models.orientation_result import OrientationResult
from app.models.career_result import CareerResult
from app.models.career import Career


def get_dashboard(db: Session, student_id: int):

    # =====================
    # STUDENT INFO
    # =====================

    student = (
        db.query(Student)
        .filter(Student.student_id == student_id)
        .first()
    )

    if not student:
        return {"message": "Student not found"}

    # =====================
    # TOTAL ATTEMPTS
    # =====================

    total_attempts = (
        db.query(AssessmentAttempt)
        .filter(
            AssessmentAttempt.student_id == student_id
        )
        .count()
    )

    # =====================
    # COMPLETED ATTEMPTS
    # =====================

    completed_attempts = (
        db.query(AssessmentAttempt)
        .filter(
            AssessmentAttempt.student_id == student_id,
            AssessmentAttempt.status == "COMPLETED"
        )
        .count()
    )

    # =====================
    # LATEST COMPLETED ATTEMPT
    # =====================

    latest_attempt = (
        db.query(AssessmentAttempt)
        .filter(
            AssessmentAttempt.student_id == student_id,
            AssessmentAttempt.status == "COMPLETED"
        )
        .order_by(
            AssessmentAttempt.attempt_id.desc()
        )
        .first()
    )

    latest_orientation = None
    top_career = None

    # =====================
    # GET ORIENTATION
    # =====================

    if latest_attempt:

        orientation = (
            db.query(OrientationResult)
            .filter(
                OrientationResult.attempt_id ==
                latest_attempt.attempt_id
            )
            .first()
        )

        if orientation:
            latest_orientation = orientation.orientation_result

        # =====================
        # GET TOP CAREER
        # =====================

        career_result = (
            db.query(CareerResult)
            .filter(
                CareerResult.attempt_id ==
                latest_attempt.attempt_id
            )
            .order_by(
                CareerResult.suitability_score.desc()
            )
            .first()
        )

        if career_result:

            career = (
                db.query(Career)
                .filter(
                    Career.career_id ==
                    career_result.career_id
                )
                .first()
            )

            if career:
                top_career = career.career_name

    # =====================
    # RETURN DASHBOARD DATA
    # =====================

    return {
        "student_id": student.student_id,
        "student_name": student.full_name,
        "programme": student.programme,
        "total_attempts": total_attempts,
        "completed_attempts": completed_attempts,
        "latest_orientation": latest_orientation,
        "top_career": top_career
    }