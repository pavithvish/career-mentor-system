from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.connection import get_db

from app.services.competency_service import (
    CompetencyService
)

from app.schemas.competency import (
    CompetencyCreate,
    CompetencyUpdate,
    CompetencyResponse
)


router = APIRouter(
    prefix="/competencies",
    tags=["Competencies"]
)


@router.post(
    "/",
    response_model=CompetencyResponse
)
def create_competency(
    competency: CompetencyCreate,
    db: Session = Depends(get_db)
):

    new_competency = CompetencyService.create_competency(
        db,
        competency
    )

    if new_competency is None:

        raise HTTPException(
            status_code=400,
            detail="Competency already exists."
        )

    return new_competency


@router.get(
    "/",
    response_model=list[CompetencyResponse]
)
def read_competencies(
    db: Session = Depends(get_db)
):

    return CompetencyService.get_all_competencies(
        db
    )


@router.get(
    "/{competency_id}",
    response_model=CompetencyResponse
)
def read_competency(
    competency_id: int,
    db: Session = Depends(get_db)
):

    competency = CompetencyService.get_competency_by_id(
        db,
        competency_id
    )

    if competency is None:

        raise HTTPException(
            status_code=404,
            detail="Competency not found."
        )

    return competency


@router.put(
    "/{competency_id}",
    response_model=CompetencyResponse
)
def update_competency(
    competency_id: int,
    competency: CompetencyUpdate,
    db: Session = Depends(get_db)
):

    db_competency = CompetencyService.get_competency_by_id(
        db,
        competency_id
    )

    if db_competency is None:

        raise HTTPException(
            status_code=404,
            detail="Competency not found."
        )

    return CompetencyService.update_competency(
        db,
        db_competency,
        competency
    )


@router.delete(
    "/{competency_id}"
)
def delete_competency(
    competency_id: int,
    db: Session = Depends(get_db)
):

    db_competency = CompetencyService.get_competency_by_id(
        db,
        competency_id
    )

    if db_competency is None:

        raise HTTPException(
            status_code=404,
            detail="Competency not found."
        )

    CompetencyService.delete_competency(
        db,
        db_competency
    )

    return {
        "message": "Competency deleted successfully."
    }