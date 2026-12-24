import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { jsPDF } from "jspdf";
import {
    Document,
    Packer,
    Paragraph,
    TextRun,
    HeadingLevel,
    AlignmentType
} from "docx";
import { saveAs } from "file-saver";
import assessmentOwl from "../assets/assessment-owl.png";
import "./ResumeBuilder.css";

const API = "https://career-mentor-system.onrender.com";

const createEmptyResume = () => ({
    personal: {
        full_name: "",
        email: "",
        phone_number: "",
        professional_summary: "",
        linkedin_url: "",
        github_url: ""
    },
    education: [],
    skills: [],
    projects: [],
    experiences: [
        {
            company_name: "",
            position: "",
            duration: "",
            description: ""
        }
    ],
    certifications: []
});

const clean = (value) => String(value || "").trim();

const normalizeExternalUrl = (value) => {
    const url = clean(value);
    if (!url) return "";
    return /^https?:\/\//i.test(url) ? url : `https://${url}`;
};

// Joins hard line breaks left over from copy-pasting, but keeps
// blank-line paragraphs and lines that start with a bullet.
const toParagraphs = (value) =>
    clean(value)
        .replace(/\r/g, "")
        .replace(/\n\s*(?=[•\-*]\s)/g, "\n\n")
        .split(/\n\s*\n/)
        .map((part) => part.replace(/\s+/g, " ").trim())
        .filter(Boolean);

// 2026-10-06 -> Oct 2026 (any other format is left as typed)
const formatDate = (value) => {
    const match = /^(\d{4})-(\d{2})(-\d{2})?$/.exec(clean(value));
    if (!match) return clean(value);

    const months = [
        "Jan", "Feb", "Mar", "Apr", "May", "Jun",
        "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
    ];

    const month = months[Number(match[2]) - 1];
    return month ? `${month} ${match[1]}` : clean(value);
};

// One line per proficiency level, highest level first
const groupSkills = (skills) =>
    ["Expert", "Advanced", "Intermediate", "Beginner"]
        .map((level) => ({
            level,
            names: skills
                .filter(
                    (item) =>
                        clean(item.skill_name) &&
                        (item.proficiency_level || "Beginner") === level
                )
                .map((item) => clean(item.skill_name))
                .join(", ")
        }))
        .filter((group) => group.names);

function EditorSection({ title, description, children }) {
    return (
        <section className="resume-editor-section">
            <h2>{title}</h2>

            {description && (
                <p className="resume-section-description">
                    {description}
                </p>
            )}

            {children}
        </section>
    );
}

function ResumeBuilder() {
    const navigate = useNavigate();

    const [resume, setResume] = useState(createEmptyResume);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [exporting, setExporting] = useState("");
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [isDirty, setIsDirty] = useState(false);
    const [lastSaved, setLastSaved] = useState("");
    const editRevision = useRef(0);

    const token = localStorage.getItem("access_token");

    // =====================================================
    // LOAD RESUME
    // =====================================================

    useEffect(() => {
        const loadResume = async () => {
            try {
                setLoading(true);
                setError("");

                if (!token) {
                    throw new Error("Please log in again.");
                }

                const headers = {
                    Authorization: `Bearer ${token}`
                };

                const studentResponse = await fetch(
                    `${API}/students/me`,
                    { headers }
                );

                if (!studentResponse.ok) {
                    throw new Error(
                        "Unable to load student profile."
                    );
                }

                const student = await studentResponse.json();

                const studentId =
                    student.student_id ||
                    localStorage.getItem("student_id");

                if (!studentId) {
                    throw new Error("Student ID was not found.");
                }

                // Load separately saved Resume Builder data
                const savedResponse = await fetch(
                    `${API}/resume/me`,
                    { headers }
                );

                let savedResult = {};

                if (savedResponse.ok) {
                    savedResult = await savedResponse.json();
                } else if (savedResponse.status !== 404) {
                    throw new Error(
                        "Unable to load saved resume."
                    );
                }

                const savedData = savedResult.resume_data;

                if (savedData) {
                    const defaults = createEmptyResume();

                    setResume({
                        ...defaults,
                        ...savedData,

                        personal: {
                            ...defaults.personal,
                            ...Object.fromEntries(
                                Object.entries(savedData.personal || {}).filter(
                                    ([key]) => key !== "programme"
                                )
                            )
                        },

                        education: Array.isArray(savedData.education)
                            ? savedData.education
                            : [],

                        skills: Array.isArray(savedData.skills)
                            ? savedData.skills
                            : [],

                        projects: Array.isArray(savedData.projects)
                            ? savedData.projects
                            : [],

                        experiences: Array.isArray(savedData.experiences)
                            ? savedData.experiences
                            : [],

                        certifications: Array.isArray(
                            savedData.certifications
                        )
                            ? savedData.certifications
                            : []
                    });

                    setLastSaved(
                        savedResult.updated_at ||
                        savedResult.updatedAt ||
                        ""
                    );

                    return;
                }

                // First-time resume: populate from Career Profile
                const endpoints = [
                    "skills",
                    "projects",
                    "experiences",
                    "certifications"
                ];

                const responses = await Promise.all(
                    endpoints.map((endpoint) =>
                        fetch(
                            `${API}/portfolio/students/${studentId}/${endpoint}`,
                            { headers }
                        )
                    )
                );

                if (responses.some((response) => !response.ok)) {
                    throw new Error(
                        "Unable to load Career Profile information."
                    );
                }

                const [
                    skills,
                    projects,
                    experiences,
                    certifications
                ] = await Promise.all(
                    responses.map((response) => response.json())
                );

                const existingExperiences = experiences
                    .filter(
                        (item) =>
                            item.has_experience !== false &&
                            item.company_name !== "No Experience"
                    )
                    .map((item) => ({
                        company_name: item.company_name || "",
                        position: item.position || "",
                        duration: item.duration || "",
                        description: item.description || ""
                    }));

                setResume({
                    personal: {
                        full_name: student.full_name || "",
                        email: student.email || "",
                        phone_number: student.phone_number || "",
                        professional_summary: "",
                        linkedin_url: "",
                        github_url: ""
                    },

                    education: [],

                    skills: skills.map((item) => ({
                        skill_name:
                            item.skill_name ||
                            item.skill?.skill_name ||
                            "",
                        proficiency_level:
                            item.proficiency_level || "Beginner"
                    })),

                    projects: projects.map((item) => ({
                        project_name: item.project_name || "",
                        description: item.description || "",
                        technologies_used:
                            item.technologies_used || ""
                    })),

                    experiences: existingExperiences.length
                        ? existingExperiences
                        : [
                            {
                                company_name: "",
                                position: "",
                                duration: "",
                                description: ""
                            }
                        ],

                    certifications: certifications.map((item) => ({
                        certification_name:
                            item.certification_name ||
                            item.certification?.certification_name ||
                            "",
                        certificate_type:
                            item.certificate_type || "",
                        issuer: item.issuer || "",
                        issue_date: item.issue_date || "",
                        credential_id: item.credential_id || ""
                    }))
                });

            } catch (err) {
                console.error("Resume loading error:", err);
                setError(err.message || "Unable to load resume.");
            } finally {
                setLoading(false);
            }
        };

        loadResume();
    }, [token]);

    // =====================================================
    // UPDATE PERSONAL INFORMATION
    // =====================================================

    const updatePersonal = (field, value) => {
        setResume((previous) => ({
            ...previous,
            personal: {
                ...previous.personal,
                [field]: value
            }
        }));

        editRevision.current += 1;
        setIsDirty(true);
        setMessage("");
    };

    // =====================================================
    // UPDATE REPEATING ITEMS
    // =====================================================

    const updateItem = (section, index, field, value) => {
        setResume((previous) => ({
            ...previous,
            [section]: previous[section].map(
                (item, itemIndex) =>
                    itemIndex === index
                        ? { ...item, [field]: value }
                        : item
            )
        }));

        editRevision.current += 1;
        setIsDirty(true);
        setMessage("");
    };

    // =====================================================
    // ADD ITEM
    // =====================================================

    const addItem = (section, newItem) => {
        setResume((previous) => ({
            ...previous,
            [section]: [
                ...previous[section],
                newItem
            ]
        }));

        editRevision.current += 1;
        setIsDirty(true);
        setMessage("");
    };

    // =====================================================
    // REMOVE ITEM
    // =====================================================

    const removeItem = (section, index) => {
        setResume((previous) => ({
            ...previous,
            [section]: previous[section].filter(
                (_, itemIndex) => itemIndex !== index
            )
        }));

        editRevision.current += 1;
        setIsDirty(true);
        setMessage("");
    };

    // =====================================================
    // SAVE RESUME
    // =====================================================

    const saveResume = useCallback(async () => {
        const revisionAtSave = editRevision.current;

        try {
            setSaving(true);
            setMessage("");
            setError("");

            if (!token) {
                throw new Error("Please log in again.");
            }

            const response = await fetch(
                `${API}/resume/me`,
                {
                    method: "PUT",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(resume)
                }
            );

            let result = {};

            try {
                result = await response.json();
            } catch {
                // The response may not contain JSON.
            }

            if (!response.ok) {
                throw new Error(
                    result.detail || "Unable to save resume."
                );
            }

            setLastSaved(new Date().toISOString());

            if (editRevision.current === revisionAtSave) {
                setIsDirty(false);
                setMessage("Resume saved successfully!");
            } else {
                setIsDirty(true);
                setMessage("Newer changes are waiting to be saved.");
            }

            return true;

        } catch (err) {
            console.error("Resume saving error:", err);
            setError(err.message || "Unable to save resume.");
            return false;

        } finally {
            setSaving(false);
        }
    }, [resume, token]);

    // =====================================================
    // AUTOMATICALLY SAVE CHANGES
    // Wait until the user pauses editing before sending the update.
    // =====================================================

    useEffect(() => {
        if (loading || !isDirty || saving) return undefined;

        const autoSaveTimer = setTimeout(() => {
            saveResume();
        }, 1500);

        return () => clearTimeout(autoSaveTimer);
    }, [resume, isDirty, loading, saving, saveResume]);

    // =====================================================
    // DOWNLOAD PDF
    // =====================================================

    const downloadPDF = async () => {
        const saved = await saveResume();

        if (!saved) return;

        try {
            setExporting("pdf");

            const pdf = new jsPDF({
                unit: "mm",
                format: "a4",
                orientation: "portrait"
            });

            const margin = 16;
            const topMargin = 17;
            const bottomMargin = 15;
            const pageWidth = pdf.internal.pageSize.getWidth();
            const pageHeight = pdf.internal.pageSize.getHeight();
            const maxWidth = pageWidth - margin * 2;
            const rightEdge = pageWidth - margin;

            // y is always the baseline of the next line of text
            let y = topMargin;

            // Line height in mm, based on the font size in points
            const lineHeightFor = (fontSize) => fontSize * 0.3528 * 1.3;

            const setStyle = (fontSize, style = "normal", color = 35) => {
                pdf.setFont("helvetica", style);
                pdf.setFontSize(fontSize);
                pdf.setTextColor(color, color, color);
            };

            const ensureSpace = (height) => {
                if (y + height > pageHeight - bottomMargin) {
                    pdf.addPage();
                    y = topMargin;
                }
            };

            // Wrapped text, drawn one line at a time
            const addText = (text, options = {}) => {
                const {
                    fontSize = 9.5,
                    style = "normal",
                    color = 35,
                    indent = 0,
                    bullet = false
                } = options;

                setStyle(fontSize, style, color);

                const lines = pdf.splitTextToSize(
                    String(text || ""),
                    maxWidth - indent
                );

                lines.forEach((line, index) => {
                    ensureSpace(lineHeightFor(fontSize));
                    setStyle(fontSize, style, color);

                    if (bullet && index === 0) {
                        pdf.text("•", margin + indent - 3.5, y);
                    }

                    pdf.text(line, margin + indent, y);
                    y += lineHeightFor(fontSize);
                });
            };

            // Text on the left, with a date or CGPA aligned to the right
            const addRow = (left, right, options = {}) => {
                const {
                    fontSize = 9.5,
                    style = "normal",
                    color = 35
                } = options;

                setStyle(9.5);
                const rightWidth = right ? pdf.getTextWidth(right) : 0;

                // Very long right-hand text goes on its own line
                if (rightWidth > maxWidth * 0.4) {
                    if (left) addText(left, { fontSize, style, color });
                    addText(right, { fontSize: 9.5, color: 80 });
                    return;
                }

                setStyle(fontSize, style, color);
                const lines = pdf.splitTextToSize(
                    left || " ",
                    maxWidth - (right ? rightWidth + 5 : 0)
                );

                lines.forEach((line, index) => {
                    ensureSpace(lineHeightFor(fontSize));
                    setStyle(fontSize, style, color);
                    pdf.text(line, margin, y);

                    if (right && index === 0) {
                        setStyle(9.5, "normal", 80);
                        pdf.text(right, rightEdge, y, { align: "right" });
                    }

                    y += lineHeightFor(fontSize);
                });
            };

            const addDescription = (value) => {
                toParagraphs(value).forEach((part) => {
                    const isBullet = /^[•\-*]\s+/.test(part);

                    addText(part.replace(/^[•\-*]\s+/, ""), {
                        indent: isBullet ? 5 : 0,
                        bullet: isBullet
                    });
                });
            };

            // keepWith = space the first entry needs, so that a heading
            // is never left alone at the bottom of a page
            const addSectionHeading = (heading, keepWith = 14) => {
                y += 3.5;
                ensureSpace(7 + keepWith);

                setStyle(11, "bold", 20);
                pdf.text(heading.toUpperCase(), margin, y);

                y += 1.8;
                pdf.setDrawColor(70, 70, 70);
                pdf.setLineWidth(0.25);
                pdf.line(margin, y, rightEdge, y);

                y += 5.2;
            };

            // Centred items separated by "|", wrapping when needed
            const addCenteredItems = (items, fontSize) => {
                if (!items.length) return;

                setStyle(fontSize);
                const separator = "   |   ";
                const separatorWidth = pdf.getTextWidth(separator);
                const rows = [];

                items.forEach((item) => {
                    const width = pdf.getTextWidth(item.label);
                    const row = rows[rows.length - 1];

                    if (row && row.width + separatorWidth + width <= maxWidth) {
                        row.items.push({ ...item, width });
                        row.width += separatorWidth + width;
                    } else {
                        rows.push({ items: [{ ...item, width }], width });
                    }
                });

                rows.forEach((row) => {
                    ensureSpace(lineHeightFor(fontSize) + 0.6);
                    let x = (pageWidth - row.width) / 2;

                    row.items.forEach((item, index) => {
                        if (index > 0) {
                            pdf.setTextColor(90, 90, 90);
                            pdf.text(separator, x, y);
                            x += separatorWidth;
                        }

                        if (item.url) {
                            pdf.setTextColor(0, 80, 160);
                            pdf.text(item.label, x, y);
                            pdf.link(x, y - 3.2, item.width, 4.5, {
                                url: item.url
                            });
                        } else {
                            pdf.setTextColor(50, 50, 50);
                            pdf.text(item.label, x, y);
                        }

                        x += item.width;
                    });

                    y += lineHeightFor(fontSize) + 0.6;
                });
            };

            const p = resume.personal;

            // PERSONAL INFORMATION
            setStyle(20, "bold", 20);
            pdf.splitTextToSize(
                (clean(p.full_name) || "YOUR FULL NAME").toUpperCase(),
                maxWidth
            ).forEach((line) => {
                pdf.text(line, pageWidth / 2, y, { align: "center" });
                y += 8;
            });

            addCenteredItems(
                [clean(p.email), clean(p.phone_number)]
                    .filter(Boolean)
                    .map((label) => ({ label })),
                9.5
            );

            // Links are shown without "https://www." but stay clickable
            addCenteredItems(
                [p.github_url, p.linkedin_url]
                    .map(normalizeExternalUrl)
                    .filter(Boolean)
                    .map((url) => ({ url, label: url })),
                9.5
            );

            // PROFESSIONAL SUMMARY
            if (clean(p.professional_summary)) {
                addSectionHeading("Professional Summary");
                addDescription(p.professional_summary);
            }

            // EDUCATION
            const education = (resume.education || []).filter(
                (item) =>
                    clean(item.qualification) ||
                    clean(item.institution_name) ||
                    clean(item.cgpa) ||
                    clean(item.start_year) ||
                    clean(item.graduation_year)
            );

            if (education.length) {
                addSectionHeading("Education");

                education.forEach((item, index) => {
                    if (index > 0) y += 1.8;
                    ensureSpace(9);

                    addRow(
                        clean(item.qualification),
                        [clean(item.start_year), clean(item.graduation_year)]
                            .filter(Boolean)
                            .join(" – "),
                        { style: "bold" }
                    );

                    const cgpa = clean(item.cgpa)
                        ? `CGPA: ${clean(item.cgpa)}`
                        : "";

                    if (clean(item.institution_name) || cgpa) {
                        addRow(clean(item.institution_name), cgpa);
                    }
                });
            }

            // TECHNICAL SKILLS
            const skillGroups = groupSkills(resume.skills || []);

            if (skillGroups.length) {
                addSectionHeading("Technical Skills");

                skillGroups.forEach((group) => {
                    setStyle(10, "bold");
                    pdf.text(`${group.level}:`, margin, y);
                    addText(group.names, { indent: 27 });
                });
            }

            // PROJECTS
            const projects = (resume.projects || []).filter(
                (item) => clean(item.project_name)
            );

            if (projects.length) {
                addSectionHeading("Projects");

                projects.forEach((item, index) => {
                    if (index > 0) y += 1.8;
                    ensureSpace(14);

                    addText(clean(item.project_name), { style: "bold" });
                    addDescription(item.description);

                    if (clean(item.technologies_used)) {
                        addText(
                            `Technologies: ${clean(item.technologies_used)}`,
                            { fontSize: 9.5, style: "italic", color: 70 }
                        );
                    }
                });
            }

            // WORK EXPERIENCE
            const experiences = (resume.experiences || []).filter(
                (item) =>
                    clean(item.position) ||
                    clean(item.company_name) ||
                    clean(item.description)
            );

            if (experiences.length) {
                addSectionHeading("Work Experience");

                experiences.forEach((item, index) => {
                    if (index > 0) y += 1.8;
                    ensureSpace(14);

                    addRow(clean(item.position), clean(item.duration), {
                        style: "bold"
                    });

                    if (clean(item.company_name)) {
                        addText(clean(item.company_name), {
                            style: "italic",
                            color: 60
                        });
                    }

                    addDescription(item.description);
                });
            }

            // CERTIFICATIONS (one compact line each)
            const certifications = (resume.certifications || []).filter(
                (item) => clean(item.certification_name)
            );

            if (certifications.length) {
                // Keep a short list together on the same page
                addSectionHeading(
                    "Certifications",
                    Math.min(certifications.length, 6) * 5
                );

                certifications.forEach((item) => {
                    ensureSpace(0);
                    addRow(
                        [clean(item.certification_name), clean(item.issuer)]
                            .filter(Boolean)
                            .join(" – "),
                        formatDate(item.issue_date)
                    );
                    y += 0.5;
                });
            }

            pdf.save(`${clean(p.full_name) || "My"}_Resume.pdf`);

        } catch (err) {
            console.error("PDF export error:", err);

            setError(
                "Unable to generate PDF. Please try again."
            );
        } finally {
            setExporting("");
        }
    };

    // =====================================================
    // DOWNLOAD WORD
    // =====================================================

    const downloadWord = async () => {
        const saved = await saveResume();

        if (!saved) return;

        try {
            setExporting("word");

            const p = resume.personal;
            const children = [];

            const addParagraph = (
                text,
                options = {}
            ) => {
                const {
                    bold = false,
                    size = 19,
                    color = "222222",
                    alignment
                } = options;

                children.push(
                    new Paragraph({
                        alignment,
                        spacing: {
                            after: 65,
                            line: 250
                        },
                        children: [
                            new TextRun({
                                text: String(text || ""),
                                bold,
                                size,
                                color,
                                font: "Arial"
                            })
                        ]
                    })
                );
            };

            const addHeading = (text) => {
                children.push(
                    new Paragraph({
                        spacing: {
                            before: 150,
                            after: 65
                        },
                        border: {
                            bottom: {
                                color: "555555",
                                space: 1,
                                style: "single",
                                size: 5
                            }
                        },
                        children: [
                            new TextRun({
                                text: text.toUpperCase(),
                                bold: true,
                                size: 22,
                                color: "183B45",
                                font: "Arial"
                            })
                        ]
                    })
                );
            };

            const addBullet = (text) => {
                children.push(
                    new Paragraph({
                        bullet: {
                            level: 0
                        },
                        spacing: {
                            after: 60
                        },
                        children: [
                            new TextRun({
                                text: String(text),
                                size: 19,
                                font: "Arial"
                            })
                        ]
                    })
                );
            };

            // NAME
            addParagraph(
                clean(p.full_name) || "YOUR FULL NAME",
                {
                    bold: true,
                    size: 34,
                    color: "183B45",
                    alignment: AlignmentType.CENTER
                }
            );

            // CONTACT
            const contact = [
                clean(p.email),
                clean(p.phone_number)
            ].filter(Boolean).join(" | ");

            if (contact) {
                addParagraph(contact, {
                    size: 18,
                    color: "555555",
                    alignment: AlignmentType.CENTER
                });
            }

            // LINKS: GitHub first, followed by LinkedIn
            const github = normalizeExternalUrl(p.github_url);
            const linkedin = normalizeExternalUrl(p.linkedin_url);
            const profileLinks = [github, linkedin].filter(Boolean).join(" | ");

            if (profileLinks) {
                addParagraph(profileLinks, {
                    size: 18,
                    color: "0563C1",
                    alignment: AlignmentType.CENTER
                });
            }

            // PROFESSIONAL SUMMARY
            if (clean(p.professional_summary)) {
                addHeading("Professional Summary");
                addParagraph(clean(p.professional_summary));
            }

            // EDUCATION
            const education = (resume.education || []).filter(
                (item) =>
                    clean(item.qualification) ||
                    clean(item.institution_name) ||
                    clean(item.cgpa) ||
                    clean(item.start_year) ||
                    clean(item.graduation_year)
            );

            if (education.length) {
                addHeading("Education");

                education.forEach((item) => {
                    if (clean(item.qualification)) {
                        addParagraph(item.qualification, {
                            bold: true
                        });
                    }

                    if (clean(item.institution_name)) {
                        addParagraph(item.institution_name);
                    }

                    const dates = [
                        item.start_year,
                        item.graduation_year
                    ].filter(Boolean).join(" – ");

                    if (dates) addParagraph(dates);

                    if (clean(item.cgpa)) {
                        addParagraph(`CGPA: ${item.cgpa}`);
                    }
                });
            }

            // TECHNICAL SKILLS
            const skills = (resume.skills || []).filter(
                (item) => clean(item.skill_name)
            );

            if (skills.length) {
                addHeading("Technical Skills");

                skills.forEach((item) => {
                    addBullet(
                        `${item.skill_name}${
                            item.proficiency_level
                                ? ` — ${item.proficiency_level}`
                                : ""
                        }`
                    );
                });
            }

            // PROJECTS
            const projects = (resume.projects || []).filter(
                (item) => clean(item.project_name)
            );

            if (projects.length) {
                addHeading("Projects");

                projects.forEach((item) => {
                    addParagraph(item.project_name, {
                        bold: true
                    });

                    if (clean(item.description)) {
                        addParagraph(item.description);
                    }

                    if (clean(item.technologies_used)) {
                        addParagraph(
                            `Technologies: ${item.technologies_used}`
                        );
                    }
                });
            }

            // WORK EXPERIENCE
            const experiences = (resume.experiences || []).filter(
                (item) =>
                    clean(item.position) ||
                    clean(item.company_name) ||
                    clean(item.description)
            );

            if (experiences.length) {
                addHeading("Work Experience");

                experiences.forEach((item) => {
                    if (clean(item.position)) {
                        addParagraph(item.position, {
                            bold: true
                        });
                    }

                    const companyAndDuration = [
                        clean(item.company_name),
                        clean(item.duration)
                    ].filter(Boolean).join(" | ");

                    if (companyAndDuration) {
                        addParagraph(companyAndDuration);
                    }

                    if (clean(item.description)) {
                        addParagraph(item.description);
                    }
                });
            }

            // CERTIFICATIONS
            const certifications = (
                resume.certifications || []
            ).filter(
                (item) => clean(item.certification_name)
            );

            if (certifications.length) {
                addHeading("Certifications");

                certifications.forEach((item) => {
                    addParagraph(
                        item.certification_name,
                        { bold: true }
                    );

                    const details = [
                        clean(item.issuer),
                        clean(item.issue_date)
                    ].filter(Boolean).join(" | ");

                    if (details) addParagraph(details);

                });
            }

            const doc = new Document({
                creator: "Career Mentor System",
                title: `${clean(p.full_name) || "Student"} Resume`,
                description: "Resume generated using CMS Resume Builder",
                styles: {
                    default: {
                        document: {
                            run: {
                                font: "Arial",
                                size: 20,
                                color: "222222"
                            },
                            paragraph: {
                                spacing: {
                                    line: 276,
                                    after: 100
                                }
                            }
                        }
                    }
                },
                sections: [
                    {
                        properties: {
                            page: {
                                margin: {
                                    top: 850,
                                    right: 900,
                                    bottom: 850,
                                    left: 900
                                }
                            }
                        },
                        children
                    }
                ]
            });

            const blob = await Packer.toBlob(doc);

            saveAs(
                blob,
                `${clean(p.full_name) || "My"}_Resume.docx`
            );

        } catch (err) {
            console.error("Word export error:", err);
            setError(
                "Unable to generate Word document. Please try again."
            );
        } finally {
            setExporting("");
        }
    };

    // =====================================================
    // LOADING SCREEN
    // =====================================================

    if (loading) {
        return (
            <div className="resume-loading">
                <span className="resume-loading-spinner" />
                Loading your resume...
            </div>
        );
    }

    // =====================================================
    // ERROR SCREEN
    // =====================================================

    if (
        error &&
        !resume.personal.full_name &&
        !resume.personal.email
    ) {
        return (
            <div className="resume-error-page">
                <div className="resume-error-owl">
                    <img
                        src={assessmentOwl}
                        alt="CMS owl mascot"
                    />
                </div>

                <p>{error}</p>

                <button
                    type="button"
                    className="resume-back-button"
                    onClick={() => navigate("/career-profile")}
                >
                    Back to Career Profile
                </button>
            </div>
        );
    }

    // =====================================================
    // MAIN PAGE
    // =====================================================

    return (
        <div className="resume-builder-page">

            {/* HEADER */}

            <div className="resume-builder-header">

                <div className="resume-heading-copy">
                    <span className="resume-eyebrow">
                        CAREER DEVELOPMENT
                    </span>

                    <h1>Resume Builder</h1>

                    <p>
                        Create and customise your professional,
                        ATS-friendly resume.
                    </p>

                    <div
                        className={`resume-save-state ${
                            isDirty ? "is-unsaved" : "is-saved"
                        }`}
                    >
                        <span className="resume-save-dot" />

                        {saving
                            ? "Saving your changes..."
                            : isDirty
                                ? "Unsaved changes — saving automatically..."
                                : lastSaved
                                    ? "All changes saved"
                                    : "Auto-save is enabled"}
                    </div>
                </div>

                {/* OWL MASCOT */}

                <div
                    className="resume-owl-area"
                    aria-hidden="true"
                >
                    <div className="resume-owl-glow" />

                    <svg
                        className="resume-owl-path"
                        viewBox="0 0 320 180"
                    >
                        <path d="M15 135 C35 65, 105 45, 150 95 C175 122, 205 145, 245 115 C270 97, 285 70, 305 45" />
                    </svg>

                    <img src={assessmentOwl} alt="" />

                    <span className="resume-owl-sparkle sparkle-one">
                        ✦
                    </span>

                    <span className="resume-owl-sparkle sparkle-two">
                        ✧
                    </span>
                </div>

                <div className="resume-header-actions">
                    <button
                        type="button"
                        className="resume-back-button"
                        onClick={() => navigate("/career-profile")}
                    >
                        Back to Career Profile
                    </button>

                    <button
                        type="button"
                        className="resume-save-button"
                        onClick={saveResume}
                        disabled={saving}
                    >
                        {saving ? "Saving..." : "Save Resume"}
                    </button>
                </div>
            </div>

            {/* STATUS */}

            {message && (
                <div className="resume-success" role="status">
                    {message}
                </div>
            )}

            {error && (
                <div className="resume-error" role="alert">
                    {error}
                </div>
            )}

            <div className="resume-builder-layout">

                {/* LEFT SIDE - EDITOR */}

                <div className="resume-editor">

                    {/* PERSONAL INFORMATION */}

                    <EditorSection title="Personal Information">
                        {[
                            ["Full Name", "full_name", "text", "Enter your full name"],
                            ["Email", "email", "email", "Enter your email"],
                            ["Phone Number", "phone_number", "tel", "Enter your phone number"],
                            ["LinkedIn Profile URL", "linkedin_url", "url", "https://www.linkedin.com/in/your-profile"],
                            ["GitHub Profile URL", "github_url", "url", "https://github.com/your-username"]
                        ].map(([label, field, type, placeholder]) => (
                            <div
                                className="resume-form-group"
                                key={field}
                            >
                                <label htmlFor={`personal-${field}`}>
                                    {label}
                                </label>

                                <input
                                    id={`personal-${field}`}
                                    type={type}
                                    value={resume.personal[field] || ""}
                                    onChange={(e) =>
                                        updatePersonal(field, e.target.value)
                                    }
                                    placeholder={placeholder}
                                />
                            </div>
                        ))}
                    </EditorSection>

                    {/* PROFESSIONAL SUMMARY */}

                    <EditorSection title="Professional Summary">
                        <div className="resume-form-group">
                            <label htmlFor="professional-summary">
                                Professional Introduction
                            </label>

                            <textarea
                                id="professional-summary"
                                rows="5"
                                value={
                                    resume.personal.professional_summary || ""
                                }
                                onChange={(e) =>
                                    updatePersonal(
                                        "professional_summary",
                                        e.target.value
                                    )
                                }
                                placeholder="Write a short introduction highlighting your educational background, technical skills, strengths and career interests..."
                            />
                        </div>
                    </EditorSection>

                    {/* EDUCATION */}

                    <EditorSection
                        title="Education"
                        description="Add your academic qualifications. You can add more than one education entry. These details are saved only in your resume."
                    >
                        {(resume.education || []).map((education, index) => (
                            <div
                                className="resume-item-editor"
                                key={`education-${index}`}
                            >
                                <div className="resume-item-title">
                                    Education {index + 1}
                                </div>

                                <input
                                    placeholder="Institution Name"
                                    value={education.institution_name || ""}
                                    onChange={(e) =>
                                        updateItem(
                                            "education",
                                            index,
                                            "institution_name",
                                            e.target.value
                                        )
                                    }
                                />

                                <input
                                    placeholder="Qualification"
                                    value={education.qualification || ""}
                                    onChange={(e) =>
                                        updateItem(
                                            "education",
                                            index,
                                            "qualification",
                                            e.target.value
                                        )
                                    }
                                />

                                <input
                                    type="text"
                                    inputMode="decimal"
                                    placeholder="CGPA (Optional)"
                                    value={education.cgpa || ""}
                                    onChange={(e) =>
                                        updateItem(
                                            "education",
                                            index,
                                            "cgpa",
                                            e.target.value
                                        )
                                    }
                                />

                                <input
                                    placeholder="Start Year (e.g. 2023)"
                                    value={education.start_year || ""}
                                    onChange={(e) =>
                                        updateItem(
                                            "education",
                                            index,
                                            "start_year",
                                            e.target.value
                                        )
                                    }
                                />

                                <input
                                    placeholder="Graduation / Expected Graduation Year"
                                    value={education.graduation_year || ""}
                                    onChange={(e) =>
                                        updateItem(
                                            "education",
                                            index,
                                            "graduation_year",
                                            e.target.value
                                        )
                                    }
                                />

                                <button
                                    type="button"
                                    className="resume-remove-button"
                                    onClick={() => removeItem("education", index)}
                                >
                                    Remove Education
                                </button>
                            </div>
                        ))}

                        <button
                            type="button"
                            className="resume-add-button"
                            onClick={() =>
                                addItem("education", {
                                    qualification: "",
                                    institution_name: "",
                                    cgpa: "",
                                    start_year: "",
                                    graduation_year: ""
                                })
                            }
                        >
                            ＋ Add Education
                        </button>
                    </EditorSection>

                    {/* SKILLS */}

                    <EditorSection
                        title="Technical Skills"
                        description="Your skills are initially loaded from Career Profile. Changes here apply only to your resume."
                    >
                        {resume.skills.map((skill, index) => (
                            <div
                                className="resume-item-editor"
                                key={`skill-${index}`}
                            >
                                <div className="resume-item-title">
                                    Skill {index + 1}
                                </div>

                                <input
                                    placeholder="Skill Name"
                                    value={skill.skill_name || ""}
                                    onChange={(e) =>
                                        updateItem(
                                            "skills",
                                            index,
                                            "skill_name",
                                            e.target.value
                                        )
                                    }
                                />

                                <select
                                    value={
                                        skill.proficiency_level || "Beginner"
                                    }
                                    onChange={(e) =>
                                        updateItem(
                                            "skills",
                                            index,
                                            "proficiency_level",
                                            e.target.value
                                        )
                                    }
                                >
                                    {[
                                        "Beginner",
                                        "Intermediate",
                                        "Advanced",
                                        "Expert"
                                    ].map((level) => (
                                        <option key={level} value={level}>
                                            {level}
                                        </option>
                                    ))}
                                </select>

                                <button
                                    type="button"
                                    className="resume-remove-button"
                                    onClick={() =>
                                        removeItem("skills", index)
                                    }
                                >
                                    Remove Skill
                                </button>
                            </div>
                        ))}

                        <button
                            type="button"
                            className="resume-add-button"
                            onClick={() =>
                                addItem("skills", {
                                    skill_name: "",
                                    proficiency_level: "Beginner"
                                })
                            }
                        >
                            ＋ Add Skill
                        </button>
                    </EditorSection>

                    {/* PROJECTS */}

                    <EditorSection
                        title="Projects"
                        description="Highlight academic, personal or group projects."
                    >
                        {resume.projects.map((project, index) => (
                            <div
                                className="resume-item-editor"
                                key={`project-${index}`}
                            >
                                <div className="resume-item-title">
                                    Project {index + 1}
                                </div>

                                <input
                                    placeholder="Project Name"
                                    value={project.project_name || ""}
                                    onChange={(e) =>
                                        updateItem(
                                            "projects",
                                            index,
                                            "project_name",
                                            e.target.value
                                        )
                                    }
                                />

                                <textarea
                                    placeholder="Project Description"
                                    value={project.description || ""}
                                    onChange={(e) =>
                                        updateItem(
                                            "projects",
                                            index,
                                            "description",
                                            e.target.value
                                        )
                                    }
                                />

                                <input
                                    placeholder="Technologies Used"
                                    value={project.technologies_used || ""}
                                    onChange={(e) =>
                                        updateItem(
                                            "projects",
                                            index,
                                            "technologies_used",
                                            e.target.value
                                        )
                                    }
                                />

                                <button
                                    type="button"
                                    className="resume-remove-button"
                                    onClick={() =>
                                        removeItem("projects", index)
                                    }
                                >
                                    Remove Project
                                </button>
                            </div>
                        ))}

                        <button
                            type="button"
                            className="resume-add-button"
                            onClick={() =>
                                addItem("projects", {
                                    project_name: "",
                                    description: "",
                                    technologies_used: ""
                                })
                            }
                        >
                            ＋ Add Project
                        </button>
                    </EditorSection>

                    {/* WORK EXPERIENCE */}

                    <EditorSection
                        title="Work Experience"
                        description="Add employment, internships, industrial training or relevant work experience."
                    >
                        {resume.experiences.map((experience, index) => (
                            <div
                                className="resume-item-editor"
                                key={`experience-${index}`}
                            >
                                <div className="resume-item-title">
                                    Experience {index + 1}
                                </div>

                                <input
                                    placeholder="Job Position"
                                    value={experience.position || ""}
                                    onChange={(e) =>
                                        updateItem(
                                            "experiences",
                                            index,
                                            "position",
                                            e.target.value
                                        )
                                    }
                                />

                                <input
                                    placeholder="Company Name"
                                    value={experience.company_name || ""}
                                    onChange={(e) =>
                                        updateItem(
                                            "experiences",
                                            index,
                                            "company_name",
                                            e.target.value
                                        )
                                    }
                                />

                                <input
                                    placeholder="Duration (e.g. October 2022 – September 2023)"
                                    value={experience.duration || ""}
                                    onChange={(e) =>
                                        updateItem(
                                            "experiences",
                                            index,
                                            "duration",
                                            e.target.value
                                        )
                                    }
                                />

                                <textarea
                                    placeholder="Describe your responsibilities, achievements and contributions..."
                                    value={experience.description || ""}
                                    onChange={(e) =>
                                        updateItem(
                                            "experiences",
                                            index,
                                            "description",
                                            e.target.value
                                        )
                                    }
                                />

                                <button
                                    type="button"
                                    className="resume-remove-button"
                                    onClick={() =>
                                        removeItem("experiences", index)
                                    }
                                >
                                    Remove Experience
                                </button>
                            </div>
                        ))}

                        <button
                            type="button"
                            className="resume-add-button"
                            onClick={() =>
                                addItem("experiences", {
                                    company_name: "",
                                    position: "",
                                    duration: "",
                                    description: ""
                                })
                            }
                        >
                            ＋ Add Work Experience
                        </button>
                    </EditorSection>

                    {/* CERTIFICATIONS */}

                    <EditorSection
                        title="Certifications"
                        description="Your certifications are initially loaded from Career Profile. Changes here apply only to your resume."
                    >
                        {resume.certifications.map((certification, index) => (
                            <div
                                className="resume-item-editor"
                                key={`certification-${index}`}
                            >
                                <div className="resume-item-title">
                                    Certification {index + 1}
                                </div>

                                <input
                                    placeholder="Certification Name"
                                    value={
                                        certification.certification_name || ""
                                    }
                                    onChange={(e) =>
                                        updateItem(
                                            "certifications",
                                            index,
                                            "certification_name",
                                            e.target.value
                                        )
                                    }
                                />

                                <input
                                    placeholder="Issuer"
                                    value={certification.issuer || ""}
                                    onChange={(e) =>
                                        updateItem(
                                            "certifications",
                                            index,
                                            "issuer",
                                            e.target.value
                                        )
                                    }
                                />

                                <input
                                    placeholder="Certificate Type"
                                    value={certification.certificate_type || ""}
                                    onChange={(e) =>
                                        updateItem(
                                            "certifications",
                                            index,
                                            "certificate_type",
                                            e.target.value
                                        )
                                    }
                                />

                                <input
                                    placeholder="Issue Date"
                                    value={certification.issue_date || ""}
                                    onChange={(e) =>
                                        updateItem(
                                            "certifications",
                                            index,
                                            "issue_date",
                                            e.target.value
                                        )
                                    }
                                />

                                <input
                                    placeholder="Credential ID"
                                    value={certification.credential_id || ""}
                                    onChange={(e) =>
                                        updateItem(
                                            "certifications",
                                            index,
                                            "credential_id",
                                            e.target.value
                                        )
                                    }
                                />

                               
                                <button
                                    type="button"
                                    className="resume-remove-button"
                                    onClick={() =>
                                        removeItem("certifications", index)
                                    }
                                >
                                    Remove Certification
                                </button>
                            </div>
                        ))}

                        <button
                            type="button"
                            className="resume-add-button"
                            onClick={() =>
                              addItem("certifications", {
                              certification_name: "",
                              certificate_type: "",
                              issuer: "",
                              issue_date: "",
                             credential_id: ""
                            })
                            }
                        >
                            ＋ Add Certification
                        </button>
                    </EditorSection>
                </div>

                {/* RIGHT SIDE - LIVE PREVIEW */}

                <div className="resume-preview-column">
                    <div className="resume-preview-header">
                        <div>
                            <span className="resume-eyebrow">
                                LIVE PREVIEW
                            </span>
                            <h2>Your Resume</h2>
                        </div>

                        <div className="resume-export-actions">
                            <button
                                type="button"
                                className="resume-export-button"
                                onClick={downloadPDF}
                                disabled={saving || exporting !== ""}
                            >
                                {exporting === "pdf"
                                    ? "Preparing PDF..."
                                    : "Download PDF"}
                            </button>

                            <button
                                type="button"
                                className="resume-export-button"
                                onClick={downloadWord}
                                disabled={saving || exporting !== ""}
                            >
                                {exporting === "word"
                                    ? "Preparing Word..."
                                    : "Download Word"}
                            </button>
                        </div>
                    </div>

                    <div className="resume-preview-paper">

                        {/* NAME AND CONTACT */}

                        <div className="resume-preview-personal">
                            <h1>
                                {resume.personal.full_name ||
                                    "YOUR FULL NAME"}
                            </h1>

                            <p>
                                {[
                                    resume.personal.email,
                                    resume.personal.phone_number
                                ]
                                    .filter(Boolean)
                                    .join(" | ")}
                            </p>

                            <div className="resume-preview-links">
                                {resume.personal.github_url && (
                                    <p>{normalizeExternalUrl(resume.personal.github_url)}</p>
                                )}

                                {resume.personal.github_url && resume.personal.linkedin_url && (
                                    <span className="resume-preview-link-separator">|</span>
                                )}

                                {resume.personal.linkedin_url && (
                                    <p>{normalizeExternalUrl(resume.personal.linkedin_url)}</p>
                                )}
                            </div>

                        </div>

                        {/* PROFESSIONAL SUMMARY */}

                        <div className="resume-preview-section">
                            <h3>PROFESSIONAL SUMMARY</h3>

                            <p className="resume-summary-text">
                                {resume.personal.professional_summary ||
                                    "Your professional summary will appear here."}
                            </p>
                        </div>

                        {/* EDUCATION */}

                        {(resume.education || []).some(
                            (item) =>
                                clean(item.institution_name) ||
                                clean(item.qualification) ||
                                clean(item.cgpa) ||
                                clean(item.start_year) ||
                                clean(item.graduation_year)
                        ) && (
                            <div className="resume-preview-section">
                                <h3>EDUCATION</h3>

                                {resume.education
                                    .filter(
                                        (item) =>
                                            clean(item.institution_name) ||
                                            clean(item.qualification) ||
                                            clean(item.cgpa) ||
                                            clean(item.start_year) ||
                                            clean(item.graduation_year)
                                    )
                                    .map((item, index) => (
                                        <div
                                            className="resume-preview-item"
                                            key={`preview-education-${index}`}
                                        >
                                            {item.qualification && (
                                                <strong>
                                                    {item.qualification}
                                                </strong>
                                            )}

                                            {item.institution_name && (
                                                <p>{item.institution_name}</p>
                                            )}

                                            {(item.start_year ||
                                                item.graduation_year) && (
                                                <p>
                                                    {[
                                                        item.start_year,
                                                        item.graduation_year
                                                    ]
                                                        .filter(Boolean)
                                                        .join(" – ")}
                                                </p>
                                            )}

                                            {item.cgpa && (
                                                <p>CGPA: {item.cgpa}</p>
                                            )}
                                        </div>
                                    ))}
                            </div>
                        )}

                        {/* TECHNICAL SKILLS */}

                        {resume.skills.some(
                            (item) => clean(item.skill_name)
                        ) && (
                            <div className="resume-preview-section">
                                <h3>TECHNICAL SKILLS</h3>

                                <ul>
                                    {resume.skills
                                        .filter((item) =>
                                            clean(item.skill_name)
                                        )
                                        .map((item, index) => (
                                            <li key={`preview-skill-${index}`}>
                                                {item.skill_name}
                                                {item.proficiency_level &&
                                                    ` — ${item.proficiency_level}`}
                                            </li>
                                        ))}
                                </ul>
                            </div>
                        )}

                        {/* PROJECTS */}

                        {resume.projects.some(
                            (item) => clean(item.project_name)
                        ) && (
                            <div className="resume-preview-section">
                                <h3>PROJECTS</h3>

                                {resume.projects
                                    .filter((item) =>
                                        clean(item.project_name)
                                    )
                                    .map((item, index) => (
                                        <div
                                            className="resume-preview-item"
                                            key={`preview-project-${index}`}
                                        >
                                            <strong>
                                                {item.project_name}
                                            </strong>

                                            {item.description && (
                                                <p>{item.description}</p>
                                            )}

                                            {item.technologies_used && (
                                                <p>
                                                    <strong>
                                                        Technologies:
                                                    </strong>{" "}
                                                    {item.technologies_used}
                                                </p>
                                            )}
                                        </div>
                                    ))}
                            </div>
                        )}

                        {/* WORK EXPERIENCE */}

                        {resume.experiences.some(
                            (item) =>
                                clean(item.position) ||
                                clean(item.company_name) ||
                                clean(item.description)
                        ) && (
                            <div className="resume-preview-section">
                                <h3>WORK EXPERIENCE</h3>

                                {resume.experiences
                                    .filter(
                                        (item) =>
                                            clean(item.position) ||
                                            clean(item.company_name) ||
                                            clean(item.description)
                                    )
                                    .map((item, index) => (
                                        <div
                                            className="resume-preview-item"
                                            key={`preview-experience-${index}`}
                                        >
                                            {item.position && (
                                                <strong>
                                                    {item.position}
                                                </strong>
                                            )}

                                            {(item.company_name ||
                                                item.duration) && (
                                                <p>
                                                    {[
                                                        item.company_name,
                                                        item.duration
                                                    ]
                                                        .filter(Boolean)
                                                        .join(" | ")}
                                                </p>
                                            )}

                                            {item.description && (
                                                <p>{item.description}</p>
                                            )}
                                        </div>
                                    ))}
                            </div>
                        )}

                        {/* CERTIFICATIONS */}

                        {resume.certifications.some(
                            (item) => clean(item.certification_name)
                        ) && (
                            <div className="resume-preview-section">
                                <h3>CERTIFICATIONS</h3>

                                <ul>
                                    {resume.certifications
                                        .filter((item) =>
                                            clean(item.certification_name)
                                        )
                                        .map((item, index) => (
                                            <li
                                                key={`preview-certification-${index}`}
                                            >
                                                {item.certification_name}
                                                {item.issuer &&
                                                    ` — ${item.issuer}`}
                                                {item.issue_date &&
                                                    ` (${item.issue_date})`}
                                            </li>
                                        ))}
                                </ul>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

export default ResumeBuilder;