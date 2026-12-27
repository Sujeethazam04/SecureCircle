
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
    UserRound,
    Mail,
    Phone,
    ShieldCheck,
    Save,
    ArrowLeft,
    RefreshCw,
    AlertCircle,
    CheckCircle2
} from "lucide-react";

import AdminNavbar from "../components/AdminNavbar";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

function AdminProfile() {
    const navigate = useNavigate();
    const { updateUser } = useAuth();

    const [profile, setProfile] = useState({
        name: "",
        email: "",
        phone: "",
        profileImage: ""
    });

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    // =================================================
    // LOAD ADMIN PROFILE
    // =================================================

    useEffect(() => {
        let mounted = true;

        const loadProfile = async () => {
            try {
                setLoading(true);
                setError("");

                const response = await api.get("/admin/profile");

                const data =
                    response.data?.admin ||
                    response.data?.profile ||
                    response.data?.user ||
                    response.data;

                if (!mounted) return;

                setProfile({
                    name: data?.name || "",
                    email: data?.email || "",
                    phone: data?.phone || "",
                    profileImage: data?.profileImage || ""
                });
            } catch (err) {
                console.error(
                    "ADMIN PROFILE LOAD ERROR:",
                    err?.response?.data || err.message
                );

                if (mounted) {
                    setError(
                        err?.response?.data?.message ||
                        "Could not load profile. Please try again."
                    );
                }
            } finally {
                if (mounted) {
                    setLoading(false);
                }
            }
        };

        loadProfile();

        return () => {
            mounted = false;
        };
    }, []);

    // =================================================
    // HANDLE INPUT CHANGE
    // =================================================

    const handleChange = (event) => {
        const { name, value } = event.target;

        setProfile((previous) => ({
            ...previous,
            [name]: value
        }));

        setError("");
        setSuccess("");
    };

    // =================================================
    // UPDATE ADMIN PROFILE
    // =================================================

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (!profile.name.trim()) {
            setError("Name is required.");
            return;
        }

        try {
            setSaving(true);
            setError("");
            setSuccess("");

            const response = await api.put("/admin/profile", {
                name: profile.name.trim(),
                phone: profile.phone.trim(),
                profileImage: profile.profileImage.trim()
            });

            const data =
                response.data?.admin ||
                response.data?.profile ||
                response.data?.user ||
                response.data;

            const updatedProfile = {
                name: data?.name ?? profile.name.trim(),
                email: data?.email ?? profile.email,
                phone: data?.phone ?? profile.phone.trim(),
                profileImage:
                    data?.profileImage ?? profile.profileImage.trim()
            };

            setProfile(updatedProfile);

            // Update global AuthContext and localStorage.
            updateUser({
                name: updatedProfile.name,
                phone: updatedProfile.phone,
                profileImage: updatedProfile.profileImage
            });

            setSuccess("Profile updated successfully.");
        } catch (err) {
            console.error(
                "ADMIN PROFILE UPDATE ERROR:",
                err?.response?.data || err.message
            );

            setError(
                err?.response?.data?.message ||
                "Could not update profile. Please try again."
            );
        } finally {
            setSaving(false);
        }
    };

    // =================================================
    // MAIN UI
    // =================================================

    return (
        <div className="min-h-screen bg-[#020617] text-white">
            <AdminNavbar />

            <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">

                <button
                    type="button"
                    onClick={() => navigate("/admin-dashboard")}
                    className="mb-6 inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white"
                >
                    <ArrowLeft size={17} />
                    Back to Dashboard
                </button>

                <div className="mb-8">
                    <p className="mb-2 text-sm font-medium text-red-400">
                        ACCOUNT SETTINGS
                    </p>

                    <h1 className="text-3xl font-bold sm:text-4xl">
                        My Profile
                    </h1>

                    <p className="mt-2 text-gray-500">
                        Manage your administrator account information.
                    </p>
                </div>

                {error && (
                    <div className="mb-5 flex items-start gap-3 rounded-2xl border border-red-500/20 bg-red-500/10 p-4">
                        <AlertCircle
                            size={20}
                            className="shrink-0 text-red-400"
                        />

                        <p className="text-sm text-red-300">
                            {error}
                        </p>
                    </div>
                )}

                {success && (
                    <div className="mb-5 flex items-center gap-3 rounded-2xl border border-green-500/20 bg-green-500/10 p-4">
                        <CheckCircle2
                            size={20}
                            className="text-green-400"
                        />

                        <p className="text-sm text-green-300">
                            {success}
                        </p>
                    </div>
                )}

                {loading ? (
                    <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-12 text-center">
                        <RefreshCw
                            size={30}
                            className="mx-auto mb-3 animate-spin text-red-400"
                        />

                        <p className="text-gray-400">
                            Loading profile...
                        </p>
                    </div>
                ) : (
                    <div className="grid gap-6 lg:grid-cols-[280px_1fr]">

                        {/* PROFILE PREVIEW */}

                        <section className="h-fit rounded-3xl border border-white/10 bg-white/[0.03] p-6 text-center">

                            <div className="mx-auto mb-4 flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border border-red-500/30 bg-red-500/10">

                                {profile.profileImage ? (
                                    <img
                                        src={profile.profileImage}
                                        alt="Admin profile"
                                        className="h-full w-full object-cover"
                                        onError={(event) => {
                                            event.currentTarget.style.display = "none";
                                        }}
                                    />
                                ) : (
                                    <UserRound
                                        size={42}
                                        className="text-red-400"
                                    />
                                )}

                            </div>

                            <h2 className="break-words text-xl font-semibold">
                                {profile.name || "Administrator"}
                            </h2>

                            <p className="mt-1 break-all text-sm text-gray-500">
                                {profile.email || "Email unavailable"}
                            </p>

                            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-red-500/20 bg-red-500/10 px-3 py-1.5 text-xs text-red-300">
                                <ShieldCheck size={15} />
                                Administrator
                            </div>

                        </section>

                        {/* PROFILE FORM */}

                        <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-5 sm:p-7">

                            <h2 className="text-xl font-semibold">
                                Personal Information
                            </h2>

                            <p className="mb-6 mt-1 text-sm text-gray-500">
                                Edit your details and save your changes.
                            </p>

                            <form
                                onSubmit={handleSubmit}
                                className="space-y-5"
                            >

                                {/* NAME */}

                                <div>
                                    <label
                                        htmlFor="name"
                                        className="mb-2 block text-sm text-gray-300"
                                    >
                                        Full Name
                                    </label>

                                    <div className="relative">
                                        <UserRound
                                            size={18}
                                            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
                                        />

                                        <input
                                            id="name"
                                            name="name"
                                            value={profile.name}
                                            onChange={handleChange}
                                            required
                                            maxLength={100}
                                            className="w-full rounded-xl border border-white/10 bg-[#020617] py-3 pl-10 pr-4 outline-none focus:border-red-500/50"
                                            placeholder="Enter your name"
                                        />
                                    </div>
                                </div>

                                {/* EMAIL */}

                                <div>
                                    <label
                                        htmlFor="email"
                                        className="mb-2 block text-sm text-gray-300"
                                    >
                                        Email Address
                                    </label>

                                    <div className="relative">
                                        <Mail
                                            size={18}
                                            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
                                        />

                                        <input
                                            id="email"
                                            type="email"
                                            value={profile.email}
                                            readOnly
                                            className="w-full cursor-not-allowed rounded-xl border border-white/10 bg-white/[0.03] py-3 pl-10 pr-4 text-gray-500 outline-none"
                                        />
                                    </div>
                                </div>

                                {/* PHONE */}

                                <div>
                                    <label
                                        htmlFor="phone"
                                        className="mb-2 block text-sm text-gray-300"
                                    >
                                        Phone Number
                                    </label>

                                    <div className="relative">
                                        <Phone
                                            size={18}
                                            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"
                                        />

                                        <input
                                            id="phone"
                                            name="phone"
                                            type="tel"
                                            value={profile.phone}
                                            onChange={handleChange}
                                            maxLength={20}
                                            className="w-full rounded-xl border border-white/10 bg-[#020617] py-3 pl-10 pr-4 outline-none focus:border-red-500/50"
                                            placeholder="Enter your phone number"
                                        />
                                    </div>
                                </div>

                                {/* PROFILE IMAGE */}

                                <div>
                                    <label
                                        htmlFor="profileImage"
                                        className="mb-2 block text-sm text-gray-300"
                                    >
                                        Profile Image URL
                                    </label>

                                    <input
                                        id="profileImage"
                                        name="profileImage"
                                        type="url"
                                        value={profile.profileImage}
                                        onChange={handleChange}
                                        maxLength={1000}
                                        className="w-full rounded-xl border border-white/10 bg-[#020617] px-4 py-3 outline-none focus:border-red-500/50"
                                        placeholder="https://example.com/profile.jpg"
                                    />
                                </div>

                                {/* ACTION BUTTONS */}

                                <div className="flex flex-col gap-3 border-t border-white/10 pt-5 sm:flex-row">

                                    <button
                                        type="submit"
                                        disabled={saving}
                                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-500 px-5 py-3 text-sm font-semibold hover:bg-red-600 disabled:opacity-60"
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
                                            : "Save Changes"}
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => navigate("/admin-dashboard")}
                                        className="rounded-xl border border-white/10 bg-white/5 px-5 py-3 text-sm hover:bg-white/10"
                                    >
                                        Cancel
                                    </button>

                                </div>

                            </form>
                        </section>

                    </div>
                )}
            </main>
        </div>
    );
}

export default AdminProfile;
