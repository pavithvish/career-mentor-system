
import random

from sqlalchemy.orm import Session

from app.models.question import Question

from app.schemas.question import (
    QuestionCreate,
    QuestionUpdate
)


class QuestionRepository:

    # ============================================================
    # GET ALL QUESTIONS
    # ============================================================

    @staticmethod
    def get_all(db: Session):

        return db.query(Question).all()


    # ============================================================
    # GET QUESTION BY ID
    # ============================================================

    @staticmethod
    def get_by_id(
        db: Session,
        question_id: int
    ):

        return (
            db.query(Question)
            .filter(
                Question.question_id == question_id
            )
            .first()
        )


    # ============================================================
    # GET RANDOM ASSESSMENT QUESTIONS
    # 10 SECTION A + 20 SECTION B
    # ============================================================

    @staticmethod
    def get_random_assessment_questions(
        db: Session,
        question_count: int = 30
    ):

        # The assessment must contain exactly 30 questions.
        if question_count != 30:
            return None

        # --------------------------------------------------------
        # SECTION A: Select 10 orientation questions
        # --------------------------------------------------------

        section_a_questions = (
            db.query(Question)
            .filter(
                Question.status.ilike("active"),
                Question.section.ilike("A")
            )
            .all()
        )

        if len(section_a_questions) < 10:
            return None

        selected_section_a = random.sample(
            section_a_questions,
            10
        )

        # --------------------------------------------------------
        # SECTION B: Get all active competency questions
        # --------------------------------------------------------

        section_b_questions = (
            db.query(Question)
            .filter(
                Question.status.ilike("active"),
                Question.section.ilike("B"),
                Question.competency_id.isnot(None)
            )
            .all()
        )

        # Group questions by competency
        competency_groups = {}

        for question in section_b_questions:
            competency_id = question.competency_id

            if competency_id not in competency_groups:
                competency_groups[competency_id] = []

            competency_groups[competency_id].append(question)

        # The assessment requires exactly 10 competencies
        if len(competency_groups) != 10:
            return None

        # --------------------------------------------------------
        # Select 2 random questions from each competency
        # --------------------------------------------------------

        selected_section_b = []

        competency_ids = list(competency_groups.keys())
        random.shuffle(competency_ids)

        for competency_id in competency_ids:

            competency_questions = competency_groups[competency_id]

            if len(competency_questions) < 2:
                return None

            selected_section_b.extend(
                random.sample(
                    competency_questions,
                    2
                )
            )

        # --------------------------------------------------------
        # Validate the selection
        # --------------------------------------------------------

        if len(selected_section_a) != 10:
            return None

        if len(selected_section_b) != 20:
            return None

        selected_questions = (
            selected_section_a + selected_section_b
        )

        if len(selected_questions) != 30:
            return None

        # --------------------------------------------------------
        # Return Section A first, then Section B
        # --------------------------------------------------------

        return selected_questions


    # ============================================================
    # CREATE QUESTION
    # ============================================================

    @staticmethod
    def create(
        db: Session,
        question: QuestionCreate
    ):

        db_question = Question(
            competency_id=question.competency_id,
            section=question.section,
            difficulty=question.difficulty,
            scenario=question.scenario,
            question_text=question.question_text,
            source=question.source,
            reference=question.reference,
            status=question.status
        )

        db.add(db_question)
        db.commit()
        db.refresh(db_question)

        return db_question


    # ============================================================
    # UPDATE QUESTION
    # ============================================================

    @staticmethod
    def update(
        db: Session,
        db_question: Question,
        question: QuestionUpdate
    ):

        update_data = question.model_dump(
            exclude_unset=True
        )

        for key, value in update_data.items():
            setattr(
                db_question,
                key,
                value
            )

        db.commit()
        db.refresh(db_question)

        return db_question


    # ============================================================
    # DELETE QUESTION
    # ============================================================

    @staticmethod
    def delete(
        db: Session,
        db_question: Question
    ):

        db.delete(db_question)
        db.commit()
