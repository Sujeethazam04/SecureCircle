
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import {
    ShieldCheck,
    LayoutDashboard,
    UserRound,
    Bell,
    LogOut,
    Menu,
    X,
    Check,
    CheckCheck,
    AlertTriangle,
    Users,
    BriefcaseBusiness
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import api from "../api/axios";
import socket from "../services/socket";

function AdminNavbar() {
    const navigate = useNavigate();
    const location = useLocation();
    const { user } = useAuth();

    const [notifications, setNotifications] = useState([]);
    const [notificationOpen, setNotificationOpen] = useState(false);
    const [loadingNotifications, setLoadingNotifications] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    const notificationRef = useRef(null);

    const unreadCount = notifications.filter(
        (item) => !item.isRead
    ).length;

    // FETCH NOTIFICATIONS
    const fetchNotifications = useCallback(async () => {
        try {
            setLoadingNotifications(true);

            const response = await api.get("/notifications");

            const fetchedNotifications = Array.isArray(
                response.data?.notifications
            )
                ? response.data.notifications
                : [];

            setNotifications(fetchedNotifications);
        } catch (error) {
            console.error(
                "ADMIN NOTIFICATIONS ERROR:",
                error?.response?.data || error.message
            );
        } finally {
            setLoadingNotifications(false);
        }
    }, []);

    // INITIAL NOTIFICATIONS
    useEffect(() => {
        if (user?._id && localStorage.getItem("token")) {
            fetchNotifications();
        }
    }, [user?._id, fetchNotifications]);

    // JOIN ADMIN USER SOCKET ROOM
    useEffect(() => {
        const savedUser = localStorage.getItem("user");
        const token = localStorage.getItem("token");

        if (!savedUser || !token) return;

        try {
            const currentUser = JSON.parse(savedUser);

            if (!currentUser?._id) return;

            const joinUserRoom = () => {
                socket.emit("joinUserRoom", currentUser._id);
            };

            socket.on("connect", joinUserRoom);

            if (socket.connected) {
                joinUserRoom();
            }

            return () => {
                socket.off("connect", joinUserRoom);
            };
        } catch (error) {
            console.error("ADMIN SOCKET ERROR:", error);
        }
    }, []);

    // REAL-TIME NOTIFICATIONS
    useEffect(() => {
        const handleNotification = (notification) => {
            if (!notification?._id) return;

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

        socket.on("newNotification", handleNotification);

        return () => {
            socket.off("newNotification", handleNotification);
        };
    }, []);

    // CLOSE DROPDOWN ON OUTSIDE CLICK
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

    // MARK SINGLE NOTIFICATION AS READ
    const markAsRead = async (id) => {
        try {
            await api.put(`/notifications/${id}/read`);

            setNotifications((previous) =>
                previous.map((item) =>
                    item._id === id
                        ? { ...item, isRead: true }
                        : item
                )
            );
        } catch (error) {
            console.error(
                "MARK READ ERROR:",
                error?.response?.data || error.message
            );
        }
    };

    // MARK ALL NOTIFICATIONS AS READ
    const markAllAsRead = async () => {
        try {
            await api.put("/notifications/read-all");

            setNotifications((previous) =>
                previous.map((item) => ({
                    ...item,
                    isRead: true
                }))
            );
        } catch (error) {
            console.error(
                "MARK ALL READ ERROR:",
                error?.response?.data || error.message
            );
        }
    };

    // LOGOUT
    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");

        navigate("/login", { replace: true });
    };

    // FORMAT NOTIFICATION TIME
    const formatTime = (date) => {
        if (!date) return "";

        const value = new Date(date);

        if (Number.isNaN(value.getTime())) return "";

        return value.toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            hour: "2-digit",
            minute: "2-digit"
        });
    };

    // ACTIVE NAVIGATION CLASS
    const navClass = (path) => {
        const isActive =
            location.pathname === path ||
            location.pathname.startsWith(`${path}/`);

        return `flex items-center gap-2 rounded-xl px-3 py-2 text-sm transition ${
            isActive
                ? "bg-red-500/10 text-red-400"
                : "text-gray-300 hover:bg-white/5 hover:text-white"
        }`;
    };

    const closeMobileMenu = () => {
        setMobileMenuOpen(false);
    };

    // NAVIGATION LINKS
    const navigationLinks = [
        {
            name: "Dashboard",
            path: "/admin-dashboard",
            icon: LayoutDashboard
        },
        {
            name: "SOS Management",
            path: "/admin/sos-management",
            icon: AlertTriangle
        },
        {
            name: "Police Management",
            path: "/admin/police-management",
            icon: Users
        },
        {
            name: "Lawyer Management",
            path: "/admin/lawyer-management",
            icon: BriefcaseBusiness
        },
        {
            name: "My Profile",
            path: "/admin-dashboard/profile",
            icon: UserRound
        }
    ];

    return (
        <header className="sticky top-0 z-50 border-b border-white/10 bg-[#020617]/95 text-white backdrop-blur-xl">

            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

                <div className="flex min-h-20 items-center justify-between gap-3">

                    {/* LOGO */}
                    <Link
                        to="/admin-dashboard"
                        onClick={closeMobileMenu}
                        className="flex shrink-0 items-center gap-3"
                    >
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-red-500/20 bg-red-500/10">
                            <ShieldCheck
                                size={22}
                                className="text-red-500"
                            />
                        </div>

                        <div>
                            <h1 className="text-xl font-bold">
                                Secure<span className="text-red-500">Circle</span>
                            </h1>

                            <p className="text-xs text-gray-500">
                                Admin Control Center
                            </p>
                        </div>
                    </Link>

                    {/* DESKTOP NAVIGATION */}
                    <nav className="hidden items-center gap-1 lg:flex">
                        {navigationLinks.map((item) => {
                            const Icon = item.icon;

                            return (
                                <Link
                                    key={item.path}
                                    to={item.path}
                                    className={navClass(item.path)}
                                >
                                    <Icon size={17} />
                                    {item.name}
                                </Link>
                            );
                        })}
                    </nav>

                    {/* RIGHT SIDE */}
                    <div className="flex items-center gap-2 sm:gap-3">

                        {/* ADMIN NAME */}
                        <div className="hidden text-right sm:block">
                            <p className="max-w-36 truncate text-sm font-medium">
                                {user?.name || "Administrator"}
                            </p>

                            <p className="text-xs text-gray-500">
                                Administrator
                            </p>
                        </div>

                        {/* NOTIFICATIONS */}
                        <div
                            className="relative"
                            ref={notificationRef}
                        >
                            <button
                                type="button"
                                onClick={() => {
                                    const next = !notificationOpen;

                                    setNotificationOpen(next);

                                    if (next) {
                                        fetchNotifications();
                                    }
                                }}
                                className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 hover:bg-white/10"
                                aria-label="Notifications"
                                aria-expanded={notificationOpen}
                            >
                                <Bell size={19} />

                                {unreadCount > 0 && (
                                    <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border border-[#020617] bg-red-500 px-1 text-[10px] font-bold">
                                        {unreadCount > 99
                                            ? "99+"
                                            : unreadCount}
                                    </span>
                                )}
                            </button>

                            {/* NOTIFICATION DROPDOWN */}
                            {notificationOpen && (
                                <div className="absolute right-0 top-12 z-[60] w-[360px] max-w-[90vw] overflow-hidden rounded-2xl border border-white/10 bg-slate-950 shadow-2xl">

                                    <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">

                                        <div>
                                            <h3 className="font-semibold">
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
                                                className="flex items-center gap-1 text-xs text-red-400 hover:text-red-300"
                                            >
                                                <CheckCheck size={14} />
                                                Mark all read
                                            </button>
                                        )}
                                    </div>

                                    <div className="max-h-[380px] overflow-y-auto">

                                        {loadingNotifications ? (
                                            <p className="p-8 text-center text-sm text-gray-400">
                                                Loading notifications...
                                            </p>
                                        ) : notifications.length === 0 ? (
                                            <p className="p-8 text-center text-sm text-gray-400">
                                                No notifications yet
                                            </p>
                                        ) : (
                                            notifications.map((item) => (
                                                <div
                                                    key={item._id}
                                                    className={`border-b border-white/5 px-4 py-3 ${
                                                        !item.isRead
                                                            ? "bg-red-500/5"
                                                            : ""
                                                    }`}
                                                >
                                                    <div className="flex items-start gap-3">

                                                        <span
                                                            className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                                                                !item.isRead
                                                                    ? "bg-red-500"
                                                                    : "bg-gray-700"
                                                            }`}
                                                        />

                                                        <div className="min-w-0 flex-1">

                                                            <div className="flex items-start justify-between gap-2">

                                                                <p className="text-sm font-medium">
                                                                    {item.title || "Notification"}
                                                                </p>

                                                                {!item.isRead && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() =>
                                                                            markAsRead(item._id)
                                                                        }
                                                                        title="Mark as read"
                                                                        aria-label="Mark notification as read"
                                                                        className="text-gray-400 hover:text-green-400"
                                                                    >
                                                                        <Check size={15} />
                                                                    </button>
                                                                )}
                                                            </div>

                                                            <p className="mt-1 text-xs leading-relaxed text-gray-400">
                                                                {item.message}
                                                            </p>

                                                            <p className="mt-2 text-[10px] text-gray-600">
                                                                {formatTime(item.createdAt)}
                                                            </p>

                                                        </div>
                                                    </div>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* DESKTOP LOGOUT */}
                        <button
                            type="button"
                            onClick={handleLogout}
                            className="hidden h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 hover:border-red-500/30 hover:bg-red-500/10 sm:flex"
                            title="Logout"
                            aria-label="Logout"
                        >
                            <LogOut size={18} />
                        </button>

                        {/* MOBILE MENU BUTTON */}
                        <button
                            type="button"
                            onClick={() =>
                                setMobileMenuOpen((value) => !value)
                            }
                            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 lg:hidden"
                            aria-label="Toggle menu"
                            aria-expanded={mobileMenuOpen}
                        >
                            {mobileMenuOpen
                                ? <X size={20} />
                                : <Menu size={20} />}
                        </button>

                    </div>
                </div>

                {/* MOBILE NAVIGATION */}
                {mobileMenuOpen && (
                    <nav className="space-y-2 border-t border-white/10 py-4 lg:hidden">

                        {navigationLinks.map((item) => {
                            const Icon = item.icon;

                            return (
                                <Link
                                    key={item.path}
                                    to={item.path}
                                    onClick={closeMobileMenu}
                                    className={navClass(item.path)}
                                >
                                    <Icon size={17} />
                                    {item.name}
                                </Link>
                            );
                        })}

                        <button
                            type="button"
                            onClick={handleLogout}
                            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-red-400 hover:bg-red-500/10"
                        >
                            <LogOut size={17} />
                            Logout
                        </button>

                    </nav>
                )}

            </div>
        </header>
    );
}

export default AdminNavbar;
