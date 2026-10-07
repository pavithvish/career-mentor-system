from datetime import date
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


# ============================================================
# EXPERIENCE BASE
# ============================================================

class ExperienceBase(BaseModel):

    company_name: str = Field(
        ...,
        min_length=1,
        max_length=150,
        description="Company or organisation name."
    )

    position: str = Field(
        ...,
        min_length=1,
        max_length=150,
        description="Position or job title."
    )

    start_date: date = Field(
        ...,
        description="Experience start date."
    )

    end_date: date = Field(
        ...,
        description="Experience end date."
    )

    description: Optional[str] = Field(
        default=None,
        max_length=300,
        description="Description of responsibilities or work performed. Maximum 300 characters."
    )

    # ========================================================
    # VALIDATE COMPANY NAME
    # ========================================================

    @field_validator("company_name")
    @classmethod
    def validate_company_name(cls, value: str) -> str:

        value = value.strip()

        if not value:
            raise ValueError(
                "Company / Organisation is required."
            )

        return value

    # ========================================================
    # VALIDATE POSITION
    # ========================================================

    @field_validator("position")
    @classmethod
    def validate_position(cls, value: str) -> str:

        value = value.strip()

        if not value:
            raise ValueError(
                "Position is required."
            )

        return value

    # ========================================================
    # VALIDATE DESCRIPTION
    # ========================================================

    @field_validator("description")
    @classmethod
    def validate_description(
        cls,
        value: Optional[str]
    ) -> Optional[str]:

        if value is None:
            return None

        value = value.strip()

        if not value:
            return None

        if len(value) > 300:
            raise ValueError(
                "Description must not exceed 300 characters."
            )

        return value

    # ========================================================
    # VALIDATE DATE RANGE
    # ========================================================

    @model_validator(mode="after")
    def validate_date_range(self):

        if self.end_date < self.start_date:
            raise ValueError(
                "End date cannot be earlier than start date."
            )

        return self


# ============================================================
# CREATE EXPERIENCE
# ============================================================

class ExperienceCreate(ExperienceBase):
    pass


# ============================================================
# UPDATE EXPERIENCE
# ============================================================

class ExperienceUpdate(BaseModel):

    company_name: Optional[str] = Field(
        default=None,
        min_length=1,
        max_length=150
    )

    position: Optional[str] = Field(
        default=None,
        min_length=1,
        max_length=150
    )

    start_date: Optional[date] = None

    end_date: Optional[date] = None

    description: Optional[str] = Field(
        default=None,
        max_length=300
    )

    # ========================================================
    # VALIDATE COMPANY
    # ========================================================

    @field_validator("company_name")
    @classmethod
    def validate_company_name(
        cls,
        value: Optional[str]
    ) -> Optional[str]:

        if value is None:
            return None

        value = value.strip()

        if not value:
            raise ValueError(
                "Company / Organisation cannot be empty."
            )

        return value

    # ========================================================
    # VALIDATE POSITION
    # ========================================================

    @field_validator("position")
    @classmethod
    def validate_position(
        cls,
        value: Optional[str]
    ) -> Optional[str]:

        if value is None:
            return None

        value = value.strip()

        if not value:
            raise ValueError(
                "Position cannot be empty."
            )

        return value

    # ========================================================
    # VALIDATE DESCRIPTION
    # ========================================================

    @field_validator("description")
    @classmethod
    def validate_description(
        cls,
        value: Optional[str]
    ) -> Optional[str]:

        if value is None:
            return None

        value = value.strip()

        if not value:
            return None

        if len(value) > 300:
            raise ValueError(
                "Description must not exceed 300 characters."
            )

        return value

    # ========================================================
    # VALIDATE DATE RANGE
    # ========================================================

    @model_validator(mode="after")
    def validate_date_range(self):

        # Only validate when both dates are supplied.
        if (
            self.start_date is not None
            and self.end_date is not None
        ):
            if self.end_date < self.start_date:
                raise ValueError(
                    "End date cannot be earlier than start date."
                )

        return self


# ============================================================
# RESPONSE
# ============================================================

class ExperienceResponse(ExperienceBase):

    experience_id: int

    student_id: int

    model_config = ConfigDict(
        from_attributes=True
    )