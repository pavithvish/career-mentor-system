from sqlalchemy.orm import Session

from app.models.competency_score import (
    CompetencyScore
)

from app.schemas.competency_score import (
    CompetencyScoreCreate,
    CompetencyScoreUpdate
)


class CompetencyScoreRepository:

    @staticmethod
    def get_all(db: Session):

        return db.query(
            CompetencyScore
        ).all()

    @staticmethod
    def get_by_id(
        db: Session,
        competency_score_id: int
    ):

        return db.query(
            CompetencyScore
        ).filter(
            CompetencyScore.competency_score_id
            == competency_score_id
        ).first()

    @staticmethod
    def create(
        db: Session,
        competency_score: CompetencyScoreCreate
    ):

        db_competency_score = CompetencyScore(

            attempt_id=competency_score.attempt_id,

            competency_id=competency_score.competency_id,

            score=competency_score.score
        )

        db.add(db_competency_score)
        db.commit()
        db.refresh(db_competency_score)

        return db_competency_score

    @staticmethod
    def update(
        db: Session,
        db_competency_score: CompetencyScore,
        competency_score: CompetencyScoreUpdate
    ):

        update_data = competency_score.model_dump(
            exclude_unset=True
        )

        for key, value in update_data.items():

            setattr(
                db_competency_score,
                key,
                value
            )

        db.commit()
        db.refresh(db_competency_score)

        return db_competency_score

    @staticmethod
    def delete(
        db: Session,
        db_competency_score: CompetencyScore
    ):

        db.delete(db_competency_score)
        db.commit()