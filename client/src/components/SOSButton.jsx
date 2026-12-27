
import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ShieldAlert,
  X,
} from "lucide-react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import api from "../api/axios";

// ==========================================
// SOS BUTTON COMPONENT
// ==========================================

function SOSButton({
  mobile = false,
  variant = "navbar",
}) {
  const [showModal, setShowModal] = useState(false);
  const [countdown, setCountdown] = useState(null);
  const [loading, setLoading] = useState(false);

  const timerRef = useRef(null);
  const loadingRef = useRef(false);

  // ==========================================
  // CLEAR COUNTDOWN TIMER
  // ==========================================

  const clearTimer = () => {
    if (timerRef.current !== null) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  // ==========================================
  // COMPONENT CLEANUP
  // ==========================================

  useEffect(() => {
    return () => {
      clearTimer();
    };
  }, []);

  // ==========================================
  // CLOSE MODAL
  // ==========================================

  const closeModal = () => {
    if (loadingRef.current) return;

    clearTimer();
    setCountdown(null);
    setShowModal(false);
  };

  // ==========================================
  // CANCEL SOS COUNTDOWN
  // ==========================================

  const cancelCountdown = () => {
    if (loadingRef.current) return;

    clearTimer();
    setCountdown(null);
    setShowModal(false);

    toast("SOS cancelled", {
      icon: "❌",
    });
  };

  // ==========================================
  // SEND SOS REQUEST
  // ==========================================

  const sendSOS = () => {
    const token = localStorage.getItem("token");

    if (!token) {
      toast.error("Please login again");
      setShowModal(false);
      return;
    }

    if (!navigator.geolocation) {
      toast.error(
        "Your browser does not support location."
      );
      setShowModal(false);
      return;
    }

    if (loadingRef.current) return;

    loadingRef.current = true;
    setLoading(true);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const location = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
          };

          // ==========================================
          // UPDATE USER LOCATION
          // ==========================================

          await api.put(
            "/location/update",
            location
          );

          // ==========================================
          // CREATE SOS
          // ==========================================

          const response = await api.post(
            "/sos/create",
            {}
          );

          console.log(
            "SOS RESPONSE:",
            response.data
          );

          toast.success("SOS Activated 🚨");

          setShowModal(false);
          setCountdown(null);

        } catch (error) {
          console.error(
            "SOS ERROR:",
            error.response?.data || error.message
          );

          toast.error(
            error.response?.data?.message ||
            "SOS activation failed"
          );

        } finally {
          loadingRef.current = false;
          setLoading(false);
        }
      },

      (error) => {
        console.error("LOCATION ERROR:", error);

        if (error.code === 1) {
          toast.error(
            "Location permission denied. Please allow location access."
          );
        } else if (error.code === 2) {
          toast.error(
            "Unable to detect your location."
          );
        } else if (error.code === 3) {
          toast.error(
            "Location request timed out. Try again."
          );
        } else {
          toast.error(
            "Unable to get your location."
          );
        }

        loadingRef.current = false;
        setLoading(false);
      },

      {
        enableHighAccuracy: false,
        timeout: 30000,
        maximumAge: 60000,
      }
    );
  };

  // ==========================================
  // START COUNTDOWN
  // ==========================================

  const startCountdown = () => {
    if (
      loadingRef.current ||
      timerRef.current !== null
    ) {
      return;
    }

    let remaining = 5;

    setCountdown(remaining);

    timerRef.current = setInterval(() => {
      remaining -= 1;

      setCountdown(remaining);

      if (remaining <= 0) {
        clearTimer();
        setCountdown(null);
        sendSOS();
      }
    }, 1000);
  };

  // ==========================================
  // SOS TRIGGER BUTTON
  // ==========================================

  const triggerButton =
    variant === "card" ? (
      <div className="rounded-2xl bg-red-600 p-6 text-white shadow-xl">
        <ShieldAlert size={45} />

        <h2 className="mt-4 text-3xl font-bold">
          Emergency SOS
        </h2>

        <p className="mt-3 text-red-100">
          Send your emergency alert with your current location.
        </p>

        <motion.button
          type="button"
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => setShowModal(true)}
          className="mt-8 w-full rounded-xl bg-white py-4 font-bold text-red-600"
        >
          🚨 ACTIVATE SOS
        </motion.button>
      </div>
    ) : (
      <button
        type="button"
        onClick={() => setShowModal(true)}
        className={
          mobile
            ? "flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 font-semibold text-white transition hover:bg-red-700"
            : "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-red-600 px-3 py-2 text-sm font-semibold text-white shadow-lg shadow-red-600/20 transition hover:bg-red-700 sm:px-4"
        }
      >
        <AlertTriangle size={18} />
        <span>Emergency SOS</span>
      </button>
    );

  // ==========================================
  // COMPONENT UI
  // ==========================================

  return (
    <>
      {triggerButton}

      {showModal && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/70 p-4">
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="sos-dialog-title"
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-full max-w-md rounded-2xl border border-red-500/20 bg-slate-900 p-6 text-white shadow-2xl sm:p-8"
          >
            <div className="flex items-center justify-between gap-3">
              <h2
                id="sos-dialog-title"
                className="text-xl font-bold sm:text-2xl"
              >
                🚨 Confirm SOS
              </h2>

              <button
                type="button"
                onClick={closeModal}
                disabled={loading}
                aria-label="Close SOS confirmation"
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-50"
              >
                <X size={20} />
              </button>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-slate-300">
              Confirm only if you need emergency assistance.
              Your current location will be shared with
              SecureCircle emergency services.
            </p>

            {countdown !== null ? (
              <div className="mt-7 text-center">
                <div className="text-6xl font-bold text-red-500">
                  {countdown}
                </div>

                <p className="mt-3 text-sm text-slate-400">
                  SOS will activate when the countdown finishes.
                </p>

                <button
                  type="button"
                  onClick={cancelCountdown}
                  className="mt-6 w-full rounded-xl bg-slate-700 py-3 font-semibold text-white hover:bg-slate-600"
                >
                  ❌ CANCEL SOS
                </button>
              </div>
            ) : (
              <div className="mt-7 flex flex-col gap-3">
                <button
                  type="button"
                  onClick={startCountdown}
                  disabled={loading}
                  className="w-full rounded-xl bg-red-600 py-3 font-bold text-white hover:bg-red-700 disabled:opacity-50"
                >
                  {loading
                    ? "Getting location..."
                    : "Confirm SOS"}
                </button>

                <button
                  type="button"
                  onClick={closeModal}
                  disabled={loading}
                  className="w-full rounded-xl border border-slate-700 py-3 text-slate-300 hover:bg-slate-800 disabled:opacity-50"
                >
                  Go back
                </button>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </>
  );
}

export default SOSButton;
