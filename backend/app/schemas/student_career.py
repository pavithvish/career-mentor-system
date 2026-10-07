from typing import Optional

from pydantic import BaseModel, ConfigDict


class StudentCareerBase(BaseModel):

    student_id: int
    career_id: int
    is_primary: bool = True


class StudentCareerCreate(
    StudentCareerBase
):
    pass


class StudentCareerUpdate(BaseModel):

    career_id: Optional[int] = None
    is_primary: Optional[bool] = None


class StudentCareerResponse(
    StudentCareerBase
):

    student_career_id: int

    model_config = ConfigDict(
        from_attributes=True
    )