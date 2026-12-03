
import random
import re

from sqlalchemy.orm import Session

from app.models.question import Question
from app.models.student import Student
from app.models.profile_competency_mapping import ProfileCompetencyMapping
from app.models.career_competency import CareerCompetency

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
    def get_by_id(db: Session, question_id: int):
        return (
            db.query(Question)
            .filter(Question.question_id == question_id)
            .first()
        )

    # ============================================================
    # NORMALIZE KEYWORDS
    # ============================================================

    @staticmethod
    def normalize_keyword(value):

        if not value:
            return ""

        return re.sub(
            r"[^a-z0-9]+",
            " ",
            str(value).lower()
        ).strip()

    # ============================================================
    # CHECK EXACT KEYWORD / PHRASE MATCH
    # ============================================================

    @staticmethod
    def keyword_matches(keyword, profile_keywords):

        normalized_keyword = (
            QuestionRepository.normalize_keyword(keyword)
        )

        if not normalized_keyword:
            return False

        # Add boundaries to prevent incorrect partial matches.
        # Example: Java must not match JavaScript.

        keyword_pattern = (
            r"\b"
            + re.escape(normalized_keyword)
            + r"\b"
        )

        for profile_keyword in profile_keywords:

            normalized_profile = (
                QuestionRepository.normalize_keyword(
                    profile_keyword
                )
            )

            if re.search(
                keyword_pattern,
                normalized_profile
            ):
                return True

        return False

    # ============================================================
    # GET STUDENT PROFILE KEYWORDS
    # ============================================================

    @staticmethod
    def get_student_profile_keywords(student):

        profile_data = {
            "technical skill": [],
            "certification": [],
            "project": []
        }

        # Student skills

        for student_skill in student.skills:

            if student_skill.skill:

                profile_data["technical skill"].append(
                    student_skill.skill.skill_name
                )

        # Student certifications

        for student_certification in student.certifications:

            if student_certification.certification:

                profile_data["certification"].append(
                    student_certification.certification.certification_name
                )

            if student_certification.issuer:

                profile_data["certification"].append(
                    student_certification.issuer
                )

        # Student projects and technologies

        for project in student.projects:

            if project.project_name:

                profile_data["project"].append(
                    project.project_name
                )

            if project.technologies_used:

                technologies = re.split(
                    r"[,;|]",
                    project.technologies_used
                )

                profile_data["technical skill"].extend(
                    technologies
                )

                profile_data["project"].extend(
                    technologies
                )

            if project.description:

                profile_data["project"].append(
                    project.description
                )

        # Normalize and remove duplicates

        return {
            source_type: list(dict.fromkeys(
                QuestionRepository.normalize_keyword(value)
                for value in values
                if value
                and QuestionRepository.normalize_keyword(value)
            ))
            for source_type, values in profile_data.items()
        }

    # ============================================================
    # GET PROFILE-BASED ASSESSMENT QUESTIONS
    # 10 SECTION A + 20 SECTION B
    # ============================================================

    @staticmethod
    def get_random_assessment_questions(
        db: Session,
        student_id: int,
        question_count: int = 30
    ):

        if question_count != 30:
            return None

        # --------------------------------------------------------
        # GET STUDENT
        # --------------------------------------------------------

        student = (
            db.query(Student)
            .filter(Student.student_id == student_id)
            .first()
        )

        if not student:
            return None

        profile_keywords = (
            QuestionRepository.get_student_profile_keywords(student)
        )

        # --------------------------------------------------------
        # SECTION A: 10 GENERAL ORIENTATION QUESTIONS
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
            print("Not enough active Section A questions.")
            return None

        selected_section_a = random.sample(
            section_a_questions,
            10
        )

        # --------------------------------------------------------
        # FIND PROFILE-MATCHED COMPETENCIES
        # --------------------------------------------------------

        mappings = (
            db.query(ProfileCompetencyMapping)
            .filter(
                ProfileCompetencyMapping.status.ilike("active")
            )
            .all()
        )

        matched_competencies = {}

        print("\n========== PROFILE KEYWORDS ==========")
        print(profile_keywords)

        for mapping in mappings:

            source_type = (
                QuestionRepository.normalize_keyword(
                    mapping.source_type
                )
            )

            if source_type in [
                "technical skill",
                "technical skills"
            ]:
                source_keywords = profile_keywords["technical skill"]

            elif source_type in [
                "certification",
                "certifications"
            ]:
                source_keywords = profile_keywords["certification"]

            elif source_type in [
                "project",
                "projects",
                "project technology",
                "project technologies"
            ]:
                source_keywords = profile_keywords["project"]

            else:
                continue

            if QuestionRepository.keyword_matches(
                mapping.keyword,
                source_keywords
            ):

                competency_id = mapping.competency_id

                matched_competencies[competency_id] = (
                    matched_competencies.get(competency_id, 0)
                    + float(mapping.weight)
                )

        print("\n========== PROFILE-MATCHED COMPETENCIES ==========")
        print(matched_competencies)

        # --------------------------------------------------------
        # GET COMPETENCIES REQUIRED BY CAREERS
        # --------------------------------------------------------

        career_competency_rows = (
            db.query(CareerCompetency.competency_id)
            .distinct()
            .all()
        )

        career_competency_ids = {
            row[0]
            for row in career_competency_rows
        }

        # Profile-matched competencies come first.
        # Other career competencies supplement them.

        matched_ids = sorted(
            matched_competencies.keys(),
            key=lambda competency_id: (
                -matched_competencies[competency_id],
                competency_id
            )
        )

        additional_ids = sorted(
            career_competency_ids - set(matched_ids)
        )

        candidate_competency_ids = (
            matched_ids + additional_ids
        )

        if not candidate_competency_ids:
            print("No relevant career competencies found.")
            return None

        print("\n========== ASSESSMENT COMPETENCY POOL ==========")
        print("Profile-matched:", matched_ids)
        print("Additional career competencies:", additional_ids)

        # --------------------------------------------------------
        # GET ACTIVE SECTION B QUESTIONS
        # --------------------------------------------------------

        section_b_questions = (
            db.query(Question)
            .filter(
                Question.status.ilike("active"),
                Question.section.ilike("B"),
                Question.competency_id.in_(
                    candidate_competency_ids
                )
            )
            .all()
        )

        # --------------------------------------------------------
        # GROUP QUESTIONS BY COMPETENCY
        # --------------------------------------------------------

        questions_by_competency = {}

        for question in section_b_questions:

            competency_id = question.competency_id

            if competency_id not in questions_by_competency:
                questions_by_competency[competency_id] = []

            questions_by_competency[competency_id].append(question)

        # Shuffle questions inside each competency.
        for questions in questions_by_competency.values():
            random.shuffle(questions)

        # Keep only competencies that have active questions.
        ordered_competencies = [
            competency_id
            for competency_id in candidate_competency_ids
            if questions_by_competency.get(competency_id)
        ]

        print("\n========== AVAILABLE QUESTIONS ==========")

        for competency_id in ordered_competencies:
            print(
                f"Competency {competency_id}: "
                f"{len(questions_by_competency[competency_id])} questions"
            )

        if not ordered_competencies:
            print("No active Section B questions found.")
            return None

        # --------------------------------------------------------
        # SELECT 20 QUESTIONS FAIRLY ACROSS COMPETENCIES
        # Profile-matched competencies are considered first.
        # Remaining career competencies supplement the assessment.
        # --------------------------------------------------------

        selected_section_b = []

        question_positions = {
            competency_id: 0
            for competency_id in ordered_competencies
        }

        while len(selected_section_b) < 20:

            added_in_round = False

            for competency_id in ordered_competencies:

                if len(selected_section_b) >= 20:
                    break

                position = question_positions[competency_id]

                available_questions = questions_by_competency[
                    competency_id
                ]

                if position < len(available_questions):

                    selected_section_b.append(
                        available_questions[position]
                    )

                    question_positions[competency_id] += 1
                    added_in_round = True

            if not added_in_round:
                break

        # Require exactly 20 Section B questions.
        if len(selected_section_b) != 20:

            print(
                "Not enough relevant Section B questions. "
                f"Required: 20, Available: {len(selected_section_b)}"
            )

            return None

        random.shuffle(selected_section_b)

        print("\n========== FINAL SECTION B SELECTION ==========")
        print("Selected questions:", len(selected_section_b))
        print("Selected competency distribution:", question_positions)

        return selected_section_a + selected_section_b
    # ============================================================
    # CREATE QUESTION
    # ============================================================

    @staticmethod
    def create(db: Session, question: QuestionCreate):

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
            setattr(db_question, key, value)

        db.commit()
        db.refresh(db_question)

        return db_question

    # ============================================================
    # DELETE QUESTION
    # ============================================================

    @staticmethod
    def delete(db: Session, db_question: Question):

        db.delete(db_question)
        db.commit()
