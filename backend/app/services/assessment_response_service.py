from sqlalchemy.orm import Session

from app.repositories.assessment_response_repository import (
    AssessmentResponseRepository
)

from app.schemas.assessment_response import (
    AssessmentResponseCreate,
    AssessmentResponseUpdate
)


class AssessmentResponseService:

    @staticmethod
    def get_all_responses(db: Session):
        return AssessmentResponseRepository.get_all(db)

    @staticmethod
    def get_response_by_id(
        db: Session,
        response_id: int
    ):
        return AssessmentResponseRepository.get_by_id(
            db,
            response_id
        )

    @staticmethod
    def create_response(
        db: Session,
        response: AssessmentResponseCreate
    ):
        return AssessmentResponseRepository.create(
            db,
            response
        )

    @staticmethod
    def update_response(
        db: Session,
        response_id: int,
        response: AssessmentResponseUpdate
    ):

        db_response = AssessmentResponseRepository.get_by_id(
            db,
            response_id
        )

        if db_response is None:
            return None

        return AssessmentResponseRepository.update(
            db,
            db_response,
            response
        )

    @staticmethod
    def delete_response(
        db: Session,
        response_id: int
    ):

        db_response = AssessmentResponseRepository.get_by_id(
            db,
            response_id
        )

        if db_response is None:
            return False

        AssessmentResponseRepository.delete(
            db,
            db_response
        )

        return True