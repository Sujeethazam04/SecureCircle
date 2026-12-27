import React, {
    useEffect,
    useMemo,
    useState
} from "react";

import {
    AlertCircle,
    BriefcaseBusiness,
    CalendarDays,
    CheckCircle2,
    Clock3,
    FileText,
    Filter,
    Loader2,
    RefreshCw,
    Search,
    ShieldCheck,
    UserRound,
    XCircle,
    ChevronRight
} from "lucide-react";

import { useNavigate } from "react-router-dom";

import { toast } from "react-hot-toast";

import api from "../../api/axios";


// =====================================================
// STATUS CONFIG
// =====================================================

const STATUS_CONFIG = {
    Pending: {
        label: "Pending Review",
        className:
            "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
        icon: Clock3
    },

    Accepted: {
        label: "Accepted",
        className:
            "bg-green-500/10 text-green-400 border-green-500/20",
        icon: CheckCircle2
    },

    "Under Investigation": {
        label: "Under Investigation",
        className:
            "bg-blue-500/10 text-blue-400 border-blue-500/20",
        icon: ShieldCheck
    },

    Resolved: {
        label: "Resolved",
        className:
            "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
        icon: CheckCircle2
    },

    Rejected: {
        label: "Rejected",
        className:
            "bg-red-500/10 text-red-400 border-red-500/20",
        icon: XCircle
    }
};


// =====================================================
// PRIORITY CONFIG
// =====================================================

const PRIORITY_CONFIG = {
    Low: {
        className: "text-gray-400",
        dot: "bg-gray-400"
    },

    Medium: {
        className: "text-yellow-400",
        dot: "bg-yellow-400"
    },

    High: {
        className: "text-orange-400",
        dot: "bg-orange-400"
    },

    Emergency: {
        className: "text-red-500",
        dot: "bg-red-500"
    }
};


// =====================================================
// HELPERS
// =====================================================

const getCaseId = (id) => {
    if (!id) {
        return "N/A";
    }

    return `SC-${String(id)
        .slice(-8)
        .toUpperCase()}`;
};


const formatDate = (date) => {
    if (!date) {
        return "N/A";
    }

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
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


const getClientName = (caseItem) => {
    return (
        caseItem?.complainant?.name ||
        caseItem?.user?.name ||
        caseItem?.complainantName ||
        "Unknown Client"
    );
};


const getClientEmail = (caseItem) => {
    return (
        caseItem?.complainant?.email ||
        caseItem?.user?.email ||
        caseItem?.complainantEmail ||
        "No email available"
    );
};


// =====================================================
// STATUS BADGE
// =====================================================

const StatusBadge = ({ status }) => {

    const config =
        STATUS_CONFIG[status] ||
        STATUS_CONFIG.Pending;

    const Icon = config.icon;

    return (
        <span
            className={`
                inline-flex
                items-center
                gap-1.5
                px-2.5
                py-1
                rounded-full
                border
                text-[11px]
                font-medium
                ${config.className}
            `}
        >
            <Icon size={12} />

            {config.label}
        </span>
    );
};


// =====================================================
// PRIORITY BADGE
// =====================================================

const PriorityBadge = ({ priority }) => {

    const config =
        PRIORITY_CONFIG[priority] ||
        PRIORITY_CONFIG.Medium;

    return (
        <span
            className={`
                inline-flex
                items-center
                gap-2
                text-xs
                font-medium
                ${config.className}
            `}
        >
            <span
                className={`
                    w-1.5
                    h-1.5
                    rounded-full
                    ${config.dot}
                `}
            />

            {priority || "Medium"}
        </span>
    );
};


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
        <div
            className="
                bg-[#0b0b0b]
                border
                border-white/10
                rounded-2xl
                p-5
                hover:border-white/15
                transition
            "
        >

            <div className="flex items-start justify-between">

                <div>

                    <p className="text-xs text-gray-500">
                        {title}
                    </p>

                    <h3 className="text-2xl font-semibold text-white mt-2">
                        {value}
                    </h3>

                    <p className="text-[11px] text-gray-500 mt-1">
                        {description}
                    </p>

                </div>

                <div
                    className="
                        w-10
                        h-10
                        rounded-xl
                        bg-red-500/10
                        border
                        border-red-500/10
                        flex
                        items-center
                        justify-center
                    "
                >
                    <Icon
                        size={18}
                        className="text-red-500"
                    />
                </div>

            </div>

        </div>
    );
};


// =====================================================
// CASE CARD
// =====================================================

const CaseCard = ({
    caseItem,
    onOpen
}) => {

    const status =
        caseItem?.status || "Pending";

    const priority =
        caseItem?.priority || "Medium";

    const clientName =
        getClientName(caseItem);

    const clientEmail =
        getClientEmail(caseItem);

    const caseTitle =
        caseItem?.title ||
        "Untitled Case";

    const category =
        caseItem?.category ||
        "General";

    const createdAt =
        caseItem?.createdAt;

    const isPending =
        status === "Pending";

    const isClosed =
        status === "Resolved" ||
        status === "Rejected";

    let actionText = "Open Case";

    if (isPending) {
        actionText = "Review Case";
    }

    if (isClosed) {
        actionText = "View Case";
    }

    return (
        <div
            className="
                group
                bg-[#0b0b0b]
                border
                border-white/10
                rounded-2xl
                p-5
                hover:border-white/20
                hover:bg-[#0d0d0d]
                transition-all
                duration-200
            "
        >

            {/* ========================================= */}
            {/* TOP ROW */}
            {/* ========================================= */}

            <div
                className="
                    flex
                    flex-col
                    sm:flex-row
                    sm:items-start
                    sm:justify-between
                    gap-4
                "
            >

                <div className="min-w-0">

                    <div
                        className="
                            flex
                            flex-wrap
                            items-center
                            gap-2
                            mb-2
                        "
                    >

                        <span
                            className="
                                text-[11px]
                                font-mono
                                text-gray-500
                            "
                        >
                            {getCaseId(caseItem?._id)}
                        </span>

                        <StatusBadge
                            status={status}
                        />

                    </div>

                    <h3
                        className="
                            text-base
                            font-semibold
                            text-white
                            truncate
                        "
                    >
                        {caseTitle}
                    </h3>

                    <p
                        className="
                            text-xs
                            text-gray-500
                            mt-1
                        "
                    >
                        {category}
                    </p>

                </div>

                <div className="shrink-0">

                    <PriorityBadge
                        priority={priority}
                    />

                </div>

            </div>


            {/* ========================================= */}
            {/* DESCRIPTION */}
            {/* ========================================= */}

            <div className="mt-4">

                <p
                    className="
                        text-sm
                        leading-6
                        text-gray-400
                        line-clamp-2
                    "
                >
                    {caseItem?.description ||
                        "No case description available."}
                </p>

            </div>


            {/* ========================================= */}
            {/* CASE META */}
            {/* ========================================= */}

            <div
                className="
                    grid
                    grid-cols-1
                    sm:grid-cols-3
                    gap-3
                    mt-5
                    pt-4
                    border-t
                    border-white/10
                "
            >

                <div
                    className="
                        flex
                        items-center
                        gap-2
                        min-w-0
                    "
                >

                    <UserRound
                        size={15}
                        className="text-gray-500 shrink-0"
                    />

                    <div className="min-w-0">

                        <p className="text-[10px] text-gray-600">
                            Client
                        </p>

                        <p
                            className="
                                text-xs
                                text-gray-300
                                truncate
                            "
                        >
                            {clientName}
                        </p>

                    </div>

                </div>


                <div
                    className="
                        flex
                        items-center
                        gap-2
                        min-w-0
                    "
                >

                    <FileText
                        size={15}
                        className="text-gray-500 shrink-0"
                    />

                    <div className="min-w-0">

                        <p className="text-[10px] text-gray-600">
                            Category
                        </p>

                        <p
                            className="
                                text-xs
                                text-gray-300
                                truncate
                            "
                        >
                            {category}
                        </p>

                    </div>

                </div>


                <div
                    className="
                        flex
                        items-center
                        gap-2
                        min-w-0
                    "
                >

                    <CalendarDays
                        size={15}
                        className="text-gray-500 shrink-0"
                    />

                    <div className="min-w-0">

                        <p className="text-[10px] text-gray-600">
                            Created
                        </p>

                        <p
                            className="
                                text-xs
                                text-gray-300
                                truncate
                            "
                        >
                            {formatDate(createdAt)}
                        </p>

                    </div>

                </div>

            </div>


            {/* ========================================= */}
            {/* CLIENT EMAIL */}
            {/* ========================================= */}

            <div
                className="
                    mt-4
                    px-3
                    py-2.5
                    rounded-xl
                    bg-white/[0.025]
                    border
                    border-white/[0.06]
                "
            >

                <p
                    className="
                        text-[11px]
                        text-gray-500
                        truncate
                    "
                >
                    {clientEmail}
                </p>

            </div>


            {/* ========================================= */}
            {/* ACTION */}
            {/* ========================================= */}

            <div
                className="
                    flex
                    items-center
                    justify-between
                    gap-3
                    mt-5
                "
            >

                <div className="flex items-center gap-2">

                    {caseItem?.caseSource && (
                        <span
                            className="
                                text-[10px]
                                px-2
                                py-1
                                rounded-md
                                bg-white/5
                                border
                                border-white/5
                                text-gray-500
                            "
                        >
                            {caseItem.caseSource}
                        </span>
                    )}

                </div>

                <button
                    type="button"
                    onClick={() =>
                        onOpen(caseItem?._id)
                    }
                    className="
                        inline-flex
                        items-center
                        gap-2
                        px-4
                        py-2
                        rounded-xl
                        bg-white
                        text-black
                        text-xs
                        font-semibold
                        hover:bg-gray-200
                        transition
                        group-hover:gap-2.5
                    "
                >

                    {actionText}

                    <ChevronRight
                        size={14}
                    />

                </button>

            </div>

        </div>
    );
};


// =====================================================
// LOADING STATE
// =====================================================

const LoadingState = () => {

    return (
        <div
            className="
                min-h-[420px]
                flex
                flex-col
                items-center
                justify-center
                text-center
            "
        >

            <div
                className="
                    w-12
                    h-12
                    rounded-2xl
                    bg-red-500/10
                    flex
                    items-center
                    justify-center
                    mb-4
                "
            >

                <Loader2
                    size={22}
                    className="
                        text-red-500
                        animate-spin
                    "
                />

            </div>

            <p className="text-sm text-gray-300">
                Loading your cases...
            </p>

            <p className="text-xs text-gray-600 mt-1">
                Please wait a moment
            </p>

        </div>
    );
};


// =====================================================
// EMPTY STATE
// =====================================================

const EmptyState = ({
    hasFilters,
    onClear
}) => {

    return (
        <div
            className="
                min-h-[360px]
                flex
                flex-col
                items-center
                justify-center
                text-center
                border
                border-dashed
                border-white/10
                rounded-2xl
                bg-[#0a0a0a]
            "
        >

            <div
                className="
                    w-14
                    h-14
                    rounded-2xl
                    bg-white/5
                    flex
                    items-center
                    justify-center
                    mb-4
                "
            >

                <BriefcaseBusiness
                    size={24}
                    className="text-gray-500"
                />

            </div>

            <h3 className="text-sm font-semibold text-white">
                {hasFilters
                    ? "No matching cases"
                    : "No cases assigned"}
            </h3>

            <p className="text-xs text-gray-600 mt-2 max-w-sm">
                {hasFilters
                    ? "Try changing your search or filters to see more cases."
                    : "Cases assigned to you will appear here."}
            </p>

            {hasFilters && (
                <button
                    type="button"
                    onClick={onClear}
                    className="
                        mt-5
                        px-4
                        py-2
                        rounded-xl
                        border
                        border-white/10
                        text-xs
                        text-gray-300
                        hover:bg-white/5
                        transition
                    "
                >
                    Clear Filters
                </button>
            )}

        </div>
    );
};


// =====================================================
// LAWYER CASES
// =====================================================

const LawyerCases = () => {

    const navigate = useNavigate();


    // =================================================
    // STATE
    // =================================================

    const [cases, setCases] = useState([]);

    const [loading, setLoading] =
        useState(true);

    const [refreshing, setRefreshing] =
        useState(false);

    const [searchQuery, setSearchQuery] =
        useState("");

    const [statusFilter, setStatusFilter] =
        useState("All");

    const [priorityFilter, setPriorityFilter] =
        useState("All");


    // =================================================
    // FETCH CASES
    // =================================================

    const fetchCases = async (
        showRefresh = false
    ) => {

        try {

            if (showRefresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            const response =
                await api.get(
                    "/lawyer-cases/"
                );

            if (
                response.data?.success
            ) {

                setCases(
                    Array.isArray(
                        response.data.complaints
                    )
                        ? response.data.complaints
                        : Array.isArray(
                            response.data.cases
                        )
                            ? response.data.cases
                            : []
                );

            } else {

                setCases([]);

                toast.error(
                    response.data?.message ||
                    "Failed to load lawyer cases."
                );
            }

        } catch (error) {

            console.error(
                "LAWYER CASES ERROR:",
                error
            );

            setCases([]);

            toast.error(
                error?.response?.data?.message ||
                "Failed to load lawyer cases."
            );

        } finally {

            setLoading(false);
            setRefreshing(false);
        }
    };


    // =================================================
    // INITIAL LOAD
    // =================================================

    useEffect(() => {

        fetchCases();

    }, []);


    // =================================================
    // FILTER CASES
    // =================================================

    const filteredCases = useMemo(() => {

        const query =
            searchQuery
                .trim()
                .toLowerCase();

        return cases.filter(
            (caseItem) => {

                const title =
                    caseItem?.title ||
                    "";

                const description =
                    caseItem?.description ||
                    "";

                const category =
                    caseItem?.category ||
                    "";

                const clientName =
                    getClientName(
                        caseItem
                    );

                const clientEmail =
                    getClientEmail(
                        caseItem
                    );

                const caseId =
                    getCaseId(
                        caseItem?._id
                    );

                const matchesSearch =
                    !query ||
                    title
                        .toLowerCase()
                        .includes(query) ||
                    description
                        .toLowerCase()
                        .includes(query) ||
                    category
                        .toLowerCase()
                        .includes(query) ||
                    clientName
                        .toLowerCase()
                        .includes(query) ||
                    clientEmail
                        .toLowerCase()
                        .includes(query) ||
                    caseId
                        .toLowerCase()
                        .includes(query);

                const matchesStatus =
                    statusFilter === "All" ||
                    caseItem?.status ===
                        statusFilter;

                const matchesPriority =
                    priorityFilter === "All" ||
                    caseItem?.priority ===
                        priorityFilter;

                return (
                    matchesSearch &&
                    matchesStatus &&
                    matchesPriority
                );
            }
        );

    }, [
        cases,
        searchQuery,
        statusFilter,
        priorityFilter
    ]);


    // =================================================
    // STATISTICS
    // =================================================

    const stats = useMemo(() => {

        return {
            total: cases.length,

            pending:
                cases.filter(
                    (item) =>
                        item?.status ===
                        "Pending"
                ).length,

            active:
                cases.filter(
                    (item) =>
                        item?.status ===
                            "Accepted" ||
                        item?.status ===
                            "Under Investigation"
                ).length,

            resolved:
                cases.filter(
                    (item) =>
                        item?.status ===
                        "Resolved"
                ).length
        };

    }, [cases]);


    // =================================================
    // CLEAR FILTERS
    // =================================================

    const clearFilters = () => {

        setSearchQuery("");
        setStatusFilter("All");
        setPriorityFilter("All");
    };


    const hasFilters =
        Boolean(
            searchQuery ||
            statusFilter !== "All" ||
            priorityFilter !== "All"
        );


    // =================================================
    // OPEN CASE
    // =================================================

    const handleOpenCase = (id) => {

        if (!id) {

            toast.error(
                "Invalid case ID."
            );

            return;
        }

        navigate(
            `/lawyer-dashboard/cases/${id}`
        );
    };


    // =================================================
    // RENDER
    // =================================================

    return (
        <div
            className="
                min-h-full
                bg-[#050505]
                text-white
                p-4
                sm:p-6
                lg:p-8
            "
        >

            <div
                className="
                    max-w-7xl
                    mx-auto
                "
            >

                {/* ===================================== */}
                {/* HEADER */}
                {/* ===================================== */}

                <div
                    className="
                        flex
                        flex-col
                        lg:flex-row
                        lg:items-end
                        lg:justify-between
                        gap-5
                        mb-7
                    "
                >

                    <div>

                        <div
                            className="
                                flex
                                items-center
                                gap-2
                                text-xs
                                text-red-500
                                font-medium
                                mb-2
                            "
                        >

                            <ScaleIcon />

                            LEGAL WORKSPACE

                        </div>

                        <h1
                            className="
                                text-2xl
                                sm:text-3xl
                                font-semibold
                                tracking-tight
                            "
                        >
                            My Cases
                        </h1>

                        <p
                            className="
                                text-sm
                                text-gray-500
                                mt-2
                                max-w-xl
                            "
                        >
                            Review assigned cases,
                            manage ongoing legal work,
                            and track case progress.
                        </p>

                    </div>


                    <button
                        type="button"
                        onClick={() =>
                            fetchCases(true)
                        }
                        disabled={refreshing}
                        className="
                            inline-flex
                            items-center
                            justify-center
                            gap-2
                            px-4
                            py-2.5
                            rounded-xl
                            border
                            border-white/10
                            bg-white/[0.03]
                            text-xs
                            text-gray-300
                            hover:bg-white/[0.06]
                            disabled:opacity-50
                            transition
                        "
                    >

                        <RefreshCw
                            size={15}
                            className={
                                refreshing
                                    ? "animate-spin"
                                    : ""
                            }
                        />

                        Refresh

                    </button>

                </div>


                {/* ===================================== */}
                {/* STATS */}
                {/* ===================================== */}

                <div
                    className="
                        grid
                        grid-cols-1
                        sm:grid-cols-2
                        xl:grid-cols-4
                        gap-4
                        mb-7
                    "
                >

                    <StatCard
                        title="Total Cases"
                        value={stats.total}
                        icon={BriefcaseBusiness}
                        description="All assigned cases"
                    />

                    <StatCard
                        title="Pending Review"
                        value={stats.pending}
                        icon={Clock3}
                        description="Awaiting your action"
                    />

                    <StatCard
                        title="Active Cases"
                        value={stats.active}
                        icon={ShieldCheck}
                        description="Accepted or investigating"
                    />

                    <StatCard
                        title="Resolved"
                        value={stats.resolved}
                        icon={CheckCircle2}
                        description="Successfully closed"
                    />

                </div>


                {/* ===================================== */}
                {/* FILTER BAR */}
                {/* ===================================== */}

                <div
                    className="
                        bg-[#0b0b0b]
                        border
                        border-white/10
                        rounded-2xl
                        p-4
                        mb-5
                    "
                >

                    <div
                        className="
                            flex
                            flex-col
                            xl:flex-row
                            gap-3
                        "
                    >

                        {/* SEARCH */}

                        <div
                            className="
                                relative
                                flex-1
                            "
                        >

                            <Search
                                size={17}
                                className="
                                    absolute
                                    left-3.5
                                    top-1/2
                                    -translate-y-1/2
                                    text-gray-600
                                "
                            />

                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(event) =>
                                    setSearchQuery(
                                        event.target.value
                                    )
                                }
                                placeholder="
                                    Search by case,
                                    client or category...
                                "
                                className="
                                    w-full
                                    h-11
                                    pl-10
                                    pr-10
                                    rounded-xl
                                    bg-[#070707]
                                    border
                                    border-white/10
                                    text-sm
                                    text-white
                                    placeholder:text-gray-600
                                    outline-none
                                    focus:border-red-500/30
                                    transition
                                "
                            />

                            {searchQuery && (
                                <button
                                    type="button"
                                    onClick={() =>
                                        setSearchQuery("")
                                    }
                                    className="
                                        absolute
                                        right-3
                                        top-1/2
                                        -translate-y-1/2
                                        text-gray-600
                                        hover:text-white
                                    "
                                >
                                    <XCircle size={16} />
                                </button>
                            )}

                        </div>


                        {/* FILTERS */}

                        <div
                            className="
                                flex
                                flex-col
                                sm:flex-row
                                gap-3
                            "
                        >

                            <div className="relative">

                                <Filter
                                    size={14}
                                    className="
                                        absolute
                                        left-3
                                        top-1/2
                                        -translate-y-1/2
                                        text-gray-600
                                        pointer-events-none
                                    "
                                />

                                <select
                                    value={statusFilter}
                                    onChange={(event) =>
                                        setStatusFilter(
                                            event.target.value
                                        )
                                    }
                                    className="
                                        h-11
                                        w-full
                                        sm:w-48
                                        pl-9
                                        pr-8
                                        rounded-xl
                                        bg-[#070707]
                                        border
                                        border-white/10
                                        text-xs
                                        text-gray-300
                                        outline-none
                                        focus:border-red-500/30
                                        appearance-none
                                    "
                                >

                                    <option value="All">
                                        All Status
                                    </option>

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


                            <select
                                value={priorityFilter}
                                onChange={(event) =>
                                    setPriorityFilter(
                                        event.target.value
                                    )
                                }
                                className="
                                    h-11
                                    w-full
                                    sm:w-40
                                    px-3
                                    rounded-xl
                                    bg-[#070707]
                                    border
                                    border-white/10
                                    text-xs
                                    text-gray-300
                                    outline-none
                                    focus:border-red-500/30
                                "
                            >

                                <option value="All">
                                    All Priority
                                </option>

                                <option value="Low">
                                    Low
                                </option>

                                <option value="Medium">
                                    Medium
                                </option>

                                <option value="High">
                                    High
                                </option>

                                <option value="Emergency">
                                    Emergency
                                </option>

                            </select>

                        </div>

                    </div>


                    {/* FILTER SUMMARY */}

                    <div
                        className="
                            flex
                            flex-wrap
                            items-center
                            justify-between
                            gap-2
                            mt-3
                            px-1
                        "
                    >

                        <p
                            className="
                                text-[11px]
                                text-gray-600
                            "
                        >
                            Showing{" "}
                            <span className="text-gray-400">
                                {filteredCases.length}
                            </span>{" "}
                            of{" "}
                            <span className="text-gray-400">
                                {cases.length}
                            </span>{" "}
                            cases
                        </p>

                        {hasFilters && (
                            <button
                                type="button"
                                onClick={clearFilters}
                                className="
                                    text-[11px]
                                    text-red-400
                                    hover:text-red-300
                                "
                            >
                                Clear filters
                            </button>
                        )}

                    </div>

                </div>


                {/* ===================================== */}
                {/* CASE LIST */}
                {/* ===================================== */}

                {loading ? (
                    <LoadingState />
                ) : filteredCases.length === 0 ? (
                    <EmptyState
                        hasFilters={hasFilters}
                        onClear={clearFilters}
                    />
                ) : (

                    <div
                        className="
                            grid
                            grid-cols-1
                            lg:grid-cols-2
                            gap-4
                        "
                    >

                        {filteredCases.map(
                            (caseItem) => (

                                <CaseCard
                                    key={
                                        caseItem?._id
                                    }
                                    caseItem={
                                        caseItem
                                    }
                                    onOpen={
                                        handleOpenCase
                                    }
                                />

                            )
                        )}

                    </div>

                )}

            </div>

        </div>
    );
};


// =====================================================
// SCALE ICON WRAPPER
// =====================================================

const ScaleIcon = () => {

    return (
        <BriefcaseBusiness
            size={14}
        />
    );
};


export default LawyerCases;