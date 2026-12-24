import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useLocation, useParams } from "react-router-dom";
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
  CheckCircle2,
  AlertTriangle,
  BookOpen,
  ArrowLeft,
} from "lucide-react";

import "./Dashboard.css";
import "./Recommendation.css";
import "./SkillGapAnalysis.css";

const API_BASE_URL = "https://career-mentor-system.onrender.com";

/* =========================================================
   CMS SCORE INTERPRETATION
   These bands belong to CMS, not O*NET.
========================================================= */

function getStudentLevel(score) {
  const value = Number(score);

  if (!Number.isFinite(value)) return null;
  if (value < 50) return "LOW";
  if (value < 75) return "MEDIUM";
  return "HIGH";
}

const LEVEL_ORDER = {
  LOW: 1,
  MEDIUM: 2,
  HIGH: 3,
};

function normalizeLevel(level) {
  const value = String(level ?? "").trim().toUpperCase();

  if (["LOW", "BEGINNER", "BASIC"].includes(value)) return "LOW";
  if (["MEDIUM", "INTERMEDIATE"].includes(value)) return "MEDIUM";
  if (["HIGH", "ADVANCED"].includes(value)) return "HIGH";

  return null;
}

  
/* =========================================================
   LEARNING PRIORITIES
   Suggestions use CMS gap status and competency names.
========================================================= */

function getLearningPriority(row) {
  const name = String(row.competency_name ?? "").toLowerCase();

  const suggestions = [
    {
      keywords: ["programming", "backend", "frontend", "software"],
      action:
        "Practise implementing a small software feature, test it, and review the code.",
    },
    {
      keywords: ["database", "data management"],
      action:
        "Practise database queries, data validation, and basic performance troubleshooting.",
    },
    {
      keywords: ["network", "networking"],
      action:
        "Practise network configuration and troubleshooting in a lab environment.",
    },
    {
      keywords: ["cybersecurity", "security"],
      action:
        "Study security fundamentals and practise identifying risks in an authorised lab.",
    },
    {
      keywords: ["cloud", "devops"],
      action:
        "Practise a small deployment or infrastructure configuration exercise.",
    },
    {
      keywords: ["data analytics", "artificial intelligence", "ai"],
      action:
        "Practise analysing a dataset and explaining the results with a simple visualisation.",
    },
    {
      keywords: ["ui/ux", "design"],
      action:
        "Create a small interface prototype and evaluate it against user needs.",
    },
  ];

  const match = suggestions.find((item) =>
    item.keywords.some((keyword) => name.includes(keyword))
  );

  if (row.status === "Meets requirement") {
    return "Maintain this competency and apply it in a practical project.";
  }

  if (row.status === "Not assessed") {
    return "Complete an appropriate practical assessment before determining your competency level.";
  }

  if (row.status === "Requirement needs review") {
    return "Review the career's required competency level before classifying this gap.";
  }

  return (
    match?.action ||
    `Practise ${name || "this competency"} through a focused exercise or project, then reassess your progress.`
  );
}



export default function SkillGapAnalysis() {
  const navigate = useNavigate();
  const location = useLocation();
  const { attemptId } = useParams();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [student, setStudent] = useState(null);
  const [profilePhoto, setProfilePhoto] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);

  const [result, setResult] = useState(null);
  const [assessmentAttempts, setAssessmentAttempts] = useState([]);
  const [careers, setCareers] = useState([]);
  const [careerRequirements, setCareerRequirements] = useState([]);
  const [competencyList, setCompetencyList] = useState([]);

  const [selectedCareerId, setSelectedCareerId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [needsAssessment, setNeedsAssessment] = useState(false);

  const [onetProfile, setOnetProfile] = useState(null);
const [onetLoading, setOnetLoading] = useState(false);
const [onetError, setOnetError] = useState("");  
  /* =======================================================
     LOAD STUDENT, RESULT, CAREERS, REQUIREMENTS AND HISTORY
  ======================================================= */
  useEffect(() => {
let cancelled = false;

  async function loadData() {
    try {
      setLoading(true);
      setError("");
      setNeedsAssessment(false);

      const token = localStorage.getItem("access_token");

      if (!token) {
        navigate("/");
        return;
      }

      const headers = {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      };

      // Load the currently authenticated student.
      const studentResponse = await fetch(
        `${API_BASE_URL}/students/me`,
        { headers }
      );

      if (studentResponse.status === 401) {
        localStorage.removeItem("access_token");
        localStorage.removeItem("student_id");
        navigate("/");
        return;
      }

     if (!studentResponse.ok) {
  const errorText = await studentResponse.text();

  console.error(
    "Student API Error:",
    studentResponse.status,
    errorText
  );

  let errorMessage = errorText;

  try {
    const errorData = JSON.parse(errorText);
    errorMessage = errorData.detail || errorText;
  } catch {
    // Keep original response
  }

  throw new Error(
    `Student API Error (${studentResponse.status}): ${errorMessage}`
  );
}

      const currentStudent = await studentResponse.json();

      if (
        !currentStudent ||
        currentStudent.student_id == null
      ) {
        throw new Error("Student account not found.");
      }

      const studentId = currentStudent.student_id;

      if (cancelled) return;

      setStudent(currentStudent);

      setProfilePhoto(
        localStorage.getItem(
          `cms_profile_photo_${studentId}`
        )
      );

      // Load the selected assessment result and related data.
      const resultUrl = attemptId
        ? `${API_BASE_URL}/results/${encodeURIComponent(attemptId)}`
        : `${API_BASE_URL}/results/latest`;

      const [
        resultResponse,
        careersResponse,
        requirementsResponse,
        competenciesResponse,
        attemptsResponse,
      ] = await Promise.all([
        fetch(resultUrl, { headers }),
        fetch(`${API_BASE_URL}/careers/`, { headers }),
        fetch(`${API_BASE_URL}/career-competencies/`, { headers }),
        fetch(`${API_BASE_URL}/competencies/`, { headers }),
        fetch(
          `${API_BASE_URL}/assessment-attempts/student/${encodeURIComponent(
            studentId
          )}/completed`,
          { headers }
        ),
      ]);

      if (
        resultResponse.status === 401 ||
        attemptsResponse.status === 401
      ) {
        localStorage.removeItem("access_token");
        localStorage.removeItem("student_id");
        navigate("/");
        return;
      }

      if (resultResponse.status === 404) {
        if (!cancelled) {
          setNeedsAssessment(true);
        }
        return;
      }

      if (!resultResponse.ok) {
        throw new Error(
          "Unable to load assessment results. Check the results API endpoint."
        );
      }

      if (!careersResponse.ok) {
        throw new Error("Unable to load careers.");
      }

      if (!requirementsResponse.ok) {
        throw new Error("Unable to load career requirements.");
      }

      if (!competenciesResponse.ok) {
        throw new Error("Unable to load competencies.");
      }

      if (!attemptsResponse.ok) {
        console.warn(
          "Unable to load assessment history. The result can still be displayed."
        );
      }

      const [
        resultData,
        careersData,
        requirementsData,
        competenciesData,
        attemptsData,
      ] = await Promise.all([
        resultResponse.json(),
        careersResponse.json(),
        requirementsResponse.json(),
        competenciesResponse.json(),
        attemptsResponse.ok
          ? attemptsResponse.json()
          : Promise.resolve([]),
      ]);

      if (cancelled) return;

      setResult(resultData);

      console.log("========== SKILL GAP DEBUG ==========");

console.log(
  "Assessment competencies:",
  resultData.competencies
);

console.log(
  "Career requirements:",
  requirementsData
);

console.log(
  "Software Engineering score:",
  resultData.competencies?.find(
    (item) => Number(item.competency_id) === 4
  )
);

console.log(
  "Software Engineering career requirement:",
  requirementsData.filter(
    (item) => Number(item.competency_id) === 4
  )
);



console.log("=====================================");

      setCareers(
        Array.isArray(careersData) ? careersData : []
      );

      setCareerRequirements(
        Array.isArray(requirementsData)
          ? requirementsData
          : []
      );

      setCompetencyList(
        Array.isArray(competenciesData)
          ? competenciesData
          : []
      );

      const completedAttempts = Array.isArray(attemptsData)
        ? attemptsData.filter(
            (attempt) =>
              String(attempt.student_id) === String(studentId) &&
              String(attempt.status).toUpperCase() === "COMPLETED"
          )
        : [];

      setAssessmentAttempts(completedAttempts);
    } catch (err) {
      if (!cancelled) {
        console.error(
          "Skill Gap Analysis loading error:",
          err
        );

        setError(
          err.message || "Unable to load Skill Gap Analysis."
        );
      }
    } finally {
      if (!cancelled) {
        setLoading(false);
      }
    }
  }

  loadData();

  return () => {
    cancelled = true;
  };
}, [attemptId, navigate]);


  /* =======================================================
   CAREER SELECTOR
======================================================= */

const sortedCareers = useMemo(
  () =>
    [...careers].sort((a, b) =>
      String(a.career_name ?? "").localeCompare(
        String(b.career_name ?? "")
      )
    ),
  [careers]
);

const selectedCareer = useMemo(
  () =>
    sortedCareers.find(
      (career) =>
        String(career.career_id) === String(selectedCareerId)
    ) || null,
  [sortedCareers, selectedCareerId]
);

useEffect(() => {
  if (!sortedCareers.length) return;

  setSelectedCareerId((current) => {
    if (
      current &&
      sortedCareers.some(
        (career) => String(career.career_id) === String(current)
      )
    ) {
      return current;
    }

    const recommendedCareerIds = Array.isArray(result?.careers)
      ? result.careers
          .map((career) => Number(career.career_id))
          .filter(Number.isFinite)
      : [];

    const firstRecommended = sortedCareers.find((career) =>
      recommendedCareerIds.includes(Number(career.career_id))
    );

    return String(
      firstRecommended?.career_id ?? sortedCareers[0].career_id
    );
  });
}, [sortedCareers, result]);

/* =======================================================
   LOAD O*NET OCCUPATIONAL REFERENCE DATA
======================================================= */
useEffect(() => {
  let cancelled = false;

  async function loadOnetProfile() {
    if (!selectedCareer?.career_name) {
      setOnetProfile(null);
      setOnetError("");
      setOnetLoading(false);
      return;
    }

    try {
      setOnetLoading(true);
      setOnetError("");

      const token = localStorage.getItem("access_token");
      const headers = token
        ? { Authorization: `Bearer ${token}` }
        : {};

      const response = await fetch(
        `${API_BASE_URL}/onet/occupation-profile?career_name=${encodeURIComponent(
          selectedCareer.career_name
        )}`,
        { headers }
      );

      if (!response.ok) {
        throw new Error(
          response.status === 404
            ? "No matching O*NET occupation was found."
            : `Unable to load O*NET data (HTTP ${response.status}).`
        );
      }

      const data = await response.json();



console.log("O*NET HTTP status:", response.status);
console.log("O*NET response data:", data);

      if (!cancelled) {
        setOnetProfile(data);
      }
    } catch (err) {
      if (!cancelled) {
        console.error("O*NET loading error:", err);
        setOnetProfile(null);
        setOnetError(
          err.message || "Unable to load O*NET reference data."
        );
      }
    } finally {
      if (!cancelled) {
        setOnetLoading(false);
      }
    }
  }

  loadOnetProfile();

  return () => {
    cancelled = true;
  };
}, [selectedCareer?.career_name]);

  /* =======================================================
     NORMALISE ASSESSMENT COMPETENCIES
  ======================================================= */

  const competencies = useMemo(() => {
    const raw = result?.competencies;

    if (Array.isArray(raw)) {
      return raw.map((item) => ({
        competency_id: Number(item.competency_id),
        competency_name: item.competency_name || "",
        score:
          item.score === null || item.score === undefined
            ? null
            : Number(item.score),
      }));
    }

    if (raw && typeof raw === "object") {
      return Object.entries(raw).map(([id, score]) => ({
        competency_id: Number(id),
        competency_name: "",
        score:
          score === null || score === undefined
            ? null
            : Number(score),
      }));
    }

    return [];
  }, [result]);

  /* =======================================================
     LOOKUP MAPS
     globalThis.Map avoids conflict with the lucide Map icon.
  ======================================================= */

  const competencyById = useMemo(() => {
    const map = new globalThis.Map();

    competencyList.forEach((item) => {
      map.set(Number(item.competency_id), item);
    });

    return map;
  }, [competencyList]);

  const scoreById = useMemo(() => {
    const map = new globalThis.Map();

    competencies.forEach((item) => {
      map.set(Number(item.competency_id), item);
    });

    return map;
  }, [competencies]);

  const scoreByName = useMemo(() => {
    const map = new globalThis.Map();

    competencies.forEach((item) => {
      if (item.competency_name) {
        map.set(item.competency_name.trim().toLowerCase(), item);
      }
    });

    return map;
  }, [competencies]);


  /* =======================================================
     CALCULATE GAP ROWS FROM CMS DATA
     This does not modify the DSS algorithm.
  ======================================================= */

  const gapRows = useMemo(() => {
    if (!selectedCareer) return [];

    return careerRequirements
      .filter(
        (item) =>
          Number(item.career_id) === Number(selectedCareer.career_id)
      )
      .map((requirement) => {
        const competencyId = Number(requirement.competency_id);
        const definition = competencyById.get(competencyId);

        const assessed =
          scoreById.get(competencyId) ||
          scoreByName.get(
            String(definition?.competency_name ?? "")
              .trim()
              .toLowerCase()
          );

        const score =
          assessed?.score === null || assessed?.score === undefined
            ? null
            : Number(assessed.score);

        const validScore =
          score !== null && Number.isFinite(score);

        const studentLevel = validScore
          ? getStudentLevel(score)
          : null;

        const requiredLevel = normalizeLevel(
          requirement.required_level
        );

        let status = "Not assessed";

        if (studentLevel && requiredLevel) {
          if (
            LEVEL_ORDER[studentLevel] >= LEVEL_ORDER[requiredLevel]
          ) {
            status = "Meets requirement";
          } else if (
            LEVEL_ORDER[studentLevel] ===
            LEVEL_ORDER[requiredLevel] - 1
          ) {
            status = "Needs improvement";
          } else {
            status = "Priority gap";
          }
        } else if (validScore && !requiredLevel) {
          status = "Requirement needs review";
        }

        return {
          competency_id: competencyId,
          competency_name:
            assessed?.competency_name ||
            definition?.competency_name ||
            `Competency ${competencyId}`,
          score: validScore ? score : null,
          studentLevel,
          requiredLevel,
          requiredWeight:
            Number(requirement.required_weight) || 0,
          status,
        };
      })
      .sort((a, b) => {
        const statusRank = {
          "Priority gap": 0,
          "Needs improvement": 1,
          "Not assessed": 2,
          "Requirement needs review": 3,
          "Meets requirement": 4,
        };

        return (
          (statusRank[a.status] ?? 9) -
            (statusRank[b.status] ?? 9) ||
          b.requiredWeight - a.requiredWeight
        );
      });
  }, [
    selectedCareer,
    careerRequirements,
    competencyById,
    scoreById,
    scoreByName,
  ]);


  console.log("========== FINAL GAP ROWS ==========");

console.table(
  gapRows.filter(
    (row) => row.competency_id === 4
  )
);

console.log("Selected career:", selectedCareer?.career_name);
console.log("Selected career ID:", selectedCareer?.career_id);

console.log("====================================");

  const summary = useMemo(
    () => ({
      meets: gapRows.filter(
        (row) => row.status === "Meets requirement"
      ).length,
      improvement: gapRows.filter(
        (row) => row.status === "Needs improvement"
      ).length,
      priority: gapRows.filter(
        (row) => row.status === "Priority gap"
      ).length,
      notAssessed: gapRows.filter(
        (row) =>
          row.status === "Not assessed" ||
          row.status === "Requirement needs review"
      ).length,
    }),
    [gapRows]
  );



  /* =======================================================
     CMS NAVIGATION
  ======================================================= */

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
      path: "/skill-gap-analysis",
    },
   
  ];

  function handleMenuClick(item) {
    if (item.path) {
      navigate(item.path);
      setSidebarOpen(false);
      return;
    }

   
  }

  function logout() {
    localStorage.removeItem("access_token");
    localStorage.removeItem("student_id");
    navigate("/");
  }

  /* =======================================================
     LOADING AND ERROR STATES
  ======================================================= */

  if (loading) {
    return (
      <div className="recommendation-page">
        <div className="recommendation-loading">
          <div className="loading-orbit">
            <div />
          </div>
          <h2>Preparing your Skill Gap Analysis</h2>
          <p>
            Loading your assessment and career requirements...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="recommendation-page">
        <div className="recommendation-error">
          <div className="error-symbol">!</div>
          <h2>Unable to load Skill Gap Analysis</h2>
          <p>{error}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
          >
            Try Again
          </button>
          <button
            type="button"
            className="secondary-action"
            onClick={() => navigate("/recommendation")}
          >
            Back to Recommendation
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
      <div className="dashboard-background">
        <div className="dashboard-glow dashboard-glow-one" />
        <div className="dashboard-glow dashboard-glow-two" />
        <div className="dashboard-shape dashboard-shape-one" />
        <div className="dashboard-shape dashboard-shape-two" />
        <div className="dashboard-shape dashboard-shape-three" />
      </div>

      {sidebarOpen && (
        <div
          className="dashboard-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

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
            type="button"
            className="mobile-close-button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close menu"
          >
            <X size={22} />
          </button>
        </div>

        <div className="sidebar-system-name">
          <span>CAREER MENTOR SYSTEM</span>
          <small>Student Portal</small>
        </div>

        <nav className="dashboard-menu">
          <div className="menu-title">MAIN MENU</div>

          {menuItems.map((item) => {
  const Icon = item.icon;

  const active =
    item.path === location.pathname ||
    (item.label === "Skill Gap Analysis" &&
      location.pathname.startsWith("/skill-gap-analysis"));

  return (
    <button
      type="button"
      key={item.label}
      className={
        active
          ? "dashboard-menu-item active"
          : "dashboard-menu-item"
      }
      onClick={() => handleMenuClick(item)}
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
<div className="sidebar-bottom">
  <div className="sidebar-divider" />

  <button
    type="button"
    className="dashboard-menu-item"
    onClick={() => {
      navigate("/settings");
      setSidebarOpen(false);
    }}
  >
    <span className="menu-icon">
      <Settings size={21} />
    </span>
    <span className="menu-label">Settings</span>
  </button>

  <button
    type="button"
    className="dashboard-menu-item logout-item"
    onClick={logout}
  >
    <span className="menu-icon">
      <LogOut size={21} />
    </span>
    <span className="menu-label">Logout</span>
  </button>
</div>
      </aside>

      <main className="dashboard-main">
     
<header className="dashboard-topbar">
  <button
    type="button"
    className="mobile-menu-button"
    onClick={() => setSidebarOpen(true)}
    aria-label="Open menu"
  >
    <Menu size={23} />
  </button>

          <div className="topbar-spacer" />

          <button
            type="button"
            className="topbar-icon-button"
            aria-label="Notifications"
            onClick={() =>
              alert("You have no new notifications.")
            }
          >
            <Bell size={23} />
          </button>

          <button
            type="button"
            className="topbar-profile"
            onClick={() => navigate("/profile")}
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
              <strong>{student?.full_name || "Student"}</strong>
              <span>
                {student?.programme || "Student"}
                {student?.year_of_study
                  ? ` • Year ${student.year_of_study}`
                  : ""}
              </span>
            </div>
          </button>
        </header>

{needsAssessment && (
  <div className="assessment-required-overlay">
    <div
      className="assessment-required-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="assessment-required-title"
    >
      <div className="assessment-required-icon">
        <ClipboardCheck size={30} />
      </div>

      <h2 id="assessment-required-title">
        Assessment Required
      </h2>

      <p>
        Complete the Career Assessment first to unlock
        your personalised skill gap analysis and
        learning recommendations.
      </p>

      <div className="assessment-required-actions">
        <button
          type="button"
          className="assessment-required-primary"
          onClick={() => navigate("/assessment")}
        >
          Start Assessment
          <span>→</span>
        </button>

        <button
          type="button"
          className="assessment-required-secondary"
          onClick={() => navigate("/dashboard")}
        >
          Back to Dashboard
        </button>
      </div>
    </div>
  </div>
)}

        <div className="sga-page">
          <div className="sga-heading-row">
            <div>
              <span className="sga-eyebrow">
                CAREER DEVELOPMENT
              </span>
              <h1>Skill Gap Analysis</h1>
              <p>
                Compare your demonstrated competencies with the
                requirements of a career you want to pursue.
              </p>
            </div>

            <button
              type="button"
              className="sga-back-button"
              onClick={() => navigate("/recommendation")}
            >
              <ArrowLeft size={17} />
              Recommendation
            </button>
          </div>

          {assessmentAttempts.length > 0 && (
            <section
              className="sga-history-selector"
              aria-label="Assessment history"
            >
              <div className="sga-history-icon">
                <ClipboardCheck size={22} />
              </div>

              <div className="sga-history-copy">
                <label htmlFor="sga-attempt-select">
                  Assessment history
                </label>
                <p>
                  Choose a completed assessment to review its skill
                  gaps.
                </p>
              </div>

              <select
                id="sga-attempt-select"
                value={String(
                  attemptId || result?.attempt_id || ""
                )}
                onChange={(event) => {
                  const nextAttemptId = event.target.value;

                  if (nextAttemptId) {
                    navigate(
                      `/skill-gap-analysis/${encodeURIComponent(
                        nextAttemptId
                      )}`
                    );
                  }
                }}
              >
                {assessmentAttempts.map((attempt) => (
                  <option
                    key={attempt.attempt_id}
                    value={String(attempt.attempt_id)}
                  >
                    {new Date(
                      attempt.attempt_date
                    ).toLocaleString()}{" "}
                    — Completed
                  </option>
                ))}
              </select>
            </section>
          )}

          <section className="sga-career-selector">
            <div className="sga-selector-icon">
              <Target size={23} />
            </div>

            <div className="sga-selector-copy">
              <label htmlFor="sga-career-select">
                Career to analyse
              </label>
              <p>
                Select a career to compare your assessed skills with
                its stored competency requirements.
              </p>
            </div>

            <select
              id="sga-career-select"
              value={selectedCareerId}
              onChange={(event) =>
                setSelectedCareerId(event.target.value)
              }
            >
              {sortedCareers.map((career) => (
                <option
                  key={career.career_id}
                  value={String(career.career_id)}
                >
                  {career.career_name}
                </option>
              ))}
            </select>
          </section>

          {needsAssessment ? (
            <section className="sga-empty-state">
              <div className="sga-empty-icon">
                <ClipboardCheck size={29} />
              </div>
              <h2>Assessment required</h2>
              <p>
                Complete a career assessment to view your competency
                scores and identify possible skill gaps.
              </p>
              <button
                type="button"
                className="sga-primary-button"
                onClick={() => navigate("/assessment")}
              >
                Start assessment
                <ArrowLeft
                  size={17}
                  style={{ transform: "rotate(180deg)" }}
                />
              </button>
            </section>
          ) : (
            <>
              <section className="sga-career-overview">
                <div className="sga-career-overview-copy">
                  <span className="sga-section-kicker">
                    SELECTED CAREER
                  </span>
                  <h2>
                    {selectedCareer?.career_name ||
                      "Career not selected"}
                  </h2>

                  {selectedCareer?.career_type && (
                    <span className="sga-career-type">
                      {selectedCareer.career_type}
                    </span>
                  )}

                  <p>
                    {selectedCareer?.description ||
                      "Review the competency requirements below to understand the skills associated with this career."}
                  </p>
                </div>
              </section>

              <section className="sga-summary-grid">
                <article className="sga-summary-card sga-summary-good">
                  <div className="sga-summary-icon">
                    <CheckCircle2 size={22} />
                  </div>
                  <span>Meets requirement</span>
                  <strong>{summary.meets}</strong>
                </article>

                <article className="sga-summary-card sga-summary-develop">
                  <div className="sga-summary-icon">
                    <BookOpen size={22} />
                  </div>
                  <span>Needs improvement</span>
                  <strong>{summary.improvement}</strong>
                </article>

                <article className="sga-summary-card sga-summary-gap">
                  <div className="sga-summary-icon">
                    <AlertTriangle size={22} />
                  </div>
                  <span>Priority gap</span>
                  <strong>{summary.priority}</strong>
                </article>

                <article className="sga-summary-card sga-summary-neutral">
                  <div className="sga-summary-icon">
                    <ClipboardCheck size={22} />
                  </div>
                  <span>Not assessed / review</span>
                  <strong>{summary.notAssessed}</strong>
                </article>
              </section>

              <section className="sga-panel">
                <div className="sga-panel-heading">
                  <div>
                    <span className="sga-section-kicker">
                      COMPETENCY COMPARISON
                    </span>
                    <h2>Your skill gaps</h2>
                    <p>
                      Your assessment scores are compared with the
                      required levels configured for the selected
                      career.
                    </p>
                  </div>
                  <ChartNoAxesCombined size={26} />
                </div>

                <div className="sga-level-note">
                  <strong>CMS score bands:</strong>
                  <span>Low: below 50</span>
                  <span>Medium: 50–74.99</span>
                  <span>High: 75 and above</span>
                </div>

                {gapRows.length === 0 ? (
                  <div className="sga-inline-empty">
                    No competency requirements are configured for
                    this career yet. Add its requirements before
                    generating a meaningful skill-gap comparison.
                  </div>
                ) : (
                  <div className="sga-table-wrap">
                    <table className="sga-table">
                      <thead>
                        <tr>
                          <th>COMPETENCY</th>
                          <th>ASSESSMENT SCORE</th>
                          <th>YOUR LEVEL</th>
                          <th>REQUIRED LEVEL</th>
                          <th>WEIGHT</th>
                          <th>STATUS</th>
                        </tr>
                      </thead>

                      <tbody>
                        {gapRows.map((row) => (
                          <tr key={row.competency_id}>
                            <td>
                              <strong>{row.competency_name}</strong>
                            </td>

                            <td className="sga-score-cell">
                              {row.score === null ? (
                                <span className="sga-muted">
                                  Not assessed
                                </span>
                              ) : (
                                <>
                                  <span>
                                    {row.score.toFixed(1)}
                                  </span>
                                  <div className="sga-mini-track">
                                    <div
                                      style={{
                                        width: `${Math.max(
                                          0,
                                          Math.min(100, row.score)
                                        )}%`,
                                      }}
                                    />
                                  </div>
                                </>
                              )}
                            </td>

                            <td>
                              <span
                                className={`sga-level-chip ${
                                  row.studentLevel
                                    ? `level-${row.studentLevel.toLowerCase()}`
                                    : "level-none"
                                }`}
                              >
                                {row.studentLevel || "Unknown"}
                              </span>
                            </td>

                            <td>
                              <span
                                className={`sga-level-chip ${
                                  row.requiredLevel
                                    ? `level-${row.requiredLevel.toLowerCase()}`
                                    : "level-none"
                                }`}
                              >
                                {row.requiredLevel || "Review"}
                              </span>
                            </td>

                            <td>{row.requiredWeight}</td>

                            <td>
                              <span
                                className={`sga-status status-${row.status
                                  .toLowerCase()
                                  .replace(/[^a-z]+/g, "-")
                                  .replace(/-$/, "")}`}
                              >
                                {row.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              
{onetProfile && (
  <section className="sga-panel sga-onet-panel">
    <div className="sga-panel-heading">
      <div>
        <span className="sga-section-kicker">
          CAREER LEARNING GUIDE
        </span>
        <h2>Understand this career</h2>
        <p>
          Learn what the job involves, which abilities it uses,
          and how to begin developing relevant skills.
        </p>
      </div>
      <BookOpen size={26} />
    </div>

    
<div className="sga-onet-profile">
  <div className="sga-onet-hero">
    <span className="sga-onet-code">
      O*NET-SOC {onetProfile.code}
    </span>
    <h3>{onetProfile.title}</h3>
    <p>{onetProfile.description}</p>
  </div>

  <section className="sga-onet-section">
    <div className="sga-onet-section-heading">
      <h3>Work activities</h3>
      <p>Activities associated with this occupation.</p>
    </div>

    {(onetProfile.activities || []).length > 0 ? (
      <div className="sga-onet-grid">
        {onetProfile.activities.map((item, index) => (
          <article className="sga-onet-item" key={`${item}-${index}`}>
            <span className="sga-onet-item-index">
              {String(index + 1).padStart(2, "0")}
            </span>
            <h4>{item}</h4>
          </article>
        ))}
      </div>
    ) : (
      <p className="sga-onet-empty">
        No work activities are available for this occupation.
      </p>
    )}

    {(onetProfile.tasks || []).length > 0 && (
      <div className="sga-onet-tasks">
        <h4>Examples of specific tasks</h4>
        <ul className="sga-onet-task-list">
          {onetProfile.tasks.map((task, index) => (
            <li key={`${task}-${index}`}>
              <CheckCircle2 size={17} />
              <span>{task}</span>
            </li>
          ))}
        </ul>
      </div>
    )}
  </section>

  <section className="sga-onet-section">
    <div className="sga-onet-section-heading">
      <h3>Skills</h3>
      <p>Skills associated with the selected occupation.</p>
    </div>

    {(onetProfile.skills || []).length > 0 ? (
      <div className="sga-onet-tag-grid">
        {onetProfile.skills.map((item, index) => (
          <div className="sga-onet-tag" key={`${item}-${index}`}>
            <CheckCircle2 size={16} />
            <span>{item}</span>
          </div>
        ))}
      </div>
    ) : (
      <p className="sga-onet-empty">No skills are available.</p>
    )}
  </section>

  <section className="sga-onet-section">
    <div className="sga-onet-section-heading">
      <h3>Knowledge areas</h3>
      <p>Knowledge areas associated with this occupation.</p>
    </div>

    {(onetProfile.knowledge || []).length > 0 ? (
      <div className="sga-onet-tag-grid">
        {onetProfile.knowledge.map((item, index) => (
          <div className="sga-onet-tag" key={`${item}-${index}`}>
            <BookOpen size={16} />
            <span>{item}</span>
          </div>
        ))}
      </div>
    ) : (
      <p className="sga-onet-empty">
        No knowledge areas are available.
      </p>
    )}
  </section>

  <section className="sga-onet-section">
    <div className="sga-onet-section-heading">
      <h3>Software and technologies</h3>
      <p>Technologies associated with this occupation in O*NET.</p>
    </div>

    {(onetProfile.technologies || []).length > 0 ? (
      <div className="sga-onet-grid sga-onet-tech-grid">
        {onetProfile.technologies.map((item, index) => (
          <article className="sga-onet-item sga-onet-tech-item"
            key={`${item}-${index}`}>
            <BookOpen size={18} />
            <h4>{item}</h4>
          </article>
        ))}
      </div>
    ) : (
      <p className="sga-onet-empty">
        No software or technology entries are available.
      </p>
    )}
  </section>

</div>
</section>
)}

              
            </>
          )}
        </div>
      </main>
    </div>
  );
}