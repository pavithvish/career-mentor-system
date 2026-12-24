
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
    keyword: str = Query(
        ...,
        min_length=1,
        max_length=150
    )
):
    """
    Search O*NET occupations using occupation titles,
    descriptions and alternative job titles.
    Supports partial and multi-word searches.
    """

    requested = keyword.strip()

    if not requested:
        raise HTTPException(
            status_code=422,
            detail="keyword is required"
        )

    # Normalize common occupation wording.
    normalized = requested.lower().replace("-", " ")
    tokens = normalized.split()

    try:
        with onet_engine.connect() as conn:

            # Match every search word against alternative
            # job titles, allowing additional words in between.
            title_conditions = []
            params = {}

            for index, token in enumerate(tokens):
                variants = [token]

                if token == "backend":
                    variants.append("back-end")
                elif token == "frontend":
                    variants.append("front-end")
                elif token == "fullstack":
                    variants.append("full-stack")

                placeholders = []

                for variant_index, variant in enumerate(variants):
                    param_name = (
                        f"token_{index}_{variant_index}"
                    )

                    placeholders.append(
                        f"LOWER(jt.job_title) "
                        f"LIKE :{param_name}"
                    )

                    params[param_name] = f"%{variant}%"

                title_conditions.append(
                    "(" + " OR ".join(placeholders) + ")"
                )

            title_match = " AND ".join(title_conditions)

            params["keyword"] = f"%{requested}%"

            sql = f"""
                SELECT
                    od.onetsoc_code AS code,
                    od.title,
                    od.description,

                    GROUP_CONCAT(
                        DISTINCT jt.job_title
                        ORDER BY jt.job_title
                        SEPARATOR ' | '
                    ) AS matched_job_titles

                FROM occupation_data od

                LEFT JOIN job_titles jt
                    ON jt.onetsoc_code = od.onetsoc_code

                WHERE
                    LOWER(od.title) LIKE LOWER(:keyword)

                    OR LOWER(od.description)
                        LIKE LOWER(:keyword)

                    OR (
                        {title_match}
                    )

                GROUP BY
                    od.onetsoc_code,
                    od.title,
                    od.description

                ORDER BY
                    CASE
                        WHEN LOWER(od.title) =
                             LOWER(:keyword)
                        THEN 0
                        ELSE 1
                    END,
                    od.title

                LIMIT 20
            """

            occupations = _rows(
                conn,
                sql,
                params
            )

            return occupations

    except SQLAlchemyError as exc:

        logging.exception(
            "O*NET occupation search failed"
        )

        raise HTTPException(
            status_code=503,
            detail=(
                "O*NET occupation search failed. "
                "Check the backend logs for the actual error."
            )
        ) from exc

# ============================================================
# GET O*NET OCCUPATION PROFILE
# ============================================================

@router.get("/occupation-profile")
def get_occupation_profile(
    career_name: str = Query(
        ...,
        min_length=1,
        max_length=150
    ),
    db: Session = Depends(get_db),
):

    requested = career_name.strip()

    if not requested:
        raise HTTPException(
            status_code=422,
            detail="career_name is required"
        )

    try:

        # ----------------------------------------------------
        # STEP 1: FIND THE CAREER IN CMS DATABASE
        # ----------------------------------------------------

        cms_career = (
            db.query(Career)
            .filter(
                func.lower(Career.career_name)
                == requested.casefold()
            )
            .first()
        )

        if cms_career:

            # Get the O*NET code stored in CMS.
            if not cms_career.onet_code:

                raise HTTPException(
                    status_code=404,
                    detail=(
                        "This CMS career does not have an "
                        "O*NET occupation mapping. Please "
                        "configure its O*NET code in "
                        "Career Management."
                    )
                )

            onet_code = cms_career.onet_code.strip()

        else:

            # ------------------------------------------------
            # STEP 2: ALLOW DIRECT O*NET OCCUPATION SEARCH
            # ------------------------------------------------

            # If the supplied name is not a CMS career,
            # search the O*NET occupation title directly.

            onet_code = None

        # ----------------------------------------------------
        # STEP 3: CONNECT TO O*NET DATABASE
        # ----------------------------------------------------

        with onet_engine.connect() as conn:

            if onet_code:

                # CMS career:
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
                        "code": onet_code
                    }
                )

            else:

                # Manual O*NET occupation search:
                # Try exact occupation title first.

                occupation_rows = _rows(
                    conn,
                    """
                    SELECT
                        onetsoc_code,
                        title,
                        description
                    FROM occupation_data
                    WHERE LOWER(title) = LOWER(:title)
                    ORDER BY onetsoc_code
                    LIMIT 1
                    """,
                    {
                        "title": requested
                    }
                )

                # If there is no exact title match,
                # try a title substring.

                if not occupation_rows:

                    occupation_rows = _rows(
                        conn,
                        """
                        SELECT
                            onetsoc_code,
                            title,
                            description
                        FROM occupation_data
                        WHERE LOWER(title) LIKE LOWER(:title)
                        ORDER BY
                            CHAR_LENGTH(title),
                            title
                        LIMIT 1
                        """,
                        {
                            "title": f"%{requested}%"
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
