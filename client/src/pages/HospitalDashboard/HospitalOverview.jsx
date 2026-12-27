import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Clock3,
  Hospital,
  MapPin,
  Phone,
  RefreshCw,
  ShieldAlert,
  Stethoscope,
  Users,
} from "lucide-react";
import { toast } from "react-hot-toast";
import api from "../../api/axios";

const HospitalOverview = () => {
  const [profile, setProfile] = useState(null);
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const fetchHospitalData = async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const [profileResponse, casesResponse] = await Promise.all([
        api.get("/hospital/profile"),
        api.get("/hospital/cases"),
      ]);

      if (profileResponse.data?.success) {
        setProfile(profileResponse.data.profile);
      }

      if (casesResponse.data?.success) {
        setCases(casesResponse.data.cases || []);
      }
    } catch (err) {
      console.error("Hospital Overview Error:", err);

      const message =
        err.response?.data?.message ||
        "Failed to load hospital dashboard";

      setError(message);

      if (isRefresh) {
        toast.error(message);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchHospitalData();
  }, []);

  const stats = useMemo(() => {
    return {
      total: cases.length,

      pending: cases.filter(
        (item) => item.status === "Pending"
      ).length,

      accepted: cases.filter(
        (item) => item.status === "Accepted"
      ).length,

      treatment: cases.filter(
        (item) => item.status === "Treatment"
      ).length,

      resolved: cases.filter(
        (item) => item.status === "Resolved"
      ).length,

      critical: cases.filter(
        (item) => item.severity === "Critical"
      ).length,
    };
  }, [cases]);

  const recentCases = cases.slice(0, 5);

  const getStatusStyle = (status) => {
    switch (status) {
      case "Pending":
        return "bg-yellow-500/10 text-yellow-400 border-yellow-500/20";

      case "Accepted":
        return "bg-blue-500/10 text-blue-400 border-blue-500/20";

      case "Treatment":
        return "bg-orange-500/10 text-orange-400 border-orange-500/20";

      case "Resolved":
        return "bg-green-500/10 text-green-400 border-green-500/20";

      case "Rejected":
        return "bg-red-500/10 text-red-400 border-red-500/20";

      default:
        return "bg-white/5 text-gray-400 border-white/10";
    }
  };

  const getSeverityStyle = (severity) => {
    switch (severity) {
      case "Critical":
        return "text-red-400";

      case "High":
        return "text-orange-400";

      case "Medium":
        return "text-yellow-400";

      case "Low":
        return "text-green-400";

      default:
        return "text-gray-400";
    }
  };

  const formatDate = (date) => {
    if (!date) return "N/A";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-[#080808] text-white">
        <div className="text-center">
          <div className="w-10 h-10 mx-auto mb-4 border-2 border-red-500/30 border-t-red-500 rounded-full animate-spin" />

          <p className="text-gray-400">
            Loading hospital dashboard...
          </p>
        </div>
      </div>
    );
  }

  if (error && !profile && cases.length === 0) {
    return (
      <div className="min-h-[70vh] bg-[#080808] text-white flex items-center justify-center px-4">
        <div className="w-full max-w-md p-8 text-center border border-red-500/20 bg-white/[0.03] rounded-2xl">
          <AlertCircle className="w-12 h-12 mx-auto mb-4 text-red-400" />

          <h2 className="text-xl font-semibold mb-2">
            Unable to load dashboard
          </h2>

          <p className="text-sm text-gray-400 mb-6">
            {error}
          </p>

          <button
            onClick={() => fetchHospitalData()}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-red-500 hover:bg-red-600 transition-colors"
          >
            <RefreshCw size={17} />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#080808] text-white px-4 py-6 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* HEADER */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/20">
                <Hospital className="w-6 h-6 text-red-400" />
              </div>

              <span className="text-xs uppercase tracking-[0.2em] text-red-400">
                Hospital Command Center
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold">
              {profile?.hospitalName || "Hospital Overview"}
            </h1>

            <p className="mt-1 text-sm text-gray-400">
              Monitor emergency cases and patient treatment activity.
            </p>
          </div>

          <button
            onClick={() => fetchHospitalData(true)}
            disabled={refreshing}
            className="self-start md:self-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-white/10 bg-white/[0.04] hover:bg-white/[0.08] transition disabled:opacity-50"
          >
            <RefreshCw
              size={17}
              className={refreshing ? "animate-spin" : ""}
            />

            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {/* HOSPITAL INFO */}
        {profile && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

            <div className="p-5 rounded-2xl border border-white/10 bg-white/[0.03]">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-red-500/10">
                  <Hospital className="w-5 h-5 text-red-400" />
                </div>

                <div>
                  <p className="text-xs text-gray-500 uppercase tracking-wider">
                    Hospital
                  </p>

                  <p className="text-sm font-medium text-gray-200 mt-1">
                    {profile.hospitalName || "Not available"}
                  </p>
                </div>
              </div>
            </div>

            <div className="p-5 rounded-2xl border border-white/10 bg-white/[0.03]">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-green-500/10">
                  <Activity className="w-5 h-5 text-green-400" />
                </div>

                <div>
                  <p className="text-xs text-gray-500 uppercase tracking-wider">
                    Emergency Service
                  </p>

                  <p className="text-sm font-medium mt-1">
                    {profile.emergencyAvailable ? (
                      <span className="text-green-400">
                        Available
                      </span>
                    ) : (
                      <span className="text-red-400">
                        Unavailable
                      </span>
                    )}
                  </p>
                </div>
              </div>
            </div>

            <div className="p-5 rounded-2xl border border-white/10 bg-white/[0.03]">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-blue-500/10">
                  <MapPin className="w-5 h-5 text-blue-400" />
                </div>

                <div>
                  <p className="text-xs text-gray-500 uppercase tracking-wider">
                    Location
                  </p>

                  <p className="text-sm font-medium text-gray-200 mt-1">
                    {[profile.city, profile.state]
                      .filter(Boolean)
                      .join(", ") || "Not available"}
                  </p>
                </div>
              </div>
            </div>

          </div>
        )}

        {/* STATS */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">

          <div className="p-5 rounded-2xl border border-white/10 bg-white/[0.03]">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-400">
                  Total Cases
                </p>

                <p className="text-3xl font-bold mt-2">
                  {stats.total}
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-white/5">
                <Users className="w-5 h-5 text-gray-300" />
              </div>
            </div>
          </div>

          <div className="p-5 rounded-2xl border border-yellow-500/10 bg-yellow-500/[0.03]">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-400">
                  Pending
                </p>

                <p className="text-3xl font-bold mt-2 text-yellow-400">
                  {stats.pending}
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-yellow-500/10">
                <Clock3 className="w-5 h-5 text-yellow-400" />
              </div>
            </div>
          </div>

          <div className="p-5 rounded-2xl border border-orange-500/10 bg-orange-500/[0.03]">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-400">
                  In Treatment
                </p>

                <p className="text-3xl font-bold mt-2 text-orange-400">
                  {stats.treatment}
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-orange-500/10">
                <Stethoscope className="w-5 h-5 text-orange-400" />
              </div>
            </div>
          </div>

          <div className="p-5 rounded-2xl border border-green-500/10 bg-green-500/[0.03]">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-400">
                  Resolved
                </p>

                <p className="text-3xl font-bold mt-2 text-green-400">
                  {stats.resolved}
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-green-500/10">
                <CheckCircle2 className="w-5 h-5 text-green-400" />
              </div>
            </div>
          </div>

        </div>

        {/* CRITICAL CASES */}
        {stats.critical > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-5 rounded-2xl border border-red-500/20 bg-red-500/[0.05]">

            <div className="flex items-center gap-4">
              <div className="p-3 rounded-xl bg-red-500/10">
                <ShieldAlert className="w-6 h-6 text-red-400" />
              </div>

              <div>
                <h3 className="font-semibold">
                  Critical Cases Require Attention
                </h3>

                <p className="text-sm text-gray-400 mt-1">
                  {stats.critical} case
                  {stats.critical !== 1 ? "s" : ""} marked as Critical.
                </p>
              </div>
            </div>

            <div className="text-red-400 text-sm font-medium">
              Immediate attention
            </div>

          </div>
        )}

        {/* RECENT CASES */}
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] overflow-hidden">

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-5 border-b border-white/10">

            <div>
              <h2 className="text-lg font-semibold">
                Recent Cases
              </h2>

              <p className="text-sm text-gray-500 mt-1">
                Latest emergency cases received by the hospital.
              </p>
            </div>

            <div className="text-sm text-gray-500">
              {cases.length} total
            </div>

          </div>

          {recentCases.length === 0 ? (
            <div className="py-16 text-center">

              <Hospital className="w-10 h-10 mx-auto text-gray-600 mb-3" />

              <p className="text-gray-400">
                No hospital cases yet.
              </p>

              <p className="text-sm text-gray-600 mt-1">
                New emergency cases will appear here.
              </p>

            </div>
          ) : (
            <div className="divide-y divide-white/5">

              {recentCases.map((item) => (
                <div
                  key={item._id}
                  className="p-5 hover:bg-white/[0.02] transition"
                >

                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">

                    <div className="flex items-start gap-4 min-w-0">

                      <div className="w-11 h-11 shrink-0 rounded-xl bg-red-500/10 border border-red-500/10 flex items-center justify-center">
                        <AlertCircle className="w-5 h-5 text-red-400" />
                      </div>

                      <div className="min-w-0">

                        <div className="flex flex-wrap items-center gap-2">

                          <h3 className="font-medium text-gray-200">
                            {item.emergencyType || "Emergency Case"}
                          </h3>

                          <span
                            className={`px-2.5 py-1 text-xs rounded-full border ${getStatusStyle(
                              item.status
                            )}`}
                          >
                            {item.status}
                          </span>

                        </div>

                        <p className="text-sm text-gray-500 mt-1">
                          Patient:{" "}
                          <span className="text-gray-400">
                            {item.patient?.name || "Unknown patient"}
                          </span>
                        </p>

                        <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-xs text-gray-600">

                          <span>
                            {formatDate(item.createdAt)}
                          </span>

                          {item.location?.address && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin size={12} />
                              {item.location.address}
                            </span>
                          )}

                        </div>

                      </div>
                    </div>

                    <div className="flex items-center gap-4 lg:shrink-0">

                      <div className="text-left lg:text-right">

                        <p className="text-xs text-gray-600 uppercase tracking-wider">
                          Severity
                        </p>

                        <p
                          className={`text-sm font-medium mt-1 ${getSeverityStyle(
                            item.severity
                          )}`}
                        >
                          {item.severity || "Unknown"}
                        </p>

                      </div>

                      {item.patient?.phone && (
                        <a
                          href={`tel:${item.patient.phone}`}
                          className="p-2.5 rounded-xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.08] transition"
                          title="Call patient"
                        >
                          <Phone
                            size={17}
                            className="text-gray-400"
                          />
                        </a>
                      )}

                    </div>

                  </div>

                </div>
              ))}

            </div>
          )}

        </div>

        {/* CONNECTION STATUS */}
        <div className="flex items-center justify-center gap-2 py-3 text-xs text-gray-600">
          <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
          Hospital services connected
        </div>

      </div>
    </div>
  );
};

export default HospitalOverview;