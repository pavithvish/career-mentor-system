from sqlalchemy.orm import Session

from app.repositories.student_repository import StudentRepository
from app.repositories.admin_repository import AdminRepository

from app.schemas.student import StudentCreate
from app.services.system_log_service import SystemLogService

from app.auth.hashing import (
    hash_password,
    verify_password
)

from app.auth.jwt_handler import (
    create_access_token,
    create_password_reset_token,
    verify_password_reset_token
)

from app.services.email_service import EmailService


class AuthService:

    # =========================================================
    # STUDENT REGISTRATION
    # =========================================================

    @staticmethod
    def register_student(
        db: Session,
        student: StudentCreate
    ):

        print("========== AUTH SERVICE REGISTER ==========")

        existing_student = StudentRepository.get_by_email(
            db,
            student.email.strip()
        )

        if existing_student:
            print("Student email already exists.")
            return None

        student.password = hash_password(
            student.password
        )

        # Create student
        new_student = StudentRepository.create(
            db,
            student
        )

        print("STUDENT CREATED:", new_student.student_id)

        # Create system log
        try:
            print("CREATING REGISTER SYSTEM LOG...")

            log = SystemLogService.create_log(
                db=db,
                action="REGISTER",
                category="AUTH",
                description="A new student account was registered.",
                status="SUCCESS",
                actor_id=str(new_student.student_id),
                actor_name=new_student.full_name,
                actor_role="STUDENT"
            )

            print("SYSTEM LOG CREATED:", log.log_id)

        except Exception as e:
            db.rollback()
            print("SYSTEM LOG ERROR:", repr(e))

        return new_student

    # =========================================================
    # GET STUDENT BY EMAIL
    # =========================================================

    @staticmethod
    def get_student_by_email(
        db: Session,
        email: str
    ):

        return StudentRepository.get_by_email(
            db,
            email.strip()
        )


    # =========================================================
    # GET ADMIN BY EMAIL
    # =========================================================

    @staticmethod
    def get_admin_by_email(
        db: Session,
        email: str
    ):

        return AdminRepository.get_by_email(
            db,
            email.strip()
        )


    # =========================================================
    # STUDENT LOGIN
    # =========================================================

    @staticmethod
    def login_student(
        db: Session,
        email: str,
        password: str
    ):

        print("===================================")
        print("         STUDENT LOGIN DEBUG")
        print("===================================")

        email = email.strip()

        print("Email:", repr(email))
        print("Password length:", len(password))

        # -----------------------------------------------------
        # FIND STUDENT
        # -----------------------------------------------------

        student = StudentRepository.get_by_email(
            db,
            email
        )

        print(
            "Student found:",
            student is not None
        )

        if student is None:

            print("Student not found!")
            print("===================================")

            return None

        # -----------------------------------------------------
        # VERIFY PASSWORD
        # -----------------------------------------------------

        print(
            "Password hash exists:",
            bool(student.password_hash)
        )

        password_match = verify_password(
            password,
            student.password_hash
        )

        print(
            "Password Match:",
            password_match
        )

        if not password_match:

            print(
                "Password verification failed!"
            )

            print("===================================")

            return None

        # -----------------------------------------------------
        # CREATE ACCESS TOKEN
        # -----------------------------------------------------

        access_token = create_access_token(
            data={
                "sub": student.email,
                "student_id": student.student_id
            }
        )

        print("Login successful!")

        print(
            "Student ID:",
            student.student_id
        )

        print("===================================")

        return {
            "access_token": access_token,
            "token_type": "bearer"
        }


    # =========================================================
    # FORGOT PASSWORD
    # =========================================================

    @staticmethod
    def forgot_password(
        db: Session,
        email: str
    ):

        email = email.strip()

        print("===================================")
        print("        FORGOT PASSWORD")
        print("===================================")
        print("Email:", repr(email))

        # -----------------------------------------------------
        # FIND STUDENT
        # -----------------------------------------------------

        student = StudentRepository.get_by_email(
            db,
            email
        )

        if student is None:

            print("Student not found.")
            print("===================================")

            return False

        print(
            "Student found:",
            student.student_id
        )

        # -----------------------------------------------------
        # CREATE PASSWORD RESET TOKEN
        # -----------------------------------------------------

        reset_token = create_password_reset_token(
            email=student.email,
            student_id=student.student_id
        )

        # -----------------------------------------------------
        # FRONTEND RESET PAGE
        # -----------------------------------------------------
        #
        # IMPORTANT:
        # Change this URL if your React frontend
        # runs on a different address.
        #
        # Example:
        # http://localhost:5173/reset-password?token=...
        #

        reset_link = (
            "http://localhost:5173/reset-password"
            f"?token={reset_token}"
        )

        print("Reset link created.")

        # -----------------------------------------------------
        # SEND EMAIL
        # -----------------------------------------------------

        email_sent = EmailService.send_password_reset_link(
            recipient_email=student.email,
            reset_link=reset_link
        )

        if not email_sent:

            print(
                "Failed to send password reset email."
            )

            print("===================================")

            return False

        print(
            "Password reset email sent successfully."
        )

        print("===================================")

        return True


    # =========================================================
    # RESET PASSWORD
    # =========================================================

    @staticmethod
    def reset_password(
        db: Session,
        token: str,
        new_password: str
    ):

        print("===================================")
        print("          RESET PASSWORD")
        print("===================================")

        # -----------------------------------------------------
        # BASIC PASSWORD VALIDATION
        # -----------------------------------------------------

        if not new_password or not new_password.strip():

            return (
                False,
                "Password cannot be empty."
            )

        if len(new_password) < 8:

            return (
                False,
                "Password must be at least 8 characters."
            )

        # -----------------------------------------------------
        # VERIFY RESET TOKEN
        # -----------------------------------------------------

        token_data = verify_password_reset_token(
            token
        )

        if token_data is None:

            print(
                "Invalid or expired reset token."
            )

            print("===================================")

            return (
                False,
                "This password reset link is invalid or has expired."
            )

        # -----------------------------------------------------
        # GET DATA FROM TOKEN
        # -----------------------------------------------------

        student_id = token_data.get(
            "student_id"
        )

        email = token_data.get(
            "sub"
        )

        if not student_id or not email:

            return (
                False,
                "Invalid password reset link."
            )

        # -----------------------------------------------------
        # FIND STUDENT
        # -----------------------------------------------------

        student = StudentRepository.get_by_id(
            db,
            int(student_id)
        )

        if student is None:

            return (
                False,
                "Student account was not found."
            )

        # -----------------------------------------------------
        # MAKE SURE EMAIL STILL MATCHES
        # -----------------------------------------------------

        if student.email.strip().lower() != email.strip().lower():

            return (
                False,
                "This password reset link is no longer valid."
            )

        # -----------------------------------------------------
        # HASH NEW PASSWORD
        # -----------------------------------------------------

        password_hash = hash_password(
            new_password
        )

        # -----------------------------------------------------
        # UPDATE PASSWORD
        # -----------------------------------------------------

        StudentRepository.update_password(
            db,
            student,
            password_hash
        )

        print(
            "Password successfully changed."
        )

        print(
            "Student ID:",
            student.student_id
        )

        print("===================================")

        # -----------------------------------------------------
        # SEND CONFIRMATION EMAIL
        # -----------------------------------------------------

        EmailService.send_password_changed_confirmation(
            student.email
        )

        return (
            True,
            "Your password has been successfully changed. Please log in again."
        )