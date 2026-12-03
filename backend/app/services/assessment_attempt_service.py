from sqlalchemy.orm import Session

from app.repositories.assessment_attempt_repository import (
    AssessmentAttemptRepository
)

from app.schemas.assessment_attempt import (
    AssessmentAttemptCreate,
    AssessmentAttemptUpdate
)


class AssessmentAttemptService:

    @staticmethod
    def get_all_attempts(db: Session):
        return AssessmentAttemptRepository.get_all(db)

    @staticmethod
    def get_attempt_by_id(
        db: Session,
        attempt_id: int
    ):
        return AssessmentAttemptRepository.get_by_id(
            db,
            attempt_id
        )

    @staticmethod
    def create_attempt(
        db: Session,
        attempt: AssessmentAttemptCreate
    ):
        return AssessmentAttemptRepository.create(
            db,
            attempt
        )

    @staticmethod
    def update_attempt(
        db: Session,
        attempt_id: int,
        attempt: AssessmentAttemptUpdate
    ):
        db_attempt = AssessmentAttemptRepository.get_by_id(
            db,
            attempt_id
        )

        if db_attempt is None:
            return None

        return AssessmentAttemptRepository.update(
            db,
            db_attempt,
            attempt
        )

    @staticmethod
    def delete_attempt(
        db: Session,
        attempt_id: int
    ):
        db_attempt = AssessmentAttemptRepository.get_by_id(
            db,
            attempt_id
        )

        if db_attempt is None:
            return False

        return AssessmentAttemptRepository.delete(
            db,
            db_attempt
        )

    @staticmethod
    def get_completed_by_student(
        db: Session,
        student_id: int
    ):
        return AssessmentAttemptRepository.get_completed_by_student(
            db,
            student_id
        )