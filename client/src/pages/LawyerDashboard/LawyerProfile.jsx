import React, { useEffect, useState } from "react";

import {
    UserRound,
    Mail,
    Phone,
    Scale,
    BriefcaseBusiness,
    GraduationCap,
    MapPin,
    FileText,
    Pencil,
    Save,
    Loader2,
    CheckCircle2,
    X,
} from "lucide-react";

import { toast } from "react-hot-toast";

import api from "../../api/axios";


const LawyerProfile = () => {

    // =====================================================
    // STATE
    // =====================================================

    const [profile, setProfile] = useState(null);

    const [loading, setLoading] = useState(true);

    const [saving, setSaving] = useState(false);

    const [editing, setEditing] = useState(false);

    const [formData, setFormData] = useState({
        name: "",
        email: "",
        phone: "",
        barCouncilNumber: "",
        licenseNumber: "",
        specialization: "",
        experience: "",
        qualification: "",
        address: "",
        city: "",
        state: "",
        pincode: "",
        bio: "",
    });


    // =====================================================
    // FETCH PROFILE
    // =====================================================

    const fetchProfile = async () => {

        try {

            setLoading(true);

            const response =
                await api.get("/lawyer-profile");

            const data = response.data.profile;

            setProfile(data);

            setFormData({
                name: data?.name || "",
                email: data?.email || "",
                phone: data?.phone || "",
                barCouncilNumber:
                    data?.barCouncilNumber || "",
                licenseNumber:
                    data?.licenseNumber || "",
                specialization:
                    data?.specialization || "",
                experience:
                    data?.experience ?? "",
                qualification:
                    data?.qualification || "",
                address:
                    data?.address || "",
                city:
                    data?.city || "",
                state:
                    data?.state || "",
                pincode:
                    data?.pincode || "",
                bio:
                    data?.bio || "",
            });

        } catch (error) {

            if (
                error.response?.status === 404
            ) {

                setProfile(null);

                const user =
                    JSON.parse(
                        localStorage.getItem("user")
                    );

                setFormData((prev) => ({
                    ...prev,
                    name: user?.name || "",
                    email: user?.email || "",
                }));

            } else {

                console.error(
                    "Fetch Lawyer Profile Error:",
                    error
                );

                toast.error(
                    error.response?.data?.message ||
                    "Failed to load lawyer profile"
                );
            }

        } finally {

            setLoading(false);
        }
    };


    // =====================================================
    // INITIAL LOAD
    // =====================================================

    useEffect(() => {

        fetchProfile();

    }, []);


    // =====================================================
    // HANDLE INPUT
    // =====================================================

    const handleChange = (e) => {

        const {
            name,
            value,
        } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));
    };


    // =====================================================
    // CREATE PROFILE
    // =====================================================

    const handleCreateProfile = async (e) => {

        e.preventDefault();

        try {

            setSaving(true);

            const response =
                await api.post(
                    "/lawyer-profile",
                    {
                        ...formData,
                        experience:
                            formData.experience === ""
                                ? 0
                                : Number(formData.experience),
                    }
                );

            setProfile(
                response.data.profile
            );

            setEditing(false);

            toast.success(
                "Lawyer profile created successfully"
            );

        } catch (error) {

            console.error(
                "Create Lawyer Profile Error:",
                error
            );

            toast.error(
                error.response?.data?.message ||
                "Failed to create profile"
            );

        } finally {

            setSaving(false);
        }
    };


    // =====================================================
    // UPDATE PROFILE
    // =====================================================

    const handleUpdateProfile = async (e) => {

        e.preventDefault();

        try {

            setSaving(true);

            const response =
                await api.put(
                    "/lawyer-profile",
                    {
                        ...formData,
                        experience:
                            formData.experience === ""
                                ? 0
                                : Number(formData.experience),
                    }
                );

            setProfile(
                response.data.profile
            );

            setEditing(false);

            toast.success(
                "Lawyer profile updated successfully"
            );

        } catch (error) {

            console.error(
                "Update Lawyer Profile Error:",
                error
            );

            toast.error(
                error.response?.data?.message ||
                "Failed to update profile"
            );

        } finally {

            setSaving(false);
        }
    };


    // =====================================================
    // CANCEL EDIT
    // =====================================================

    const handleCancel = () => {

        if (!profile) {
            return;
        }

        setFormData({
            name: profile.name || "",
            email: profile.email || "",
            phone: profile.phone || "",
            barCouncilNumber:
                profile.barCouncilNumber || "",
            licenseNumber:
                profile.licenseNumber || "",
            specialization:
                profile.specialization || "",
            experience:
                profile.experience ?? "",
            qualification:
                profile.qualification || "",
            address:
                profile.address || "",
            city:
                profile.city || "",
            state:
                profile.state || "",
            pincode:
                profile.pincode || "",
            bio:
                profile.bio || "",
        });

        setEditing(false);
    };


    // =====================================================
    // LOADING
    // =====================================================

    if (loading) {

        return (
            <div className="min-h-[400px] flex items-center justify-center">

                <Loader2
                    size={32}
                    className="animate-spin text-red-400"
                />

            </div>
        );
    }


    // =====================================================
    // PROFILE FORM
    // =====================================================

    if (!profile || editing) {

        return (
            <div className="max-w-5xl space-y-8">

                {/* HEADER */}

                <div className="flex items-start justify-between gap-4">

                    <div>

                        <p className="text-sm text-red-400 mb-2">
                            Account
                        </p>

                        <h1 className="text-3xl font-semibold text-white">
                            {profile
                                ? "Edit Lawyer Profile"
                                : "Create Lawyer Profile"}
                        </h1>

                        <p className="text-gray-500 mt-2">
                            Add your professional information
                            to complete your SecureCircle lawyer
                            profile.
                        </p>

                    </div>

                    {profile && (
                        <button
                            type="button"
                            onClick={handleCancel}
                            className="flex items-center gap-2 px-4 py-2 rounded-xl border border-white/10 text-gray-400 hover:text-white hover:bg-white/5 transition"
                        >
                            <X size={16} />
                            Cancel
                        </button>
                    )}

                </div>


                {/* FORM */}

                <form
                    onSubmit={
                        profile
                            ? handleUpdateProfile
                            : handleCreateProfile
                    }
                    className="space-y-6"
                >

                    {/* BASIC INFORMATION */}

                    <div className="bg-[#111111] border border-white/10 rounded-2xl p-6">

                        <div className="flex items-center gap-3 mb-6">

                            <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center">

                                <UserRound
                                    size={19}
                                    className="text-red-400"
                                />

                            </div>

                            <div>

                                <h2 className="text-lg font-semibold text-white">
                                    Basic Information
                                </h2>

                                <p className="text-sm text-gray-500">
                                    Your primary professional details
                                </p>

                            </div>

                        </div>


                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

                            <InputField
                                label="Full Name"
                                name="name"
                                value={formData.name}
                                onChange={handleChange}
                                placeholder="Enter full name"
                                required
                            />

                            <InputField
                                label="Email"
                                name="email"
                                type="email"
                                value={formData.email}
                                onChange={handleChange}
                                placeholder="Enter email"
                                required
                            />

                            <InputField
                                label="Phone"
                                name="phone"
                                value={formData.phone}
                                onChange={handleChange}
                                placeholder="Enter phone number"
                            />

                            <InputField
                                label="Qualification"
                                name="qualification"
                                value={formData.qualification}
                                onChange={handleChange}
                                placeholder="e.g. LLB, LLM"
                            />

                        </div>

                    </div>


                    {/* PROFESSIONAL INFORMATION */}

                    <div className="bg-[#111111] border border-white/10 rounded-2xl p-6">

                        <div className="flex items-center gap-3 mb-6">

                            <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center">

                                <Scale
                                    size={19}
                                    className="text-red-400"
                                />

                            </div>

                            <div>

                                <h2 className="text-lg font-semibold text-white">
                                    Professional Information
                                </h2>

                                <p className="text-sm text-gray-500">
                                    Legal practice details
                                </p>

                            </div>

                        </div>


                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

                            <InputField
                                label="Bar Council Number"
                                name="barCouncilNumber"
                                value={
                                    formData.barCouncilNumber
                                }
                                onChange={handleChange}
                                placeholder="Enter bar council number"
                            />

                            <InputField
                                label="License Number"
                                name="licenseNumber"
                                value={
                                    formData.licenseNumber
                                }
                                onChange={handleChange}
                                placeholder="Enter license number"
                            />

                            <InputField
                                label="Specialization"
                                name="specialization"
                                value={
                                    formData.specialization
                                }
                                onChange={handleChange}
                                placeholder="e.g. Criminal Law"
                            />

                            <InputField
                                label="Experience"
                                name="experience"
                                type="number"
                                value={
                                    formData.experience
                                }
                                onChange={handleChange}
                                placeholder="Years of experience"
                                min="0"
                            />

                        </div>

                    </div>


                    {/* ADDRESS */}

                    <div className="bg-[#111111] border border-white/10 rounded-2xl p-6">

                        <div className="flex items-center gap-3 mb-6">

                            <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center">

                                <MapPin
                                    size={19}
                                    className="text-red-400"
                                />

                            </div>

                            <div>

                                <h2 className="text-lg font-semibold text-white">
                                    Location
                                </h2>

                                <p className="text-sm text-gray-500">
                                    Professional office location
                                </p>

                            </div>

                        </div>


                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

                            <div className="md:col-span-2">

                                <InputField
                                    label="Address"
                                    name="address"
                                    value={formData.address}
                                    onChange={handleChange}
                                    placeholder="Enter complete address"
                                />

                            </div>

                            <InputField
                                label="City"
                                name="city"
                                value={formData.city}
                                onChange={handleChange}
                                placeholder="Enter city"
                            />

                            <InputField
                                label="State"
                                name="state"
                                value={formData.state}
                                onChange={handleChange}
                                placeholder="Enter state"
                            />

                            <InputField
                                label="Pincode"
                                name="pincode"
                                value={formData.pincode}
                                onChange={handleChange}
                                placeholder="Enter pincode"
                            />

                        </div>

                    </div>


                    {/* BIO */}

                    <div className="bg-[#111111] border border-white/10 rounded-2xl p-6">

                        <div className="flex items-center gap-3 mb-6">

                            <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center">

                                <FileText
                                    size={19}
                                    className="text-red-400"
                                />

                            </div>

                            <div>

                                <h2 className="text-lg font-semibold text-white">
                                    Professional Bio
                                </h2>

                                <p className="text-sm text-gray-500">
                                    Briefly describe your legal experience
                                </p>

                            </div>

                        </div>


                        <textarea
                            name="bio"
                            value={formData.bio}
                            onChange={handleChange}
                            rows="5"
                            placeholder="Write a short professional bio..."
                            className="w-full bg-[#0b0b0b] border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-gray-600 outline-none focus:border-red-500/50 transition resize-none"
                        />

                    </div>


                    {/* SAVE */}

                    <div className="flex justify-end">

                        <button
                            type="submit"
                            disabled={saving}
                            className="flex items-center gap-2 px-6 py-3 rounded-xl bg-red-500 hover:bg-red-600 disabled:opacity-60 disabled:cursor-not-allowed text-white font-medium transition"
                        >

                            {saving ? (
                                <>
                                    <Loader2
                                        size={18}
                                        className="animate-spin"
                                    />

                                    Saving...
                                </>
                            ) : (
                                <>
                                    <Save size={18} />

                                    {profile
                                        ? "Update Profile"
                                        : "Create Profile"}
                                </>
                            )}

                        </button>

                    </div>

                </form>

            </div>
        );
    }


    // =====================================================
    // PROFILE VIEW
    // =====================================================

    return (
        <div className="max-w-5xl space-y-8">

            {/* HEADER */}

            <div className="flex items-start justify-between gap-4">

                <div>

                    <p className="text-sm text-red-400 mb-2">
                        Account
                    </p>

                    <h1 className="text-3xl font-semibold text-white">
                        Lawyer Profile
                    </h1>

                    <p className="text-gray-500 mt-2">
                        Your SecureCircle professional profile.
                    </p>

                </div>


                <button
                    type="button"
                    onClick={() => setEditing(true)}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-500 hover:bg-red-600 text-white transition"
                >
                    <Pencil size={16} />
                    Edit Profile
                </button>

            </div>


            {/* PROFILE HEADER CARD */}

            <div className="bg-[#111111] border border-white/10 rounded-2xl p-6">

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">

                    <div className="flex items-center gap-4">

                        <div className="w-16 h-16 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center">

                            <Scale
                                size={28}
                                className="text-red-400"
                            />

                        </div>

                        <div>

                            <h2 className="text-xl font-semibold text-white">
                                {profile.name}
                            </h2>

                            <p className="text-sm text-gray-500 mt-1">
                                {profile.email}
                            </p>

                        </div>

                    </div>


                    <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-green-500/10 border border-green-500/20">

                        <CheckCircle2
                            size={16}
                            className="text-green-400"
                        />

                        <span className="text-sm text-green-400">
                            Profile Completed
                        </span>

                    </div>

                </div>

            </div>


            {/* BASIC INFORMATION */}

            <ProfileSection
                icon={<UserRound size={19} />}
                title="Basic Information"
            >

                <InfoItem
                    icon={<UserRound size={17} />}
                    label="Full Name"
                    value={profile.name}
                />

                <InfoItem
                    icon={<Mail size={17} />}
                    label="Email"
                    value={profile.email}
                />

                <InfoItem
                    icon={<Phone size={17} />}
                    label="Phone"
                    value={profile.phone}
                />

                <InfoItem
                    icon={<GraduationCap size={17} />}
                    label="Qualification"
                    value={profile.qualification}
                />

            </ProfileSection>


            {/* PROFESSIONAL INFORMATION */}

            <ProfileSection
                icon={<Scale size={19} />}
                title="Professional Information"
            >

                <InfoItem
                    icon={<Scale size={17} />}
                    label="Bar Council Number"
                    value={profile.barCouncilNumber}
                />

                <InfoItem
                    icon={<FileText size={17} />}
                    label="License Number"
                    value={profile.licenseNumber}
                />

                <InfoItem
                    icon={<BriefcaseBusiness size={17} />}
                    label="Specialization"
                    value={profile.specialization}
                />

                <InfoItem
                    icon={<BriefcaseBusiness size={17} />}
                    label="Experience"
                    value={
                        profile.experience !== undefined &&
                        profile.experience !== null
                            ? `${profile.experience} years`
                            : null
                    }
                />

            </ProfileSection>


            {/* LOCATION */}

            <ProfileSection
                icon={<MapPin size={19} />}
                title="Location"
            >

                <InfoItem
                    icon={<MapPin size={17} />}
                    label="Address"
                    value={profile.address}
                    full
                />

                <InfoItem
                    icon={<MapPin size={17} />}
                    label="City"
                    value={profile.city}
                />

                <InfoItem
                    icon={<MapPin size={17} />}
                    label="State"
                    value={profile.state}
                />

                <InfoItem
                    icon={<MapPin size={17} />}
                    label="Pincode"
                    value={profile.pincode}
                />

            </ProfileSection>


            {/* BIO */}

            <ProfileSection
                icon={<FileText size={19} />}
                title="Professional Bio"
            >

                <div className="md:col-span-2">

                    <p className="text-xs text-gray-500 mb-2">
                        About
                    </p>

                    <p className="text-sm text-gray-300 leading-7">
                        {profile.bio ||
                            "No professional bio added yet."}
                    </p>

                </div>

            </ProfileSection>

        </div>
    );
};


// =====================================================
// INPUT FIELD
// =====================================================

const InputField = ({
    label,
    name,
    type = "text",
    value,
    onChange,
    placeholder,
    required = false,
    min,
}) => {

    return (
        <div>

            <label className="block text-sm text-gray-400 mb-2">
                {label}
                {required && (
                    <span className="text-red-400 ml-1">
                        *
                    </span>
                )}
            </label>

            <input
                type={type}
                name={name}
                value={value}
                onChange={onChange}
                placeholder={placeholder}
                required={required}
                min={min}
                className="w-full bg-[#0b0b0b] border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-gray-600 outline-none focus:border-red-500/50 transition"
            />

        </div>
    );
};


// =====================================================
// PROFILE SECTION
// =====================================================

const ProfileSection = ({
    icon,
    title,
    children,
}) => {

    return (
        <div className="bg-[#111111] border border-white/10 rounded-2xl p-6">

            <div className="flex items-center gap-3 mb-6">

                <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400">

                    {icon}

                </div>

                <h2 className="text-lg font-semibold text-white">
                    {title}
                </h2>

            </div>


            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

                {children}

            </div>

        </div>
    );
};


// =====================================================
// INFO ITEM
// =====================================================

const InfoItem = ({
    icon,
    label,
    value,
    full = false,
}) => {

    return (
        <div
            className={
                full
                    ? "md:col-span-2"
                    : ""
            }
        >

            <div className="flex items-start gap-3">

                <div className="mt-0.5 text-gray-500">
                    {icon}
                </div>

                <div className="min-w-0">

                    <p className="text-xs text-gray-500 mb-1">
                        {label}
                    </p>

                    <p className="text-sm text-gray-200 break-words">
                        {value || "Not provided"}
                    </p>

                </div>

            </div>

        </div>
    );
};


export default LawyerProfile;