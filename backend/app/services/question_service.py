from sqlalchemy.orm import Session

from app.repositories.question_repository import (
    QuestionRepository
)

from app.schemas.question import (
    QuestionCreate,
    QuestionUpdate
)


class QuestionService:

    # ============================================================
    # GET ALL QUESTIONS
    # ============================================================

    @staticmethod
    def get_all_questions(db: Session):

        return QuestionRepository.get_all(db)

    # ============================================================
    # GET QUESTION BY ID
    # ============================================================

    @staticmethod
    def get_question_by_id(
        db: Session,
        question_id: int
    ):

        return QuestionRepository.get_by_id(
            db,
            question_id
        )

    # ============================================================
    # GET PROFILE-BASED ASSESSMENT QUESTIONS
    # ============================================================

    @staticmethod
    def get_random_assessment_questions(
        db: Session,
        student_id: int,
        question_count: int = 30
    ):

        return QuestionRepository.get_random_assessment_questions(
            db,
            student_id,
            question_count
        )

    # ============================================================
    # GET SECTION A QUESTIONS
    # ============================================================

    @staticmethod
    def get_random_section_a_questions(db: Session):

        return QuestionRepository.get_random_section_a_questions(db)

    # ============================================================
    # GET SECTION B QUESTIONS
    # ============================================================

    @staticmethod
    def get_random_section_b_questions(
        db: Session,
        student_id: int
    ):

        return QuestionRepository.get_random_section_b_questions(
            db,
            student_id
        )

    # ============================================================
    # CREATE QUESTION
    # ============================================================

    @staticmethod
    def create_question(
        db: Session,
        question: QuestionCreate
    ):

        return QuestionRepository.create(
            db,
            question
        )

    # ============================================================
    # UPDATE QUESTION
    # ============================================================

    @staticmethod
    def update_question(
        db: Session,
        question_id: int,
        question: QuestionUpdate
    ):

        db_question = QuestionRepository.get_by_id(
            db,
            question_id
        )

        if db_question is None:
            return None

        return QuestionRepository.update(
            db,
            db_question,
            question
        )

    # ============================================================
    # DELETE QUESTION
    # ============================================================

    @staticmethod
    def delete_question(
        db: Session,
        question_id: int
    ):

        db_question = QuestionRepository.get_by_id(
            db,
            question_id
        )

        if db_question is None:
            return False

        QuestionRepository.delete(
            db,
            db_question
        )

        return True
