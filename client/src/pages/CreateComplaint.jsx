
import {
  FileText,
  Upload,
  X,
  MapPin,
  Send,
  Loader2,
  ShieldAlert,
} from "lucide-react";

import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

import { createComplaint } from "../services/complaintService";

const INITIAL_FORM_DATA = {
  title: "",
  description: "",
  category: "Other",
  priority: "Medium",
  address: "",
  latitude: "",
  longitude: "",
};

const MAX_FILES = 5;
const MAX_FILE_SIZE = 10 * 1024 * 1024;

const LOCATION_OPTIONS = {
  enableHighAccuracy: false,
  timeout: 20000,
  maximumAge: 60000,
};

function CreateComplaint() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState(INITIAL_FORM_DATA);
  const [evidence, setEvidence] = useState([]);
  const [loading, setLoading] = useState(false);
  const [gettingLocation, setGettingLocation] = useState(false);

  const locationRequestRef = useRef(false);
  const submitRequestRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  // HANDLE INPUT
  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // GET CURRENT LOCATION
  const handleGetLocation = () => {
    if (locationRequestRef.current || submitRequestRef.current) {
      return;
    }

    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported by your browser.");
      return;
    }

    if (!window.isSecureContext) {
      toast.error("Location requires HTTPS or localhost.");
      return;
    }

    locationRequestRef.current = true;
    setGettingLocation(true);

    let callbackHandled = false;

    const finishLocationRequest = () => {
      locationRequestRef.current = false;

      if (mountedRef.current) {
        setGettingLocation(false);
      }
    };

    const handleLocationSuccess = (position) => {
      if (callbackHandled) {
        return;
      }

      callbackHandled = true;

      if (!mountedRef.current) {
        finishLocationRequest();
        return;
      }

      const { latitude, longitude } = position.coords;

      setFormData((previous) => ({
        ...previous,
        latitude,
        longitude,
      }));

      finishLocationRequest();
      toast.success("Location captured successfully.");
    };

    const handleLocationError = (error) => {
      if (callbackHandled) {
        return;
      }

      callbackHandled = true;

      if (!mountedRef.current) {
        finishLocationRequest();
        return;
      }

      const errorMessages = {
        1: "Location permission denied. Allow location access in browser settings.",
        2: "Location information is unavailable. Check your device location settings.",
        3: "Location request timed out. Please try again.",
      };

      finishLocationRequest();

      toast.error(
        errorMessages[error.code] || "Unable to get your location."
      );
    };

    try {
      navigator.geolocation.getCurrentPosition(
        handleLocationSuccess,
        handleLocationError,
        LOCATION_OPTIONS
      );
    } catch (error) {
      callbackHandled = true;
      finishLocationRequest();

      toast.error("Unable to start location detection.");
    }
  };

  // HANDLE EVIDENCE
  const handleEvidenceChange = (event) => {
    const selectedFiles = Array.from(event.target.files || []);

    if (selectedFiles.length === 0) {
      return;
    }

    const remainingSlots = MAX_FILES - evidence.length;

    if (remainingSlots <= 0) {
      toast.error("You can upload a maximum of 5 files.");
      event.target.value = "";
      return;
    }

    const validFiles = [];

    selectedFiles.forEach((file) => {
      if (file.size > MAX_FILE_SIZE) {
        toast.error(`${file.name} is larger than 10MB.`);
        return;
      }

      if (validFiles.length < remainingSlots) {
        validFiles.push(file);
      }
    });

    if (selectedFiles.length > remainingSlots) {
      toast.error(`You can upload only ${remainingSlots} more file(s).`);
    }

    if (validFiles.length > 0) {
      setEvidence((previous) => [...previous, ...validFiles]);
    }

    event.target.value = "";
  };

  // REMOVE EVIDENCE
  const removeEvidence = (index) => {
    setEvidence((previous) =>
      previous.filter((_, fileIndex) => fileIndex !== index)
    );
  };

  // SUBMIT COMPLAINT
  const handleSubmit = async (event) => {
    event.preventDefault();

    if (submitRequestRef.current) {
      return;
    }

    if (locationRequestRef.current) {
      toast.error("Please wait until location detection finishes.");
      return;
    }

    if (!formData.title.trim()) {
      toast.error("Please enter complaint title.");
      return;
    }

    if (!formData.description.trim()) {
      toast.error("Please enter complaint description.");
      return;
    }

    submitRequestRef.current = true;
    setLoading(true);

    try {
      const data = new FormData();

      data.append("title", formData.title.trim());
      data.append("description", formData.description.trim());
      data.append("category", formData.category);
      data.append("priority", formData.priority);

      if (formData.address.trim()) {
        data.append("address", formData.address.trim());
      }

      if (formData.latitude !== "") {
        data.append("latitude", formData.latitude);
      }

      if (formData.longitude !== "") {
        data.append("longitude", formData.longitude);
      }

      evidence.forEach((file) => {
        data.append("evidence", file);
      });

      const response = await createComplaint(data);

      if (!mountedRef.current) {
        return;
      }

      if (response?.success) {
        toast.success("Complaint submitted successfully!");

        setFormData({ ...INITIAL_FORM_DATA });
        setEvidence([]);

        navigate("/dashboard");
      } else {
        toast.error(
          response?.message || "Failed to submit complaint."
        );
      }
    } catch (error) {
      console.error(
        "CREATE COMPLAINT ERROR:",
        error.response?.data || error.message
      );

      if (mountedRef.current) {
        toast.error(
          error?.response?.data?.message ||
            "Failed to submit complaint."
        );
      }
    } finally {
      submitRequestRef.current = false;

      if (mountedRef.current) {
        setLoading(false);
      }
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-8 text-white md:px-8">
      <div className="mx-auto max-w-4xl">

        {/* HEADER */}
        <div className="mb-8">
          <div className="mb-3 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-red-500/20 bg-red-500/10">
              <ShieldAlert size={22} className="text-red-400" />
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-red-400">
                SecureCircle
              </p>

              <h1 className="text-2xl font-bold md:text-3xl">
                Create Complaint
              </h1>
            </div>
          </div>

          <p className="text-sm leading-6 text-gray-400">
            Submit your complaint securely. You can attach supporting
            evidence and share your current location.
          </p>
        </div>

        {/* FORM */}
        <form
          onSubmit={handleSubmit}
          className="space-y-7 rounded-3xl border border-white/10 bg-[#080808] p-5 shadow-2xl md:p-8"
        >
          {/* TITLE */}
          <div>
            <label
              htmlFor="complaint-title"
              className="mb-2 block text-sm font-semibold"
            >
              Complaint Title
            </label>

            <input
              id="complaint-title"
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="Enter complaint title"
              className="w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm outline-none transition focus:border-red-500/50"
              required
            />
          </div>

          {/* CATEGORY AND PRIORITY */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div>
              <label
                htmlFor="complaint-category"
                className="mb-2 block text-sm font-semibold"
              >
                Category
              </label>

              <select
                id="complaint-category"
                name="category"
                value={formData.category}
                onChange={handleChange}
                className="w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm outline-none focus:border-red-500/50"
              >
                <option value="Harassment">Harassment</option>
                <option value="Stalking">Stalking</option>
                <option value="Domestic Violence">Domestic Violence</option>
                <option value="Kidnapping">Kidnapping</option>
                <option value="Cyber Crime">Cyber Crime</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="complaint-priority"
                className="mb-2 block text-sm font-semibold"
              >
                Priority
              </label>

              <select
                id="complaint-priority"
                name="priority"
                value={formData.priority}
                onChange={handleChange}
                className="w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm outline-none focus:border-red-500/50"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Emergency">Emergency</option>
              </select>
            </div>
          </div>

          {/* DESCRIPTION */}
          <div>
            <label
              htmlFor="complaint-description"
              className="mb-2 block text-sm font-semibold"
            >
              Complaint Description
            </label>

            <textarea
              id="complaint-description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Describe the incident in detail..."
              rows={7}
              className="w-full resize-none rounded-xl border border-white/10 bg-black px-4 py-3 text-sm outline-none transition focus:border-red-500/50"
              required
            />
          </div>

          {/* LOCATION */}
          <div className="rounded-2xl border border-white/10 bg-[#0d0d0d] p-5">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <MapPin size={19} className="text-red-400" />

                  <h3 className="font-semibold">
                    Incident Location
                  </h3>
                </div>

                <p className="mt-1 text-xs text-gray-500">
                  Share your current location if relevant.
                </p>
              </div>

              <button
                type="button"
                onClick={handleGetLocation}
                disabled={gettingLocation || loading}
                className="flex items-center gap-2 rounded-xl bg-red-600 px-3 py-2 text-xs font-semibold transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {gettingLocation ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : (
                  <MapPin size={15} />
                )}

                {gettingLocation ? "Getting..." : "Use My Location"}
              </button>
            </div>

            <label
              htmlFor="incident-address"
              className="mb-2 block text-xs text-gray-400"
            >
              Incident Address / Landmark
            </label>

            <input
              id="incident-address"
              type="text"
              name="address"
              value={formData.address}
              onChange={handleChange}
              placeholder="Enter incident address / landmark"
              className="w-full rounded-xl border border-white/10 bg-black px-4 py-3 text-sm outline-none focus:border-red-500/50"
            />

            {(formData.latitude !== "" ||
              formData.longitude !== "") && (
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-white/10 bg-black p-3">
                  <p className="text-[10px] uppercase text-gray-500">
                    Latitude
                  </p>

                  <p className="mt-1 break-all text-xs text-gray-300">
                    {formData.latitude || "-"}
                  </p>
                </div>

                <div className="rounded-xl border border-white/10 bg-black p-3">
                  <p className="text-[10px] uppercase text-gray-500">
                    Longitude
                  </p>

                  <p className="mt-1 break-all text-xs text-gray-300">
                    {formData.longitude || "-"}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* EVIDENCE */}
          <div className="rounded-2xl border border-white/10 bg-[#0d0d0d] p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <FileText size={19} className="text-red-400" />

                  <h3 className="font-semibold">
                    Supporting Evidence
                  </h3>
                </div>

                <p className="mt-1 text-xs text-gray-500">
                  Upload photos, videos or documents related to your complaint.
                </p>
              </div>

              <span className="text-xs text-gray-500">
                {evidence.length}/{MAX_FILES}
              </span>
            </div>

            <label className="block cursor-pointer rounded-2xl border border-dashed border-white/15 bg-black/50 p-7 text-center transition hover:border-red-500/40">
              <input
                type="file"
                multiple
                onChange={handleEvidenceChange}
                className="hidden"
                accept="image/*,video/*,.pdf,.doc,.docx"
                disabled={evidence.length >= MAX_FILES || loading}
              />

              <Upload
                size={28}
                className="mx-auto mb-3 text-gray-500"
              />

              <p className="text-sm font-medium text-gray-300">
                Click to upload evidence
              </p>

              <p className="mt-1 text-xs text-gray-600">
                Maximum 5 files • 10MB per file
              </p>
            </label>

            {evidence.length > 0 && (
              <div className="mt-4 space-y-2">
                {evidence.map((file, index) => (
                  <div
                    key={`${file.name}-${file.size}-${index}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-black px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm text-gray-300">
                        {file.name}
                      </p>

                      <p className="mt-1 text-xs text-gray-600">
                        {(file.size / (1024 * 1024)).toFixed(2)} MB
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeEvidence(index)}
                      disabled={loading}
                      aria-label={`Remove ${file.name}`}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 disabled:opacity-50"
                    >
                      <X size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* SUBMIT */}
          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => navigate("/dashboard")}
              disabled={loading}
              className="rounded-xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-semibold transition hover:bg-white/10 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={loading || gettingLocation}
              className="flex items-center justify-center gap-2 rounded-xl bg-red-600 px-6 py-3 text-sm font-semibold transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <Loader2 size={17} className="animate-spin" />
              ) : (
                <Send size={17} />
              )}

              {loading ? "Submitting..." : "Submit Complaint"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default CreateComplaint;
