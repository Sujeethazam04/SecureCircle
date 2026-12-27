
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
    FileWarning,
    Clock,
    CheckCircle2,
    ArrowRight,
    RefreshCw,
    AlertTriangle,
    ShieldCheck,
    UserCheck,
    XCircle
} from "lucide-react";

import AdminNavbar from "../components/AdminNavbar";

import { getPoliceComplaints } from "../services/complaintService";
import api from "../api/axios";

// ==========================================
// APPROVAL SECTION COMPONENT
// ==========================================

function ApprovalSection({
    title,
    description,
    icon: Icon,
    accent = "amber",
    people = [],
    statusField,
    emptyMessage,
    processingId,
    onDecision
}) {
    const accentClasses = {
        amber: "border-amber-500/20 bg-amber-500/10 text-amber-300",
        blue: "border-blue-500/20 bg-blue-500/10 text-blue-300"
    };

    const currentAccent =
        accentClasses[accent] || accentClasses.amber;

    return (
        <section className="mb-8 overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03]">

            <div className="flex flex-col gap-4 border-b border-white/10 p-6 sm:flex-row sm:items-center sm:justify-between">

                <div className="flex items-center gap-4">
                    <div
                        className={`flex h-12 w-12 items-center justify-center rounded-2xl border ${currentAccent}`}
                    >
                        <Icon size={24} />
                    </div>

                    <div>
                        <h2 className="text-lg font-semibold">
                            {title}
                        </h2>

                        <p className="mt-1 text-sm text-gray-500">
                            {description}
                        </p>
                    </div>
                </div>

                <span
                    className={`w-fit rounded-full border px-3 py-1.5 text-sm ${currentAccent}`}
                >
                    {people.length} pending
                </span>

            </div>

            <div className="p-6">

                {people.length === 0 ? (
                    <div className="py-10 text-center">

                        <UserCheck
                            size={38}
                            className="mx-auto mb-3 text-gray-600"
                        />

                        <p className="font-medium text-gray-300">
                            {emptyMessage}
                        </p>

                        <p className="mt-2 text-sm text-gray-500">
                            Accounts awaiting admin approval will appear here.
                        </p>

                    </div>
                ) : (
                    <div className="space-y-4">

                        {people.map((person) => {
                            const isProcessing =
                                processingId === person._id;

                            return (
                                <div
                                    key={person._id}
                                    className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-black/20 p-5 lg:flex-row lg:items-center lg:justify-between"
                                >

                                    <div className="flex min-w-0 items-start gap-3">

                                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/5">
                                            <ShieldCheck
                                                size={21}
                                                className="text-gray-300"
                                            />
                                        </div>

                                        <div className="min-w-0">

                                            <h3 className="break-words font-semibold">
                                                {person.name || "Unnamed account"}
                                            </h3>

                                            <p className="mt-1 break-all text-sm text-gray-400">
                                                {person.email || "No email available"}
                                            </p>

                                            {person.phone && (
                                                <p className="mt-1 text-sm text-gray-500">
                                                    Phone: {person.phone}
                                                </p>
                                            )}

                                            <div className="mt-2 flex flex-wrap items-center gap-2">

                                                <span
                                                    className={`rounded-full border px-2.5 py-1 text-xs ${currentAccent}`}
                                                >
                                                    {person[statusField] || "Pending"}
                                                </span>

                                                <span className="text-xs text-gray-500">
                                                    Role: {person.role}
                                                </span>

                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap gap-3">

                                        <button
                                            type="button"
                                            disabled={isProcessing}
                                            onClick={() =>
                                                onDecision(person._id, "approve")
                                            }
                                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-sm font-medium transition hover:bg-green-500 disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            {isProcessing ? (
                                                <RefreshCw
                                                    size={16}
                                                    className="animate-spin"
                                                />
                                            ) : (
                                                <CheckCircle2 size={16} />
                                            )}

                                            Approve
                                        </button>

                                        <button
                                            type="button"
                                            disabled={isProcessing}
                                            onClick={() =>
                                                onDecision(person._id, "reject")
                                            }
                                            className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm font-medium text-red-300 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            <XCircle size={16} />
                                            Reject
                                        </button>

                                    </div>
                                </div>
                            );
                        })}

                    </div>
                )}

            </div>
        </section>
    );
}

// ==========================================
// ADMIN DASHBOARD
// ==========================================

function AdminDashboard() {
    const navigate = useNavigate();

    const [complaints, setComplaints] = useState([]);

    const [pendingPolice, setPendingPolice] = useState([]);
    const [pendingLawyers, setPendingLawyers] = useState([]);

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const [error, setError] = useState("");
    const [approvalError, setApprovalError] = useState("");
    const [approvalMessage, setApprovalMessage] = useState("");

    const [processingAccount, setProcessingAccount] = useState("");

    // ==========================================
    // LOAD DASHBOARD DATA
    // ==========================================

    const loadDashboardData = useCallback(async (isRefresh = false) => {
        if (isRefresh) {
            setRefreshing(true);
        } else {
            setLoading(true);
        }

        setError("");
        setApprovalError("");

        try {
            const results = await Promise.allSettled([
                getPoliceComplaints(),
                api.get("/admin/police/pending"),
                api.get("/admin/lawyers/pending")
            ]);

            const [
                complaintResult,
                policeResult,
                lawyerResult
            ] = results;

            // COMPLAINTS

            if (complaintResult.status === "fulfilled") {
                const data = complaintResult.value;

                setComplaints(
                    Array.isArray(data)
                        ? data
                        : data?.complaints ||
                          data?.data?.complaints ||
                          []
                );
            } else {
                console.error(
                    "COMPLAINT LOAD ERROR:",
                    complaintResult.reason
                );

                setError((previous) =>
                    previous
                        ? `${previous} Failed to load complaints.`
                        : "Failed to load complaints."
                );
            }

            // PENDING POLICE APPROVALS

            if (policeResult.status === "fulfilled") {
                setPendingPolice(
                    policeResult.value?.data?.police || []
                );
            } else {
                console.error(
                    "PENDING POLICE ERROR:",
                    policeResult.reason?.response?.data ||
                    policeResult.reason?.message
                );

                setPendingPolice([]);

                setApprovalError((previous) =>
                    previous
                        ? `${previous} Failed to load pending police.`
                        : policeResult.reason?.response?.data?.message ||
                          "Could not load pending police approvals."
                );
            }

            // PENDING LAWYER APPROVALS

            if (lawyerResult.status === "fulfilled") {
                setPendingLawyers(
                    lawyerResult.value?.data?.lawyers || []
                );
            } else {
                console.error(
                    "PENDING LAWYERS ERROR:",
                    lawyerResult.reason?.response?.data ||
                    lawyerResult.reason?.message
                );

                setPendingLawyers([]);

                setApprovalError((previous) =>
                    previous
                        ? `${previous} Failed to load pending lawyers.`
                        : lawyerResult.reason?.response?.data?.message ||
                          "Could not load pending lawyer approvals."
                );
            }

        } catch (err) {
            console.error(
                "ADMIN DASHBOARD ERROR:",
                err?.response?.data || err.message
            );

            setError("Failed to load admin dashboard.");
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    // ==========================================
    // INITIAL DASHBOARD LOAD
    // ==========================================

    useEffect(() => {
        loadDashboardData();
    }, [loadDashboardData]);

    // ==========================================
    // POLICE AND LAWYER APPROVAL
    // ==========================================

    const handleAccountDecision = async (
        accountId,
        role,
        decision
    ) => {
        const action =
            decision === "approve" ? "approve" : "reject";

        const endpointRole =
            role === "police" ? "police" : "lawyers";

        const processingKey = `${role}-${accountId}`;

        try {
            setProcessingAccount(processingKey);
            setApprovalError("");
            setApprovalMessage("");

            const response = await api.put(
                `/admin/${endpointRole}/${accountId}/${action}`
            );

            setApprovalMessage(
                response.data?.message ||
                `${role === "police" ? "Police officer" : "Lawyer"} ${
                    action === "approve" ? "approved" : "rejected"
                } successfully.`
            );

            await loadDashboardData(true);

        } catch (err) {
            console.error(
                `${role.toUpperCase()} APPROVAL ERROR:`,
                err?.response?.data || err.message
            );

            setApprovalError(
                err?.response?.data?.message ||
                `Failed to ${action} ${role}. Please try again.`
            );
        } finally {
            setProcessingAccount("");
        }
    };

    // ==========================================
    // DASHBOARD STATISTICS
    // ==========================================

    const stats = [
        {
            title: "Total Complaints",
            value: complaints.length,
            icon: FileWarning,
            color: "text-red-400"
        },
        {
            title: "Pending",
            value: complaints.filter(
                (item) => item.status === "Pending"
            ).length,
            icon: Clock,
            color: "text-yellow-400"
        },
        {
            title: "Accepted",
            value: complaints.filter(
                (item) => item.status === "Accepted"
            ).length,
            icon: CheckCircle2,
            color: "text-blue-400"
        },
        {
            title: "Investigation",
            value: complaints.filter(
                (item) => item.status === "Under Investigation"
            ).length,
            icon: AlertTriangle,
            color: "text-purple-400"
        },
        {
            title: "Resolved",
            value: complaints.filter(
                (item) => item.status === "Resolved"
            ).length,
            icon: CheckCircle2,
            color: "text-green-400"
        }
    ];

    // ==========================================
    // RECENT COMPLAINTS
    // ==========================================

    const recentComplaints = [...complaints]
        .sort(
            (a, b) =>
                new Date(b.createdAt || 0) -
                new Date(a.createdAt || 0)
        )
        .slice(0, 5);

    // ==========================================
    // COMPLAINT STATUS STYLES
    // ==========================================

    const getStatusClass = (status) => {
        const styles = {
            Pending:
                "border-yellow-500/20 bg-yellow-500/10 text-yellow-400",

            Accepted:
                "border-blue-500/20 bg-blue-500/10 text-blue-400",

            "Under Investigation":
                "border-purple-500/20 bg-purple-500/10 text-purple-400",

            Resolved:
                "border-green-500/20 bg-green-500/10 text-green-400",

            Rejected:
                "border-red-500/20 bg-red-500/10 text-red-400"
        };

        return (
            styles[status] ||
            "border-gray-500/20 bg-gray-500/10 text-gray-400"
        );
    };

    // ==========================================
    // LOADING SCREEN
    // ==========================================

    if (loading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-[#020617] text-white">

                <div className="text-center">

                    <RefreshCw
                        size={34}
                        className="mx-auto mb-4 animate-spin text-red-500"
                    />

                    <p className="text-gray-400">
                        Loading admin dashboard...
                    </p>

                </div>
            </div>
        );
    }

    // ==========================================
    // MAIN DASHBOARD UI
    // ==========================================

    return (
        <div className="min-h-screen bg-[#020617] text-white">

            <AdminNavbar />

            <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">

                {/* HEADER */}

                <div className="mb-8 flex flex-col gap-5 md:flex-row md:items-center md:justify-between">

                    <div>
                        <p className="mb-2 text-sm font-medium text-red-400">
                            ADMINISTRATION
                        </p>

                        <h1 className="text-3xl font-bold sm:text-4xl">
                            Dashboard
                        </h1>

                        <p className="mt-2 text-gray-500">
                            Monitor complaints, approvals and platform activity.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={() => loadDashboardData(true)}
                        disabled={refreshing}
                        className="inline-flex w-fit items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm transition hover:bg-white/10 disabled:opacity-60"
                    >
                        <RefreshCw
                            size={16}
                            className={refreshing ? "animate-spin" : ""}
                        />

                        Refresh
                    </button>

                </div>

                {/* DASHBOARD ERROR */}

                {error && (
                    <div className="mb-6 flex items-start gap-3 rounded-2xl border border-red-500/20 bg-red-500/10 p-4">

                        <AlertTriangle
                            size={20}
                            className="mt-0.5 text-red-400"
                        />

                        <div>
                            <p className="font-medium text-red-300">
                                Unable to load some dashboard data
                            </p>

                            <p className="mt-1 text-sm text-red-400/80">
                                {error}
                            </p>

                            <button
                                type="button"
                                onClick={() => loadDashboardData(true)}
                                className="mt-3 text-sm text-red-300 underline"
                            >
                                Try again
                            </button>
                        </div>

                    </div>
                )}

                {/* STATISTICS */}

                <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">

                    {stats.map((stat) => {
                        const Icon = stat.icon;

                        return (
                            <div
                                key={stat.title}
                                className="rounded-2xl border border-white/10 bg-white/[0.03] p-5"
                            >
                                <div className="mb-4 flex items-center justify-between gap-2">

                                    <p className="text-sm text-gray-400">
                                        {stat.title}
                                    </p>

                                    <Icon
                                        size={19}
                                        className={stat.color}
                                    />

                                </div>

                                <p className="text-3xl font-bold">
                                    {stat.value}
                                </p>

                            </div>
                        );
                    })}

                </div>

                {/* COMPLAINT MANAGEMENT */}

                <div className="mb-8 rounded-3xl border border-white/10 bg-white/[0.03] p-6">

                    <div className="flex items-center gap-4">

                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-red-500/20 bg-red-500/10">
                            <FileWarning
                                size={23}
                                className="text-red-400"
                            />
                        </div>

                        <div>
                            <h2 className="text-lg font-semibold">
                                Complaint Management
                            </h2>

                            <p className="mt-1 text-sm text-gray-500">
                                Review and manage complaints
                            </p>
                        </div>

                    </div>

                    <div className="mt-6 flex items-end justify-between gap-4">

                        <div>
                            <p className="text-3xl font-bold">
                                {complaints.length}
                            </p>

                            <p className="mt-1 text-xs text-gray-500">
                                Total complaints
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={() => navigate("/admin/complaints")}
                            className="inline-flex items-center gap-2 rounded-xl bg-red-500 px-4 py-2.5 text-sm font-medium transition hover:bg-red-600"
                        >
                            Manage
                            <ArrowRight size={16} />
                        </button>

                    </div>
                </div>

                {/* APPROVAL MESSAGES */}

                {approvalMessage && (
                    <div className="mb-5 flex items-start gap-3 rounded-xl border border-green-500/20 bg-green-500/10 p-4 text-sm text-green-300">

                        <CheckCircle2
                            size={19}
                            className="mt-0.5 shrink-0"
                        />

                        <p>{approvalMessage}</p>

                    </div>
                )}

                {approvalError && (
                    <div className="mb-5 flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">

                        <AlertTriangle
                            size={19}
                            className="mt-0.5 shrink-0"
                        />

                        <div>
                            <p>{approvalError}</p>

                            <button
                                type="button"
                                onClick={() => loadDashboardData(true)}
                                className="mt-2 underline"
                            >
                                Retry loading approvals
                            </button>
                        </div>

                    </div>
                )}

                {/* POLICE APPROVAL */}

                <ApprovalSection
                    title="Police Approval Management"
                    description="Review police registrations before allowing login."
                    icon={ShieldCheck}
                    accent="amber"
                    people={pendingPolice}
                    statusField="policeApprovalStatus"
                    emptyMessage="No pending police approvals"
                    processingId={
                        processingAccount.startsWith("police-")
                            ? processingAccount.slice("police-".length)
                            : ""
                    }
                    onDecision={(id, decision) =>
                        handleAccountDecision(id, "police", decision)
                    }
                />

                {/* LAWYER APPROVAL */}

                <ApprovalSection
                    title="Lawyer Approval Management"
                    description="Review lawyer registrations before allowing login."
                    icon={ShieldCheck}
                    accent="blue"
                    people={pendingLawyers}
                    statusField="lawyerApprovalStatus"
                    emptyMessage="No pending lawyer approvals"
                    processingId={
                        processingAccount.startsWith("lawyer-")
                            ? processingAccount.slice("lawyer-".length)
                            : ""
                    }
                    onDecision={(id, decision) =>
                        handleAccountDecision(id, "lawyer", decision)
                    }
                />

                {/* RECENT COMPLAINTS */}

                <section className="overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03]">

                    <div className="flex flex-col gap-4 border-b border-white/10 p-6 sm:flex-row sm:items-center sm:justify-between">

                        <div>
                            <h2 className="text-lg font-semibold">
                                Recent Complaints
                            </h2>

                            <p className="mt-1 text-sm text-gray-500">
                                Latest reported incidents
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={() => navigate("/admin/complaints")}
                            className="inline-flex items-center gap-1 text-sm text-red-400 hover:text-red-300"
                        >
                            View all
                            <ArrowRight size={15} />
                        </button>

                    </div>

                    {recentComplaints.length === 0 ? (
                        <div className="p-12 text-center">

                            <FileWarning
                                size={38}
                                className="mx-auto mb-3 text-gray-700"
                            />

                            <p className="text-gray-400">
                                No complaints found.
                            </p>

                        </div>
                    ) : (
                        <div className="divide-y divide-white/5">

                            {recentComplaints.map((complaint) => (
                                <div
                                    key={complaint._id}
                                    className="p-5 transition hover:bg-white/[0.02]"
                                >

                                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">

                                        <div className="min-w-0">

                                            <div className="mb-2 flex flex-wrap items-center gap-2">

                                                <h3 className="font-medium">
                                                    {complaint.title ||
                                                        "Untitled Complaint"}
                                                </h3>

                                                <span
                                                    className={`rounded-full border px-2.5 py-1 text-xs ${getStatusClass(
                                                        complaint.status
                                                    )}`}
                                                >
                                                    {complaint.status || "Unknown"}
                                                </span>

                                            </div>

                                            <p className="line-clamp-2 text-sm text-gray-500">
                                                {complaint.description ||
                                                    "No description available"}
                                            </p>

                                            <div className="mt-3 flex flex-wrap gap-4 text-xs text-gray-500">

                                                <span>
                                                    Category:{" "}
                                                    <span className="text-gray-300">
                                                        {complaint.category || "Other"}
                                                    </span>
                                                </span>

                                                <span>
                                                    Reported by:{" "}
                                                    <span className="text-gray-300">
                                                        {complaint.user?.name || "Unknown"}
                                                    </span>
                                                </span>

                                            </div>

                                        </div>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                navigate(
                                                    `/complaints/${complaint._id}`
                                                )
                                            }
                                            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm transition hover:bg-white/10"
                                        >
                                            View
                                            <ArrowRight size={15} />
                                        </button>

                                    </div>
                                </div>
                            ))}

                        </div>
                    )}

                </section>

            </main>
        </div>
    );
}

export default AdminDashboard;
