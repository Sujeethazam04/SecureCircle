
const PDFDocument = require("pdfkit");

const HospitalCase = require("../models/HospitalCase");
const HospitalProfile = require("../models/HospitalProfile");

// ==========================================
// HELPER: VALIDATE OBJECT ID
// ==========================================

const isValidObjectId = (id) => (
    typeof id === "string" &&
    /^[a-fA-F0-9]{24}$/.test(id)
);

// ==========================================
// HELPER: CHECK REPORT OWNERSHIP
// ==========================================

const hasReportAccess = (hospitalCase, userId) => {
    const currentUserId = userId?.toString();

    const hospitalId = hospitalCase.hospital?._id
        ? hospitalCase.hospital._id.toString()
        : hospitalCase.hospital?.toString();

    const patientId = hospitalCase.patient?._id
        ? hospitalCase.patient._id.toString()
        : hospitalCase.patient?.toString();

    return (
        Boolean(currentUserId) &&
        (
            hospitalId === currentUserId ||
            patientId === currentUserId
        )
    );
};

// ==========================================
// HELPER: PDF FIELD
// ==========================================

const addField = (doc, label, value) => {
    doc
        .fontSize(10)
        .font("Helvetica-Bold")
        .text(`${label}: `, {
            continued: true
        })
        .font("Helvetica")
        .text(
            value !== undefined &&
            value !== null &&
            value !== ""
                ? String(value)
                : "Not provided"
        );

    doc.moveDown(0.2);
};

// ==========================================
// HELPER: PDF SECTION
// ==========================================

const addSection = (doc, title) => {
    doc.moveDown(0.8);

    doc
        .fontSize(13)
        .font("Helvetica-Bold")
        .text(title);

    doc.moveDown(0.3);

    doc
        .moveTo(50, doc.y)
        .lineTo(545, doc.y)
        .stroke();

    doc.moveDown(0.5);
};

// ==========================================
// HELPER: PDF LONG TEXT
// ==========================================

const addLongText = (doc, label, value) => {
    doc
        .fontSize(10)
        .font("Helvetica-Bold")
        .text(label);

    doc
        .fontSize(10)
        .font("Helvetica")
        .text(value || "Not provided", {
            lineGap: 3
        });

    doc.moveDown(0.5);
};

// ==========================================
// HELPER: FORMAT DATE
// ==========================================

const formatDate = (value) => {
    if (!value) {
        return "Not provided";
    }

    const date = new Date(value);

    return Number.isNaN(date.getTime())
        ? "Not provided"
        : date.toLocaleString();
};

// ==========================================
// DOWNLOAD HOSPITAL CASE MEDICAL REPORT PDF
// ==========================================

const downloadHospitalCaseReport = async (req, res) => {
    let doc;

    try {
        const caseId = req.params.id;
        const userId = req.user._id;

        // ==========================================
        // VALIDATE CASE ID
        // ==========================================

        if (!isValidObjectId(caseId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid hospital case ID"
            });
        }

        // ==========================================
        // FIND CASE
        // ==========================================

        const hospitalCase = await HospitalCase.findById(caseId)
            .populate("patient", "name email phone profileImage")
            .populate("hospital", "name email phone")
            .populate("resolvedBy", "name email phone");

        if (!hospitalCase) {
            return res.status(404).json({
                success: false,
                message: "Hospital case not found"
            });
        }

        // ==========================================
        // ACCESS CONTROL
        // ==========================================

        if (!hasReportAccess(hospitalCase, userId)) {
            return res.status(403).json({
                success: false,
                message:
                    "You are not authorized to access this medical report"
            });
        }

        // ==========================================
        // CHECK REPORT DELETED
        // ==========================================

        if (hospitalCase.reportDeleted === true) {
            return res.status(404).json({
                success: false,
                message: "Medical report is no longer available"
            });
        }

        // ==========================================
        // ONLY RESOLVED CASE CAN GENERATE PDF
        // ==========================================

        if (hospitalCase.status !== "Resolved") {
            return res.status(400).json({
                success: false,
                message:
                    "Medical report can only be downloaded for resolved cases"
            });
        }

        // ==========================================
        // GET HOSPITAL PROFILE
        // ==========================================

        const hospitalProfile = await HospitalProfile.findOne({
            user: hospitalCase.hospital?._id
        }).lean();

        // ==========================================
        // SECURE PDF RESPONSE HEADERS
        // ==========================================

        res.setHeader("Content-Type", "application/pdf");

        res.setHeader(
            "Content-Disposition",
            `attachment; filename="SecureCircle-Medical-Report-${caseId}.pdf"`
        );

        res.setHeader(
            "Cache-Control",
            "private, no-store, no-cache, must-revalidate"
        );

        res.setHeader("Pragma", "no-cache");
        res.setHeader("X-Content-Type-Options", "nosniff");

        // ==========================================
        // CREATE PDF
        // ==========================================

        doc = new PDFDocument({
            size: "A4",
            margin: 50,
            bufferPages: true
        });

        doc.on("error", (error) => {
            console.error("PDF GENERATION ERROR:", error);

            if (!res.destroyed) {
                res.destroy(error);
            }
        });

        doc.pipe(res);

        // ==========================================
        // HEADER
        // ==========================================

        doc
            .fontSize(22)
            .font("Helvetica-Bold")
            .text("SECURECIRCLE", {
                align: "center"
            });

        doc
            .fontSize(11)
            .font("Helvetica")
            .text(
                "Medical Emergency & Treatment Report",
                {
                    align: "center"
                }
            );

        doc.moveDown(1);

        // ==========================================
        // CASE INFORMATION
        // ==========================================

        addSection(doc, "CASE INFORMATION");

        addField(doc, "Case ID", hospitalCase._id);
        addField(doc, "Emergency Type", hospitalCase.emergencyType);
        addField(doc, "Severity", hospitalCase.severity);
        addField(doc, "Status", hospitalCase.status);
        addField(doc, "Case Created", formatDate(hospitalCase.createdAt));
        addField(doc, "Resolved At", formatDate(hospitalCase.resolvedAt));

        // ==========================================
        // PATIENT INFORMATION
        // ==========================================

        addSection(doc, "PATIENT INFORMATION");

        addField(doc, "Patient Name", hospitalCase.patient?.name);
        addField(doc, "Email", hospitalCase.patient?.email);
        addField(doc, "Phone", hospitalCase.patient?.phone);

        // ==========================================
        // HOSPITAL INFORMATION
        // ==========================================

        addSection(doc, "HOSPITAL INFORMATION");

        addField(
            doc,
            "Hospital Name",
            hospitalProfile?.hospitalName ||
                hospitalCase.hospital?.name
        );

        addField(
            doc,
            "Registration Number",
            hospitalProfile?.registrationNumber
        );

        addField(
            doc,
            "Hospital Phone",
            hospitalProfile?.phone ||
                hospitalCase.hospital?.phone
        );

        addField(
            doc,
            "Hospital Email",
            hospitalProfile?.email ||
                hospitalCase.hospital?.email
        );

        addField(doc, "Address", hospitalProfile?.address);
        addField(doc, "City", hospitalProfile?.city);
        addField(doc, "State", hospitalProfile?.state);
        addField(doc, "Pincode", hospitalProfile?.pincode);

        // ==========================================
        // EMERGENCY INFORMATION
        // ==========================================

        addSection(doc, "EMERGENCY INFORMATION");

        addLongText(
            doc,
            "Description / What Happened",
            hospitalCase.description
        );

        addField(
            doc,
            "Emergency Latitude",
            hospitalCase.location?.latitude
        );

        addField(
            doc,
            "Emergency Longitude",
            hospitalCase.location?.longitude
        );

        addField(
            doc,
            "Emergency Address",
            hospitalCase.location?.address
        );

        // ==========================================
        // DOCTOR INFORMATION
        // ==========================================

        addSection(doc, "DOCTOR INFORMATION");

        addField(doc, "Doctor Name", hospitalCase.doctor?.doctorName);

        addField(
            doc,
            "Registration Number",
            hospitalCase.doctor?.registrationNumber
        );

        addField(
            doc,
            "Specialization",
            hospitalCase.doctor?.specialization
        );

        addField(doc, "Department", hospitalCase.doctor?.department);

        // ==========================================
        // INITIAL MEDICAL EXAMINATION
        // ==========================================

        addSection(doc, "INITIAL MEDICAL EXAMINATION");

        addLongText(
            doc,
            "Initial Condition",
            hospitalCase.initialCondition
        );

        addLongText(doc, "Symptoms", hospitalCase.symptoms);

        // ==========================================
        // VITAL SIGNS
        // ==========================================

        addSection(doc, "VITAL SIGNS");

        addField(
            doc,
            "Blood Pressure",
            hospitalCase.vitals?.bloodPressure
        );

        addField(doc, "Pulse", hospitalCase.vitals?.pulse);

        addField(
            doc,
            "Temperature",
            hospitalCase.vitals?.temperature
        );

        addField(
            doc,
            "Oxygen Saturation",
            hospitalCase.vitals?.oxygenSaturation
        );

        addField(
            doc,
            "Respiratory Rate",
            hospitalCase.vitals?.respiratoryRate
        );

        // ==========================================
        // DIAGNOSIS & MEDICAL FINDINGS
        // ==========================================

        addSection(doc, "DIAGNOSIS & MEDICAL FINDINGS");

        addLongText(doc, "Diagnosis", hospitalCase.diagnosis);
        addLongText(doc, "Injuries", hospitalCase.injuries);

        addLongText(
            doc,
            "Medical Findings",
            hospitalCase.medicalFindings
        );

        // ==========================================
        // TREATMENT & PROCEDURES
        // ==========================================

        addSection(doc, "TREATMENT & PROCEDURES");

        addLongText(
            doc,
            "Treatment Details",
            hospitalCase.treatmentDetails
        );

        addLongText(doc, "Procedures", hospitalCase.procedures);

        // ==========================================
        // PRESCRIBED MEDICINES
        // ==========================================

        addSection(doc, "PRESCRIBED MEDICINES");

        if (
            Array.isArray(hospitalCase.medicines) &&
            hospitalCase.medicines.length > 0
        ) {
            hospitalCase.medicines.forEach((medicine, index) => {
                doc
                    .fontSize(10)
                    .font("Helvetica-Bold")
                    .text(
                        `${index + 1}. ${medicine.name || "Medicine"}`
                    );

                addField(doc, "Dosage", medicine.dosage);
                addField(doc, "Frequency", medicine.frequency);
                addField(doc, "Duration", medicine.duration);
                addField(doc, "Instructions", medicine.instructions);

                doc.moveDown(0.4);
            });
        } else {
            doc
                .fontSize(10)
                .font("Helvetica")
                .text("No medicines recorded.");
        }

        // ==========================================
        // MEDICAL TESTS
        // ==========================================

        addSection(doc, "MEDICAL TESTS");

        if (
            Array.isArray(hospitalCase.tests) &&
            hospitalCase.tests.length > 0
        ) {
            hospitalCase.tests.forEach((test, index) => {
                doc
                    .fontSize(10)
                    .font("Helvetica-Bold")
                    .text(
                        `${index + 1}. ${test.testName || "Medical Test"}`
                    );

                addField(doc, "Result", test.result);
                addField(doc, "Remarks", test.remarks);

                doc.moveDown(0.4);
            });
        } else {
            doc
                .fontSize(10)
                .font("Helvetica")
                .text("No medical tests recorded.");
        }

        // ==========================================
        // MEDICAL NOTES
        // ==========================================

        addSection(doc, "MEDICAL NOTES");

        addLongText(
            doc,
            "Doctor / Medical Notes",
            hospitalCase.medicalNotes
        );

        // ==========================================
        // DISCHARGE INFORMATION
        // ==========================================

        addSection(doc, "DISCHARGE INFORMATION");

        addLongText(
            doc,
            "Discharge Instructions",
            hospitalCase.dischargeInstructions
        );

        addLongText(
            doc,
            "Follow-up Instructions",
            hospitalCase.followUpInstructions
        );

        // ==========================================
        // FINAL PATIENT CONDITION
        // ==========================================

        addSection(doc, "FINAL PATIENT CONDITION");

        addLongText(
            doc,
            "Condition at Resolution",
            hospitalCase.finalCondition
        );

        // ==========================================
        // REPORT RESOLUTION
        // ==========================================

        addSection(doc, "REPORT RESOLUTION");

        addField(
            doc,
            "Resolved By",
            hospitalCase.resolvedBy?.name
        );

        addField(
            doc,
            "Resolved By Email",
            hospitalCase.resolvedBy?.email
        );

        addField(
            doc,
            "Resolved By Phone",
            hospitalCase.resolvedBy?.phone
        );

        addField(
            doc,
            "Resolved At",
            formatDate(hospitalCase.resolvedAt)
        );

        // ==========================================
        // DISCLAIMER
        // ==========================================

        doc.moveDown(1);

        doc
            .fontSize(8)
            .font("Helvetica")
            .text(
                "This medical report has been generated through SecureCircle based on information recorded by the assigned hospital. It is intended for medical record and emergency case documentation purposes.",
                {
                    align: "center",
                    lineGap: 3
                }
            );

        // ==========================================
        // FOOTER ON EVERY PAGE
        // ==========================================

        const range = doc.bufferedPageRange();

        for (
            let index = range.start;
            index < range.start + range.count;
            index += 1
        ) {
            doc.switchToPage(index);

            doc
                .fontSize(8)
                .font("Helvetica")
                .text(
                    `SecureCircle Medical Report | Page ${
                        index + 1
                    } of ${range.count}`,
                    50,
                    810,
                    {
                        align: "center",
                        width: 495
                    }
                );
        }

        // ==========================================
        // FINALIZE PDF
        // ==========================================

        doc.end();
    } catch (error) {
        console.error(
            "DOWNLOAD HOSPITAL REPORT ERROR:",
            error
        );

        if (doc && !doc.destroyed) {
            doc.destroy();
        }

        if (!res.headersSent) {
            return res.status(500).json({
                success: false,
                message: "Failed to generate medical report"
            });
        }

        if (!res.destroyed) {
            res.destroy(error);
        }
    }
};

// ==========================================
// DELETE / HIDE MEDICAL REPORT
// ATOMIC SOFT DELETE
// ==========================================

const deleteHospitalCaseReport = async (req, res) => {
    try {
        const caseId = req.params.id;
        const userId = req.user._id;

        // ==========================================
        // VALIDATE CASE ID
        // ==========================================

        if (!isValidObjectId(caseId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid hospital case ID"
            });
        }

        // ==========================================
        // FIND CASE
        // ==========================================

        const existingCase = await HospitalCase.findById(caseId);

        if (!existingCase) {
            return res.status(404).json({
                success: false,
                message: "Hospital case not found"
            });
        }

        // ==========================================
        // ACCESS CONTROL
        // ==========================================

        if (!hasReportAccess(existingCase, userId)) {
            return res.status(403).json({
                success: false,
                message:
                    "You are not authorized to delete this medical report"
            });
        }

        // ==========================================
        // ONLY RESOLVED CASE REPORT CAN BE DELETED
        // ==========================================

        if (existingCase.status !== "Resolved") {
            return res.status(400).json({
                success: false,
                message:
                    "Medical report can only be deleted after case resolution"
            });
        }

        // ==========================================
        // ATOMIC SOFT DELETE
        // ==========================================

        const deletedCase = await HospitalCase.findOneAndUpdate(
            {
                _id: caseId,
                status: "Resolved",
                reportDeleted: { $ne: true },
                $or: [
                    { hospital: userId },
                    { patient: userId }
                ]
            },
            {
                $set: {
                    reportDeleted: true,
                    reportDeletedAt: new Date()
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!deletedCase) {
            const latestCase = await HospitalCase.findById(caseId)
                .select("status reportDeleted");

            if (!latestCase) {
                return res.status(404).json({
                    success: false,
                    message: "Hospital case not found"
                });
            }

            if (latestCase.reportDeleted === true) {
                return res.status(409).json({
                    success: false,
                    message: "Medical report is already deleted"
                });
            }

            return res.status(409).json({
                success: false,
                message:
                    "Medical report could not be deleted. Please refresh and try again."
            });
        }

        // ==========================================
        // RESPONSE
        // ==========================================

        return res.status(200).json({
            success: true,
            message: "Medical report deleted successfully",
            reportDeleted: true,
            caseId: deletedCase._id
        });
    } catch (error) {
        console.error(
            "DELETE HOSPITAL REPORT ERROR:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Failed to delete medical report"
        });
    }
};

// ==========================================
// EXPORT
// ==========================================

module.exports = {
    downloadHospitalCaseReport,
    deleteHospitalCaseReport
};
