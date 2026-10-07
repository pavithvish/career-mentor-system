from sqlalchemy.orm import Session

from app.repositories.competency_mapping_repository import (
    CompetencyMappingRepository
)

from app.schemas.competency_mapping import (
    CompetencyMappingCreate,
    CompetencyMappingUpdate
)


class CompetencyMappingService:

    @staticmethod
    def get_all_mappings(
        db: Session
    ):

        return CompetencyMappingRepository.get_all(db)

    @staticmethod
    def get_mapping_by_id(
        db: Session,
        mapping_id: int
    ):

        return CompetencyMappingRepository.get_by_id(
            db,
            mapping_id
        )

    @staticmethod
    def create_mapping(
        db: Session,
        mapping: CompetencyMappingCreate
    ):

        return CompetencyMappingRepository.create(
            db,
            mapping
        )

    @staticmethod
    def update_mapping(
        db: Session,
        mapping_id: int,
        mapping: CompetencyMappingUpdate
    ):

        db_mapping = CompetencyMappingRepository.get_by_id(
            db,
            mapping_id
        )

        if db_mapping is None:
            return None

        return CompetencyMappingRepository.update(
            db,
            db_mapping,
            mapping
        )

    @staticmethod
    def delete_mapping(
        db: Session,
        mapping_id: int
    ):

        db_mapping = CompetencyMappingRepository.get_by_id(
            db,
            mapping_id
        )

        if db_mapping is None:
            return False

        CompetencyMappingRepository.delete(
            db,
            db_mapping
        )

        return True