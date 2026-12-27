import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, Check, CheckCheck, LoaderCircle, X } from "lucide-react";

import api from "../../api/axios";
import socket from "../../services/socket";
import { useAuth } from "../../context/AuthContext";

const getNotificationList = (response) => {
  const data = response?.data;

  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.notifications)) return data.notifications;
  if (Array.isArray(data?.data?.notifications)) {
    return data.data.notifications;
  }

  return [];
};

const notificationIsRead = (item) =>
  Boolean(item?.isRead ?? item?.read ?? item?.readAt);

const formatDate = (date) => {
  if (!date) return "";

  const value = new Date(date);
  if (Number.isNaN(value.getTime())) return "";

  return value.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export default function HospitalNotificationBell() {
  const { user } = useAuth();

  const [notifications, setNotifications] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [markingAll, setMarkingAll] = useState(false);
  const [error, setError] = useState("");

  const unreadCount = useMemo(
    () => notifications.filter((item) => !notificationIsRead(item)).length,
    [notifications]
  );

  const fetchNotifications = useCallback(async () => {
    try {
      setError("");

      const response = await api.get("/notifications");
      setNotifications(getNotificationList(response));
    } catch (err) {
      console.error("Fetch hospital notifications:", err);
      setError(
        err.response?.data?.message || "Unable to load notifications."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user?._id) {
      setNotifications([]);
      setLoading(false);
      return undefined;
    }

    fetchNotifications();

    const joinRoom = () => {
      socket.emit("joinUserRoom", user._id);
    };

    const handleNewNotification = (notification) => {
      if (!notification?._id) {
        fetchNotifications();
        return;
      }

      setNotifications((current) => [
        notification,
        ...current.filter((item) => item._id !== notification._id),
      ]);
    };

    socket.on("connect", joinRoom);
    socket.on("newNotification", handleNewNotification);

    if (socket.connected) joinRoom();

    return () => {
      socket.off("connect", joinRoom);
      socket.off("newNotification", handleNewNotification);
    };
  }, [user?._id, fetchNotifications]);

  const markAsRead = async (item) => {
    if (!item?._id || notificationIsRead(item)) return;

    try {
      // Backend route assumed: PUT /api/notifications/:id/read
      await api.put(`/notifications/${item._id}/read`);

      setNotifications((current) =>
        current.map((notification) =>
          notification._id === item._id
            ? { ...notification, isRead: true, read: true }
            : notification
        )
      );
    } catch (err) {
      console.error("Mark notification as read:", err);
      setError(
        err.response?.data?.message || "Unable to mark as read."
      );
    }
  };

  const markAllAsRead = async () => {
    if (unreadCount === 0 || markingAll) return;

    try {
      setMarkingAll(true);
      setError("");

      // Backend route assumed: PUT /api/notifications/read-all
      await api.put("/notifications/read-all");

      setNotifications((current) =>
        current.map((item) => ({
          ...item,
          isRead: true,
          read: true,
        }))
      );
    } catch (err) {
      console.error("Mark all notifications as read:", err);
      setError(
        err.response?.data?.message || "Unable to mark all as read."
      );
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((value) => !value);
          if (!open) fetchNotifications();
        }}
        aria-label={`Notifications, ${unreadCount} unread`}
        aria-expanded={open}
        className="relative flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition hover:border-red-500/30 hover:bg-red-500/10 hover:text-white"
      >
        <Bell size={20} />

        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-[#070b14] bg-red-500 px-1 text-[10px] font-bold text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <>
            <button
              type="button"
              aria-label="Close notification panel"
              onClick={() => setOpen(false)}
              className="fixed inset-0 z-40 cursor-default"
            />

            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              className="absolute right-0 top-14 z-50 w-[min(360px,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-white/10 bg-[#0d1320] shadow-2xl shadow-black/40"
            >
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-4">
                <div>
                  <h3 className="font-semibold text-white">
                    Notifications
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    {unreadCount} unread
                  </p>
                </div>

                <button
                  type="button"
                  aria-label="Close"
                  onClick={() => setOpen(false)}
                  className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="flex items-center justify-between border-b border-white/5 px-4 py-3">
                <button
                  type="button"
                  onClick={fetchNotifications}
                  className="text-xs text-slate-400 hover:text-white"
                >
                  Refresh
                </button>

                <button
                  type="button"
                  onClick={markAllAsRead}
                  disabled={!unreadCount || markingAll}
                  className="flex items-center gap-1.5 text-xs text-red-400 hover:text-red-300 disabled:opacity-40"
                >
                  {markingAll ? (
                    <LoaderCircle size={14} className="animate-spin" />
                  ) : (
                    <CheckCheck size={14} />
                  )}
                  Mark all as read
                </button>
              </div>

              <div className="max-h-[400px] overflow-y-auto">
                {loading ? (
                  <div className="flex flex-col items-center gap-3 px-5 py-10">
                    <LoaderCircle
                      size={23}
                      className="animate-spin text-red-400"
                    />
                    <p className="text-sm text-slate-500">
                      Loading notifications...
                    </p>
                  </div>
                ) : error ? (
                  <div className="px-5 py-8 text-center">
                    <p className="text-sm text-red-400">{error}</p>
                    <button
                      type="button"
                      onClick={fetchNotifications}
                      className="mt-3 text-xs text-white underline"
                    >
                      Try again
                    </button>
                  </div>
                ) : notifications.length === 0 ? (
                  <div className="px-5 py-10 text-center">
                    <Bell
                      size={25}
                      className="mx-auto text-slate-500"
                    />
                    <p className="mt-3 text-sm font-medium text-white">
                      No notifications yet
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      New hospital case notifications will appear here.
                    </p>
                  </div>
                ) : (
                  notifications.map((item) => {
                    const read = notificationIsRead(item);

                    return (
                      <div
                        key={item._id}
                        className={`border-b border-white/5 px-4 py-4 hover:bg-white/[0.03] ${
                          !read ? "bg-red-500/[0.04]" : ""
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div
                            className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                              !read
                                ? "bg-red-500/10 text-red-400"
                                : "bg-white/5 text-slate-400"
                            }`}
                          >
                            <Bell size={17} />
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <h4 className="text-sm font-semibold text-white">
                                {item.title || "Notification"}
                              </h4>
                              {!read && (
                                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-red-500" />
                              )}
                            </div>

                            <p className="mt-1 text-xs leading-5 text-slate-400">
                              {item.message || "You have a new notification."}
                            </p>

                            <div className="mt-3 flex items-center justify-between gap-2">
                              <span className="text-[10px] text-slate-600">
                                {formatDate(item.createdAt)}
                              </span>

                              {!read && (
                                <button
                                  type="button"
                                  onClick={() => markAsRead(item)}
                                  className="flex items-center gap-1 text-[11px] text-red-400 hover:text-red-300"
                                >
                                  <Check size={12} />
                                  Mark read
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="border-t border-white/10 px-4 py-3">
                <p className="text-center text-[11px] text-slate-600">
                  SecureCircle Hospital Notifications
                </p>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}