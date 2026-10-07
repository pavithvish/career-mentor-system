from pydantic import BaseModel, ConfigDict
from typing import Optional


class ProjectBase(BaseModel):
    project_name: str
    description: Optional[str] = None
    technologies_used: Optional[str] = None


class ProjectCreate(ProjectBase):
    student_id: int


class ProjectUpdate(BaseModel):
    project_name: Optional[str] = None
    description: Optional[str] = None
    technologies_used: Optional[str] = None


class ProjectResponse(ProjectBase):
    project_id: int
    student_id: int

    model_config = ConfigDict(from_attributes=True)