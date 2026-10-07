from sqlalchemy.orm import Session

from app.models.student_career import StudentCareer

from app.schemas.student_career import (
    StudentCareerCreate,
    StudentCareerUpdate
)


class StudentCareerRepository:

    @staticmethod
    def get_all(db: Session):

        return db.query(
            StudentCareer
        ).all()


    @staticmethod
    def get_by_id(
        db: Session,
        student_career_id: int
    ):

        return db.query(
            StudentCareer
        ).filter(
            StudentCareer.student_career_id
            == student_career_id
        ).first()


    @staticmethod
    def get_by_student(
        db: Session,
        student_id: int
    ):

        return db.query(
            StudentCareer
        ).filter(
            StudentCareer.student_id
            == student_id
        ).all()


    @staticmethod
    def get_existing(
        db: Session,
        student_id: int,
        career_id: int
    ):

        return db.query(
            StudentCareer
        ).filter(
            StudentCareer.student_id == student_id,
            StudentCareer.career_id == career_id
        ).first()


    @staticmethod
    def create(
        db: Session,
        student_career: StudentCareerCreate
    ):

        db_student_career = StudentCareer(

            student_id=student_career.student_id,

            career_id=student_career.career_id,

            is_primary=student_career.is_primary
        )

        db.add(db_student_career)

        db.commit()

        db.refresh(db_student_career)

        return db_student_career


    @staticmethod
    def update(
        db: Session,
        db_student_career: StudentCareer,
        student_career: StudentCareerUpdate
    ):

        update_data = student_career.model_dump(
            exclude_unset=True
        )

        for key, value in update_data.items():

            setattr(
                db_student_career,
                key,
                value
            )

        db.commit()

        db.refresh(db_student_career)

        return db_student_career


    @staticmethod
    def delete(
        db: Session,
        db_student_career: StudentCareer
    ):

        db.delete(db_student_career)

        db.commit()