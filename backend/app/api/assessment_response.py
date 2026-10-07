from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.connection import get_db

from app.services.assessment_response_service import (
    AssessmentResponseService
)

from app.schemas.assessment_response import (
    AssessmentResponseCreate,
    AssessmentResponseUpdate,
    AssessmentResponseResponse
)

router = APIRouter(
    prefix="/assessment-responses",
    tags=["Assessment Responses"]
)


@router.get(
    "/",
    response_model=list[AssessmentResponseResponse]
)
def get_responses(
    db: Session = Depends(get_db)
):
    return AssessmentResponseService.get_all_responses(db)


@router.get(
    "/{response_id}",
    response_model=AssessmentResponseResponse
)
def get_response(
    response_id: int,
    db: Session = Depends(get_db)
):

    response = AssessmentResponseService.get_response_by_id(
        db,
        response_id
    )

    if response is None:
        raise HTTPException(
            status_code=404,
            detail="Response not found."
        )

    return response


@router.post(
    "/",
    response_model=AssessmentResponseResponse
)
def create_response(
    response: AssessmentResponseCreate,
    db: Session = Depends(get_db)
):

    return AssessmentResponseService.create_response(
        db,
        response
    )


@router.put(
    "/{response_id}",
    response_model=AssessmentResponseResponse
)
def update_response(
    response_id: int,
    response: AssessmentResponseUpdate,
    db: Session = Depends(get_db)
):

    updated_response = AssessmentResponseService.update_response(
        db,
        response_id,
        response
    )

    if updated_response is None:
        raise HTTPException(
            status_code=404,
            detail="Response not found."
        )

    return updated_response


@router.delete(
    "/{response_id}"
)
def delete_response(
    response_id: int,
    db: Session = Depends(get_db)
):

    deleted = AssessmentResponseService.delete_response(
        db,
        response_id
    )

    if not deleted:
        raise HTTPException(
            status_code=404,
            detail="Response not found."
        )

    return {
        "message": "Response deleted successfully."
    }