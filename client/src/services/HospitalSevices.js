import api from "../api/axios";

// ==========================================
// HOSPITAL PROFILE
// ==========================================

export const getHospitalProfile = async () => {
    const response = await api.get("/hospital/profile");
    return response.data;
};

export const createHospitalProfile = async (profileData) => {
    const response = await api.post(
        "/hospital/profile",
        profileData
    );

    return response.data;
};

export const updateHospitalProfile = async (profileData) => {
    const response = await api.put(
        "/hospital/profile",
        profileData
    );

    return response.data;
};

// ==========================================
// HOSPITAL CASES
// ==========================================

export const getHospitalCases = async () => {
    const response = await api.get("/hospital/cases");
    return response.data;
};

export const getHospitalCaseById = async (caseId) => {
    const response = await api.get(
        `/hospital/cases/${caseId}`
    );

    return response.data;
};

// ==========================================
// ACCEPT CASE
// ==========================================

export const acceptHospitalCase = async (caseId) => {
    const response = await api.put(
        `/hospital/cases/${caseId}/accept`
    );

    return response.data;
};

// ==========================================
// UPDATE CASE STATUS / MEDICAL REPORT
// ==========================================

export const updateHospitalCaseStatus = async (
    caseId,
    caseData
) => {
    const response = await api.put(
        `/hospital/cases/${caseId}/status`,
        caseData
    );

    return response.data;
};

// ==========================================
// HOSPITAL TREATMENTS
// ==========================================

export const addHospitalTreatment = async (
    caseId,
    treatmentData
) => {
    const response = await api.post(
        `/hospital/cases/${caseId}/treatments`,
        treatmentData
    );

    return response.data;
};

export const getHospitalTreatmentHistory = async (
    caseId
) => {
    const response = await api.get(
        `/hospital/cases/${caseId}/treatments`
    );

    return response.data;
};

export const getHospitalTreatmentById = async (
    treatmentId
) => {
    const response = await api.get(
        `/hospital/treatments/${treatmentId}`
    );

    return response.data;
};

export const updateHospitalTreatment = async (
    treatmentId,
    treatmentData
) => {
    const response = await api.put(
        `/hospital/treatments/${treatmentId}`,
        treatmentData
    );

    return response.data;
};

export const deleteHospitalTreatment = async (
    treatmentId
) => {
    const response = await api.delete(
        `/hospital/treatments/${treatmentId}`
    );

    return response.data;
};

// ==========================================
// EXPORT
// ==========================================

export default {
    getHospitalProfile,
    createHospitalProfile,
    updateHospitalProfile,
    getHospitalCases,
    getHospitalCaseById,
    acceptHospitalCase,
    updateHospitalCaseStatus,
    addHospitalTreatment,
    getHospitalTreatmentHistory,
    getHospitalTreatmentById,
    updateHospitalTreatment,
    deleteHospitalTreatment,
};