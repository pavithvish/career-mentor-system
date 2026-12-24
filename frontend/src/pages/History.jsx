import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import "./History.css";

function History() {
    const { studentId } = useParams();
    const navigate = useNavigate();

    const [history, setHistory] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const currentStudentId = studentId || 1;

    useEffect(() => {
        const fetchHistory = async () => {
            try {
                setLoading(true);

                const response = await fetch(
                    `https://career-mentor-system.onrender.com/history/${currentStudentId}`
                );

                if (!response.ok) {
                    throw new Error("Unable to load assessment history.");
                }

                const data = await response.json();

                setHistory(data);
            } catch (err) {
                console.error(err);
                setError("Unable to load assessment history.");
            } finally {
                setLoading(false);
            }
        };

        fetchHistory();
    }, [currentStudentId]);

    // =========================
    // LOADING
    // =========================

    if (loading) {
        return (
            <div className="history-page">
                <div className="history-loading">

                    <div className="loading-spinner"></div>

                    <h2>Loading assessment history...</h2>

                    <p>
                        Please wait while we retrieve your previous
                        assessments.
                    </p>

                </div>
            </div>
        );
    }

    // =========================
    // ERROR
    // =========================

    if (error) {
        return (
            <div className="history-page">
                <div className="history-error">

                    <div className="error-icon">
                        !
                    </div>

                    <h2>Something went wrong</h2>

                    <p>{error}</p>

                    <button
                        className="history-primary-button"
                        onClick={() => window.location.reload()}
                    >
                        Try Again
                    </button>

                </div>
            </div>
        );
    }

    // =========================
    // NORMALISE HISTORY DATA
    // =========================

    /*
     * The backend may return the history as either:
     *
     * 1. A list directly
     * 2. An object containing an "attempts" list
     *
     * This handles both forms.
     */

    let attempts = [];

    if (Array.isArray(history)) {
        attempts = history;
    } else if (history && Array.isArray(history.attempts)) {
        attempts = history.attempts;
    } else if (history && Array.isArray(history.history)) {
        attempts = history.history;
    }

    return (
        <div className="history-page">

            {/* =========================
                HEADER
            ========================= */}

            <section className="history-header">

                <div>

                    <p className="history-label">
                        ASSESSMENT HISTORY
                    </p>

                    <h1>
                        Your Assessment History
                    </h1>

                    <p className="history-subtitle">
                        Review your previous career assessments
                        and view your assessment results.
                    </p>

                </div>

                <div className="history-count">

                    <span>
                        TOTAL ATTEMPTS
                    </span>

                    <strong>
                        {attempts.length}
                    </strong>

                </div>

            </section>


            {/* =========================
                HISTORY LIST
            ========================= */}

            <section className="history-section">

                <div className="history-section-title">

                    <div className="section-icon">
                        📊
                    </div>

                    <div>
                        <h2>
                            Previous Assessments
                        </h2>

                        <p>
                            Your completed and ongoing assessment attempts
                        </p>
                    </div>

                </div>


                {attempts.length === 0 ? (

                    <div className="empty-history">

                        <div className="empty-icon">
                            📝
                        </div>

                        <h3>
                            No assessment history yet
                        </h3>

                        <p>
                            Complete your first assessment to see
                            your results here.
                        </p>

                        <button
                            className="history-primary-button"
                            onClick={() => navigate("/assessment")}
                        >
                            Take Assessment
                        </button>

                    </div>

                ) : (

                    <div className="history-list">

                        {attempts.map((attempt, index) => {

                            const attemptId =
                                attempt.attempt_id ||
                                attempt.id;

                            const status =
                                attempt.status ||
                                "UNKNOWN";

                            const orientation =
                                attempt.orientation_result ||
                                attempt.orientation ||
                                null;

                            const date =
                                attempt.created_at ||
                                attempt.attempt_date ||
                                attempt.date ||
                                null;

                            return (

                                <div
                                    className="history-card"
                                    key={attemptId || index}
                                >

                                    {/* Attempt number */}

                                    <div className="history-attempt">

                                        <div className="attempt-icon">
                                            📋
                                        </div>

                                        <div>

                                            <span>
                                                ATTEMPT
                                            </span>

                                            <h3>
                                                #{attemptId}
                                            </h3>

                                        </div>

                                    </div>


                                    {/* Date */}

                                    <div className="history-info">

                                        <span>
                                            DATE
                                        </span>

                                        <strong>
                                            {date
                                                ? new Date(date).toLocaleDateString()
                                                : "Not available"}
                                        </strong>

                                    </div>


                                    {/* Orientation */}

                                    <div className="history-info">

                                        <span>
                                            ORIENTATION
                                        </span>

                                        <strong className="history-orientation">

                                            {orientation || "Not available"}

                                        </strong>

                                    </div>


                                    {/* Status */}

                                    <div className="history-info">

                                        <span>
                                            STATUS
                                        </span>

                                        <span
                                            className={
                                                status === "COMPLETED"
                                                    ? "status-badge completed"
                                                    : "status-badge in-progress"
                                            }
                                        >
                                            {status}
                                        </span>

                                    </div>


                                    {/* Result button */}

                                    <div className="history-action">

                                        {status === "COMPLETED" ? (

                                            <button
                                                className="view-result-button"
                                                onClick={() =>
                                                    navigate(
                                                        `/result/${attemptId}`
                                                    )
                                                }
                                            >
                                                View Result →
                                            </button>

                                        ) : (

                                            <button
                                                className="continue-button"
                                                onClick={() =>
                                                    navigate("/assessment")
                                                }
                                            >
                                                Continue →
                                            </button>

                                        )}

                                    </div>

                                </div>

                            );
                        })}

                    </div>

                )}

            </section>


            {/* =========================
                BOTTOM ACTION
            ========================= */}

            <div className="history-bottom">

                <button
                    className="back-dashboard-button"
                    onClick={() => navigate("/dashboard")}
                >
                    ← Back to Dashboard
                </button>

                <button
                    className="history-primary-button"
                    onClick={() => navigate("/assessment")}
                >
                    Take New Assessment
                </button>

            </div>

        </div>
    );
}

export default History;