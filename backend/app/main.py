from fastapi import FastAPI

from fastapi.middleware.cors import CORSMiddleware

from app.database.connection import Base, engine
from app.models import *
from app.models import otp
# ============================================================
# API ROUTERS
# ============================================================

from app.api.student import router as student_router
from app.api.auth import router as auth_router
from app.api.career import router as career_router
from app.api.competency import router as competency_router
from app.api.admin import router as admin_router
from app.api.career_competency import router as career_competency_router
from app.api.question import router as question_router
from app.api.question_option import router as question_option_router
from app.api.competency_mapping import router as competency_mapping_router
from app.api import portfolio_api
from app.api import onet_reference
from app.api.admin import router as admin_router
from app.api.admin_settings import router as admin_settings_router
from app.api.resume import router as resume_router


from app.api.assessment_attempt import (
    router as assessment_attempt_router
)

from app.api.assessment_response import (
    router as assessment_response_router
)

from app.api.orientation_result import (
    router as orientation_result_router
)

from app.api.competency_score import (
    router as competency_score_router
)

from app.api.career_result import (
    router as career_result_router
)

from app.api.dss import router as dss_router

#from app.api.result_api import (
# #   router as result_router
#)

from app.api.profile_competency_mapping import (
    router as profile_competency_mapping_router
)


# ============================================================
# PAGE / FRONTEND ROUTES
# ============================================================

from app.routes import result
from app.routes import history
from app.routes import dashboard
from app.routes.settings import router as settings_router
from app.api.notification import router as notification_router
from app.routes.student_career import router as student_career_router
from app.routes.onet import router as onet_router
from app.routes import system_log



# ============================================================
# CREATE APP
# ============================================================

app = FastAPI(
    title="Career Mentor System API",
    version="1.0.0"
)


# ============================================================
# CORS
# ============================================================

app.add_middleware(
    CORSMiddleware,

    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
         "https://career-mentor-system.netlify.app",
    ],

    allow_credentials=True,

    allow_methods=["*"],

    allow_headers=["*"],
)


# ============================================================
# DATABASE
# ============================================================

Base.metadata.create_all(
    bind=engine
)


# ============================================================
# API ROUTES
# ============================================================

app.include_router(auth_router)

app.include_router(student_router)

app.include_router(career_router)

app.include_router(competency_router)

app.include_router(admin_router)

app.include_router(career_competency_router)

app.include_router(question_router)

app.include_router(question_option_router)

app.include_router(competency_mapping_router)

app.include_router(assessment_attempt_router)

app.include_router(assessment_response_router)

app.include_router(orientation_result_router)

app.include_router(competency_score_router)

app.include_router(career_result_router)

app.include_router(dss_router)

#app.include_router(result_router)

app.include_router(settings_router)

app.include_router(notification_router)

app.include_router( profile_competency_mapping_router)

app.include_router(portfolio_api.router)

app.include_router(onet_reference.router)

app.include_router(onet_router)

app.include_router(admin_settings_router)

app.include_router(resume_router)


# ============================================================
# PAGE ROUTES
# ============================================================

app.include_router(result.router)

app.include_router(history.router)

app.include_router(dashboard.router)

app.include_router(system_log.router)

app.include_router(student_career_router)
# ============================================================
# ROOT
# ============================================================

@app.get("/")
def root():

    return {
        "message": "Career Mentor System API is running."
    }