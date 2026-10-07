from sqlalchemy.orm import Session

from app.models.career_result import CareerResult
from app.models.career import Career

from app.schemas.career_result import (
    CareerResultCreate,
    CareerResultUpdate
)


class CareerResultRepository:

    @staticmethod
    def get_all(db: Session):
        return db.query(CareerResult).all()

    @staticmethod
    def get_by_id(
        db: Session,
        career_result_id: int
    ):
        return db.query(CareerResult).filter(
            CareerResult.career_result_id
            == career_result_id
        ).first()

    @staticmethod
    def get_by_attempt(
        db: Session,
        attempt_id: int
    ):
        return (
            db.query(CareerResult, Career)
            .join(
                Career,
                CareerResult.career_id
                == Career.career_id
            )
            .filter(
                CareerResult.attempt_id
                == attempt_id
            )
            .order_by(
                CareerResult.recommendation_rank.asc()
            )
            .all()
        )

    @staticmethod
    def create(
        db: Session,
        career_result: CareerResultCreate
    ):

        db_career_result = CareerResult(
            attempt_id=career_result.attempt_id,
            career_id=career_result.career_id,
            suitability_score=career_result.suitability_score,
            recommendation_rank=career_result.recommendation_rank
        )

        db.add(db_career_result)
        db.commit()
        db.refresh(db_career_result)

        return db_career_result

    @staticmethod
    def update(
        db: Session,
        db_career_result: CareerResult,
        career_result: CareerResultUpdate
    ):

        update_data = career_result.model_dump(
            exclude_unset=True
        )

        for key, value in update_data.items():
            setattr(
                db_career_result,
                key,
                value
            )

        db.commit()
        db.refresh(db_career_result)

        return db_career_result

    @staticmethod
    def delete(
        db: Session,
        db_career_result: CareerResult
    ):

        db.delete(db_career_result)
        db.commit()