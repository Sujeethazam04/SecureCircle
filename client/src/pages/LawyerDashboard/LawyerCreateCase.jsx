import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    ArrowLeft,
    FileText,
    User,
    MapPin,
    Upload,
    X,
    Save,
    Loader2,
    Scale,
    Phone,
    Mail
} from "lucide-react";
import { toast } from "react-hot-toast";

import { createLawyerCase } from "../../services/complaintService";


const LawyerCreateCase = () => {

    const navigate = useNavigate();

    const [loading, setLoading] = useState(false);

    const [formData, setFormData] = useState({
        title: "",
        description: "",
        category: "Other",
        priority: "Medium",

        complainantName: "",
        complainantEmail: "",
        complainantPhone: "",

        address: "",
        latitude: "",
        longitude: ""
    });

    const [evidence, setEvidence] = useState([]);


    // =====================================================
    // HANDLE INPUT
    // =====================================================

    const handleChange = (e) => {

        const { name, value } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value
        }));
    };


    // =====================================================
    // HANDLE FILES
    // =====================================================

    const handleFiles = (e) => {

        const selectedFiles = Array.from(e.target.files);

        if (selectedFiles.length === 0) {
            return;
        }

        if (evidence.length + selectedFiles.length > 5) {

            toast.error(
                "You can upload maximum 5 evidence files."
            );

            return;
        }

        setEvidence((prev) => [
            ...prev,
            ...selectedFiles
        ]);
    };


    // =====================================================
    // REMOVE FILE
    // =====================================================

    const removeFile = (index) => {

        setEvidence((prev) =>
            prev.filter(
                (_, fileIndex) => fileIndex !== index
            )
        );
    };


    // =====================================================
    // SUBMIT CASE
    // =====================================================

    const handleSubmit = async (e) => {

        e.preventDefault();

        if (!formData.title.trim()) {

            toast.error(
                "Please enter case title."
            );

            return;
        }

        if (!formData.description.trim()) {

            toast.error(
                "Please enter case description."
            );

            return;
        }

        setLoading(true);

        try {

            const data = new FormData();


            // =================================================
            // BASIC CASE INFORMATION
            // =================================================

            data.append(
                "title",
                formData.title.trim()
            );

            data.append(
                "description",
                formData.description.trim()
            );

            data.append(
                "category",
                formData.category
            );

            data.append(
                "priority",
                formData.priority
            );


            // =================================================
            // COMPLAINANT INFORMATION
            // =================================================

            data.append(
                "complainant",
                JSON.stringify({
                    name: formData.complainantName.trim(),
                    email: formData.complainantEmail.trim(),
                    phone: formData.complainantPhone.trim()
                })
            );


            // =================================================
            // LOCATION
            // =================================================

            data.append(
                "location",
                JSON.stringify({
                    address: formData.address.trim(),
                    latitude:
                        formData.latitude !== ""
                            ? Number(formData.latitude)
                            : undefined,
                    longitude:
                        formData.longitude !== ""
                            ? Number(formData.longitude)
                            : undefined
                })
            );


            // =================================================
            // EVIDENCE
            // =================================================

            evidence.forEach((file) => {

                data.append(
                    "evidence",
                    file
                );

            });


            // =================================================
            // API CALL
            // =================================================

            const response =
                await createLawyerCase(data);


            if (!response?.success) {

                throw new Error(
                    response?.message ||
                    "Failed to create case."
                );
            }


            toast.success(
                "Legal case created successfully!"
            );


            // =================================================
            // NAVIGATE TO CASE DETAILS
            // =================================================

            const createdCase =
                response?.complaint ||
                response?.case;

            if (createdCase?._id) {

                navigate(
                    `/lawyer-dashboard/cases/${createdCase._id}`
                );

            } else {

                navigate(
                    "/lawyer-dashboard/cases"
                );
            }

        } catch (error) {

            console.error(
                "CREATE LAWYER CASE ERROR:",
                error
            );

            toast.error(
                error?.response?.data?.message ||
                error?.message ||
                "Failed to create legal case."
            );

        } finally {

            setLoading(false);
        }
    };


    return (
        <div className="min-h-screen bg-[#080808] text-white">

            {/* =================================================
                HEADER
            ================================================= */}

            <div className="border-b border-white/10 bg-[#0d0d0d]">

                <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5">

                    <button
                        type="button"
                        onClick={() =>
                            navigate(
                                "/lawyer-dashboard/cases"
                            )
                        }
                        className="flex items-center gap-2 text-gray-400 hover:text-white transition mb-5"
                    >
                        <ArrowLeft size={18} />

                        Back to Cases
                    </button>


                    <div className="flex items-center gap-4">

                        <div className="w-12 h-12 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center">

                            <Scale
                                size={24}
                                className="text-red-500"
                            />

                        </div>


                        <div>

                            <h1 className="text-2xl sm:text-3xl font-semibold">

                                Create New Legal Case

                            </h1>

                            <p className="text-sm text-gray-500 mt-1">

                                Manually register and manage a legal case

                            </p>

                        </div>

                    </div>

                </div>

            </div>


            {/* =================================================
                FORM
            ================================================= */}

            <form
                onSubmit={handleSubmit}
                className="max-w-6xl mx-auto px-4 sm:px-6 py-8"
            >

                <div className="space-y-6">


                    {/* =================================================
                        CASE INFORMATION
                    ================================================= */}

                    <section className="bg-[#101010] border border-white/10 rounded-2xl p-5 sm:p-7">

                        <div className="flex items-center gap-3 mb-6">

                            <div className="w-9 h-9 rounded-lg bg-red-500/10 flex items-center justify-center">

                                <FileText
                                    size={18}
                                    className="text-red-500"
                                />

                            </div>

                            <div>

                                <h2 className="font-semibold text-lg">

                                    Case Information

                                </h2>

                                <p className="text-xs text-gray-500">

                                    Enter the basic details of the legal case

                                </p>

                            </div>

                        </div>


                        <div className="space-y-5">

                            {/* TITLE */}

                            <div>

                                <label className="block text-sm text-gray-300 mb-2">

                                    Case Title
                                    <span className="text-red-500 ml-1">
                                        *
                                    </span>

                                </label>

                                <input
                                    type="text"
                                    name="title"
                                    value={formData.title}
                                    onChange={handleChange}
                                    placeholder="Enter case title"
                                    className="w-full bg-[#080808] border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-gray-600 outline-none focus:border-red-500/50 transition"
                                    required
                                />

                            </div>


                            {/* DESCRIPTION */}

                            <div>

                                <label className="block text-sm text-gray-300 mb-2">

                                    Case Description
                                    <span className="text-red-500 ml-1">
                                        *
                                    </span>

                                </label>

                                <textarea
                                    name="description"
                                    value={formData.description}
                                    onChange={handleChange}
                                    placeholder="Describe the case in detail..."
                                    rows={6}
                                    className="w-full bg-[#080808] border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-gray-600 outline-none focus:border-red-500/50 transition resize-none"
                                    required
                                />

                            </div>


                            {/* CATEGORY + PRIORITY */}

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

                                <div>

                                    <label className="block text-sm text-gray-300 mb-2">

                                        Category

                                    </label>

                                    <select
                                        name="category"
                                        value={formData.category}
                                        onChange={handleChange}
                                        className="w-full bg-[#080808] border border-white/10 rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-red-500/50 transition"
                                    >

                                        <option value="Harassment">
                                            Harassment
                                        </option>

                                        <option value="Stalking">
                                            Stalking
                                        </option>

                                        <option value="Domestic Violence">
                                            Domestic Violence
                                        </option>

                                        <option value="Kidnapping">
                                            Kidnapping
                                        </option>

                                        <option value="Cyber Crime">
                                            Cyber Crime
                                        </option>

                                        <option value="Other">
                                            Other
                                        </option>

                                    </select>

                                </div>


                                <div>

                                    <label className="block text-sm text-gray-300 mb-2">

                                        Priority

                                    </label>

                                    <select
                                        name="priority"
                                        value={formData.priority}
                                        onChange={handleChange}
                                        className="w-full bg-[#080808] border border-white/10 rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-red-500/50 transition"
                                    >

                                        <option value="Low">
                                            Low
                                        </option>

                                        <option value="Medium">
                                            Medium
                                        </option>

                                        <option value="High">
                                            High
                                        </option>

                                        <option value="Emergency">
                                            Emergency
                                        </option>

                                    </select>

                                </div>

                            </div>

                        </div>

                    </section>


                    {/* =================================================
                        COMPLAINANT INFORMATION
                    ================================================= */}

                    <section className="bg-[#101010] border border-white/10 rounded-2xl p-5 sm:p-7">

                        <div className="flex items-center gap-3 mb-6">

                            <div className="w-9 h-9 rounded-lg bg-red-500/10 flex items-center justify-center">

                                <User
                                    size={18}
                                    className="text-red-500"
                                />

                            </div>

                            <div>

                                <h2 className="font-semibold text-lg">

                                    Complainant Information

                                </h2>

                                <p className="text-xs text-gray-500">

                                    Details of the person involved in the case

                                </p>

                            </div>

                        </div>


                        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">

                            {/* NAME */}

                            <div>

                                <label className="block text-sm text-gray-300 mb-2">

                                    Full Name

                                </label>

                                <div className="relative">

                                    <User
                                        size={17}
                                        className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-600"
                                    />

                                    <input
                                        type="text"
                                        name="complainantName"
                                        value={formData.complainantName}
                                        onChange={handleChange}
                                        placeholder="Full name"
                                        className="w-full bg-[#080808] border border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder:text-gray-600 outline-none focus:border-red-500/50 transition"
                                    />

                                </div>

                            </div>


                            {/* EMAIL */}

                            <div>

                                <label className="block text-sm text-gray-300 mb-2">

                                    Email

                                </label>

                                <div className="relative">

                                    <Mail
                                        size={17}
                                        className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-600"
                                    />

                                    <input
                                        type="email"
                                        name="complainantEmail"
                                        value={formData.complainantEmail}
                                        onChange={handleChange}
                                        placeholder="Email address"
                                        className="w-full bg-[#080808] border border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder:text-gray-600 outline-none focus:border-red-500/50 transition"
                                    />

                                </div>

                            </div>


                            {/* PHONE */}

                            <div>

                                <label className="block text-sm text-gray-300 mb-2">

                                    Phone

                                </label>

                                <div className="relative">

                                    <Phone
                                        size={17}
                                        className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-600"
                                    />

                                    <input
                                        type="tel"
                                        name="complainantPhone"
                                        value={formData.complainantPhone}
                                        onChange={handleChange}
                                        placeholder="Phone number"
                                        className="w-full bg-[#080808] border border-white/10 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder:text-gray-600 outline-none focus:border-red-500/50 transition"
                                    />

                                </div>

                            </div>

                        </div>

                    </section>


                    {/* =================================================
                        LOCATION
                    ================================================= */}

                    <section className="bg-[#101010] border border-white/10 rounded-2xl p-5 sm:p-7">

                        <div className="flex items-center gap-3 mb-6">

                            <div className="w-9 h-9 rounded-lg bg-red-500/10 flex items-center justify-center">

                                <MapPin
                                    size={18}
                                    className="text-red-500"
                                />

                            </div>

                            <div>

                                <h2 className="font-semibold text-lg">

                                    Case Location

                                </h2>

                                <p className="text-xs text-gray-500">

                                    Add the location related to this case

                                </p>

                            </div>

                        </div>


                        <div className="space-y-5">

                            {/* ADDRESS */}

                            <div>

                                <label className="block text-sm text-gray-300 mb-2">

                                    Address

                                </label>

                                <input
                                    type="text"
                                    name="address"
                                    value={formData.address}
                                    onChange={handleChange}
                                    placeholder="Enter case location address"
                                    className="w-full bg-[#080808] border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-gray-600 outline-none focus:border-red-500/50 transition"
                                />

                            </div>


                            {/* COORDINATES */}

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

                                <div>

                                    <label className="block text-sm text-gray-300 mb-2">

                                        Latitude

                                    </label>

                                    <input
                                        type="number"
                                        step="any"
                                        name="latitude"
                                        value={formData.latitude}
                                        onChange={handleChange}
                                        placeholder="e.g. 23.2599"
                                        className="w-full bg-[#080808] border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-gray-600 outline-none focus:border-red-500/50 transition"
                                    />

                                </div>


                                <div>

                                    <label className="block text-sm text-gray-300 mb-2">

                                        Longitude

                                    </label>

                                    <input
                                        type="number"
                                        step="any"
                                        name="longitude"
                                        value={formData.longitude}
                                        onChange={handleChange}
                                        placeholder="e.g. 77.4126"
                                        className="w-full bg-[#080808] border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-gray-600 outline-none focus:border-red-500/50 transition"
                                    />

                                </div>

                            </div>

                        </div>

                    </section>


                    {/* =================================================
                        EVIDENCE
                    ================================================= */}

                    <section className="bg-[#101010] border border-white/10 rounded-2xl p-5 sm:p-7">

                        <div className="flex items-center gap-3 mb-6">

                            <div className="w-9 h-9 rounded-lg bg-red-500/10 flex items-center justify-center">

                                <Upload
                                    size={18}
                                    className="text-red-500"
                                />

                            </div>

                            <div>

                                <h2 className="font-semibold text-lg">

                                    Evidence

                                </h2>

                                <p className="text-xs text-gray-500">

                                    Upload supporting documents, images or files

                                </p>

                            </div>

                        </div>


                        {/* UPLOAD BOX */}

                        <label className="block cursor-pointer">

                            <div className="border border-dashed border-white/15 hover:border-red-500/40 rounded-2xl p-8 text-center transition bg-[#080808]">

                                <Upload
                                    size={30}
                                    className="mx-auto text-gray-500 mb-3"
                                />

                                <p className="text-sm text-gray-300">

                                    Click to upload evidence

                                </p>

                                <p className="text-xs text-gray-600 mt-1">

                                    Maximum 5 files

                                </p>

                            </div>

                            <input
                                type="file"
                                multiple
                                onChange={handleFiles}
                                className="hidden"
                            />

                        </label>


                        {/* FILE LIST */}

                        {evidence.length > 0 && (

                            <div className="mt-5 space-y-2">

                                {evidence.map(
                                    (file, index) => (

                                        <div
                                            key={`${file.name}-${index}`}
                                            className="flex items-center justify-between gap-3 bg-[#080808] border border-white/10 rounded-xl px-4 py-3"
                                        >

                                            <div className="flex items-center gap-3 min-w-0">

                                                <FileText
                                                    size={18}
                                                    className="text-red-500 shrink-0"
                                                />

                                                <div className="min-w-0">

                                                    <p className="text-sm text-gray-200 truncate">

                                                        {file.name}

                                                    </p>

                                                    <p className="text-xs text-gray-600">

                                                        {(
                                                            file.size /
                                                            1024
                                                        ).toFixed(1)} KB

                                                    </p>

                                                </div>

                                            </div>


                                            <button
                                                type="button"
                                                onClick={() =>
                                                    removeFile(index)
                                                }
                                                className="p-2 rounded-lg hover:bg-red-500/10 text-gray-500 hover:text-red-500 transition shrink-0"
                                            >

                                                <X size={17} />

                                            </button>

                                        </div>

                                    )
                                )}

                            </div>

                        )}

                    </section>


                    {/* =================================================
                        ACTIONS
                    ================================================= */}

                    <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3">

                        <button
                            type="button"
                            onClick={() =>
                                navigate(
                                    "/lawyer-dashboard/cases"
                                )
                            }
                            disabled={loading}
                            className="px-6 py-3 rounded-xl border border-white/10 text-gray-400 hover:text-white hover:bg-white/5 transition"
                        >

                            Cancel

                        </button>


                        <button
                            type="submit"
                            disabled={loading}
                            className="flex items-center justify-center gap-2 px-7 py-3 rounded-xl bg-red-600 hover:bg-red-500 disabled:opacity-60 disabled:cursor-not-allowed font-medium transition"
                        >

                            {loading ? (
                                <>
                                    <Loader2
                                        size={18}
                                        className="animate-spin"
                                    />

                                    Creating Case...
                                </>
                            ) : (
                                <>
                                    <Save size={18} />

                                    Create Legal Case
                                </>
                            )}

                        </button>

                    </div>

                </div>

            </form>

        </div>
    );
};


export default LawyerCreateCase;