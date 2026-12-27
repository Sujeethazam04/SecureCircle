
import { motion } from "framer-motion";
import {
    Menu,
    X,
    Bell,
    Check,
    CheckCheck,
    FileText,
    ShieldCheck,
} from "lucide-react";
import {
    useState,
    useEffect,
    useRef,
    useCallback,
} from "react";
import { Link, useLocation } from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import socket from "../services/socket";
import api from "../api/axios";
import SOSButton from "./SOSButton";

function Navbar() {
    const location = useLocation();
    const notificationRef = useRef(null);

    const { user, token } = useAuth();

    const [open, setOpen] = useState(false);
    const [notifications, setNotifications] = useState([]);
    const [notificationOpen, setNotificationOpen] = useState(false);
    const [loadingNotifications, setLoadingNotifications] = useState(false);

    const currentUser = user;
    const isLoggedIn = Boolean(token && (currentUser?._id || currentUser?.id));

    const publicPages = [
        "/",
        "/login",
        "/register",
        "/forgot-password",
        "/verify-otp",
        "/reset-password",
    ];

    const isPublicPage = publicPages.includes(location.pathname);

    const showAuthButtons = isPublicPage || !isLoggedIn;

    const showSOSButton =
        !isPublicPage &&
        isLoggedIn &&
        currentUser?.role === "user";

    const showHospitalReports = showSOSButton;

    const dashboardRoutes = {
        police: "/police-dashboard",
        hospital: "/hospital-dashboard",
        lawyer: "/lawyer-dashboard",
        admin: "/admin-dashboard",
        user: "/dashboard",
    };

    const dashboardPath =
        dashboardRoutes[currentUser?.role] || "/dashboard";

    const links = [
        { name: "Home", path: "/", section: "" },
        { name: "Features", path: "/#features", section: "features" },
        {
            name: "How It Works",
            path: "/#how-it-works",
            section: "how-it-works",
        },
        { name: "Contact", path: "/#contact", section: "contact" },
    ];

    // ==========================================
    // SECTION NAVIGATION
    // ==========================================

    const navigateToSection = (section) => {
        setOpen(false);
        setNotificationOpen(false);

        if (!section) {
            if (location.pathname !== "/") {
                window.location.href = "/";
            } else {
                window.scrollTo({
                    top: 0,
                    behavior: "smooth",
                });
            }

            return;
        }

        if (location.pathname !== "/") {
            window.location.href = `/#${section}`;
            return;
        }

        const target = document.getElementById(section);

        if (target) {
            target.scrollIntoView({
                behavior: "smooth",
                block: "start",
            });

            window.history.replaceState(null, "", `/#${section}`);
        }
    };

    // ==========================================
    // FETCH NOTIFICATIONS
    // ==========================================

    const fetchNotifications = useCallback(async () => {
        if (!token || !isLoggedIn) {
            setNotifications([]);
            return;
        }

        try {
            setLoadingNotifications(true);

            const response = await api.get("/notifications");

            const fetched = Array.isArray(response.data?.notifications)
                ? response.data.notifications
                : [];

            setNotifications((previous) => {
                const notificationMap = new Map();

                fetched.forEach((item) => {
                    if (item?._id) {
                        notificationMap.set(item._id, item);
                    }
                });

                previous.forEach((item) => {
                    if (
                        item?._id &&
                        !notificationMap.has(item._id)
                    ) {
                        notificationMap.set(item._id, item);
                    }
                });

                return Array.from(notificationMap.values())
                    .sort(
                        (a, b) =>
                            new Date(b.createdAt || 0) -
                            new Date(a.createdAt || 0)
                    )
                    .slice(0, 50);
            });
        } catch (error) {
            console.error(
                "FETCH NOTIFICATIONS ERROR:",
                error.response?.data || error.message
            );
        } finally {
            setLoadingNotifications(false);
        }
    }, [token, isLoggedIn]);

    // ==========================================
    // SOCKET NOTIFICATION LISTENER
    // ==========================================

    useEffect(() => {
        if (isPublicPage || !isLoggedIn || !token) {
            return;
        }

        const handleNewNotification = (notification) => {
            if (!notification?._id) return;

            console.log(
                "REAL-TIME NOTIFICATION RECEIVED:",
                notification
            );

            setNotifications((previous) => {
                const existingIndex = previous.findIndex(
                    (item) => item._id === notification._id
                );

                if (existingIndex !== -1) {
                    return previous.map((item) =>
                        item._id === notification._id
                            ? notification
                            : item
                    );
                }

                return [notification, ...previous].slice(0, 50);
            });
        };

        socket.on("newNotification", handleNewNotification);

        return () => {
            socket.off("newNotification", handleNewNotification);
        };
    }, [isPublicPage, isLoggedIn, token]);

    // ==========================================
    // LOAD NOTIFICATIONS
    // ==========================================

    useEffect(() => {
        if (!isPublicPage && isLoggedIn) {
            fetchNotifications();
        } else {
            setNotifications([]);
            setNotificationOpen(false);
        }
    }, [
        isPublicPage,
        isLoggedIn,
        location.pathname,
        fetchNotifications,
    ]);

    // ==========================================
    // UNREAD COUNT
    // ==========================================

    const unreadCount = notifications.filter(
        (item) => !item.isRead
    ).length;

    // ==========================================
    // MARK SINGLE NOTIFICATION AS READ
    // ==========================================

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
                "MARK AS READ ERROR:",
                error.response?.data || error.message
            );
        }
    };

    // ==========================================
    // MARK ALL NOTIFICATIONS AS READ
    // ==========================================

    const markAllAsRead = async () => {
        try {
            await api.put("/notifications/read-all");

            setNotifications((previous) =>
                previous.map((item) => ({
                    ...item,
                    isRead: true,
                }))
            );
        } catch (error) {
            console.error(
                "MARK ALL AS READ ERROR:",
                error.response?.data || error.message
            );
        }
    };

    // ==========================================
    // FORMAT NOTIFICATION TIME
    // ==========================================

    const formatTime = (date) => {
        if (!date) return "";

        const parsed = new Date(date);

        if (Number.isNaN(parsed.getTime())) return "";

        return parsed.toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    // ==========================================
    // TOGGLE NOTIFICATIONS
    // ==========================================

    const toggleNotifications = () => {
        const next = !notificationOpen;

        setNotificationOpen(next);

        if (next) {
            fetchNotifications();
        }
    };

    // ==========================================
    // CLOSE NOTIFICATIONS ON OUTSIDE CLICK
    // ==========================================

    useEffect(() => {
        const handleOutsideClick = (event) => {
            if (
                notificationRef.current &&
                !notificationRef.current.contains(event.target)
            ) {
                setNotificationOpen(false);
            }
        };

        document.addEventListener(
            "mousedown",
            handleOutsideClick
        );

        return () => {
            document.removeEventListener(
                "mousedown",
                handleOutsideClick
            );
        };
    }, []);

    // ==========================================
    // CLOSE MENUS ON ROUTE CHANGE
    // ==========================================

    useEffect(() => {
        setOpen(false);
        setNotificationOpen(false);
    }, [location.pathname]);

    // ==========================================
    // NOTIFICATION CONTENT
    // ==========================================

    const renderNotifications = () => {
        if (loadingNotifications) {
            return (
                <p className="px-4 py-8 text-center text-sm text-gray-500">
                    Loading notifications...
                </p>
            );
        }

        if (!notifications.length) {
            return (
                <div className="px-4 py-8 text-center">
                    <Bell
                        size={26}
                        className="mx-auto mb-3 text-gray-600"
                    />
                    <p className="text-sm text-gray-400">
                        No notifications yet
                    </p>
                </div>
            );
        }

        return notifications.map((item) => {
            const unread = !item.isRead;

            return (
                <div
                    key={item._id}
                    className={`border-b border-white/5 px-4 py-3 ${
                        unread ? "bg-red-500/5" : ""
                    }`}
                >
                    <div className="flex gap-3">
                        <span
                            className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                                unread
                                    ? "bg-red-500"
                                    : "bg-gray-700"
                            }`}
                        />

                        <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                                <h4 className="text-sm font-medium text-white">
                                    {item.title || "Notification"}
                                </h4>

                                {unread && (
                                    <button
                                        type="button"
                                        onClick={() =>
                                            markAsRead(item._id)
                                        }
                                        title="Mark as read"
                                        className="text-gray-500 hover:text-green-400"
                                    >
                                        <Check size={15} />
                                    </button>
                                )}
                            </div>

                            <p className="mt-1 break-words text-xs leading-relaxed text-gray-400">
                                {item.message}
                            </p>

                            <p className="mt-2 text-[10px] text-gray-600">
                                {formatTime(item.createdAt)}
                            </p>
                        </div>
                    </div>
                </div>
            );
        });
    };

    // ==========================================
    // NOTIFICATION BELL
    // ==========================================

    const renderNotificationBell = (mobile = false) => (
        <div
            ref={notificationRef}
            className={mobile ? "w-full" : "relative"}
        >
            <button
                type="button"
                onClick={toggleNotifications}
                aria-label="Toggle notifications"
                aria-expanded={notificationOpen}
                className={
                    mobile
                        ? "flex w-full items-center justify-between py-3 text-gray-300 hover:text-white"
                        : "relative flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-gray-300 transition hover:bg-white/10 hover:text-white"
                }
            >
                <span className={mobile ? "flex items-center gap-3" : ""}>
                    <Bell size={mobile ? 19 : 20} />
                    {mobile && "Notifications"}
                </span>

                {unreadCount > 0 && (
                    <span
                        className={
                            mobile
                                ? "rounded-full bg-red-500 px-2 py-0.5 text-xs font-bold text-white"
                                : "absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border border-slate-900 bg-red-500 px-1 text-[10px] font-bold text-white"
                        }
                    >
                        {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                )}
            </button>

            {notificationOpen && (
                <div
                    className={
                        mobile
                            ? "mt-2 overflow-hidden rounded-xl border border-white/10 bg-slate-950"
                            : "absolute right-0 top-12 w-[360px] max-w-[90vw] overflow-hidden rounded-2xl border border-white/10 bg-slate-950 shadow-2xl"
                    }
                >
                    <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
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
                                className="flex items-center gap-1 text-xs text-red-400 hover:text-red-300"
                            >
                                <CheckCheck size={14} />
                                Mark all read
                            </button>
                        )}
                    </div>

                    <div className="max-h-[380px] overflow-y-auto">
                        {renderNotifications()}
                    </div>
                </div>
            )}
        </div>
    );

    // ==========================================
    // HOSPITAL REPORTS LINK
    // ==========================================

    const renderHospitalReportsLink = (mobile = false) => {
        if (!showHospitalReports) return null;

        return (
            <Link
                to="/my-hospital-cases"
                onClick={() => {
                    setOpen(false);
                    setNotificationOpen(false);
                }}
                className={
                    mobile
                        ? "flex items-center gap-3 py-3 text-gray-300 transition hover:text-red-400"
                        : "flex items-center gap-2 whitespace-nowrap text-sm text-gray-300 transition hover:text-red-400"
                }
            >
                <FileText size={mobile ? 19 : 17} />
                Hospital Reports
            </Link>
        );
    };

    // ==========================================
    // SECTION LINKS
    // ==========================================

    const renderSectionLink = (link, mobile = false) => (
        <button
            key={link.name}
            type="button"
            onClick={() => navigateToSection(link.section)}
            className={
                mobile
                    ? "block w-full py-3 text-left text-gray-300 transition hover:text-red-400"
                    : "text-sm text-gray-300 transition hover:text-red-400"
            }
        >
            {link.name}
        </button>
    );

    // ==========================================
    // NAVBAR UI
    // ==========================================

    return (
        <motion.nav
            initial={{ y: -100 }}
            animate={{ y: 0 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className="fixed left-0 top-0 z-50 w-full px-3 py-4 sm:px-6"
        >
            <div className="mx-auto flex max-w-7xl items-center justify-between rounded-2xl border border-white/10 bg-slate-950/80 px-4 py-3 shadow-lg backdrop-blur-xl sm:px-6">

                {/* Logo */}
                <Link
                    to="/"
                    aria-label="SecureCircle home"
                    onClick={() => {
                        setOpen(false);
                        setNotificationOpen(false);
                    }}
                    className="flex shrink-0 items-center gap-2"
                >
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-red-500/30 bg-red-500/10">
                        <ShieldCheck
                            size={27}
                            strokeWidth={2.5}
                            className="text-red-500"
                        />
                    </span>

                    <span className="text-xl font-bold tracking-wide sm:text-2xl">
                        <span className="text-white">Secure</span>
                        <span className="text-red-500">Circle</span>
                    </span>
                </Link>

                {/* Desktop Navigation */}
                <div className="hidden items-center gap-5 md:flex lg:gap-8">
                    {links.map((link) =>
                        renderSectionLink(link)
                    )}
                </div>

                {/* Desktop Actions */}
                <div className="hidden items-center gap-3 md:flex lg:gap-4">
                    {showSOSButton && <SOSButton />}

                    {renderHospitalReportsLink()}

                    {!isPublicPage && isLoggedIn &&
                        renderNotificationBell()}

                    {showAuthButtons ? (
                        <>
                            <Link
                                to="/login"
                                className="rounded-xl border border-white/20 px-4 py-2 text-sm text-white transition hover:bg-white/10 lg:px-5 lg:text-base"
                            >
                                Login
                            </Link>

                            <Link
                                to="/register"
                                className="rounded-xl bg-red-500 px-4 py-2 text-sm text-white shadow-lg shadow-red-500/30 transition hover:bg-red-600 lg:px-5 lg:text-base"
                            >
                                Register
                            </Link>
                        </>
                    ) : (
                        <Link
                            to={dashboardPath}
                            className="rounded-xl bg-red-500 px-4 py-2 text-sm text-white transition hover:bg-red-600"
                        >
                            Dashboard
                        </Link>
                    )}
                </div>

                {/* Mobile Menu Button */}
                <button
                    type="button"
                    onClick={() =>
                        setOpen((previous) => !previous)
                    }
                    className="text-white md:hidden"
                    aria-label={open ? "Close menu" : "Open menu"}
                    aria-expanded={open}
                >
                    {open ? <X size={28} /> : <Menu size={28} />}
                </button>
            </div>

            {/* Mobile Navigation */}
            {open && (
                <motion.div
                    initial={{ opacity: 0, y: -12 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-3 rounded-2xl border border-white/10 bg-slate-950/95 p-5 backdrop-blur-xl md:hidden"
                >
                    {links.map((link) =>
                        renderSectionLink(link, true)
                    )}

                    {showSOSButton && (
                        <div className="my-3">
                            <SOSButton mobile />
                        </div>
                    )}

                    {renderHospitalReportsLink(true)}

                    {!isPublicPage && isLoggedIn && (
                        <div className="mt-2">
                            {renderNotificationBell(true)}
                        </div>
                    )}

                    {showAuthButtons ? (
                        <>
                            <Link
                                to="/login"
                                onClick={() => setOpen(false)}
                                className="mt-4 block rounded-xl border border-white/20 py-3 text-center text-white"
                            >
                                Login
                            </Link>

                            <Link
                                to="/register"
                                onClick={() => setOpen(false)}
                                className="mt-3 block rounded-xl bg-red-500 py-3 text-center text-white"
                            >
                                Register
                            </Link>
                        </>
                    ) : (
                        <Link
                            to={dashboardPath}
                            onClick={() => setOpen(false)}
                            className="mt-4 block rounded-xl bg-red-500 py-3 text-center text-white"
                        >
                            Dashboard
                        </Link>
                    )}
                </motion.div>
            )}
        </motion.nav>
    );
}

export default Navbar;
