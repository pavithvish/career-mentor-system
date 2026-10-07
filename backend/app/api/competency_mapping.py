from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.connection import get_db

from app.services.competency_mapping_service import (
    CompetencyMappingService
)

from app.schemas.competency_mapping import (
    CompetencyMappingCreate,
    CompetencyMappingUpdate,
    CompetencyMappingResponse
)


router = APIRouter(
    prefix="/competency-mappings",
    tags=["Competency Mappings"]
)


@router.get(
    "/",
    response_model=list[CompetencyMappingResponse]
)
def get_mappings(
    db: Session = Depends(get_db)
):

    return CompetencyMappingService.get_all_mappings(
        db
    )


@router.get(
    "/{mapping_id}",
    response_model=CompetencyMappingResponse
)
def get_mapping(
    mapping_id: int,
    db: Session = Depends(get_db)
):

    mapping = CompetencyMappingService.get_mapping_by_id(
        db,
        mapping_id
    )

    if mapping is None:

        raise HTTPException(
            status_code=404,
            detail="Mapping not found."
        )

    return mapping


@router.post(
    "/",
    response_model=CompetencyMappingResponse
)
def create_mapping(
    mapping: CompetencyMappingCreate,
    db: Session = Depends(get_db)
):

    return CompetencyMappingService.create_mapping(
        db,
        mapping
    )


@router.put(
    "/{mapping_id}",
    response_model=CompetencyMappingResponse
)
def update_mapping(
    mapping_id: int,
    mapping: CompetencyMappingUpdate,
    db: Session = Depends(get_db)
):

    updated_mapping = CompetencyMappingService.update_mapping(
        db,
        mapping_id,
        mapping
    )

    if updated_mapping is None:

        raise HTTPException(
            status_code=404,
            detail="Mapping not found."
        )

    return updated_mapping


@router.delete(
    "/{mapping_id}"
)
def delete_mapping(
    mapping_id: int,
    db: Session = Depends(get_db)
):

    deleted = CompetencyMappingService.delete_mapping(
        db,
        mapping_id
    )

    if not deleted:

        raise HTTPException(
            status_code=404,
            detail="Mapping not found."
        )

    return {
        "message": "Mapping deleted successfully."
    }