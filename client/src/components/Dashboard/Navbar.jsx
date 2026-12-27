
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  User,
  Settings,
  LogOut,
  ChevronDown,
  CheckCircle,
  Clock,
  AlertCircle,
  XCircle,
  CheckCheck,
  Trash2,
  Download,
  Loader2,
} from "lucide-react";
import { toast } from "react-hot-toast";

import socket from "../../services/socket";
import api from "../../api/axios";
import SOSButton from "../SOSButton";

function Navbar() {
  const navigate = useNavigate();

  const [notificationOpen, setNotificationOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [loadingNotifications, setLoadingNotifications] = useState(false);
  const [downloadingId, setDownloadingId] = useState(null);

  const notificationRef = useRef(null);
  const profileRef = useRef(null);

  const currentUser = (() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      return null;
    }
  })();

  // FETCH NOTIFICATIONS
  const fetchNotifications = async () => {
    if (!localStorage.getItem("token")) {
      setNotifications([]);
      return;
    }

    try {
      setLoadingNotifications(true);

      const response = await api.get("/notifications");
      const list = response.data?.notifications;

      setNotifications(Array.isArray(list) ? list : []);
    } catch (error) {
      console.error(
        "FETCH NOTIFICATIONS ERROR:",
        error.response?.data || error.message
      );
    } finally {
      setLoadingNotifications(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  // REAL-TIME NOTIFICATIONS
  useEffect(() => {
    const handleNewNotification = (notification) => {
      if (!notification) return;

      setNotifications((previous) => {
        if (
          notification._id &&
          previous.some((item) => item._id === notification._id)
        ) {
          return previous;
        }

        return [
          { ...notification, isRead: notification.isRead ?? false },
          ...previous,
        ];
      });

      const title = notification.title || "SecureCircle Notification";
      const message = notification.message || "You have a new update.";

      if (notification.status === "Rejected") {
        toast.error(`${title}: ${message}`);
      } else {
        toast.success(`${title}: ${message}`);
      }
    };

    socket.on("newNotification", handleNewNotification);

    return () => {
      socket.off("newNotification", handleNewNotification);
    };
  }, []);

  // CLOSE DROPDOWNS ON OUTSIDE CLICK
  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (
        notificationRef.current &&
        !notificationRef.current.contains(event.target)
      ) {
        setNotificationOpen(false);
      }

      if (
        profileRef.current &&
        !profileRef.current.contains(event.target)
      ) {
        setProfileOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, []);

  // HOSPITAL NOTIFICATION HELPERS
  const isHospitalNotification = (notification) =>
    notification?.type === "HOSPITAL_CASE" ||
    notification?.referenceType === "HOSPITAL_CASE";

  const isResolvedHospitalNotification = (notification) => {
    const status = String(notification?.status || "").toLowerCase();
    const title = String(notification?.title || "").toLowerCase();
    const message = String(notification?.message || "").toLowerCase();

    return (
      status === "resolved" ||
      title.includes("case resolved") ||
      message.includes("case has been resolved") ||
      message.includes("case is resolved")
    );
  };

  // NOTIFICATION ICON
  const getNotificationIcon = (notification) => {
    const status = notification?.status;
    const type = notification?.type;

    if (status === "Accepted") {
      return <CheckCircle size={17} className="text-green-400" />;
    }

    if (status === "Treatment") {
      return <Clock size={17} className="text-yellow-400" />;
    }

    if (status === "Resolved") {
      return <CheckCircle size={17} className="text-green-400" />;
    }

    if (status === "Rejected") {
      return <XCircle size={17} className="text-red-400" />;
    }

    if (
      [
        "COMPLAINT",
        "COMPLAINT_STATUS",
        "COMPLAINT_ASSIGNED",
        "POLICE_ASSIGNED",
      ].includes(type)
    ) {
      return <AlertCircle size={17} className="text-red-400" />;
    }

    if (type === "SOS") {
      return <AlertCircle size={17} className="text-red-500" />;
    }

    if (isHospitalNotification(notification)) {
      return <Clock size={17} className="text-yellow-400" />;
    }

    return <Bell size={17} className="text-red-400" />;
  };

  const unreadCount = notifications.filter(
    (notification) => notification.isRead === false
  ).length;

  // DOWNLOAD MEDICAL REPORT
  const downloadMedicalReport = async (notification) => {
    if (currentUser?.role !== "user") {
      toast.error("Only the patient can download this report.");
      return;
    }

    if (
      !notification?.referenceId ||
      !isHospitalNotification(notification) ||
      !isResolvedHospitalNotification(notification)
    ) {
      toast.error("Medical report is not available yet.");
      return;
    }

    const caseId = notification.referenceId;

    try {
      setDownloadingId(notification._id || caseId);

      const response = await api.get(
        `/hospital-report/cases/${caseId}/pdf`,
        { responseType: "blob" }
      );

      const blob = new Blob([response.data], {
        type: "application/pdf",
      });

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = `SecureCircle-Medical-Report-${caseId}.pdf`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => {
        window.URL.revokeObjectURL(url);
      }, 1000);

      toast.success("Medical report downloaded successfully.");
    } catch (error) {
      console.error(
        "DOWNLOAD MEDICAL REPORT ERROR:",
        error.response?.data || error.message
      );

      toast.error(
        error.response?.data?.message ||
          "Failed to download medical report."
      );
    } finally {
      setDownloadingId(null);
    }
  };

  // MARK NOTIFICATION AS READ
  const markNotificationAsRead = async (notification) => {
    if (notification.isRead || !notification._id) return;

    try {
      await api.put(`/notifications/${notification._id}/read`);

      setNotifications((previous) =>
        previous.map((item) =>
          item._id === notification._id
            ? { ...item, isRead: true }
            : item
        )
      );
    } catch (error) {
      console.error(
        "MARK NOTIFICATION READ ERROR:",
        error.response?.data || error.message
      );

      toast.error("Failed to update notification.");
    }
  };

  // NOTIFICATION CLICK
  const handleNotificationClick = async (notification) => {
    await markNotificationAsRead(notification);

    setNotificationOpen(false);

    const referenceId = notification.referenceId;
    const referenceType = notification.referenceType;
    const type = notification.type;

    if (
      referenceId &&
      (
        referenceType === "COMPLAINT" ||
        [
          "COMPLAINT",
          "COMPLAINT_STATUS",
          "COMPLAINT_ASSIGNED",
          "POLICE_ASSIGNED",
        ].includes(type)
      )
    ) {
      navigate(`/complaints/${referenceId}`);
      return;
    }

    if (referenceId && (referenceType === "SOS" || type === "SOS")) {
      navigate(`/sos/${referenceId}`);
      return;
    }

    if (
      referenceId &&
      (
        referenceType === "HOSPITAL_CASE" ||
        type === "HOSPITAL_CASE"
      )
    ) {
      if (currentUser?.role === "hospital") {
        navigate(`/hospital-dashboard/cases/${referenceId}`);
      }
    }
  };

  // MARK ALL AS READ
  const markAllAsRead = async () => {
    if (unreadCount === 0) return;

    try {
      await api.put("/notifications/read-all");

      setNotifications((previous) =>
        previous.map((item) => ({ ...item, isRead: true }))
      );

      toast.success("All notifications marked as read.");
    } catch (error) {
      console.error(
        "MARK ALL READ ERROR:",
        error.response?.data || error.message
      );

      toast.error("Failed to mark notifications as read.");
    }
  };

  // DELETE NOTIFICATION
  const handleDeleteNotification = async (event, notificationId) => {
    event.stopPropagation();

    try {
      await api.delete(`/notifications/${notificationId}`);

      setNotifications((previous) =>
        previous.filter((item) => item._id !== notificationId)
      );

      toast.success("Notification deleted.");
    } catch (error) {
      console.error(
        "DELETE NOTIFICATION ERROR:",
        error.response?.data || error.message
      );

      toast.error("Failed to delete notification.");
    }
  };

  // FORMAT DATE
  const formatNotificationDate = (date) => {
    if (!date) return "";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "";

    return parsedDate.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // LOGOUT
  const handleLogout = () => {
    socket.disconnect();

    localStorage.removeItem("token");
    localStorage.removeItem("user");

    navigate("/login", { replace: true });
  };

  return (
    <header className="relative z-30 flex min-h-20 items-center justify-between gap-3 border-b border-slate-800 bg-slate-950 px-4 py-3 sm:px-6 md:px-8">
      <div className="min-w-0">
        <h2 className="text-xl font-bold text-white sm:text-2xl">
          Dashboard
        </h2>

        <p className="text-xs text-slate-400 sm:text-sm">
          Your Safety, Our Commitment
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        {/* SOS: desktop and tablet */}
        {currentUser?.role === "user" && (
          <div className="hidden sm:block">
            <SOSButton />
          </div>
        )}

        {/* SOS: small screens */}
        {currentUser?.role === "user" && (
          <div className="sm:hidden">
            <SOSButton mobile />
          </div>
        )}

        {/* NOTIFICATIONS */}
        <div ref={notificationRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setNotificationOpen((previous) => !previous);
              setProfileOpen(false);
            }}
            aria-label="Notifications"
            aria-expanded={notificationOpen}
            className="relative flex h-11 w-11 items-center justify-center rounded-xl border border-slate-800 bg-slate-900 transition hover:border-red-500/50 hover:bg-slate-800"
          >
            <Bell
              size={21}
              className={
                unreadCount > 0 ? "text-red-400" : "text-slate-300"
              }
            />

            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-slate-950 bg-red-500 px-1 text-[10px] font-bold text-white">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </button>

          {notificationOpen && (
            <div className="absolute right-0 top-14 z-[9999] w-96 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-800 p-4">
                <div>
                  <h3 className="font-semibold text-white">
                    Notifications
                  </h3>

                  <p className="mt-1 text-xs text-slate-500">
                    SecureCircle updates
                  </p>
                </div>

                {unreadCount > 0 && (
                  <span className="text-xs text-red-400">
                    {unreadCount} unread
                  </span>
                )}
              </div>

              {loadingNotifications ? (
                <div className="p-8 text-center text-sm text-slate-400">
                  Loading notifications...
                </div>
              ) : notifications.length === 0 ? (
                <div className="p-8 text-center">
                  <Bell
                    size={30}
                    className="mx-auto mb-3 text-slate-600"
                  />

                  <p className="text-sm text-slate-400">
                    No notifications
                  </p>

                  <p className="mt-1 text-xs text-slate-600">
                    Your SecureCircle updates will appear here.
                  </p>
                </div>
              ) : (
                <div className="max-h-96 overflow-y-auto">
                  {notifications.map((notification, index) => {
                    const isUnread = notification.isRead === false;

                    const isHospitalResolved =
                      isHospitalNotification(notification) &&
                      isResolvedHospitalNotification(notification);

                    const downloadKey =
                      notification._id || notification.referenceId;

                    return (
                      <div
                        key={
                          notification._id || `notification-${index}`
                        }
                        className={`border-b border-slate-800 p-4 transition hover:bg-slate-800/60 ${
                          isUnread ? "bg-slate-800/30" : ""
                        }`}
                      >
                        <div className="flex gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-800">
                            {getNotificationIcon(notification)}
                          </div>

                          <div className="min-w-0 flex-1">
                            <button
                              type="button"
                              onClick={() =>
                                handleNotificationClick(notification)
                              }
                              className="w-full text-left"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <p
                                  className={`text-sm font-medium ${
                                    isUnread
                                      ? "text-white"
                                      : "text-slate-300"
                                  }`}
                                >
                                  {notification.title ||
                                    "SecureCircle Notification"}
                                </p>

                                {isUnread && (
                                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-red-500" />
                                )}
                              </div>

                              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                                {notification.message ||
                                  "You have a new update."}
                              </p>
                            </button>

                            {isHospitalResolved && (
                              <button
                                type="button"
                                disabled={downloadingId === downloadKey}
                                onClick={() =>
                                  downloadMedicalReport(notification)
                                }
                                className="mt-3 inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
                              >
                                {downloadingId === downloadKey ? (
                                  <Loader2
                                    size={14}
                                    className="animate-spin"
                                  />
                                ) : (
                                  <Download size={14} />
                                )}

                                {downloadingId === downloadKey
                                  ? "Downloading..."
                                  : "Download Medical Report"}
                              </button>
                            )}

                            <div className="mt-2 flex flex-wrap items-center gap-2">
                              {notification.type && (
                                <span className="rounded-md bg-slate-800 px-2 py-1 text-[10px] text-slate-400">
                                  {notification.type}
                                </span>
                              )}

                              {notification.status && (
                                <span className="rounded-md bg-slate-800 px-2 py-1 text-[10px] text-slate-300">
                                  {notification.status}
                                </span>
                              )}
                            </div>

                            <div className="mt-2 flex items-center justify-between">
                              <p className="text-[10px] text-slate-600">
                                {formatNotificationDate(
                                  notification.createdAt
                                )}
                              </p>

                              <button
                                type="button"
                                onClick={(event) =>
                                  handleDeleteNotification(
                                    event,
                                    notification._id
                                  )
                                }
                                aria-label="Delete notification"
                                title="Delete notification"
                                className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 transition hover:bg-red-500/10 hover:text-red-400"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {notifications.length > 0 && unreadCount > 0 && (
                <div className="border-t border-slate-800">
                  <button
                    type="button"
                    onClick={markAllAsRead}
                    className="flex w-full items-center justify-center gap-2 px-3 py-3 text-xs text-green-400 transition hover:bg-slate-800"
                  >
                    <CheckCheck size={15} />
                    Mark all as read
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* PROFILE */}
        <div ref={profileRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setProfileOpen((previous) => !previous);
              setNotificationOpen(false);
            }}
            aria-label="Profile menu"
            aria-expanded={profileOpen}
            className="flex items-center gap-2 rounded-xl px-2 py-2 transition hover:bg-slate-900 sm:px-3"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-full border border-red-500/20 bg-red-500/10">
              <User size={19} className="text-red-500" />
            </div>

            <ChevronDown
              size={16}
              className={`hidden text-slate-400 transition-transform sm:block ${
                profileOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {profileOpen && (
            <div className="absolute right-0 top-14 z-[9999] w-56 overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  navigate("/profile");
                }}
                className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-slate-800"
              >
                <User size={18} className="text-slate-400" />
                <span className="text-white">Profile</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  navigate("/settings");
                }}
                className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-slate-800"
              >
                <Settings size={18} className="text-slate-400" />
                <span className="text-white">Settings</span>
              </button>

              <div className="border-t border-slate-800" />

              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-3 px-4 py-3 text-left text-red-400 transition hover:bg-red-500/10"
              >
                <LogOut size={18} />
                <span>Logout</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default Navbar;
