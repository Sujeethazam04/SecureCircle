
import { useEffect, useState } from "react";
import {
  ShieldAlert,
  MapPin,
  Navigation,
  XCircle,
  Loader2,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../../api/axios";

// ==========================================
// ACTIVE SOS CARD
// ==========================================

function ActiveSOSCard() {
  const [sos, setSos] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);

  // ==========================================
  // FETCH ACTIVE SOS
  // ==========================================

  useEffect(() => {
    const controller = new AbortController();

    const fetchActiveSOS = async () => {
      try {
        const token = localStorage.getItem("token");

        if (!token) {
          setSos(null);
          return;
        }

        const response = await api.get(
          "/sos/active",
          {
            signal: controller.signal,
          }
        );

        console.log(
          "ACTIVE SOS RESPONSE:",
          response.data
        );

        if (
          response.data?.success &&
          response.data?.active &&
          response.data?.sos
        ) {
          setSos(response.data.sos);
        } else {
          setSos(null);
        }

      } catch (error) {
        if (controller.signal.aborted) return;

        console.error(
          "ACTIVE SOS ERROR:",
          error.response?.data || error.message
        );

        if (error.response?.status === 404) {
          setSos(null);
        } else {
          toast.error(
            error.response?.data?.message ||
            "Failed to load active SOS"
          );
        }

      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchActiveSOS();

    return () => {
      controller.abort();
    };
  }, []);

  // ==========================================
  // CANCEL SOS
  // ==========================================

  const cancelSOS = async () => {
    if (!sos?._id || cancelling) {
      toast.error("No active SOS found");
      return;
    }

    const token = localStorage.getItem("token");

    if (!token) {
      toast.error("Please login again");
      return;
    }

    try {
      setCancelling(true);

      const response = await api.put(
        `/sos/cancel/${sos._id}`,
        {}
      );

      console.log(
        "CANCEL SOS RESPONSE:",
        response.data
      );

      if (response.data?.success) {
        toast.success(
          "SOS cancelled successfully"
        );

        setSos(null);
      } else {
        toast.error(
          response.data?.message ||
          "Failed to cancel SOS"
        );
      }

    } catch (error) {
      console.error(
        "CANCEL SOS ERROR:",
        error.response?.data || error.message
      );

      toast.error(
        error.response?.data?.message ||
        "Failed to cancel SOS"
      );

    } finally {
      setCancelling(false);
    }
  };

  // ==========================================
  // LOADING
  // ==========================================

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
        <div className="flex items-center gap-3">
          <Loader2
            size={22}
            className="animate-spin text-red-500"
          />

          <p className="text-slate-400">
            Checking active SOS...
          </p>
        </div>
      </div>
    );
  }

  // ==========================================
  // NO ACTIVE SOS
  // ==========================================

  if (!sos) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-slate-800 p-3">
            <ShieldAlert
              size={24}
              className="text-slate-500"
            />
          </div>

          <div>
            <h3 className="text-lg font-bold">
              Active SOS
            </h3>

            <p className="mt-1 text-sm text-slate-400">
              No active SOS
            </p>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // LOCATION
  // ==========================================

  const latitude = sos.location?.latitude;
  const longitude = sos.location?.longitude;

  const hasLocation =
    latitude !== undefined &&
    latitude !== null &&
    longitude !== undefined &&
    longitude !== null &&
    Number.isFinite(Number(latitude)) &&
    Number.isFinite(Number(longitude));

  // ==========================================
  // OPEN GOOGLE MAPS
  // ==========================================

  const openGoogleMaps = () => {
    if (!hasLocation) {
      toast.error("Location not available");
      return;
    }

    const mapURL =
      `https://www.google.com/maps?q=${latitude},${longitude}`;

    window.open(
      mapURL,
      "_blank",
      "noopener,noreferrer"
    );
  };

  // ==========================================
  // ACTIVE SOS UI
  // ==========================================

  return (
    <div className="rounded-2xl border border-red-500/40 bg-slate-900 p-6 shadow-lg">

      {/* ==========================================
          HEADER
      ========================================== */}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="animate-pulse rounded-xl bg-red-600 p-3">
            <ShieldAlert
              size={26}
              className="text-white"
            />
          </div>

          <div>
            <h3 className="text-xl font-bold text-white">
              Active SOS
            </h3>

            <p className="text-sm font-medium text-red-400">
              Emergency alert is active
            </p>
          </div>
        </div>

        <span className="w-fit rounded-full border border-red-500/20 bg-red-500/10 px-4 py-2 text-xs font-bold uppercase text-red-400">
          {sos.status}
        </span>
      </div>

      {/* ==========================================
          MESSAGE
      ========================================== */}

      <div className="mt-5 rounded-xl bg-slate-800 p-4">
        <p className="text-xs font-semibold uppercase text-slate-500">
          Message
        </p>

        <p className="mt-1 text-white">
          {sos.message || "Emergency SOS Alert"}
        </p>
      </div>

      {/* ==========================================
          LOCATION
      ========================================== */}

      <div className="mt-4 rounded-xl bg-slate-800 p-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-slate-300">
              <MapPin
                size={18}
                className="text-red-400"
              />

              <span>Emergency Location</span>
            </div>

            {hasLocation && (
              <p className="mt-2 text-sm text-slate-400">
                {latitude}, {longitude}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={openGoogleMaps}
            disabled={!hasLocation}
            className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 font-semibold transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Navigation size={18} />
            Open Maps
          </button>
        </div>
      </div>

      {/* ==========================================
          ACTIVATED TIME
      ========================================== */}

      <div className="mt-4 text-xs text-slate-500">
        Activated:{" "}
        {sos.createdAt
          ? new Date(sos.createdAt).toLocaleString("en-IN")
          : "Unknown"}
      </div>

      {/* ==========================================
          CANCEL SOS
      ========================================== */}

      <button
        type="button"
        onClick={cancelSOS}
        disabled={cancelling}
        className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {cancelling ? (
          <>
            <Loader2
              size={18}
              className="animate-spin"
            />

            Cancelling...
          </>
        ) : (
          <>
            <XCircle size={18} />
            Cancel SOS
          </>
        )}
      </button>
    </div>
  );
}

export default ActiveSOSCard;
