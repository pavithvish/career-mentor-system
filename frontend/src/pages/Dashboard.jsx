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
          "http://127.0.0.1:8000/students/",
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );


        if (!response.ok) {

          throw new Error(
            "Unable to load student information."
          );

        }


        const students =
          await response.json();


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


        // Load locally saved profile photo
        const savedPhoto =
          localStorage.getItem(
            `cms_profile_photo_${studentId}`
          );


        if (savedPhoto) {

          setProfilePhoto(savedPhoto);

        }


        /*
         * Assessment/DSS data will be connected here.
         *
         * The dashboard currently shows an empty
         * assessment state until the student completes
         * the assessment.
         */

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
        "http://127.0.0.1:8000/notifications",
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
      path: null
    },

    {
      label: "Learning Roadmap",
      icon: Map,
      path: null
    }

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

                  <h2>
                    Progress Overview
                  </h2>

                  <p>
                    Track your career development journey
                  </p>

                </div>


                <div className="panel-heading-icon">

                  <TrendingUp size={20} />

                </div>

              </div>


              <div className="progress-content">


                {/* PROFILE */}

                <div className="progress-row">

                  <div className="progress-label">

                    <span>
                      Profile Completion
                    </span>

                    <strong>
                      {dashboardData.completion}%
                    </strong>

                  </div>


                  <div className="progress-track">

                    <div
                      className="progress-fill"
                      style={{
                        width:
                          `${dashboardData.completion}%`
                      }}
                    />

                  </div>

                </div>


                {/* ASSESSMENT */}

                <div className="progress-row">

                  <div className="progress-label">

                    <span>
                      Career Assessment
                    </span>

                    <strong>
                      {dashboardData.hasAssessment
                        ? "100%"
                        : "0%"}
                    </strong>

                  </div>


                  <div className="progress-track">

                    <div
                      className="progress-fill"
                      style={{
                        width:
                          dashboardData.hasAssessment
                            ? "100%"
                            : "0%"
                      }}
                    />

                  </div>

                </div>


                {/* CAREER MATCHING */}

                <div className="progress-row">

                  <div className="progress-label">

                    <span>
                      Career Matching
                    </span>

                    <strong>
                      {dashboardData.recommendedCareer
                        ? "100%"
                        : "0%"}
                    </strong>

                  </div>


                  <div className="progress-track">

                    <div
                      className="progress-fill"
                      style={{
                        width:
                          dashboardData.recommendedCareer
                            ? "100%"
                            : "0%"
                      }}
                    />

                  </div>

                </div>

              </div>

            </div>


            {/* LAST ASSESSMENT */}

            <div className="dashboard-panel assessment-panel">

              <div className="panel-heading">

                <div>

                  <h2>
                    Last Assessment
                  </h2>

                  <p>
                    Your latest career assessment
                  </p>

                </div>


                <div className="panel-heading-icon">

                  <CalendarDays size={20} />

                </div>

              </div>


              <div className="last-assessment-content">

                {dashboardData.lastAssessment ? (

                  <>

                    <div className="assessment-date">

                      <CalendarDays size={30} />

                      <div>

                        <strong>
                          {dashboardData.lastAssessment}
                        </strong>

                        <span>
                          Completed
                        </span>

                      </div>

                    </div>


                    <button
                      className="secondary-action"
                      onClick={() =>
                        navigate("/assessment")
                      }
                    >

                      View Assessment

                      <ArrowRight size={17} />

                    </button>

                  </>

                ) : (

                  <div className="empty-assessment">

                    <div className="empty-assessment-icon">

                      <ClipboardCheck size={27} />

                    </div>


                    <strong>
                      No assessment yet
                    </strong>


                    <span>
                      Complete your first assessment
                      to discover your career direction.
                    </span>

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


          {/* =================================================
              QUICK ACCESS
          ================================================= */}

          <section className="quick-access-section">


            <div className="quick-access-heading">

              <h2>
                Quick Access
              </h2>

              <span>
                Explore CMS →
              </span>

            </div>


            <div className="quick-access-grid">


              {/* ASSESSMENT */}

              <button
                className="quick-card"
                onClick={() =>
                  navigate("/assessment")
                }
              >

                <div className="quick-card-icon">

                  <ClipboardCheck size={22} />

                </div>


                <div>

                  <strong>
                    Career Assessment
                  </strong>

                  <span>
                    Start or continue assessment
                  </span>

                </div>


                <ArrowRight size={18} />

              </button>


              {/* RECOMMENDATION */}

<button
  className="quick-card"
  onClick={() => {
    if (attemptId) {
      navigate(`/recommendation/${attemptId}`);
    } else {
      alert("Please complete your assessment first.");
    }
  }}
>
  <div className="quick-card-icon">
    <Target size={22} />
  </div>

  <div>
    <strong>
      Career Recommendations
    </strong>

    <span>
      View your matched careers
    </span>
  </div>

  <ArrowRight size={18} />
</button>


              {/* SKILL GAP */}

              <button
                className="quick-card"
                onClick={() =>
                  alert(
                    "Skill Gap Analysis will be available soon."
                  )
                }
              >

                <div className="quick-card-icon">

                  <ChartNoAxesCombined size={22} />

                </div>


                <div>

                  <strong>
                    Skill Gap Analysis
                  </strong>

                  <span>
                    Identify areas to improve
                  </span>

                </div>


                <ArrowRight size={18} />

              </button>


            </div>

          </section>


        </div>

      </main>

    </div>

  );

}


export default Dashboard;