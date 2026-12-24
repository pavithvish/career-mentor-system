
import { useCallback, useEffect, useState } from "react";
import {
  Bell,
  Send,
  Search,
  Users,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Clock,
  Check,
  X,
  Trash2,
} from "lucide-react";

import "./AdminNotifications.css";

function AdminNotifications({
  apiRequest,
  recordsPerPage = 10,
}) {
  const [students, setStudents] = useState([]);
  const [history, setHistory] = useState([]);
  const [selectedBatchId, setSelectedBatchId] = useState(null);
const [recipients, setRecipients] = useState([]);
const [loadingRecipients, setLoadingRecipients] = useState(false);
const [recipientSearch, setRecipientSearch] = useState("");
const [recipientPage, setRecipientPage] = useState(0);
const [recipientTotal, setRecipientTotal] = useState(0);

  const [loadingStudents, setLoadingStudents] = useState(true);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [sending, setSending] = useState(false);
  const [deletingBatchId, setDeletingBatchId] = useState(null);

  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [notificationType, setNotificationType] =
    useState("ANNOUNCEMENT");

  const [recipientType, setRecipientType] = useState("ALL");
  const [selectedStudents, setSelectedStudents] = useState([]);

  const [studentSearch, setStudentSearch] = useState("");
  const [historySearch, setHistorySearch] = useState("");

  const [notice, setNotice] = useState({
    type: "",
    message: "",
  });

  const loadStudents = useCallback(async () => {
    setLoadingStudents(true);

    try {
      const data = await apiRequest(
        "/notifications/admin/students"
      );

      setStudents(Array.isArray(data) ? data : []);
    } catch (error) {
      setNotice({
        type: "error",
        message: error.message || "Unable to load students.",
      });
    } finally {
      setLoadingStudents(false);
    }
  }, [apiRequest]);

  const loadHistory = useCallback(async () => {
  setLoadingHistory(true);

  try {
    const params = new URLSearchParams({
      skip: "0",
      limit: String(recordsPerPage),
    });

    if (historySearch.trim()) {
      params.set("search", historySearch.trim());
    }

    const data = await apiRequest(
      `/notifications/admin/history?${params.toString()}`
    );

    setHistory(
      Array.isArray(data.items) ? data.items : []
    );

  } catch (error) {
    setNotice({
      type: "error",
      message: error.message || "Unable to load notification history.",
    });
  } finally {
    setLoadingHistory(false);
  }

  
}, [apiRequest, recordsPerPage, historySearch]);

  const handleDeleteNotification = async (batchId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this notification? This will permanently remove it from the notification history and students' notification lists."
    );

    if (!confirmed) return;

    setDeletingBatchId(batchId);
    setNotice({ type: "", message: "" });

    try {
      const result = await apiRequest(
        `/notifications/admin/history/${batchId}`,
        {
          method: "DELETE",
        }
      );

      if (selectedBatchId === batchId) {
        setSelectedBatchId(null);
        setRecipients([]);
        setRecipientSearch("");
        setRecipientPage(0);
        setRecipientTotal(0);
      }

      setNotice({
        type: "success",
        message: result.message || "Notification deleted successfully.",
      });

      await loadHistory();
    } catch (error) {
      setNotice({
        type: "error",
        message: error.message || "Unable to delete notification.",
      });
    } finally {
      setDeletingBatchId(null);
    }
  };

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const toggleStudent = (studentId) => {
    setSelectedStudents((previous) =>
      previous.includes(studentId)
        ? previous.filter((id) => id !== studentId)
        : [...previous, studentId]
    );
  };

  const loadRecipients = useCallback(
  async (
    batchId = selectedBatchId,
    page = recipientPage,
    search = recipientSearch
  ) => {
    if (!batchId) return;

    setLoadingRecipients(true);

    try {
      const params = new URLSearchParams({
        skip: String(page * recordsPerPage),
        limit: String(recordsPerPage),
      });

      if (search.trim()) {
        params.set("search", search.trim());
      }

      const data = await apiRequest(
        `/notifications/admin/history/${batchId}/recipients?${params.toString()}`
      );

      setRecipients(
        Array.isArray(data.items) ? data.items : []
      );

      setRecipientTotal(data.total || 0);

    } catch (error) {
      setNotice({
        type: "error",
        message: error.message || "Unable to load notification recipients.",
      });
    } finally {
      setLoadingRecipients(false);
    }
  },
  [
    apiRequest,
    recordsPerPage,
    selectedBatchId,
    recipientPage,
    recipientSearch,
  ]
);

  const filteredStudents = students.filter((student) => {
    const keyword = studentSearch.toLowerCase();

    return (
      student.full_name.toLowerCase().includes(keyword) ||
      student.matric_no.toLowerCase().includes(keyword) ||
      student.email.toLowerCase().includes(keyword)
    );
  });

  const handleSend = async (event) => {
    event.preventDefault();

    if (!title.trim() || !message.trim()) {
      setNotice({
        type: "error",
        message: "Please enter both a title and message.",
      });
      return;
    }

    if (
      recipientType === "SELECTED" &&
      selectedStudents.length === 0
    ) {
      setNotice({
        type: "error",
        message: "Please select at least one student.",
      });
      return;
    }

    const confirmed = window.confirm(
      recipientType === "ALL"
        ? `Send this notification to all ${students.length} active students?`
        : `Send this notification to ${selectedStudents.length} selected student(s)?`
    );

    if (!confirmed) return;

    setSending(true);
    setNotice({ type: "", message: "" });

    try {
      const payload = {
        title: title.trim(),
        message: message.trim(),
        notification_type: notificationType,
        recipient_type: recipientType,
        student_ids:
          recipientType === "SELECTED"
            ? selectedStudents
            : null,
      };

      const result = await apiRequest(
        "/notifications/admin/send",
        {
          method: "POST",
          body: JSON.stringify(payload),
        }
      );

      setNotice({
        type: "success",
        message: `${result.message} ${result.total_recipients} student(s) received the notification.`,
      });

      setTitle("");
      setMessage("");
      setRecipientType("ALL");
      setSelectedStudents([]);
      setStudentSearch("");

      await loadHistory();
    } catch (error) {
      setNotice({
        type: "error",
        message: error.message || "Unable to send notification.",
      });
    } finally {
      setSending(false);
    }
  };

  const formatDate = (value) => {
    if (!value) return "—";

    return new Date(value).toLocaleString("en-MY", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="admin-notifications-page">

      {/* PAGE HEADER */}

      <div className="admin-notifications-heading">
        <div>
          <div className="admin-notifications-eyebrow">
            <Bell size={15} />
            COMMUNICATION CENTRE
          </div>

          <h2>Notifications</h2>

          <p>
            Send announcements and important updates to CMS students.
          </p>
        </div>

        <button
          type="button"
          className="admin-notifications-refresh"
          onClick={() => {
            loadStudents();
            loadHistory();
          }}
          disabled={loadingStudents || loadingHistory}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* FEEDBACK */}

      {notice.message && (
        <div
          className={`admin-notification-notice ${notice.type}`}
          role="alert"
        >
          {notice.type === "success" ? (
            <CheckCircle2 size={18} />
          ) : (
            <AlertCircle size={18} />
          )}

          <span>{notice.message}</span>

          <button
            type="button"
            onClick={() =>
              setNotice({ type: "", message: "" })
            }
            aria-label="Dismiss notification"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* COMPOSE NOTIFICATION */}

      <section className="admin-notification-panel">
        <div className="admin-notification-panel-heading">
          <div className="admin-notification-panel-icon">
            <Send size={20} />
          </div>

          <div>
            <h3>Compose Notification</h3>
            <p>Create a notification for registered students.</p>
          </div>
        </div>

        <form onSubmit={handleSend}>
          <div className="admin-notification-form-grid">

            <div className="admin-notification-field full">
              <label htmlFor="notification-title">
                Notification Title
              </label>

              <input
                id="notification-title"
                type="text"
                maxLength={150}
                placeholder="Enter notification title"
                value={title}
                onChange={(event) =>
                  setTitle(event.target.value)
                }
                required
              />

              <small>{title.length}/150 characters</small>
            </div>

            <div className="admin-notification-field full">
              <label htmlFor="notification-message">
                Message
              </label>

              <textarea
                id="notification-message"
                rows={5}
                placeholder="Write your announcement here..."
                value={message}
                onChange={(event) =>
                  setMessage(event.target.value)
                }
                required
              />
            </div>

            <div className="admin-notification-field">
              <label htmlFor="notification-type">
                Notification Type
              </label>

              <select
                id="notification-type"
                value={notificationType}
                onChange={(event) =>
                  setNotificationType(event.target.value)
                }
              >
                <option value="ANNOUNCEMENT">Announcement</option>
                <option value="GENERAL">General</option>
                <option value="REMINDER">Reminder</option>
                <option value="IMPORTANT">Important</option>
              </select>
            </div>

            <div className="admin-notification-field">
              <label>Recipients</label>

              <div className="admin-recipient-options">
                <label
                  className={
                    recipientType === "ALL" ? "selected" : ""
                  }
                >
                  <input
                    type="radio"
                    name="recipientType"
                    value="ALL"
                    checked={recipientType === "ALL"}
                    onChange={() => {
                      setRecipientType("ALL");
                      setSelectedStudents([]);
                    }}
                  />
                  All Active Students
                </label>

                <label
                  className={
                    recipientType === "SELECTED"
                      ? "selected"
                      : ""
                  }
                >
                  <input
                    type="radio"
                    name="recipientType"
                    value="SELECTED"
                    checked={recipientType === "SELECTED"}
                    onChange={() =>
                      setRecipientType("SELECTED")
                    }
                  />
                  Selected Students
                </label>
              </div>
            </div>
          </div>

          {/* SELECTED STUDENTS */}

          {recipientType === "SELECTED" && (
            <div className="admin-student-selection">
              <div className="admin-student-selection-heading">
                <div>
                  <h4>Select Recipients</h4>
                  <p>
                    Choose the active students who should receive this notification.
                  </p>
                </div>

                <span>
                  {selectedStudents.length} selected
                </span>
              </div>

              <div className="admin-student-search">
                <Search size={17} />

                <input
                  type="search"
                  placeholder="Search name, matric number or email..."
                  value={studentSearch}
                  onChange={(event) =>
                    setStudentSearch(event.target.value)
                  }
                />
              </div>

              <div className="admin-student-list">
                {loadingStudents ? (
                  <p className="admin-notification-empty-state">
                    Loading active students...
                  </p>
                ) : filteredStudents.length === 0 ? (
                  <p className="admin-notification-empty-state">
                    No matching active students found.
                  </p>
                ) : (
                  filteredStudents.map((student) => (
                    <label
                      className="admin-student-option"
                      key={student.student_id}
                    >
                      <input
                        type="checkbox"
                        checked={selectedStudents.includes(
                          student.student_id
                        )}
                        onChange={() =>
                          toggleStudent(student.student_id)
                        }
                      />

                      <span className="admin-student-avatar">
                        {student.full_name.charAt(0).toUpperCase()}
                      </span>

                      <span className="admin-student-details">
                        <strong>{student.full_name}</strong>
                        <small>
                          {student.matric_no} · {student.email}
                        </small>
                      </span>

                      {selectedStudents.includes(
                        student.student_id
                      ) && <Check size={17} />}
                    </label>
                  ))
                )}
              </div>
            </div>
          )}

          <div className="admin-notification-form-footer">
            <span>
              <Users size={16} />

              {recipientType === "ALL"
                ? `${students.length} active student(s)`
                : `${selectedStudents.length} selected student(s)`}
            </span>

            <button
              type="submit"
              className="admin-notification-send-button"
              disabled={
                sending ||
                loadingStudents ||
                students.length === 0
              }
            >
              {sending ? (
                <>
                  <RefreshCw size={17} className="spinning" />
                  Sending...
                </>
              ) : (
                <>
                  <Send size={17} />
                  Send Notification
                </>
              )}
            </button>
          </div>
        </form>
      </section>

{/* NOTIFICATION HISTORY */}

<section className="admin-notification-panel admin-notification-history">
  <div className="admin-notification-panel-heading">
    <div className="admin-notification-panel-icon">
      <Clock size={20} />
    </div>

    <div>
      <h3>Notification History</h3>
      <p>
        Review announcements sent to students and their delivery status.
      </p>
    </div>
  </div>

  <div className="admin-history-toolbar">
    <div className="admin-student-search">
      <Search size={17} />

      <input
        type="search"
        placeholder="Search announcement title or message..."
        value={historySearch}
        onChange={(event) => setHistorySearch(event.target.value)}
      />
    </div>
  </div>

  <div className="admin-notification-history-table-wrapper">
    <table className="admin-notification-history-table">
      <thead>
        <tr>
          <th>Announcement</th>
          <th>Recipients</th>
          <th>Read</th>
          <th>Unread</th>
          <th>Date Sent</th>
          <th>Action</th>
        </tr>
      </thead>

      <tbody>
        {loadingHistory ? (
          <tr>
            <td colSpan="6" className="empty">
              Loading notification history...
            </td>
          </tr>
        ) : history.length === 0 ? (
          <tr>
            <td colSpan="6" className="empty">
              No notification history found.
            </td>
          </tr>
        ) : (
          history.map((item) => (
            <tr key={item.batch_id}>
              <td>
                <strong>{item.title}</strong>
                <small>{item.message}</small>
                <small>{item.notification_type}</small>
              </td>

              <td>{item.total_recipients}</td>

              <td>
                <span className="admin-read-status read">
                  <CheckCircle2 size={14} />
                  {item.read_count}
                </span>
              </td>

              <td>
                <span className="admin-read-status unread">
                  <Clock size={14} />
                  {item.unread_count}
                </span>
              </td>

              <td>{formatDate(item.created_at)}</td>

              <td>
                <div className="admin-notification-actions">
                  <button
                    type="button"
                    className="admin-view-details-button"
                    onClick={() => {
                      setSelectedBatchId(item.batch_id);
                      setRecipientPage(0);
                      setRecipientSearch("");
                      loadRecipients(item.batch_id, 0, "");
                    }}
                  >
                    View Details
                  </button>

                  <button
                    type="button"
                    className="admin-delete-notification-button"
                    onClick={() => handleDeleteNotification(item.batch_id)}
                    disabled={deletingBatchId === item.batch_id}
                    title="Delete notification"
                    aria-label={`Delete ${item.title}`}
                  >
                    {deletingBatchId === item.batch_id ? (
                      <RefreshCw size={16} className="spinning" />
                    ) : (
                      <Trash2 size={16} />
                    )}
                  </button>
                </div>
              </td>
            </tr>
          ))
        )}
      </tbody>
    </table>
  </div>
</section>

{/* RECIPIENT DETAILS */}

{selectedBatchId && (
  <section className="admin-notification-panel admin-recipient-details">
    <div className="admin-notification-panel-heading">
      <div className="admin-notification-panel-icon">
        <Users size={20} />
      </div>

      <div>
        <h3>Recipient Details</h3>
        <p>
          Students who received this announcement.
          Total recipients: {recipientTotal}
        </p>
      </div>

      <button
        type="button"
        onClick={() => {
          setSelectedBatchId(null);
          setRecipients([]);
          setRecipientSearch("");
          setRecipientPage(0);
          setRecipientTotal(0);
        }}
      >
        <X size={18} />
        Close
      </button>
    </div>

    <div className="admin-history-toolbar">
      <div className="admin-student-search">
        <Search size={17} />

        <input
          type="search"
          placeholder="Search student name or matric number..."
          value={recipientSearch}
          onChange={(event) => setRecipientSearch(event.target.value)}
        />
      </div>

      <button
        type="button"
        onClick={() => {
          setRecipientPage(0);
          loadRecipients(selectedBatchId, 0, recipientSearch);
        }}
      >
        Search
      </button>
    </div>

    <div className="admin-notification-history-table-wrapper">
      <table className="admin-notification-history-table">
        <thead>
          <tr>
            <th>Student Name</th>
            <th>Matric Number</th>
            <th>Read Status</th>
            <th>Date Sent</th>
          </tr>
        </thead>

        <tbody>
          {loadingRecipients ? (
            <tr>
              <td colSpan="4" className="empty">
                Loading recipients...
              </td>
            </tr>
          ) : recipients.length === 0 ? (
            <tr>
              <td colSpan="4" className="empty">
                No recipients found.
              </td>
            </tr>
          ) : (
            recipients.map((recipient) => (
              <tr key={recipient.notification_id}>
                <td>{recipient.student_name}</td>
                <td>{recipient.matric_no}</td>
                <td>
                  <span
                    className={`admin-read-status ${
                      recipient.is_read ? "read" : "unread"
                    }`}
                  >
                    {recipient.is_read ? (
                      <>
                        <CheckCircle2 size={14} />
                        Read
                      </>
                    ) : (
                      <>
                        <Clock size={14} />
                        Unread
                      </>
                    )}
                  </span>
                </td>
                <td>{formatDate(recipient.created_at)}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>

    <div className="admin-recipient-pagination">
      <span>
        Page {recipientPage + 1} of{" "}
        {Math.max(1, Math.ceil(recipientTotal / recordsPerPage))}
      </span>

      <div>
        <button
          type="button"
          disabled={recipientPage === 0 || loadingRecipients}
          onClick={() => {
            const nextPage = recipientPage - 1;
            setRecipientPage(nextPage);
            loadRecipients(selectedBatchId, nextPage, recipientSearch);
          }}
        >
          Previous
        </button>

        <button
          type="button"
          disabled={
            (recipientPage + 1) * recordsPerPage >= recipientTotal ||
            loadingRecipients
          }
          onClick={() => {
            const nextPage = recipientPage + 1;
            setRecipientPage(nextPage);
            loadRecipients(selectedBatchId, nextPage, recipientSearch);
          }}
        >
          Next
        </button>
      </div>
    </div>
  </section>
)}

    </div>
  );
}

export default AdminNotifications;
