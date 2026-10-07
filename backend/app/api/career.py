from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.connection import get_db

from app.services.career_service import CareerService

from app.schemas.career import (
    CareerCreate,
    CareerUpdate,
    CareerResponse
)


router = APIRouter(
    prefix="/careers",
    tags=["Careers"]
)


@router.post(
    "/",
    response_model=CareerResponse
)
def create_career(
    career: CareerCreate,
    db: Session = Depends(get_db)
):

    new_career = CareerService.create_career(
        db,
        career
    )

    if new_career is None:
        raise HTTPException(
            status_code=400,
            detail="Career already exists."
        )

    return new_career


@router.get(
    "/",
    response_model=list[CareerResponse]
)
def read_careers(
    db: Session = Depends(get_db)
):
    return CareerService.get_all_careers(db)


@router.get(
    "/{career_id}",
    response_model=CareerResponse
)
def read_career(
    career_id: int,
    db: Session = Depends(get_db)
):

    career = CareerService.get_career_by_id(
        db,
        career_id
    )

    if career is None:
        raise HTTPException(
            status_code=404,
            detail="Career not found."
        )

    return career


@router.put(
    "/{career_id}",
    response_model=CareerResponse
)
def update_career(
    career_id: int,
    career: CareerUpdate,
    db: Session = Depends(get_db)
):

    db_career = CareerService.get_career_by_id(
        db,
        career_id
    )

    if db_career is None:
        raise HTTPException(
            status_code=404,
            detail="Career not found."
        )

    return CareerService.update_career(
        db,
        db_career,
        career
    )


@router.delete(
    "/{career_id}"
)
def delete_career(
    career_id: int,
    db: Session = Depends(get_db)
):

    db_career = CareerService.get_career_by_id(
        db,
        career_id
    )

    if db_career is None:
        raise HTTPException(
            status_code=404,
            detail="Career not found."
        )

    CareerService.delete_career(
        db,
        db_career
    )

    return {
        "message": "Career deleted successfully."
    }