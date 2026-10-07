from sqlalchemy.orm import Session

from app.repositories.student_career_repository import (
    StudentCareerRepository
)

from app.schemas.student_career import (
    StudentCareerCreate,
    StudentCareerUpdate
)


class StudentCareerService:

    @staticmethod
    def get_all_student_careers(
        db: Session
    ):

        return StudentCareerRepository.get_all(db)


    @staticmethod
    def get_student_career_by_id(
        db: Session,
        student_career_id: int
    ):

        return StudentCareerRepository.get_by_id(
            db,
            student_career_id
        )


    @staticmethod
    def get_careers_by_student(
        db: Session,
        student_id: int
    ):

        return StudentCareerRepository.get_by_student(
            db,
            student_id
        )


    @staticmethod
    def create_student_career(
        db: Session,
        student_career: StudentCareerCreate
    ):

        existing = StudentCareerRepository.get_existing(
            db,
            student_career.student_id,
            student_career.career_id
        )

        if existing:

            return None

        return StudentCareerRepository.create(
            db,
            student_career
        )


    @staticmethod
    def update_student_career(
        db: Session,
        student_career_id: int,
        student_career: StudentCareerUpdate
    ):

        db_student_career = (
            StudentCareerRepository.get_by_id(
                db,
                student_career_id
            )
        )

        if db_student_career is None:

            return None

        return StudentCareerRepository.update(
            db,
            db_student_career,
            student_career
        )


    @staticmethod
    def delete_student_career(
        db: Session,
        student_career_id: int
    ):

        db_student_career = (
            StudentCareerRepository.get_by_id(
                db,
                student_career_id
            )
        )

        if db_student_career is None:

            return False

        StudentCareerRepository.delete(
            db,
            db_student_career
        )

        return True