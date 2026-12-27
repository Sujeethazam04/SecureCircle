import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
    User,
    Mail,
    Phone,
    Shield,
    ArrowLeft,
    Edit3,
    Camera,
    X,
    Save,
    Trash2,
    CheckCircle2,
    Loader2,
} from "lucide-react";

import { updateProfile } from "../services/authService";


function Profile() {

    const navigate = useNavigate();
    const fileInputRef = useRef(null);

    const [user, setUser] = useState(null);

    const [isEditing, setIsEditing] = useState(false);

    const [saved, setSaved] = useState(false);

    const [loading, setLoading] = useState(false);

    const [error, setError] = useState("");

    const [formData, setFormData] = useState({
        name: "",
        phone: "",
    });

    // Current profile image URL
    const [profileImage, setProfileImage] = useState("");

    // Actual selected image file
    const [selectedImage, setSelectedImage] = useState(null);

    // Whether user wants to remove existing image
    const [removeProfileImage, setRemoveProfileImage] = useState(false);


    // =========================================================
    // LOAD USER
    // =========================================================

    useEffect(() => {

        try {

            const storedUser = localStorage.getItem("user");

            if (!storedUser) {
                navigate("/login");
                return;
            }

            const parsedUser = JSON.parse(storedUser);

            setUser(parsedUser);

            setFormData({
                name: parsedUser.name || "",
                phone: parsedUser.phone || "",
            });

            setProfileImage(
                parsedUser.profileImage || ""
            );

        } catch (err) {

            console.error(
                "Failed to load user:",
                err
            );

            localStorage.removeItem("user");

            navigate("/login");
        }

    }, [navigate]);


    // =========================================================
    // EDIT PROFILE
    // =========================================================

    const handleEdit = () => {

        setError("");
        setSaved(false);

        setFormData({
            name: user?.name || "",
            phone: user?.phone || "",
        });

        setProfileImage(
            user?.profileImage || ""
        );

        setSelectedImage(null);

        setRemoveProfileImage(false);

        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }

        setIsEditing(true);
    };


    // =========================================================
    // INPUT CHANGE
    // =========================================================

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


    // =========================================================
    // PHOTO CHANGE
    // =========================================================

    const handlePhotoChange = (e) => {

        const file = e.target.files?.[0];

        if (!file) {
            return;
        }


        // Allowed image types
        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp",
        ];


        // Check image type
        if (!allowedTypes.includes(file.type)) {

            setError(
                "Please select a JPG, PNG or WEBP image."
            );

            e.target.value = "";

            return;
        }


        // Check file size
        if (file.size > 5 * 1024 * 1024) {

            setError(
                "Image size should be less than 5MB."
            );

            e.target.value = "";

            return;
        }


        setError("");

        // Store actual File
        setSelectedImage(file);

        // New image should not be removed
        setRemoveProfileImage(false);


        // Create temporary preview
        const previewUrl = URL.createObjectURL(file);

        setProfileImage(previewUrl);
    };


    // =========================================================
    // REMOVE PHOTO
    // =========================================================

    const handleRemovePhoto = () => {

        setSelectedImage(null);

        setProfileImage("");

        setRemoveProfileImage(true);

        setError("");


        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    };


    // =========================================================
    // SAVE PROFILE
    // =========================================================

    const handleSave = async () => {

        if (!formData.name.trim()) {

            setError(
                "Name is required."
            );

            return;
        }


        try {

            setLoading(true);

            setError("");


            // Send profile data
            const response = await updateProfile({

                name: formData.name.trim(),

                phone: formData.phone.trim(),

                profileImage: selectedImage,

                removeProfileImage: removeProfileImage,
            });


            console.log(
                "PROFILE UPDATE RESPONSE:",
                response
            );


            // Check API response
            if (!response?.success) {

                setError(
                    response?.message ||
                    "Failed to update profile."
                );

                return;
            }


            // Get updated user
            const updatedUser = response?.user;


            if (!updatedUser) {

                setError(
                    "Profile updated but updated user data was not received."
                );

                return;
            }


            console.log(
                "UPDATED USER:",
                updatedUser
            );

            console.log(
                "PROFILE IMAGE URL:",
                updatedUser.profileImage
            );


            // =================================================
            // UPDATE LOCAL STORAGE
            // =================================================

            localStorage.setItem(
                "user",
                JSON.stringify(updatedUser)
            );


            // =================================================
            // UPDATE USER STATE
            // =================================================

            setUser(updatedUser);


            // =================================================
            // UPDATE FORM
            // =================================================

            setFormData({
                name: updatedUser.name || "",
                phone: updatedUser.phone || "",
            });


            // =================================================
            // UPDATE PROFILE IMAGE
            // =================================================

            setProfileImage(
                updatedUser.profileImage || ""
            );


            setSelectedImage(null);

            setRemoveProfileImage(false);


            if (fileInputRef.current) {
                fileInputRef.current.value = "";
            }


            // Close modal
            setIsEditing(false);


            // Show success
            setSaved(true);


            setTimeout(() => {
                setSaved(false);
            }, 2500);


        } catch (err) {

            console.error(
                "PROFILE UPDATE ERROR:",
                err
            );


            setError(
                err?.response?.data?.message ||
                err?.message ||
                "Unable to update profile."
            );

        } finally {

            setLoading(false);
        }
    };


    // =========================================================
    // CANCEL EDIT
    // =========================================================

    const handleCancel = () => {

        setFormData({
            name: user?.name || "",
            phone: user?.phone || "",
        });

        setProfileImage(
            user?.profileImage || ""
        );

        setSelectedImage(null);

        setRemoveProfileImage(false);

        setError("");


        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }

        setIsEditing(false);
    };


    // =========================================================
    // IMAGE ERROR
    // =========================================================

    const handleImageError = () => {

        console.error(
            "Profile image failed to load:",
            profileImage
        );
    };


    // =========================================================
    // ROLE
    // =========================================================

    const formattedRole = user?.role
        ? user.role.charAt(0).toUpperCase() +
          user.role.slice(1)
        : "User";


    // =========================================================
    // LOADING
    // =========================================================

    if (!user) {

        return (
            <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center">

                <Loader2
                    size={32}
                    className="animate-spin text-red-500"
                />

            </div>
        );
    }


    // =========================================================
    // PAGE
    // =========================================================

    return (
        <div className="min-h-screen bg-slate-950 text-white">


            {/* =====================================================
                HEADER
            ===================================================== */}

            <div className="border-b border-slate-800 bg-slate-950/80 backdrop-blur-xl">

                <div className="max-w-6xl mx-auto px-6 py-5 flex items-center justify-between">

                    <button
                        type="button"
                        onClick={() => navigate("/dashboard")}
                        className="flex items-center gap-2 text-slate-400 hover:text-white transition"
                    >

                        <ArrowLeft size={20} />

                        Back to Dashboard

                    </button>


                    <div className="text-xl font-bold">

                        <span className="text-white">
                            Secure
                        </span>

                        <span className="text-red-500">
                            Circle
                        </span>

                    </div>

                </div>

            </div>


            {/* =====================================================
                MAIN
            ===================================================== */}

            <main className="max-w-6xl mx-auto px-6 py-10">


                {/* PAGE TITLE */}

                <div className="mb-8">

                    <p className="text-red-500 text-sm font-semibold uppercase tracking-wider">
                        Account
                    </p>

                    <h1 className="text-3xl md:text-4xl font-bold mt-2">
                        My Profile
                    </h1>

                    <p className="text-slate-400 mt-2">
                        View and manage your SecureCircle profile.
                    </p>

                </div>


                {/* SUCCESS */}

                {saved && (

                    <div className="mb-6 flex items-center gap-3 rounded-xl border border-green-500/20 bg-green-500/10 px-5 py-4 text-green-400">

                        <CheckCircle2 size={20} />

                        Profile updated successfully.

                    </div>

                )}


                {/* ERROR */}

                {error && !isEditing && (

                    <div className="mb-6 rounded-xl border border-red-500/20 bg-red-500/10 px-5 py-4 text-red-400">

                        {error}

                    </div>

                )}


                <div className="grid lg:grid-cols-3 gap-6">


                    {/* =================================================
                        PROFILE CARD
                    ================================================= */}

                    <div className="lg:col-span-1">

                        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-7">

                            <div className="flex flex-col items-center text-center">


                                {/* PROFILE IMAGE */}

                                <div className="w-32 h-32 rounded-full overflow-hidden border-4 border-slate-800 bg-slate-800 flex items-center justify-center">

                                    {profileImage ? (

                                        <img
                                            src={profileImage}
                                            alt="Profile"
                                            className="w-full h-full object-cover"
                                            onError={handleImageError}
                                        />

                                    ) : (

                                        <User
                                            size={52}
                                            className="text-slate-500"
                                        />

                                    )}

                                </div>


                                {/* NAME */}

                                <h2 className="text-2xl font-bold mt-5">
                                    {user.name}
                                </h2>


                                {/* EMAIL */}

                                <p className="text-slate-400 mt-1">
                                    {user.email}
                                </p>


                                {/* ROLE */}

                                <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-red-500/10 border border-red-500/20 px-4 py-2 text-sm text-red-400">

                                    <Shield size={16} />

                                    {formattedRole}

                                </div>


                                {/* EDIT BUTTON */}

                                <button
                                    type="button"
                                    onClick={handleEdit}
                                    className="mt-7 w-full flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 rounded-xl px-5 py-3 font-semibold transition"
                                >

                                    <Edit3 size={18} />

                                    Edit Profile

                                </button>

                            </div>

                        </div>

                    </div>


                    {/* =================================================
                        PERSONAL INFORMATION
                    ================================================= */}

                    <div className="lg:col-span-2">

                        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-7">

                            <div className="flex items-center justify-between mb-7">

                                <div>

                                    <h2 className="text-xl font-bold">
                                        Personal Information
                                    </h2>

                                    <p className="text-sm text-slate-400 mt-1">
                                        Your registered account details
                                    </p>

                                </div>

                                <User
                                    size={24}
                                    className="text-red-500"
                                />

                            </div>


                            <div className="grid md:grid-cols-2 gap-5">


                                {/* NAME */}

                                <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-5">

                                    <div className="flex items-center gap-3 text-slate-400 mb-3">

                                        <User size={18} />

                                        <span className="text-sm">
                                            Full Name
                                        </span>

                                    </div>

                                    <p className="font-semibold">
                                        {user.name || "Not provided"}
                                    </p>

                                </div>


                                {/* EMAIL */}

                                <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-5">

                                    <div className="flex items-center gap-3 text-slate-400 mb-3">

                                        <Mail size={18} />

                                        <span className="text-sm">
                                            Email Address
                                        </span>

                                    </div>

                                    <p className="font-semibold break-all">
                                        {user.email}
                                    </p>

                                </div>


                                {/* PHONE */}

                                <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-5">

                                    <div className="flex items-center gap-3 text-slate-400 mb-3">

                                        <Phone size={18} />

                                        <span className="text-sm">
                                            Phone Number
                                        </span>

                                    </div>

                                    <p className="font-semibold">
                                        {user.phone || "Not provided"}
                                    </p>

                                </div>


                                {/* ROLE */}

                                <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-5">

                                    <div className="flex items-center gap-3 text-slate-400 mb-3">

                                        <Shield size={18} />

                                        <span className="text-sm">
                                            Account Role
                                        </span>

                                    </div>

                                    <p className="font-semibold">
                                        {formattedRole}
                                    </p>

                                </div>

                            </div>

                        </div>

                    </div>

                </div>

            </main>


            {/* =====================================================
                EDIT MODAL
            ===================================================== */}

            {isEditing && (

                <div className="fixed inset-0 z-[10000] bg-black/70 backdrop-blur-sm flex items-center justify-center p-5">

                    <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl max-h-[90vh] overflow-y-auto">


                        {/* MODAL HEADER */}

                        <div className="flex items-center justify-between p-6 border-b border-slate-800">

                            <div>

                                <h2 className="text-xl font-bold">
                                    Edit Profile
                                </h2>

                                <p className="text-sm text-slate-400 mt-1">
                                    Update your personal information
                                </p>

                            </div>


                            <button
                                type="button"
                                onClick={handleCancel}
                                disabled={loading}
                                className="p-2 rounded-lg hover:bg-slate-800 transition"
                            >

                                <X size={20} />

                            </button>

                        </div>


                        {/* MODAL BODY */}

                        <div className="p-6 space-y-5">


                            {/* ERROR */}

                            {error && (

                                <div className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400">

                                    {error}

                                </div>

                            )}


                            {/* =================================================
                                PROFILE PHOTO
                            ================================================= */}

                            <div>

                                <label className="block text-sm text-slate-400 mb-3">
                                    Profile Photo
                                </label>


                                <div className="flex items-center gap-5">


                                    {/* PHOTO PREVIEW */}

                                    <div className="w-20 h-20 rounded-full overflow-hidden bg-slate-800 border border-slate-700 flex items-center justify-center shrink-0">

                                        {profileImage ? (

                                            <img
                                                src={profileImage}
                                                alt="Profile preview"
                                                className="w-full h-full object-cover"
                                                onError={handleImageError}
                                            />

                                        ) : (

                                            <User
                                                size={30}
                                                className="text-slate-500"
                                            />

                                        )}

                                    </div>


                                    {/* PHOTO BUTTONS */}

                                    <div className="flex gap-2 flex-wrap">

                                        <button
                                            type="button"
                                            onClick={() =>
                                                fileInputRef.current?.click()
                                            }
                                            disabled={loading}
                                            className="flex items-center gap-2 border border-slate-700 hover:border-red-500 px-4 py-2 rounded-xl text-sm transition"
                                        >

                                            <Camera size={16} />

                                            Change

                                        </button>


                                        {profileImage && (

                                            <button
                                                type="button"
                                                onClick={handleRemovePhoto}
                                                disabled={loading}
                                                className="flex items-center gap-2 border border-red-500/30 text-red-400 hover:bg-red-500/10 px-4 py-2 rounded-xl text-sm transition"
                                            >

                                                <Trash2 size={16} />

                                                Remove

                                            </button>

                                        )}

                                    </div>


                                    {/* FILE INPUT */}

                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp"
                                        onChange={handlePhotoChange}
                                        className="hidden"
                                    />

                                </div>


                                <p className="text-xs text-slate-500 mt-3">
                                    JPG, PNG or WEBP • Maximum 5MB
                                </p>

                            </div>


                            {/* =================================================
                                NAME
                            ================================================= */}

                            <div>

                                <label className="block text-sm text-slate-400 mb-2">
                                    Full Name
                                </label>

                                <input
                                    type="text"
                                    name="name"
                                    value={formData.name}
                                    onChange={handleChange}
                                    disabled={loading}
                                    placeholder="Enter your name"
                                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 outline-none focus:border-red-500 transition"
                                />

                            </div>


                            {/* =================================================
                                EMAIL
                            ================================================= */}

                            <div>

                                <label className="block text-sm text-slate-400 mb-2">
                                    Email Address
                                </label>

                                <input
                                    type="email"
                                    value={user.email || ""}
                                    disabled
                                    className="w-full bg-slate-950/50 border border-slate-800 text-slate-500 rounded-xl px-4 py-3 cursor-not-allowed"
                                />

                                <p className="text-xs text-slate-500 mt-2">
                                    Email address cannot be changed from profile settings.
                                </p>

                            </div>


                            {/* =================================================
                                PHONE
                            ================================================= */}

                            <div>

                                <label className="block text-sm text-slate-400 mb-2">
                                    Phone Number
                                </label>

                                <input
                                    type="tel"
                                    name="phone"
                                    value={formData.phone}
                                    onChange={handleChange}
                                    disabled={loading}
                                    placeholder="Enter your phone number"
                                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 outline-none focus:border-red-500 transition"
                                />

                            </div>

                        </div>


                        {/* =================================================
                            MODAL FOOTER
                        ================================================= */}

                        <div className="p-6 border-t border-slate-800 flex justify-end gap-3">

                            <button
                                type="button"
                                onClick={handleCancel}
                                disabled={loading}
                                className="px-5 py-3 rounded-xl border border-slate-700 hover:bg-slate-800 transition"
                            >

                                Cancel

                            </button>


                            <button
                                type="button"
                                onClick={handleSave}
                                disabled={loading}
                                className="flex items-center gap-2 px-5 py-3 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 disabled:cursor-not-allowed transition font-semibold"
                            >

                                {loading ? (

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

                                        Save Changes
                                    </>

                                )}

                            </button>

                        </div>

                    </div>

                </div>

            )}

        </div>
    );
}


export default Profile;