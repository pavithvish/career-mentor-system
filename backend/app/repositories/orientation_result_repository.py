from sqlalchemy.orm import Session

from app.models.orientation_result import OrientationResult
from app.schemas.orientation_result import (
    OrientationResultCreate,
    OrientationResultUpdate
)


class OrientationResultRepository:

    @staticmethod
    def get_all(db: Session):
        return db.query(OrientationResult).all()

    @staticmethod
    def get_by_id(
        db: Session,
        orientation_result_id: int
    ):
        return db.query(OrientationResult).filter(
            OrientationResult.orientation_result_id
            == orientation_result_id
        ).first()

    @staticmethod
    def create(
        db: Session,
        orientation_result: OrientationResultCreate
    ):

        db_orientation_result = OrientationResult(
            attempt_id=orientation_result.attempt_id,
            technical_score=orientation_result.technical_score,
            management_score=orientation_result.management_score,
            orientation_result=orientation_result.orientation_result
        )

        db.add(db_orientation_result)
        db.commit()
        db.refresh(db_orientation_result)

        return db_orientation_result

    @staticmethod
    def update(
        db: Session,
        db_orientation_result: OrientationResult,
        orientation_result: OrientationResultUpdate
    ):

        update_data = orientation_result.model_dump(
            exclude_unset=True
        )

        for key, value in update_data.items():
            setattr(
                db_orientation_result,
                key,
                value
            )

        db.commit()
        db.refresh(db_orientation_result)

        return db_orientation_result

    @staticmethod
    def delete(
        db: Session,
        db_orientation_result: OrientationResult
    ):

        db.delete(db_orientation_result)
        db.commit()