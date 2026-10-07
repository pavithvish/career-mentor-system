from sqlalchemy.orm import Session

from app.models.career_competency import (
    CareerCompetency
)

from app.schemas.career_competency import (
    CareerCompetencyCreate,
    CareerCompetencyUpdate
)


class CareerCompetencyRepository:

    @staticmethod
    def get_all(
        db: Session
    ):

        return db.query(
            CareerCompetency
        ).all()

    @staticmethod
    def get_by_id(
        db: Session,
        career_competency_id: int
    ):

        return db.query(
            CareerCompetency
        ).filter(
            CareerCompetency.career_competency_id
            == career_competency_id
        ).first()

    @staticmethod
    def create(
        db: Session,
        career_competency: CareerCompetencyCreate
    ):

        db_career_competency = CareerCompetency(

            career_id=career_competency.career_id,

            competency_id=career_competency.competency_id,

            required_weight=career_competency.required_weight,

            required_level=career_competency.required_level
        )

        db.add(db_career_competency)
        db.commit()
        db.refresh(db_career_competency)

        return db_career_competency

    @staticmethod
    def update(
        db: Session,
        db_career_competency: CareerCompetency,
        career_competency: CareerCompetencyUpdate
    ):

        update_data = career_competency.model_dump(
            exclude_unset=True
        )

        for key, value in update_data.items():

            setattr(
                db_career_competency,
                key,
                value
            )

        db.commit()
        db.refresh(db_career_competency)

        return db_career_competency

    @staticmethod
    def delete(
        db: Session,
        db_career_competency: CareerCompetency
    ):

        db.delete(db_career_competency)
        db.commit()