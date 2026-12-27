
import { useCallback, useEffect, useMemo, useState } from "react";

import {
    Users,
    UserCheck,
    Clock,
    XCircle,
    FileCheck,
    FileWarning,
    Search,
    RefreshCw,
    BriefcaseBusiness,
    Mail,
    Phone,
    MapPin,
    Award,
    GraduationCap,
    CalendarDays,
    ShieldCheck,
    ChevronDown,
    ChevronUp,
    Activity,
    CheckCircle2
} from "lucide-react";

import AdminNavbar from "../../components/AdminNavbar";
import { getAllRegisteredLawyers } from "../../services/adminService";

const AUTO_REFRESH_INTERVAL = 15000;

const StatCard = ({ title, value, icon: Icon, color }) => (
    <div className="rounded-2xl border border-white/10 bg-slate-900 p-5 shadow-lg">
        <div className="flex items-center justify-between gap-3">
            <div>
                <p className="text-sm text-gray-400">{title}</p>
                <h2 className="mt-2 text-3xl font-bold text-white">
                    {value}
                </h2>
            </div>

            <div className={`rounded-xl p-3 ${color}`}>
                <Icon size={23} />
            </div>
        </div>
    </div>
);

const getStatusStyle = (status) => {
    switch (status) {
        case "Approved":
            return "border-green-500/20 bg-green-500/10 text-green-400";

        case "Rejected":
            return "border-red-500/20 bg-red-500/10 text-red-400";

        default:
            return "border-yellow-500/20 bg-yellow-500/10 text-yellow-400";
    }
};

const formatRefreshTime = (date) => {
    if (!date) return "Not refreshed yet";

    return new Date(date).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit"
    });
};

const LawyerCard = ({ lawyer }) => {
    const [expanded, setExpanded] = useState(false);

    const profile = lawyer.lawyerProfile;
    const status = lawyer.lawyerApprovalStatus || "Pending";
    const profileCompleted = lawyer.profileCompleted === true;

    const displayValue = (value) => value || "Not provided";

    return (
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900 shadow-lg">
            <div className="p-5">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="flex min-w-0 items-center gap-4">
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-purple-500/10 text-purple-400">
                            <BriefcaseBusiness size={26} />
                        </div>

                        <div className="min-w-0">
                            <h3 className="truncate text-lg font-semibold text-white">
                                {lawyer.name || "Unnamed Lawyer"}
                            </h3>

                            <p className="mt-1 truncate text-sm text-gray-400">
                                {lawyer.email}
                            </p>

                            <p className="mt-1 text-xs text-gray-500">
                                ID: {lawyer._id}
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${getStatusStyle(status)}`}>
                            {status}
                        </span>

                        <span
                            className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                                profileCompleted
                                    ? "border-green-500/20 bg-green-500/10 text-green-400"
                                    : "border-orange-500/20 bg-orange-500/10 text-orange-400"
                            }`}
                        >
                            {profileCompleted
                                ? "Profile Completed"
                                : "Profile Incomplete"}
                        </span>
                    </div>
                </div>

                <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <div className="flex items-center gap-2 text-sm text-gray-400">
                        <Phone size={16} className="shrink-0 text-gray-500" />
                        <span>{displayValue(lawyer.phone || profile?.phone)}</span>
                    </div>

                    <div className="flex items-center gap-2 text-sm text-gray-400">
                        <Award size={16} className="shrink-0 text-gray-500" />
                        <span>{displayValue(profile?.specialization)}</span>
                    </div>

                    <div className="flex items-center gap-2 text-sm text-gray-400">
                        <CalendarDays size={16} className="shrink-0 text-gray-500" />
                        <span>{profile?.experience ?? 0} years experience</span>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={() => setExpanded((previous) => !previous)}
                    className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 py-3 text-sm font-medium text-gray-300 transition hover:bg-white/10 hover:text-white"
                    aria-expanded={expanded}
                >
                    {expanded ? "Hide Profile Details" : "View Complete Profile"}

                    {expanded ? (
                        <ChevronUp size={17} />
                    ) : (
                        <ChevronDown size={17} />
                    )}
                </button>
            </div>

            {expanded && (
                <div className="border-t border-white/10 bg-slate-950/50 p-5">
                    <h4 className="mb-4 flex items-center gap-2 font-semibold text-white">
                        <ShieldCheck size={18} className="text-purple-400" />
                        Lawyer Professional Details
                    </h4>

                    {!profile ? (
                        <div className="rounded-xl border border-orange-500/20 bg-orange-500/5 p-4 text-sm text-orange-300">
                            This lawyer has not created a profile yet.
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            <DetailItem
                                icon={Mail}
                                label="Profile Email"
                                value={displayValue(profile.email)}
                            />

                            <DetailItem
                                icon={Phone}
                                label="Phone"
                                value={displayValue(profile.phone)}
                            />

                            <DetailItem
                                icon={Award}
                                label="Bar Council Number"
                                value={displayValue(profile.barCouncilNumber)}
                            />

                            <DetailItem
                                icon={Award}
                                label="License Number"
                                value={displayValue(profile.licenseNumber)}
                            />

                            <DetailItem
                                icon={BriefcaseBusiness}
                                label="Specialization"
                                value={displayValue(profile.specialization)}
                            />

                            <DetailItem
                                icon={CalendarDays}
                                label="Experience"
                                value={`${profile.experience ?? 0} years`}
                            />

                            <DetailItem
                                icon={GraduationCap}
                                label="Qualification"
                                value={displayValue(profile.qualification)}
                            />

                            <DetailItem
                                icon={MapPin}
                                label="City"
                                value={displayValue(profile.city)}
                            />

                            <DetailItem
                                icon={MapPin}
                                label="State"
                                value={displayValue(profile.state)}
                            />

                            <DetailItem
                                icon={MapPin}
                                label="Pincode"
                                value={displayValue(profile.pincode)}
                            />

                            <div className="sm:col-span-2 lg:col-span-3">
                                <DetailItem
                                    icon={MapPin}
                                    label="Full Address"
                                    value={displayValue(profile.address)}
                                />
                            </div>

                            <div className="sm:col-span-2 lg:col-span-3">
                                <DetailItem
                                    icon={FileCheck}
                                    label="Professional Bio"
                                    value={displayValue(profile.bio)}
                                />
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

const DetailItem = ({ icon: Icon, label, value }) => (
    <div className="rounded-xl border border-white/5 bg-white/[0.03] p-3">
        <div className="mb-2 flex items-center gap-2 text-xs text-gray-500">
            <Icon size={15} />
            {label}
        </div>

        <p className="break-words text-sm font-medium text-gray-200">
            {value}
        </p>
    </div>
);

function AdminLawyerManagement() {
    const [lawyers, setLawyers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");
    const [lastRefreshed, setLastRefreshed] = useState(null);

    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("All");
    const [profileFilter, setProfileFilter] = useState("All");

    const fetchLawyers = useCallback(async (showRefresh = false) => {
        try {
            if (showRefresh) {
                setRefreshing(true);
            } else if (!lastRefreshed) {
                setLoading(true);
            }

            setError("");

            const response = await getAllRegisteredLawyers();

            if (!response.success) {
                throw new Error(
                    response.message || "Unable to fetch registered lawyers."
                );
            }

            setLawyers(
                Array.isArray(response.lawyers)
                    ? response.lawyers
                    : []
            );

            setLastRefreshed(new Date());
        } catch (fetchError) {
            console.error(
                "LAWYER MONITORING ERROR:",
                fetchError?.response?.data || fetchError.message
            );

            setError(
                fetchError?.response?.data?.message ||
                fetchError.message ||
                "Failed to load lawyer records. Please try again."
            );
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [lastRefreshed]);

    useEffect(() => {
        fetchLawyers();

        const interval = setInterval(() => {
            fetchLawyers(true);
        }, AUTO_REFRESH_INTERVAL);

        return () => clearInterval(interval);
    }, [fetchLawyers]);

    const statistics = useMemo(() => ({
        total: lawyers.length,

        approved: lawyers.filter(
            (lawyer) => lawyer.lawyerApprovalStatus === "Approved"
        ).length,

        pending: lawyers.filter(
            (lawyer) => lawyer.lawyerApprovalStatus === "Pending"
        ).length,

        rejected: lawyers.filter(
            (lawyer) => lawyer.lawyerApprovalStatus === "Rejected"
        ).length,

        completed: lawyers.filter(
            (lawyer) => lawyer.profileCompleted === true
        ).length,

        incomplete: lawyers.filter(
            (lawyer) => lawyer.profileCompleted !== true
        ).length
    }), [lawyers]);

    const filteredLawyers = useMemo(() => {
        const searchValue = search.trim().toLowerCase();

        return lawyers.filter((lawyer) => {
            const profile = lawyer.lawyerProfile;

            const matchesSearch = [
                lawyer.name,
                lawyer.email,
                lawyer.phone,
                profile?.specialization,
                profile?.barCouncilNumber
            ].some((value) =>
                String(value || "").toLowerCase().includes(searchValue)
            );

            const matchesStatus =
                statusFilter === "All" ||
                lawyer.lawyerApprovalStatus === statusFilter;

            const matchesProfile =
                profileFilter === "All" ||
                (profileFilter === "Completed" &&
                    lawyer.profileCompleted === true) ||
                (profileFilter === "Incomplete" &&
                    lawyer.profileCompleted !== true);

            return matchesSearch && matchesStatus && matchesProfile;
        });
    }, [lawyers, search, statusFilter, profileFilter]);

    return (
        <div className="min-h-screen bg-[#020617] text-white">
            <AdminNavbar />

            <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
                <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <div className="mb-2 flex items-center gap-2 text-sm text-purple-400">
                            <BriefcaseBusiness size={17} />
                            Admin Control Center
                        </div>

                        <h1 className="text-2xl font-bold sm:text-3xl">
                            Lawyer Management
                        </h1>

                        <p className="mt-2 text-sm text-gray-400">
                            Monitor registered lawyers and their professional information.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={() => fetchLawyers(true)}
                        disabled={refreshing || loading}
                        className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-medium transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <RefreshCw
                            size={17}
                            className={refreshing ? "animate-spin" : ""}
                        />
                        Refresh
                    </button>
                </div>

                {/* LAWYER MONITORING */}
                <section className="mb-8 overflow-hidden rounded-3xl border border-purple-500/20 bg-gradient-to-br from-purple-500/10 via-slate-900 to-slate-900">
                    <div className="border-b border-white/10 p-6">
                        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                            <div className="flex items-center gap-3">
                                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-500/10 text-purple-400">
                                    <Activity size={25} />
                                </div>

                                <div>
                                    <h2 className="text-lg font-semibold text-white">
                                        Lawyer Duty Monitoring
                                    </h2>

                                    <p className="mt-1 text-sm text-gray-400">
                                        Monitor lawyer registration, approval and profile status.
                                    </p>
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-3">
                                <span className="inline-flex items-center gap-2 rounded-full border border-green-500/20 bg-green-500/10 px-3 py-2 text-xs text-green-400">
                                    <span className="h-2 w-2 animate-pulse rounded-full bg-green-400" />
                                    Auto refresh enabled
                                </span>

                                <span className="rounded-full border border-white/10 bg-white/5 px-3 py-2 text-xs text-gray-400">
                                    Every 15 seconds
                                </span>
                            </div>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                            <p className="text-xs text-gray-500">
                                Last data refresh: {formatRefreshTime(lastRefreshed)}
                            </p>

                            <p className="flex items-center gap-2 text-xs text-gray-400">
                                <CheckCircle2 size={14} className="text-green-400" />
                                Monitoring API connected
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 p-6 sm:grid-cols-2 lg:grid-cols-3">
                        <StatCard
                            title="Total Registered Lawyers"
                            value={statistics.total}
                            icon={Users}
                            color="bg-purple-500/10 text-purple-400"
                        />

                        <StatCard
                            title="Approved Lawyers"
                            value={statistics.approved}
                            icon={UserCheck}
                            color="bg-green-500/10 text-green-400"
                        />

                        <StatCard
                            title="Pending Approvals"
                            value={statistics.pending}
                            icon={Clock}
                            color="bg-yellow-500/10 text-yellow-400"
                        />

                        <StatCard
                            title="Rejected Lawyers"
                            value={statistics.rejected}
                            icon={XCircle}
                            color="bg-red-500/10 text-red-400"
                        />

                        <StatCard
                            title="Completed Profiles"
                            value={statistics.completed}
                            icon={FileCheck}
                            color="bg-blue-500/10 text-blue-400"
                        />

                        <StatCard
                            title="Incomplete Profiles"
                            value={statistics.incomplete}
                            icon={FileWarning}
                            color="bg-orange-500/10 text-orange-400"
                        />
                    </div>
                </section>

                {/* SEARCH AND FILTERS */}
                <section className="mb-6 rounded-2xl border border-white/10 bg-slate-900 p-4">
                    <div className="mb-4">
                        <h2 className="font-semibold text-white">
                            Lawyer Records
                        </h2>

                        <p className="mt-1 text-xs text-gray-500">
                            Search and filter registered lawyer profiles.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                        <div className="relative">
                            <Search
                                size={18}
                                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
                            />

                            <input
                                type="text"
                                value={search}
                                onChange={(event) => setSearch(event.target.value)}
                                placeholder="Search name, email, specialization..."
                                className="w-full rounded-xl border border-white/10 bg-slate-950 py-3 pl-10 pr-4 text-sm text-white outline-none transition placeholder:text-gray-500 focus:border-purple-500"
                            />
                        </div>

                        <select
                            value={statusFilter}
                            onChange={(event) => setStatusFilter(event.target.value)}
                            className="rounded-xl border border-white/10 bg-slate-950 px-4 py-3 text-sm text-white outline-none focus:border-purple-500"
                        >
                            <option value="All">All Approval Statuses</option>
                            <option value="Approved">Approved</option>
                            <option value="Pending">Pending</option>
                            <option value="Rejected">Rejected</option>
                        </select>

                        <select
                            value={profileFilter}
                            onChange={(event) => setProfileFilter(event.target.value)}
                            className="rounded-xl border border-white/10 bg-slate-950 px-4 py-3 text-sm text-white outline-none focus:border-purple-500"
                        >
                            <option value="All">All Profiles</option>
                            <option value="Completed">Completed Profiles</option>
                            <option value="Incomplete">Incomplete Profiles</option>
                        </select>
                    </div>

                    <p className="mt-3 text-xs text-gray-500">
                        Showing {filteredLawyers.length} of {lawyers.length} lawyers
                    </p>
                </section>

                {/* LAWYER LIST */}
                {loading ? (
                    <div className="rounded-2xl border border-white/10 bg-slate-900 p-12 text-center">
                        <RefreshCw
                            size={30}
                            className="mx-auto animate-spin text-purple-400"
                        />

                        <p className="mt-4 text-sm text-gray-400">
                            Loading lawyer records...
                        </p>
                    </div>
                ) : error ? (
                    <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-8 text-center">
                        <XCircle
                            size={35}
                            className="mx-auto text-red-400"
                        />

                        <p className="mt-3 text-sm text-red-300">
                            {error}
                        </p>

                        <button
                            type="button"
                            onClick={() => fetchLawyers(true)}
                            className="mt-5 rounded-xl bg-red-500 px-5 py-2 text-sm font-semibold text-white hover:bg-red-600"
                        >
                            Try Again
                        </button>
                    </div>
                ) : filteredLawyers.length === 0 ? (
                    <div className="rounded-2xl border border-white/10 bg-slate-900 p-12 text-center">
                        <Users
                            size={38}
                            className="mx-auto text-gray-500"
                        />

                        <h3 className="mt-4 text-lg font-semibold">
                            No Lawyers Found
                        </h3>

                        <p className="mt-2 text-sm text-gray-400">
                            No lawyer records match your search or selected filters.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {filteredLawyers.map((lawyer) => (
                            <LawyerCard
                                key={lawyer._id}
                                lawyer={lawyer}
                            />
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
}

export default AdminLawyerManagement;
