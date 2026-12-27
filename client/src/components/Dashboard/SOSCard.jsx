
import { useEffect, useRef, useState } from "react";
import {
  ShieldAlert,
  X,
} from "lucide-react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import api from "../../api/axios";

// ==========================================
// SOS CARD
// ==========================================

function SOSCard() {
  const [showModal, setShowModal] = useState(false);
  const [countdown, setCountdown] = useState(null);
  const [loading, setLoading] = useState(false);

  const timerRef = useRef(null);
  const loadingRef = useRef(false);
  const mountedRef = useRef(false);

  // ==========================================
  // CLEAR COUNTDOWN
  // ==========================================

  const clearTimer = () => {
    if (timerRef.current !== null) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  // ==========================================
  // COMPONENT LIFECYCLE
  // ==========================================

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      clearTimer();
    };
  }, []);

  // ==========================================
  // SEND SOS
  // ==========================================

  const sendSOS = () => {
    if (loadingRef.current) return;

    const token = localStorage.getItem("token");

    if (!token) {
      toast.error("Please login again");

      setShowModal(false);
      setCountdown(null);

      return;
    }

    if (!navigator.geolocation) {
      toast.error(
        "Your browser does not support location."
      );

      setShowModal(false);
      return;
    }

    loadingRef.current = true;
    setLoading(true);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        if (!mountedRef.current) {
          loadingRef.current = false;
          return;
        }

        try {
          const location = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
          };

          console.log(
            "CURRENT LOCATION:",
            location
          );

          // ==========================================
          // SAVE LOCATION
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

          if (!mountedRef.current) return;

          toast.success("SOS Activated 🚨");

          setShowModal(false);
          setCountdown(null);

        } catch (error) {
          if (!mountedRef.current) return;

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

          if (mountedRef.current) {
            setLoading(false);
          }
        }
      },

      (error) => {
        loadingRef.current = false;

        if (!mountedRef.current) return;

        console.error(
          "LOCATION ERROR:",
          error
        );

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

    let timerCount = 5;

    setCountdown(timerCount);

    timerRef.current = setInterval(() => {
      timerCount -= 1;

      setCountdown(timerCount);

      if (timerCount <= 0) {
        clearTimer();

        setCountdown(null);

        sendSOS();
      }
    }, 1000);
  };

  // ==========================================
  // CANCEL COUNTDOWN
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
  // CLOSE MODAL
  // ==========================================

  const closeModal = () => {
    if (loadingRef.current) return;

    clearTimer();

    setCountdown(null);
    setShowModal(false);
  };

  // ==========================================
  // SOS CARD UI
  // ==========================================

  return (
    <>
      {/* ==========================================
          SOS TRIGGER CARD
      ========================================== */}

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
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setShowModal(true)}
          className="mt-8 w-full rounded-xl bg-white py-4 font-bold text-red-600"
        >
          🚨 ACTIVATE SOS
        </motion.button>
      </div>

      {/* ==========================================
          SOS CONFIRMATION MODAL
      ========================================== */}

      {showModal && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/60 p-4">
          <motion.div
            initial={{
              scale: 0.8,
              opacity: 0,
            }}
            animate={{
              scale: 1,
              opacity: 1,
            }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="sos-card-dialog-title"
            className="w-[90%] max-w-md rounded-2xl bg-slate-900 p-8 text-white"
          >
            {/* HEADER */}

            <div className="flex items-center justify-between">
              <h2
                id="sos-card-dialog-title"
                className="text-2xl font-bold"
              >
                🚨 Confirm SOS
              </h2>

              <button
                type="button"
                onClick={closeModal}
                disabled={loading}
                aria-label="Close SOS confirmation"
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 disabled:opacity-50"
              >
                <X />
              </button>
            </div>

            {/* DESCRIPTION */}

            <p className="mt-5 text-slate-400">
              Your current location will be shared with
              emergency services.
            </p>

            {/* COUNTDOWN */}

            {countdown !== null ? (
              <div className="mt-8 text-center">
                <div className="text-6xl font-bold text-red-500">
                  {countdown}
                </div>

                <p className="mt-3 text-slate-400">
                  SOS will be activated...
                </p>

                <button
                  type="button"
                  onClick={cancelCountdown}
                  className="mt-6 w-full rounded-xl bg-slate-700 py-3 font-bold text-white transition hover:bg-slate-600"
                >
                  ❌ CANCEL SOS
                </button>
              </div>
            ) : (
              <div className="mt-8 flex flex-col gap-3">
                {/* CONFIRM BUTTON */}

                <button
                  type="button"
                  onClick={startCountdown}
                  disabled={loading}
                  className="w-full rounded-xl bg-red-600 py-3 font-bold hover:bg-red-700 disabled:opacity-50"
                >
                  {loading
                    ? "Getting Location..."
                    : "Confirm SOS"}
                </button>

                {/* GO BACK BUTTON */}

                <button
                  type="button"
                  onClick={closeModal}
                  disabled={loading}
                  className="w-full rounded-xl border border-slate-700 py-3 font-semibold text-slate-300 hover:bg-slate-800 disabled:opacity-50"
                >
                  Go Back
                </button>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </>
  );
}

export default SOSCard;
