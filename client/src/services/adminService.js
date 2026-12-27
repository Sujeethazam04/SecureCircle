
import api from "../api/axios";

// =====================================================
// API
// =====================================================

const API = "/admin";

// =====================================================
// GET APPROVED LAWYERS
// Existing function for lawyer assignment
// =====================================================

export const getAllLawyers = async () => {
    const response = await api.get(`${API}/lawyers`);

    return response.data;
};

// =====================================================
// GET ALL REGISTERED LAWYERS
// Admin Lawyer Management
// =====================================================

export const getAllRegisteredLawyers = async () => {
    const response = await api.get(
        `${API}/lawyers/registered`
    );

    return response.data;
};
