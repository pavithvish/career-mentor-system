
from collections import defaultdict
import math

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models.assessment_response import AssessmentResponse
from app.models.question_option import QuestionOption
from app.models.question import Question
from app.models.orientation_result import OrientationResult
from app.models.competency_score import CompetencyScore
from app.models.career_competency import CareerCompetency
from app.models.career_result import CareerResult
from app.models.assessment_attempt import AssessmentAttempt


def generate_dss_result(
    db: Session,
    attempt_id: int
):
    try:
        # ============================================================
        # 1. CHECK ASSESSMENT ATTEMPT
        # ============================================================

        attempt = (
            db.query(AssessmentAttempt)
            .filter(
                AssessmentAttempt.attempt_id == attempt_id
            )
            .first()
        )

        if attempt is None:
            raise HTTPException(
                status_code=404,
                detail="Assessment attempt not found."
            )

        # ============================================================
        # 2. GET ALL RESPONSES
        # ============================================================

        responses = (
            db.query(AssessmentResponse)
            .filter(
                AssessmentResponse.attempt_id == attempt_id
            )
            .all()
        )

        if len(responses) != 30:
            raise HTTPException(
                status_code=400,
                detail=(
                    f"Assessment incomplete. Expected 30 responses, "
                    f"found {len(responses)}."
                )
            )

        # ============================================================
        # 3. CHECK DUPLICATE QUESTIONS
        # ============================================================

        question_ids = [
            response.question_id
            for response in responses
        ]

        if len(set(question_ids)) != 30:
            raise HTTPException(
                status_code=400,
                detail="Duplicate question responses found."
            )

        # ============================================================
        # 4. LOAD QUESTIONS AND OPTIONS
        # ============================================================

        questions = (
            db.query(Question)
            .filter(
                Question.question_id.in_(question_ids)
            )
            .all()
        )

        question_map = {
            question.question_id: question
            for question in questions
        }

        option_ids = [
            response.option_id
            for response in responses
        ]

        options = (
            db.query(QuestionOption)
            .filter(
                QuestionOption.option_id.in_(option_ids)
            )
            .all()
        )

        option_map = {
            option.option_id: option
            for option in options
        }

        # Load all options for the assessment questions once. This avoids
        # repeatedly querying the database while calculating each response.
        all_question_options = (
            db.query(QuestionOption)
            .filter(QuestionOption.question_id.in_(question_ids))
            .all()
        )

        question_option_map = defaultdict(list)
        for item in all_question_options:
            question_option_map[item.question_id].append(item)

        # ============================================================
        # 5. VALIDATE RESPONSES AND DISTRIBUTION
        # ============================================================

        section_a_count = 0
        section_b_count = 0

        competency_counts = defaultdict(int)

        validated_responses = []

        for response in responses:

            question = question_map.get(
                response.question_id
            )

            option = option_map.get(
                response.option_id
            )

            if question is None or option is None:
                raise HTTPException(
                    status_code=400,
                    detail="Invalid question or option."
                )

            if option.question_id != question.question_id:
                raise HTTPException(
                    status_code=400,
                    detail=(
                        "Selected option does not belong "
                        "to its question."
                    )
                )

            if (question.status or "").lower() != "active":
                raise HTTPException(
                    status_code=400,
                    detail="Inactive question found in assessment."
                )

            section = (question.section or "").upper()

            if section == "A":

                for value in (option.technical_score, option.management_score):
                    if value is not None and not math.isfinite(float(value)):
                        raise HTTPException(
                            status_code=400,
                            detail=(
                                "Section A orientation scores must be finite."
                            )
                        )

                section_a_count += 1

            elif section == "B":

                section_b_count += 1

                if question.competency_id is None:
                    raise HTTPException(
                        status_code=400,
                        detail=(
                            "Section B question has no competency."
                        )
                    )

                competency_counts[
                    question.competency_id
                ] += 1

                if option.competency_score is None:
                    raise HTTPException(
                        status_code=400,
                        detail=(
                            "Missing competency score for "
                            f"question {question.question_id}."
                        )
                    )

                # Validate the full score scale for this question.
                question_options = question_option_map.get(
                    question.question_id, []
                )

                available_scores = [
                    float(item.competency_score)
                    for item in question_options
                    if item.competency_score is not None
                ]

                if not available_scores:
                    raise HTTPException(
                        status_code=400,
                        detail=(
                            "No valid competency scores for "
                            f"question {question.question_id}."
                        )
                    )

                if any(
                    not math.isfinite(score) or score < 0
                    for score in available_scores
                ):
                    raise HTTPException(
                        status_code=400,
                        detail=(
                            "Competency option scores must be "
                            "finite and cannot be negative."
                        )
                    )

                maximum_score = max(available_scores)
                selected_score = float(option.competency_score)

                if maximum_score <= 0:
                    raise HTTPException(
                        status_code=400,
                        detail=(
                            "Maximum competency score must "
                            "be greater than zero."
                        )
                    )

                if selected_score > maximum_score:
                    raise HTTPException(
                        status_code=400,
                        detail=(
                            "Selected competency score exceeds the "
                            f"maximum for question {question.question_id}."
                        )
                    )

            else:

                raise HTTPException(
                    status_code=400,
                    detail="Invalid assessment section."
                )

            validated_responses.append(
                (response, question, option)
            )

        # ============================================================
        # VALIDATE SECTION DISTRIBUTION
        # ============================================================

        if section_a_count != 10 or section_b_count != 20:
            raise HTTPException(
                status_code=400,
                detail=(
                    "Invalid assessment distribution. "
                    "Expected 10 Section A and 20 Section B answers."
                )
            )

        if (
            not competency_counts
            or sum(competency_counts.values()) != 20
        ):
            raise HTTPException(
                status_code=400,
                detail=(
                    "Invalid competency distribution. "
                    "Expected 20 Section B answers across "
                    "the student's matched competencies."
                )
            )

        # ============================================================
        # 6. CALCULATE ORIENTATION AND COMPETENCY SCORES
        # ============================================================

        technical_total = 0.0
        management_total = 0.0

        competency_scores = defaultdict(list)

        for response, question, option in validated_responses:

            section = (question.section or "").upper()

            if section == "A":

                technical_total += float(
                    option.technical_score or 0
                )

                management_total += float(
                    option.management_score or 0
                )

            elif section == "B":

                competency_id = question.competency_id

                selected_score = float(
                    option.competency_score
                )

                question_options = question_option_map.get(
                    question.question_id, []
                )

                maximum_score = max(
                    float(item.competency_score)
                    for item in question_options
                    if item.competency_score is not None
                )

                percentage = round(
                    (selected_score / maximum_score) * 100,
                    2
                )

                competency_scores[
                    competency_id
                ].append(percentage)

        # ============================================================
        # DEBUG: CHECK COMPETENCY SCORES
        # ============================================================

        print("\n========== COMPETENCY SCORE DEBUG ==========")

        print(
            "Total competencies found:",
            len(competency_scores)
        )

        print(
            "Competency IDs:",
            list(competency_scores.keys())
        )

        for competency_id, scores in competency_scores.items():

            print(
                f"Competency ID: {competency_id} | "
                f"Scores: {scores} | "
                f"Question Count: {len(scores)}"
            )

        print("\n========== COMPETENCY QUESTION COUNTS ==========")
        print(dict(competency_counts))

        # ============================================================
        # VALIDATE COMPETENCY SCORES
        # ============================================================

        if not competency_scores:
            raise HTTPException(
                status_code=400,
                detail="No valid competency scores were generated."
            )

        # ============================================================
        # CALCULATE ORIENTATION
        # ============================================================

        orientation_type = (
            "TECHNICAL"
            if technical_total >= management_total
            else "MANAGEMENT"
        )

        # ============================================================
        # CALCULATE FINAL COMPETENCY PERCENTAGES
        # ============================================================

        competency_percentages = {}

        for competency_id, scores in competency_scores.items():

            if not scores:
                continue

            competency_percentages[competency_id] = round(
                sum(scores) / len(scores),
                2
            )

        if not competency_percentages:
            raise HTTPException(
                status_code=400,
                detail="Unable to calculate competency percentages."
            )

        print("\n========== FINAL COMPETENCY PERCENTAGES ==========")
        print(competency_percentages)

        # ============================================================
        # 7. CALCULATE CAREER SUITABILITY
        # ============================================================

        career_mappings = (
            db.query(CareerCompetency)
            .all()
        )

        career_requirements = defaultdict(list)
        seen_career_competencies = set()

        for mapping in career_mappings:
            mapping_key = (
                mapping.career_id,
                mapping.competency_id
            )

            if mapping_key in seen_career_competencies:
                raise HTTPException(
                    status_code=400,
                    detail=(
                        "Duplicate career competency mapping found "
                        f"for career {mapping.career_id} and "
                        f"competency {mapping.competency_id}."
                    )
                )

            seen_career_competencies.add(mapping_key)
            career_requirements[mapping.career_id].append(mapping)

        if not career_requirements:
            raise HTTPException(
                status_code=400,
                detail="No career competency mappings found."
            )

        calculated_careers = []

        for career_id, mappings in career_requirements.items():

            weighted_score = 0.0
            assessed_weight = 0.0
            total_positive_weight = 0.0

            for mapping in mappings:

                if mapping.required_weight is None:
                    raise HTTPException(
                        status_code=400,
                        detail="Career mapping contains a missing weight."
                    )

                required_weight = float(mapping.required_weight)

                if not math.isfinite(required_weight) or required_weight < 0:
                    raise HTTPException(
                        status_code=400,
                        detail=(
                            "Career mapping weights must be finite "
                            "and cannot be negative."
                        )
                    )

                # Zero-weight mappings do not contribute to either metric.
                if required_weight == 0:
                    continue

                total_positive_weight += required_weight
                competency_id = mapping.competency_id

                # An unassessed competency is not treated as a score of zero.
                if competency_id not in competency_percentages:
                    continue

                student_score = float(competency_percentages[competency_id])
                weighted_score += student_score * required_weight
                assessed_weight += required_weight

            if total_positive_weight <= 0 or assessed_weight <= 0:
                continue

            # Suitability is calculated only from assessed requirements.
            # Coverage is reported separately and does not reduce suitability.
            suitability_score = round(
                weighted_score / assessed_weight,
                2
            )
            coverage_percentage = round(
                (assessed_weight / total_positive_weight) * 100,
                2
            )

            calculated_careers.append({
                "career_id": career_id,
                "suitability_score": suitability_score,
                "coverage_percentage": coverage_percentage
            })

        if len(calculated_careers) < 3:
            raise HTTPException(
                status_code=400,
                detail=(
                    "At least three valid career mappings "
                    "are required for the assessed competencies."
                )
            )

        # ============================================================
        # 8. SORT AND SELECT TOP 3
        # ============================================================

        calculated_careers.sort(
            key=lambda item: (
                -item["suitability_score"],
                item["career_id"]
            )
        )

        top_careers = calculated_careers[:3]

        # ============================================================
        # 9. SAVE RESULTS
        # ============================================================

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

        # Replace existing competency scores

        db.query(CompetencyScore).filter(
            CompetencyScore.attempt_id == attempt_id
        ).delete(synchronize_session=False)

        for competency_id, score in competency_percentages.items():

            db.add(
                CompetencyScore(
                    attempt_id=attempt_id,
                    competency_id=competency_id,
                    score=score
                )
            )

        # Replace existing career results

        db.query(CareerResult).filter(
            CareerResult.attempt_id == attempt_id
        ).delete(synchronize_session=False)

        for rank, career_data in enumerate(
            top_careers,
            start=1
        ):

            db.add(
                CareerResult(
                    attempt_id=attempt_id,
                    career_id=career_data["career_id"],
                    suitability_score=(
                        career_data["suitability_score"]
                    ),
                    recommendation_rank=rank
                )
            )

        # Mark completed only after successful calculation

        attempt.status = "COMPLETED"

        db.commit()

        # ============================================================
        # 10. RETURN RESULT
        # ============================================================

        return {
            "attempt_id": attempt_id,
            "processed_questions": len(validated_responses),
            "orientation": orientation_type,
            "technical_score": technical_total,
            "management_score": management_total,
            "competencies": competency_percentages,
            "career_count": len(top_careers),
            "top_careers": [
                {
                    "rank": rank,
                    "career_id": career_data["career_id"],
                    "suitability_score": (
                        career_data["suitability_score"]
                    ),
                    "coverage_percentage": (
                        career_data["coverage_percentage"]
                    )
                }
                for rank, career_data in enumerate(
                    top_careers,
                    start=1
                )
            ],
            "message": (
                "DSS calculation completed successfully."
            )
        }

    except HTTPException:
        db.rollback()
        raise

    except Exception as e:
        db.rollback()

        print("\n========== DSS ERROR ==========")
        print(str(e))

        raise HTTPException(
            status_code=500,
            detail=(
                "DSS calculation failed. "
                "No result changes were committed."
            )
        )
