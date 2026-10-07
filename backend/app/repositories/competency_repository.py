from sqlalchemy.orm import Session

from app.models.competency import Competency

from app.schemas.competency import (
    CompetencyCreate,
    CompetencyUpdate
)


class CompetencyRepository:

    @staticmethod
    def get_all(db: Session):

        return db.query(
            Competency
        ).all()

    @staticmethod
    def get_by_id(
        db: Session,
        competency_id: int
    ):

        return db.query(
            Competency
        ).filter(
            Competency.competency_id == competency_id
        ).first()

    @staticmethod
    def get_by_name(
        db: Session,
        competency_name: str
    ):

        return db.query(
            Competency
        ).filter(
            Competency.competency_name == competency_name
        ).first()

    @staticmethod
    def create(
        db: Session,
        competency: CompetencyCreate
    ):

        db_competency = Competency(

            competency_name=competency.competency_name,

            category=competency.category,

            description=competency.description
        )

        db.add(db_competency)
        db.commit()
        db.refresh(db_competency)

        return db_competency

    @staticmethod
    def update(
        db: Session,
        db_competency: Competency,
        competency: CompetencyUpdate
    ):

        update_data = competency.model_dump(
            exclude_unset=True
        )

        for key, value in update_data.items():

            setattr(
                db_competency,
                key,
                value
            )

        db.commit()
        db.refresh(db_competency)

        return db_competency

    @staticmethod
    def delete(
        db: Session,
        db_competency: Competency
    ):

        db.delete(db_competency)
        db.commit()