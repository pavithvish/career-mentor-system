import React, { useEffect, useRef, useState } from "react";
import "./Profile.css";

const API_BASE_URL = "http://127.0.0.1:8000";

function Profile() {
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [profileImage, setProfileImage] = useState(null);

  const fileInputRef = useRef(null);

  // ============================================================
  // LOAD CURRENT STUDENT
  // ============================================================

  const loadProfile = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("access_token");

      if (!token) {
        setError("Please login again.");
        return;
      }

      const response = await fetch(
        `${API_BASE_URL}/students/me`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        }
      );

      if (!response.ok) {
        if (response.status === 401) {
          setError("Your session has expired. Please login again.");
        } else {
          setError("Unable to load profile.");
        }

        return;
      }

      const data = await response.json();

      setStudent(data);
    } catch (err) {
      console.error("Profile loading error:", err);
      setError("Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  };

  // ============================================================
  // LOAD PROFILE WHEN PAGE OPENS
  // ============================================================

  useEffect(() => {
    loadProfile();

    const savedImage = localStorage.getItem("student_profile_image");

    if (savedImage) {
      setProfileImage(savedImage);
    }
  }, []);

  // ============================================================
  // PROFILE PHOTO
  // ============================================================

  const handleCameraClick = () => {
    fileInputRef.current?.click();
  };

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    // Only allow image files
    if (!file.type.startsWith("image/")) {
      alert("Please select an image file.");
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      const imageData = reader.result;

      setProfileImage(imageData);

      // Temporary frontend storage.
      // Backend image upload can be connected later.
      localStorage.setItem(
        "student_profile_image",
        imageData
      );
    };

    reader.readAsDataURL(file);
  };

  // ============================================================
  // BACK BUTTON
  // ============================================================

  const handleBack = () => {
    window.history.back();
  };

  // ============================================================
  // LOADING
  // ============================================================

  if (loading) {
    return (
      <div className="profile-page">
        <div className="profile-background-shape shape-one"></div>
        <div className="profile-background-shape shape-two"></div>

        <header className="profile-header">
          <div className="profile-header-inner">

            <button
              className="profile-back-button"
              onClick={handleBack}
              type="button"
            >
              ←
            </button>

            <div className="profile-heading">
              <span className="profile-eyebrow">
                STUDENT
              </span>

              <h1>Profile</h1>

              <p>
                Manage your personal information
              </p>
            </div>

          </div>
        </header>

        <main className="profile-content">
          <div className="profile-loading-card">
            <div className="profile-spinner"></div>
            <p>Loading profile...</p>
          </div>
        </main>
      </div>
    );
  }

  // ============================================================
  // ERROR
  // ============================================================

  if (error) {
    return (
      <div className="profile-page">

        <div className="profile-background-shape shape-one"></div>
        <div className="profile-background-shape shape-two"></div>
        <div className="profile-dot-pattern dots-top"></div>

        <header className="profile-header">
          <div className="profile-header-inner">

            <button
              className="profile-back-button"
              onClick={handleBack}
              type="button"
            >
              ←
            </button>

            <div className="profile-heading">
              <span className="profile-eyebrow">
                STUDENT
              </span>

              <h1>Profile</h1>

              <p>
                Manage your personal information
              </p>
            </div>

          </div>
        </header>

        <main className="profile-content">

          <div className="profile-error-card">

            <div className="profile-error-icon">
              !
            </div>

            <h2>Unable to load profile</h2>

            <p>{error}</p>

            <button
              className="profile-retry-button"
              onClick={loadProfile}
              type="button"
            >
              Try Again
            </button>

          </div>

        </main>

      </div>
    );
  }

  // ============================================================
  // PROFILE INITIAL
  // ============================================================

  const profileInitial =
    student?.full_name?.charAt(0)?.toUpperCase() || "?";

  return (
    <div className="profile-page">

      {/* ========================================================
          BACKGROUND DECORATION
      ======================================================== */}

      <div className="profile-background-shape shape-one"></div>

      <div className="profile-background-shape shape-two"></div>

      <div className="profile-background-shape shape-three"></div>

      <div className="profile-dot-pattern dots-top"></div>

      <div className="profile-dot-pattern dots-bottom"></div>


      {/* ========================================================
          HEADER
      ======================================================== */}

      <header className="profile-header">

        <div className="profile-header-decoration"></div>

        <div className="profile-header-inner">

          <button
            className="profile-back-button"
            onClick={handleBack}
            type="button"
            aria-label="Go back"
          >
            ←
          </button>

          <div className="profile-heading">


            <h1> My Profile</h1>

            <p>
              Manage your personal information
            </p>

          </div>

        </div>

      </header>


      {/* ========================================================
          MAIN CONTENT
      ======================================================== */}

      <main className="profile-content">


        {/* ======================================================
            STUDENT SUMMARY CARD
        ====================================================== */}

        <section className="student-summary-card">

          <div className="student-summary-inner">

            {/* PROFILE PHOTO */}

            <div className="student-avatar-wrapper">

              <div className="student-avatar">

                {profileImage ? (
                  <img
                    src={profileImage}
                    alt="Student profile"
                  />
                ) : (
                  <span>
                    {profileInitial}
                  </span>
                )}

              </div>

              {/* CAMERA BUTTON */}

              <button
                className="profile-camera-button"
                type="button"
                onClick={handleCameraClick}
                aria-label="Upload profile photo"
              >
                📷
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="profile-file-input"
              />

            </div>


            {/* STUDENT INFORMATION */}

            <div className="student-summary-information">

              <h2>
                {student?.full_name || "—"}
              </h2>

              <div className="student-summary-meta">

                <span>
                  {student?.matric_no || "—"}
                </span>

                <span className="meta-dot">
                  •
                </span>

                <span>
                  {student?.programme || "—"}
                </span>

              </div>

              <div className="student-status">

                <span className="status-dot"></span>

                {student?.status || "—"}

              </div>

            </div>

          </div>

        </section>


        {/* ======================================================
            DETAILS TITLE
        ====================================================== */}

        <section className="details-section">

          <div className="details-heading">

            <span>
              YOUR DETAILS
            </span>

            <h2>
              Personal Information
            </h2>

          </div>


          {/* ====================================================
              INFORMATION GRID
          ==================================================== */}

          <div className="profile-details-grid">


            {/* FULL NAME */}

            <div className="profile-info-card">

              <div className="profile-info-icon">
                <span>♙</span>
              </div>

              <div className="profile-info-content">

                <span className="profile-info-label">
                  FULL NAME
                </span>

                <strong>
                  {student?.full_name || "—"}
                </strong>

              </div>

            </div>


            {/* STUDENT ID */}

            <div className="profile-info-card">

              <div className="profile-info-icon">
                <span>▣</span>
              </div>

              <div className="profile-info-content">

                <span className="profile-info-label">
                  STUDENT ID
                </span>

                <strong>
                  {student?.student_id ?? "—"}
                </strong>

              </div>

            </div>


            {/* MATRIC NUMBER */}

            <div className="profile-info-card">

              <div className="profile-info-icon">
                <span>🎓</span>
              </div>

              <div className="profile-info-content">

                <span className="profile-info-label">
                  MATRIC NUMBER
                </span>

                <strong>
                  {student?.matric_no || "—"}
                </strong>

              </div>

            </div>


            {/* EMAIL */}

            <div className="profile-info-card">

              <div className="profile-info-icon">
                <span>✉</span>
              </div>

              <div className="profile-info-content">

                <span className="profile-info-label">
                  EMAIL ADDRESS
                </span>

                <strong>
                  {student?.email || "—"}
                </strong>

              </div>

            </div>


            {/* PROGRAMME */}

            <div className="profile-info-card">

              <div className="profile-info-icon">
                <span>▤</span>
              </div>

              <div className="profile-info-content">

                <span className="profile-info-label">
                  PROGRAMME
                </span>

                <strong>
                  {student?.programme || "—"}
                </strong>

              </div>

            </div>


            {/* YEAR OF STUDY */}

            <div className="profile-info-card">

              <div className="profile-info-icon">
                <span>▣</span>
              </div>

              <div className="profile-info-content">

                <span className="profile-info-label">
                  YEAR OF STUDY
                </span>

                <strong>
                  {student?.year_of_study
                    ? `Year ${student.year_of_study}`
                    : "—"}
                </strong>

              </div>

            </div>

          </div>

        </section>

      </main>

    </div>
  );
}

export default Profile;