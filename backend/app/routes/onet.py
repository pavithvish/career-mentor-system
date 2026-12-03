
import logging

from fastapi import APIRouter, HTTPException, Query
from sqlalchemy import create_engine, text
from sqlalchemy.engine import URL
from sqlalchemy.exc import SQLAlchemyError

from app.core.config import settings


router = APIRouter(
    prefix="/onet",
    tags=["O*NET Reference"]
)


# ============================================================
# O*NET DATABASE CONNECTION
# ============================================================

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
# TEST DATABASE CONNECTION
# ============================================================

try:
    with onet_engine.connect() as connection:

        occupation_count = connection.execute(
            text("SELECT COUNT(*) FROM occupation_data")
        ).scalar()

        job_title_count = connection.execute(
            text("SELECT COUNT(*) FROM job_titles")
        ).scalar()

        print("O*NET occupations:", occupation_count)
        print("O*NET job titles:", job_title_count)

except Exception:
    logging.exception("O*NET database connection test failed")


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
        min_length=2,
        max_length=150
    )
):

    search_term = keyword.strip()

    if len(search_term) < 2:
        raise HTTPException(
            status_code=422,
            detail="Enter at least 2 characters."
        )

    try:
        with onet_engine.connect() as conn:

            occupations = _rows(
                conn,
                """
                SELECT
                    o.onetsoc_code AS code,
                    o.title,
                    o.description,

                    GROUP_CONCAT(
                        DISTINCT j.job_title
                        ORDER BY j.job_title
                        SEPARATOR ', '
                    ) AS matched_job_titles,

                    MAX(
                        CASE
                            WHEN LOWER(o.title) = LOWER(:exact)
                            THEN 0

                            WHEN LOWER(j.job_title) = LOWER(:exact)
                            THEN 1

                            WHEN LOWER(o.title)
                                LIKE LOWER(:keyword)
                            THEN 2

                            ELSE 3
                        END
                    ) AS match_priority

                FROM occupation_data o

                LEFT JOIN job_titles j
                    ON j.onetsoc_code = o.onetsoc_code
                    AND LOWER(j.job_title) LIKE LOWER(:keyword)

                WHERE
                    LOWER(o.title) LIKE LOWER(:keyword)

                    OR LOWER(o.description) LIKE LOWER(:keyword)

                    OR LOWER(j.job_title) LIKE LOWER(:keyword)

                GROUP BY
                    o.onetsoc_code,
                    o.title,
                    o.description

                ORDER BY
                    match_priority,
                    o.title

                LIMIT 20
                """,
                {
                    "keyword": f"%{search_term}%",
                    "exact": search_term
                }
            )

            return {
                "total": len(occupations),
                "occupations": [
                    {
                        "code": row["code"],
                        "title": row["title"],
                        "description": row["description"],
                        "matched_job_titles": (
                            row["matched_job_titles"] or ""
                        )
                    }
                    for row in occupations
                ]
            }

    except SQLAlchemyError as exc:

        logging.exception("O*NET occupation search failed")

        raise HTTPException(
            status_code=503,
            detail="Unable to search O*NET occupations."
        ) from exc


# ============================================================
# GET O*NET OCCUPATION PROFILE
# ============================================================

@router.get("/occupation-profile")
def get_occupation_profile(
    career_name: str = Query(
        None,
        min_length=1,
        max_length=150
    ),

    onetsoc_code: str = Query(
        None,
        min_length=1,
        max_length=10
    )
):

    if not career_name and not onetsoc_code:
        raise HTTPException(
            status_code=422,
            detail="Provide career_name or onetsoc_code."
        )

    requested = career_name.strip() if career_name else None

    try:
        with onet_engine.connect() as conn:

            # ------------------------------------------------
            # FIND BY EXACT O*NET CODE
            # ------------------------------------------------

            if onetsoc_code:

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
                        "code": onetsoc_code.strip()
                    }
                )

            else:

                # --------------------------------------------
                # FIND EXACT OCCUPATION OR JOB TITLE
                # --------------------------------------------

                occupation_rows = _rows(
                    conn,
                    """
                    SELECT
                        o.onetsoc_code,
                        o.title,
                        o.description

                    FROM occupation_data o

                    WHERE
                        LOWER(o.title) = LOWER(:keyword)

                        OR EXISTS (
                            SELECT 1
                            FROM job_titles j

                            WHERE j.onetsoc_code = o.onetsoc_code

                            AND LOWER(j.job_title) = LOWER(:keyword)
                        )

                    ORDER BY
                        CASE
                            WHEN LOWER(o.title) = LOWER(:keyword)
                            THEN 0
                            ELSE 1
                        END,

                        o.title

                    LIMIT 1
                    """,
                    {
                        "keyword": requested
                    }
                )

                # --------------------------------------------
                # FALLBACK: PARTIAL MATCH
                # --------------------------------------------

                if not occupation_rows:

                    occupation_rows = _rows(
                        conn,
                        """
                        SELECT
                            o.onetsoc_code,
                            o.title,
                            o.description

                        FROM occupation_data o

                        WHERE
                            LOWER(o.title) LIKE LOWER(:keyword)

                            OR EXISTS (
                                SELECT 1
                                FROM job_titles j

                                WHERE j.onetsoc_code = o.onetsoc_code

                                AND LOWER(j.job_title)
                                    LIKE LOWER(:keyword)
                            )

                        ORDER BY
                            o.title

                        LIMIT 1
                        """,
                        {
                            "keyword": f"%{requested}%"
                        }
                    )

            if not occupation_rows:

                raise HTTPException(
                    status_code=404,
                    detail="No matching O*NET occupation found."
                )

            occupation = occupation_rows[0]

            code = occupation["onetsoc_code"].strip()

            params = {
                "code": code
            }

            # ------------------------------------------------
            # REPORTED JOB TITLES
            # ------------------------------------------------

            job_titles = _rows(
                conn,
                """
                SELECT DISTINCT
                    job_title AS name

                FROM job_titles

                WHERE onetsoc_code = :code

                ORDER BY job_title

                LIMIT 20
                """,
                params
            )

            # ------------------------------------------------
            # WORK ACTIVITIES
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
            # SKILLS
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
            # KNOWLEDGE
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
            # TECHNOLOGIES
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
            # TASKS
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
            # RETURN OCCUPATION PROFILE
            # ------------------------------------------------

            return {
                "code": code,

                "title": occupation["title"],

                "description": occupation["description"],

                "job_titles": [
                    row["name"]
                    for row in job_titles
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
                )
            }

    except HTTPException:
        raise

    except SQLAlchemyError as exc:

        logging.exception("O*NET database query failed")

        raise HTTPException(
            status_code=503,
            detail="O*NET database query failed. Check backend terminal."
        ) from exc
