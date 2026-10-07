from sqlalchemy.orm import Session

from app.repositories.orientation_result_repository import (
    OrientationResultRepository
)

from app.schemas.orientation_result import (
    OrientationResultCreate,
    OrientationResultUpdate
)


class OrientationResultService:

    @staticmethod
    def get_all_results(db: Session):
        return OrientationResultRepository.get_all(db)

    @staticmethod
    def get_result_by_id(
        db: Session,
        orientation_result_id: int
    ):
        return OrientationResultRepository.get_by_id(
            db,
            orientation_result_id
        )

    @staticmethod
    def create_result(
        db: Session,
        orientation_result: OrientationResultCreate
    ):
        return OrientationResultRepository.create(
            db,
            orientation_result
        )

    @staticmethod
    def update_result(
        db: Session,
        orientation_result_id: int,
        orientation_result: OrientationResultUpdate
    ):

        db_result = OrientationResultRepository.get_by_id(
            db,
            orientation_result_id
        )

        if db_result is None:
            return None

        return OrientationResultRepository.update(
            db,
            db_result,
            orientation_result
        )

    @staticmethod
    def delete_result(
        db: Session,
        orientation_result_id: int
    ):

        db_result = OrientationResultRepository.get_by_id(
            db,
            orientation_result_id
        )

        if db_result is None:
            return False

        OrientationResultRepository.delete(
            db,
            db_result
        )

        return True