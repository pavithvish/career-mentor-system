
from sqlalchemy.orm import Session

from app.models.assessment_attempt import AssessmentAttempt
from app.models.assessment_response import AssessmentResponse
from app.models.orientation_result import OrientationResult
from app.models.competency_score import CompetencyScore
from app.models.career_result import CareerResult
from datetime import datetime, timezone

from app.schemas.assessment_attempt import (
    AssessmentAttemptCreate,
    AssessmentAttemptUpdate
)


class AssessmentAttemptRepository:

    @staticmethod
    def get_all(db: Session):
        return db.query(AssessmentAttempt).all()

    @staticmethod
    def get_by_id(
        db: Session,
        attempt_id: int
    ):
        return db.query(AssessmentAttempt).filter(
            AssessmentAttempt.attempt_id == attempt_id
        ).first()

    @staticmethod
    def create(
        db: Session,
        attempt: AssessmentAttemptCreate
    ):
        db_attempt = AssessmentAttempt(
            student_id=attempt.student_id,
      attempt_date=datetime.now(timezone.utc),
        status="IN_PROGRESS"
        )

        db.add(db_attempt)
        db.commit()
        db.refresh(db_attempt)

        return db_attempt

    @staticmethod
    def update(
        db: Session,
        db_attempt: AssessmentAttempt,
        attempt: AssessmentAttemptUpdate
    ):
        update_data = attempt.model_dump(exclude_unset=True)

        for key, value in update_data.items():
            setattr(db_attempt, key, value)

        db.commit()
        db.refresh(db_attempt)

        return db_attempt

    @staticmethod
    def delete(
        db: Session,
        db_attempt: AssessmentAttempt
    ):
        try:
            attempt_id = db_attempt.attempt_id

            # Delete assessment responses
            db.query(AssessmentResponse).filter(
                AssessmentResponse.attempt_id == attempt_id
            ).delete(synchronize_session=False)

            # Delete orientation result
            db.query(OrientationResult).filter(
                OrientationResult.attempt_id == attempt_id
            ).delete(synchronize_session=False)

            # Delete competency scores
            db.query(CompetencyScore).filter(
                CompetencyScore.attempt_id == attempt_id
            ).delete(synchronize_session=False)

            # Delete career results
            db.query(CareerResult).filter(
                CareerResult.attempt_id == attempt_id
            ).delete(synchronize_session=False)

            # Delete assessment attempt
            db.delete(db_attempt)

            db.commit()

            return True

        except Exception:
            db.rollback()
            raise

    @staticmethod
    def get_completed_by_student(
        db: Session,
        student_id: int
    ):
        return (
            db.query(AssessmentAttempt)
            .filter(
                AssessmentAttempt.student_id == student_id,
                AssessmentAttempt.status == "COMPLETED"
            )
            .order_by(
                AssessmentAttempt.attempt_date.desc(),
                AssessmentAttempt.attempt_id.desc()
            )
            .all()
        )
