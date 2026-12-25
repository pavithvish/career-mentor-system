
import logging

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import create_engine, text, func
from sqlalchemy.engine import URL
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.config import settings
from app.database.connection import get_db
from app.models.career import Career


router = APIRouter(
    prefix="/onet",
    tags=["O*NET Reference"]
)


# ============================================================
# O*NET DATABASE CONNECTION
# ============================================================

# Connect to the separate O*NET database.
# This does not modify or change cms_db.

onet_engine = create_engine(
    URL.create(
        drivername="mysql+pymysql",
        username=settings.DB_USER,
        password=settings.DB_PASSWORD,
        host=settings.DB_HOST,
        port=int(settings.DB_PORT),
        database="onet_31_0",
    ),
    pool_pre_ping=True,
    echo=False,
)


# ============================================================
# DATABASE RESULT HELPER
# ============================================================

def _rows(conn, sql, params=None):
    result = conn.execute(
        text(sql),
        params or {}
    )

    return [
        dict(row._mapping)
        for row in result.fetchall()
    ]


# ============================================================
# SEARCH O*NET OCCUPATIONS
# ============================================================

@router.get("/search-occupations")
def search_occupations(
    keyword: str = Query(..., min_length=1, max_length=150)
):
    """Search computer/IT O*NET occupations by official and reported titles.

    Results are based on title evidence only. Shared competencies are not
    used to manufacture loosely related results.
    """
    import re

    requested = " ".join(keyword.strip().split())
    if not requested:
        raise HTTPException(status_code=422, detail="keyword is required")

    normalized = re.sub(r"[^a-z0-9]+", " ", requested.lower()).strip()
    raw_tokens = [token for token in normalized.split() if len(token) > 1]

    # "AI / Machine Learning Engineer" should also match the reported title
    # "Machine Learning Engineer". AI is redundant when the full phrase is
    # already present; it must not become a mandatory fourth word.
    if "ai" in raw_tokens and "machine" in raw_tokens and "learning" in raw_tokens:
        raw_tokens.remove("ai")

    singular = {
        "engineering": "engineer", "engineers": "engineer",
        "developers": "developer", "development": "developer",
        "programmers": "programmer", "programming": "programmer",
        "administrators": "administrator", "administration": "administrator",
        "analysts": "analyst", "architects": "architect",
        "designers": "designer", "specialists": "specialist",
        "technicians": "technician", "scientists": "scientist",
    }
    tokens = list(dict.fromkeys(singular.get(token, token) for token in raw_tokens))

    # Common compound spellings used in IT job titles.
    token_variants = {
        "frontend": ["frontend", "front end", "front-end"],
        "backend": ["backend", "back end", "back-end"],
        "fullstack": ["fullstack", "full stack", "full-stack"],
    }

    params = {"requested": requested.lower(), "normalized_phrase": normalized}

    def title_conditions(column, prefix):
        token_groups = []
        for index, token in enumerate(tokens):
            variants = token_variants.get(token, [token])
            variant_conditions = []
            for variant_index, variant in enumerate(variants):
                key = f"{prefix}_{index}_{variant_index}"
                params[key] = f"%{variant}%"
                variant_conditions.append(f"LOWER({column}) LIKE :{key}")
            token_groups.append("(" + " OR ".join(variant_conditions) + ")")

        all_tokens = " AND ".join(token_groups) if token_groups else "1=0"
        phrase_key = f"{prefix}_phrase"
        exact_key = f"{prefix}_exact"
        params[phrase_key] = f"%{normalized}%"
        params[exact_key] = requested.lower()

        condition = (
            f"(LOWER({column}) = :{exact_key} "
            f"OR LOWER({column}) LIKE :{phrase_key} "
            f"OR ({all_tokens}))"
        )
        rank = (
            f"CASE WHEN LOWER({column}) = :{exact_key} THEN 1000 "
            f"WHEN LOWER({column}) LIKE :{phrase_key} THEN 900 "
            f"WHEN ({all_tokens}) THEN 700 ELSE 0 END"
        )
        return condition, rank

    try:
        with onet_engine.connect() as conn:
            occupation_condition, occupation_rank = title_conditions("od.title", "occ")
            job_condition, job_rank = title_conditions("jt.job_title", "job")

            sql = f"""
                SELECT
                    od.onetsoc_code AS code,
                    od.title,
                    od.description,
                    GROUP_CONCAT(
                        DISTINCT jt.job_title
                        ORDER BY jt.job_title
                        SEPARATOR ' | '
                    ) AS reported_job_titles,
                    GREATEST(
                        MAX({occupation_rank}),
                        MAX({job_rank})
                    ) AS relevance_score,
                    CASE
                        WHEN MAX({occupation_rank}) >= MAX({job_rank})
                        THEN 'Occupation title match'
                        ELSE 'Reported job-title match'
                    END AS match_type
                FROM occupation_data od
                LEFT JOIN job_titles jt
                    ON jt.onetsoc_code = od.onetsoc_code
                WHERE
                    (od.onetsoc_code LIKE '15-12%' OR od.onetsoc_code LIKE '15-2051%')
                    AND ({occupation_condition} OR {job_condition})
                GROUP BY od.onetsoc_code, od.title, od.description
                ORDER BY relevance_score DESC, od.title
                LIMIT 30
            """

            rows = _rows(conn, sql, params)
            # Keep the response shape expected by the existing React component.
            for row in rows:
                row["shared_skills"] = 0
                row["shared_knowledge"] = 0
                row["shared_work_activities"] = 0

            return {"occupations": rows}

    except SQLAlchemyError as exc:
        logging.exception("O*NET occupation title search failed")
        raise HTTPException(
            status_code=503,
            detail="O*NET occupation search failed. Check backend logs."
        ) from exc


# ============================================================
# GET O*NET OCCUPATION PROFILE
# ============================================================

@router.get("/occupation-profile")
def get_occupation_profile(
    career_name: str | None = Query(
        default=None,
        min_length=1,
        max_length=150
    ),
    onet_code: str | None = Query(
        default=None,
        min_length=1,
        max_length=20
    ),
    db: Session = Depends(get_db),
):
    """
    Retrieve a profile by an explicit O*NET code or resolve a career
    name through CMS mapping, official occupation titles, and reported
    O*NET job titles.
    """
    requested = (career_name or "").strip()

    if not requested and not onet_code:
        raise HTTPException(
            status_code=422,
            detail="Provide career_name or onet_code."
        )

    try:

        # ----------------------------------------------------
        # STEP 1: FIND THE CAREER IN CMS DATABASE
        # ----------------------------------------------------

        # An explicit O*NET code is used when an admin selects a
        # result from the O*NET search list.
        resolved_code = onet_code.strip() if onet_code else None

        cms_career = None
        if requested and not resolved_code:
            cms_career = (
                db.query(Career)
                .filter(func.lower(Career.career_name) == requested.casefold())
                .first()
            )

            # An existing CMS mapping takes priority.
            if cms_career and cms_career.onet_code:
                resolved_code = cms_career.onet_code.strip()

        # If no CMS mapping exists, resolve the name using O*NET's
        # official titles and Sample of Reported Job Titles.

        # ----------------------------------------------------
        # STEP 3: CONNECT TO O*NET DATABASE
        # ----------------------------------------------------

        with onet_engine.connect() as conn:

            if resolved_code:

                # Restrict profiles to O*NET Computer and Mathematical
                # Occupations (SOC major group 15) only.
                if not (resolved_code.startswith("15-12") or resolved_code.startswith("15-2051")):
                    raise HTTPException(
                        status_code=400,
                        detail=(
                            "Only Computer Science and closely related "
                            "computer/IT occupations (O*NET SOC 15-xxxx) "
                            "are supported."
                        )
                    )

                # Explicit O*NET selection or existing CMS mapping:
                # Retrieve occupation using the exact
                # O*NET-SOC code stored in CMS.

                occupation_rows = _rows(
                    conn,
                    """
                    SELECT
                        onetsoc_code,
                        title,
                        description
                    FROM occupation_data
                    WHERE onetsoc_code = :code
                    LIMIT 1
                    """,
                    {
                        "code": resolved_code
                    }
                )

            else:
                # Resolve an unmapped CMS career using O*NET official titles
                # and reported job titles. Support common title variations.
                import re

                normalized = re.sub(
                    r"[^a-z0-9]+", " ", requested.lower()
                ).strip()
                raw_tokens = [
                    token for token in normalized.split() if len(token) > 1
                ]

                # In "AI / Machine Learning Engineer", AI is an alternate
                # description, not a required extra word in the O*NET title.
                if "ai" in raw_tokens and "machine" in raw_tokens and "learning" in raw_tokens:
                    raw_tokens.remove("ai")

                singular = {
                    "engineering": "engineer", "engineers": "engineer",
                    "developers": "developer", "development": "developer",
                    "programmers": "programmer", "programming": "programmer",
                    "analysts": "analyst", "architects": "architect",
                    "designers": "designer", "specialists": "specialist",
                    "technicians": "technician", "scientists": "scientist",
                }
                tokens = list(dict.fromkeys(
                    singular.get(token, token) for token in raw_tokens
                ))
                token_variants = {
                    "frontend": ["frontend", "front end", "front-end"],
                    "backend": ["backend", "back end", "back-end"],
                    "fullstack": ["fullstack", "full stack", "full-stack"],
                }
                token_params = {}

                def profile_match(column, prefix):
                    groups = []
                    for index, token in enumerate(tokens):
                        variants = token_variants.get(token, [token])
                        choices = []
                        for variant_index, variant in enumerate(variants):
                            key = f"profile_{prefix}_{index}_{variant_index}"
                            token_params[key] = f"%{variant}%"
                            choices.append(f"LOWER({column}) LIKE :{key}")
                        groups.append("(" + " OR ".join(choices) + ")")
                    return " AND ".join(groups) if groups else "1=0"

                occupation_match = profile_match("od.title", "occupation")
                job_title_match = profile_match("jt.job_title", "job")

                occupation_rows = _rows(
                    conn,
                    f"""
                    SELECT
                        od.onetsoc_code,
                        od.title,
                        od.description
                    FROM occupation_data od
                    LEFT JOIN job_titles jt
                        ON jt.onetsoc_code = od.onetsoc_code
                    WHERE
                        (od.onetsoc_code LIKE '15-12%' OR od.onetsoc_code LIKE '15-2051%')
                        AND (
                            LOWER(od.title) = LOWER(:requested)
                            OR LOWER(jt.job_title) = LOWER(:requested)
                            OR ({occupation_match})
                            OR ({job_title_match})
                        )
                    GROUP BY od.onetsoc_code, od.title, od.description
                    ORDER BY
                        GREATEST(
                            MAX(CASE WHEN LOWER(od.title) = LOWER(:requested) THEN 1000 ELSE 0 END),
                            MAX(CASE WHEN LOWER(jt.job_title) = LOWER(:requested) THEN 950 ELSE 0 END),
                            MAX(CASE WHEN ({occupation_match}) THEN 800 ELSE 0 END),
                            MAX(CASE WHEN ({job_title_match}) THEN 700 ELSE 0 END)
                        ) DESC,
                        od.title
                    LIMIT 1
                    """,
                    {
                        **token_params,
                        "requested": requested,
                    }
                )

            if not occupation_rows:

                raise HTTPException(
                    status_code=404,
                    detail=(
                        "No matching occupation was found "
                        "in O*NET 31.0."
                    )
                )

            occupation = occupation_rows[0]

            code = occupation["onetsoc_code"].strip()

            params = {
                "code": code
            }

            reported_titles_rows = _rows(
                conn,
                """
                SELECT DISTINCT job_title AS name
                FROM job_titles
                WHERE onetsoc_code = :code
                ORDER BY job_title
                LIMIT 30
                """,
                params
            )

            # ------------------------------------------------
            # STEP 4: WORK ACTIVITIES
            # ------------------------------------------------

            activities = _rows(
                conn,
                """
                SELECT
                    r.element_name AS name
                FROM work_activities w
                JOIN content_model_reference r
                    ON r.element_id = w.element_id
                WHERE w.onetsoc_code = :code
                  AND w.scale_id = 'IM'
                ORDER BY
                    w.data_value DESC,
                    r.element_name
                LIMIT 8
                """,
                params
            )

            # ------------------------------------------------
            # STEP 5: ESSENTIAL SKILLS
            # ------------------------------------------------

            skills = _rows(
                conn,
                """
                SELECT
                    r.element_name AS name
                FROM essential_skills e
                JOIN content_model_reference r
                    ON r.element_id = e.element_id
                WHERE e.onetsoc_code = :code
                  AND e.scale_id = 'IM'
                ORDER BY
                    e.data_value DESC,
                    r.element_name
                LIMIT 8
                """,
                params
            )

            # ------------------------------------------------
            # STEP 6: KNOWLEDGE
            # ------------------------------------------------

            knowledge = _rows(
                conn,
                """
                SELECT
                    r.element_name AS name
                FROM knowledge k
                JOIN content_model_reference r
                    ON r.element_id = k.element_id
                WHERE k.onetsoc_code = :code
                  AND k.scale_id = 'IM'
                ORDER BY
                    k.data_value DESC,
                    r.element_name
                LIMIT 8
                """,
                params
            )

            # ------------------------------------------------
            # STEP 7: TECHNOLOGIES
            # ------------------------------------------------

            technologies = _rows(
                conn,
                """
                SELECT
                    workplace_example AS name
                FROM software_skills
                WHERE onetsoc_code = :code
                GROUP BY workplace_example
                ORDER BY
                    MAX(hot_technology) DESC,
                    MAX(in_demand) DESC,
                    workplace_example
                LIMIT 8
                """,
                params
            )

            # ------------------------------------------------
            # STEP 8: TASK STATEMENTS
            # ------------------------------------------------

            tasks = _rows(
                conn,
                """
                SELECT
                    task AS name
                FROM task_statements
                WHERE onetsoc_code = :code
                ORDER BY
                    CASE
                        WHEN task_type = 'Core'
                        THEN 0
                        ELSE 1
                    END,
                    task
                LIMIT 5
                """,
                params
            )

            # ------------------------------------------------
            # STEP 9: RETURN OCCUPATION PROFILE
            # ------------------------------------------------

            return {
                "code": code,

                "title": occupation["title"],

                "description": occupation["description"],

                "reported_job_titles": [
                    row["name"]
                    for row in reported_titles_rows
                    if row["name"]
                ],

                "activities": [
                    row["name"]
                    for row in activities
                ],

                "skills": [
                    row["name"]
                    for row in skills
                ],

                "knowledge": [
                    row["name"]
                    for row in knowledge
                ],

                "technologies": [
                    row["name"]
                    for row in technologies
                    if row["name"]
                ],

                "tasks": [
                    row["name"]
                    for row in tasks
                ],

                "source": "O*NET 31.0",

                "source_note": (
                    "Career Information Source: O*NET Database"
                ),
            }

    except HTTPException:
        raise

    except SQLAlchemyError as exc:

        logging.exception(
            "O*NET database query failed"
        )

        raise HTTPException(
            status_code=503,
            detail=(
                "O*NET database query failed. "
                "Check the backend terminal for the actual database error."
            )
        ) from exc
