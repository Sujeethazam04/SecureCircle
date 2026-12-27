import { useCallback, useEffect, useRef, useState } from "react";

import {
    ShieldCheck,
    ShieldOff,
    MapPin,
    Navigation,
    RefreshCw,
    Radio
} from "lucide-react";

import { toast } from "react-hot-toast";

import {
    startPoliceDuty,
    stopPoliceDuty,
    getPoliceDutyStatus,
    updatePoliceLiveLocation
} from "../../services/policeService";

// =====================================================
// GEOLOCATION OPTIONS
// =====================================================

const GEOLOCATION_OPTIONS = {
    enableHighAccuracy: true,
    timeout: 20000,
    maximumAge: 10000
};

// =====================================================
// GET CURRENT POSITION
// =====================================================

const getCurrentPosition = () => {
    return new Promise((resolve, reject) => {
        if (!navigator.geolocation) {
            reject(new Error("Geolocation is not supported by your browser."));
            return;
        }

        navigator.geolocation.getCurrentPosition(
            resolve,
            reject,
            GEOLOCATION_OPTIONS
        );
    });
};

// =====================================================
// GEOLOCATION ERROR MESSAGE
// =====================================================

const getLocationError = (error) => {
    if (error.code === 1) {
        return "Location permission denied. Please allow location access.";
    }

    if (error.code === 2) {
        return "Your current location is unavailable.";
    }

    if (error.code === 3) {
        return "Location request timed out. Please try again.";
    }

    return error.message || "Unable to access your location.";
};

// =====================================================
// POLICE DUTY CONTROL
// =====================================================

const PoliceDutyControl = () => {
    const [isAvailable, setIsAvailable] = useState(false);
    const [loading, setLoading] = useState(true);
    const [processing, setProcessing] = useState(false);
    const [lastUpdated, setLastUpdated] = useState(null);
    const [locationError, setLocationError] = useState("");

    const watchIdRef = useRef(null);
    const locationRequestRef = useRef(false);
    const mountedRef = useRef(false);

    // =================================================
    // STOP GPS WATCHER
    // =================================================

    const stopLocationTracking = useCallback(() => {
        if (watchIdRef.current !== null) {
            navigator.geolocation.clearWatch(watchIdRef.current);
            watchIdRef.current = null;
        }

        locationRequestRef.current = false;
    }, []);

    // =================================================
    // HANDLE LOCATION UPDATE
    // =================================================

    const handleLocationUpdate = useCallback(async (position) => {
        if (locationRequestRef.current) {
            return;
        }

        locationRequestRef.current = true;

        const location = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy
        };

        try {
            await updatePoliceLiveLocation(location);

            if (mountedRef.current) {
                setLastUpdated(new Date());
                setLocationError("");
            }
        } catch (error) {
            console.error("POLICE LOCATION UPDATE ERROR:", error);

            if (mountedRef.current) {
                setLocationError(
                    error?.response?.data?.message ||
                    "Unable to update live location"
                );
            }

            // If backend says duty is no longer active,
            // stop the local location watcher.
            if (error?.response?.status === 403) {
                stopLocationTracking();

                if (mountedRef.current) {
                    setIsAvailable(false);
                }
            }
        } finally {
            locationRequestRef.current = false;
        }
    }, [stopLocationTracking]);

    // =================================================
    // START GPS WATCHER
    // =================================================

    const startLocationTracking = useCallback(() => {
        if (!navigator.geolocation) {
            toast.error("Geolocation is not supported by your browser.");
            return;
        }

        if (watchIdRef.current !== null) {
            return;
        }

        setLocationError("");

        watchIdRef.current = navigator.geolocation.watchPosition(
            handleLocationUpdate,
            (error) => {
                console.error("POLICE GPS ERROR:", error);

                if (mountedRef.current) {
                    setLocationError(getLocationError(error));
                }
            },
            GEOLOCATION_OPTIONS
        );
    }, [handleLocationUpdate]);

    // =================================================
    // LOAD CURRENT DUTY STATUS
    // =================================================

    const fetchDutyStatus = useCallback(async () => {
        try {
            setLoading(true);

            const response = await getPoliceDutyStatus();

            const active = Boolean(
                response?.duty?.isAvailable
            );

            if (mountedRef.current) {
                setIsAvailable(active);

                if (response?.duty?.lastLocationAt) {
                    setLastUpdated(
                        new Date(response.duty.lastLocationAt)
                    );
                }

                if (active) {
                    startLocationTracking();
                } else {
                    stopLocationTracking();
                }
            }
        } catch (error) {
            console.error("DUTY STATUS ERROR:", error);

            if (mountedRef.current) {
                toast.error(
                    error?.response?.data?.message ||
                    "Unable to fetch duty status"
                );
            }
        } finally {
            if (mountedRef.current) {
                setLoading(false);
            }
        }
    }, [startLocationTracking, stopLocationTracking]);

    // =================================================
    // INITIAL LOAD + CLEANUP
    // =================================================

    useEffect(() => {
        mountedRef.current = true;

        fetchDutyStatus();

        return () => {
            mountedRef.current = false;
            stopLocationTracking();
        };
    }, [fetchDutyStatus, stopLocationTracking]);

    // =================================================
    // START DUTY
    // =================================================

    const handleStartDuty = async () => {
        try {
            setProcessing(true);
            setLocationError("");

            // Request current GPS location first.
            const position = await getCurrentPosition();

            const location = {
                latitude: position.coords.latitude,
                longitude: position.coords.longitude,
                accuracy: position.coords.accuracy
            };

            // Backend enables availability only after saving GPS.
            const response = await startPoliceDuty(location);

            if (response?.success) {
                setIsAvailable(true);
                setLastUpdated(new Date());

                startLocationTracking();

                toast.success("Duty started successfully!");
            }
        } catch (error) {
            console.error("START DUTY ERROR:", error);

            const message = error.code
                ? getLocationError(error)
                : error?.response?.data?.message ||
                  "Failed to start duty";

            setLocationError(message);
            toast.error(message);
        } finally {
            setProcessing(false);
        }
    };

    // =================================================
    // STOP DUTY
    // =================================================

    const handleStopDuty = async () => {
        try {
            setProcessing(true);

            // First update backend.
            const response = await stopPoliceDuty();

            if (response?.success) {
                stopLocationTracking();

                setIsAvailable(false);
                setLocationError("");

                toast.success("Duty stopped successfully!");
            }
        } catch (error) {
            console.error("STOP DUTY ERROR:", error);

            toast.error(
                error?.response?.data?.message ||
                "Failed to stop duty"
            );
        } finally {
            setProcessing(false);
        }
    };

    // =================================================
    // FORMAT LAST LOCATION UPDATE
    // =================================================

    const formatLastUpdated = () => {
        if (!lastUpdated || Number.isNaN(lastUpdated.getTime())) {
            return "No location update";
        }

        return lastUpdated.toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit"
        });
    };

    // =================================================
    // UI
    // =================================================

    return (
        <section className="mb-8 rounded-2xl border border-white/10 bg-[#0d0d0d] p-5 sm:p-6">

            <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">

                {/* DUTY INFORMATION */}

                <div className="flex items-start gap-4">

                    <div
                        className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border ${
                            isAvailable
                                ? "border-green-500/20 bg-green-500/10"
                                : "border-red-500/20 bg-red-500/10"
                        }`}
                    >
                        {isAvailable ? (
                            <ShieldCheck
                                size={28}
                                className="text-green-500"
                            />
                        ) : (
                            <ShieldOff
                                size={28}
                                className="text-red-500"
                            />
                        )}
                    </div>

                    <div>
                        <div className="flex flex-wrap items-center gap-2">

                            <h2 className="text-xl font-bold">
                                Police Duty Status
                            </h2>

                            <span
                                className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                                    isAvailable
                                        ? "border-green-500/20 bg-green-500/10 text-green-400"
                                        : "border-red-500/20 bg-red-500/10 text-red-400"
                                }`}
                            >
                                {isAvailable ? "ON DUTY" : "OFF DUTY"}
                            </span>

                        </div>

                        <p className="mt-2 text-sm text-gray-400">
                            {isAvailable
                                ? "Your location sharing is active while you are on duty."
                                : "Start your duty to become available for emergency assignments."}
                        </p>

                    </div>
                </div>

                {/* DUTY BUTTON */}

                <div className="flex shrink-0">

                    {loading ? (
                        <button
                            type="button"
                            disabled
                            className="flex items-center gap-2 rounded-xl bg-white/10 px-5 py-3 text-sm text-gray-400"
                        >
                            <RefreshCw
                                size={17}
                                className="animate-spin"
                            />
                            Loading...
                        </button>
                    ) : isAvailable ? (
                        <button
                            type="button"
                            onClick={handleStopDuty}
                            disabled={processing}
                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                        >
                            {processing ? (
                                <RefreshCw
                                    size={17}
                                    className="animate-spin"
                                />
                            ) : (
                                <ShieldOff size={17} />
                            )}

                            {processing ? "Stopping..." : "Stop Duty"}
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={handleStartDuty}
                            disabled={processing}
                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-5 py-3 text-sm font-semibold transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                        >
                            {processing ? (
                                <RefreshCw
                                    size={17}
                                    className="animate-spin"
                                />
                            ) : (
                                <ShieldCheck size={17} />
                            )}

                            {processing ? "Starting..." : "Start Duty"}
                        </button>
                    )}

                </div>
            </div>

            {/* LIVE LOCATION INFORMATION */}

            <div className="mt-5 grid grid-cols-1 gap-3 border-t border-white/10 pt-5 sm:grid-cols-2">

                <div className="flex items-center gap-3 rounded-xl bg-white/[0.03] p-4">

                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/10">
                        <MapPin
                            size={19}
                            className="text-blue-400"
                        />
                    </div>

                    <div>
                        <p className="text-xs text-gray-500">
                            Location Tracking
                        </p>

                        <p className="mt-1 text-sm font-medium text-white">
                            {isAvailable
                                ? "Tracking enabled"
                                : "Tracking stopped"}
                        </p>
                    </div>

                </div>

                <div className="flex items-center gap-3 rounded-xl bg-white/[0.03] p-4">

                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-500/10">
                        <Navigation
                            size={19}
                            className="text-purple-400"
                        />
                    </div>

                    <div>
                        <p className="text-xs text-gray-500">
                            Last Location Update
                        </p>

                        <p className="mt-1 text-sm font-medium text-white">
                            {formatLastUpdated()}
                        </p>
                    </div>

                </div>

            </div>

            {/* LIVE TRACKING INDICATOR */}

            {isAvailable && (
                <div className="mt-4 flex items-center gap-2 text-xs text-green-400">
                    <Radio
                        size={15}
                        className="animate-pulse"
                    />
                    Live location updates are running
                </div>
            )}

            {/* ERROR MESSAGE */}

            {locationError && (
                <div className="mt-4 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
                    {locationError}
                </div>
            )}

            {/* INFORMATION */}

            <p className="mt-4 text-xs leading-5 text-gray-500">
                Your location is shared with SecureCircle while duty is active.
                Stop duty when you are no longer available for emergency assignments.
            </p>

        </section>
    );
};

export default PoliceDutyControl;