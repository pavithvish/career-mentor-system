# ============================================================
# PORTFOLIO API
# ============================================================

from datetime import date
import json
import re
from urllib.parse import urlparse
from urllib.request import Request, urlopen

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import and_
from sqlalchemy.orm import Session

from app.database.connection import get_db

from app.models.skill import Skill
from app.models.student_skill import StudentSkill

from app.models.project import Project

from app.models.experience import Experience

from app.models.certification import Certification
from app.models.student_certification import StudentCertification

from app.models.student import Student


# ============================================================
# ROUTER
# ============================================================

router = APIRouter(
    prefix="/portfolio",
    tags=["Career Portfolio"]
)


# ============================================================
# REQUEST MODELS
# ============================================================

class SkillCreate(BaseModel):
    skill_name: str = Field(..., min_length=1, max_length=100)
    proficiency_level: str = Field(default="Beginner", max_length=20)


VALID_PROFICIENCY_LEVELS = {
    "Beginner",
    "Intermediate",
    "Advanced",
}


def validate_proficiency_level(level: str) -> str:
    level = (level or "").strip()

    if level not in VALID_PROFICIENCY_LEVELS:
        raise HTTPException(
            status_code=400,
            detail="Proficiency level must be Beginner, Intermediate, or Advanced."
        )

    return level


class ProjectCreate(BaseModel):
    project_name: str = Field(..., min_length=1, max_length=150)
    description: str | None = Field(default=None, max_length=300)
    technologies_used: str | None = Field(default=None, max_length=150)


class ExperienceCreate(BaseModel):
    has_experience: bool = True
    company_name: str | None = Field(default=None, max_length=100)
    position: str | None = Field(default=None, max_length=100)
    duration: str | None = Field(default=None, max_length=50)
    description: str | None = Field(default=None, max_length=300)


class CertificationCreate(BaseModel):
    certification_name: str = Field(..., min_length=1, max_length=150)
    certificate_type: str = Field(default="PARTICIPATION", max_length=30)
    issuer: str | None = Field(default=None, max_length=100)
    issue_date: date | None = None
    credential_id: str | None = Field(default=None, max_length=150)
    credly_url: str | None = Field(default=None, max_length=500)


# ============================================================
# STUDENT CHECK
# ============================================================

def check_student(
    student_id: int,
    db: Session
):

    student = (
        db.query(Student)
        .filter(
            Student.student_id == student_id
        )
        .first()
    )

    if not student:

        raise HTTPException(
            status_code=404,
            detail="Student not found."
        )

    return student


# ============================================================
# SKILL NORMALIZATION
# ============================================================

def normalize_skill_name(
    skill_name: str
) -> str:

    name = " ".join(
        skill_name.strip().split()
    )

    if not name:
        return ""

    key = (
        name
        .lower()
        .replace("_", " ")
        .strip()
    )

    known_names = {

        # Programming
        "python": "Python",
        "java": "Java",

        "javascript": "JavaScript",
        "js": "JavaScript",

        "typescript": "TypeScript",
        "ts": "TypeScript",

        "c": "C",
        "c++": "C++",
        "cpp": "C++",

        "c#": "C#",
        "c sharp": "C#",

        "php": "PHP",

        # Database
        "sql": "SQL",
        "mysql": "MySQL",
        "postgres": "PostgreSQL",
        "postgresql": "PostgreSQL",
        "mongodb": "MongoDB",
        "sqlite": "SQLite",

        # Web
        "html": "HTML",
        "html5": "HTML5",

        "css": "CSS",
        "css3": "CSS3",

        "react": "React",
        "react js": "React.js",
        "reactjs": "React.js",

        "next js": "Next.js",
        "nextjs": "Next.js",

        "node": "Node.js",
        "node js": "Node.js",
        "nodejs": "Node.js",

        "express": "Express.js",
        "express js": "Express.js",
        "expressjs": "Express.js",

        "angular": "Angular",

        "vue": "Vue.js",
        "vue js": "Vue.js",
        "vuejs": "Vue.js",

        # Python frameworks
        "fastapi": "FastAPI",
        "django": "Django",
        "flask": "Flask",

        # Tools
        "git": "Git",
        "github": "GitHub",
        "gitlab": "GitLab",

        "docker": "Docker",
        "kubernetes": "Kubernetes",

        # Cloud
        "aws": "AWS",
        "azure": "Microsoft Azure",
        "google cloud": "Google Cloud",

        # Design
        "figma": "Figma",
        "canva": "Canva",

        # Data / AI
        "machine learning": "Machine Learning",
        "artificial intelligence": "Artificial Intelligence",
        "ai": "Artificial Intelligence",

        "data analysis": "Data Analysis",
        "data analytics": "Data Analytics",

        "power bi": "Power BI",
        "tableau": "Tableau",

        # Microsoft
        "excel": "Microsoft Excel",
        "microsoft excel": "Microsoft Excel",

        "word": "Microsoft Word",
        "microsoft word": "Microsoft Word",

        # Soft skills
        "communication": "Communication",
        "leadership": "Leadership",
        "teamwork": "Teamwork",
        "problem solving": "Problem Solving",
        "time management": "Time Management",
    }

    if key in known_names:
        return known_names[key]

    # Unknown skill:
    # Python-like capitalization without damaging
    # things such as C++, SQL, API etc.
    return (
        name[0].upper() +
        name[1:]
    )


# ============================================================
# SKILLS
# ============================================================

@router.get(
    "/students/{student_id}/skills"
)
def get_skills(
    student_id: int,
    db: Session = Depends(get_db)
):

    check_student(
        student_id,
        db
    )

    rows = (
        db.query(
            StudentSkill,
            Skill
        )
        .join(
            Skill,
            StudentSkill.skill_id ==
            Skill.skill_id
        )
        .filter(
            StudentSkill.student_id ==
            student_id
        )
        .order_by(
            StudentSkill.student_skill_id.desc()
        )
        .all()
    )

    return [

        {
            "student_skill_id":
                student_skill.student_skill_id,

            "skill_id":
                skill.skill_id,

            "skill_name":
                skill.skill_name,

            "proficiency_level":
                student_skill.proficiency_level or "Beginner"
        }

        for student_skill, skill
        in rows
    ]


# ------------------------------------------------------------
# ADD SKILL
# ------------------------------------------------------------

@router.post(
    "/students/{student_id}/skills"
)
def add_skill(
    student_id: int,
    payload: SkillCreate,
    db: Session = Depends(get_db)
):

    check_student(
        student_id,
        db
    )

    name = normalize_skill_name(
        payload.skill_name
    )

    proficiency_level = validate_proficiency_level(
        payload.proficiency_level
    )

    if not name:

        raise HTTPException(
            status_code=400,
            detail="Skill name is required."
        )

    # --------------------------------------------------------
    # Find existing master skill
    # --------------------------------------------------------

    skill = (
        db.query(Skill)
        .filter(
            Skill.skill_name.ilike(name)
        )
        .first()
    )

    # --------------------------------------------------------
    # Create master skill if it does not exist
    # --------------------------------------------------------

    if not skill:

        skill = Skill(
            skill_name=name
        )

        db.add(skill)

        try:

            db.flush()

        except Exception:

            db.rollback()

            # Another request may have created
            # the same skill.

            skill = (
                db.query(Skill)
                .filter(
                    Skill.skill_name.ilike(name)
                )
                .first()
            )

            if not skill:

                raise HTTPException(
                    status_code=500,
                    detail="Unable to create skill."
                )

    # --------------------------------------------------------
    # Check if student already has this skill
    # --------------------------------------------------------

    existing = (
        db.query(StudentSkill)
        .filter(
            and_(
                StudentSkill.student_id ==
                student_id,

                StudentSkill.skill_id ==
                skill.skill_id
            )
        )
        .first()
    )

    if existing:

        raise HTTPException(
            status_code=409,
            detail=f"{skill.skill_name} has already been added."
        )

    # --------------------------------------------------------
    # Create student-skill relationship
    # --------------------------------------------------------

    student_skill = StudentSkill(
        student_id=student_id,
        skill_id=skill.skill_id,
        proficiency_level=proficiency_level
    )

    db.add(student_skill)

    try:

        db.commit()

    except Exception as error:

        db.rollback()

        print(
            "ADD SKILL DATABASE ERROR:",
            error
        )

        raise HTTPException(
            status_code=500,
            detail="Unable to save skill."
        )

    db.refresh(
        student_skill
    )

    return {

        "student_skill_id":
            student_skill.student_skill_id,

        "skill_id":
            skill.skill_id,

        "skill_name":
            skill.skill_name,

        "proficiency_level":
            student_skill.proficiency_level
    }


# ------------------------------------------------------------
# UPDATE SKILL
# ------------------------------------------------------------

@router.put(
    "/skills/{student_skill_id}"
)
def update_skill(
    student_skill_id: int,
    payload: SkillCreate,
    db: Session = Depends(get_db)
):

    row = (
        db.query(StudentSkill)
        .filter(
            StudentSkill.student_skill_id ==
            student_skill_id
        )
        .first()
    )

    if not row:
        raise HTTPException(
            status_code=404,
            detail="Skill not found."
        )

    name = normalize_skill_name(payload.skill_name)

    if not name:
        raise HTTPException(
            status_code=400,
            detail="Skill name is required."
        )

    proficiency_level = validate_proficiency_level(
        payload.proficiency_level
    )

    skill = (
        db.query(Skill)
        .filter(Skill.skill_name.ilike(name))
        .first()
    )

    if not skill:
        skill = Skill(skill_name=name)
        db.add(skill)
        try:
            db.flush()
        except Exception as error:
            db.rollback()
            print("UPDATE SKILL MASTER ERROR:", error)
            raise HTTPException(
                status_code=500,
                detail="Unable to update skill."
            )

    duplicate = (
        db.query(StudentSkill)
        .filter(
            and_(
                StudentSkill.student_id == row.student_id,
                StudentSkill.skill_id == skill.skill_id,
                StudentSkill.student_skill_id != student_skill_id
            )
        )
        .first()
    )

    if duplicate:
        raise HTTPException(
            status_code=409,
            detail=f"{skill.skill_name} has already been added."
        )

    row.skill_id = skill.skill_id
    row.proficiency_level = proficiency_level

    try:
        db.commit()
    except Exception as error:
        db.rollback()
        print("UPDATE SKILL DATABASE ERROR:", error)
        raise HTTPException(
            status_code=500,
            detail="Unable to update skill."
        )

    db.refresh(row)

    return {
        "student_skill_id": row.student_skill_id,
        "skill_id": skill.skill_id,
        "skill_name": skill.skill_name,
        "proficiency_level": row.proficiency_level
    }


# ------------------------------------------------------------
# DELETE SKILL
# ------------------------------------------------------------

@router.delete(
    "/skills/{student_skill_id}"
)
def delete_skill(
    student_skill_id: int,
    db: Session = Depends(get_db)
):

    row = (
        db.query(StudentSkill)
        .filter(
            StudentSkill.student_skill_id ==
            student_skill_id
        )
        .first()
    )

    if not row:

        raise HTTPException(
            status_code=404,
            detail="Skill not found."
        )

    db.delete(row)

    try:
        db.commit()
    except Exception as error:
        db.rollback()
        print("DELETE SKILL DATABASE ERROR:", error)
        raise HTTPException(
            status_code=500,
            detail="Unable to delete skill."
        )

    return {
        "message":
            "Skill deleted successfully."
    }


# ============================================================
# PROJECTS
# ============================================================

@router.get(
    "/students/{student_id}/projects"
)
def get_projects(
    student_id: int,
    db: Session = Depends(get_db)
):

    check_student(
        student_id,
        db
    )

    return (
        db.query(Project)
        .filter(
            Project.student_id ==
            student_id
        )
        .order_by(
            Project.project_id.desc()
        )
        .all()
    )


# ------------------------------------------------------------
# ADD PROJECT
# ------------------------------------------------------------

@router.post(
    "/students/{student_id}/projects"
)
def add_project(
    student_id: int,
    payload: ProjectCreate,
    db: Session = Depends(get_db)
):

    check_student(
        student_id,
        db
    )

    project_name = (
        payload.project_name.strip()
    )

    if not project_name:

        raise HTTPException(
            status_code=400,
            detail="Project name is required."
        )

    project = Project(
        student_id=student_id,
        project_name=project_name,
        description=payload.description,
        technologies_used=payload.technologies_used
    )

    db.add(project)

    try:

        db.commit()

    except Exception as error:

        db.rollback()

        print(
            "ADD PROJECT DATABASE ERROR:",
            error
        )

        raise HTTPException(
            status_code=500,
            detail="Unable to save project."
        )

    db.refresh(project)

    return project


# ------------------------------------------------------------
# UPDATE PROJECT
# ------------------------------------------------------------

@router.put(
    "/projects/{project_id}"
)
def update_project(
    project_id: int,
    payload: ProjectCreate,
    db: Session = Depends(get_db)
):

    project = (
        db.query(Project)
        .filter(Project.project_id == project_id)
        .first()
    )

    if not project:
        raise HTTPException(
            status_code=404,
            detail="Project not found."
        )

    project_name = payload.project_name.strip()

    if not project_name:
        raise HTTPException(
            status_code=400,
            detail="Project name is required."
        )

    project.project_name = project_name
    project.description = (payload.description.strip() if payload.description else None)
    project.technologies_used = (payload.technologies_used.strip() if payload.technologies_used else None)

    try:
        db.commit()
        db.refresh(project)
    except Exception as error:
        db.rollback()
        print("UPDATE PROJECT DATABASE ERROR:", error)
        raise HTTPException(
            status_code=500,
            detail="Unable to update project."
        )

    return project


# ------------------------------------------------------------
# DELETE PROJECT
# ------------------------------------------------------------

@router.delete(
    "/projects/{project_id}"
)
def delete_project(
    project_id: int,
    db: Session = Depends(get_db)
):

    project = (
        db.query(Project)
        .filter(
            Project.project_id ==
            project_id
        )
        .first()
    )

    if not project:

        raise HTTPException(
            status_code=404,
            detail="Project not found."
        )

    db.delete(project)

    try:
        db.commit()
    except Exception as error:
        db.rollback()
        print("DELETE PROJECT DATABASE ERROR:", error)
        raise HTTPException(
            status_code=500,
            detail="Unable to delete project."
        )

    return {
        "message":
            "Project deleted successfully."
    }


# ============================================================
# WORKING EXPERIENCE
# ============================================================

@router.get(
    "/students/{student_id}/experiences"
)
def get_experiences(
    student_id: int,
    db: Session = Depends(get_db)
):

    check_student(
        student_id,
        db
    )

    return (
        db.query(Experience)
        .filter(
            Experience.student_id ==
            student_id
        )
        .order_by(
            Experience.experience_id.desc()
        )
        .all()
    )


# ------------------------------------------------------------
# ADD EXPERIENCE
# ------------------------------------------------------------

@router.post(
    "/students/{student_id}/experiences"
)
def add_experience(
    student_id: int,
    payload: ExperienceCreate,
    db: Session = Depends(get_db)
):

    check_student(
        student_id,
        db
    )

    if not payload.has_experience:
        company_name = "No Experience"
        position = "No Experience"
        duration = None
        description = None
    else:
        company_name = (payload.company_name or "").strip()
        position = (payload.position or "").strip()
        duration = payload.duration
        description = payload.description

        if not company_name:
            raise HTTPException(
                status_code=400,
                detail="Company name is required."
            )

        if not position:
            raise HTTPException(
                status_code=400,
                detail="Position is required."
            )

    experience = Experience(
        student_id=student_id,
        has_experience=payload.has_experience,
        company_name=company_name,
        position=position,
        duration=duration,
        description=description
    )

    db.add(experience)

    try:

        db.commit()

    except Exception as error:

        db.rollback()

        print(
            "ADD EXPERIENCE DATABASE ERROR:",
            error
        )

        raise HTTPException(
            status_code=500,
            detail="Unable to save working experience."
        )

    db.refresh(experience)

    return experience


# ------------------------------------------------------------
# UPDATE EXPERIENCE
# ------------------------------------------------------------

@router.put(
    "/experiences/{experience_id}"
)
def update_experience(
    experience_id: int,
    payload: ExperienceCreate,
    db: Session = Depends(get_db)
):

    experience = (
        db.query(Experience)
        .filter(Experience.experience_id == experience_id)
        .first()
    )

    if not experience:
        raise HTTPException(
            status_code=404,
            detail="Working experience not found."
        )

    if not payload.has_experience:
        experience.has_experience = False
        experience.company_name = "No Experience"
        experience.position = "No Experience"
        experience.duration = None
        experience.description = None
    else:
        company_name = (payload.company_name or "").strip()
        position = (payload.position or "").strip()

        if not company_name:
            raise HTTPException(
                status_code=400,
                detail="Company name is required."
            )

        if not position:
            raise HTTPException(
                status_code=400,
                detail="Position is required."
            )

        experience.has_experience = True
        experience.company_name = company_name
        experience.position = position
        experience.duration = (payload.duration.strip() if payload.duration else None)
        experience.description = (payload.description.strip() if payload.description else None)

    try:
        db.commit()
        db.refresh(experience)
    except Exception as error:
        db.rollback()
        print("UPDATE EXPERIENCE DATABASE ERROR:", error)
        raise HTTPException(
            status_code=500,
            detail="Unable to update working experience."
        )

    return experience


# ------------------------------------------------------------
# DELETE EXPERIENCE
# ------------------------------------------------------------

@router.delete(
    "/experiences/{experience_id}"
)
def delete_experience(
    experience_id: int,
    db: Session = Depends(get_db)
):

    experience = (
        db.query(Experience)
        .filter(
            Experience.experience_id ==
            experience_id
        )
        .first()
    )

    if not experience:

        raise HTTPException(
            status_code=404,
            detail="Working experience not found."
        )

    db.delete(experience)

    try:
        db.commit()
    except Exception as error:
        db.rollback()
        print("DELETE EXPERIENCE DATABASE ERROR:", error)
        raise HTTPException(
            status_code=500,
            detail="Unable to delete working experience."
        )

    return {
        "message":
            "Working experience deleted successfully."
    }


# ============================================================
# CERTIFICATIONS
# ============================================================

@router.get(
    "/students/{student_id}/certifications"
)
def get_certifications(
    student_id: int,
    db: Session = Depends(get_db)
):

    check_student(
        student_id,
        db
    )

    rows = (
        db.query(
            StudentCertification,
            Certification
        )
        .join(
            Certification,
            StudentCertification.certification_id ==
            Certification.certification_id
        )
        .filter(
            StudentCertification.student_id ==
            student_id
        )
        .order_by(
            StudentCertification
            .student_certification_id
            .desc()
        )
        .all()
    )

    return [

        {
            "student_certification_id":
                student_certification
                .student_certification_id,

            "certification_id":
                certification.certification_id,

            "certification_name":
                certification.certification_name,

            "certificate_type":
                student_certification.certificate_type,

            "issuer":
                student_certification.issuer,

            "issue_date":
                (
                    student_certification
                    .issue_date
                    .isoformat()
                    if student_certification.issue_date
                    else None
                ),

            "credential_id":
                student_certification.credential_id,

            "credly_url":
                student_certification.credly_url
        }

        for
        student_certification,
        certification
        in rows
    ]


# ------------------------------------------------------------
# ADD CERTIFICATION
# ------------------------------------------------------------

@router.post(
    "/students/{student_id}/certifications"
)
def add_certification(
    student_id: int,
    payload: CertificationCreate,
    db: Session = Depends(get_db)
):

    check_student(
        student_id,
        db
    )

    name = (
        payload.certification_name.strip()
    )

    if not name:

        raise HTTPException(
            status_code=400,
            detail="Certification name is required."
        )

    # --------------------------------------------------------
    # Find existing certification
    # --------------------------------------------------------

    certification = (
        db.query(Certification)
        .filter(
            Certification.certification_name.ilike(
                name
            )
        )
        .first()
    )

    # --------------------------------------------------------
    # Create master certification
    # --------------------------------------------------------

    if not certification:

        certification = Certification(
            certification_name=name
        )

        db.add(certification)

        try:

            db.flush()

        except Exception as error:

            db.rollback()

            print(
                "CERTIFICATION ERROR:",
                error
            )

            raise HTTPException(
                status_code=500,
                detail="Unable to create certification."
            )

    # --------------------------------------------------------
    # Create student certification
    # --------------------------------------------------------

    student_certification = StudentCertification(

        student_id=student_id,

        certification_id=
            certification.certification_id,

        certificate_type=
            payload.certificate_type,

        issuer=
            payload.issuer,

        issue_date=
            payload.issue_date,

        credential_id=
            payload.credential_id,

        credly_url=
            payload.credly_url
    )

    db.add(
        student_certification
    )

    try:

        db.commit()

    except Exception as error:

        db.rollback()

        print(
            "ADD CERTIFICATION DATABASE ERROR:",
            error
        )

        raise HTTPException(
            status_code=500,
            detail="Unable to save certification."
        )

    db.refresh(
        student_certification
    )

    return {

        "student_certification_id":
            student_certification
            .student_certification_id,

        "certification_id":
            certification.certification_id,

        "certification_name":
            certification.certification_name,

        "certificate_type":
            student_certification
            .certificate_type,

        "issuer":
            student_certification.issuer,

        "issue_date":
            (
                student_certification
                .issue_date
                .isoformat()
                if student_certification.issue_date
                else None
            ),

        "credential_id":
            student_certification
            .credential_id,

        "credly_url":
            student_certification
            .credly_url
    }



# ------------------------------------------------------------
# CREDLY LOOKUP
# ------------------------------------------------------------
#
# This endpoint accepts a public Credly badge URL and tries to
# read the public page metadata. It is intentionally separate
# from certification saving so the frontend can auto-fill the
# certification form before the student clicks Save.
#
# Supported metadata sources:
#   - JSON-LD
#   - Open Graph/meta tags
#   - Common Credly page text patterns
#
# If Credly changes its public HTML structure, the endpoint
# returns whatever fields it can safely find rather than
# inventing values.
# ------------------------------------------------------------

class CredlyLookupRequest(BaseModel):
    credly_url: str


def _clean_metadata_value(value):
    if value is None:
        return None

    if isinstance(value, (dict, list)):
        return None

    value = re.sub(r"\s+", " ", str(value)).strip()

    if not value:
        return None

    return value


def _fetch_json(url: str):
    """Fetch a public JSON resource with a browser-like User-Agent."""
    request = Request(
        url,
        headers={
            "User-Agent": "Mozilla/5.0 Career Mentor System",
            "Accept": "application/json,text/plain,*/*",
        },
    )

    with urlopen(request, timeout=12) as response:
        raw = response.read().decode("utf-8", errors="ignore")

    return json.loads(raw)


def _extract_meta(html, names):
    for name in names:
        patterns = [
            r'<meta[^>]+(?:name|property)=?["\']'
            + re.escape(name)
            + r'["\'][^>]+content=["\']([^"\']*)["\']',
            r'<meta[^>]+content=["\']([^"\']*)["\'][^>]+(?:name|property)=["\']'
            + re.escape(name)
            + r'["\']',
        ]

        for pattern in patterns:
            match = re.search(
                pattern,
                html,
                re.IGNORECASE,
            )

            if match:
                value = _clean_metadata_value(match.group(1))

                if value:
                    return value

    return None


def _extract_json_ld_objects(html):
    objects = []

    matches = re.findall(
        r'<script[^>]+type=["\']application/ld\+json["\'][^>]*>(.*?)</script>',
        html,
        re.IGNORECASE | re.DOTALL,
    )

    for raw in matches:
        raw = raw.strip()

        try:
            parsed = json.loads(raw)

            if isinstance(parsed, list):
                objects.extend(parsed)
            else:
                objects.append(parsed)

        except Exception:
            continue

    return objects


def _search_json_ld(objects, keys):
    wanted = {key.lower() for key in keys}

    def extract_value(value):
        if value is None:
            return None

        if isinstance(value, str):
            return _clean_metadata_value(value)

        if isinstance(value, dict):
            # Prefer human-readable names over URLs/IDs.
            for preferred_key in [
                "name",
                "title",
                "legalName",
                "displayName",
            ]:
                if preferred_key in value:
                    result = extract_value(value[preferred_key])
                    if result:
                        return result

            # Sometimes the issuer is represented as {"url": ...}.
            return None

        if isinstance(value, list):
            for item in value:
                result = extract_value(item)
                if result:
                    return result

        return None

    def walk(value):
        if isinstance(value, dict):
            for key, item in value.items():
                if key.lower() in wanted:
                    result = extract_value(item)
                    if result:
                        return result

                result = walk(item)
                if result:
                    return result

        elif isinstance(value, list):
            for item in value:
                result = walk(item)
                if result:
                    return result

        return None

    return walk(objects)


def _extract_credential_id(text):
    patterns = [
        r"credential(?:\s+id)?\s*[:#]\s*([A-Za-z0-9._\-/]+)",
        r"badge(?:\s+id)?\s*[:#]\s*([A-Za-z0-9._\-/]+)",
    ]

    for pattern in patterns:
        match = re.search(
            pattern,
            text,
            re.IGNORECASE,
        )

        if match:
            return _clean_metadata_value(match.group(1))

    return None


def _normalize_date(value):
    """Return a date in YYYY-MM-DD format when possible."""
    if value is None:
        return None

    value = str(value).strip()

    if not value:
        return None

    # ISO datetime/date.
    match = re.search(r"(20\d{2}-\d{2}-\d{2})", value)
    if match:
        return match.group(1)

    # Unix timestamp in seconds.
    if re.fullmatch(r"\d{9,13}", value):
        try:
            timestamp = int(value)
            if timestamp > 10_000_000_000:
                timestamp //= 1000
            return date.fromtimestamp(timestamp).isoformat()
        except (OverflowError, OSError, ValueError):
            pass

    # Common human-readable formats.
    from datetime import datetime

    for fmt in (
        "%B %d, %Y",
        "%b %d, %Y",
        "%Y/%m/%d",
        "%m/%d/%Y",
        "%d/%m/%Y",
    ):
        try:
            return datetime.strptime(
                value.replace(".", ""),
                fmt,
            ).strftime("%Y-%m-%d")
        except ValueError:
            continue

    return None


def _extract_date(text):
    patterns = [
        r"\b(20\d{2}-\d{2}-\d{2})\b",
        r"\b(20\d{2}/\d{2}/\d{2})\b",
        r"\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},\s+20\d{2}\b",
        r"\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\.?\s+\d{1,2},\s+20\d{2}\b",
    ]

    for pattern in patterns:
        match = re.search(
            pattern,
            text,
            re.IGNORECASE,
        )

        if match:
            normalized = _normalize_date(match.group(0))
            if normalized:
                return normalized

    return None


def _first_nested_name(value):
    """Find a useful human-readable name inside a Credly/Open Badge object."""
    if value is None:
        return None

    if isinstance(value, str):
        return _clean_metadata_value(value)

    if isinstance(value, dict):
        for key in (
            "name",
            "displayName",
            "legalName",
            "title",
        ):
            result = _clean_metadata_value(value.get(key))
            if result:
                return result

        for key in (
            "issuer",
            "organization",
            "entity",
        ):
            result = _first_nested_name(value.get(key))
            if result:
                return result

    if isinstance(value, list):
        for item in value:
            result = _first_nested_name(item)
            if result:
                return result

    return None


def _lookup_credly_obi(badge_id: str):
    """
    Read the public Credly Open Badges assertion.

    Credly public badge URLs expose the badge UUID. The public OBI
    assertion contains the issuedOn date and a URL for the badge class.
    The badge class contains the badge name and issuer information.
    """
    assertion_url = (
        "https://api.credly.com/v1/obi/v2/"
        f"badge_assertions/{badge_id}"
    )

    try:
        assertion = _fetch_json(assertion_url)
    except Exception as error:
        print("CREDLY OBI ASSERTION ERROR:", error)
        return {}

    if not isinstance(assertion, dict):
        return {}

    issue_date = _normalize_date(
        assertion.get("issuedOn")
        or assertion.get("issued_at")
        or assertion.get("issuedAt")
    )

    badge_resource = assertion.get("badge")

    badge_data = {}
    if isinstance(badge_resource, dict):
        badge_data = badge_resource
    elif isinstance(badge_resource, str) and badge_resource.startswith(("http://", "https://")):
        try:
            fetched = _fetch_json(badge_resource)
            if isinstance(fetched, dict):
                badge_data = fetched
        except Exception as error:
            print("CREDLY OBI BADGE CLASS ERROR:", error)

    certification_name = _first_nested_name(badge_data)

    issuer_data = None

    if isinstance(badge_data, dict):
        issuer_data = badge_data.get("issuer")

    issuer = _first_nested_name(issuer_data)

    # Some Open Badge responses place issuer information directly
    # in the assertion instead of the badge class.
    if not issuer:
        issuer = _first_nested_name(
            assertion.get("issuer")
        )

    credential_id = (
        assertion.get("id")
        or assertion.get("identifier")
        or badge_id
    )

    # The assertion id is often a full URL. For the portfolio, keeping
    # the actual badge UUID is cleaner and more useful.
    if isinstance(credential_id, str):
        match = re.search(
            r"([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})",
            credential_id,
            re.IGNORECASE,
        )
        if match:
            credential_id = match.group(1)

    return {
        "certification_name": _clean_metadata_value(certification_name),
        "issuer": _clean_metadata_value(issuer),
        "issue_date": issue_date,
        "credential_id": _clean_metadata_value(credential_id),
    }


@router.post(
    "/credly/lookup"
)
def lookup_credly_badge(
    payload: CredlyLookupRequest
):
    """Auto-fill public Credly badge information."""

    credly_url = (
        payload.credly_url.strip()
        if payload.credly_url
        else ""
    )

    if not credly_url:
        raise HTTPException(
            status_code=400,
            detail="Credly URL is required.",
        )

    parsed = urlparse(credly_url)

    if parsed.scheme not in {"http", "https"}:
        raise HTTPException(
            status_code=400,
            detail="Please enter a valid Credly URL.",
        )

    if "credly.com" not in parsed.netloc.lower():
        raise HTTPException(
            status_code=400,
            detail="Please enter a public Credly URL.",
        )

    # --------------------------------------------------------
    # 1. Extract the badge UUID from the public URL.
    # --------------------------------------------------------

    badge_match = re.search(
        r"/badges/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})",
        parsed.path,
        re.IGNORECASE,
    )

    badge_id = (
        badge_match.group(1)
        if badge_match
        else None
    )

    # --------------------------------------------------------
    # 2. Preferred method: Credly public Open Badge data.
    # --------------------------------------------------------

    result = {}

    if badge_id:
        result = _lookup_credly_obi(badge_id)

    # --------------------------------------------------------
    # 3. HTML fallback.
    # --------------------------------------------------------

    # This fallback is useful when the public OBI assertion is not
    # available. It does NOT replace values already found by OBI.
    if not result.get("certification_name") or not result.get("issuer") or not result.get("issue_date"):
        try:
            request = Request(
                credly_url,
                headers={
                    "User-Agent": "Mozilla/5.0 Career Mentor System",
                    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
                },
            )

            with urlopen(request, timeout=12) as response:
                html = response.read().decode(
                    "utf-8",
                    errors="ignore",
                )

            json_objects = _extract_json_ld_objects(html)

            certification_name = (
                _search_json_ld(
                    json_objects,
                    ["name", "headline", "title"],
                )
                or _extract_meta(
                    html,
                    ["og:title", "twitter:title"],
                )
            )

            issuer = _search_json_ld(
                json_objects,
                [
                    "issuer",
                    "issuerName",
                    "issuedBy",
                    "publisher",
                    "organization",
                ],
            )

            if issuer:
                generic_issuers = {
                    "credly",
                    "credly badges",
                    "credly badge",
                    "credly by pearson",
                }

                if issuer.strip().lower() in generic_issuers:
                    issuer = None

            issue_date = _search_json_ld(
                json_objects,
                [
                    "issuedOn",
                    "issueDate",
                    "issuedDate",
                    "dateIssued",
                    "dateCreated",
                    "validFrom",
                    "datePublished",
                ],
            )

            issue_date = _normalize_date(issue_date)

            page_text = re.sub(
                r"<[^>]+>",
                " ",
                html,
            )

            page_text = re.sub(
                r"\s+",
                " ",
                page_text,
            ).strip()

            credential_id = (
                _search_json_ld(
                    json_objects,
                    ["identifier", "credentialId"],
                )
                or _extract_credential_id(page_text)
                or badge_id
            )

            if not issue_date:
                issue_date = _extract_date(page_text)

            # Only fill missing values from HTML.
            result.setdefault("certification_name", certification_name)
            result.setdefault("issuer", issuer)
            result.setdefault("issue_date", issue_date)
            result.setdefault("credential_id", credential_id)

        except Exception as error:
            print("CREDLY HTML LOOKUP ERROR:", error)

    # --------------------------------------------------------
    # 4. Final cleanup.
    # --------------------------------------------------------

    certification_name = _clean_metadata_value(
        result.get("certification_name")
    )

    if certification_name:
        certification_name = re.sub(
            r"\s+was\s+issued\s+by\s+.+?(?:\s+to\s+.+)?$",
            "",
            certification_name,
            flags=re.IGNORECASE,
        ).strip(" .-–—")

    generic_names = {
        "credly",
        "credly badges",
        "credly badge",
        "digital credential",
    }

    if certification_name and certification_name.lower() in generic_names:
        certification_name = None

    issuer = _clean_metadata_value(
        result.get("issuer")
    )

    if issuer and issuer.lower() in {
        "credly",
        "credly badges",
        "credly badge",
        "credly by pearson",
    }:
        issuer = None

    issue_date = _normalize_date(
        result.get("issue_date")
    )

    credential_id = _clean_metadata_value(
        result.get("credential_id")
    )

    if not certification_name and not issuer and not issue_date:
        raise HTTPException(
            status_code=422,
            detail=(
                "Credly could not expose the badge metadata. "
                "Please make sure the badge is public and then try Auto-fill again."
            ),
        )

    return {
        "certification_name": certification_name,
        "issuer": issuer,
        "issue_date": issue_date,
        "credential_id": credential_id,
        "credly_url": credly_url,
        "message": (
            "Credly information retrieved. "
            "Please review the fields before saving."
        ),
    }


# ------------------------------------------------------------
# UPDATE CERTIFICATION
# ------------------------------------------------------------

@router.put(
    "/certifications/{student_certification_id}"
)
def update_certification(
    student_certification_id: int,
    payload: CertificationCreate,
    db: Session = Depends(get_db)
):

    row = (
        db.query(StudentCertification)
        .filter(
            StudentCertification.student_certification_id ==
            student_certification_id
        )
        .first()
    )

    if not row:
        raise HTTPException(
            status_code=404,
            detail="Certification not found."
        )

    name = payload.certification_name.strip()

    if not name:
        raise HTTPException(
            status_code=400,
            detail="Certification name is required."
        )

    certification = (
        db.query(Certification)
        .filter(
            Certification.certification_id ==
            row.certification_id
        )
        .first()
    )

    if not certification:
        raise HTTPException(
            status_code=404,
            detail="Certification record not found."
        )

    certification.certification_name = name
    row.certificate_type = payload.certificate_type
    row.issuer = payload.issuer.strip() if payload.issuer else None
    row.issue_date = payload.issue_date
    row.credential_id = payload.credential_id.strip() if payload.credential_id else None
    row.credly_url = payload.credly_url.strip() if payload.credly_url else None

    try:
        db.commit()
        db.refresh(row)
        db.refresh(certification)
    except Exception as error:
        db.rollback()
        print("UPDATE CERTIFICATION DATABASE ERROR:", error)
        raise HTTPException(
            status_code=500,
            detail="Unable to update certification."
        )

    return {
        "student_certification_id": row.student_certification_id,
        "certification_id": certification.certification_id,
        "certification_name": certification.certification_name,
        "certificate_type": row.certificate_type,
        "issuer": row.issuer,
        "issue_date": row.issue_date.isoformat() if row.issue_date else None,
        "credential_id": row.credential_id,
        "credly_url": row.credly_url,
    }


# ------------------------------------------------------------
# DELETE CERTIFICATION
# ------------------------------------------------------------

@router.delete(
    "/certifications/{student_certification_id}"
)
def delete_certification(
    student_certification_id: int,
    db: Session = Depends(get_db)
):

    row = (
        db.query(StudentCertification)
        .filter(
            StudentCertification
            .student_certification_id ==
            student_certification_id
        )
        .first()
    )

    if not row:

        raise HTTPException(
            status_code=404,
            detail="Certification not found."
        )

    db.delete(row)

    try:
        db.commit()
    except Exception as error:
        db.rollback()
        print("DELETE CERTIFICATION DATABASE ERROR:", error)
        raise HTTPException(
            status_code=500,
            detail="Unable to delete certification."
        )

    return {
        "message":
            "Certification deleted successfully."
    }