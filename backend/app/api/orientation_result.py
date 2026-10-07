from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.connection import get_db

from app.services.orientation_result_service import (
    OrientationResultService
)

from app.schemas.orientation_result import (
    OrientationResultCreate,
    OrientationResultUpdate,
    OrientationResultResponse
)

router = APIRouter(
    prefix="/orientation-results",
    tags=["Orientation Results"]
)


@router.get(
    "/",
    response_model=list[OrientationResultResponse]
)
def get_results(
    db: Session = Depends(get_db)
):
    return OrientationResultService.get_all_results(db)


@router.get(
    "/{orientation_result_id}",
    response_model=OrientationResultResponse
)
def get_result(
    orientation_result_id: int,
    db: Session = Depends(get_db)
):

    result = OrientationResultService.get_result_by_id(
        db,
        orientation_result_id
    )

    if result is None:
        raise HTTPException(
            status_code=404,
            detail="Orientation Result not found."
        )

    return result


@router.post(
    "/",
    response_model=OrientationResultResponse
)
def create_result(
    orientation_result: OrientationResultCreate,
    db: Session = Depends(get_db)
):

    return OrientationResultService.create_result(
        db,
        orientation_result
    )


@router.put(
    "/{orientation_result_id}",
    response_model=OrientationResultResponse
)
def update_result(
    orientation_result_id: int,
    orientation_result: OrientationResultUpdate,
    db: Session = Depends(get_db)
):

    updated_result = OrientationResultService.update_result(
        db,
        orientation_result_id,
        orientation_result
    )

    if updated_result is None:
        raise HTTPException(
            status_code=404,
            detail="Orientation Result not found."
        )

    return updated_result


@router.delete(
    "/{orientation_result_id}"
)
def delete_result(
    orientation_result_id: int,
    db: Session = Depends(get_db)
):

    deleted = OrientationResultService.delete_result(
        db,
        orientation_result_id
    )

    if not deleted:
        raise HTTPException(
            status_code=404,
            detail="Orientation Result not found."
        )

    return {
        "message": "Orientation Result deleted successfully."
    }