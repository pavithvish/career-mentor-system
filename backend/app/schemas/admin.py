from pydantic import BaseModel, EmailStr, ConfigDict


class AdminBase(BaseModel):
    admin_name: str
    admin_email: EmailStr


class AdminCreate(AdminBase):
    password: str


class AdminResponse(AdminBase):
    admin_id: int

    model_config = ConfigDict(from_attributes=True)