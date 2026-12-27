
import { useCallback, useEffect, useState } from "react";
import {
    Activity,
    MapPin,
    RefreshCw,
    ShieldCheck,
    Clock,
    Wifi,
    WifiOff,
    ExternalLink,
    AlertTriangle
} from "lucide-react";

import api from "../../api/axios";

function PoliceDutyMonitoring() {
    const [police, setPolice] = useState([]);
    const [summary, setSummary] = useState({
        count: 0,
        onDutyCount: 0,
        offDutyCount: 0,
        freshLocationCount: 0
    });

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    const fetchDutyOverview = useCallback(async (showLoader = false) => {
        try {
            if (showLoader) {
                setRefreshing(true);
            }

            setError("");

            const response = await api.get("/admin/police/duty");
            const data = response.data;

            setPolice(Array.isArray(data.police) ? data.police : []);

            setSummary({
                count: data.count || 0,
                onDutyCount: data.onDutyCount || 0,
                offDutyCount: data.offDutyCount || 0,
                freshLocationCount: data.freshLocationCount || 0
            });
        } catch (err) {
            console.error(
                "POLICE DUTY OVERVIEW ERROR:",
                err?.response?.data || err.message
            );

            setError(
                err?.response?.data?.message ||
                "Unable to load police duty information."
            );
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        fetchDutyOverview();

        const interval = setInterval(() => {
            fetchDutyOverview();
        }, 15000);

        return () => clearInterval(interval);
    }, [fetchDutyOverview]);

    const formatLastUpdate = (date) => {
        if (!date) return "Location not available";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "Unknown";
        }

        return parsedDate.toLocaleString();
    };

    const getLocationAge = (seconds) => {
        if (seconds === null || seconds === undefined) {
            return "No location data";
        }

        if (seconds < 60) {
            return `${seconds} seconds ago`;
        }

        const minutes = Math.floor(seconds / 60);

        if (minutes < 60) {
            return `${minutes} minutes ago`;
        }

        const hours = Math.floor(minutes / 60);
        return `${hours} hours ago`;
    };

    if (loading) {
        return (
            <section className="mb-8 rounded-3xl border border-white/10 bg-white/[0.03] p-8 text-center">
                <RefreshCw
                    size={28}
                    className="mx-auto mb-3 animate-spin text-red-400"
                />
                <p className="text-gray-400">
                    Loading police duty information...
                </p>
            </section>
        );
    }

    return (
        <section className="mb-8 overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03]">
            {/* Header */}
            <div className="flex flex-col gap-4 border-b border-white/10 p-6 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-blue-500/20 bg-blue-500/10">
                        <Activity size={24} className="text-blue-400" />
                    </div>

                    <div>
                        <h2 className="text-lg font-semibold">
                            Police Duty Monitoring
                        </h2>
                        <p className="mt-1 text-sm text-gray-500">
                            Monitor officer availability and live GPS locations.
                        </p>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={() => fetchDutyOverview(true)}
                    disabled={refreshing}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm transition hover:bg-white/10 disabled:opacity-50"
                >
                    <RefreshCw
                        size={16}
                        className={refreshing ? "animate-spin" : ""}
                    />
                    Refresh
                </button>
            </div>

            <div className="p-6">
                {/* Error */}
                {error && (
                    <div className="mb-6 flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4">
                        <AlertTriangle
                            size={20}
                            className="mt-0.5 shrink-0 text-red-400"
                        />
                        <div>
                            <p className="font-medium text-red-300">
                                Unable to load duty information
                            </p>
                            <p className="mt-1 text-sm text-red-400/80">
                                {error}
                            </p>
                        </div>
                    </div>
                )}

                {/* Summary */}
                <div className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <SummaryCard
                        title="Approved Officers"
                        value={summary.count}
                        icon={ShieldCheck}
                        color="text-blue-400"
                    />

                    <SummaryCard
                        title="On Duty"
                        value={summary.onDutyCount}
                        icon={Wifi}
                        color="text-green-400"
                    />

                    <SummaryCard
                        title="Off Duty"
                        value={summary.offDutyCount}
                        icon={WifiOff}
                        color="text-red-400"
                    />

                    <SummaryCard
                        title="Fresh Locations"
                        value={summary.freshLocationCount}
                        icon={MapPin}
                        color="text-purple-400"
                    />
                </div>

                {/* Officer list */}
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h3 className="text-base font-semibold">
                            Officer Availability
                        </h3>
                        <p className="mt-1 text-xs text-gray-500">
                            Location is considered fresh for up to 2 minutes.
                        </p>
                    </div>

                    <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-gray-400">
                        Auto refresh: 15 seconds
                    </span>
                </div>

                {police.length === 0 ? (
                    <div className="rounded-2xl border border-white/10 bg-black/20 p-10 text-center">
                        <ShieldCheck
                            size={36}
                            className="mx-auto mb-3 text-gray-600"
                        />
                        <p className="text-gray-300">
                            No approved police officers found.
                        </p>
                    </div>
                ) : (
                    <div className="grid gap-4 lg:grid-cols-2">
                        {police.map((officer) => {
                            const isOnDuty = officer.duty?.isOnDuty === true;
                            const isFresh =
                                officer.location?.isFresh === true;

                            const hasCoordinates =
                                typeof officer.location?.latitude === "number" &&
                                typeof officer.location?.longitude === "number";

                            return (
                                <div
                                    key={officer._id}
                                    className="rounded-2xl border border-white/10 bg-black/20 p-5"
                                >
                                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                                        <div className="min-w-0">
                                            <h4 className="break-words font-semibold text-white">
                                                {officer.name || "Police Officer"}
                                            </h4>

                                            <p className="mt-1 break-all text-sm text-gray-400">
                                                {officer.email}
                                            </p>

                                            <p className="mt-2 text-xs text-gray-500">
                                                {officer.profile?.stationName ||
                                                    "Police station not provided"}
                                            </p>

                                            {officer.profile?.badgeNumber && (
                                                <p className="mt-1 text-xs text-gray-500">
                                                    Badge: {officer.profile.badgeNumber}
                                                </p>
                                            )}
                                        </div>

                                        <span
                                            className={`w-fit shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold ${
                                                isOnDuty
                                                    ? "border-green-500/20 bg-green-500/10 text-green-400"
                                                    : "border-red-500/20 bg-red-500/10 text-red-400"
                                            }`}
                                        >
                                            {isOnDuty ? "ON DUTY" : "OFF DUTY"}
                                        </span>
                                    </div>

                                    <div className="my-4 border-t border-white/10" />

                                    <div className="space-y-3">
                                        <div className="flex items-center justify-between gap-3 text-sm">
                                            <span className="flex items-center gap-2 text-gray-400">
                                                <MapPin size={16} />
                                                GPS Status
                                            </span>

                                            <span
                                                className={
                                                    isFresh
                                                        ? "text-green-400"
                                                        : "text-yellow-400"
                                                }
                                            >
                                                {isFresh ? "Fresh" : "Stale / Unavailable"}
                                            </span>
                                        </div>

                                        <div className="flex items-center justify-between gap-3 text-sm">
                                            <span className="flex items-center gap-2 text-gray-400">
                                                <Clock size={16} />
                                                Last Location Update
                                            </span>

                                            <span className="text-right text-xs text-gray-300">
                                                {getLocationAge(
                                                    officer.location?.ageInSeconds
                                                )}
                                            </span>
                                        </div>

                                        <p className="text-xs text-gray-500">
                                            {formatLastUpdate(
                                                officer.location?.lastUpdatedAt
                                            )}
                                        </p>

                                        {hasCoordinates ? (
                                            <div className="rounded-xl border border-white/5 bg-white/[0.03] p-3">
                                                <p className="break-all text-xs text-gray-400">
                                                    Latitude: {officer.location.latitude}
                                                </p>
                                                <p className="mt-1 break-all text-xs text-gray-400">
                                                    Longitude: {officer.location.longitude}
                                                </p>

                                                {officer.location.accuracy !== null &&
                                                    officer.location.accuracy !== undefined && (
                                                        <p className="mt-1 text-xs text-gray-500">
                                                            GPS Accuracy:{" "}
                                                            {Math.round(
                                                                officer.location.accuracy
                                                            )}{" "}
                                                            metres
                                                        </p>
                                                    )}
                                            </div>
                                        ) : (
                                            <p className="rounded-xl bg-white/[0.03] p-3 text-xs text-gray-500">
                                                GPS coordinates are not available.
                                            </p>
                                        )}

                                        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                                            <span
                                                className={`text-xs ${
                                                    officer.eligibleForAutoAssignment
                                                        ? "text-green-400"
                                                        : "text-gray-500"
                                                }`}
                                            >
                                                {officer.eligibleForAutoAssignment
                                                    ? "Eligible for SOS assignment"
                                                    : "Not eligible for SOS assignment"}
                                            </span>

                                            {hasCoordinates &&
                                                officer.location?.mapsUrl && (
                                                    <a
                                                        href={officer.location.mapsUrl}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="inline-flex items-center gap-2 rounded-lg border border-blue-500/20 bg-blue-500/10 px-3 py-2 text-xs font-medium text-blue-300 transition hover:bg-blue-500/20"
                                                    >
                                                        <MapPin size={14} />
                                                        View on Maps
                                                        <ExternalLink size={13} />
                                                    </a>
                                                )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </section>
    );
}

function SummaryCard({ title, value, icon: Icon, color }) {
    return (
        <div className="rounded-2xl border border-white/10 bg-black/20 p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
                <p className="text-sm text-gray-400">{title}</p>
                <Icon size={19} className={color} />
            </div>

            <p className="text-3xl font-bold text-white">{value}</p>
        </div>
    );
}

export default PoliceDutyMonitoring;
