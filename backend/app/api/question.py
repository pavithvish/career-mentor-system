
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.auth.dependencies import get_current_student
from app.database.connection import get_db
from app.services.question_service import QuestionService

from app.schemas.question import (
    QuestionCreate,
    QuestionUpdate,
    QuestionResponse
)

from app.models import (
    StudentSkill,
    Project,
    StudentCertification,
    AssessmentAttempt,
    AssessmentAttemptQuestion,
    AssessmentResponse,
    QuestionOption,
    OrientationResult
)


router = APIRouter(
    prefix="/questions",
    tags=["Questions"]
)


# ============================================================
# GET ALL QUESTIONS
# ============================================================

@router.get(
    "/",
    response_model=list[QuestionResponse]
)
def get_questions(
    db: Session = Depends(get_db)
):
    return QuestionService.get_all_questions(db)


# ============================================================
# CHECK CAREER PROFILE REQUIREMENTS
# ============================================================

def validate_career_profile(db: Session, student_id: int):

    skill_count = db.query(StudentSkill).filter(
        StudentSkill.student_id == student_id
    ).count()

    project_count = db.query(Project).filter(
        Project.student_id == student_id
    ).count()

    certification_count = db.query(StudentCertification).filter(
        StudentCertification.student_id == student_id
    ).count()

    print("========== CAREER PROFILE VALIDATION ==========")
    print("Student ID:", student_id)
    print("Skills:", skill_count)
    print("Projects:", project_count)
    print("Certifications:", certification_count)
    print("================================================")

    missing_requirements = []

    if skill_count < 5:
        missing_requirements.append(
            f"At least 5 skills required (currently {skill_count})"
        )

    if project_count < 1:
        missing_requirements.append(
            f"At least 1 project required (currently {project_count})"
        )

    if certification_count < 1:
        missing_requirements.append(
            f"At least 1 certification required (currently {certification_count})"
        )

    if missing_requirements:
        raise HTTPException(
            status_code=400,
            detail={
                "message": "Please complete your Career Profile before starting the assessment.",
                "missing_requirements": missing_requirements,
                "current_profile": {
                    "skills": skill_count,
                    "projects": project_count,
                    "certifications": certification_count
                }
            }
        )


# ============================================================
# VERIFY ASSESSMENT ATTEMPT OWNERSHIP
# ============================================================

def get_owned_attempt(
    db: Session,
    attempt_id: int,
    student_id: int
):

    attempt = (
        db.query(AssessmentAttempt)
        .filter(
            AssessmentAttempt.attempt_id == attempt_id,
            AssessmentAttempt.student_id == student_id
        )
        .first()
    )

    if attempt is None:
        raise HTTPException(
            status_code=404,
            detail="Assessment attempt not found."
        )

    if attempt.status != "IN_PROGRESS":
        raise HTTPException(
            status_code=400,
            detail="This assessment attempt is no longer active."
        )

    return attempt


# ============================================================
# GET ASSIGNED QUESTIONS FOR AN ATTEMPT
# ============================================================

def get_assigned_questions(
    db: Session,
    attempt_id: int,
    section: str
):

    assignments = (
        db.query(AssessmentAttemptQuestion)
        .filter(
            AssessmentAttemptQuestion.attempt_id == attempt_id,
            AssessmentAttemptQuestion.section == section
        )
        .order_by(
            AssessmentAttemptQuestion.question_order
        )
        .all()
    )

    return [assignment.question for assignment in assignments]


# ============================================================
# ASSIGN QUESTIONS TO AN ATTEMPT
# ============================================================

def assign_questions(
    db: Session,
    attempt_id: int,
    section: str,
    questions: list
):

    expected_count = 10 if section == "A" else 20

    if len(questions) != expected_count:
        raise HTTPException(
            status_code=400,
            detail=(
                f"Exactly {expected_count} questions are required "
                f"for Section {section}. "
                f"Currently available: {len(questions)}."
            )
        )

    for index, question in enumerate(questions, start=1):

        assignment = AssessmentAttemptQuestion(
            attempt_id=attempt_id,
            question_id=question.question_id,
            section=section,
            question_order=index
        )

        db.add(assignment)

    db.flush()


# ============================================================
# GET SECTION A QUESTIONS
# ============================================================

@router.get(
    "/assessment/{attempt_id}/section-a",
    response_model=list[QuestionResponse]
)
def get_section_a_questions(
    attempt_id: int,
    db: Session = Depends(get_db),
    current_student=Depends(get_current_student)
):

    student_id = current_student.student_id

    # Verify attempt ownership and status
    get_owned_attempt(
        db,
        attempt_id,
        student_id
    )

    # Validate the career profile
    validate_career_profile(
        db,
        student_id
    )

    # Check whether Section A was already assigned
    existing_questions = get_assigned_questions(
        db,
        attempt_id,
        "A"
    )

    if existing_questions:

        if len(existing_questions) != 10:
            raise HTTPException(
                status_code=400,
                detail="The assigned Section A question count is invalid."
            )

        return existing_questions

    # Generate Section A questions only once
    questions = QuestionService.get_random_section_a_questions(db)

    if questions is None:
        questions = []

    # Save the question assignments
    assign_questions(
        db,
        attempt_id,
        "A",
        questions
    )

    db.commit()

    return get_assigned_questions(
        db,
        attempt_id,
        "A"
    )


# ============================================================
# CALCULATE AND SAVE SECTION A ORIENTATION
# ============================================================

def calculate_and_save_orientation(
    db: Session,
    attempt_id: int
):

    # Get assigned Section A question IDs
    assignments = (
        db.query(AssessmentAttemptQuestion)
        .filter(
            AssessmentAttemptQuestion.attempt_id == attempt_id,
            AssessmentAttemptQuestion.section == "A"
        )
        .all()
    )

    if len(assignments) != 10:
        raise HTTPException(
            status_code=400,
            detail="Section A must contain exactly 10 assigned questions."
        )

    assigned_question_ids = [
        assignment.question_id
        for assignment in assignments
    ]

    # Get saved Section A answers
    responses = (
        db.query(AssessmentResponse)
        .filter(
            AssessmentResponse.attempt_id == attempt_id,
            AssessmentResponse.question_id.in_(
                assigned_question_ids
            )
        )
        .all()
    )

    if len(responses) != 10:
        raise HTTPException(
            status_code=400,
            detail=(
                "Please answer all 10 Section A questions "
                "before proceeding to Section B."
            )
        )

    technical_total = 0
    management_total = 0

    # Calculate orientation scores
    for response in responses:

        option = (
            db.query(QuestionOption)
            .filter(
                QuestionOption.option_id == response.option_id,
                QuestionOption.question_id == response.question_id
            )
            .first()
        )

        if option is None:
            raise HTTPException(
                status_code=400,
                detail="An invalid Section A answer was found."
            )

        technical_total += option.technical_score or 0
        management_total += option.management_score or 0

    # Determine dominant orientation
    if technical_total >= management_total:
        orientation_type = "TECHNICAL"
    else:
        orientation_type = "MANAGEMENT"

    # Check whether an orientation result already exists
    orientation = (
        db.query(OrientationResult)
        .filter(
            OrientationResult.attempt_id == attempt_id
        )
        .first()
    )

    if orientation is None:

        orientation = OrientationResult(
            attempt_id=attempt_id,
            technical_score=technical_total,
            management_score=management_total,
            orientation_result=orientation_type
        )

        db.add(orientation)

    else:

        orientation.technical_score = technical_total
        orientation.management_score = management_total
        orientation.orientation_result = orientation_type

    return {
        "technical_score": technical_total,
        "management_score": management_total,
        "orientation_result": orientation_type
    }


# ============================================================
# TRANSITION TO SECTION B
# ============================================================

@router.post(
    "/assessment/{attempt_id}/section-b",
    response_model=list[QuestionResponse]
)
def start_section_b(
    attempt_id: int,
    db: Session = Depends(get_db),
    current_student=Depends(get_current_student)
):

    student_id = current_student.student_id

    # Verify attempt ownership and status
    get_owned_attempt(
        db,
        attempt_id,
        student_id
    )

    # Check whether Section B was already assigned
    existing_questions = get_assigned_questions(
        db,
        attempt_id,
        "B"
    )

    if existing_questions:

        if len(existing_questions) != 20:
            raise HTTPException(
                status_code=400,
                detail="The assigned Section B question count is invalid."
            )

        return existing_questions

    # Calculate and save orientation after all Section A answers
    calculate_and_save_orientation(
        db,
        attempt_id
    )

    # Generate 20 profile-based Section B questions
    questions = QuestionService.get_random_section_b_questions(
        db,
        student_id
    )

    if questions is None:
        questions = []

    # Save Section B assignments
    assign_questions(
        db,
        attempt_id,
        "B",
        questions
    )

    db.commit()

    return get_assigned_questions(
        db,
        attempt_id,
        "B"
    )


# ============================================================
# GET SECTION B QUESTIONS AFTER REFRESH
# ============================================================

@router.get(
    "/assessment/{attempt_id}/section-b",
    response_model=list[QuestionResponse]
)
def get_section_b_questions(
    attempt_id: int,
    db: Session = Depends(get_db),
    current_student=Depends(get_current_student)
):

    student_id = current_student.student_id

    get_owned_attempt(
        db,
        attempt_id,
        student_id
    )

    questions = get_assigned_questions(
        db,
        attempt_id,
        "B"
    )

    if len(questions) != 20:
        raise HTTPException(
            status_code=400,
            detail="Section B has not been assigned yet. Complete Section A first."
        )

    return questions


# ============================================================
# LEGACY PROFILE-BASED ASSESSMENT QUESTIONS
# ============================================================

@router.get(
    "/assessment",
    response_model=list[QuestionResponse],
    deprecated=True
)
def get_assessment_questions(
    db: Session = Depends(get_db),
    current_student=Depends(get_current_student)
):

    student_id = current_student.student_id

    validate_career_profile(db, student_id)

    questions = QuestionService.get_random_assessment_questions(
        db,
        student_id,
        30
    )

    if questions is None:
        raise HTTPException(
            status_code=400,
            detail=(
                "Unable to generate your assessment. "
                "There are not enough questions matching "
                "your Career Profile."
            )
        )

    return questions


# ============================================================
# GET QUESTION BY ID
# ============================================================

@router.get(
    "/{question_id}",
    response_model=QuestionResponse
)
def get_question(
    question_id: int,
    db: Session = Depends(get_db)
):

    question = QuestionService.get_question_by_id(
        db,
        question_id
    )

    if question is None:
        raise HTTPException(
            status_code=404,
            detail="Question not found."
        )

    return question


# ============================================================
# CREATE QUESTION
# ============================================================

@router.post(
    "/",
    response_model=QuestionResponse
)
def create_question(
    question: QuestionCreate,
    db: Session = Depends(get_db)
):
    return QuestionService.create_question(db, question)


# ============================================================
# UPDATE QUESTION
# ============================================================

@router.put(
    "/{question_id}",
    response_model=QuestionResponse
)
def update_question(
    question_id: int,
    question: QuestionUpdate,
    db: Session = Depends(get_db)
):

    updated_question = QuestionService.update_question(
        db,
        question_id,
        question
    )

    if updated_question is None:
        raise HTTPException(
            status_code=404,
            detail="Question not found."
        )

    return updated_question


# ============================================================
# DELETE QUESTION
# ============================================================

@router.delete("/{question_id}")
def delete_question(
    question_id: int,
    db: Session = Depends(get_db)
):

    deleted = QuestionService.delete_question(
        db,
        question_id
    )

    if not deleted:
        raise HTTPException(
            status_code=404,
            detail="Question not found."
        )

    return {
        "message": "Question deleted successfully."
    }
