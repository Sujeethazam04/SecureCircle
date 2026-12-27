
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock3,
  Download,
  Eye,
  Hospital,
  MapPin,
  RefreshCw,
  Search,
  Stethoscope,
  X,
  FileText,
  AlertCircle,
  ClipboardEdit,
  Loader2,
} from "lucide-react";
import { toast } from "react-hot-toast";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import api from "../../api/axios";

const HospitalCases = () => {
  const navigate = useNavigate();

  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedCase, setSelectedCase] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);
  const [processingId, setProcessingId] = useState(null);

  const fetchCases = useCallback(async (showLoader = true) => {
    try {
      if (showLoader) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }

      const response = await api.get("/hospital/cases");

      if (response.data?.success) {
        const updatedCases = response.data.cases || [];
        setCases(updatedCases);

        setSelectedCase((previous) => {
          if (!previous) return null;

          return (
            updatedCases.find((item) => item._id === previous._id) ||
            null
          );
        });
      } else {
        setCases([]);
        toast.error(
          response.data?.message || "Failed to fetch hospital cases"
        );
      }
    } catch (error) {
      console.error("Fetch Hospital Cases Error:", error);
      toast.error(
        error.response?.data?.message || "Unable to load hospital cases"
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchCases();
  }, [fetchCases]);

  const acceptCase = async (caseId) => {
    try {
      setProcessingId(caseId);

      const response = await api.put(
        `/hospital/cases/${caseId}/accept`
      );

      toast.success(
        response.data?.message || "Case accepted successfully"
      );

      await fetchCases(false);
    } catch (error) {
      console.error("Accept Hospital Case Error:", error);
      toast.error(
        error.response?.data?.message || "Failed to accept case"
      );
    } finally {
      setProcessingId(null);
    }
  };

  const startTreatment = async (caseId) => {
    try {
      setProcessingId(caseId);

      const response = await api.put(
        `/hospital/cases/${caseId}/status`,
        {
          status: "Treatment",
        }
      );

      toast.success(
        response.data?.message || "Treatment started successfully"
      );

      await fetchCases(false);
    } catch (error) {
      console.error("Start Treatment Error:", error);
      toast.error(
        error.response?.data?.message || "Failed to start treatment"
      );
    } finally {
      setProcessingId(null);
    }
  };

  const openCaseForUpdate = (caseId) => {
    if (!caseId) {
      toast.error("Hospital case ID is missing");
      return;
    }

    navigate(`/hospital-dashboard/cases/${caseId}`);
  };

  const downloadReport = async (caseId) => {
    if (!caseId) {
      toast.error("Hospital case ID is missing");
      return;
    }

    try {
      setDownloadingId(caseId);

      const response = await api.get(
        `/hospital-report/cases/${caseId}/pdf`,
        { responseType: "blob" }
      );

      const contentType = response.headers?.["content-type"] || "";

      if (!contentType.includes("application/pdf")) {
        const responseText = await response.data.text();
        let message = "Server did not return a PDF.";

        try {
          const parsed = JSON.parse(responseText);
          message = parsed.message || message;
        } catch {
          message = responseText || message;
        }

        throw new Error(message);
      }

      const pdfBlob = new Blob([response.data], {
        type: "application/pdf",
      });

      const url = window.URL.createObjectURL(pdfBlob);
      const link = document.createElement("a");

      link.href = url;
      link.download = `SecureCircle-Hospital-Report-${caseId}.pdf`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => {
        window.URL.revokeObjectURL(url);
      }, 1000);

      toast.success("Medical report downloaded successfully");
    } catch (error) {
      console.error("Medical Report Download Error:", error);

      let message = error.message || "Failed to download medical report";

      if (error.response?.data instanceof Blob) {
        try {
          const responseText = await error.response.data.text();

          try {
            const parsed = JSON.parse(responseText);
            message = parsed.message || message;
          } catch {
            message = responseText || message;
          }
        } catch (parseError) {
          console.error("Error reading PDF error response:", parseError);
        }
      } else if (error.response?.data?.message) {
        message = error.response.data.message;
      }

      toast.error(message);
    } finally {
      setDownloadingId(null);
    }
  };

  const filteredCases = useMemo(() => {
    return cases.filter((item) => {
      const hospitalName =
        item.hospital?.hospitalName || item.hospital?.name || "";

      const searchValue = searchTerm.toLowerCase().trim();

      const matchesSearch =
        hospitalName.toLowerCase().includes(searchValue) ||
        (item.emergencyType || "").toLowerCase().includes(searchValue) ||
        (item.description || "").toLowerCase().includes(searchValue) ||
        (item._id || "").toLowerCase().includes(searchValue) ||
        (item.patient?.name || "").toLowerCase().includes(searchValue);

      const matchesStatus =
        statusFilter === "All" || item.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [cases, searchTerm, statusFilter]);

  const stats = useMemo(
    () => ({
      total: cases.length,
      pending: cases.filter((item) => item.status === "Pending").length,
      treatment: cases.filter(
        (item) =>
          item.status === "Accepted" || item.status === "Treatment"
      ).length,
      resolved: cases.filter((item) => item.status === "Resolved").length,
    }),
    [cases]
  );

  const formatDate = (date) => {
    if (!date) return "Not available";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Not available";
    }

    return parsedDate.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getStatusClass = (status) => {
    switch (status) {
      case "Resolved":
        return "border-green-500/20 bg-green-500/10 text-green-400";
      case "Accepted":
        return "border-blue-500/20 bg-blue-500/10 text-blue-400";
      case "Treatment":
        return "border-purple-500/20 bg-purple-500/10 text-purple-400";
      case "Rejected":
        return "border-red-500/20 bg-red-500/10 text-red-400";
      default:
        return "border-yellow-500/20 bg-yellow-500/10 text-yellow-400";
    }
  };

  const getSeverityClass = (severity) => {
    switch (severity) {
      case "Critical":
        return "border-red-500/20 bg-red-500/10 text-red-400";
      case "High":
        return "border-orange-500/20 bg-orange-500/10 text-orange-400";
      case "Medium":
        return "border-yellow-500/20 bg-yellow-500/10 text-yellow-400";
      case "Low":
        return "border-green-500/20 bg-green-500/10 text-green-400";
      default:
        return "border-slate-500/20 bg-slate-500/10 text-slate-400";
    }
  };

  const getHospitalName = (item) =>
    item.hospital?.hospitalName ||
    item.hospital?.name ||
    "Hospital not available";

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-[#070b14]">
        <div className="text-center">
          <div className="relative mx-auto mb-4 flex h-14 w-14 items-center justify-center">
            <div className="absolute inset-0 animate-spin rounded-full border-2 border-white/10 border-t-red-500" />
            <Hospital size={22} className="text-red-400" />
          </div>
          <p className="text-sm font-medium text-slate-300">
            Loading hospital cases...
          </p>
          <p className="mt-1 text-xs text-slate-600">Please wait</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#070b14] px-4 py-6 text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center"
        >
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-medium text-red-400">
              <Hospital size={15} />
              Hospital Operations
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Hospital Cases
            </h1>

            <p className="mt-2 text-sm text-slate-400">
              Manage assigned emergency medical cases and medical reports.
            </p>
          </div>

          <button
            type="button"
            onClick={() => fetchCases(false)}
            disabled={refreshing}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:border-red-500/20 hover:bg-red-500/10 hover:text-red-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw
              size={17}
              className={refreshing ? "animate-spin" : ""}
            />
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </motion.div>

        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Total Cases"
            value={stats.total}
            icon={<Hospital size={21} />}
            color="red"
          />
          <StatCard
            title="Pending"
            value={stats.pending}
            icon={<Clock3 size={21} />}
            color="yellow"
          />
          <StatCard
            title="In Treatment"
            value={stats.treatment}
            icon={<Stethoscope size={21} />}
            color="purple"
          />
          <StatCard
            title="Resolved"
            value={stats.resolved}
            icon={<CheckCircle2 size={21} />}
            color="green"
          />
        </div>

        <div className="mb-6 rounded-2xl border border-white/10 bg-[#0d1320] p-4">
          <div className="mb-3 flex items-center gap-2">
            <Search size={17} className="text-red-400" />
            <h2 className="text-sm font-semibold text-white">
              Search and Filter Cases
            </h2>
          </div>

          <div className="flex flex-col gap-3 md:flex-row">
            <div className="relative flex-1">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
              />
              <input
                type="text"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search by patient, hospital, emergency type or case ID..."
                aria-label="Search hospital cases"
                className="w-full rounded-xl border border-white/10 bg-[#070b14] py-3 pl-10 pr-4 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-red-500/40 focus:ring-2 focus:ring-red-500/10"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              aria-label="Filter cases by status"
              className="rounded-xl border border-white/10 bg-[#070b14] px-4 py-3 text-sm text-slate-300 outline-none transition focus:border-red-500/40"
            >
              <option value="All">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Accepted">Accepted</option>
              <option value="Treatment">Treatment</option>
              <option value="Resolved">Resolved</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>
        </div>

        <div className="mb-4 flex items-center justify-between">
          <p className="text-sm text-slate-400">
            Showing{" "}
            <span className="font-semibold text-white">
              {filteredCases.length}
            </span>{" "}
            of{" "}
            <span className="font-semibold text-white">{cases.length}</span>{" "}
            cases
          </p>
        </div>

        {filteredCases.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[#0d1320] px-6 py-16 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03]">
              {cases.length === 0 ? (
                <Hospital size={28} className="text-slate-500" />
              ) : (
                <AlertCircle size={28} className="text-slate-500" />
              )}
            </div>

            <h3 className="text-lg font-semibold text-white">
              No hospital cases found
            </h3>

            <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
              {cases.length === 0
                ? "Assigned hospital cases will appear here automatically."
                : "Try changing your search term or status filter."}
            </p>

            {cases.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm("");
                  setStatusFilter("All");
                }}
                className="mt-5 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-2 text-sm font-medium text-red-400 transition hover:bg-red-500/15"
              >
                Clear Filters
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {filteredCases.map((item, index) => (
              <motion.div
                key={item._id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(index * 0.04, 0.2) }}
                className="overflow-hidden rounded-2xl border border-white/10 bg-[#0d1320] transition hover:border-red-500/20"
              >
                <div className="border-b border-white/10 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-500/10">
                        <Hospital size={22} className="text-red-400" />
                      </div>

                      <div className="min-w-0">
                        <h3 className="truncate font-semibold text-white">
                          {getHospitalName(item)}
                        </h3>
                        <p className="mt-1 truncate text-xs text-slate-500">
                          Case ID: {item._id}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`rounded-full border px-3 py-1 text-xs font-semibold ${getStatusClass(
                        item.status
                      )}`}
                    >
                      {item.status || "Pending"}
                    </span>
                  </div>
                </div>

                <div className="space-y-4 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs text-slate-500">
                        Emergency Type
                      </p>
                      <p className="mt-1 font-medium text-slate-200">
                        {item.emergencyType || "Not specified"}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-xs text-slate-500">Severity</p>
                      <span
                        className={`mt-1 inline-block rounded-full border px-3 py-1 text-xs font-semibold ${getSeverityClass(
                          item.severity
                        )}`}
                      >
                        {item.severity || "Not specified"}
                      </span>
                    </div>
                  </div>

                  {item.patient?.name && (
                    <div>
                      <p className="text-xs text-slate-500">Patient</p>
                      <p className="mt-1 text-sm font-medium text-slate-200">
                        {item.patient.name}
                      </p>
                    </div>
                  )}

                  <div>
                    <p className="text-xs text-slate-500">Description</p>
                    <p className="mt-1 text-sm leading-6 text-slate-300">
                      {item.description || "No description available"}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-4 border-t border-white/5 pt-4 sm:grid-cols-2">
                    <div>
                      <p className="text-xs text-slate-500">Created At</p>
                      <p className="mt-1 text-sm text-slate-300">
                        {formatDate(item.createdAt)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">Resolved At</p>
                      <p className="mt-1 text-sm text-slate-300">
                        {item.resolvedAt
                          ? formatDate(item.resolvedAt)
                          : "Not resolved yet"}
                      </p>
                    </div>
                  </div>

                  {item.hospital?.address && (
                    <div className="flex items-start gap-2 border-t border-white/5 pt-4 text-sm text-slate-400">
                      <MapPin
                        size={17}
                        className="mt-0.5 shrink-0 text-red-400"
                      />
                      <span>
                        {[
                          item.hospital.address,
                          item.hospital.city,
                          item.hospital.state,
                          item.hospital.pincode,
                        ]
                          .filter(Boolean)
                          .join(", ")}
                      </span>
                    </div>
                  )}
                </div>

                {/* CASE ACTIONS */}
                <div className="flex flex-wrap gap-3 border-t border-white/10 bg-white/[0.02] p-4">
                  {item.status === "Pending" && (
                    <button
                      type="button"
                      onClick={() => acceptCase(item._id)}
                      disabled={processingId === item._id}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-green-600 px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {processingId === item._id ? (
                        <Loader2 size={17} className="animate-spin" />
                      ) : (
                        <CheckCircle2 size={17} />
                      )}
                      {processingId === item._id
                        ? "Accepting..."
                        : "Accept Case"}
                    </button>
                  )}

                  {item.status === "Accepted" && (
                    <button
                      type="button"
                      onClick={() => startTreatment(item._id)}
                      disabled={processingId === item._id}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-purple-600 px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {processingId === item._id ? (
                        <Loader2 size={17} className="animate-spin" />
                      ) : (
                        <Stethoscope size={17} />
                      )}
                      {processingId === item._id
                        ? "Starting..."
                        : "Start Treatment"}
                    </button>
                  )}

                  {item.status === "Treatment" && (
                    <button
                      type="button"
                      onClick={() => openCaseForUpdate(item._id)}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-500 px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-red-600"
                    >
                      <ClipboardEdit size={17} />
                      Update Case
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setSelectedCase(item)}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm font-medium text-slate-300 transition hover:border-red-500/20 hover:bg-red-500/10 hover:text-red-400"
                  >
                    <Eye size={17} />
                    View Details
                  </button>

                  {item.status === "Resolved" && (
                    <button
                      type="button"
                      onClick={() => downloadReport(item._id)}
                      disabled={downloadingId === item._id}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-500 px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {downloadingId === item._id ? (
                        <RefreshCw size={17} className="animate-spin" />
                      ) : (
                        <Download size={17} />
                      )}
                      {downloadingId === item._id
                        ? "Downloading..."
                        : "Medical Report"}
                    </button>
                  )}

                  {item.status === "Accepted" && (
                    <button
                      type="button"
                      onClick={() => openCaseForUpdate(item._id)}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-white/10"
                    >
                      <ClipboardEdit size={17} />
                      Update Case
                    </button>
                  )}

                  {item.status === "Pending" && (
                    <button
                      type="button"
                      onClick={() => openCaseForUpdate(item._id)}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-white/10"
                    >
                      <Eye size={17} />
                      Open Case
                    </button>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* CASE DETAILS MODAL */}
      {selectedCase && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedCase(null);
            }
          }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="hospital-case-modal-title"
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/10 bg-[#0b101c] shadow-2xl"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-white/10 bg-[#0b101c]/95 p-5 backdrop-blur-xl">
              <div className="min-w-0">
                <div className="mb-1 flex items-center gap-2 text-xs text-red-400">
                  <FileText size={14} />
                  Case Information
                </div>

                <h2
                  id="hospital-case-modal-title"
                  className="text-lg font-bold text-white"
                >
                  Hospital Case Details
                </h2>

                <p className="mt-1 truncate text-xs text-slate-500">
                  Case ID: {selectedCase._id}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedCase(null)}
                aria-label="Close details"
                className="rounded-xl border border-white/10 p-2 text-slate-400 transition hover:bg-red-500/10 hover:text-red-400"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-5 p-5">
              <div className="grid gap-3 sm:grid-cols-2">
                <DetailRow
                  label="Hospital"
                  value={getHospitalName(selectedCase)}
                />
                <DetailRow
                  label="Patient"
                  value={selectedCase.patient?.name}
                />
                <DetailRow
                  label="Emergency Type"
                  value={selectedCase.emergencyType}
                />
                <DetailRow
                  label="Severity"
                  value={selectedCase.severity}
                />
                <DetailRow
                  label="Status"
                  value={selectedCase.status}
                />
                <DetailRow
                  label="Created At"
                  value={formatDate(selectedCase.createdAt)}
                />
                <DetailRow
                  label="Resolved At"
                  value={
                    selectedCase.resolvedAt
                      ? formatDate(selectedCase.resolvedAt)
                      : "Not resolved yet"
                  }
                />
              </div>

              <div className="border-t border-white/10 pt-4">
                <DetailRow
                  label="Description"
                  value={selectedCase.description}
                />
              </div>

              <div className="space-y-4 rounded-xl border border-white/10 bg-white/[0.02] p-4">
                <h3 className="text-sm font-semibold text-red-400">
                  Medical Information
                </h3>

                <DetailRow
                  label="Diagnosis"
                  value={selectedCase.diagnosis}
                />
                <DetailRow
                  label="Treatment Details"
                  value={selectedCase.treatmentDetails}
                />
                <DetailRow
                  label="Medical Notes"
                  value={selectedCase.medicalNotes}
                />
                <DetailRow
                  label="Discharge Instructions"
                  value={selectedCase.dischargeInstructions}
                />
                <DetailRow
                  label="Follow-up Instructions"
                  value={selectedCase.followUpInstructions}
                />
                <DetailRow
                  label="Final Condition"
                  value={selectedCase.finalCondition}
                />
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                {selectedCase.status !== "Resolved" &&
                  selectedCase.status !== "Rejected" && (
                    <button
                      type="button"
                      onClick={() => {
                        const caseId = selectedCase._id;
                        setSelectedCase(null);
                        openCaseForUpdate(caseId);
                      }}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-500 px-4 py-3 text-sm font-semibold text-white transition hover:bg-red-600"
                    >
                      <ClipboardEdit size={18} />
                      Update Medical Case
                    </button>
                  )}

                {selectedCase.status === "Resolved" && (
                  <button
                    type="button"
                    onClick={() => downloadReport(selectedCase._id)}
                    disabled={downloadingId === selectedCase._id}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-500 px-4 py-3 text-sm font-semibold text-white transition hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {downloadingId === selectedCase._id ? (
                      <RefreshCw size={18} className="animate-spin" />
                    ) : (
                      <Download size={18} />
                    )}
                    {downloadingId === selectedCase._id
                      ? "Downloading..."
                      : "Download Medical Report"}
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};

const StatCard = ({ title, value, icon, color }) => {
  const colorClasses = {
    red: "bg-red-500/10 text-red-400 border-red-500/10",
    yellow: "bg-yellow-500/10 text-yellow-400 border-yellow-500/10",
    purple: "bg-purple-500/10 text-purple-400 border-purple-500/10",
    green: "bg-green-500/10 text-green-400 border-green-500/10",
  };

  return (
    <motion.div
      whileHover={{ y: -3 }}
      className="rounded-2xl border border-white/10 bg-[#0d1320] p-5 transition hover:border-red-500/20"
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm text-slate-400">{title}</p>
          <p className="mt-2 text-3xl font-bold text-white">{value}</p>
        </div>

        <div
          className={`flex h-12 w-12 items-center justify-center rounded-xl border ${colorClasses[color]}`}
        >
          {icon}
        </div>
      </div>
    </motion.div>
  );
};

const DetailRow = ({ label, value }) => {
  const displayValue =
    value === undefined || value === null || value === ""
      ? "Not provided"
      : value;

  return (
    <div className="border-b border-white/5 pb-3 last:border-0 last:pb-0">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
        {label}
      </p>

      <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-slate-200">
        {displayValue}
      </p>
    </div>
  );
};

export default HospitalCases;
