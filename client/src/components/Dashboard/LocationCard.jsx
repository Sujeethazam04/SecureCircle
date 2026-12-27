
import { useEffect, useRef, useState } from "react";
import {
  MapPin,
  Navigation,
  StopCircle,
  Loader2,
} from "lucide-react";
import toast from "react-hot-toast";
import axios from "axios";

function LocationCard() {
  const [location, setLocation] = useState(null);
  const [tracking, setTracking] = useState(false);

  const watchId = useRef(null);
  const trackingRef = useRef(false);

  const stopTracking = (showToast = true) => {
    if (watchId.current !== null) {
      navigator.geolocation.clearWatch(watchId.current);
      watchId.current = null;
    }

    trackingRef.current = false;
    setTracking(false);

    if (showToast) {
      toast.success("Live tracking stopped");
    }
  };

  const startTracking = () => {
    if (trackingRef.current) {
      return;
    }

    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported by your browser.");
      return;
    }

    if (!window.isSecureContext) {
      toast.error("Location requires HTTPS or localhost.");
      return;
    }

    const token = localStorage.getItem("token");

    if (!token) {
      toast.error("Please login again.");
      return;
    }

    trackingRef.current = true;
    setTracking(true);

    watchId.current = navigator.geolocation.watchPosition(
      async (position) => {
        const data = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
        };

        setLocation(data);

        try {
          await axios.put(
            "http://localhost:5000/api/location/update",
            data,
            {
              headers: {
                Authorization: `Bearer ${token}`,
              },
            }
          );
        } catch (error) {
          console.error(
            "Location update error:",
            error.response?.data || error.message
          );
        }
      },

      (error) => {
        console.error("Live Location Error:", {
          code: error.code,
          message: error.message,
        });

        if (error.code === 1) {
          toast.error("Location permission denied. Allow location access.");
        } else if (error.code === 2) {
          toast.error("Unable to detect your location.");
        } else if (error.code === 3) {
          toast.error("Location request timed out.");
        } else {
          toast.error("Unable to get your location.");
        }

        stopTracking(false);
      },

      {
        enableHighAccuracy: false,
        maximumAge: 10000,
        timeout: 20000,
      }
    );

    toast.success("Live location tracking started 📍");
  };

  useEffect(() => {
    return () => {
      if (watchId.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchId.current);
        watchId.current = null;
      }

      trackingRef.current = false;
    };
  }, []);

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
      <div className="flex items-center gap-3">
        <MapPin className="text-red-500" size={22} />

        <h2 className="text-xl font-bold text-white">
          Live Location
        </h2>
      </div>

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
          {tracking ? (
            <Loader2 size={20} className="animate-spin" />
          ) : (
            <Navigation size={20} />
          )}

          Start Tracking
        </button>
      )}
    </div>
  );
}

export default LocationCard;
