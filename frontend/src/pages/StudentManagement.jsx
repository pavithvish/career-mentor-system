
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    Users,
    UserCheck,
    UserX,
    Search,
    RefreshCw,
    Eye,
    X,
    Mail,
    GraduationCap,
    Hash,
    CalendarDays,
    Clock3,
    Building2,
    UserRound,
    AlertCircle,
    LoaderCircle,
    ChevronLeft,
    ChevronRight,
    Filter,
    BookOpen,
    Activity,
    LogIn,
    UserRoundCheck
} from "lucide-react";

import "./StudentManagement.css";

const API_BASE_URL = "https://career-mentor-system.onrender.com";
const PAGE_SIZE = 8;


// ============================================================
// DATE FORMATTING
// ============================================================

const formatDate = (dateValue) => {
    if (!dateValue) return "Not available";

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
        return "Not available";
    }

    return date.toLocaleDateString("en-MY", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
};


const formatDateTime = (dateValue) => {
    if (!dateValue) return "Never logged in";

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
        return "Not available";
    }

    return date.toLocaleString("en-MY", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true
    });
};


// ============================================================
// STUDENT MANAGEMENT COMPONENT
// ============================================================

function StudentManagement() {

    const [students, setStudents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState("All");
    const [currentPage, setCurrentPage] = useState(1);

    const [selectedStudent, setSelectedStudent] = useState(null);


    // ========================================================
    // FETCH STUDENTS
    // ========================================================

    const fetchStudents = useCallback(async (isRefresh = false) => {

        if (isRefresh) {
            setRefreshing(true);
        } else {
            setLoading(true);
        }

        setError("");

        try {

            const token = localStorage.getItem(
                "admin_access_token"
            );

            if (!token) {
                throw new Error(
                    "Administrator session not found. Please log in again."
                );
            }

            const response = await fetch(
                `${API_BASE_URL}/students/`,
                {
                    method: "GET",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        Accept: "application/json"
                    }
                }
            );

            if (
                response.status === 401 ||
                response.status === 403
            ) {
                throw new Error(
                    "Administrator access denied. Please sign in again."
                );
            }

            const data = await response.json().catch(() => null);

            if (!response.ok) {
                throw new Error(
                    data?.detail ||
                    "Unable to retrieve student records."
                );
            }

            if (!Array.isArray(data)) {
                throw new Error(
                    "Unexpected student data returned by the server."
                );
            }

            setStudents(data);

        } catch (err) {

            console.error(
                "Student Management API error:",
                err
            );

            setError(
                err.message ||
                "Unable to load student information."
            );

        } finally {

            setLoading(false);
            setRefreshing(false);

        }

    }, []);


    // ========================================================
    // INITIAL DATA LOAD
    // ========================================================

    useEffect(() => {
        fetchStudents();
    }, [fetchStudents]);


    // ========================================================
    // STUDENT STATISTICS
    // ========================================================

    const statistics = useMemo(() => {

        const total = students.length;

        const active = students.filter(
            (student) => student.status === "Active"
        ).length;

        const inactive = students.filter(
            (student) => student.status === "Inactive"
        ).length;

        return {
            total,
            active,
            inactive
        };

    }, [students]);


    // ========================================================
    // STUDENT ACTIVITY
    // Uses the existing last_login_at field.
    // This is a recent-login overview, not a full audit log.
    // ========================================================

    const studentActivity = useMemo(() => {

        const loggedInStudents = students
            .filter((student) => {
                if (!student.last_login_at) return false;

                const loginDate = new Date(student.last_login_at);

                return !Number.isNaN(loginDate.getTime());
            })
            .sort((a, b) => {
                return (
                    new Date(b.last_login_at).getTime() -
                    new Date(a.last_login_at).getTime()
                );
            });

        const neverLoggedIn = students.filter(
            (student) => !student.last_login_at
        ).length;

        return {
            loggedInCount: loggedInStudents.length,
            neverLoggedIn,
            recentLogins: loggedInStudents.slice(0, 5)
        };

    }, [students]);


    // ========================================================
    // SEARCH AND FILTER
    // ========================================================

    const filteredStudents = useMemo(() => {

        const search = searchTerm.trim().toLowerCase();

        return students.filter((student) => {

            const matchesSearch =
                !search ||
                String(student.full_name || "")
                    .toLowerCase()
                    .includes(search) ||

                String(student.matric_no || "")
                    .toLowerCase()
                    .includes(search) ||

                String(student.email || "")
                    .toLowerCase()
                    .includes(search);

            const matchesStatus =
                statusFilter === "All" ||
                student.status === statusFilter;

            return matchesSearch && matchesStatus;

        });

    }, [students, searchTerm, statusFilter]);


    // ========================================================
    // PAGINATION
    // ========================================================

    const totalPages = Math.max(
        1,
        Math.ceil(filteredStudents.length / PAGE_SIZE)
    );

    const safeCurrentPage = Math.min(
        currentPage,
        totalPages
    );

    const paginatedStudents = filteredStudents.slice(
        (safeCurrentPage - 1) * PAGE_SIZE,
        safeCurrentPage * PAGE_SIZE
    );


    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, statusFilter]);


    // ========================================================
    // STATISTIC CARD DATA
    // ========================================================

    const statisticCards = [
        {
            title: "Total Students",
            value: statistics.total,
            description: "Registered student accounts",
            icon: Users,
            color: "total"
        },
        {
            title: "Active Students",
            value: statistics.active,
            description: "Currently active accounts",
            icon: UserCheck,
            color: "active"
        },
        {
            title: "Inactive Students",
            value: statistics.inactive,
            description: "Inactive student accounts",
            icon: UserX,
            color: "inactive"
        }
    ];


    // ========================================================
    // CLOSE PROFILE MODAL
    // ========================================================

    const closeProfile = () => {
        setSelectedStudent(null);
    };


    // ========================================================
    // LOADING STATE
    // ========================================================

    if (loading) {

        return (
            <div className="sm-loading-container">

                <LoaderCircle
                    size={38}
                    className="sm-loading-spinner"
                />

                <h3>Loading Student Records</h3>

                <p>
                    Retrieving registered students from the database...
                </p>

            </div>
        );

    }


    // ========================================================
    // MAIN COMPONENT
    // ========================================================

    return (

        <div className="student-management">

            {/* PAGE HEADER */}

            <div className="sm-page-header">

                <div className="sm-heading-content">

                    <div className="sm-eyebrow">
                        <Users size={15} />
                        STUDENT ADMINISTRATION
                    </div>

                    <h2>Student Management</h2>

                    <p>
                        View registered student information and monitor
                        student login activity.
                    </p>

                </div>

                <button
                    type="button"
                    className="sm-refresh-button"
                    onClick={() => fetchStudents(true)}
                    disabled={refreshing}
                >

                    <RefreshCw
                        size={17}
                        className={
                            refreshing ? "sm-spinning" : ""
                        }
                    />

                    {refreshing ? "Refreshing..." : "Refresh"}

                </button>

            </div>


            {/* ERROR MESSAGE */}

            {error && (

                <div className="sm-error-message">

                    <AlertCircle size={19} />

                    <span>{error}</span>

                    <button
                        type="button"
                        onClick={() => fetchStudents(true)}
                    >
                        Try Again
                    </button>

                </div>

            )}


            {/* STUDENT STATISTICS */}

            <div className="sm-statistics-grid">

                {statisticCards.map((card) => {

                    const Icon = card.icon;

                    return (

                        <div
                            className="sm-stat-card"
                            key={card.title}
                        >

                            <div className="sm-stat-card-top">

                                <div
                                    className={`sm-stat-icon ${card.color}`}
                                >
                                    <Icon size={22} />
                                </div>

                                <span className="sm-stat-label">
                                    {card.title}
                                </span>

                            </div>

                            <h3>{card.value.toLocaleString()}</h3>

                            <p>{card.description}</p>

                        </div>

                    );

                })}

            </div>


            {/* =================================================
                STUDENT ACTIVITY
            ================================================= */}

            <section className="sm-activity-section">

                <div className="sm-activity-heading">

                    <div>

                        <div className="sm-activity-title">
                            <Activity size={19} />

                            <h3>Student Activity</h3>
                        </div>

                        <p>
                            An overview of student login activity
                            recorded in the system.
                        </p>

                    </div>

                    <span className="sm-activity-live-label">
                        <span />
                        Based on latest login
                    </span>

                </div>


                {/* ACTIVITY SUMMARY */}

                <div className="sm-activity-summary">

                    <div className="sm-activity-summary-card">

                        <div className="sm-activity-summary-icon logged-in">
                            <UserRoundCheck size={21} />
                        </div>

                        <div>
                            <span>Students with Login Records</span>

                            <strong>
                                {studentActivity.loggedInCount.toLocaleString()}
                            </strong>

                            <p>
                                Students with a recorded login
                            </p>
                        </div>

                    </div>


                    <div className="sm-activity-summary-card">

                        <div className="sm-activity-summary-icon never-logged">
                            <UserX size={21} />
                        </div>

                        <div>
                            <span>Never Logged In</span>

                            <strong>
                                {studentActivity.neverLoggedIn.toLocaleString()}
                            </strong>

                            <p>
                                No login date recorded
                            </p>
                        </div>

                    </div>

                </div>


                {/* RECENT LOGIN LIST */}

                <div className="sm-recent-activity">

                    <div className="sm-recent-activity-header">

                        <div>
                            <h4>Recent Student Logins</h4>

                            <p>
                                The latest five login records.
                            </p>
                        </div>

                        <Clock3 size={19} />

                    </div>


                    {studentActivity.recentLogins.length > 0 ? (

                        <div className="sm-activity-list">

                            {studentActivity.recentLogins.map((student) => (

                                <div
                                    className="sm-activity-item"
                                    key={student.student_id}
                                >

                                    <div className="sm-activity-student-avatar">

                                        {String(
                                            student.full_name || "S"
                                        ).charAt(0).toUpperCase()}

                                    </div>


                                    <div className="sm-activity-student-info">

                                        <strong>
                                            {student.full_name || "Unknown Student"}
                                        </strong>

                                        <span>
                                            {student.matric_no || "No matric number"}
                                        </span>

                                    </div>


                                    <div className="sm-activity-login-time">

                                        <LogIn size={15} />

                                        <span>
                                            {formatDateTime(
                                                student.last_login_at
                                            )}
                                        </span>

                                    </div>


                                    <span
                                        className={`sm-status-badge ${
                                            student.status === "Active"
                                                ? "active"
                                                : "inactive"
                                        }`}
                                    >

                                        <span className="sm-status-dot" />

                                        {student.status || "Unknown"}

                                    </span>

                                    <button
                                        type="button"
                                        className="sm-activity-view-button"
                                        onClick={() =>
                                            setSelectedStudent(student)
                                        }
                                        aria-label={`View ${student.full_name || "student"} profile`}
                                    >
                                        <Eye size={16} />
                                    </button>

                                </div>

                            ))}

                        </div>

                    ) : (

                        <div className="sm-activity-empty">

                            <Clock3 size={30} />

                            <h4>No login activity available</h4>

                            <p>
                                Student login records will appear here
                                when a login date is available.
                            </p>

                        </div>

                    )}

                </div>


                <div className="sm-activity-note">
                    <AlertCircle size={15} />

                    <span>
                        This section uses each student's latest
                        <strong> last_login_at </strong>
                        value. It does not represent a complete login
                        history or assessment activity log.
                    </span>
                </div>

            </section>


            {/* =================================================
                STUDENT DIRECTORY
            ================================================= */}

            <section className="sm-directory-card">

                <div className="sm-directory-header">

                    <div>

                        <h3>Registered Students</h3>

                        <p>
                            Browse and view student account information.
                        </p>

                    </div>

                    <span className="sm-record-count">
                        {filteredStudents.length} Records
                    </span>

                </div>


                {/* SEARCH AND FILTER */}

                <div className="sm-toolbar">

                    <div className="sm-search-box">

                        <Search size={19} />

                        <input
                            type="text"
                            placeholder="Search name, matric number or email..."
                            value={searchTerm}
                            onChange={(event) =>
                                setSearchTerm(event.target.value)
                            }
                        />

                        {searchTerm && (

                            <button
                                type="button"
                                className="sm-clear-search"
                                onClick={() => setSearchTerm("")}
                                aria-label="Clear search"
                            >
                                <X size={16} />
                            </button>

                        )}

                    </div>


                    <div className="sm-filter-box">

                        <Filter size={17} />

                        <select
                            value={statusFilter}
                            onChange={(event) =>
                                setStatusFilter(event.target.value)
                            }
                            aria-label="Filter by account status"
                        >

                            <option value="All">
                                All Status
                            </option>

                            <option value="Active">
                                Active
                            </option>

                            <option value="Inactive">
                                Inactive
                            </option>

                        </select>

                    </div>

                </div>


                {/* STUDENT TABLE */}

                <div className="sm-table-wrapper">

                    <table className="sm-student-table">

                        <thead>

                            <tr>
                                <th>STUDENT</th>
                                <th>MATRIC NUMBER</th>
                                <th>PROGRAMME</th>
                                <th>YEAR</th>
                                <th>STATUS</th>
                                <th>LAST LOGIN</th>
                                <th>ACTION</th>
                            </tr>

                        </thead>


                        <tbody>

                            {paginatedStudents.map((student) => (

                                <tr key={student.student_id}>

                                    {/* STUDENT */}

                                    <td>

                                        <div className="sm-student-identity">

                                            <div className="sm-student-avatar">

                                                {student.profile_image ? (

                                                    <img
                                                        src={
                                                            student.profile_image.startsWith("http")
                                                                ? student.profile_image
                                                                : `${API_BASE_URL}${student.profile_image}`
                                                        }
                                                        alt={student.full_name}
                                                        onError={(event) => {
                                                            event.currentTarget.style.display = "none";
                                                        }}
                                                    />

                                                ) : (

                                                    <span>
                                                        {String(
                                                            student.full_name || "S"
                                                        ).charAt(0).toUpperCase()}
                                                    </span>

                                                )}

                                            </div>


                                            <div className="sm-student-name">

                                                <strong>
                                                    {student.full_name}
                                                </strong>

                                                <span>
                                                    {student.email}
                                                </span>

                                            </div>

                                        </div>

                                    </td>


                                    {/* MATRIC NUMBER */}

                                    <td>
                                        <span className="sm-matric-number">
                                            {student.matric_no || "—"}
                                        </span>
                                    </td>


                                    {/* PROGRAMME */}

                                    <td>
                                        <span className="sm-programme">
                                            {student.programme || "—"}
                                        </span>
                                    </td>


                                    {/* YEAR */}

                                    <td>
                                        <span className="sm-year">
                                            {student.year_of_study
                                                ? `Year ${student.year_of_study}`
                                                : "—"}
                                        </span>
                                    </td>


                                    {/* STATUS */}

                                    <td>

                                        <span
                                            className={`sm-status-badge ${
                                                student.status === "Active"
                                                    ? "active"
                                                    : "inactive"
                                            }`}
                                        >

                                            <span className="sm-status-dot" />

                                            {student.status || "Unknown"}

                                        </span>

                                    </td>


                                    {/* LAST LOGIN */}

                                    <td>

                                        <div className="sm-last-login">

                                            <Clock3 size={14} />

                                            <span>
                                                {formatDateTime(
                                                    student.last_login_at
                                                )}
                                            </span>

                                        </div>

                                    </td>


                                    {/* ACTION */}

                                    <td>

                                        <button
                                            type="button"
                                            className="sm-view-button"
                                            onClick={() =>
                                                setSelectedStudent(student)
                                            }
                                            title="View student profile"
                                        >

                                            <Eye size={16} />

                                            View

                                        </button>

                                    </td>

                                </tr>

                            ))}


                            {/* EMPTY STATE */}

                            {paginatedStudents.length === 0 && (

                                <tr>

                                    <td colSpan="7">

                                        <div className="sm-empty-state">

                                            <Users size={36} />

                                            <h3>No students found</h3>

                                            <p>
                                                {error
                                                    ? "Student records could not be loaded."
                                                    : "Try changing your search or filter."}
                                            </p>

                                            {!error && (

                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setSearchTerm("");
                                                        setStatusFilter("All");
                                                    }}
                                                >
                                                    Clear Filters
                                                </button>

                                            )}

                                        </div>

                                    </td>

                                </tr>

                            )}

                        </tbody>

                    </table>

                </div>


                {/* PAGINATION */}

                {filteredStudents.length > 0 && (

                    <div className="sm-pagination">

                        <span>
                            Showing{" "}
                            {(safeCurrentPage - 1) * PAGE_SIZE + 1}
                            {" "}to{" "}
                            {Math.min(
                                safeCurrentPage * PAGE_SIZE,
                                filteredStudents.length
                            )}
                            {" "}of{" "}
                            {filteredStudents.length} students
                        </span>


                        <div className="sm-pagination-controls">

                            <button
                                type="button"
                                disabled={safeCurrentPage === 1}
                                onClick={() =>
                                    setCurrentPage((page) =>
                                        Math.max(1, page - 1)
                                    )
                                }
                                aria-label="Previous page"
                            >
                                <ChevronLeft size={18} />
                            </button>


                            <span>
                                Page {safeCurrentPage} of {totalPages}
                            </span>


                            <button
                                type="button"
                                disabled={safeCurrentPage === totalPages}
                                onClick={() =>
                                    setCurrentPage((page) =>
                                        Math.min(totalPages, page + 1)
                                    )
                                }
                                aria-label="Next page"
                            >
                                <ChevronRight size={18} />
                            </button>

                        </div>

                    </div>

                )}

            </section>


            {/* =================================================
                STUDENT PROFILE MODAL
            ================================================= */}

            {selectedStudent && (

                <div
                    className="sm-modal-overlay"
                    onClick={closeProfile}
                >

                    <div
                        className="sm-profile-modal"
                        onClick={(event) => event.stopPropagation()}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="sm-profile-title"
                    >

                        {/* MODAL HEADER */}

                        <div className="sm-modal-header">

                            <div>

                                <span>
                                    STUDENT INFORMATION
                                </span>

                                <h3 id="sm-profile-title">
                                    Student Profile
                                </h3>

                            </div>


                            <button
                                type="button"
                                onClick={closeProfile}
                                aria-label="Close profile"
                            >
                                <X size={21} />
                            </button>

                        </div>


                        {/* PROFILE INTRODUCTION */}

                        <div className="sm-profile-intro">

                            <div className="sm-profile-avatar">

                                {selectedStudent.profile_image ? (

                                    <img
                                        src={
                                            selectedStudent.profile_image.startsWith("http")
                                                ? selectedStudent.profile_image
                                                : `${API_BASE_URL}${selectedStudent.profile_image}`
                                        }
                                        alt={selectedStudent.full_name}
                                        onError={(event) => {
                                            event.currentTarget.style.display = "none";
                                        }}
                                    />

                                ) : (

                                    <span>
                                        {String(
                                            selectedStudent.full_name || "S"
                                        ).charAt(0).toUpperCase()}
                                    </span>

                                )}

                            </div>


                            <div className="sm-profile-name">

                                <h2>{selectedStudent.full_name}</h2>

                                <p>{selectedStudent.email}</p>

                                <span
                                    className={`sm-status-badge ${
                                        selectedStudent.status === "Active"
                                            ? "active"
                                            : "inactive"
                                    }`}
                                >

                                    <span className="sm-status-dot" />

                                    {selectedStudent.status || "Unknown"}

                                </span>

                            </div>

                        </div>


                        {/* ACADEMIC INFORMATION */}

                        <div className="sm-profile-section">

                            <h4>Academic Information</h4>

                            <div className="sm-profile-details">

                                <div className="sm-detail-item">

                                    <div className="sm-detail-icon">
                                        <Hash size={18} />
                                    </div>

                                    <div>
                                        <span>Student ID</span>
                                        <strong>
                                            {selectedStudent.student_id}
                                        </strong>
                                    </div>

                                </div>


                                <div className="sm-detail-item">

                                    <div className="sm-detail-icon">
                                        <GraduationCap size={18} />
                                    </div>

                                    <div>
                                        <span>Matric Number</span>
                                        <strong>
                                            {selectedStudent.matric_no || "—"}
                                        </strong>
                                    </div>

                                </div>


                                <div className="sm-detail-item">

                                    <div className="sm-detail-icon">
                                        <BookOpen size={18} />
                                    </div>

                                    <div>
                                        <span>Programme</span>
                                        <strong>
                                            {selectedStudent.programme || "—"}
                                        </strong>
                                    </div>

                                </div>


                                <div className="sm-detail-item">

                                    <div className="sm-detail-icon">
                                        <Building2 size={18} />
                                    </div>

                                    <div>
                                        <span>Faculty</span>
                                        <strong>
                                         Faculty of Computing
                                        </strong>
                                    </div>

                                </div>


                                <div className="sm-detail-item">

                                    <div className="sm-detail-icon">
                                        <CalendarDays size={18} />
                                    </div>

                                    <div>
                                        <span>Year of Study</span>
                                        <strong>
                                            {selectedStudent.year_of_study
                                                ? `Year ${selectedStudent.year_of_study}`
                                                : "—"}
                                        </strong>
                                    </div>

                                </div>

                            </div>

                        </div>


                        {/* PERSONAL INFORMATION */}

                        <div className="sm-profile-section">

                            <h4>Personal Information</h4>

                            <div className="sm-profile-details">

                                <div className="sm-detail-item">

                                    <div className="sm-detail-icon">
                                        <Mail size={18} />
                                    </div>

                                    <div>
                                        <span>Email Address</span>
                                        <strong>
                                            {selectedStudent.email}
                                        </strong>
                                    </div>

                                </div>


                                <div className="sm-detail-item">

                                    <div className="sm-detail-icon">
                                        <UserRound size={18} />
                                    </div>

                                    <div>
                                        <span>Gender</span>
                                        <strong>
                                            {selectedStudent.gender || "Not provided"}
                                        </strong>
                                    </div>

                                </div>


                                <div className="sm-detail-item">

                                    <div className="sm-detail-icon">
                                        <UserCheck size={18} />
                                    </div>

                                    <div>
                                        <span>Phone Number</span>
                                        <strong>
                                            {selectedStudent.phone_number || "Not provided"}
                                        </strong>
                                    </div>

                                </div>

                            </div>

                        </div>


                        {/* STUDENT LOGIN ACTIVITY */}

                        <div className="sm-last-login-panel">

                            <div className="sm-last-login-panel-icon">
                                <Clock3 size={20} />
                            </div>

                            <div>

                                <span>Last Login</span>

                                <strong>
                                    {formatDateTime(
                                        selectedStudent.last_login_at
                                    )}
                                </strong>

                            </div>

                        </div>


                        {/* MODAL FOOTER */}

                        <div className="sm-modal-footer">

                            <button
                                type="button"
                                onClick={closeProfile}
                            >
                                Close
                            </button>

                        </div>

                    </div>

                </div>

            )}

        </div>

    );

}

export default StudentManagement;
