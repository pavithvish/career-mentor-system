from sqlalchemy.orm import Session

from app.repositories.student_repository import StudentRepository
from app.schemas.student import StudentCreate, StudentUpdate

from app.models.student import Student
from app.models.student_skill import StudentSkill
from app.models.project import Project
from app.models.experience import Experience
from app.models.student_certification import StudentCertification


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


    # ============================================================
    # GET PROFILE COMPLETION
    # ============================================================

    @staticmethod
    def get_profile_completion(
        db: Session,
        current_student
    ):

        student_id = current_student.student_id

        checkpoints = {

            "full_name": bool(
                current_student.full_name
                and current_student.full_name.strip()
            ),

            "matric_no": bool(
                current_student.matric_no
                and current_student.matric_no.strip()
            ),

            "email": bool(
                current_student.email
                and current_student.email.strip()
            ),

            "phone_number": bool(
                current_student.phone_number
                and current_student.phone_number.strip()
            ),

            "programme": bool(
                current_student.programme
                and current_student.programme.strip()
            ),

            "faculty": bool(
                current_student.faculty
                and current_student.faculty.strip()
            ),

            "year_of_study": (
                current_student.year_of_study is not None
            ),

            "skills": db.query(StudentSkill).filter(
                StudentSkill.student_id == student_id
            ).first() is not None,

            "projects": db.query(Project).filter(
                Project.student_id == student_id
            ).first() is not None,

            "experiences": db.query(Experience).filter(
                Experience.student_id == student_id
            ).first() is not None,

            "certifications": db.query(StudentCertification).filter(
                StudentCertification.student_id == student_id
            ).first() is not None

        }

        completed_sections = sum(checkpoints.values())

        total_sections = len(checkpoints)

        completion = round(
            (completed_sections / total_sections) * 100
        )

        return {
            "completion": completion,
            "completed_sections": completed_sections,
            "total_sections": total_sections,
            "checkpoints": checkpoints
        }
