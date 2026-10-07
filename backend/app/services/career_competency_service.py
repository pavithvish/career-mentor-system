from sqlalchemy.orm import Session

from app.repositories.career_competency_repository import (
    CareerCompetencyRepository
)

from app.schemas.career_competency import (
    CareerCompetencyCreate,
    CareerCompetencyUpdate
)


class CareerCompetencyService:

    @staticmethod
    def get_all_career_competencies(
        db: Session
    ):

        return CareerCompetencyRepository.get_all(
            db
        )

    @staticmethod
    def get_career_competency_by_id(
        db: Session,
        career_competency_id: int
    ):

        return CareerCompetencyRepository.get_by_id(
            db,
            career_competency_id
        )

    @staticmethod
    def create_career_competency(
        db: Session,
        career_competency: CareerCompetencyCreate
    ):

        return CareerCompetencyRepository.create(
            db,
            career_competency
        )

    @staticmethod
    def update_career_competency(
        db: Session,
        db_career_competency,
        career_competency: CareerCompetencyUpdate
    ):

        return CareerCompetencyRepository.update(
            db,
            db_career_competency,
            career_competency
        )

    @staticmethod
    def delete_career_competency(
        db: Session,
        db_career_competency
    ):

        CareerCompetencyRepository.delete(
            db,
            db_career_competency
        )