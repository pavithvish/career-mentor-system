
from collections import defaultdict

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

                # Check that this question has valid score options
                question_options = (
                    db.query(QuestionOption)
                    .filter(
                        QuestionOption.question_id
                        == question.question_id
                    )
                    .all()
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

                if max(available_scores) <= 0:
                    raise HTTPException(
                        status_code=400,
                        detail=(
                            "Maximum competency score must "
                            "be greater than zero."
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

        if section_a_count != 10 or section_b_count != 20:
            raise HTTPException(
                status_code=400,
                detail=(
                    "Invalid assessment distribution. "
                    "Expected 10 Section A and 20 Section B answers."
                )
            )

        if (
            len(competency_counts) != 10
            or any(
                count != 2
                for count in competency_counts.values()
            )
        ):
            raise HTTPException(
                status_code=400,
                detail=(
                    "Invalid competency distribution. "
                    "Expected two answers for each of "
                    "10 competencies."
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

                question_options = (
                    db.query(QuestionOption)
                    .filter(
                        QuestionOption.question_id
                        == question.question_id
                    )
                    .all()
                )

                maximum_score = max(
                    float(item.competency_score)
                    for item in question_options
                    if item.competency_score is not None
                )

                percentage = (
                    selected_score / maximum_score
                ) * 100

                percentage = max(
                    0,
                    min(percentage, 100)
                )

                competency_scores[
                    competency_id
                ].append(percentage)

        if len(competency_scores) != 10:
            raise HTTPException(
                status_code=400,
                detail="All 10 competency scores are required."
            )

        orientation_type = (
            "TECHNICAL"
            if technical_total >= management_total
            else "MANAGEMENT"
        )

        # Calculate final competency percentages
        competency_percentages = {}

        for competency_id, scores in competency_scores.items():
            if len(scores) != 2:
                raise HTTPException(
                    status_code=400,
                    detail=(
                        f"Invalid number of scores for "
                        f"competency {competency_id}."
                    )
                )

            competency_percentages[competency_id] = round(
                sum(scores) / len(scores),
                2
            )

        # ============================================================
        # 7. CALCULATE CAREER SUITABILITY
        # ============================================================

        career_mappings = (
            db.query(CareerCompetency)
            .all()
        )

        career_requirements = defaultdict(list)

        for mapping in career_mappings:
            career_requirements[
                mapping.career_id
            ].append(mapping)

        if not career_requirements:
            raise HTTPException(
                status_code=400,
                detail="No career competency mappings found."
            )

        calculated_careers = []

        for career_id, mappings in career_requirements.items():

            weighted_score = 0.0
            total_weight = 0.0

            for mapping in mappings:
                required_weight = float(
                    mapping.required_weight or 0
                )

                if required_weight < 0:
                    raise HTTPException(
                        status_code=400,
                        detail=(
                            "Career mapping contains a "
                            "negative weight."
                        )
                    )

                if required_weight == 0:
                    continue

                competency_id = mapping.competency_id

                if competency_id not in competency_percentages:
                    raise HTTPException(
                        status_code=400,
                        detail=(
                            "Missing competency score for "
                            f"career mapping {competency_id}."
                        )
                    )

                student_score = competency_percentages[
                    competency_id
                ]

                weighted_score += (
                    student_score * required_weight
                )

                total_weight += required_weight

            if total_weight <= 0:
                continue

            suitability_score = round(
                weighted_score / total_weight,
                2
            )

            suitability_score = max(
                0,
                min(suitability_score, 100)
            )

            calculated_careers.append({
                "career_id": career_id,
                "suitability_score": suitability_score
            })

        if len(calculated_careers) < 3:
            raise HTTPException(
                status_code=400,
                detail=(
                    "At least three valid career mappings "
                    "are required."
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

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail=(
                "DSS calculation failed. "
                "No result changes were committed."
            )
        )
