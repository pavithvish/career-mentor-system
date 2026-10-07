from sqlalchemy.orm import Session

from app.repositories.question_option_repository import (
    QuestionOptionRepository
)

from app.schemas.question_option import (
    QuestionOptionCreate,
    QuestionOptionUpdate
)


class QuestionOptionService:

    @staticmethod
    def get_all_options(
        db: Session
    ):

        return QuestionOptionRepository.get_all(db)

    @staticmethod
    def get_option_by_id(
        db: Session,
        option_id: int
    ):

        return QuestionOptionRepository.get_by_id(
            db,
            option_id
        )

    @staticmethod
    def create_option(
        db: Session,
        option: QuestionOptionCreate
    ):

        return QuestionOptionRepository.create(
            db,
            option
        )

    @staticmethod
    def update_option(
        db: Session,
        option_id: int,
        option: QuestionOptionUpdate
    ):

        db_option = QuestionOptionRepository.get_by_id(
            db,
            option_id
        )

        if db_option is None:
            return None

        return QuestionOptionRepository.update(
            db,
            db_option,
            option
        )

    @staticmethod
    def delete_option(
        db: Session,
        option_id: int
    ):

        db_option = QuestionOptionRepository.get_by_id(
            db,
            option_id
        )

        if db_option is None:
            return False

        QuestionOptionRepository.delete(
            db,
            db_option
        )

        return True