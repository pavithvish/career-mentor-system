import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";

import {
  LayoutDashboard,
  ClipboardCheck,
  Target,
  ArrowRight,
  ChartNoAxesCombined,
  Map,
  Settings,
  LogOut,
  Bell,
  UserCircle,
  UserRound,
  Menu,
  X,
  Award,
  Plus,
  Pencil,
  Trash2,
  Info,
  LockKeyhole,
  UnlockKeyhole,
  CheckCircle,
  BarChart3,
  ExternalLink,
  FolderKanban,
  BriefcaseBusiness,
  Wrench,
  FileText,
} from "lucide-react";

import assessmentOwl from "../assets/assessment-owl.png";
import "./Dashboard.css";
import "./CareerProfile.css";

function CareerProfile() {
  const navigate = useNavigate();
  const location = useLocation();

  // =========================================================
  // STATE
  // =========================================================

  const [student, setStudent] = useState(null);

  const [skills, setSkills] = useState([]);
  const [projects, setProjects] = useState([]);
  const [experiences, setExperiences] = useState([]);
  const [certifications, setCertifications] = useState([]);

  const [loading, setLoading] = useState(true);

  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [activeModal, setActiveModal] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    skill_name: "",
    proficiency_level: "Beginner",
    has_experience: true,
    project_name: "",
    project_description: "",
    technologies_used: "",
    company_name: "",
    position: "",
    duration: "",
    start_date: "",
    end_date: "",
    experience_description: "",
    certification_name: "",
    certificate_type: "PARTICIPATION",
    issuer: "",
    issue_date: "",
    credential_id: "",
    credly_url: "",
  });

  const [profilePhoto, setProfilePhoto] = useState(null);

  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);

  // =========================================================
  // LOAD CAREER PROFILE
  // =========================================================

  useEffect(() => {
    const loadCareerProfile = async () => {
      try {
        const studentId = localStorage.getItem("student_id");
        const token = localStorage.getItem("access_token");

        if (!studentId || !token) {
          navigate("/");
          return;
        }

        // =====================================================
        // LOAD STUDENT
        // =====================================================

        const studentResponse = await fetch(
          "https://career-mentor-system.onrender.com/students/me",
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

        const currentStudent = await studentResponse.json();

        setStudent(currentStudent);

        // =====================================================
        // PROFILE PHOTO
        // =====================================================

        const savedPhoto = localStorage.getItem(
          `cms_profile_photo_${studentId}`
        );

        if (savedPhoto) {
          setProfilePhoto(savedPhoto);
        }

        // =====================================================
        // LOAD NOTIFICATIONS
        // =====================================================

        try {
          const notificationResponse = await fetch(
            "https://career-mentor-system.onrender.com/notifications",
            {
              headers: {
                Authorization: `Bearer ${token}`,
              },
            }
          );

          if (notificationResponse.ok) {
            const notificationData =
              await notificationResponse.json();

            setNotifications(
              Array.isArray(notificationData)
                ? notificationData
                : []
            );
          }
        } catch (notificationError) {
          console.error(
            "Notification loading error:",
            notificationError
          );
        }

        // =====================================================
        // LOAD SKILLS
        // =====================================================

        try {
          const response = await fetch(
            `https://career-mentor-system.onrender.com/portfolio/students/${studentId}/skills`,
            {
              headers: {
                Authorization: `Bearer ${token}`,
              },
            }
          );

          if (response.ok) {
            const data = await response.json();

            setSkills(
              Array.isArray(data) ? data : []
            );
          }
        } catch (error) {
          console.error(
            "Skills loading error:",
            error
          );
        }

        // =====================================================
        // LOAD PROJECTS
        // =====================================================

        try {
          const response = await fetch(
            `https://career-mentor-system.onrender.com/portfolio/students/${studentId}/projects`,
            {
              headers: {
                Authorization: `Bearer ${token}`,
              },
            }
          );

          if (response.ok) {
            const data = await response.json();

            setProjects(
              Array.isArray(data) ? data : []
            );
          }
        } catch (error) {
          console.error(
            "Projects loading error:",
            error
          );
        }

        // =====================================================
        // LOAD EXPERIENCE
        // =====================================================

        try {
          const response = await fetch(
            `https://career-mentor-system.onrender.com/portfolio/students/${studentId}/experiences`,
            {
              headers: {
                Authorization: `Bearer ${token}`,
              },
            }
          );

          if (response.ok) {
            const data = await response.json();

            setExperiences(
              Array.isArray(data) ? data : []
            );
          }
        } catch (error) {
          console.error(
            "Experience loading error:",
            error
          );
        }

        // =====================================================
        // LOAD CERTIFICATIONS
        // =====================================================

        try {
          const response = await fetch(
            `https://career-mentor-system.onrender.com/portfolio/students/${studentId}/certifications`,
            {
              headers: {
                Authorization: `Bearer ${token}`,
              },
            }
          );

          if (response.ok) {
            const data = await response.json();

            setCertifications(
              Array.isArray(data) ? data : []
            );
          }
        } catch (error) {
          console.error(
            "Certification loading error:",
            error
          );
        }
      } catch (error) {
        console.error(
          "Career Profile error:",
          error
        );
      } finally {
        setLoading(false);
      }
    };

    loadCareerProfile();
  }, [navigate]);

  // =========================================================
  // PROFILE COMPLETION
  // =========================================================

  const completedSections = [
    skills.length > 0,
    projects.length > 0,
    experiences.length > 0,
    certifications.length > 0,
  ].filter(Boolean).length;

  const profilePercentage = Math.round(
    (completedSections / 4) * 100
  );

  const canTakeAssessment =
    completedSections > 0;

  // =========================================================
  // PROFILE PHOTO
  // =========================================================

  const handlePhotoUpload = (event) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    if (!file.type.startsWith("image/")) {
      alert("Please select an image file.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert(
        "Please select an image smaller than 5 MB."
      );
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      const image = reader.result;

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
  // DELETE ITEM
  // =========================================================

  const deleteItem = async (type, id) => {
    const token =
      localStorage.getItem("access_token");

    const numericId = Number(id);

    if (!Number.isInteger(numericId) || numericId <= 0) {
      console.error("Invalid delete id:", id);
      alert("Unable to delete this item.");
      return;
    }

    const endpointMap = {
      skills:
        `https://career-mentor-system.onrender.com/portfolio/skills/${id}`,

      projects:
        `https://career-mentor-system.onrender.com/portfolio/projects/${id}`,

      experiences:
        `https://career-mentor-system.onrender.com/portfolio/experiences/${id}`,

      certifications:
        `https://career-mentor-system.onrender.com/portfolio/certifications/${id}`,
    };

    const endpoint = endpointMap[type];

    if (!endpoint) {
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to delete this item?"
    );

    if (!confirmed) {
      return;
    }

    try {
      const response = await fetch(
        endpoint,
        {
          method: "DELETE",
          headers: {
            Authorization:
              `Bearer ${token}`,
          },
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.detail ||
          `Unable to delete item. Server returned ${response.status}.`
        );
      }

      if (type === "skills") {
        setSkills((previous) =>
          previous.filter(
            (item) =>
              Number(item.student_skill_id) !== numericId
          )
        );
      }

      if (type === "projects") {
        setProjects((previous) =>
          previous.filter(
            (item) =>
              Number(item.project_id) !== numericId
          )
        );
      }

      if (type === "experiences") {
        setExperiences((previous) =>
          previous.filter(
            (item) =>
              Number(item.experience_id) !== numericId
          )
        );
      }

      if (type === "certifications") {
        setCertifications((previous) =>
          previous.filter(
            (item) =>
              Number(item.student_certification_id) !== numericId
          )
        );
      }
    } catch (error) {
      console.error(
        "Delete error:",
        error
      );

      alert(
        "Unable to delete this item."
      );
    }
  };

  // =========================================================
  // MODALS / FORMS
  // =========================================================

  const emptyForm = (type = "") => ({
    skill_name: "",
    proficiency_level: "Beginner",
    project_name: "",
    project_description: "",
    technologies_used: "",
    has_experience: true,
    company_name: "",
    position: "",
    duration: "",
    start_date: "",
    end_date: "",
    experience_description: "",
    certification_name: "",
    certificate_type: type === "credly" ? "CREDLY" : "PARTICIPATION",
    issuer: "",
    issue_date: "",
    credential_id: "",
    credly_url: "",
  });

  const openModal = (type) => {
    setEditingId(null);
    setForm(emptyForm(type));
    setActiveModal(type);
  };

  // =========================================================
  // EXPERIENCE DATE HELPERS
  // Duration is stored in the database as one text value.
  // The student selects the dates using the browser calendar.
  // =========================================================

  const formatExperienceDuration = (startDate, endDate) => {
    if (!startDate || !endDate) {
      return "";
    }

    const start = new Date(`${startDate}T00:00:00`);
    const end = new Date(`${endDate}T00:00:00`);

    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      return "";
    }

    const formatMonthYear = (date) =>
      date.toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
      });

    return `${formatMonthYear(start)} – ${formatMonthYear(end)}`;
  };

  const parseExperienceDuration = (duration) => {
    if (!duration) {
      return {
        start_date: "",
        end_date: "",
      };
    }

    const match = duration.match(
      /^\s*([A-Za-z]+)\s+(\d{4})\s*[–-]\s*([A-Za-z]+)\s+(\d{4})\s*$/
    );

    if (!match) {
      return {
        start_date: "",
        end_date: "",
      };
    }

    const months = {
      january: "01",
      february: "02",
      march: "03",
      april: "04",
      may: "05",
      june: "06",
      july: "07",
      august: "08",
      september: "09",
      october: "10",
      november: "11",
      december: "12",
    };

    const startMonth = months[match[1].toLowerCase()];
    const endMonth = months[match[3].toLowerCase()];

    if (!startMonth || !endMonth) {
      return {
        start_date: "",
        end_date: "",
      };
    }

    return {
      start_date: `${match[2]}-${startMonth}-01`,
      end_date: `${match[4]}-${endMonth}-01`,
    };
  };

  const openEditModal = (type, item) => {
    setEditingId(
      type === "project"
        ? item.project_id
        : type === "experience"
          ? item.experience_id
          : item.student_certification_id
    );

    if (type === "project") {
      setForm({
        ...emptyForm(type),
        project_name: item.project_name || "",
        project_description: item.description || "",
        technologies_used: item.technologies_used || "",
      });
    } else if (type === "experience") {
      const hasExperience =
        item.has_experience !== false &&
        item.company_name !== "No Experience";

      const parsedDuration = hasExperience
        ? parseExperienceDuration(item.duration || "")
        : { start_date: "", end_date: "" };

      setForm({
        ...emptyForm(type),
        has_experience: hasExperience,
        company_name: hasExperience ? item.company_name || "" : "",
        position: hasExperience ? item.position || "" : "",
        duration: hasExperience ? item.duration || "" : "",
        start_date: parsedDuration.start_date,
        end_date: parsedDuration.end_date,
        experience_description: hasExperience ? item.description || "" : "",
      });
    } else if (type === "certificate" || type === "credly") {
      const isCredly =
        type === "credly" ||
        item.certificate_type === "CREDLY" ||
        Boolean(item.credly_url);

      const issueDate = item.issue_date
        ? String(item.issue_date).slice(0, 10)
        : "";

      setForm({
        ...emptyForm(isCredly ? "credly" : "certificate"),
        certification_name: item.certification_name ||
          item.certification?.certification_name ||
          "",
        certificate_type: isCredly ? "CREDLY" : "PARTICIPATION",
        issuer: item.issuer || "",
        issue_date: issueDate,
        credential_id: item.credential_id || "",
        credly_url: item.credly_url || "",
      });
    }

    setActiveModal(type);
  };

  const closeModal = () => {
    if (!saving) {
      setActiveModal(null);
      setEditingId(null);
    }
  };

  const updateForm = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const lookupCredly = async () => {
    const url = form.credly_url.trim();
    if (!url) {
      alert("Please enter the Credly badge link first.");
      return;
    }

    const token = localStorage.getItem("access_token");

    try {
      setSaving(true);
      const response = await fetch(
        "https://career-mentor-system.onrender.com/portfolio/credly/lookup",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ credly_url: url }),
        }
      );
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.detail || "Unable to read Credly badge."
        );
      }

      // HTML date inputs only accept YYYY-MM-DD.
      const normalizedIssueDate = data.issue_date
        ? String(data.issue_date).slice(0, 10)
        : "";

      setForm((previous) => ({
        ...previous,
        certification_name:
          data.certification_name ||
          previous.certification_name,
        issuer:
          data.issuer ||
          previous.issuer,
        issue_date:
          normalizedIssueDate ||
          previous.issue_date,
        credential_id:
          data.credential_id ||
          previous.credential_id,
        credly_url: url,
      }));
    } catch (error) {
      console.error("Credly lookup error:", error);
      alert(error.message || "Unable to read Credly badge.");
    } finally {
      setSaving(false);
    }
  };

  // =========================================================
  // SAVE PORTFOLIO ITEM
  // =========================================================

  const savePortfolioItem = async (event) => {
    event.preventDefault();

    const studentId = localStorage.getItem("student_id");
    const token = localStorage.getItem("access_token");

    if (!studentId || !token) {
      navigate("/");
      return;
    }

    let endpoint = "";
    let body = {};
    let method = editingId ? "PUT" : "POST";

    if (activeModal === "skill") {
      if (!form.skill_name.trim()) return alert("Please enter a skill.");
      endpoint = editingId
        ? `/portfolio/skills/${editingId}`
        : `/portfolio/students/${studentId}/skills`;
      body = {
        skill_name: form.skill_name.trim(),
        proficiency_level: form.proficiency_level,
      };
    } else if (activeModal === "project") {
      if (!form.project_name.trim()) return alert("Please enter a project name.");
      endpoint = editingId
        ? `/portfolio/projects/${editingId}`
        : `/portfolio/students/${studentId}/projects`;
      body = {
        project_name: form.project_name.trim(),
        description: form.project_description.trim() || null,
        technologies_used: form.technologies_used.trim() || null,
      };
    } else if (activeModal === "experience") {
      if (form.has_experience && (!form.company_name.trim() || !form.position.trim())) {
        return alert("Please enter company name and position.");
      }

      if (form.has_experience && !form.start_date) {
        return alert("Please select a start date.");
      }

      if (form.has_experience && !form.end_date) {
        return alert("Please select an end date.");
      }

      if (form.has_experience && form.start_date && form.end_date) {
        const start = new Date(`${form.start_date}T00:00:00`);
        const end = new Date(`${form.end_date}T00:00:00`);

        if (end < start) {
          return alert("End date cannot be earlier than the start date.");
        }
      }

      endpoint = editingId
        ? `/portfolio/experiences/${editingId}`
        : `/portfolio/students/${studentId}/experiences`;

      const duration = form.has_experience
        ? formatExperienceDuration(form.start_date, form.end_date)
        : null;

      body = {
        has_experience: form.has_experience,
        company_name: form.has_experience ? form.company_name.trim() : null,
        position: form.has_experience ? form.position.trim() : null,
        duration,
        description: form.has_experience
          ? (form.experience_description.trim() || null)
          : null,
      };
    } else if (activeModal === "certificate" || activeModal === "credly") {
      const isCredly = activeModal === "credly";

      if (!form.certification_name.trim()) {
        return alert("Please enter the certification name.");
      }

      if (isCredly && !form.credly_url.trim()) {
        return alert("Please enter the Credly badge link.");
      }

      endpoint = editingId
        ? `/portfolio/certifications/${editingId}`
        : `/portfolio/students/${studentId}/certifications`;

      body = {
        certification_name: form.certification_name.trim(),
        certificate_type: isCredly ? "CREDLY" : "PARTICIPATION",
        issuer: form.issuer.trim() || null,
        issue_date: form.issue_date || null,
        credential_id: form.credential_id.trim() || null,
        credly_url: isCredly ? form.credly_url.trim() : null,
      };
    }

    try {
      setSaving(true);
      const response = await fetch(`https://career-mentor-system.onrender.com${endpoint}`, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.detail || "Unable to save this item.");

      if (activeModal === "skill") {
        setSkills((previous) =>
          editingId
            ? previous.map((item) =>
                Number(item.student_skill_id) === Number(editingId)
                  ? data
                  : item
              )
            : [data, ...previous]
        );
      } else if (activeModal === "project") {
        setProjects((previous) => editingId ? previous.map((item) => item.project_id === editingId ? data : item) : [data, ...previous]);
      } else if (activeModal === "experience") {
        setExperiences((previous) => editingId ? previous.map((item) => item.experience_id === editingId ? data : item) : [data, ...previous]);
      } else {
        setCertifications((previous) => editingId ? previous.map((item) => item.student_certification_id === editingId ? data : item) : [data, ...previous]);
      }

      setActiveModal(null);
      setEditingId(null);
    } catch (error) {
      console.error("Save portfolio item error:", error);
      alert(error.message || "Unable to save this item.");
    } finally {
      setSaving(false);
    }
  };

  const addSkill = () =>
    openModal("skill");

  const addProject = () =>
    openModal("project");

  const addExperience = () =>
    openModal("experience");

  const addCertificate = () =>
    openModal("certificate");

  const addCredlyBadge = () =>
    openModal("credly");

  // =========================================================
  // INLINE FORM
  // =========================================================

  const renderInlineForm = (type) => (
    <div className="portfolio-inline-form">

      <div className="portfolio-inline-form-header">

        <div>
          <h3>
            {type === "skill" &&
              "Add Skill"}

            {type === "project" &&
              (editingId ? "Edit Project" : "Add Project")}

            {type === "experience" &&
              (editingId ? "Edit Working Experience" : "Add Working Experience")}

            {type === "certificate" &&
              (editingId ? "Edit Certificate" : "Add Certificate")}

            {type === "credly" &&
              (editingId ? "Edit Credly Badge" : "Add Credly Badge")}
          </h3>
        </div>

        <button
          type="button"
          className="portfolio-inline-close"
          onClick={closeModal}
          disabled={saving}
        >
          <X size={17} />
        </button>

      </div>

      <form onSubmit={savePortfolioItem}>

        {/* =================================================
            SKILL FORM
        ================================================= */}

        {type === "skill" && (
          <div className="portfolio-form-field">

            <label>
              Skill Name *
            </label>

            <input
              value={form.skill_name}
              onChange={(e) =>
                updateForm(
                  "skill_name",
                  e.target.value
                )
              }
              placeholder="e.g. Python, Java, Networking, Leadership"
              autoFocus
            />

            <label>
              Proficiency Level *
            </label>

            <select
              value={form.proficiency_level}
              onChange={(e) =>
                updateForm("proficiency_level", e.target.value)
              }
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>

          </div>
        )}

        {/* =================================================
            PROJECT FORM
        ================================================= */}

        {type === "project" && (
          <>
            <div className="portfolio-form-field">

              <label>
                Project Name *
              </label>

              <input
                value={form.project_name}
                onChange={(e) =>
                  updateForm(
                    "project_name",
                    e.target.value
                  )
                }
                placeholder="e.g. Student Management System"
                autoFocus
              />

            </div>

            <div className="portfolio-form-field">

              <label>
                Technologies Used
              </label>

              <input
                value={
                  form.technologies_used
                }
                onChange={(e) =>
                  updateForm(
                    "technologies_used",
                    e.target.value
                  )
                }
                placeholder="e.g. React, FastAPI, MySQL"
              />

            </div>

            <div className="portfolio-form-field">

              <label>
                Description
              </label>

              <textarea
                value={
                  form.project_description
                }
                onChange={(e) =>
                  updateForm(
                    "project_description",
                    e.target.value.slice(0, 300)
                  )
                }
                maxLength={300}
                placeholder="Briefly describe what you developed and your role."
                rows="4"
              />

              <div className="character-counter">
                {form.project_description.length} / 300 characters
              </div>

            </div>
          </>
        )}

        {/* =================================================
            EXPERIENCE FORM
        ================================================= */}

        {type === "experience" && (
          <>
            <div className="portfolio-form-field">
              <label>Do you have working experience? *</label>
              <select
                value={form.has_experience ? "yes" : "no"}
                onChange={(e) => {
                  const hasExperience = e.target.value === "yes";
                  setForm((previous) => ({
                    ...previous,
                    has_experience: hasExperience,
                    ...(hasExperience
                      ? {}
                      : {
                          company_name: "",
                          position: "",
                          duration: "",
                          start_date: "",
                          end_date: "",
                          experience_description: "",
                        }),
                  }));
                }}
              >
                <option value="yes">Yes, I have working experience</option>
                <option value="no">No Experience</option>
              </select>
            </div>

            {form.has_experience && (
              <>
            <div className="portfolio-form-grid">

              <div className="portfolio-form-field">

                <label>
                  Company / Organisation *
                </label>

                <input
                  value={form.company_name}
                  onChange={(e) =>
                    updateForm(
                      "company_name",
                      e.target.value
                    )
                  }
                  placeholder="e.g. ABC Training Centre"
                  maxLength={100}
                  autoFocus
                />

              </div>

              <div className="portfolio-form-field">

                <label>
                  Position *
                </label>

                <input
                  value={form.position}
                  onChange={(e) =>
                    updateForm(
                      "position",
                      e.target.value
                    )
                  }
                  placeholder="e.g. IT Support Intern"
                  maxLength={100}
                />

              </div>

            </div>

            <div className="portfolio-form-grid">

              <div className="portfolio-form-field">

                <label>
                  Start Date *
                </label>

                <input
                  type="date"
                  value={form.start_date}
                  onChange={(e) => {
                    const startDate = e.target.value;
                    updateForm("start_date", startDate);

                    if (form.end_date && startDate && form.end_date < startDate) {
                      updateForm("end_date", "");
                    }
                  }}
                  aria-label="Working experience start date"
                />

              </div>

              <div className="portfolio-form-field">

                <label>
                  End Date *
                </label>

                <input
                  type="date"
                  value={form.end_date}
                  min={form.start_date || undefined}
                  onChange={(e) =>
                    updateForm("end_date", e.target.value)
                  }
                  aria-label="Working experience end date"
                />

              </div>

            </div>

            {form.start_date && form.end_date && (
              <div className="portfolio-duration-preview">
                Duration: {formatExperienceDuration(form.start_date, form.end_date)}
              </div>
            )}

            <div className="portfolio-form-field">

              <label>
                Description
              </label>

              <textarea
                value={
                  form.experience_description
                }
                onChange={(e) =>
                  updateForm(
                    "experience_description",
                    e.target.value.slice(0, 300)
                  )
                }
                maxLength={300}
                placeholder="Describe your responsibilities or work performed."
                rows="4"
              />

              <div className="character-counter">
                {form.experience_description.length} / 300 characters
              </div>

            </div>
              </>
            )}
          </>
        )}

        {/* =================================================
            CERTIFICATION FORM
        ================================================= */}

        {(type === "certificate" ||
          type === "credly") && (
          <>
            <div className="portfolio-form-field">

              <label>
                Certification Name *
              </label>

              <input
                value={
                  form.certification_name
                }
                onChange={(e) =>
                  updateForm(
                    "certification_name",
                    e.target.value
                  )
                }
                placeholder="e.g. Introduction to Cybersecurity"
                autoFocus
              />

            </div>

            <div className="portfolio-form-grid">

              <div className="portfolio-form-field">

                <label>
                  Issuer
                </label>

                <input
                  value={form.issuer}
                  onChange={(e) =>
                    updateForm(
                      "issuer",
                      e.target.value
                    )
                  }
                  placeholder="e.g. Cisco"
                />

              </div>

              <div className="portfolio-form-field">

                <label>
                  Issue Date
                </label>

                <input
                  type="date"
                  value={form.issue_date}
                  onChange={(e) =>
                    updateForm(
                      "issue_date",
                      e.target.value
                    )
                  }
                />

              </div>

            </div>

            {type === "certificate" && (
              <div className="portfolio-form-field">

                <label>
                  Certificate / Credential ID
                </label>

                <input
                  value={
                    form.credential_id
                  }
                  onChange={(e) =>
                    updateForm(
                      "credential_id",
                      e.target.value
                    )
                  }
                  placeholder="Optional"
                />

              </div>
            )}

            {type === "credly" && (
              <div className="portfolio-form-field">

                <label>
                  Credly Badge Link *
                </label>

                <input
                  type="url"
                  value={form.credly_url}
                  onChange={(e) =>
                    updateForm("credly_url", e.target.value)
                  }
                  placeholder="Please paste your Credly badge link"
                />

                <div className="credly-autofill-row">
                  <small>
                    Please paste your Credly badge link, then click Auto-fill.
                  </small>

                  <button
                    type="button"
                    className="career-autofill-button"
                    onClick={lookupCredly}
                    disabled={saving}
                  >
                    {saving ? "Reading..." : "Auto-fill"}
                  </button>
                </div>

              </div>
            )}
          </>
        )}

        {/* =================================================
            ACTIONS
        ================================================= */}

        <div className="portfolio-inline-actions">

          <button
            type="button"
            className="portfolio-cancel-button"
            onClick={closeModal}
            disabled={saving}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="portfolio-save-button"
            disabled={saving}
          >
            {saving ? "Saving..." : editingId ? "Update" : "Save"}
          </button>

        </div>

      </form>

    </div>
  );

  // =========================================================
  // LOGOUT
  // =========================================================

  const logout = () => {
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

  const unreadCount =
    notifications.filter(
      (notification) =>
        !notification.is_read
    ).length;

  // =========================================================
  // LOADING
  // =========================================================

  if (loading) {
    return (
      <div className="dashboard-page">
        <div className="career-loading">
          <div className="career-loading-spinner" />
          <p>Loading Career Profile...</p>
        </div>
      </div>
    );
  }

  // =========================================================
  // PAGE
  // =========================================================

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

      {/* =====================================================
          MAIN
      ===================================================== */}

      <main className="dashboard-main">

        {/* ===================================================
            TOPBAR
        =================================================== */}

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

          {/* =================================================
              NOTIFICATIONS
          ================================================= */}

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
                          onClick={() =>
                            navigate(
                              `/notifications/${notification.notification_id}`
                            )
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
                            <span className="dashboard-unread-dot" />
                          )}

                        </button>
                      )
                    )

                  )}

                </div>

              </div>
            )}

          </div>

          {/* =================================================
              PROFILE
          ================================================= */}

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

        {/* ===================================================
            CONTENT
        =================================================== */}

        <div className="dashboard-content">

          <section className="career-content">

            {/* =================================================
                PAGE HEADING
            ================================================= */}

            <div className="career-page-heading">

              <div className="career-heading-text">

                <h1>
                  Career Profile
                </h1>

                <p>
                  Build your professional
                  profile to unlock personalised
                  career guidance and assessment.
                </p>

              </div>

              <div className="career-important-box">

                <Info size={20} />

                <div>

                  <strong>
                    Why is this important?
                  </strong>

                  <span>
                    Your skills, projects,
                    experience and certifications
                    help us personalise your
                    career assessment.
                  </span>

                </div>

              </div>

            </div>

            {/* =================================================
                COMPLETION
            ================================================= */}

            <section className="portfolio-completion-card">

              <div className="portfolio-progress-icon">

                <BarChart3 size={25} />

              </div>

              <div className="portfolio-progress-content">

                <h2>
                  Portfolio Completion
                </h2>

                <p>
                  Add at least one item from
                  any section to unlock the
                  assessment.
                </p>

                <div className="portfolio-progress-bar">

                  <div
                    style={{
                      width:
                        `${profilePercentage}%`,
                    }}
                  />

                </div>

              </div>

              <div className="portfolio-progress-number">

                <strong>
                  {completedSections}/4
                </strong>

                <span>
                  sections completed
                </span>

              </div>

              <div className="portfolio-track-box">

                <CheckCircle size={28} />

                <div>

                  <strong>
                    {canTakeAssessment
                      ? "You're on the right track!"
                      : "Complete your career profile"}
                  </strong>

                  <span>
                    {canTakeAssessment
                      ? "Keep adding more information to make your profile stronger."
                      : "Add at least one item before starting your assessment."}
                  </span>

                </div>

              </div>

            </section>

            {/* =================================================
                SKILLS
            ================================================= */}

            <section className="career-section-card">

              <div className="career-section-header">

                <div className="career-section-title">

                  <div className="career-section-icon">
                    <Wrench size={23} />
                  </div>

                  <div>

                    <h2>
                      Skills
                    </h2>

                    <p>
                      Add the technical or soft
                      skills you have.
                    </p>

                  </div>

                </div>

                <button
                  className="career-add-button"
                  onClick={addSkill}
                >
                  <Plus size={18} />
                  Add Skill
                </button>

              </div>

              {activeModal === "skill" &&
                renderInlineForm("skill")}

              {skills.length === 0 ? (

                <div className="career-empty">

                  <Wrench size={28} />

                  <strong>
                    No skills added yet
                  </strong>

                  <span>
                    Add your skills to help the
                    system understand your career
                    strengths.
                  </span>

                </div>

              ) : (

                <div className="career-table-wrapper">

                  <table>

                    <thead>

                      <tr>
                        <th>No.</th>
                        <th>Skill Name</th>
                        <th>Proficiency Level</th>
                        <th>Actions</th>
                      </tr>

                    </thead>

                    <tbody>

                      {skills.map(
                        (item, index) => (
                          <tr
                            key={
                              item.student_skill_id ||
                              index
                            }
                          >

                            <td>
                              {index + 1}
                            </td>

                            <td>
                              {item.skill_name ||
                                item.skill?.skill_name ||
                                "—"}
                            </td>

                            <td>

                              <span className="career-badge blue">
                                {item.proficiency_level ||
                                  "Added"}
                              </span>

                            </td>

                            <td>

                              <div className="career-actions">

                                <button
                                  className="delete-action"
                                  type="button"
                                  onClick={() =>
                                    deleteItem(
                                      "skills",
                                      item.student_skill_id
                                    )
                                  }
                                >
                                  <Trash2 size={16} />
                                </button>

                              </div>

                            </td>

                          </tr>
                        )
                      )}

                    </tbody>

                  </table>

                </div>

              )}

            </section>

            {/* =================================================
                PROJECTS
            ================================================= */}

            <section className="career-section-card">

              <div className="career-section-header">

                <div className="career-section-title">

                  <div className="career-section-icon">
                    <FolderKanban size={23} />
                  </div>

                  <div>

                    <h2>
                      Projects
                    </h2>

                    <p>
                      Showcase your academic or
                      personal projects.
                    </p>

                  </div>

                </div>

                <button
                  className="career-add-button"
                  onClick={addProject}
                >
                  <Plus size={18} />
                  Add Project
                </button>

              </div>

              {activeModal === "project" &&
                renderInlineForm("project")}

              {projects.length === 0 ? (

                <div className="career-empty">

                  <FolderKanban size={28} />

                  <strong>
                    No projects added yet
                  </strong>

                  <span>
                    Add academic, final year or
                    personal projects.
                  </span>

                </div>

              ) : (

                <div className="career-table-wrapper">

                  <table>

                    <thead>

                      <tr>
                        <th>No.</th>
                        <th>Project Name</th>
                        <th>Technologies Used</th>
                        <th>Actions</th>
                      </tr>

                    </thead>

                    <tbody>

                      {projects.map(
                        (item, index) => (
                          <tr
                            key={
                              item.project_id ||
                              index
                            }
                          >

                            <td>
                              {index + 1}
                            </td>

                            <td>
                              {item.project_name}
                            </td>

                            <td>
                              {item.technologies_used ||
                                "—"}
                            </td>

                            <td>

                              <div className="career-actions">

                                <button
                                  className="edit-action"
                                  type="button"
                                  onClick={() =>
                                    openEditModal("project", item)
                                  }
                                >
                                  <Pencil size={16} />
                                </button>

                                <button
                                  className="delete-action"
                                  type="button"
                                  onClick={() =>
                                    deleteItem(
                                      "projects",
                                      item.project_id
                                    )
                                  }
                                >
                                  <Trash2 size={16} />
                                </button>

                              </div>

                            </td>

                          </tr>
                        )
                      )}

                    </tbody>

                  </table>

                </div>

              )}

            </section>

            {/* =================================================
                EXPERIENCE
            ================================================= */}

            <section className="career-section-card">

              <div className="career-section-header">

                <div className="career-section-title">

                  <div className="career-section-icon">
                    <BriefcaseBusiness size={23} />
                  </div>

                  <div>

                    <h2>
                      Working Experience
                    </h2>

                    <p>
                      Add your internship,
                      part-time or full-time
                      working experience.
                    </p>

                  </div>

                </div>

                <button
                  className="career-add-button"
                  onClick={addExperience}
                >
                  <Plus size={18} />
                  Add Experience
                </button>

              </div>

              {activeModal === "experience" &&
                renderInlineForm("experience")}

              {experiences.length === 0 ? (

                <div className="career-empty">

                  <BriefcaseBusiness size={28} />

                  <strong>
                    No working experience added
                  </strong>

                  <span>
                    Internship and part-time
                    experience can also be
                    included.
                  </span>

                </div>

              ) : (

                <div className="career-table-wrapper">

                  <table>

                    <thead>

                      <tr>
                        <th>No.</th>
                        <th>Company Name</th>
                        <th>Position</th>
                        <th>Duration</th>
                        <th>Actions</th>
                      </tr>

                    </thead>

                    <tbody>

                      {experiences.map(
                        (item, index) => (
                          <tr
                            key={
                              item.experience_id ||
                              index
                            }
                          >

                            <td>
                              {index + 1}
                            </td>

                            <td>
                              {item.has_experience === false || item.company_name === "No Experience"
                                ? "No Experience"
                                : item.company_name}
                            </td>

                            <td>
                              {item.has_experience === false || item.company_name === "No Experience"
                                ? "—"
                                : item.position}
                            </td>

                            <td>
                              {item.has_experience === false || item.company_name === "No Experience"
                                ? "—"
                                : item.duration || "—"}
                            </td>

                            <td>

                              <div className="career-actions">

                                <button
                                  className="edit-action"
                                  type="button"
                                  onClick={() =>
                                    openEditModal("experience", item)
                                  }
                                >
                                  <Pencil size={16} />
                                </button>

                                <button
                                  className="delete-action"
                                  type="button"
                                  onClick={() =>
                                    deleteItem(
                                      "experiences",
                                      item.experience_id
                                    )
                                  }
                                >
                                  <Trash2 size={16} />
                                </button>

                              </div>

                            </td>

                          </tr>
                        )
                      )}

                    </tbody>

                  </table>

                </div>

              )}

            </section>

            {/* =================================================
                CERTIFICATIONS
            ================================================= */}

            <section className="career-section-card">

              <div className="career-section-header">

                <div className="career-section-title">

                  <div className="career-section-icon">
                    <Award size={23} />
                  </div>

                  <div>

                    <h2>
                      Certifications
                    </h2>

                    <p>
                      Add your certificates,
                      including participation
                      certificates and Credly
                      badges.
                    </p>

                  </div>

                </div>

                <div className="career-certification-buttons">

                  <button
                    className="career-add-button"
                    onClick={addCertificate}
                  >
                    <Plus size={18} />
                    Add Certificate
                  </button>

                  <button
                    className="career-add-button"
                    onClick={addCredlyBadge}
                  >
                    <Plus size={18} />
                    Add Credly Badge
                  </button>

                </div>

              </div>

              {(activeModal === "certificate" ||
                activeModal === "credly") &&
                renderInlineForm(
                  activeModal
                )}

              {certifications.length === 0 ? (

                <div className="career-empty">

                  <Award size={28} />

                  <strong>
                    No certifications added yet
                  </strong>

                  <span>
                    You can add participation
                    certificates or Credly badges.
                  </span>

                </div>

              ) : (

                <div className="career-table-wrapper">

                  <table>

                    <thead>

                      <tr>
                        <th>No.</th>
                        <th>Certification Name</th>
                        <th>Type</th>
                        <th>Issue Date</th>
                        <th>Credential ID / URL</th>
                        <th>Actions</th>
                      </tr>

                    </thead>

                    <tbody>

                      {certifications.map(
                        (item, index) => (
                          <tr
                            key={
                              item.student_certification_id ||
                              index
                            }
                          >

                            <td>
                              {index + 1}
                            </td>

                            <td>
                              {item.certification_name ||
                                item.certification?.certification_name ||
                                "—"}
                            </td>

                            <td>

                              <span
                                className={
                                  item.certificate_type === "CREDLY" || item.credly_url
                                    ? "career-badge green"
                                    : "career-badge blue"
                                }
                              >
                                {item.certificate_type === "CREDLY" || item.credly_url
                                  ? "Credly"
                                  : "Participation"}
                              </span>

                            </td>

                            <td>
                              {item.issue_date ||
                                "—"}
                            </td>

                            <td>

                              {item.credly_url ? (

                                <a
                                  href={
                                    item.credly_url
                                  }
                                  target="_blank"
                                  rel="noreferrer"
                                  className="credly-link"
                                >
                                  View Credly Badge
                                  <ExternalLink
                                    size={14}
                                  />
                                </a>

                              ) : (

                                "—"

                              )}

                            </td>

                            <td>

                              <div className="career-actions">

                                <button
                                  className="edit-action"
                                  type="button"
                                  onClick={() =>
                                    openEditModal(
                                      item.certificate_type === "CREDLY" || item.credly_url
                                        ? "credly"
                                        : "certificate",
                                      item
                                    )
                                  }
                                >
                                  <Pencil size={16} />
                                </button>

                                <button
                                  className="delete-action"
                                  type="button"
                                  onClick={() =>
                                    deleteItem(
                                      "certifications",
                                      item.student_certification_id
                                    )
                                  }
                                >
                                  <Trash2 size={16} />
                                </button>

                              </div>

                            </td>

                          </tr>
                        )
                      )}

                    </tbody>

                  </table>

                </div>

              )}

            </section>

            {/* =================================================
                ASSESSMENT REQUIREMENT
            ================================================= */}

            <section
              className={
                canTakeAssessment
                  ? "assessment-requirement unlocked"
                  : "assessment-requirement"
              }
            >

              <div className="assessment-requirement-icon">
                <ClipboardCheck size={22} />
              </div>

              <div>

                <strong>
                  Assessment Requirement
                </strong>

                {canTakeAssessment ? (

                  <p>
                    Your career profile has been started.
                    You can now proceed to the career assessment.
                  </p>

                ) : (

                  <p>
                    Add at least one item from Skills, Projects,
                    Working Experience or Certifications to unlock
                    the career assessment.
                  </p>

                )}

              </div>

              {canTakeAssessment && (

                <button
                  type="button"
                  className="assessment-go-button"
                  onClick={() =>
                    navigate("/assessment")
                  }
                  aria-label="Start Career Assessment"
                >
                  <span className="assessment-button-lock" aria-hidden="true">
                    <LockKeyhole className="assessment-lock-icon" size={20} />
                    <UnlockKeyhole className="assessment-unlock-icon" size={20} />
                  </span>

                  <span className="assessment-button-text">
                    Start Assessment
                  </span>

                  <span className="assessment-button-arrow" aria-hidden="true">
                    <ArrowRight size={20} />
                  </span>
                </button>

              )}

                      </section>

            {/* =================================================
                RESUME BUILDER
            ================================================= */}

            <section className="assessment-requirement unlocked">

              <div className="assessment-requirement-icon">
                <FileText size={22} />
              </div>

              <div>
                <strong>
                  Resume Builder
                </strong>

                <p>
                  Create your professional, ATS-friendly resume
                  using your Career Profile information.
                </p>
              </div>

              <button
                type="button"
                className="assessment-go-button"
                onClick={() => navigate("/resume-builder")}
                aria-label="Build My Resume"
              >
                <span className="assessment-button-text">
                  Build My Resume
                </span>

                <span className="assessment-button-arrow">
                  <ArrowRight size={20} />
                </span>
              </button>

            </section>

          </section>

        </div>

      </main>

    </div>
  );
}

export default CareerProfile;