from sqlalchemy.orm import Session

from app.models.student import Student


class SettingsRepository:

    # ============================================================
    # GET STUDENT BY ID
    # ============================================================

    @staticmethod
    def get_student_by_id(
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
    def get_student_by_email(
        db: Session,
        email: str
    ):

        return db.query(Student).filter(
            Student.email == email
        ).first()


    # ============================================================
    # UPDATE PHONE NUMBER
    # ============================================================

    @staticmethod
    def update_phone_number(
        db: Session,
        student: Student,
        phone_number: str
    ):

        student.phone_number = phone_number

        db.commit()
        db.refresh(student)

        return student


    # ============================================================
    # UPDATE GENDER
    # ============================================================

    @staticmethod
    def update_gender(
        db: Session,
        student: Student,
        gender: str
    ):

        student.gender = gender

        db.commit()
        db.refresh(student)

        return student


    # ============================================================
    # UPDATE EMAIL
    # ============================================================
    # Email should ONLY be changed after OTP verification.
    # The service will perform the OTP/security checks before
    # calling this method.
    # ============================================================

    @staticmethod
    def update_email(
        db: Session,
        student: Student,
        new_email: str
    ):

        student.email = new_email

        db.commit()
        db.refresh(student)

        return student


    # ============================================================
    # UPDATE PASSWORD
    # ============================================================
    # The password must already be hashed before calling this
    # repository method.
    # ============================================================

    @staticmethod
    def update_password(
        db: Session,
        student: Student,
        password_hash: str
    ):

        student.password_hash = password_hash

        db.commit()
        db.refresh(student)

        return student