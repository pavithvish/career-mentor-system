from sqlalchemy.orm import Session

from app.repositories.competency_repository import (
    CompetencyRepository
)

from app.schemas.competency import (
    CompetencyCreate,
    CompetencyUpdate
)


class CompetencyService:

    @staticmethod
    def get_all_competencies(
        db: Session
    ):

        return CompetencyRepository.get_all(db)

    @staticmethod
    def get_competency_by_id(
        db: Session,
        competency_id: int
    ):

        return CompetencyRepository.get_by_id(
            db,
            competency_id
        )

    @staticmethod
    def create_competency(
        db: Session,
        competency: CompetencyCreate
    ):

        existing = CompetencyRepository.get_by_name(
            db,
            competency.competency_name
        )

        if existing:
            return None

        return CompetencyRepository.create(
            db,
            competency
        )

    @staticmethod
    def update_competency(
        db: Session,
        db_competency,
        competency: CompetencyUpdate
    ):

        return CompetencyRepository.update(
            db,
            db_competency,
            competency
        )

    @staticmethod
    def delete_competency(
        db: Session,
        db_competency
    ):

        CompetencyRepository.delete(
            db,
            db_competency
        )