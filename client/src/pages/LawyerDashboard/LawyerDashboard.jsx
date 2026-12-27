import React, { useEffect, useState } from "react";

import {
    AlertCircle,
    BriefcaseBusiness,
    CheckCircle2,
    Clock3,
    FileText,
    Loader2,
    Scale,
    TrendingUp,
    Users
} from "lucide-react";

import {
    Outlet,
    useLocation,
    useNavigate
} from "react-router-dom";

import { toast } from "react-hot-toast";

import api from "../../api/axios";

import LawyerNavbar from "../../components/LawyerNavbar";


// =====================================================
// STAT CARD
// =====================================================

const StatCard = ({
    title,
    value,
    icon: Icon,
    description
}) => {

    return (

        <div className="bg-[#111111] border border-white/10 rounded-2xl p-5 hover:border-red-500/20 transition-all duration-300">

            <div className="flex items-start justify-between">

                <div>

                    <p className="text-sm text-gray-500">
                        {title}
                    </p>

                    <h3 className="text-3xl font-bold text-white mt-2">
                        {value}
                    </h3>

                    {description && (

                        <p className="text-xs text-gray-500 mt-2">
                            {description}
                        </p>

                    )}

                </div>


                <div className="w-11 h-11 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center">

                    <Icon
                        size={21}
                        className="text-red-500"
                    />

                </div>

            </div>

        </div>

    );

};


// =====================================================
// STATUS BADGE
// =====================================================

const StatusBadge = ({ status }) => {

    const statusConfig = {

        Pending: {
            icon: Clock3,
            className:
                "bg-yellow-500/10 text-yellow-400 border-yellow-500/20"
        },

        Accepted: {
            icon: CheckCircle2,
            className:
                "bg-blue-500/10 text-blue-400 border-blue-500/20"
        },

        Investigation: {
            icon: TrendingUp,
            className:
                "bg-purple-500/10 text-purple-400 border-purple-500/20"
        },

        Resolved: {
            icon: CheckCircle2,
            className:
                "bg-green-500/10 text-green-400 border-green-500/20"
        },

        Rejected: {
            icon: AlertCircle,
            className:
                "bg-red-500/10 text-red-400 border-red-500/20"
        }

    };


    const config =
        statusConfig[status] ||
        {
            icon: Clock3,
            className:
                "bg-gray-500/10 text-gray-400 border-gray-500/20"
        };


    const Icon = config.icon;


    return (

        <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs border ${config.className}`}
        >

            <Icon size={13} />

            {status || "Pending"}

        </span>

    );

};


// =====================================================
// PRIORITY BADGE
// =====================================================

const PriorityBadge = ({ priority }) => {

    const priorityConfig = {

        Emergency:
            "bg-red-500/10 text-red-400 border-red-500/20",

        High:
            "bg-orange-500/10 text-orange-400 border-orange-500/20",

        Medium:
            "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",

        Low:
            "bg-green-500/10 text-green-400 border-green-500/20"

    };


    return (

        <span
            className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs border ${
                priorityConfig[priority] ||
                "bg-gray-500/10 text-gray-400 border-gray-500/20"
            }`}
        >

            {priority || "Normal"}

        </span>

    );

};


// =====================================================
// LAWYER DASHBOARD
// =====================================================

const LawyerDashboard = () => {

    const navigate = useNavigate();

    const location = useLocation();


    // =================================================
    // STATES
    // =================================================

    const [cases, setCases] = useState([]);

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState("");


    // =================================================
    // CHECK NESTED ROUTE
    // =================================================

    const isNestedPage =
        location.pathname !==
        "/lawyer-dashboard";


    // =================================================
    // FETCH LAWYER CASES
    // =================================================

    const fetchCases = async () => {

        try {

            setLoading(true);

            setError("");


            const response =
                await api.get(
                    "/lawyer-cases"
                );


            const fetchedCases =
                response.data?.cases ||
                response.data ||
                [];


            setCases(
                Array.isArray(fetchedCases)
                    ? fetchedCases
                    : []
            );

        } catch (err) {

            console.error(
                "Lawyer cases fetch error:",
                err
            );


            const message =
                err.response?.data?.message ||
                "Unable to load lawyer cases.";


            setError(message);

            toast.error(message);

        } finally {

            setLoading(false);

        }

    };


    // =================================================
    // INITIAL LOAD
    // =================================================

    useEffect(() => {

        fetchCases();

    }, []);


    // =================================================
    // STATISTICS
    // =================================================

    const totalCases =
        cases.length;


    const pendingCases =
        cases.filter(
            (item) =>
                item.status === "Pending"
        ).length;


    const acceptedCases =
        cases.filter(
            (item) =>
                item.status === "Accepted"
        ).length;


    const investigationCases =
        cases.filter(
            (item) =>
                item.status === "Investigation"
        ).length;


    const resolvedCases =
        cases.filter(
            (item) =>
                item.status === "Resolved"
        ).length;


    const rejectedCases =
        cases.filter(
            (item) =>
                item.status === "Rejected"
        ).length;


    const resolutionRate =
        totalCases > 0
            ? Math.round(
                (resolvedCases /
                    totalCases) *
                100
            )
            : 0;


    const recentCases =
        cases.slice(0, 5);


    // =================================================
    // LOADING SCREEN
    // =================================================

    if (loading) {

        return (

            <div className="min-h-screen bg-[#080808] text-white">

                <LawyerNavbar />

                <div className="min-h-[calc(100vh-73px)] flex items-center justify-center">

                    <div className="text-center">

                        <Loader2
                            size={35}
                            className="text-red-500 animate-spin mx-auto"
                        />

                        <p className="text-gray-400 text-sm mt-4">
                            Loading lawyer dashboard...
                        </p>

                    </div>

                </div>

            </div>

        );

    }


    // =================================================
    // MAIN LAYOUT
    // =================================================

    return (

        <div className="min-h-screen bg-[#080808] text-white">

            {/* ========================================= */}
            {/* LAWYER NAVBAR */}
            {/* ========================================= */}

            <LawyerNavbar />


            {/* ========================================= */}
            {/* NESTED ROUTES */}
            {/* ========================================= */}

            {isNestedPage ? (

                <main className="p-4 md:p-6 lg:p-8">

                    <Outlet />

                </main>

            ) : (

                /* ===================================== */
                /* MAIN DASHBOARD */
                /* ===================================== */

                <main className="p-4 md:p-6 lg:p-8">

                    <div className="max-w-7xl mx-auto">


                        {/* ================================= */}
                        {/* PAGE HEADER */}
                        {/* ================================= */}

                        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">

                            <div>

                                <div className="flex items-center gap-2 mb-2">

                                    <Scale
                                        size={18}
                                        className="text-red-500"
                                    />

                                    <span className="text-xs uppercase tracking-[0.2em] text-red-500 font-medium">
                                        Legal Dashboard
                                    </span>

                                </div>


                                <h1 className="text-2xl md:text-3xl font-bold text-white">
                                    Welcome, Lawyer
                                </h1>


                                <p className="text-sm text-gray-500 mt-2">
                                    Manage assigned cases, legal reports and client matters.
                                </p>

                            </div>


                            {/* REFRESH */}

                            <button
                                type="button"
                                onClick={fetchCases}
                                className="self-start md:self-auto px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-gray-300 hover:bg-white/[0.08] hover:border-red-500/30 transition-all duration-300"
                            >
                                Refresh Cases
                            </button>

                        </div>


                        {/* ================================= */}
                        {/* ERROR */}
                        {/* ================================= */}

                        {error && (

                            <div className="mb-6 p-4 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-start gap-3">

                                <AlertCircle
                                    size={20}
                                    className="text-red-500 mt-0.5 shrink-0"
                                />

                                <div>

                                    <p className="text-sm font-medium text-red-400">
                                        Unable to load cases
                                    </p>

                                    <p className="text-xs text-gray-500 mt-1">
                                        {error}
                                    </p>

                                </div>

                            </div>

                        )}


                        {/* ================================= */}
                        {/* STATISTICS */}
                        {/* ================================= */}

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">


                            <StatCard
                                title="Total Cases"
                                value={totalCases}
                                icon={BriefcaseBusiness}
                                description="All assigned legal cases"
                            />


                            <StatCard
                                title="Pending"
                                value={pendingCases}
                                icon={Clock3}
                                description="Cases awaiting action"
                            />


                            <StatCard
                                title="In Investigation"
                                value={investigationCases}
                                icon={TrendingUp}
                                description="Currently under review"
                            />


                            <StatCard
                                title="Resolved"
                                value={resolvedCases}
                                icon={CheckCircle2}
                                description={`${resolutionRate}% resolution rate`}
                            />

                        </div>


                        {/* ================================= */}
                        {/* SECONDARY STATS */}
                        {/* ================================= */}

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">


                            <div className="bg-[#111111] border border-white/10 rounded-2xl p-5">

                                <div className="flex items-center gap-3">

                                    <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center">

                                        <CheckCircle2
                                            size={19}
                                            className="text-blue-400"
                                        />

                                    </div>

                                    <div>

                                        <p className="text-xs text-gray-500">
                                            Accepted Cases
                                        </p>

                                        <p className="text-xl font-bold text-white mt-1">
                                            {acceptedCases}
                                        </p>

                                    </div>

                                </div>

                            </div>


                            <div className="bg-[#111111] border border-white/10 rounded-2xl p-5">

                                <div className="flex items-center gap-3">

                                    <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center">

                                        <AlertCircle
                                            size={19}
                                            className="text-red-400"
                                        />

                                    </div>

                                    <div>

                                        <p className="text-xs text-gray-500">
                                            Rejected Cases
                                        </p>

                                        <p className="text-xl font-bold text-white mt-1">
                                            {rejectedCases}
                                        </p>

                                    </div>

                                </div>

                            </div>


                            <div className="bg-[#111111] border border-white/10 rounded-2xl p-5">

                                <div className="flex items-center gap-3">

                                    <div className="w-10 h-10 rounded-xl bg-green-500/10 border border-green-500/20 flex items-center justify-center">

                                        <TrendingUp
                                            size={19}
                                            className="text-green-400"
                                        />

                                    </div>

                                    <div>

                                        <p className="text-xs text-gray-500">
                                            Resolution Rate
                                        </p>

                                        <p className="text-xl font-bold text-white mt-1">
                                            {resolutionRate}%
                                        </p>

                                    </div>

                                </div>

                            </div>

                        </div>


                        {/* ================================= */}
                        {/* RECENT CASES */}
                        {/* ================================= */}

                        <div className="bg-[#111111] border border-white/10 rounded-2xl overflow-hidden mb-8">


                            {/* HEADER */}

                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-5 md:px-6 py-5 border-b border-white/10">

                                <div>

                                    <h2 className="text-lg font-semibold text-white">
                                        Recent Cases
                                    </h2>

                                    <p className="text-xs text-gray-500 mt-1">
                                        Latest cases assigned to you
                                    </p>

                                </div>


                                <button
                                    type="button"
                                    onClick={() =>
                                        navigate(
                                            "/lawyer-dashboard/cases"
                                        )
                                    }
                                    className="text-xs text-red-500 hover:text-red-400 transition"
                                >
                                    View All Cases →
                                </button>

                            </div>


                            {/* CASE LIST */}

                            {recentCases.length === 0 ? (

                                <div className="py-14 text-center">

                                    <BriefcaseBusiness
                                        size={32}
                                        className="mx-auto text-gray-600"
                                    />

                                    <p className="text-sm text-gray-400 mt-4">
                                        No cases assigned yet.
                                    </p>

                                    <p className="text-xs text-gray-600 mt-1">
                                        New legal cases will appear here.
                                    </p>

                                </div>

                            ) : (

                                <div className="divide-y divide-white/[0.06]">

                                    {recentCases.map(
                                        (caseItem) => (

                                            <button
                                                key={
                                                    caseItem._id
                                                }
                                                type="button"
                                                onClick={() =>
                                                    navigate(
                                                        `/lawyer-dashboard/cases/${caseItem._id}`
                                                    )
                                                }
                                                className="w-full text-left px-5 md:px-6 py-4 hover:bg-white/[0.025] transition-all duration-300"
                                            >

                                                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">


                                                    {/* CASE INFO */}

                                                    <div className="min-w-0">

                                                        <div className="flex flex-wrap items-center gap-2">

                                                            <h3 className="text-sm font-medium text-white truncate max-w-[400px]">

                                                                {caseItem.title ||
                                                                    "Untitled Case"}

                                                            </h3>


                                                            <StatusBadge
                                                                status={
                                                                    caseItem.status
                                                                }
                                                            />

                                                        </div>


                                                        <p className="text-xs text-gray-500 mt-2 line-clamp-1">

                                                            {caseItem.description ||
                                                                "No case description available."}

                                                        </p>


                                                        <div className="flex flex-wrap items-center gap-3 mt-3">

                                                            <span className="text-[11px] text-gray-600 flex items-center gap-1">

                                                                <FileText
                                                                    size={12}
                                                                />

                                                                Case #
                                                                {caseItem._id?.slice(
                                                                    -8
                                                                )}

                                                            </span>


                                                            {caseItem.category && (

                                                                <span className="text-[11px] text-gray-600">

                                                                    {caseItem.category}

                                                                </span>

                                                            )}

                                                        </div>

                                                    </div>


                                                    {/* RIGHT */}

                                                    <div className="flex items-center gap-3 shrink-0">

                                                        <PriorityBadge
                                                            priority={
                                                                caseItem.priority
                                                            }
                                                        />

                                                        <span className="text-gray-600">
                                                            →
                                                        </span>

                                                    </div>

                                                </div>

                                            </button>

                                        )
                                    )}

                                </div>

                            )}

                        </div>


                        {/* ================================= */}
                        {/* QUICK ACTIONS */}
                        {/* ================================= */}

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">


                            {/* CASES */}

                            <button
                                type="button"
                                onClick={() =>
                                    navigate(
                                        "/lawyer-dashboard/cases"
                                    )
                                }
                                className="group text-left bg-[#111111] border border-white/10 rounded-2xl p-5 hover:border-red-500/30 hover:bg-[#131313] transition-all duration-300"
                            >

                                <div className="w-11 h-11 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center group-hover:bg-red-500/20 transition">

                                    <BriefcaseBusiness
                                        size={21}
                                        className="text-red-500"
                                    />

                                </div>


                                <h3 className="text-sm font-semibold text-white mt-4">
                                    Manage Cases
                                </h3>


                                <p className="text-xs text-gray-500 mt-1">
                                    Review and manage assigned legal cases.
                                </p>

                            </button>


                            {/* CLIENTS */}

                            <button
                                type="button"
                                onClick={() =>
                                    navigate(
                                        "/lawyer-dashboard/clients"
                                    )
                                }
                                className="group text-left bg-[#111111] border border-white/10 rounded-2xl p-5 hover:border-red-500/30 hover:bg-[#131313] transition-all duration-300"
                            >

                                <div className="w-11 h-11 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-center group-hover:border-red-500/30 transition">

                                    <Users
                                        size={21}
                                        className="text-gray-300 group-hover:text-red-500 transition"
                                    />

                                </div>


                                <h3 className="text-sm font-semibold text-white mt-4">
                                    Clients
                                </h3>


                                <p className="text-xs text-gray-500 mt-1">
                                    View clients and their legal matters.
                                </p>

                            </button>


                            {/* REPORTS */}

                            <button
                                type="button"
                                onClick={() =>
                                    navigate(
                                        "/lawyer-dashboard/reports"
                                    )
                                }
                                className="group text-left bg-[#111111] border border-white/10 rounded-2xl p-5 hover:border-red-500/30 hover:bg-[#131313] transition-all duration-300"
                            >

                                <div className="w-11 h-11 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-center group-hover:border-red-500/30 transition">

                                    <FileText
                                        size={21}
                                        className="text-gray-300 group-hover:text-red-500 transition"
                                    />

                                </div>


                                <h3 className="text-sm font-semibold text-white mt-4">
                                    Legal Reports
                                </h3>


                                <p className="text-xs text-gray-500 mt-1">
                                    Prepare and manage legal reports.
                                </p>

                            </button>

                        </div>


                        {/* ================================= */}
                        {/* PERFORMANCE */}
                        {/* ================================= */}

                        <div className="bg-[#111111] border border-white/10 rounded-2xl p-5 md:p-6">

                            <div className="flex items-center gap-3 mb-6">

                                <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center">

                                    <TrendingUp
                                        size={19}
                                        className="text-red-500"
                                    />

                                </div>


                                <div>

                                    <h2 className="text-base font-semibold text-white">
                                        Case Performance
                                    </h2>

                                    <p className="text-xs text-gray-500 mt-1">
                                        Overview of your current case workload
                                    </p>

                                </div>

                            </div>


                            <div className="space-y-5">


                                {/* RESOLUTION */}

                                <div>

                                    <div className="flex items-center justify-between mb-2">

                                        <span className="text-xs text-gray-400">
                                            Resolution Rate
                                        </span>

                                        <span className="text-xs text-white font-medium">
                                            {resolutionRate}%
                                        </span>

                                    </div>


                                    <div className="h-2 bg-white/[0.05] rounded-full overflow-hidden">

                                        <div
                                            className="h-full bg-red-500 rounded-full transition-all duration-700"
                                            style={{
                                                width: `${resolutionRate}%`
                                            }}
                                        />

                                    </div>

                                </div>


                                {/* ACTIVE CASES */}

                                <div>

                                    <div className="flex items-center justify-between mb-2">

                                        <span className="text-xs text-gray-400">
                                            Active Cases
                                        </span>

                                        <span className="text-xs text-white font-medium">
                                            {totalCases -
                                                resolvedCases -
                                                rejectedCases}
                                        </span>

                                    </div>


                                    <div className="h-2 bg-white/[0.05] rounded-full overflow-hidden">

                                        <div
                                            className="h-full bg-white/40 rounded-full transition-all duration-700"
                                            style={{
                                                width: `${
                                                    totalCases > 0
                                                        ? Math.min(
                                                            100,
                                                            ((totalCases -
                                                                resolvedCases -
                                                                rejectedCases) /
                                                                totalCases) *
                                                            100
                                                        )
                                                        : 0
                                                }%`
                                            }}
                                        />

                                    </div>

                                </div>

                            </div>

                        </div>

                    </div>

                </main>

            )}

        </div>

    );

};


export default LawyerDashboard;