import React, { useEffect, useState } from "react";

import {
    AlertCircle,
    ArrowLeft,
    CalendarDays,
    CheckCircle2,
    Clock3,
    Download,
    ExternalLink,
    FileText,
    Loader2,
    MapPin,
    MessageSquareText,
    RefreshCw,
    Save,
    Scale,
    Send,
    Shield,
    UserRound
} from "lucide-react";

import {
    useNavigate,
    useParams
} from "react-router-dom";

import { toast } from "react-hot-toast";

import { jsPDF } from "jspdf";

import api from "../../api/axios";


// =====================================================
// STATUS BADGE
// =====================================================

const StatusBadge = ({ status }) => {

    const statusClasses = {
        Pending:
            "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",

        Accepted:
            "bg-green-500/10 text-green-400 border-green-500/20",

        "Under Investigation":
            "bg-blue-500/10 text-blue-400 border-blue-500/20",

        Resolved:
            "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",

        Rejected:
            "bg-red-500/10 text-red-400 border-red-500/20"
    };

    return (
        <span
            className={`inline-flex items-center px-3 py-1.5 rounded-full border text-xs font-medium ${
                statusClasses[status] ||
                "bg-white/5 text-gray-400 border-white/10"
            }`}
        >
            {status || "Pending"}
        </span>
    );
};


// =====================================================
// PRIORITY BADGE
// =====================================================

const PriorityBadge = ({ priority }) => {

    const priorityClasses = {
        Low: "text-gray-400",
        Medium: "text-yellow-400",
        High: "text-orange-400",
        Emergency: "text-red-500"
    };

    return (
        <span
            className={`font-semibold ${
                priorityClasses[priority] ||
                "text-gray-400"
            }`}
        >
            {priority || "Medium"}
        </span>
    );
};


// =====================================================
// SECTION CARD
// =====================================================

const SectionCard = ({
    icon: Icon,
    title,
    children
}) => {

    return (
        <div className="bg-[#111111] border border-white/10 rounded-2xl overflow-hidden">

            <div className="flex items-center gap-3 p-5 border-b border-white/10">

                <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center">

                    <Icon
                        size={19}
                        className="text-red-500"
                    />

                </div>

                <h2 className="text-base font-semibold text-white">
                    {title}
                </h2>

            </div>

            <div className="p-5">
                {children}
            </div>

        </div>
    );
};


// =====================================================
// LAWYER CASE DETAIL
// =====================================================

const LawyerCaseDetail = () => {

    const { id } = useParams();

    const navigate = useNavigate();


    // =================================================
    // BASIC STATE
    // =================================================

    const [caseData, setCaseData] = useState(null);

    const [history, setHistory] = useState([]);

    const [loading, setLoading] = useState(true);

    const [accepting, setAccepting] = useState(false);

    const [updatingStatus, setUpdatingStatus] =
        useState(false);

    const [addingNote, setAddingNote] =
        useState(false);

    const [savingReport, setSavingReport] =
        useState(false);

    const [approvingReport, setApprovingReport] =
        useState(false);

    const [sendingReport, setSendingReport] =
        useState(false);

    const [error, setError] = useState("");

    const [selectedStatus, setSelectedStatus] =
        useState("Pending");

    const [note, setNote] = useState("");


    // =================================================
    // LEGAL REPORT STATE
    // =================================================

    const [report, setReport] = useState({
        summary: "",
        legalIssues: "",
        nextSteps: "",
        additionalNotes: "",
        aiAssisted: false,
        approvedByLawyer: false,
        sentToUser: false,
        sentAt: null,
        updatedAt: null
    });


    // =================================================
    // STATUS LOCK
    // =================================================

    /*
        STATUS FLOW:

        Pending -> Accepted -> Under Investigation -> Resolved
                                      \-> Rejected

        Only Resolved and Rejected are final states.
        Accepted and Under Investigation must remain editable.
    */

    const FINAL_STATUSES = [
        "Resolved",
        "Rejected"
    ];

    const isStatusLocked =
        FINAL_STATUSES.includes(
            caseData?.status
        );


    // =================================================
    // AUTH CHECK
    // =================================================

    const checkAuthentication = () => {

        const token =
            localStorage.getItem("token");

        if (!token) {

            toast.error(
                "Session expired. Please login again."
            );

            navigate("/login");

            return false;
        }

        return true;
    };


    // =================================================
    // ERROR MESSAGE
    // =================================================

    const getErrorMessage = (
        error,
        fallback
    ) => {

        return (
            error?.response?.data?.message ||
            error?.response?.data?.error ||
            error?.message ||
            fallback
        );
    };


    // =================================================
    // DATE FORMAT
    // =================================================

    const formatDate = (date) => {

        if (!date) {
            return "N/A";
        }

        const parsedDate =
            new Date(date);

        if (
            Number.isNaN(
                parsedDate.getTime()
            )
        ) {
            return "N/A";
        }

        return parsedDate.toLocaleDateString(
            "en-IN",
            {
                day: "2-digit",
                month: "short",
                year: "numeric"
            }
        );
    };


    // =================================================
    // DATE TIME FORMAT
    // =================================================

    const formatDateTime = (date) => {

        if (!date) {
            return "N/A";
        }

        const parsedDate =
            new Date(date);

        if (
            Number.isNaN(
                parsedDate.getTime()
            )
        ) {
            return "N/A";
        }

        return parsedDate.toLocaleString(
            "en-IN",
            {
                day: "2-digit",
                month: "short",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit"
            }
        );
    };


    // =================================================
    // CASE ID
    // =================================================

    const formatCaseId = (caseId) => {

        if (!caseId) {
            return "N/A";
        }

        return `SC-${String(caseId)
            .slice(-8)
            .toUpperCase()}`;
    };


    // =================================================
    // REPORT STATUS
    // =================================================

    const isReportApproved =
        Boolean(
            report.approvedByLawyer ||
            caseData?.lawyerReport?.approvedByLawyer
        );


    const isReportSent =
        Boolean(
            report.sentToUser ||
            caseData?.lawyerReport?.sentToUser
        );


    // =================================================
    // CASE COMPLETION CHECK
    // =================================================

    const isCaseComplete = () => {

        if (!caseData) {
            return false;
        }

        const hasTitle =
            Boolean(
                caseData.title?.trim()
            );

        const hasDescription =
            Boolean(
                caseData.description?.trim()
            );

        const hasCategory =
            Boolean(
                caseData.category
            );

        const hasPriority =
            Boolean(
                caseData.priority
            );

        const hasComplainant =
            Boolean(
                caseData.complainant?.name ||
                caseData.user?.name
            );

        const hasNotes =
            Array.isArray(
                caseData.lawyerNotes
            ) &&
            caseData.lawyerNotes.length > 0;

        const hasSummary =
            Boolean(
                report.summary?.trim()
            );

        const hasLegalIssues =
            Boolean(
                report.legalIssues?.trim()
            );

        const hasNextSteps =
            Boolean(
                report.nextSteps?.trim()
            );

        const hasAdditionalNotes =
            Boolean(
                report.additionalNotes?.trim()
            );

        return (
            hasTitle &&
            hasDescription &&
            hasCategory &&
            hasPriority &&
            hasComplainant &&
            hasNotes &&
            hasSummary &&
            hasLegalIssues &&
            hasNextSteps &&
            hasAdditionalNotes
        );
    };


    // =================================================
    // FETCH CASE
    // =================================================

    const fetchCase = async () => {

        if (!id) {

            setError(
                "Invalid case ID."
            );

            setLoading(false);

            return;
        }

        if (!checkAuthentication()) {
            return;
        }

        try {

            setLoading(true);

            setError("");

            const response =
                await api.get(
                    `/lawyer-cases/${id}`
                );

            if (
                !response.data?.success
            ) {

                throw new Error(
                    response.data?.message ||
                    "Unable to load case."
                );
            }

            const complaint =
                response.data.complaint;

            if (!complaint) {

                throw new Error(
                    "Case data is missing."
                );
            }

            setCaseData(
                complaint
            );

            setSelectedStatus(
                complaint.status ||
                "Pending"
            );

            const lawyerReport =
                complaint.lawyerReport ||
                {};

            setReport({
                summary:
                    lawyerReport.summary ||
                    "",

                legalIssues:
                    lawyerReport.legalIssues ||
                    "",

                nextSteps:
                    lawyerReport.nextSteps ||
                    "",

                additionalNotes:
                    lawyerReport.additionalNotes ||
                    "",

                aiAssisted:
                    Boolean(
                        lawyerReport.aiAssisted
                    ),

                approvedByLawyer:
                    Boolean(
                        lawyerReport.approvedByLawyer
                    ),

                sentToUser:
                    Boolean(
                        lawyerReport.sentToUser
                    ),

                sentAt:
                    lawyerReport.sentAt ||
                    null,

                updatedAt:
                    lawyerReport.updatedAt ||
                    null
            });

        } catch (error) {

            console.error(
                "FETCH CASE ERROR:",
                error
            );

            const message =
                getErrorMessage(
                    error,
                    "Failed to load case details."
                );

            setError(message);

            toast.error(message);

        } finally {

            setLoading(false);
        }
    };


    // =================================================
    // FETCH HISTORY
    // =================================================

    const fetchHistory = async () => {

        if (!id) {
            return;
        }

        if (!checkAuthentication()) {
            return;
        }

        try {

            const response =
                await api.get(
                    `/lawyer-cases/${id}/history`
                );

            if (
                response.data?.success
            ) {

                setHistory(
                    Array.isArray(
                        response.data.history
                    )
                        ? response.data.history
                        : []
                );

            } else {

                setHistory([]);
            }

        } catch (error) {

            console.error(
                "FETCH HISTORY ERROR:",
                error
            );

            setHistory([]);
        }
    };


    // =================================================
    // INITIAL LOAD
    // =================================================

    useEffect(() => {

        fetchCase();
        fetchHistory();

    }, [id]);


    // =================================================
    // ACCEPT CASE
    // =================================================

    const handleAcceptCase = async () => {

        if (!id) {

            toast.error(
                "Invalid case ID."
            );

            return;
        }

        if (!checkAuthentication()) {
            return;
        }

        if (accepting) {
            return;
        }

        if (caseData?.status !== "Pending") {

            toast(
                "Only pending cases can be accepted.",
                {
                    icon: "ℹ️"
                }
            );

            return;
        }

        try {

            setAccepting(true);

            const response =
                await api.put(
                    `/lawyer-cases/${id}/accept`
                );

            if (
                !response.data?.success
            ) {

                throw new Error(
                    response.data?.message ||
                    "Failed to accept case."
                );
            }

            const updatedComplaint =
                response.data.complaint;

            if (updatedComplaint) {

                setCaseData(
                    updatedComplaint
                );

                setSelectedStatus(
                    updatedComplaint.status ||
                    "Accepted"
                );

            } else {

                setCaseData(
                    (previous) => ({
                        ...previous,
                        status: "Accepted"
                    })
                );

                setSelectedStatus(
                    "Accepted"
                );
            }

            toast.success(
                "Case accepted successfully. You can now update its progress."
            );

            await fetchHistory();

        } catch (error) {

            console.error(
                "ACCEPT CASE ERROR:",
                error
            );

            toast.error(
                getErrorMessage(
                    error,
                    "Failed to accept case."
                )
            );

        } finally {

            setAccepting(false);
        }
    };


    // =================================================
    // UPDATE CASE STATUS
    // =================================================

    const handleStatusUpdate = async () => {

        if (!id) {

            toast.error(
                "Invalid case ID."
            );

            return;
        }

        if (!checkAuthentication()) {
            return;
        }

        // Resolved and Rejected are final states.
        if (isStatusLocked) {

            toast(
                "This case is already closed and its status cannot be changed.",
                {
                    icon: "🔒"
                }
            );

            return;
        }

        if (
            !selectedStatus ||
            selectedStatus === "Pending"
        ) {

            toast(
                "Please select a new case status.",
                {
                    icon: "ℹ️"
                }
            );

            return;
        }

        if (updatingStatus) {
            return;
        }

        try {

            setUpdatingStatus(true);

            const response =
                await api.put(
                    `/lawyer-cases/${id}/status`,
                    {
                        status:
                            selectedStatus
                    }
                );

            if (
                !response.data?.success
            ) {

                throw new Error(
                    response.data?.message ||
                    "Failed to update status."
                );
            }

            const updatedComplaint =
                response.data.complaint;

            if (updatedComplaint) {

                setCaseData(
                    updatedComplaint
                );

                setSelectedStatus(
                    updatedComplaint.status ||
                    selectedStatus
                );

            } else {

                setCaseData(
                    (previous) => ({
                        ...previous,
                        status:
                            selectedStatus
                    })
                );
            }

            toast.success(
                `Case status updated to ${
                    updatedComplaint?.status ||
                    selectedStatus
                }.`
            );

            await fetchHistory();

        } catch (error) {

            console.error(
                "STATUS UPDATE ERROR:",
                error
            );

            toast.error(
                getErrorMessage(
                    error,
                    "Failed to update case status."
                )
            );

        } finally {

            setUpdatingStatus(false);
        }
    };


    // =================================================
    // ADD LAWYER NOTE
    // =================================================

    const handleAddNote = async () => {

        if (!id) {

            toast.error(
                "Invalid case ID."
            );

            return;
        }

        if (!checkAuthentication()) {
            return;
        }

        const trimmedNote =
            note.trim();

        if (!trimmedNote) {

            toast.error(
                "Please enter a note first."
            );

            return;
        }

        if (addingNote) {
            return;
        }

        try {

            setAddingNote(true);

            const response =
                await api.put(
                    `/lawyer-cases/${id}/notes`,
                    {
                        note:
                            trimmedNote
                    }
                );

            if (
                !response.data?.success
            ) {

                throw new Error(
                    response.data?.message ||
                    "Failed to add note."
                );
            }

            setCaseData(
                (previous) => ({
                    ...previous,

                    lawyerNotes:
                        Array.isArray(
                            response.data?.notes
                        )
                            ? response.data.notes
                            : previous.lawyerNotes ||
                              []
                })
            );

            setNote("");

            toast.success(
                "Legal note added successfully."
            );

            await fetchHistory();

        } catch (error) {

            console.error(
                "ADD NOTE ERROR:",
                error
            );

            toast.error(
                getErrorMessage(
                    error,
                    "Failed to add note."
                )
            );

        } finally {

            setAddingNote(false);
        }
    };


    // =================================================
    // SAVE LEGAL REPORT
    // =================================================

    const handleReportUpdate = async () => {

        if (!id) {

            toast.error(
                "Invalid case ID."
            );

            return;
        }

        if (!checkAuthentication()) {
            return;
        }

        if (savingReport) {
            return;
        }

        if (isReportApproved) {

            toast(
                "Approved report cannot be edited.",
                {
                    icon: "🔒"
                }
            );

            return;
        }

        try {

            setSavingReport(true);

            const response =
                await api.put(
                    `/lawyer-cases/${id}/report`,
                    {
                        summary:
                            report.summary,

                        legalIssues:
                            report.legalIssues,

                        nextSteps:
                            report.nextSteps,

                        additionalNotes:
                            report.additionalNotes,

                        aiAssisted:
                            report.aiAssisted
                    }
                );

            if (
                !response.data?.success
            ) {

                throw new Error(
                    response.data?.message ||
                    "Failed to save legal report."
                );
            }

            const updatedReport =
                response.data?.lawyerReport ||
                response.data?.report ||
                {};

            setReport(
                (previous) => ({
                    ...previous,

                    summary:
                        updatedReport.summary ??
                        previous.summary,

                    legalIssues:
                        updatedReport.legalIssues ??
                        previous.legalIssues,

                    nextSteps:
                        updatedReport.nextSteps ??
                        previous.nextSteps,

                    additionalNotes:
                        updatedReport.additionalNotes ??
                        previous.additionalNotes,

                    aiAssisted:
                        Boolean(
                            updatedReport.aiAssisted ??
                            previous.aiAssisted
                        ),

                    approvedByLawyer:
                        Boolean(
                            updatedReport.approvedByLawyer ??
                            previous.approvedByLawyer
                        ),

                    sentToUser:
                        Boolean(
                            updatedReport.sentToUser ??
                            previous.sentToUser
                        ),

                    sentAt:
                        updatedReport.sentAt ??
                        previous.sentAt,

                    updatedAt:
                        updatedReport.updatedAt ??
                        previous.updatedAt
                })
            );

            setCaseData(
                (previous) => ({
                    ...previous,

                    lawyerReport: {
                        ...(previous?.lawyerReport ||
                            {}),
                        ...updatedReport
                    }
                })
            );

            toast.success(
                "Legal report saved successfully."
            );

            await fetchHistory();

        } catch (error) {

            console.error(
                "SAVE REPORT ERROR:",
                error
            );

            toast.error(
                getErrorMessage(
                    error,
                    "Failed to save legal report."
                )
            );

        } finally {

            setSavingReport(false);
        }
    };


    // =================================================
    // APPROVE LEGAL REPORT
    // =================================================

    const handleApproveReport = async () => {

        if (!id) {

            toast.error(
                "Invalid case ID."
            );

            return;
        }

        if (!checkAuthentication()) {
            return;
        }

        if (approvingReport) {
            return;
        }

        if (isReportApproved) {

            toast(
                "Legal report is already approved.",
                {
                    icon: "ℹ️"
                }
            );

            return;
        }

        if (
            !report.summary.trim() ||
            !report.legalIssues.trim() ||
            !report.nextSteps.trim()
        ) {

            toast.error(
                "Please complete the legal report before approval."
            );

            return;
        }

        try {

            setApprovingReport(true);

            const response =
                await api.put(
                    `/lawyer-cases/${id}/report/approve`
                );

            if (
                !response.data?.success
            ) {

                throw new Error(
                    response.data?.message ||
                    "Failed to approve legal report."
                );
            }

            const updatedReport =
                response.data?.report ||
                {};

            setReport(
                (previous) => ({
                    ...previous,

                    ...updatedReport,

                    approvedByLawyer:
                        true
                })
            );

            setCaseData(
                (previous) => ({
                    ...previous,

                    lawyerReport: {
                        ...(previous?.lawyerReport ||
                            {}),

                        ...updatedReport,

                        approvedByLawyer:
                            true
                    }
                })
            );

            toast.success(
                "Legal report approved successfully."
            );

            await fetchHistory();

        } catch (error) {

            console.error(
                "APPROVE REPORT ERROR:",
                error
            );

            toast.error(
                getErrorMessage(
                    error,
                    "Failed to approve legal report."
                )
            );

        } finally {

            setApprovingReport(false);
        }
    };


    // =================================================
    // SEND REPORT TO USER
    // =================================================

    const handleSendReport = async () => {

        if (!id) {

            toast.error(
                "Invalid case ID."
            );

            return;
        }

        if (!checkAuthentication()) {
            return;
        }

        if (sendingReport) {
            return;
        }

        const approved =
            Boolean(
                report.approvedByLawyer ||
                caseData?.lawyerReport
                    ?.approvedByLawyer
            );

        const alreadySent =
            Boolean(
                report.sentToUser ||
                caseData?.lawyerReport
                    ?.sentToUser
            );

        if (!approved) {

            toast.error(
                "Please approve the report before sending."
            );

            return;
        }

        if (alreadySent) {

            toast(
                "Report has already been sent to the user.",
                {
                    icon: "ℹ️"
                }
            );

            return;
        }

        try {

            setSendingReport(true);

            const response =
                await api.put(
                    `/lawyer-cases/${id}/report/send`
                );

            if (
                !response.data?.success
            ) {

                throw new Error(
                    response.data?.message ||
                    "Failed to send legal report."
                );
            }

            const updatedReport =
                response.data?.report ||
                {};

            const sentAt =
                updatedReport.sentAt ||
                new Date().toISOString();

            setReport(
                (previous) => ({
                    ...previous,

                    ...updatedReport,

                    approvedByLawyer:
                        Boolean(
                            updatedReport.approvedByLawyer ??
                            previous.approvedByLawyer
                        ),

                    sentToUser:
                        true,

                    sentAt
                })
            );

            setCaseData(
                (previous) => ({
                    ...previous,

                    lawyerReport: {
                        ...(previous?.lawyerReport ||
                            {}),

                        ...updatedReport,

                        approvedByLawyer:
                            Boolean(
                                updatedReport.approvedByLawyer ??
                                previous?.lawyerReport
                                    ?.approvedByLawyer
                            ),

                        sentToUser:
                            true,

                        sentAt
                    }
                })
            );

            toast.success(
                "Legal report sent to user successfully."
            );

            await fetchHistory();

        } catch (error) {

            console.error(
                "SEND REPORT ERROR:",
                error
            );

            toast.error(
                getErrorMessage(
                    error,
                    "Failed to send legal report."
                )
            );

        } finally {

            setSendingReport(false);
        }
    };


    // =================================================
    // PDF TEXT HELPER
    // =================================================

    const addPdfText = (
        doc,
        text,
        x,
        y,
        width,
        lineHeight = 5
    ) => {

        const safeText =
            text === undefined ||
            text === null ||
            text === ""
                ? "N/A"
                : String(text);

        const lines =
            doc.splitTextToSize(
                safeText,
                width
            );

        let currentY = y;

        lines.forEach(
            (line) => {

                if (currentY > 275) {

                    doc.addPage();

                    currentY = 20;
                }

                doc.text(
                    line,
                    x,
                    currentY
                );

                currentY += lineHeight;
            }
        );

        return currentY;
    };


    // =================================================
    // PDF SECTION HELPER
    // =================================================

    const addPdfSection = (
        doc,
        title,
        y
    ) => {

        if (y > 265) {

            doc.addPage();

            y = 20;
        }

        doc.setFont(
            "helvetica",
            "bold"
        );

        doc.setFontSize(13);

        doc.setTextColor(
            190,
            25,
            25
        );

        doc.text(
            title,
            20,
            y
        );

        doc.setDrawColor(
            190,
            25,
            25
        );

        doc.line(
            20,
            y + 2,
            190,
            y + 2
        );

        return y + 10;
    };


    // =================================================
    // DOWNLOAD PDF
    // =================================================

    const handleDownloadPDF = () => {

        if (!caseData) {

            toast.error(
                "Case data is not available."
            );

            return;
        }

        if (!isCaseComplete()) {

            toast.error(
                "Please complete the case notes and legal report first."
            );

            return;
        }

        try {

            const doc =
                new jsPDF();

            const complainantName =
                caseData.complainant?.name ||
                caseData.user?.name ||
                "N/A";

            const complainantEmail =
                caseData.complainant?.email ||
                caseData.user?.email ||
                "N/A";

            const complainantPhone =
                caseData.complainant?.phone ||
                caseData.user?.phone ||
                "N/A";

            const policeName =
                caseData.assignedPolice?.name ||
                "Not Assigned";

            const policeEmail =
                caseData.assignedPolice?.email ||
                "N/A";

            const evidence =
                Array.isArray(
                    caseData.evidence
                )
                    ? caseData.evidence
                    : [];

            const notes =
                Array.isArray(
                    caseData.lawyerNotes
                )
                    ? caseData.lawyerNotes
                    : [];

            let y = 20;


            // -----------------------------------------
            // HEADER
            // -----------------------------------------

            doc.setFont(
                "helvetica",
                "bold"
            );

            doc.setFontSize(22);

            doc.setTextColor(
                190,
                25,
                25
            );

            doc.text(
                "SECURECIRCLE",
                20,
                y
            );

            y += 9;

            doc.setFontSize(15);

            doc.setTextColor(
                30,
                30,
                30
            );

            doc.text(
                "LEGAL CASE REPORT",
                20,
                y
            );

            y += 12;

            doc.setFont(
                "helvetica",
                "normal"
            );

            doc.setFontSize(9);

            doc.setTextColor(
                100,
                100,
                100
            );

            doc.text(
                `Case ID: ${formatCaseId(
                    caseData._id
                )}`,
                190,
                20,
                {
                    align: "right"
                }
            );

            doc.text(
                `Generated: ${formatDateTime(
                    new Date()
                )}`,
                190,
                26,
                {
                    align: "right"
                }
            );


            // -----------------------------------------
            // CASE INFORMATION
            // -----------------------------------------

            y =
                addPdfSection(
                    doc,
                    "1. CASE INFORMATION",
                    y
                );

            doc.setFontSize(10);

            const caseInfo = [
                [
                    "Title",
                    caseData.title
                ],
                [
                    "Category",
                    caseData.category
                ],
                [
                    "Priority",
                    caseData.priority
                ],
                [
                    "Status",
                    caseData.status
                ],
                [
                    "Case Source",
                    caseData.caseSource
                ],
                [
                    "Created",
                    formatDateTime(
                        caseData.createdAt
                    )
                ],
                [
                    "Updated",
                    formatDateTime(
                        caseData.updatedAt
                    )
                ]
            ];

            caseInfo.forEach(
                ([label, value]) => {

                    doc.setFont(
                        "helvetica",
                        "bold"
                    );

                    doc.setTextColor(
                        40,
                        40,
                        40
                    );

                    doc.text(
                        `${label}:`,
                        20,
                        y
                    );

                    doc.setFont(
                        "helvetica",
                        "normal"
                    );

                    y =
                        addPdfText(
                            doc,
                            value,
                            55,
                            y,
                            135
                        );

                    y += 2;
                }
            );


            // -----------------------------------------
            // COMPLAINANT
            // -----------------------------------------

            y += 5;

            y =
                addPdfSection(
                    doc,
                    "2. COMPLAINANT INFORMATION",
                    y
                );

            const complainantInfo = [
                [
                    "Name",
                    complainantName
                ],
                [
                    "Email",
                    complainantEmail
                ],
                [
                    "Phone",
                    complainantPhone
                ]
            ];

            complainantInfo.forEach(
                ([label, value]) => {

                    doc.setFont(
                        "helvetica",
                        "bold"
                    );

                    doc.text(
                        `${label}:`,
                        20,
                        y
                    );

                    doc.setFont(
                        "helvetica",
                        "normal"
                    );

                    y =
                        addPdfText(
                            doc,
                            value,
                            55,
                            y,
                            135
                        );

                    y += 2;
                }
            );


            // -----------------------------------------
            // DESCRIPTION
            // -----------------------------------------

            y += 5;

            y =
                addPdfSection(
                    doc,
                    "3. CASE DESCRIPTION",
                    y
                );

            y =
                addPdfText(
                    doc,
                    caseData.description,
                    20,
                    y,
                    170,
                    5.5
                );


            // -----------------------------------------
            // LOCATION
            // -----------------------------------------

            y += 5;

            y =
                addPdfSection(
                    doc,
                    "4. LOCATION",
                    y
                );

            y =
                addPdfText(
                    doc,
                    caseData.location?.address ||
                    "Location not specified",
                    20,
                    y,
                    170
                );


            // -----------------------------------------
            // POLICE
            // -----------------------------------------

            y += 5;

            y =
                addPdfSection(
                    doc,
                    "5. ASSIGNED POLICE",
                    y
                );

            y =
                addPdfText(
                    doc,
                    `Officer: ${policeName}`,
                    20,
                    y,
                    170
                );

            y =
                addPdfText(
                    doc,
                    `Email: ${policeEmail}`,
                    20,
                    y,
                    170
                );


            // -----------------------------------------
            // EVIDENCE
            // -----------------------------------------

            y += 5;

            y =
                addPdfSection(
                    doc,
                    "6. EVIDENCE",
                    y
                );

            if (evidence.length === 0) {

                y =
                    addPdfText(
                        doc,
                        "No evidence attached.",
                        20,
                        y,
                        170
                    );

            } else {

                evidence.forEach(
                    (item, index) => {

                        y =
                            addPdfText(
                                doc,
                                `${index + 1}. Type: ${
                                    item?.type ||
                                    "File"
                                }`,
                                20,
                                y,
                                170
                            );

                        y =
                            addPdfText(
                                doc,
                                `URL: ${
                                    item?.url ||
                                    "N/A"
                                }`,
                                25,
                                y,
                                165
                            );

                        y += 2;
                    }
                );
            }


            // -----------------------------------------
            // LAWYER NOTES
            // -----------------------------------------

            y += 5;

            y =
                addPdfSection(
                    doc,
                    "7. LAWYER NOTES",
                    y
                );

            if (notes.length === 0) {

                y =
                    addPdfText(
                        doc,
                        "No lawyer notes available.",
                        20,
                        y,
                        170
                    );

            } else {

                notes.forEach(
                    (item, index) => {

                        const noteText =
                            typeof item === "string"
                                ? item
                                : item?.note ||
                                  "No note content";

                        const noteDate =
                            typeof item === "object"
                                ? item?.date ||
                                  item?.createdAt
                                : null;

                        y =
                            addPdfText(
                                doc,
                                `${index + 1}. ${noteText}`,
                                20,
                                y,
                                170,
                                5.5
                            );

                        if (noteDate) {

                            y =
                                addPdfText(
                                    doc,
                                    `Added: ${formatDateTime(
                                        noteDate
                                    )}`,
                                    25,
                                    y,
                                    165
                                );
                        }

                        y += 3;
                    }
                );
            }


            // -----------------------------------------
            // LEGAL REPORT
            // -----------------------------------------

            y += 5;

            y =
                addPdfSection(
                    doc,
                    "8. LEGAL REPORT",
                    y
                );

            const legalReport = [
                [
                    "Case Summary",
                    report.summary
                ],
                [
                    "Legal Issues",
                    report.legalIssues
                ],
                [
                    "Next Steps",
                    report.nextSteps
                ],
                [
                    "Additional Notes",
                    report.additionalNotes
                ]
            ];

            legalReport.forEach(
                ([title, content]) => {

                    doc.setFont(
                        "helvetica",
                        "bold"
                    );

                    doc.setTextColor(
                        40,
                        40,
                        40
                    );

                    y =
                        addPdfText(
                            doc,
                            `${title}:`,
                            20,
                            y,
                            170
                        );

                    doc.setFont(
                        "helvetica",
                        "normal"
                    );

                    y =
                        addPdfText(
                            doc,
                            content,
                            25,
                            y,
                            165,
                            5.5
                        );

                    y += 4;
                }
            );

            y =
                addPdfText(
                    doc,
                    `AI Assisted: ${
                        report.aiAssisted
                            ? "Yes"
                            : "No"
                    }`,
                    20,
                    y,
                    170
                );

            y =
                addPdfText(
                    doc,
                    `Approved By Lawyer: ${
                        isReportApproved
                            ? "Yes"
                            : "No"
                    }`,
                    20,
                    y + 4,
                    170
                );

            y =
                addPdfText(
                    doc,
                    `Sent To User: ${
                        isReportSent
                            ? "Yes"
                            : "No"
                    }`,
                    20,
                    y + 4,
                    170
                );


            // -----------------------------------------
            // HISTORY
            // -----------------------------------------

            y += 5;

            y =
                addPdfSection(
                    doc,
                    "9. CASE HISTORY",
                    y
                );

            if (history.length === 0) {

                y =
                    addPdfText(
                        doc,
                        "No case history available.",
                        20,
                        y,
                        170
                    );

            } else {

                history.forEach(
                    (item, index) => {

                        y =
                            addPdfText(
                                doc,
                                `${index + 1}. ${
                                    item.action ||
                                    "Case Update"
                                }`,
                                20,
                                y,
                                170
                            );

                        y =
                            addPdfText(
                                doc,
                                `Date: ${formatDateTime(
                                    item.createdAt
                                )}`,
                                25,
                                y,
                                165
                            );

                        y =
                            addPdfText(
                                doc,
                                `Details: ${
                                    item.description ||
                                    "No description"
                                }`,
                                25,
                                y,
                                165,
                                5.5
                            );

                        y += 3;
                    }
                );
            }


            // -----------------------------------------
            // FOOTER
            // -----------------------------------------

            const totalPages =
                doc.internal.getNumberOfPages();

            for (
                let page = 1;
                page <= totalPages;
                page++
            ) {

                doc.setPage(page);

                doc.setFont(
                    "helvetica",
                    "normal"
                );

                doc.setFontSize(8);

                doc.setTextColor(
                    120,
                    120,
                    120
                );

                doc.text(
                    "SecureCircle - Confidential Legal Case Document",
                    20,
                    290
                );

                doc.text(
                    `Page ${page} of ${totalPages}`,
                    190,
                    290,
                    {
                        align: "right"
                    }
                );
            }


            // -----------------------------------------
            // SAVE PDF
            // -----------------------------------------

            doc.save(
                `SecureCircle-Legal-Case-${formatCaseId(
                    caseData._id
                )}.pdf`
            );

            toast.success(
                "Legal PDF downloaded successfully."
            );

        } catch (error) {

            console.error(
                "PDF DOWNLOAD ERROR:",
                error
            );

            toast.error(
                "Unable to generate legal PDF."
            );
        }
    };


    // =================================================
    // REPORT COMPLETION
    // =================================================

    const reportComplete =
        Boolean(
            report.summary?.trim() &&
            report.legalIssues?.trim() &&
            report.nextSteps?.trim()
        );


    const pdfReady =
        isCaseComplete();


    // =================================================
    // LOADING
    // =================================================

    if (loading) {

        return (
            <div className="min-h-screen bg-[#080808] text-white flex items-center justify-center">

                <div className="text-center">

                    <Loader2
                        size={35}
                        className="text-red-500 animate-spin mx-auto"
                    />

                    <p className="text-gray-500 text-sm mt-4">
                        Loading case details...
                    </p>

                </div>

            </div>
        );
    }


    // =================================================
    // ERROR
    // =================================================

    if (error || !caseData) {

        return (
            <div className="min-h-screen bg-[#080808] text-white flex items-center justify-center p-6">

                <div className="bg-[#111111] border border-white/10 rounded-2xl p-8 max-w-md w-full text-center">

                    <AlertCircle
                        size={45}
                        className="text-red-500 mx-auto"
                    />

                    <h2 className="text-xl font-semibold mt-4">
                        Unable to Load Case
                    </h2>

                    <p className="text-gray-500 text-sm mt-2">
                        {error ||
                            "Case not found."}
                    </p>

                    <div className="flex flex-col sm:flex-row gap-3 justify-center mt-6">

                        <button
                            type="button"
                            onClick={fetchCase}
                            className="inline-flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 rounded-xl px-4 py-2.5 text-sm"
                        >

                            <RefreshCw size={17} />

                            Retry

                        </button>

                        <button
                            type="button"
                            onClick={() =>
                                navigate(
                                    "/lawyer-dashboard/cases"
                                )
                            }
                            className="inline-flex items-center justify-center gap-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl px-4 py-2.5 text-sm"
                        >

                            <ArrowLeft size={17} />

                            Back to Cases

                        </button>

                    </div>

                </div>

            </div>
        );
    }


    // =================================================
    // MAIN UI
    // =================================================

    return (

        <div className="min-h-screen bg-[#080808] text-white p-4 md:p-6 lg:p-8">

            <div className="max-w-7xl mx-auto">


                {/* =================================================
                    HEADER
                ================================================= */}

                <div className="mb-6">

                    <button
                        type="button"
                        onClick={() =>
                            navigate(
                                "/lawyer-dashboard/cases"
                            )
                        }
                        className="inline-flex items-center gap-2 text-gray-400 hover:text-white text-sm mb-5"
                    >

                        <ArrowLeft size={17} />

                        Back to Cases

                    </button>


                    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">

                        <div>

                            <div className="flex flex-wrap items-center gap-3 mb-3">

                                <span className="text-xs text-red-500 font-semibold">

                                    CASE #
                                    {caseData._id
                                        ?.slice(-8)
                                        .toUpperCase()}

                                </span>

                                <StatusBadge
                                    status={
                                        caseData.status
                                    }
                                />

                            </div>


                            <h1 className="text-2xl md:text-3xl font-bold">

                                {caseData.title ||
                                    "Legal Case"}

                            </h1>


                            <p className="text-sm text-gray-500 mt-2">

                                Created on{" "}

                                {formatDate(
                                    caseData.createdAt
                                )}

                            </p>

                        </div>


                        <div className="flex flex-wrap gap-3">

                            {caseData.status ===
                                "Pending" && (

                                <button
                                    type="button"
                                    onClick={
                                        handleAcceptCase
                                    }
                                    disabled={
                                        accepting ||
                                        isStatusLocked
                                    }
                                    className="inline-flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 disabled:opacity-50 px-4 py-2.5 rounded-xl text-sm font-medium"
                                >

                                    {accepting ? (
                                        <>
                                            <Loader2
                                                size={17}
                                                className="animate-spin"
                                            />

                                            Accepting...
                                        </>
                                    ) : (
                                        <>
                                            <CheckCircle2
                                                size={17}
                                            />

                                            Accept Case
                                        </>
                                    )}

                                </button>
                            )}


                            {pdfReady && (

                                <button
                                    type="button"
                                    onClick={
                                        handleDownloadPDF
                                    }
                                    className="inline-flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 px-4 py-2.5 rounded-xl text-sm font-medium"
                                >

                                    <Download size={17} />

                                    Download Legal PDF

                                </button>
                            )}

                        </div>

                    </div>

                </div>


                {/* =================================================
                    GRID
                ================================================= */}

                <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">


                    {/* =================================================
                        LEFT
                    ================================================= */}

                    <div className="xl:col-span-2 space-y-6">


                        {/* CASE INFORMATION */}

                        <SectionCard
                            icon={FileText}
                            title="Case Information"
                        >

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

                                <div>

                                    <p className="text-xs text-gray-500">
                                        Category
                                    </p>

                                    <p className="text-sm text-gray-200 mt-1">
                                        {caseData.category ||
                                            "N/A"}
                                    </p>

                                </div>


                                <div>

                                    <p className="text-xs text-gray-500">
                                        Priority
                                    </p>

                                    <p className="text-sm mt-1">

                                        <PriorityBadge
                                            priority={
                                                caseData.priority
                                            }
                                        />

                                    </p>

                                </div>


                                <div>

                                    <p className="text-xs text-gray-500">
                                        Created
                                    </p>

                                    <p className="text-sm text-gray-200 mt-1">
                                        {formatDateTime(
                                            caseData.createdAt
                                        )}
                                    </p>

                                </div>


                                <div>

                                    <p className="text-xs text-gray-500">
                                        Case Source
                                    </p>

                                    <p className="text-sm text-gray-200 mt-1">
                                        {caseData.caseSource ||
                                            "USER_CREATED"}
                                    </p>

                                </div>

                            </div>


                            <div className="border-t border-white/5 mt-6 pt-5">

                                <p className="text-xs text-gray-500 mb-2">
                                    Description
                                </p>

                                <p className="text-sm text-gray-300 leading-7 whitespace-pre-wrap">
                                    {caseData.description ||
                                        "No description available."}
                                </p>

                            </div>


                            <div className="border-t border-white/5 mt-6 pt-5">

                                <div className="flex items-center gap-2">

                                    <MapPin
                                        size={16}
                                        className="text-red-500"
                                    />

                                    <p className="text-xs text-gray-500">
                                        Location
                                    </p>

                                </div>


                                <p className="text-sm text-gray-300 mt-2">
                                    {caseData.location?.address ||
                                        "Location not specified"}
                                </p>

                            </div>

                        </SectionCard>


                        {/* COMPLAINANT */}

                        <SectionCard
                            icon={UserRound}
                            title="Complainant Information"
                        >

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">

                                <div>

                                    <p className="text-xs text-gray-500">
                                        Name
                                    </p>

                                    <p className="text-sm text-gray-200 mt-1">
                                        {caseData.complainant?.name ||
                                            caseData.user?.name ||
                                            "N/A"}
                                    </p>

                                </div>


                                <div>

                                    <p className="text-xs text-gray-500">
                                        Email
                                    </p>

                                    <p className="text-sm text-gray-200 mt-1 break-all">
                                        {caseData.complainant?.email ||
                                            caseData.user?.email ||
                                            "N/A"}
                                    </p>

                                </div>


                                <div>

                                    <p className="text-xs text-gray-500">
                                        Phone
                                    </p>

                                    <p className="text-sm text-gray-200 mt-1">
                                        {caseData.complainant?.phone ||
                                            caseData.user?.phone ||
                                            "N/A"}
                                    </p>

                                </div>

                            </div>

                        </SectionCard>


                        {/* EVIDENCE */}

                        <SectionCard
                            icon={Shield}
                            title="Evidence"
                        >

                            {Array.isArray(
                                caseData.evidence
                            ) &&
                            caseData.evidence.length > 0 ? (

                                <div className="space-y-3">

                                    {caseData.evidence.map(
                                        (
                                            item,
                                            index
                                        ) => (

                                            <div
                                                key={
                                                    item._id ||
                                                    index
                                                }
                                                className="flex items-center justify-between gap-4 bg-white/[0.03] border border-white/5 rounded-xl p-4"
                                            >

                                                <div className="flex items-center gap-3 min-w-0">

                                                    <FileText
                                                        size={20}
                                                        className="text-red-500 shrink-0"
                                                    />

                                                    <div>

                                                        <p className="text-sm text-gray-200">
                                                            Evidence{" "}
                                                            {index + 1}
                                                        </p>

                                                        <p className="text-xs text-gray-600 mt-1">
                                                            {item.type ||
                                                                "File"}
                                                        </p>

                                                    </div>

                                                </div>


                                                {item.url && (

                                                    <a
                                                        href={
                                                            item.url
                                                        }
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="inline-flex items-center gap-2 text-xs text-red-400 hover:text-red-300"
                                                    >

                                                        View

                                                        <ExternalLink
                                                            size={14}
                                                        />

                                                    </a>

                                                )}

                                            </div>
                                        )
                                    )}

                                </div>

                            ) : (

                                <div className="text-center py-6">

                                    <FileText
                                        size={30}
                                        className="text-gray-600 mx-auto"
                                    />

                                    <p className="text-gray-500 text-sm mt-3">
                                        No evidence attached.
                                    </p>

                                </div>

                            )}

                        </SectionCard>


                        {/* LAWYER NOTES */}

                        <SectionCard
                            icon={MessageSquareText}
                            title="Lawyer Notes"
                        >

                            <textarea
                                value={note}
                                onChange={(event) =>
                                    setNote(
                                        event.target.value
                                    )
                                }
                                rows={4}
                                placeholder="Add your legal note..."
                                className="w-full bg-[#0b0b0b] border border-white/10 rounded-xl p-4 text-sm text-white placeholder:text-gray-600 outline-none focus:border-red-500/50 resize-none"
                            />


                            <div className="flex justify-end mt-3">

                                <button
                                    type="button"
                                    onClick={
                                        handleAddNote
                                    }
                                    disabled={
                                        addingNote ||
                                        isReportSent
                                    }
                                    className="inline-flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 disabled:opacity-50 px-4 py-2.5 rounded-xl text-sm font-medium"
                                >

                                    {addingNote ? (
                                        <>
                                            <Loader2
                                                size={16}
                                                className="animate-spin"
                                            />

                                            Adding...
                                        </>
                                    ) : (
                                        <>
                                            <Save size={16} />

                                            Add Note
                                        </>
                                    )}

                                </button>

                            </div>


                            {Array.isArray(
                                caseData.lawyerNotes
                            ) &&
                            caseData.lawyerNotes.length > 0 && (

                                <div className="border-t border-white/5 mt-5 pt-5 space-y-3">

                                    {[
                                        ...caseData.lawyerNotes
                                    ]
                                        .reverse()
                                        .map(
                                            (
                                                item,
                                                index
                                            ) => (

                                                <div
                                                    key={
                                                        item._id ||
                                                        index
                                                    }
                                                    className="bg-white/[0.03] border border-white/5 rounded-xl p-4"
                                                >

                                                    <p className="text-sm text-gray-300 whitespace-pre-wrap">

                                                        {typeof item === "string"
                                                            ? item
                                                            : item.note ||
                                                              "No note content"}

                                                    </p>

                                                    <p className="text-xs text-gray-600 mt-2">

                                                        {formatDateTime(
                                                            typeof item === "object"
                                                                ? item.date ||
                                                                  item.createdAt
                                                                : null
                                                        )}

                                                    </p>

                                                </div>
                                            )
                                        )}

                                </div>
                            )}

                        </SectionCard>


                        {/* =================================================
                            LEGAL REPORT
                        ================================================= */}

                        <SectionCard
                            icon={Scale}
                            title="Legal Report"
                        >

                            <div className="space-y-5">


                                {/* REPORT STATUS */}

                                <div className="bg-white/[0.03] border border-white/10 rounded-xl p-4">

                                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">

                                        <div>

                                            <p className="text-xs text-gray-500">
                                                Report Status
                                            </p>

                                            <div className="flex flex-wrap items-center gap-2 mt-2">

                                                {!reportComplete &&
                                                    !isReportApproved && (

                                                    <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-yellow-500/20 bg-yellow-500/10 text-yellow-400 text-xs">

                                                        <Clock3 size={13} />

                                                        Draft

                                                    </span>
                                                )}


                                                {reportComplete &&
                                                    !isReportApproved && (

                                                    <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-yellow-500/20 bg-yellow-500/10 text-yellow-400 text-xs">

                                                        <Clock3 size={13} />

                                                        Ready for Approval

                                                    </span>
                                                )}


                                                {isReportApproved && (

                                                    <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-green-500/20 bg-green-500/10 text-green-400 text-xs">

                                                        <CheckCircle2 size={13} />

                                                        Approved

                                                    </span>
                                                )}


                                                {isReportSent && (

                                                    <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-red-500/20 bg-red-500/10 text-red-400 text-xs">

                                                        <Send size={13} />

                                                        Sent to User

                                                    </span>
                                                )}

                                            </div>

                                        </div>


                                        {isReportSent &&
                                            (
                                                report.sentAt ||
                                                caseData.lawyerReport?.sentAt
                                            ) && (

                                            <div className="text-xs text-gray-500">

                                                Sent on{" "}

                                                <span className="text-gray-300">

                                                    {formatDateTime(
                                                        report.sentAt ||
                                                        caseData
                                                            .lawyerReport
                                                            ?.sentAt
                                                    )}

                                                </span>

                                            </div>
                                        )}

                                    </div>

                                </div>


                                {/* SUMMARY */}

                                <div>

                                    <label className="block text-xs text-gray-500 mb-2">
                                        Case Summary
                                    </label>

                                    <textarea
                                        value={
                                            report.summary
                                        }
                                        onChange={(event) =>
                                            setReport(
                                                (previous) => ({
                                                    ...previous,
                                                    summary:
                                                        event.target.value
                                                })
                                            )
                                        }
                                        disabled={
                                            isReportApproved ||
                                            isReportSent
                                        }
                                        rows={4}
                                        placeholder="Enter case summary..."
                                        className="w-full bg-[#0b0b0b] border border-white/10 rounded-xl p-4 text-sm text-white placeholder:text-gray-600 outline-none focus:border-red-500/50 resize-none disabled:opacity-50 disabled:cursor-not-allowed"
                                    />

                                </div>


                                {/* LEGAL ISSUES */}

                                <div>

                                    <label className="block text-xs text-gray-500 mb-2">
                                        Legal Issues
                                    </label>

                                    <textarea
                                        value={
                                            report.legalIssues
                                        }
                                        onChange={(event) =>
                                            setReport(
                                                (previous) => ({
                                                    ...previous,
                                                    legalIssues:
                                                        event.target.value
                                                })
                                            )
                                        }
                                        disabled={
                                            isReportApproved ||
                                            isReportSent
                                        }
                                        rows={4}
                                        placeholder="Describe legal issues..."
                                        className="w-full bg-[#0b0b0b] border border-white/10 rounded-xl p-4 text-sm text-white placeholder:text-gray-600 outline-none focus:border-red-500/50 resize-none disabled:opacity-50 disabled:cursor-not-allowed"
                                    />

                                </div>


                                {/* NEXT STEPS */}

                                <div>

                                    <label className="block text-xs text-gray-500 mb-2">
                                        Next Steps
                                    </label>

                                    <textarea
                                        value={
                                            report.nextSteps
                                        }
                                        onChange={(event) =>
                                            setReport(
                                                (previous) => ({
                                                    ...previous,
                                                    nextSteps:
                                                        event.target.value
                                                })
                                            )
                                        }
                                        disabled={
                                            isReportApproved ||
                                            isReportSent
                                        }
                                        rows={4}
                                        placeholder="Enter next steps..."
                                        className="w-full bg-[#0b0b0b] border border-white/10 rounded-xl p-4 text-sm text-white placeholder:text-gray-600 outline-none focus:border-red-500/50 resize-none disabled:opacity-50 disabled:cursor-not-allowed"
                                    />

                                </div>


                                {/* ADDITIONAL NOTES */}

                                <div>

                                    <label className="block text-xs text-gray-500 mb-2">
                                        Additional Notes
                                    </label>

                                    <textarea
                                        value={
                                            report.additionalNotes
                                        }
                                        onChange={(event) =>
                                            setReport(
                                                (previous) => ({
                                                    ...previous,
                                                    additionalNotes:
                                                        event.target.value
                                                })
                                            )
                                        }
                                        disabled={
                                            isReportApproved ||
                                            isReportSent
                                        }
                                        rows={4}
                                        placeholder="Additional legal notes..."
                                        className="w-full bg-[#0b0b0b] border border-white/10 rounded-xl p-4 text-sm text-white placeholder:text-gray-600 outline-none focus:border-red-500/50 resize-none disabled:opacity-50 disabled:cursor-not-allowed"
                                    />

                                </div>


                                {/* AI */}

                                <label className="flex items-center gap-3 text-sm text-gray-400 cursor-pointer">

                                    <input
                                        type="checkbox"
                                        checked={
                                            report.aiAssisted
                                        }
                                        disabled={
                                            isReportApproved ||
                                            isReportSent
                                        }
                                        onChange={(event) =>
                                            setReport(
                                                (previous) => ({
                                                    ...previous,
                                                    aiAssisted:
                                                        event.target.checked
                                                })
                                            )
                                        }
                                        className="w-4 h-4 accent-red-600"
                                    />

                                    AI assisted report

                                </label>


                                {/* ACTION BUTTONS */}

                                <div className="border-t border-white/5 pt-5">

                                    <div className="flex flex-col sm:flex-row gap-3">


                                        {/* SAVE */}

                                        <button
                                            type="button"
                                            onClick={
                                                handleReportUpdate
                                            }
                                            disabled={
                                                savingReport ||
                                                isReportApproved ||
                                                isReportSent
                                            }
                                            className="inline-flex flex-1 items-center justify-center gap-2 bg-white/5 hover:bg-white/10 border border-white/10 disabled:opacity-40 disabled:cursor-not-allowed px-5 py-3 rounded-xl text-sm font-medium"
                                        >

                                            {savingReport ? (
                                                <>
                                                    <Loader2
                                                        size={16}
                                                        className="animate-spin"
                                                    />

                                                    Saving...
                                                </>
                                            ) : (
                                                <>
                                                    <Save size={16} />

                                                    {isReportApproved
                                                        ? "Report Approved"
                                                        : "Save Legal Report"}
                                                </>
                                            )}

                                        </button>


                                        {/* APPROVE */}

                                        <button
                                            type="button"
                                            onClick={
                                                handleApproveReport
                                            }
                                            disabled={
                                                approvingReport ||
                                                !reportComplete ||
                                                isReportApproved ||
                                                isReportSent
                                            }
                                            className="inline-flex flex-1 items-center justify-center gap-2 bg-green-600 hover:bg-green-700 disabled:opacity-40 disabled:cursor-not-allowed px-5 py-3 rounded-xl text-sm font-medium"
                                        >

                                            {approvingReport ? (
                                                <>
                                                    <Loader2
                                                        size={16}
                                                        className="animate-spin"
                                                    />

                                                    Approving...
                                                </>
                                            ) : (
                                                <>
                                                    <CheckCircle2 size={16} />

                                                    {isReportApproved
                                                        ? "Report Approved"
                                                        : "Approve Report"}
                                                </>
                                            )}

                                        </button>


                                        {/* SEND */}

                                        <button
                                            type="button"
                                            onClick={
                                                handleSendReport
                                            }
                                            disabled={
                                                sendingReport ||
                                                !isReportApproved ||
                                                isReportSent
                                            }
                                            className="inline-flex flex-1 items-center justify-center gap-2 bg-red-600 hover:bg-red-700 disabled:opacity-40 disabled:cursor-not-allowed px-5 py-3 rounded-xl text-sm font-medium"
                                        >

                                            {sendingReport ? (
                                                <>
                                                    <Loader2
                                                        size={16}
                                                        className="animate-spin"
                                                    />

                                                    Sending...
                                                </>
                                            ) : (
                                                <>
                                                    <Send size={16} />

                                                    {isReportSent
                                                        ? "Sent to User"
                                                        : "Send to User"}
                                                </>
                                            )}

                                        </button>

                                    </div>

                                </div>

                            </div>

                        </SectionCard>

                    </div>


                    {/* =================================================
                        RIGHT SIDEBAR
                    ================================================= */}

                    <div className="space-y-6">


                        {/* CASE STATUS */}

                        <SectionCard
                            icon={Clock3}
                            title="Case Status"
                        >

                            <div className="space-y-4">

                                <div>

                                    <p className="text-xs text-gray-500 mb-2">
                                        Current Status
                                    </p>

                                    <StatusBadge
                                        status={
                                            caseData.status
                                        }
                                    />

                                </div>


                                {isStatusLocked ? (

                                    <div className="space-y-3">

                                        <div className="flex items-center gap-2 text-green-400 bg-green-500/10 border border-green-500/20 rounded-xl px-4 py-3">

                                            <CheckCircle2
                                                size={17}
                                            />

                                            <div>

                                                <p className="text-sm font-medium">
                                                    Case Closed
                                                </p>

                                                <p className="text-xs text-green-400/70 mt-1">
                                                    {caseData.status === "Resolved"
                                                        ? "This case has been resolved and its status is final."
                                                        : "This case has been rejected and its status is final."}
                                                </p>

                                            </div>

                                        </div>

                                    </div>

                                ) : (

                                    <>

                                        <div>

                                            <label className="block text-xs text-gray-500 mb-2">
                                                Change Status
                                            </label>

                                            <select
                                                value={
                                                    selectedStatus
                                                }
                                                onChange={(event) =>
                                                    setSelectedStatus(
                                                        event.target.value
                                                    )
                                                }
                                                className="w-full bg-[#0b0b0b] border border-white/10 rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-red-500/50"
                                            >

                                                <option value="Pending">
                                                    Pending
                                                </option>

                                                <option value="Accepted">
                                                    Accepted
                                                </option>

                                                <option value="Under Investigation">
                                                    Under Investigation
                                                </option>

                                                <option value="Resolved">
                                                    Resolved
                                                </option>

                                                <option value="Rejected">
                                                    Rejected
                                                </option>

                                            </select>

                                        </div>

                                        <button
                                            type="button"
                                            onClick={
                                                handleStatusUpdate
                                            }
                                            disabled={
                                                updatingStatus ||
                                                selectedStatus === "Pending" ||
                                                selectedStatus === caseData.status
                                            }
                                            className="w-full inline-flex items-center justify-center gap-2 bg-white/5 hover:bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed border border-white/10 px-4 py-2.5 rounded-xl text-sm"
                                        >

                                            {updatingStatus ? (
                                                <>
                                                    <Loader2
                                                        size={16}
                                                        className="animate-spin"
                                                    />

                                                    Updating...
                                                </>
                                            ) : (
                                                <>
                                                    <Save size={16} />

                                                    Update Status
                                                </>
                                            )}

                                        </button>

                                    </>
                                )}

                            </div>

                        </SectionCard>


                        {/* POLICE */}

                        <SectionCard
                            icon={Shield}
                            title="Assigned Police"
                        >

                            {caseData.assignedPolice ? (

                                <div className="space-y-4">

                                    <div className="flex items-center gap-3">

                                        <div className="w-11 h-11 rounded-xl bg-red-500/10 flex items-center justify-center">

                                            <Shield
                                                size={20}
                                                className="text-red-500"
                                            />

                                        </div>

                                        <div>

                                            <p className="text-sm font-medium text-white">

                                                {caseData.assignedPolice.name ||
                                                    "Police Officer"}

                                            </p>

                                            <p className="text-xs text-gray-500 mt-1">
                                                Police Officer
                                            </p>

                                        </div>

                                    </div>


                                    {caseData.assignedPolice.email && (

                                        <div>

                                            <p className="text-xs text-gray-500">
                                                Email
                                            </p>

                                            <p className="text-sm text-gray-300 mt-1 break-all">

                                                {
                                                    caseData.assignedPolice.email
                                                }

                                            </p>

                                        </div>

                                    )}

                                </div>

                            ) : (

                                <div className="text-center py-5">

                                    <Shield
                                        size={28}
                                        className="text-gray-600 mx-auto"
                                    />

                                    <p className="text-gray-500 text-sm mt-3">
                                        No police officer assigned.
                                    </p>

                                </div>

                            )}

                        </SectionCard>


                        {/* REPORT PROGRESS */}

                        <SectionCard
                            icon={Scale}
                            title="Report Progress"
                        >

                            <div className="space-y-4">

                                <div className="flex items-center justify-between">

                                    <span className="text-sm text-gray-400">
                                        Report Completed
                                    </span>

                                    {reportComplete ? (
                                        <CheckCircle2
                                            size={18}
                                            className="text-green-500"
                                        />
                                    ) : (
                                        <Clock3
                                            size={18}
                                            className="text-yellow-500"
                                        />
                                    )}

                                </div>


                                <div className="flex items-center justify-between">

                                    <span className="text-sm text-gray-400">
                                        Lawyer Approval
                                    </span>

                                    {isReportApproved ? (
                                        <CheckCircle2
                                            size={18}
                                            className="text-green-500"
                                        />
                                    ) : (
                                        <Clock3
                                            size={18}
                                            className="text-gray-600"
                                        />
                                    )}

                                </div>


                                <div className="flex items-center justify-between">

                                    <span className="text-sm text-gray-400">
                                        Sent to User
                                    </span>

                                    {isReportSent ? (
                                        <CheckCircle2
                                            size={18}
                                            className="text-red-500"
                                        />
                                    ) : (
                                        <Clock3
                                            size={18}
                                            className="text-gray-600"
                                        />
                                    )}

                                </div>

                            </div>

                        </SectionCard>


                        {/* HISTORY */}

                        <SectionCard
                            icon={CalendarDays}
                            title="Case History"
                        >

                            {history.length === 0 ? (

                                <div className="text-center py-5">

                                    <Clock3
                                        size={28}
                                        className="text-gray-600 mx-auto"
                                    />

                                    <p className="text-gray-500 text-sm mt-3">
                                        No history available.
                                    </p>

                                </div>

                            ) : (

                                <div className="space-y-5">

                                    {history.map(
                                        (
                                            item,
                                            index
                                        ) => (

                                            <div
                                                key={
                                                    item._id ||
                                                    index
                                                }
                                                className="relative pl-5 border-l border-white/10"
                                            >

                                                <div className="absolute -left-[5px] top-1 w-2.5 h-2.5 rounded-full bg-red-500" />

                                                <p className="text-sm text-gray-200 font-medium">

                                                    {item.action ||
                                                        "Case Update"}

                                                </p>

                                                <p className="text-xs text-gray-500 mt-1 leading-5">

                                                    {item.description ||
                                                        "No description"}

                                                </p>

                                                <p className="text-[11px] text-gray-600 mt-2">

                                                    {formatDateTime(
                                                        item.createdAt
                                                    )}

                                                </p>

                                            </div>
                                        )
                                    )}

                                </div>

                            )}

                        </SectionCard>


                        {/* PDF CARD */}

                        {pdfReady && (

                            <div className="bg-red-600/5 border border-red-500/20 rounded-2xl p-5">

                                <div className="flex items-center gap-3">

                                    <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center">

                                        <FileText
                                            size={19}
                                            className="text-red-500"
                                        />

                                    </div>


                                    <div>

                                        <h3 className="text-sm font-semibold text-white">
                                            Legal Case PDF
                                        </h3>

                                        <p className="text-xs text-gray-500 mt-1">
                                            Complete case report is ready
                                        </p>

                                    </div>

                                </div>


                                <button
                                    type="button"
                                    onClick={
                                        handleDownloadPDF
                                    }
                                    className="w-full mt-5 inline-flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 px-4 py-2.5 rounded-xl text-sm font-medium"
                                >

                                    <Download size={16} />

                                    Download Legal PDF

                                </button>

                            </div>

                        )}

                    </div>

                </div>

            </div>

        </div>
    );
};


export default LawyerCaseDetail;