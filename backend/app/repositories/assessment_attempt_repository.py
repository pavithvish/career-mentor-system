from sqlalchemy.orm import Session

from app.models.assessment_attempt import AssessmentAttempt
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
            attempt_date=attempt.attempt_date,
            status=attempt.status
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

        update_data = attempt.model_dump(
            exclude_unset=True
        )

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

        db.delete(db_attempt)
        db.commit()