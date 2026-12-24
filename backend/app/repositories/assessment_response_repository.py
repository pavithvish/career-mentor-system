
from sqlalchemy.orm import Session
from sqlalchemy.dialects.mysql import insert

from app.models.assessment_response import AssessmentResponse
from app.schemas.assessment_response import (
    AssessmentResponseCreate,
    AssessmentResponseUpdate
)


class AssessmentResponseRepository:

    @staticmethod
    def get_all(db: Session):
        return db.query(AssessmentResponse).all()

    @staticmethod
    def get_by_id(db: Session, response_id: int):
        return db.query(AssessmentResponse).filter(
            AssessmentResponse.response_id == response_id
        ).first()

    @staticmethod
    def get_by_attempt_and_question(
        db: Session,
        attempt_id: int,
        question_id: int
    ):
        return db.query(AssessmentResponse).filter(
            AssessmentResponse.attempt_id == attempt_id,
            AssessmentResponse.question_id == question_id
        ).first()

    @staticmethod
    def create(
        db: Session,
        response: AssessmentResponseCreate
    ):
        stmt = insert(AssessmentResponse).values(
            attempt_id=response.attempt_id,
            question_id=response.question_id,
            option_id=response.option_id
        )

        stmt = stmt.on_duplicate_key_update(
            option_id=stmt.inserted.option_id
        )

        db.execute(stmt)
        db.commit()

        return (
            AssessmentResponseRepository.get_by_attempt_and_question(
                db,
                response.attempt_id,
                response.question_id
            )
        )

    @staticmethod
    def update(
        db: Session,
        db_response: AssessmentResponse,
        response: AssessmentResponseUpdate
    ):
        update_data = response.model_dump(exclude_unset=True)

        for key, value in update_data.items():
            setattr(db_response, key, value)

        db.commit()
        db.refresh(db_response)

        return db_response

    @staticmethod
    def delete(
        db: Session,
        db_response: AssessmentResponse
    ):
        db.delete(db_response)
        db.commit()

        return True
