
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Clock,
  Download,
  Hospital,
  MapPin,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";

import api from "../api/axios";

const statusStyles = {
  Pending: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  Accepted: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  Treatment: "bg-purple-500/10 text-purple-400 border-purple-500/20",
  Resolved: "bg-green-500/10 text-green-400 border-green-500/20",
  Rejected: "bg-red-500/10 text-red-400 border-red-500/20",
};

function formatDate(date) {
  if (!date) return "Date unavailable";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Date unavailable";
  }

  return parsedDate.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getStatusIcon(status) {
  if (status === "Resolved") return CheckCircle2;
  if (status === "Treatment") return Activity;
  if (status === "Rejected") return AlertCircle;
  return Clock;
}

function MyHospitalCases() {
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [downloadingId, setDownloadingId] = useState("");
  const [downloadError, setDownloadError] = useState("");

  const fetchCases = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/hospital/user-cases");

      setCases(
        Array.isArray(response.data?.cases)
          ? response.data.cases
          : []
      );
    } catch (err) {
      console.error(
        "FETCH MY HOSPITAL CASES ERROR:",
        err.response?.data || err.message
      );

      setError(
        err.response?.data?.message ||
          "Hospital cases load nahi ho paaye. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCases();
  }, [fetchCases]);

  const downloadReport = async (caseId) => {
    try {
      setDownloadingId(caseId);
      setDownloadError("");

      const response = await api.get(
        `/hospital-report/cases/${caseId}/pdf`,
        {
          responseType: "blob",
        }
      );

      const pdfBlob = new Blob([response.data], {
        type: "application/pdf",
      });

      const downloadUrl = window.URL.createObjectURL(pdfBlob);
      const link = document.createElement("a");

      link.href = downloadUrl;
      link.download = `SecureCircle-Medical-Report-${caseId}.pdf`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => {
        window.URL.revokeObjectURL(downloadUrl);
      }, 1000);
    } catch (err) {
      console.error(
        "DOWNLOAD MEDICAL REPORT ERROR:",
        err.response?.data || err.message
      );

      setDownloadError(
        err.response?.status === 403
          ? "You are not authorized to download this report."
          : err.response?.status === 404
            ? "Report not found or not available yet."
            : "Medical report download failed. Please try again."
      );
    } finally {
      setDownloadingId("");
    }
  };

  const totalCases = cases.length;

  const inProgressCases = cases.filter((item) =>
    ["Pending", "Accepted", "Treatment"].includes(item.status)
  ).length;

  const resolvedCases = cases.filter(
    (item) => item.status === "Resolved"
  ).length;

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <header className="border-b border-slate-800 bg-slate-950/90">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-5 sm:px-6">
          <Link to="/dashboard" className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-red-500/20 bg-red-500/10">
              <ShieldCheck className="text-red-500" size={26} />
            </span>

            <span>
              <span className="block text-lg font-bold">
                Secure<span className="text-red-500">Circle</span>
              </span>
              <span className="block text-xs text-slate-400">
                Your medical case history
              </span>
            </span>
          </Link>

          <Link
            to="/dashboard"
            className="rounded-xl border border-slate-700 px-4 py-2 text-sm text-slate-300 transition hover:border-red-500/50 hover:text-white"
          >
            Back to Dashboard
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
        <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="mb-3 flex items-center gap-2 text-sm text-red-400">
              <Hospital size={17} />
              Hospital Reports
            </div>

            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              My Hospital Cases
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
              Apne hospital cases, medical updates aur available
              reports yahan check karein.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchCases}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-sm font-medium text-slate-200 transition hover:border-red-500/50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </section>

        {!loading && !error && (
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
              <p className="text-sm text-slate-400">Total cases</p>
              <p className="mt-2 text-3xl font-bold">{totalCases}</p>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
              <p className="text-sm text-slate-400">In progress</p>
              <p className="mt-2 text-3xl font-bold text-blue-400">
                {inProgressCases}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
              <p className="text-sm text-slate-400">Resolved</p>
              <p className="mt-2 text-3xl font-bold text-green-400">
                {resolvedCases}
              </p>
            </div>
          </section>
        )}

        {loading ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 py-16 text-center">
            <RefreshCw
              className="mx-auto animate-spin text-red-400"
              size={30}
            />
            <p className="mt-4 text-sm text-slate-400">
              Loading your hospital cases...
            </p>
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-6 text-center">
            <AlertCircle className="mx-auto text-red-400" size={32} />
            <p className="mt-3 text-sm text-red-300">{error}</p>

            <button
              type="button"
              onClick={fetchCases}
              className="mt-4 rounded-xl bg-red-500 px-4 py-2 text-sm font-semibold text-white hover:bg-red-600"
            >
              Try again
            </button>
          </div>
        ) : cases.length === 0 ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 px-5 py-16 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-800">
              <Hospital size={30} className="text-slate-400" />
            </div>

            <h2 className="mt-5 text-xl font-semibold">
              No hospital cases yet
            </h2>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-400">
              Jab tumhare account se hospital case link hoga,
              uski details aur status yahan dikhai denge.
            </p>

            <Link
              to="/dashboard"
              className="mt-6 inline-flex rounded-xl bg-red-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-600"
            >
              Back to Dashboard
            </Link>
          </div>
        ) : (
          <section className="space-y-4">
            {cases.map((item) => {
              const StatusIcon = getStatusIcon(item.status);
              const isResolved = item.status === "Resolved";
              const isDownloading = downloadingId === item._id;

              return (
                <article
                  key={item._id}
                  className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 transition hover:border-slate-700 sm:p-6"
                >
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="flex items-start gap-3">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-red-500/20 bg-red-500/10">
                        <Hospital size={23} className="text-red-400" />
                      </div>

                      <div className="min-w-0">
                        <h2 className="text-lg font-semibold">
                          {item.emergencyType || "Hospital Emergency"}
                        </h2>

                        <p className="mt-1 break-all text-xs text-slate-500">
                          Case ID: {item._id}
                        </p>

                        <p className="mt-2 text-sm text-slate-300">
                          {item.hospital?.hospitalName ||
                            item.hospital?.name ||
                            "Hospital not assigned"}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`inline-flex w-fit items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold ${
                        statusStyles[item.status] ||
                        "border-slate-700 bg-slate-800 text-slate-300"
                      }`}
                    >
                      <StatusIcon size={14} />
                      {item.status || "Unknown"}
                    </span>
                  </div>

                  {item.description && (
                    <p className="mt-5 text-sm leading-6 text-slate-400">
                      {item.description}
                    </p>
                  )}

                  <div className="mt-5 grid grid-cols-1 gap-3 border-t border-slate-800 pt-4 sm:grid-cols-3">
                    <div>
                      <p className="text-xs text-slate-500">Severity</p>
                      <p className="mt-1 text-sm font-medium">
                        {item.severity || "Not specified"}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">Created on</p>
                      <p className="mt-1 flex items-center gap-2 text-sm text-slate-300">
                        <CalendarDays size={15} className="text-slate-500" />
                        {formatDate(item.createdAt)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">Location</p>
                      <p className="mt-1 flex items-start gap-2 text-sm text-slate-300">
                        <MapPin
                          size={15}
                          className="mt-0.5 shrink-0 text-slate-500"
                        />
                        {item.location?.address || "Address unavailable"}
                      </p>
                    </div>
                  </div>

                  {isResolved && item.resolvedAt && (
                    <p className="mt-4 rounded-xl border border-green-500/20 bg-green-500/5 p-3 text-sm text-green-300">
                      Case resolved on {formatDate(item.resolvedAt)}.
                    </p>
                  )}

                  {isResolved && (
                    <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                      <h3 className="text-sm font-semibold text-white">
                        Medical report summary
                      </h3>

                      <p className="mt-2 text-sm text-slate-400">
                        Diagnosis: {item.diagnosis || "Not provided"}
                      </p>

                      <p className="mt-1 text-sm text-slate-400">
                        Treatment: {item.treatmentDetails || "Not provided"}
                      </p>

                      <p className="mt-1 text-sm text-slate-400">
                        Follow-up: {item.followUpInstructions || "Not provided"}
                      </p>
                    </div>
                  )}

                  <div className="mt-4">
                    <button
                      type="button"
                      onClick={() => downloadReport(item._id)}
                      disabled={!isResolved || isDownloading}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isDownloading ? (
                        <>
                          <RefreshCw size={17} className="animate-spin" />
                          Downloading PDF...
                        </>
                      ) : (
                        <>
                          <Download size={17} />
                          Download Medical Report PDF
                        </>
                      )}
                    </button>

                    {!isResolved && (
                      <p className="mt-2 text-xs text-slate-500">
                        PDF download will be available after case resolution.
                      </p>
                    )}

                    {downloadError && isDownloading === false && isResolved && (
                      <p className="mt-3 text-sm text-red-400">
                        {downloadError}
                      </p>
                    )}
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </main>
    </div>
  );
}

export default MyHospitalCases;
