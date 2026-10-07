from fastapi import APIRouter, Depends, HTTPException

from sqlalchemy.orm import Session

from app.database.connection import get_db

from app.services.career_result_service import (
    CareerResultService
)

from app.schemas.career_result import (
    CareerResultCreate,
    CareerResultUpdate,
    CareerResultResponse
)


router = APIRouter(
    prefix="/career-results",
    tags=["Career Results"]
)


# =====================================================
# GET ALL CAREER RESULTS
# =====================================================

@router.get(
    "/",
    response_model=list[CareerResultResponse]
)
def get_results(
    db: Session = Depends(get_db)
):

    return CareerResultService.get_all_results(
        db
    )


# =====================================================
# GET CAREER RESULTS FOR ONE ATTEMPT
# =====================================================

@router.get(
    "/attempt/{attempt_id}"
)
def get_results_by_attempt(
    attempt_id: int,
    db: Session = Depends(get_db)
):

    results = (
        CareerResultService.get_results_by_attempt(
            db,
            attempt_id
        )
    )

    if not results:
        raise HTTPException(
            status_code=404,
            detail="No career recommendations found for this attempt."
        )

    return [
        {
            "career_result_id":
                career_result.career_result_id,

            "attempt_id":
                career_result.attempt_id,

            "career_id":
                career_result.career_id,

            "career_name":
                career.career_name,

            "career_type":
                career.career_type,

            "description":
                career.description,

            "suitability_score":
                float(
                    career_result.suitability_score
                ),

            "recommendation_rank":
                career_result.recommendation_rank
        }

        for career_result, career in results
    ]


# =====================================================
# GET ONE CAREER RESULT
# =====================================================

@router.get(
    "/{career_result_id}",
    response_model=CareerResultResponse
)
def get_result(
    career_result_id: int,
    db: Session = Depends(get_db)
):

    result = (
        CareerResultService.get_result_by_id(
            db,
            career_result_id
        )
    )

    if result is None:
        raise HTTPException(
            status_code=404,
            detail="Career Result not found."
        )

    return result


# =====================================================
# CREATE CAREER RESULT
# =====================================================

@router.post(
    "/",
    response_model=CareerResultResponse
)
def create_result(
    career_result: CareerResultCreate,
    db: Session = Depends(get_db)
):

    return CareerResultService.create_result(
        db,
        career_result
    )


# =====================================================
# UPDATE CAREER RESULT
# =====================================================

@router.put(
    "/{career_result_id}",
    response_model=CareerResultResponse
)
def update_result(
    career_result_id: int,
    career_result: CareerResultUpdate,
    db: Session = Depends(get_db)
):

    updated_result = (
        CareerResultService.update_result(
            db,
            career_result_id,
            career_result
        )
    )

    if updated_result is None:
        raise HTTPException(
            status_code=404,
            detail="Career Result not found."
        )

    return updated_result


# =====================================================
# DELETE CAREER RESULT
# =====================================================

@router.delete(
    "/{career_result_id}"
)
def delete_result(
    career_result_id: int,
    db: Session = Depends(get_db)
):

    deleted = (
        CareerResultService.delete_result(
            db,
            career_result_id
        )
    )

    if not deleted:
        raise HTTPException(
            status_code=404,
            detail="Career Result not found."
        )

    return {
        "message":
            "Career Result deleted successfully."
    }