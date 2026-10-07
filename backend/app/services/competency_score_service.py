from sqlalchemy.orm import Session

from app.repositories.competency_score_repository import (
    CompetencyScoreRepository
)

from app.schemas.competency_score import (
    CompetencyScoreCreate,
    CompetencyScoreUpdate
)


class CompetencyScoreService:

    @staticmethod
    def get_all_scores(
        db: Session
    ):

        return CompetencyScoreRepository.get_all(db)

    @staticmethod
    def get_score_by_id(
        db: Session,
        competency_score_id: int
    ):

        return CompetencyScoreRepository.get_by_id(
            db,
            competency_score_id
        )

    @staticmethod
    def create_score(
        db: Session,
        competency_score: CompetencyScoreCreate
    ):

        return CompetencyScoreRepository.create(
            db,
            competency_score
        )

    @staticmethod
    def update_score(
        db: Session,
        competency_score_id: int,
        competency_score: CompetencyScoreUpdate
    ):

        db_score = CompetencyScoreRepository.get_by_id(
            db,
            competency_score_id
        )

        if db_score is None:
            return None

        return CompetencyScoreRepository.update(
            db,
            db_score,
            competency_score
        )

    @staticmethod
    def delete_score(
        db: Session,
        competency_score_id: int
    ):

        db_score = CompetencyScoreRepository.get_by_id(
            db,
            competency_score_id
        )

        if db_score is None:
            return False

        CompetencyScoreRepository.delete(
            db,
            db_score
        )

        return True