
import { useCallback, useEffect, useState } from "react";

import {
    Users,
    ShieldCheck,
    Clock,
    XCircle,
    RefreshCw,
    AlertTriangle,
    UserCheck,
    MapPin,
    BadgeCheck,
    Building2
} from "lucide-react";

import AdminNavbar from "../../components/AdminNavbar";
import PoliceDutyMonitoring from "../../components/Admin/PoliceDutyMonitoring";
import { getAllPoliceOfficers } from "../../services/policeService";

function AdminPoliceManagement() {
    const [officers, setOfficers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    const loadOfficers = useCallback(async (isRefresh = false) => {
        if (isRefresh) {
            setRefreshing(true);
        } else {
            setLoading(true);
        }

        setError("");

        try {
            const response = await getAllPoliceOfficers();

            const officerList = Array.isArray(response)
                ? response
                : response?.officers ||
                  response?.data?.officers ||
                  [];

            setOfficers(officerList);
        } catch (err) {
            console.error(
                "POLICE MANAGEMENT ERROR:",
                err?.response?.data || err.message
            );

            setError(
                err?.response?.data?.message ||
                "Unable to load registered police officers."
            );
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        loadOfficers();
    }, [loadOfficers]);

    const approvedOfficers = officers.filter(
        (officer) => officer.policeApprovalStatus === "Approved"
    );

    const pendingOfficers = officers.filter(
        (officer) =>
            !officer.policeApprovalStatus ||
            officer.policeApprovalStatus === "Pending" ||
            officer.policeApprovalStatus === "Not Required"
    );

    const rejectedOfficers = officers.filter(
        (officer) => officer.policeApprovalStatus === "Rejected"
    );

    const profileCompleted = officers.filter(
        (officer) => officer.hasPoliceProfile
    );

    const stats = [
        {
            title: "Registered Officers",
            value: officers.length,
            icon: Users,
            color: "text-blue-400",
            background: "bg-blue-500/10",
            border: "border-blue-500/20"
        },
        {
            title: "Approved Officers",
            value: approvedOfficers.length,
            icon: ShieldCheck,
            color: "text-green-400",
            background: "bg-green-500/10",
            border: "border-green-500/20"
        },
        {
            title: "Pending Approval",
            value: pendingOfficers.length,
            icon: Clock,
            color: "text-yellow-400",
            background: "bg-yellow-500/10",
            border: "border-yellow-500/20"
        },
        {
            title: "Rejected Officers",
            value: rejectedOfficers.length,
            icon: XCircle,
            color: "text-red-400",
            background: "bg-red-500/10",
            border: "border-red-500/20"
        },
        {
            title: "Profile Completed",
            value: profileCompleted.length,
            icon: UserCheck,
            color: "text-purple-400",
            background: "bg-purple-500/10",
            border: "border-purple-500/20"
        }
    ];

    const getApprovalStyle = (status) => {
        switch (status) {
            case "Approved":
                return "border-green-500/20 bg-green-500/10 text-green-400";

            case "Rejected":
                return "border-red-500/20 bg-red-500/10 text-red-400";

            default:
                return "border-yellow-500/20 bg-yellow-500/10 text-yellow-400";
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-[#020617] text-white">
                <AdminNavbar />

                <div className="flex min-h-[70vh] items-center justify-center">
                    <div className="text-center">
                        <RefreshCw
                            size={34}
                            className="mx-auto mb-4 animate-spin text-red-500"
                        />

                        <p className="text-gray-400">
                            Loading police management...
                        </p>
                    </div>
                </div>
            </div>
        );
    }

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
                            Police Management
                        </h1>

                        <p className="mt-2 text-gray-500">
                            Manage registered police officers and monitor their duty status.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={() => loadOfficers(true)}
                        disabled={refreshing}
                        className="inline-flex w-fit items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <RefreshCw
                            size={16}
                            className={refreshing ? "animate-spin" : ""}
                        />

                        Refresh Officers
                    </button>
                </div>

                {/* ERROR MESSAGE */}

                {error && (
                    <div className="mb-6 flex items-start gap-3 rounded-2xl border border-red-500/20 bg-red-500/10 p-4">
                        <AlertTriangle
                            size={20}
                            className="mt-0.5 shrink-0 text-red-400"
                        />

                        <div>
                            <p className="font-medium text-red-300">
                                Police data could not be loaded
                            </p>

                            <p className="mt-1 text-sm text-red-400/80">
                                {error}
                            </p>

                            <button
                                type="button"
                                onClick={() => loadOfficers(true)}
                                className="mt-3 text-sm text-red-300 underline"
                            >
                                Try again
                            </button>
                        </div>
                    </div>
                )}

                {/* STATISTICS */}

                <section className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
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

                                    <div
                                        className={`flex h-10 w-10 items-center justify-center rounded-xl border ${stat.background} ${stat.border}`}
                                    >
                                        <Icon
                                            size={20}
                                            className={stat.color}
                                        />
                                    </div>
                                </div>

                                <p className="text-3xl font-bold">
                                    {stat.value}
                                </p>
                            </div>
                        );
                    })}
                </section>

                {/* REGISTERED POLICE OFFICERS */}

                <section className="mb-8 overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03]">
                    <div className="flex flex-col gap-3 border-b border-white/10 p-6 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h2 className="text-xl font-semibold">
                                Registered Police Officers
                            </h2>

                            <p className="mt-1 text-sm text-gray-500">
                                Complete list of police accounts registered on SecureCircle.
                            </p>
                        </div>

                        <span className="w-fit rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-sm text-gray-300">
                            {officers.length} Officers
                        </span>
                    </div>

                    {officers.length === 0 ? (
                        <div className="p-12 text-center">
                            <Users
                                size={42}
                                className="mx-auto mb-4 text-gray-600"
                            />

                            <h3 className="font-semibold text-gray-300">
                                No police officers found
                            </h3>

                            <p className="mt-2 text-sm text-gray-500">
                                Registered police accounts will appear here.
                            </p>
                        </div>
                    ) : (
                        <div className="divide-y divide-white/5">
                            {officers.map((officer) => {
                                const profile = officer.policeProfile || {};

                                const approvalStatus =
                                    officer.policeApprovalStatus || "Pending";

                                return (
                                    <div
                                        key={officer._id}
                                        className="p-5 transition hover:bg-white/[0.02]"
                                    >
                                        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">

                                            {/* OFFICER INFORMATION */}

                                            <div className="flex min-w-0 items-start gap-4">
                                                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5">
                                                    <ShieldCheck
                                                        size={23}
                                                        className="text-gray-300"
                                                    />
                                                </div>

                                                <div className="min-w-0">
                                                    <h3 className="break-words font-semibold text-white">
                                                        {officer.name || "Unnamed Officer"}
                                                    </h3>

                                                    <p className="mt-1 break-all text-sm text-gray-400">
                                                        {officer.email || "No email available"}
                                                    </p>

                                                    <p className="mt-1 text-sm text-gray-500">
                                                        Phone: {officer.phone || "Not provided"}
                                                    </p>

                                                    <div className="mt-3 flex flex-wrap gap-2">
                                                        <span
                                                            className={`rounded-full border px-3 py-1 text-xs ${getApprovalStyle(approvalStatus)}`}
                                                        >
                                                            {approvalStatus}
                                                        </span>

                                                        <span
                                                            className={`rounded-full border px-3 py-1 text-xs ${
                                                                officer.hasPoliceProfile
                                                                    ? "border-green-500/20 bg-green-500/10 text-green-400"
                                                                    : "border-gray-500/20 bg-gray-500/10 text-gray-400"
                                                            }`}
                                                        >
                                                            {officer.hasPoliceProfile
                                                                ? "Profile Completed"
                                                                : "Profile Incomplete"}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* POLICE PROFILE DETAILS */}

                                            <div className="grid flex-1 gap-4 sm:grid-cols-2 lg:max-w-xl">
                                                <div className="flex items-start gap-3">
                                                    <Building2
                                                        size={18}
                                                        className="mt-0.5 shrink-0 text-gray-500"
                                                    />

                                                    <div>
                                                        <p className="text-xs text-gray-500">
                                                            Police Station
                                                        </p>

                                                        <p className="mt-1 text-sm text-gray-300">
                                                            {profile.stationName || "Not provided"}
                                                        </p>
                                                    </div>
                                                </div>

                                                <div className="flex items-start gap-3">
                                                    <BadgeCheck
                                                        size={18}
                                                        className="mt-0.5 shrink-0 text-gray-500"
                                                    />

                                                    <div>
                                                        <p className="text-xs text-gray-500">
                                                            Badge Number
                                                        </p>

                                                        <p className="mt-1 text-sm text-gray-300">
                                                            {profile.badgeNumber || "Not provided"}
                                                        </p>
                                                    </div>
                                                </div>

                                                <div className="flex items-start gap-3">
                                                    <MapPin
                                                        size={18}
                                                        className="mt-0.5 shrink-0 text-gray-500"
                                                    />

                                                    <div>
                                                        <p className="text-xs text-gray-500">
                                                            Assigned Area
                                                        </p>

                                                        <p className="mt-1 text-sm text-gray-300">
                                                            {profile.assignedArea || "Not provided"}
                                                        </p>
                                                    </div>
                                                </div>

                                                <div className="flex items-start gap-3">
                                                    <MapPin
                                                        size={18}
                                                        className="mt-0.5 shrink-0 text-gray-500"
                                                    />

                                                    <div>
                                                        <p className="text-xs text-gray-500">
                                                            City
                                                        </p>

                                                        <p className="mt-1 text-sm text-gray-300">
                                                            {profile.city || "Not provided"}
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </section>

                {/* POLICE DUTY MONITORING */}

                <section>
                    <div className="mb-5">
                        <h2 className="text-xl font-semibold">
                            Police Duty Monitoring
                        </h2>

                        <p className="mt-1 text-sm text-gray-500">
                            Monitor approved officers, duty availability and recent GPS locations.
                        </p>
                    </div>

                    <PoliceDutyMonitoring />
                </section>

            </main>
        </div>
    );
}

export default AdminPoliceManagement;
