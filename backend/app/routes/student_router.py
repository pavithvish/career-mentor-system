from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.student import Student

from fastapi import Depends
from app.auth.dependencies import get_current_student

from app.services.student_service import StudentService

router = APIRouter(
    prefix="/students",
    tags=["Students"]
)


# ============================================================
# GET STUDENT BY ID
# ============================================================
@router.get("/me")
def get_my_profile(
    current_student = Depends(get_current_student)
):
    return {
        "student_id": current_student.student_id,
        "full_name": current_student.full_name,
        "matric_no": current_student.matric_no,
        "email": current_student.email,
        "programme": current_student.programme,
        "year_of_study": current_student.year_of_study,
        "status": current_student.status
    }


# ============================================================
# GET CURRENT STUDENT PROFILE COMPLETION
# ============================================================

@router.get("/profile-completion")
def get_my_profile_completion(
    db: Session = Depends(get_db),
    current_student: Student = Depends(get_current_student)
):

    return StudentService.get_profile_completion(
        db,
        current_student
    )


@router.get("/{student_id}")
def get_student(
    student_id: int,
    db: Session = Depends(get_db)
):

    student = (
        db.query(Student)
        .filter(
            Student.student_id == student_id
        )
        .first()
    )

    if student is None:
        raise HTTPException(
            status_code=404,
            detail="Student not found."
        )

    return {
        "student_id": student.student_id,
        "full_name": student.full_name,
        "matric_no": student.matric_no,
        "email": student.email,
        "programme": student.programme,
        "year_of_study": student.year_of_study,
        "status": student.status
    }


# ============================================================
# UPDATE STUDENT
# ============================================================

@router.put("/{student_id}")
def update_student(
    student_id: int,
    data: dict,
    db: Session = Depends(get_db)
):

    student = (
        db.query(Student)
        .filter(
            Student.student_id == student_id
        )
        .first()
    )

    if student is None:
        raise HTTPException(
            status_code=404,
            detail="Student not found."
        )

    if "full_name" in data:
        student.full_name = data["full_name"]

    if "email" in data:
        student.email = data["email"]

    if "programme" in data:
        student.programme = data["programme"]

    if "year_of_study" in data:
        student.year_of_study = data["year_of_study"]

    db.commit()
    db.refresh(student)

    return {
        "student_id": student.student_id,
        "full_name": student.full_name,
        "matric_no": student.matric_no,
        "email": student.email,
        "programme": student.programme,
        "year_of_study": student.year_of_study,
        "status": student.status
    }