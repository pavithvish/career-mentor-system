import React, { useEffect, useMemo, useState } from "react";
import "./Result.css";
import { useParams } from "react-router-dom";

/* ============================================================
   RESULTS PAGE
   ============================================================ */

function ResultsPage({
  result,
  isHistorical = false,
  go,
  setExploreCareer,
  clearHistorical,
}) {

    const { attemptId } = useParams();

  const [fetchedResult, setFetchedResult] = useState(null);
  const [loadingResult, setLoadingResult] = useState(false);
  const [resultError, setResultError] = useState("");

  const activeResult = result || fetchedResult;
    useEffect(() => {
    if (!attemptId || result) return;

    const fetchResult = async () => {
      try {
        setLoadingResult(true);
        setResultError("");

        const token =
          localStorage.getItem("access_token") ||
          localStorage.getItem("accessToken") ||
          localStorage.getItem("token");

        if (!token) {
          throw new Error("Login session not found. Please log in again.");
        }

        const response = await fetch(
          `https://career-mentor-system.onrender.com/results/${attemptId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(
            errorData.detail || `Failed to load result (${response.status})`
          );
        }

        const data = await response.json();

        if (data.message === "Result not found") {
          throw new Error("No result found for this assessment.");
        }

        setFetchedResult(data);
      } catch (error) {
        console.error("Result loading error:", error);
        setResultError(error.message);
      } finally {
        setLoadingResult(false);
      }
    };

    fetchResult();
  }, [attemptId, result]);
  /* ==========================================================
     STATE
     ========================================================== */

  const [visible, setVisible] = useState(false);
  const [animatedScore, setAnimatedScore] = useState(0);


  /* ==========================================================
     NORMALISE RESULT DATA
     ========================================================== */
  /* ============================================================
     NORMALISE RESULT DATA
     Supports both DSS response and GET /results/{attempt_id}
     ============================================================ */
const technicalRaw =
  activeResult?.technical_score ??
  activeResult?.orientation?.technical ??
  0;

const managementRaw =
  activeResult?.management_score ??
  activeResult?.orientation?.management ??
  0;


  const totalOrientation =
    Number(technicalRaw) + Number(managementRaw);

  
    const orientation = {
  technical:
    totalOrientation > 0
      ? Number(
          ((Number(technicalRaw) / totalOrientation) * 100).toFixed(2)
        )
      : 0,

  management:
    totalOrientation > 0
      ? Number(
          ((Number(managementRaw) / totalOrientation) * 100).toFixed(2)
        )
      : 0,
};

  const rawCompetencies =
    activeResult?.competencyScores ??
    activeResult?.competencies ??
    {};

  const competencyScores =
    Array.isArray(rawCompetencies)
      ? Object.fromEntries(
          rawCompetencies.map((item) => [
            item.competency_name,
            item.score,
          ])
        )
      : rawCompetencies;

   const rawCareers =
    activeResult?.careers ??
    activeResult?.top_careers ??
    [];

  const careers = Array.isArray(rawCareers)
    ? rawCareers.map((career) => ({
        ...career,
        id: career.id ?? career.career_id,
        name:
          career.name ??
          career.career_name ??
          `Career ${career.career_id ?? ""}`,
        suitability:
          career.suitability ??
          career.suitability_score ??
          career.score ??
          0,
      }))
    : [];

  /* ==========================================================
     HELPERS
     ========================================================== */

  const safeNumber = (
    value,
    fallback = 0
  ) => {

    const number = Number(value);

    if (!Number.isFinite(number)) {
      return fallback;
    }

    return Math.min(
      100,
      Math.max(0, number)
    );
  };


  /* ==========================================================
     RANK CAREERS
     ========================================================== */

  const ranked = useMemo(() => {

    return careers
      .filter((career) => {

        const score =
          career?.suitability ??
          career?.suitability_score ??
          career?.score;

        return (
          score !== null &&
          score !== undefined
        );
      })

      .map((career) => {

        const suitability =
          career?.suitability ??
          career?.suitability_score ??
          career?.score ??
          0;

        return {
          ...career,

          suitability:
            safeNumber(
              suitability
            ),

          coverage:
            Number(
              career?.coverage || 0
            ),
        };
      })

      .sort(
        (a, b) =>
          b.suitability -
          a.suitability
      );

  }, [careers]);


  /* ==========================================================
     TOP CAREERS
     ========================================================== */

  const top =
    ranked[0] || null;

  const second =
    ranked[1] || null;

  const third =
    ranked[2] || null;


  /* ==========================================================
     ANIMATION 1
     PAGE REVEAL
     ========================================================== */

  useEffect(() => {

    setVisible(false);
    setAnimatedScore(0);

    const timer =
      window.setTimeout(() => {
        setVisible(true);
      }, 100);

    return () => {
      window.clearTimeout(timer);
    };

  }, [result]);

const topSuitability = top
  ? safeNumber(top.suitability)
  : 0;
  /* ==========================================================
     ANIMATION 2
     SCORE COUNTER
     ========================================================== */

  useEffect(() => {

    if (!top) {
      setAnimatedScore(0);
      return undefined;
    }

const target = topSuitability;

    const duration = 1100;

    const start =
      performance.now();

    let frameId;


    const animate = (
      currentTime
    ) => {

      const progress =
        Math.min(
          (
            currentTime -
            start
          ) / duration,
          1
        );


      const eased =
        1 -
        Math.pow(
          1 - progress,
          3
        );


    setAnimatedScore(
  Number((target * eased).toFixed(2))
);


      if (progress < 1) {

        frameId =
          requestAnimationFrame(
            animate
          );

      }

    };


    frameId =
      requestAnimationFrame(
        animate
      );


    return () => {

      if (frameId) {
        cancelAnimationFrame(
          frameId
        );
      }

    };

 }, [topSuitability]);


  /* ==========================================================
     ORIENTATION
     ========================================================== */

  const technical =
    safeNumber(
      orientation?.technical
    );

  const management =
    safeNumber(
      orientation?.management
    );


  const orientationLabel =
    technical >
    management + 10

      ? "Technically oriented"

      : management >
        technical + 10

      ? "Management oriented"

      : "Balanced workplace orientation";


  /* ==========================================================
     COMPETENCY PROFILE
     ========================================================== */

  const sortedCompetencies =
    useMemo(() => {

      if (
        !competencyScores ||
        typeof competencyScores !==
          "object"
      ) {
        return [];
      }


      return Object.entries(
        competencyScores
      )

        .map(
          ([name, score]) => [
            name,
            safeNumber(score),
          ]
        )

        .sort(
          (a, b) =>
            b[1] - a[1]
        );

    }, [competencyScores]);


  const overallCompetency =
    sortedCompetencies.length
      ? Math.round(
          sortedCompetencies.reduce(
            (
              total,
              [, score]
            ) =>
              total + score,
            0
          ) /
          sortedCompetencies.length
        )
      : 0;


  /* ==========================================================
     CONFIDENCE
     ========================================================== */

  const getConfidence =
    (career) => {

      if (
        career?.confidence
      ) {
        return career.confidence;
      }


      if (!career) {
        return "—";
      }


      if (
        career.suitability >=
        75
      ) {
        return "High";
      }


      if (
        career.suitability >=
        50
      ) {
        return "Medium";
      }


      return "Low";
    };


  const topConfidence =
    getConfidence(top);


  const getConfidenceClass =
    (value) => {

      if (
        value === "High"
      ) {
        return "high";
      }

      if (
        value === "Medium"
      ) {
        return "mid";
      }

      return "low";
    };


  /* ==========================================================
     DATE
     ========================================================== */

    const formattedDate =
    activeResult?.attempt_date || activeResult?.date
      ? new Date(
          activeResult.attempt_date || activeResult.date
        ).toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
      : null;


  /* ==========================================================
     CAREER CARD CLASS
     ========================================================== */

  const getCareerClass =
    (index) => {

      if (index === 0) {
        return "result-career gold";
      }

      if (index === 1) {
        return "result-career blue";
      }

      return "result-career purple";
    };


  /* ==========================================================
     CAREER LABEL
     ========================================================== */

  const getCareerLabel =
    (index) => {

      if (index === 0) {
        return "Top match";
      }

      if (index === 1) {
        return "Strong match";
      }

      return "Good match";
    };


  /* ==========================================================
     CAREER ID
     ========================================================== */

  const getCareerId =
    (career) => {

      return (
        career?.id ??
        career?.career_id ??
        null
      );

    };


  /* ==========================================================
     VIEW CAREER
     ========================================================== */

  const viewCareer =
    (career) => {

      const careerId =
        getCareerId(
          career
        );


      if (
        setExploreCareer &&
        careerId !== null
      ) {
        setExploreCareer(
          careerId
        );
      }


      if (go) {
        go("career");
      }

    };


  /* ==========================================================
     EMPTY RESULT
     ========================================================== */
  /* ==========================================================
     EMPTY RESULT
     ========================================================== */

  if (!loadingResult && !resultError && !activeResult) {
    return (
      <section className="results-page">
        <div className="results-empty">

          <div className="results-empty-icon">
            ✦
          </div>

          <div className="eyebrow">
            ASSESSMENT RESULTS
          </div>

          <h1 className="results-empty-title">
            Your career recommendation
          </h1>

          <p className="results-empty-text">
            Complete your career assessment
            to discover career paths that match
            your competencies and workplace
            orientation.
          </p>

          <button
            className="btn result-primary-btn"
            onClick={() => go && go("assessment")}
          >
            Start assessment →
          </button>

        </div>
      </section>
    );
  }

  /* ==========================================================
     MAIN RESULT
     ========================================================== */

  return (

    <section
      className={`results-page ${
        visible
          ? "results-visible"
          : ""
      }`}
    >


      {/* ======================================================
          HEADER
      ====================================================== */}

      <div
        className="results-heading"
      >

        <div>

          <div className="eyebrow">

            ASSESSMENT RESULTS

            {isHistorical && (
              <span>
                {" "}
                · PREVIOUS ASSESSMENT
              </span>
            )}

          </div>


          <h1
            className="results-title"
          >
            Your career path is taking shape.
          </h1>


          <p
            className="results-subtitle"
          >
            Your recommendation combines your
            assessment evidence, competency profile,
            workplace orientation and DSS career
            suitability calculation.
          </p>

        </div>


        {isHistorical && (
          <button
            className="result-history-btn"
            onClick={() =>
              clearHistorical &&
              clearHistorical()
            }
          >
            ← Back to latest
          </button>
        )}

      </div>


      {/* ======================================================
          HISTORICAL BANNER
      ====================================================== */}

      {isHistorical &&
        formattedDate && (

          <div
            className="historical-banner"
          >

            <span>
              Viewing previous assessment
            </span>

            <strong>
              {formattedDate}
            </strong>

          </div>

        )}


      {/* ======================================================
          HERO
      ====================================================== */}

      <div
        className="result-hero"
      >

        <div
          className="result-hero-glow glow-one"
        />

        <div
          className="result-hero-glow glow-two"
        />


        <div
          className="result-hero-content"
        >

          <span
            className="result-hero-label"
          >
            ✦ YOUR BEST CAREER MATCH
          </span>


          {top ? (

            <>

              <h2
                className="result-hero-career"
              >
                {top.name ||
                  "Recommended Career"}
              </h2>


              <p
                className="result-hero-description"
              >
                {top.blurb ||
                  "This career has the highest suitability score based on your current competency profile."}
              </p>


              <div
                className="result-hero-meta"
              >

                <span
                  className={`result-confidence ${getConfidenceClass(
                    topConfidence
                  )}`}
                >
                  {topConfidence}
                  {" "}
                  confidence
                </span>


                <span
                  className="result-meta-divider"
                >
                  •
                </span>


                <span>
                  {ranked.length}{" "}
                  {ranked.length === 1
                    ? "career"
                    : "careers"}{" "}
                  evaluated
                </span>

              </div>

            </>

          ) : (

            <>

              <h2
                className="result-hero-career"
              >
                Assessment completed
              </h2>


              <p
                className="result-hero-description"
              >
                Your assessment has been completed,
                but there is not enough career evidence
                to generate a recommendation.
              </p>

            </>

          )}

        </div>


        {/* SCORE */}

        <div
          className="result-score-area"
        >

          <div
            className="result-score-ring"
            style={{
              "--score":
                top
                  ? `${
                      visible
                        ? animatedScore
                        : 0
                    }%`
                  : "0%",
            }}
          >

            <div
              className="result-score-inner"
            >

              <strong>
                {top
                  ? `${animatedScore}%`
                  : "—"}
              </strong>

              <span>
                suitability
              </span>

            </div>

          </div>


          <div
            className="score-ring-caption"
          >
            Highest DSS career match
          </div>

        </div>

      </div>


      {/* ======================================================
          SUMMARY
      ====================================================== */}

      <div
        className="result-summary-grid"
      >

        <div
          className="result-summary-card"
        >

          <div
            className="summary-card-icon"
          >
            ◈
          </div>

          <div>

            <span>
              Overall competency
            </span>

            <strong>
              {overallCompetency}%
            </strong>

            <small>
              Average assessed competency level
            </small>

          </div>

        </div>


        <div
          className="result-summary-card featured"
        >

          <div
            className="summary-card-icon trophy"
          >
            🏆
          </div>

          <div>

            <span>
              Best career match
            </span>

            <strong>
              {top
                ? `${top.suitability}%`
                : "—"}
            </strong>

            <small>
              {top?.name ||
                "No recommendation"}
            </small>

          </div>

        </div>


        <div
          className="result-summary-card"
        >

          <div
            className="summary-card-icon"
          >
            #
          </div>

          <div>

            <span>
              Careers analysed
            </span>

            <strong>
              {ranked.length}
            </strong>

            <small>
              Career possibilities evaluated
            </small>

          </div>

        </div>


        <div
          className="result-summary-card"
        >

          <div
            className="summary-card-icon"
          >
            ◎
          </div>

          <div>

            <span>
              Orientation
            </span>

            <strong
              className="orientation-summary"
            >
              {orientationLabel}
            </strong>

            <small>
              Technical {technical}% · Management{" "}
              {management}%
            </small>

          </div>

        </div>

      </div>

      {/* ======================================================
          TOP CAREERS
      ====================================================== */}

      <div
        className="result-section-heading career-heading"
      >

        <div>

          <span>
            YOUR BEST MATCHES
          </span>

          <h2>
            Top career recommendations
          </h2>

        </div>

        <p>
          Ranked by the DSS suitability calculation.
        </p>

      </div>


      <div
        className="result-career-grid"
      >

        {[top, second, third]
          .filter(Boolean)
          .map(
            (
              career,
              index
            ) => (

              <article
                className={`${getCareerClass(
                  index
                )} ${
                  visible
                    ? "career-card-visible"
                    : ""
                }`}
                key={
                  getCareerId(
                    career
                  ) ??
                  `${career.name}-${index}`
                }
                style={{
                  "--card-delay":
                    `${index * 140}ms`,
                }}
              >

                <div
                  className="career-card-top"
                >

                  <span
                    className="career-rank"
                  >

                    {index === 0
                      ? "🏆"
                      : index === 1
                      ? "🥈"
                      : "🥉"}

                  </span>


                  <span
                    className="career-match-label"
                  >
                    #{index + 1}{" "}
                    {getCareerLabel(
                      index
                    )}
                  </span>

                </div>


                <h3>
                  {career.name ||
                    "Career"}
                </h3>


                <p
                  className="career-description"
                >
                  {career.blurb ||
                    "This career matches your current competency profile."}
                </p>


                <div
                  className="career-score"
                >
                  {career.suitability}%
                </div>


                <div
                  className="career-score-label"
                >
                  DSS suitability
                </div>


                <div
                  className="result-progress career-progress"
                >

                  <i
                    style={{
                      width: visible
                        ? `${career.suitability}%`
                        : "0%",
                    }}
                  />

                </div>


                <div
                  className="career-card-footer"
                >

                  <span
                    className={`badge ${getConfidenceClass(
                      getConfidence(
                        career
                      )
                    )}`}
                  >
                    {getConfidence(
                      career
                    )}
                  </span>


                  <button
                    className={
                      index === 0
                        ? "btn career-view-btn"
                        : "btn secondary career-view-btn"
                    }
                    onClick={() =>
                      viewCareer(
                        career
                      )
                    }
                  >
                    View full analysis →
                  </button>

                </div>

              </article>

            )
          )}

      </div>



      {/* ======================================================
          ORIENTATION
      ====================================================== */}

      <div
        className="result-section-heading"
      >

        <div>

          <span>
            WORKPLACE ORIENTATION
          </span>

          <h2>
            How you approach work decisions
          </h2>

        </div>

        <span
          className="section-info-pill"
        >
          Not a pass/fail test
        </span>

      </div>


      <div
        className="orientation-card"
      >

        <div
          className="orientation-top"
        >

          <div>

            <span
              className="orientation-icon"
            >
              ⚙
            </span>

            <div>

              <h3>
                {orientationLabel}
              </h3>

              <p>
                Your answers indicate how strongly
                your workplace decisions lean toward
                technical problem solving or management
                and coordination.
              </p>

            </div>

          </div>


          <div
            className="orientation-score-pair"
          >

            <div>

              <strong>
                {technical}%
              </strong>

              <span>
                Technical
              </span>

            </div>


            <div
              className="orientation-vs"
            >
              VS
            </div>


            <div>

              <strong>
                {management}%
              </strong>

              <span>
                Management
              </span>

            </div>

          </div>

        </div>


        <div
          className="orientation-bars"
        >

          <div
            className="orientation-bar-row"
          >

            <div
              className="orientation-bar-label"
            >

              <strong>
                Technical orientation
              </strong>

              <span>
                {technical}%
              </span>

            </div>


            <div
              className="result-progress"
            >

              <i
                style={{
                  width: visible
                    ? `${technical}%`
                    : "0%",
                }}
              />

            </div>

          </div>


          <div
            className="orientation-bar-row"
          >

            <div
              className="orientation-bar-label"
            >

              <strong>
                Management orientation
              </strong>

              <span>
                {management}%
              </span>

            </div>


            <div
              className="result-progress"
            >

              <i
                style={{
                  width: visible
                    ? `${management}%`
                    : "0%",
                }}
              />

            </div>

          </div>

        </div>


        <p
          className="orientation-note"
        >
          This profile describes your workplace
          decision style. It is not a personality
          test and does not determine whether a
          career is right or wrong for you.
        </p>

      </div>


      {/* ======================================================
          COMPETENCY PROFILE
      ====================================================== */}

      <div
        className="result-section-heading"
      >

        <div>

          <span>
            COMPETENCY EVIDENCE
          </span>

          <h2>
            Your competency profile
          </h2>

        </div>

        <span
          className="section-count-pill"
        >
          {sortedCompetencies.length} areas assessed
        </span>

      </div>


      <div
        className="competency-result-card"
      >

        {sortedCompetencies.length ===
        0 ? (

          <div
            className="result-no-data"
          >

            <span>
              ◎
            </span>

            <p>
              No competency data is currently available.
            </p>

          </div>

        ) : (

          <div
            className="competency-result-list"
          >

            {sortedCompetencies.map(
              (
                [name, score],
                index
              ) => {

                const strength =
                  score >= 80
                    ? "Strong"
                    : score >= 60
                    ? "Developing"
                    : "Needs development";


                return (

                  <div
                    className="competency-result-row"
                    key={name}
                  >

                    <div
                      className="competency-result-info"
                    >

                      <div
                        className="competency-name"
                      >

                        <span
                          className="competency-rank"
                        >
                          {index + 1}
                        </span>


                        <div>

                          <strong>
                            {name}
                          </strong>

                          <small>
                            {strength}
                          </small>

                        </div>

                      </div>


                      <strong
                        className="competency-score"
                      >
                        {score}%
                      </strong>

                    </div>


                    <div
                      className="result-progress competency-progress"
                    >

                      <i
                        style={{
                          width: visible
                            ? `${score}%`
                            : "0%",
                        }}
                      />

                    </div>

                  </div>

                );

              }
            )}

          </div>

        )}

      </div>


  
      {/* ======================================================
          ALL CAREERS
      ====================================================== */}

      {ranked.length > 3 && (

        <>

          <div
            className="result-section-heading"
          >

            <div>

              <span>
                COMPLETE DSS OUTPUT
              </span>

              <h2>
                All evaluated careers
              </h2>

            </div>

            <p>
              Every career is shown using its
              calculated suitability score.
            </p>

          </div>


          <div
            className="all-careers-card"
          >

            <div
              className="career-table-header"
            >

              <span>
                Career
              </span>

              <span>
                Suitability
              </span>

              <span>
                Confidence
              </span>

              <span />

            </div>


            {ranked.map(
              (
                career,
                index
              ) => (

                <div
                  className="career-table-row"
                  key={
                    getCareerId(
                      career
                    ) ??
                    `${career.name}-${index}`
                  }
                >

                  <div
                    className="career-table-name"
                  >

                    <span
                      className="table-rank"
                    >
                      {index + 1}
                    </span>


                    <div>

                      <strong>
                        {career.name ||
                          "Career"}
                      </strong>

                      <small>
                        {index === 0
                          ? "Highest match"
                          : `${career.suitability}% suitability`}
                      </small>

                    </div>

                  </div>


                  <strong
                    className="table-score"
                  >
                    {career.suitability}%
                  </strong>


                  <span
                    className={`badge ${getConfidenceClass(
                      getConfidence(
                        career
                      )
                    )}`}
                  >
                    {getConfidence(
                      career
                    )}
                  </span>


                  <button
                    className="linkBtn career-table-view"
                    onClick={() =>
                      viewCareer(
                        career
                      )
                    }
                  >
                    View →
                  </button>

                </div>

              )
            )}

          </div>

        </>

      )}


      {/* ======================================================
          TRANSPARENCY
      ====================================================== */}

      <div
        className="result-transparency"
      >

        <div
          className="transparency-icon"
        >
          ✓
        </div>


        <div>

          <strong>
            Transparent recommendation
          </strong>

          <p>
            Your ranking is generated from
            the evidence collected through
            your assessment. Career suitability
            is calculated using your competency
            profile and the competency requirements
            associated with each career.
          </p>

        </div>

      </div>


      {/* ======================================================
          ACTIONS
      ====================================================== */}

      <div
        className="result-footer-actions"
      >

        <button
          className="btn secondary"
          onClick={() =>
            go &&
            go("dashboard")
          }
        >
          ← Back to dashboard
        </button>


        <button
          className="btn"
          onClick={() =>
            window.print()
          }
        >
          Print result
        </button>

      </div>

    </section>

  );

}


export default ResultsPage;