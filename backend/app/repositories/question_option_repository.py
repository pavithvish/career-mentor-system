from sqlalchemy.orm import Session

from app.models.question_option import QuestionOption

from app.schemas.question_option import (
    QuestionOptionCreate,
    QuestionOptionUpdate
)


class QuestionOptionRepository:

    @staticmethod
    def get_all(db: Session):

        return db.query(
            QuestionOption
        ).all()

    @staticmethod
    def get_by_id(
        db: Session,
        option_id: int
    ):

        return db.query(
            QuestionOption
        ).filter(
            QuestionOption.option_id == option_id
        ).first()

    @staticmethod
    def create(
        db: Session,
        option: QuestionOptionCreate
    ):

        db_option = QuestionOption(

            question_id=option.question_id,

            option_label=option.option_label,

            option_text=option.option_text,

            technical_score=option.technical_score,

            management_score=option.management_score,

            competency_score=option.competency_score
        )

        db.add(db_option)
        db.commit()
        db.refresh(db_option)

        return db_option

    @staticmethod
    def update(
        db: Session,
        db_option: QuestionOption,
        option: QuestionOptionUpdate
    ):

        update_data = option.model_dump(
            exclude_unset=True
        )

        for key, value in update_data.items():

            setattr(
                db_option,
                key,
                value
            )

        db.commit()
        db.refresh(db_option)

        return db_option

    @staticmethod
    def delete(
        db: Session,
        db_option: QuestionOption
    ):

        db.delete(db_option)
        db.commit()