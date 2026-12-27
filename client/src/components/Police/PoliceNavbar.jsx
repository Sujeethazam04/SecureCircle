import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";

import {
    ShieldCheck,
    LayoutDashboard,
    UserRound,
    LogOut,
    Menu,
    X,
    Bell,
    Check,
    CheckCheck
} from "lucide-react";

import api from "../../api/axios";
import socket from "../../services/socket";

function PoliceNavbar() {
    const navigate = useNavigate();

    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [notificationOpen, setNotificationOpen] = useState(false);
    const [notifications, setNotifications] = useState([]);
    const [loadingNotifications, setLoadingNotifications] = useState(false);

    const notificationRef = useRef(null);

    const savedUser = (() => {
        try {
            return JSON.parse(localStorage.getItem("user") || "null");
        } catch {
            return null;
        }
    })();

    // =========================================
    // NAVIGATION LINKS
    // =========================================

    const navItems = [
        {
            label: "Dashboard",
            path: "/police-dashboard",
            icon: LayoutDashboard
        },
        {
            label: "My Profile",
            path: "/police-dashboard/profile",
            icon: UserRound
        }
    ];

    const linkClasses = ({ isActive }) =>
        `flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition ${
            isActive
                ? "bg-red-500/10 text-red-400"
                : "text-gray-400 hover:bg-white/5 hover:text-white"
        }`;

    // =========================================
    // LOGOUT
    // =========================================

    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");

        setMobileMenuOpen(false);
        setNotificationOpen(false);

        navigate("/login", { replace: true });
    };

    // =========================================
    // FETCH NOTIFICATIONS
    // =========================================

    const fetchNotifications = async () => {
        try {
            setLoadingNotifications(true);

            const response = await api.get("/notifications");

            const notificationList =
                response?.data?.notifications;

            setNotifications(
                Array.isArray(notificationList)
                    ? notificationList
                    : []
            );
        } catch (error) {
            console.error(
                "POLICE FETCH NOTIFICATIONS ERROR:",
                error?.response?.data || error?.message
            );
        } finally {
            setLoadingNotifications(false);
        }
    };

    // =========================================
    // REAL-TIME SOCKET NOTIFICATIONS
    // =========================================

    useEffect(() => {
        const token = localStorage.getItem("token");
        const userData = localStorage.getItem("user");

        if (!token || !userData) {
            return;
        }

        let currentUser;

        try {
            currentUser = JSON.parse(userData);
        } catch {
            console.error("Unable to read logged-in user.");
            return;
        }

        const userId = currentUser?._id || currentUser?.id;

        if (!userId) {
            console.error("Police user ID not found.");
            return;
        }

        const joinUserRoom = () => {
            if (!socket.connected) {
                return;
            }

            socket.emit("joinUserRoom", userId);

            console.log("POLICE NOTIFICATION ROOM JOINED:", userId);
        };

        const handleNotification = (notification) => {
            if (!notification) {
                return;
            }

            console.log("NEW POLICE NOTIFICATION:", notification);

            setNotifications((previous) => {
                const alreadyExists = previous.some(
                    (item) => item._id === notification._id
                );

                if (alreadyExists) {
                    return previous;
                }

                return [notification, ...previous];
            });
        };

        socket.on("connect", joinUserRoom);
        socket.on("notification", handleNotification);

        if (socket.connected) {
            joinUserRoom();
        } else {
            socket.connect();
        }

        fetchNotifications();

        return () => {
            socket.off("connect", joinUserRoom);
            socket.off("notification", handleNotification);
        };
    }, []);

    // =========================================
    // UNREAD NOTIFICATION COUNT
    // =========================================

    const unreadCount = notifications.filter(
        (notification) => notification.isRead === false
    ).length;

    // =========================================
    // MARK ONE NOTIFICATION AS READ
    // =========================================

    const markAsRead = async (notificationId) => {
        try {
            await api.put(
                `/notifications/${notificationId}/read`
            );

            setNotifications((previous) =>
                previous.map((notification) =>
                    notification._id === notificationId
                        ? { ...notification, isRead: true }
                        : notification
                )
            );
        } catch (error) {
            console.error(
                "POLICE MARK AS READ ERROR:",
                error?.response?.data || error?.message
            );
        }
    };

    // =========================================
    // MARK ALL NOTIFICATIONS AS READ
    // =========================================

    const markAllAsRead = async () => {
        try {
            await api.put("/notifications/read-all");

            setNotifications((previous) =>
                previous.map((notification) => ({
                    ...notification,
                    isRead: true
                }))
            );
        } catch (error) {
            console.error(
                "POLICE MARK ALL READ ERROR:",
                error?.response?.data || error?.message
            );
        }
    };

    // =========================================
    // CLOSE DROPDOWN ON OUTSIDE CLICK
    // =========================================

    useEffect(() => {
        const handleOutsideClick = (event) => {
            if (
                notificationRef.current &&
                !notificationRef.current.contains(event.target)
            ) {
                setNotificationOpen(false);
            }
        };

        document.addEventListener("mousedown", handleOutsideClick);

        return () => {
            document.removeEventListener(
                "mousedown",
                handleOutsideClick
            );
        };
    }, []);

    // =========================================
    // FORMAT NOTIFICATION DATE
    // =========================================

    const formatNotificationTime = (date) => {
        if (!date) {
            return "";
        }

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "";
        }

        return parsedDate.toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            hour: "2-digit",
            minute: "2-digit"
        });
    };

    // =========================================
    // TOGGLE NOTIFICATIONS
    // =========================================

    const toggleNotifications = () => {
        const nextState = !notificationOpen;

        setNotificationOpen(nextState);

        if (nextState) {
            fetchNotifications();
        }
    };

    // =========================================
    // NOTIFICATION DROPDOWN
    // =========================================

    const notificationDropdown = (
        <div
            className="
                absolute right-0 top-12 z-[70]
                w-[360px] max-w-[90vw]
                overflow-hidden rounded-2xl
                border border-white/10
                bg-slate-950 shadow-2xl
            "
        >
            <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
                <div>
                    <h3 className="font-semibold text-white">
                        Notifications
                    </h3>

                    <p className="mt-1 text-xs text-gray-500">
                        {unreadCount > 0
                            ? `${unreadCount} unread`
                            : "All caught up"}
                    </p>
                </div>

                {unreadCount > 0 && (
                    <button
                        type="button"
                        onClick={markAllAsRead}
                        className="
                            flex items-center gap-1
                            text-xs text-red-400
                            transition hover:text-red-300
                        "
                    >
                        <CheckCheck size={14} />
                        Mark all read
                    </button>
                )}
            </div>

            <div className="max-h-[380px] overflow-y-auto">
                {loadingNotifications ? (
                    <div className="px-4 py-10 text-center text-sm text-gray-500">
                        Loading notifications...
                    </div>
                ) : notifications.length === 0 ? (
                    <div className="px-4 py-10 text-center">
                        <Bell
                            size={28}
                            className="mx-auto mb-3 text-gray-600"
                        />

                        <p className="text-sm text-gray-400">
                            No notifications yet
                        </p>
                    </div>
                ) : (
                    notifications.map((notification) => {
                        const isUnread =
                            notification.isRead === false;

                        return (
                            <div
                                key={notification._id}
                                className={`
                                    border-b border-white/5
                                    px-4 py-3
                                    ${isUnread ? "bg-red-500/5" : ""}
                                `}
                            >
                                <div className="flex gap-3">
                                    <div
                                        className={`
                                            mt-1 h-2 w-2 shrink-0 rounded-full
                                            ${isUnread ? "bg-red-500" : "bg-gray-700"}
                                        `}
                                    />

                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-start justify-between gap-2">
                                            <h4 className="text-sm font-medium text-white">
                                                {notification.title ||
                                                    "Notification"}
                                            </h4>

                                            {isUnread && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        markAsRead(
                                                            notification._id
                                                        )
                                                    }
                                                    className="
                                                        text-gray-500
                                                        transition
                                                        hover:text-green-400
                                                    "
                                                    title="Mark as read"
                                                >
                                                    <Check size={15} />
                                                </button>
                                            )}
                                        </div>

                                        <p className="mt-1 text-xs leading-relaxed text-gray-400">
                                            {notification.message}
                                        </p>

                                        <p className="mt-2 text-[10px] text-gray-600">
                                            {formatNotificationTime(
                                                notification.createdAt
                                            )}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>
        </div>
    );

    // =========================================
    // NAVBAR UI
    // =========================================

    return (
        <header
            className="
                sticky top-0 z-50
                border-b border-white/10
                bg-[#020617]/95
                text-white backdrop-blur-xl
            "
        >
            <div
                className="
                    mx-auto flex h-16 max-w-7xl
                    items-center justify-between
                    gap-3 px-4 sm:px-6 lg:px-8
                "
            >
                {/* LOGO */}

                <Link
                    to="/police-dashboard"
                    className="flex shrink-0 items-center gap-3"
                    onClick={() => setMobileMenuOpen(false)}
                >
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-red-500/20 bg-red-500/10">
                        <ShieldCheck
                            size={22}
                            className="text-red-400"
                        />
                    </div>

                    <div>
                        <h1 className="text-lg font-bold tracking-tight">
                            Secure
                            <span className="text-red-500">
                                Circle
                            </span>
                        </h1>

                        <p className="text-xs text-gray-500">
                            Police Portal
                        </p>
                    </div>
                </Link>

                {/* DESKTOP NAVIGATION */}

                <nav className="hidden items-center gap-2 md:flex">
                    {navItems.map((item) => {
                        const Icon = item.icon;

                        return (
                            <NavLink
                                key={item.path}
                                to={item.path}
                                end={item.path === "/police-dashboard"}
                                className={linkClasses}
                            >
                                <Icon size={17} />
                                {item.label}
                            </NavLink>
                        );
                    })}
                </nav>

                {/* RIGHT SIDE */}

                <div className="flex shrink-0 items-center gap-2">
                    {/* NOTIFICATIONS */}

                    <div
                        ref={notificationRef}
                        className="relative"
                    >
                        <button
                            type="button"
                            onClick={toggleNotifications}
                            className="
                                relative flex h-10 w-10
                                items-center justify-center
                                rounded-xl border border-white/10
                                bg-white/5 transition
                                hover:bg-white/10
                            "
                            title="Notifications"
                            aria-label="Notifications"
                            aria-expanded={notificationOpen}
                        >
                            <Bell
                                size={19}
                                className="text-gray-300"
                            />

                            {unreadCount > 0 && (
                                <span
                                    className="
                                        absolute -right-1 -top-1
                                        flex h-[18px] min-w-[18px]
                                        items-center justify-center
                                        rounded-full border border-[#020617]
                                        bg-red-500 px-1
                                        text-[10px] font-bold text-white
                                    "
                                >
                                    {unreadCount > 99
                                        ? "99+"
                                        : unreadCount}
                                </span>
                            )}
                        </button>

                        {notificationOpen && notificationDropdown}
                    </div>

                    {/* DESKTOP USER AND LOGOUT */}

                    <div className="hidden items-center gap-3 md:flex">
                        <div className="text-right">
                            <p className="max-w-40 truncate text-sm font-medium">
                                {savedUser?.name || "Police Officer"}
                            </p>

                            <p className="text-xs text-gray-500">
                                Police
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={handleLogout}
                            className="
                                flex items-center gap-2
                                rounded-xl border border-white/10
                                bg-white/5 px-3 py-2.5
                                text-sm text-gray-300 transition
                                hover:border-red-500/30
                                hover:bg-red-500/10
                                hover:text-red-300
                            "
                            title="Logout"
                        >
                            <LogOut size={17} />
                            Logout
                        </button>
                    </div>

                    {/* MOBILE MENU BUTTON */}

                    <button
                        type="button"
                        onClick={() =>
                            setMobileMenuOpen((open) => !open)
                        }
                        className="
                            flex h-10 w-10 items-center
                            justify-center rounded-xl
                            border border-white/10 bg-white/5
                            md:hidden
                        "
                        aria-label={
                            mobileMenuOpen
                                ? "Close menu"
                                : "Open menu"
                        }
                        aria-expanded={mobileMenuOpen}
                    >
                        {mobileMenuOpen ? (
                            <X size={20} />
                        ) : (
                            <Menu size={20} />
                        )}
                    </button>
                </div>
            </div>

            {/* MOBILE NAVIGATION */}

            {mobileMenuOpen && (
                <nav className="space-y-2 border-t border-white/10 px-4 py-4 md:hidden">
                    {navItems.map((item) => {
                        const Icon = item.icon;

                        return (
                            <NavLink
                                key={item.path}
                                to={item.path}
                                end={item.path === "/police-dashboard"}
                                onClick={() =>
                                    setMobileMenuOpen(false)
                                }
                                className={linkClasses}
                            >
                                <Icon size={17} />
                                {item.label}
                            </NavLink>
                        );
                    })}

                    <div className="mt-3 flex items-center justify-between gap-3 border-t border-white/10 pt-4">
                        <div className="min-w-0">
                            <p className="truncate text-sm font-medium">
                                {savedUser?.name || "Police Officer"}
                            </p>

                            <p className="text-xs text-gray-500">
                                Police
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={handleLogout}
                            className="
                                flex items-center gap-2
                                rounded-xl border border-red-500/20
                                bg-red-500/10 px-3 py-2
                                text-sm text-red-300
                            "
                        >
                            <LogOut size={16} />
                            Logout
                        </button>
                    </div>
                </nav>
            )}
        </header>
    );
}

export default PoliceNavbar;