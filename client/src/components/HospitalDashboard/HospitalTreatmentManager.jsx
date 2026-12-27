
import { useCallback, useEffect, useState } from "react";
import {
  ClipboardList,
  Edit,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "react-hot-toast";
import {
  addHospitalTreatment,
  getHospitalTreatmentHistory,
  updateHospitalTreatment,
  deleteHospitalTreatment,
} from "../../services/HospitalSevices";

const getToday = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const createInitialForm = () => ({
  doctorName: "",
  doctorRegistrationNumber: "",
  department: "",
  specialization: "",
  diagnosis: "",
  treatment: "",
  medicines: "",
  medicalNotes: "",
  treatmentDate: getToday(),
});

const inputClass =
  "w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white outline-none placeholder:text-gray-500 focus:border-red-500/50";

const textareaClass = `${inputClass} min-h-[100px] resize-y`;

const formatDate = (value) => {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Invalid date";
  }

  return date.toLocaleString();
};

const formatDateForInput = (value) => {
  if (!value) return getToday();

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return getToday();
  }

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const Field = ({
  label,
  name,
  value,
  onChange,
  required = false,
  placeholder,
  multiline = false,
  type = "text",
  maxLength,
}) => {
  const commonProps = {
    id: name,
    name,
    value,
    onChange,
    placeholder,
    maxLength,
    required,
    className: multiline ? textareaClass : inputClass,
  };

  return (
    <div>
      <label
        htmlFor={name}
        className="mb-2 block text-sm font-medium text-gray-300"
      >
        {label}
        {required && <span className="ml-1 text-red-400">*</span>}
      </label>

      {multiline ? (
        <textarea {...commonProps} />
      ) : (
        <input
          {...commonProps}
          type={type}
          max={type === "date" ? getToday() : undefined}
        />
      )}
    </div>
  );
};

const HospitalTreatmentManager = ({ caseId, caseStatus }) => {
  const [treatments, setTreatments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(createInitialForm);

  const canEdit = !["Resolved", "Rejected"].includes(caseStatus);

  const fetchTreatments = useCallback(async () => {
    if (!caseId) {
      setTreatments([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);

      const response = await getHospitalTreatmentHistory(caseId);

      setTreatments(
        Array.isArray(response?.treatments)
          ? response.treatments
          : []
      );
    } catch (error) {
      console.error("FETCH TREATMENT HISTORY ERROR:", error);

      toast.error(
        error?.response?.data?.message ||
          "Failed to load treatment history"
      );
    } finally {
      setLoading(false);
    }
  }, [caseId]);

  useEffect(() => {
    fetchTreatments();
  }, [fetchTreatments]);

  const updateFormField = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const openAddForm = () => {
    setEditingId(null);
    setForm(createInitialForm());
    setShowForm(true);
  };

  const openEditForm = (record) => {
    setEditingId(record._id);

    setForm({
      doctorName: record.doctorName || "",
      doctorRegistrationNumber:
        record.doctorRegistrationNumber || "",
      department: record.department || "",
      specialization: record.specialization || "",
      diagnosis: record.diagnosis || "",
      treatment: record.treatment || "",
      medicines: record.medicines || "",
      medicalNotes: record.medicalNotes || "",
      treatmentDate: formatDateForInput(record.treatmentDate),
    });

    setShowForm(true);
  };

  const closeForm = () => {
    if (saving) return;

    setShowForm(false);
    setEditingId(null);
    setForm(createInitialForm());
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (saving) return;

    if (!caseId) {
      toast.error("Hospital case ID is missing");
      return;
    }

    if (form.doctorName.trim().length < 2) {
      toast.error("Doctor name must contain at least 2 characters");
      return;
    }

    if (!form.treatment.trim()) {
      toast.error("Treatment details are required");
      return;
    }

    if (!form.treatmentDate) {
      toast.error("Treatment date is required");
      return;
    }

    const selectedDate = new Date(
      `${form.treatmentDate}T00:00:00`
    );
    const today = new Date();
    today.setHours(23, 59, 59, 999);

    if (
      Number.isNaN(selectedDate.getTime()) ||
      selectedDate > today
    ) {
      toast.error("Treatment date cannot be in the future");
      return;
    }

    const payload = {
      doctorName: form.doctorName.trim(),
      doctorRegistrationNumber:
        form.doctorRegistrationNumber.trim(),
      department: form.department.trim(),
      specialization: form.specialization.trim(),
      diagnosis: form.diagnosis.trim(),
      treatment: form.treatment.trim(),
      medicines: form.medicines.trim(),
      medicalNotes: form.medicalNotes.trim(),
      treatmentDate: form.treatmentDate,
    };

    try {
      setSaving(true);

      if (editingId) {
        await updateHospitalTreatment(editingId, payload);
        toast.success("Treatment record updated successfully");
      } else {
        await addHospitalTreatment(caseId, payload);
        toast.success("Treatment record added successfully");
      }

      // Close and reset the form after a successful save.
      setShowForm(false);
      setEditingId(null);
      setForm(createInitialForm());

      await fetchTreatments();
    } catch (error) {
      console.error("SAVE TREATMENT ERROR:", error);

      toast.error(
        error?.response?.data?.message ||
          "Failed to save treatment record"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (treatmentId) => {
    if (deletingId) return;

    const confirmed = window.confirm(
      "Are you sure you want to archive this treatment record?"
    );

    if (!confirmed) return;

    try {
      setDeletingId(treatmentId);

      await deleteHospitalTreatment(treatmentId);

      toast.success("Treatment record archived successfully");

      setTreatments((previous) =>
        previous.filter((item) => item._id !== treatmentId)
      );
    } catch (error) {
      console.error("ARCHIVE TREATMENT ERROR:", error);

      toast.error(
        error?.response?.data?.message ||
          "Failed to archive treatment record"
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.025] p-5 md:p-6">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-500/10 text-red-400">
            <ClipboardList size={20} />
          </div>

          <div>
            <h2 className="text-lg font-semibold text-white">
              Treatment History
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Individual treatment records for this case
            </p>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={fetchTreatments}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-gray-300 transition hover:bg-white/10 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>

          {canEdit && (
            <button
              type="button"
              onClick={openAddForm}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700"
            >
              <Plus size={17} />
              Add Treatment
            </button>
          )}
        </div>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="mb-6 rounded-2xl border border-red-500/20 bg-black/30 p-4 md:p-5"
        >
          <div className="mb-5 flex items-center justify-between gap-3">
            <h3 className="font-semibold text-white">
              {editingId
                ? "Edit Treatment Record"
                : "New Treatment Record"}
            </h3>

            <button
              type="button"
              onClick={closeForm}
              disabled={saving}
              aria-label="Close treatment form"
              className="rounded-lg p-2 text-gray-400 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
            >
              <X size={18} />
            </button>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <Field
              label="Doctor Name"
              name="doctorName"
              value={form.doctorName}
              onChange={updateFormField}
              required
              maxLength={150}
              placeholder="Enter doctor name"
            />

            <Field
              label="Registration Number"
              name="doctorRegistrationNumber"
              value={form.doctorRegistrationNumber}
              onChange={updateFormField}
              maxLength={100}
              placeholder="Doctor registration number"
            />

            <Field
              label="Department"
              name="department"
              value={form.department}
              onChange={updateFormField}
              maxLength={100}
              placeholder="Enter department"
            />

            <Field
              label="Specialization"
              name="specialization"
              value={form.specialization}
              onChange={updateFormField}
              maxLength={150}
              placeholder="Enter specialization"
            />

            <Field
              label="Treatment Date"
              name="treatmentDate"
              value={form.treatmentDate}
              onChange={updateFormField}
              type="date"
              required
            />

            <Field
              label="Diagnosis"
              name="diagnosis"
              value={form.diagnosis}
              onChange={updateFormField}
              multiline
              maxLength={2000}
              placeholder="Enter diagnosis"
            />

            <div className="md:col-span-2">
              <Field
                label="Treatment Details"
                name="treatment"
                value={form.treatment}
                onChange={updateFormField}
                required
                multiline
                maxLength={5000}
                placeholder="Describe the treatment provided"
              />
            </div>

            <div className="md:col-span-2">
              <Field
                label="Medicines"
                name="medicines"
                value={form.medicines}
                onChange={updateFormField}
                multiline
                maxLength={5000}
                placeholder="Enter medicines and dosage details"
              />
            </div>

            <div className="md:col-span-2">
              <Field
                label="Medical Notes"
                name="medicalNotes"
                value={form.medicalNotes}
                onChange={updateFormField}
                multiline
                maxLength={5000}
                placeholder="Additional medical notes"
              />
            </div>
          </div>

          <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={closeForm}
              disabled={saving}
              className="rounded-xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-semibold text-gray-300 transition hover:bg-white/10 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? (
                <Loader2 size={17} className="animate-spin" />
              ) : (
                <Save size={17} />
              )}

              {saving
                ? "Saving..."
                : editingId
                  ? "Update Treatment"
                  : "Save Treatment"}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="flex items-center justify-center gap-3 py-12 text-sm text-gray-400">
          <Loader2 size={20} className="animate-spin" />
          Loading treatment history...
        </div>
      ) : treatments.length === 0 ? (
        <div className="rounded-xl border border-dashed border-white/10 bg-black/20 px-5 py-10 text-center">
          <ClipboardList
            size={30}
            className="mx-auto mb-3 text-gray-500"
          />

          <p className="text-sm text-gray-400">
            No treatment records found for this case.
          </p>

          {canEdit && (
            <p className="mt-1 text-xs text-gray-500">
              Use Add Treatment to create the first record.
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {treatments.map((record) => (
            <article
              key={record._id}
              className="rounded-xl border border-white/10 bg-black/20 p-4"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h3 className="font-semibold text-white">
                    {record.doctorName}
                  </h3>

                  <p className="mt-1 text-xs text-gray-500">
                    {formatDate(record.treatmentDate)}
                  </p>

                  <div className="mt-2 flex flex-wrap gap-2 text-xs text-gray-400">
                    {record.department && (
                      <span className="rounded-full bg-white/5 px-3 py-1">
                        {record.department}
                      </span>
                    )}

                    {record.specialization && (
                      <span className="rounded-full bg-white/5 px-3 py-1">
                        {record.specialization}
                      </span>
                    )}
                  </div>
                </div>

                {canEdit && (
                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => openEditForm(record)}
                      aria-label="Edit treatment"
                      className="rounded-lg border border-white/10 bg-white/5 p-2.5 text-gray-300 transition hover:bg-white/10 hover:text-white"
                    >
                      <Edit size={16} />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(record._id)}
                      disabled={deletingId === record._id}
                      aria-label="Archive treatment"
                      className="rounded-lg border border-red-500/20 bg-red-500/5 p-2.5 text-red-400 transition hover:bg-red-500/10 disabled:opacity-50"
                    >
                      {deletingId === record._id ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : (
                        <Trash2 size={16} />
                      )}
                    </button>
                  </div>
                )}
              </div>

              <div className="mt-5 space-y-4">
                {record.doctorRegistrationNumber && (
                  <div>
                    <p className="mb-1 text-xs font-medium uppercase tracking-wide text-gray-500">
                      Registration Number
                    </p>
                    <p className="text-sm text-gray-300">
                      {record.doctorRegistrationNumber}
                    </p>
                  </div>
                )}

                {record.diagnosis && (
                  <div>
                    <p className="mb-1 text-xs font-medium uppercase tracking-wide text-gray-500">
                      Diagnosis
                    </p>
                    <p className="whitespace-pre-wrap text-sm text-gray-300">
                      {record.diagnosis}
                    </p>
                  </div>
                )}

                <div>
                  <p className="mb-1 text-xs font-medium uppercase tracking-wide text-gray-500">
                    Treatment Details
                  </p>
                  <p className="whitespace-pre-wrap text-sm leading-6 text-gray-300">
                    {record.treatment}
                  </p>
                </div>

                {record.medicines && (
                  <div>
                    <p className="mb-1 text-xs font-medium uppercase tracking-wide text-gray-500">
                      Medicines
                    </p>
                    <p className="whitespace-pre-wrap text-sm leading-6 text-gray-300">
                      {record.medicines}
                    </p>
                  </div>
                )}

                {record.medicalNotes && (
                  <div>
                    <p className="mb-1 text-xs font-medium uppercase tracking-wide text-gray-500">
                      Medical Notes
                    </p>
                    <p className="whitespace-pre-wrap text-sm leading-6 text-gray-300">
                      {record.medicalNotes}
                    </p>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
};

export default HospitalTreatmentManager;
