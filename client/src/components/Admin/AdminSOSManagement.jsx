
import { useCallback, useEffect, useState } from "react";

import {
    AlertTriangle,
    RefreshCw,
    MapPin,
    User,
    Clock,
    ShieldCheck,
    Hospital,
    UserRoundCheck,
} from "lucide-react";

import socket from "../../services/socket";

import {
    getAdminSOSAlerts,
    getAssignablePoliceOfficers,
    assignPoliceToSOS,
} from "../../services/adminSOSService";

// ==========================================
// DATE FORMATTER
// ==========================================

const formatDate = (date) => {
    if (!date) return "Unknown";

    return new Date(date).toLocaleString();
};

// ==========================================
// STATUS STYLES
// ==========================================

const getStatusStyle = (status) => {
    const styles = {
        pending: "border-yellow-500/30 bg-yellow-500/10 text-yellow-400",
        accepted: "border-blue-500/30 bg-blue-500/10 text-blue-400",
        resolved: "border-green-500/30 bg-green-500/10 text-green-400",
        rejected: "border-red-500/30 bg-red-500/10 text-red-400",
    };

    return styles[status] ||
        "border-gray-500/30 bg-gray-500/10 text-gray-400";
};

// ==========================================
// ADMIN SOS MANAGEMENT
// ==========================================

function AdminSOSManagement() {
    const [alerts, setAlerts] = useState([]);
    const [officers, setOfficers] = useState([]);

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const [processingId, setProcessingId] = useState("");
    const [selectedOfficers, setSelectedOfficers] = useState({});

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    // ==========================================
    // FETCH SOS ALERTS AND OFFICERS
    // ==========================================

    const loadSOSData = useCallback(async (isRefresh = false) => {
        if (isRefresh) {
            setRefreshing(true);
        } else {
            setLoading(true);
        }

        setError("");

        try {
            const [alertResult, officerResult] = await Promise.all([
                getAdminSOSAlerts(),
                getAssignablePoliceOfficers(),
            ]);

            setAlerts(alertResult.alerts || []);
            setOfficers(officerResult.officers || []);

        } catch (err) {
            console.error(
                "ADMIN SOS LOAD ERROR:",
                err?.response?.data || err.message
            );

            setError(
                err?.response?.data?.message ||
                "Failed to load SOS management data."
            );
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    // ==========================================
    // INITIAL LOAD
    // ==========================================

    useEffect(() => {
        loadSOSData();
    }, [loadSOSData]);

    // ==========================================
    // REAL-TIME ADMIN SOS EVENTS
    // ==========================================

    useEffect(() => {
        const handleAdminSOSUpdate = () => {
            loadSOSData(true);
        };

        socket.on("newAdminPoliceAlert", handleAdminSOSUpdate);

        return () => {
            socket.off("newAdminPoliceAlert", handleAdminSOSUpdate);
        };
    }, [loadSOSData]);

    // ==========================================
    // ASSIGN / REASSIGN POLICE
    // ==========================================

    const handleAssignment = async (alert) => {
        const policeId = selectedOfficers[alert._id];

        if (!policeId) {
            setError("Please select a police officer first.");
            return;
        }

        try {
            setProcessingId(alert._id);
            setError("");
            setSuccess("");

            const response = await assignPoliceToSOS(
                alert._id,
                policeId
            );

            setSuccess(
                response.message || "Police officer assigned successfully."
            );

            setSelectedOfficers((previous) => ({
                ...previous,
                [alert._id]: "",
            }));

            await loadSOSData(true);

        } catch (err) {
            console.error(
                "SOS ASSIGNMENT ERROR:",
                err?.response?.data || err.message
            );

            setError(
                err?.response?.data?.message ||
                "Failed to assign police officer."
            );
        } finally {
            setProcessingId("");
        }
    };

    // ==========================================
    // STATISTICS
    // ==========================================

    const pendingCount = alerts.filter(
        (alert) => alert.status === "pending"
    ).length;

    const unassignedCount = alerts.filter(
        (alert) => !alert.assignedPolice
    ).length;

    const acceptedCount = alerts.filter(
        (alert) => alert.status === "accepted"
    ).length;

    // ==========================================
    // LOADING
    // ==========================================

    if (loading) {
        return (
            <section className="mb-8 rounded-3xl border border-white/10 bg-white/[0.03] p-10 text-center">
                <RefreshCw
                    size={30}
                    className="mx-auto mb-3 animate-spin text-red-400"
                />

                <p className="text-gray-400">
                    Loading SOS management...
                </p>
            </section>
        );
    }

    // ==========================================
    // MAIN UI
    // ==========================================

    return (
        <section className="mb-8 overflow-hidden rounded-3xl border border-red-500/20 bg-white/[0.03]">

            {/* HEADER */}

            <div className="flex flex-col gap-4 border-b border-white/10 p-6 sm:flex-row sm:items-center sm:justify-between">

                <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-red-500/20 bg-red-500/10">
                        <AlertTriangle
                            size={24}
                            className="text-red-400"
                        />
                    </div>

                    <div>
                        <h2 className="text-xl font-semibold">
                            Emergency SOS Management
                        </h2>

                        <p className="mt-1 text-sm text-gray-500">
                            Monitor emergency alerts and assign police officers.
                        </p>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={() => loadSOSData(true)}
                    disabled={refreshing}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm hover:bg-white/10 disabled:opacity-50"
                >
                    <RefreshCw
                        size={16}
                        className={refreshing ? "animate-spin" : ""}
                    />

                    Refresh
                </button>
            </div>

            <div className="p-6">

                {/* ERROR */}

                {error && (
                    <div className="mb-5 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
                        {error}
                    </div>
                )}

                {/* SUCCESS */}

                {success && (
                    <div className="mb-5 rounded-xl border border-green-500/20 bg-green-500/10 p-4 text-sm text-green-300">
                        {success}
                    </div>
                )}

                {/* STATISTICS */}

                <div className="mb-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

                    <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
                        <p className="text-sm text-gray-500">
                            Total SOS Alerts
                        </p>

                        <p className="mt-2 text-3xl font-bold">
                            {alerts.length}
                        </p>
                    </div>

                    <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
                        <p className="text-sm text-gray-500">
                            Pending Alerts
                        </p>

                        <p className="mt-2 text-3xl font-bold text-yellow-400">
                            {pendingCount}
                        </p>
                    </div>

                    <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
                        <p className="text-sm text-gray-500">
                            Unassigned Alerts
                        </p>

                        <p className="mt-2 text-3xl font-bold text-red-400">
                            {unassignedCount}
                        </p>
                    </div>

                    <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
                        <p className="text-sm text-gray-500">
                            Accepted Alerts
                        </p>

                        <p className="mt-2 text-3xl font-bold text-blue-400">
                            {acceptedCount}
                        </p>
                    </div>
                </div>

                {/* ALERT LIST */}

                {alerts.length === 0 ? (
                    <div className="rounded-2xl border border-white/10 bg-black/20 py-14 text-center">
                        <ShieldCheck
                            size={42}
                            className="mx-auto mb-3 text-gray-600"
                        />

                        <h3 className="font-semibold">
                            No SOS Alerts
                        </h3>

                        <p className="mt-2 text-sm text-gray-500">
                            New emergency SOS alerts will appear here.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-5">

                        {alerts.map((alert) => {
                            const isProcessing =
                                processingId === alert._id;

                            const assignedOfficer =
                                alert.assignedPolice;

                            const canAssign =
                                alert.status !== "resolved";

                            const latitude =
                                alert.location?.latitude;

                            const longitude =
                                alert.location?.longitude;

                            const mapUrl =
                                Number.isFinite(latitude) &&
                                Number.isFinite(longitude)
                                    ? `https://www.google.com/maps?q=${latitude},${longitude}`
                                    : null;

                            return (
                                <article
                                    key={alert._id}
                                    className="rounded-2xl border border-white/10 bg-black/20 p-5"
                                >

                                    {/* ALERT HEADER */}

                                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">

                                        <div>
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h3 className="font-semibold">
                                                    Emergency SOS
                                                </h3>

                                                <span
                                                    className={`rounded-full border px-3 py-1 text-xs capitalize ${getStatusStyle(
                                                        alert.status
                                                    )}`}
                                                >
                                                    {alert.status}
                                                </span>

                                                {!assignedOfficer && (
                                                    <span className="rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1 text-xs text-red-300">
                                                        Unassigned
                                                    </span>
                                                )}
                                            </div>

                                            <p className="mt-2 break-all text-xs text-gray-500">
                                                Alert ID: {alert._id}
                                            </p>
                                        </div>

                                        <div className="flex items-center gap-2 text-xs text-gray-500">
                                            <Clock size={14} />
                                            {formatDate(alert.createdAt)}
                                        </div>
                                    </div>

                                    {/* USER DETAILS */}

                                    <div className="mt-5 grid gap-4 md:grid-cols-2">

                                        <div className="rounded-xl border border-white/5 bg-white/[0.02] p-4">
                                            <div className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-300">
                                                <User size={16} />
                                                Emergency User
                                            </div>

                                            <p className="font-semibold">
                                                {alert.user?.name || "Unknown User"}
                                            </p>

                                            <p className="mt-1 break-all text-sm text-gray-500">
                                                {alert.user?.email || "No email"}
                                            </p>

                                            <p className="mt-1 text-sm text-gray-500">
                                                {alert.user?.phone || "No phone"}
                                            </p>
                                        </div>

                                        {/* LOCATION */}

                                        <div className="rounded-xl border border-white/5 bg-white/[0.02] p-4">
                                            <div className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-300">
                                                <MapPin size={16} />
                                                Emergency Location
                                            </div>

                                            <p className="text-sm text-gray-400">
                                                {latitude}, {longitude}
                                            </p>

                                            {mapUrl && (
                                                <a
                                                    href={mapUrl}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="mt-3 inline-flex items-center gap-2 text-sm text-blue-400 hover:text-blue-300"
                                                >
                                                    Open Google Maps
                                                </a>
                                            )}
                                        </div>
                                    </div>

                                    {/* ASSIGNED OFFICER */}

                                    <div className="mt-4 rounded-xl border border-white/5 bg-white/[0.02] p-4">

                                        <div className="flex items-center gap-2 text-sm font-medium text-gray-300">
                                            <UserRoundCheck size={17} />
                                            Assigned Police Officer
                                        </div>

                                        {assignedOfficer ? (
                                            <div className="mt-2">
                                                <p className="font-semibold">
                                                    {assignedOfficer.name || "Unknown Officer"}
                                                </p>

                                                <p className="mt-1 text-sm text-gray-500">
                                                    {assignedOfficer.email || "No email"}
                                                </p>

                                                <p className="mt-1 text-xs text-gray-500">
                                                    Assigned: {formatDate(alert.assignedAt)}
                                                </p>
                                            </div>
                                        ) : (
                                            <p className="mt-2 text-sm text-red-400">
                                                No police officer assigned yet.
                                            </p>
                                        )}
                                    </div>

                                    {/* HOSPITAL INFORMATION */}

                                    {alert.sos && (
                                        <div className="mt-4 flex items-center gap-2 text-xs text-gray-500">
                                            <Hospital size={15} />
                                            SOS record: {alert.sos._id}
                                        </div>
                                    )}

                                    {/* ASSIGNMENT */}

                                    {canAssign && (
                                        <div className="mt-5 border-t border-white/10 pt-5">

                                            <label className="mb-2 block text-sm font-medium text-gray-300">
                                                {assignedOfficer
                                                    ? "Reassign Police Officer"
                                                    : "Assign Police Officer"}
                                            </label>

                                            <div className="flex flex-col gap-3 sm:flex-row">

                                                <select
                                                    value={
                                                        selectedOfficers[alert._id] || ""
                                                    }
                                                    onChange={(event) =>
                                                        setSelectedOfficers(
                                                            (previous) => ({
                                                                ...previous,
                                                                [alert._id]:
                                                                    event.target.value,
                                                            })
                                                        )
                                                    }
                                                    disabled={isProcessing}
                                                    className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#0f172a] px-4 py-3 text-sm text-white outline-none focus:border-red-500"
                                                >
                                                    <option value="">
                                                        Select approved police officer
                                                    </option>

                                                    {officers.map((officer) => (
                                                        <option
                                                            key={officer._id}
                                                            value={officer._id}
                                                        >
                                                            {officer.name || officer.email}
                                                            {" - "}
                                                            {officer.isAvailable
                                                                ? "On Duty"
                                                                : "Off Duty"}
                                                        </option>
                                                    ))}
                                                </select>

                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleAssignment(alert)
                                                    }
                                                    disabled={
                                                        isProcessing ||
                                                        !selectedOfficers[alert._id]
                                                    }
                                                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-medium hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
                                                >
                                                    {isProcessing ? (
                                                        <RefreshCw
                                                            size={16}
                                                            className="animate-spin"
                                                        />
                                                    ) : (
                                                        <UserRoundCheck size={16} />
                                                    )}

                                                    {assignedOfficer
                                                        ? "Reassign"
                                                        : "Assign Officer"}
                                                </button>
                                            </div>

                                            {officers.length === 0 && (
                                                <p className="mt-3 text-sm text-yellow-400">
                                                    No approved police officers available for assignment.
                                                </p>
                                            )}
                                        </div>
                                    )}

                                </article>
                            );
                        })}
                    </div>
                )}
            </div>
        </section>
    );
}

export default AdminSOSManagement;
