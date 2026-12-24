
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
    # GET RANDOM SECTION A QUESTIONS
    # 10 GENERAL ORIENTATION QUESTIONS
    # ============================================================

    @staticmethod
    def get_random_section_a_questions(db: Session):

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

        return random.sample(section_a_questions, 10)

    # ============================================================
    # GET RANDOM SECTION B QUESTIONS
    # 20 PROFILE-BASED CAREER ASSESSMENT QUESTIONS
    # ============================================================

    @staticmethod
    def get_random_section_b_questions(
        db: Session,
        student_id: int
    ):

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

        # Orientation is stored with the attempt. The current career and
        # competency data does not define a management-specific mapping,
        # so it must not be used to exclude or fabricate Section B careers.
        # Existing profile matching and competency allocation stay intact.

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
        # BUILD PRIORITY TIERS FOR SECTION B
        # 1. Profile-matched competencies
        # 2. Related competencies from careers sharing a matched competency
        # 3. Other required career competencies as a final fallback
        # --------------------------------------------------------

        career_competency_rows = (
            db.query(
                CareerCompetency.career_id,
                CareerCompetency.competency_id,
                CareerCompetency.required_weight
            )
            .filter(CareerCompetency.required_weight > 0)
            .all()
        )

        competencies_by_career = {}
        career_ids_by_competency = {}
        career_weight_by_competency = {}

        for row in career_competency_rows:
            career_id = row.career_id
            competency_id = row.competency_id
            weight = float(row.required_weight or 0)

            competencies_by_career.setdefault(career_id, set()).add(
                competency_id
            )
            career_ids_by_competency.setdefault(
                competency_id, set()
            ).add(career_id)
            career_weight_by_competency[competency_id] = (
                career_weight_by_competency.get(competency_id, 0)
                + weight
            )

        matched_ids = sorted(
            matched_competencies.keys(),
            key=lambda competency_id: (
                -matched_competencies[competency_id],
                competency_id
            )
        )
        matched_id_set = set(matched_ids)

        # Related competencies are requirements of careers that also
        # require at least one profile-matched competency.
        related_scores = {}

        for matched_id in matched_ids:
            for career_id in career_ids_by_competency.get(matched_id, set()):
                for related_id in competencies_by_career.get(career_id, set()):
                    if related_id in matched_id_set:
                        continue

                    related_scores[related_id] = (
                        related_scores.get(related_id, 0)
                        + career_weight_by_competency.get(related_id, 0)
                    )

        related_ids = sorted(
            related_scores.keys(),
            key=lambda competency_id: (
                -related_scores[competency_id],
                competency_id
            )
        )

        broader_ids = set()
        for competency_ids in competencies_by_career.values():
            broader_ids.update(competency_ids)

        broader_ids = sorted(
            broader_ids - matched_id_set - set(related_ids),
            key=lambda competency_id: (
                -career_weight_by_competency.get(competency_id, 0),
                competency_id
            )
        )

        # --------------------------------------------------------
        # GET ACTIVE SECTION B QUESTIONS FOR THE PRIORITY POOL
        # --------------------------------------------------------

        candidate_competency_ids = list(dict.fromkeys(
            matched_ids + related_ids + broader_ids
        ))

        if not candidate_competency_ids:
            print("No relevant career competencies found.")
            return None

        section_b_questions = (
            db.query(Question)
            .filter(
                Question.status.ilike("active"),
                Question.section.ilike("B"),
                Question.competency_id.in_(candidate_competency_ids)
            )
            .all()
        )

        questions_by_competency = {}

        for question in section_b_questions:
            questions_by_competency.setdefault(
                question.competency_id, []
            ).append(question)

        for questions in questions_by_competency.values():
            random.shuffle(questions)

        matched_question_competencies = [
            competency_id for competency_id in matched_ids
            if questions_by_competency.get(competency_id)
        ]
        related_question_competencies = [
            competency_id for competency_id in related_ids
            if questions_by_competency.get(competency_id)
        ]
        broader_question_competencies = [
            competency_id for competency_id in broader_ids
            if questions_by_competency.get(competency_id)
        ]

        print("\n========== SECTION B PRIORITY TIERS ==========")
        print("Strong profile matches:", matched_question_competencies)
        print("Related competencies:", related_question_competencies)
        print("Broader career competencies:", broader_question_competencies)

        # --------------------------------------------------------
        # SELECT QUESTIONS WITH RESERVED TIER ALLOCATION
        # Target: 16 strong-match questions + 4 related questions.
        # If either tier cannot meet its target, fill remaining
        # slots from the other tiers in priority order.
        # Round-robin balances competencies within each tier.
        # --------------------------------------------------------

        selected_section_b = []
        selected_counts = {}

        def select_from_tier(tier_competencies, question_limit, available_pool):
            """Select up to question_limit questions, balanced by competency."""
            tier_selected = []
            positions = {
                competency_id: 0
                for competency_id in tier_competencies
            }

            while len(tier_selected) < question_limit:
                added_in_round = False

                for competency_id in tier_competencies:
                    if len(tier_selected) >= question_limit:
                        break

                    available = available_pool.get(competency_id, [])
                    position = positions[competency_id]

                    if position < len(available):
                        tier_selected.append(available[position])
                        positions[competency_id] += 1
                        selected_counts[competency_id] = (
                            selected_counts.get(competency_id, 0) + 1
                        )
                        added_in_round = True

                if not added_in_round:
                    break

            return tier_selected

        # First, apply the intended 16 + 4 allocation.
        selected_section_b.extend(
            select_from_tier(
                matched_question_competencies,
                16,
                questions_by_competency
            )
        )

        selected_section_b.extend(
            select_from_tier(
                related_question_competencies,
                4,
                questions_by_competency
            )
        )

        # Redistribute any unfilled slots in priority order:
        # remaining strong matches, remaining related, then broader.
        remaining_slots = 20 - len(selected_section_b)

        if remaining_slots > 0:
            for tier_competencies in [
                matched_question_competencies,
                related_question_competencies,
                broader_question_competencies
            ]:
                if remaining_slots <= 0:
                    break

                remaining_pool = {
                    competency_id: questions_by_competency.get(
                        competency_id, []
                    )[selected_counts.get(competency_id, 0):]
                    for competency_id in tier_competencies
                }

                additional_questions = select_from_tier(
                    tier_competencies,
                    remaining_slots,
                    remaining_pool
                )

                selected_section_b.extend(additional_questions)
                remaining_slots = 20 - len(selected_section_b)

        if len(selected_section_b) != 20:
            print(
                "Not enough relevant Section B questions. "
                f"Required: 20, Available: {len(selected_section_b)}"
            )
            return None

        print("\\n========== FINAL SECTION B SELECTION ==========")
        print("Selected questions:", len(selected_section_b))
        print("Selected competency distribution:", selected_counts)

        random.shuffle(selected_section_b)

        return selected_section_b

    # ============================================================
    # LEGACY 30-QUESTION METHOD
    # Kept for existing callers while the staged API is introduced.
    # ============================================================

    @staticmethod
    def get_random_assessment_questions(
        db: Session,
        student_id: int,
        question_count: int = 30
    ):

        if question_count != 30:
            return None

        selected_section_a = (
            QuestionRepository.get_random_section_a_questions(db)
        )

        if not selected_section_a:
            return None

        selected_section_b = (
            QuestionRepository.get_random_section_b_questions(
                db,
                student_id
            )
        )

        if not selected_section_b:
            return None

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
