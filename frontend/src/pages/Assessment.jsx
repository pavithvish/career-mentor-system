import { useEffect, useRef, useState } from "react";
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
} from "lucide-react";

import assessmentOwl from "../assets/assessment-owl.png";

import "./Dashboard.css";
import "./Assessment.css";

const API_URL = "https://career-mentor-system.onrender.com";

function Assessment() {

  const navigate = useNavigate();
  const location = useLocation();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [student, setStudent] = useState(null);
  const [profilePhoto, setProfilePhoto] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);

  const ASSESSMENT_DURATION_MINUTES = 30;
  const ASSESSMENT_DURATION_SECONDS =
    ASSESSMENT_DURATION_MINUTES * 60;

  const [questions, setQuestions] = useState([]);
  const [options, setOptions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [attemptId, setAttemptId] = useState(null);

  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [assessmentStarted, setAssessmentStarted] = useState(false);
  const [loading, setLoading] = useState(true);
const [submitting, setSubmitting] = useState(false);
const [error, setError] = useState("");
const [assessmentExpired, setAssessmentExpired] = useState(false);
const savingQuestionsRef = useRef(new Set());
const savingRequestsRef = useRef(new globalThis.Map());
const [savingQuestionId, setSavingQuestionId] = useState(null);
const timeoutHandledRef = useRef(false);

  const [timeLeft, setTimeLeft] = useState(
    ASSESSMENT_DURATION_SECONDS
  );

  const [assessmentDeadline, setAssessmentDeadline] =
    useState(null);

  const [soundEnabled, setSoundEnabled] = useState(false);

  const audioContextRef = useRef(null);
  const tickTypeRef = useRef(false);
// Prevent saving initial empty state before restoration
const hasRestoredAssessmentRef = useRef(false);
  // Logged-in student ID
  const studentId = Number(
    localStorage.getItem("student_id")
  );
// Unique progress storage for each student
const progressStorageKey =
  `cms_assessment_progress_${studentId}`;

  // Convert the database datetime to UTC.
// MySQL DATETIME values may be returned without a timezone.
const getAttemptDeadline = (attemptDate) => {
  const dateString = String(attemptDate);

  const hasTimezone =
    /Z$|[+-]\d{2}:\d{2}$/.test(dateString);

  const startTime = new Date(
    hasTimezone ? dateString : `${dateString}Z`
  ).getTime();

  if (!Number.isFinite(startTime)) {
    throw new Error("Invalid assessment start time.");
  }

  return (
    startTime +
    ASSESSMENT_DURATION_SECONDS * 1000
  );
};

  // =====================================================
  // ASSESSMENT COUNTDOWN TIMER
  // =====================================================

  useEffect(() => {
    if (!assessmentDeadline) {
      return;
    }

    const updateTimer = () => {
      const remaining = Math.max(
        0,
        Math.ceil(
          (assessmentDeadline - Date.now()) / 1000
        )
      );

      setTimeLeft(remaining);
    };

    updateTimer();

    const timer = setInterval(updateTimer, 1000);

    return () => {
      clearInterval(timer);
    };
  }, [assessmentDeadline]);


  // =====================================================
// HANDLE ASSESSMENT TIME EXPIRY
// =====================================================
useEffect(() => {
  if (
    !assessmentStarted ||
    !attemptId ||
    timeLeft > 0 ||
    timeoutHandledRef.current
  ) {
    return;
  }

  timeoutHandledRef.current = true;
  setAssessmentExpired(true);

  setError(
    "Your 30-minute assessment time has expired. You can no longer change your answers."
  );
}, [assessmentStarted, attemptId, timeLeft]);


  // =======================================
// SAVE ASSESSMENT PROGRESS
// =======================================

useEffect(() => {
  if (
    !hasRestoredAssessmentRef.current ||
    !assessmentStarted ||
    !attemptId ||
    !assessmentDeadline
  ) {
    return;
  }

  const progressData = {
    studentId: studentId,
    attemptId: attemptId,
    answers: answers,
    currentQuestion: currentQuestion,
    assessmentDeadline: assessmentDeadline,
    status: "IN_PROGRESS",
    savedAt: Date.now(),
  };

  localStorage.setItem(
    progressStorageKey,
    JSON.stringify(progressData)
  );

}, [
  studentId,
  attemptId,
  answers,
  currentQuestion,
  assessmentDeadline,
  assessmentStarted,
]);
  // =====================================================
  // MECHANICAL CLOCK TICK SOUND
  // =====================================================

  const playTimerTick = () => {

    const AudioContext =
      window.AudioContext ||
      window.webkitAudioContext;

    if (!AudioContext) {
      return;
    }

    let audioContext = audioContextRef.current;

    if (!audioContext) {
      audioContext = new AudioContext();
      audioContextRef.current = audioContext;
    }

    if (audioContext.state === "suspended") {
      audioContext.resume();
    }

    const now = audioContext.currentTime;

    // Alternate between tick and tock
    tickTypeRef.current = !tickTypeRef.current;

    const isTock = tickTypeRef.current;

    // Mechanical click
    const buffer = audioContext.createBuffer(
      1,
      audioContext.sampleRate * 0.04,
      audioContext.sampleRate
    );

    const data = buffer.getChannelData(0);

    for (let i = 0; i < data.length; i++) {
      data[i] =
        (Math.random() * 2 - 1) *
        Math.exp(-i / 35);
    }

    const noise = audioContext.createBufferSource();
    noise.buffer = buffer;

    const filter = audioContext.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = isTock ? 1200 : 1600;

    const gain = audioContext.createGain();
        gain.gain.setValueAtTime(
      isTock ? 0.12 : 0.09,
      now
    );

    gain.gain.exponentialRampToValueAtTime(
      0.001,
      now + 0.045
    );

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(audioContext.destination);

    noise.start(now);
    noise.stop(now + 0.045);
  };


  // =====================================================
  // TOGGLE TIMER SOUND
  // =====================================================

  const toggleTimerSound = async () => {

    const AudioContext =
      window.AudioContext ||
      window.webkitAudioContext;

    if (!AudioContext) {
      return;
    }

    if (soundEnabled) {
      setSoundEnabled(false);
      return;
    }

    try {
      let audioContext = audioContextRef.current;

      if (!audioContext) {
        audioContext = new AudioContext();
        audioContextRef.current = audioContext;
      }

      if (audioContext.state === "suspended") {
        await audioContext.resume();
      }

      setSoundEnabled(true);

    } catch (err) {
      console.error(
        "Unable to enable timer sound:",
        err
      );
    }
  };


  // =====================================================
  // PLAY TIMER TICK EVERY SECOND
  // =====================================================

  useEffect(() => {
    if (!soundEnabled || timeLeft <= 0) {
      return;
    }

    playTimerTick();

  }, [timeLeft, soundEnabled]);


  // =====================================================
  // LOAD ASSESSMENT
  // =====================================================

  useEffect(() => {
    loadAssessment();
  }, []);


  const loadAssessment = async () => {
    try {
      setLoading(true);
      setError("");

      const loggedInStudentId = localStorage.getItem("student_id");
      const token = localStorage.getItem("access_token");

      if (!loggedInStudentId || !token) {
        navigate("/");
        return;
      }

      const studentResponse = await fetch(`${API_URL}/students/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!studentResponse.ok) {
        throw new Error("Unable to load student information.");
      }
      setStudent(await studentResponse.json());

      const savedPhoto = localStorage.getItem(
        `cms_profile_photo_${loggedInStudentId}`
      );
      if (savedPhoto) setProfilePhoto(savedPhoto);

      // Load options once; questions are assigned separately for each attempt.
      const optionResponse = await fetch(`${API_URL}/question-options/`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!optionResponse.ok) {
        throw new Error("Unable to load answer options.");
      }
      setOptions(await optionResponse.json());

      const activeAttemptResponse = await fetch(
        `${API_URL}/assessment-attempts/active`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!activeAttemptResponse.ok) {
        throw new Error("Unable to check active assessment.");
      }

      const activeAttempt = await activeAttemptResponse.json();

      if (activeAttempt) {
        const restoredAttemptId = activeAttempt.attempt_id;
        const savedDeadline = getAttemptDeadline(activeAttempt.attempt_date);

        const sectionAResponse = await fetch(
          `${API_URL}/questions/assessment/${restoredAttemptId}/section-a`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        const sectionAData = await sectionAResponse.json();

        if (!sectionAResponse.ok) {
          throw new Error(
            typeof sectionAData.detail === "string"
              ? sectionAData.detail
              : "Unable to restore Section A questions."
          );
        }
        if (!Array.isArray(sectionAData) || sectionAData.length !== 10) {
          throw new Error("The active attempt does not contain exactly 10 Section A questions.");
        }

        let restoredQuestions = sectionAData;

        // Section B is assigned only after all Section A answers are complete.
        const sectionBResponse = await fetch(
          `${API_URL}/questions/assessment/${restoredAttemptId}/section-b`,
          { headers: { Authorization: `Bearer ${token}` } }
        );

        if (sectionBResponse.ok) {
          const sectionBData = await sectionBResponse.json();
          if (!Array.isArray(sectionBData) || sectionBData.length !== 20) {
            throw new Error("The active attempt does not contain exactly 20 Section B questions.");
          }
          restoredQuestions = [...sectionAData, ...sectionBData];
        } else {
          const sectionBError = await sectionBResponse.json().catch(() => ({}));
          const detail =
            typeof sectionBError.detail === "string"
              ? sectionBError.detail
              : "";

          if (
            sectionBResponse.status !== 400 ||
            !detail.toLowerCase().includes("section b has not been assigned")
          ) {
            throw new Error(detail || "Unable to restore Section B questions.");
          }
        }

        const savedResponsesResponse = await fetch(
          `${API_URL}/assessment-responses/attempt/${restoredAttemptId}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (!savedResponsesResponse.ok) {
          throw new Error("Unable to restore saved answers.");
        }

        const savedResponses = await savedResponsesResponse.json();
        const restoredAnswers = {};
        savedResponses.forEach((response) => {
          restoredAnswers[response.question_id] = response.option_id;
        });

        let restoredQuestion = 0;
        const savedProgress = localStorage.getItem(progressStorageKey);
        if (savedProgress) {
          try {
            const progressData = JSON.parse(savedProgress);
            if (Number(progressData.attemptId) === Number(restoredAttemptId)) {
              restoredQuestion = Number(progressData.currentQuestion || 0);
            }
          } catch (err) {
            console.error("Unable to read local progress:", err);
          }
        }

        setQuestions(restoredQuestions);
        setAttemptId(restoredAttemptId);
        setAnswers(restoredAnswers);
        setCurrentQuestion(
          Math.min(Math.max(restoredQuestion, 0), restoredQuestions.length - 1)
        );
        setAssessmentDeadline(savedDeadline);
        setTimeLeft(Math.max(0, Math.ceil((savedDeadline - Date.now()) / 1000)));
        setAssessmentStarted(true);
        timeoutHandledRef.current = false;
        setAssessmentExpired(false);
      } else {
        setQuestions([]);
        setAnswers({});
        setAttemptId(null);
      }

      hasRestoredAssessmentRef.current = true;
    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

      // =============================
  // Start assessment
  // =============================


const startAssessment = async () => {
  try {
    setError("");
    const token = localStorage.getItem("access_token");

    const attemptResponse = await fetch(`${API_URL}/assessment-attempts/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        student_id: studentId,
        attempt_date: new Date().toISOString(),
        status: "IN_PROGRESS",
      }),
    });

    if (!attemptResponse.ok) {
      const errorData = await attemptResponse.json();
      throw new Error(
        errorData.detail || "Unable to create assessment attempt."
      );
    }

    const attemptData = await attemptResponse.json();
    const newAttemptId = attemptData.attempt_id;

    // Assign and load the 10 Section A questions for this attempt.
    const sectionAResponse = await fetch(
      `${API_URL}/questions/assessment/${newAttemptId}/section-a`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    const sectionAData = await sectionAResponse.json();

    if (!sectionAResponse.ok) {
      throw new Error(
        typeof sectionAData.detail === "string"
          ? sectionAData.detail
          : "Unable to load Section A questions."
      );
    }
    if (!Array.isArray(sectionAData) || sectionAData.length !== 10) {
      throw new Error("The system must assign exactly 10 Section A questions.");
    }

    const deadline = attemptData.attempt_date
      ? getAttemptDeadline(attemptData.attempt_date)
      : Date.now() + ASSESSMENT_DURATION_SECONDS * 1000;

    setQuestions(sectionAData);
    setAttemptId(newAttemptId);
    setAnswers({});
    setCurrentQuestion(0);
    setAssessmentDeadline(deadline);
    setTimeLeft(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));

    timeoutHandledRef.current = false;
    setAssessmentExpired(false);
    hasRestoredAssessmentRef.current = true;
    setAssessmentStarted(true);
  } catch (err) {
    console.error(err);
    setError(err.message);
  }
};


      // =============================
      // Select answer
  // =============================

const selectAnswer = async (questionId, optionId) => {
 if (!attemptId || submitting || assessmentExpired || timeLeft <= 0) {
    return;
  }

  // Prevent overlapping requests for the same question.
  if (savingQuestionsRef.current.has(questionId)) {
    return;
  }

  savingQuestionsRef.current.add(questionId);
  setSavingQuestionId(questionId);

  const token = localStorage.getItem("access_token");

  const savePromise = (async () => {
    const response = await fetch(
      `${API_URL}/assessment-responses/`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          attempt_id: attemptId,
          question_id: questionId,
          option_id: optionId,
        }),
      }
    );

    if (!response.ok) {
      const errorData = await response.json();

      throw new Error(
        errorData.detail || "Unable to save your answer."
      );
    }

    return response.json();
  })();

  savingRequestsRef.current.set(questionId, savePromise);

  try {
    setError("");

    await savePromise;

    setAnswers((previousAnswers) => ({
      ...previousAnswers,
      [questionId]: optionId,
    }));

  } catch (err) {
    console.error(err);
    setError(err.message);

  } finally {
    if (savingRequestsRef.current.get(questionId) === savePromise) {
      savingRequestsRef.current.delete(questionId);
    }

    savingQuestionsRef.current.delete(questionId);
    setSavingQuestionId(null);
  }
};



  // =============================
  // Get options
  // =============================

  const getQuestionOptions = (questionId) => {

    return options.filter(
      (option) => option.question_id === questionId
    );

  };


  // =============================
  // Previous question
  // =============================

  const goPrevious = () => {

    if (currentQuestion > 0) {

      setCurrentQuestion(currentQuestion - 1);

      setError("");

    }

  };


  // =============================
  // Next question
  // =============================

  const goNext = async () => {
    const current = questions[currentQuestion];

    if (savingRequestsRef.current.size > 0) {
      setError("Please wait while your answer is being saved.");
      return;
    }

    // The final Section A question triggers the Section B assignment.
    if (
      current?.section?.toUpperCase() === "A" &&
      currentQuestion === questions.length - 1
    ) {
      const sectionAQuestions = questions.filter(
        (q) => q.section?.toUpperCase() === "A"
      );
      const allAnswered =
        sectionAQuestions.length === 10 &&
        sectionAQuestions.every((q) => Boolean(answers[q.question_id]));

      if (!allAnswered) {
        setError(
          "Please complete all Section A questions before continuing to Section B."
        );
        return;
      }

      try {
        setError("");
        const token = localStorage.getItem("access_token");
        const sectionBResponse = await fetch(
          `${API_URL}/questions/assessment/${attemptId}/section-b`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
              Accept: "application/json",
            },
          }
        );
        const sectionBData = await sectionBResponse.json();

        if (!sectionBResponse.ok) {
          throw new Error(
            typeof sectionBData.detail === "string"
              ? sectionBData.detail
              : "Unable to load Section B questions."
          );
        }
        if (!Array.isArray(sectionBData) || sectionBData.length !== 20) {
          throw new Error("The system must assign exactly 20 Section B questions.");
        }

        setQuestions((previousQuestions) => [
          ...previousQuestions,
          ...sectionBData,
        ]);
        setCurrentQuestion(10);
      } catch (err) {
        console.error(err);
        setError(err.message);
      }
      return;
    }

    setError("");
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
    }
  };


  // =============================
  // Jump to question
  // =============================

  const goToQuestion = (index) => {

    const targetQuestion = questions[index];

    const sectionAQuestions = questions.filter(
      (q) => q.section?.toUpperCase() === "A"
    );

    const allSectionAAnswered = sectionAQuestions.every(
      (q) => Boolean(answers[q.question_id])
    );

    if (
      targetQuestion.section?.toUpperCase() === "B" &&
      !allSectionAAnswered
    ) {

      setError(
        "Please complete all Section A questions before entering Section B."
      );

      return;

    }

    setCurrentQuestion(index);

    setError("");

  };

// =============================
// Submit assessment
// =============================
const submitAssessment = async () => {
  if (assessmentExpired || timeLeft <= 0) {
    setError("Your assessment time has expired. Submission is no longer available.");
    return;
  }

  if (!attemptId) {
    setError("Assessment attempt was not created.");
    return;
  }

  if (submitting) {
    return;
  }
  try {
    setSubmitting(true);
    setError("");

    const token = localStorage.getItem("access_token");

    // STEP 1: Wait for all pending answer-saving requests.
    const pendingRequests = Array.from(
      savingRequestsRef.current.values()
    );

    await Promise.all(pendingRequests);

    // STEP 2: Retrieve saved responses from MySQL.
    const savedResponsesResponse = await fetch(
      `${API_URL}/assessment-responses/attempt/${attemptId}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      }
    );

    if (!savedResponsesResponse.ok) {
      throw new Error(
        "Unable to verify your saved assessment answers."
      );
    }

    const savedResponses = await savedResponsesResponse.json();

    // STEP 3: Verify all assessment questions are saved.
    const savedQuestionIds = new Set(
      savedResponses.map((response) =>
        Number(response.question_id)
      )
    );

    const missingQuestions = questions.filter(
      (question) =>
        !savedQuestionIds.has(Number(question.question_id))
    );

    if (
      savedResponses.length !== questions.length ||
      savedQuestionIds.size !== questions.length ||
      missingQuestions.length > 0
    ) {
      throw new Error(
        `Your answers are not fully saved. ${missingQuestions.length} question(s) are missing. Please check your answers and try again.`
      );
    }

    // STEP 4: Generate DSS results.
    const dssResponse = await fetch(
      `${API_URL}/dss/generate/${attemptId}`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
      }
    );

    if (!dssResponse.ok) {
      const errorData = await dssResponse.json();

      throw new Error(
        errorData.detail ||
        "Unable to generate assessment result."
      );
    }

    await dssResponse.json();

    // STEP 5: Clear progress after successful DSS generation.
    localStorage.removeItem(progressStorageKey);
    hasRestoredAssessmentRef.current = false;

    navigate("/recommendation");

  } catch (err) {
    console.error("Assessment submission error:", err);
    setError(err.message);

  } finally {
    setSubmitting(false);
  }
};
        // =============================

        // =============================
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
  // =============================
  // MENU CLICK
  // =============================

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

  // =============================
  // LOGOUT
  // =============================

  const logout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("student_id");

    navigate("/");
  };

  // =============================
  // UNREAD NOTIFICATION COUNT
  // =============================

  const unreadCount = notifications.filter(
    (notification) => !notification.is_read
  ).length;

  // =============================
  // Loading
  // =============================

  if (loading) {
    return (
      <div className="assessment-page">
        <div className="loading-card">
          <h2>Loading Assessment...</h2>

          <p>
            Please wait while we prepare
            your assessment.
          </p>
        </div>
      </div>
    );
  }

  
  // =============================
  // Assessment instructions
  // =============================

  if (!assessmentStarted) {
    return (
      <div className="dashboard-page">

        {error && questions.length === 0 && (
          <div className="assessment-modal-overlay">
            <div className="assessment-required-modal">

              <div className="assessment-modal-icon">
                <ClipboardCheck size={30} />
              </div>

              <h2>Career Profile Required</h2>

                  <p>
              Please complete your Career Profile before
              starting the personalised career assessment.
            </p>

            <div className="assessment-requirements">
              <div><strong>Minimum 5 Skills</strong></div>
              <div><strong>Minimum 1 Project</strong></div>
              <div><strong>Minimum 1 Certification</strong></div>
            </div>

              <button
                type="button"
                className="assessment-modal-primary"
                onClick={() => navigate("/career-profile")}
              >
                Complete Career Profile
                <span>→</span>
              </button>

              <button
                type="button"
                className="assessment-modal-secondary"
                onClick={() => navigate("/dashboard")}
              >
                Back to Dashboard
              </button>

            </div>
          </div>
        )}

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
            onClick={() => setSidebarOpen(false)}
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
              onClick={() => setSidebarOpen(false)}
              type="button"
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
                item.path === location.pathname;

              return (
                <button
                  key={item.label}
                  type="button"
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

          {/* =================================================
              SIDEBAR BOTTOM
          ================================================= */}

          <div className="sidebar-bottom">
            <div className="sidebar-divider" />

            <button
              type="button"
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
              type="button"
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

        {/* =====================================================
            MAIN AREA
        ===================================================== */}

        <main className="dashboard-main">

          {/* ===================================================
              TOPBAR
          =================================================== */}

          <header className="dashboard-topbar">

            <button
              type="button"
              className="mobile-menu-button"
              onClick={() => setSidebarOpen(true)}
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

            {/* NOTIFICATION */}

            <div className="dashboard-notification-wrapper">
              <button
                type="button"
                className="topbar-icon-button"
                onClick={() =>
                  setShowNotifications(!showNotifications)
                }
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
              onClick={() => navigate("/profile")}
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
                  {student?.full_name || "Student"}
                </strong>

                <span>
                  {student?.programme || "Student"}

                  {student?.year_of_study
                    ? ` • Year ${student.year_of_study}`
                    : ""}
                </span>
              </div>
            </button>

          </header>

          {/* ===================================================
              ASSESSMENT INSTRUCTION CONTENT
          =================================================== */}

          <div className="assessment-page">

            <div className="assessment-container">

              <div className="assessment-header">

                <div className="assessment-header-content">

                  <span className="section-label">
                    CAREER ASSESSMENT
                  </span>

                  <h1>
                    Discover Your Career Path
                  </h1>

                  <p>
                    Read the instructions before starting your assessment.
                  </p>

                </div>

                <div className="assessment-owl">

                  <svg
                    className="owl-stroke"
                    viewBox="0 0 320 180"
                    aria-hidden="true"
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

              </div>

              {/* INSTRUCTIONS */}

              <div className="instruction-card">

                <h2>Before You Begin</h2>

                <p>
                  Please read the following information carefully.
                </p>

                <div className="instruction-item">
                  <strong>
                    Section A – Career Orientation Assessment
                  </strong>

                  <span>10 questions</span>
                </div>

                <div className="instruction-item">
                  <strong>
                    Section B – Career Competency Assessment
                  </strong>

                  <span>20 questions</span>
                </div>

                <div className="instruction-item">
                  <strong>
                    Total Duration
                  </strong>

                  <span>30 minutes</span>
                </div>

                <p>
                  Your assessment will begin when you click
                  <strong> Start Assessment</strong>.
                </p>

                <button
                  type="button"
                  className="start-assessment-button"
                  onClick={startAssessment}
                >
                  Start Assessment →
                </button>

              </div>

            </div>

          </div>

        </main>

      </div>
    );
  }

  // =============================
  // Current question
  // =============================

  const question =
    questions[currentQuestion];

    if (!question) {
  return (
    <div className="assessment-page">
      <p>Assessment questions are unavailable.</p>
      <button onClick={loadAssessment}>
        Try Again
      </button>
    </div>
  );
}

  const questionOptions =
    getQuestionOptions(
      question.question_id
    );

  const totalQuestions =
    questions.length;

  const questionNumber =
    currentQuestion + 1;

  const progress =
    (questionNumber / totalQuestions) * 100;

  const isLastQuestion =
    totalQuestions === 30 &&
    currentQuestion === totalQuestions - 1;

  const selectedOption =
    answers[question.question_id];

  // =============================
  // Separate sections
  // =============================

  const technicalQuestions =
    questions.filter(
      (item) =>
        item.section?.toUpperCase() === "A"
    );

  const managementQuestions =
    questions.filter(
      (item) =>
        item.section?.toUpperCase() === "B"
    );

  // Find actual index in questions array

  const getQuestionIndex = (questionId) => {
    return questions.findIndex(
      (item) =>
        item.question_id === questionId
    );
  };

  // =============================
  // Assessment UI
  // =============================

    return (

    <div className="assessment-page">
      <div className="assessment-decoration assessment-decoration-one"></div>
      <div className="assessment-decoration assessment-decoration-two"></div>
      <div className="assessment-decoration assessment-decoration-three"></div>

      <div className="assessment-container">

        {/* =========================
            HEADER
        ========================= */}

        <div className="assessment-header">

          <div className="assessment-header-content">

            <span className="section-label">
              CAREER ASSESSMENT
            </span>

            <h1>
              Discover Your Career Path
            </h1>

            <p>
              Answer the questions based on
              your knowledge and abilities.
            </p>

          </div>

          <div className="assessment-owl">

            <svg
              className="owl-stroke"
              viewBox="0 0 320 180"
              aria-hidden="true"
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

        </div>
                {/* =========================
            ASSESSMENT BODY
        ========================= */}

        <div className="assessment-layout">

          {/* =========================
              LEFT QUESTION NAVIGATOR
          ========================= */}

          <aside className="question-navigator">

            <div className="navigator-header">

              <h3>Questions</h3>

              <span>
                {Object.keys(answers).length}/
                {totalQuestions}
              </span>

            </div>

            {/* Section A – Career Orientation Assessment */}

            {technicalQuestions.length > 0 && (

              <div className="navigator-section">

                <div className="navigator-section-title">
                  Section A

                  <span>
                    Career Orientation Assessment
                  </span>
                </div>

                <div className="question-number-list">

                  {technicalQuestions.map((item) => {

                    const index =
                      getQuestionIndex(
                        item.question_id
                      );

                    const answered =
                      !!answers[item.question_id];

                    const current =
                      index === currentQuestion;

                    return (

                      <button
                        key={item.question_id}
                        type="button"
                        className={`question-number ${
                          current ? "current" : ""
                        } ${
                          answered ? "answered" : ""
                        }`}
                        onClick={() => goToQuestion(index)}
                      >

                        <span>
                          {index + 1}
                        </span>

                        <strong>
                          {answered ? "✓" : "○"}
                        </strong>

                      </button>

                    );

                  })}

                </div>

              </div>

            )}

            {/* Section B – Career Competency Assessment */}

            {managementQuestions.length > 0 && (

              <div className="navigator-section">

                <div className="navigator-section-title">
                  Section B

                  <span>
                    Career Competency Assessment
                  </span>
                </div>

                <div className="question-number-list">

                  {managementQuestions.map((item) => {

                    const index =
                      getQuestionIndex(
                        item.question_id
                      );

                    const answered =
                      !!answers[item.question_id];

                    const current =
                      index === currentQuestion;

                    return (

                      <button
                        key={item.question_id}
                        type="button"
                        className={`question-number ${
                          current ? "current" : ""
                        } ${
                          answered ? "answered" : ""
                        }`}
                        onClick={() => goToQuestion(index)}
                      >

                        <span>
                          {index + 1}
                        </span>

                        <strong>
                          {answered ? "✓" : "○"}
                        </strong>

                      </button>

                    );

                  })}

                </div>

              </div>

            )}

            {/* NAVIGATOR LEGEND */}

            <div className="navigator-legend">

              <div>
                <span className="legend-current">
                  ●
                </span>

                Current
              </div>

              <div>
                <span className="legend-answered">
                  ✓
                </span>

                Answered
              </div>

              <div>
                <span className="legend-unanswered">
                  ○
                </span>

                Unanswered
              </div>

            </div>

          </aside>

          {/* =========================
              MAIN ASSESSMENT AREA
          ========================= */}

          <main className="assessment-main">

            {/* =========================
                TIMER & SOUND
            ========================= */}

            <div
              className={`assessment-timer ${
                timeLeft <= 60
                  ? "timer-danger"
                  : timeLeft <= 300
                  ? "timer-warning"
                  : ""
              }`}
            >

              <div className="timer-left">

                <span className="timer-icon">
                  ⏱
                </span>

                <span className="timer-label">
                  Time Remaining
                </span>

                <strong className="timer-value">
                  {String(
                    Math.floor(timeLeft / 60)
                  ).padStart(2, "0")}
                  :
                  {String(
                    timeLeft % 60
                  ).padStart(2, "0")}
                </strong>

              </div>

              <button
                type="button"
                className={`timer-sound-button ${
                  soundEnabled
                    ? "sound-on"
                    : "sound-off"
                }`}
                onClick={toggleTimerSound}
                aria-label={
                  soundEnabled
                    ? "Turn timer sound off"
                    : "Turn timer sound on"
                }
                title={
                  soundEnabled
                    ? "Turn timer sound off"
                    : "Turn timer sound on"
                }
              >

                {soundEnabled ? "🔊" : "🔇"}

              </button>

            </div>

            {/* =========================
                QUESTION PROGRESS
            ========================= */}

            <div className="question-progress">

              <div className="question-progress-top">

                <strong>
                  Question {questionNumber} of{" "}
                  {totalQuestions}
                </strong>

                <span>
                  {Math.round(progress)}%
                </span>

              </div>

              <div className="progress-track">

                <div
                  className="progress-fill"
                  style={{
                    width: `${progress}%`,
                  }}
                />

              </div>

            </div>

            {/* Error */}

            {error && (

              <div className="assessment-error">
                {error}
              </div>

            )}

            {/* Question Card */}

            <div className="question-card">

              {/* Scenario */}

              {question.scenario && (

                <div className="scenario-box">

                  <strong>
                    Scenario
                  </strong>

                  <p>
                    {question.scenario}
                  </p>

                </div>

              )}

              {/* Question */}

              <h2 className="question-text">
                {question.question_text}
              </h2>

              {/* Options */}

              <div className="options-container">

                {questionOptions.map((option) => {

                  const selected =
                    selectedOption === option.option_id;

                  return (

                   
           <button
              type="button"
               key={option.option_id}
               disabled={
  savingQuestionId === question.question_id ||
  assessmentExpired ||
  submitting
}
               className={`option-button ${
    selected ? "selected" : ""
  }`}
  onClick={() =>
    selectAnswer(
      question.question_id,
      option.option_id
    )
  }
>


                      <span className="option-radio">
                        {selected ? "●" : ""}
                      </span>

                      <span className="option-label">
                        {option.option_label}
                      </span>

                      <span className="option-text">
                        {option.option_text}
                      </span>

                    </button>

                  );

                })}

              </div>

            </div>

            {/* Navigation */}

            <div className="assessment-actions">

              <button
                type="button"
                className="back-button"
                onClick={goPrevious}
             disabled={
            currentQuestion === 0 ||
            submitting ||
               assessmentExpired

                }
              >
                ← Previous
              </button>

              {!isLastQuestion ? (

                <button
                  type="button"
                  className="next-button"
                  onClick={goNext}
                disabled={submitting || assessmentExpired}
                >
                  Next →
                </button>

              ) : (

                <button
                  type="button"
                  className="submit-button"
                  onClick={submitAssessment}
                    disabled={submitting || assessmentExpired || timeLeft <= 0}
                >
                  {submitting
                    ? "Submitting..."
                    : "Submit Assessment →"}
                </button>

              )}

            </div>

          </main>

        </div>

      </div>

    </div>

  );

}

export default Assessment;