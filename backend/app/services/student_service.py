from sqlalchemy.orm import Session

from app.repositories.student_repository import StudentRepository
from app.schemas.student import StudentCreate, StudentUpdate


class StudentService:

    # ============================================================
    # GET ALL STUDENTS
    # ============================================================

    @staticmethod
    def get_all_students(
        db: Session
    ):

        return StudentRepository.get_all(db)


    # ============================================================
    # GET STUDENT BY ID
    # ============================================================

    @staticmethod
    def get_student_by_id(
        db: Session,
        student_id: int
    ):

        return StudentRepository.get_by_id(
            db,
            student_id
        )


    # ============================================================
    # CREATE STUDENT
    # ============================================================

    @staticmethod
    def create_student(
        db: Session,
        student: StudentCreate
    ):

        return StudentRepository.create(
            db,
            student
        )


    # ============================================================
    # UPDATE PHONE NUMBER / GENDER
    # ============================================================
    #
    # Used by SETTINGS.
    #
    # Profile does NOT use this function.
    # ============================================================

    @staticmethod
    def update_current_student(
        db: Session,
        current_student,
        student: StudentUpdate
    ):

        return StudentRepository.update(
            db,
            current_student,
            student
        )


    # ============================================================
    # UPDATE PROFILE IMAGE
    # ============================================================

    @staticmethod
    def update_profile_image(
        db: Session,
        current_student,
        image_path: str
    ):

        return StudentRepository.update_profile_image(
            db,
            current_student,
            image_path
        )


    # ============================================================
    # DELETE STUDENT
    # ============================================================

    @staticmethod
    def delete_student(
        db: Session,
        db_student
    ):

        StudentRepository.delete(
            db,
            db_student
        )