from sqlalchemy.orm import Session

from app.models.competency_mapping import (
    CompetencyMapping
)

from app.schemas.competency_mapping import (
    CompetencyMappingCreate,
    CompetencyMappingUpdate
)


class CompetencyMappingRepository:

    @staticmethod
    def get_all(db: Session):

        return db.query(
            CompetencyMapping
        ).all()

    @staticmethod
    def get_by_id(
        db: Session,
        mapping_id: int
    ):

        return db.query(
            CompetencyMapping
        ).filter(
            CompetencyMapping.mapping_id == mapping_id
        ).first()

    @staticmethod
    def create(
        db: Session,
        mapping: CompetencyMappingCreate
    ):

        db_mapping = CompetencyMapping(

            question_id=mapping.question_id,

            competency_id=mapping.competency_id,

            marks=mapping.marks
        )

        db.add(db_mapping)
        db.commit()
        db.refresh(db_mapping)

        return db_mapping

    @staticmethod
    def update(
        db: Session,
        db_mapping: CompetencyMapping,
        mapping: CompetencyMappingUpdate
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
        db_mapping: CompetencyMapping
    ):

        db.delete(db_mapping)
        db.commit()