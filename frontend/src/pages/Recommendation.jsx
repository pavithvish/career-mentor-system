import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useLocation, } from "react-router-dom";
import {
  LayoutDashboard,
  ClipboardCheck,
  Target,
  ChartNoAxesCombined,
  Map,
  Settings,
  LogOut,
  Bell,
  UserCircle,
  UserRound,
  Menu,
  X,
} from "lucide-react";


import "./Dashboard.css";
import "./Recommendation.css";

const API_BASE_URL = "http://127.0.0.1:8000";

/* =========================================================
   ANIMATED NUMBER
========================================================= */

function AnimatedNumber({ value, duration = 1200 }) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    const target = Number(value) || 0;
    const start = performance.now();

    let animationFrame;

    const animate = (time) => {
      const progress = Math.min(
        (time - start) / duration,
        1
      );

      const eased =
        1 - Math.pow(1 - progress, 3);

      setDisplayValue(
        Math.round(target * eased)
      );

      if (progress < 1) {
        animationFrame =
          requestAnimationFrame(animate);
      }
    };

    animationFrame =
      requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animationFrame);
    };
  }, [value, duration]);

  return <>{displayValue}</>;
}


/* =========================================================
   TROPHY
========================================================= */

function TrophyAnimation() {
  return (
    <div className="trophy-scene">

      <div className="trophy-glow"></div>

      <div className="sparkle sparkle-one">✦</div>
      <div className="sparkle sparkle-two">✧</div>
      <div className="sparkle sparkle-three">✦</div>
      <div className="sparkle sparkle-four">✧</div>

      <div className="trophy">
        🏆
      </div>

    </div>
  );
}


/* =========================================================
   SCORE RING
========================================================= */

function ScoreRing({ score }) {
  const safeScore = Math.min(
    100,
    Math.max(0, Number(score) || 0)
  );

  const circumference = 276.46;

  const offset =
    circumference -
    (circumference * safeScore) / 100;

  return (
    <div className="score-ring">

      <svg viewBox="0 0 100 100">

        <circle
          className="ring-background"
          cx="50"
          cy="50"
          r="44"
        />

        <circle
          className="ring-value"
          cx="50"
          cy="50"
          r="44"
          style={{
            strokeDasharray: circumference,
            strokeDashoffset: offset,
          }}
        />

      </svg>

      <div className="ring-number">

        <strong>
          <AnimatedNumber value={safeScore} />
        </strong>

        <span>%</span>

      </div>

    </div>
  );
}


/* =========================================================
   MATCH LABEL
========================================================= */

function getMatchLabel(score) {
  const value = Number(score) || 0;

  if (value >= 90) {
    return "Excellent Match";
  }

  if (value >= 80) {
    return "Very Good Match";
  }

  if (value >= 70) {
    return "Good Match";
  }

  if (value >= 60) {
    return "Potential Match";
  }

  return "Developing Match";
}


/* =========================================================
   MATCH CLASS
========================================================= */

function getMatchClass(score) {
  const value = Number(score) || 0;

  if (value >= 90) {
    return "excellent";
  }

  if (value >= 80) {
    return "very-good";
  }

  if (value >= 70) {
    return "good";
  }

  return "potential";
}


/* =========================================================
   CAREER CARD
========================================================= */

function CareerCard({
  career,
  index,
  onViewDetails,
}) {
  const rank =
    Number(career.recommendation_rank) ||
    index + 1;

  const score = Math.min(
    100,
    Math.max(
      0,
      Number(career.suitability_score) || 0
    )
  );

  const isFirst = rank === 1;

  return (
    <article
      className={`career-card rank-${rank} ${
        isFirst ? "first-place" : ""
      }`}
      style={{
        animationDelay: `${index * 140}ms`,
      }}
    >

      {isFirst && (
        <div className="winner-decoration">
          <TrophyAnimation />
        </div>
      )}

      <div className="career-card-header">

        <div className="rank-badge">

          <span className="rank-medal">
            {rank === 1
              ? "🥇"
              : rank === 2
              ? "🥈"
              : "🥉"}
          </span>

          <span>
            #{rank}
          </span>

        </div>

        {isFirst && (
          <span className="best-match-badge">
            BEST MATCH
          </span>
        )}

      </div>


      <div className="career-title-area">

        <h3>
          {career.career_name}
        </h3>

        {career.career_type && (
          <span className="career-type">
            {career.career_type}
          </span>
        )}

      </div>


      <div className="career-score-section">

        <ScoreRing score={score} />

        <div className="match-information">

          <span
            className={`match-label ${getMatchClass(
              score
            )}`}
          >
            {getMatchLabel(score)}
          </span>

          <p>
            Career suitability
          </p>

          <div className="mini-score-bar">

            <div
              style={{
                width: `${score}%`,
              }}
            />

          </div>

        </div>

      </div>


      <p className="career-description">
        {career.description}
      </p>


      <button
        className="career-details-button"
        onClick={() =>
          onViewDetails(career)
        }
      >

        <span>
          View Career Details
        </span>

        <span className="arrow">
          →
        </span>

      </button>

    </article>
  );
}


/* =========================================================
   MAIN COMPONENT
========================================================= */
function Recommendation() {
  const navigate = useNavigate();
const location = useLocation();

const [sidebarOpen, setSidebarOpen] =
  useState(false);

const [student, setStudent] =
  useState(null);

const [profilePhoto, setProfilePhoto] =
  useState(null);

const [notifications, setNotifications] =
  useState([]);

const [showNotifications, setShowNotifications] =
  useState(false);
 

  const [recommendations, setRecommendations] =
    useState([]);

  const [dssResult, setDssResult] =
    useState(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

useEffect(() => {
    const loadResults = async () => {
      try {
        setLoading(true);
        setError("");

        const token = localStorage.getItem("access_token");

        if (!token) {
          throw new Error("Please log in to view your results.");
        }

            // =====================================================
      // LOAD STUDENT INFORMATION
      // =====================================================

      const studentId =
        localStorage.getItem("student_id");

      if (!studentId) {
        navigate("/");
        return;
      }

      const studentResponse = await fetch(
        `${API_BASE_URL}/students/`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!studentResponse.ok) {
        throw new Error(
          "Unable to load student information."
        );
      }

      const students =
        await studentResponse.json();

      const currentStudent =
        students.find(
          (item) =>
            String(item.student_id) ===
            String(studentId)
        );

      if (!currentStudent) {
        throw new Error(
          "Student account not found."
        );
      }

      setStudent(currentStudent);

      // =====================================================
      // LOAD SAVED PROFILE PHOTO
      // =====================================================

      const savedPhoto =
        localStorage.getItem(
          `cms_profile_photo_${studentId}`
        );

      if (savedPhoto) {
        setProfilePhoto(savedPhoto);
      }

      // =====================================================
      // LOAD LATEST ASSESSMENT RESULT
      // =====================================================

        const response = await fetch(
          `${API_BASE_URL}/results/latest`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          }
        );

        if (response.status === 404) {
          throw new Error(
            "Complete an assessment to view your career recommendations."
          );
        }

        if (response.status === 401) {
          throw new Error(
            "Your session has expired. Please log in again."
          );
        }

        if (!response.ok) {
          throw new Error("Unable to load assessment results.");
        }

        const data = await response.json();

        setDssResult(data);
        setRecommendations(
          Array.isArray(data.careers) ? data.careers : []
        );
      } catch (err) {
        console.error("Recommendation loading error:", err);
        setError(err.message || "Unable to load results.");
      } finally {
        setLoading(false);
      }
    };

    loadResults();
  }, []);

// =========================================================
// MENU
// =========================================================

const menuItems = [

  {
    label: "Dashboard",
    icon: LayoutDashboard,
    path: "/dashboard",
  },

  {
    label: "Career Profile",
    icon: UserRound,
    path: "/career-profile",
  },

  {
    label: "Assessment",
    icon: ClipboardCheck,
    path: "/assessment",
  },

  {
    label: "Recommendation",
    icon: Target,
    path: "/recommendation",
  },

  {
    label: "Skill Gap Analysis",
    icon: ChartNoAxesCombined,
    path:
      dssResult?.attempt_id
        ? `/skill-gap-analysis/${dssResult.attempt_id}`
        : null,
  },

  {
    label: "Learning Roadmap",
    icon: Map,
    path: null,
  },

];

const handleMenuClick = (item) => {

  if (item.path) {

    navigate(item.path);

    setSidebarOpen(false);

    return;

  }

  alert(
    `${item.label} will be available after this module is completed.`
  );

};


const logout = () => {

  localStorage.removeItem(
    "access_token"
  );

  localStorage.removeItem(
    "student_id"
  );

  navigate("/");

};


const unreadCount =
  notifications.filter(
    (notification) =>
      !notification.is_read
  ).length;

  
  /* =======================================================
     COMPETENCY NAME MAPPING AND DATA
  ======================================================= */

 
const COMPETENCY_NAMES = {
  1: "UI/UX Design",
  2: "Database Management",
  3: "Programming",
  4: "Software Engineering",
  5: "Backend Development",
  6: "Frontend Development",
  7: "Networking",
  8: "Cybersecurity",
  9: "Cloud & DevOps",
  10: "Data Analytics & AI",
};

const competencies = useMemo(() => {
  if (!dssResult?.competencies) {
    return [];
  }

  if (Array.isArray(dssResult.competencies)) {
    return dssResult.competencies.map((item) => ({
      ...item,
      competency_name:
        item.competency_name ||
        COMPETENCY_NAMES[item.competency_id] ||
        `Competency ${item.competency_id}`,
      score: Number(item.score) || 0,
    }));
  }

  return Object.entries(dssResult.competencies).map(
    ([competency_id, score]) => ({
      competency_id: Number(competency_id),
      competency_name:
        COMPETENCY_NAMES[competency_id] ||
        `Competency ${competency_id}`,
      score: Number(score) || 0,
    })
  );
}, [dssResult]);


  /* =======================================================
     SORT CAREERS
  ======================================================= */

  const sortedRecommendations =
    useMemo(() => {

      return [...recommendations].sort(
        (a, b) =>
          Number(
            a.recommendation_rank || 999
          ) -
          Number(
            b.recommendation_rank || 999
          )
      );

    }, [recommendations]);


  const topThree =
    sortedRecommendations.slice(0, 3);

  const otherCareers =
    sortedRecommendations.slice(3);


  /* =======================================================
     OVERALL SCORE
  ======================================================= */

  const overallScore =
    useMemo(() => {

      if (
        dssResult?.overall_score !==
        undefined
      ) {
        return Number(
          dssResult.overall_score
        );
      }

      if (!competencies.length) {
        return null;
      }

      const total =
        competencies.reduce(
          (sum, item) =>
            sum +
            Number(item.score || 0),
          0
        );

      return Math.round(
        total / competencies.length
      );

    }, [dssResult, competencies]);


  /* =======================================================
     ORIENTATION
  ======================================================= */

  const orientation =
    dssResult?.orientation ||
    dssResult?.orientation_result ||
    null;


  /* =======================================================
     CAREER DETAILS
  ======================================================= */

  const handleCareerDetails =
    (career) => {

      if (!career?.career_id) {
        return;
      }

      navigate(
        `/career-explorer/${career.career_id}`
      );

    };


  /* =======================================================
     LOADING
  ======================================================= */

  if (loading) {

    return (
      <div className="recommendation-page">

        <div className="recommendation-loading">

          <div className="loading-orbit">
            <div></div>
          </div>

          <h2>
            Preparing your career results
          </h2>

          <p>
            Your assessment results are
            being analysed...
          </p>

        </div>

      </div>
    );
  }


  /* =======================================================
     ERROR
  ======================================================= */

  if (error) {

    return (
      <div className="recommendation-page">

        <div className="recommendation-error">

          <div className="error-symbol">
            !
          </div>

          <h2>
            Unable to load your results
          </h2>

          <p>
            {error}
          </p>

          <button
            onClick={() =>
              window.location.reload()
            }
          >
            Try Again
          </button>

        </div>

      </div>
    );
  }


  /* =======================================================
     PAGE
  ======================================================= */

  return (

  <div className="dashboard-page">

    {/* =====================================================
        BACKGROUND
    ===================================================== */}

    <div className="dashboard-background">

      <div className="dashboard-glow dashboard-glow-one" />
      <div className="dashboard-glow dashboard-glow-two" />

      <div className="dashboard-shape dashboard-shape-one" />
      <div className="dashboard-shape dashboard-shape-two" />
      <div className="dashboard-shape dashboard-shape-three" />

    </div>


    {/* =====================================================
        MOBILE OVERLAY
    ===================================================== */}

    {sidebarOpen && (

      <div
        className="dashboard-overlay"
        onClick={() =>
          setSidebarOpen(false)
        }
      />

    )}


    {/* =====================================================
        SIDEBAR
    ===================================================== */}

    <aside
      className={
        sidebarOpen
          ? "dashboard-sidebar sidebar-open"
          : "dashboard-sidebar"
      }
    >

      <div className="dashboard-logo-area">

        <div className="logo-metal-frame">

          <img
            src="/cms-logo.png"
            alt="Career Mentor System"
            className="dashboard-logo"
          />

        </div>

        <button
          className="mobile-close-button"
          onClick={() =>
            setSidebarOpen(false)
          }
        >
          <X size={22} />
        </button>

      </div>


      <div className="sidebar-system-name">

        <span>
          CAREER MENTOR SYSTEM
        </span>

        <small>
          Student Portal
        </small>

      </div>


      <nav className="dashboard-menu">

        <div className="menu-title">
          MAIN MENU
        </div>

        {menuItems.map((item) => {

          const Icon = item.icon;

          const active =
            item.path ===
            location.pathname;

          return (

            <button
              key={item.label}
              className={
                active
                  ? "dashboard-menu-item active"
                  : "dashboard-menu-item"
              }
              onClick={() =>
                handleMenuClick(item)
              }
            >

              <span className="menu-icon">
                <Icon size={21} />
              </span>

              <span className="menu-label">
                {item.label}
              </span>

              {active && (
                <span className="menu-active-dot" />
              )}

            </button>

          );

        })}

      </nav>


      {/* =================================================
          SIDEBAR BOTTOM
      ================================================= */}

      <div className="sidebar-bottom">

        <div className="sidebar-divider" />

        <button
          className="dashboard-menu-item"
          onClick={() =>
            navigate("/settings")
          }
        >

          <span className="menu-icon">
            <Settings size={21} />
          </span>

          <span className="menu-label">
            Settings
          </span>

        </button>


        <button
          className="dashboard-menu-item logout-item"
          onClick={logout}
        >

          <span className="menu-icon">
            <LogOut size={21} />
          </span>

          <span className="menu-label">
            Logout
          </span>

        </button>

      </div>

    </aside>

    <main className="dashboard-main">

  <header className="dashboard-topbar">

    <button
      className="mobile-menu-button"
      onClick={() =>
        setSidebarOpen(true)
      }
    >
      <Menu size={24} />
    </button>


    <div className="topbar-pattern">

      <span />
      <span />
      <span />
      <span />
      <span />

    </div>


    <div className="topbar-spacer" />


    {/* NOTIFICATIONS */}

    <div className="dashboard-notification-wrapper">

      <button
        className="topbar-icon-button"
        onClick={() =>
          setShowNotifications(
            !showNotifications
          )
        }
        type="button"
      >

        <Bell size={23} />

        {unreadCount > 0 && (

          <span className="notification-dot">

            {unreadCount > 9
              ? "9+"
              : unreadCount}

          </span>

        )}

      </button>

    </div>


    {/* PROFILE */}

    <button
      type="button"
      className="topbar-profile"
      onClick={() =>
        navigate("/profile")
      }
      aria-label="Open student profile"
    >

      <div className="topbar-avatar">

        {profilePhoto ? (

          <img
            src={profilePhoto}
            alt="Student profile"
          />

        ) : (

          <UserCircle size={34} />

        )}

      </div>


      <div className="topbar-profile-info">

        <strong>
          {student?.full_name ||
            "Student"}
        </strong>

        <span>

          {student?.programme ||
            "Student"}

          {student?.year_of_study
            ? ` • Year ${student.year_of_study}`
            : ""}

        </span>

      </div>

    </button>

  </header>
  
  <div className="recommendation-page">

  <div className="recommendation-background-shape shape-one" />
  <div className="recommendation-background-shape shape-two" />

  <main className="recommendation-container">

   

  
        {/* =================================================
            HERO
        ================================================= */}

        <section className="recommendation-hero">

          <div className="hero-text">

            <span className="eyebrow">
              CAREER GUIDANCE
            </span>

            <h1>
              Your career path
              <span> is taking shape.</span>
            </h1>

            <p>
              Based on your assessment responses
              and demonstrated competencies, the
              Decision Support System has identified
              career paths that align with your current
              profile.
            </p>

            <div className="analysis-status">

              <span className="status-pulse" />

              Assessment analysis completed

            </div>

          </div>


          {orientation && (

            <div className="orientation-result">

              <div className="orientation-orbit">
                <span>✦</span>
              </div>

              <div>

                <small>
                  RECOMMENDED ORIENTATION
                </small>

                <strong>
                  {orientation}
                </strong>

                <p>
                  Based on your workplace
                  decision-making profile
                </p>

              </div>

            </div>

          )}

        </section>


        {/* =================================================
            SUMMARY
        ================================================= */}

        <section className="summary-strip">

          <div className="summary-item">

            <div className="summary-item-icon purple">
              ◈
            </div>

            <div>

              <span>
                Overall Competency
              </span>

              <strong>

                {overallScore !== null ? (
                  <>
                    <AnimatedNumber
                      value={overallScore}
                    />
                    %
                  </>
                ) : (
                  "—"
                )}

              </strong>

            </div>

          </div>


          <div className="summary-item">

            <div className="summary-item-icon gold">
              ★
            </div>

            <div>

              <span>
                Best Career Match
              </span>

              <strong>

                {topThree[0]
                  ? `${Number(
                      topThree[0]
                        .suitability_score
                    ).toFixed(0)}%`
                  : "—"}

              </strong>

            </div>

          </div>


          <div className="summary-item">

            <div className="summary-item-icon blue">
              ◉
            </div>

            <div>

              <span>
                Careers Analysed
              </span>

              <strong>
                {sortedRecommendations.length}
              </strong>

            </div>

          </div>

        </section>
  


        {/* =================================================
            TOP 3
        ================================================= */}

        {topThree.length > 0 && (

          <section className="top-careers-section">

            <div className="section-heading">

              <div>

                <span>
                  YOUR BEST MATCHES
                </span>

                <h2>
                  Top Career Recommendations
                </h2>

              </div>

              <p>
                Ranked according to your
                competency profile
              </p>

            </div>


            <div className="career-grid">

              {topThree.map(
                (career, index) => (

                  <CareerCard
                    key={
                      career.career_result_id ||
                      career.career_id ||
                      index
                    }
                    career={career}
                    index={index}
                    onViewDetails={
                      handleCareerDetails
                    }
                  />

                )
              )}

            </div>

          </section>

        )}


        {/* =================================================
            COMPETENCY OVERVIEW
        ================================================= */}

        {competencies.length > 0 && (

          <section className="competency-section">

            <div className="section-heading">

              <div>

                <span>
                  YOUR STRENGTHS
                </span>

                <h2>
                  Competency Overview
                </h2>

              </div>

              <button
                className="text-link"
                onClick={() =>
                  navigate(
  `/skill-gap-analysis/${dssResult.attempt_id}`
)
                }
              >
                View Full Analysis →
              </button>

            </div>


            <div className="competency-card">

              {competencies.map(
                (item, index) => {

                  const score =
                    Math.min(
                      100,
                      Math.max(
                        0,
                        Number(
                          item.score || 0
                        )
                      )
                    );

                  return (

                    <div
                      className="competency-row"
                      key={
                        item.competency_id ||
                        index
                      }
                      style={{
                        animationDelay:
                          `${index * 100}ms`,
                      }}
                    >

                      <div className="competency-label">

                        <span>
                          {item.competency_name}
                        </span>

                        <strong>
                          {score.toFixed(0)}%
                        </strong>

                      </div>

                      <div className="competency-track">

                        <div
                          className="competency-value"
                          style={{
                            width:
                              `${score}%`,
                          }}
                        />

                      </div>

                    </div>

                  );
                }
              )}

            </div>

          </section>

        )}


        {/* =================================================
            OTHER CAREERS
        ================================================= */}

        {otherCareers.length > 0 && (

          <section className="other-careers-section">

            <div className="section-heading">

              <div>

                <span>
                  MORE POSSIBILITIES
                </span>

                <h2>
                  Other Career Matches
                </h2>

              </div>

              <p>
                Additional careers identified
                by the DSS
              </p>

            </div>


            <div className="other-careers-grid">

              {otherCareers.map(
                (career, index) => {

                  const score =
                    Math.min(
                      100,
                      Math.max(
                        0,
                        Number(
                          career.suitability_score ||
                          0
                        )
                      )
                    );

                  return (

                    <button
                      className="other-career"
                      key={
                        career.career_result_id ||
                        career.career_id ||
                        index
                      }
                      onClick={() =>
                        handleCareerDetails(
                          career
                        )
                      }
                    >

                      <div className="other-career-icon">
                        ✦
                      </div>

                      <div className="other-career-info">

                        <strong>
                          {career.career_name}
                        </strong>

                        <span>
                          {career.career_type ||
                            "Career match"}
                        </span>

                      </div>

                      <div className="other-career-score">

                        {score.toFixed(0)}%

                      </div>

                      <span className="other-arrow">
                        →
                      </span>

                    </button>

                  );

                }
              )}

            </div>

          </section>

        )}


        {/* =================================================
            HOW IT WORKS
        ================================================= */}

        <section className="dss-explanation">

          <div className="explanation-icon">
            ✓
          </div>

          <div>

            <span>
              DECISION SUPPORT SYSTEM
            </span>

            <h3>
              How your recommendation works
            </h3>

            <p>
              Your recommendation is generated
              by comparing your demonstrated
              competencies with the competency
              requirements associated with
              computing careers. The system uses
              predefined weighted scoring and
              competency matching to support your
              career decision.
            </p>

          </div>

        </section>


      </main>

    </div>

          </main>

</div>    
  );
}

export default Recommendation;