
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

def validate_career_profile(current_student):

    skill_count = len(current_student.skills)
    project_count = len(current_student.projects)
    certification_count = len(current_student.certifications)

    missing_requirements = []

    if skill_count < 5:
        missing_requirements.append(
            f"at least 5 skills (currently {skill_count})"
        )

    if project_count < 1:
        missing_requirements.append(
            f"at least 1 project (currently {project_count})"
        )

    if certification_count < 1:
        missing_requirements.append(
            f"at least 1 certification (currently {certification_count})"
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
    print("========== ASSESSMENT ROUTER DEBUG ==========")
    print("Student ID:", current_student.student_id)
    print("Skills:", len(current_student.skills))
    print("Projects:", len(current_student.projects))
    print("Certifications:", len(current_student.certifications))
    print("PROFILE VALIDATION IS RUNNING")
    print("=============================================")

    validate_career_profile(current_student)

    questions = QuestionService.get_random_assessment_questions(
        db,
        current_student.student_id,
        30
    )

    if questions is None:
        raise HTTPException(
            status_code=400,
            detail="Unable to generate profile-based assessment questions."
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
