
import { useEffect, useRef, useState } from "react";
import {
  MapPin,
  Navigation,
  StopCircle,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../../api/axios";

// ==========================================
// LOCATION CARD
// ==========================================

function LocationCard() {
  const [location, setLocation] = useState(null);
  const [tracking, setTracking] = useState(false);

  const watchId = useRef(null);
  const trackingRef = useRef(false);
  const requestControllerRef = useRef(null);

  // ==========================================
  // STOP LOCATION TRACKING
  // ==========================================

  const stopTracking = (showToast = true) => {
    if (watchId.current !== null) {
      navigator.geolocation.clearWatch(
        watchId.current
      );

      watchId.current = null;
    }

    // Stop any pending location update.
    if (requestControllerRef.current) {
      requestControllerRef.current.abort();
      requestControllerRef.current = null;
    }

    trackingRef.current = false;
    setTracking(false);

    if (showToast) {
      toast.success("Live tracking stopped");
    }
  };

  // ==========================================
  // START LOCATION TRACKING
  // ==========================================

  const startTracking = () => {
    if (trackingRef.current) return;

    if (!navigator.geolocation) {
      toast.error(
        "Geolocation is not supported by your browser."
      );
      return;
    }

    if (!window.isSecureContext) {
      toast.error(
        "Location requires HTTPS or localhost."
      );
      return;
    }

    const token = localStorage.getItem("token");

    if (!token) {
      toast.error("Please login again.");
      return;
    }

    trackingRef.current = true;
    setTracking(true);

    try {
      watchId.current =
        navigator.geolocation.watchPosition(
          async (position) => {
            if (!trackingRef.current) return;

            const data = {
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
              accuracy: position.coords.accuracy,
            };

            setLocation(data);

            // ==========================================
            // CANCEL OLDER PENDING REQUEST
            // ==========================================

            if (requestControllerRef.current) {
              requestControllerRef.current.abort();
            }

            const controller = new AbortController();

            requestControllerRef.current = controller;

            // ==========================================
            // UPDATE LOCATION ON SERVER
            // ==========================================

            try {
              await api.put(
                "/location/update",
                data,
                {
                  signal: controller.signal,
                }
              );

            } catch (error) {
              if (controller.signal.aborted) return;

              console.error(
                "LOCATION UPDATE ERROR:",
                error.response?.data || error.message
              );

            } finally {
              if (
                requestControllerRef.current === controller
              ) {
                requestControllerRef.current = null;
              }
            }
          },

          (error) => {
            if (!trackingRef.current) return;

            console.error("LIVE LOCATION ERROR:", {
              code: error.code,
              message: error.message,
            });

            if (error.code === 1) {
              toast.error(
                "Location permission denied. Allow location access."
              );
            } else if (error.code === 2) {
              toast.error(
                "Unable to detect your location."
              );
            } else if (error.code === 3) {
              toast.error(
                "Location request timed out."
              );
            } else {
              toast.error(
                "Unable to get your location."
              );
            }

            stopTracking(false);
          },

          {
            enableHighAccuracy: false,
            maximumAge: 10000,
            timeout: 20000,
          }
        );

      toast.success(
        "Live location tracking started 📍"
      );

    } catch (error) {
      console.error(
        "START TRACKING ERROR:",
        error
      );

      stopTracking(false);

      toast.error(
        "Unable to start location tracking."
      );
    }
  };

  // ==========================================
  // COMPONENT CLEANUP
  // ==========================================

  useEffect(() => {
    return () => {
      if (watchId.current !== null) {
        navigator.geolocation.clearWatch(
          watchId.current
        );

        watchId.current = null;
      }

      if (requestControllerRef.current) {
        requestControllerRef.current.abort();
        requestControllerRef.current = null;
      }

      trackingRef.current = false;
    };
  }, []);

  // ==========================================
  // LOCATION CARD UI
  // ==========================================

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
      <div className="flex items-center gap-3">
        <MapPin
          className="text-red-500"
          size={22}
        />

        <h2 className="text-xl font-bold text-white">
          Live Location
        </h2>
      </div>

      {/* ==========================================
          LOCATION DETAILS
      ========================================== */}

      {location ? (
        <div className="mt-5 space-y-3">
          <p className="text-slate-400">
            Latitude:

            <span className="ml-2 break-all text-white">
              {location.latitude}
            </span>
          </p>

          <p className="text-slate-400">
            Longitude:

            <span className="ml-2 break-all text-white">
              {location.longitude}
            </span>
          </p>

          <p className="text-slate-400">
            Accuracy:

            <span className="ml-2 text-white">
              {location.accuracy} meters
            </span>
          </p>
        </div>
      ) : (
        <p className="mt-5 text-slate-400">
          No live location available.
        </p>
      )}

      {/* ==========================================
          TRACKING BUTTON
      ========================================== */}

      {tracking ? (
        <button
          type="button"
          onClick={() => stopTracking()}
          className="mt-6 flex items-center gap-2 rounded-xl bg-red-600 px-5 py-3 font-semibold text-white transition hover:bg-red-700"
        >
          <StopCircle size={20} />
          Stop Tracking
        </button>
      ) : (
        <button
          type="button"
          onClick={startTracking}
          className="mt-6 flex items-center gap-2 rounded-xl bg-green-600 px-5 py-3 font-semibold text-white transition hover:bg-green-700"
        >
          <Navigation size={20} />
          Start Tracking
        </button>
      )}
    </div>
  );
}

export default LocationCard;
