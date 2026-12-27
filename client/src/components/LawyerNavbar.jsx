import React, { useEffect, useState } from "react";

import {
    Bell,
    BriefcaseBusiness,
    Check,
    CheckCheck,
    FileText,
    LayoutDashboard,
    LogOut,
    Menu,
    Scale,
    UserCircle,
    Users,
    X
} from "lucide-react";

import {
    useLocation,
    useNavigate
} from "react-router-dom";

import { toast } from "react-hot-toast";

import api from "../api/axios";


// =====================================================
// LAWYER NAVBAR
// =====================================================

const LawyerNavbar = () => {

    const navigate = useNavigate();
    const location = useLocation();


    // =================================================
    // STATES
    // =================================================

    const [notifications, setNotifications] = useState([]);

    const [showNotifications, setShowNotifications] =
        useState(false);

    const [showMobileMenu, setShowMobileMenu] =
        useState(false);

    const [loadingNotifications, setLoadingNotifications] =
        useState(false);


    // =================================================
    // NAVIGATION ITEMS
    // =================================================

    const navigationItems = [

        {
            label: "Dashboard",
            path: "/lawyer-dashboard",
            icon: LayoutDashboard
        },

        {
            label: "Cases",
            path: "/lawyer-dashboard/cases",
            icon: BriefcaseBusiness
        },

        {
            label: "Clients",
            path: "/lawyer-dashboard/clients",
            icon: Users
        },

        {
            label: "Reports",
            path: "/lawyer-dashboard/reports",
            icon: FileText
        },

        {
            label: "Profile",
            path: "/lawyer-dashboard/profile",
            icon: UserCircle
        }

    ];


    // =================================================
    // UNREAD COUNT
    // =================================================

    const unreadCount =
        notifications.filter(
            (notification) =>
                !notification.isRead
        ).length;


    // =================================================
    // ACTIVE ROUTE
    // =================================================

    const isActiveRoute = (path) => {

        if (path === "/lawyer-dashboard") {

            return (
                location.pathname ===
                "/lawyer-dashboard"
            );

        }

        return location.pathname.startsWith(path);

    };


    // =================================================
    // FETCH NOTIFICATIONS
    // =================================================

    const fetchNotifications = async () => {

        try {

            setLoadingNotifications(true);

            const response =
                await api.get(
                    "/notifications"
                );

            const fetchedNotifications =
                response.data?.notifications ||
                response.data ||
                [];

            setNotifications(
                Array.isArray(fetchedNotifications)
                    ? fetchedNotifications
                    : []
            );

        } catch (error) {

            console.error(
                "Lawyer notification fetch error:",
                error
            );

        } finally {

            setLoadingNotifications(false);

        }

    };


    // =================================================
    // INITIAL LOAD
    // =================================================

    useEffect(() => {

        fetchNotifications();

    }, []);


    // =================================================
    // CLOSE MOBILE MENU ON ROUTE CHANGE
    // =================================================

    useEffect(() => {

        setShowMobileMenu(false);

    }, [location.pathname]);


    // =================================================
    // MARK ONE AS READ
    // =================================================

    const markAsRead = async (id) => {

        if (!id) {
            return;
        }

        try {

            await api.put(
                `/notifications/${id}/read`
            );

            setNotifications(
                (previousNotifications) =>
                    previousNotifications.map(
                        (notification) =>
                            notification._id === id
                                ? {
                                    ...notification,
                                    isRead: true
                                }
                                : notification
                    )
            );

        } catch (error) {

            console.error(
                "Mark notification read error:",
                error
            );

        }

    };


    // =================================================
    // MARK ALL AS READ
    // =================================================

    const markAllAsRead = async () => {

        if (unreadCount === 0) {
            return;
        }

        try {

            await api.put(
                "/notifications/read-all"
            );

            setNotifications(
                (previousNotifications) =>
                    previousNotifications.map(
                        (notification) => ({
                            ...notification,
                            isRead: true
                        })
                    )
            );

            toast.success(
                "All notifications marked as read."
            );

        } catch (error) {

            console.error(
                "Mark all notifications error:",
                error
            );

            toast.error(
                "Unable to mark notifications as read."
            );

        }

    };


    // =================================================
    // HANDLE NOTIFICATION CLICK
    // =================================================

    const handleNotificationClick = async (
        notification
    ) => {

        if (!notification) {
            return;
        }

        if (!notification.isRead) {

            await markAsRead(
                notification._id
            );

        }

    };


    // =================================================
    // LOGOUT
    // =================================================

    const handleLogout = () => {

        localStorage.removeItem(
            "token"
        );

        localStorage.removeItem(
            "user"
        );

        toast.success(
            "Logged out successfully."
        );

        navigate(
            "/login"
        );

    };


    // =================================================
    // FORMAT DATE
    // =================================================

    const formatDate = (date) => {

        if (!date) {
            return "";
        }

        const notificationDate =
            new Date(date);

        if (
            Number.isNaN(
                notificationDate.getTime()
            )
        ) {
            return "";
        }

        return notificationDate.toLocaleString(
            "en-IN",
            {
                day: "2-digit",
                month: "short",
                hour: "2-digit",
                minute: "2-digit"
            }
        );

    };


    // =================================================
    // NOTIFICATION ICON
    // =================================================

    const getNotificationIcon = (type) => {

        switch (type) {

            case "COMPLAINT":
                return "📄";

            case "COMPLAINT_STATUS":
                return "🔄";

            case "COMPLAINT_ASSIGNED":
                return "📌";

            case "POLICE_ASSIGNED":
                return "👮";

            case "SOS":
                return "🚨";

            case "GENERAL":
                return "🔔";

            default:
                return "🔔";

        }

    };


    // =================================================
    // NAVIGATION
    // =================================================

    const handleNavigation = (path) => {

        navigate(path);

        setShowMobileMenu(false);

    };


    return (

        <header className="sticky top-0 z-50 w-full bg-[#0d0d0d]/95 backdrop-blur-xl border-b border-white/10">

            {/* ================================================= */}
            {/* MAIN NAVBAR */}
            {/* ================================================= */}

            <div className="flex items-center justify-between px-4 md:px-6 lg:px-8 py-3">


                {/* ================================================= */}
                {/* BRAND */}
                {/* ================================================= */}

                <button
                    type="button"
                    onClick={() =>
                        handleNavigation(
                            "/lawyer-dashboard"
                        )
                    }
                    className="flex items-center gap-3 group shrink-0"
                >

                    <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center group-hover:bg-red-500/20 group-hover:border-red-500/40 transition-all duration-300">

                        <Scale
                            size={21}
                            className="text-red-500"
                        />

                    </div>


                    <div className="text-left">

                        <h1 className="text-lg md:text-xl font-bold tracking-tight">

                            <span className="text-white">
                                Secure
                            </span>

                            <span className="text-red-500">
                                Circle
                            </span>

                        </h1>

                        <p className="text-[9px] md:text-[10px] text-gray-500 uppercase tracking-[0.18em]">
                            Lawyer Portal
                        </p>

                    </div>

                </button>


                {/* ================================================= */}
                {/* DESKTOP NAVIGATION */}
                {/* ================================================= */}

                <nav className="hidden lg:flex items-center gap-1 ml-8 mr-auto">

                    {navigationItems.map(
                        (item) => {

                            const Icon =
                                item.icon;

                            const active =
                                isActiveRoute(
                                    item.path
                                );

                            return (

                                <button
                                    key={
                                        item.path
                                    }
                                    type="button"
                                    onClick={() =>
                                        handleNavigation(
                                            item.path
                                        )
                                    }
                                    className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm transition-all duration-300 ${
                                        active
                                            ? "bg-red-500/10 text-red-400 border border-red-500/20"
                                            : "text-gray-400 border border-transparent hover:text-white hover:bg-white/[0.04]"
                                    }`}
                                >

                                    <Icon
                                        size={16}
                                    />

                                    {item.label}

                                </button>

                            );

                        }
                    )}

                </nav>


                {/* ================================================= */}
                {/* RIGHT ACTIONS */}
                {/* ================================================= */}

                <div className="flex items-center gap-2 md:gap-3">


                    {/* ================================================= */}
                    {/* MOBILE MENU */}
                    {/* ================================================= */}

                    <button
                        type="button"
                        onClick={() =>
                            setShowMobileMenu(
                                (previous) =>
                                    !previous
                            )
                        }
                        className="lg:hidden w-10 h-10 rounded-xl bg-white/[0.03] border border-white/10 flex items-center justify-center hover:bg-white/[0.07] hover:border-red-500/30 transition-all duration-300"
                        title="Menu"
                    >

                        {showMobileMenu ? (

                            <X
                                size={19}
                                className="text-gray-300"
                            />

                        ) : (

                            <Menu
                                size={19}
                                className="text-gray-300"
                            />

                        )}

                    </button>


                    {/* ================================================= */}
                    {/* NOTIFICATIONS */}
                    {/* ================================================= */}

                    <div className="relative">

                        <button
                            type="button"
                            onClick={() =>
                                setShowNotifications(
                                    (previous) =>
                                        !previous
                                )
                            }
                            className="relative w-10 h-10 rounded-xl bg-white/[0.03] border border-white/10 flex items-center justify-center hover:bg-white/[0.07] hover:border-red-500/30 transition-all duration-300"
                            title="Notifications"
                        >

                            <Bell
                                size={19}
                                className={
                                    unreadCount > 0
                                        ? "text-red-500"
                                        : "text-gray-300"
                                }
                            />

                            {unreadCount > 0 && (

                                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center border-2 border-[#0d0d0d]">

                                    {unreadCount > 99
                                        ? "99+"
                                        : unreadCount}

                                </span>

                            )}

                        </button>


                        {/* ================================================= */}
                        {/* NOTIFICATION DROPDOWN */}
                        {/* ================================================= */}

                        {showNotifications && (

                            <div className="absolute right-0 mt-3 w-[360px] max-w-[calc(100vw-24px)] bg-[#111111] border border-white/10 rounded-2xl shadow-2xl overflow-hidden">


                                {/* HEADER */}

                                <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">

                                    <div>

                                        <h3 className="text-sm font-semibold text-white">
                                            Notifications
                                        </h3>

                                        <p className="text-[11px] text-gray-500 mt-0.5">

                                            {unreadCount > 0
                                                ? `${unreadCount} unread notification${unreadCount > 1 ? "s" : ""}`
                                                : "You're all caught up"}

                                        </p>

                                    </div>


                                    <div className="flex items-center gap-1">

                                        {unreadCount > 0 && (

                                            <button
                                                type="button"
                                                onClick={
                                                    markAllAsRead
                                                }
                                                className="p-2 rounded-lg hover:bg-white/5 text-gray-400 hover:text-white transition"
                                                title="Mark all as read"
                                            >

                                                <CheckCheck
                                                    size={17}
                                                />

                                            </button>

                                        )}


                                        <button
                                            type="button"
                                            onClick={() =>
                                                setShowNotifications(
                                                    false
                                                )
                                            }
                                            className="p-2 rounded-lg hover:bg-white/5 text-gray-400 hover:text-white transition"
                                            title="Close"
                                        >

                                            <X
                                                size={17}
                                            />

                                        </button>

                                    </div>

                                </div>


                                {/* ================================================= */}
                                {/* NOTIFICATION BODY */}
                                {/* ================================================= */}

                                <div className="max-h-[420px] overflow-y-auto">


                                    {/* LOADING */}

                                    {loadingNotifications && (

                                        <div className="px-4 py-10 text-center">

                                            <div className="w-6 h-6 border-2 border-red-500/30 border-t-red-500 rounded-full animate-spin mx-auto" />

                                            <p className="text-xs text-gray-500 mt-3">
                                                Loading notifications...
                                            </p>

                                        </div>

                                    )}


                                    {/* EMPTY */}

                                    {!loadingNotifications &&
                                        notifications.length === 0 && (

                                            <div className="px-4 py-10 text-center">

                                                <Bell
                                                    size={28}
                                                    className="mx-auto text-gray-600"
                                                />

                                                <p className="text-sm text-gray-400 mt-3">
                                                    No notifications
                                                </p>

                                                <p className="text-xs text-gray-600 mt-1">
                                                    You're all caught up.
                                                </p>

                                            </div>

                                        )}


                                    {/* NOTIFICATIONS */}

                                    {!loadingNotifications &&
                                        notifications.length > 0 && (

                                            <div>

                                                {notifications.map(
                                                    (notification) => (

                                                        <button
                                                            key={
                                                                notification._id
                                                            }
                                                            type="button"
                                                            onClick={() =>
                                                                handleNotificationClick(
                                                                    notification
                                                                )
                                                            }
                                                            className={`w-full text-left px-4 py-3 border-b border-white/[0.06] hover:bg-white/[0.04] transition ${
                                                                !notification.isRead
                                                                    ? "bg-red-500/[0.04]"
                                                                    : ""
                                                            }`}
                                                        >

                                                            <div className="flex gap-3">


                                                                {/* ICON */}

                                                                <div className="w-9 h-9 shrink-0 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-center text-sm">

                                                                    {getNotificationIcon(
                                                                        notification.type
                                                                    )}

                                                                </div>


                                                                {/* CONTENT */}

                                                                <div className="flex-1 min-w-0">

                                                                    <div className="flex items-start justify-between gap-2">

                                                                        <h4 className="text-sm font-medium text-gray-200 truncate">

                                                                            {
                                                                                notification.title ||
                                                                                "Notification"
                                                                            }

                                                                        </h4>


                                                                        {!notification.isRead && (

                                                                            <span className="w-2 h-2 shrink-0 mt-1.5 rounded-full bg-red-500" />

                                                                        )}

                                                                    </div>


                                                                    <p className="text-xs text-gray-400 mt-1 leading-relaxed">

                                                                        {
                                                                            notification.message ||
                                                                            "You have a new notification."
                                                                        }

                                                                    </p>


                                                                    <div className="flex items-center gap-1.5 mt-2">

                                                                        <span className="text-[10px] text-gray-600">

                                                                            {formatDate(
                                                                                notification.createdAt
                                                                            )}

                                                                        </span>


                                                                        {notification.isRead && (

                                                                            <Check
                                                                                size={11}
                                                                                className="text-green-500"
                                                                            />

                                                                        )}

                                                                    </div>

                                                                </div>

                                                            </div>

                                                        </button>

                                                    )
                                                )}

                                            </div>

                                        )}

                                </div>

                            </div>

                        )}

                    </div>


                    {/* ================================================= */}
                    {/* PROFILE */}
                    {/* ================================================= */}

                    <button
                        type="button"
                        onClick={() =>
                            handleNavigation(
                                "/lawyer-dashboard/profile"
                            )
                        }
                        className={`hidden sm:flex items-center gap-2 px-3 py-2 rounded-xl border transition-all duration-300 ${
                            isActiveRoute(
                                "/lawyer-dashboard/profile"
                            )
                                ? "bg-red-500/10 border-red-500/20 text-red-400"
                                : "bg-white/[0.03] border-white/10 text-gray-300 hover:bg-white/[0.07] hover:border-red-500/30"
                        }`}
                    >

                        <UserCircle
                            size={20}
                            className={
                                isActiveRoute(
                                    "/lawyer-dashboard/profile"
                                )
                                    ? "text-red-500"
                                    : "text-gray-400"
                            }
                        />

                        <span className="text-sm">
                            Profile
                        </span>

                    </button>


                    {/* ================================================= */}
                    {/* LOGOUT */}
                    {/* ================================================= */}

                    <button
                        type="button"
                        onClick={
                            handleLogout
                        }
                        className="w-10 h-10 rounded-xl bg-white/[0.03] border border-white/10 flex items-center justify-center hover:bg-red-500/10 hover:border-red-500/30 transition-all duration-300"
                        title="Logout"
                    >

                        <LogOut
                            size={18}
                            className="text-gray-300"
                        />

                    </button>

                </div>

            </div>


            {/* ================================================= */}
            {/* MOBILE NAVIGATION */}
            {/* ================================================= */}

            {showMobileMenu && (

                <div className="lg:hidden border-t border-white/10 bg-[#0d0d0d] px-4 py-3">

                    <nav className="space-y-1">

                        {navigationItems.map(
                            (item) => {

                                const Icon =
                                    item.icon;

                                const active =
                                    isActiveRoute(
                                        item.path
                                    );

                                return (

                                    <button
                                        key={
                                            item.path
                                        }
                                        type="button"
                                        onClick={() =>
                                            handleNavigation(
                                                item.path
                                            )
                                        }
                                        className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm transition-all duration-300 ${
                                            active
                                                ? "bg-red-500/10 text-red-400 border border-red-500/20"
                                                : "text-gray-400 border border-transparent hover:text-white hover:bg-white/[0.04]"
                                        }`}
                                    >

                                        <Icon
                                            size={18}
                                        />

                                        <span>
                                            {item.label}
                                        </span>

                                    </button>

                                );

                            }
                        )}

                    </nav>

                </div>

            )}

        </header>

    );

};


export default LawyerNavbar;