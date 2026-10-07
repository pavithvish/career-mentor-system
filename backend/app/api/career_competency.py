from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.connection import get_db

from app.services.career_competency_service import (
    CareerCompetencyService
)

from app.schemas.career_competency import (
    CareerCompetencyCreate,
    CareerCompetencyUpdate,
    CareerCompetencyResponse
)


router = APIRouter(
    prefix="/career-competencies",
    tags=["Career Competencies"]
)


@router.post(
    "/",
    response_model=CareerCompetencyResponse
)
def create_career_competency(
    career_competency: CareerCompetencyCreate,
    db: Session = Depends(get_db)
):

    return CareerCompetencyService.create_career_competency(
        db,
        career_competency
    )


@router.get(
    "/",
    response_model=list[CareerCompetencyResponse]
)
def read_career_competencies(
    db: Session = Depends(get_db)
):

    return CareerCompetencyService.get_all_career_competencies(
        db
    )


@router.get(
    "/{career_competency_id}",
    response_model=CareerCompetencyResponse
)
def read_career_competency(
    career_competency_id: int,
    db: Session = Depends(get_db)
):

    career_competency = (
        CareerCompetencyService
        .get_career_competency_by_id(
            db,
            career_competency_id
        )
    )

    if career_competency is None:

        raise HTTPException(
            status_code=404,
            detail="Career competency not found."
        )

    return career_competency


@router.put(
    "/{career_competency_id}",
    response_model=CareerCompetencyResponse
)
def update_career_competency(
    career_competency_id: int,
    career_competency: CareerCompetencyUpdate,
    db: Session = Depends(get_db)
):

    db_career_competency = (
        CareerCompetencyService
        .get_career_competency_by_id(
            db,
            career_competency_id
        )
    )

    if db_career_competency is None:

        raise HTTPException(
            status_code=404,
            detail="Career competency not found."
        )

    return CareerCompetencyService.update_career_competency(
        db,
        db_career_competency,
        career_competency
    )


@router.delete(
    "/{career_competency_id}"
)
def delete_career_competency(
    career_competency_id: int,
    db: Session = Depends(get_db)
):

    db_career_competency = (
        CareerCompetencyService
        .get_career_competency_by_id(
            db,
            career_competency_id
        )
    )

    if db_career_competency is None:

        raise HTTPException(
            status_code=404,
            detail="Career competency not found."
        )

    CareerCompetencyService.delete_career_competency(
        db,
        db_career_competency
    )

    return {
        "message": "Career competency deleted successfully."
    }