
import React, { useEffect, useState, useCallback } from "react";

import {
    Activity,
    CheckCircle,
    AlertTriangle,
    XCircle,
    Search,
    RefreshCw,
    Eye,
    X,
    ChevronLeft,
    ChevronRight,
    CalendarDays,
    ShieldCheck,
    Clock,
    User,
    FileText
} from "lucide-react";

import "./AdminSystemLogs.css";


const API_BASE =
    import.meta.env.VITE_API_URL || "https://career-mentor-system.onrender.com";


const AdminSystemLogs = () => {

    const [logs, setLogs] = useState([]);
    const [summary, setSummary] = useState({
        total_logs: 0,
        successful_logs: 0,
        warning_logs: 0,
        failed_logs: 0
    });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const [search, setSearch] = useState("");
    const [category, setCategory] = useState("");
    const [status, setStatus] = useState("");

    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");

    const [page, setPage] = useState(1);
    const [pageSize] = useState(20);
    const [total, setTotal] = useState(0);

    const [selectedLog, setSelectedLog] = useState(null);


    
const getAuthHeaders = () => {
    const token = localStorage.getItem("admin_access_token");

    if (!token) {
        console.error("Admin authentication token not found.");
        return {};
    }

    return {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
    };
};



    const fetchSummary = useCallback(async () => {

        try {

            const response = await fetch(
                `${API_BASE}/system-logs/summary`,
                {
                    headers: getAuthHeaders()
                }
            );

            if (!response.ok) {
                throw new Error("Unable to load log summary.");
            }

            const data = await response.json();

            setSummary(data);

        } catch (err) {

            console.error("System log summary:", err);

        }

    }, []);


    const fetchLogs = useCallback(async () => {

        setLoading(true);
        setError("");

        try {

            const params = new URLSearchParams({
                page: String(page),
                page_size: String(pageSize)
            });

            if (search.trim()) {
                params.append("search", search.trim());
            }

            if (category) {
                params.append("category", category);
            }

            if (status) {
                params.append("status", status);
            }

            if (startDate) {
                params.append("start_date", startDate);
            }

            if (endDate) {
                params.append("end_date", endDate);
            }

            const response = await fetch(
                `${API_BASE}/system-logs/?${params.toString()}`,
                {
                    headers: getAuthHeaders()
                }
            );

            if (!response.ok) {

                const result = await response.json().catch(() => ({}));

                throw new Error(
                    result.detail || "Unable to retrieve system logs."
                );
            }

            const data = await response.json();

            setLogs(data.items || []);
            setTotal(data.total || 0);

        } catch (err) {

            setError(err.message);
            setLogs([]);
            setTotal(0);

        } finally {

            setLoading(false);

        }

    }, [page, pageSize, search, category, status, startDate, endDate]);


    useEffect(() => {
        fetchSummary();
    }, [fetchSummary]);


    useEffect(() => {

        const timer = setTimeout(() => {
            fetchLogs();
        }, 350);

        return () => clearTimeout(timer);

    }, [fetchLogs]);


    const handleFilterChange = (setter, value) => {

        setter(value);
        setPage(1);

    };


    const handleRefresh = () => {

        fetchLogs();
        fetchSummary();

    };


    const handleReset = () => {

        setSearch("");
        setCategory("");
        setStatus("");
        setStartDate("");
        setEndDate("");
        setPage(1);

    };


    const totalPages = Math.max(
        1,
        Math.ceil(total / pageSize)
    );


    const formatDate = (value) => {

        if (!value) return "—";

        return new Date(value).toLocaleString("en-MY", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });

    };


    const getStatusClass = (value) => {

        switch ((value || "").toUpperCase()) {

            case "SUCCESS":
                return "success";

            case "WARNING":
                return "warning";

            case "FAILED":
                return "failed";

            default:
                return "neutral";
        }

    };


    const getCategoryIcon = (value) => {

        switch ((value || "").toUpperCase()) {

            case "AUTH":
                return <ShieldCheck size={16} />;

            case "STUDENT":
                return <User size={16} />;

            case "ASSESSMENT":
                return <FileText size={16} />;

            default:
                return <Activity size={16} />;
        }

    };


    return (

        <div className="asl-page">

            {/* HEADER */}

            <div className="asl-header">

                <div>
                    <span className="asl-eyebrow">
                        SYSTEM ADMINISTRATION
                    </span>

                    <h2>System Logs</h2>

                    <p>
                        Monitor and review activities performed
                        across your Career Mentor System.
                    </p>
                </div>

                <button
                    className="asl-refresh"
                    onClick={handleRefresh}
                    disabled={loading}
                >
                    <RefreshCw
                        size={16}
                        className={loading ? "asl-spin" : ""}
                    />
                    Refresh
                </button>

            </div>


            {/* SUMMARY CARDS */}

            <div className="asl-stat-grid">

                <div className="asl-stat-card">

                    <div className="asl-stat-icon blue">
                        <Activity size={22} />
                    </div>

                    <div>
                        <span>Total Logs</span>
                        <strong>{summary.total_logs}</strong>
                    </div>

                </div>


                <div className="asl-stat-card">

                    <div className="asl-stat-icon green">
                        <CheckCircle size={22} />
                    </div>

                    <div>
                        <span>Successful</span>
                        <strong>{summary.successful_logs}</strong>
                    </div>

                </div>


                <div className="asl-stat-card">

                    <div className="asl-stat-icon orange">
                        <AlertTriangle size={22} />
                    </div>

                    <div>
                        <span>Warnings</span>
                        <strong>{summary.warning_logs}</strong>
                    </div>

                </div>


                <div className="asl-stat-card">

                    <div className="asl-stat-icon red">
                        <XCircle size={22} />
                    </div>

                    <div>
                        <span>Failed</span>
                        <strong>{summary.failed_logs}</strong>
                    </div>

                </div>

            </div>


            {/* LOG TABLE PANEL */}

            <div className="asl-panel">

                <div className="asl-panel-heading">

                    <div>
                        <h3>Activity History</h3>

                        <p>
                            View and investigate system activities.
                        </p>
                    </div>

                </div>


                {/* FILTERS */}

                <div className="asl-filters">

                    <div className="asl-search">
                        <Search size={17} />

                        <input
                            type="text"
                            placeholder="Search user, action or description..."
                            value={search}
                            onChange={(e) =>
                                handleFilterChange(
                                    setSearch,
                                    e.target.value
                                )
                            }
                        />
                    </div>


                    <select
                        value={category}
                        onChange={(e) =>
                            handleFilterChange(
                                setCategory,
                                e.target.value
                            )
                        }
                    >
                        <option value="">All Categories</option>
                        <option value="AUTH">Authentication</option>
                        <option value="STUDENT">Student</option>
                        <option value="ASSESSMENT">Assessment</option>
                        <option value="CAREER">Career</option>
                        <option value="COMPETENCY">Competency</option>
                        <option value="SYSTEM">System</option>
                    </select>


                    <select
                        value={status}
                        onChange={(e) =>
                            handleFilterChange(
                                setStatus,
                                e.target.value
                            )
                        }
                    >
                        <option value="">All Status</option>
                        <option value="SUCCESS">Success</option>
                        <option value="WARNING">Warning</option>
                        <option value="FAILED">Failed</option>
                    </select>


                    <input
                        type="date"
                        value={startDate}
                        aria-label="Start date"
                        onChange={(e) =>
                            handleFilterChange(
                                setStartDate,
                                e.target.value
                            )
                        }
                    />

                    <input
                        type="date"
                        value={endDate}
                        aria-label="End date"
                        onChange={(e) =>
                            handleFilterChange(
                                setEndDate,
                                e.target.value
                            )
                        }
                    />

                    <button
                        className="asl-reset"
                        onClick={handleReset}
                    >
                        Reset
                    </button>

                </div>


                {/* ERROR */}

                {error && (
                    <div className="asl-error">
                        <AlertTriangle size={17} />
                        {error}
                    </div>
                )}


                {/* TABLE */}

                <div className="asl-table-wrap">

                    <table className="asl-table">

                        <thead>
                            <tr>
                                <th>DATE & TIME</th>
                                <th>USER</th>
                                <th>ACTIVITY</th>
                                <th>CATEGORY</th>
                                <th>STATUS</th>
                                <th>ACTION</th>
                            </tr>
                        </thead>


                        <tbody>

                            {loading ? (

                                <tr>
                                    <td colSpan="6" className="asl-empty">
                                        Loading system logs...
                                    </td>
                                </tr>

                            ) : logs.length === 0 ? (

                                <tr>
                                    <td colSpan="6" className="asl-empty">
                                        <Activity size={28} />
                                        <strong>No system logs found</strong>
                                        <span>
                                            Recorded activities will appear here.
                                        </span>
                                    </td>
                                </tr>

                            ) : (

                                logs.map((log) => (

                                    <tr key={log.log_id}>

                                        <td>
                                            <div className="asl-date">
                                                <Clock size={14} />
                                                {formatDate(log.created_at)}
                                            </div>
                                        </td>


                                        <td>
                                            <div className="asl-user">
                                                <strong>
                                                    {log.actor_name || "System"}
                                                </strong>

                                                <span>
                                                 {log.actor_role || "SYSTEM"}
                                                 {log.actor_id
                                                   ? log.actor_role === "STUDENT"
                                                    ? ` · Matric No: ${log.actor_id}`
                                                             : ` · ID: ${log.actor_id}`
                                                                : ""}
                                                    </span>
                                            </div>
                                        </td>


                                        <td>
                                            <div className="asl-activity">
                                                <strong>{log.action}</strong>

                                                <span>
                                                    {log.description}
                                                </span>
                                            </div>
                                        </td>


                                        <td>
                                            <span className="asl-category">
                                                {getCategoryIcon(log.category)}
                                                {log.category}
                                            </span>
                                        </td>


                                        <td>
                                            <span
                                                className={`asl-status ${getStatusClass(log.status)}`}
                                            >
                                                {log.status}
                                            </span>
                                        </td>


                                        <td>
                                            <button
                                                className="asl-view-button"
                                                onClick={() =>
                                                    setSelectedLog(log)
                                                }
                                            >
                                                <Eye size={15} />
                                                View
                                            </button>
                                        </td>

                                    </tr>

                                ))

                            )}

                        </tbody>

                    </table>

                </div>


                {/* PAGINATION */}

                <div className="asl-pagination">

                    <span>
                        Showing {total === 0 ? 0 : (page - 1) * pageSize + 1}
                        {" "}to{" "}
                        {Math.min(page * pageSize, total)}
                        {" "}of {total} logs
                    </span>


                    <div className="asl-pagination-controls">

                        <button
                            disabled={page <= 1 || loading}
                            onClick={() => setPage((p) => p - 1)}
                        >
                            <ChevronLeft size={16} />
                            Previous
                        </button>

                        <span>
                            Page {page} of {totalPages}
                        </span>

                        <button
                            disabled={page >= totalPages || loading}
                            onClick={() => setPage((p) => p + 1)}
                        >
                            Next
                            <ChevronRight size={16} />
                        </button>

                    </div>

                </div>

            </div>


            {/* LOG DETAILS MODAL */}

            {selectedLog && (

                <div
                    className="asl-modal-overlay"
                    onClick={() => setSelectedLog(null)}
                >

                    <div
                        className="asl-modal"
                        onClick={(e) => e.stopPropagation()}
                    >

                        <div className="asl-modal-heading">

                            <div>
                                <span className="asl-eyebrow">
                                    ACTIVITY DETAILS
                                </span>

                                <h3>System Log : {selectedLog.log_id}</h3>
                            </div>

                            <button
                                onClick={() => setSelectedLog(null)}
                                aria-label="Close details"
                            >
                                <X size={19} />
                            </button>

                        </div>


                        <div className="asl-detail-list">

                            <div>
                                <span>Action</span>
                                <strong>{selectedLog.action}</strong>
                            </div>

                            <div>
                                <span>Category</span>
                                <strong>{selectedLog.category}</strong>
                            </div>

                            <div>
                                <span>User</span>
                                <strong>
                                    {selectedLog.actor_name || "System"}
                                </strong>
                            </div>

                              {selectedLog.actor_role === "STUDENT" && (
                      <div>
                           <span>Matric No</span>
                         <strong>
                              {selectedLog.actor_id || "Not available"}
                      </strong>
                     </div>
                      )}


                            <div>
                                <span>Role</span>
                                <strong>
                                    {selectedLog.actor_role || "SYSTEM"}
                                </strong>
                            </div>

                            <div>
                                <span>Status</span>
                                <strong className={`asl-status ${getStatusClass(selectedLog.status)}`}>
                                    {selectedLog.status}
                                </strong>
                            </div>

                          

                            <div>
                                <span>Date & Time</span>
                                <strong>
                                    {formatDate(selectedLog.created_at)}
                                </strong>
                            </div>

                        </div>


                        <div className="asl-description">
                            <span>Description</span>
                            <p>{selectedLog.description}</p>
                        </div>


                        {selectedLog.details && (

                            <div className="asl-description">
                                <span>Additional Details</span>

                                <pre>
                                    {JSON.stringify(
                                        selectedLog.details,
                                        null,
                                        2
                                    )}
                                </pre>
                            </div>

                        )}


                        <button
                            className="asl-close-button"
                            onClick={() => setSelectedLog(null)}
                        >
                            Close
                        </button>

                    </div>

                </div>

            )}

        </div>

    );

};

export default AdminSystemLogs;
