
import { useEffect, useState } from "react";
import {
  ShieldAlert,
  Activity,
  MapPin,
  Trash2,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../../api/axios";

// ==========================================
// SOS ACTIVITY
// ==========================================

function SOSActivity() {
  const [sosList, setSosList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);

  // ==========================================
  // FETCH SOS HISTORY
  // ==========================================

  useEffect(() => {
    const controller = new AbortController();

    const fetchSOSHistory = async () => {
      try {
        const token = localStorage.getItem("token");

        if (!token) {
          setSosList([]);
          return;
        }

        const response = await api.get(
          "/sos/history",
          {
            signal: controller.signal,
          }
        );

        console.log(
          "SOS HISTORY RESPONSE:",
          response.data
        );

        setSosList(
          Array.isArray(response.data?.sos)
            ? response.data.sos
            : []
        );

      } catch (error) {
        if (controller.signal.aborted) return;

        console.error(
          "SOS HISTORY ERROR:",
          error.response?.data || error.message
        );

        toast.error(
          error.response?.data?.message ||
          "Failed to load SOS history"
        );

        setSosList([]);

      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchSOSHistory();

    return () => {
      controller.abort();
    };
  }, []);

  // ==========================================
  // DELETE SOS
  // ==========================================

  const deleteSOS = async (id) => {
    if (!id || deletingId !== null) return;

    const confirmed = window.confirm(
      "Are you sure you want to delete this SOS history?"
    );

    if (!confirmed) return;

    const token = localStorage.getItem("token");

    if (!token) {
      toast.error("Please login again.");
      return;
    }

    try {
      setDeletingId(id);

      const response = await api.delete(
        `/sos/${id}`
      );

      console.log(
        "DELETE SOS RESPONSE:",
        response.data
      );

      toast.success(
        "SOS deleted successfully"
      );

      // ==========================================
      // UPDATE UI
      // ==========================================

      setSosList((previousList) =>
        previousList.filter(
          (sos) => sos._id !== id
        )
      );

    } catch (error) {
      console.error(
        "DELETE SOS ERROR:",
        error.response?.data || error.message
      );

      toast.error(
        error.response?.data?.message ||
        "Failed to delete SOS"
      );

    } finally {
      setDeletingId(null);
    }
  };

  // ==========================================
  // FORMAT DATE
  // ==========================================

  const formatDate = (date) => {
    if (!date) {
      return "Unknown time";
    }

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Unknown time";
    }

    return parsedDate.toLocaleString(
      "en-IN",
      {
        dateStyle: "medium",
        timeStyle: "short",
      }
    );
  };

  // ==========================================
  // LOADING
  // ==========================================

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
        <h2 className="text-2xl font-bold">
          🚨 SOS Activity
        </h2>

        <p className="mt-4 text-slate-400">
          Loading activity...
        </p>
      </div>
    );
  }

  // ==========================================
  // SOS ACTIVITY UI
  // ==========================================

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">

      {/* ==========================================
          HEADER
      ========================================== */}

      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">
            🚨 SOS Activity
          </h2>

          <p className="mt-1 text-sm text-slate-400">
            Your previous SOS alerts
          </p>
        </div>

        <div className="rounded-full bg-red-500/10 px-3 py-1 text-sm font-semibold text-red-400">
          {sosList.length} Alerts
        </div>
      </div>

      {/* ==========================================
          EMPTY STATE
      ========================================== */}

      {sosList.length === 0 ? (
        <div className="py-10 text-center">
          <Activity
            size={45}
            className="mx-auto text-slate-600"
          />

          <p className="mt-4 text-slate-400">
            No SOS activity yet.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {sosList.map((sos) => (
            <div
              key={sos._id}
              className="flex items-start gap-4 border-b border-slate-800 pb-5"
            >

              {/* ==========================================
                  ICON
              ========================================== */}

              <div className="shrink-0 rounded-full bg-red-600 p-3 text-white">
                <ShieldAlert size={22} />
              </div>

              {/* ==========================================
                  CONTENT
              ========================================== */}

              <div className="min-w-0 flex-1">

                {/* TITLE AND STATUS */}

                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-semibold">
                    Emergency SOS Alert
                  </h3>

                  <span
                    className={`
                      shrink-0 rounded-full px-3 py-1 text-xs font-semibold
                      ${
                        sos.status === "active"
                          ? "bg-red-500/20 text-red-400"
                          : sos.status === "cancelled"
                            ? "bg-yellow-500/20 text-yellow-400"
                            : "bg-slate-700 text-slate-300"
                      }
                    `}
                  >
                    {sos.status}
                  </span>
                </div>

                {/* MESSAGE */}

                <p className="mt-2 text-sm text-slate-400">
                  {sos.message ||
                    "Emergency SOS was triggered"}
                </p>

                {/* LOCATION */}

                {sos.location && (
                  <p className="mt-2 flex items-center gap-1 text-xs text-slate-500">
                    <MapPin size={14} />

                    {sos.location.latitude}
                    {", "}
                    {sos.location.longitude}
                  </p>
                )}

                {/* DATE */}

                <p className="mt-2 text-xs text-slate-500">
                  {formatDate(sos.createdAt)}
                </p>

                {/* DELETE BUTTON */}

                <button
                  type="button"
                  onClick={() => deleteSOS(sos._id)}
                  disabled={deletingId !== null}
                  className="mt-4 flex items-center gap-2 rounded-lg bg-red-500/10 px-4 py-2 text-sm font-semibold text-red-400 transition hover:bg-red-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Trash2 size={16} />

                  {deletingId === sos._id
                    ? "Deleting..."
                    : "Delete"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default SOSActivity;
