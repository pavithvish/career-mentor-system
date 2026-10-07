from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.connection import get_db

from app.services.student_career_service import (
    StudentCareerService
)

from app.schemas.student_career import (
    StudentCareerCreate,
    StudentCareerUpdate,
    StudentCareerResponse
)


router = APIRouter(
    prefix="/student-careers",
    tags=["Student Careers"]
)


# ============================================================
# GET ALL STUDENT CAREERS
# ============================================================

@router.get(
    "/",
    response_model=list[StudentCareerResponse]
)
def get_student_careers(
    db: Session = Depends(get_db)
):

    return StudentCareerService.get_all_student_careers(db)


# ============================================================
# GET STUDENT CAREER BY ID
# ============================================================

@router.get(
    "/{student_career_id}",
    response_model=StudentCareerResponse
)
def get_student_career(
    student_career_id: int,
    db: Session = Depends(get_db)
):

    student_career = (
        StudentCareerService.get_student_career_by_id(
            db,
            student_career_id
        )
    )

    if student_career is None:

        raise HTTPException(
            status_code=404,
            detail="Student career not found."
        )

    return student_career


# ============================================================
# GET CAREERS FOR A STUDENT
# ============================================================

@router.get(
    "/student/{student_id}",
    response_model=list[StudentCareerResponse]
)
def get_student_careers_by_student(
    student_id: int,
    db: Session = Depends(get_db)
):

    return (
        StudentCareerService
        .get_careers_by_student(
            db,
            student_id
        )
    )


# ============================================================
# CREATE STUDENT CAREER
# ============================================================

@router.post(
    "/",
    response_model=StudentCareerResponse
)
def create_student_career(
    student_career: StudentCareerCreate,
    db: Session = Depends(get_db)
):

    new_student_career = (
        StudentCareerService
        .create_student_career(
            db,
            student_career
        )
    )

    if new_student_career is None:

        raise HTTPException(
            status_code=400,
            detail="Student career already exists."
        )

    return new_student_career


# ============================================================
# UPDATE STUDENT CAREER
# ============================================================

@router.put(
    "/{student_career_id}",
    response_model=StudentCareerResponse
)
def update_student_career(
    student_career_id: int,
    student_career: StudentCareerUpdate,
    db: Session = Depends(get_db)
):

    updated_student_career = (
        StudentCareerService
        .update_student_career(
            db,
            student_career_id,
            student_career
        )
    )

    if updated_student_career is None:

        raise HTTPException(
            status_code=404,
            detail="Student career not found."
        )

    return updated_student_career


# ============================================================
# DELETE STUDENT CAREER
# ============================================================

@router.delete(
    "/{student_career_id}"
)
def delete_student_career(
    student_career_id: int,
    db: Session = Depends(get_db)
):

    deleted = (
        StudentCareerService
        .delete_student_career(
            db,
            student_career_id
        )
    )

    if not deleted:

        raise HTTPException(
            status_code=404,
            detail="Student career not found."
        )

    return {
        "message": "Student career deleted successfully."
    }