import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";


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
  ArrowRight,
  CalendarDays,
  Award,
  TrendingUp,
  AlertCircle,
  Camera,
  
 
} from "lucide-react";

import assessmentOwl from "../assets/assessment-owl.png";
import "./Dashboard.css";


function Dashboard() {

  const navigate = useNavigate();
  const location = useLocation();

  // =========================================================
  // STATE
  // =========================================================

  const [student, setStudent] = useState(null);

  const [loading, setLoading] = useState(true);

  const [sidebarOpen, setSidebarOpen] = useState(false);


  const [profilePhoto, setProfilePhoto] = useState(null);
const [notifications, setNotifications] = useState([]);
const [showNotifications, setShowNotifications] = useState(false);
 const [assessmentHistory, setAssessmentHistory] = useState([]); 
const [selectedAnalyticsAttempt, setSelectedAnalyticsAttempt] = useState(null);

  const [dashboardData, setDashboardData] = useState({
    assessmentScore: null,
    orientation: null,
    recommendedCareer: null,
    weakSkill: null,
    completion: 0,
    lastAssessment: null,
    hasAssessment: false
  });


  // =========================================================
  // LOAD STUDENT
  // =========================================================

  useEffect(() => {

    const loadStudent = async () => {

      try {

        const studentId =
          localStorage.getItem("student_id");

        const token =
          localStorage.getItem("access_token");


        if (!studentId || !token) {

          navigate("/");

          return;

        }


       const response = await fetch(
  "https://career-mentor-system.onrender.com/students/me",
  {
    headers: {
      Authorization: `Bearer ${token}`
    }
  }
);

if (!response.ok) {
  const errorData = await response.json();

  throw new Error(
    errorData.detail || "Unable to load student information."
  );
}

const currentStudent = await response.json();

setStudent(currentStudent);


// =====================================================
// LOAD COMPLETED ASSESSMENT HISTORY
// =====================================================

const historyResponse = await fetch(
  `https://career-mentor-system.onrender.com/assessment-attempts/student/${currentStudent.student_id}/completed`,
  {
    headers: {
      Authorization: `Bearer ${token}`
    }
  }
);

if (historyResponse.ok) {
  const attempts = await historyResponse.json();

  const historyWithScores = await Promise.all(
    attempts.map(async (attempt) => {
      let score = null;

      try {
        const resultResponse = await fetch(
          `https://career-mentor-system.onrender.com/results/${attempt.attempt_id}`,
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        if (resultResponse.ok) {
          const result = await resultResponse.json();

          const totalScore =
            Number(result.technical_score || 0) +
            Number(result.management_score || 0);

          score = Math.round((totalScore / 60) * 100);
        }
      } catch (error) {
        console.error("Unable to load attempt result:", error);
      }

      return {
        ...attempt,
        score
      };
    })
  );

  setAssessmentHistory(historyWithScores);
}

// =====================================================
// LOAD PROFILE COMPLETION
// =====================================================

// Load profile completion
const completionResponse = await fetch(
  "https://career-mentor-system.onrender.com/students/profile-completion",
  {
    headers: {
      Authorization: `Bearer ${token}`
    }
  }
);

if (completionResponse.ok) {
  const completionData = await completionResponse.json();

  console.log("Profile Completion:", completionData);

  setDashboardData((previous) => ({
    ...previous,
    completion: completionData.completion
  }));
}

        // Load locally saved profile photo
        const savedPhoto =
          localStorage.getItem(
            `cms_profile_photo_${studentId}`
          );


        if (savedPhoto) {

          setProfilePhoto(savedPhoto);

        }


      
        // =========================================================
        // LOAD LATEST ASSESSMENT RESULT
        // =========================================================

        try {

          const resultResponse = await fetch(
            "https://career-mentor-system.onrender.com/results/latest",
            {
              headers: {
                Authorization: `Bearer ${token}`
              }
            }
          );

          if (resultResponse.ok) {

            const result = await resultResponse.json();

            // Find the weakest competency
            const weakestCompetency =
              result.competencies?.length > 0
                ? [...result.competencies].sort(
                    (a, b) => Number(a.score) - Number(b.score)
                  )[0]
                : null;

            // Get the highest-ranked career
            const recommendedCareer =
              result.careers?.find(
                (career) => career.recommendation_rank === 1
              ) || result.careers?.[0];

            // Format assessment date
            const assessmentDate =
              result.attempt_date
                ? new Date(result.attempt_date).toLocaleDateString(
                    "en-MY",
                    {
                      day: "numeric",
                      month: "long",
                      year: "numeric"
                    }
                  )
                : null;

    const totalAssessmentScore =
  Number(result.technical_score || 0) +
  Number(result.management_score || 0);

const overallAssessmentScore =
  Math.round((totalAssessmentScore / 60) * 100);

setDashboardData((previous) => ({
  ...previous,

  assessmentScore: overallAssessmentScore,

  orientation: result.orientation || null,

  recommendedCareer:
    recommendedCareer?.career_name || null,

  weakSkill:
    weakestCompetency?.competency_name || null,

  lastAssessment: assessmentDate,

  hasAssessment: true
}));
          } else if (resultResponse.status === 404) {

            // Student has not completed an assessment
             setDashboardData((previous) => ({
    ...previous,

    assessmentScore: null,
    orientation: null,
    recommendedCareer: null,
    weakSkill: null,
    lastAssessment: null,
    hasAssessment: false
  }));
          } else {

            const errorData = await resultResponse.json();

            console.error(
              "Assessment result error:",
              errorData
            );

          }

        } catch (resultError) {

          console.error(
            "Unable to load assessment result:",
            resultError
          );

        }


      } catch (error) {

        console.error(
          "Dashboard error:",
          error
        );

      } finally {

        setLoading(false);

      }

    };


    loadStudent();

  }, [navigate]);


// =========================================================
// LOAD NOTIFICATIONS
// =========================================================

useEffect(() => {

  const loadNotifications = async () => {

    try {

      const token =
        localStorage.getItem("access_token");

      if (!token) {
        return;
      }

      const response = await fetch(
        "https://career-mentor-system.onrender.com/notifications",
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (!response.ok) {
        throw new Error(
          "Unable to load notifications."
        );
      }

      const data =
        await response.json();

      setNotifications(data);

    } catch (error) {

      console.error(
        "Notification error:",
        error
      );

    }

  };

  loadNotifications();

}, []);

// =========================================================
// UNREAD NOTIFICATION COUNT
// =========================================================

const unreadCount =
  notifications.filter(
    (notification) =>
      !notification.is_read
  ).length;
  
  // =========================================================
  // PROFILE PHOTO
  // =========================================================

  const handlePhotoUpload = (event) => {

    const file =
      event.target.files?.[0];

    if (!file) {
      return;
    }


    // Only allow image files
    if (!file.type.startsWith("image/")) {

      alert(
        "Please select an image file."
      );

      return;

    }


    // Limit to 5 MB
    if (file.size > 5 * 1024 * 1024) {

      alert(
        "Please select an image smaller than 5 MB."
      );

      return;

    }


    const reader =
      new FileReader();


    reader.onload = () => {

      const image =
        reader.result;

      setProfilePhoto(image);


      const studentId =
        localStorage.getItem("student_id");


      if (studentId) {

        localStorage.setItem(
          `cms_profile_photo_${studentId}`,
          image
        );

      }

    };


    reader.readAsDataURL(file);

  };


  // =========================================================
  // LOGOUT
  // =========================================================

  const handleLogout = () => {

    localStorage.removeItem(
      "access_token"
    );

    localStorage.removeItem(
      "student_id"
    );

    navigate("/");

  };


  // =========================================================
  // MENU
  // =========================================================

  const menuItems = [

    {
      label: "Dashboard",
      icon: LayoutDashboard,
      path: "/dashboard"
    },

    {
      label: "Career Profile",
      icon: UserRound,
      path: "/career-profile"
    },

    {
      label: "Assessment",
      icon: ClipboardCheck,
      path: "/assessment"
    },

    {
      label: "Recommendation",
      icon: Target,
      path: "/recommendation"
    },

    {
      label: "Skill Gap Analysis",
      icon: ChartNoAxesCombined,
      path: "/skill-gap-analysis"
    },

  ];


  // =========================================================
  // MENU CLICK
  // =========================================================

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


  // =========================================================
  // LOADING
  // =========================================================

  if (loading) {

    return (

      <div className="dashboard-loading">

        <div className="dashboard-loader"></div>

        <p>
          Loading your dashboard...
        </p>

      </div>

    );

  }


  // =========================================================
  // STUDENT INFORMATION
  // =========================================================

  const studentName =
    student?.full_name || "Student";


  const programme =
    student?.programme || "Student";


  const year =
    student?.year_of_study
      ? `Year ${student.year_of_study}`
      : "";
// ASSESSMENT ANALYTICS DATA

const analyticsData = [...assessmentHistory]
  .filter((attempt) => attempt.score !== null)
  .sort(
    (a, b) =>
      new Date(a.attempt_date) - new Date(b.attempt_date)
  );

const averageScore =
  analyticsData.length > 0
    ? Math.round(
        analyticsData.reduce(
          (total, attempt) => total + attempt.score,
          0
        ) / analyticsData.length
      )
    : 0;

const highestScore =
  analyticsData.length > 0
    ? Math.max(...analyticsData.map((a) => a.score))
    : 0;

const latestScore =
  analyticsData.length > 0
    ? analyticsData[analyticsData.length - 1].score
    : 0;

const firstScore =
  analyticsData.length > 0
    ? analyticsData[0].score
    : 0;

const scoreImprovement = latestScore - firstScore;

const selectedAttempt =
  analyticsData.find(
    (attempt) =>
      attempt.attempt_id === selectedAnalyticsAttempt
  ) || analyticsData[analyticsData.length - 1];

const chartWidth = 500;
const chartHeight = 150;
const chartPadding = 25;

const chartPoints = analyticsData.map((attempt, index) => ({
  ...attempt,
  x:
    analyticsData.length === 1
      ? chartWidth / 2
      : chartPadding +
        (index / (analyticsData.length - 1)) *
          (chartWidth - chartPadding * 2),
  y:
    chartHeight -
    chartPadding -
    (attempt.score / 100) *
      (chartHeight - chartPadding * 2)
}));

const chartLine = chartPoints
  .map((point) => `${point.x},${point.y}`)
  .join(" ");

  // =========================================================
  // RENDER
  // =========================================================

  return (

    <div className="dashboard-page">


      {/* =====================================================
          BACKGROUND
      ===================================================== */}

      <div className="dashboard-background">

        <div className="dashboard-glow dashboard-glow-one"></div>

        <div className="dashboard-glow dashboard-glow-two"></div>

        <div className="dashboard-shape dashboard-shape-one"></div>

        <div className="dashboard-shape dashboard-shape-two"></div>

        <div className="dashboard-shape dashboard-shape-three"></div>
     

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


        {/* LOGO */}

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


        {/* SYSTEM NAME */}

        <div className="sidebar-system-name">

          <span>
            CAREER MENTOR SYSTEM
          </span>

          <small>
            Student Portal
          </small>

        </div>


        {/* MAIN MENU */}

        <nav className="dashboard-menu">

          <div className="menu-title">
            MAIN MENU
          </div>


          {menuItems.map((item) => {

            const Icon = item.icon;

            const active =
              item.path === location.pathname;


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

                  <span className="menu-active-dot"></span>

                )}

              </button>

            );

          })}

        </nav>


        {/* SIDEBAR BOTTOM */}

        <div className="sidebar-bottom">

          <div className="sidebar-divider"></div>


          <button
  className="dashboard-menu-item"
  onClick={() => navigate("/settings")}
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
            onClick={handleLogout}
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


      {/* =====================================================
          MAIN
      ===================================================== */}

      <main className="dashboard-main">


        {/* ===================================================
            TOP BAR
        =================================================== */}

       <header className="dashboard-topbar">

  <button
    className="mobile-menu-button"
    onClick={() => setSidebarOpen(true)}
  >
    <Menu size={24} />
  </button>


  {/* Decorative header pattern */}

  <div className="topbar-pattern">

    <span></span>
    <span></span>
    <span></span>
    <span></span>
    <span></span>

  </div>


  <div className="topbar-spacer"></div>

{/* ===================================================
    NOTIFICATION
=================================================== */}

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


  {/* =================================================
      NOTIFICATION DROPDOWN
  ================================================= */}

  {showNotifications && (

    <div className="dashboard-notification-dropdown">

      <div className="dashboard-notification-header">

        <div>

          <h3>
            Notifications
          </h3>

          <span>
            {unreadCount} unread
          </span>

        </div>

      </div>


      <div className="dashboard-notification-list">

        {notifications.length === 0 ? (

          <div className="dashboard-notification-empty">

            <Bell size={30} />

            <p>
              No notifications
            </p>

          </div>

        ) : (

          notifications.map(
            (notification) => (

              <button
                key={
                  notification.notification_id
                }

                type="button"

                className={
                  `dashboard-notification-item ${
                    !notification.is_read
                      ? "unread"
                      : ""
                  }`
                }

         
              >

                <div className="dashboard-notification-icon">

                  <Bell size={18} />

                </div>


                <div className="dashboard-notification-content">

                  <strong>
                    {notification.title}
                  </strong>

                  <p>
                    {notification.message}
                  </p>

                  <small>
                    {notification.created_at
                      ? new Date(
                          notification.created_at
                        ).toLocaleString()
                      : ""}
                  </small>

                </div>


                {!notification.is_read && (

                  <span className="dashboard-unread-dot"></span>

                )}

              </button>

            )
          )

        )}

      </div>

    </div>

  )}

</div>

  {/* PROFILE — DIRECT PAGE */}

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

      <strong>
        {studentName}
      </strong>

      <span>
        {programme} {year && `• ${year}`}
      </span>

    </div>

  </button>

</header>
      

        {/* ===================================================
            CONTENT
        =================================================== */}

        <div className="dashboard-content">


          {/* =================================================
              WELCOME
          ================================================= */}

          <section className="dashboard-welcome">
            
  {/* =========================================
      DECORATIVE OWL
  ========================================= */}

  <div
    className="dashboard-welcome-owl"
    aria-hidden="true"
  >

    <div className="dashboard-welcome-owl-blob" />

    <svg
      className="dashboard-welcome-owl-path"
      viewBox="0 0 320 180"
    >
      <path
        d="M15 135
           C35 65, 105 45, 150 95
           C175 122, 205 145, 245 115
           C270 97, 285 70, 305 45"
      />
    </svg>

    <img
      src={assessmentOwl}
      alt=""
    />

  </div>

  <div></div>

            <div>

              <div className="welcome-small">
                STUDENT DASHBOARD
              </div>


              <h1>

                Welcome back,{" "}

                <span>
                  {studentName}
                </span>

                <span className="welcome-wave">
                  👋
                </span>

              </h1>


              <p>
                Let's continue your career journey
                and discover the path that's right for you.
              </p>

            </div>


            {/* =================================================
                PROFILE CARD
            ================================================= */}

            <div className="welcome-profile">

              <div className="welcome-avatar-wrapper">


                {profilePhoto ? (

                  <img
                    src={profilePhoto}
                    alt="Student profile"
                    className="welcome-avatar-photo"
                  />

                ) : (

                  <div className="welcome-avatar">

                    <UserCircle size={54} />

                  </div>

                )}


                {/* CAMERA BUTTON */}

                <label
                  className="camera-button"
                  title="Update profile photo"
                >

                  <Camera size={14} />

                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                  />

                </label>

              </div>


              <div className="welcome-profile-info">

                <strong>
                  {studentName}
                </strong>

                <span>
                  {programme}
                </span>

                <span>
                  {year}
                </span>

              

              </div>

            </div>

          </section>


          {/* =================================================
              STAT CARDS
          ================================================= */}

          <section className="dashboard-stat-grid">


            {/* ASSESSMENT */}

            <div className="dashboard-stat-card">

              <div className="stat-card-top">

                <div className="stat-icon assessment-icon">

                  <Award size={22} />

                </div>

                <span className="stat-status">

                  {dashboardData.hasAssessment
                    ? "Completed"
                    : "Pending"}

                </span>

              </div>


              <div className="stat-title">
                Assessment Score
              </div>


              <div className="stat-value">

                {dashboardData.assessmentScore !== null
                  ? `${dashboardData.assessmentScore}%`
                  : "—"}

              </div>


              <div className="stat-description">

                {dashboardData.hasAssessment
                  ? "Latest assessment result"
                  : "Complete your assessment"}

              </div>

            </div>


            {/* ORIENTATION */}

            <div className="dashboard-stat-card">

              <div className="stat-card-top">

                <div className="stat-icon orientation-icon">

                  <TrendingUp size={22} />

                </div>


                <span className="stat-status">
                  Career Focus
                </span>

              </div>


              <div className="stat-title">
                Career Orientation
              </div>


              <div className="stat-value stat-text">

                {dashboardData.orientation || "—"}

              </div>


              <div className="stat-description">
                Technical or Management
              </div>

            </div>


            {/* RECOMMENDED CAREER */}

            <div className="dashboard-stat-card">

              <div className="stat-card-top">

                <div className="stat-icon recommendation-icon">

                  <Target size={22} />

                </div>


                <span className="stat-status">
                  DSS
                </span>

              </div>


              <div className="stat-title">
                Recommended Career
              </div>


              <div className="stat-value stat-career">

                {dashboardData.recommendedCareer || "—"}

              </div>


              <div className="stat-description">
                Based on your assessment
              </div>

            </div>


            {/* WEAK SKILL */}

            <div className="dashboard-stat-card">

              <div className="stat-card-top">

                <div className="stat-icon skill-icon">

                  <AlertCircle size={22} />

                </div>


                <span className="stat-status">
                  Skill Gap
                </span>

              </div>


              <div className="stat-title">
                Weak Skill Area
              </div>


              <div className="stat-value stat-text">

                {dashboardData.weakSkill || "—"}

              </div>


              <div className="stat-description">
                Identified after assessment
              </div>

            </div>

          </section>

{/* =================================================
    MIDDLE
================================================= */}

<section className="dashboard-middle-grid">

  {/* PROGRESS */}

  <div className="dashboard-panel progress-panel">

    <div className="panel-heading">
      <div>
        <h2>Progress Overview</h2>
        <p>Track your career development journey</p>
      </div>

      <div className="panel-heading-icon">
        <TrendingUp size={20} />
      </div>
    </div>

    <div className="progress-content">

      {/* PROFILE */}

      <div className="progress-row">
        <div className="progress-label">
          <span>Profile Completion</span>
          <strong>{dashboardData.completion}%</strong>
        </div>

        <div className="progress-track">
          <div
            className="progress-fill"
            style={{
              width: `${dashboardData.completion}%`
            }}
          />
        </div>
      </div>

      {/* ASSESSMENT */}

      <div className="progress-row">
        <div className="progress-label">
          <span>Career Assessment</span>
          <strong>
            {dashboardData.hasAssessment ? "100%" : "0%"}
          </strong>
        </div>

        <div className="progress-track">
          <div
            className="progress-fill"
            style={{
              width: dashboardData.hasAssessment ? "100%" : "0%"
            }}
          />
        </div>
      </div>

      {/* CAREER MATCHING */}

      <div className="progress-row">
        <div className="progress-label">
          <span>Career Matching</span>
          <strong>
            {dashboardData.recommendedCareer ? "100%" : "0%"}
          </strong>
        </div>

        <div className="progress-track">
          <div
            className="progress-fill"
            style={{
              width: dashboardData.recommendedCareer ? "100%" : "0%"
            }}
          />
        </div>
      </div>

    </div>
  </div>

  {/* =================================================
    CAREER JOURNEY - STEAM TRAIN
================================================= */}

<div className="career-journey-card">

  <div className="career-journey-heading">
    <div>
      <h2>Your Career Journey</h2>
      <p>Every milestone brings you closer to your dream career.</p>
    </div>
  </div>

  

{/* CAREER MILESTONES */}

{/*
  A milestone is completed only when the student's
  actual progress meets its condition.
*/}

{(() => {
  const profileCompleted =
    Number(dashboardData.completion || 0) >= 100;

  const assessmentCompleted =
    dashboardData.hasAssessment;

  const careerMatchCompleted =
    Boolean(dashboardData.recommendedCareer);

  const milestones = [
    {
      label: "Profile",
      icon: "♙",
      completed: profileCompleted
    },
    {
      label: "Assessment",
      icon: "▤",
      completed: assessmentCompleted
    },
    {
      label: "Career Match",
      icon: "◎",
      completed: careerMatchCompleted
    },
    {
      label: "Career Ready",
      icon: "⚑",
      completed: false
    }
  ];

  return (
    <div className="career-milestones">
      {milestones.map((milestone) => (
        <div
          key={milestone.label}
          className={
            `career-milestone ${
              milestone.completed ? "completed" : "upcoming"
            }`
          }
        >
          <span className="milestone-icon">
            {milestone.icon}
          </span>

          <span>{milestone.label}</span>

          {milestone.completed && (
            <span className="milestone-check">✓</span>
          )}
        </div>
      ))}
    </div>
  );
})()}

  {/* STEAM TRAIN SCENE */}

  <div className="career-train-scene">

    <div className="train-mountains"></div>
    <div className="train-sun"></div>

    <svg
      className="career-train-svg"
      viewBox="0 0 1000 260"
      preserveAspectRatio="xMidYMax meet"
      role="img"
      aria-label="Vintage green steam locomotive travelling along a railway"
    >

      {/* Distant scenery */}

      <path
        d="M0 165 L100 105 L190 155 L300 85 L420 160 L550 95 L680 155 L800 85 L1000 165 V260 H0Z"
        fill="#b6d3ca"
        opacity="0.7"
      />

      <path
        d="M0 190 L150 140 L270 190 L410 130 L550 190 L720 135 L850 185 L1000 140 V260 H0Z"
        fill="#8fb9a9"
        opacity="0.55"
      />

      {/* Trees */}

      <g fill="#356c59">
        {Array.from({ length: 12 }, (_, i) => (
          <g key={i} transform={`translate(${i * 88}, 0)`}>
            <path d="M25 205 L5 245 H45 Z" />
            <path d="M25 180 L8 220 H42 Z" />
            <rect x="22" y="240" width="6" height="15" />
          </g>
        ))}
      </g>

      {/* Railway */}

      <path
        d="M0 239 H1000"
        stroke="#4e5147"
        strokeWidth="9"
      />

      <path
        d="M0 250 H1000"
        stroke="#a28c6b"
        strokeWidth="5"
      />

      {Array.from({ length: 26 }, (_, i) => (
        <rect
          key={i}
          x={i * 42}
          y="234"
          width="8"
          height="23"
          rx="2"
          fill="#8d775d"
        />
      ))}

      {/* Moving steam */}

      <g className="train-smoke">
        <circle cx="650" cy="65" r="23" />
        <circle cx="675" cy="48" r="29" />
        <circle cx="704" cy="57" r="23" />
        <circle cx="730" cy="35" r="27" />
        <circle cx="758" cy="47" r="20" />
      </g>

      <g className="train-smoke train-smoke-second">
        <circle cx="660" cy="70" r="17" />
        <circle cx="690" cy="57" r="22" />
        <circle cx="720" cy="43" r="18" />
      </g>

      {/* Train body movement */}

      <g className="steam-train-moving">

        {/* Passenger coaches */}

        <g>
          <rect
            x="75" y="145" width="390" height="75"
            rx="12" fill="#174e45" stroke="#bd9250" strokeWidth="4"
          />

          <path
            d="M80 155 H460"
            stroke="#d4a65b"
            strokeWidth="5"
          />

          {Array.from({ length: 7 }, (_, i) => (
            <rect
              key={i}
              x={95 + i * 51}
              y="158"
              width="35"
              height="35"
              rx="5"
              fill="#b8d7d1"
              stroke="#d4a65b"
              strokeWidth="3"
            />
          ))}

          <rect x="75" y="207" width="390" height="8" fill="#c49b56"/>

          <rect x="475" y="145" width="12" height="75" fill="#c49b56"/>

          {/* Coach wheels */}

          {[120, 210, 320, 420].map((x) => (
            <g key={x} className="train-wheel">
              <circle cx={x} cy="222" r="15" fill="#303c37" stroke="#b99154" strokeWidth="4"/>
              <circle cx={x} cy="222" r="4" fill="#e3c17f"/>
            </g>
          ))}
        </g>

        {/* Locomotive boiler */}

        <rect
          x="465" y="125" width="285" height="82"
          rx="34" fill="#075c4d" stroke="#c69a51" strokeWidth="5"
        />

        <path
          d="M480 143 H720"
          stroke="#d6ad69"
          strokeWidth="5"
        />

        <path
          d="M490 157 H710"
          stroke="#8db4a3"
          strokeWidth="3"
          opacity="0.6"
        />

        {/* Boiler front */}

        <circle
          cx="742" cy="165" r="40"
          fill="#164d42" stroke="#d2a45d" strokeWidth="6"
        />

        <circle
          cx="742" cy="165" r="27"
          fill="#e1b96f"
        />

        <circle
          cx="742" cy="165" r="18"
          fill="#fff0b5"
        />

        {/* Chimney */}

        <rect x="625" y="85" width="32" height="55" fill="#243d37" stroke="#b88a4d" strokeWidth="4"/>
        <rect x="618" y="81" width="46" height="10" rx="3" fill="#b88a4d"/>

        {/* Driver cabin */}

        <rect
          x="500" y="85" width="105" height="67"
          rx="8" fill="#075c4d" stroke="#c69a51" strokeWidth="5"
        />

        <rect x="516" y="99" width="30" height="28" rx="4" fill="#b8d7d1"/>
        <rect x="555" y="99" width="30" height="28" rx="4" fill="#b8d7d1"/>

        {/* Front cowcatcher */}

        <path
          d="M750 193 L810 220 L750 220 Z"
          fill="#b64c35"
          stroke="#d3a15a"
          strokeWidth="4"
        />

        {/* Connecting rods */}

        <path
          d="M510 220 L650 220 L720 220"
          stroke="#d6b06c"
          strokeWidth="5"
          fill="none"
        />

        {/* Engine wheels */}

        {[520, 600, 690].map((x) => (
          <g key={x} className="train-wheel">
            <circle
              cx={x} cy="215" r="27"
              fill="#263b35"
              stroke="#d0a45c"
              strokeWidth="6"
            />
            <circle
              cx={x} cy="215" r="17"
              fill="none"
              stroke="#d0a45c"
              strokeWidth="3"
            />
            <circle
              cx={x} cy="215" r="5"
              fill="#e5c17b"
            />
          </g>
        ))}

        {/* Headlight */}

        <circle cx="785" cy="150" r="10" fill="#ffe6a2" stroke="#d3a15a" strokeWidth="4"/>

      </g>

    </svg>

  </div>

</div>


{/* ASSESSMENT ANALYTICS */}

<div className="dashboard-panel assessment-panel analytics-panel">

  <div className="panel-heading">
    <div>
      <h2>Assessment Analytics</h2>
      <p>Track your career assessment performance</p>
    </div>

    <div className="panel-heading-icon">
      <TrendingUp size={20} />
    </div>
  </div>



  
  {/* ANALYTICS SUMMARY */}

  <div className="analytics-summary">

    <div className="analytics-summary-item">
      <span>Total Attempts</span>
      <strong>{assessmentHistory.length}</strong>
    </div>

    <div className="analytics-summary-item">
      <span>Average Score</span>
      <strong>{analyticsData.length ? `${averageScore}%` : "—"}</strong>
    </div>

    <div className="analytics-summary-item">
      <span>Highest Score</span>
      <strong>{analyticsData.length ? `${highestScore}%` : "—"}</strong>
    </div>

  </div>

  {/* SCORE TREND */}

  <div className="analytics-chart-section">

    <div className="analytics-chart-heading">
      <div>
        <h3>Performance Trend</h3>
        <span>Your assessment score progression</span>
      </div>

      {analyticsData.length > 0 && (
        <span className="analytics-trend-badge">
          {scoreImprovement > 0
            ? `+${scoreImprovement}%`
            : `${scoreImprovement}%`}
        </span>
      )}
    </div>

    {analyticsData.length > 0 ? (

      <>
        <div className="analytics-chart">

          <svg
            viewBox={`0 0 ${chartWidth} ${chartHeight}`}
            preserveAspectRatio="none"
          >

            <defs>
              <linearGradient
                id="analyticsGradient"
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop
                  offset="0%"
                  stopColor="#6558C8"
                  stopOpacity="0.25"
                />

                <stop
                  offset="100%"
                  stopColor="#6558C8"
                  stopOpacity="0"
                />
              </linearGradient>
            </defs>

            {[0, 25, 50, 75, 100].map((value) => {
              const y =
                chartHeight -
                chartPadding -
                (value / 100) *
                  (chartHeight - chartPadding * 2);

              return (
                <g key={value}>
                  <line
                    x1={chartPadding}
                    y1={y}
                    x2={chartWidth - chartPadding}
                    y2={y}
                    stroke="#E8E5FA"
                    strokeDasharray="4 5"
                  />

                  <text
                    x="0"
                    y={y + 4}
                    fontSize="11"
                    fill="#8ba4a1"
                  >
                    {value}
                  </text>
                </g>
              );
            })}

            {chartPoints.length > 1 && (
              <polygon
                points={`${chartPoints[0].x},${chartHeight - chartPadding} ${chartLine} ${chartPoints[chartPoints.length - 1].x},${chartHeight - chartPadding}`}
                fill="url(#analyticsGradient)"
              />
            )}

            {chartPoints.length > 1 && (
              <polyline
                points={chartLine}
                fill="none"
                stroke="#6558C8"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {chartPoints.map((point) => (
              <g
                key={point.attempt_id}
                onClick={() =>
                  setSelectedAnalyticsAttempt(point.attempt_id)
                }
                style={{ cursor: "pointer" }}
              >
                <circle
                  cx={point.x}
                  cy={point.y}
                  r="11"
                  fill="transparent"
                />

                <circle
                  cx={point.x}
                  cy={point.y}
                  r={
                    selectedAttempt?.attempt_id === point.attempt_id
                      ? 7
                      : 5
                  }
                  fill="#ffffff"
                  stroke="#0d9488"
                  strokeWidth="3"
                />
              </g>
            ))}

          </svg>

        </div>

        <div className="analytics-chart-labels">
          <span>First Attempt</span>
          <span>Latest Attempt</span>
        </div>

        {/* SELECTED ATTEMPT DETAILS */}

        <div className="analytics-selected-result">

          <div>
            <span>Selected Assessment</span>

            <strong>
              Attempt {analyticsData.findIndex(
                (a) => a.attempt_id === selectedAttempt?.attempt_id
              ) + 1}
            </strong>
          </div>

          <div className="analytics-selected-score">
            <strong>{selectedAttempt?.score}%</strong>
            <span>Score</span>
          </div>

        </div>

      </>

    ) : (

      <div className="analytics-empty">
        <ChartNoAxesCombined size={30} />
        <strong>No performance data yet</strong>
        <span>Complete an assessment to view your score trend.</span>
      </div>

    )}

  </div>

</div>
</section>



          {/* =================================================
              NEXT STEP
          ================================================= */}

          <section className="next-step-card">


            <div className="next-step-icon">

              <Target size={27} />

            </div>


            <div className="next-step-content">

              <span className="next-step-label">
                NEXT STEP
              </span>


              <h2>

                {dashboardData.hasAssessment
                  ? "Explore your career recommendations"
                  : "Discover your career direction"}

              </h2>


              <p>

                {dashboardData.hasAssessment

                  ? "Review your assessment results and explore careers matched to your competency profile."

                  : "Complete your career assessment to identify your technical or management orientation and receive career recommendations."

                }

              </p>

            </div>


            <button
              className="primary-action"
              onClick={() =>
                navigate("/assessment")
              }
            >

              {dashboardData.hasAssessment
                ? "View Assessment"
                : "Start Assessment"}

              <ArrowRight size={19} />

            </button>

          </section>


        </div>

      </main>

    </div>

  );

}


export default Dashboard;