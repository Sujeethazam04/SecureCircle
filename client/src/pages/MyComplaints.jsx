import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  FileText,
  Plus,
  Loader2,
  AlertCircle,
  CalendarDays,
  ShieldAlert,
  MapPin,
  ChevronRight,
  RefreshCw,
  FolderOpen,
} from "lucide-react";

import { getMyComplaints } from "../services/complaintService";

function MyComplaints() {
  const navigate = useNavigate();

  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  // ============================
  // FETCH COMPLAINTS
  // ============================

  const fetchComplaints = async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const response = await getMyComplaints();

      setComplaints(
        response.complaints ||
          response.data ||
          []
      );
    } catch (err) {
      console.error(
        "Failed to fetch complaints:",
        err
      );

      setError(
        err.response?.data?.message ||
          "Failed to load your complaints."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchComplaints();
  }, []);

  // ============================
  // STATUS STYLE
  // ============================

  const getStatusStyle = (status) => {
    switch (status) {
      case "Pending":
        return "bg-yellow-500/10 text-yellow-400 border-yellow-500/20";

      case "Accepted":
        return "bg-blue-500/10 text-blue-400 border-blue-500/20";

      case "Under Investigation":
        return "bg-purple-500/10 text-purple-400 border-purple-500/20";

      case "Resolved":
        return "bg-green-500/10 text-green-400 border-green-500/20";

      case "Rejected":
        return "bg-red-500/10 text-red-400 border-red-500/20";

      default:
        return "bg-slate-500/10 text-slate-400 border-slate-500/20";
    }
  };

  // ============================
  // PRIORITY STYLE
  // ============================

  const getPriorityStyle = (priority) => {
    switch (priority) {
      case "Emergency":
        return "text-red-400";

      case "High":
        return "text-orange-400";

      case "Medium":
        return "text-yellow-400";

      case "Low":
        return "text-green-400";

      default:
        return "text-slate-400";
    }
  };

  // ============================
  // DATE FORMAT
  // ============================

  const formatDate = (date) => {
    if (!date) {
      return "Unknown date";
    }

    return new Date(date).toLocaleDateString(
      "en-IN",
      {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }
    );
  };

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-slate-950 text-white">

      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">

        {/* ============================
            HEADER
        ============================ */}

        <div className="mb-7 flex flex-col gap-5 sm:mb-9 lg:flex-row lg:items-center lg:justify-between">

          <div className="min-w-0">

            <div className="flex items-center gap-3">

              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-red-500/20 bg-red-500/10 sm:h-12 sm:w-12">
                <FileText
                  size={22}
                  className="text-red-500 sm:h-6 sm:w-6"
                />
              </div>

              <div className="min-w-0">

                <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                  My Complaints
                </h1>

                <p className="mt-1 text-sm text-slate-400 sm:text-base">
                  Track and manage your submitted complaints
                </p>

              </div>

            </div>

          </div>

          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">

            {/* REFRESH */}

            <button
              type="button"
              onClick={() =>
                fetchComplaints(true)
              }
              disabled={refreshing}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm font-medium text-slate-300 transition hover:border-slate-600 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
            >
              <RefreshCw
                size={17}
                className={
                  refreshing
                    ? "animate-spin"
                    : ""
                }
              />

              Refresh
            </button>

            {/* NEW COMPLAINT */}

            <button
              type="button"
              onClick={() =>
                navigate("/create-complaint")
              }
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold shadow-lg shadow-red-600/10 transition hover:bg-red-700 active:scale-[0.98] sm:w-auto"
            >
              <Plus size={18} />

              New Complaint
            </button>

          </div>

        </div>

        {/* ============================
            LOADING
        ============================ */}

        {loading && (
          <div className="flex min-h-[350px] items-center justify-center">

            <div className="flex items-center gap-3 text-sm text-slate-400">

              <Loader2
                size={23}
                className="animate-spin text-red-500"
              />

              Loading complaints...

            </div>

          </div>
        )}

        {/* ============================
            ERROR
        ============================ */}

        {!loading && error && (
          <div className="mx-auto max-w-xl rounded-2xl border border-red-500/20 bg-red-500/5 p-6 text-center sm:p-8">

            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-500/10">
              <AlertCircle
                size={30}
                className="text-red-500"
              />
            </div>

            <h2 className="text-xl font-bold">
              Unable to load complaints
            </h2>

            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              {error}
            </p>

            <button
              type="button"
              onClick={() =>
                fetchComplaints()
              }
              className="mt-6 rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold transition hover:bg-red-700"
            >
              Try Again
            </button>

          </div>
        )}

        {/* ============================
            EMPTY STATE
        ============================ */}

        {!loading &&
          !error &&
          complaints.length === 0 && (
            <div className="mx-auto max-w-xl rounded-3xl border border-slate-800 bg-slate-900/70 px-5 py-14 text-center sm:px-8">

              <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-2xl border border-slate-800 bg-slate-950">

                <FolderOpen
                  size={36}
                  className="text-slate-500"
                />

              </div>

              <h2 className="text-xl font-bold sm:text-2xl">
                No complaints yet
              </h2>

              <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-slate-400">
                You haven't submitted any complaints yet. Create a complaint to start tracking your case.
              </p>

              <button
                type="button"
                onClick={() =>
                  navigate("/create-complaint")
                }
                className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold transition hover:bg-red-700"
              >
                <Plus size={18} />

                Submit Your First Complaint
              </button>

            </div>
          )}

        {/* ============================
            COMPLAINT LIST
        ============================ */}

        {!loading &&
          !error &&
          complaints.length > 0 && (
            <div className="space-y-5">

              {/* COUNT */}

              <div className="flex items-center justify-between">

                <p className="text-sm text-slate-500">
                  {complaints.length}{" "}
                  {complaints.length === 1
                    ? "complaint"
                    : "complaints"}{" "}
                  found
                </p>

              </div>

              {complaints.map(
                (complaint) => (
                  <article
                    key={complaint._id}
                    className="group overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80 transition duration-300 hover:border-red-500/30"
                  >

                    {/* TOP */}

                    <div className="p-5 sm:p-6">

                      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">

                        <div className="flex min-w-0 gap-3 sm:gap-4">

                          <div className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-red-500/20 bg-red-500/10 sm:flex">
                            <FileText
                              size={22}
                              className="text-red-500"
                            />
                          </div>

                          <div className="min-w-0">

                            <h2 className="break-words text-lg font-semibold sm:text-xl">
                              {complaint.title ||
                                "Untitled Complaint"}
                            </h2>

                            <p className="mt-1 break-all text-xs text-slate-600 sm:text-sm">
                              ID:{" "}
                              {complaint._id}
                            </p>

                          </div>

                        </div>

                        <span
                          className={`w-fit shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium sm:text-sm ${getStatusStyle(
                            complaint.status
                          )}`}
                        >
                          {complaint.status ||
                            "Pending"}
                        </span>

                      </div>

                      {/* INFO GRID */}

                      <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">

                        {/* CATEGORY */}

                        <div className="min-w-0 rounded-xl bg-slate-950/70 p-3 sm:p-4">

                          <p className="text-[11px] text-slate-600 sm:text-xs">
                            Category
                          </p>

                          <p className="mt-1 break-words text-sm font-medium sm:text-base">
                            {complaint.category ||
                              "Other"}
                          </p>

                        </div>

                        {/* PRIORITY */}

                        <div className="min-w-0 rounded-xl bg-slate-950/70 p-3 sm:p-4">

                          <p className="text-[11px] text-slate-600 sm:text-xs">
                            Priority
                          </p>

                          <div className="mt-1 flex items-center gap-1.5">

                            <ShieldAlert
                              size={16}
                              className={getPriorityStyle(
                                complaint.priority
                              )}
                            />

                            <span
                              className={`text-sm font-medium sm:text-base ${getPriorityStyle(
                                complaint.priority
                              )}`}
                            >
                              {complaint.priority ||
                                "Medium"}
                            </span>

                          </div>

                        </div>

                        {/* DATE */}

                        <div className="min-w-0 rounded-xl bg-slate-950/70 p-3 sm:p-4">

                          <p className="text-[11px] text-slate-600 sm:text-xs">
                            Submitted
                          </p>

                          <div className="mt-1 flex items-center gap-1.5">

                            <CalendarDays
                              size={16}
                              className="shrink-0 text-slate-500"
                            />

                            <span className="text-sm font-medium sm:text-base">
                              {formatDate(
                                complaint.createdAt
                              )}
                            </span>

                          </div>

                        </div>

                        {/* EVIDENCE */}

                        <div className="min-w-0 rounded-xl bg-slate-950/70 p-3 sm:p-4">

                          <p className="text-[11px] text-slate-600 sm:text-xs">
                            Evidence
                          </p>

                          <p className="mt-1 text-sm font-medium sm:text-base">
                            {complaint.evidence
                              ?.length || 0}{" "}
                            file
                            {complaint.evidence
                              ?.length === 1
                              ? ""
                              : "s"}
                          </p>

                        </div>

                      </div>

                      {/* DESCRIPTION */}

                      <p className="mt-5 line-clamp-2 text-sm leading-relaxed text-slate-400">
                        {complaint.description ||
                          "No description available."}
                      </p>

                    </div>

                    {/* BOTTOM */}

                    <div className="flex flex-col gap-4 border-t border-slate-800 bg-slate-950/30 p-5 sm:p-6 md:flex-row md:items-center md:justify-between">

                      <div className="flex min-w-0 items-start gap-2 text-xs text-slate-500 sm:text-sm">

                        <MapPin
                          size={16}
                          className="mt-0.5 shrink-0 text-slate-600"
                        />

                        <span className="line-clamp-2 break-words">
                          {complaint.location
                            ?.address ||
                            "Location information available"}
                        </span>

                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          navigate(
                            `/complaints/${complaint._id}`
                          )
                        }
                        className="flex w-full shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-700 px-4 py-3 text-sm font-medium text-slate-300 transition hover:border-red-500/50 hover:bg-red-500/5 hover:text-red-400 md:w-auto"
                      >
                        View Details

                        <ChevronRight
                          size={18}
                          className="transition-transform group-hover:translate-x-0.5"
                        />

                      </button>

                    </div>

                  </article>
                )
              )}

            </div>
          )}

      </main>

    </div>
  );
}

export default MyComplaints;