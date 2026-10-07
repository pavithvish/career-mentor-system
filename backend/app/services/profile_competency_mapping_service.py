from sqlalchemy.orm import Session

from app.repositories.profile_competency_mapping_repository import (
    ProfileCompetencyMappingRepository
)

from app.schemas.profile_competency_mapping import (
    ProfileCompetencyMappingCreate,
    ProfileCompetencyMappingUpdate
)


class ProfileCompetencyMappingService:

    @staticmethod
    def get_all_mappings(db: Session):

        return ProfileCompetencyMappingRepository.get_all(db)

    @staticmethod
    def get_mapping_by_id(
        db: Session,
        mapping_id: int
    ):

        return ProfileCompetencyMappingRepository.get_by_id(
            db,
            mapping_id
        )

    @staticmethod
    def get_mappings_by_competency(
        db: Session,
        competency_id: int
    ):

        return ProfileCompetencyMappingRepository.get_by_competency(
            db,
            competency_id
        )

    @staticmethod
    def create_mapping(
        db: Session,
        mapping: ProfileCompetencyMappingCreate
    ):

        existing = ProfileCompetencyMappingRepository.get_by_keyword(
            db,
            mapping.keyword
        )

        if existing:
            return None

        return ProfileCompetencyMappingRepository.create(
            db,
            mapping
        )

    @staticmethod
    def update_mapping(
        db: Session,
        mapping_id: int,
        mapping: ProfileCompetencyMappingUpdate
    ):

        db_mapping = ProfileCompetencyMappingRepository.get_by_id(
            db,
            mapping_id
        )

        if db_mapping is None:
            return None

        return ProfileCompetencyMappingRepository.update(
            db,
            db_mapping,
            mapping
        )

    @staticmethod
    def delete_mapping(
        db: Session,
        mapping_id: int
    ):

        db_mapping = ProfileCompetencyMappingRepository.get_by_id(
            db,
            mapping_id
        )

        if db_mapping is None:
            return False

        ProfileCompetencyMappingRepository.delete(
            db,
            db_mapping
        )

        return True