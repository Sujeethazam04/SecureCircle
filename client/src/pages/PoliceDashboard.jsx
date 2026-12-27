
import { useCallback, useEffect, useMemo, useState } from "react";

import {
  ShieldAlert,
  MapPin,
  CheckCircle,
  Clock,
  Navigation,
  RefreshCw,
  AlertTriangle,
  Activity,
  FileText,
  Eye,
  Siren,
  Layers,
} from "lucide-react";

import { toast } from "react-hot-toast";

import socket from "../services/socket";

import {
  getPoliceAlerts,
  updatePoliceStatus,
} from "../services/policeAlertService";

import { getPoliceComplaints } from "../services/complaintService";

import PoliceCaseDetails from "../components/Police/PoliceCaseDetails";
import PoliceSosDetails from "../components/Police/PoliceSosDetails";
import PoliceNavbar from "../components/Police/PoliceNavbar";
import PoliceDutyControl from "../components/Police/PoliceDutyControl";

const PoliceDashboard = () => {
  const [alerts, setAlerts] = useState([]);
  const [complaints, setComplaints] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);

  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [selectedAlert, setSelectedAlert] = useState(null);

  const [activeTab, setActiveTab] = useState("all");

  // ==========================================
  // FETCH POLICE ALERTS
  // ==========================================

  const fetchAlerts = useCallback(async (showLoader = false) => {
    try {
      if (showLoader) {
        setRefreshing(true);
      }

      const response = await getPoliceAlerts();

      if (response?.success) {
        setAlerts(response.alerts || []);
      } else {
        setAlerts([]);
      }
    } catch (error) {
      console.error("Police Alerts Error:", error);

      toast.error(
        error?.response?.data?.message ||
          "Failed to load emergency alerts"
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // ==========================================
  // FETCH ASSIGNED COMPLAINTS
  // ==========================================

  const fetchComplaints = useCallback(async () => {
    try {
      const response = await getPoliceComplaints();

      if (response?.success) {
        setComplaints(response.complaints || []);
      } else {
        setComplaints([]);
      }
    } catch (error) {
      console.error("Police Complaints Error:", error);

      toast.error(
        error?.response?.data?.message ||
          "Failed to load assigned complaints"
      );
    }
  }, []);

  // ==========================================
  // INITIAL LOAD
  // ==========================================

  useEffect(() => {
    fetchAlerts();
    fetchComplaints();
  }, [fetchAlerts, fetchComplaints]);

  // ==========================================
  // SOCKET CONNECTION
  // ==========================================

  useEffect(() => {
    socket.connect();
    socket.emit("joinPoliceRoom");

    const handleNewPoliceAlert = (data) => {
      console.log("New Police Alert:", data);

      toast.error("🚨 New Emergency Alert Received!");

      fetchAlerts();
    };

    socket.on("newPoliceAlert", handleNewPoliceAlert);

    return () => {
      socket.off("newPoliceAlert", handleNewPoliceAlert);
      socket.disconnect();
    };
  }, [fetchAlerts]);

  // ==========================================
  // AUTO REFRESH
  // ==========================================

  useEffect(() => {
    const interval = setInterval(() => {
      fetchAlerts();
      fetchComplaints();
    }, 10000);

    return () => clearInterval(interval);
  }, [fetchAlerts, fetchComplaints]);

  // ==========================================
  // UPDATE POLICE ALERT STATUS
  // ==========================================

  const handleStatusUpdate = async (alertId, status) => {
    if (updatingId) return;

    try {
      setUpdatingId(alertId);

      const response = await updatePoliceStatus(alertId, status);

      if (!response?.success) {
        toast.error(
          response?.message || "Failed to update alert"
        );
        return;
      }

      const updatedAlert = response.alert;

      setAlerts((previousAlerts) =>
        previousAlerts.map((alert) =>
          alert._id === alertId
            ? {
                ...alert,
                ...(updatedAlert || {}),
                status,
              }
            : alert
        )
      );

      setSelectedAlert((previousAlert) =>
        previousAlert?._id === alertId
          ? {
              ...previousAlert,
              ...(updatedAlert || {}),
              status,
            }
          : previousAlert
      );

      toast.success(`SOS alert ${status} successfully`);
    } catch (error) {
      console.error("SOS Status Update Error:", error);

      toast.error(
        error?.response?.data?.message ||
          "Failed to update SOS alert"
      );
    } finally {
      setUpdatingId(null);
    }
  };

  // ==========================================
  // OPEN GOOGLE MAPS
  // ==========================================

  const openGoogleMaps = (latitude, longitude) => {
    if (
      latitude === undefined ||
      latitude === null ||
      longitude === undefined ||
      longitude === null
    ) {
      toast.error("Location coordinates are unavailable");
      return;
    }

    const url = `https://www.google.com/maps?q=${latitude},${longitude}`;

    window.open(url, "_blank", "noopener,noreferrer");
  };

  // ==========================================
  // REFRESH DASHBOARD
  // ==========================================

  const handleRefresh = async () => {
    await Promise.all([
      fetchAlerts(true),
      fetchComplaints(),
    ]);
  };

  // ==========================================
  // SOS STATISTICS
  // ==========================================

  const totalAlerts = alerts.length;

  const pendingAlerts = alerts.filter(
    (alert) => alert.status === "pending"
  ).length;

  const acceptedAlerts = alerts.filter(
    (alert) => alert.status === "accepted"
  ).length;

  const resolvedAlerts = alerts.filter(
    (alert) => alert.status === "resolved"
  ).length;

  // ==========================================
  // COMPLAINT + SOS CASE DATA
  // ==========================================

  const allCases = useMemo(() => {
    const complaintCases = complaints.map((complaint) => ({
      ...complaint,
      recordType: "complaint",
    }));

    const sosCases = alerts.map((alert) => ({
      ...alert,
      recordType: "sos",
    }));

    return [...sosCases, ...complaintCases].sort(
      (first, second) => {
        const firstDate = new Date(first.createdAt || 0).getTime();
        const secondDate = new Date(second.createdAt || 0).getTime();

        return secondDate - firstDate;
      }
    );
  }, [alerts, complaints]);

  // ==========================================
  // CASE STATISTICS
  // ==========================================

  const totalCases = allCases.length;

  const pendingCases =
    complaints.filter((item) => item.status === "Pending").length +
    alerts.filter((item) => item.status === "pending").length;

  const investigationCases =
    complaints.filter(
      (item) => item.status === "Under Investigation"
    ).length +
    alerts.filter((item) => item.status === "accepted").length;

  const resolvedCases =
    complaints.filter((item) => item.status === "Resolved").length +
    alerts.filter((item) => item.status === "resolved").length;

  // ==========================================
  // FILTER CASES BY TAB
  // ==========================================

  const visibleCases = useMemo(() => {
    if (activeTab === "complaints") {
      return allCases.filter(
        (item) => item.recordType === "complaint"
      );
    }

    if (activeTab === "sos") {
      return allCases.filter(
        (item) => item.recordType === "sos"
      );
    }

    return allCases;
  }, [activeTab, allCases]);

  // ==========================================
  // FORMAT DATE
  // ==========================================

  const formatDate = (date) => {
    if (!date) return "Unknown";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Unknown";
    }

    return parsedDate.toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  // ==========================================
  // LOADING SCREEN
  // ==========================================

  if (loading) {
    return (
      <div className="min-h-screen bg-[#070707] text-white">
        <PoliceNavbar />

        <div className="flex min-h-[70vh] items-center justify-center">
          <div className="text-center">
            <RefreshCw
              size={38}
              className="mx-auto mb-4 animate-spin text-red-500"
            />

            <p className="text-gray-400">
              Loading Police Dashboard...
            </p>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // MAIN DASHBOARD
  // ==========================================

  return (
    <div className="min-h-screen bg-[#070707] text-white">
      <PoliceNavbar />

      <main className="mx-auto max-w-7xl px-6 py-8">
        {/* DASHBOARD HEADER */}

        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-red-500/20 bg-red-500/10">
              <ShieldAlert size={24} className="text-red-500" />
            </div>

            <div>
              <h1 className="text-2xl font-bold">
                Police Dashboard
              </h1>

              <div className="mt-1 flex items-center gap-2">
                <span className="h-2 w-2 animate-pulse rounded-full bg-green-500" />

                <span className="text-sm text-gray-400">
                  Live monitoring active
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 transition hover:bg-white/10 disabled:opacity-50"
          >
            <RefreshCw
              size={17}
              className={refreshing ? "animate-spin" : ""}
            />

            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {/* POLICE DUTY MANAGEMENT */}

        <div className="mb-8">
          <PoliceDutyControl />
        </div>

        {/* SOS STATISTICS */}

        <div className="mb-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Total Alerts"
            value={totalAlerts}
            icon={ShieldAlert}
            iconClass="text-red-500"
            iconBg="bg-red-500/10"
          />

          <StatCard
            label="Pending"
            value={pendingAlerts}
            icon={Clock}
            iconClass="text-yellow-500"
            iconBg="bg-yellow-500/10"
          />

          <StatCard
            label="Accepted"
            value={acceptedAlerts}
            icon={Activity}
            iconClass="text-orange-500"
            iconBg="bg-orange-500/10"
          />

          <StatCard
            label="Resolved"
            value={resolvedAlerts}
            icon={CheckCircle}
            iconClass="text-green-500"
            iconBg="bg-green-500/10"
          />
        </div>

        {/* EMERGENCY ALERTS */}

        <section className="mb-12">
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-bold">
                Emergency Alerts
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Real-time SOS alerts assigned to your account
              </p>
            </div>

            <span className="w-fit rounded-full border border-red-500/20 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-400">
              {pendingAlerts} Pending
            </span>
          </div>

          {alerts.length === 0 ? (
            <EmptyState
              icon={CheckCircle}
              title="No Emergency Alerts"
              message="There are currently no emergency alerts assigned to you."
              iconClass="text-green-500"
            />
          ) : (
            <div className="space-y-4">
              {alerts.map((alert) => (
                <div
                  key={alert._id}
                  className="rounded-2xl border border-white/10 bg-[#0d0d0d] p-5 transition hover:border-red-500/20"
                >
                  <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                    <div className="flex gap-4">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-red-500/20 bg-red-500/10">
                        <AlertTriangle
                          size={22}
                          className="text-red-500"
                        />
                      </div>

                      <div>
                        <h3 className="text-lg font-semibold">
                          Emergency SOS
                        </h3>

                        <p className="mt-1 text-sm text-gray-500">
                          {formatDate(alert.createdAt)}
                        </p>

                        <p className="mt-1 break-all text-xs text-gray-600">
                          Alert ID: {alert._id}
                        </p>
                      </div>
                    </div>

                    <StatusBadge status={alert.status} />
                  </div>

                  <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
                    <InfoCard
                      label="User"
                      value={alert.user?.name || "Unknown User"}
                      detail={
                        alert.user?.phone ||
                        alert.user?.email ||
                        "No contact"
                      }
                    />

                    <InfoCard
                      label="Location"
                      value={
                        <>
                          <MapPin
                            size={15}
                            className="inline text-red-500"
                          />{" "}
                          Location Received
                        </>
                      }
                      detail={
                        alert.location?.latitude != null &&
                        alert.location?.longitude != null
                          ? `${alert.location.latitude}, ${alert.location.longitude}`
                          : "Location not available"
                      }
                    />

                    <InfoCard
                      label="Alert Message"
                      value={
                        alert.message || "Emergency Police Alert"
                      }
                    />
                  </div>

                  <div className="mt-5 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedAlert(alert)
                      }
                      className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm transition hover:bg-white/10"
                    >
                      <Eye size={16} />
                      View SOS
                    </button>

                    {alert.location && (
                      <button
                        type="button"
                        onClick={() =>
                          openGoogleMaps(
                            alert.location.latitude,
                            alert.location.longitude
                          )
                        }
                        className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm transition hover:bg-white/10"
                      >
                        <Navigation size={16} />
                        Open Maps
                      </button>
                    )}

                    {alert.status === "pending" && (
                      <button
                        type="button"
                        onClick={() =>
                          handleStatusUpdate(alert._id, "accepted")
                        }
                        disabled={updatingId === alert._id}
                        className="flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm text-white transition hover:bg-orange-600 disabled:opacity-50"
                      >
                        <CheckCircle size={16} />

                        {updatingId === alert._id
                          ? "Updating..."
                          : "Accept Alert"}
                      </button>
                    )}

                    {alert.status === "accepted" && (
                      <button
                        type="button"
                        onClick={() =>
                          handleStatusUpdate(alert._id, "resolved")
                        }
                        disabled={updatingId === alert._id}
                        className="flex items-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-sm text-white transition hover:bg-green-700 disabled:opacity-50"
                      >
                        <CheckCircle size={16} />

                        {updatingId === alert._id
                          ? "Updating..."
                          : "Mark Resolved"}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* CASE MANAGEMENT */}

        <section>
          <div className="mb-5 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-xl font-bold">
                <FileText size={21} className="text-red-500" />
                Case Management
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Manage your assigned complaints and emergency SOS cases
              </p>
            </div>

            <span className="w-fit rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-gray-400">
              {totalCases} Total Cases
            </span>
          </div>

          {/* CASE STATISTICS */}

          <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
            <CaseStatCard
              label="Total Cases"
              value={totalCases}
              valueClass="text-white"
            />

            <CaseStatCard
              label="Pending"
              value={pendingCases}
              valueClass="text-yellow-400"
            />

            <CaseStatCard
              label="In Progress"
              value={investigationCases}
              valueClass="text-orange-400"
            />

            <CaseStatCard
              label="Resolved"
              value={resolvedCases}
              valueClass="text-green-400"
            />
          </div>

          {/* CASE TABS */}

          <div className="mb-6 flex flex-wrap gap-2 rounded-2xl border border-white/10 bg-[#0d0d0d] p-2">
            <CaseTab
              active={activeTab === "all"}
              onClick={() => setActiveTab("all")}
              icon={Layers}
              label="All Cases"
              count={totalCases}
            />

            <CaseTab
              active={activeTab === "complaints"}
              onClick={() => setActiveTab("complaints")}
              icon={FileText}
              label="Complaints"
              count={complaints.length}
            />

            <CaseTab
              active={activeTab === "sos"}
              onClick={() => setActiveTab("sos")}
              icon={Siren}
              label="SOS Cases"
              count={alerts.length}
            />
          </div>

          {/* CASE LIST */}

          {visibleCases.length === 0 ? (
            <EmptyState
              icon={activeTab === "sos" ? Siren : FileText}
              title={
                activeTab === "sos"
                  ? "No SOS Cases"
                  : activeTab === "complaints"
                    ? "No Complaints Assigned"
                    : "No Cases Assigned"
              }
              message={
                activeTab === "sos"
                  ? "Assigned SOS alerts will appear here."
                  : activeTab === "complaints"
                    ? "Complaints assigned to you will appear here."
                    : "Your assigned complaints and SOS cases will appear here."
              }
              iconClass="text-gray-600"
            />
          ) : (
            <div className="space-y-4">
              {visibleCases.map((item) =>
                item.recordType === "sos" ? (
                  <SosCaseCard
                    key={`sos-${item._id}`}
                    alert={item}
                    formatDate={formatDate}
                    onView={() => setSelectedAlert(item)}
                    onStatusUpdate={handleStatusUpdate}
                    updating={updatingId === item._id}
                    onOpenMap={openGoogleMaps}
                  />
                ) : (
                  <ComplaintCaseCard
                    key={`complaint-${item._id}`}
                    complaint={item}
                    formatDate={formatDate}
                    onView={() => setSelectedComplaint(item)}
                    onOpenMap={openGoogleMaps}
                  />
                )
              )}
            </div>
          )}
        </section>
      </main>

      {/* COMPLAINT DETAILS */}

      {selectedComplaint && (
        <PoliceCaseDetails
          complaint={selectedComplaint}
          onClose={() => setSelectedComplaint(null)}
        />
      )}

      {/* SOS DETAILS */}

      {selectedAlert && (
        <PoliceSosDetails
          alert={selectedAlert}
          onClose={() => setSelectedAlert(null)}
          onStatusUpdate={handleStatusUpdate}
          updating={updatingId === selectedAlert._id}
        />
      )}
    </div>
  );
};

// ==========================================
// STAT CARD
// ==========================================

const StatCard = ({
  label,
  value,
  icon: Icon,
  iconClass,
  iconBg,
}) => (
  <div className="rounded-2xl border border-white/10 bg-[#0d0d0d] p-5">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm text-gray-500">{label}</p>
        <h2 className="mt-2 text-3xl font-bold">{value}</h2>
      </div>

      <div
        className={`flex h-11 w-11 items-center justify-center rounded-xl ${iconBg}`}
      >
        <Icon size={22} className={iconClass} />
      </div>
    </div>
  </div>
);

// ==========================================
// CASE STAT CARD
// ==========================================

const CaseStatCard = ({ label, value, valueClass }) => (
  <div className="rounded-xl border border-white/10 bg-[#0d0d0d] p-4">
    <p className="text-xs text-gray-500">{label}</p>

    <p className={`mt-1 text-2xl font-bold ${valueClass}`}>
      {value}
    </p>
  </div>
);

// ==========================================
// CASE TAB
// ==========================================

const CaseTab = ({ active, onClick, icon: Icon, label, count }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={active}
    className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium transition ${
      active
        ? "bg-red-600 text-white shadow-lg shadow-red-950/30"
        : "text-gray-400 hover:bg-white/5 hover:text-white"
    }`}
  >
    <Icon size={16} />
    {label}

    <span
      className={`rounded-full px-2 py-0.5 text-xs ${
        active
          ? "bg-white/20 text-white"
          : "bg-white/5 text-gray-400"
      }`}
    >
      {count}
    </span>
  </button>
);

// ==========================================
// INFO CARD
// ==========================================

const InfoCard = ({ label, value, detail }) => (
  <div className="rounded-xl bg-white/[0.03] p-4">
    <p className="mb-1 text-xs text-gray-500">{label}</p>

    <p className="break-words font-medium">{value}</p>

    {detail && (
      <p className="mt-1 break-words text-xs text-gray-500">
        {detail}
      </p>
    )}
  </div>
);

// ==========================================
// SOS CASE CARD
// ==========================================

const SosCaseCard = ({
  alert,
  formatDate,
  onView,
  onStatusUpdate,
  updating,
  onOpenMap,
}) => (
  <div className="rounded-2xl border border-red-500/15 bg-[#0d0d0d] p-5 transition hover:border-red-500/30">
    <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
      <div className="flex gap-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-red-500/20 bg-red-500/10">
          <Siren size={21} className="text-red-500" />
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-semibold">
              Emergency SOS
            </h3>

            <span className="rounded-full border border-red-500/20 bg-red-500/10 px-2.5 py-1 text-[10px] font-semibold text-red-400">
              SOS CASE
            </span>
          </div>

          <p className="mt-1 break-all text-xs text-gray-500">
            Alert ID: {alert._id}
          </p>

          <p className="mt-1 text-sm text-gray-500">
            {formatDate(alert.createdAt)}
          </p>
        </div>
      </div>

      <StatusBadge status={alert.status} />
    </div>

    <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
      <InfoCard
        label="Reported By"
        value={alert.user?.name || "Unknown User"}
        detail={
          alert.user?.phone ||
          alert.user?.email ||
          "Contact unavailable"
        }
      />

      <InfoCard
        label="SOS Location"
        value={
          alert.location?.latitude != null &&
          alert.location?.longitude != null
            ? `${alert.location.latitude}, ${alert.location.longitude}`
            : "Location unavailable"
        }
        detail="Emergency coordinates"
      />

      <InfoCard
        label="Emergency Message"
        value={alert.message || "Emergency Police Alert"}
      />
    </div>

    <div className="mt-5 flex flex-wrap gap-3">
      <button
        type="button"
        onClick={onView}
        className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm transition hover:bg-white/10"
      >
        <Eye size={16} />
        View SOS Details
      </button>

      {alert.location?.latitude != null &&
        alert.location?.longitude != null && (
          <button
            type="button"
            onClick={() =>
              onOpenMap(
                alert.location.latitude,
                alert.location.longitude
              )
            }
            className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm transition hover:bg-white/10"
          >
            <Navigation size={16} />
            Open Maps
          </button>
        )}

      {alert.status === "pending" && (
        <button
          type="button"
          onClick={() => onStatusUpdate(alert._id, "accepted")}
          disabled={updating}
          className="flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm text-white transition hover:bg-orange-600 disabled:opacity-50"
        >
          <CheckCircle size={16} />
          {updating ? "Updating..." : "Accept SOS"}
        </button>
      )}

      {alert.status === "accepted" && (
        <button
          type="button"
          onClick={() => onStatusUpdate(alert._id, "resolved")}
          disabled={updating}
          className="flex items-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-sm text-white transition hover:bg-green-700 disabled:opacity-50"
        >
          <CheckCircle size={16} />
          {updating ? "Updating..." : "Resolve SOS"}
        </button>
      )}
    </div>
  </div>
);

// ==========================================
// COMPLAINT CASE CARD
// ==========================================

const ComplaintCaseCard = ({
  complaint,
  formatDate,
  onView,
  onOpenMap,
}) => (
  <div className="rounded-2xl border border-white/10 bg-[#0d0d0d] p-5 transition hover:border-white/20">
    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
      <div className="flex gap-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-blue-500/20 bg-blue-500/10">
          <FileText size={21} className="text-blue-400" />
        </div>

        <div className="min-w-0">
          <h3 className="text-lg font-semibold">
            {complaint.title || "Untitled Case"}
          </h3>

          <p className="mt-1 break-all text-xs text-gray-500">
            Case ID: {complaint._id}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-gray-400">
          {complaint.category || "Other"}
        </span>

        <PriorityBadge priority={complaint.priority} />

        <ComplaintStatusBadge status={complaint.status} />
      </div>
    </div>

    <div className="mt-5 rounded-xl bg-white/[0.03] p-4">
      <p className="mb-2 text-xs text-gray-500">
        Complaint
      </p>

      <p className="whitespace-pre-wrap text-sm leading-6 text-gray-300">
        {complaint.description
          ? complaint.description.length > 220
            ? `${complaint.description.slice(0, 220)}...`
            : complaint.description
          : "No description available."}
      </p>
    </div>

    <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
      <InfoCard
        label="Complainant"
        value={complaint.user?.name || "Unknown User"}
      />

      <InfoCard
        label="Contact"
        value={
          complaint.user?.phone ||
          complaint.user?.email ||
          "Not available"
        }
      />

      <InfoCard
        label="Submitted"
        value={formatDate(complaint.createdAt)}
      />
    </div>

    {complaint.location && (
      <div className="mt-4 flex flex-col gap-3 rounded-xl bg-white/[0.03] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <MapPin
            size={18}
            className="mt-0.5 shrink-0 text-red-500"
          />

          <div>
            <p className="text-sm font-medium">
              {complaint.location.address || "Complaint Location"}
            </p>

            {complaint.location.latitude != null &&
              complaint.location.longitude != null && (
                <p className="mt-1 text-xs text-gray-500">
                  {complaint.location.latitude},{" "}
                  {complaint.location.longitude}
                </p>
              )}
          </div>
        </div>

        {complaint.location.latitude != null &&
          complaint.location.longitude != null && (
            <button
              type="button"
              onClick={() =>
                onOpenMap(
                  complaint.location.latitude,
                  complaint.location.longitude
                )
              }
              className="flex items-center justify-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm transition hover:bg-white/10"
            >
              <Navigation size={15} />
              Maps
            </button>
          )}
      </div>
    )}

    <div className="mt-5 flex justify-end">
      <button
        type="button"
        onClick={onView}
        className="flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-medium transition hover:bg-red-700"
      >
        <Eye size={17} />
        View Case
      </button>
    </div>
  </div>
);

// ==========================================
// SOS STATUS BADGE
// ==========================================

const StatusBadge = ({ status }) => {
  const classes = {
    pending:
      "border-yellow-500/20 bg-yellow-500/10 text-yellow-400",
    accepted:
      "border-orange-500/20 bg-orange-500/10 text-orange-400",
    resolved:
      "border-green-500/20 bg-green-500/10 text-green-400",
    rejected:
      "border-red-500/20 bg-red-500/10 text-red-400",
  };

  return (
    <span
      className={`w-fit rounded-full border px-3 py-1.5 text-xs font-medium ${
        classes[status] ||
        "border-gray-500/20 bg-gray-500/10 text-gray-400"
      }`}
    >
      {status?.toUpperCase() || "UNKNOWN"}
    </span>
  );
};

// ==========================================
// PRIORITY BADGE
// ==========================================

const PriorityBadge = ({ priority }) => {
  const classes = {
    Emergency:
      "border-red-500/20 bg-red-500/10 text-red-400",
    High:
      "border-orange-500/20 bg-orange-500/10 text-orange-400",
    Medium:
      "border-yellow-500/20 bg-yellow-500/10 text-yellow-400",
    Low:
      "border-green-500/20 bg-green-500/10 text-green-400",
  };

  return (
    <span
      className={`rounded-full border px-3 py-1 text-xs ${
        classes[priority] ||
        "border-white/10 bg-white/5 text-gray-400"
      }`}
    >
      {priority || "Medium"}
    </span>
  );
};

// ==========================================
// COMPLAINT STATUS BADGE
// ==========================================

const ComplaintStatusBadge = ({ status }) => {
  const classes = {
    Pending:
      "border-yellow-500/20 bg-yellow-500/10 text-yellow-400",
    Accepted:
      "border-blue-500/20 bg-blue-500/10 text-blue-400",
    "Under Investigation":
      "border-orange-500/20 bg-orange-500/10 text-orange-400",
    Resolved:
      "border-green-500/20 bg-green-500/10 text-green-400",
    Rejected:
      "border-red-500/20 bg-red-500/10 text-red-400",
  };

  return (
    <span
      className={`rounded-full border px-3 py-1 text-xs ${
        classes[status] ||
        "border-white/10 bg-white/5 text-gray-400"
      }`}
    >
      {status || "Pending"}
    </span>
  );
};

// ==========================================
// EMPTY STATE
// ==========================================

const EmptyState = ({
  icon: Icon,
  title,
  message,
  iconClass,
}) => (
  <div className="rounded-2xl border border-white/10 bg-[#0d0d0d] p-10 text-center">
    <Icon
      size={42}
      className={`mx-auto mb-4 ${iconClass}`}
    />

    <h3 className="text-lg font-semibold">{title}</h3>

    <p className="mt-2 text-sm text-gray-500">
      {message}
    </p>
  </div>
);

export default PoliceDashboard;
