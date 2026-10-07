from sqlalchemy.orm import Session

from app.repositories.career_repository import CareerRepository
from app.schemas.career import CareerCreate, CareerUpdate


class CareerService:

    @staticmethod
    def get_all_careers(db: Session):
        return CareerRepository.get_all(db)

    @staticmethod
    def get_career_by_id(db: Session, career_id: int):
        return CareerRepository.get_by_id(db, career_id)

    @staticmethod
    def create_career(db: Session, career: CareerCreate):

        existing = CareerRepository.get_by_name(
            db,
            career.career_name
        )

        if existing:
            return None

        return CareerRepository.create(
            db,
            career
        )

    @staticmethod
    def update_career(
        db: Session,
        db_career,
        career: CareerUpdate
    ):
        return CareerRepository.update(
            db,
            db_career,
            career
        )

    @staticmethod
    def delete_career(
        db: Session,
        db_career
    ):
        CareerRepository.delete(
            db,
            db_career
        )