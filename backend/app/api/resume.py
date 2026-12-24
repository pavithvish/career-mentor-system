
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.auth.dependencies import get_current_student

from app.models.student import Student
from app.models.student_resume import StudentResume


router = APIRouter(
    prefix="/resume",
    tags=["Resume Builder"]
)


# ============================================================
# GET CURRENT STUDENT RESUME
# ============================================================

@router.get("/me")
def get_my_resume(
    db: Session = Depends(get_db),
    current_student: Student = Depends(get_current_student)
):

    resume = db.query(StudentResume).filter(
        StudentResume.student_id == current_student.student_id
    ).first()

    if resume:
        return {
            "resume_id": resume.resume_id,
            "resume_data": resume.resume_data,
            "source": "saved"
        }

    return {
        "resume_id": None,
        "resume_data": None,
        "source": "profile"
    }


# ============================================================
# SAVE / UPDATE CURRENT STUDENT RESUME
# ============================================================

@router.put("/me")
def save_my_resume(
    resume_data: dict,
    db: Session = Depends(get_db),
    current_student: Student = Depends(get_current_student)
):

    if not isinstance(resume_data, dict):
        raise HTTPException(
            status_code=400,
            detail="Invalid resume data."
        )

    resume = db.query(StudentResume).filter(
        StudentResume.student_id == current_student.student_id
    ).first()

    if resume:

        resume.resume_data = resume_data

    else:

        resume = StudentResume(
            student_id=current_student.student_id,
            resume_data=resume_data
        )

        db.add(resume)

    db.commit()
    db.refresh(resume)

    return {
        "message": "Resume saved successfully.",
        "resume_id": resume.resume_id,
        "resume_data": resume.resume_data
    }
