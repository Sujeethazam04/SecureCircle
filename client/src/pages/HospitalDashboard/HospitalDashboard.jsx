
import { useEffect, useMemo, useState, useCallback } from "react";
import { motion } from "framer-motion";
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Clock3,
  FileText,
  Hospital,
  LogOut,
  Menu,
  RefreshCw,
  Stethoscope,
  UserRound,
  X,
  ChevronRight,
  MapPin,
  ShieldCheck,
  TrendingUp,
  Siren,
  ArrowUpRight,
  CalendarDays,
} from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import api from "../../api/axios";
import HospitalNotificationBell from "../../components/HospitalDashboard/HospitalNotificationBell";

const HospitalDashboard = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [cases, setCases] = useState([]);
  const [hospitalProfile, setHospitalProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const activePage = useMemo(() => {
    if (location.pathname.includes("/cases")) return "cases";
    if (location.pathname.includes("/profile")) return "profile";
    return "dashboard";
  }, [location.pathname]);

  const fetchDashboardData = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const casesResponse = await api.get("/hospital/cases");
      setCases(casesResponse.data?.cases || []);

      try {
        const profileResponse = await api.get("/hospital/profile");
        setHospitalProfile(profileResponse.data?.profile || null);
      } catch (profileError) {
        console.warn("Hospital profile could not be loaded:", profileError);
        setHospitalProfile(null);
      }
    } catch (err) {
      console.error("Hospital dashboard error:", err);
      setError(
        err.response?.data?.message ||
          "Unable to load hospital dashboard data."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const stats = useMemo(() => ({
    total: cases.length,
    pending: cases.filter((item) => item.status === "Pending").length,
    accepted: cases.filter((item) => item.status === "Accepted").length,
    treatment: cases.filter((item) => item.status === "Treatment").length,
    resolved: cases.filter((item) => item.status === "Resolved").length,
    critical: cases.filter((item) => item.severity === "Critical").length,
    high: cases.filter((item) => item.severity === "High").length,
  }), [cases]);

  const recentCases = useMemo(() => cases.slice(0, 5), [cases]);

  const urgentCases = useMemo(
    () =>
      cases
        .filter(
          (item) =>
            item.severity === "Critical" || item.severity === "High"
        )
        .slice(0, 4),
    [cases]
  );

  const statusPercentage = stats.total
    ? Math.round((stats.resolved / stats.total) * 100)
    : 0;

  const hospitalName =
    hospitalProfile?.hospitalName || user?.name || "Hospital";

  const emergencyAvailable =
    hospitalProfile?.emergencyAvailable ?? false;

  const handleLogout = async () => {
    try {
      await logout();
    } catch (err) {
      console.error("Logout error:", err);
    } finally {
      navigate("/login");
    }
  };

  const handleNavigation = (path) => {
    navigate(path);
    setSidebarOpen(false);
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

  const getStatusClass = (status) => {
    switch (status) {
      case "Pending":
        return "border-yellow-500/20 bg-yellow-500/10 text-yellow-400";
      case "Accepted":
        return "border-blue-500/20 bg-blue-500/10 text-blue-400";
      case "Treatment":
        return "border-purple-500/20 bg-purple-500/10 text-purple-400";
      case "Resolved":
        return "border-green-500/20 bg-green-500/10 text-green-400";
      case "Rejected":
        return "border-slate-500/20 bg-slate-500/10 text-slate-400";
      default:
        return "border-slate-500/20 bg-slate-500/10 text-slate-400";
    }
  };

  const formatDate = (date) => {
    if (!date) return "N/A";

    const parsedDate = new Date(date);
    if (Number.isNaN(parsedDate.getTime())) return "N/A";

    return parsedDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <div className="min-h-screen bg-[#070b14] text-white">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close sidebar"
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-screen w-72 flex-col border-r border-white/10 bg-[#0b101c] transition-transform duration-300 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        } lg:translate-x-0`}
      >
        <div className="flex h-20 shrink-0 items-center justify-between border-b border-white/10 px-6">
          <button
            type="button"
            onClick={() => handleNavigation("/hospital-dashboard")}
            className="flex items-center gap-3"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-red-500/20 bg-red-500/10">
              <ShieldCheck size={21} className="text-red-500" />
            </div>

            <div className="text-xl font-bold tracking-tight">
              <span className="text-white">Secure</span>
              <span className="text-red-500">Circle</span>
            </div>
          </button>

          <button
            type="button"
            aria-label="Close sidebar"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-white/5 hover:text-white lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        {/* Hospital information */}
        <div className="shrink-0 border-b border-white/10 p-5">
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-500/10">
                <Hospital size={20} className="text-red-400" />
              </div>

              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-white">
                  {hospitalName}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Hospital Account
                </p>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-2 border-t border-white/5 pt-3">
              <span
                className={`h-2 w-2 rounded-full ${
                  emergencyAvailable ? "bg-green-500" : "bg-red-500"
                }`}
              />
              <span className="text-xs text-slate-400">
                {emergencyAvailable
                  ? "Emergency services active"
                  : "Emergency services inactive"}
              </span>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-2 overflow-y-auto p-4">
          <SidebarButton
            active={activePage === "dashboard"}
            icon={<Activity size={19} />}
            label="Dashboard"
            onClick={() => handleNavigation("/hospital-dashboard")}
          />

          <SidebarButton
            active={activePage === "cases"}
            icon={<FileText size={19} />}
            label="Cases"
            badge={stats.pending || null}
            onClick={() =>
              handleNavigation("/hospital-dashboard/cases")
            }
          />

          <SidebarButton
            active={activePage === "profile"}
            icon={<UserRound size={19} />}
            label="Hospital Profile"
            onClick={() =>
              handleNavigation("/hospital-dashboard/profile")
            }
          />
        </nav>

        {/* Sidebar footer */}
        <div className="shrink-0 border-t border-white/10 p-4">
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-slate-400 transition hover:bg-red-500/10 hover:text-red-400"
          >
            <LogOut size={19} />
            Logout
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="min-h-screen lg:ml-72">
        {/* Header: title left, notifications and refresh right */}
        <header className="sticky top-0 z-30 flex h-20 items-center justify-between gap-3 border-b border-white/10 bg-[#070b14]/95 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              aria-label="Open sidebar"
              onClick={() => setSidebarOpen(true)}
              className="shrink-0 rounded-xl border border-white/10 p-2 text-slate-300 transition hover:bg-white/5 lg:hidden"
            >
              <Menu size={21} />
            </button>

            <div className="min-w-0">
              <p className="text-xs text-slate-500">
                Hospital Operations
              </p>
              <h1 className="truncate text-base font-semibold text-white sm:text-xl">
                Welcome back, {hospitalName}
              </h1>
            </div>
          </div>

          <div className="relative z-[60] flex shrink-0 items-center gap-2">
            <HospitalNotificationBell />

            <button
              type="button"
              aria-label="Refresh hospital dashboard"
              onClick={() => fetchDashboardData(true)}
              disabled={refreshing}
              className="flex shrink-0 items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-300 transition hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={refreshing ? "animate-spin" : ""}
              />
              <span className="hidden sm:inline">
                {refreshing ? "Refreshing..." : "Refresh"}
              </span>
            </button>
          </div>
        </header>

        {/* Dashboard body */}
        <div className="p-4 sm:p-6 lg:p-8">
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-6 flex items-center justify-between gap-3 rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300"
            >
              <div className="flex items-center gap-3">
                <AlertCircle size={20} />
                <span>{error}</span>
              </div>

              <button
                type="button"
                onClick={() => fetchDashboardData(true)}
                className="rounded-lg border border-red-500/20 px-3 py-1.5 text-xs hover:bg-red-500/10"
              >
                Retry
              </button>
            </motion.div>
          )}

          {/* Welcome banner */}
          <motion.section
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative mb-6 overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#171d2d] via-[#111827] to-[#0b101a] p-6 sm:p-8"
          >
            <div className="absolute -right-20 -top-20 h-60 w-60 rounded-full bg-red-500/5 blur-3xl" />

            <div className="relative flex flex-col justify-between gap-7 lg:flex-row lg:items-center">
              <div>
                <div className="mb-4 flex flex-wrap items-center gap-3">
                  <span
                    className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold ${
                      emergencyAvailable
                        ? "border-green-500/20 bg-green-500/10 text-green-400"
                        : "border-red-500/20 bg-red-500/10 text-red-400"
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        emergencyAvailable
                          ? "bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.8)]"
                          : "bg-red-500"
                      }`}
                    />
                    {emergencyAvailable
                      ? "Emergency Available"
                      : "Emergency Unavailable"}
                  </span>

                  <span className="text-xs text-slate-600">
                    SecureCircle Hospital Network
                  </span>
                </div>

                <h2 className="max-w-2xl text-2xl font-bold tracking-tight sm:text-3xl lg:text-4xl">
                  Hospital Operations Center
                </h2>

                <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-400">
                  Monitor emergency cases, manage patient treatment,
                  update case status and coordinate hospital response
                  from one secure dashboard.
                </p>

                <div className="mt-5 flex flex-wrap gap-3">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <ShieldCheck size={15} className="text-red-400" />
                    Secure case management
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <Activity size={15} className="text-red-400" />
                    Real-time operations
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  handleNavigation("/hospital-dashboard/cases")
                }
                className="group flex shrink-0 items-center justify-center gap-2 rounded-xl bg-red-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-red-500/10 transition hover:bg-red-600"
              >
                <FileText size={17} />
                View All Cases
                <ArrowUpRight
                  size={16}
                  className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                />
              </button>
            </div>
          </motion.section>

          {loading ? (
            <LoadingState />
          ) : (
            <>
              {/* Main statistics */}
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
                <StatCard
                  title="Total Cases"
                  value={stats.total}
                  icon={<FileText size={20} />}
                  description="All assigned cases"
                  onClick={() =>
                    handleNavigation("/hospital-dashboard/cases")
                  }
                />
                <StatCard
                  title="Pending"
                  value={stats.pending}
                  icon={<Clock3 size={20} />}
                  description="Awaiting acceptance"
                  onClick={() =>
                    handleNavigation("/hospital-dashboard/cases")
                  }
                />
                <StatCard
                  title="Accepted"
                  value={stats.accepted}
                  icon={<CheckCircle2 size={20} />}
                  description="Accepted cases"
                  onClick={() =>
                    handleNavigation("/hospital-dashboard/cases")
                  }
                />
                <StatCard
                  title="Treatment"
                  value={stats.treatment}
                  icon={<Stethoscope size={20} />}
                  description="Under treatment"
                  onClick={() =>
                    handleNavigation("/hospital-dashboard/cases")
                  }
                />
                <StatCard
                  title="Resolved"
                  value={stats.resolved}
                  icon={<Activity size={20} />}
                  description="Completed cases"
                  onClick={() =>
                    handleNavigation("/hospital-dashboard/cases")
                  }
                />
              </div>

              {/* Operations overview */}
              <div className="mt-6 grid gap-4 lg:grid-cols-3">
                <motion.div
                  whileHover={{ y: -2 }}
                  className="rounded-2xl border border-red-500/10 bg-[#0d1320] p-5"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm text-slate-400">
                        Critical Cases
                      </p>
                      <p className="mt-2 text-3xl font-bold text-red-400">
                        {stats.critical}
                      </p>
                      <p className="mt-1 text-xs text-slate-600">
                        Immediate attention required
                      </p>
                    </div>
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-500/10">
                      <Siren size={21} className="text-red-400" />
                    </div>
                  </div>

                  {stats.high > 0 && (
                    <div className="mt-4 border-t border-white/5 pt-3 text-xs text-slate-500">
                      + {stats.high} high-severity{" "}
                      {stats.high === 1 ? "case" : "cases"}
                    </div>
                  )}
                </motion.div>

                <motion.div
                  whileHover={{ y: -2 }}
                  className="rounded-2xl border border-white/10 bg-[#0d1320] p-5"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm text-slate-400">
                        Resolution Progress
                      </p>
                      <p className="mt-2 text-3xl font-bold text-white">
                        {statusPercentage}%
                      </p>
                      <p className="mt-1 text-xs text-slate-600">
                        Cases resolved
                      </p>
                    </div>
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-500/10">
                      <TrendingUp size={21} className="text-green-400" />
                    </div>
                  </div>

                  <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/5">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${statusPercentage}%` }}
                      transition={{ duration: 0.8 }}
                      className="h-full rounded-full bg-green-500"
                    />
                  </div>
                </motion.div>

                <motion.div
                  whileHover={{ y: -2 }}
                  className="rounded-2xl border border-white/10 bg-[#0d1320] p-5"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm text-slate-400">
                        Emergency Response
                      </p>
                      <p
                        className={`mt-2 text-2xl font-bold ${
                          emergencyAvailable
                            ? "text-green-400"
                            : "text-red-400"
                        }`}
                      >
                        {emergencyAvailable ? "Available" : "Unavailable"}
                      </p>
                      <p className="mt-1 text-xs text-slate-600">
                        Current hospital availability
                      </p>
                    </div>
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                        emergencyAvailable
                          ? "bg-green-500/10"
                          : "bg-red-500/10"
                      }`}
                    >
                      <Hospital
                        size={21}
                        className={
                          emergencyAvailable
                            ? "text-green-400"
                            : "text-red-400"
                        }
                      />
                    </div>
                  </div>
                </motion.div>
              </div>

              {/* Priority cases */}
              {urgentCases.length > 0 && (
                <section className="mt-6 rounded-2xl border border-white/10 bg-[#0d1320]">
                  <div className="flex flex-col justify-between gap-3 border-b border-white/10 p-5 sm:flex-row sm:items-center">
                    <div>
                      <div className="flex items-center gap-2">
                        <Siren size={18} className="text-red-400" />
                        <h3 className="text-lg font-semibold">
                          Priority Cases
                        </h3>
                      </div>
                      <p className="mt-1 text-sm text-slate-500">
                        High and critical cases requiring attention.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        handleNavigation("/hospital-dashboard/cases")
                      }
                      className="flex items-center gap-1 text-sm font-medium text-red-400 transition hover:text-red-300"
                    >
                      Manage <ChevronRight size={16} />
                    </button>
                  </div>

                  <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
                    {urgentCases.map((item) => (
                      <button
                        type="button"
                        key={item._id}
                        onClick={() =>
                          navigate(
                            `/hospital-dashboard/cases/${item._id}`
                          )
                        }
                        className="group rounded-xl border border-white/5 bg-white/[0.02] p-4 text-left transition hover:border-red-500/20 hover:bg-red-500/[0.03]"
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className={`rounded-full border px-2 py-1 text-[10px] font-semibold ${getSeverityClass(
                              item.severity
                            )}`}
                          >
                            {item.severity}
                          </span>
                          <ArrowUpRight
                            size={15}
                            className="text-slate-600 transition group-hover:text-red-400"
                          />
                        </div>

                        <h4 className="mt-3 truncate text-sm font-semibold text-white">
                          {item.patient?.name || "Unknown Patient"}
                        </h4>
                        <p className="mt-1 truncate text-xs text-slate-500">
                          {item.emergencyType || "Emergency"}
                        </p>
                        <div className="mt-3 flex items-center gap-1 text-[11px] text-slate-600">
                          <CalendarDays size={12} />
                          {formatDate(item.createdAt)}
                        </div>
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {/* Recent cases */}
              <section className="mt-6 rounded-2xl border border-white/10 bg-[#0d1320]">
                <div className="flex flex-col justify-between gap-3 border-b border-white/10 p-5 sm:flex-row sm:items-center">
                  <div>
                    <h3 className="text-lg font-semibold">Recent Cases</h3>
                    <p className="mt-1 text-sm text-slate-500">
                      Latest emergency cases assigned to your hospital.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handleNavigation("/hospital-dashboard/cases")
                    }
                    className="flex items-center gap-1 text-sm font-medium text-red-400 transition hover:text-red-300"
                  >
                    View All <ChevronRight size={16} />
                  </button>
                </div>

                {recentCases.length === 0 ? (
                  <EmptyCases />
                ) : (
                  <div className="divide-y divide-white/5">
                    {recentCases.map((item) => (
                      <div
                        key={item._id}
                        className="flex flex-col gap-4 p-5 transition hover:bg-white/[0.02] md:flex-row md:items-center md:justify-between"
                      >
                        <div className="flex min-w-0 items-center gap-4">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-500/10">
                            <Hospital size={19} className="text-red-400" />
                          </div>

                          <div className="min-w-0">
                            <h4 className="truncate text-sm font-semibold text-white">
                              {item.patient?.name || "Unknown Patient"}
                            </h4>
                            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                              <span>{item.emergencyType || "Emergency"}</span>
                              <span>•</span>
                              <span>{formatDate(item.createdAt)}</span>
                            </div>

                            {item.location?.address && (
                              <div className="mt-1 flex items-center gap-1 text-xs text-slate-600">
                                <MapPin size={12} />
                                <span className="max-w-[300px] truncate">
                                  {item.location.address}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-full border px-2.5 py-1 text-xs font-medium ${getSeverityClass(
                              item.severity
                            )}`}
                          >
                            {item.severity || "Medium"}
                          </span>
                          <span
                            className={`rounded-full border px-2.5 py-1 text-xs font-medium ${getStatusClass(
                              item.status
                            )}`}
                          >
                            {item.status || "Pending"}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              navigate(
                                `/hospital-dashboard/cases/${item._id}`
                              )
                            }
                            className="ml-1 flex items-center gap-1 rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-white/5 hover:text-white"
                          >
                            View <ChevronRight size={13} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Hospital information and quick actions */}
              <div className="mt-6 grid gap-4 lg:grid-cols-2">
                <section className="rounded-2xl border border-white/10 bg-[#0d1320] p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs uppercase tracking-wider text-slate-600">
                        Hospital
                      </p>
                      <h3 className="mt-1 text-lg font-semibold">
                        {hospitalName}
                      </h3>
                    </div>
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-500/10">
                      <Hospital size={20} className="text-red-400" />
                    </div>
                  </div>

                  <div className="mt-5 space-y-3">
                    <InfoRow
                      label="City"
                      value={hospitalProfile?.city || "Not provided"}
                    />
                    <InfoRow
                      label="State"
                      value={hospitalProfile?.state || "Not provided"}
                    />
                    <InfoRow
                      label="Emergency"
                      value={
                        emergencyAvailable ? "Available" : "Unavailable"
                      }
                      valueClass={
                        emergencyAvailable
                          ? "text-green-400"
                          : "text-red-400"
                      }
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      handleNavigation("/hospital-dashboard/profile")
                    }
                    className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
                  >
                    <UserRound size={16} />
                    Manage Profile
                  </button>
                </section>

                <section className="rounded-2xl border border-white/10 bg-[#0d1320] p-5">
                  <p className="text-xs uppercase tracking-wider text-slate-600">
                    Operations
                  </p>
                  <h3 className="mt-1 text-lg font-semibold">
                    Quick Actions
                  </h3>

                  <div className="mt-5 grid gap-3 sm:grid-cols-2">
                    <QuickAction
                      icon={<FileText size={19} />}
                      title="Manage Cases"
                      description="View all emergency cases"
                      onClick={() =>
                        handleNavigation("/hospital-dashboard/cases")
                      }
                    />
                    <QuickAction
                      icon={<Stethoscope size={19} />}
                      title="Treatment"
                      description="Manage patient treatment"
                      onClick={() =>
                        handleNavigation("/hospital-dashboard/cases")
                      }
                    />
                    <QuickAction
                      icon={<UserRound size={19} />}
                      title="Profile"
                      description="Update hospital details"
                      onClick={() =>
                        handleNavigation("/hospital-dashboard/profile")
                      }
                    />
                    <QuickAction
                      icon={<RefreshCw size={19} />}
                      title="Refresh"
                      description="Fetch latest information"
                      onClick={() => fetchDashboardData(true)}
                    />
                  </div>
                </section>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
};

const SidebarButton = ({ active, icon, label, badge, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
      active
        ? "bg-red-500/10 text-red-400"
        : "text-slate-400 hover:bg-white/5 hover:text-white"
    }`}
  >
    {icon}
    <span>{label}</span>
    {badge ? (
      <span className="ml-auto rounded-full bg-red-500 px-2 py-0.5 text-[10px] font-bold text-white">
        {badge}
      </span>
    ) : null}
  </button>
);

const StatCard = ({ title, value, icon, description, onClick }) => (
  <motion.button
    type="button"
    whileHover={{ y: -3 }}
    whileTap={{ scale: 0.98 }}
    onClick={onClick}
    className="group rounded-2xl border border-white/10 bg-[#0d1320] p-5 text-left transition hover:border-red-500/20 hover:bg-[#111827]"
  >
    <div className="flex items-start justify-between">
      <div>
        <p className="text-sm text-slate-400">{title}</p>
        <p className="mt-2 text-3xl font-bold text-white">{value}</p>
        <p className="mt-1 text-xs text-slate-600">{description}</p>
      </div>
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-500/10 text-red-400 transition group-hover:bg-red-500/15">
        {icon}
      </div>
    </div>
    <div className="mt-4 flex items-center gap-1 text-[11px] text-slate-600 transition group-hover:text-red-400">
      Open cases <ChevronRight size={12} />
    </div>
  </motion.button>
);

const QuickAction = ({ icon, title, description, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="group flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.02] p-4 text-left transition hover:border-red-500/20 hover:bg-red-500/[0.03]"
  >
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-500/10 text-red-400">
      {icon}
    </div>
    <div className="min-w-0">
      <h4 className="text-sm font-semibold text-white">{title}</h4>
      <p className="mt-1 truncate text-xs text-slate-500">{description}</p>
    </div>
    <ChevronRight
      size={15}
      className="ml-auto shrink-0 text-slate-700 transition group-hover:text-red-400"
    />
  </button>
);

const InfoRow = ({
  label,
  value,
  valueClass = "text-slate-300",
}) => (
  <div className="flex items-center justify-between gap-4 border-b border-white/5 pb-3 last:border-0 last:pb-0">
    <span className="text-xs text-slate-500">{label}</span>
    <span className={`truncate text-xs font-medium ${valueClass}`}>
      {value}
    </span>
  </div>
);

const LoadingState = () => (
  <div className="flex min-h-[450px] items-center justify-center">
    <div className="flex flex-col items-center gap-4">
      <div className="relative">
        <div className="h-12 w-12 animate-spin rounded-full border-2 border-white/10 border-t-red-500" />
        <Hospital
          size={18}
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-red-400"
        />
      </div>
      <div className="text-center">
        <p className="text-sm font-medium text-slate-300">
          Loading hospital data
        </p>
        <p className="mt-1 text-xs text-slate-600">Please wait...</p>
      </div>
    </div>
  </div>
);

const EmptyCases = () => (
  <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
    <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/5">
      <FileText size={24} className="text-slate-500" />
    </div>
    <h4 className="font-semibold text-white">No cases yet</h4>
    <p className="mt-2 max-w-sm text-sm text-slate-500">
      Emergency cases assigned to this hospital will appear here automatically.
    </p>
  </div>
);

export default HospitalDashboard;
