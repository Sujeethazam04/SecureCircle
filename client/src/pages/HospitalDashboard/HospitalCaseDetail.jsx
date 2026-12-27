
import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  Download,
  FileText,
  HeartPulse,
  Hospital,
  Loader2,
  MapPin,
  Pill,
  Save,
  Stethoscope,
  TestTube,
  User,
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-hot-toast";
import api from "../../api/axios";
import HospitalTreatmentManager from "../../components/HospitalDashboard/HospitalTreatmentManager";

// =====================================================
// INITIAL REPORT STATE
// =====================================================

const initialReportForm = {
  doctor: {
    doctorName: "",
    registrationNumber: "",
    specialization: "",
    department: "",
  },
  initialCondition: "",
  symptoms: "",
  vitals: {
    bloodPressure: "",
    pulse: "",
    temperature: "",
    oxygenSaturation: "",
    respiratoryRate: "",
  },
  diagnosis: "",
  injuries: "",
  medicalFindings: "",
  treatmentDetails: "",
  procedures: "",
  medicines: [],
  tests: [],
  medicalNotes: "",
  dischargeInstructions: "",
  followUpInstructions: "",
  finalCondition: "",
};

// =====================================================
// COMMON CLASSES
// =====================================================

const inputClass =
  "w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white outline-none placeholder:text-gray-500 transition focus:border-red-500/50 focus:bg-white/[0.06]";

const textareaClass =
  "w-full min-h-[110px] resize-y rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white outline-none placeholder:text-gray-500 transition focus:border-red-500/50 focus:bg-white/[0.06]";

// =====================================================
// SECTION COMPONENT
// =====================================================

const Section = ({ icon: Icon, title, children }) => (
  <section className="rounded-2xl border border-white/10 bg-white/[0.025] p-5 md:p-6">
    <div className="mb-6 flex items-center gap-3">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-500/10 text-red-400">
        <Icon size={20} />
      </div>

      <h2 className="text-lg font-semibold text-white">{title}</h2>
    </div>

    {children}
  </section>
);

// =====================================================
// INFO COMPONENTS
// =====================================================

const InfoCard = ({ icon: Icon, label, value }) => (
  <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-5">
    <div className="mb-3 flex items-center gap-2 text-gray-400">
      <Icon size={18} />
      <span className="text-xs uppercase tracking-wide">{label}</span>
    </div>

    <p className="break-all text-sm font-semibold text-white">
      {value || "Not provided"}
    </p>
  </div>
);

const InfoItem = ({ label, value }) => (
  <div>
    <p className="mb-1 text-xs font-medium uppercase tracking-wide text-gray-500">
      {label}
    </p>

    <p className="break-words text-sm text-gray-200">
      {value !== undefined && value !== null && value !== ""
        ? String(value)
        : "Not provided"}
    </p>
  </div>
);

const InfoBlock = ({ label, value }) => (
  <div>
    <p className="mb-2 text-xs font-medium uppercase tracking-wide text-gray-500">
      {label}
    </p>

    <div className="whitespace-pre-wrap break-words rounded-xl border border-white/10 bg-black/20 p-4 text-sm leading-6 text-gray-300">
      {value !== undefined && value !== null && value !== ""
        ? String(value)
        : "Not provided"}
    </div>
  </div>
);

// =====================================================
// FORM COMPONENTS
// =====================================================

const InputField = ({
  label,
  required = false,
  value,
  onChange,
  placeholder,
}) => (
  <div>
    <label className="mb-2 block text-sm font-medium text-gray-300">
      {label}
      {required && <span className="ml-1 text-red-400">*</span>}
    </label>

    <input
      type="text"
      value={value || ""}
      onChange={onChange}
      placeholder={placeholder}
      className={inputClass}
    />
  </div>
);

const TextAreaField = ({
  label,
  required = false,
  value,
  onChange,
  placeholder,
}) => (
  <div>
    <label className="mb-2 block text-sm font-medium text-gray-300">
      {label}
      {required && <span className="ml-1 text-red-400">*</span>}
    </label>

    <textarea
      value={value || ""}
      onChange={onChange}
      placeholder={placeholder}
      className={textareaClass}
    />
  </div>
);

const EmptyText = ({ text }) => (
  <div className="rounded-xl border border-dashed border-white/10 bg-black/20 p-5 text-center text-sm text-gray-500">
    {text}
  </div>
);

// =====================================================
// MAIN COMPONENT
// =====================================================

const HospitalCaseDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [hospitalCase, setHospitalCase] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [accepting, setAccepting] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [reportForm, setReportForm] = useState(initialReportForm);

  // =====================================================
  // FETCH CASE
  // =====================================================

  const fetchCase = useCallback(async () => {
    try {
      setLoading(true);

      const response = await api.get(`/hospital/cases/${id}`);
      const caseData = response.data?.case;

      if (!caseData) {
        setHospitalCase(null);
        toast.error("Hospital case not found");
        return;
      }

      setHospitalCase(caseData);

      setReportForm({
        doctor: {
          doctorName: caseData.doctor?.doctorName || "",
          registrationNumber:
            caseData.doctor?.registrationNumber || "",
          specialization: caseData.doctor?.specialization || "",
          department: caseData.doctor?.department || "",
        },

        initialCondition: caseData.initialCondition || "",
        symptoms: caseData.symptoms || "",

        vitals: {
          bloodPressure: caseData.vitals?.bloodPressure || "",
          pulse: caseData.vitals?.pulse || "",
          temperature: caseData.vitals?.temperature || "",
          oxygenSaturation:
            caseData.vitals?.oxygenSaturation || "",
          respiratoryRate:
            caseData.vitals?.respiratoryRate || "",
        },

        diagnosis: caseData.diagnosis || "",
        injuries: caseData.injuries || "",
        medicalFindings: caseData.medicalFindings || "",
        treatmentDetails: caseData.treatmentDetails || "",
        procedures: caseData.procedures || "",

        medicines: Array.isArray(caseData.medicines)
          ? caseData.medicines
          : [],

        tests: Array.isArray(caseData.tests)
          ? caseData.tests
          : [],

        medicalNotes: caseData.medicalNotes || "",
        dischargeInstructions:
          caseData.dischargeInstructions || "",
        followUpInstructions:
          caseData.followUpInstructions || "",
        finalCondition: caseData.finalCondition || "",
      });
    } catch (error) {
      console.error("FETCH HOSPITAL CASE ERROR:", error);

      toast.error(
        error?.response?.data?.message ||
          "Failed to fetch hospital case"
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchCase();
  }, [fetchCase]);

  // =====================================================
  // FORM FIELD UPDATES
  // =====================================================

  const updateField = (field, value) => {
    setReportForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const updateDoctorField = (field, value) => {
    setReportForm((previous) => ({
      ...previous,
      doctor: {
        ...previous.doctor,
        [field]: value,
      },
    }));
  };

  const updateVitalField = (field, value) => {
    setReportForm((previous) => ({
      ...previous,
      vitals: {
        ...previous.vitals,
        [field]: value,
      },
    }));
  };

  // =====================================================
  // MEDICINES
  // =====================================================

  const addMedicine = () => {
    setReportForm((previous) => ({
      ...previous,
      medicines: [
        ...previous.medicines,
        {
          name: "",
          dosage: "",
          frequency: "",
          duration: "",
          instructions: "",
        },
      ],
    }));
  };

  const updateMedicine = (index, field, value) => {
    setReportForm((previous) => {
      const medicines = [...previous.medicines];

      medicines[index] = {
        ...medicines[index],
        [field]: value,
      };

      return {
        ...previous,
        medicines,
      };
    });
  };

  const removeMedicine = (index) => {
    setReportForm((previous) => ({
      ...previous,
      medicines: previous.medicines.filter(
        (_, medicineIndex) => medicineIndex !== index
      ),
    }));
  };

  // =====================================================
  // MEDICAL TESTS
  // =====================================================

  const addTest = () => {
    setReportForm((previous) => ({
      ...previous,
      tests: [
        ...previous.tests,
        {
          testName: "",
          result: "",
          remarks: "",
        },
      ],
    }));
  };

  const updateTest = (index, field, value) => {
    setReportForm((previous) => {
      const tests = [...previous.tests];

      tests[index] = {
        ...tests[index],
        [field]: value,
      };

      return {
        ...previous,
        tests,
      };
    });
  };

  const removeTest = (index) => {
    setReportForm((previous) => ({
      ...previous,
      tests: previous.tests.filter(
        (_, testIndex) => testIndex !== index
      ),
    }));
  };

  // =====================================================
  // ACCEPT CASE
  // =====================================================

  const acceptCase = async () => {
    try {
      setAccepting(true);

      const response = await api.put(
        `/hospital/cases/${id}/accept`
      );

      toast.success(
        response.data?.message ||
          "Case accepted successfully"
      );

      await fetchCase();
    } catch (error) {
      console.error("ACCEPT CASE ERROR:", error);

      toast.error(
        error?.response?.data?.message ||
          "Failed to accept case"
      );
    } finally {
      setAccepting(false);
    }
  };

  // =====================================================
  // START TREATMENT
  // =====================================================

  const startTreatment = async () => {
    try {
      setSaving(true);

      const response = await api.put(
        `/hospital/cases/${id}/status`,
        {
          status: "Treatment",
        }
      );

      toast.success(
        response.data?.message || "Treatment started"
      );

      await fetchCase();
    } catch (error) {
      console.error("START TREATMENT ERROR:", error);

      toast.error(
        error?.response?.data?.message ||
          "Failed to start treatment"
      );
    } finally {
      setSaving(false);
    }
  };

  // =====================================================
  // SAVE / RESOLVE REPORT
  // =====================================================

  const saveReport = async (resolveCase = false) => {
    if (!reportForm.doctor.doctorName.trim()) {
      toast.error("Doctor name is required");
      return;
    }

    if (!reportForm.diagnosis.trim()) {
      toast.error("Diagnosis is required");
      return;
    }

    if (
      resolveCase &&
      !reportForm.finalCondition.trim()
    ) {
      toast.error(
        "Final patient condition is required before resolving the case"
      );
      return;
    }

    try {
      setSaving(true);

      const response = await api.put(
        `/hospital/cases/${id}/status`,
        {
          status: resolveCase
            ? "Resolved"
            : hospitalCase.status,

          doctor: reportForm.doctor,
          initialCondition: reportForm.initialCondition,
          symptoms: reportForm.symptoms,
          vitals: reportForm.vitals,
          diagnosis: reportForm.diagnosis,
          injuries: reportForm.injuries,
          medicalFindings: reportForm.medicalFindings,
          treatmentDetails: reportForm.treatmentDetails,
          procedures: reportForm.procedures,
          medicines: reportForm.medicines,
          tests: reportForm.tests,
          medicalNotes: reportForm.medicalNotes,
          dischargeInstructions:
            reportForm.dischargeInstructions,
          followUpInstructions:
            reportForm.followUpInstructions,
          finalCondition: reportForm.finalCondition,
        }
      );

      toast.success(
        response.data?.message ||
          "Medical report saved successfully"
      );

      await fetchCase();
    } catch (error) {
      console.error("SAVE REPORT ERROR:", error);

      toast.error(
        error?.response?.data?.message ||
          "Failed to save medical report"
      );
    } finally {
      setSaving(false);
    }
  };

  // =====================================================
  // DOWNLOAD MEDICAL REPORT
  // =====================================================

  const downloadMedicalReport = async () => {
    try {
      setDownloading(true);

      const response = await api.get(
        `/hospital-report/cases/${id}/pdf`,
        {
          responseType: "blob",
        }
      );

      const blob = new Blob([response.data], {
        type: "application/pdf",
      });

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = `SecureCircle-Medical-Report-${id}.pdf`;

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      window.URL.revokeObjectURL(url);

      toast.success(
        "Medical report downloaded successfully"
      );
    } catch (error) {
      console.error("DOWNLOAD MEDICAL REPORT ERROR:", error);

      toast.error(
        error?.response?.data?.message ||
          "Failed to download medical report"
      );
    } finally {
      setDownloading(false);
    }
  };

  // =====================================================
  // LOADING
  // =====================================================

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080808] text-white">
        <div className="flex items-center gap-3 text-gray-300">
          <Loader2 size={22} className="animate-spin" />
          Loading hospital case...
        </div>
      </div>
    );
  }

  // =====================================================
  // CASE NOT FOUND
  // =====================================================

  if (!hospitalCase) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#080808] px-6 text-white">
        <AlertCircle size={45} className="mb-4 text-red-500" />

        <h2 className="text-xl font-semibold">
          Hospital case not found
        </h2>

        <button
          type="button"
          onClick={() => navigate(-1)}
          className="mt-6 rounded-xl border border-white/10 bg-white/5 px-5 py-3 text-sm transition hover:bg-white/10"
        >
          Go Back
        </button>
      </div>
    );
  }

  // =====================================================
  // STATUS CLASSES
  // =====================================================

  const statusClasses = {
    Pending:
      "border-yellow-500/20 bg-yellow-500/10 text-yellow-400",
    Accepted:
      "border-blue-500/20 bg-blue-500/10 text-blue-400",
    Treatment:
      "border-purple-500/20 bg-purple-500/10 text-purple-400",
    Resolved:
      "border-green-500/20 bg-green-500/10 text-green-400",
    Rejected:
      "border-red-500/20 bg-red-500/10 text-red-400",
  };

  const isResolved = hospitalCase.status === "Resolved";
  const isRejected = hospitalCase.status === "Rejected";
  const isClosed = isResolved || isRejected;

  // =====================================================
  // UI
  // =====================================================

  return (
    <div className="min-h-screen bg-[#080808] text-white">
      {/* HEADER */}

      <div className="border-b border-white/10 bg-black/30">
        <div className="mx-auto max-w-7xl px-4 py-5 md:px-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => navigate(-1)}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-gray-300 transition hover:bg-white/10"
              >
                <ArrowLeft size={19} />
              </button>

              <div>
                <h1 className="text-xl font-bold md:text-2xl">
                  Hospital Case Details
                </h1>

                <p className="mt-1 text-sm text-gray-500">
                  Manage emergency case and medical report
                </p>
              </div>
            </div>

            <div
              className={`inline-flex w-fit items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold ${
                statusClasses[hospitalCase.status] ||
                "border-white/10 bg-white/5 text-gray-300"
              }`}
            >
              <span className="h-2 w-2 rounded-full bg-current" />
              {hospitalCase.status}
            </div>
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-7xl px-4 py-6 md:px-6 md:py-8">
        {/* CASE OVERVIEW */}

        <div className="mb-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <InfoCard
            icon={ClipboardList}
            label="Case ID"
            value={hospitalCase._id}
          />

          <InfoCard
            icon={AlertCircle}
            label="Emergency"
            value={hospitalCase.emergencyType || "Not specified"}
          />

          <InfoCard
            icon={Activity}
            label="Severity"
            value={hospitalCase.severity || "Medium"}
          />

          <InfoCard
            icon={HeartPulse}
            label="Patient"
            value={hospitalCase.patient?.name || "Unknown Patient"}
          />
        </div>

        {/* RESOLVED NOTICE */}

        {isResolved && (
          <div className="mb-6 rounded-2xl border border-green-500/20 bg-green-500/5 p-5">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div className="flex items-start gap-3">
                <CheckCircle2
                  size={24}
                  className="mt-0.5 shrink-0 text-green-400"
                />

                <div>
                  <h3 className="font-semibold text-green-300">
                    Case Resolved
                  </h3>

                  <p className="mt-1 text-sm text-gray-400">
                    The medical report has been completed. Download
                    the official SecureCircle medical report.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={downloadMedicalReport}
                disabled={downloading}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {downloading ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <Download size={18} />
                )}

                {downloading
                  ? "Generating PDF..."
                  : "Download Medical Report"}
              </button>
            </div>
          </div>
        )}

        {/* PENDING CASE */}

        {hospitalCase.status === "Pending" && (
          <div className="mb-6 rounded-2xl border border-yellow-500/20 bg-yellow-500/5 p-5">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <h3 className="font-semibold text-yellow-300">
                  New Emergency Case
                </h3>

                <p className="mt-1 text-sm text-gray-400">
                  Accept this case to begin hospital response.
                </p>
              </div>

              <button
                type="button"
                onClick={acceptCase}
                disabled={accepting}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
              >
                {accepting ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <CheckCircle2 size={18} />
                )}

                {accepting ? "Accepting..." : "Accept Case"}
              </button>
            </div>
          </div>
        )}

        {/* ACCEPTED CASE */}

        {hospitalCase.status === "Accepted" && (
          <div className="mb-6 flex flex-col gap-4 rounded-2xl border border-blue-500/20 bg-blue-500/5 p-5 md:flex-row md:items-center md:justify-between">
            <div>
              <h3 className="font-semibold text-blue-300">
                Case Accepted
              </h3>

              <p className="mt-1 text-sm text-gray-400">
                Start treatment and complete the medical report.
              </p>
            </div>

            <button
              type="button"
              onClick={startTreatment}
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-purple-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-purple-700 disabled:opacity-60"
            >
              {saving ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <Stethoscope size={18} />
              )}

              {saving ? "Starting..." : "Start Treatment"}
            </button>
          </div>
        )}

        {/* PATIENT + LOCATION */}

        <div className="mb-6 grid gap-6 lg:grid-cols-2">
          <Section icon={User} title="Patient Information">
            <div className="grid gap-4 sm:grid-cols-2">
              <InfoItem
                label="Name"
                value={hospitalCase.patient?.name}
              />

              <InfoItem
                label="Email"
                value={hospitalCase.patient?.email}
              />

              <InfoItem
                label="Phone"
                value={hospitalCase.patient?.phone}
              />

              <InfoItem
                label="Patient ID"
                value={hospitalCase.patient?._id}
              />
            </div>
          </Section>

          <Section icon={MapPin} title="Emergency Location">
            <div className="space-y-4">
              <InfoItem
                label="Address"
                value={hospitalCase.location?.address}
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <InfoItem
                  label="Latitude"
                  value={hospitalCase.location?.latitude}
                />

                <InfoItem
                  label="Longitude"
                  value={hospitalCase.location?.longitude}
                />
              </div>

              {hospitalCase.location?.latitude != null &&
                hospitalCase.location?.longitude != null && (
                  <a
                    href={`https://www.google.com/maps?q=${hospitalCase.location.latitude},${hospitalCase.location.longitude}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-gray-200 transition hover:bg-white/10"
                  >
                    <MapPin size={16} />
                    Open in Google Maps
                  </a>
                )}
            </div>
          </Section>
        </div>

        {/* EMERGENCY INFORMATION */}

        <div className="mb-6">
          <Section icon={AlertCircle} title="Emergency Information">
            <div className="grid gap-4 md:grid-cols-3">
              <InfoItem
                label="Emergency Type"
                value={hospitalCase.emergencyType}
              />

              <InfoItem
                label="Severity"
                value={hospitalCase.severity}
              />

              <InfoItem
                label="Status"
                value={hospitalCase.status}
              />
            </div>

            <div className="mt-5">
              <p className="mb-2 text-sm font-medium text-gray-400">
                What Happened / Description
              </p>

              <div className="whitespace-pre-wrap rounded-xl border border-white/10 bg-black/20 p-4 text-sm leading-6 text-gray-300">
                {hospitalCase.description ||
                  "No description provided."}
              </div>
            </div>
          </Section>
        </div>

        {/* =================================================
            SEPARATE TREATMENT HISTORY
            INTEGRATED COMPONENT
        ================================================= */}

        <div className="mb-6">
          <HospitalTreatmentManager
            caseId={hospitalCase._id}
            caseStatus={hospitalCase.status}
          />
        </div>

        {/* MEDICAL REPORT FORM */}

        {!isClosed && (
          <div className="space-y-6">
            {/* DOCTOR INFORMATION */}

            <Section icon={Stethoscope} title="Doctor Information">
              <div className="grid gap-5 md:grid-cols-2">
                <InputField
                  label="Doctor Name"
                  required
                  value={reportForm.doctor.doctorName}
                  onChange={(event) =>
                    updateDoctorField(
                      "doctorName",
                      event.target.value
                    )
                  }
                  placeholder="Enter doctor name"
                />

                <InputField
                  label="Registration Number"
                  value={reportForm.doctor.registrationNumber}
                  onChange={(event) =>
                    updateDoctorField(
                      "registrationNumber",
                      event.target.value
                    )
                  }
                  placeholder="Doctor registration number"
                />

                <InputField
                  label="Specialization"
                  value={reportForm.doctor.specialization}
                  onChange={(event) =>
                    updateDoctorField(
                      "specialization",
                      event.target.value
                    )
                  }
                  placeholder="e.g. Emergency Medicine"
                />

                <InputField
                  label="Department"
                  value={reportForm.doctor.department}
                  onChange={(event) =>
                    updateDoctorField(
                      "department",
                      event.target.value
                    )
                  }
                  placeholder="e.g. Emergency Department"
                />
              </div>
            </Section>

            {/* INITIAL CONDITION */}

            <Section
              icon={HeartPulse}
              title="Initial Medical Examination"
            >
              <div className="space-y-5">
                <TextAreaField
                  label="Initial Condition"
                  value={reportForm.initialCondition}
                  onChange={(event) =>
                    updateField(
                      "initialCondition",
                      event.target.value
                    )
                  }
                  placeholder="Describe patient's condition when received..."
                />

                <TextAreaField
                  label="Symptoms"
                  value={reportForm.symptoms}
                  onChange={(event) =>
                    updateField("symptoms", event.target.value)
                  }
                  placeholder="Enter observed symptoms..."
                />
              </div>
            </Section>

            {/* VITALS */}

            <Section icon={Activity} title="Vital Signs">
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
                {[
                  {
                    label: "Blood Pressure",
                    field: "bloodPressure",
                    placeholder: "120/80",
                  },
                  {
                    label: "Pulse",
                    field: "pulse",
                    placeholder: "72 bpm",
                  },
                  {
                    label: "Temperature",
                    field: "temperature",
                    placeholder: "98.6 °F",
                  },
                  {
                    label: "Oxygen Saturation",
                    field: "oxygenSaturation",
                    placeholder: "98%",
                  },
                  {
                    label: "Respiratory Rate",
                    field: "respiratoryRate",
                    placeholder: "16/min",
                  },
                ].map((item) => (
                  <InputField
                    key={item.field}
                    label={item.label}
                    value={reportForm.vitals[item.field]}
                    onChange={(event) =>
                      updateVitalField(
                        item.field,
                        event.target.value
                      )
                    }
                    placeholder={item.placeholder}
                  />
                ))}
              </div>
            </Section>

            {/* DIAGNOSIS */}

            <Section icon={FileText} title="Diagnosis & Findings">
              <div className="space-y-5">
                <TextAreaField
                  label="Diagnosis"
                  required
                  value={reportForm.diagnosis}
                  onChange={(event) =>
                    updateField("diagnosis", event.target.value)
                  }
                  placeholder="Enter medical diagnosis..."
                />

                <TextAreaField
                  label="Injuries"
                  value={reportForm.injuries}
                  onChange={(event) =>
                    updateField("injuries", event.target.value)
                  }
                  placeholder="Describe injuries..."
                />

                <TextAreaField
                  label="Medical Findings"
                  value={reportForm.medicalFindings}
                  onChange={(event) =>
                    updateField(
                      "medicalFindings",
                      event.target.value
                    )
                  }
                  placeholder="Enter examination findings..."
                />
              </div>
            </Section>

            {/* TREATMENT AND PROCEDURES */}

            <Section
              icon={Hospital}
              title="Treatment & Procedures"
            >
              <div className="space-y-5">
                <TextAreaField
                  label="Treatment Details"
                  value={reportForm.treatmentDetails}
                  onChange={(event) =>
                    updateField(
                      "treatmentDetails",
                      event.target.value
                    )
                  }
                  placeholder="Describe treatment provided..."
                />

                <TextAreaField
                  label="Procedures"
                  value={reportForm.procedures}
                  onChange={(event) =>
                    updateField("procedures", event.target.value)
                  }
                  placeholder="List procedures performed..."
                />
              </div>
            </Section>

            {/* MEDICINES */}

            <Section icon={Pill} title="Medicines">
              <div className="space-y-4">
                {reportForm.medicines.length === 0 && (
                  <EmptyText text="No medicines added yet." />
                )}

                {reportForm.medicines.map((medicine, index) => (
                  <div
                    key={index}
                    className="rounded-2xl border border-white/10 bg-black/20 p-4"
                  >
                    <div className="mb-4 flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-white">
                        Medicine #{index + 1}
                      </h3>

                      <button
                        type="button"
                        onClick={() => removeMedicine(index)}
                        className="text-xs font-medium text-red-400 transition hover:text-red-300"
                      >
                        Remove
                      </button>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                      <InputField
                        label="Medicine Name"
                        value={medicine.name}
                        onChange={(event) =>
                          updateMedicine(
                            index,
                            "name",
                            event.target.value
                          )
                        }
                        placeholder="Medicine name"
                      />

                      <InputField
                        label="Dosage"
                        value={medicine.dosage}
                        onChange={(event) =>
                          updateMedicine(
                            index,
                            "dosage",
                            event.target.value
                          )
                        }
                        placeholder="500 mg"
                      />

                      <InputField
                        label="Frequency"
                        value={medicine.frequency}
                        onChange={(event) =>
                          updateMedicine(
                            index,
                            "frequency",
                            event.target.value
                          )
                        }
                        placeholder="Twice daily"
                      />

                      <InputField
                        label="Duration"
                        value={medicine.duration}
                        onChange={(event) =>
                          updateMedicine(
                            index,
                            "duration",
                            event.target.value
                          )
                        }
                        placeholder="5 days"
                      />
                    </div>

                    <div className="mt-4">
                      <TextAreaField
                        label="Instructions"
                        value={medicine.instructions}
                        onChange={(event) =>
                          updateMedicine(
                            index,
                            "instructions",
                            event.target.value
                          )
                        }
                        placeholder="Medicine instructions..."
                      />
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={addMedicine}
                  className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium text-gray-200 transition hover:bg-white/10"
                >
                  + Add Medicine
                </button>
              </div>
            </Section>

            {/* MEDICAL TESTS */}

            <Section icon={TestTube} title="Medical Tests">
              <div className="space-y-4">
                {reportForm.tests.length === 0 && (
                  <EmptyText text="No medical tests added yet." />
                )}

                {reportForm.tests.map((test, index) => (
                  <div
                    key={index}
                    className="rounded-2xl border border-white/10 bg-black/20 p-4"
                  >
                    <div className="mb-4 flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-white">
                        Medical Test #{index + 1}
                      </h3>

                      <button
                        type="button"
                        onClick={() => removeTest(index)}
                        className="text-xs font-medium text-red-400 transition hover:text-red-300"
                      >
                        Remove
                      </button>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                      <InputField
                        label="Test Name"
                        value={test.testName}
                        onChange={(event) =>
                          updateTest(
                            index,
                            "testName",
                            event.target.value
                          )
                        }
                        placeholder="CBC, X-Ray, CT Scan..."
                      />

                      <InputField
                        label="Result"
                        value={test.result}
                        onChange={(event) =>
                          updateTest(
                            index,
                            "result",
                            event.target.value
                          )
                        }
                        placeholder="Enter test result"
                      />
                    </div>

                    <div className="mt-4">
                      <TextAreaField
                        label="Remarks"
                        value={test.remarks}
                        onChange={(event) =>
                          updateTest(
                            index,
                            "remarks",
                            event.target.value
                          )
                        }
                        placeholder="Additional remarks..."
                      />
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={addTest}
                  className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium text-gray-200 transition hover:bg-white/10"
                >
                  + Add Medical Test
                </button>
              </div>
            </Section>

            {/* MEDICAL NOTES */}

            <Section icon={ClipboardList} title="Medical Notes">
              <textarea
                value={reportForm.medicalNotes}
                onChange={(event) =>
                  updateField(
                    "medicalNotes",
                    event.target.value
                  )
                }
                placeholder="Additional medical notes..."
                className={textareaClass}
              />
            </Section>

            {/* DISCHARGE */}

            <Section
              icon={FileText}
              title="Discharge & Follow-up"
            >
              <div className="space-y-5">
                <TextAreaField
                  label="Discharge Instructions"
                  value={reportForm.dischargeInstructions}
                  onChange={(event) =>
                    updateField(
                      "dischargeInstructions",
                      event.target.value
                    )
                  }
                  placeholder="Instructions given to patient at discharge..."
                />

                <TextAreaField
                  label="Follow-up Instructions"
                  value={reportForm.followUpInstructions}
                  onChange={(event) =>
                    updateField(
                      "followUpInstructions",
                      event.target.value
                    )
                  }
                  placeholder="Follow-up appointment and care instructions..."
                />
              </div>
            </Section>

            {/* FINAL CONDITION */}

            <Section
              icon={CheckCircle2}
              title="Final Patient Condition"
            >
              <TextAreaField
                label="Condition at Resolution"
                required
                value={reportForm.finalCondition}
                onChange={(event) =>
                  updateField(
                    "finalCondition",
                    event.target.value
                  )
                }
                placeholder="Describe patient's condition at the time of resolution..."
              />
            </Section>

            {/* ACTION BUTTONS */}

            <div className="sticky bottom-4 z-10 rounded-2xl border border-white/10 bg-[#101010]/95 p-4 shadow-2xl backdrop-blur-xl">
              <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => saveReport(false)}
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10 disabled:opacity-60"
                >
                  {saving ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : (
                    <Save size={18} />
                  )}

                  Save Medical Report
                </button>

                <button
                  type="button"
                  onClick={() => saveReport(true)}
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
                >
                  {saving ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : (
                    <CheckCircle2 size={18} />
                  )}

                  Resolve Case
                </button>
              </div>
            </div>
          </div>
        )}

        {/* RESOLVED MEDICAL REPORT */}

        {isResolved && (
          <div className="space-y-6">
            <Section icon={Stethoscope} title="Doctor Information">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <InfoItem
                  label="Doctor Name"
                  value={hospitalCase.doctor?.doctorName}
                />

                <InfoItem
                  label="Registration Number"
                  value={hospitalCase.doctor?.registrationNumber}
                />

                <InfoItem
                  label="Specialization"
                  value={hospitalCase.doctor?.specialization}
                />

                <InfoItem
                  label="Department"
                  value={hospitalCase.doctor?.department}
                />
              </div>
            </Section>

            <Section icon={HeartPulse} title="Medical Summary">
              <div className="space-y-5">
                <InfoBlock
                  label="Initial Condition"
                  value={hospitalCase.initialCondition}
                />

                <InfoBlock
                  label="Symptoms"
                  value={hospitalCase.symptoms}
                />

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                  <InfoItem
                    label="Blood Pressure"
                    value={hospitalCase.vitals?.bloodPressure}
                  />

                  <InfoItem
                    label="Pulse"
                    value={hospitalCase.vitals?.pulse}
                  />

                  <InfoItem
                    label="Temperature"
                    value={hospitalCase.vitals?.temperature}
                  />

                  <InfoItem
                    label="Oxygen Saturation"
                    value={hospitalCase.vitals?.oxygenSaturation}
                  />

                  <InfoItem
                    label="Respiratory Rate"
                    value={hospitalCase.vitals?.respiratoryRate}
                  />
                </div>

                <InfoBlock
                  label="Diagnosis"
                  value={hospitalCase.diagnosis}
                />

                <InfoBlock
                  label="Injuries"
                  value={hospitalCase.injuries}
                />

                <InfoBlock
                  label="Medical Findings"
                  value={hospitalCase.medicalFindings}
                />
              </div>
            </Section>

            <Section
              icon={Hospital}
              title="Treatment & Procedures"
            >
              <div className="space-y-5">
                <InfoBlock
                  label="Treatment Details"
                  value={hospitalCase.treatmentDetails}
                />

                <InfoBlock
                  label="Procedures"
                  value={hospitalCase.procedures}
                />
              </div>
            </Section>

            <Section icon={Pill} title="Medicines">
              {hospitalCase.medicines?.length ? (
                <div className="space-y-3">
                  {hospitalCase.medicines.map((medicine, index) => (
                    <div
                      key={index}
                      className="rounded-xl border border-white/10 bg-black/20 p-4"
                    >
                      <h3 className="font-semibold text-white">
                        {index + 1}. {medicine.name || "Medicine"}
                      </h3>

                      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        <InfoItem
                          label="Dosage"
                          value={medicine.dosage}
                        />

                        <InfoItem
                          label="Frequency"
                          value={medicine.frequency}
                        />

                        <InfoItem
                          label="Duration"
                          value={medicine.duration}
                        />

                        <InfoItem
                          label="Instructions"
                          value={medicine.instructions}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyText text="No medicines recorded." />
              )}
            </Section>

            <Section icon={TestTube} title="Medical Tests">
              {hospitalCase.tests?.length ? (
                <div className="space-y-3">
                  {hospitalCase.tests.map((test, index) => (
                    <div
                      key={index}
                      className="rounded-xl border border-white/10 bg-black/20 p-4"
                    >
                      <h3 className="font-semibold text-white">
                        {index + 1}. {test.testName || "Medical Test"}
                      </h3>

                      <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        <InfoItem
                          label="Result"
                          value={test.result}
                        />

                        <InfoItem
                          label="Remarks"
                          value={test.remarks}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyText text="No medical tests recorded." />
              )}
            </Section>

            <Section
              icon={ClipboardList}
              title="Notes & Instructions"
            >
              <div className="space-y-5">
                <InfoBlock
                  label="Medical Notes"
                  value={hospitalCase.medicalNotes}
                />

                <InfoBlock
                  label="Discharge Instructions"
                  value={hospitalCase.dischargeInstructions}
                />

                <InfoBlock
                  label="Follow-up Instructions"
                  value={hospitalCase.followUpInstructions}
                />

                <InfoBlock
                  label="Final Patient Condition"
                  value={hospitalCase.finalCondition}
                />
              </div>
            </Section>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={downloadMedicalReport}
                disabled={downloading}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
              >
                {downloading ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <Download size={18} />
                )}

                {downloading
                  ? "Generating PDF..."
                  : "Download Medical Report"}
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default HospitalCaseDetail;
