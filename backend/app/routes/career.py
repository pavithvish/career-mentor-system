
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.career import Career
from app.schemas.career import (
    CareerCreate,
    CareerUpdate,
    CareerResponse
)

router = APIRouter(
    prefix="/careers",
    tags=["Careers"]
)


# GET ALL CAREERS
@router.get("/", response_model=list[CareerResponse])
def get_all_careers(db: Session = Depends(get_db)):
    return db.query(Career).order_by(Career.career_name).all()


# GET CAREER BY ID
@router.get("/{career_id}", response_model=CareerResponse)
def get_career(career_id: int, db: Session = Depends(get_db)):
    career = db.query(Career).filter(
        Career.career_id == career_id
    ).first()

    if career is None:
        raise HTTPException(
            status_code=404,
            detail="Career not found."
        )

    return career


# CREATE CAREER
@router.post("/", response_model=CareerResponse)
def create_career(
    career: CareerCreate,
    db: Session = Depends(get_db)
):
    existing = db.query(Career).filter(
        Career.career_name == career.career_name
    ).first()

    if existing:
        raise HTTPException(
            status_code=400,
            detail="Career already exists."
        )

    new_career = Career(**career.model_dump())

    db.add(new_career)
    db.commit()
    db.refresh(new_career)

    return new_career


# UPDATE CAREER
@router.put("/{career_id}", response_model=CareerResponse)
def update_career(
    career_id: int,
    career: CareerUpdate,
    db: Session = Depends(get_db)
):
    existing = db.query(Career).filter(
        Career.career_id == career_id
    ).first()

    if existing is None:
        raise HTTPException(
            status_code=404,
            detail="Career not found."
        )

    for field, value in career.model_dump(exclude_unset=True).items():
        setattr(existing, field, value)

    db.commit()
    db.refresh(existing)

    return existing


# DELETE CAREER
@router.delete("/{career_id}")
def delete_career(
    career_id: int,
    db: Session = Depends(get_db)
):
    career = db.query(Career).filter(
        Career.career_id == career_id
    ).first()

    if career is None:
        raise HTTPException(
            status_code=404,
            detail="Career not found."
        )

    db.delete(career)
    db.commit()

    return {"message": "Career deleted successfully."}
