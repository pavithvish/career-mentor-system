from fastapi.security import OAuth2PasswordBearer


student_oauth2_scheme = OAuth2PasswordBearer(
    tokenUrl="/auth/login",
    scheme_name="StudentOAuth2PasswordBearer"
)


admin_oauth2_scheme = OAuth2PasswordBearer(
    tokenUrl="/admins/login",
    scheme_name="AdminOAuth2PasswordBearer"
)