
import React, { useEffect, useState } from "react";
import "./AdminSettings.css";

const API_BASE_URL = "https://career-mentor-system.onrender.com";

const AdminSettings = ({ onBack }) => {

    // ==========================================
    // ADMIN PROFILE
    // ==========================================

    const [admin, setAdmin] = useState({
        admin_id: "",
        admin_name: "",
        admin_email: ""
    });

    const [loading, setLoading] = useState(true);

    const [profileMessage, setProfileMessage] = useState({
        type: "",
        text: ""
    });

    // ==========================================
    // AUTHENTICATION HEADERS
    // ==========================================

    const getHeaders = () => {

        const token = localStorage.getItem("admin_access_token");

        if (!token) {
            throw new Error(
                "Admin session expired. Please log in again."
            );
        }

        return {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
        };
    };

    // ==========================================
    // FETCH ADMIN DETAILS
    // ==========================================

    const fetchAdminDetails = async () => {

        setLoading(true);

        try {

            const response = await fetch(
                `${API_BASE_URL}/admin-settings/me`,
                {
                    method: "GET",
                    headers: getHeaders()
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.detail ||
                    "Unable to load administrator information."
                );
            }

            setAdmin(data);

        } catch (error) {

            setProfileMessage({
                type: "error",
                text: error.message
            });

        } finally {

            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAdminDetails();
    }, []);

    // ==========================================
    // LOADING SCREEN
    // ==========================================

    if (loading) {

        return (
            <div className="admin-settings-loading">
                <div className="admin-settings-spinner"></div>
                <p>Loading admin settings...</p>
            </div>
        );
    }

    // ==========================================
    // RENDER - READ ONLY
    // ==========================================

    return (

        <div className="admin-settings-page">

            {/* PAGE HEADER */}

            <div className="admin-settings-header">

                <div className="admin-settings-heading">

                    <div className="admin-settings-main-icon">
                        <i className="fas fa-cog"></i>
                    </div>

                    <div>
                        <span className="admin-settings-breadcrumb">
                            SYSTEM ADMINISTRATION / SETTINGS
                        </span>

                        <h2>Admin Account & Settings</h2>

                        <p>
                            View your administrator account information.
                        </p>
                    </div>

                </div>

               
            </div>

            {/* ADMINISTRATOR PROFILE */}

            <div className="admin-settings-grid">

                <div className="admin-settings-card">

                    <div className="admin-settings-card-header">

                        <div className="admin-settings-icon profile-icon">
                            <i className="fas fa-user-shield"></i>
                        </div>

                        <div>
                            <h3>Administrator Profile</h3>
                            <p>View your account information.</p>
                        </div>

                    </div>

                    {/* PROFILE SUMMARY */}

                    <div className="admin-settings-profile">

                        <div className="admin-settings-avatar">
                            {admin.admin_name
                                ? admin.admin_name.charAt(0).toUpperCase()
                                : "A"
                            }
                        </div>

                        <div>
                            <h3>
                                {admin.admin_name || "Administrator"}
                            </h3>

                            <span>System Administrator</span>
                        </div>

                    </div>

                    {/* READ ONLY PROFILE DETAILS */}

                    <div className="admin-settings-readonly">

                        <div className="admin-settings-field">

                            <label htmlFor="admin-id">
                                Administrator ID
                            </label>

                            <input
                                id="admin-id"
                                type="text"
                                value={admin.admin_id ?? ""}
                                readOnly
                            />

                        </div>

                        <div className="admin-settings-field">

                            <label htmlFor="admin-name">
                                Full Name
                            </label>

                            <input
                                id="admin-name"
                                type="text"
                                value={admin.admin_name ?? ""}
                                readOnly
                            />

                        </div>

                        <div className="admin-settings-field">

                            <label htmlFor="admin-email">
                                Email Address
                            </label>

                            <input
                                id="admin-email"
                                type="email"
                                value={admin.admin_email ?? ""}
                                readOnly
                            />

                        </div>

                        {/* READ ONLY INFORMATION */}

                        <div className="admin-settings-message">
                            <i className="fas fa-lock"></i>
                            Administrator account information is read-only.
                        </div>

                    </div>

                    {/* ERROR MESSAGE */}

                    {profileMessage.text && (
                        <div
                            className={`admin-settings-message ${profileMessage.type}`}
                            role="alert"
                        >
                            {profileMessage.text}
                        </div>
                    )}

                </div>

            </div>

        </div>
    );
};

export default AdminSettings;
