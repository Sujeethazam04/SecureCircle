
import api from "../api/axios";

// =====================================================
// API
// =====================================================

const API = "/complaints";

// =====================================================
// CREATE COMPLAINT
// =====================================================

export const createComplaint = async (formData) => {
    const response = await api.post(
        `${API}/`,
        formData
    );

    return response.data;
};

// =====================================================
// CREATE LAWYER CASE
// =====================================================

export const createLawyerCase = async (formData) => {
    const response = await api.post(
        `${API}/lawyer/create`,
        formData
    );

    return response.data;
};

// =====================================================
// GET MY COMPLAINTS
// =====================================================

export const getMyComplaints = async () => {
    const response = await api.get(`${API}/my`);

    return response.data;
};

// =====================================================
// GET POLICE COMPLAINTS
// =====================================================

export const getPoliceComplaints = async () => {
    const response = await api.get(`${API}/all`);

    return response.data;
};

// =====================================================
// GET COMPLAINT BY ID
// =====================================================

export const getComplaintById = async (id) => {
    const response = await api.get(`${API}/${id}`);

    return response.data;
};

// =====================================================
// UPDATE COMPLAINT
// =====================================================

export const updateComplaint = async (id, data) => {
    const response = await api.put(
        `${API}/${id}`,
        data
    );

    return response.data;
};

// =====================================================
// ACCEPT POLICE COMPLAINT
// =====================================================

export const acceptPoliceComplaint = async (id) => {
    const response = await api.put(
        `/police/complaints/${id}/accept`,
        {}
    );

    return response.data;
};

// =====================================================
// UPDATE POLICE COMPLAINT STATUS
// =====================================================

export const updateComplaintStatus = async (id, status) => {
    const response = await api.put(
        `/police/complaints/${id}/status`,
        {
            status
        }
    );

    return response.data;
};

// =====================================================
// ASSIGN POLICE
// =====================================================

export const assignPolice = async (id, policeId) => {
    const response = await api.put(
        `${API}/assign/${id}`,
        {
            policeId
        }
    );

    return response.data;
};

// =====================================================
// ASSIGN LAWYER
// =====================================================

export const assignLawyer = async (id, lawyerId) => {
    const response = await api.put(
        `${API}/assign-lawyer/${id}`,
        {
            lawyerId
        }
    );

    return response.data;
};

// =====================================================
// GET LAWYER COMPLAINTS
// =====================================================

export const getLawyerComplaints = async () => {
    const response = await api.get(
        `${API}/lawyer/my-cases`
    );

    return response.data;
};

// =====================================================
// GET LAWYER COMPLAINT BY ID
// =====================================================

export const getLawyerComplaintById = async (id) => {
    const response = await api.get(
        `${API}/lawyer/cases/${id}`
    );

    return response.data;
};

// =====================================================
// ADD LAWYER NOTE
// =====================================================

export const addLawyerNote = async (id, note) => {
    const response = await api.post(
        `${API}/lawyer/cases/${id}/note`,
        {
            note
        }
    );

    return response.data;
};

// =====================================================
// DELETE COMPLAINT
// =====================================================

export const deleteComplaint = async (id) => {
    const response = await api.delete(`${API}/${id}`);

    return response.data;
};

// =====================================================
// GET COMPLAINT HISTORY
// =====================================================

export const getComplaintHistory = async (id) => {
    const response = await api.get(
        `${API}/history/${id}`
    );

    return response.data;
};

// =====================================================
// ADD INVESTIGATION NOTE
// =====================================================

export const addInvestigationNote = async (id, note) => {
    const response = await api.post(
        `${API}/investigation/${id}`,
        {
            note
        }
    );

    return response.data;
};

// =====================================================
// GENERATE AI CASE ANALYSIS
// =====================================================

export const generateAiCaseAnalysis = async (id) => {
    const response = await api.post(
        `/lawyer-ai/cases/${id}/analyze`,
        {}
    );

    return response.data;
};

// =====================================================
// DOWNLOAD LEGAL REPORT PDF
// =====================================================

export const downloadLegalReportPdf = async (id) => {
    const response = await api.get(
        `/lawyer-cases/${id}/report/pdf`,
        {
            responseType: "blob"
        }
    );

    return response;
};
