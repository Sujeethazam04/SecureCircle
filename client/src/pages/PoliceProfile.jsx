import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  UserRound,
  ShieldCheck,
  MapPin,
  Phone,
  Building2,
  BadgeCheck,
  Save,
  RefreshCw,
  ArrowLeft,
  Mail,
} from "lucide-react";
import { toast } from "react-hot-toast";

import PoliceNavbar from "../components/Police/PoliceNavbar";

import {
  getMyPoliceProfile,
  createPoliceProfile,
  updatePoliceProfile,
} from "../services/policeService";

const initialForm = {
  stationName: "",
  badgeNumber: "",
  phone: "",
  city: "",
  address: "",
  assignedArea: "",
};

const inputClass =
  "w-full rounded-xl border border-white/10 bg-[#111827] px-4 py-3 text-sm text-white outline-none transition placeholder:text-gray-500 focus:border-red-500";

function PoliceProfile() {
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profileExists, setProfileExists] = useState(false);
  const [email, setEmail] = useState("");

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    setLoading(true);

    try {
      const response = await getMyPoliceProfile();
      const data = response?.data ?? response;
      const profile = data?.profile;

      if (!profile) {
        setProfileExists(false);
        setForm(initialForm);
        return;
      }

      setProfileExists(true);

      setForm({
        stationName: profile.stationName || "",
        badgeNumber: profile.badgeNumber || "",
        phone: profile.phone || profile.user?.phone || "",
        city: profile.city || "",
        address: profile.address || "",
        assignedArea: profile.assignedArea || "",
      });

      setEmail(profile.user?.email || "");
    } catch (error) {
      const status = error?.response?.status;

      if (status === 404) {
        setProfileExists(false);
        setForm(initialForm);
      } else {
        console.error("Police Profile Error:", error);

        toast.error(
          error?.response?.data?.message ||
            "Failed to load police profile"
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.stationName.trim()) {
      toast.error("Please enter your police station name");
      return;
    }

    if (!profileExists && !form.badgeNumber.trim()) {
      toast.error("Please enter your badge number");
      return;
    }

    setSaving(true);

    try {
      const payload = {
        stationName: form.stationName.trim(),
        phone: form.phone.trim(),
        city: form.city.trim(),
        address: form.address.trim(),
        assignedArea: form.assignedArea.trim(),
      };

      let response;

      if (profileExists) {
        response = await updatePoliceProfile(payload);
      } else {
        response = await createPoliceProfile({
          ...payload,
          badgeNumber: form.badgeNumber.trim(),
        });
      }

      const data = response?.data ?? response;

      if (data?.success === false) {
        throw new Error(
          data?.message || "Unable to save profile"
        );
      }

      setProfileExists(true);

      if (data?.profile) {
        setForm((previous) => ({
          ...previous,
          stationName: data.profile.stationName || "",
          badgeNumber:
            data.profile.badgeNumber || previous.badgeNumber,
          phone: data.profile.phone || previous.phone,
          city: data.profile.city || "",
          address: data.profile.address || "",
          assignedArea: data.profile.assignedArea || "",
        }));
      }

      toast.success(
        profileExists
          ? "Profile updated successfully"
          : "Profile created successfully"
      );

      await loadProfile();
    } catch (error) {
      console.error("Save Police Profile Error:", error);

      toast.error(
        error?.response?.data?.message ||
          error.message ||
          "Failed to save police profile"
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#070707] text-white">
        <PoliceNavbar />

        <div className="flex min-h-[60vh] items-center justify-center">
          <RefreshCw
            size={34}
            className="animate-spin text-red-500"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#070707] text-white">
      <PoliceNavbar />

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        {/* PAGE HEADER */}

        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link
              to="/police-dashboard"
              className="mb-4 inline-flex items-center gap-2 text-sm text-gray-400 transition hover:text-white"
            >
              <ArrowLeft size={16} />
              Back to Dashboard
            </Link>

            <h1 className="text-2xl font-bold sm:text-3xl">
              Police Profile
            </h1>

            <p className="mt-2 text-sm text-gray-400">
              Manage your officer and police station details.
            </p>
          </div>

          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-red-500/20 bg-red-500/10">
            <ShieldCheck
              size={30}
              className="text-red-400"
            />
          </div>
        </div>

        {/* PROFILE SUMMARY */}

        <div className="mb-6 rounded-2xl border border-white/10 bg-[#0d0d0d] p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-red-500/10">
              <UserRound
                size={32}
                className="text-red-400"
              />
            </div>

            <div className="min-w-0">
              <h2 className="text-xl font-semibold">
                {form.stationName || "Police Officer"}
              </h2>

              <p className="mt-1 break-all text-sm text-gray-400">
                {email || "Police account"}
              </p>

              <span className="mt-3 inline-flex items-center gap-2 rounded-full border border-green-500/20 bg-green-500/10 px-3 py-1 text-xs text-green-400">
                <ShieldCheck size={14} />
                Police Account
              </span>
            </div>
          </div>
        </div>

        {/* PROFILE FORM */}

        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-white/10 bg-[#0d0d0d] p-5 sm:p-8"
        >
          <div className="mb-7">
            <h2 className="text-lg font-semibold">
              Officer Information
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              {profileExists
                ? "Update your details and save your changes."
                : "Create your police profile to complete your officer details."}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {/* STATION NAME */}

            <FormField
              label="Police Station Name"
              icon={Building2}
            >
              <input
                name="stationName"
                value={form.stationName}
                onChange={handleChange}
                placeholder="Enter police station name"
                className={inputClass}
                required
              />
            </FormField>

            {/* BADGE NUMBER */}

            <FormField
              label="Badge Number"
              icon={BadgeCheck}
            >
              <input
                name="badgeNumber"
                value={form.badgeNumber}
                onChange={handleChange}
                placeholder="Enter badge number"
                className={`${inputClass} ${
                  profileExists
                    ? "cursor-not-allowed opacity-70"
                    : ""
                }`}
                required
                readOnly={profileExists}
              />
            </FormField>

            {/* PHONE */}

            <FormField
              label="Contact Number"
              icon={Phone}
            >
              <input
                name="phone"
                type="tel"
                value={form.phone}
                onChange={handleChange}
                placeholder="Enter contact number"
                className={inputClass}
              />
            </FormField>

            {/* CITY */}

            <FormField
              label="City"
              icon={MapPin}
            >
              <input
                name="city"
                value={form.city}
                onChange={handleChange}
                placeholder="Enter city"
                className={inputClass}
              />
            </FormField>

            {/* ASSIGNED AREA */}

            <FormField
              label="Assigned Area"
              icon={MapPin}
            >
              <input
                name="assignedArea"
                value={form.assignedArea}
                onChange={handleChange}
                placeholder="Enter assigned area"
                className={inputClass}
              />
            </FormField>

            {/* EMAIL */}

            <FormField
              label="Account Email"
              icon={Mail}
            >
              <input
                value={email}
                readOnly
                placeholder="Email not available"
                className={`${inputClass} cursor-not-allowed opacity-70`}
              />
            </FormField>

            {/* ADDRESS */}

            <div className="md:col-span-2">
              <FormField
                label="Police Station Address"
                icon={MapPin}
              >
                <textarea
                  name="address"
                  value={form.address}
                  onChange={handleChange}
                  placeholder="Enter complete station address"
                  rows={3}
                  className={`${inputClass} resize-y`}
                />
              </FormField>
            </div>
          </div>

          {/* FORM ACTIONS */}

          <div className="mt-8 flex flex-col-reverse gap-3 border-t border-white/10 pt-6 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={loadProfile}
              disabled={saving}
              className="flex items-center justify-center gap-2 rounded-xl border border-white/10 px-5 py-3 text-sm text-gray-300 transition hover:bg-white/5 disabled:opacity-50"
            >
              <RefreshCw size={16} />
              Reload
            </button>

            <button
              type="submit"
              disabled={saving}
              className="flex items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? (
                <RefreshCw
                  size={17}
                  className="animate-spin"
                />
              ) : (
                <Save size={17} />
              )}

              {saving
                ? "Saving..."
                : profileExists
                  ? "Update Profile"
                  : "Create Profile"}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}

function FormField({ label, icon: Icon, children }) {
  return (
    <div>
      <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-300">
        <Icon size={16} className="text-red-400" />
        {label}
      </label>

      {children}
    </div>
  );
}

export default PoliceProfile;