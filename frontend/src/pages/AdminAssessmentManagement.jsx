
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  Plus,
  RefreshCw,
  Pencil,
  Trash2,
  X,
  FileQuestion,
  ListChecks,
  CheckCircle2,
  Layers,
  AlertCircle,
  Save,
  Eye,
} from "lucide-react";
import "./AdminAssessmentManagement.css";

const API_BASE_URL = "https://career-mentor-system.onrender.com";

const emptyQuestion = {
  section: "A",
  difficulty: "Easy",
  scenario: "",
  question_text: "",
  status: "Active",
};

const createEmptyOptions = () =>
  ["A", "B", "C", "D"].map((label) => ({
    option_label: label,
    option_text: "",
    technical_score: 0,
    management_score: 0,
    competency_score: 0,
  }));

function AdminAssessmentManagement() {
  const navigate = useNavigate();

  const [questions, setQuestions] = useState([]);
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState("");
  const [sectionFilter, setSectionFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [difficultyFilter, setDifficultyFilter] = useState("all");

  const [questionModal, setQuestionModal] = useState(false);
  const [viewingQuestion, setViewingQuestion] = useState(null);
  const [editingQuestion, setEditingQuestion] = useState(null);

  const [questionForm, setQuestionForm] = useState(emptyQuestion);
  const [editQuestionOptions, setEditQuestionOptions] = useState([]);
  const [newQuestionOptions, setNewQuestionOptions] =
    useState(createEmptyOptions());

  const [notice, setNotice] = useState({
    type: "",
    message: "",
  });

  // --------------------------------------------------
  // AUTHENTICATION
  // --------------------------------------------------

  const getToken = useCallback(() => {
    return localStorage.getItem("admin_access_token");
  }, []);

  const handleLogout = useCallback(() => {
    localStorage.removeItem("admin_access_token");
    localStorage.removeItem("admin_id");
    navigate("/admin-login", { replace: true });
  }, [navigate]);

  // --------------------------------------------------
  // API REQUEST HELPER
  // --------------------------------------------------

  const apiRequest = useCallback(
    async (endpoint, requestOptions = {}) => {
      const token = getToken();

      if (!token) {
        handleLogout();
        throw new Error("Administrator session not found.");
      }

      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...requestOptions,
        headers: {
          ...(requestOptions.body
            ? { "Content-Type": "application/json" }
            : {}),
          Authorization: `Bearer ${token}`,
          ...(requestOptions.headers || {}),
        },
      });

      if (response.status === 401 || response.status === 403) {
        handleLogout();
        throw new Error(
          "Administrator session expired or access denied."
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
            `Request failed (${response.status}).`
        );
      }

      return data;
    },
    [getToken, handleLogout]
  );

  // --------------------------------------------------
  // LOAD QUESTIONS AND THEIR OPTIONS
  // --------------------------------------------------

  const loadData = useCallback(async () => {
    setLoading(true);
    setNotice({ type: "", message: "" });

    try {
      const [questionData, optionData] = await Promise.all([
        apiRequest("/questions/"),
        apiRequest("/question-options/"),
      ]);

      setQuestions(Array.isArray(questionData) ? questionData : []);
      setOptions(Array.isArray(optionData) ? optionData : []);
    } catch (error) {
      setNotice({
        type: "error",
        message: error.message || "Unable to load assessment data.",
      });
    } finally {
      setLoading(false);
    }
  }, [apiRequest]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // --------------------------------------------------
  // QUESTION STATISTICS
  // --------------------------------------------------

  const activeQuestions = questions.filter(
    (question) =>
      String(question.status).toLowerCase() === "active"
  );

  const sectionAQuestions = questions.filter(
    (question) =>
      String(question.section).toUpperCase() === "A"
  );

  const sectionBQuestions = questions.filter(
    (question) =>
      String(question.section).toUpperCase() === "B"
  );

  // --------------------------------------------------
  // FILTER QUESTIONS
  // --------------------------------------------------

  const filteredQuestions = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return questions.filter((question) => {
      const matchesSearch =
        !keyword ||
        String(question.question_text || "")
          .toLowerCase()
          .includes(keyword) ||
        String(question.scenario || "")
          .toLowerCase()
          .includes(keyword) ||
        String(question.question_id).includes(keyword);

      const matchesSection =
        sectionFilter === "all" ||
        String(question.section).toUpperCase() === sectionFilter;

      const matchesStatus =
        statusFilter === "all" ||
        String(question.status).toLowerCase() ===
          statusFilter.toLowerCase();

      const matchesDifficulty =
        difficultyFilter === "all" ||
        String(question.difficulty).toLowerCase() ===
          difficultyFilter.toLowerCase();

      return (
        matchesSearch &&
        matchesSection &&
        matchesStatus &&
        matchesDifficulty
      );
    });
  }, [
    questions,
    search,
    sectionFilter,
    statusFilter,
    difficultyFilter,
  ]);

  // --------------------------------------------------
  // NOTIFICATIONS
  // --------------------------------------------------

  const showNotice = (type, message) => {
    setNotice({ type, message });
  };

  const closeNotice = () => {
    setNotice({ type: "", message: "" });
  };

  // --------------------------------------------------
  // GET QUESTION OPTIONS
  // --------------------------------------------------

  const getQuestionOptions = (questionId) => {
    return options
      .filter(
        (option) =>
          String(option.question_id) === String(questionId)
      )
      .sort((a, b) =>
        String(a.option_label).localeCompare(String(b.option_label))
      );
  };

  // --------------------------------------------------
  // VIEW QUESTION POPUP
  // --------------------------------------------------

  const openViewQuestion = (question) => {
    setViewingQuestion(question);
  };

  const closeViewQuestion = () => {
    setViewingQuestion(null);
  };

  // --------------------------------------------------
  // QUESTION MANAGEMENT
  // --------------------------------------------------

  const openAddQuestion = () => {
    setEditingQuestion(null);
    setQuestionForm({ ...emptyQuestion });
    setNewQuestionOptions(createEmptyOptions());
    setEditQuestionOptions([]);
    setQuestionModal(true);
  };

  const openEditQuestion = (question) => {
    setEditingQuestion(question);

    setQuestionForm({
      section: question.section || "A",
      difficulty: question.difficulty || "Easy",
      scenario: question.scenario || "",
      question_text: question.question_text || "",
      status: question.status || "Active",
    });

    const linkedOptions = getQuestionOptions(question.question_id);

    setEditQuestionOptions(
      linkedOptions.map((option) => ({
        ...option,
        technical_score: option.technical_score ?? 0,
        management_score: option.management_score ?? 0,
        competency_score: option.competency_score ?? 0,
      }))
    );

    setNewQuestionOptions([]);
    setQuestionModal(true);
  };

  // Update a new option while adding a question.
  const updateNewOption = (index, field, value) => {
    setNewQuestionOptions((previousOptions) =>
      previousOptions.map((option, optionIndex) =>
        optionIndex === index
          ? { ...option, [field]: value }
          : option
      )
    );
  };

  // Update an existing option while editing a question.
  const updateEditOption = (optionId, field, value) => {
    setEditQuestionOptions((previousOptions) =>
      previousOptions.map((option) =>
        String(option.option_id) === String(optionId)
          ? { ...option, [field]: value }
          : option
      )
    );
  };

  // --------------------------------------------------
  // SAVE QUESTION AND OPTIONS
  // --------------------------------------------------

  const saveQuestion = async (event) => {
    event.preventDefault();
    setSaving(true);

    try {
      const payload = {
        section: questionForm.section,
        difficulty: questionForm.difficulty,
        scenario: questionForm.scenario.trim() || null,
        question_text: questionForm.question_text.trim(),
        status: questionForm.status,
      };

      if (editingQuestion) {
        // Update existing question.
        await apiRequest(
          `/questions/${editingQuestion.question_id}`,
          {
            method: "PUT",
            body: JSON.stringify(payload),
          }
        );

        // Update existing answer options.
        for (const option of editQuestionOptions) {
          const optionPayload = {
            question_id: Number(option.question_id),
            option_label: option.option_label,
            option_text: String(option.option_text || "").trim(),
            technical_score: Number(option.technical_score),
            management_score: Number(option.management_score),
            competency_score: Number(option.competency_score),
          };

          await apiRequest(
            `/question-options/${option.option_id}`,
            {
              method: "PUT",
              body: JSON.stringify(optionPayload),
            }
          );
        }

        showNotice(
          "success",
          "Question and answer options updated successfully."
        );
      } else {
        // Create the question first.
        const createdQuestion = await apiRequest("/questions/", {
          method: "POST",
          body: JSON.stringify(payload),
        });

        // The API must return the newly created question_id.
        const questionId = createdQuestion?.question_id;

        if (!questionId) {
          throw new Error(
            "The question was created, but the API did not return question_id. Please check your POST /questions/ response schema."
          );
        }

        // Create all answer options linked to the new question.
        for (const option of newQuestionOptions) {
          const optionPayload = {
            question_id: Number(questionId),
            option_label: option.option_label,
            option_text: option.option_text.trim(),
            technical_score: Number(option.technical_score),
            management_score: Number(option.management_score),
            competency_score: Number(option.competency_score),
          };

          await apiRequest("/question-options/", {
            method: "POST",
            body: JSON.stringify(optionPayload),
          });
        }

        showNotice(
          "success",
          "Question and all answer options created successfully."
        );
      }

      setQuestionModal(false);
      setEditingQuestion(null);
      setEditQuestionOptions([]);
      setNewQuestionOptions(createEmptyOptions());

      await loadData();
    } catch (error) {
      showNotice("error", error.message);
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  // --------------------------------------------------
  // DELETE QUESTION
  // --------------------------------------------------

  const deleteQuestion = async (question) => {
    const confirmed = window.confirm(
      `Delete Question ${question.question_id}? Related options may also be affected.`
    );

    if (!confirmed) return;

    try {
      await apiRequest(`/questions/${question.question_id}`, {
        method: "DELETE",
      });

      if (
        String(viewingQuestion?.question_id) ===
        String(question.question_id)
      ) {
        setViewingQuestion(null);
      }

      showNotice("success", "Question deleted successfully.");
      await loadData();
    } catch (error) {
      showNotice("error", error.message);
    }
  };

  // --------------------------------------------------
  // QUESTION NAME
  // --------------------------------------------------

  const questionName = (questionId) => {
    const question = questions.find(
      (item) => String(item.question_id) === String(questionId)
    );

    return question
      ? `${question.question_id} — ${question.question_text}`
      : `Question ${questionId}`;
  };

  // --------------------------------------------------
  // MAIN UI
  // --------------------------------------------------

  return (
    <div className="aam-page">
      {/* HEADER */}

      <div className="aam-header">
        <div>
          <p className="aam-eyebrow">ASSESSMENT CONFIGURATION</p>
          <h1>Assessment Management</h1>
          <p className="aam-subtitle">
            Manage assessment questions and their answer options.
          </p>
        </div>

        <button
          type="button"
          className="aam-refresh"
          onClick={loadData}
          disabled={loading}
        >
          <RefreshCw
            size={17}
            className={loading ? "aam-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* NOTICE */}

      {notice.message && (
        <div className={`aam-notice ${notice.type}`}>
          {notice.type === "error" ? (
            <AlertCircle size={18} />
          ) : (
            <CheckCircle2 size={18} />
          )}

          <span>{notice.message}</span>

          <button
            type="button"
            onClick={closeNotice}
            aria-label="Dismiss notification"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* STATISTICS */}

      <div className="aam-stat-grid">
        <div className="aam-stat-card">
          <div className="aam-stat-icon teal">
            <FileQuestion />
          </div>
          <div>
            <span>Total Questions</span>
            <strong>{questions.length}</strong>
          </div>
        </div>

        <div className="aam-stat-card">
          <div className="aam-stat-icon green">
            <CheckCircle2 />
          </div>
          <div>
            <span>Active Questions</span>
            <strong>{activeQuestions.length}</strong>
          </div>
        </div>

        <div className="aam-stat-card">
          <div className="aam-stat-icon blue">
            <Layers />
          </div>
          <div>
            <span>Section A</span>
            <strong>{sectionAQuestions.length}</strong>
          </div>
        </div>

        <div className="aam-stat-card">
          <div className="aam-stat-icon purple">
            <Layers />
          </div>
          <div>
            <span>Section B</span>
            <strong>{sectionBQuestions.length}</strong>
          </div>
        </div>
      </div>

      {/* ASSESSMENT CONTENT */}

      <section className="aam-panel">
        <div className="aam-panel-heading">
          <div>
            <h2>Assessment Content</h2>
            <p>Manage your question bank and answer options.</p>
          </div>
        </div>

        {/* QUESTIONS TAB ONLY */}

        <div className="aam-tabs">
          <button type="button" className="active">
            <FileQuestion size={17} />
            Questions
            <span>{questions.length}</span>
          </button>
        </div>

        {/* TOOLBAR */}

        <div className="aam-toolbar">
          <div className="aam-search">
            <Search size={18} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search questions or scenarios..."
            />
          </div>

          <div className="aam-filters">
            <select
              value={sectionFilter}
              onChange={(event) =>
                setSectionFilter(event.target.value)
              }
            >
              <option value="all">All Sections</option>
              <option value="A">Section A</option>
              <option value="B">Section B</option>
            </select>

            <select
              value={difficultyFilter}
              onChange={(event) =>
                setDifficultyFilter(event.target.value)
              }
            >
              <option value="all">All Difficulties</option>
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>

            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value)
              }
            >
              <option value="all">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>

          <button
            type="button"
            className="aam-primary-button"
            onClick={openAddQuestion}
          >
            <Plus size={18} />
            Add Question
          </button>
        </div>

        {/* LOADING */}

        {loading ? (
          <div className="aam-empty">
            <RefreshCw className="aam-spin" size={25} />
            <p>Loading assessment data...</p>
          </div>
        ) : (
          /* QUESTIONS TABLE */

          <div className="aam-table-wrap">
            <table className="aam-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Question</th>
                  <th>Section</th>
                  <th>Difficulty</th>
                  <th>Options</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredQuestions.map((question) => {
                  const questionOptions = getQuestionOptions(
                    question.question_id
                  );

                  return (
                    <tr key={question.question_id}>
                      <td className="aam-id">
                        {question.question_id}
                      </td>

                      <td className="aam-question-cell">
                        <strong>{question.question_text}</strong>
                        {question.scenario && (
                          <small>{question.scenario}</small>
                        )}
                      </td>

                      <td>
                        <span
                          className={`aam-section section-${String(
                            question.section
                          ).toLowerCase()}`}
                        >
                          Section {question.section}
                        </span>
                      </td>

                      <td>
                        <span
                          className={`aam-difficulty ${String(
                            question.difficulty
                          ).toLowerCase()}`}
                        >
                          {question.difficulty}
                        </span>
                      </td>

                      <td>{questionOptions.length} options</td>

                      <td>
                        <span
                          className={`aam-status ${String(
                            question.status
                          ).toLowerCase()}`}
                        >
                          {question.status}
                        </span>
                      </td>

                      <td>
                        <div className="aam-actions">
                          <button
                            type="button"
                            className="aam-more-button"
                            title="View complete question and options"
                            onClick={() =>
                              openViewQuestion(question)
                            }
                          >
                            <Eye size={16} />
                            <span>More</span>
                          </button>

                          <button
                            type="button"
                            title="Edit question and answer options"
                            onClick={() =>
                              openEditQuestion(question)
                            }
                          >
                            <Pencil size={17} />
                          </button>

                          <button
                            type="button"
                            title="Delete question"
                            className="delete"
                            onClick={() =>
                              deleteQuestion(question)
                            }
                          >
                            <Trash2 size={17} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}

                {filteredQuestions.length === 0 && (
                  <tr>
                    <td colSpan="7">
                      <div className="aam-no-results">
                        No questions found.
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* TABLE FOOTER */}

        <div className="aam-table-footer">
          Showing {filteredQuestions.length} questions
        </div>
      </section>

      {/* VIEW QUESTION POPUP - READ ONLY */}

      {viewingQuestion && (
        <div
          className="aam-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeViewQuestion();
            }
          }}
        >
          <div
            className="aam-modal aam-view-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="aam-view-title"
          >
            <div className="aam-modal-header">
              <div>
                <span>ASSESSMENT QUESTION</span>
                <h2 id="aam-view-title">Question Details</h2>
                <p>
                  View the complete question and its answer options.
                </p>
              </div>

              <button
                type="button"
                onClick={closeViewQuestion}
                aria-label="Close popup"
              >
                <X />
              </button>
            </div>

            <div className="aam-edit-section">
              <h3>Question Information</h3>

              <div className="aam-full-question-details">
                <div>
                  <span>Question ID</span>
                  <strong>{viewingQuestion.question_id}</strong>
                </div>

                <div>
                  <span>Section</span>
                  <strong>{viewingQuestion.section}</strong>
                </div>

                <div>
                  <span>Difficulty</span>
                  <strong>{viewingQuestion.difficulty}</strong>
                </div>

                <div>
                  <span>Status</span>
                  <strong>{viewingQuestion.status}</strong>
                </div>
              </div>

              {viewingQuestion.scenario && (
                <div className="aam-full-scenario">
                  <h4>Scenario</h4>
                  <p>{viewingQuestion.scenario}</p>
                </div>
              )}

              <div className="aam-full-question-text">
                <h4>Question</h4>
                <p>{viewingQuestion.question_text}</p>
              </div>
            </div>

            <div className="aam-edit-section">
              <div className="aam-expanded-header">
                <div>
                  <h3>
                    <ListChecks size={18} />
                    Answer Options (
                    {getQuestionOptions(viewingQuestion.question_id).length}
                    )
                  </h3>
                  <p>
                    All available answers and their competency scores.
                  </p>
                </div>
              </div>

              {getQuestionOptions(viewingQuestion.question_id).length > 0 ? (
                <div className="aam-answer-options">
                  {getQuestionOptions(viewingQuestion.question_id).map(
                    (option) => (
                      <div
                        className="aam-answer-option"
                        key={option.option_id}
                      >
                        <div className="aam-answer-label">
                          {option.option_label}
                        </div>

                        <div className="aam-answer-details">
                          <p>{option.option_text}</p>

                          <div className="aam-answer-scores">
                            <span>
                              Technical: {option.technical_score}
                            </span>
                            <span>
                              Management: {option.management_score}
                            </span>
                            <span>
                              Competency: {option.competency_score}
                            </span>
                          </div>
                        </div>
                      </div>
                    )
                  )}
                </div>
              ) : (
                <div className="aam-no-options">
                  <ListChecks size={24} />
                  <p>
                    No answer options found for this question.
                  </p>
                </div>
              )}
            </div>

            <div className="aam-modal-actions">
              <button
                type="button"
                className="aam-cancel-button"
                onClick={closeViewQuestion}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* QUESTION MODAL - ADD / EDIT */}

      {questionModal && (
        <div
          className="aam-modal-backdrop"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !saving
            ) {
              setQuestionModal(false);
            }
          }}
        >
          <form className="aam-modal" onSubmit={saveQuestion}>
            <div className="aam-modal-header">
              <div>
                <span>QUESTION BANK</span>
                <h2>
                  {editingQuestion
                    ? "Edit Question"
                    : "Add New Question"}
                </h2>

                <p>
                  {editingQuestion
                    ? "Edit the question and its answer options together."
                    : "Create a question and add its four answer options."}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setQuestionModal(false)}
                aria-label="Close modal"
                disabled={saving}
              >
                <X />
              </button>
            </div>

            {/* QUESTION DETAILS */}

            <div className="aam-edit-section">
              <h3>Question Details</h3>

              <div className="aam-form-grid">
                <label>
                  Section
                  <select
                    value={questionForm.section}
                    onChange={(event) =>
                      setQuestionForm({
                        ...questionForm,
                        section: event.target.value,
                      })
                    }
                  >
                    <option value="A">Section A</option>
                    <option value="B">Section B</option>
                  </select>
                </label>

                <label>
                  Difficulty
                  <select
                    value={questionForm.difficulty}
                    onChange={(event) =>
                      setQuestionForm({
                        ...questionForm,
                        difficulty: event.target.value,
                      })
                    }
                  >
                    <option value="Easy">Easy</option>
                    <option value="Medium">Medium</option>
                    <option value="Hard">Hard</option>
                  </select>
                </label>

                <label className="full">
                  Scenario
                  <textarea
                    rows="3"
                    value={questionForm.scenario}
                    onChange={(event) =>
                      setQuestionForm({
                        ...questionForm,
                        scenario: event.target.value,
                      })
                    }
                    placeholder="Enter scenario (optional)"
                  />
                </label>

                <label className="full">
                  Question Text
                  <textarea
                    rows="4"
                    required
                    value={questionForm.question_text}
                    onChange={(event) =>
                      setQuestionForm({
                        ...questionForm,
                        question_text: event.target.value,
                      })
                    }
                    placeholder="Enter the assessment question"
                  />
                </label>

                <label>
                  Status
                  <select
                    value={questionForm.status}
                    onChange={(event) =>
                      setQuestionForm({
                        ...questionForm,
                        status: event.target.value,
                      })
                    }
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </label>
              </div>
            </div>

            {/* ADD QUESTION OPTIONS */}

            {!editingQuestion && (
              <div className="aam-edit-section">
                <div className="aam-edit-options-heading">
                  <div>
                    <h3>Answer Options & Competency Scores</h3>
                    <p>
                      Enter the four possible answers and their scores.
                    </p>
                  </div>
                  <span>4 options</span>
                </div>

                <div className="aam-edit-options-list">
                  {newQuestionOptions.map((option, index) => (
                    <div
                      className="aam-edit-option-card"
                      key={option.option_label}
                    >
                      <div className="aam-edit-option-title">
                        <span>{option.option_label}</span>
                        <strong>
                          Option {option.option_label}
                        </strong>
                      </div>

                      <label className="full">
                        Answer Text
                        <textarea
                          rows="3"
                          required
                          value={option.option_text}
                          onChange={(event) =>
                            updateNewOption(
                              index,
                              "option_text",
                              event.target.value
                            )
                          }
                          placeholder={`Enter answer option ${option.option_label}`}
                        />
                      </label>

                      <div className="aam-form-grid aam-score-grid">
                        <label>
                          Technical Score
                          <input
                            type="number"
                            step="any"
                            value={option.technical_score}
                            onChange={(event) =>
                              updateNewOption(
                                index,
                                "technical_score",
                                event.target.value
                              )
                            }
                          />
                        </label>

                        <label>
                          Management Score
                          <input
                            type="number"
                            step="any"
                            value={option.management_score}
                            onChange={(event) =>
                              updateNewOption(
                                index,
                                "management_score",
                                event.target.value
                              )
                            }
                          />
                        </label>

                        <label>
                          Competency Score
                          <input
                            type="number"
                            step="any"
                            value={option.competency_score}
                            onChange={(event) =>
                              updateNewOption(
                                index,
                                "competency_score",
                                event.target.value
                              )
                            }
                          />
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* EDIT EXISTING ANSWER OPTIONS */}

            {editingQuestion && (
              <div className="aam-edit-section">
                <div className="aam-edit-options-heading">
                  <div>
                    <h3>Answer Options & Competency Scores</h3>
                    <p>
                      Edit the answer text and scores for each existing option.
                    </p>
                  </div>

                  <span>
                    {editQuestionOptions.length} options
                  </span>
                </div>

                {editQuestionOptions.length > 0 ? (
                  <div className="aam-edit-options-list">
                    {editQuestionOptions.map((option) => (
                      <div
                        className="aam-edit-option-card"
                        key={option.option_id}
                      >
                        <div className="aam-edit-option-title">
                          <span>{option.option_label}</span>
                          <strong>
                            Option {option.option_label}
                          </strong>
                        </div>

                        <label className="full">
                          Answer Text
                          <textarea
                            rows="3"
                            required
                            value={option.option_text}
                            onChange={(event) =>
                              updateEditOption(
                                option.option_id,
                                "option_text",
                                event.target.value
                              )
                            }
                          />
                        </label>

                        <div className="aam-form-grid aam-score-grid">
                          <label>
                            Technical Score
                            <input
                              type="number"
                              step="any"
                              value={option.technical_score}
                              onChange={(event) =>
                                updateEditOption(
                                  option.option_id,
                                  "technical_score",
                                  event.target.value
                                )
                              }
                            />
                          </label>

                          <label>
                            Management Score
                            <input
                              type="number"
                              step="any"
                              value={option.management_score}
                              onChange={(event) =>
                                updateEditOption(
                                  option.option_id,
                                  "management_score",
                                  event.target.value
                                )
                              }
                            />
                          </label>

                          <label>
                            Competency Score
                            <input
                              type="number"
                              step="any"
                              value={option.competency_score}
                              onChange={(event) =>
                                updateEditOption(
                                  option.option_id,
                                  "competency_score",
                                  event.target.value
                                )
                              }
                            />
                          </label>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="aam-no-options">
                    <p>
                      This question does not have any answer options yet.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* FORM ACTIONS */}

            <div className="aam-modal-actions">
              <button
                type="button"
                className="aam-cancel-button"
                onClick={() => setQuestionModal(false)}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="aam-primary-button"
                disabled={saving}
              >
                <Save size={17} />
                {saving
                  ? "Saving..."
                  : editingQuestion
                  ? "Update Question & Options"
                  : "Save Question & Options"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default AdminAssessmentManagement;
