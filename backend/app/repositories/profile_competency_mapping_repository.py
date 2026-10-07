from sqlalchemy.orm import Session

from app.models.profile_competency_mapping import (
    ProfileCompetencyMapping
)

from app.schemas.profile_competency_mapping import (
    ProfileCompetencyMappingCreate,
    ProfileCompetencyMappingUpdate
)


class ProfileCompetencyMappingRepository:

    @staticmethod
    def get_all(db: Session):

        return (
            db.query(ProfileCompetencyMapping)
            .all()
        )

    @staticmethod
    def get_by_id(
        db: Session,
        mapping_id: int
    ):

        return (
            db.query(ProfileCompetencyMapping)
            .filter(
                ProfileCompetencyMapping.mapping_id
                == mapping_id
            )
            .first()
        )

    @staticmethod
    def get_by_keyword(
        db: Session,
        keyword: str
    ):

        return (
            db.query(ProfileCompetencyMapping)
            .filter(
                ProfileCompetencyMapping.keyword
                == keyword
            )
            .first()
        )

    @staticmethod
    def get_by_competency(
        db: Session,
        competency_id: int
    ):

        return (
            db.query(ProfileCompetencyMapping)
            .filter(
                ProfileCompetencyMapping.competency_id
                == competency_id
            )
            .all()
        )

    @staticmethod
    def create(
        db: Session,
        mapping: ProfileCompetencyMappingCreate
    ):

        db_mapping = ProfileCompetencyMapping(
            keyword=mapping.keyword,
            competency_id=mapping.competency_id,
            source_type=mapping.source_type,
            weight=mapping.weight,
            status=mapping.status
        )

        db.add(db_mapping)

        db.commit()

        db.refresh(db_mapping)

        return db_mapping

    @staticmethod
    def update(
        db: Session,
        db_mapping: ProfileCompetencyMapping,
        mapping: ProfileCompetencyMappingUpdate
    ):

        update_data = mapping.model_dump(
            exclude_unset=True
        )

        for key, value in update_data.items():

            setattr(
                db_mapping,
                key,
                value
            )

        db.commit()

        db.refresh(db_mapping)

        return db_mapping

    @staticmethod
    def delete(
        db: Session,
        db_mapping: ProfileCompetencyMapping
    ):

        db.delete(db_mapping)

        db.commit()