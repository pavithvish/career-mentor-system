from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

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

    return QuestionService.get_all_questions(
        db
    )


# ============================================================
# GET RANDOM ASSESSMENT QUESTIONS
# ============================================================

@router.get(
    "/assessment",
    response_model=list[QuestionResponse]
)
def get_assessment_questions(
    db: Session = Depends(get_db)
):
    questions = QuestionService.get_random_assessment_questions(
        db,
        30
    )

    if questions is None:
        raise HTTPException(
            status_code=400,
            detail=(
                "Unable to generate the assessment. "
                "The system requires 10 active Section A questions "
                "and 20 active Section B questions, with "
                "2 questions for each of the 10 competencies."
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

    return QuestionService.create_question(
        db,
        question
    )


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

@router.delete(
    "/{question_id}"
)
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