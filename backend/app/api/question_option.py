
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.auth.dependencies import (
    get_current_admin,
    get_current_student_or_admin
)

from app.services.question_option_service import (
    QuestionOptionService
)

from app.schemas.question_option import (
    QuestionOptionCreate,
    QuestionOptionUpdate,
    QuestionOptionResponse
)


router = APIRouter(
    prefix="/question-options",
    tags=["Question Options"]
)


# ============================================================
# GET ALL OPTIONS - STUDENT OR ADMIN
# ============================================================

@router.get(
    "/",
    response_model=list[QuestionOptionResponse]
)
def get_options(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_student_or_admin)
):
    return QuestionOptionService.get_all_options(db)


# ============================================================
# GET OPTION BY ID - ADMIN ONLY
# ============================================================

@router.get(
    "/{option_id}",
    response_model=QuestionOptionResponse
)
def get_option(
    option_id: int,
    db: Session = Depends(get_db),
    current_admin=Depends(get_current_admin)
):
    option = QuestionOptionService.get_option_by_id(
        db,
        option_id
    )

    if option is None:
        raise HTTPException(
            status_code=404,
            detail="Question option not found."
        )

    return option


# ============================================================
# CREATE OPTION - ADMIN ONLY
# ============================================================

@router.post(
    "/",
    response_model=QuestionOptionResponse
)
def create_option(
    option: QuestionOptionCreate,
    db: Session = Depends(get_db),
    current_admin=Depends(get_current_admin)
):
    return QuestionOptionService.create_option(
        db,
        option
    )


# ============================================================
# UPDATE OPTION - ADMIN ONLY
# ============================================================

@router.put(
    "/{option_id}",
    response_model=QuestionOptionResponse
)
def update_option(
    option_id: int,
    option: QuestionOptionUpdate,
    db: Session = Depends(get_db),
    current_admin=Depends(get_current_admin)
):
    updated_option = QuestionOptionService.update_option(
        db,
        option_id,
        option
    )

    if updated_option is None:
        raise HTTPException(
            status_code=404,
            detail="Question option not found."
        )

    return updated_option


# ============================================================
# DELETE OPTION - ADMIN ONLY
# ============================================================

@router.delete(
    "/{option_id}"
)
def delete_option(
    option_id: int,
    db: Session = Depends(get_db),
    current_admin=Depends(get_current_admin)
):
    deleted = QuestionOptionService.delete_option(
        db,
        option_id
    )

    if not deleted:
        raise HTTPException(
            status_code=404,
            detail="Question option not found."
        )

    return {
        "message": "Question option deleted successfully."
    }
