
from fastapi import APIRouter, HTTPException, Query
from sqlalchemy import create_engine, text
from sqlalchemy.engine import URL
from sqlalchemy.exc import SQLAlchemyError

from app.core.config import settings

router = APIRouter(prefix="/onet", tags=["O*NET Reference"])

# Connect to the separate O*NET database.
# This does not change or modify cms_db.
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
#test the connection to the O*NET database and print the occupation count

from sqlalchemy import text

try:
    with onet_engine.connect() as connection:
        result = connection.execute(
            text("SELECT COUNT(*) FROM occupation_data")
        )
        print("O*NET occupation count:", result.scalar())
except Exception:
    import logging
    logging.exception("O*NET database connection test failed")



# Search aliases only. Occupational descriptions and reference data
# are retrieved from MySQL, not embedded in this file.
OCCUPATION_SEARCH_ALIASES = {
    "software engineer": "Software Developers",
    "software developer": "Software Developers",
    "backend developer": "Software Developers",
    "full-stack developer": "Software Developers",
    "frontend developer": "Web Developers",
    "web developer": "Web Developers",
    "soc analyst": "Information Security Analysts",
    "security analyst": "Information Security Analysts",
    "cybersecurity analyst": "Information Security Analysts",
    "information security analyst": "Information Security Analysts",
    "penetration tester": "Penetration Testers",
    "network engineer": "Computer Network Architects",
    "database administrator": "Database Administrators",
    "cloud engineer": "Computer Network Architects",
    "devops engineer": "Software Developers",
    "data scientist": "Data Scientists",
    "data analyst": "Data Scientists",
}


def _rows(conn, sql, params):
    result = conn.execute(text(sql), params)
    return [dict(row._mapping) for row in result.fetchall()]


@router.get("/occupation-profile")
def get_occupation_profile(
    career_name: str = Query(..., min_length=1, max_length=150)
):
    requested = career_name.strip()

    if not requested:
        raise HTTPException(
            status_code=422,
            detail="career_name is required",
        )

    search_title = OCCUPATION_SEARCH_ALIASES.get(
        requested.casefold(),
        requested,
    )

    try:
        with onet_engine.connect() as conn:
            # Find the occupation in the imported O*NET data.
            occupation_rows = _rows(
                conn,
                """
                SELECT onetsoc_code, title, description
                FROM occupation_data
                WHERE LOWER(title) = LOWER(:title)
                ORDER BY onetsoc_code
                LIMIT 1
                """,
                {"title": search_title},
            )

            # If there is no exact match, try a title substring.
            if not occupation_rows:
                occupation_rows = _rows(
                    conn,
                    """
                    SELECT onetsoc_code, title, description
                    FROM occupation_data
                    WHERE LOWER(title) LIKE LOWER(:title)
                    ORDER BY CHAR_LENGTH(title), title
                    LIMIT 1
                    """,
                    {"title": f"%{search_title}%"},
                )

            if not occupation_rows:
                raise HTTPException(
                    status_code=404,
                    detail=(
                        "No matching occupation was found "
                        "in O*NET 31.0."
                    ),
                )

            occupation = occupation_rows[0]
            code = occupation["onetsoc_code"].strip()
            params = {"code": code}

            # Important: the scale and column names must match
            # the tables imported into your onet_31_0 schema.
            activities = _rows(
                conn,
                """
                SELECT r.element_name AS name
                FROM work_activities w
                JOIN content_model_reference r
                    ON r.element_id = w.element_id
                WHERE w.onetsoc_code = :code
                  AND w.scale_id = 'IM'
                ORDER BY w.data_value DESC, r.element_name
                LIMIT 8
                """,
                params,
            )


            skills = _rows(
                conn,
                """
                SELECT r.element_name AS name
                FROM essential_skills e
                JOIN content_model_reference r
                    ON r.element_id = e.element_id
                WHERE e.onetsoc_code = :code
                  AND e.scale_id = 'IM'
                ORDER BY e.data_value DESC, r.element_name
                LIMIT 8
                """,
                params,
            )

            knowledge = _rows(
                conn,
                "SELECT r.element_name AS name FROM knowledge k "
                "JOIN content_model_reference r "
                "ON r.element_id = k.element_id "
                "WHERE k.onetsoc_code = :code AND k.scale_id = 'IM' "
                "ORDER BY k.data_value DESC, r.element_name LIMIT 8",
                params,
            )

            technologies = _rows(
                conn,
                """
                SELECT workplace_example AS name
                FROM software_skills
                WHERE onetsoc_code = :code
                GROUP BY workplace_example
                ORDER BY
                    MAX(hot_technology) DESC,
                    MAX(in_demand) DESC,
                    workplace_example
                LIMIT 8
                """,
                params,
            )

            tasks = _rows(
                conn,
                """
                SELECT task AS name
                FROM task_statements
                WHERE onetsoc_code = :code
                ORDER BY
                    CASE WHEN task_type = 'Core'
                         THEN 0 ELSE 1 END,
                    task
                LIMIT 5
                """,
                params,
            )
            
            return {
                "code": code,
                "title": occupation["title"],
                "description": occupation["description"],
                "activities": [row["name"] for row in activities],
                "skills": [row["name"] for row in skills],
                "knowledge": [row["name"] for row in knowledge],
                "technologies": [
                    row["name"] for row in technologies
                    if row["name"]
                ],
                "tasks": [row["name"] for row in tasks],
                "source": "O*NET 31.0",
                "source_note": (
                    "Career Information Source: O*NET Database"
                ),
            }

    except HTTPException:
        raise

    except SQLAlchemyError as exc:
        import logging
        logging.exception("O*NET database query failed")

        raise HTTPException(
            status_code=503,
            detail=(
                "O*NET database query failed. "
                "Check the backend terminal for the actual database error."
            ),
        ) from exc