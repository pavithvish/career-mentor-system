from sqlalchemy.orm import Session

from app.models.career import Career
from app.schemas.career import CareerCreate, CareerUpdate


class CareerRepository:

    @staticmethod
    def get_all(db: Session):
        return db.query(Career).all()

    @staticmethod
    def get_by_id(db: Session, career_id: int):
        return db.query(Career).filter(
            Career.career_id == career_id
        ).first()

    @staticmethod
    def get_by_name(db: Session, career_name: str):
        return db.query(Career).filter(
            Career.career_name == career_name
        ).first()

    @staticmethod
    def create(db: Session, career: CareerCreate):

        db_career = Career(
            career_name=career.career_name,
            career_type=career.career_type,
            description=career.description,
            onet_code=career.onet_code

        )

        db.add(db_career)
        db.commit()
        db.refresh(db_career)

        return db_career

    @staticmethod
    def update(
        db: Session,
        db_career: Career,
        career: CareerUpdate
    ):

        update_data = career.model_dump(exclude_unset=True)

        for key, value in update_data.items():
            setattr(db_career, key, value)

        db.commit()
        db.refresh(db_career)

        return db_career

    @staticmethod
    def delete(
        db: Session,
        db_career: Career
    ):

        db.delete(db_career)
        db.commit()