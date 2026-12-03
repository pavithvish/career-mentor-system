
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.auth.dependencies import get_current_student
from app.database.connection import get_db
from app.services.question_service import QuestionService
from app.schemas.question import (
    QuestionCreate,
    QuestionUpdate,
    QuestionResponse
)

from app.models import StudentSkill, Project, StudentCertification


router = APIRouter(
    prefix="/questions",
    tags=["Questions"]
)


# ============================================================
# GET ALL QUESTIONS
# ============================================================

@router.get(
    "/",
    response_model=list[QuestionResponse]
)
def get_questions(
    db: Session = Depends(get_db)
):
    return QuestionService.get_all_questions(db)


# ============================================================
# CHECK CAREER PROFILE REQUIREMENTS
# ============================================================

def validate_career_profile(db: Session, student_id: int):

    skill_count = db.query(StudentSkill).filter(
        StudentSkill.student_id == student_id
    ).count()

    project_count = db.query(Project).filter(
        Project.student_id == student_id
    ).count()

    certification_count = db.query(StudentCertification).filter(
        StudentCertification.student_id == student_id
    ).count()

    print("========== CAREER PROFILE VALIDATION ==========")
    print("Student ID:", student_id)
    print("Skills:", skill_count)
    print("Projects:", project_count)
    print("Certifications:", certification_count)
    print("================================================")

    missing_requirements = []

    if skill_count < 5:
        missing_requirements.append(
            f"At least 5 skills required (currently {skill_count})"
        )

    if project_count < 1:
        missing_requirements.append(
            f"At least 1 project required (currently {project_count})"
        )

    if certification_count < 1:
        missing_requirements.append(
            f"At least 1 certification required (currently {certification_count})"
        )

    if missing_requirements:
        raise HTTPException(
            status_code=400,
            detail={
                "message": "Please complete your Career Profile before starting the assessment.",
                "missing_requirements": missing_requirements,
                "current_profile": {
                    "skills": skill_count,
                    "projects": project_count,
                    "certifications": certification_count
                }
            }
        )


# ============================================================
# GET PROFILE-BASED ASSESSMENT QUESTIONS
# ============================================================

@router.get(
    "/assessment",
    response_model=list[QuestionResponse]
)
def get_assessment_questions(
    db: Session = Depends(get_db),
    current_student=Depends(get_current_student)
):

    student_id = current_student.student_id

    # Always validate the database profile first
    validate_career_profile(db, student_id)

    # Generate assessment questions only after validation
    questions = QuestionService.get_random_assessment_questions(
        db,
        student_id,
        30
    )

    if questions is None:
        raise HTTPException(
            status_code=400,
            detail=(
                "Unable to generate your assessment. "
                "There are not enough questions matching "
                "your Career Profile."
            )
        )

    return questions


# ============================================================
# GET QUESTION BY ID
# ============================================================

@router.get(
    "/{question_id}",
    response_model=QuestionResponse
)
def get_question(
    question_id: int,
    db: Session = Depends(get_db)
):

    question = QuestionService.get_question_by_id(
        db,
        question_id
    )

    if question is None:
        raise HTTPException(
            status_code=404,
            detail="Question not found."
        )

    return question


# ============================================================
# CREATE QUESTION
# ============================================================

@router.post(
    "/",
    response_model=QuestionResponse
)
def create_question(
    question: QuestionCreate,
    db: Session = Depends(get_db)
):
    return QuestionService.create_question(db, question)


# ============================================================
# UPDATE QUESTION
# ============================================================

@router.put(
    "/{question_id}",
    response_model=QuestionResponse
)
def update_question(
    question_id: int,
    question: QuestionUpdate,
    db: Session = Depends(get_db)
):

    updated_question = QuestionService.update_question(
        db,
        question_id,
        question
    )

    if updated_question is None:
        raise HTTPException(
            status_code=404,
            detail="Question not found."
        )

    return updated_question


# ============================================================
# DELETE QUESTION
# ============================================================

@router.delete("/{question_id}")
def delete_question(
    question_id: int,
    db: Session = Depends(get_db)
):

    deleted = QuestionService.delete_question(
        db,
        question_id
    )

    if not deleted:
        raise HTTPException(
            status_code=404,
            detail="Question not found."
        )

    return {
        "message": "Question deleted successfully."
    }
