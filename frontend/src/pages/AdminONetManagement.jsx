
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertCircle,
  BookOpen,
  BriefcaseBusiness,
  CheckCircle2,
  Database,
  FileText,
  LoaderCircle,
  RefreshCw,
  Search,
  Server,
  Wrench,
} from "lucide-react";

import "./AdminONetManagement.css";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";

function AdminONetManagement() {
  const [careers, setCareers] = useState([]);
  const [selectedCareer, setSelectedCareer] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  const [onetProfile, setOnetProfile] = useState(null);
  const [searchResults, setSearchResults] = useState([]);
  const [selectedOccupationCode, setSelectedOccupationCode] = useState("");

  const [careersLoading, setCareersLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);

  const [careersError, setCareersError] = useState("");
  const [profileError, setProfileError] = useState("");

  const getToken = useCallback(() => {
    return localStorage.getItem("admin_access_token");
  }, []);

  // ----------------------------------------------------------
  // LOAD CMS CAREERS
  // ----------------------------------------------------------

  const loadCareers = useCallback(async () => {
    setCareersLoading(true);
    setCareersError("");

    try {
      const token = getToken();

      if (!token) {
        throw new Error("Administrator session not found. Please log in again.");
      }

      const response = await fetch(`${API_BASE_URL}/careers/`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          data?.detail || "Unable to load CMS careers."
        );
      }

      if (!Array.isArray(data)) {
        throw new Error("Unexpected response received from the careers API.");
      }

      // Strict Computer Science / IT scope:
      // Only show CMS careers mapped to O*NET Computer and Mathematical
      // Occupations (SOC major group 15). Unmapped or unrelated careers
      // are intentionally excluded from this O*NET management page.
      const computerCareers = data.filter((career) =>
        (String(career?.onet_code || "").trim().startsWith("15-12") ||
         String(career?.onet_code || "").trim().startsWith("15-2051"))
      );

      setCareers(computerCareers);

      // Keep the current selection if it still exists.
      setSelectedCareer((previous) => {
        const stillExists = computerCareers.some(
          (career) => career.career_name === previous
        );

        if (stillExists) {
          return previous;
        }

        return computerCareers.length > 0
          ? computerCareers[0].career_name
          : "";
      });
    } catch (error) {
      console.error("Load careers error:", error);
      setCareersError(
        error.message || "Unable to load CMS careers."
      );
    } finally {
      setCareersLoading(false);
    }
  }, [getToken]);

  useEffect(() => {
    loadCareers();
  }, [loadCareers]);

  // ----------------------------------------------------------
  // LOAD O*NET OCCUPATION PROFILE
  // ----------------------------------------------------------

  const loadOnetProfile = useCallback(async (careerName, onetCode = "") => {
    if ((!careerName || !careerName.trim()) && !onetCode) {
      setOnetProfile(null);
      setProfileError("");
      return;
    }

    setProfileLoading(true);
    setProfileError("");
    setOnetProfile(null);

    try {
      const query = new URLSearchParams(
        onetCode
          ? { onet_code: onetCode }
          : { career_name: careerName.trim() }
      );

      const response = await fetch(
        `${API_BASE_URL}/onet/occupation-profile?${query.toString()}`
      );

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          data?.detail || "Unable to retrieve the O*NET occupation profile."
        );
      }

      setOnetProfile(data);
    } catch (error) {
      console.error("O*NET profile error:", error);
      setProfileError(
        error.message || "Unable to retrieve the O*NET profile."
      );
    } finally {
      setProfileLoading(false);
    }
  }, []);

  // ----------------------------------------------------------
  // SEARCH O*NET OCCUPATIONS AND RELATED CAREERS
  // ----------------------------------------------------------

  const searchOccupations = async (value) => {
    const keyword = (value || "").trim();

    if (!keyword) {
      setProfileError("Please enter a career or occupation name.");
      setOnetProfile(null);
      setSearchResults([]);
      setSelectedOccupationCode("");
      return;
    }

    setProfileLoading(true);
    setProfileError("");
    setOnetProfile(null);
    setSearchResults([]);
    setSelectedOccupationCode("");

    try {
      const query = new URLSearchParams({ keyword });
      const response = await fetch(
        `${API_BASE_URL}/onet/search-occupations?${query.toString()}`
      );
      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          data?.detail || "Unable to search the O*NET database."
        );
      }

      // O*NET SOC major group 15 covers Computer and Mathematical
      // Occupations. Never display unrelated occupations in this CMS view.
      const results = Array.isArray(data?.occupations)
        ? data.occupations.filter((occupation) =>
            String(occupation?.code || "").startsWith("15-")
          )
        : [];

      if (results.length === 0) {
        throw new Error(
          `No matching Computer Science / IT occupation was found for "${keyword}". Search using a relevant computer or IT job title.`
        );
      }

      // Show all matching and related occupations as selectable tabs.
      // Open the closest match by default, while keeping every tab visible.
      setSearchResults(results);
      setSelectedOccupationCode(results[0].code);
      await loadOnetProfile(results[0].title, results[0].code);
    } catch (error) {
      console.error("O*NET occupation search error:", error);
      setProfileError(error.message || "O*NET search failed.");
    } finally {
      setProfileLoading(false);
    }
  };

  // Selecting a CMS career also searches for related O*NET occupations.
  // It no longer jumps directly to one profile and hides the other choices.
  const handleCareerSelect = (event) => {
    const careerName = event.target.value;

    setSelectedCareer(careerName);
    setSearchTerm(careerName);
    setOnetProfile(null);
    setProfileError("");
    setSearchResults([]);
    setSelectedOccupationCode("");

    if (careerName) {
      searchOccupations(careerName);
    }
  };

  const handleSearch = async (event) => {
    event.preventDefault();
    await searchOccupations(searchTerm);
  };

  const handleOccupationSelect = async (occupation) => {
    setSelectedOccupationCode(occupation.code);
    await loadOnetProfile(occupation.title, occupation.code);
  };

  // ----------------------------------------------------------
  // FILTER CMS CAREERS
  // ----------------------------------------------------------

  const filteredCareers = useMemo(() => {
    return careers.filter((career) =>
      (career.career_name || "")
        .toLowerCase()
        .includes(searchTerm.toLowerCase())
    );
  }, [careers, searchTerm]);

  // ----------------------------------------------------------
  // MAIN CONTENT
  // ----------------------------------------------------------

  return (
    <div className="admin-onet-page">

      {/* PAGE HEADER */}

      <div className="admin-onet-header">
        <div>
          <div className="admin-onet-eyebrow">
            <Database size={15} />
            EXTERNAL CAREER REFERENCE
          </div>

          <h2>O*NET Data Management</h2>

          <p>
            Explore occupational information from the O*NET 31.0
            reference database and compare it with CMS career profiles.
          </p>
        </div>

        <button
          type="button"
          className="admin-onet-refresh"
          onClick={loadCareers}
          disabled={careersLoading}
        >
          <RefreshCw
            size={16}
            className={careersLoading ? "admin-onet-spinning" : ""}
          />
          Refresh Careers
        </button>
      </div>

      {/* DATABASE INFORMATION */}

      <section className="admin-onet-source-card">
        <div className="admin-onet-source-icon">
          <Server size={23} />
        </div>

        <div className="admin-onet-source-content">
          <div className="admin-onet-source-title">
            <h3>O*NET 31.0 Reference Database</h3>

            <span className="admin-onet-readonly">
              Read only
            </span>
          </div>

          <p>
            Occupational information is retrieved from the separate
            onet_31_0 database. Official O*NET records are not edited
            through the CMS.
          </p>
        </div>
      </section>

      {/* CAREER SEARCH */}

      <section className="admin-onet-search-section">
        <div className="admin-onet-section-heading">
          <div>
            <h3>Find an Occupation</h3>
            <p>
              Select a CMS career or search for a Computer Science / IT occupation.
            </p>
          </div>

          <Search size={21} />
        </div>

        {careersError && (
          <div className="admin-onet-alert error">
            <AlertCircle size={17} />
            <span>{careersError}</span>
          </div>
        )}

        <form
          className="admin-onet-search-form"
          onSubmit={handleSearch}
        >
          <div className="admin-onet-field">
            <label htmlFor="onet-career-select">
              CMS Career Profiles
            </label>

            <select
              id="onet-career-select"
              value={selectedCareer}
              onChange={handleCareerSelect}
              disabled={careersLoading || careers.length === 0}
            >
              <option value="">
                {careersLoading
                  ? "Loading careers..."
                  : careers.length === 0
                  ? "No CMS careers available"
                  : "Select a career"}
              </option>

              {careers.map((career) => (
                <option
                  key={career.career_id}
                  value={career.career_name}
                >
                  {career.career_name}
                </option>
              ))}
            </select>
          </div>

          <div className="admin-onet-field admin-onet-search-input">
            <label htmlFor="onet-search-input">
              Search by career or occupation name
            </label>

            <input
              id="onet-search-input"
              type="text"
              placeholder="e.g. Data Scientist"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
          </div>

          <button
            type="submit"
            className="admin-onet-search-button"
            disabled={profileLoading || !searchTerm.trim()}
          >
            {profileLoading ? (
              <LoaderCircle size={17} className="admin-onet-spinning" />
            ) : (
              <Search size={17} />
            )}

            Search O*NET
          </button>
        </form>

        {searchResults.length > 0 && (
          <div className="admin-onet-search-results">
            <div className="admin-onet-search-results-heading">
              <div>
                <h4>Related Computer Science / IT occupations</h4>
                <p>
                  Select a tab to view that occupation's profile. The closest
                  match is selected first; related occupations follow.
                </p>
              </div>
              <span className="admin-onet-match-count">{searchResults.length}</span>
            </div>

            <div
              className="admin-onet-occupation-tabs"
              role="tablist"
              aria-label="Matching and related O*NET occupations"
            >
              {searchResults.map((occupation, index) => {
                const isSelected = selectedOccupationCode === occupation.code;

                return (
                  <button
                    type="button"
                    role="tab"
                    id={`onet-tab-${occupation.code.replace(/[^a-zA-Z0-9]/g, "-")}`}
                    aria-selected={isSelected}
                    aria-controls="onet-occupation-tab-panel"
                    tabIndex={isSelected ? 0 : -1}
                    className={`admin-onet-occupation-tab ${isSelected ? "active" : ""}`}
                    key={occupation.code}
                    title={`${occupation.title} (SOC ${occupation.code})`}
                    onClick={() => handleOccupationSelect(occupation)}
                  >
                    <span className="admin-onet-occupation-tab-title">
                      {occupation.title}
                    </span>
                    <span className="admin-onet-occupation-tab-code">
                      {index === 0 ? "Closest match" : `SOC ${occupation.code}`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {!careersLoading && careers.length > 0 && (
          <p className="admin-onet-career-count">
            {filteredCareers.length} matching CS/IT CMS career
            {filteredCareers.length === 1 ? "" : "s"} in the current list.
          </p>
        )}

      {/* SELECTED OCCUPATION TAB CONTENT */}
      {(searchResults.length > 0 || profileLoading || profileError) && (
      <div
        className="admin-onet-tab-content"
        id="onet-occupation-tab-panel"
        role="tabpanel"
        aria-label="Selected O*NET occupation profile"
      >

      {/* PROFILE LOADING */}

      {profileLoading && (
        <div className="admin-onet-loading">
          <LoaderCircle size={30} className="admin-onet-spinning" />
          <h3>Retrieving occupation information</h3>
          <p>Connecting to the O*NET 31.0 reference database...</p>
        </div>
      )}

      {/* PROFILE ERROR */}

      {!profileLoading && profileError && (
        <div className="admin-onet-alert error admin-onet-profile-error">
          <AlertCircle size={19} />
          <div>
            <strong>Occupation profile unavailable</strong>
            <p>{profileError}</p>
          </div>
        </div>
      )}

      {/* OCCUPATION PROFILE */}

      {!profileLoading && onetProfile && (
        <div className="admin-onet-results">

          {/* OCCUPATION OVERVIEW */}

          <section className="admin-onet-profile-hero">
            <div className="admin-onet-profile-icon">
              <BriefcaseBusiness size={25} />
            </div>

            <div className="admin-onet-profile-details">
              <span className="admin-onet-profile-label">
                O*NET OCCUPATION PROFILE
              </span>

              <h2>{onetProfile.title}</h2>

              <div className="admin-onet-profile-code">
                O*NET-SOC {onetProfile.code}
              </div>

              <p>{onetProfile.description}</p>

              {Array.isArray(onetProfile.reported_job_titles) &&
                onetProfile.reported_job_titles.length > 0 && (
                  <div className="admin-onet-reported-titles">
                    <h4>Sample of reported job titles</h4>
                    <div className="admin-onet-reported-title-list">
                      {onetProfile.reported_job_titles.map((jobTitle, index) => (
                        <span className="admin-onet-reported-title" key={`${jobTitle}-${index}`}>
                          {jobTitle}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
            </div>
          </section>

          {/* SOURCE NOTE */}

          <div className="admin-onet-source-note">
            <Activity size={17} />
            <span>
              {onetProfile.source_note ||
                "Occupational information retrieved from the O*NET reference database."}
            </span>
          </div>

          {/* SUMMARY CARDS */}

          <div className="admin-onet-summary-grid">
            <article className="admin-onet-summary-card">
              <div className="admin-onet-summary-icon blue">
                <Activity size={20} />
              </div>
              <span>Work Activities</span>
              <strong>{onetProfile.activities?.length || 0}</strong>
            </article>

            <article className="admin-onet-summary-card">
              <div className="admin-onet-summary-icon purple">
                <CheckCircle2 size={20} />
              </div>
              <span>Essential Skills</span>
              <strong>{onetProfile.skills?.length || 0}</strong>
            </article>

            <article className="admin-onet-summary-card">
              <div className="admin-onet-summary-icon teal">
                <Wrench size={20} />
              </div>
              <span>Technologies</span>
              <strong>{onetProfile.technologies?.length || 0}</strong>
            </article>

            <article className="admin-onet-summary-card">
              <div className="admin-onet-summary-icon orange">
                <FileText size={20} />
              </div>
              <span>Tasks</span>
              <strong>{onetProfile.tasks?.length || 0}</strong>
            </article>
          </div>

          {/* WORK ACTIVITIES */}

          <section className="admin-onet-data-section">
            <div className="admin-onet-data-heading">
              <div className="admin-onet-data-heading-icon blue">
                <Activity size={20} />
              </div>

              <div>
                <h3>Work Activities</h3>
                <p>Important activities associated with this occupation.</p>
              </div>
            </div>

            {onetProfile.activities?.length > 0 ? (
              <div className="admin-onet-item-grid">
                {onetProfile.activities.map((item, index) => (
                  <article
                    className="admin-onet-item-card"
                    key={`${item}-${index}`}
                  >
                    <span className="admin-onet-item-number">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <p>{item}</p>
                  </article>
                ))}
              </div>
            ) : (
              <p className="admin-onet-empty">
                No work activities are available for this occupation.
              </p>
            )}
          </section>

          {/* ESSENTIAL SKILLS */}

          <section className="admin-onet-data-section">
            <div className="admin-onet-data-heading">
              <div className="admin-onet-data-heading-icon purple">
                <CheckCircle2 size={20} />
              </div>

              <div>
                <h3>Essential Skills</h3>
                <p>Skills associated with the selected occupation.</p>
              </div>
            </div>

            {onetProfile.skills?.length > 0 ? (
              <div className="admin-onet-tag-list">
                {onetProfile.skills.map((item, index) => (
                  <span
                    className="admin-onet-tag"
                    key={`${item}-${index}`}
                  >
                    <CheckCircle2 size={15} />
                    {item}
                  </span>
                ))}
              </div>
            ) : (
              <p className="admin-onet-empty">
                No skills are available.
              </p>
            )}
          </section>

          {/* TECHNOLOGIES */}

          <section className="admin-onet-data-section">
            <div className="admin-onet-data-heading">
              <div className="admin-onet-data-heading-icon teal">
                <Wrench size={20} />
              </div>

              <div>
                <h3>Technology Skills</h3>
                <p>
                  Software and technology examples associated with this
                  occupation.
                </p>
              </div>
            </div>

            {onetProfile.technologies?.length > 0 ? (
              <div className="admin-onet-tag-list">
                {onetProfile.technologies.map((item, index) => (
                  <span
                    className="admin-onet-tag"
                    key={`${item}-${index}`}
                  >
                    <Wrench size={15} />
                    {item}
                  </span>
                ))}
              </div>
            ) : (
              <p className="admin-onet-empty">
                No technology information is available.
              </p>
            )}
          </section>

          {/* TASKS */}

          <section className="admin-onet-data-section">
            <div className="admin-onet-data-heading">
              <div className="admin-onet-data-heading-icon orange">
                <BookOpen size={20} />
              </div>

              <div>
                <h3>Occupation Tasks</h3>
                <p>Examples of tasks performed in this occupation.</p>
              </div>
            </div>

            {onetProfile.tasks?.length > 0 ? (
              <div className="admin-onet-task-list">
                {onetProfile.tasks.map((item, index) => (
                  <div
                    className="admin-onet-task-item"
                    key={`${item}-${index}`}
                  >
                    <CheckCircle2 size={18} />
                    <p>{item}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="admin-onet-empty">
                No occupation tasks are available.
              </p>
            )}
          </section>

          {/* SOURCE FOOTER */}

          <div className="admin-onet-footer">
            <Database size={17} />
            <span>
              Data source: {onetProfile.source || "O*NET 31.0"}
            </span>
          </div>
        </div>
      )}

      </div>
      )}
      </section>

      {/* INITIAL EMPTY STATE */}

      {!profileLoading &&
        !profileError &&
        !onetProfile &&
        searchResults.length === 0 &&
        !careersLoading && (
          <div className="admin-onet-empty-state">
            <div className="admin-onet-empty-icon">
              <Database size={30} />
            </div>

            <h3>Explore O*NET Occupation Data</h3>

            <p>
              Select a CMS career or enter an occupation name above
              to retrieve its O*NET reference profile.
            </p>
          </div>
        )}
    </div>
  );
}

export default AdminONetManagement;
