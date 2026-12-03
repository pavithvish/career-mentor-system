
from sqlalchemy.orm import Session
from fastapi import HTTPException

from app.models.orientation_result import OrientationResult
from app.models.competency_score import CompetencyScore
from app.models.competency import Competency
from app.models.career_result import CareerResult
from app.models.career import Career
from app.models.assessment_attempt import AssessmentAttempt


def get_result(db: Session, attempt_id: int):

    # ============================================================
    # 1. GET ORIENTATION RESULT
    # ============================================================

    orientation = (
        db.query(OrientationResult)
        .filter(
            OrientationResult.attempt_id == attempt_id
        )
        .first()
    )

    if orientation is None:
        return {
            "message": "Result not found"
        }

    # ============================================================
    # 2. GET COMPETENCY SCORES WITH NAMES
    # ============================================================

    competency_rows = (
        db.query(
            CompetencyScore,
            Competency.competency_name
        )
        .outerjoin(
            Competency,
            CompetencyScore.competency_id
            == Competency.competency_id
        )
        .filter(
            CompetencyScore.attempt_id == attempt_id
        )
        .all()
    )

    competencies = []

    for score, competency_name in competency_rows:
        competencies.append({
            "competency_id": score.competency_id,
            "competency_name": competency_name,
            "score": float(score.score)
        })

    # ============================================================
    # 3. GET TOP CAREERS WITH NAMES
    # ============================================================

    career_rows = (
        db.query(
            CareerResult,
            Career.career_name
        )
        .outerjoin(
            Career,
            CareerResult.career_id == Career.career_id
        )
        .filter(
            CareerResult.attempt_id == attempt_id
        )
        .order_by(
            CareerResult.recommendation_rank.asc()
        )
        .all()
    )

    careers = []

    for result, career_name in career_rows:
        careers.append({
            "career_id": result.career_id,
            "career_name": career_name,
            "suitability_score": float(
                result.suitability_score
            ),
            "recommendation_rank": (
                result.recommendation_rank
            )
        })

    # ============================================================
    # 4. RETURN COMPLETE RESULT
    # ============================================================

    return {
        "attempt_id": attempt_id,
        "orientation": orientation.orientation_result,
        "technical_score": float(
            orientation.technical_score
        ),
        "management_score": float(
            orientation.management_score
        ),
        "competencies": competencies,
        "careers": careers
    }


# ============================================================
# GET LATEST COMPLETED RESULT
# ============================================================

def get_latest_result(db: Session, student_id: int):

    latest_attempt = (
        db.query(AssessmentAttempt)
        .filter(
            AssessmentAttempt.student_id == student_id,
            AssessmentAttempt.status == "COMPLETED"
        )
        .order_by(
            AssessmentAttempt.attempt_date.desc(),
            AssessmentAttempt.attempt_id.desc()
        )
        .first()
    )

    if latest_attempt is None:
        raise HTTPException(
            status_code=404,
            detail="No completed assessment found."
        )

    result = get_result(
        db,
        latest_attempt.attempt_id
    )

    if result.get("message") == "Result not found":
        return result

    result["attempt_date"] = (
        latest_attempt.attempt_date.isoformat()
    )

    return result


# ============================================================
# GET STUDENT RESULT BY ATTEMPT ID
# ============================================================

def get_student_result(
    db: Session,
    attempt_id: int,
    student_id: int
):

    attempt = (
        db.query(AssessmentAttempt)
        .filter(
            AssessmentAttempt.attempt_id == attempt_id,
            AssessmentAttempt.student_id == student_id
        )
        .first()
    )

    if attempt is None:
        raise HTTPException(
            status_code=404,
            detail="Assessment attempt not found."
        )

    if attempt.status != "COMPLETED":
        raise HTTPException(
            status_code=404,
            detail="Completed assessment result not found."
        )

    return get_result(
        db,
        attempt_id
    )
