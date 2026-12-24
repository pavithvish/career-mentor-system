
import React, { useEffect, useMemo, useState } from "react";
import {
  Search,
  RefreshCw,
  Plus,
  Pencil,
  Trash2,
  X,
  Layers,
  Code2,
  Database,
  Network,
  Cloud,
  ShieldCheck,
  Palette,
  BarChart3,
  BookOpen,
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Award,
  Target,
  Trophy,
  Settings2,
} from "lucide-react";
import "./AdminCompetencyManagement.css";

const API_BASE_URL = "https://career-mentor-system.onrender.com";

const CATEGORY_OPTIONS = [
  "Programming",
  "Software Engineering",
  "Backend Development",
  "Frontend Development",
  "Database Management",
  "Networking",
  "Cybersecurity",
  "Cloud & DevOps",
  "Data Analytics & AI",
  "UI/UX Design",
];

const CATEGORY_ICONS = {
  Programming: Code2,
  "Software Engineering": BookOpen,
  "Backend Development": Layers,
  "Frontend Development": Palette,
  "Database Management": Database,
  Networking: Network,
  Cybersecurity: ShieldCheck,
  "Cloud & DevOps": Cloud,
  "Data Analytics & AI": BarChart3,
  "UI/UX Design": Palette,
};

const TABS = [
  { id: "competencies", label: "Competencies", icon: Layers },
  { id: "question-scoring", label: "Question Scoring", icon: ClipboardList },
  { id: "competency-scores", label: "Competency Scores", icon: Target },
  { id: "career-mapping", label: "Career Mapping", icon: Settings2 },
  { id: "career-ranking", label: "Career Ranking", icon: Trophy },
];

const EMPTY_COMPETENCY = {
  competency_name: "",
  category: "",
  description: "",
};

const EMPTY_OPTION = {
  question_id: "",
  option_label: "",
  option_text: "",
  technical_score: "",
  management_score: "",
  competency_score: "",
};

const EMPTY_MAPPING = {
  career_id: "",
  competency_id: "",
  required_weight: "",
  required_level: "",
};

function AdminCompetencyManagement({ onBack }) {
  // ------------------------------------------------------------
  // SHARED DATA
  // ------------------------------------------------------------

  const [activeTab, setActiveTab] = useState("competencies");

  const [competencies, setCompetencies] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [questionOptions, setQuestionOptions] = useState([]);
  const [competencyScores, setCompetencyScores] = useState([]);
  const [careers, setCareers] = useState([]);
  const [careerMappings, setCareerMappings] = useState([]);
  const [careerResults, setCareerResults] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // ------------------------------------------------------------
  // SEARCH
  // ------------------------------------------------------------

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState(
    "All Categories"
  );

  // ------------------------------------------------------------
  // MODALS
  // ------------------------------------------------------------

  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState("");
  const [editingRecord, setEditingRecord] = useState(null);

  const [competencyForm, setCompetencyForm] = useState(
    EMPTY_COMPETENCY
  );

  const [optionForm, setOptionForm] = useState(EMPTY_OPTION);
  const [mappingForm, setMappingForm] = useState(EMPTY_MAPPING);

  // ------------------------------------------------------------
  // API REQUEST
  // ------------------------------------------------------------

  const getToken = () => localStorage.getItem("admin_access_token");

  const apiRequest = async (endpoint, options = {}) => {
    const token = getToken();

    if (!token) {
      throw new Error("Admin session not found. Please log in again.");
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        Authorization: `Bearer ${token}`,
        ...options.headers,
      },
    });

    if (response.status === 401 || response.status === 403) {
      localStorage.removeItem("admin_access_token");
      localStorage.removeItem("admin_id");
      window.location.href = "/admin-login";
      throw new Error("Your admin session has expired.");
    }

    if (response.status === 204) return null;

    const responseText = await response.text();
    let data = null;

    if (responseText) {
      try {
        data = JSON.parse(responseText);
      } catch {
        data = responseText;
      }
    }

    if (!response.ok) {
      const detail =
        typeof data === "object" && data?.detail
          ? data.detail
          : "Request failed. Please try again.";

      throw new Error(
        Array.isArray(detail)
          ? detail.map((item) => item.msg).join(", ")
          : detail
      );
    }

    return data;
  };

  // ------------------------------------------------------------
  // LOAD DATA
  // ------------------------------------------------------------

  const loadAllData = async (showLoader = true) => {
    try {
      if (showLoader) setLoading(true);
      setError("");

      const requests = await Promise.allSettled([
        apiRequest("/competencies/"),
        apiRequest("/questions/"),
        apiRequest("/question-options/"),
        apiRequest("/competency-scores/"),
        apiRequest("/careers/"),
        apiRequest("/career-competencies/"),
        apiRequest("/career-results/"),
      ]);

      const [
        competencyResponse,
        questionResponse,
        optionResponse,
        scoreResponse,
        careerResponse,
        mappingResponse,
        resultResponse,
      ] = requests;

      const failures = [];

      const readList = (result, label) => {
        if (result.status === "fulfilled") {
          return Array.isArray(result.value) ? result.value : [];
        }

        failures.push(`${label}: ${result.reason?.message || "Unable to load"}`);
        return [];
      };

      setCompetencies(readList(competencyResponse, "Competencies"));
      setQuestions(readList(questionResponse, "Questions"));
      setQuestionOptions(readList(optionResponse, "Question options"));
      setCompetencyScores(readList(scoreResponse, "Competency scores"));
      setCareers(readList(careerResponse, "Careers"));
      setCareerMappings(readList(mappingResponse, "Career mappings"));
      setCareerResults(readList(resultResponse, "Career results"));

      if (failures.length > 0) {
        setError(
          `Some information could not be loaded. ${failures.join(" | ")}`
        );
      }
    } catch (err) {
      setError(err.message || "Unable to load admin data.");
    } finally {
      if (showLoader) setLoading(false);
    }
  };

  useEffect(() => {
    loadAllData();
    // Initial load only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleRefresh = async () => {
    try {
      setRefreshing(true);
      await loadAllData(false);
      setSuccess("Data refreshed successfully.");
    } finally {
      setRefreshing(false);
    }
  };

  // ------------------------------------------------------------
  // LOOKUP HELPERS
  // ------------------------------------------------------------

  const getCompetencyName = (id) => {
    const item = competencies.find(
      (competency) => Number(competency.competency_id) === Number(id)
    );

    return item?.competency_name || `Competency #${id}`;
  };

  const getCareerName = (id) => {
    const item = careers.find(
      (career) => Number(career.career_id) === Number(id)
    );

    return item?.career_name || `Career #${id}`;
  };

  const getQuestionLabel = (id) => `Question #${id}`;

  const getCategoryIcon = (category) => {
    return CATEGORY_ICONS[category] || Layers;
  };

  const formatNumber = (value, decimals = 2) => {
    if (value === null || value === undefined || value === "") return "—";

    const number = Number(value);

    return Number.isFinite(number) ? number.toFixed(decimals) : "—";
  };

  const toOptionalNumber = (value) => {
    if (value === "" || value === null || value === undefined) return null;

    const number = Number(value);
    return Number.isFinite(number) ? number : null;
  };

  // ------------------------------------------------------------
  // COMPETENCY FILTERS
  // ------------------------------------------------------------

  const filteredCompetencies = useMemo(() => {
    return competencies.filter((item) => {
      const search = searchTerm.trim().toLowerCase();

      const matchesSearch =
        !search ||
        String(item.competency_name || "").toLowerCase().includes(search) ||
        String(item.category || "").toLowerCase().includes(search) ||
        String(item.description || "").toLowerCase().includes(search);

      const matchesCategory =
        selectedCategory === "All Categories" ||
        item.category === selectedCategory;

      return matchesSearch && matchesCategory;
    });
  }, [competencies, searchTerm, selectedCategory]);

  const categoryCounts = useMemo(() => {
    return competencies.reduce((counts, item) => {
      const category = item.category || "Uncategorized";
      counts[category] = (counts[category] || 0) + 1;
      return counts;
    }, {});
  }, [competencies]);

  // ------------------------------------------------------------
  // MODAL HELPERS
  // ------------------------------------------------------------

  const openModal = (type, record = null) => {
    setModalType(type);
    setEditingRecord(record);
    setError("");

    if (type === "competency") {
      setCompetencyForm(
        record
          ? {
              competency_name: record.competency_name || "",
              category: record.category || "",
              description: record.description || "",
            }
          : EMPTY_COMPETENCY
      );
    }

    if (type === "option") {
      setOptionForm(
        record
          ? {
              question_id: String(record.question_id ?? ""),
              option_label: record.option_label || "",
              option_text: record.option_text || "",
              technical_score: record.technical_score ?? "",
              management_score: record.management_score ?? "",
              competency_score: record.competency_score ?? "",
            }
          : EMPTY_OPTION
      );
    }

    if (type === "mapping") {
      setMappingForm(
        record
          ? {
              career_id: String(record.career_id ?? ""),
              competency_id: String(record.competency_id ?? ""),
              required_weight: String(record.required_weight ?? ""),
              required_level: record.required_level || "",
            }
          : EMPTY_MAPPING
      );
    }

    setShowModal(true);
  };

  const closeModal = () => {
    if (saving) return;

    setShowModal(false);
    setModalType("");
    setEditingRecord(null);
    setError("");
  };

  // ------------------------------------------------------------
  // COMPETENCY CRUD
  // ------------------------------------------------------------

  const handleCompetencySubmit = async (event) => {
    event.preventDefault();

    const competencyName = competencyForm.competency_name.trim();
    const category = competencyForm.category.trim();

    if (!competencyName || !category) {
      setError("Please enter the competency name and category.");
      return;
    }

    if (competencyName.length > 150) {
      setError("Competency name cannot exceed 150 characters.");
      return;
    }

    if (category.length > 100) {
      setError("Category cannot exceed 100 characters.");
      return;
    }

    const payload = {
      competency_name: competencyName,
      category,
      description: competencyForm.description.trim() || null,
    };

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      if (editingRecord) {
        await apiRequest(
          `/competencies/${editingRecord.competency_id}`,
          {
            method: "PUT",
            body: JSON.stringify(payload),
          }
        );
        setSuccess("Competency updated successfully.");
      } else {
        await apiRequest("/competencies/", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setSuccess("Competency added successfully.");
      }

      closeModal();
      await loadAllData(false);
    } catch (err) {
      setError(err.message || "Unable to save competency.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCompetency = async (competency) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${competency.competency_name}"?`
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await apiRequest(
        `/competencies/${competency.competency_id}`,
        { method: "DELETE" }
      );

      setSuccess("Competency deleted successfully.");
      await loadAllData(false);
    } catch (err) {
      setError(
        err.message ||
          "Unable to delete competency. It may be linked to other records."
      );
    }
  };

  // ------------------------------------------------------------
  // QUESTION OPTION CRUD
  // ------------------------------------------------------------

  const handleOptionSubmit = async (event) => {
    event.preventDefault();

    const questionId = Number(optionForm.question_id);
    const optionLabel = optionForm.option_label.trim();
    const optionText = optionForm.option_text.trim();

    if (!questionId || !optionLabel || !optionText) {
      setError("Please complete the question, option label and option text.");
      return;
    }

    const payload = {
      question_id: questionId,
      option_label: optionLabel,
      option_text: optionText,
      technical_score: toOptionalNumber(optionForm.technical_score),
      management_score: toOptionalNumber(optionForm.management_score),
      competency_score: toOptionalNumber(optionForm.competency_score),
    };

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      if (editingRecord) {
        await apiRequest(`/question-options/${editingRecord.option_id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        setSuccess("Question option updated successfully.");
      } else {
        await apiRequest("/question-options/", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setSuccess("Question option added successfully.");
      }

      closeModal();
      await loadAllData(false);
    } catch (err) {
      setError(err.message || "Unable to save question option.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteOption = async (option) => {
    const confirmed = window.confirm(
      `Delete option "${option.option_label}"?`
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await apiRequest(`/question-options/${option.option_id}`, {
        method: "DELETE",
      });

      setSuccess("Question option deleted successfully.");
      await loadAllData(false);
    } catch (err) {
      setError(err.message || "Unable to delete question option.");
    }
  };

  // ------------------------------------------------------------
  // CAREER COMPETENCY MAPPING CRUD
  // ------------------------------------------------------------

  const handleMappingSubmit = async (event) => {
    event.preventDefault();

    const careerId = Number(mappingForm.career_id);
    const competencyId = Number(mappingForm.competency_id);
    const weight = Number(mappingForm.required_weight);
    const requiredLevel = mappingForm.required_level.trim();

    if (!careerId || !competencyId || !requiredLevel) {
      setError("Please complete all career mapping fields.");
      return;
    }

    if (
      mappingForm.required_weight === "" ||
      !Number.isFinite(weight) ||
      weight < 0
    ) {
      setError("Required weight must be a valid number greater than or equal to 0.");
      return;
    }

    const payload = {
      career_id: careerId,
      competency_id: competencyId,
      required_weight: weight,
      required_level: requiredLevel,
    };

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      if (editingRecord) {
        // The supplied CareerCompetencyUpdate schema only allows
        // required_weight and required_level to be updated.
        await apiRequest(
          `/career-competencies/${editingRecord.career_competency_id}`,
          {
            method: "PUT",
            body: JSON.stringify({
              required_weight: weight,
              required_level: requiredLevel,
            }),
          }
        );

        setSuccess("Career competency mapping updated successfully.");
      } else {
        await apiRequest("/career-competencies/", {
          method: "POST",
          body: JSON.stringify(payload),
        });

        setSuccess("Career competency mapping added successfully.");
      }

      closeModal();
      await loadAllData(false);
    } catch (err) {
      setError(err.message || "Unable to save career mapping.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteMapping = async (mapping) => {
    const confirmed = window.confirm(
      `Delete the mapping for ${getCareerName(mapping.career_id)} and ${getCompetencyName(mapping.competency_id)}?`
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await apiRequest(
        `/career-competencies/${mapping.career_competency_id}`,
        { method: "DELETE" }
      );

      setSuccess("Career competency mapping deleted successfully.");
      await loadAllData(false);
    } catch (err) {
      setError(err.message || "Unable to delete career mapping.");
    }
  };

  // ------------------------------------------------------------
  // FORM INPUT HANDLERS
  // ------------------------------------------------------------

  const handleFormChange = (event, setter) => {
    const { name, value } = event.target;

    setter((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleModalSubmit = (event) => {
    if (modalType === "competency") {
      return handleCompetencySubmit(event);
    }

    if (modalType === "option") {
      return handleOptionSubmit(event);
    }

    if (modalType === "mapping") {
      return handleMappingSubmit(event);
    }
  };

  // ------------------------------------------------------------
  // RENDER: COMPETENCIES
  // ------------------------------------------------------------

  const renderCompetencies = () => (
    <>
      <div className="acm-stats-grid">
        <div className="acm-stat-card">
          <div className="acm-stat-icon acm-icon-teal">
            <Layers size={22} />
          </div>
          <div>
            <span>Total Competencies</span>
            <strong>{competencies.length}</strong>
          </div>
        </div>

        <div className="acm-stat-card">
          <div className="acm-stat-icon acm-icon-blue">
            <BookOpen size={22} />
          </div>
          <div>
            <span>Categories Used</span>
            <strong>{Object.keys(categoryCounts).length}</strong>
          </div>
        </div>

        <div className="acm-stat-card">
          <div className="acm-stat-icon acm-icon-purple">
            <Search size={22} />
          </div>
          <div>
            <span>Search Results</span>
            <strong>{filteredCompetencies.length}</strong>
          </div>
        </div>
      </div>

      <section className="acm-category-section">
        <div className="acm-section-heading">
          <h2>Competency Categories</h2>
          <p>Overview of competency areas in your framework.</p>
        </div>

        <div className="acm-category-grid">
          {Object.entries(categoryCounts).map(([category, count]) => {
            const Icon = getCategoryIcon(category);

            return (
              <button
                type="button"
                className={`acm-category-card ${
                  selectedCategory === category ? "selected" : ""
                }`}
                key={category}
                onClick={() =>
                  setSelectedCategory(
                    selectedCategory === category
                      ? "All Categories"
                      : category
                  )
                }
              >
                <div className="acm-category-icon">
                  <Icon size={19} />
                </div>
                <div className="acm-category-info">
                  <strong>{category}</strong>
                  <span>
                    {count} {count === 1 ? "competency" : "competencies"}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <section className="acm-content-card">
        <div className="acm-content-heading">
          <h2>Competency List</h2>
          <p>View, add, update and manage competency information.</p>
        </div>

        <div className="acm-toolbar">
          <div className="acm-search-box">
            <Search size={18} />
            <input
              type="text"
              placeholder="Search competencies..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
          </div>

          <select
            className="acm-category-filter"
            value={selectedCategory}
            onChange={(event) => setSelectedCategory(event.target.value)}
          >
            <option value="All Categories">All Categories</option>
            {Object.keys(categoryCounts)
              .sort()
              .map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
          </select>

          <button
            type="button"
            className="acm-add-button"
            onClick={() => openModal("competency")}
          >
            <Plus size={17} />
            Add Competency
          </button>
        </div>

        <div className="acm-table-wrapper">
          <table className="acm-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>COMPETENCY NAME</th>
                <th>CATEGORY</th>
                <th>DESCRIPTION</th>
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="5" className="acm-empty-state">
                    Loading competencies...
                  </td>
                </tr>
              ) : filteredCompetencies.length === 0 ? (
                <tr>
                  <td colSpan="5" className="acm-empty-state">
                    No competencies found.
                  </td>
                </tr>
              ) : (
                filteredCompetencies.map((competency) => {
                  const Icon = getCategoryIcon(competency.category);

                  return (
                    <tr key={competency.competency_id}>
                      <td className="acm-id-cell">
                        #{competency.competency_id}
                      </td>
                      <td>
                        <div className="acm-name-cell">
                          <div className="acm-row-icon">
                            <Icon size={17} />
                          </div>
                          <strong>{competency.competency_name}</strong>
                        </div>
                      </td>
                      <td>
                        <span className="acm-category-badge">
                          {competency.category}
                        </span>
                      </td>
                      <td>
                        <span
                          className="acm-description"
                          title={competency.description || ""}
                        >
                          {competency.description || "No description provided"}
                        </span>
                      </td>
                      <td>
                        <div className="acm-actions">
                          <button
                            type="button"
                            className="acm-action-button"
                            title="Edit competency"
                            onClick={() => openModal("competency", competency)}
                          >
                            <Pencil size={16} />
                          </button>
                          <button
                            type="button"
                            className="acm-action-button acm-delete-button"
                            title="Delete competency"
                            onClick={() => handleDeleteCompetency(competency)}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="acm-table-footer">
          Showing {filteredCompetencies.length} of {competencies.length} competencies
        </div>
      </section>
    </>
  );

  // ------------------------------------------------------------
  // RENDER: QUESTION SCORING
  // ------------------------------------------------------------

  const renderQuestionScoring = () => (
    <section className="acm-content-card">
      <div className="acm-content-heading">
        <h2>Question Scoring</h2>
        <p>
          Configure the scores assigned to each answer option in the assessment.
        </p>
      </div>

      <div className="acm-info-note">
        <AlertCircle size={17} />
        <span>
          Technical and management scores are used for career orientation.
          Competency scores are used in competency assessment.
        </span>
      </div>

      <div className="acm-toolbar">
        <div className="acm-search-box">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search option, label or question ID..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
          />
        </div>

        <button
          type="button"
          className="acm-add-button"
          onClick={() => openModal("option")}
        >
          <Plus size={17} />
          Add Question Option
        </button>
      </div>

      <div className="acm-table-wrapper">
        <table className="acm-table acm-wide-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>QUESTION</th>
              <th>OPTION</th>
              <th>OPTION TEXT</th>
              <th>TECHNICAL</th>
              <th>MANAGEMENT</th>
              <th>COMPETENCY</th>
              <th>ACTIONS</th>
            </tr>
          </thead>
          <tbody>
            {questionOptions
              .filter((option) => {
                const search = searchTerm.trim().toLowerCase();

                return (
                  !search ||
                  String(option.option_id).includes(search) ||
                  String(option.question_id).includes(search) ||
                  String(option.option_label || "").toLowerCase().includes(search) ||
                  String(option.option_text || "").toLowerCase().includes(search)
                );
              })
              .map((option) => (
                <tr key={option.option_id}>
                  <td className="acm-id-cell">#{option.option_id}</td>
                  <td>{getQuestionLabel(option.question_id)}</td>
                  <td>
                    <span className="acm-category-badge">
                      {option.option_label}
                    </span>
                  </td>
                  <td>
                    <span className="acm-description" title={option.option_text}>
                      {option.option_text}
                    </span>
                  </td>
                  <td>{option.technical_score ?? "—"}</td>
                  <td>{option.management_score ?? "—"}</td>
                  <td>{option.competency_score ?? "—"}</td>
                  <td>
                    <div className="acm-actions">
                      <button
                        type="button"
                        className="acm-action-button"
                        title="Edit option"
                        onClick={() => openModal("option", option)}
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        type="button"
                        className="acm-action-button acm-delete-button"
                        title="Delete option"
                        onClick={() => handleDeleteOption(option)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

            {!loading && questionOptions.length === 0 && (
              <tr>
                <td colSpan="8" className="acm-empty-state">
                  No question options found.
                </td>
              </tr>
            )}

            {loading && (
              <tr>
                <td colSpan="8" className="acm-empty-state">
                  Loading question options...
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="acm-table-footer">
        {questionOptions.length} question options
      </div>
    </section>
  );

  // ------------------------------------------------------------
  // RENDER: COMPETENCY SCORES
  // ------------------------------------------------------------

  const renderCompetencyScores = () => (
    <section className="acm-content-card">
      <div className="acm-content-heading">
        <h2>Generated Competency Scores</h2>
        <p>
          View competency scores calculated from students' completed assessments.
        </p>
      </div>

      <div className="acm-info-note">
        <AlertCircle size={17} />
        <span>
          These scores are generated by the DSS assessment process. This section
          is read-only and does not manually change student results.
        </span>
      </div>

      <div className="acm-toolbar">
        <div className="acm-search-box">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search by attempt or competency..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
          />
        </div>
      </div>

      <div className="acm-table-wrapper">
        <table className="acm-table">
          <thead>
            <tr>
              <th>SCORE ID</th>
              <th>ATTEMPT ID</th>
              <th>COMPETENCY</th>
              <th>COMPETENCY ID</th>
              <th>SCORE</th>
            </tr>
          </thead>
          <tbody>
            {competencyScores
              .filter((score) => {
                const search = searchTerm.trim().toLowerCase();

                return (
                  !search ||
                  String(score.attempt_id).includes(search) ||
                  String(score.competency_id).includes(search) ||
                  getCompetencyName(score.competency_id)
                    .toLowerCase()
                    .includes(search)
                );
              })
              .map((score) => (
                <tr key={score.competency_score_id}>
                  <td className="acm-id-cell">
                    {score.competency_score_id}
                  </td>
                  <td>{score.attempt_id}</td>
                  <td>
                    <strong>{getCompetencyName(score.competency_id)}</strong>
                  </td>
                  <td>{score.competency_id}</td>
                  <td>
                    <span className="acm-score-value">
                      {formatNumber(score.score)}
                    </span>
                  </td>
                </tr>
              ))}

            {!loading && competencyScores.length === 0 && (
              <tr>
                <td colSpan="5" className="acm-empty-state">
                  No generated competency scores found yet.
                </td>
              </tr>
            )}

            {loading && (
              <tr>
                <td colSpan="5" className="acm-empty-state">
                  Loading competency scores...
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="acm-table-footer">
        {competencyScores.length} generated competency score records
      </div>
    </section>
  );

  // ------------------------------------------------------------
  // RENDER: CAREER MAPPING
  // ------------------------------------------------------------

  const renderCareerMapping = () => (
    <section className="acm-content-card">
      <div className="acm-content-heading">
        <h2>Career Competency Mapping</h2>
        <p>
          Define which competencies are important for each career and configure
          their required weights and levels.
        </p>
      </div>

      <div className="acm-info-note">
        <AlertCircle size={17} />
        <span>
          The DSS currently uses required_weight in its suitability calculation.
          The required_level value is stored but is not currently used in the
          calculation.
        </span>
      </div>

      <div className="acm-toolbar">
        <div className="acm-search-box">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search career or competency..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
          />
        </div>

        <button
          type="button"
          className="acm-add-button"
          onClick={() => openModal("mapping")}
          disabled={careers.length === 0 || competencies.length === 0}
        >
          <Plus size={17} />
          Add Career Mapping
        </button>
      </div>

      <div className="acm-table-wrapper">
        <table className="acm-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>CAREER</th>
              <th>COMPETENCY</th>
              <th>WEIGHT</th>
              <th>REQUIRED LEVEL</th>
              <th>ACTIONS</th>
            </tr>
          </thead>
          <tbody>
            {careerMappings
              .filter((mapping) => {
                const search = searchTerm.trim().toLowerCase();

                return (
                  !search ||
                  getCareerName(mapping.career_id).toLowerCase().includes(search) ||
                  getCompetencyName(mapping.competency_id)
                    .toLowerCase()
                    .includes(search) ||
                  String(mapping.career_id).includes(search) ||
                  String(mapping.competency_id).includes(search)
                );
              })
              .map((mapping) => (
                <tr key={mapping.career_competency_id}>
                  <td className="acm-id-cell">
                    {mapping.career_competency_id}
                  </td>
                  <td>
                    <strong>{getCareerName(mapping.career_id)}</strong>
                  </td>
                  <td>{getCompetencyName(mapping.competency_id)}</td>
                  <td>{formatNumber(mapping.required_weight)}</td>
                  <td>
                    <span className="acm-level-badge">
                      {mapping.required_level}
                    </span>
                  </td>
                  <td>
                    <div className="acm-actions">
                      <button
                        type="button"
                        className="acm-action-button"
                        title="Edit mapping"
                        onClick={() => openModal("mapping", mapping)}
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        type="button"
                        className="acm-action-button acm-delete-button"
                        title="Delete mapping"
                        onClick={() => handleDeleteMapping(mapping)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

            {!loading && careerMappings.length === 0 && (
              <tr>
                <td colSpan="6" className="acm-empty-state">
                  No career competency mappings found.
                </td>
              </tr>
            )}

            {loading && (
              <tr>
                <td colSpan="6" className="acm-empty-state">
                  Loading career mappings...
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="acm-table-footer">
        {careerMappings.length} career competency mappings
      </div>
    </section>
  );

  // ------------------------------------------------------------
  // RENDER: CAREER RANKING
  // ------------------------------------------------------------

  const renderCareerRanking = () => (
    <section className="acm-content-card">
      <div className="acm-content-heading">
        <h2>Career Ranking Results</h2>
        <p>
          View the career recommendations and suitability scores generated by
          the DSS.
        </p>
      </div>

      <div className="acm-info-note">
        <AlertCircle size={17} />
        <span>
          Ranking results are generated when a student completes an assessment.
          This section is read-only.
        </span>
      </div>

      <div className="acm-toolbar">
        <div className="acm-search-box">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search by attempt or career..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
          />
        </div>
      </div>

      <div className="acm-table-wrapper">
        <table className="acm-table">
          <thead>
            <tr>
              <th>RESULT ID</th>
              <th>ATTEMPT ID</th>
              <th>CAREER</th>
              <th>CAREER ID</th>
              <th>SUITABILITY SCORE</th>
              <th>RANK</th>
            </tr>
          </thead>
          <tbody>
            {careerResults
              .filter((result) => {
                const search = searchTerm.trim().toLowerCase();

                return (
                  !search ||
                  String(result.attempt_id).includes(search) ||
                  String(result.career_id).includes(search) ||
                  getCareerName(result.career_id).toLowerCase().includes(search)
                );
              })
              .map((result) => (
                <tr key={result.career_result_id}>
                  <td className="acm-id-cell">
                    {result.career_result_id}
                  </td>
                  <td>{result.attempt_id}</td>
                  <td>
                    <strong>{getCareerName(result.career_id)}</strong>
                  </td>
                  <td>{result.career_id}</td>
                  <td>
                    <span className="acm-score-value">
                      {formatNumber(result.suitability_score)}%
                    </span>
                  </td>
                  <td>
                    <span className="acm-rank-badge">
                      {result.recommendation_rank}
                    </span>
                  </td>
                </tr>
              ))}

            {!loading && careerResults.length === 0 && (
              <tr>
                <td colSpan="6" className="acm-empty-state">
                  No career ranking results found yet.
                </td>
              </tr>
            )}

            {loading && (
              <tr>
                <td colSpan="6" className="acm-empty-state">
                  Loading career ranking results...
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="acm-table-footer">
        {careerResults.length} career ranking records
      </div>
    </section>
  );

  // ------------------------------------------------------------
  // MODAL CONTENT
  // ------------------------------------------------------------

  const renderModal = () => {
    if (!showModal) return null;

    const modalTitles = {
      competency: editingRecord ? "Edit Competency" : "Add Competency",
      option: editingRecord ? "Edit Question Option" : "Add Question Option",
      mapping: editingRecord
        ? "Edit Career Mapping"
        : "Add Career Mapping",
    };

    return (
      <div className="acm-modal-overlay" onMouseDown={closeModal}>
        <div
          className="acm-modal"
          onMouseDown={(event) => event.stopPropagation()}
        >
          <div className="acm-modal-header">
            <div>
              <span className="acm-eyebrow">ADMIN CONFIGURATION</span>
              <h2>{modalTitles[modalType]}</h2>
              <p>Enter the information below.</p>
            </div>

            <button
              type="button"
              className="acm-modal-close"
              onClick={closeModal}
              disabled={saving}
            >
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleModalSubmit}>
            {modalType === "competency" && (
              <>
                <div className="acm-form-group">
                  <label htmlFor="competency_name">
                    Competency Name <span>*</span>
                  </label>
                  <input
                    id="competency_name"
                    name="competency_name"
                    type="text"
                    maxLength={150}
                    placeholder="e.g. Programming"
                    value={competencyForm.competency_name}
                    onChange={(event) =>
                      handleFormChange(event, setCompetencyForm)
                    }
                    required
                  />
                  <small>Maximum 150 characters.</small>
                </div>

                <div className="acm-form-group">
                  <label htmlFor="category">
                    Category <span>*</span>
                  </label>
                  <input
                    id="category"
                    name="category"
                    type="text"
                    list="acm-category-options"
                    maxLength={100}
                    placeholder="Select or enter a category"
                    value={competencyForm.category}
                    onChange={(event) =>
                      handleFormChange(event, setCompetencyForm)
                    }
                    required
                  />
                  <datalist id="acm-category-options">
                    {CATEGORY_OPTIONS.map((category) => (
                      <option key={category} value={category} />
                    ))}
                  </datalist>
                  <small>Choose an existing category or enter a new one.</small>
                </div>

                <div className="acm-form-group">
                  <label htmlFor="description">Description</label>
                  <textarea
                    id="description"
                    name="description"
                    rows={4}
                    placeholder="Describe the competency and its purpose..."
                    value={competencyForm.description}
                    onChange={(event) =>
                      handleFormChange(event, setCompetencyForm)
                    }
                  />
                  <small>This field is optional.</small>
                </div>
              </>
            )}

            {modalType === "option" && (
              <>
                <div className="acm-form-group">
                  <label htmlFor="question_id">
                    Assessment Question <span>*</span>
                  </label>
                  <select
                    id="question_id"
                    name="question_id"
                    value={optionForm.question_id}
                    onChange={(event) =>
                      handleFormChange(event, setOptionForm)
                    }
                    required
                  >
                    <option value="">Select question</option>
                    {questions.map((question) => (
                      <option
                        key={question.question_id}
                        value={question.question_id}
                      >
                        {getQuestionLabel(question.question_id)}
                      </option>
                    ))}
                  </select>
                  {questions.length === 0 && (
                    <small>No questions were returned by `/questions/`.</small>
                  )}
                </div>

                <div className="acm-form-group">
                  <label htmlFor="option_label">
                    Option Label <span>*</span>
                  </label>
                  <input
                    id="option_label"
                    name="option_label"
                    type="text"
                    placeholder="e.g. A"
                    value={optionForm.option_label}
                    onChange={(event) =>
                      handleFormChange(event, setOptionForm)
                    }
                    required
                  />
                </div>

                <div className="acm-form-group">
                  <label htmlFor="option_text">
                    Option Text <span>*</span>
                  </label>
                  <textarea
                    id="option_text"
                    name="option_text"
                    rows={3}
                    placeholder="Enter the answer option..."
                    value={optionForm.option_text}
                    onChange={(event) =>
                      handleFormChange(event, setOptionForm)
                    }
                    required
                  />
                </div>

                <div className="acm-form-grid">
                  <div className="acm-form-group">
                    <label htmlFor="technical_score">Technical Score</label>
                    <input
                      id="technical_score"
                      name="technical_score"
                      type="number"
                      step="1"
                      value={optionForm.technical_score}
                      onChange={(event) =>
                        handleFormChange(event, setOptionForm)
                      }
                    />
                    <small>Optional integer score.</small>
                  </div>

                  <div className="acm-form-group">
                    <label htmlFor="management_score">Management Score</label>
                    <input
                      id="management_score"
                      name="management_score"
                      type="number"
                      step="1"
                      value={optionForm.management_score}
                      onChange={(event) =>
                        handleFormChange(event, setOptionForm)
                      }
                    />
                    <small>Optional integer score.</small>
                  </div>
                </div>

                <div className="acm-form-group">
                  <label htmlFor="competency_score">Competency Score</label>
                  <input
                    id="competency_score"
                    name="competency_score"
                    type="number"
                    step="1"
                    value={optionForm.competency_score}
                    onChange={(event) =>
                      handleFormChange(event, setOptionForm)
                    }
                  />
                  <small>Optional integer score.</small>
                </div>
              </>
            )}

            {modalType === "mapping" && (
              <>
                <div className="acm-form-group">
                  <label htmlFor="career_id">
                    Career <span>*</span>
                  </label>
                  <select
                    id="career_id"
                    name="career_id"
                    value={mappingForm.career_id}
                    onChange={(event) =>
                      handleFormChange(event, setMappingForm)
                    }
                    disabled={Boolean(editingRecord)}
                    required
                  >
                    <option value="">Select career</option>
                    {careers.map((career) => (
                      <option
                        key={career.career_id}
                        value={career.career_id}
                      >
                        {career.career_name}
                      </option>
                    ))}
                  </select>
                  {editingRecord && (
                    <small>
                      Career cannot be changed when editing this mapping.
                    </small>
                  )}
                </div>

                <div className="acm-form-group">
                  <label htmlFor="competency_id">
                    Competency <span>*</span>
                  </label>
                  <select
                    id="competency_id"
                    name="competency_id"
                    value={mappingForm.competency_id}
                    onChange={(event) =>
                      handleFormChange(event, setMappingForm)
                    }
                    disabled={Boolean(editingRecord)}
                    required
                  >
                    <option value="">Select competency</option>
                    {competencies.map((competency) => (
                      <option
                        key={competency.competency_id}
                        value={competency.competency_id}
                      >
                        {competency.competency_name}
                      </option>
                    ))}
                  </select>
                  {editingRecord && (
                    <small>
                      Competency cannot be changed when editing this mapping.
                    </small>
                  )}
                </div>

                <div className="acm-form-group">
                  <label htmlFor="required_weight">
                    Required Weight <span>*</span>
                  </label>
                  <input
                    id="required_weight"
                    name="required_weight"
                    type="number"
                    min="0"
                    step="any"
                    placeholder="e.g. 2.0"
                    value={mappingForm.required_weight}
                    onChange={(event) =>
                      handleFormChange(event, setMappingForm)
                    }
                    required
                  />
                  <small>
                    The DSS uses this value when calculating career suitability.
                  </small>
                </div>

                <div className="acm-form-group">
                  <label htmlFor="required_level">
                    Required Level <span>*</span>
                  </label>
                  <input
                    id="required_level"
                    name="required_level"
                    type="text"
                    placeholder="e.g. Beginner, Intermediate, Advanced"
                    value={mappingForm.required_level}
                    onChange={(event) =>
                      handleFormChange(event, setMappingForm)
                    }
                    required
                  />
                  <small>
                    Stored as a career requirement; it is not currently used in
                    the DSS suitability calculation.
                  </small>
                </div>
              </>
            )}

            {error && (
              <div className="acm-modal-error">
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

            <div className="acm-modal-actions">
              <button
                type="button"
                className="acm-cancel-button"
                onClick={closeModal}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="acm-save-button"
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : editingRecord
                  ? "Save Changes"
                  : "Add Record"}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  };

  // ------------------------------------------------------------
  // MAIN PAGE
  // ------------------------------------------------------------

  const activeTabInfo = TABS.find((tab) => tab.id === activeTab);

  return (
    <div className="acm-page">
      <div className="acm-page-header">
        <div>
          <div className="acm-eyebrow">CAREER MENTOR SYSTEM</div>
          <h1>Competency, Scoring &amp; Ranking</h1>
          <p>
            Manage assessment competencies, scoring configuration and career
            recommendation data.
          </p>
        </div>

        <button
          className="acm-refresh-button"
          onClick={handleRefresh}
          disabled={loading || refreshing}
          type="button"
        >
          <RefreshCw
            size={16}
            className={loading || refreshing ? "acm-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {success && (
        <div className="acm-alert acm-alert-success">
          <CheckCircle2 size={17} />
          <span>{success}</span>
          <button onClick={() => setSuccess("")} type="button">
            <X size={16} />
          </button>
        </div>
      )}

      {error && !showModal && (
        <div className="acm-alert acm-alert-error">
          <AlertCircle size={17} />
          <span>{error}</span>
          <button onClick={() => setError("")} type="button">
            <X size={16} />
          </button>
        </div>
      )}

      <div className="acm-overview-grid">
        <div className="acm-overview-card">
          <div className="acm-overview-icon acm-icon-teal">
            <Layers size={20} />
          </div>
          <div>
            <span>Competencies</span>
            <strong>{competencies.length}</strong>
          </div>
        </div>

        <div className="acm-overview-card">
          <div className="acm-overview-icon acm-icon-blue">
            <ClipboardList size={20} />
          </div>
          <div>
            <span>Question Options</span>
            <strong>{questionOptions.length}</strong>
          </div>
        </div>

        <div className="acm-overview-card">
          <div className="acm-overview-icon acm-icon-purple">
            <Settings2 size={20} />
          </div>
          <div>
            <span>Career Mappings</span>
            <strong>{careerMappings.length}</strong>
          </div>
        </div>

        <div className="acm-overview-card">
          <div className="acm-overview-icon acm-icon-orange">
            <Trophy size={20} />
          </div>
          <div>
            <span>Career Results</span>
            <strong>{careerResults.length}</strong>
          </div>
        </div>
      </div>

      <nav className="acm-tabs" aria-label="Competency administration sections">
        {TABS.map((tab) => {
          const Icon = tab.icon;

          return (
            <button
              type="button"
              key={tab.id}
              className={`acm-tab ${
                activeTab === tab.id ? "active" : ""
              }`}
              onClick={() => {
                setActiveTab(tab.id);
                setSearchTerm("");
                setError("");
              }}
            >
              <Icon size={17} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="acm-active-section">
        <div className="acm-active-section-heading">
          <div>
            <span className="acm-eyebrow">MANAGEMENT SECTION</span>
            <h2>{activeTabInfo?.label}</h2>
          </div>
        </div>

        {activeTab === "competencies" && renderCompetencies()}
        {activeTab === "question-scoring" && renderQuestionScoring()}
        {activeTab === "competency-scores" && renderCompetencyScores()}
        {activeTab === "career-mapping" && renderCareerMapping()}
        {activeTab === "career-ranking" && renderCareerRanking()}
      </div>

      {renderModal()}
    </div>
  );
}

export default AdminCompetencyManagement;
