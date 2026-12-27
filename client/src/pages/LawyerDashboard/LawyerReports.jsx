import React, { useEffect, useState } from "react";

import {
    AlertCircle,
    CheckCircle2,
    Clock3,
    Download,
    FileText,
    Loader2,
    Search,
    Send,
    UserCircle
} from "lucide-react";

import { toast } from "react-hot-toast";

import api from "../../api/axios";

import { downloadLegalReportPdf } from "../../services/complaintService";


// =====================================================
// LAWYER REPORTS
// =====================================================

const LawyerReports = () => {

    // =================================================
    // STATES
    // =================================================

    const [cases, setCases] = useState([]);

    const [loading, setLoading] =
        useState(true);

    const [searchTerm, setSearchTerm] =
        useState("");

    const [downloadingId, setDownloadingId] =
        useState(null);


    // =================================================
    // FETCH CASES
    // =================================================

    const fetchReports = async () => {

        try {

            setLoading(true);


            const response =
                await api.get(
                    "/lawyer-cases"
                );


            const data =
                response.data?.cases ||
                response.data ||
                [];


            setCases(
                Array.isArray(data)
                    ? data
                    : []
            );

        } catch (error) {

            console.error(
                "Lawyer reports fetch error:",
                error
            );

            toast.error(
                error.response?.data?.message ||
                "Unable to load legal reports."
            );

        } finally {

            setLoading(false);

        }

    };


    // =================================================
    // INITIAL LOAD
    // =================================================

    useEffect(() => {

        fetchReports();

    }, []);


    // =================================================
    // REPORT CASES
    // =================================================

    const reportCases =
        cases.filter(
            (caseItem) =>
                caseItem.lawyerReport
        );


    // =================================================
    // SEARCH
    // =================================================

    const filteredReports =
        reportCases.filter(
            (caseItem) => {

                const search =
                    searchTerm
                        .toLowerCase()
                        .trim();


                const title =
                    caseItem.title ||
                    "";


                const category =
                    caseItem.category ||
                    "";


                const client =
                    caseItem.user?.name ||
                    caseItem.user?.fullName ||
                    caseItem.complainant?.name ||
                    caseItem.complainant?.fullName ||
                    "";


                return (

                    title
                        .toLowerCase()
                        .includes(search)

                    ||

                    category
                        .toLowerCase()
                        .includes(search)

                    ||

                    client
                        .toLowerCase()
                        .includes(search)

                );

            }
        );


    // =================================================
    // REPORT STATUS
    // =================================================

    const getReportStatus = (caseItem) => {

        const report =
            caseItem.lawyerReport;


        if (
            report?.sentToUser
        ) {

            return {
                label: "Sent to Client",
                icon: Send,
                className:
                    "bg-green-500/10 text-green-400 border-green-500/20"
            };

        }


        if (
            report?.approvedByLawyer
        ) {

            return {
                label: "Approved",
                icon: CheckCircle2,
                className:
                    "bg-blue-500/10 text-blue-400 border-blue-500/20"
            };

        }


        return {
            label: "Draft",
            icon: Clock3,
            className:
                "bg-yellow-500/10 text-yellow-400 border-yellow-500/20"
        };

    };


    // =================================================
    // DOWNLOAD PDF
    // =================================================

    const handleDownload = async (
        caseItem
    ) => {

        try {

            setDownloadingId(
                caseItem._id
            );


            const response =
                await downloadLegalReportPdf(
                    caseItem._id
                );


            const blob =
                new Blob(
                    [response.data],
                    {
                        type:
                            "application/pdf"
                    }
                );


            const url =
                window.URL.createObjectURL(
                    blob
                );


            const link =
                document.createElement(
                    "a"
                );


            link.href = url;


            link.download =
                `SecureCircle-Legal-Report-${caseItem._id.slice(-8)}.pdf`;


            document.body.appendChild(
                link
            );


            link.click();


            document.body.removeChild(
                link
            );


            window.URL.revokeObjectURL(
                url
            );


            toast.success(
                "Legal report downloaded."
            );

        } catch (error) {

            console.error(
                "PDF download error:",
                error
            );


            toast.error(
                error.response?.data?.message ||
                "Unable to download legal report."
            );

        } finally {

            setDownloadingId(null);

        }

    };


    // =================================================
    // CLIENT NAME
    // =================================================

    const getClientName = (
        caseItem
    ) => {

        const user =
            caseItem.user ||
            caseItem.complainant;


        return (
            user?.name ||
            user?.fullName ||
            "Unknown Client"
        );

    };


    // =================================================
    // REPORT PREVIEW
    // =================================================

    const getReportPreview = (
        report
    ) => {

        if (!report) {
            return "No report available.";
        }


        if (typeof report === "string") {
            return report;
        }


        return (
            report.summary ||
            report.content ||
            report.description ||
            report.report ||
            "Legal report prepared for this case."
        );

    };


    // =================================================
    // MAIN UI
    // =================================================

    return (

        <div className="min-h-screen bg-[#080808] text-white">

            <div className="max-w-7xl mx-auto">


                {/* ===================================== */}
                {/* HEADER */}
                {/* ===================================== */}

                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5 mb-8">


                    <div>

                        <div className="flex items-center gap-2 mb-2">

                            <FileText
                                size={18}
                                className="text-red-500"
                            />

                            <span className="text-xs uppercase tracking-[0.2em] text-red-500 font-medium">
                                Lawyer Portal
                            </span>

                        </div>


                        <h1 className="text-2xl md:text-3xl font-bold">
                            Legal Reports
                        </h1>


                        <p className="text-sm text-gray-500 mt-2">
                            Review, manage and download legal reports for your cases.
                        </p>

                    </div>


                    {/* REPORT COUNT */}

                    <div className="px-4 py-3 rounded-xl bg-[#111111] border border-white/10">

                        <p className="text-xs text-gray-500">
                            Total Reports
                        </p>

                        <p className="text-xl font-bold text-white mt-1">
                            {reportCases.length}
                        </p>

                    </div>

                </div>


                {/* ===================================== */}
                {/* SEARCH */}
                {/* ===================================== */}

                <div className="mb-6">

                    <div className="relative max-w-md">

                        <Search
                            size={18}
                            className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-600"
                        />


                        <input
                            type="text"
                            value={searchTerm}
                            onChange={(event) =>
                                setSearchTerm(
                                    event.target.value
                                )
                            }
                            placeholder="Search reports..."
                            className="w-full pl-11 pr-4 py-3 rounded-xl bg-[#111111] border border-white/10 text-sm text-white placeholder:text-gray-600 outline-none focus:border-red-500/40 transition"
                        />

                    </div>

                </div>


                {/* ===================================== */}
                {/* LOADING */}
                {/* ===================================== */}

                {loading ? (

                    <div className="min-h-[350px] flex items-center justify-center">

                        <div className="text-center">

                            <Loader2
                                size={32}
                                className="mx-auto text-red-500 animate-spin"
                            />

                            <p className="text-sm text-gray-500 mt-3">
                                Loading legal reports...
                            </p>

                        </div>

                    </div>

                ) : filteredReports.length === 0 ? (

                    /* ================================= */
                    /* EMPTY */
                    /* ================================= */

                    <div className="bg-[#111111] border border-white/10 rounded-2xl py-16 text-center">

                        <FileText
                            size={34}
                            className="mx-auto text-gray-600"
                        />


                        <h3 className="text-base font-semibold text-white mt-5">

                            {searchTerm
                                ? "No reports found"
                                : "No legal reports yet"}

                        </h3>


                        <p className="text-xs text-gray-500 mt-2 px-4">

                            {searchTerm
                                ? "Try a different search term."
                                : "Legal reports will appear here when they are created for your cases."}

                        </p>

                    </div>

                ) : (

                    /* ================================= */
                    /* REPORT LIST */
                    /* ================================= */

                    <div className="space-y-4">

                        {filteredReports.map(
                            (caseItem) => {

                                const reportStatus =
                                    getReportStatus(
                                        caseItem
                                    );


                                const StatusIcon =
                                    reportStatus.icon;


                                return (

                                    <div
                                        key={
                                            caseItem._id
                                        }
                                        className="bg-[#111111] border border-white/10 rounded-2xl p-5 md:p-6 hover:border-red-500/20 transition-all duration-300"
                                    >


                                        {/* ============================= */}
                                        {/* TOP */}
                                        {/* ============================= */}

                                        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">


                                            {/* CASE INFO */}

                                            <div className="flex gap-4 min-w-0">


                                                {/* ICON */}

                                                <div className="w-12 h-12 shrink-0 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center">

                                                    <FileText
                                                        size={21}
                                                        className="text-red-500"
                                                    />

                                                </div>


                                                {/* DETAILS */}

                                                <div className="min-w-0">

                                                    <h2 className="text-base font-semibold text-white truncate">

                                                        {caseItem.title ||
                                                            "Untitled Case"}

                                                    </h2>


                                                    <p className="text-xs text-gray-500 mt-1">

                                                        Case #
                                                        {caseItem._id?.slice(
                                                            -8
                                                        )}

                                                    </p>


                                                    <div className="flex flex-wrap items-center gap-2 mt-3">

                                                        <span className="px-2.5 py-1 rounded-lg bg-white/[0.04] border border-white/10 text-[11px] text-gray-400">

                                                            {caseItem.category ||
                                                                "Legal Case"}

                                                        </span>


                                                        <span
                                                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] border ${reportStatus.className}`}
                                                        >

                                                            <StatusIcon
                                                                size={12}
                                                            />

                                                            {
                                                                reportStatus.label
                                                            }

                                                        </span>

                                                    </div>

                                                </div>

                                            </div>


                                            {/* ACTIONS */}

                                            <div className="flex flex-wrap gap-2 shrink-0">


                                                {/* DOWNLOAD */}

                                                {caseItem.lawyerReport
                                                    ?.approvedByLawyer &&
                                                    caseItem.lawyerReport
                                                        ?.sentToUser && (

                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                handleDownload(
                                                                    caseItem
                                                                )
                                                            }
                                                            disabled={
                                                                downloadingId ===
                                                                caseItem._id
                                                            }
                                                            className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-400 hover:bg-red-500/20 transition disabled:opacity-50"
                                                        >

                                                            {downloadingId ===
                                                            caseItem._id ? (

                                                                <Loader2
                                                                    size={15}
                                                                    className="animate-spin"
                                                                />

                                                            ) : (

                                                                <Download
                                                                    size={15}
                                                                />

                                                            )}

                                                            {downloadingId ===
                                                            caseItem._id
                                                                ? "Downloading..."
                                                                : "Download PDF"}

                                                        </button>

                                                    )}

                                            </div>

                                        </div>


                                        {/* ============================= */}
                                        {/* CLIENT */}
                                        {/* ============================= */}

                                        <div className="mt-5 pt-5 border-t border-white/[0.06] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">


                                            <div className="flex items-center gap-3">

                                                <div className="w-9 h-9 rounded-lg bg-white/[0.04] border border-white/10 flex items-center justify-center">

                                                    <UserCircle
                                                        size={18}
                                                        className="text-gray-400"
                                                    />

                                                </div>


                                                <div>

                                                    <p className="text-[10px] uppercase tracking-wider text-gray-600">
                                                        Client
                                                    </p>

                                                    <p className="text-xs text-gray-300 mt-0.5">
                                                        {getClientName(
                                                            caseItem
                                                        )}
                                                    </p>

                                                </div>

                                            </div>


                                            <div className="text-left sm:text-right">

                                                <p className="text-[10px] uppercase tracking-wider text-gray-600">
                                                    Report
                                                </p>

                                                <p className="text-xs text-gray-400 mt-0.5">
                                                    {caseItem.lawyerReport
                                                        ?.approvedByLawyer
                                                        ? "Approved"
                                                        : "Draft"}
                                                </p>

                                            </div>

                                        </div>


                                        {/* ============================= */}
                                        {/* REPORT PREVIEW */}
                                        {/* ============================= */}

                                        <div className="mt-5">

                                            <p className="text-[10px] uppercase tracking-wider text-gray-600 mb-2">
                                                Report Preview
                                            </p>


                                            <div className="p-4 rounded-xl bg-white/[0.025] border border-white/[0.06]">

                                                <p className="text-xs leading-relaxed text-gray-400 line-clamp-3">

                                                    {getReportPreview(
                                                        caseItem.lawyerReport
                                                    )}

                                                </p>

                                            </div>

                                        </div>


                                        {/* ============================= */}
                                        {/* REPORT INFO */}
                                        {/* ============================= */}

                                        <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3">


                                            <div className="p-3 rounded-xl bg-white/[0.025] border border-white/[0.06]">

                                                <p className="text-[10px] text-gray-600 uppercase tracking-wider">
                                                    Approval
                                                </p>

                                                <p className="text-xs text-gray-300 mt-1">

                                                    {caseItem.lawyerReport
                                                        ?.approvedByLawyer
                                                        ? "Approved"
                                                        : "Pending"}

                                                </p>

                                            </div>


                                            <div className="p-3 rounded-xl bg-white/[0.025] border border-white/[0.06]">

                                                <p className="text-[10px] text-gray-600 uppercase tracking-wider">
                                                    Delivery
                                                </p>

                                                <p className="text-xs text-gray-300 mt-1">

                                                    {caseItem.lawyerReport
                                                        ?.sentToUser
                                                        ? "Sent to Client"
                                                        : "Not Sent"}

                                                </p>

                                            </div>


                                            <div className="p-3 rounded-xl bg-white/[0.025] border border-white/[0.06]">

                                                <p className="text-[10px] text-gray-600 uppercase tracking-wider">
                                                    Case Status
                                                </p>

                                                <p className="text-xs text-gray-300 mt-1">

                                                    {caseItem.status ||
                                                        "Pending"}

                                                </p>

                                            </div>

                                        </div>

                                    </div>

                                );

                            }
                        )}

                    </div>

                )}

            </div>

        </div>

    );

};


export default LawyerReports;