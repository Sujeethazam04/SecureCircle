import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import {
  ArrowLeft,
  AlertTriangle,
  MapPin,
  Clock,
  CalendarDays,
  ExternalLink,
  Loader2,
  ShieldAlert,
  CheckCircle2,
  XCircle,
  Shield,
  Hospital,
  Activity,
  Stethoscope,
  Radio,
} from "lucide-react";

import { toast } from "react-hot-toast";

import api from "../api/axios";

function SosDetails() {
  const navigate = useNavigate();
  const { id } = useParams();

  const [sos, setSos] = useState(null);
  const [policeAlert, setPoliceAlert] = useState(null);
  const [hospitalCase, setHospitalCase] = useState(null);
  const [loading, setLoading] = useState(true);

  // =====================================================
  // FETCH SOS DETAILS
  // =====================================================

  useEffect(() => {
    const fetchSosDetails = async () => {
      try {
        setLoading(true);

        const response = await api.get(
          `/sos/${id}`
        );

        if (
          response.data?.success &&
          response.data?.sos
        ) {
          setSos(response.data.sos);

          setPoliceAlert(
            response.data.policeAlert || null
          );

          setHospitalCase(
            response.data.hospitalCase || null
          );
        } else {
          toast.error(
            "SOS details not found"
          );
        }
      } catch (error) {
        console.error(
          "FETCH SOS DETAILS ERROR:",
          error
        );

        toast.error(
          error.response?.data?.message ||
            "Failed to load SOS details"
        );
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchSosDetails();
    }
  }, [id]);

  // =====================================================
  // FORMAT DATE
  // =====================================================

  const formatDate = (date) => {
    if (!date) {
      return "Not available";
    }

    try {
      return new Date(date).toLocaleString(
        "en-IN",
        {
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }
      );
    } catch {
      return "Not available";
    }
  };

  // =====================================================
  // SOS STATUS CONFIG
  // =====================================================

  const getStatusConfig = (status) => {
    switch (status) {
      case "active":
        return {
          label: "Active",
          icon: ShieldAlert,
          className:
            "text-red-400 bg-red-500/10 border-red-500/20",
        };

      case "resolved":
        return {
          label: "Resolved",
          icon: CheckCircle2,
          className:
            "text-green-400 bg-green-500/10 border-green-500/20",
        };

      case "cancelled":
        return {
          label: "Cancelled",
          icon: XCircle,
          className:
            "text-slate-400 bg-slate-500/10 border-slate-500/20",
        };

      default:
        return {
          label: status || "Unknown",
          icon: AlertTriangle,
          className:
            "text-yellow-400 bg-yellow-500/10 border-yellow-500/20",
        };
    }
  };

  // =====================================================
  // POLICE STATUS CONFIG
  // =====================================================

  const getPoliceStatusConfig = (status) => {
    switch (status) {
      case "accepted":
        return {
          label: "Accepted",
          className:
            "text-green-400 bg-green-500/10 border-green-500/20",
        };

      case "resolved":
        return {
          label: "Resolved",
          className:
            "text-green-400 bg-green-500/10 border-green-500/20",
        };

      case "rejected":
        return {
          label: "Rejected",
          className:
            "text-red-400 bg-red-500/10 border-red-500/20",
        };

      case "pending":
      default:
        return {
          label: "Pending",
          className:
            "text-yellow-400 bg-yellow-500/10 border-yellow-500/20",
        };
    }
  };

  // =====================================================
  // HOSPITAL STATUS CONFIG
  // =====================================================

  const getHospitalStatusConfig = (status) => {
    switch (status) {
      case "Accepted":
        return {
          label: "Accepted",
          className:
            "text-green-400 bg-green-500/10 border-green-500/20",
        };

      case "Treatment":
        return {
          label: "Treatment",
          className:
            "text-blue-400 bg-blue-500/10 border-blue-500/20",
        };

      case "Resolved":
        return {
          label: "Resolved",
          className:
            "text-green-400 bg-green-500/10 border-green-500/20",
        };

      case "Rejected":
        return {
          label: "Rejected",
          className:
            "text-red-400 bg-red-500/10 border-red-500/20",
        };

      case "Pending":
      default:
        return {
          label: "Pending",
          className:
            "text-yellow-400 bg-yellow-500/10 border-yellow-500/20",
        };
    }
  };

  // =====================================================
  // OPEN GOOGLE MAPS
  // =====================================================

  const openGoogleMaps = () => {
    const latitude =
      sos?.location?.latitude ??
      sos?.latitude;

    const longitude =
      sos?.location?.longitude ??
      sos?.longitude;

    if (
      latitude === undefined ||
      longitude === undefined
    ) {
      toast.error(
        "Location coordinates are not available"
      );

      return;
    }

    const mapsUrl =
      `https://www.google.com/maps?q=${latitude},${longitude}`;

    window.open(
      mapsUrl,
      "_blank",
      "noopener,noreferrer"
    );
  };

  // =====================================================
  // LOADING
  // =====================================================

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center">
        <div className="text-center">
          <Loader2
            size={32}
            className="animate-spin text-red-500 mx-auto mb-4"
          />

          <p className="text-slate-400">
            Loading SOS details...
          </p>
        </div>
      </div>
    );
  }

  // =====================================================
  // NOT FOUND
  // =====================================================

  if (!sos) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center px-6">
        <div className="text-center">
          <AlertTriangle
            size={42}
            className="text-red-500 mx-auto mb-4"
          />

          <h2 className="text-xl font-semibold">
            SOS not found
          </h2>

          <p className="text-slate-500 mt-2">
            The requested SOS record could not be found.
          </p>

          <button
            type="button"
            onClick={() => navigate("/dashboard")}
            className="mt-6 px-5 py-3 rounded-xl bg-red-500 hover:bg-red-600 transition font-medium"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const statusConfig =
    getStatusConfig(sos.status);

  const StatusIcon =
    statusConfig.icon;

  const policeStatus =
    getPoliceStatusConfig(
      policeAlert?.status
    );

  const hospitalStatus =
    getHospitalStatusConfig(
      hospitalCase?.status
    );

  const latitude =
    sos?.location?.latitude ??
    sos?.latitude;

  const longitude =
    sos?.location?.longitude ??
    sos?.longitude;

  // =====================================================
  // RENDER
  // =====================================================

  return (
    <div className="min-h-screen bg-slate-950 text-white px-4 py-6 md:px-8">
      <div className="max-w-6xl mx-auto">

        {/* =================================================
            TOP BAR
        ================================================= */}

        <div className="flex items-center justify-between mb-8">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 text-slate-400 hover:text-white transition"
          >
            <ArrowLeft size={19} />

            <span>
              Back
            </span>
          </button>

          <div className="flex items-center gap-2 text-sm text-slate-500">
            <ShieldAlert size={17} />

            SOS Details
          </div>
        </div>

        {/* =================================================
            HEADER
        ================================================= */}

        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 md:p-8 mb-6">

          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5">

            <div className="flex items-center gap-4">

              <div className="w-14 h-14 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center">

                <AlertTriangle
                  size={28}
                  className="text-red-500"
                />

              </div>

              <div>

                <p className="text-sm text-slate-500">
                  Emergency Alert
                </p>

                <h1 className="text-2xl md:text-3xl font-bold mt-1">
                  SOS Incident
                </h1>

              </div>

            </div>

            <div
              className={`inline-flex items-center gap-2 self-start md:self-auto px-4 py-2 rounded-xl border ${statusConfig.className}`}
            >

              <StatusIcon size={17} />

              <span className="text-sm font-medium">
                {statusConfig.label}
              </span>

            </div>

          </div>
        </div>

        {/* =================================================
            QUICK STATUS
        ================================================= */}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">

          {/* SOS */}

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">

            <div className="flex items-center gap-3">

              <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center">

                <ShieldAlert
                  size={19}
                  className="text-red-400"
                />

              </div>

              <div>

                <p className="text-xs text-slate-500">
                  SOS
                </p>

                <p className="text-sm font-semibold mt-1">
                  {statusConfig.label}
                </p>

              </div>

            </div>

          </div>

          {/* POLICE */}

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">

            <div className="flex items-center gap-3">

              <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center">

                <Shield
                  size={19}
                  className="text-slate-300"
                />

              </div>

              <div>

                <p className="text-xs text-slate-500">
                  Police Response
                </p>

                <p className="text-sm font-semibold mt-1">
                  {policeAlert
                    ? policeStatus.label
                    : "Not assigned"}
                </p>

              </div>

            </div>

          </div>

          {/* HOSPITAL */}

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">

            <div className="flex items-center gap-3">

              <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center">

                <Hospital
                  size={19}
                  className="text-slate-300"
                />

              </div>

              <div>

                <p className="text-xs text-slate-500">
                  Hospital Response
                </p>

                <p className="text-sm font-semibold mt-1">
                  {hospitalCase
                    ? hospitalStatus.label
                    : "Not assigned"}
                </p>

              </div>

            </div>

          </div>

        </div>

        {/* =================================================
            DATE DETAILS
        ================================================= */}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">

          {/* ACTIVATED */}

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">

            <div className="flex items-center gap-3">

              <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center">

                <CalendarDays
                  size={19}
                  className="text-red-400"
                />

              </div>

              <div>

                <p className="text-xs text-slate-500">
                  Activated
                </p>

                <p className="text-sm font-medium text-white mt-1">
                  {formatDate(
                    sos.activatedAt ||
                      sos.createdAt
                  )}
                </p>

              </div>

            </div>

          </div>

          {/* CLOSED */}

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">

            <div className="flex items-center gap-3">

              <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center">

                <Clock
                  size={19}
                  className="text-slate-400"
                />

              </div>

              <div>

                <p className="text-xs text-slate-500">
                  Closed
                </p>

                <p className="text-sm font-medium text-white mt-1">
                  {formatDate(
                    sos.closedAt
                  )}
                </p>

              </div>

            </div>

          </div>

        </div>

        {/* =================================================
            LOCATION
        ================================================= */}

        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 mb-6">

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-5">

            <div className="flex items-center gap-3">

              <div className="w-11 h-11 rounded-xl bg-red-500/10 flex items-center justify-center">

                <MapPin
                  size={21}
                  className="text-red-400"
                />

              </div>

              <div>

                <h2 className="font-semibold">
                  Emergency Location
                </h2>

                <p className="text-xs text-slate-500 mt-1">
                  Location captured when SOS was activated
                </p>

              </div>

            </div>

            {latitude !== undefined &&
              longitude !== undefined && (
                <button
                  type="button"
                  onClick={openGoogleMaps}
                  className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-red-500 hover:bg-red-600 transition text-sm font-medium"
                >
                  <ExternalLink size={16} />

                  Open Map
                </button>
              )}

          </div>

          {latitude !== undefined &&
          longitude !== undefined ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">

                <p className="text-xs text-slate-500">
                  Latitude
                </p>

                <p className="text-sm font-mono text-white mt-2">
                  {latitude}
                </p>

              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">

                <p className="text-xs text-slate-500">
                  Longitude
                </p>

                <p className="text-sm font-mono text-white mt-2">
                  {longitude}
                </p>

              </div>

            </div>
          ) : (
            <div className="p-5 rounded-xl bg-slate-950 border border-slate-800">

              <p className="text-sm text-slate-500">
                Location information is not available.
              </p>

            </div>
          )}

        </div>

        {/* =================================================
            POLICE RESPONSE
        ================================================= */}

        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 mb-6">

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">

            <div className="flex items-center gap-3">

              <div className="w-11 h-11 rounded-xl bg-slate-800 flex items-center justify-center">

                <Shield
                  size={21}
                  className="text-slate-300"
                />

              </div>

              <div>

                <h2 className="font-semibold">
                  Police Response
                </h2>

                <p className="text-xs text-slate-500 mt-1">
                  Emergency alert sent to police
                </p>

              </div>

            </div>

            {policeAlert && (
              <span
                className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-medium ${policeStatus.className}`}
              >
                <Radio size={14} />

                {policeStatus.label}
              </span>
            )}

          </div>

          {policeAlert ? (
            <div className="space-y-4">

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">

                  <p className="text-xs text-slate-500">
                    Alert Status
                  </p>

                  <p className="text-sm text-white mt-2 capitalize">
                    {policeAlert.status}
                  </p>

                </div>

                <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">

                  <p className="text-xs text-slate-500">
                    Alert Created
                  </p>

                  <p className="text-sm text-white mt-2">
                    {formatDate(
                      policeAlert.createdAt
                    )}
                  </p>

                </div>

              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">

                <p className="text-xs text-slate-500">
                  Police Message
                </p>

                <p className="text-sm text-slate-300 mt-2">
                  {policeAlert.message ||
                    "Emergency police alert generated."}
                </p>

              </div>

            </div>
          ) : (
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-5">

              <p className="text-sm text-slate-500">
                No police alert information is available for this SOS.
              </p>

            </div>
          )}

        </div>

        {/* =================================================
            HOSPITAL RESPONSE
        ================================================= */}

        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 mb-6">

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">

            <div className="flex items-center gap-3">

              <div className="w-11 h-11 rounded-xl bg-slate-800 flex items-center justify-center">

                <Hospital
                  size={21}
                  className="text-slate-300"
                />

              </div>

              <div>

                <h2 className="font-semibold">
                  Hospital Response
                </h2>

                <p className="text-xs text-slate-500 mt-1">
                  Emergency medical assistance
                </p>

              </div>

            </div>

            {hospitalCase && (
              <span
                className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-medium ${hospitalStatus.className}`}
              >
                <Activity size={14} />

                {hospitalStatus.label}
              </span>
            )}

          </div>

          {hospitalCase ? (
            <div className="space-y-4">

              {/* HOSPITAL */}

              <div className="bg-slate-950 border border-slate-800 rounded-xl p-5">

                <div className="flex items-center gap-3 mb-4">

                  <Hospital
                    size={19}
                    className="text-red-400"
                  />

                  <div>

                    <p className="text-xs text-slate-500">
                      Assigned Hospital
                    </p>

                    <p className="text-sm font-semibold text-white mt-1">
                      {hospitalCase.hospital?.name ||
                        "Hospital assigned"}
                    </p>

                  </div>

                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                  <div>

                    <p className="text-xs text-slate-500">
                      Email
                    </p>

                    <p className="text-sm text-slate-300 mt-1 break-all">
                      {hospitalCase.hospital?.email ||
                        "Not available"}
                    </p>

                  </div>

                  <div>

                    <p className="text-xs text-slate-500">
                      Phone
                    </p>

                    <p className="text-sm text-slate-300 mt-1">
                      {hospitalCase.hospital?.phone ||
                        "Not available"}
                    </p>

                  </div>

                </div>

              </div>

              {/* CASE DETAILS */}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

                <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">

                  <p className="text-xs text-slate-500">
                    Emergency Type
                  </p>

                  <p className="text-sm text-white mt-2">
                    {hospitalCase.emergencyType ||
                      "Medical Emergency"}
                  </p>

                </div>

                <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">

                  <p className="text-xs text-slate-500">
                    Severity
                  </p>

                  <p className="text-sm text-red-400 mt-2 font-medium">
                    {hospitalCase.severity ||
                      "Not available"}
                  </p>

                </div>

                <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">

                  <p className="text-xs text-slate-500">
                    Case Created
                  </p>

                  <p className="text-sm text-white mt-2">
                    {formatDate(
                      hospitalCase.createdAt
                    )}
                  </p>

                </div>

              </div>

              {/* DESCRIPTION */}

              <div className="bg-slate-950 border border-slate-800 rounded-xl p-5">

                <div className="flex items-center gap-2 mb-3">

                  <Stethoscope
                    size={17}
                    className="text-slate-400"
                  />

                  <p className="text-xs text-slate-500">
                    Medical Description
                  </p>

                </div>

                <p className="text-sm text-slate-300 leading-relaxed">
                  {hospitalCase.description ||
                    "No medical description available."}
                </p>

              </div>

            </div>
          ) : (
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-5">

              <p className="text-sm text-slate-500">
                No hospital case has been assigned to this SOS.
              </p>

            </div>
          )}

        </div>

        {/* =================================================
            INCIDENT TIMELINE
        ================================================= */}

        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 mb-6">

          <div className="flex items-center gap-3 mb-6">

            <div className="w-11 h-11 rounded-xl bg-red-500/10 flex items-center justify-center">

              <Clock
                size={21}
                className="text-red-400"
              />

            </div>

            <div>

              <h2 className="font-semibold">
                Incident Timeline
              </h2>

              <p className="text-xs text-slate-500 mt-1">
                Track the emergency response
              </p>

            </div>

          </div>

          <div className="space-y-6">

            {/* SOS CREATED */}

            <div className="flex gap-4">

              <div className="relative flex flex-col items-center">

                <div className="w-9 h-9 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center">

                  <AlertTriangle
                    size={16}
                    className="text-red-400"
                  />

                </div>

                <div className="w-px h-full bg-slate-800 mt-2" />

              </div>

              <div className="pb-2">

                <p className="text-sm font-semibold">
                  SOS Activated
                </p>

                <p className="text-xs text-slate-500 mt-1">
                  {formatDate(
                    sos.activatedAt ||
                      sos.createdAt
                  )}
                </p>

              </div>

            </div>

            {/* POLICE */}

            <div className="flex gap-4">

              <div className="relative flex flex-col items-center">

                <div className="w-9 h-9 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center">

                  <Shield
                    size={16}
                    className="text-slate-300"
                  />

                </div>

                <div className="w-px h-full bg-slate-800 mt-2" />

              </div>

              <div className="pb-2">

                <p className="text-sm font-semibold">
                  Police Alert Created
                </p>

                <p className="text-xs text-slate-500 mt-1">
                  {policeAlert
                    ? formatDate(
                        policeAlert.createdAt
                      )
                    : "No police alert"}
                </p>

              </div>

            </div>

            {/* HOSPITAL */}

            <div className="flex gap-4">

              <div className="relative flex flex-col items-center">

                <div className="w-9 h-9 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center">

                  <Hospital
                    size={16}
                    className="text-slate-300"
                  />

                </div>

                <div className="w-px h-full bg-slate-800 mt-2" />

              </div>

              <div className="pb-2">

                <p className="text-sm font-semibold">
                  Hospital Case Created
                </p>

                <p className="text-xs text-slate-500 mt-1">
                  {hospitalCase
                    ? formatDate(
                        hospitalCase.createdAt
                      )
                    : "No hospital case"}
                </p>

              </div>

            </div>

            {/* CLOSED */}

            {sos.closedAt && (
              <div className="flex gap-4">

                <div className="flex items-start justify-center">

                  <div className="w-9 h-9 rounded-full bg-green-500/10 border border-green-500/20 flex items-center justify-center">

                    <CheckCircle2
                      size={16}
                      className="text-green-400"
                    />

                  </div>

                </div>

                <div>

                  <p className="text-sm font-semibold">
                    SOS Closed
                  </p>

                  <p className="text-xs text-slate-500 mt-1">
                    {formatDate(
                      sos.closedAt
                    )}
                  </p>

                </div>

              </div>
            )}

          </div>

        </div>

        {/* =================================================
            EMERGENCY MESSAGE
        ================================================= */}

        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 mb-6">

          <div className="flex items-center gap-3 mb-4">

            <div className="w-10 h-10 rounded-xl bg-yellow-500/10 flex items-center justify-center">

              <AlertTriangle
                size={19}
                className="text-yellow-400"
              />

            </div>

            <div>

              <h2 className="font-semibold">
                Emergency Message
              </h2>

              <p className="text-xs text-slate-500 mt-1">
                Information associated with this SOS
              </p>

            </div>

          </div>

          <div className="bg-slate-950 border border-slate-800 rounded-xl p-5">

            <p className="text-sm text-slate-300 leading-relaxed">
              {sos.message ||
                "No emergency message was provided."}
            </p>

          </div>

        </div>

        {/* =================================================
            SOS ID
        ================================================= */}

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 mb-8">

          <p className="text-xs text-slate-500">
            SOS Reference ID
          </p>

          <p className="text-xs md:text-sm font-mono text-slate-300 mt-2 break-all">
            {sos._id}
          </p>

        </div>

        {/* =================================================
            BACK BUTTON
        ================================================= */}

        <div className="flex justify-center pb-6">

          <button
            type="button"
            onClick={() => navigate("/dashboard")}
            className="px-6 py-3 rounded-xl bg-slate-900 border border-slate-800 hover:border-red-500/40 hover:bg-slate-800 transition text-sm font-medium"
          >
            Back to Dashboard
          </button>

        </div>

      </div>
    </div>
  );
}

export default SosDetails;