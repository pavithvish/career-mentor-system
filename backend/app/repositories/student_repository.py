from sqlalchemy.orm import Session

from app.models.student import Student
from app.schemas.student import StudentCreate, StudentUpdate


class StudentRepository:

    # ============================================================
    # GET ALL STUDENTS
    # ============================================================

    @staticmethod
    def get_all(db: Session):

        return db.query(Student).all()


    # ============================================================
    # GET STUDENT BY ID
    # ============================================================

    @staticmethod
    def get_by_id(
        db: Session,
        student_id: int
    ):

        return db.query(Student).filter(
            Student.student_id == student_id
        ).first()


    # ============================================================
    # GET STUDENT BY EMAIL
    # ============================================================

    @staticmethod
    def get_by_email(
        db: Session,
        email: str
    ):

        return db.query(Student).filter(
            Student.email == email
        ).first()


    # ============================================================
    # CREATE STUDENT
    # ============================================================

    @staticmethod
    def create(
        db: Session,
        student: StudentCreate
    ):

        db_student = Student(

            full_name=student.full_name,

            matric_no=student.matric_no,

            email=student.email,

            password_hash=student.password,

            phone_number=student.phone_number,

            gender=student.gender,

            programme=student.programme,

            faculty=student.faculty,

            year_of_study=student.year_of_study,

            status=student.status
        )

        db.add(db_student)

        db.commit()

        db.refresh(db_student)

        return db_student


    # ============================================================
    # UPDATE PHONE NUMBER AND GENDER
    # ============================================================
    #
    # Used by SETTINGS.
    #
    # This function can only update fields contained inside
    # StudentUpdate:
    #
    # - phone_number
    # - gender
    #
    # Email and password are handled separately.
    # ============================================================

    @staticmethod
    def update(
        db: Session,
        db_student: Student,
        student: StudentUpdate
    ):

        update_data = student.model_dump(
            exclude_unset=True
        )

        for key, value in update_data.items():

            setattr(
                db_student,
                key,
                value
            )

        db.commit()

        db.refresh(db_student)

        return db_student


    # ============================================================
    # UPDATE PROFILE IMAGE
    # ============================================================

    @staticmethod
    def update_profile_image(
        db: Session,
        db_student: Student,
        image_path: str
    ):

        db_student.profile_image = image_path

        db.commit()

        db.refresh(db_student)

        return db_student


    # ============================================================
    # UPDATE EMAIL
    # ============================================================
    #
    # Email will ONLY be changed after OTP verification.
    #
    # Settings will call this after the OTP is successfully
    # verified.
    # ============================================================

    @staticmethod
    def update_email(
        db: Session,
        db_student: Student,
        new_email: str
    ):

        db_student.email = new_email

        db.commit()

        db.refresh(db_student)

        return db_student


    # ============================================================
    # UPDATE PASSWORD
    # ============================================================
    #
    # Password is stored as a HASH.
    # The service will hash the new password before calling this.
    # ============================================================

    @staticmethod
    def update_password(
        db: Session,
        db_student: Student,
        password_hash: str
    ):

        db_student.password_hash = password_hash

        db.commit()

        db.refresh(db_student)

        return db_student


    # ============================================================
    # DELETE STUDENT
    # ============================================================

    @staticmethod
    def delete(
        db: Session,
        db_student: Student
    ):

        db.delete(db_student)

        db.commit()