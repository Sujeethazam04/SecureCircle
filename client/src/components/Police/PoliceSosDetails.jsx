
import {
  X,
  Siren,
  User,
  Mail,
  Phone,
  MapPin,
  Navigation,
  Clock,
  CheckCircle,
  AlertTriangle,
  Shield,
  Loader2,
} from "lucide-react";

const PoliceSosDetails = ({
  alert,
  onClose,
  onStatusUpdate,
  updating,
}) => {
  if (!alert) return null;

  const latitude = alert.location?.latitude;
  const longitude = alert.location?.longitude;

  const hasLocation =
    latitude !== undefined &&
    latitude !== null &&
    longitude !== undefined &&
    longitude !== null;

  const formatDate = (date) => {
    if (!date) return "Not available";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Not available";
    }

    return parsedDate.toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  const openGoogleMaps = () => {
    if (!hasLocation) return;

    const url = `https://www.google.com/maps?q=${latitude},${longitude}`;

    window.open(url, "_blank", "noopener,noreferrer");
  };

  const statusClasses = {
    pending:
      "border-yellow-500/20 bg-yellow-500/10 text-yellow-400",
    accepted:
      "border-orange-500/20 bg-orange-500/10 text-orange-400",
    resolved:
      "border-green-500/20 bg-green-500/10 text-green-400",
    rejected:
      "border-red-500/20 bg-red-500/10 text-red-400",
  };

  const currentStatus = alert.status || "pending";

  const handleUpdate = (newStatus) => {
    if (updating || newStatus === currentStatus) return;

    onStatusUpdate(alert._id, newStatus);
  };

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center overflow-y-auto bg-black/85 p-3 backdrop-blur-md sm:p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="sos-details-title"
        className="my-auto w-full max-w-3xl overflow-hidden rounded-2xl border border-white/10 bg-[#0b0c0f] text-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        {/* HEADER */}

        <div className="flex items-start justify-between gap-4 border-b border-white/10 bg-red-500/[0.05] p-5 sm:p-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-red-500/20 bg-red-500/10">
              <Siren size={24} className="text-red-500" />
            </div>

            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-red-400">
                SecureCircle Emergency
              </p>

              <h2
                id="sos-details-title"
                className="mt-1 text-lg font-bold sm:text-xl"
              >
                SOS Alert Details
              </h2>

              <p className="mt-1 break-all text-[10px] text-gray-500">
                Alert ID: {alert._id}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close SOS details"
            className="rounded-lg border border-white/10 bg-white/5 p-2 text-gray-400 transition hover:bg-white/10 hover:text-white"
          >
            <X size={19} />
          </button>
        </div>

        {/* BODY */}

        <div className="max-h-[70vh] space-y-5 overflow-y-auto p-5 sm:p-6">
          {/* STATUS */}

          <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <div>
              <p className="text-xs text-gray-500">
                Current Alert Status
              </p>

              <p className="mt-1 text-sm font-semibold">
                {currentStatus.toUpperCase()}
              </p>
            </div>

            <span
              className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${
                statusClasses[currentStatus] ||
                "border-white/10 bg-white/5 text-gray-400"
              }`}
            >
              {currentStatus.toUpperCase()}
            </span>
          </section>

          {/* USER DETAILS */}

          <section className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
            <div className="mb-4 flex items-center gap-2">
              <User size={17} className="text-red-400" />

              <h3 className="text-sm font-semibold">
                User Information
              </h3>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <DetailItem
                label="Full Name"
                value={alert.user?.name || "Unknown User"}
              />

              <DetailItem
                label="Phone"
                value={
                  alert.user?.phone || "Not available"
                }
                icon={Phone}
              />

              <DetailItem
                label="Email"
                value={
                  alert.user?.email || "Not available"
                }
                icon={Mail}
              />

              <DetailItem
                label="Alert Created"
                value={formatDate(alert.createdAt)}
                icon={Clock}
              />
            </div>
          </section>

          {/* SOS MESSAGE */}

          <section className="rounded-xl border border-red-500/15 bg-red-500/[0.04] p-4">
            <div className="mb-3 flex items-center gap-2">
              <AlertTriangle
                size={17}
                className="text-red-400"
              />

              <h3 className="text-sm font-semibold">
                Emergency Message
              </h3>
            </div>

            <p className="whitespace-pre-wrap text-sm leading-7 text-gray-300">
              {alert.message || "Emergency Police Alert"}
            </p>
          </section>

          {/* LOCATION */}

          <section className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <MapPin size={17} className="text-red-400" />

                <h3 className="text-sm font-semibold">
                  Emergency Location
                </h3>
              </div>

              {hasLocation && (
                <button
                  type="button"
                  onClick={openGoogleMaps}
                  className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs text-gray-300 transition hover:bg-white/10"
                >
                  <Navigation size={14} />
                  Open Maps
                </button>
              )}
            </div>

            {hasLocation ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <DetailItem
                  label="Latitude"
                  value={latitude}
                />

                <DetailItem
                  label="Longitude"
                  value={longitude}
                />
              </div>
            ) : (
              <p className="text-sm text-gray-500">
                Location coordinates are not available.
              </p>
            )}
          </section>

          {/* ASSIGNMENT INFORMATION */}

          <section className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
            <div className="mb-4 flex items-center gap-2">
              <Shield size={17} className="text-blue-400" />

              <h3 className="text-sm font-semibold">
                Assignment Information
              </h3>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <DetailItem
                label="Assigned Officer"
                value={
                  alert.assignedPolice?.name ||
                  "Not available"
                }
              />

              <DetailItem
                label="Assigned At"
                value={formatDate(alert.assignedAt)}
              />
            </div>
          </section>

          {/* RELATED SOS RECORD */}

          {alert.sos && (
            <section className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
              <h3 className="mb-3 text-sm font-semibold">
                Related SOS Record
              </h3>

              <DetailItem
                label="SOS Record ID"
                value={
                  typeof alert.sos === "object"
                    ? alert.sos._id || "Not available"
                    : alert.sos
                }
              />

              {typeof alert.sos === "object" &&
                alert.sos.status && (
                  <div className="mt-3">
                    <DetailItem
                      label="SOS Record Status"
                      value={alert.sos.status}
                    />
                  </div>
                )}
            </section>
          )}
        </div>

        {/* FOOTER ACTIONS */}

        <div className="border-t border-white/10 bg-[#090a0c] p-5 sm:p-6">
          <div className="mb-4">
            <h3 className="text-sm font-semibold">
              Emergency Actions
            </h3>

            <p className="mt-1 text-xs text-gray-500">
              Update the status after taking the appropriate action.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            {currentStatus === "pending" && (
              <>
                <button
                  type="button"
                  onClick={() => handleUpdate("accepted")}
                  disabled={updating}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-3 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {updating ? (
                    <Loader2
                      size={16}
                      className="animate-spin"
                    />
                  ) : (
                    <CheckCircle size={16} />
                  )}

                  Accept SOS
                </button>

                <button
                  type="button"
                  onClick={() => handleUpdate("rejected")}
                  disabled={updating}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-400 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Reject SOS
                </button>
              </>
            )}

            {currentStatus === "accepted" && (
              <>
                <button
                  type="button"
                  onClick={() => handleUpdate("resolved")}
                  disabled={updating}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {updating ? (
                    <Loader2
                      size={16}
                      className="animate-spin"
                    />
                  ) : (
                    <CheckCircle size={16} />
                  )}

                  Mark Resolved
                </button>

                <button
                  type="button"
                  onClick={() => handleUpdate("rejected")}
                  disabled={updating}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-400 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Reject SOS
                </button>
              </>
            )}

            {(currentStatus === "resolved" ||
              currentStatus === "rejected") && (
              <div className="flex w-full items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-gray-400">
                <CheckCircle size={17} />

                This SOS alert is {currentStatus}.
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/10 bg-white/5 px-5 py-3 text-sm text-gray-300 transition hover:bg-white/10"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ==========================================
// REUSABLE DETAIL ITEM
// ==========================================

const DetailItem = ({ label, value, icon: Icon }) => (
  <div className="min-w-0">
    <p className="text-[10px] font-medium uppercase tracking-wider text-gray-500">
      {label}
    </p>

    <div className="mt-1 flex items-start gap-2">
      {Icon && (
        <Icon
          size={14}
          className="mt-0.5 shrink-0 text-gray-500"
        />
      )}

      <p className="break-all text-sm text-gray-300">
        {value ?? "Not available"}
      </p>
    </div>
  </div>
);

export default PoliceSosDetails;
