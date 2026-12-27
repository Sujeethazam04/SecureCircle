
import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Hospital,
  Mail,
  Phone,
  MapPin,
  Building2,
  Hash,
  Save,
  ArrowLeft,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  LocateFixed,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import api from "../../api/axios";

const INITIAL_FORM_DATA = {
  hospitalName: "",
  registrationNumber: "",
  phone: "",
  email: "",
  address: "",
  city: "",
  state: "",
  pincode: "",
  latitude: "",
  longitude: "",
  emergencyAvailable: true,
};

const getProfileFormData = (profile = {}) => ({
  hospitalName: profile.hospitalName || "",
  registrationNumber: profile.registrationNumber || "",
  phone: profile.phone || "",
  email: profile.email || "",
  address: profile.address || "",
  city: profile.city || "",
  state: profile.state || "",
  pincode: profile.pincode || "",
  latitude: profile.latitude ?? "",
  longitude: profile.longitude ?? "",
  emergencyAvailable: profile.emergencyAvailable ?? true,
});

const HospitalProfile = () => {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [gettingLocation, setGettingLocation] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [profileExists, setProfileExists] = useState(false);

  const [formData, setFormData] = useState(INITIAL_FORM_DATA);

  // FETCH HOSPITAL PROFILE
  const fetchProfile = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      setMessage("");

      const response = await api.get("/hospital/profile");
      const profile = response.data?.profile;

      if (profile) {
        setProfileExists(true);
        setFormData(getProfileFormData(profile));
      } else {
        setProfileExists(false);
        setFormData(INITIAL_FORM_DATA);
      }
    } catch (err) {
      console.error("Fetch hospital profile error:", err);

      if (err.response?.status === 404) {
        setProfileExists(false);
        setFormData(INITIAL_FORM_DATA);
      } else {
        setError(
          err.response?.data?.message ||
            "Unable to load hospital profile."
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  // LOAD PROFILE
  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  // HANDLE INPUT CHANGE
  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));

    setMessage("");
    setError("");
  };

  // GET CURRENT LOCATION
  const handleGetLocation = () => {
    setMessage("");
    setError("");

    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser.");
      return;
    }

    setGettingLocation(true);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;

        setFormData((previous) => ({
          ...previous,
          latitude,
          longitude,
        }));

        setGettingLocation(false);

        setMessage(
          "Hospital location detected successfully. Save the profile to update the location."
        );
      },
      (locationError) => {
        console.error("Hospital location error:", locationError);

        setGettingLocation(false);

        if (locationError.code === 1) {
          setError(
            "Location permission denied. Please allow location access in your browser."
          );
        } else if (locationError.code === 2) {
          setError("Unable to determine your location.");
        } else if (locationError.code === 3) {
          setError("Location request timed out. Please try again.");
        } else {
          setError("Unable to get your current location.");
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      }
    );
  };

  // CREATE / UPDATE PROFILE
  const handleSubmit = async (event) => {
    event.preventDefault();

    setSaving(true);
    setMessage("");
    setError("");

    const isUpdating = profileExists;

    try {
      const payload = {
        ...formData,
        latitude:
          formData.latitude !== ""
            ? Number(formData.latitude)
            : null,
        longitude:
          formData.longitude !== ""
            ? Number(formData.longitude)
            : null,
      };

      let response;

      if (isUpdating) {
        response = await api.put("/hospital/profile", payload);
      } else {
        response = await api.post("/hospital/profile", payload);
      }

      setProfileExists(true);

      const updatedProfile = response.data?.profile;

      if (updatedProfile) {
        setFormData(getProfileFormData(updatedProfile));
      }

      setMessage(
        isUpdating
          ? "Hospital profile updated successfully."
          : "Hospital profile created successfully."
      );

      navigate("/hospital-dashboard", { replace: true });
    } catch (err) {
      console.error("Save hospital profile error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to save hospital profile."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070b14] px-4 py-6 text-white sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        {/* HEADER */}
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate("/hospital-dashboard")}
              aria-label="Back to hospital dashboard"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              <ArrowLeft size={19} />
            </button>

            <div>
              <p className="text-xs uppercase tracking-wider text-slate-500">
                Hospital Dashboard
              </p>

              <h1 className="text-2xl font-bold">
                Hospital Profile
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={fetchProfile}
            disabled={loading || saving}
            className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-slate-300 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>

        {/* LOADING */}
        {loading ? (
          <div className="flex min-h-[500px] items-center justify-center rounded-3xl border border-white/10 bg-[#0d1320]">
            <div className="flex flex-col items-center gap-4">
              <div className="h-10 w-10 animate-spin rounded-full border-2 border-white/10 border-t-red-500" />

              <p className="text-sm text-slate-500">
                Loading hospital profile...
              </p>
            </div>
          </div>
        ) : (
          <>
            {/* PROFILE HEADER */}
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-6 rounded-3xl border border-white/10 bg-gradient-to-br from-[#151b2b] to-[#0d111d] p-6 sm:p-8"
            >
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-red-500/10">
                  <Hospital size={30} className="text-red-400" />
                </div>

                <div>
                  <h2 className="text-xl font-bold sm:text-2xl">
                    {formData.hospitalName || "Hospital Information"}
                  </h2>

                  <p className="mt-1 text-sm text-slate-400">
                    Manage hospital information, location and emergency availability.
                  </p>
                </div>
              </div>
            </motion.div>

            {/* SUCCESS MESSAGE */}
            {message && (
              <div
                role="status"
                className="mb-5 flex items-center gap-3 rounded-2xl border border-green-500/20 bg-green-500/10 p-4 text-sm text-green-400"
              >
                <CheckCircle2 size={19} />
                <span>{message}</span>
              </div>
            )}

            {/* ERROR MESSAGE */}
            {error && (
              <div
                role="alert"
                className="mb-5 flex items-center gap-3 rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400"
              >
                <AlertCircle size={19} />
                <span>{error}</span>
              </div>
            )}

            {/* PROFILE FORM */}
            <form onSubmit={handleSubmit}>
              <div className="rounded-3xl border border-white/10 bg-[#0d1320] p-5 sm:p-7">
                <div className="mb-6">
                  <h3 className="text-lg font-semibold">
                    Hospital Information
                  </h3>

                  <p className="mt-1 text-sm text-slate-500">
                    Keep your hospital details updated for emergency response.
                  </p>
                </div>

                <div className="grid gap-5 md:grid-cols-2">
                  <FormInput
                    label="Hospital Name"
                    name="hospitalName"
                    value={formData.hospitalName}
                    onChange={handleChange}
                    placeholder="Enter hospital name"
                    icon={<Hospital size={18} />}
                    required
                  />

                  <FormInput
                    label="Registration Number"
                    name="registrationNumber"
                    value={formData.registrationNumber}
                    onChange={handleChange}
                    placeholder="Enter registration number"
                    icon={<Hash size={18} />}
                  />

                  <FormInput
                    label="Phone Number"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="Enter hospital phone"
                    icon={<Phone size={18} />}
                    type="tel"
                  />

                  <FormInput
                    label="Email Address"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="Enter hospital email"
                    icon={<Mail size={18} />}
                    type="email"
                  />

                  {/* ADDRESS */}
                  <div className="md:col-span-2">
                    <label
                      htmlFor="address"
                      className="mb-2 block text-sm font-medium text-slate-300"
                    >
                      Address
                    </label>

                    <div className="relative">
                      <MapPin
                        size={18}
                        className="absolute left-3 top-3.5 text-slate-500"
                      />

                      <textarea
                        id="address"
                        name="address"
                        value={formData.address}
                        onChange={handleChange}
                        placeholder="Enter complete hospital address"
                        rows={3}
                        className="w-full resize-none rounded-xl border border-white/10 bg-[#080d17] py-3 pl-10 pr-4 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-red-500/50 focus:ring-1 focus:ring-red-500/20"
                      />
                    </div>
                  </div>

                  <FormInput
                    label="City"
                    name="city"
                    value={formData.city}
                    onChange={handleChange}
                    placeholder="Enter city"
                    icon={<Building2 size={18} />}
                  />

                  <FormInput
                    label="State"
                    name="state"
                    value={formData.state}
                    onChange={handleChange}
                    placeholder="Enter state"
                    icon={<MapPin size={18} />}
                  />

                  <FormInput
                    label="Pincode"
                    name="pincode"
                    value={formData.pincode}
                    onChange={handleChange}
                    placeholder="Enter pincode"
                    icon={<MapPin size={18} />}
                  />

                  {/* EMERGENCY AVAILABILITY */}
                  <div className="flex items-end">
                    <label
                      htmlFor="emergencyAvailable"
                      className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-[#080d17] p-4"
                    >
                      <div>
                        <p className="text-sm font-semibold text-white">
                          Emergency Availability
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          Allow emergency cases to be assigned to this hospital.
                        </p>
                      </div>

                      <input
                        id="emergencyAvailable"
                        type="checkbox"
                        name="emergencyAvailable"
                        checked={formData.emergencyAvailable}
                        onChange={handleChange}
                        className="sr-only"
                      />

                      <div
                        aria-hidden="true"
                        className={`relative h-6 w-11 rounded-full transition ${
                          formData.emergencyAvailable
                            ? "bg-green-500"
                            : "bg-slate-700"
                        }`}
                      >
                        <div
                          className={`absolute top-1 h-4 w-4 rounded-full bg-white transition ${
                            formData.emergencyAvailable
                              ? "left-6"
                              : "left-1"
                          }`}
                        />
                      </div>
                    </label>
                  </div>

                  {/* LOCATION SECTION */}
                  <div className="md:col-span-2">
                    <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-5">
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <LocateFixed
                              size={19}
                              className="text-red-400"
                            />

                            <h3 className="font-semibold text-white">
                              Hospital Location
                            </h3>
                          </div>

                          <p className="mt-1 text-xs text-slate-500">
                            Your location is used to find the nearest hospital during an emergency.
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={handleGetLocation}
                          disabled={gettingLocation || saving}
                          className="flex items-center justify-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm font-medium text-red-400 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <LocateFixed
                            size={16}
                            className={gettingLocation ? "animate-pulse" : ""}
                          />

                          {gettingLocation
                            ? "Detecting..."
                            : "Use Current Location"}
                        </button>
                      </div>

                      <div className="mt-4 grid gap-4 sm:grid-cols-2">
                        <FormInput
                          label="Latitude"
                          name="latitude"
                          value={formData.latitude}
                          onChange={handleChange}
                          placeholder="e.g. 23.2599"
                        />

                        <FormInput
                          label="Longitude"
                          name="longitude"
                          value={formData.longitude}
                          onChange={handleChange}
                          placeholder="e.g. 77.4126"
                        />
                      </div>

                      {formData.latitude !== "" &&
                        formData.longitude !== "" && (
                          <div className="mt-3 flex items-center gap-2 text-xs text-green-400">
                            <CheckCircle2 size={15} />
                            Hospital coordinates available
                          </div>
                        )}
                    </div>
                  </div>
                </div>

                {/* ACTION BUTTONS */}
                <div className="mt-8 flex flex-col justify-end gap-3 border-t border-white/10 pt-6 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => navigate("/hospital-dashboard")}
                    disabled={saving}
                    className="rounded-xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={saving || gettingLocation}
                    className="flex items-center justify-center gap-2 rounded-xl bg-red-500 px-6 py-3 text-sm font-semibold text-white transition hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {saving ? (
                      <>
                        <RefreshCw size={17} className="animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save size={17} />
                        {profileExists ? "Update Profile" : "Create Profile"}
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
};

// REUSABLE INPUT COMPONENT
const FormInput = ({
  label,
  name,
  value,
  onChange,
  placeholder,
  icon,
  type = "text",
  required = false,
}) => {
  const inputId = `hospital-${name}`;

  return (
    <div>
      <label
        htmlFor={inputId}
        className="mb-2 block text-sm font-medium text-slate-300"
      >
        {label}
      </label>

      <div className="relative">
        {icon && (
          <div className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">
            {icon}
          </div>
        )}

        <input
          id={inputId}
          type={type}
          name={name}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          className="w-full rounded-xl border border-white/10 bg-[#080d17] py-3 pl-10 pr-4 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-red-500/50 focus:ring-1 focus:ring-red-500/20"
        />
      </div>
    </div>
  );
};

export default HospitalProfile;
