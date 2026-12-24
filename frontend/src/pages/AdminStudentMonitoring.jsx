
import { useCallback, useEffect, useMemo, useState } from "react";

import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Clock,
  RefreshCw,
  Search,
  Users,
  ClipboardCheck,
  Eye,
  Trash2,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";

import "./AdminStudentMonitoring.css";

const API_BASE_URL = "https://career-mentor-system.onrender.com";
const STUDENTS_PER_PAGE = 10;

function AdminStudentMonitoring() {
  const [students, setStudents] = useState([]);
  const [attempts, setAttempts] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const [selectedStudent, setSelectedStudent] = useState(null);

  const [deletingAttempt, setDeletingAttempt] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const getToken = () => {
    return localStorage.getItem("admin_access_token");
  };

  // --------------------------------------------------
  // LOAD STUDENTS AND ASSESSMENT ATTEMPTS
  // --------------------------------------------------

  const loadMonitoringData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const token = getToken();

      if (!token) {
        throw new Error("Administrator session not found.");
      }

      const headers = {
        Authorization: `Bearer ${token}`,
      };

      const [studentResponse, attemptResponse] =
        await Promise.all([
          fetch(`${API_BASE_URL}/students/`, { headers }),
          fetch(`${API_BASE_URL}/assessment-attempts/`, {
            headers,
          }),
        ]);

      const studentData = await studentResponse
        .json()
        .catch(() => null);

      const attemptData = await attemptResponse
        .json()
        .catch(() => null);

      if (!studentResponse.ok) {
        throw new Error(
          studentData?.detail || "Unable to load students."
        );
      }

      if (!attemptResponse.ok) {
        throw new Error(
          attemptData?.detail ||
            "Unable to load assessment attempts."
        );
      }

      setStudents(Array.isArray(studentData) ? studentData : []);
      setAttempts(Array.isArray(attemptData) ? attemptData : []);
    } catch (err) {
      console.error("Monitoring error:", err);
      setError(err.message || "Unable to load monitoring data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMonitoringData();
  }, [loadMonitoringData]);

  // --------------------------------------------------
  // COMPLETED ATTEMPTS
  // --------------------------------------------------

  const completedAttempts = useMemo(() => {
    return attempts.filter(
      (attempt) =>
        String(attempt.status || "").toLowerCase() === "completed"
    );
  }, [attempts]);

  // --------------------------------------------------
  // SEARCH STUDENTS
  // --------------------------------------------------

  const filteredStudents = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    if (!keyword) {
      return students;
    }

    return students.filter((student) =>
      [
        student.student_id,
        student.student_name,
        student.full_name,
        student.name,
        student.email,
      ]
        .filter(Boolean)
        .some((value) =>
          String(value).toLowerCase().includes(keyword)
        )
    );
  }, [students, search]);

  // --------------------------------------------------
  // PAGINATION
  // --------------------------------------------------

  const totalPages = Math.max(
    1,
    Math.ceil(filteredStudents.length / STUDENTS_PER_PAGE)
  );

  const paginatedStudents = useMemo(() => {
    const startIndex = (currentPage - 1) * STUDENTS_PER_PAGE;

    return filteredStudents.slice(
      startIndex,
      startIndex + STUDENTS_PER_PAGE
    );
  }, [filteredStudents, currentPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  // --------------------------------------------------
  // STUDENT DETAILS
  // --------------------------------------------------

  const getStudentName = (student) => {
    return (
      student.student_name ||
      student.full_name ||
      student.name ||
      `Student #${student.student_id}`
    );
  };

  const getStudentAttempts = (studentId) => {
    return attempts.filter(
      (attempt) =>
        String(attempt.student_id) === String(studentId)
    );
  };

  const getStatus = (attempt) => {
    const status = String(attempt.status || "").toLowerCase();

    if (status === "completed") {
      return "Completed";
    }

    if (status === "expired") {
      return "Expired";
    }

    if (status) {
      return status.charAt(0).toUpperCase() + status.slice(1);
    }

    return "Status unavailable";
  };

  // --------------------------------------------------
  // VIEW STUDENT HISTORY
  // --------------------------------------------------

  const handleViewHistory = (student) => {
    if (
      selectedStudent?.student_id === student.student_id
    ) {
      setSelectedStudent(null);
      return;
    }

    setSelectedStudent(student);
  };

  // --------------------------------------------------
  // DELETE ATTEMPT
  // --------------------------------------------------

  const handleDeleteAttempt = async () => {
    if (!deletingAttempt) {
      return;
    }

    try {
      setDeleteLoading(true);

      const token = getToken();

      if (!token) {
        throw new Error("Administrator session not found.");
      }

      const response = await fetch(
        `${API_BASE_URL}/assessment-attempts/${deletingAttempt.attempt_id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          data?.detail || "Unable to delete assessment attempt."
        );
      }

      setDeletingAttempt(null);

      await loadMonitoringData();

    } catch (err) {
      console.error("Delete attempt error:", err);
      setError(err.message || "Unable to delete assessment attempt.");
    } finally {
      setDeleteLoading(false);
    }
  };

  // --------------------------------------------------
  // FORMAT DATE
  // --------------------------------------------------

  const formatDate = (dateValue) => {
    if (!dateValue) {
      return "—";
    }

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
      return "—";
    }

    return date.toLocaleString();
  };

  // --------------------------------------------------
  // MAIN CONTENT
  // --------------------------------------------------

  return (
    <div className="asm-page">

      {/* PAGE HEADER */}

      <div className="asm-header">
        <div>
          <span className="asm-eyebrow">
            SYSTEM MONITORING
          </span>

          <h2>Student & Assessment Monitoring</h2>

          <p>
            Monitor student records, assessment activity and
            individual assessment histories.
          </p>
        </div>

        <button
          type="button"
          className="asm-refresh"
          onClick={loadMonitoringData}
          disabled={loading}
        >
          <RefreshCw
            size={17}
            className={loading ? "asm-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* ERROR */}

      {error && (
        <div className="asm-alert">
          <AlertCircle size={18} />
          <span>{error}</span>

          <button
            type="button"
            onClick={() => setError("")}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* STATISTICS */}

      <div className="asm-stat-grid">

        <article className="asm-stat-card">
          <div className="asm-stat-icon blue">
            <Users size={22} />
          </div>

          <div>
            <span>Total Students</span>
            <strong>{loading ? "—" : students.length}</strong>
          </div>
        </article>

        <article className="asm-stat-card">
          <div className="asm-stat-icon purple">
            <ClipboardCheck size={22} />
          </div>

          <div>
            <span>Assessment Attempts</span>
            <strong>{loading ? "—" : attempts.length}</strong>
          </div>
        </article>

        <article className="asm-stat-card">
          <div className="asm-stat-icon green">
            <CheckCircle2 size={22} />
          </div>

          <div>
            <span>Completed Attempts</span>
            <strong>
              {loading ? "—" : completedAttempts.length}
            </strong>
          </div>
        </article>

        <article className="asm-stat-card">
          <div className="asm-stat-icon orange">
            <Activity size={22} />
          </div>

          <div>
            <span>Other Attempts</span>
            <strong>
              {loading
                ? "—"
                : attempts.length - completedAttempts.length}
            </strong>
          </div>
        </article>

      </div>

      {/* STUDENT TABLE */}

      <section className="asm-panel">

        <div className="asm-panel-heading">
          <div>
            <h3>Student Engagement</h3>
            <p>
              Select a student to review their assessment history.
            </p>
          </div>
        </div>

        {/* SEARCH */}

        <div className="asm-search">
          <Search size={18} />

          <input
            type="text"
            placeholder="Search by student name, ID or email..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        {loading ? (
          <div className="asm-empty">
            <RefreshCw className="asm-spin" size={24} />
            <p>Loading monitoring records...</p>
          </div>
        ) : (
          <div className="asm-table-wrap">

            <table className="asm-table">
              <thead>
                <tr>
                  <th>STUDENT ID</th>
                  <th>STUDENT</th>
                  <th>EMAIL</th>
                  <th>ASSESSMENT ATTEMPTS</th>
                  <th>HISTORY</th>
                </tr>
              </thead>

              <tbody>
                {paginatedStudents.map((student) => {
                  const studentAttempts = getStudentAttempts(
                    student.student_id
                  );

                  const isSelected =
                    selectedStudent?.student_id === student.student_id;

                  return (
                    <>
                      <tr key={student.student_id}>
                        <td>{student.student_id}</td>

                        <td>
                          <strong>
                            {getStudentName(student)}
                          </strong>
                        </td>

                        <td>{student.email || "—"}</td>

                        <td>{studentAttempts.length}</td>

                        <td>
                          <button
                            type="button"
                            className="asm-history-button"
                            onClick={() => handleViewHistory(student)}
                          >
                            <Eye size={16} />
                            {isSelected ? "Hide History" : "View History"}
                          </button>
                        </td>
                      </tr>

                      {isSelected && (
                        <tr key={`${student.student_id}-history`}>
                          <td colSpan="5">
                            <div className="asm-history-panel">

                              <div className="asm-history-heading">
                                <div>
                                  <h4>
                                    Assessment History
                                  </h4>

                                  <p>
                                    {getStudentName(student)} ·
                                    Student ID: {student.student_id}
                                  </p>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => setSelectedStudent(null)}
                                >
                                  <X size={18} />
                                </button>
                              </div>

                              {studentAttempts.length > 0 ? (
                                <div className="asm-table-wrap">
                                  <table className="asm-table">
                                    <thead>
                                      <tr>
                                        <th>ATTEMPT ID</th>
                                        <th>DATE</th>
                                        <th>STATUS</th>
                                        <th>ACTION</th>
                                      </tr>
                                    </thead>

                                    <tbody>
                                      {studentAttempts.map((attempt) => (
                                        <tr key={attempt.attempt_id}>
                                          <td>
                                            {attempt.attempt_id}
                                          </td>

                                          <td>
                                            {formatDate(attempt.attempt_date)}
                                          </td>

                                          <td>
                                            <span className="asm-status active">
                                              {getStatus(attempt)}
                                            </span>
                                          </td>

                                          <td>
                                            <button
                                              type="button"
                                              className="asm-delete-button"
                                              onClick={() =>
                                                setDeletingAttempt({
                                                  ...attempt,
                                                  student_name: getStudentName(student),
                                                })
                                              }
                                            >
                                              <Trash2 size={15} />
                                              Delete
                                            </button>
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              ) : (
                                <div className="asm-empty">
                                  No assessment attempts found for this student.
                                </div>
                              )}

                            </div>
                          </td>
                        </tr>
                      )}
                    </>
                  );
                })}

                {filteredStudents.length === 0 && (
                  <tr>
                    <td colSpan="5" className="asm-no-data">
                      No student records found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>

          </div>
        )}

        {/* PAGINATION */}

        {!loading && filteredStudents.length > 0 && (
          <div className="asm-pagination">

            <span>
              Showing{" "}
              {(currentPage - 1) * STUDENTS_PER_PAGE + 1}
              {" "}to{" "}
              {Math.min(
                currentPage * STUDENTS_PER_PAGE,
                filteredStudents.length
              )}
              {" "}of {filteredStudents.length} students
            </span>

            <div className="asm-pagination-controls">
              <button
                type="button"
                onClick={() =>
                  setCurrentPage((page) => Math.max(1, page - 1))
                }
                disabled={currentPage === 1}
              >
                <ChevronLeft size={17} />
                Previous
              </button>

              <span>
                Page {currentPage} of {totalPages}
              </span>

              <button
                type="button"
                onClick={() =>
                  setCurrentPage((page) =>
                    Math.min(totalPages, page + 1)
                  )
                }
                disabled={currentPage === totalPages}
              >
                Next
                <ChevronRight size={17} />
              </button>
            </div>

          </div>
        )}

      </section>

      {/* DELETE CONFIRMATION POPUP */}

      {deletingAttempt && (
        <div className="asm-modal-overlay">

          <div
            className="asm-delete-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="asm-delete-title"
          >
            <div className="asm-delete-icon">
              <AlertCircle size={27} />
            </div>

            <h3 id="asm-delete-title">
              Delete Assessment Attempt?
            </h3>

            <p>
              You are about to permanently delete this assessment
              attempt and its related assessment records.
            </p>

            <div className="asm-delete-details">
              <div>
                <span>Student</span>
                <strong>{deletingAttempt.student_name}</strong>
              </div>

              <div>
                <span>Attempt ID</span>
                <strong>{deletingAttempt.attempt_id}</strong>
              </div>

              <div>
                <span>Status</span>
                <strong>{getStatus(deletingAttempt)}</strong>
              </div>
            </div>

            <p className="asm-delete-warning">
              This action cannot be undone. Are you sure you want
              to continue?
            </p>

            <div className="asm-modal-actions">
              <button
                type="button"
                className="asm-cancel-button"
                onClick={() => setDeletingAttempt(null)}
                disabled={deleteLoading}
              >
                Cancel
              </button>

              <button
                type="button"
                className="asm-confirm-delete-button"
                onClick={handleDeleteAttempt}
                disabled={deleteLoading}
              >
                {deleteLoading ? (
                  <>
                    <RefreshCw size={16} className="asm-spin" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 size={16} />
                    Yes, Delete Attempt
                  </>
                )}
              </button>
            </div>

          </div>

        </div>
      )}

    </div>
  );
}

export default AdminStudentMonitoring;
