from sqlalchemy.orm import Session

from app.repositories.career_result_repository import (
    CareerResultRepository
)

from app.schemas.career_result import (
    CareerResultCreate,
    CareerResultUpdate
)


class CareerResultService:

    @staticmethod
    def get_all_results(
        db: Session
    ):
        return CareerResultRepository.get_all(
            db
        )

    @staticmethod
    def get_result_by_id(
        db: Session,
        career_result_id: int
    ):
        return CareerResultRepository.get_by_id(
            db,
            career_result_id
        )

    @staticmethod
    def get_results_by_attempt(
        db: Session,
        attempt_id: int
    ):
        return CareerResultRepository.get_by_attempt(
            db,
            attempt_id
        )

    @staticmethod
    def create_result(
        db: Session,
        career_result: CareerResultCreate
    ):
        return CareerResultRepository.create(
            db,
            career_result
        )

    @staticmethod
    def update_result(
        db: Session,
        career_result_id: int,
        career_result: CareerResultUpdate
    ):

        db_result = (
            CareerResultRepository.get_by_id(
                db,
                career_result_id
            )
        )

        if db_result is None:
            return None

        return CareerResultRepository.update(
            db,
            db_result,
            career_result
        )

    @staticmethod
    def delete_result(
        db: Session,
        career_result_id: int
    ):

        db_result = (
            CareerResultRepository.get_by_id(
                db,
                career_result_id
            )
        )

        if db_result is None:
            return False

        CareerResultRepository.delete(
            db,
            db_result
        )

        return True