from fastapi import APIRouter, Depends, HTTPException

from sqlalchemy.orm import Session

from app.database.connection import get_db

from app.services.profile_competency_mapping_service import (
    ProfileCompetencyMappingService
)

from app.schemas.profile_competency_mapping import (
    ProfileCompetencyMappingCreate,
    ProfileCompetencyMappingUpdate,
    ProfileCompetencyMappingResponse
)


router = APIRouter(
    prefix="/profile-competency-mappings",
    tags=["Profile Competency Mapping"]
)


@router.get(
    "/",
    response_model=list[ProfileCompetencyMappingResponse]
)
def get_mappings(
    db: Session = Depends(get_db)
):

    return (
        ProfileCompetencyMappingService
        .get_all_mappings(db)
    )


@router.get(
    "/competency/{competency_id}",
    response_model=list[ProfileCompetencyMappingResponse]
)
def get_mappings_by_competency(
    competency_id: int,
    db: Session = Depends(get_db)
):

    return (
        ProfileCompetencyMappingService
        .get_mappings_by_competency(
            db,
            competency_id
        )
    )


@router.get(
    "/{mapping_id}",
    response_model=ProfileCompetencyMappingResponse
)
def get_mapping(
    mapping_id: int,
    db: Session = Depends(get_db)
):

    mapping = (
        ProfileCompetencyMappingService
        .get_mapping_by_id(
            db,
            mapping_id
        )
    )

    if mapping is None:

        raise HTTPException(
            status_code=404,
            detail="Profile competency mapping not found."
        )

    return mapping


@router.post(
    "/",
    response_model=ProfileCompetencyMappingResponse
)
def create_mapping(
    mapping: ProfileCompetencyMappingCreate,
    db: Session = Depends(get_db)
):

    new_mapping = (
        ProfileCompetencyMappingService
        .create_mapping(
            db,
            mapping
        )
    )

    if new_mapping is None:

        raise HTTPException(
            status_code=400,
            detail="Keyword mapping already exists."
        )

    return new_mapping


@router.put(
    "/{mapping_id}",
    response_model=ProfileCompetencyMappingResponse
)
def update_mapping(
    mapping_id: int,
    mapping: ProfileCompetencyMappingUpdate,
    db: Session = Depends(get_db)
):

    updated_mapping = (
        ProfileCompetencyMappingService
        .update_mapping(
            db,
            mapping_id,
            mapping
        )
    )

    if updated_mapping is None:

        raise HTTPException(
            status_code=404,
            detail="Profile competency mapping not found."
        )

    return updated_mapping


@router.delete(
    "/{mapping_id}"
)
def delete_mapping(
    mapping_id: int,
    db: Session = Depends(get_db)
):

    deleted = (
        ProfileCompetencyMappingService
        .delete_mapping(
            db,
            mapping_id
        )
    )

    if not deleted:

        raise HTTPException(
            status_code=404,
            detail="Profile competency mapping not found."
        )

    return {
        "message":
            "Profile competency mapping deleted successfully."
    }