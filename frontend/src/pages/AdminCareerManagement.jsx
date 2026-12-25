import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  Plus,
  RefreshCw,
  Pencil,
  Trash2,
  X,
  BriefcaseBusiness,
  CheckCircle2,
  Layers,
  AlertCircle,
  Save,
  Eye,
} from "lucide-react";
import "./AdminCareerManagement.css";

const API_BASE_URL = import.meta.env.DEV
  ? "http://127.0.0.1:8000"
  : "https://career-mentor-system.onrender.com";

const emptyCareer = {
  career_name: "",
  career_type: "",
  description: "",
  onet_code: "",
};

function AdminCareerManagement() {
  const navigate = useNavigate();

  const [careers, setCareers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");

  const [careerModal, setCareerModal] = useState(false);
  const [viewingCareer, setViewingCareer] = useState(null);
  const [editingCareer, setEditingCareer] = useState(null);

  const [careerForm, setCareerForm] = useState(emptyCareer);

  // O*NET occupation search and selection
  const [onetSearchKeyword, setOnetSearchKeyword] = useState("");
  const [onetResults, setOnetResults] = useState([]);
  const [onetLoading, setOnetLoading] = useState(false);
  const [onetError, setOnetError] = useState("");
  const [selectedOnetOccupation, setSelectedOnetOccupation] = useState(null);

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

      const response = await fetch(
        `${API_BASE_URL}${endpoint}`,
        {
          ...requestOptions,
          headers: {
            ...(requestOptions.body
              ? { "Content-Type": "application/json" }
              : {}),
            Authorization: `Bearer ${token}`,
            ...(requestOptions.headers || {}),
          },
        }
      );

      if (
        response.status === 401 ||
        response.status === 403
      ) {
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
  // LOAD CAREERS
  // --------------------------------------------------

  const loadCareers = useCallback(async () => {
    setLoading(true);
    setNotice({ type: "", message: "" });

    try {
      const data = await apiRequest("/careers/");

      setCareers(Array.isArray(data) ? data : []);
    } catch (error) {
      setNotice({
        type: "error",
        message:
          error.message || "Unable to load career information.",
      });
    } finally {
      setLoading(false);
    }
  }, [apiRequest]);

  useEffect(() => {
    loadCareers();
  }, [loadCareers]);

  // --------------------------------------------------
  // CAREER STATISTICS
  // --------------------------------------------------

  const careerTypes = useMemo(() => {
    return [
      ...new Set(
        careers
          .map((career) => career.career_type)
          .filter(Boolean)
      ),
    ].sort();
  }, [careers]);

  // --------------------------------------------------
  // FILTER CAREERS
  // --------------------------------------------------

  const filteredCareers = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return careers.filter((career) => {
      const matchesSearch =
        !keyword ||
        String(career.career_name || "")
          .toLowerCase()
          .includes(keyword) ||
        String(career.career_type || "")
          .toLowerCase()
          .includes(keyword) ||
        String(career.description || "")
          .toLowerCase()
          .includes(keyword) ||
        String(career.career_id).includes(keyword);

      const matchesType =
        typeFilter === "all" ||
        career.career_type === typeFilter;

      return matchesSearch && matchesType;
    });
  }, [careers, search, typeFilter]);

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
  // ADD CAREER
  // --------------------------------------------------

  const openAddCareer = () => {
    setEditingCareer(null);
    setCareerForm({ ...emptyCareer });
    setOnetSearchKeyword("");
    setOnetResults([]);
    setOnetError("");
    setSelectedOnetOccupation(null);
    setCareerModal(true);
  };

  // --------------------------------------------------
  // EDIT CAREER
  // --------------------------------------------------

  const openEditCareer = (career) => {
    setEditingCareer(career);

    setCareerForm({
      career_name: career.career_name || "",
      career_type: career.career_type || "",
      description: career.description || "",
      onet_code: career.onet_code || "",
    });

    setSelectedOnetOccupation(
      career.onet_code
        ? {
            onetsoc_code: career.onet_code,
            title: "",
          }
        : null
    );

    setOnetSearchKeyword("");
    setOnetResults([]);
    setOnetError("");

    setCareerModal(true);
  };

  // --------------------------------------------------
  // SEARCH O*NET OCCUPATIONS
  // --------------------------------------------------

  const searchOnetOccupations = async () => {
    const keyword = onetSearchKeyword.trim();

    if (keyword.length < 2) {
      setOnetError("Enter at least 2 characters to search.");
      setOnetResults([]);
      return;
    }

    setOnetLoading(true);
    setOnetError("");
    setOnetResults([]);

    try {
      const response = await fetch(
        `${API_BASE_URL}/onet/search-occupations?keyword=${encodeURIComponent(keyword)}`
      );

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          data?.detail || `O*NET search failed (${response.status}).`
        );
      }

      setOnetResults(
        Array.isArray(data?.occupations) ? data.occupations : []
      );

      if (
        !Array.isArray(data?.occupations) ||
        data.occupations.length === 0
      ) {
        setOnetError("No matching O*NET occupations found.");
      }
    } catch (error) {
      setOnetError(
        error.message || "Unable to search O*NET occupations."
      );
    } finally {
      setOnetLoading(false);
    }
  };
// --------------------------------------------------
// SELECT O*NET OCCUPATION
// --------------------------------------------------
const selectOnetOccupation = (occupation) => {
  setSelectedOnetOccupation(occupation);

  setCareerForm((previous) => ({
    ...previous,
    onet_code: occupation.code,
  }));

  setOnetSearchKeyword(occupation.title);
  setOnetResults([]);
  setOnetError("");
};
  // --------------------------------------------------
  // CLEAR O*NET OCCUPATION MAPPING
  // --------------------------------------------------

  const clearOnetOccupation = () => {
    setSelectedOnetOccupation(null);

    setCareerForm((previous) => ({
      ...previous,
      onet_code: "",
    }));

    setOnetSearchKeyword("");
    setOnetResults([]);
    setOnetError("");
  };

  // --------------------------------------------------
  // VIEW CAREER
  // --------------------------------------------------

  const openViewCareer = (career) => {
    setViewingCareer(career);
  };

  // --------------------------------------------------
  // SAVE CAREER
  // --------------------------------------------------

  const saveCareer = async (event) => {
    event.preventDefault();

    setSaving(true);

    console.log("SELECTED O*NET:", selectedOnetOccupation);
    console.log("CAREER FORM:", careerForm);

    try {
      const payload = {
        career_name: careerForm.career_name.trim(),
        career_type: careerForm.career_type.trim(),
        description:
          careerForm.description.trim() || null,
        onet_code: careerForm.onet_code || null,
      };

      if (!payload.career_name || !payload.career_type) {
        throw new Error(
          "Please complete the career name and career type."
        );
      }

      if (editingCareer) {
        await apiRequest(
          `/careers/${editingCareer.career_id}`,
          {
            method: "PUT",
            body: JSON.stringify(payload),
          }
        );

        showNotice(
          "success",
          "Career information updated successfully."
        );
      } else {
        await apiRequest("/careers/", {
          method: "POST",
          body: JSON.stringify(payload),
        });

        showNotice(
          "success",
          "New career added successfully."
        );
      }

      setCareerModal(false);
      setEditingCareer(null);
      setCareerForm({ ...emptyCareer });

      await loadCareers();
    } catch (error) {
      showNotice(
        "error",
        error.message || "Unable to save career."
      );
    } finally {
      setSaving(false);
    }
  };

  // --------------------------------------------------
  // DELETE CAREER
  // --------------------------------------------------

  const deleteCareer = async (career) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${career.career_name}"?`
    );

    if (!confirmed) return;

    try {
      await apiRequest(
        `/careers/${career.career_id}`,
        {
          method: "DELETE",
        }
      );

      if (
        String(viewingCareer?.career_id) ===
        String(career.career_id)
      ) {
        setViewingCareer(null);
      }

      showNotice(
        "success",
        "Career deleted successfully."
      );

      await loadCareers();
    } catch (error) {
      showNotice(
        "error",
        error.message || "Unable to delete career."
      );
    }
  };

  // --------------------------------------------------
  // MAIN UI
  // --------------------------------------------------

  return (
    <div className="acm-page">

      {/* HEADER */}

      <div className="acm-header">
        <div>
          <p className="acm-eyebrow">
            CAREER CONFIGURATION
          </p>

          <h1>Career Management</h1>

          <p className="acm-subtitle">
            Manage career information and career categories
            in your Career Mentor System.
          </p>
        </div>

        <button
          type="button"
          className="acm-refresh"
          onClick={loadCareers}
          disabled={loading}
        >
          <RefreshCw
            size={17}
            className={loading ? "acm-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* NOTICE */}

      {notice.message && (
        <div className={`acm-notice ${notice.type}`}>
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

      <div className="acm-stat-grid">

        <div className="acm-stat-card">
          <div className="acm-stat-icon teal">
            <BriefcaseBusiness />
          </div>

          <div>
            <span>Total Careers</span>
            <strong>{careers.length}</strong>
          </div>
        </div>

        <div className="acm-stat-card">
          <div className="acm-stat-icon green">
            <Layers />
          </div>

          <div>
            <span>Career Types</span>
            <strong>{careerTypes.length}</strong>
          </div>
        </div>

        <div className="acm-stat-card">
          <div className="acm-stat-icon blue">
            <CheckCircle2 />
          </div>

          <div>
            <span>Displayed Careers</span>
            <strong>{filteredCareers.length}</strong>
          </div>
        </div>

      </div>

      {/* CAREER TYPES */}

      <div className="acm-category-section">
        <div className="acm-section-heading">
          <div>
            <h2>Career Types</h2>
            <p>
              Overview of career categories in your system.
            </p>
          </div>
        </div>

        <div className="acm-category-grid">
          {careerTypes.length > 0 ? (
            careerTypes.map((type) => {
              const count = careers.filter(
                (career) => career.career_type === type
              ).length;

              return (
                <div
                  className="acm-category-card"
                  key={type}
                >
                  <div className="acm-category-icon">
                    <BriefcaseBusiness size={21} />
                  </div>

                  <div>
                    <strong>{type}</strong>
                    <span>
                      {count} {count === 1 ? "career" : "careers"}
                    </span>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="acm-category-empty">
              No career types available.
            </div>
          )}
        </div>
      </div>

      {/* CAREER LIST */}

      <section className="acm-panel">

        <div className="acm-panel-heading">
          <div>
            <h2>Career List</h2>
            <p>
              View, add, update and manage career information.
            </p>
          </div>
        </div>

        {/* TOOLBAR */}

        <div className="acm-toolbar">

          <div className="acm-search">
            <Search size={18} />

            <input
              type="text"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Search careers..."
            />
          </div>

          <div className="acm-filters">
            <select
              value={typeFilter}
              onChange={(event) =>
                setTypeFilter(event.target.value)
              }
            >
              <option value="all">All Career Types</option>

              {careerTypes.map((type) => (
                <option value={type} key={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            className="acm-primary-button"
            onClick={openAddCareer}
          >
            <Plus size={18} />
            Add Career
          </button>

        </div>

        {/* LOADING */}

        {loading ? (
          <div className="acm-empty">
            <RefreshCw
              className="acm-spin"
              size={25}
            />
            <p>Loading career information...</p>
          </div>
        ) : (
          <div className="acm-table-wrap">
            <table className="acm-table">

              <thead>
                <tr>
                  <th>ID</th>
                  <th>CAREER NAME</th>
                  <th>CAREER TYPE</th>
                  <th>DESCRIPTION</th>
                  <th>O*NET CODE</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>

              <tbody>
                {filteredCareers.map((career) => (
                  <tr key={career.career_id}>

                    <td className="acm-id">
                      {career.career_id}
                    </td>

                    <td>
                      <div className="acm-name-cell">
                        <div className="acm-name-icon">
                          <BriefcaseBusiness size={18} />
                        </div>

                        <strong>{career.career_name}</strong>
                      </div>
                    </td>

                    <td>
                      <span className="acm-category-badge">
                        {career.career_type}
                      </span>
                    </td>

                    <td className="acm-description">
                      {career.description || "No description provided"}
                    </td>

                    <td>
                      {career.onet_code ? (
                        <span className="acm-onet-code">
                          {career.onet_code}
                        </span>
                      ) : (
                        <span className="acm-onet-unlinked">
                          Not linked
                        </span>
                      )}
                    </td>

                    <td>
                      <div className="acm-actions">

                        <button
                          type="button"
                          title="View career"
                          onClick={() =>
                            openViewCareer(career)
                          }
                        >
                          <Eye size={17} />
                        </button>

                        <button
                          type="button"
                          title="Edit career"
                          onClick={() =>
                            openEditCareer(career)
                          }
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          type="button"
                          title="Delete career"
                          className="delete"
                          onClick={() =>
                            deleteCareer(career)
                          }
                        >
                          <Trash2 size={17} />
                        </button>

                      </div>
                    </td>

                  </tr>
                ))}

                {filteredCareers.length === 0 && (
                  <tr>
                    <td colSpan="6">
                      <div className="acm-no-results">
                        No careers found.
                      </div>
                    </td>
                  </tr>
                )}

              </tbody>
            </table>
          </div>
        )}

        <div className="acm-table-footer">
          Showing {filteredCareers.length} careers
        </div>

      </section>

      {/* VIEW CAREER MODAL */}

      {viewingCareer && (
        <div
          className="acm-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setViewingCareer(null);
            }
          }}
        >
          <div className="acm-modal acm-view-modal">

            <div className="acm-modal-header">
              <div>
                <span>CAREER INFORMATION</span>
                <h2>Career Details</h2>
                <p>
                  View the complete career information.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setViewingCareer(null)}
                aria-label="Close popup"
              >
                <X />
              </button>
            </div>

            <div className="acm-edit-section">

              <div className="acm-career-detail-icon">
                <BriefcaseBusiness size={27} />
              </div>

              <div className="acm-career-details">

                <div>
                  <span>Career ID</span>
                  <strong>{viewingCareer.career_id}</strong>
                </div>

                <div>
                  <span>Career Name</span>
                  <strong>{viewingCareer.career_name}</strong>
                </div>

                <div>
                  <span>Career Type</span>
                  <strong>{viewingCareer.career_type}</strong>
                </div>

                <div>
                  <span>O*NET Occupation Code</span>
                  <strong>
                    {viewingCareer.onet_code || "Not linked"}
                  </strong>
                </div>

                <div className="full">
                  <span>Description</span>
                  <p>
                    {viewingCareer.description ||
                      "No description provided."}
                  </p>
                </div>

              </div>
            </div>

            <div className="acm-modal-actions">
              <button
                type="button"
                className="acm-cancel-button"
                onClick={() => setViewingCareer(null)}
              >
                Close
              </button>

              <button
                type="button"
                className="acm-primary-button"
                onClick={() => {
                  const career = viewingCareer;
                  setViewingCareer(null);
                  openEditCareer(career);
                }}
              >
                <Pencil size={16} />
                Edit Career
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ADD / EDIT CAREER MODAL */}

      {careerModal && (
        <div
          className="acm-modal-backdrop"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !saving
            ) {
              setCareerModal(false);
            }
          }}
        >
          <form
            className="acm-modal"
            onSubmit={saveCareer}
          >

            <div className="acm-modal-header">
              <div>
                <span>CAREER CONFIGURATION</span>

                <h2>
                  {editingCareer
                    ? "Edit Career"
                    : "Add New Career"}
                </h2>

                <p>
                  {editingCareer
                    ? "Update the career information below."
                    : "Enter the details to create a new career."}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setCareerModal(false)}
                aria-label="Close modal"
                disabled={saving}
              >
                <X />
              </button>
            </div>

            <div className="acm-edit-section">

              <h3>Career Details</h3>

              <div className="acm-form-grid">

                <label className="full">
                  Career Name
                  <input
                    type="text"
                    required
                    maxLength="100"
                    value={careerForm.career_name}
                    onChange={(event) =>
                      setCareerForm({
                        ...careerForm,
                        career_name: event.target.value,
                      })
                    }
                    placeholder="e.g. Software Developer"
                  />
                </label>

                <label className="full">
                  Career Type
                  <input
                    type="text"
                    required
                    maxLength="50"
                    value={careerForm.career_type}
                    onChange={(event) =>
                      setCareerForm({
                        ...careerForm,
                        career_type: event.target.value,
                      })
                    }
                    placeholder="e.g. Technical"
                    list="career-type-suggestions"
                  />

                  <datalist id="career-type-suggestions">
                    {careerTypes.map((type) => (
                      <option value={type} key={type} />
                    ))}
                  </datalist>
                </label>

                <label className="full">
                  Description
                  <textarea
                    rows="5"
                    value={careerForm.description}
                    onChange={(event) =>
                      setCareerForm({
                        ...careerForm,
                        description: event.target.value,
                      })
                    }
                    placeholder="Describe this career and its responsibilities..."
                  />
                </label>

              </div>
            </div>

            {/* O*NET OCCUPATION MAPPING */}

            <div className="acm-edit-section">
              <h3>O*NET Occupation Mapping</h3>

              <p className="acm-onet-help">
                Search the O*NET database and select the occupation that
                best matches this CMS career. This mapping is optional.
              </p>

              <div className="acm-onet-search-row">
                <input
                  type="text"
                  value={onetSearchKeyword}
                  onChange={(event) => {
                    setOnetSearchKeyword(event.target.value);
                    setOnetError("");
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      searchOnetOccupations();
                    }
                  }}
                  placeholder="Search O*NET occupations..."
                  aria-label="Search O*NET occupations"
                />

                <button
                  type="button"
                  className="acm-primary-button"
                  onClick={searchOnetOccupations}
                  disabled={onetLoading || onetSearchKeyword.trim().length < 2}
                >
                  <Search size={16} />
                  {onetLoading ? "Searching..." : "Search"}
                </button>
              </div>

              {onetError && (
                <p className="acm-onet-error" role="status">
                  {onetError}
                </p>
              )}

              {selectedOnetOccupation && careerForm.onet_code && (
                <div className="acm-onet-selected">
                  <div>
                    <span>Selected O*NET occupation</span>
                    {selectedOnetOccupation.title ? (
                      <strong>{selectedOnetOccupation.title}</strong>
                    ) : (
                      <strong>Existing saved mapping</strong>
                    )}
                    <small>O*NET-SOC code: {careerForm.onet_code}</small>
                  </div>

                  <button
                    type="button"
                    onClick={clearOnetOccupation}
                    aria-label="Remove O*NET mapping"
                  >
                    <X size={16} />
                    Remove
                  </button>
                </div>
              )}

              {onetResults.length > 0 && (
                <div className="acm-onet-results">
                  <span className="acm-onet-results-heading">
                    Matching occupations ({onetResults.length})
                  </span>

                  {onetResults.map((occupation) => (
                    <button
                      type="button"
                      className="acm-onet-result"
                      key={occupation.code}
                      onClick={() => selectOnetOccupation(occupation)}
                    >
                      <span className="acm-onet-result-main">
                        <strong>{occupation.title}</strong>
                       <small>{occupation.code}</small>
                      </span>
                      <span className="acm-onet-result-description">
                        {occupation.description}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="acm-modal-actions">

              <button
                type="button"
                className="acm-cancel-button"
                onClick={() => setCareerModal(false)}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="acm-primary-button"
                disabled={saving}
              >
                <Save size={17} />

                {saving
                  ? "Saving..."
                  : editingCareer
                  ? "Update Career"
                  : "Save Career"}
              </button>

            </div>

          </form>
        </div>
      )}

    </div>
  );
}

export default AdminCareerManagement;