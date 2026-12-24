
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import { useNavigate } from "react-router-dom";

import StudentManagement from "./StudentManagement";
import AdminAssessmentManagement from "./AdminAssessmentManagement";
import AdminCompetencyManagement from "./AdminCompetencyManagement";
import AdminCareerManagement from "./AdminCareerManagement";
import AdminONetManagement from "./AdminONetManagement";
import AdminSystemLogs from "./AdminSystemLogs";
import AdminStudentMonitoring from "./AdminStudentMonitoring";
import AdminSettings from "./AdminSettings";
import AdminNotifications from "./AdminNotifications";

import {
  LayoutDashboard,
  Users,
  ClipboardCheck,
  BriefcaseBusiness,
  Settings,
  LogOut,
  Menu,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  X,
  Bell,
  ArrowUpRight,
  Activity,
  LoaderCircle,
  Database,
  Target,
  BookOpen,
  CheckCircle2,
  AlertCircle,
  Clock3,
  ListChecks,
  Server,
  RefreshCw,
  ShieldCheck,
  BrainCircuit,
} from "lucide-react";

import "./AdminDashboard.css";
import assessmentOwl from "../assets/assessment-owl.png";

const API_BASE_URL = "https://career-mentor-system.onrender.com";

const DASHBOARD_ENDPOINTS = {
  students: "/students/",
  questions: "/questions/",
  assessmentAttempts: "/assessment-attempts/",
  careerResults: "/career-results/",
  admin: "/admins/me",
  database: "/students/",
  onet: "/onet/occupation-profile?career_name=Software%20Engineer",
};

const DEFAULT_PREFERENCES = {
  default_view: "overview",
  records_per_page: "10",
};

const VALID_MODULES = [
  "overview",
  "students",
  "assessment",
  "competencies",
  "careers",
  "onet",
  "monitoring",
  "logs",
  "notifications",
];

const managementModules = [
  {
    id: "students",
    title: "Student Management",
    description:
      "View student profiles, monitor account status and manage student records.",
    icon: Users,
    color: "blue",
    category: "STUDENT ADMINISTRATION",
  },
  {
    id: "assessment",
    title: "Assessment Management",
    description:
      "Create assessment questions and manage their answer options.",
    icon: ClipboardCheck,
    color: "purple",
    category: "ASSESSMENT CONTENT",
  },
  {
    id: "competencies",
    title: "Competency Management",
    description:
      "Manage competencies, scoring configurations and ranking rules.",
    icon: Target,
    color: "teal",
    category: "ASSESSMENT CONFIGURATION",
  },
  {
    id: "careers",
    title: "Career Management",
    description:
      "Maintain career profiles and their required competencies.",
    icon: BriefcaseBusiness,
    color: "orange",
    category: "CAREER DATA",
  },
  {
    id: "onet",
    title: "O*NET Data Management",
    description:
      "Manage imported O*NET occupation and career information.",
    icon: BrainCircuit,
    color: "green",
    category: "EXTERNAL CAREER DATA",
  },
  {
    id: "monitoring",
    title: "Student & Assessment Monitoring",
    description:
      "Monitor student engagement and assessment completion.",
    icon: Activity,
    color: "blue",
    category: "SYSTEM MONITORING",
  },
  {
    id: "logs",
    title: "System Logs",
    description:
      "Review administrator activities and system events.",
    icon: ListChecks,
    color: "purple",
    category: "SYSTEM ADMINISTRATION",
  },

  {
  id: "notifications",
  title: "Notification Management",
  description:
    "Send announcements to all active students or selected students and review notification history.",
  icon: Bell,
  color: "teal",
  category: "STUDENT COMMUNICATION",
},
];

const initialStatistics = {
  students: null,
  assessmentAttempts: null,
  careerRecommendations: null,
  questions: null,
};

// ----------------------------------------------------------
// DASHBOARD PREFERENCES
// ----------------------------------------------------------

const getSavedAdminPreferences = () => {
  try {
    const saved = localStorage.getItem(
      "admin_dashboard_preferences"
    );

    if (!saved) {
      return { ...DEFAULT_PREFERENCES };
    }

    const parsed = JSON.parse(saved);

    const defaultView = VALID_MODULES.includes(
      parsed.default_view
    )
      ? parsed.default_view
      : DEFAULT_PREFERENCES.default_view;

    const allowedRecordValues = ["10", "25", "50"];

    const recordsPerPage = allowedRecordValues.includes(
      String(parsed.records_per_page)
    )
      ? String(parsed.records_per_page)
      : DEFAULT_PREFERENCES.records_per_page;

    return {
      default_view: defaultView,
      records_per_page: recordsPerPage,
    };
  } catch (error) {
    console.error("Unable to read admin preferences:", error);

    return { ...DEFAULT_PREFERENCES };
  }
};

const formatNumber = (value) => {
  if (value === null || value === undefined) {
    return "—";
  }

  return Number(value).toLocaleString();
};

const getCurrentDate = () => {
  return new Intl.DateTimeFormat("en-MY", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());
};

const getLocalDateKey = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

function AdminDashboard({ initialModule = "overview" }) {
  const navigate = useNavigate();

  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);

  const [statistics, setStatistics] = useState(
    initialStatistics
  );

  const [statisticsLoading, setStatisticsLoading] =
    useState(false);

  const [statisticsError, setStatisticsError] =
    useState("");

  const [statisticsStatus, setStatisticsStatus] =
    useState("loading");

  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [notice, setNotice] = useState({
    type: "",
    message: "",
  });

  const [lastUpdated, setLastUpdated] = useState(null);

  // Read saved preferences when dashboard initializes.
  const [preferences, setPreferences] = useState(
    getSavedAdminPreferences
  );

  const [activeModule, setActiveModule] = useState(() => {
    const savedPreferences = getSavedAdminPreferences();

    return initialModule !== "overview"
      ? initialModule
      : savedPreferences.default_view;
  });

  const [showNotifications, setShowNotifications] =
    useState(false);

  // ----------------------------------------------------------
  // SYSTEM HEALTH
  // ----------------------------------------------------------

  const [apiHealth, setApiHealth] = useState("checking");
  const [databaseHealth, setDatabaseHealth] = useState("checking");
  const [onetHealth, setOnetHealth] = useState("checking");

  const [healthCheckedAt, setHealthCheckedAt] = useState(null);

  // ----------------------------------------------------------
  // AUTHENTICATION
  // ----------------------------------------------------------

  const getToken = useCallback(() => {
    return localStorage.getItem("admin_access_token");
  }, []);

  const handleLogout = useCallback(() => {
    localStorage.removeItem("admin_access_token");
    localStorage.removeItem("admin_id");

    navigate("/admin-login", {
      replace: true,
    });
  }, [navigate]);

  // ----------------------------------------------------------
  // API REQUEST HELPER
  // ----------------------------------------------------------

  const apiRequest = useCallback(
    async (endpoint, options = {}) => {
      const token = getToken();

      if (!token) {
        handleLogout();

        throw new Error(
          "Administrator session not found."
        );
      }

      const response = await fetch(
        `${API_BASE_URL}${endpoint}`,
        {
          ...options,
          headers: {
            ...(options.body
              ? {
                  "Content-Type": "application/json",
                }
              : {}),
            Authorization: `Bearer ${token}`,
            ...(options.headers || {}),
          },
        }
      );

      if (
        response.status === 401 ||
        response.status === 403
      ) {
        localStorage.removeItem("admin_access_token");
        localStorage.removeItem("admin_id");

        handleLogout();

        throw new Error(
          "Your administrator session has expired."
        );
      }

      const data =
        response.status === 204
          ? null
          : await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          data?.detail ||
            data?.message ||
            `API request failed (${response.status}).`
        );
      }

      return data;
    },
    [getToken, handleLogout]
  );

  // ----------------------------------------------------------
  // LISTEN FOR UPDATED ADMIN PREFERENCES
  // ----------------------------------------------------------

  useEffect(() => {
    const updatePreferences = () => {
      const updatedPreferences = getSavedAdminPreferences();

      setPreferences(updatedPreferences);
    };

    window.addEventListener(
      "adminPreferencesUpdated",
      updatePreferences
    );

    // Also support changes made in another browser tab.
    window.addEventListener("storage", updatePreferences);

    return () => {
      window.removeEventListener(
        "adminPreferencesUpdated",
        updatePreferences
      );

      window.removeEventListener(
        "storage",
        updatePreferences
      );
    };
  }, []);

  // ----------------------------------------------------------
  // CHECK API, CMS DATABASE AND O*NET DATABASE
  // ----------------------------------------------------------

  const checkSystemHealth = useCallback(async () => {
    setApiHealth("checking");
    setDatabaseHealth("checking");
    setOnetHealth("checking");

    const results = await Promise.allSettled([
      apiRequest(DASHBOARD_ENDPOINTS.admin),
      apiRequest(DASHBOARD_ENDPOINTS.database),
      apiRequest(DASHBOARD_ENDPOINTS.onet),
    ]);

    if (results[0].status === "fulfilled") {
      setApiHealth("online");
    } else {
      console.error(
        "Admin API health check failed:",
        results[0].reason
      );

      setApiHealth("offline");
    }

    if (results[1].status === "fulfilled") {
      setDatabaseHealth("online");
    } else {
      console.error(
        "CMS database health check failed:",
        results[1].reason
      );

      setDatabaseHealth("offline");
    }

    if (results[2].status === "fulfilled") {
      const onetData = results[2].value;

      if (onetData?.source === "O*NET 31.0") {
        setOnetHealth("online");
      } else {
        setOnetHealth("offline");
      }
    } else {
      console.error(
        "O*NET database health check failed:",
        results[2].reason
      );

      setOnetHealth("offline");
    }

    setHealthCheckedAt(new Date());
  }, [apiRequest]);

  // ----------------------------------------------------------
  // VERIFY ADMINISTRATOR
  // ----------------------------------------------------------

  useEffect(() => {
    let cancelled = false;

    const verifyAdministrator = async () => {
      if (!getToken()) {
        navigate("/admin-login", {
          replace: true,
        });

        return;
      }

      try {
        const adminData = await apiRequest(
          DASHBOARD_ENDPOINTS.admin
        );

        if (cancelled) return;

        setAdmin(adminData);
        setApiHealth("online");
      } catch (error) {
        if (cancelled) return;

        console.error(
          "Administrator verification error:",
          error
        );

        setApiHealth("offline");

        if (
          error.message !==
          "Your administrator session has expired."
        ) {
          setNotice({
            type: "error",
            message:
              error.message ||
              "Unable to verify administrator access.",
          });
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    verifyAdministrator();

    return () => {
      cancelled = true;
    };
  }, [apiRequest, getToken, navigate]);

  // ----------------------------------------------------------
  // LOAD DASHBOARD STATISTICS
  // ----------------------------------------------------------

  const loadStatistics = useCallback(async () => {
    setStatisticsLoading(true);
    setStatisticsError("");
    setStatisticsStatus("loading");

    const requests = [
      {
        key: "students",
        endpoint: DASHBOARD_ENDPOINTS.students,
      },
      {
        key: "questions",
        endpoint: DASHBOARD_ENDPOINTS.questions,
      },
      {
        key: "assessmentAttempts",
        endpoint: DASHBOARD_ENDPOINTS.assessmentAttempts,
      },
      {
        key: "careerRecommendations",
        endpoint: DASHBOARD_ENDPOINTS.careerResults,
      },
    ];

    try {
      const results = await Promise.allSettled(
        requests.map((request) =>
          apiRequest(request.endpoint)
        )
      );

      const nextStatistics = {
        ...initialStatistics,
      };

      let successfulRequests = 0;

      results.forEach((result, index) => {
        const request = requests[index];

        if (result.status === "fulfilled") {
          if (Array.isArray(result.value)) {
            nextStatistics[request.key] =
              result.value.length;

            successfulRequests++;
          } else {
            console.error(
              `Unexpected response format for ${request.key}:`,
              result.value
            );
          }
        } else {
          console.error(
            `Unable to load ${request.key}:`,
            result.reason
          );
        }
      });

      setStatistics(nextStatistics);
      setLastUpdated(new Date());

      if (successfulRequests === requests.length) {
        setStatisticsStatus("connected");
        setStatisticsError("");
      } else if (successfulRequests > 0) {
        setStatisticsStatus("partial");
        setStatisticsError(
          "Some dashboard information could not be retrieved."
        );
      } else {
        setStatisticsStatus("disconnected");
        setStatisticsError(
          "Dashboard information could not be retrieved."
        );
      }
    } catch (error) {
      console.error(
        "Dashboard statistics error:",
        error
      );

      setStatisticsStatus("disconnected");

      setStatisticsError(
        error.message ||
          "Unable to load dashboard statistics."
      );
    } finally {
      setStatisticsLoading(false);
    }
  }, [apiRequest]);

  // ----------------------------------------------------------
  // LOAD DASHBOARD DATA WHEN ADMIN IS VERIFIED
  // ----------------------------------------------------------

  useEffect(() => {
    if (admin) {
      loadStatistics();
      checkSystemHealth();
    }
  }, [admin, loadStatistics, checkSystemHealth]);

  // ----------------------------------------------------------
  // NOTIFICATIONS / NOTICES
  // ----------------------------------------------------------

  const showNotice = useCallback((type, message) => {
    setNotice({
      type,
      message,
    });
  }, []);

  const dismissNotice = () => {
    setNotice({
      type: "",
      message: "",
    });
  };

  // ----------------------------------------------------------
  // ADMIN INFORMATION
  // ----------------------------------------------------------

  const adminName = useMemo(() => {
    return admin?.admin_name || "Administrator";
  }, [admin]);

  const adminInitial = useMemo(() => {
    return adminName.charAt(0).toUpperCase();
  }, [adminName]);

  // ----------------------------------------------------------
  // NAVIGATION
  // ----------------------------------------------------------

  const handleNavigation = (moduleId) => {
    setSidebarOpen(false);
    setShowNotifications(false);
    dismissNotice();

    if (moduleId === "overview") {
      setActiveModule("overview");
      navigate("/admin");
      return;
    }

    const module = managementModules.find(
      (item) => item.id === moduleId
    );

    if (!module) return;

    setActiveModule(moduleId);
  };

  // ----------------------------------------------------------
  // ADMIN CALENDAR
  // ----------------------------------------------------------

  const [calendarDate, setCalendarDate] = useState(
    new Date()
  );

  const [selectedDate, setSelectedDate] = useState(
    getLocalDateKey(new Date())
  );

  const todayDate = getLocalDateKey(new Date());

  const changeCalendarMonth = (direction) => {
    setCalendarDate((previousDate) => {
      return new Date(
        previousDate.getFullYear(),
        previousDate.getMonth() + direction,
        1
      );
    });
  };

  const calendarMonthLabel =
    calendarDate.toLocaleDateString("en-MY", {
      month: "long",
      year: "numeric",
    });

  const calendarDays = useMemo(() => {
    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();

    const firstDay = new Date(
      year,
      month,
      1
    ).getDay();

    const totalDays = new Date(
      year,
      month + 1,
      0
    ).getDate();

    const days = [];

    for (let i = 0; i < firstDay; i++) {
      days.push(null);
    }

    for (let day = 1; day <= totalDays; day++) {
      days.push(
        getLocalDateKey(
          new Date(year, month, day)
        )
      );
    }

    return days;
  }, [calendarDate]);

  // ----------------------------------------------------------
  // RECORDS PER PAGE
  // ----------------------------------------------------------

  const recordsPerPage = Number(
    preferences.records_per_page || 10
  );

  // ----------------------------------------------------------
  // STATISTIC CARDS
  // ----------------------------------------------------------

  const statisticCards = [
    {
      title: "Registered Students",
      value: statistics.students,
      description: "Student records in CMS",
      icon: Users,
      color: "blue",
    },
    {
      title: "Assessment Attempts",
      value: statistics.assessmentAttempts,
      description: "Recorded assessment attempts",
      icon: ClipboardCheck,
      color: "purple",
    },
    {
      title: "Career Recommendations",
      value: statistics.careerRecommendations,
      description: "Generated career result records",
      icon: BriefcaseBusiness,
      color: "teal",
    },
    {
      title: "Assessment Questions",
      value: statistics.questions,
      description: "Questions stored in CMS",
      icon: BookOpen,
      color: "orange",
    },
  ];

  // ----------------------------------------------------------
  // HEALTH STATUS HELPER
  // ----------------------------------------------------------

  const getHealthLabel = (status) => {
    if (status === "online") return "Online";
    if (status === "offline") return "Offline";
    return "Checking";
  };

  // ----------------------------------------------------------
  // LOADING SCREEN
  // ----------------------------------------------------------

  if (loading) {
    return (
      <div className="admin-loading-screen">
        <div className="admin-loading-content">
          <LoaderCircle
            className="admin-loading-icon"
            size={42}
          />

          <h2>CMS Control Centre</h2>

          <p>Verifying administrator access...</p>
        </div>
      </div>
    );
  }

  // ----------------------------------------------------------
  // MAIN DASHBOARD
  // ----------------------------------------------------------

  return (
    <div className="admin-dashboard">

      {/* MOBILE OVERLAY */}

      {sidebarOpen && (
        <button
          type="button"
          className="admin-sidebar-overlay"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* SIDEBAR */}

      <aside
        className={`admin-sidebar ${
          sidebarOpen ? "sidebar-open" : ""
        }`}
      >

        {/* CMS BRAND */}

        <div className="admin-sidebar-brand">
          <div className="admin-logo-metal-frame">
            <img
              src="/cms-logo.png"
              alt="Career Mentor System"
              className="admin-cms-logo"
            />
          </div>

          <button
            type="button"
            className="admin-mobile-close"
            aria-label="Close sidebar"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        {/* WORKSPACE */}

        <div className="admin-sidebar-label">
          WORKSPACE
        </div>

        <nav className="admin-navigation">
          <button
            type="button"
            className={`admin-nav-item ${
              activeModule === "overview" ? "active" : ""
            }`}
            onClick={() => handleNavigation("overview")}
          >
            <LayoutDashboard size={19} />

            <span>Dashboard Overview</span>

            {activeModule === "overview" && (
              <span className="admin-nav-dot" />
            )}
          </button>
        </nav>

        {/* MANAGEMENT */}

        <div className="admin-sidebar-label">
          MANAGEMENT
        </div>

        <nav className="admin-navigation">
          {managementModules.map((module) => {
            const Icon = module.icon;

            return (
              <button
                type="button"
                key={module.id}
                className={`admin-nav-item ${
                  activeModule === module.id ? "active" : ""
                }`}
                onClick={() =>
                  handleNavigation(module.id)
                }
              >
                <Icon size={19} />

                <span>{module.title}</span>

                {activeModule === module.id && (
                  <span className="admin-nav-dot" />
                )}
              </button>
            );
          })}
        </nav>

        {/* SYSTEM */}

        <div className="admin-sidebar-label">
          SYSTEM
        </div>

        <nav className="admin-navigation">
          <button
            type="button"
            className={`admin-nav-item ${
              activeModule === "settings" ? "active" : ""
            }`}
            onClick={() => {
              setActiveModule("settings");
              setSidebarOpen(false);
              setShowNotifications(false);
              dismissNotice();
            }}
          >
            <Settings size={19} />

            <span>Account & Settings</span>

            {activeModule === "settings" && (
              <span className="admin-nav-dot" />
            )}
          </button>
        </nav>

        {/* SIDEBAR FOOTER */}

        <div className="admin-sidebar-footer">
          <div className="admin-user-chip">
            <div className="admin-avatar">
              {adminInitial}
            </div>

            <div className="admin-user-info">
              <strong>{adminName}</strong>

              <span>Administrator</span>
            </div>
          </div>

          <button
            type="button"
            className="admin-logout-button"
            onClick={handleLogout}
          >
            <LogOut size={19} />

            <span>Sign Out</span>
          </button>
        </div>

      </aside>

      {/* MAIN CONTENT */}

      <main className="admin-main">

        {/* TOPBAR */}

        <header className="admin-topbar">
          <div className="admin-topbar-left">
            <button
              type="button"
              className="admin-menu-button"
              aria-label="Open navigation"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={23} />
            </button>

            <div>
              <p className="admin-breadcrumb">
                CMS <span>/</span> Dashboard
              </p>

              <h1>Control Centre</h1>
            </div>
          </div>

          <div className="admin-topbar-right">
            <div className="admin-notification-wrapper">
              <button
                type="button"
                className="admin-notification-button"
                aria-label="Open notifications"
                aria-expanded={showNotifications}
                onClick={() =>
                  setShowNotifications(
                    (previous) => !previous
                  )
                }
              >
                <Bell size={22} />
              </button>

              {showNotifications && (
                <div className="admin-notification-dropdown">
                  <div className="admin-notification-header">
                    <div>
                      <h3>Notifications</h3>

                      <span>
                        Administrator workspace
                      </span>
                    </div>

                    <button
                      type="button"
                      aria-label="Close notifications"
                      onClick={() =>
                        setShowNotifications(false)
                      }
                    >
                      <X size={17} />
                    </button>
                  </div>

                  <div className="admin-notification-empty">
                    <Bell size={30} />

                    <p>
                      Admin notifications are not connected yet.
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="admin-topbar-avatar">
              {adminInitial}
            </div>
          </div>
        </header>

        {/* CONTENT */}

        <div className="admin-content">

          {/* NOTICE */}

          {notice.message && (
            <div
              className={`admin-notice ${
                notice.type === "error"
                  ? "error"
                  : notice.type === "success"
                  ? "success"
                  : ""
              }`}
              role="alert"
            >
              {notice.type === "error" ? (
                <AlertCircle size={18} />
              ) : notice.type === "success" ? (
                <CheckCircle2 size={18} />
              ) : (
                <Activity size={18} />
              )}

              <span>{notice.message}</span>

              <button
                type="button"
                onClick={dismissNotice}
                aria-label="Dismiss message"
              >
                <X size={17} />
              </button>
            </div>
          )}

          {/* STUDENT MANAGEMENT */}

          {activeModule === "students" && (
            <StudentManagement
              recordsPerPage={recordsPerPage}
            />
          )}

          {/* ASSESSMENT MANAGEMENT */}

          {activeModule === "assessment" && (
            <AdminAssessmentManagement
              recordsPerPage={recordsPerPage}
              onBack={() =>
                setActiveModule("overview")
              }
            />
          )}

          {/* COMPETENCY MANAGEMENT */}

          {activeModule === "competencies" && (
            <AdminCompetencyManagement
              recordsPerPage={recordsPerPage}
              onBack={() =>
                setActiveModule("overview")
              }
            />
          )}

          {/* CAREER MANAGEMENT */}

          {activeModule === "careers" && (
            <AdminCareerManagement
              recordsPerPage={recordsPerPage}
            />
          )}

          {/* O*NET DATA MANAGEMENT */}

          {activeModule === "onet" && (
            <AdminONetManagement
              recordsPerPage={recordsPerPage}
            />
          )}

          {/* SYSTEM LOGS */}

          {activeModule === "logs" && (
            <AdminSystemLogs
              recordsPerPage={recordsPerPage}
            />
          )}

          {/* NOTIFICATION MANAGEMENT */}
          {activeModule === "notifications" && (
          <AdminNotifications
            apiRequest={apiRequest}
          recordsPerPage={recordsPerPage}
            />
            )}

          {/* STUDENT & ASSESSMENT MONITORING */}

          {activeModule === "monitoring" && (
            <AdminStudentMonitoring
              recordsPerPage={recordsPerPage}
            />
          )}

          {/* ADMIN ACCOUNT & SETTINGS */}

          {activeModule === "settings" && (
            <AdminSettings
              onBack={() =>
                setActiveModule("overview")
              }
            />
          )}

          {/* DASHBOARD OVERVIEW */}

          {activeModule === "overview" && (
            <>

              {/* WELCOME */}

              <section className="admin-welcome">
                <div>
                  <div className="admin-eyebrow">
                    <span className="admin-status-dot" />

                    ADMINISTRATOR WORKSPACE
                  </div>

                  <h2>
                    Welcome back, {adminName}
                  </h2>

                  <p>
                    Manage your Career Mentor System from
                    one central administration workspace.
                    Monitor student records, assessment
                    activity and career recommendations.
                  </p>

                  <div className="admin-welcome-date">
                    <Clock3 size={15} />

                    {getCurrentDate()}
                  </div>
                </div>

                <div
                  className="admin-welcome-owl"
                  aria-hidden="true"
                >
                  <div className="admin-welcome-owl-blob" />

                  <svg
                    className="admin-welcome-owl-path"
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
              </section>

              {/* SYSTEM HEALTH */}

              <section className="admin-section admin-health-section">
                <div className="admin-section-heading">
                  <div>
                    <h2>System Health</h2>

                    <p>
                      Monitor the availability of your CMS services
                      and external occupational database.
                    </p>
                  </div>

                  <button
                    type="button"
                    className="admin-health-refresh"
                    onClick={checkSystemHealth}
                    disabled={
                      apiHealth === "checking" ||
                      databaseHealth === "checking" ||
                      onetHealth === "checking"
                    }
                  >
                    <RefreshCw
                      size={16}
                      className={
                        apiHealth === "checking" ||
                        databaseHealth === "checking" ||
                        onetHealth === "checking"
                          ? "admin-health-spinning"
                          : ""
                      }
                    />

                    Refresh
                  </button>
                </div>

                <div className="admin-health-grid">

                  {/* ADMIN API */}

                  <article className="admin-health-card">
                    <div className="admin-health-card-top">
                      <div className="admin-health-icon blue">
                        <Server size={21} />
                      </div>

                      <span
                        className={`admin-health-status ${apiHealth}`}
                      >
                        <span />

                        {getHealthLabel(apiHealth)}
                      </span>
                    </div>

                    <h3>Admin API</h3>

                    <p>
                      Administrator authentication endpoint.
                    </p>
                  </article>

                  {/* CMS DATABASE */}

                  <article className="admin-health-card">
                    <div className="admin-health-card-top">
                      <div className="admin-health-icon teal">
                        <Database size={21} />
                      </div>

                      <span
                        className={`admin-health-status ${databaseHealth}`}
                      >
                        <span />

                        {getHealthLabel(databaseHealth)}
                      </span>
                    </div>

                    <h3>CMS Database</h3>

                    <p>
                      Checks database access through the students
                      endpoint.
                    </p>
                  </article>

                  {/* O*NET DATABASE */}

                  <article className="admin-health-card">
                    <div className="admin-health-card-top">
                      <div className="admin-health-icon purple">
                        <BrainCircuit size={21} />
                      </div>

                      <span
                        className={`admin-health-status ${onetHealth}`}
                      >
                        <span />

                        {getHealthLabel(onetHealth)}
                      </span>
                    </div>

                    <h3>O*NET Database</h3>

                    <p>
                      Checks the O*NET 31.0 occupation profile
                      endpoint.
                    </p>
                  </article>

                </div>

                <div className="admin-health-footer">
                  <ShieldCheck size={15} />

                  <span>
                    Last health check:{" "}
                    {healthCheckedAt
                      ? healthCheckedAt.toLocaleTimeString()
                      : "Not checked"}
                  </span>
                </div>
              </section>

              {/* SYSTEM OVERVIEW */}

              <section className="admin-section admin-overview-section">
                <div className="admin-section-heading">
                  <div>
                    <h2>System Overview</h2>

                    <p>
                      Your CMS database activity at a glance.
                    </p>
                  </div>

                  <span
                    className={`admin-live-label ${statisticsStatus}`}
                  >
                    <span />

                    {statisticsStatus === "loading"
                      ? "Loading data"
                      : statisticsStatus === "connected"
                      ? "Database data loaded"
                      : statisticsStatus === "partial"
                      ? "Partially loaded"
                      : "Connection unavailable"}
                  </span>
                </div>

                {statisticsError && (
                  <div className="admin-statistics-warning">
                    <AlertCircle size={16} />

                    <span>{statisticsError}</span>
                  </div>
                )}

                <div className="admin-stat-grid">
                  {statisticCards.map((card) => {
                    const Icon = card.icon;

                    return (
                      <article
                        className="admin-stat-card"
                        key={card.title}
                      >
                        <div className="admin-stat-top">
                          <div
                            className={`admin-stat-icon ${card.color}`}
                          >
                            <Icon size={21} />
                          </div>

                          <ArrowUpRight
                            size={18}
                            className="admin-stat-arrow"
                          />
                        </div>

                        <p className="admin-stat-label">
                          {card.title}
                        </p>

                        <h3>
                          {statisticsLoading &&
                          card.value === null ? (
                            <span className="admin-stat-loading">
                              <LoaderCircle size={20} />
                            </span>
                          ) : (
                            formatNumber(card.value)
                          )}
                        </h3>

                        <p className="admin-stat-footnote">
                          {card.description}
                        </p>
                      </article>
                    );
                  })}
                </div>

                {lastUpdated && (
                  <div className="admin-last-updated">
                    <Clock3 size={14} />

                    <span>
                      Last updated:{" "}
                      {lastUpdated.toLocaleTimeString()}
                    </span>
                  </div>
                )}
              </section>

              {/* ADMIN CALENDAR */}

              <section className="admin-section admin-calendar-section">
                <div className="admin-section-heading">
                  <div>
                    <h2>Calendar</h2>

                    <p>
                      View the current date and navigate through months.
                    </p>
                  </div>
                </div>

                <div className="admin-calendar-card">
                  <div className="admin-calendar-header">
                    <div className="admin-calendar-month">
                      <div className="admin-calendar-icon">
                        <CalendarDays size={21} />
                      </div>

                      <div>
                        <h3>{calendarMonthLabel}</h3>

                        <p>Monthly calendar</p>
                      </div>
                    </div>

                    <div className="admin-calendar-controls">
                      <button
                        type="button"
                        onClick={() =>
                          changeCalendarMonth(-1)
                        }
                        aria-label="Previous month"
                      >
                        <ChevronLeft size={19} />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setCalendarDate(new Date());
                          setSelectedDate(todayDate);
                        }}
                      >
                        Today
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          changeCalendarMonth(1)
                        }
                        aria-label="Next month"
                      >
                        <ChevronRight size={19} />
                      </button>
                    </div>
                  </div>

                  <div className="admin-calendar-grid">
                    {[
                      "Sun",
                      "Mon",
                      "Tue",
                      "Wed",
                      "Thu",
                      "Fri",
                      "Sat",
                    ].map((day) => (
                      <div
                        className="admin-calendar-weekday"
                        key={day}
                      >
                        {day}
                      </div>
                    ))}

                    {calendarDays.map((date, index) => {
                      if (!date) {
                        return (
                          <div
                            className="admin-calendar-day empty"
                            key={`empty-${index}`}
                          />
                        );
                      }

                      const dayNumber = Number(
                        date.slice(-2)
                      );

                      const isToday =
                        date === todayDate;

                      const isSelected =
                        date === selectedDate;

                      return (
                        <button
                          type="button"
                          key={date}
                          className={`admin-calendar-day ${
                            isToday ? "today" : ""
                          } ${
                            isSelected ? "selected" : ""
                          }`}
                          onClick={() =>
                            setSelectedDate(date)
                          }
                          aria-label={`Select ${date}`}
                        >
                          <span>{dayNumber}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="admin-calendar-footer">
                    <span>
                      <span className="admin-calendar-legend today-legend" />

                      Today
                    </span>

                    <span>
                      <span className="admin-calendar-legend selected-legend" />

                      Selected date
                    </span>
                  </div>
                </div>
              </section>

            </>
          )}

        </div>
      </main>
    </div>
  );
}

export default AdminDashboard;
