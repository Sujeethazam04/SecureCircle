import React, { useEffect, useState } from "react";

import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  HeartPulse,
  Hospital,
  Loader2,
  Stethoscope,
  Trash2,
} from "lucide-react";

import { toast } from "react-hot-toast";

import api from "../../api/axios";

import socket from "../../services/socket";


const HospitalCases = () => {

  const [cases, setCases] = useState([]);

  const [loading, setLoading] = useState(true);

  const [downloadingId, setDownloadingId] = useState(null);

  const [deletingId, setDeletingId] = useState(null);


  // =====================================================
  // FETCH USER HOSPITAL CASES
  // =====================================================

  const fetchHospitalCases = async () => {

    try {

      setLoading(true);

      const response = await api.get(
        "/hospital/user-cases"
      );

      console.log(
        "USER HOSPITAL CASES:",
        response.data
      );

      const caseData =
        response.data?.cases || [];

      setCases(caseData);

    } catch (error) {

      console.error(
        "FETCH USER HOSPITAL CASES ERROR:",
        error
      );

      toast.error(
        error?.response?.data?.message ||
          "Failed to fetch hospital cases"
      );

    } finally {

      setLoading(false);

    }

  };


  // =====================================================
  // INITIAL LOAD
  // =====================================================

  useEffect(() => {

    fetchHospitalCases();

  }, []);


  // =====================================================
  // REAL-TIME HOSPITAL CASE STATUS
  // =====================================================

  useEffect(() => {

    const handleHospitalNotification = (
      notification
    ) => {

      console.log(
        "🔔 Hospital case notification:",
        notification
      );


      if (
        notification?.type !==
        "hospital_case"
      ) {
        return;
      }


      const caseId =
        notification?.caseId;

      const newStatus =
        notification?.status;


      if (!caseId || !newStatus) {
        return;
      }


      // =================================================
      // UPDATE CASE STATUS WITHOUT REFRESH
      // =================================================

      setCases((previousCases) => {

        return previousCases.map(
          (hospitalCase) => {

            if (
              String(hospitalCase._id) ===
              String(caseId)
            ) {

              return {
                ...hospitalCase,

                status: newStatus,

                ...(newStatus === "Resolved"
                  ? {
                      resolvedAt:
                        new Date().toISOString(),
                    }
                  : {}),
              };

            }

            return hospitalCase;

          }
        );

      });


      // =================================================
      // STATUS TOAST
      // =================================================

      switch (newStatus) {

        case "Accepted":

          toast.success(
            "Hospital has accepted your case."
          );

          break;


        case "Treatment":

          toast.success(
            "Hospital treatment has started."
          );

          break;


        case "Resolved":

          toast.success(
            "Hospital case has been resolved. Medical report is now available."
          );


          setTimeout(() => {

            fetchHospitalCases();

          }, 500);

          break;


        case "Rejected":

          toast.error(
            "Hospital has rejected your case."
          );

          break;


        default:

          break;

      }

    };


    socket.on(
      "newNotification",
      handleHospitalNotification
    );


    return () => {

      socket.off(
        "newNotification",
        handleHospitalNotification
      );

    };

  }, []);


  // =====================================================
  // DOWNLOAD MEDICAL REPORT
  // =====================================================

  const downloadMedicalReport = async (
    caseId
  ) => {

    try {

      setDownloadingId(caseId);


      const response = await api.get(
        `/hospital-report/cases/${caseId}/pdf`,
        {
          responseType: "blob",
        }
      );


      const blob = new Blob(
        [response.data],
        {
          type: "application/pdf",
        }
      );


      const url =
        window.URL.createObjectURL(blob);


      const link =
        document.createElement("a");


      link.href = url;


      link.download =
        `SecureCircle-Medical-Report-${caseId}.pdf`;


      document.body.appendChild(link);

      link.click();

      document.body.removeChild(link);


      window.URL.revokeObjectURL(url);


      toast.success(
        "Medical report downloaded successfully"
      );

    } catch (error) {

      console.error(
        "DOWNLOAD MEDICAL REPORT ERROR:",
        error
      );


      toast.error(
        error?.response?.data?.message ||
          "Failed to download medical report"
      );

    } finally {

      setDownloadingId(null);

    }

  };


  // =====================================================
  // DELETE MEDICAL REPORT
  // =====================================================

  const deleteMedicalReport = async (
    caseId
  ) => {

    const confirmed =
      window.confirm(
        "Are you sure you want to delete this medical report?\n\nThe hospital case history will remain available, but the medical report PDF will no longer be accessible."
      );


    if (!confirmed) {
      return;
    }


    try {

      setDeletingId(caseId);


      const response = await api.delete(
        `/hospital-report/cases/${caseId}`
      );


      console.log(
        "DELETE MEDICAL REPORT:",
        response.data
      );


      // =================================================
      // UPDATE LOCAL CASE
      // =================================================

      setCases((previousCases) => {

        return previousCases.map(
          (hospitalCase) => {

            if (
              String(hospitalCase._id) ===
              String(caseId)
            ) {

              return {
                ...hospitalCase,
                reportDeleted: true,
                reportDeletedAt:
                  new Date().toISOString(),
              };

            }

            return hospitalCase;

          }
        );

      });


      toast.success(
        "Medical report deleted successfully"
      );

    } catch (error) {

      console.error(
        "DELETE MEDICAL REPORT ERROR:",
        error
      );


      toast.error(
        error?.response?.data?.message ||
          "Failed to delete medical report"
      );

    } finally {

      setDeletingId(null);

    }

  };


  // =====================================================
  // STATUS CONFIG
  // =====================================================

  const getStatusConfig = (
    status
  ) => {

    switch (status) {

      case "Pending":

        return {
          icon: Clock,
          className:
            "border-yellow-500/20 bg-yellow-500/10 text-yellow-400",
        };


      case "Accepted":

        return {
          icon: CheckCircle2,
          className:
            "border-blue-500/20 bg-blue-500/10 text-blue-400",
        };


      case "Treatment":

        return {
          icon: Stethoscope,
          className:
            "border-purple-500/20 bg-purple-500/10 text-purple-400",
        };


      case "Resolved":

        return {
          icon: CheckCircle2,
          className:
            "border-green-500/20 bg-green-500/10 text-green-400",
        };


      case "Rejected":

        return {
          icon: AlertCircle,
          className:
            "border-red-500/20 bg-red-500/10 text-red-400",
        };


      default:

        return {
          icon: Activity,
          className:
            "border-white/10 bg-white/5 text-gray-400",
        };

    }

  };


  // =====================================================
  // LOADING STATE
  // =====================================================

  if (loading) {

    return (

      <section className="rounded-2xl border border-white/10 bg-white/[0.025] p-6">

        <div className="flex items-center justify-center py-10 text-gray-400">

          <Loader2
            size={22}
            className="mr-3 animate-spin"
          />

          Loading hospital cases...

        </div>

      </section>

    );

  }


  // =====================================================
  // EMPTY STATE
  // =====================================================

  if (cases.length === 0) {

    return (

      <section className="rounded-2xl border border-white/10 bg-white/[0.025] p-6">

        <div className="mb-6 flex items-center gap-3">

          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-500/10 text-red-400">

            <Hospital size={20} />

          </div>


          <div>

            <h2 className="text-lg font-semibold text-white">
              Hospital Cases
            </h2>


            <p className="text-sm text-gray-500">
              Your emergency medical cases
            </p>

          </div>

        </div>


        <div className="rounded-xl border border-dashed border-white/10 bg-black/20 p-8 text-center">

          <HeartPulse
            size={38}
            className="mx-auto mb-3 text-gray-600"
          />


          <h3 className="text-sm font-medium text-gray-300">
            No hospital cases yet
          </h3>


          <p className="mt-1 text-xs text-gray-500">

            Hospital emergency cases will appear
            here when a hospital is assigned to
            your SOS.

          </p>

        </div>

      </section>

    );

  }


  // =====================================================
  // MAIN UI
  // =====================================================

  return (

    <section className="rounded-2xl border border-white/10 bg-white/[0.025] p-6">


      {/* =================================================
          HEADER
      ================================================= */}

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">

        <div className="flex items-center gap-3">

          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-500/10 text-red-400">

            <Hospital size={20} />

          </div>


          <div>

            <h2 className="text-lg font-semibold text-white">
              Hospital Cases
            </h2>


            <p className="text-sm text-gray-500">
              Your emergency medical cases
            </p>

          </div>

        </div>


        <div className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-gray-400">

          {cases.length}{" "}

          {cases.length === 1
            ? "Case"
            : "Cases"}

        </div>

      </div>


      {/* =================================================
          CASE LIST
      ================================================= */}

      <div className="space-y-4">

        {cases.map((hospitalCase) => {

          const statusConfig =
            getStatusConfig(
              hospitalCase.status
            );


          const StatusIcon =
            statusConfig.icon;


          const isResolved =
            hospitalCase.status ===
            "Resolved";


          const reportDeleted =
            hospitalCase.reportDeleted ===
            true;


          return (

            <div
              key={hospitalCase._id}
              className="rounded-2xl border border-white/10 bg-black/20 p-5 transition hover:border-white/20"
            >


              {/* =================================================
                  TOP ROW
              ================================================= */}

              <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">

                <div className="flex items-start gap-3">

                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-500/10 text-red-400">

                    <HeartPulse size={21} />

                  </div>


                  <div>

                    <h3 className="font-semibold text-white">

                      {hospitalCase.emergencyType ||
                        "Medical Emergency"}

                    </h3>


                    <p className="mt-1 text-xs text-gray-500">

                      Case ID:{" "}
                      {hospitalCase._id}

                    </p>

                  </div>

                </div>


                {/* STATUS */}

                <div
                  className={`inline-flex w-fit items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium ${statusConfig.className}`}
                >

                  <StatusIcon size={14} />

                  {hospitalCase.status}

                </div>

              </div>


              {/* =================================================
                  CASE DETAILS
              ================================================= */}

              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

                <CaseInfo
                  label="Hospital"
                  value={
                    hospitalCase.hospital?.name ||
                    "Assigned Hospital"
                  }
                />


                <CaseInfo
                  label="Severity"
                  value={
                    hospitalCase.severity ||
                    "Medium"
                  }
                />


                <CaseInfo
                  label="Created"
                  value={
                    hospitalCase.createdAt
                      ? new Date(
                          hospitalCase.createdAt
                        ).toLocaleString()
                      : "Not available"
                  }
                />


                <CaseInfo
                  label="Resolved"
                  value={
                    hospitalCase.resolvedAt
                      ? new Date(
                          hospitalCase.resolvedAt
                        ).toLocaleString()
                      : "Not resolved"
                  }
                />

              </div>


              {/* =================================================
                  DESCRIPTION
              ================================================= */}

              {hospitalCase.description && (

                <div className="mt-5">

                  <p className="mb-2 text-xs font-medium uppercase tracking-wide text-gray-500">

                    Emergency Description

                  </p>


                  <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 text-sm leading-6 text-gray-300 whitespace-pre-wrap">

                    {hospitalCase.description}

                  </div>

                </div>

              )}


              {/* =================================================
                  MEDICAL REPORT
              ================================================= */}

              <div className="mt-5 rounded-xl border border-white/10 bg-white/[0.02] p-4">

                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">


                  {/* REPORT INFO */}

                  <div className="flex items-start gap-3">

                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-red-500/10 text-red-400">

                      <FileText size={19} />

                    </div>


                    <div>

                      <h4 className="text-sm font-semibold text-white">
                        Medical Report
                      </h4>


                      {reportDeleted ? (

                        <p className="mt-1 text-xs text-gray-500">

                          This medical report has been
                          deleted. Your hospital case
                          history is still available.

                        </p>

                      ) : isResolved ? (

                        <p className="mt-1 text-xs text-gray-400">

                          Your final medical report is
                          available for download.

                        </p>

                      ) : (

                        <p className="mt-1 text-xs text-gray-500">

                          Final medical report will be
                          available after the case is resolved.

                        </p>

                      )}

                    </div>

                  </div>


                  {/* =================================================
                      REPORT ACTIONS
                  ================================================= */}

                  {isResolved && !reportDeleted && (

                    <div className="flex flex-col gap-2 sm:flex-row">

                      {/* DOWNLOAD */}

                      <button
                        type="button"
                        onClick={() =>
                          downloadMedicalReport(
                            hospitalCase._id
                          )
                        }
                        disabled={
                          downloadingId ===
                            hospitalCase._id ||
                          deletingId ===
                            hospitalCase._id
                        }
                        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
                      >

                        {downloadingId ===
                        hospitalCase._id ? (

                          <Loader2
                            size={17}
                            className="animate-spin"
                          />

                        ) : (

                          <Download size={17} />

                        )}


                        {downloadingId ===
                        hospitalCase._id
                          ? "Generating PDF..."
                          : "Download Medical Report"}

                      </button>


                      {/* DELETE */}

                      <button
                        type="button"
                        onClick={() =>
                          deleteMedicalReport(
                            hospitalCase._id
                          )
                        }
                        disabled={
                          downloadingId ===
                            hospitalCase._id ||
                          deletingId ===
                            hospitalCase._id
                        }
                        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-2.5 text-sm font-semibold text-red-400 transition hover:border-red-500/40 hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-60"
                      >

                        {deletingId ===
                        hospitalCase._id ? (

                          <Loader2
                            size={17}
                            className="animate-spin"
                          />

                        ) : (

                          <Trash2 size={17} />

                        )}


                        {deletingId ===
                        hospitalCase._id
                          ? "Deleting..."
                          : "Delete Report"}

                      </button>

                    </div>

                  )}


                  {/* =================================================
                      NOT RESOLVED
                  ================================================= */}

                  {!isResolved && (

                    <button
                      type="button"
                      disabled
                      className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-semibold text-gray-500"
                    >

                      <FileText size={17} />

                      PDF Available After Resolution

                    </button>

                  )}


                  {/* =================================================
                      REPORT DELETED
                  ================================================= */}

                  {isResolved && reportDeleted && (

                    <div className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium text-gray-500">

                      <Trash2 size={16} />

                      Report Deleted

                    </div>

                  )}

                </div>


                {/* =================================================
                    RESOLVED SUMMARY
                ================================================= */}

                {isResolved && (

                  <div className="mt-4 grid gap-4 sm:grid-cols-2">

                    {hospitalCase.diagnosis && (

                      <CaseInfo
                        label="Diagnosis"
                        value={
                          hospitalCase.diagnosis
                        }
                      />

                    )}


                    {hospitalCase.finalCondition && (

                      <CaseInfo
                        label="Final Condition"
                        value={
                          hospitalCase.finalCondition
                        }
                      />

                    )}

                  </div>

                )}

              </div>

            </div>

          );

        })}

      </div>

    </section>

  );

};


// =====================================================
// CASE INFO
// =====================================================

const CaseInfo = ({
  label,
  value,
}) => {

  return (

    <div>

      <p className="mb-1 text-xs font-medium uppercase tracking-wide text-gray-500">

        {label}

      </p>


      <p className="break-words text-sm text-gray-300">

        {value || "Not available"}

      </p>

    </div>

  );

};


export default HospitalCases;