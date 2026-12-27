import { useEffect, useMemo, useState } from "react";

import { useNavigate, useParams } from "react-router-dom";

import {
    Activity,
    AlertTriangle,
    ArrowLeft,
    BadgeCheck,
    Building2,
    Calendar,
    CheckCircle2,
    Clock3,
    Download,
    ExternalLink,
    FileText,
    FolderOpen,
    Gavel,
    Globe,
    ListChecks,
    LockKeyhole,
    Mail,
    MapPin,
    Navigation,
    Phone,
    Scale,
    Send,
    Shield,
    ShieldCheck,
    User,
    Video,
    Volume2,
    X
} from "lucide-react";

import { toast } from "react-hot-toast";

import {
    getComplaintById,
    getComplaintHistory,
    downloadLegalReportPdf
} from "../services/complaintService";


// =====================================================
// MAIN COMPONENT
// =====================================================

function ComplaintDetails() {

    const { id } = useParams();

    const navigate = useNavigate();


    // =================================================
    // STATE
    // =================================================

    const [complaint, setComplaint] = useState(null);

    const [history, setHistory] = useState([]);

    const [loading, setLoading] = useState(true);

    const [historyLoading, setHistoryLoading] =
        useState(true);

    const [downloadingReport, setDownloadingReport] =
        useState(false);

    const [error, setError] = useState("");

    const [selectedImage, setSelectedImage] =
        useState(null);


    // =================================================
    // FETCH DATA
    // =================================================

    useEffect(() => {

        fetchComplaint();

        fetchHistory();

    }, [id]);


    // =================================================
    // FETCH COMPLAINT
    // =================================================

    const fetchComplaint = async () => {

        try {

            setLoading(true);

            setError("");

            const response =
                await getComplaintById(id);

            if (response?.success) {

                setComplaint(
                    response.complaint
                );

            } else {

                setError(
                    "Unable to load complaint details."
                );

            }

        } catch (err) {

            console.error(
                "Complaint details error:",
                err
            );

            const message =
                err?.response?.data?.message ||
                "Failed to load complaint details.";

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

        try {

            setHistoryLoading(true);

            const response =
                await getComplaintHistory(id);

            if (response?.success) {

                setHistory(
                    response.history || []
                );

            }

        } catch (err) {

            console.error(
                "Complaint history error:",
                err
            );

        } finally {

            setHistoryLoading(false);

        }

    };


    // =================================================
    // STATUS COLOR
    // =================================================

    const getStatusColor = (status) => {

        switch (status) {

            case "Pending":
                return "bg-yellow-500/10 text-yellow-400 border-yellow-500/20";

            case "Accepted":
                return "bg-blue-500/10 text-blue-400 border-blue-500/20";

            case "Under Investigation":
                return "bg-orange-500/10 text-orange-400 border-orange-500/20";

            case "Resolved":
                return "bg-green-500/10 text-green-400 border-green-500/20";

            case "Rejected":
                return "bg-red-500/10 text-red-400 border-red-500/20";

            default:
                return "bg-slate-500/10 text-slate-300 border-slate-500/20";
        }

    };


    // =================================================
    // PRIORITY COLOR
    // =================================================

    const getPriorityColor = (priority) => {

        switch (priority) {

            case "Emergency":
                return "bg-red-500/10 text-red-400 border-red-500/20";

            case "High":
                return "bg-orange-500/10 text-orange-400 border-orange-500/20";

            case "Medium":
                return "bg-yellow-500/10 text-yellow-400 border-yellow-500/20";

            case "Low":
                return "bg-green-500/10 text-green-400 border-green-500/20";

            default:
                return "bg-slate-500/10 text-slate-300 border-slate-500/20";
        }

    };


    // =================================================
    // FORMAT DATE
    // =================================================

    const formatDate = (date) => {

        if (!date) {
            return "N/A";
        }

        return new Date(date).toLocaleString(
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
    // FORMAT SHORT DATE
    // =================================================

    const formatShortDate = (date) => {

        if (!date) {
            return "N/A";
        }

        return new Date(date).toLocaleDateString(
            "en-IN",
            {
                day: "2-digit",
                month: "short",
                year: "numeric"
            }
        );

    };


    // =================================================
    // EVIDENCE TYPE
    // =================================================

    const getEvidenceType = (item) => {

        if (!item) {
            return "unknown";
        }

        const type =
            String(
                item.type || ""
            ).toLowerCase();

        const url =
            String(
                item.url || ""
            ).toLowerCase();


        if (
            type.includes("image") ||
            /\.(jpg|jpeg|png|webp|gif)$/i.test(url)
        ) {

            return "image";

        }


        if (
            type.includes("video") ||
            /\.(mp4|mov|webm)$/i.test(url)
        ) {

            return "video";

        }


        if (
            type.includes("audio") ||
            /\.(mp3|wav|ogg|m4a)$/i.test(url)
        ) {

            return "audio";

        }


        if (
            type.includes("pdf") ||
            /\.pdf$/i.test(url)
        ) {

            return "pdf";

        }


        return "document";

    };


    // =================================================
    // GOOGLE MAPS URL
    // =================================================

    const getGoogleMapsUrl = () => {

        if (
            complaint?.location?.latitude == null ||
            complaint?.location?.longitude == null
        ) {

            return null;

        }

        return `https://www.google.com/maps?q=${complaint.location.latitude},${complaint.location.longitude}`;

    };


    // =================================================
    // USER VISIBLE HISTORY
    // =================================================

    const userVisibleHistory = useMemo(() => {

        if (!Array.isArray(history)) {
            return [];
        }

        return history.filter((item) => {

            return (
                item.action !==
                    "INVESTIGATION_NOTE_ADDED" &&
                item.action !==
                    "INVESTIGATION_NOTE"
            );

        });

    }, [history]);


    // =================================================
    // WORKFLOW
    // =================================================

    const workflowSteps = [
        "Pending",
        "Accepted",
        "Under Investigation",
        "Resolved"
    ];


    const getWorkflowIndex = () => {

        if (!complaint) {
            return 0;
        }

        if (complaint.status === "Rejected") {
            return -1;
        }

        const index =
            workflowSteps.indexOf(
                complaint.status
            );

        return index === -1
            ? 0
            : index;

    };


    const workflowIndex =
        getWorkflowIndex();


    // =================================================
    // LOADING
    // =================================================

    if (loading) {

        return (

            <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center">

                <div className="text-center">

                    <div className="w-12 h-12 border-4 border-red-500/30 border-t-red-500 rounded-full animate-spin mx-auto mb-4" />

                    <p className="text-slate-400">
                        Loading complaint details...
                    </p>

                </div>

            </div>

        );

    }


    // =================================================
    // ERROR
    // =================================================

    if (error || !complaint) {

        return (

            <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center px-6">

                <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center">

                    <AlertTriangle className="w-12 h-12 text-red-500 mx-auto mb-4" />

                    <h2 className="text-xl font-bold mb-2">
                        Complaint Not Found
                    </h2>

                    <p className="text-slate-400 mb-6">
                        {error ||
                            "Unable to find this complaint."}
                    </p>

                    <button
                        onClick={() =>
                            navigate("/my-complaints")
                        }
                        className="px-5 py-3 bg-red-600 hover:bg-red-700 rounded-xl font-semibold transition"
                    >
                        Back to Complaints
                    </button>

                </div>

            </div>

        );

    }


    // =================================================
    // COMPLAINT DATA
    // =================================================

    const assignedPolice =
        complaint.assignedPolice;

    const policeProfile =
        complaint.policeProfile;

    const hasAssignedPolice =
        Boolean(assignedPolice);


    const lawyerReport =
        complaint.lawyerReport;


    const hasLegalReport =
        Boolean(
            lawyerReport &&
            (
                lawyerReport.summary ||
                lawyerReport.legalIssues ||
                lawyerReport.nextSteps ||
                lawyerReport.additionalNotes
            )
        );


    const isReportApproved =
        Boolean(
            lawyerReport?.approvedByLawyer
        );


    const isReportSent =
        Boolean(
            lawyerReport?.sentToUser
        );


    // =================================================
    // DOWNLOAD LEGAL REPORT
    // =================================================

    const handleDownloadLegalReport =
        async () => {

            try {

                if (!isReportSent) {

                    toast.error(
                        "Legal report is not available yet."
                    );

                    return;

                }

                setDownloadingReport(true);

                const response =
                    await downloadLegalReportPdf(id);


                const blob =
                    new Blob(
                        [response.data],
                        {
                            type:
                                "application/pdf"
                        }
                    );


                const url =
                    window.URL.createObjectURL(
                        blob
                    );


                const link =
                    document.createElement("a");


                link.href = url;


                link.download =
                    `SecureCircle-Legal-Report-${id.slice(-8)}.pdf`;


                document.body.appendChild(link);

                link.click();

                document.body.removeChild(link);


                window.URL.revokeObjectURL(
                    url
                );


                toast.success(
                    "Legal report downloaded successfully."
                );

            } catch (err) {

                console.error(
                    "Legal report download error:",
                    err
                );


                toast.error(
                    err?.response?.data?.message ||
                    "Failed to download legal report."
                );

            } finally {

                setDownloadingReport(false);

            }

        };


    // =================================================
    // RETURN
    // =================================================

    return (

        <div className="min-h-screen bg-slate-950 text-white">

            {/* ========================================= */}
            {/* HEADER */}
            {/* ========================================= */}

            <div className="border-b border-slate-800 bg-slate-950/90 backdrop-blur-xl sticky top-0 z-30">

                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">

                    <div className="flex items-center justify-between gap-4">

                        <button
                            onClick={() =>
                                navigate(-1)
                            }
                            className="flex items-center gap-2 text-slate-300 hover:text-white transition"
                        >

                            <ArrowLeft className="w-5 h-5" />

                            <span className="hidden sm:inline">
                                Back
                            </span>

                        </button>


                        <div className="flex items-center gap-2">

                            <div className="w-9 h-9 bg-red-600 rounded-xl flex items-center justify-center">

                                <ShieldCheck className="w-5 h-5 text-white" />

                            </div>


                            <div className="font-bold">

                                <span className="text-white">
                                    Secure
                                </span>

                                <span className="text-red-500">
                                    Circle
                                </span>

                            </div>

                        </div>

                    </div>

                </div>

            </div>


            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

                {/* ========================================= */}
                {/* CASE HEADER */}
                {/* ========================================= */}

                <div className="mb-8">

                    <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">

                        <div>

                            <div className="flex flex-wrap items-center gap-3 mb-4">

                                <span className="px-3 py-1.5 rounded-full bg-slate-900 border border-slate-800 text-xs font-mono text-slate-400">

                                    CASE #{complaint._id}

                                </span>


                                <span
                                    className={`px-3 py-1.5 rounded-full border text-xs font-semibold ${getStatusColor(
                                        complaint.status
                                    )}`}
                                >

                                    {complaint.status}

                                </span>


                                <span
                                    className={`px-3 py-1.5 rounded-full border text-xs font-semibold ${getPriorityColor(
                                        complaint.priority
                                    )}`}
                                >

                                    {complaint.priority} Priority

                                </span>

                            </div>


                            <h1 className="text-3xl sm:text-4xl font-bold mb-3">
                                {complaint.title}
                            </h1>


                            <div className="flex flex-wrap items-center gap-4 text-sm text-slate-400">

                                <span className="flex items-center gap-2">

                                    <FileText className="w-4 h-4" />

                                    {complaint.category}

                                </span>


                                <span className="flex items-center gap-2">

                                    <Calendar className="w-4 h-4" />

                                    Submitted{" "}

                                    {formatShortDate(
                                        complaint.createdAt
                                    )}

                                </span>

                            </div>

                        </div>

                    </div>

                </div>


                {/* ========================================= */}
                {/* WORKFLOW */}
                {/* ========================================= */}

                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 mb-8">

                    <div className="flex items-center justify-between mb-6">

                        <div>

                            <h2 className="text-lg font-bold">
                                Case Workflow
                            </h2>

                            <p className="text-sm text-slate-500 mt-1">
                                Track your complaint progress
                            </p>

                        </div>


                        <Activity className="w-5 h-5 text-red-500" />

                    </div>


                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">

                        {workflowSteps.map(
                            (step, index) => {

                                const completed =
                                    workflowIndex >= index;

                                const current =
                                    workflowIndex === index;


                                return (

                                    <div
                                        key={step}
                                        className="relative"
                                    >

                                        <div className="flex items-center gap-3">

                                            <div
                                                className={`w-10 h-10 rounded-full flex items-center justify-center border ${
                                                    completed
                                                        ? "bg-red-600 border-red-500 text-white"
                                                        : "bg-slate-950 border-slate-700 text-slate-500"
                                                }`}
                                            >

                                                {completed ? (

                                                    <CheckCircle2 className="w-5 h-5" />

                                                ) : (

                                                    <Clock3 className="w-5 h-5" />

                                                )}

                                            </div>


                                            <div>

                                                <p
                                                    className={`text-sm font-semibold ${
                                                        current
                                                            ? "text-red-400"
                                                            : completed
                                                            ? "text-white"
                                                            : "text-slate-500"
                                                    }`}
                                                >

                                                    {step}

                                                </p>

                                            </div>

                                        </div>

                                    </div>

                                );

                            }
                        )}

                    </div>

                </div>


                <div className="grid xl:grid-cols-3 gap-6">

                    {/* ========================================= */}
                    {/* MAIN CONTENT */}
                    {/* ========================================= */}

                    <div className="xl:col-span-2 space-y-6">

                        {/* ========================================= */}
                        {/* COMPLAINT INFORMATION */}
                        {/* ========================================= */}

                        <section className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">

                            <div className="px-6 py-5 border-b border-slate-800 flex items-center gap-3">

                                <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center">

                                    <FileText className="w-5 h-5 text-red-500" />

                                </div>


                                <div>

                                    <h2 className="font-bold">
                                        Complaint Information
                                    </h2>

                                    <p className="text-sm text-slate-500">
                                        Details submitted with your complaint
                                    </p>

                                </div>

                            </div>


                            <div className="p-6">

                                <div className="mb-6">

                                    <p className="text-xs uppercase tracking-wider text-slate-500 mb-2">
                                        Description
                                    </p>

                                    <p className="text-slate-300 leading-7 whitespace-pre-wrap">
                                        {complaint.description}
                                    </p>

                                </div>


                                <div className="grid sm:grid-cols-2 gap-5">

                                    <InfoItem
                                        icon={
                                            <FolderOpen className="w-4 h-4" />
                                        }
                                        label="Category"
                                        value={
                                            complaint.category
                                        }
                                    />


                                    <InfoItem
                                        icon={
                                            <AlertTriangle className="w-4 h-4" />
                                        }
                                        label="Priority"
                                        value={
                                            complaint.priority
                                        }
                                    />


                                    <InfoItem
                                        icon={
                                            <Calendar className="w-4 h-4" />
                                        }
                                        label="Submitted"
                                        value={
                                            formatDate(
                                                complaint.createdAt
                                            )
                                        }
                                    />


                                    <InfoItem
                                        icon={
                                            <Clock3 className="w-4 h-4" />
                                        }
                                        label="Last Updated"
                                        value={
                                            formatDate(
                                                complaint.updatedAt
                                            )
                                        }
                                    />

                                </div>

                            </div>

                        </section>


                        {/* ========================================= */}
                        {/* LEGAL REPORT */}
                        {/* ========================================= */}

                        <section
                            className={`rounded-2xl overflow-hidden border ${
                                hasLegalReport
                                    ? "border-red-500/20 bg-[#0b0d10]"
                                    : "border-slate-800 bg-slate-900"
                            }`}
                        >

                            <div className="px-6 py-5 border-b border-slate-800">

                                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">

                                    <div className="flex items-center gap-3">

                                        <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center">

                                            <Scale className="w-5 h-5 text-red-500" />

                                        </div>


                                        <div>

                                            <h2 className="font-bold">
                                                Legal Report
                                            </h2>

                                            <p className="text-sm text-slate-500">
                                                Legal guidance prepared for your case
                                            </p>

                                        </div>

                                    </div>


                                    {hasLegalReport ? (

                                        <div className="flex flex-wrap items-center gap-2">

                                            {isReportApproved && (

                                                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold">

                                                    <BadgeCheck className="w-3.5 h-3.5" />

                                                    Lawyer Approved

                                                </span>

                                            )}


                                            {isReportSent && (

                                                <>

                                                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-semibold">

                                                        <Send className="w-3.5 h-3.5" />

                                                        Sent to You

                                                    </span>


                                                    <button
                                                        type="button"
                                                        onClick={
                                                            handleDownloadLegalReport
                                                        }
                                                        disabled={
                                                            downloadingReport
                                                        }
                                                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 disabled:cursor-not-allowed text-white text-xs font-semibold transition"
                                                    >

                                                        {downloadingReport ? (

                                                            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />

                                                        ) : (

                                                            <Download className="w-4 h-4" />

                                                        )}


                                                        {downloadingReport
                                                            ? "Downloading..."
                                                            : "Download PDF"}

                                                    </button>

                                                </>

                                            )}

                                        </div>

                                    ) : (

                                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-950 border border-slate-800 text-slate-500 text-xs">

                                            <LockKeyhole className="w-3.5 h-3.5" />

                                            Not Available

                                        </span>

                                    )}

                                </div>

                            </div>


                            {/* ===================================== */}
                            {/* NO REPORT */}
                            {/* ===================================== */}

                            {!hasLegalReport ? (

                                <div className="p-8">

                                    <div className="max-w-lg mx-auto text-center">

                                        <div className="w-16 h-16 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-center mx-auto mb-5">

                                            <Gavel className="w-7 h-7 text-slate-600" />

                                        </div>


                                        <h3 className="text-lg font-semibold text-slate-300">
                                            Legal Report Not Available
                                        </h3>


                                        <p className="text-sm text-slate-500 mt-2 leading-6">
                                            A legal report will appear here once the assigned lawyer prepares and sends it to you.
                                        </p>

                                    </div>

                                </div>

                            ) : !isReportSent ? (

                                /* ================================= */
                                /* PENDING DELIVERY */
                                /* ================================= */

                                <div className="p-8">

                                    <div className="max-w-lg mx-auto text-center">

                                        <div className="w-16 h-16 rounded-2xl bg-yellow-500/10 border border-yellow-500/20 flex items-center justify-center mx-auto mb-5">

                                            <LockKeyhole className="w-7 h-7 text-yellow-500" />

                                        </div>


                                        <h3 className="text-lg font-semibold text-slate-300">
                                            Legal Report Pending Delivery
                                        </h3>


                                        <p className="text-sm text-slate-500 mt-2 leading-6">
                                            The legal report has been prepared, but it has not been shared with you yet. The report content will become available once your lawyer sends it.
                                        </p>


                                        {isReportApproved && (

                                            <div className="inline-flex items-center gap-2 mt-5 px-4 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold">

                                                <BadgeCheck className="w-4 h-4" />

                                                Report Approved by Lawyer

                                            </div>

                                        )}

                                    </div>

                                </div>

                            ) : (

                                /* ================================= */
                                /* REPORT AVAILABLE */
                                /* ================================= */

                                <div className="p-6 space-y-5">

                                    {/* REPORT STATUS */}

                                    <div className="rounded-xl bg-slate-950 border border-slate-800 p-4">

                                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">

                                            <div className="flex items-center gap-3">

                                                <div className="w-9 h-9 rounded-lg bg-emerald-500/10 flex items-center justify-center">

                                                    <CheckCircle2 className="w-5 h-5 text-emerald-400" />

                                                </div>


                                                <div>

                                                    <p className="text-sm font-semibold text-slate-200">
                                                        Legal Report Status
                                                    </p>


                                                    <p className="text-xs text-slate-500 mt-1">
                                                        This report has been shared with you.
                                                    </p>

                                                </div>

                                            </div>


                                            <span className="px-3 py-1.5 rounded-full text-xs font-semibold border bg-emerald-500/10 border-emerald-500/20 text-emerald-400">
                                                Available
                                            </span>

                                        </div>

                                    </div>


                                    {/* SUMMARY */}

                                    {lawyerReport.summary && (

                                        <LegalReportBlock
                                            icon={
                                                <FileText className="w-5 h-5 text-red-500" />
                                            }
                                            title="Case Summary"
                                            description="Overview provided by the assigned lawyer"
                                            content={
                                                lawyerReport.summary
                                            }
                                        />

                                    )}


                                    {/* LEGAL ISSUES */}

                                    {lawyerReport.legalIssues && (

                                        <LegalReportBlock
                                            icon={
                                                <Scale className="w-5 h-5 text-red-500" />
                                            }
                                            title="Legal Issues"
                                            description="Legal concerns identified in your case"
                                            content={
                                                lawyerReport.legalIssues
                                            }
                                        />

                                    )}


                                    {/* NEXT STEPS */}

                                    {lawyerReport.nextSteps && (

                                        <LegalReportBlock
                                            icon={
                                                <ListChecks className="w-5 h-5 text-red-500" />
                                            }
                                            title="Recommended Next Steps"
                                            description="Suggested actions provided by the lawyer"
                                            content={
                                                lawyerReport.nextSteps
                                            }
                                        />

                                    )}


                                    {/* ADDITIONAL NOTES */}

                                    {lawyerReport.additionalNotes && (

                                        <LegalReportBlock
                                            icon={
                                                <Gavel className="w-5 h-5 text-red-500" />
                                            }
                                            title="Additional Notes"
                                            description="Additional information from the lawyer"
                                            content={
                                                lawyerReport.additionalNotes
                                            }
                                        />

                                    )}


                                    {/* LAWYER REPORT META */}

                                    <div className="grid sm:grid-cols-2 gap-4">

                                        <LegalMetaCard
                                            label="Lawyer Approval"
                                            value="Approved"
                                            approved={true}
                                        />


                                        <LegalMetaCard
                                            label="Delivery Status"
                                            value="Sent to User"
                                            approved={true}
                                        />

                                    </div>


                                    {/* SENT DATE */}

                                    {lawyerReport.sentAt && (

                                        <div className="flex items-center gap-3 rounded-xl bg-slate-950 border border-slate-800 p-4">

                                            <Calendar className="w-4 h-4 text-slate-500 shrink-0" />


                                            <div>

                                                <p className="text-xs uppercase tracking-wider text-slate-500">
                                                    Report Sent
                                                </p>


                                                <p className="text-sm text-slate-300 mt-1">
                                                    {formatDate(
                                                        lawyerReport.sentAt
                                                    )}
                                                </p>

                                            </div>

                                        </div>

                                    )}


                                    {/* NOTICE */}

                                    <div className="rounded-xl border border-red-500/10 bg-red-500/[0.04] p-4">

                                        <div className="flex items-start gap-3">

                                            <ShieldCheck className="w-5 h-5 text-red-500 mt-0.5 shrink-0" />


                                            <div>

                                                <p className="text-sm font-semibold text-slate-200">
                                                    Legal Guidance Notice
                                                </p>


                                                <p className="text-xs text-slate-500 mt-1 leading-5">
                                                    This report is provided by the assigned lawyer based on the information available in this case. For legal decisions or urgent matters, consult a qualified legal professional.
                                                </p>

                                            </div>

                                        </div>

                                    </div>

                                </div>

                            )}

                        </section>


                        {/* ========================================= */}
                        {/* ASSIGNED POLICE */}
                        {/* ========================================= */}

                        <section className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">

                            <div className="px-6 py-5 border-b border-slate-800 flex items-center justify-between gap-4">

                                <div className="flex items-center gap-3">

                                    <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center">

                                        <Shield className="w-5 h-5 text-red-500" />

                                    </div>


                                    <div>

                                        <h2 className="font-bold">
                                            Assigned Police Officer
                                        </h2>

                                        <p className="text-sm text-slate-500">
                                            Officer handling your case
                                        </p>

                                    </div>

                                </div>


                                {hasAssignedPolice && (

                                    <span
                                        className={`px-3 py-1.5 rounded-full text-xs border ${
                                            policeProfile?.isAvailable === false
                                                ? "bg-red-500/10 text-red-400 border-red-500/20"
                                                : "bg-green-500/10 text-green-400 border-green-500/20"
                                        }`}
                                    >

                                        {policeProfile?.isAvailable === false
                                            ? "Unavailable"
                                            : "Available"}

                                    </span>

                                )}

                            </div>


                            <div className="p-6">

                                {!hasAssignedPolice ? (

                                    <div className="py-8 text-center">

                                        <Shield className="w-12 h-12 text-slate-700 mx-auto mb-4" />

                                        <h3 className="font-semibold text-slate-300">
                                            Police Officer Not Assigned Yet
                                        </h3>

                                        <p className="text-sm text-slate-500 mt-2">
                                            An officer will be assigned to your complaint by the administration.
                                        </p>

                                    </div>

                                ) : (

                                    <div className="space-y-6">

                                        <div className="flex flex-col sm:flex-row gap-5">

                                            <div className="w-16 h-16 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center shrink-0">

                                                <User className="w-8 h-8 text-red-500" />

                                            </div>


                                            <div className="flex-1">

                                                <div className="flex flex-wrap items-center gap-2">

                                                    <h3 className="text-xl font-bold">
                                                        {assignedPolice.name ||
                                                            "Police Officer"}
                                                    </h3>


                                                    <BadgeCheck className="w-5 h-5 text-red-500" />

                                                </div>


                                                <p className="text-sm text-slate-500 mt-1">
                                                    {assignedPolice.role ||
                                                        "Police Officer"}
                                                </p>

                                            </div>

                                        </div>


                                        <div className="grid sm:grid-cols-2 gap-4">

                                            <PoliceInfoCard
                                                icon={
                                                    <Mail className="w-4 h-4" />
                                                }
                                                label="Email"
                                                value={
                                                    assignedPolice.email ||
                                                    "Not available"
                                                }
                                            />


                                            <PoliceInfoCard
                                                icon={
                                                    <Phone className="w-4 h-4" />
                                                }
                                                label="Phone"
                                                value={
                                                    assignedPolice.phone ||
                                                    policeProfile?.phone ||
                                                    "Not available"
                                                }
                                            />


                                            <PoliceInfoCard
                                                icon={
                                                    <Building2 className="w-4 h-4" />
                                                }
                                                label="Police Station"
                                                value={
                                                    policeProfile?.stationName ||
                                                    "Not available"
                                                }
                                            />


                                            <PoliceInfoCard
                                                icon={
                                                    <BadgeCheck className="w-4 h-4" />
                                                }
                                                label="Badge Number"
                                                value={
                                                    policeProfile?.badgeNumber ||
                                                    "Not available"
                                                }
                                            />


                                            <PoliceInfoCard
                                                icon={
                                                    <Globe className="w-4 h-4" />
                                                }
                                                label="City"
                                                value={
                                                    policeProfile?.city ||
                                                    "Not available"
                                                }
                                            />


                                            <PoliceInfoCard
                                                icon={
                                                    <MapPin className="w-4 h-4" />
                                                }
                                                label="Assigned Area"
                                                value={
                                                    policeProfile?.assignedArea ||
                                                    "Not available"
                                                }
                                            />

                                        </div>


                                        <div className="rounded-xl bg-slate-950 border border-slate-800 p-4">

                                            <div className="flex items-start gap-3">

                                                <MapPin className="w-5 h-5 text-red-500 mt-0.5 shrink-0" />

                                                <div>

                                                    <p className="text-xs uppercase tracking-wider text-slate-500 mb-1">
                                                        Station Address
                                                    </p>


                                                    <p className="text-sm text-slate-300 leading-6">
                                                        {policeProfile?.address ||
                                                            "Address not available"}
                                                    </p>

                                                </div>

                                            </div>

                                        </div>


                                        <div className="grid sm:grid-cols-2 gap-4">

                                            <PoliceInfoCard
                                                icon={
                                                    <Calendar className="w-4 h-4" />
                                                }
                                                label="Profile Created"
                                                value={
                                                    policeProfile?.createdAt
                                                        ? formatShortDate(
                                                            policeProfile.createdAt
                                                        )
                                                        : "Not available"
                                                }
                                            />


                                            <PoliceInfoCard
                                                icon={
                                                    <Clock3 className="w-4 h-4" />
                                                }
                                                label="Profile Updated"
                                                value={
                                                    policeProfile?.updatedAt
                                                        ? formatShortDate(
                                                            policeProfile.updatedAt
                                                        )
                                                        : "Not available"
                                                }
                                            />

                                        </div>

                                    </div>

                                )}

                            </div>

                        </section>


                        {/* ========================================= */}
                        {/* EVIDENCE */}
                        {/* ========================================= */}

                        <section className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">

                            <div className="px-6 py-5 border-b border-slate-800 flex items-center justify-between">

                                <div className="flex items-center gap-3">

                                    <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center">

                                        <FolderOpen className="w-5 h-5 text-red-500" />

                                    </div>


                                    <div>

                                        <h2 className="font-bold">
                                            Evidence Repository
                                        </h2>

                                        <p className="text-sm text-slate-500">
                                            Evidence submitted with this case
                                        </p>

                                    </div>

                                </div>


                                <span className="px-3 py-1.5 rounded-full bg-slate-950 border border-slate-800 text-xs text-slate-400">
                                    {complaint.evidence?.length || 0} Files
                                </span>

                            </div>


                            <div className="p-6">

                                {!complaint.evidence ||
                                complaint.evidence.length === 0 ? (

                                    <div className="py-8 text-center">

                                        <FolderOpen className="w-12 h-12 text-slate-700 mx-auto mb-4" />

                                        <p className="text-slate-500">
                                            No evidence submitted.
                                        </p>

                                    </div>

                                ) : (

                                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">

                                        {complaint.evidence.map(
                                            (item, index) => {

                                                const type =
                                                    getEvidenceType(
                                                        item
                                                    );

                                                return (

                                                    <EvidenceCard
                                                        key={`${item.url}-${index}`}
                                                        item={item}
                                                        type={type}
                                                        index={index}
                                                        onPreview={() =>
                                                            setSelectedImage(
                                                                item.url
                                                            )
                                                        }
                                                    />

                                                );

                                            }
                                        )}

                                    </div>

                                )}

                            </div>

                        </section>


                        {/* ========================================= */}
                        {/* LOCATION */}
                        {/* ========================================= */}

                        <section className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">

                            <div className="px-6 py-5 border-b border-slate-800 flex items-center gap-3">

                                <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center">

                                    <MapPin className="w-5 h-5 text-red-500" />

                                </div>


                                <div>

                                    <h2 className="font-bold">
                                        Incident Location
                                    </h2>

                                    <p className="text-sm text-slate-500">
                                        Location associated with the complaint
                                    </p>

                                </div>

                            </div>


                            <div className="p-6">

                                {complaint.location ? (

                                    <div className="space-y-5">

                                        <div className="rounded-xl bg-slate-950 border border-slate-800 p-5">

                                            <div className="flex items-start gap-3">

                                                <MapPin className="w-5 h-5 text-red-500 mt-1" />

                                                <div>

                                                    <p className="text-xs uppercase tracking-wider text-slate-500 mb-1">
                                                        Address
                                                    </p>


                                                    <p className="text-slate-300">
                                                        {complaint.location.address ||
                                                            "Address not available"}
                                                    </p>

                                                </div>

                                            </div>

                                        </div>


                                        {complaint.location.latitude != null &&
                                        complaint.location.longitude != null && (

                                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">

                                                <div className="text-sm text-slate-500">

                                                    <span>
                                                        Latitude:{" "}

                                                        <span className="text-slate-300">
                                                            {
                                                                complaint.location.latitude
                                                            }
                                                        </span>

                                                    </span>


                                                    <span className="mx-2">
                                                        •
                                                    </span>


                                                    <span>
                                                        Longitude:{" "}

                                                        <span className="text-slate-300">
                                                            {
                                                                complaint.location.longitude
                                                            }
                                                        </span>

                                                    </span>

                                                </div>


                                                {getGoogleMapsUrl() && (

                                                    <a
                                                        href={getGoogleMapsUrl()}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-red-600 hover:bg-red-700 rounded-xl text-sm font-semibold transition"
                                                    >

                                                        <Navigation className="w-4 h-4" />

                                                        Open in Maps

                                                    </a>

                                                )}

                                            </div>

                                        )}

                                    </div>

                                ) : (

                                    <div className="py-8 text-center text-slate-500">
                                        Location information is not available.
                                    </div>

                                )}

                            </div>

                        </section>

                    </div>


                    {/* ========================================= */}
                    {/* RIGHT SIDEBAR */}
                    {/* ========================================= */}

                    <div className="space-y-6">

                        {/* CASE SUMMARY */}

                        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6">

                            <div className="flex items-center gap-3 mb-5">

                                <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center">

                                    <ShieldCheck className="w-5 h-5 text-red-500" />

                                </div>


                                <div>

                                    <h2 className="font-bold">
                                        Case Summary
                                    </h2>

                                    <p className="text-sm text-slate-500">
                                        Current case status
                                    </p>

                                </div>

                            </div>


                            <div className="space-y-4">

                                <SummaryRow
                                    label="Status"
                                    value={complaint.status}
                                    valueClass={getStatusColor(
                                        complaint.status
                                    )}
                                />


                                <SummaryRow
                                    label="Priority"
                                    value={complaint.priority}
                                    valueClass={getPriorityColor(
                                        complaint.priority
                                    )}
                                />


                                <SummaryRow
                                    label="Category"
                                    value={complaint.category}
                                />


                                <SummaryRow
                                    label="Evidence"
                                    value={`${complaint.evidence?.length || 0} files`}
                                />


                                <SummaryRow
                                    label="Police Assigned"
                                    value={
                                        hasAssignedPolice
                                            ? "Yes"
                                            : "Pending"
                                    }
                                />


                                <SummaryRow
                                    label="Legal Report"
                                    value={
                                        isReportSent
                                            ? "Available"
                                            : "Pending"
                                    }
                                />

                            </div>

                        </section>


                        {/* LEGAL SUPPORT */}

                        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6">

                            <div className="flex items-center gap-3 mb-5">

                                <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center">

                                    <Scale className="w-5 h-5 text-red-500" />

                                </div>


                                <div>

                                    <h2 className="font-bold">
                                        Legal Support
                                    </h2>

                                    <p className="text-sm text-slate-500">
                                        Lawyer report status
                                    </p>

                                </div>

                            </div>


                            {isReportSent ? (

                                <div className="space-y-4">

                                    <div className="flex items-center gap-3 p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/15">

                                        <CheckCircle2 className="w-5 h-5 text-emerald-400" />

                                        <div>

                                            <p className="text-sm font-semibold text-emerald-400">
                                                Legal report available
                                            </p>


                                            <p className="text-xs text-slate-500 mt-1">
                                                Your assigned lawyer has shared the report with you.
                                            </p>

                                        </div>

                                    </div>


                                    {lawyerReport?.sentAt && (

                                        <p className="text-xs text-slate-500">

                                            Sent on{" "}

                                            <span className="text-slate-300">
                                                {formatDate(
                                                    lawyerReport.sentAt
                                                )}
                                            </span>

                                        </p>

                                    )}

                                </div>

                            ) : (

                                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800">

                                    <div className="flex items-start gap-3">

                                        <Clock3 className="w-5 h-5 text-yellow-500 mt-0.5" />

                                        <div>

                                            <p className="text-sm font-semibold text-slate-300">
                                                Report pending
                                            </p>


                                            <p className="text-xs text-slate-500 mt-1 leading-5">
                                                The legal report will appear here after it is approved and sent by your lawyer.
                                            </p>

                                        </div>

                                    </div>

                                </div>

                            )}

                        </section>


                        {/* COMPLAINANT */}

                        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6">

                            <div className="flex items-center gap-3 mb-5">

                                <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center">

                                    <User className="w-5 h-5 text-slate-300" />

                                </div>


                                <div>

                                    <h2 className="font-bold">
                                        Complainant
                                    </h2>

                                    <p className="text-sm text-slate-500">
                                        Registered account
                                    </p>

                                </div>

                            </div>


                            {complaint.user ? (

                                <div className="space-y-4">

                                    <InfoItem
                                        icon={
                                            <User className="w-4 h-4" />
                                        }
                                        label="Name"
                                        value={
                                            complaint.user.name ||
                                            "Not available"
                                        }
                                    />


                                    <InfoItem
                                        icon={
                                            <Mail className="w-4 h-4" />
                                        }
                                        label="Email"
                                        value={
                                            complaint.user.email ||
                                            "Not available"
                                        }
                                    />


                                    <InfoItem
                                        icon={
                                            <Phone className="w-4 h-4" />
                                        }
                                        label="Phone"
                                        value={
                                            complaint.user.phone ||
                                            "Not available"
                                        }
                                    />

                                </div>

                            ) : (

                                <p className="text-sm text-slate-500">
                                    Complainant information unavailable.
                                </p>

                            )}

                        </section>


                        {/* ACTIVITY */}

                        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6">

                            <div className="flex items-center gap-3 mb-6">

                                <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center">

                                    <Activity className="w-5 h-5 text-red-500" />

                                </div>


                                <div>

                                    <h2 className="font-bold">
                                        Case Activity
                                    </h2>

                                    <p className="text-sm text-slate-500">
                                        Visible case updates
                                    </p>

                                </div>

                            </div>


                            {historyLoading ? (

                                <div className="flex justify-center py-6">

                                    <div className="w-7 h-7 border-2 border-red-500/30 border-t-red-500 rounded-full animate-spin" />

                                </div>

                            ) : userVisibleHistory.length === 0 ? (

                                <div className="text-center py-6">

                                    <Clock3 className="w-8 h-8 text-slate-700 mx-auto mb-3" />

                                    <p className="text-sm text-slate-500">
                                        No activity available yet.
                                    </p>

                                </div>

                            ) : (

                                <div className="space-y-5">

                                    {userVisibleHistory.map(
                                        (item, index) => (

                                            <div
                                                key={
                                                    item._id ||
                                                    index
                                                }
                                                className="relative pl-7"
                                            >

                                                {index !==
                                                    userVisibleHistory.length -
                                                        1 && (

                                                    <div className="absolute left-[7px] top-5 bottom-[-20px] w-px bg-slate-800" />

                                                )}


                                                <div className="absolute left-0 top-1.5 w-3.5 h-3.5 rounded-full bg-red-500 border-4 border-slate-900" />


                                                <div>

                                                    <p className="text-sm font-semibold text-slate-200">

                                                        {formatHistoryAction(
                                                            item.action
                                                        )}

                                                    </p>


                                                    {item.description && (

                                                        <p className="text-xs text-slate-500 mt-1 leading-5">
                                                            {item.description}
                                                        </p>

                                                    )}


                                                    <p className="text-xs text-slate-600 mt-2">

                                                        {formatDate(
                                                            item.createdAt ||
                                                                item.date
                                                        )}

                                                    </p>

                                                </div>

                                            </div>

                                        )
                                    )}

                                </div>

                            )}

                        </section>

                    </div>

                </div>

            </main>


            {/* ========================================= */}
            {/* IMAGE PREVIEW MODAL */}
            {/* ========================================= */}

            {selectedImage && (

                <div
                    className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
                    onClick={() =>
                        setSelectedImage(null)
                    }
                >

                    <div
                        className="relative max-w-5xl max-h-[90vh]"
                        onClick={(e) =>
                            e.stopPropagation()
                        }
                    >

                        <button
                            onClick={() =>
                                setSelectedImage(null)
                            }
                            className="absolute -top-12 right-0 w-10 h-10 rounded-full bg-slate-900 border border-slate-700 flex items-center justify-center hover:bg-slate-800 transition"
                        >

                            <X className="w-5 h-5" />

                        </button>


                        <img
                            src={selectedImage}
                            alt="Evidence preview"
                            className="max-w-full max-h-[85vh] object-contain rounded-xl border border-slate-700"
                        />

                    </div>

                </div>

            )}

        </div>

    );

}


// =====================================================
// INFO ITEM
// =====================================================

function InfoItem({
    icon,
    label,
    value
}) {

    return (

        <div className="flex items-start gap-3">

            <div className="w-9 h-9 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-center text-slate-400 shrink-0">

                {icon}

            </div>


            <div className="min-w-0">

                <p className="text-xs uppercase tracking-wider text-slate-500 mb-1">
                    {label}
                </p>


                <p className="text-sm text-slate-300 break-words">
                    {value}
                </p>

            </div>

        </div>

    );

}


// =====================================================
// POLICE INFO CARD
// =====================================================

function PoliceInfoCard({
    icon,
    label,
    value
}) {

    return (

        <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">

            <div className="flex items-start gap-3">

                <div className="w-9 h-9 rounded-lg bg-red-500/10 flex items-center justify-center text-red-500 shrink-0">

                    {icon}

                </div>


                <div className="min-w-0">

                    <p className="text-xs uppercase tracking-wider text-slate-500 mb-1">
                        {label}
                    </p>


                    <p className="text-sm text-slate-300 break-words">
                        {value}
                    </p>

                </div>

            </div>

        </div>

    );

}


// =====================================================
// SUMMARY ROW
// =====================================================

function SummaryRow({
    label,
    value,
    valueClass = "text-slate-300"
}) {

    return (

        <div className="flex items-center justify-between gap-4">

            <span className="text-sm text-slate-500">
                {label}
            </span>


            <span
                className={`text-sm font-medium px-2 py-1 rounded-lg ${valueClass}`}
            >
                {value}
            </span>

        </div>

    );

}


// =====================================================
// LEGAL REPORT BLOCK
// =====================================================

function LegalReportBlock({
    icon,
    title,
    description,
    content
}) {

    return (

        <div className="rounded-xl bg-slate-950 border border-slate-800 overflow-hidden">

            <div className="px-5 py-4 border-b border-slate-800 flex items-center gap-3">

                <div className="w-9 h-9 rounded-lg bg-red-500/10 flex items-center justify-center">

                    {icon}

                </div>


                <div>

                    <h3 className="text-sm font-semibold text-slate-200">
                        {title}
                    </h3>


                    <p className="text-xs text-slate-600 mt-0.5">
                        {description}
                    </p>

                </div>

            </div>


            <div className="p-5">

                <p className="text-sm text-slate-300 leading-7 whitespace-pre-wrap">
                    {content}
                </p>

            </div>

        </div>

    );

}


// =====================================================
// LEGAL META CARD
// =====================================================

function LegalMetaCard({
    label,
    value,
    approved
}) {

    return (

        <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">

            <div className="flex items-center justify-between gap-3">

                <div>

                    <p className="text-xs uppercase tracking-wider text-slate-500">
                        {label}
                    </p>


                    <p className="text-sm font-semibold text-slate-300 mt-1">
                        {value}
                    </p>

                </div>


                {approved ? (

                    <CheckCircle2 className="w-5 h-5 text-emerald-400" />

                ) : (

                    <Clock3 className="w-5 h-5 text-yellow-500" />

                )}

            </div>

        </div>

    );

}


// =====================================================
// EVIDENCE CARD
// =====================================================

function EvidenceCard({
    item,
    type,
    index,
    onPreview
}) {

    if (type === "image") {

        return (

            <div className="bg-slate-950 border border-slate-800 rounded-xl overflow-hidden group">

                <div className="h-44 bg-slate-900">

                    <img
                        src={item.url}
                        alt={`Evidence ${index + 1}`}
                        className="w-full h-full object-cover cursor-pointer group-hover:scale-105 transition duration-300"
                        onClick={onPreview}
                    />

                </div>


                <div className="p-4">

                    <div className="flex items-center justify-between gap-3">

                        <div className="flex items-center gap-2 min-w-0">

                            <FileText className="w-4 h-4 text-red-500 shrink-0" />

                            <span className="text-sm text-slate-300 truncate">
                                Evidence {index + 1}
                            </span>

                        </div>


                        <a
                            href={item.url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-slate-500 hover:text-white transition"
                        >

                            <ExternalLink className="w-4 h-4" />

                        </a>

                    </div>

                </div>

            </div>

        );

    }


    if (type === "video") {

        return (

            <div className="bg-slate-950 border border-slate-800 rounded-xl overflow-hidden">

                <div className="h-44 bg-black">

                    <video
                        src={item.url}
                        controls
                        className="w-full h-full object-contain"
                    />

                </div>


                <EvidenceFooter
                    index={index}
                    url={item.url}
                    icon={
                        <Video className="w-4 h-4 text-red-500" />
                    }
                    label="Video Evidence"
                />

            </div>

        );

    }


    if (type === "audio") {

        return (

            <div className="bg-slate-950 border border-slate-800 rounded-xl p-5">

                <div className="w-12 h-12 rounded-xl bg-red-500/10 flex items-center justify-center mb-4">

                    <Volume2 className="w-6 h-6 text-red-500" />

                </div>


                <p className="text-sm font-semibold mb-3">
                    Audio Evidence
                </p>


                <audio
                    src={item.url}
                    controls
                    className="w-full"
                />


                <a
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-4 inline-flex items-center gap-2 text-xs text-red-400 hover:text-red-300"
                >

                    <ExternalLink className="w-3 h-3" />

                    Open Evidence

                </a>

            </div>

        );

    }


    return (

        <div className="bg-slate-950 border border-slate-800 rounded-xl p-5">

            <div className="w-12 h-12 rounded-xl bg-red-500/10 flex items-center justify-center mb-4">

                <FileText className="w-6 h-6 text-red-500" />

            </div>


            <p className="text-sm font-semibold mb-2">

                {type === "pdf"
                    ? "PDF Document"
                    : "Document"}

            </p>


            <p className="text-xs text-slate-500 mb-4">
                Evidence {index + 1}
            </p>


            <a
                href={item.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-3 py-2 bg-red-600 hover:bg-red-700 rounded-lg text-xs font-semibold transition"
            >

                <ExternalLink className="w-3 h-3" />

                Open Evidence

            </a>

        </div>

    );

}


// =====================================================
// EVIDENCE FOOTER
// =====================================================

function EvidenceFooter({
    index,
    url,
    icon,
    label
}) {

    return (

        <div className="p-4">

            <div className="flex items-center justify-between gap-3">

                <div className="flex items-center gap-2">

                    {icon}

                    <span className="text-sm text-slate-300">
                        {label} {index + 1}
                    </span>

                </div>


                <a
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-slate-500 hover:text-white transition"
                >

                    <ExternalLink className="w-4 h-4" />

                </a>

            </div>

        </div>

    );

}


// =====================================================
// HISTORY ACTION FORMATTER
// =====================================================

function formatHistoryAction(action) {

    if (!action) {
        return "Case Updated";
    }


    const map = {

        COMPLAINT_CREATED:
            "Complaint Submitted",

        STATUS_UPDATED:
            "Case Status Updated",

        POLICE_ASSIGNED:
            "Police Officer Assigned",

        COMPLAINT_ACCEPTED:
            "Complaint Accepted",

        INVESTIGATION_STARTED:
            "Investigation Started",

        COMPLAINT_RESOLVED:
            "Complaint Resolved",

        COMPLAINT_REJECTED:
            "Complaint Rejected",

        LAWYER_ASSIGNED:
            "Lawyer Assigned",

        LAWYER_REPORT_APPROVED:
            "Legal Report Approved",

        LAWYER_REPORT_SENT_TO_USER:
            "Legal Report Sent to User"

    };


    if (map[action]) {
        return map[action];
    }


    return action
        .replaceAll("_", " ")
        .toLowerCase()
        .replace(
            /\b\w/g,
            (char) =>
                char.toUpperCase()
        );

}


export default ComplaintDetails;