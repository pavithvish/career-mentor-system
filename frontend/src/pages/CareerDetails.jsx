
import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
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
  ArrowLeft,
  BriefcaseBusiness,
  BookOpen,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  ExternalLink,
  Database,
  GraduationCap,
} from "lucide-react";

import "./Dashboard.css";
import "./Recommendation.css";
import "./CareerDetails.css";

const API_BASE_URL = "https://career-mentor-system.onrender.com";

/* =========================================================
   O*NET OCCUPATION PROFILES
   Based on the user's uploaded O*NET PDF.
========================================================= */

const ONET_PROFILES = [
  {
    occupation: "Software Developers",
    code: "15-1252.00",
    url: "https://www.onetonline.org/link/summary/15-1252.00",
    summary:
      "Research, design, and develop computer and network software or specialized utility programs. Analyze user needs and develop software solutions. Update software or enhance existing software capabilities.",
    careers: [
      "DevOps Engineer",
      "Software Engineer",
    ],
  },
  {
    occupation: "Information Security Analysts",
    code: "15-1212.00",
    url: "https://www.onetonline.org/link/summary/15-1212.00",
    summary:
      "Plan, implement, upgrade, or monitor security measures for computer networks and information. Assess system vulnerabilities and propose risk mitigation strategies.",
    careers: [
      "Information Security Analyst",
      "Security Analyst",
      "SOC Analyst",
    ],
  },
  {
    occupation: "Penetration Testers",
    code: "15-1299.04",
    url: "https://www.onetonline.org/link/summary/15-1299.04",
    summary:
      "Evaluate network system security by conducting simulated internal and external cyberattacks. Attempt to breach and exploit systems to assess security.",
    careers: ["Penetration Tester"],
  },
  {
    occupation: "Data Scientists",
    code: "15-2051.00",
    url: "https://www.onetonline.org/link/summary/15-2051.00",
    summary:
      "Develop techniques and analytical applications to transform raw data into meaningful information. Apply data mining, data modeling, natural language processing, and machine learning to analyze datasets.",
    careers: [
      "Data Scientist",
      "Data Analyst",
      "AI / Machine Learning Engineer",
      "AI/Machine Learning Engineer",
      "Machine Learning Engineer",
    ],
  },
  {
    occupation: "Database Administrators",
    code: "15-1242.00",
    url: "https://www.onetonline.org/link/summary/15-1242.00",
    summary:
      "Administer, test, and implement computer databases. Investigate database performance, capacity, scalability, and security issues.",
    careers: [
      "Database Administration",
      "Database Administrator",
      "Database Administrator (DBA)",
    ],
  },
  {
    occupation: "Network and Computer Systems Administrators",
    code: "15-1244.00",
    url: "https://www.onetonline.org/link/summary/15-1244.00",
    summary:
      "Install, configure, and maintain networks, operating systems, and physical or virtual servers. Monitor system resources and maintain network and server availability.",
    careers: [
      "Network Engineer",
      "Network Administrator",
    ],
  },
  {
    occupation: "Web Developers",
    code: "15-1254.00",
    url: "https://www.onetonline.org/link/summary/15-1254.00",
    summary:
      "Develop and implement websites, web applications, application databases, and interactive web interfaces. Evaluate code quality, compatibility, website performance, and scalability.",
    careers: ["Web Developer"],
  },
  {
    occupation: "Information Security Engineers",
    code: "15-1299.05",
    url: "https://www.onetonline.org/link/summary/15-1299.05",
    summary:
      "Develop and oversee information security procedures and policies. Implement security controls, identify vulnerabilities, and monitor or respond to security incidents.",
    careers: [
      "Cloud Engineer",
      "Information Security Engineer",
    ],
  },
];

function normalizeName(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[\u2010-\u2015]/g, "-")
    .replace(/\s+/g, " ");
}

function findOnetProfile(careerName) {
  const normalized = normalizeName(careerName);

  return ONET_PROFILES.find((profile) =>
    profile.careers.some(
      (name) => normalizeName(name) === normalized
    )
  );
}

/* =========================================================
   SIDEBAR MENU
========================================================= */

const MENU_ITEMS = [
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

/* =========================================================
   MAIN COMPONENT
========================================================= */

function CareerDetails() {
  const { careerId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [student, setStudent] = useState(null);
  const [profilePhoto, setProfilePhoto] = useState(null);

  const [career, setCareer] = useState(null);
  const [competencies, setCompetencies] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attemptId, setAttemptId] = useState(null);

  /* =======================================================
     LOAD STUDENT AND CAREER INFORMATION
  ======================================================= */

  useEffect(() => {
    const controller = new AbortController();

    async function loadDetails() {
      try {
        setLoading(true);
        setError("");

        const token = localStorage.getItem("access_token");
        const studentId = localStorage.getItem("student_id");

        if (!token) {
          navigate("/");
          return;
        }// =====================================================
// LOAD CURRENT STUDENT INFORMATION
// =====================================================

const studentResponse = await fetch(
  `${API_BASE_URL}/students/me`,
  {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    signal: controller.signal,
  }
);

if (studentResponse.status === 401) {
  localStorage.removeItem("access_token");
  localStorage.removeItem("student_id");
  navigate("/");
  return;
}

if (!studentResponse.ok) {
  throw new Error("Unable to load student information.");
}

// /students/me returns the current student object
const currentStudent = await studentResponse.json();

setStudent(currentStudent);

// Load saved profile photo
const currentStudentId = currentStudent.student_id;

const savedPhoto = localStorage.getItem(
  `cms_profile_photo_${currentStudentId}`
);

if (savedPhoto) {
  setProfilePhoto(savedPhoto);
}

        const headers = {
          Authorization: `Bearer ${token}`,
        };

        const [
          careerResponse,
          careerCompetencyResponse,
          competencyResponse,
        ] = await Promise.all([
          fetch(`${API_BASE_URL}/careers/${careerId}`, {
            headers,
            signal: controller.signal,
          }),
          fetch(`${API_BASE_URL}/career-competencies/`, {
            headers,
            signal: controller.signal,
          }),
          fetch(`${API_BASE_URL}/competencies/`, {
            headers,
            signal: controller.signal,
          }),
        ]);

        if (careerResponse.status === 401) {
          localStorage.removeItem("access_token");
          localStorage.removeItem("student_id");
          navigate("/");
          return;
        }

        if (!careerResponse.ok) {
          throw new Error(
            careerResponse.status === 404
              ? "Career not found."
              : "Unable to load career details."
          );
        }

        if (
          !careerCompetencyResponse.ok ||
          !competencyResponse.ok
        ) {
          throw new Error(
            "Career loaded, but competency information could not be retrieved."
          );
        }

        const careerData = await careerResponse.json();
        const careerCompetencyData =
          await careerCompetencyResponse.json();
        const competencyData = await competencyResponse.json();

        if (
          !Array.isArray(careerCompetencyData) ||
          !Array.isArray(competencyData)
        ) {
          throw new Error(
            "The competency API returned an unexpected data format."
          );
        }

    const competencyMap = new globalThis.Map(
  competencyData.map((competency) => [
    competency.competency_id,
    competency,
  ])
);

        const requiredCompetencies = careerCompetencyData
          .filter(
            (item) =>
              Number(item.career_id) === Number(careerId)
          )
          .map((item) => ({
            ...item,
            competency: competencyMap.get(
              Number(item.competency_id)
            ),
          }))
          .filter((item) => item.competency);

        setCareer(careerData);
        setCompetencies(requiredCompetencies);

        // Optional: retrieve the latest assessment attempt.
        // Failure here does not prevent career details from loading.
        try {
          const resultResponse = await fetch(
            `${API_BASE_URL}/results/latest`,
            {
              headers,
              signal: controller.signal,
            }
          );

          if (resultResponse.ok) {
            const resultData = await resultResponse.json();

            if (resultData.attempt_id) {
              setAttemptId(resultData.attempt_id);
            }
          }
        } catch (resultError) {
          if (resultError.name === "AbortError") {
            throw resultError;
          }
          console.warn(
            "Latest assessment attempt is unavailable.",
            resultError
          );
        }
      } catch (err) {
        if (err.name !== "AbortError") {
          console.error("Career details error:", err);
          setError(err.message || "Unable to load career details.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    if (!careerId) {
      setError("No career ID was provided.");
      setLoading(false);
    } else {
      loadDetails();
    }

    return () => controller.abort();
  }, [careerId, navigate]);

  const onetProfile = useMemo(
    () => findOnetProfile(career?.career_name),
    [career?.career_name]
  );

  /* =======================================================
     NAVIGATION
  ======================================================= */

  const handleMenuClick = (item) => {
    if (item.path) {
      navigate(item.path);
      setSidebarOpen(false);
      return;
    }

    if (item.label === "Skill Gap Analysis" && attemptId) {
      navigate(`/skill-gap-analysis/${attemptId}`);
      setSidebarOpen(false);
      return;
    }

    alert(
      `${item.label} is not available from this page yet.`
    );
  };

  const logout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("student_id");
    navigate("/");
  };

  /* =======================================================
     LOADING AND ERROR STATES
  ======================================================= */

  if (loading) {
    return (
      <div className="dashboard-page career-details-shell">
        <div className="dashboard-background">
          <div className="dashboard-glow dashboard-glow-one" />
          <div className="dashboard-glow dashboard-glow-two" />
          <div className="dashboard-shape dashboard-shape-one" />
          <div className="dashboard-shape dashboard-shape-two" />
          <div className="dashboard-shape dashboard-shape-three" />
        </div>

        <div className="career-details-state">
          <LoaderCircle
            className="career-details-spinner"
            size={36}
          />
          <h2>Loading career details</h2>
          <p>
            Retrieving career and competency information...
          </p>
        </div>
      </div>
    );
  }

  if (error || !career) {
    return (
      <div className="dashboard-page career-details-shell">
        <div className="dashboard-background">
          <div className="dashboard-glow dashboard-glow-one" />
          <div className="dashboard-glow dashboard-glow-two" />
          <div className="dashboard-shape dashboard-shape-one" />
          <div className="dashboard-shape dashboard-shape-two" />
        </div>

        <div className="career-details-state">
          <AlertCircle size={38} />
          <h2>Unable to load career</h2>
          <p>{error || "The requested career was not found."}</p>

          <button
            type="button"
            className="career-details-primary"
            onClick={() => navigate("/recommendation")}
          >
            Back to Recommendations
          </button>
        </div>
      </div>
    );
  }

  /* =======================================================
     PAGE
  ======================================================= */

  return (
    <div className="dashboard-page career-details-shell">
      {/* CMS background */}
      <div className="dashboard-background">
        <div className="dashboard-glow dashboard-glow-one" />
        <div className="dashboard-glow dashboard-glow-two" />
        <div className="dashboard-shape dashboard-shape-one" />
        <div className="dashboard-shape dashboard-shape-two" />
        <div className="dashboard-shape dashboard-shape-three" />
      </div>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="dashboard-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* CMS sidebar */}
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
            aria-label="Close navigation"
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

          {MENU_ITEMS.map((item) => {
            const Icon = item.icon;

            const active =
              item.path === location.pathname ||
              (item.label === "Skill Gap Analysis" &&
                location.pathname.startsWith(
                  "/skill-gap-analysis"
                ));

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

                <span className="menu-label">{item.label}</span>

                {active && <span className="menu-active-dot" />}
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

      {/* CMS main area */}
      <main className="dashboard-main">
        <header className="dashboard-topbar">
          <button
            type="button"
            className="mobile-menu-button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open navigation"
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

        {/* Career Details content */}
        <div className="career-details-page">
          <div className="career-details-background">
            <span />
            <span />
          </div>

          <div className="career-details-container">
            <button
              type="button"
              className="career-details-back"
              onClick={() => navigate(-1)}
            >
              <ArrowLeft size={18} />
              Back
            </button>

            {/* Career overview */}
            <section className="career-details-hero">
              <div className="career-details-hero-icon">
                <BriefcaseBusiness size={28} />
              </div>

              <span className="career-details-eyebrow">
                CAREER EXPLORER
              </span>

              <h1>{career.career_name}</h1>

              {career.career_type && (
                <span className="career-details-type">
                  {career.career_type}
                </span>
              )}

              <p className="career-details-description">
                {career.description ||
                  "A description has not been provided for this career in the CMS database."}
              </p>
            </section>

            {/* O*NET profile */}
            <section className="career-details-section">
              <div className="career-details-section-heading">
                <div className="career-details-section-icon">
                  <BookOpen size={22} />
                </div>

                <div>
                  <h2>About This Occupation</h2>
                  <p>
                    Occupational information matched from your
                    O*NET reference PDF.
                  </p>
                </div>
              </div>

              {onetProfile ? (
                <article className="career-details-onet-card">
                  <div className="career-details-onet-meta">
                    <span className="career-details-onet-label">
                      O*NET OCCUPATION
                    </span>

                    <span className="career-details-code">
                      SOC {onetProfile.code}
                    </span>
                  </div>

                  <h3>{onetProfile.occupation}</h3>

                  <p>{onetProfile.summary}</p>

                  <a
                    className="career-details-source-link"
                    href={onetProfile.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    View official O*NET profile
                    <ExternalLink size={16} />
                  </a>

                  <p className="career-details-source-note">
                    This occupation profile may cover several related
                    CMS job titles. Refer to the official O*NET record
                    for its complete occupational information.
                  </p>
                </article>
              ) : (
                <div className="career-details-empty">
                  An O*NET occupation has not yet been mapped to this
                  career. The page will not display an unrelated
                  occupational profile.
                </div>
              )}
            </section>

            {/* Required competencies */}
            <section className="career-details-section">
              <div className="career-details-section-heading">
                <div className="career-details-section-icon">
                  <Database size={22} />
                </div>

                <div>
                  <h2>Required Competencies</h2>
                  <p>
                    Competencies and requirement values linked to this
                    career in your CMS database.
                  </p>
                </div>
              </div>

              {competencies.length === 0 ? (
                <div className="career-details-empty">
                  No competency requirements are currently linked to
                  this career in the CMS database.
                </div>
              ) : (
                <div className="career-details-competency-grid">
                  {competencies.map((item) => (
                    <article
                      className="career-details-competency-card"
                      key={item.career_competency_id}
                    >
                      <div className="career-details-competency-title">
                        <CheckCircle2 size={19} />
                        <h3>{item.competency.competency_name}</h3>
                      </div>

                      {item.competency.category && (
                        <span className="career-details-category">
                          {item.competency.category}
                        </span>
                      )}

                      <p>
                        {item.competency.description ||
                          "No competency description is available."}
                      </p>

                      <div className="career-details-requirement">
                        <span>Required level</span>
                        <strong>
                          {item.required_level || "Not specified"}
                        </strong>
                      </div>

                      <div className="career-details-requirement">
                        <span>Required weight</span>
                        <strong>
                          {item.required_weight !== null &&
                          item.required_weight !== undefined &&
                          item.required_weight !== ""
                            ? item.required_weight
                            : "Not specified"}
                        </strong>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            
            {attemptId && (
              <div className="career-details-next-step">
                <div>
                  <span className="career-details-eyebrow">
                    YOUR NEXT STEP
                  </span>
                  <h3>Explore your skill gaps</h3>
                  <p>
                    Review your assessment results against the
                    competency requirements.
                  </p>
                </div>

                <button
                  type="button"
                  className="career-details-primary"
                  onClick={() =>
                    navigate(
                      `/skill-gap-analysis/${attemptId}`
                    )
                  }
                >
                  View Skill Gap Analysis
                  <span>→</span>
                </button>
              </div>
            )}

          </div>
        </div>
      </main>
    </div>
  );
}

export default CareerDetails;
