from pydantic import BaseModel, ConfigDict
from typing import Optional


class CertificationBase(BaseModel):
    certification_name: str


class CertificationCreate(CertificationBase):
    pass


class CertificationUpdate(BaseModel):
    certification_name: Optional[str] = None


class CertificationResponse(CertificationBase):
    certification_id: int

    model_config = ConfigDict(from_attributes=True)