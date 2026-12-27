
import React, {
    useCallback,
    useEffect,
    useMemo,
    useState
} from "react";

import {
    X,
    XCircle,
    Shield,
    User,
    Mail,
    Phone,
    MapPin,
    CalendarDays,
    FileText,
    CheckCircle2,
    Clock3,
    Search,
    Navigation,
    ExternalLink,
    Paperclip,
    Send,
    AlertTriangle,
    ChevronRight,
    Circle,
    Loader2,
    Lock,
    Activity,
    ClipboardList
} from "lucide-react";

import { toast } from "react-hot-toast";

import {
    getComplaintHistory,
    addInvestigationNote,
    updateComplaintStatus,
    acceptPoliceComplaint

} from "../../services/complaintService";

const PoliceCaseDetails = ({ complaint, onClose }) => {
    const [history, setHistory] = useState([]);
    const [note, setNote] = useState("");

    const [loadingHistory, setLoadingHistory] = useState(true);
    const [addingNote, setAddingNote] = useState(false);
    const [updatingStatus, setUpdatingStatus] = useState(false);

    const [currentStatus, setCurrentStatus] = useState(
        complaint?.status || "Pending"
    );

    const isPending = currentStatus === "Pending";
    const isAccepted = currentStatus === "Accepted";
    const isInvestigating = currentStatus === "Under Investigation";
    const isResolved = currentStatus === "Resolved";
    const isRejected = currentStatus === "Rejected";

    const isTerminal = isResolved || isRejected;

    // --------------------------------------------------
    // FETCH CASE HISTORY
    // --------------------------------------------------

    const fetchHistory = useCallback(async () => {
        if (!complaint?._id) {
            setHistory([]);
            setLoadingHistory(false);
            return;
        }

        try {
            setLoadingHistory(true);

            const response = await getComplaintHistory(complaint._id);

            if (response?.success) {
                setHistory(response.history || []);
            } else {
                setHistory([]);
            }
        } catch (error) {
            console.error("History error:", error);
            setHistory([]);
            toast.error("Unable to load case history");
        } finally {
            setLoadingHistory(false);
        }
    }, [complaint?._id]);

    useEffect(() => {
        setCurrentStatus(complaint?.status || "Pending");
        setNote("");
        setHistory([]);

        fetchHistory();
    }, [complaint?._id, complaint?.status, fetchHistory]);

    // --------------------------------------------------
    // INVESTIGATION NOTES
    // --------------------------------------------------

    const investigationNotes = useMemo(() => {
        return history.filter(
            (item) =>
                item.action === "INVESTIGATION_NOTE_ADDED" ||
                item.action === "INVESTIGATION_NOTE"
        );
    }, [history]);

    const hasInvestigationNote = investigationNotes.length > 0;

    const evidenceList = Array.isArray(complaint?.evidence)
        ? complaint.evidence
        : [];

    // --------------------------------------------------
    // DATE FORMAT
    // --------------------------------------------------

    const formatDate = (date) => {
        if (!date) return "N/A";

        try {
            return new Date(date).toLocaleString("en-IN", {
                dateStyle: "medium",
                timeStyle: "short"
            });
        } catch {
            return "N/A";
        }
    };

    // --------------------------------------------------
    // PRIORITY CONFIGURATION
    // --------------------------------------------------

    const getPriorityConfig = (priority) => {
        switch (priority) {
            case "Emergency":
                return {
                    label: "EMERGENCY",
                    className:
                        "border-red-500/30 bg-red-500/10 text-red-400",
                    dot: "bg-red-500"
                };

            case "High":
                return {
                    label: "HIGH PRIORITY",
                    className:
                        "border-orange-500/30 bg-orange-500/10 text-orange-400",
                    dot: "bg-orange-500"
                };

            case "Medium":
                return {
                    label: "MEDIUM",
                    className:
                        "border-yellow-500/30 bg-yellow-500/10 text-yellow-400",
                    dot: "bg-yellow-500"
                };

            default:
                return {
                    label: "LOW",
                    className:
                        "border-white/10 bg-white/5 text-gray-400",
                    dot: "bg-gray-500"
                };
        }
    };

    // --------------------------------------------------
    // STATUS CONFIGURATION
    // --------------------------------------------------

    const getStatusConfig = (status) => {
        switch (status) {
            case "Pending":
                return {
                    label: "Pending",
                    className:
                        "border-yellow-500/20 bg-yellow-500/10 text-yellow-400"
                };

            case "Accepted":
                return {
                    label: "Accepted",
                    className:
                        "border-blue-500/20 bg-blue-500/10 text-blue-400"
                };

            case "Under Investigation":
                return {
                    label: "Under Investigation",
                    className:
                        "border-red-500/20 bg-red-500/10 text-red-400"
                };

            case "Resolved":
                return {
                    label: "Resolved",
                    className:
                        "border-emerald-500/20 bg-emerald-500/10 text-emerald-400"
                };

            case "Rejected":
                return {
                    label: "Rejected",
                    className:
                        "border-red-500/20 bg-red-500/10 text-red-400"
                };

            default:
                return {
                    label: status || "Unknown",
                    className:
                        "border-white/10 bg-white/5 text-gray-400"
                };
        }
    };

    const priority = getPriorityConfig(complaint?.priority);
    const status = getStatusConfig(currentStatus);

    // --------------------------------------------------
    // UPDATE COMPLAINT STATUS
    // --------------------------------------------------

    const handleStatusChange = async (newStatus) => {
        if (!complaint?._id || updatingStatus || isTerminal) {
            return;
        }

        try {
            setUpdatingStatus(true);

            const response = await updateComplaintStatus(
                complaint._id,
                newStatus
            );

            if (!response?.success) {
                toast.error(
                    response?.message || "Failed to update case status"
                );
                return;
            }

            setCurrentStatus(newStatus);

            const successMessages = {
                Accepted: "Case accepted successfully",
                "Under Investigation": "Investigation started",
                Resolved: "Case resolved successfully",
                Rejected: "Case rejected successfully"
            };

            toast.success(
                successMessages[newStatus] || "Case status updated"
            );

            await fetchHistory();
        } catch (error) {
            console.error("Status update error:", error);

            toast.error(
                error?.response?.data?.message ||
                    "Failed to update case status"
            );
        } finally {
            setUpdatingStatus(false);
        }
    };

    // --------------------------------------------------
    // ACCEPT CASE
    // --------------------------------------------------

    // --------------------------------------------------
// ACCEPT CASE
// --------------------------------------------------

const handleAcceptCase = async () => {
    if (!complaint?._id || !isPending || updatingStatus) {
        return;
    }

    try {
        setUpdatingStatus(true);

        const response = await acceptPoliceComplaint(complaint._id);

        if (!response?.success) {
            toast.error(
                response?.message || "Failed to accept case"
            );
            return;
        }

        setCurrentStatus("Accepted");

        toast.success("Case accepted successfully");

        await fetchHistory();
    } catch (error) {
        console.error("Accept case error:", error);

        toast.error(
            error?.response?.data?.message ||
                "Failed to accept case"
        );
    } finally {
        setUpdatingStatus(false);
    }
};

    // --------------------------------------------------
    // START INVESTIGATION
    // --------------------------------------------------

    const handleStartInvestigation = async () => {
        if (!isAccepted || updatingStatus) return;

        await handleStatusChange("Under Investigation");
    };

    // --------------------------------------------------
    // REJECT CASE
    // --------------------------------------------------

    const handleRejectCase = async () => {
        if (isTerminal || updatingStatus) return;

        const confirmed = window.confirm(
            "Are you sure you want to reject this complaint? This action cannot be undone."
        );

        if (!confirmed) return;

        await handleStatusChange("Rejected");
    };

    // --------------------------------------------------
    // ADD INVESTIGATION NOTE
    // --------------------------------------------------

    const handleAddNote = async () => {
        const cleanNote = note.trim();

        if (!cleanNote) {
            toast.error("Please enter an investigation note");
            return;
        }

        if (!isInvestigating || isTerminal) {
            toast.error(
                "Start the investigation before adding notes"
            );
            return;
        }

        try {
            setAddingNote(true);

            const response = await addInvestigationNote(
                complaint._id,
                cleanNote
            );

            if (!response?.success) {
                toast.error(
                    response?.message ||
                        "Failed to add investigation note"
                );
                return;
            }

            setNote("");

            toast.success("Investigation note secured");

            await fetchHistory();
        } catch (error) {
            console.error("Add note error:", error);

            toast.error(
                error?.response?.data?.message ||
                    "Failed to add investigation note"
            );
        } finally {
            setAddingNote(false);
        }
    };

    // --------------------------------------------------
    // RESOLVE CASE
    // --------------------------------------------------

    const handleResolveCase = async () => {
        if (!isInvestigating || updatingStatus) {
            toast.error(
                "Case must be under investigation before resolving"
            );
            return;
        }

        if (!hasInvestigationNote) {
            toast.error(
                "Add and save an investigation note before resolving"
            );
            return;
        }

        await handleStatusChange("Resolved");
    };

    // --------------------------------------------------
    // OPEN GOOGLE MAPS
    // --------------------------------------------------

    const openMap = () => {
        const latitude = complaint?.location?.latitude;
        const longitude = complaint?.location?.longitude;

        if (
            latitude === undefined ||
            latitude === null ||
            longitude === undefined ||
            longitude === null
        ) {
            toast.error("Location coordinates are unavailable");
            return;
        }

        const url = `https://www.google.com/maps?q=${latitude},${longitude}`;

        window.open(url, "_blank", "noopener,noreferrer");
    };

    // --------------------------------------------------
    // HISTORY TITLE
    // --------------------------------------------------

    const getHistoryTitle = (action) => {
        const titles = {
            COMPLAINT_CREATED: "Complaint Registered",
            POLICE_ASSIGNED: "Police Officer Assigned",
            COMPLAINT_ACCEPTED: "Case Accepted",
            STATUS_UPDATED: "Case Status Updated",
            INVESTIGATION_NOTE_ADDED: "Investigation Note Added",
            INVESTIGATION_NOTE: "Investigation Note Added",
            COMPLAINT_STATUS: "Complaint Status Updated"
        };

        return (
            titles[action] ||
            action
                ?.replaceAll("_", " ")
                ?.toLowerCase()
                ?.replace(/^\w/, (char) => char.toUpperCase()) ||
            "Case Activity"
        );
    };

    // --------------------------------------------------
    // HISTORY ICON
    // --------------------------------------------------

    const getHistoryIcon = (action) => {
        if (
            action === "INVESTIGATION_NOTE_ADDED" ||
            action === "INVESTIGATION_NOTE"
        ) {
            return <FileText size={15} />;
        }

        if (
            action === "STATUS_UPDATED" ||
            action === "COMPLAINT_STATUS"
        ) {
            return <Activity size={15} />;
        }

        if (action === "POLICE_ASSIGNED") {
            return <Shield size={15} />;
        }

        if (action === "COMPLAINT_ACCEPTED") {
            return <CheckCircle2 size={15} />;
        }

        return <Circle size={10} />;
    };

    // --------------------------------------------------
    // WORKFLOW
    // --------------------------------------------------

    const workflowSteps = [
        {
            key: "Pending",
            label: "Received"
        },
        {
            key: "Accepted",
            label: "Accepted"
        },
        {
            key: "Under Investigation",
            label: "Investigation"
        },
        {
            key: "Resolved",
            label: "Resolved"
        }
    ];

    const getStepState = (stepKey) => {
        const order = {
            Pending: 0,
            Accepted: 1,
            "Under Investigation": 2,
            Resolved: 3
        };

        if (isRejected) return "inactive";

        const currentOrder = order[currentStatus] ?? 0;
        const stepOrder = order[stepKey];

        if (stepOrder < currentOrder) return "completed";
        if (stepOrder === currentOrder) return "active";

        return "inactive";
    };

    if (!complaint) return null;

    return (
        <div className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-md">
            <div className="flex h-full w-full items-center justify-center p-0 sm:p-4">
                <div className="relative flex h-full w-full max-w-[1400px] flex-col overflow-hidden border border-white/10 bg-[#08090b] text-white shadow-[0_0_100px_rgba(0,0,0,0.7)] sm:h-[96vh] sm:rounded-2xl">

                    {/* HEADER */}

                    <header className="relative shrink-0 border-b border-white/[0.08] bg-[#0b0c0f]">
                        <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_0%,rgba(220,38,38,0.12),transparent_30%)]" />

                        <div className="relative flex items-center justify-between gap-3 px-5 py-4 lg:px-7">
                            <div className="flex min-w-0 items-center gap-4">
                                <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-red-500/20 bg-red-500/[0.08]">
                                    <Shield
                                        size={24}
                                        className="text-red-500"
                                    />
                                    <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 border-[#0b0c0f] bg-red-500" />
                                </div>

                                <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-red-500">
                                            SecureCircle
                                        </span>
                                        <span className="text-gray-700">/</span>
                                        <span className="text-[11px] uppercase tracking-[0.15em] text-gray-500">
                                            Investigation Console
                                        </span>
                                    </div>

                                    <h2 className="mt-1 truncate text-lg font-semibold tracking-tight text-white lg:text-xl">
                                        {complaint.title || "Untitled Case"}
                                    </h2>

                                    <p className="mt-1 truncate font-mono text-[10px] text-gray-600">
                                        CASE/{complaint._id}
                                    </p>
                                </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                                <div
                                    className={`hidden items-center gap-2 rounded-lg border px-3 py-2 text-[11px] font-semibold uppercase tracking-wider sm:flex ${priority.className}`}
                                >
                                    <span
                                        className={`h-1.5 w-1.5 rounded-full ${priority.dot}`}
                                    />
                                    {priority.label}
                                </div>

                                <div
                                    className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium ${status.className}`}
                                >
                                    <span className="hidden sm:inline">
                                        STATUS
                                    </span>
                                    <span>{status.label}</span>
                                </div>

                                <button
                                    type="button"
                                    onClick={onClose}
                                    aria-label="Close case details"
                                    className="rounded-lg border border-white/[0.08] bg-white/[0.03] p-2 text-gray-400 transition hover:border-white/20 hover:bg-white/[0.07] hover:text-white"
                                >
                                    <X size={19} />
                                </button>
                            </div>
                        </div>

                        {/* WORKFLOW */}

                        <div className="relative border-t border-white/[0.05] px-5 py-4 lg:px-7">
                            <div className="flex items-center justify-between gap-2">
                                {workflowSteps.map((step, index) => {
                                    const state = getStepState(step.key);

                                    return (
                                        <React.Fragment key={step.key}>
                                            <div className="flex min-w-0 items-center gap-2">
                                                <div
                                                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold ${
                                                        state === "completed"
                                                            ? "border-red-500 bg-red-500 text-white"
                                                            : state === "active"
                                                            ? "border-red-500/40 bg-red-500/10 text-red-400"
                                                            : "border-white/10 bg-white/[0.02] text-gray-600"
                                                    }`}
                                                >
                                                    {state === "completed" ? (
                                                        <CheckCircle2 size={14} />
                                                    ) : (
                                                        index + 1
                                                    )}
                                                </div>

                                                <span
                                                    className={`hidden truncate text-[11px] font-medium sm:block ${
                                                        state === "active"
                                                            ? "text-white"
                                                            : state === "completed"
                                                            ? "text-gray-300"
                                                            : "text-gray-600"
                                                    }`}
                                                >
                                                    {step.label}
                                                </span>
                                            </div>

                                            {index < workflowSteps.length - 1 && (
                                                <div
                                                    className={`mx-1 h-px flex-1 ${
                                                        ["completed", "active"].includes(
                                                            getStepState(
                                                                workflowSteps[index + 1].key
                                                            )
                                                        )
                                                            ? "bg-red-500/40"
                                                            : "bg-white/[0.06]"
                                                    }`}
                                                />
                                            )}
                                        </React.Fragment>
                                    );
                                })}
                            </div>
                        </div>
                    </header>

                    {/* MAIN CONTENT */}

                    <main className="flex-1 overflow-y-auto">
                        <div className="mx-auto max-w-[1320px] space-y-5 p-5 lg:p-7">

                            {/* CASE ACTIONS */}

                            <section className="rounded-2xl border border-white/[0.08] bg-[#0d0f12] p-4 shadow-xl lg:p-5">
                                <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <ClipboardList
                                                size={17}
                                                className="text-red-500"
                                            />
                                            <h3 className="text-sm font-semibold">
                                                Case Actions
                                            </h3>
                                        </div>

                                        <p className="mt-1 text-xs text-gray-600">
                                            Follow the investigation protocol to update this case.
                                        </p>
                                    </div>

                                    <div className="flex flex-wrap gap-2">

                                        {/* ACCEPT */}

                                        <button
                                            type="button"
                                            onClick={handleAcceptCase}
                                            disabled={!isPending || updatingStatus}
                                            className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold transition ${
                                                isPending && !updatingStatus
                                                    ? "border-white/10 bg-white/[0.04] text-gray-200 hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-400"
                                                    : "cursor-not-allowed border-white/[0.04] bg-white/[0.01] text-gray-700"
                                            }`}
                                        >
                                            {updatingStatus && isPending ? (
                                                <Loader2
                                                    size={15}
                                                    className="animate-spin"
                                                />
                                            ) : (
                                                <CheckCircle2 size={15} />
                                            )}
                                            Accept Case
                                        </button>

                                        {/* START INVESTIGATION */}

                                        <button
                                            type="button"
                                            onClick={handleStartInvestigation}
                                            disabled={!isAccepted || updatingStatus}
                                            className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold transition ${
                                                isAccepted && !updatingStatus
                                                    ? "border-red-500/20 bg-red-500/10 text-red-400 hover:bg-red-500/15"
                                                    : "cursor-not-allowed border-white/[0.04] bg-white/[0.01] text-gray-700"
                                            }`}
                                        >
                                            {updatingStatus && isAccepted ? (
                                                <Loader2
                                                    size={15}
                                                    className="animate-spin"
                                                />
                                            ) : (
                                                <Search size={15} />
                                            )}
                                            Start Investigation
                                        </button>

                                        {/* RESOLVE */}

                                        <button
                                            type="button"
                                            onClick={handleResolveCase}
                                            disabled={
                                                !isInvestigating ||
                                                !hasInvestigationNote ||
                                                updatingStatus
                                            }
                                            className={`flex items-center gap-2 rounded-xl border px-5 py-2.5 text-xs font-bold transition ${
                                                isInvestigating &&
                                                hasInvestigationNote &&
                                                !updatingStatus
                                                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400 hover:border-emerald-400/50 hover:bg-emerald-500/15"
                                                    : "cursor-not-allowed border-white/[0.04] bg-white/[0.01] text-gray-700"
                                            }`}
                                        >
                                            {updatingStatus && isInvestigating ? (
                                                <Loader2
                                                    size={15}
                                                    className="animate-spin"
                                                />
                                            ) : (
                                                <CheckCircle2 size={15} />
                                            )}
                                            Resolve Case
                                        </button>

                                        {/* REJECT */}

                                        <button
                                            type="button"
                                            onClick={handleRejectCase}
                                            disabled={isTerminal || updatingStatus}
                                            className={`flex items-center gap-2 rounded-xl border px-5 py-2.5 text-xs font-bold transition ${
                                                !isTerminal && !updatingStatus
                                                    ? "border-red-500/30 bg-red-500/10 text-red-400 hover:border-red-500/50 hover:bg-red-500/20"
                                                    : "cursor-not-allowed border-white/[0.04] bg-white/[0.01] text-gray-700"
                                            }`}
                                        >
                                            {updatingStatus && !isTerminal ? (
                                                <Loader2
                                                    size={15}
                                                    className="animate-spin"
                                                />
                                            ) : (
                                                <XCircle size={15} />
                                            )}
                                            Reject Case
                                        </button>
                                    </div>
                                </div>

                                {isInvestigating && !hasInvestigationNote && (
                                    <div className="mt-4 flex items-center gap-2 rounded-xl border border-yellow-500/10 bg-yellow-500/[0.04] px-4 py-3 text-xs text-yellow-500/80">
                                        <AlertTriangle size={15} />
                                        <span>
                                            Investigation is active. Save at least one investigation note to unlock case resolution.
                                        </span>
                                    </div>
                                )}

                                {isInvestigating && hasInvestigationNote && (
                                    <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-500/10 bg-emerald-500/[0.04] px-4 py-3 text-xs text-emerald-400/80">
                                        <CheckCircle2 size={15} />
                                        <span>
                                            Investigation record complete. This case is ready for resolution.
                                        </span>
                                    </div>
                                )}

                                {isResolved && (
                                    <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-500/10 bg-emerald-500/[0.04] px-4 py-3 text-xs text-emerald-400">
                                        <Lock size={14} />
                                        Case resolved. Investigation actions are now locked.
                                    </div>
                                )}

                                {isRejected && (
                                    <div className="mt-4 flex items-center gap-2 rounded-xl border border-red-500/10 bg-red-500/[0.04] px-4 py-3 text-xs text-red-400">
                                        <Lock size={14} />
                                        Case rejected. Investigation actions are now locked.
                                    </div>
                                )}
                            </section>

                            {/* TOP INFORMATION */}

                            <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">

                                {/* COMPLAINANT */}

                                <section className="rounded-2xl border border-white/[0.08] bg-[#0d0f12] p-5">
                                    <div className="mb-5 flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/[0.04]">
                                                <User
                                                    size={17}
                                                    className="text-gray-300"
                                                />
                                            </div>

                                            <div>
                                                <p className="text-xs font-semibold">
                                                    Complainant
                                                </p>
                                                <p className="text-[10px] text-gray-600">
                                                    Registered User
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-4">
                                        <div>
                                            <p className="mb-1 text-[10px] uppercase tracking-wider text-gray-600">
                                                Full Name
                                            </p>
                                            <p className="text-sm font-medium text-gray-200">
                                                {complaint?.user?.name || "N/A"}
                                            </p>
                                        </div>

                                        <div className="flex gap-3">
                                            <Mail
                                                size={15}
                                                className="mt-0.5 shrink-0 text-gray-600"
                                            />
                                            <div className="min-w-0">
                                                <p className="text-[10px] uppercase tracking-wider text-gray-600">
                                                    Email
                                                </p>
                                                <p className="mt-1 break-all text-xs text-gray-400">
                                                    {complaint?.user?.email || "N/A"}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex gap-3">
                                            <Phone
                                                size={15}
                                                className="mt-0.5 shrink-0 text-gray-600"
                                            />
                                            <div>
                                                <p className="text-[10px] uppercase tracking-wider text-gray-600">
                                                    Phone
                                                </p>
                                                <p className="mt-1 text-xs text-gray-400">
                                                    {complaint?.user?.phone || "N/A"}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </section>

                                {/* CASE INFORMATION */}

                                <section className="rounded-2xl border border-white/[0.08] bg-[#0d0f12] p-5">
                                    <div className="mb-5 flex items-center gap-3">
                                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/[0.04]">
                                            <FileText
                                                size={17}
                                                className="text-gray-300"
                                            />
                                        </div>

                                        <div>
                                            <p className="text-xs font-semibold">
                                                Case Information
                                            </p>
                                            <p className="text-[10px] text-gray-600">
                                                Complaint Metadata
                                            </p>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-5">
                                        <div>
                                            <p className="text-[10px] uppercase tracking-wider text-gray-600">
                                                Category
                                            </p>
                                            <p className="mt-1 text-xs font-medium text-gray-300">
                                                {complaint?.category || "N/A"}
                                            </p>
                                        </div>

                                        <div>
                                            <p className="text-[10px] uppercase tracking-wider text-gray-600">
                                                Priority
                                            </p>
                                            <div className="mt-1 flex items-center gap-2">
                                                <span
                                                    className={`h-1.5 w-1.5 rounded-full ${priority.dot}`}
                                                />
                                                <span className="text-xs text-gray-300">
                                                    {complaint?.priority || "Low"}
                                                </span>
                                            </div>
                                        </div>

                                        <div>
                                            <p className="text-[10px] uppercase tracking-wider text-gray-600">
                                                Created
                                            </p>
                                            <p className="mt-1 text-xs text-gray-400">
                                                {formatDate(complaint?.createdAt)}
                                            </p>
                                        </div>

                                        <div>
                                            <p className="text-[10px] uppercase tracking-wider text-gray-600">
                                                Current Status
                                            </p>
                                            <p className="mt-1 text-xs text-gray-300">
                                                {currentStatus}
                                            </p>
                                        </div>
                                    </div>
                                </section>

                                {/* LOCATION */}

                                <section className="rounded-2xl border border-white/[0.08] bg-[#0d0f12] p-5">
                                    <div className="mb-5 flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/[0.04]">
                                                <MapPin
                                                    size={17}
                                                    className="text-gray-300"
                                                />
                                            </div>

                                            <div>
                                                <p className="text-xs font-semibold">
                                                    Incident Location
                                                </p>
                                                <p className="text-[10px] text-gray-600">
                                                    Geo Information
                                                </p>
                                            </div>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={openMap}
                                            title="Open Google Maps"
                                            aria-label="Open incident location in Google Maps"
                                            className="rounded-lg border border-white/10 bg-white/[0.03] p-2 text-gray-400 transition hover:border-red-500/20 hover:bg-red-500/10 hover:text-red-400"
                                        >
                                            <Navigation size={15} />
                                        </button>
                                    </div>

                                    <p className="line-clamp-3 text-xs leading-6 text-gray-400">
                                        {complaint?.location?.address ||
                                            "Incident address not available."}
                                    </p>

                                    {complaint?.location?.latitude !== undefined &&
                                        complaint?.location?.longitude !== undefined && (
                                            <div className="mt-4 grid grid-cols-2 gap-3">
                                                <div className="rounded-lg border border-white/[0.05] bg-black/20 p-2.5">
                                                    <p className="text-[9px] uppercase tracking-wider text-gray-600">
                                                        Latitude
                                                    </p>
                                                    <p className="mt-1 font-mono text-[10px] text-gray-400">
                                                        {complaint.location.latitude}
                                                    </p>
                                                </div>

                                                <div className="rounded-lg border border-white/[0.05] bg-black/20 p-2.5">
                                                    <p className="text-[9px] uppercase tracking-wider text-gray-600">
                                                        Longitude
                                                    </p>
                                                    <p className="mt-1 font-mono text-[10px] text-gray-400">
                                                        {complaint.location.longitude}
                                                    </p>
                                                </div>
                                            </div>
                                        )}
                                </section>
                            </div>

                            {/* COMPLAINT DESCRIPTION */}

                            <section className="rounded-2xl border border-white/[0.08] bg-[#0d0f12] p-5">
                                <div className="mb-4 flex items-center gap-3">
                                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-500/[0.07]">
                                        <FileText
                                            size={17}
                                            className="text-red-400"
                                        />
                                    </div>

                                    <div>
                                        <p className="text-xs font-semibold">
                                            Complaint Statement
                                        </p>
                                        <p className="text-[10px] text-gray-600">
                                            Original complaint details
                                        </p>
                                    </div>
                                </div>

                                <div className="rounded-xl border border-white/[0.05] bg-black/20 p-4">
                                    <p className="whitespace-pre-wrap text-sm leading-7 text-gray-400">
                                        {complaint?.description ||
                                            "No complaint description was provided."}
                                    </p>
                                </div>
                            </section>

                            {/* EVIDENCE */}

                            <section className="rounded-2xl border border-white/[0.08] bg-[#0d0f12] p-5">
                                <div className="mb-5 flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/[0.04]">
                                            <Paperclip
                                                size={17}
                                                className="text-gray-300"
                                            />
                                        </div>

                                        <div>
                                            <p className="text-xs font-semibold">
                                                Evidence Repository
                                            </p>
                                            <p className="text-[10px] text-gray-600">
                                                Attached case evidence
                                            </p>
                                        </div>
                                    </div>

                                    <span className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-2.5 py-1 text-[10px] text-gray-500">
                                        {evidenceList.length} FILE
                                        {evidenceList.length !== 1 ? "S" : ""}
                                    </span>
                                </div>

                                {evidenceList.length === 0 ? (
                                    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-white/[0.08] bg-black/10 px-5 py-10 text-center">
                                        <Paperclip
                                            size={25}
                                            className="mb-3 text-gray-700"
                                        />
                                        <p className="text-xs font-medium text-gray-500">
                                            No evidence attached
                                        </p>
                                        <p className="mt-1 text-[10px] text-gray-700">
                                            No files were submitted with this complaint.
                                        </p>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
                                        {evidenceList.map((evidence, index) => (
                                            <a
                                                key={`${evidence?.url}-${index}`}
                                                href={evidence?.url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="group overflow-hidden rounded-xl border border-white/[0.07] bg-black/20 transition hover:border-red-500/20"
                                            >
                                                {evidence?.type?.startsWith("image") ? (
                                                    <div className="relative h-36 overflow-hidden bg-black">
                                                        <img
                                                            src={evidence.url}
                                                            alt={`Evidence ${index + 1}`}
                                                            className="h-full w-full object-cover opacity-80 transition duration-500 group-hover:scale-105 group-hover:opacity-100"
                                                        />

                                                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />

                                                        <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between">
                                                            <span className="text-[9px] font-medium text-white/70">
                                                                FILE{" "}
                                                                {String(index + 1).padStart(2, "0")}
                                                            </span>
                                                            <ExternalLink
                                                                size={12}
                                                                className="text-white/60"
                                                            />
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <div className="flex h-36 flex-col items-center justify-center bg-white/[0.02]">
                                                        <FileText
                                                            size={28}
                                                            className="mb-2 text-gray-600"
                                                        />
                                                        <span className="text-[10px] text-gray-500">
                                                            DOCUMENT
                                                        </span>
                                                    </div>
                                                )}

                                                <div className="px-3 py-2.5">
                                                    <p className="truncate text-[10px] text-gray-500">
                                                        Evidence {index + 1}
                                                    </p>
                                                </div>
                                            </a>
                                        ))}
                                    </div>
                                )}
                            </section>

                            {/* INVESTIGATION WORKSPACE */}

                            <section className="overflow-hidden rounded-2xl border border-red-500/[0.12] bg-[#0d0f12]">
                                <div className="border-b border-white/[0.06] bg-[radial-gradient(circle_at_0%_0%,rgba(220,38,38,0.10),transparent_35%)] px-5 py-5">
                                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                        <div className="flex items-center gap-3">
                                            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-red-500/20 bg-red-500/[0.08]">
                                                <Search
                                                    size={18}
                                                    className="text-red-500"
                                                />
                                            </div>

                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <h3 className="text-sm font-semibold">
                                                        Investigation Workspace
                                                    </h3>

                                                    {isInvestigating && (
                                                        <span className="flex items-center gap-1.5 rounded-full border border-red-500/20 bg-red-500/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-red-400">
                                                            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-500" />
                                                            Live
                                                        </span>
                                                    )}
                                                </div>

                                                <p className="mt-1 text-[10px] text-gray-600">
                                                    Investigation findings and officer notes
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-2 text-[10px] text-gray-600">
                                            <Lock size={12} />
                                            Secured record
                                        </div>
                                    </div>
                                </div>

                                <div className="p-5">

                                    {/* NOTE EDITOR */}

                                    <div className="rounded-xl border border-white/[0.07] bg-black/20 p-4">
                                        <div className="mb-3 flex items-center justify-between">
                                            <label
                                                htmlFor="investigation-note"
                                                className="text-xs font-semibold text-gray-300"
                                            >
                                                Investigation Finding
                                            </label>

                                            <span className="text-[9px] uppercase tracking-wider text-gray-700">
                                                Officer Entry
                                            </span>
                                        </div>

                                        <textarea
                                            id="investigation-note"
                                            value={note}
                                            onChange={(event) =>
                                                setNote(event.target.value)
                                            }
                                            disabled={
                                                !isInvestigating ||
                                                isTerminal ||
                                                addingNote
                                            }
                                            rows={5}
                                            placeholder={
                                                isInvestigating
                                                    ? "Record investigation findings, actions taken, evidence verified, witness statements, follow-up actions..."
                                                    : "Start investigation to record findings."
                                            }
                                            className="w-full resize-none rounded-xl border border-white/[0.07] bg-[#090a0c] px-4 py-3 text-sm leading-6 text-gray-200 outline-none transition placeholder:text-gray-700 focus:border-red-500/30 focus:ring-1 focus:ring-red-500/10 disabled:cursor-not-allowed disabled:opacity-40"
                                        />

                                        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                            <p className="text-[10px] text-gray-700">
                                                Saved notes become part of the permanent case history.
                                            </p>

                                            <button
                                                type="button"
                                                onClick={handleAddNote}
                                                disabled={
                                                    !isInvestigating ||
                                                    isTerminal ||
                                                    addingNote ||
                                                    !note.trim()
                                                }
                                                className={`flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold transition ${
                                                    isInvestigating &&
                                                    !isTerminal &&
                                                    !addingNote &&
                                                    note.trim()
                                                        ? "bg-red-600 text-white shadow-lg shadow-red-600/10 hover:bg-red-500"
                                                        : "cursor-not-allowed bg-white/[0.04] text-gray-700"
                                                }`}
                                            >
                                                {addingNote ? (
                                                    <>
                                                        <Loader2
                                                            size={14}
                                                            className="animate-spin"
                                                        />
                                                        Securing...
                                                    </>
                                                ) : (
                                                    <>
                                                        <Send size={14} />
                                                        Save Investigation
                                                    </>
                                                )}
                                            </button>
                                        </div>
                                    </div>

                                    {/* SAVED NOTES */}

                                    <div className="mt-6">
                                        <div className="mb-4 flex items-center justify-between">
                                            <div>
                                                <p className="text-xs font-semibold">
                                                    Investigation Log
                                                </p>
                                                <p className="mt-1 text-[10px] text-gray-700">
                                                    Verified notes recorded during investigation
                                                </p>
                                            </div>

                                            <span className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-2.5 py-1 text-[10px] text-gray-600">
                                                {investigationNotes.length} ENTRIES
                                            </span>
                                        </div>

                                        {investigationNotes.length === 0 ? (
                                            <div className="rounded-xl border border-dashed border-white/[0.07] bg-black/10 px-5 py-8 text-center">
                                                <FileText
                                                    size={23}
                                                    className="mx-auto mb-2 text-gray-700"
                                                />
                                                <p className="text-xs text-gray-600">
                                                    Investigation log is empty.
                                                </p>
                                            </div>
                                        ) : (
                                            <div className="space-y-3">
                                                {investigationNotes.map((item, index) => (
                                                    <div
                                                        key={item._id || `note-${index}`}
                                                        className="relative rounded-xl border border-white/[0.07] bg-black/20 p-4"
                                                    >
                                                        <div className="flex gap-4">
                                                            <div className="flex shrink-0 flex-col items-center">
                                                                <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-red-500/15 bg-red-500/[0.06] text-red-400">
                                                                    <FileText size={14} />
                                                                </div>

                                                                {index < investigationNotes.length - 1 && (
                                                                    <div className="mt-2 h-full w-px bg-white/[0.06]" />
                                                                )}
                                                            </div>

                                                            <div className="min-w-0 flex-1">
                                                                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                                                                    <span className="text-[10px] font-semibold uppercase tracking-wider text-red-400">
                                                                        Investigation Finding
                                                                    </span>

                                                                    <span className="flex items-center gap-1 text-[10px] text-gray-700">
                                                                        <Clock3 size={11} />
                                                                        {formatDate(item.createdAt)}
                                                                    </span>
                                                                </div>

                                                                <p className="whitespace-pre-wrap text-xs leading-6 text-gray-400">
                                                                    {item.description ||
                                                                        item.note ||
                                                                        "No note content available."}
                                                                </p>
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </section>

                            {/* CASE HISTORY */}

                            <section className="rounded-2xl border border-white/[0.08] bg-[#0d0f12] p-5">
                                <div className="mb-6 flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/[0.04]">
                                            <Clock3
                                                size={17}
                                                className="text-gray-300"
                                            />
                                        </div>

                                        <div>
                                            <p className="text-xs font-semibold">
                                                Case Activity
                                            </p>
                                            <p className="text-[10px] text-gray-600">
                                                Complete audit trail
                                            </p>
                                        </div>
                                    </div>

                                    <span className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-2.5 py-1 text-[10px] text-gray-600">
                                        {history.length} EVENTS
                                    </span>
                                </div>

                                {loadingHistory ? (
                                    <div className="flex items-center justify-center py-12">
                                        <Loader2
                                            size={22}
                                            className="animate-spin text-red-500"
                                        />
                                    </div>
                                ) : history.length === 0 ? (
                                    <div className="rounded-xl border border-dashed border-white/[0.07] py-10 text-center">
                                        <Clock3
                                            size={24}
                                            className="mx-auto mb-2 text-gray-700"
                                        />
                                        <p className="text-xs text-gray-600">
                                            No activity recorded yet.
                                        </p>
                                    </div>
                                ) : (
                                    <div className="relative ml-2">
                                        <div className="absolute bottom-4 left-[15px] top-4 w-px bg-white/[0.07]" />

                                        <div className="space-y-5">
                                            {history.map((item, index) => (
                                                <div
                                                    key={item._id || `history-${index}`}
                                                    className="relative flex gap-4"
                                                >
                                                    <div className="relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/[0.08] bg-[#0d0f12] text-gray-500">
                                                        {getHistoryIcon(item.action)}
                                                    </div>

                                                    <div className="min-w-0 flex-1 rounded-xl border border-white/[0.06] bg-black/15 p-4">
                                                        <div className="flex flex-wrap items-start justify-between gap-2">
                                                            <div>
                                                                <p className="text-xs font-semibold text-gray-300">
                                                                    {getHistoryTitle(item.action)}
                                                                </p>

                                                                <p className="mt-1 font-mono text-[9px] uppercase tracking-wider text-gray-700">
                                                                    {item.action}
                                                                </p>
                                                            </div>

                                                            <span className="flex items-center gap-1 text-[10px] text-gray-700">
                                                                <CalendarDays size={11} />
                                                                {formatDate(item.createdAt)}
                                                            </span>
                                                        </div>

                                                        <p className="mt-3 text-xs leading-6 text-gray-500">
                                                            {item.description ||
                                                                item.note ||
                                                                "Case activity recorded."}
                                                        </p>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </section>
                        </div>
                    </main>

                    {/* FOOTER */}

                    <footer className="shrink-0 border-t border-white/[0.07] bg-[#0b0c0f] px-5 py-3.5 lg:px-7">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex items-center gap-2">
                                <div
                                    className={`h-1.5 w-1.5 rounded-full ${
                                        isResolved
                                            ? "bg-emerald-500"
                                            : isRejected
                                            ? "bg-red-500"
                                            : isInvestigating
                                            ? "animate-pulse bg-red-500"
                                            : "bg-gray-600"
                                    }`}
                                />

                                <span className="text-[10px] text-gray-600">
                                    {isResolved
                                        ? "Case closed and secured"
                                        : isRejected
                                        ? "Case rejected and locked"
                                        : isInvestigating
                                        ? hasInvestigationNote
                                            ? "Investigation record ready for resolution"
                                            : "Investigation in progress"
                                        : "Awaiting next workflow action"}
                                </span>
                            </div>

                            <button
                                type="button"
                                onClick={onClose}
                                className="flex items-center justify-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-4 py-2 text-[11px] font-medium text-gray-400 transition hover:bg-white/[0.07] hover:text-white"
                            >
                                Close Console
                                <ChevronRight size={13} />
                            </button>
                        </div>
                    </footer>
                </div>
            </div>
        </div>
    );
};

export default PoliceCaseDetails;
