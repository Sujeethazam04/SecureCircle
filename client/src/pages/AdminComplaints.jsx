
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    Search,
    Filter,
    UserRound,
    MapPin,
    ShieldCheck,
    X,
    CheckCircle,
    Loader2,
    Scale
} from "lucide-react";
import { toast } from "react-hot-toast";

import {
    getPoliceComplaints,
    assignPolice,
    assignLawyer
} from "../services/complaintService";

import { getAllPoliceOfficers } from "../services/policeService";
import { getAllLawyers } from "../services/adminService";

function AdminComplaints() {
    const navigate = useNavigate();

    // DATA
    const [complaints, setComplaints] = useState([]);
    const [policeOfficers, setPoliceOfficers] = useState([]);
    const [lawyers, setLawyers] = useState([]);

    // LOADING
    const [loading, setLoading] = useState(true);
    const [officersLoading, setOfficersLoading] = useState(false);
    const [lawyersLoading, setLawyersLoading] = useState(false);
    const [assigning, setAssigning] = useState(false);

    // FILTERS
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("All");

    // ASSIGNMENT MODAL
    const [showAssignModal, setShowAssignModal] = useState(false);
    const [selectedComplaint, setSelectedComplaint] = useState(null);
    const [assignmentType, setAssignmentType] = useState("police");
    const [selectedOfficer, setSelectedOfficer] = useState("");
    const [selectedLawyer, setSelectedLawyer] = useState("");

    // =====================================================
    // LOAD COMPLAINTS
    // =====================================================
    const loadComplaints = async () => {
        try {
            setLoading(true);

            const response = await getPoliceComplaints();

            setComplaints(
                Array.isArray(response?.complaints)
                    ? response.complaints
                    : Array.isArray(response)
                      ? response
                      : []
            );
        } catch (error) {
            console.error("Failed to load complaints:", error);

            toast.error(
                error?.response?.data?.message ||
                "Failed to load complaints"
            );
        } finally {
            setLoading(false);
        }
    };

    // =====================================================
    // LOAD POLICE OFFICERS
    // =====================================================
    const loadPoliceOfficers = async () => {
        try {
            setOfficersLoading(true);

            const response = await getAllPoliceOfficers();

            const officers = Array.isArray(response?.officers)
                ? response.officers
                : Array.isArray(response?.policeOfficers)
                  ? response.policeOfficers
                  : Array.isArray(response)
                    ? response
                    : [];

            setPoliceOfficers(officers);
        } catch (error) {
            console.error("Failed to load police officers:", error);

            toast.error(
                error?.response?.data?.message ||
                "Failed to load police officers"
            );
        } finally {
            setOfficersLoading(false);
        }
    };

    // =====================================================
    // LOAD LAWYERS
    // =====================================================
    const loadLawyers = async () => {
        try {
            setLawyersLoading(true);

            const response = await getAllLawyers();

            setLawyers(
                Array.isArray(response?.lawyers)
                    ? response.lawyers
                    : []
            );
        } catch (error) {
            console.error("Failed to load lawyers:", error);

            toast.error(
                error?.response?.data?.message ||
                "Failed to load lawyers"
            );
        } finally {
            setLawyersLoading(false);
        }
    };

    // INITIAL LOAD
    useEffect(() => {
        loadComplaints();
    }, []);

    // =====================================================
    // APPROVED POLICE ONLY
    // A police profile is optional
    // =====================================================
    const approvedPoliceOfficers = policeOfficers.filter(
        (officer) =>
            officer.policeApprovalStatus === "Approved"
    );

    // =====================================================
    // OPEN POLICE MODAL
    // =====================================================
    const openPoliceModal = async (complaint) => {
        setSelectedComplaint(complaint);
        setAssignmentType("police");

        setSelectedOfficer(
            complaint?.assignedPolice?._id || ""
        );

        setSelectedLawyer("");
        setShowAssignModal(true);

        // Always refresh when opening to get the latest approvals.
        await loadPoliceOfficers();
    };

    // =====================================================
    // OPEN LAWYER MODAL
    // =====================================================
    const openLawyerModal = async (complaint) => {
        setSelectedComplaint(complaint);
        setAssignmentType("lawyer");

        setSelectedLawyer(
            complaint?.assignedLawyer?._id || ""
        );

        setSelectedOfficer("");
        setShowAssignModal(true);

        if (lawyers.length === 0) {
            await loadLawyers();
        }
    };

    // =====================================================
    // CLOSE MODAL
    // =====================================================
    const closeAssignModal = () => {
        if (assigning) return;

        setShowAssignModal(false);
        setSelectedComplaint(null);
        setAssignmentType("police");
        setSelectedOfficer("");
        setSelectedLawyer("");
    };

    // =====================================================
    // ASSIGN POLICE OFFICER
    // =====================================================
    const handleAssignOfficer = async () => {
        if (!selectedComplaint) {
            toast.error("Complaint not selected");
            return;
        }

        if (!selectedOfficer) {
            toast.error("Please select a police officer");
            return;
        }

        const officerIsApproved = approvedPoliceOfficers.some(
            (officer) => officer._id === selectedOfficer
        );

        if (!officerIsApproved) {
            toast.error(
                "Please select an approved police officer"
            );

            await loadPoliceOfficers();
            return;
        }

        try {
            setAssigning(true);

            await assignPolice(
                selectedComplaint._id,
                selectedOfficer
            );

            toast.success("Police officer assigned successfully");

            setShowAssignModal(false);
            setSelectedComplaint(null);
            setSelectedOfficer("");

            await loadComplaints();
        } catch (error) {
            console.error("Assign officer error:", error);

            toast.error(
                error?.response?.data?.message ||
                "Failed to assign police officer"
            );
        } finally {
            setAssigning(false);
        }
    };

    // =====================================================
    // ASSIGN LAWYER
    // =====================================================
    const handleAssignLawyer = async () => {
        if (!selectedComplaint) {
            toast.error("Complaint not selected");
            return;
        }

        if (!selectedLawyer) {
            toast.error("Please select a lawyer");
            return;
        }

        try {
            setAssigning(true);

            await assignLawyer(
                selectedComplaint._id,
                selectedLawyer
            );

            toast.success("Lawyer assigned successfully");

            setShowAssignModal(false);
            setSelectedComplaint(null);
            setSelectedLawyer("");

            await loadComplaints();
        } catch (error) {
            console.error("Assign lawyer error:", error);

            toast.error(
                error?.response?.data?.message ||
                "Failed to assign lawyer"
            );
        } finally {
            setAssigning(false);
        }
    };

    // =====================================================
    // FILTER COMPLAINTS
    // =====================================================
    const filteredComplaints = complaints.filter((complaint) => {
        const searchText = search.toLowerCase();

        const matchesSearch =
            (complaint?.title || "")
                .toLowerCase()
                .includes(searchText) ||
            (complaint?.description || "")
                .toLowerCase()
                .includes(searchText) ||
            (complaint?.category || "")
                .toLowerCase()
                .includes(searchText) ||
            (complaint?.user?.name || "")
                .toLowerCase()
                .includes(searchText) ||
            (complaint?.user?.email || "")
                .toLowerCase()
                .includes(searchText);

        const matchesStatus =
            statusFilter === "All" ||
            complaint?.status === statusFilter;

        return matchesSearch && matchesStatus;
    });

    // =====================================================
    // STATUS STYLES
    // =====================================================
    const getStatusStyle = (status) => {
        switch (status) {
            case "Pending":
                return "bg-yellow-500/10 text-yellow-400 border-yellow-500/20";
            case "Accepted":
                return "bg-blue-500/10 text-blue-400 border-blue-500/20";
            case "Under Investigation":
                return "bg-purple-500/10 text-purple-400 border-purple-500/20";
            case "Resolved":
                return "bg-green-500/10 text-green-400 border-green-500/20";
            case "Rejected":
                return "bg-red-500/10 text-red-400 border-red-500/20";
            default:
                return "bg-gray-500/10 text-gray-400 border-gray-500/20";
        }
    };

    // =====================================================
    // MAIN LOADING
    // =====================================================
    if (loading) {
        return (
            <div className="min-h-screen bg-[#020617] flex items-center justify-center text-white">
                <div className="text-center">
                    <Loader2
                        size={40}
                        className="animate-spin mx-auto text-red-500 mb-4"
                    />
                    <p className="text-gray-400">
                        Loading complaints...
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#020617] text-white p-4 md:p-8">
            <div className="max-w-7xl mx-auto">
                {/* HEADER */}
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
                    <div>
                        <p className="text-red-500 text-sm font-semibold uppercase tracking-wider">
                            Admin Panel
                        </p>
                        <h1 className="text-3xl md:text-4xl font-bold mt-1">
                            Complaint Management
                        </h1>
                        <p className="text-gray-400 mt-2">
                            Manage complaints, police officers and legal assignments.
                        </p>
                    </div>

                    <button
                        onClick={() => navigate("/admin-dashboard")}
                        className="px-5 py-3 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition"
                    >
                        Back to Dashboard
                    </button>
                </div>

                {/* FILTER BAR */}
                <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-4 mb-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="relative">
                            <Search
                                size={19}
                                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
                            />
                            <input
                                type="text"
                                value={search}
                                onChange={(event) =>
                                    setSearch(event.target.value)
                                }
                                placeholder="Search complaints..."
                                className="w-full bg-[#0f172a] border border-white/10 rounded-xl py-3 pl-11 pr-4 outline-none focus:border-red-500/50 transition"
                            />
                        </div>

                        <div className="relative">
                            <Filter
                                size={18}
                                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
                            />
                            <select
                                value={statusFilter}
                                onChange={(event) =>
                                    setStatusFilter(event.target.value)
                                }
                                className="w-full bg-[#0f172a] border border-white/10 rounded-xl py-3 pl-11 pr-4 outline-none focus:border-red-500/50 appearance-none"
                            >
                                <option value="All">All Status</option>
                                <option value="Pending">Pending</option>
                                <option value="Accepted">Accepted</option>
                                <option value="Under Investigation">
                                    Under Investigation
                                </option>
                                <option value="Resolved">Resolved</option>
                                <option value="Rejected">Rejected</option>
                            </select>
                        </div>
                    </div>
                </div>

                {/* COUNT */}
                <div className="mb-4 text-sm text-gray-400">
                    Showing{" "}
                    <span className="text-white font-semibold">
                        {filteredComplaints.length}
                    </span>{" "}
                    complaints
                </div>

                {/* COMPLAINT LIST */}
                {filteredComplaints.length === 0 ? (
                    <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-12 text-center">
                        <ShieldCheck
                            size={45}
                            className="mx-auto text-gray-600 mb-4"
                        />
                        <h2 className="text-xl font-semibold">
                            No complaints found
                        </h2>
                        <p className="text-gray-500 mt-2">
                            Try changing your search or filter.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {filteredComplaints.map((complaint) => (
                            <div
                                key={complaint._id}
                                className="bg-white/[0.03] border border-white/10 rounded-2xl p-5 hover:border-white/20 transition"
                            >
                                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
                                    {/* COMPLAINT INFO */}
                                    <div className="flex-1">
                                        <div className="flex flex-wrap items-center gap-3 mb-2">
                                            <h2 className="text-lg font-semibold">
                                                {complaint.title}
                                            </h2>
                                            <span
                                                className={`px-3 py-1 text-xs rounded-full border ${getStatusStyle(
                                                    complaint.status
                                                )}`}
                                            >
                                                {complaint.status}
                                            </span>
                                        </div>

                                        <p className="text-gray-400 text-sm line-clamp-2">
                                            {complaint.description}
                                        </p>

                                        <div className="flex flex-wrap gap-4 mt-4 text-sm text-gray-500">
                                            <span>
                                                Category:{" "}
                                                <span className="text-gray-300">
                                                    {complaint.category}
                                                </span>
                                            </span>

                                            {complaint.priority && (
                                                <span>
                                                    Priority:{" "}
                                                    <span className="text-gray-300">
                                                        {complaint.priority}
                                                    </span>
                                                </span>
                                            )}

                                            {complaint.user?.name && (
                                                <span>
                                                    User:{" "}
                                                    <span className="text-gray-300">
                                                        {complaint.user.name}
                                                    </span>
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    {/* ASSIGNMENT STATUS */}
                                    <div className="lg:w-80 space-y-3">
                                        {complaint.assignedPolice ? (
                                            <div className="bg-green-500/5 border border-green-500/20 rounded-xl p-4">
                                                <div className="flex items-center gap-2 mb-2">
                                                    <CheckCircle
                                                        size={17}
                                                        className="text-green-400"
                                                    />
                                                    <span className="text-sm text-green-400 font-medium">
                                                        Assigned Officer
                                                    </span>
                                                </div>
                                                <p className="font-semibold">
                                                    {complaint.assignedPolice.name}
                                                </p>
                                                <p className="text-xs text-gray-500 mt-1">
                                                    {complaint.assignedPolice.email}
                                                </p>
                                            </div>
                                        ) : (
                                            <div className="bg-yellow-500/5 border border-yellow-500/20 rounded-xl p-4">
                                                <div className="flex items-center gap-2">
                                                    <UserRound
                                                        size={17}
                                                        className="text-yellow-400"
                                                    />
                                                    <span className="text-sm text-yellow-400">
                                                        No officer assigned
                                                    </span>
                                                </div>
                                            </div>
                                        )}

                                        {complaint.assignedLawyer ? (
                                            <div className="bg-purple-500/5 border border-purple-500/20 rounded-xl p-4">
                                                <div className="flex items-center gap-2 mb-2">
                                                    <Scale
                                                        size={17}
                                                        className="text-purple-400"
                                                    />
                                                    <span className="text-sm text-purple-400 font-medium">
                                                        Assigned Lawyer
                                                    </span>
                                                </div>
                                                <p className="font-semibold">
                                                    {complaint.assignedLawyer.name}
                                                </p>
                                                <p className="text-xs text-gray-500 mt-1">
                                                    {complaint.assignedLawyer.email}
                                                </p>
                                            </div>
                                        ) : (
                                            <div className="bg-purple-500/5 border border-purple-500/20 rounded-xl p-4">
                                                <div className="flex items-center gap-2">
                                                    <Scale
                                                        size={17}
                                                        className="text-purple-400"
                                                    />
                                                    <span className="text-sm text-purple-400">
                                                        No lawyer assigned
                                                    </span>
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    {/* ACTIONS */}
                                    <div className="flex flex-col sm:flex-row lg:flex-col gap-2">
                                        <button
                                            onClick={() =>
                                                navigate(
                                                    `/complaints/${complaint._id}`
                                                )
                                            }
                                            className="px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition text-sm"
                                        >
                                            View Complaint
                                        </button>

                                        <button
                                            onClick={() =>
                                                openPoliceModal(complaint)
                                            }
                                            className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 transition text-sm font-medium flex items-center justify-center gap-2"
                                        >
                                            <UserRound size={16} />
                                            {complaint.assignedPolice
                                                ? "Reassign Officer"
                                                : "Assign Officer"}
                                        </button>

                                        <button
                                            onClick={() =>
                                                openLawyerModal(complaint)
                                            }
                                            className="px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 transition text-sm font-medium flex items-center justify-center gap-2"
                                        >
                                            <Scale size={16} />
                                            {complaint.assignedLawyer
                                                ? "Reassign Lawyer"
                                                : "Assign Lawyer"}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* ASSIGNMENT MODAL */}
            {showAssignModal && (
                <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="w-full max-w-2xl bg-[#0b1120] border border-white/10 rounded-2xl shadow-2xl overflow-hidden">
                        {/* MODAL HEADER */}
                        <div className="flex items-center justify-between p-5 border-b border-white/10">
                            <div>
                                <div className="flex items-center gap-2">
                                    {assignmentType === "police" ? (
                                        <UserRound
                                            size={21}
                                            className="text-red-400"
                                        />
                                    ) : (
                                        <Scale
                                            size={21}
                                            className="text-purple-400"
                                        />
                                    )}
                                    <h2 className="text-xl font-bold">
                                        {assignmentType === "police"
                                            ? "Assign Police Officer"
                                            : "Assign Lawyer"}
                                    </h2>
                                </div>

                                <p className="text-sm text-gray-500 mt-1">
                                    {assignmentType === "police"
                                        ? "Select an approved police officer for this complaint."
                                        : "Select a lawyer for this complaint."}
                                </p>
                            </div>

                            <button
                                onClick={closeAssignModal}
                                disabled={assigning}
                                className="p-2 rounded-lg hover:bg-white/10 transition"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {/* COMPLAINT INFO */}
                        <div className="p-5 border-b border-white/10">
                            <div className="bg-white/[0.03] rounded-xl p-4">
                                <p className="text-xs text-gray-500 uppercase">
                                    Complaint
                                </p>
                                <h3 className="font-semibold mt-1">
                                    {selectedComplaint?.title}
                                </h3>
                                <p className="text-sm text-gray-500 mt-1">
                                    {selectedComplaint?.category}
                                </p>
                            </div>
                        </div>

                        {/* POLICE LIST */}
                        {assignmentType === "police" && (
                            <div className="p-5 max-h-[55vh] overflow-y-auto">
                                {officersLoading ? (
                                    <div className="py-10 text-center">
                                        <Loader2
                                            size={32}
                                            className="animate-spin mx-auto text-red-500 mb-3"
                                        />
                                        <p className="text-gray-500">
                                            Loading police officers...
                                        </p>
                                    </div>
                                ) : approvedPoliceOfficers.length === 0 ? (
                                    <div className="py-10 text-center">
                                        <UserRound
                                            size={40}
                                            className="mx-auto text-gray-600 mb-3"
                                        />
                                        <p className="text-gray-400">
                                            No approved police officers available.
                                        </p>
                                        <p className="text-gray-500 text-sm mt-2">
                                            Approve a police account from the Admin Dashboard first.
                                        </p>
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        {approvedPoliceOfficers.map((officer) => {
                                            const profile = officer.policeProfile;
                                            const isSelected =
                                                selectedOfficer === officer._id;

                                            return (
                                                <button
                                                    key={officer._id}
                                                    type="button"
                                                    onClick={() =>
                                                        setSelectedOfficer(
                                                            officer._id
                                                        )
                                                    }
                                                    className={`w-full text-left p-4 rounded-xl border transition ${
                                                        isSelected
                                                            ? "border-red-500 bg-red-500/10"
                                                            : "border-white/10 bg-white/[0.02] hover:border-white/20"
                                                    }`}
                                                >
                                                    <div className="flex items-start gap-4">
                                                        <div className="w-11 h-11 rounded-full bg-red-500/10 flex items-center justify-center shrink-0">
                                                            <UserRound
                                                                size={20}
                                                                className="text-red-400"
                                                            />
                                                        </div>

                                                        <div className="flex-1 min-w-0">
                                                            <div className="flex flex-wrap items-center gap-2">
                                                                <h3 className="font-semibold">
                                                                    {officer.name}
                                                                </h3>
                                                                <span className="text-[10px] px-2 py-1 rounded-full bg-green-500/10 text-green-400 border border-green-500/20">
                                                                    Approved
                                                                </span>
                                                            </div>

                                                            <p className="text-sm text-gray-500 mt-1">
                                                                {officer.email}
                                                            </p>

                                                            <div className="flex flex-wrap gap-3 mt-3 text-xs text-gray-400">
                                                                {profile?.stationName && (
                                                                    <span className="flex items-center gap-1">
                                                                        <ShieldCheck size={13} />
                                                                        {profile.stationName}
                                                                    </span>
                                                                )}

                                                                {profile?.city && (
                                                                    <span className="flex items-center gap-1">
                                                                        <MapPin size={13} />
                                                                        {profile.city}
                                                                    </span>
                                                                )}

                                                                {profile?.badgeNumber && (
                                                                    <span>
                                                                        Badge: {profile.badgeNumber}
                                                                    </span>
                                                                )}
                                                            </div>

                                                            {profile?.assignedArea && (
                                                                <p className="text-xs text-gray-500 mt-2">
                                                                    Area: {profile.assignedArea}
                                                                </p>
                                                            )}

                                                            {!officer.hasPoliceProfile && (
                                                                <p className="text-xs text-amber-400 mt-2">
                                                                    Profile details not added yet
                                                                </p>
                                                            )}
                                                        </div>

                                                        <div
                                                            className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                                                                isSelected
                                                                    ? "border-red-500 bg-red-500"
                                                                    : "border-gray-600"
                                                            }`}
                                                        >
                                                            {isSelected && (
                                                                <CheckCircle
                                                                    size={14}
                                                                    className="text-white"
                                                                />
                                                            )}
                                                        </div>
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* LAWYER LIST */}
                        {assignmentType === "lawyer" && (
                            <div className="p-5 max-h-[55vh] overflow-y-auto">
                                {lawyersLoading ? (
                                    <div className="py-10 text-center">
                                        <Loader2
                                            size={32}
                                            className="animate-spin mx-auto text-purple-500 mb-3"
                                        />
                                        <p className="text-gray-500">
                                            Loading lawyers...
                                        </p>
                                    </div>
                                ) : lawyers.length === 0 ? (
                                    <div className="py-10 text-center">
                                        <Scale
                                            size={40}
                                            className="mx-auto text-gray-600 mb-3"
                                        />
                                        <p className="text-gray-400">
                                            No lawyers found.
                                        </p>
                                        <p className="text-gray-600 text-sm mt-2">
                                            Create a lawyer account first.
                                        </p>
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        {lawyers.map((lawyer) => {
                                            const isSelected =
                                                selectedLawyer === lawyer._id;

                                            return (
                                                <button
                                                    key={lawyer._id}
                                                    type="button"
                                                    onClick={() =>
                                                        setSelectedLawyer(
                                                            lawyer._id
                                                        )
                                                    }
                                                    className={`w-full text-left p-4 rounded-xl border transition ${
                                                        isSelected
                                                            ? "border-purple-500 bg-purple-500/10"
                                                            : "border-white/10 bg-white/[0.02] hover:border-white/20"
                                                    }`}
                                                >
                                                    <div className="flex items-start gap-4">
                                                        <div className="w-11 h-11 rounded-full bg-purple-500/10 flex items-center justify-center shrink-0">
                                                            <Scale
                                                                size={20}
                                                                className="text-purple-400"
                                                            />
                                                        </div>

                                                        <div className="flex-1 min-w-0">
                                                            <h3 className="font-semibold">
                                                                {lawyer.name}
                                                            </h3>
                                                            <p className="text-sm text-gray-500 mt-1">
                                                                {lawyer.email}
                                                            </p>
                                                            {lawyer.phone && (
                                                                <p className="text-xs text-gray-500 mt-2">
                                                                    Phone: {lawyer.phone}
                                                                </p>
                                                            )}
                                                        </div>

                                                        <div
                                                            className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                                                                isSelected
                                                                    ? "border-purple-500 bg-purple-500"
                                                                    : "border-gray-600"
                                                            }`}
                                                        >
                                                            {isSelected && (
                                                                <CheckCircle
                                                                    size={14}
                                                                    className="text-white"
                                                                />
                                                            )}
                                                        </div>
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* MODAL FOOTER */}
                        <div className="p-5 border-t border-white/10 flex justify-end gap-3">
                            <button
                                onClick={closeAssignModal}
                                disabled={assigning}
                                className="px-5 py-2.5 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition"
                            >
                                Cancel
                            </button>

                            {assignmentType === "police" ? (
                                <button
                                    onClick={handleAssignOfficer}
                                    disabled={
                                        assigning ||
                                        !selectedOfficer ||
                                        officersLoading
                                    }
                                    className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 disabled:opacity-50 disabled:cursor-not-allowed transition font-medium flex items-center gap-2"
                                >
                                    {assigning ? (
                                        <>
                                            <Loader2
                                                size={17}
                                                className="animate-spin"
                                            />
                                            Assigning...
                                        </>
                                    ) : (
                                        <>
                                            <UserRound size={17} />
                                            Assign Officer
                                        </>
                                    )}
                                </button>
                            ) : (
                                <button
                                    onClick={handleAssignLawyer}
                                    disabled={assigning || !selectedLawyer}
                                    className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 disabled:cursor-not-allowed transition font-medium flex items-center gap-2"
                                >
                                    {assigning ? (
                                        <>
                                            <Loader2
                                                size={17}
                                                className="animate-spin"
                                            />
                                            Assigning...
                                        </>
                                    ) : (
                                        <>
                                            <Scale size={17} />
                                            Assign Lawyer
                                        </>
                                    )}
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default AdminComplaints;
