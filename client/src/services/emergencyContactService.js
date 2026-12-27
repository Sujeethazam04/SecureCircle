
import api from "../api/axios";

// ==========================================
// EMERGENCY CONTACT API
// ==========================================

// Axios instance already has:
// 1. Production API base URL
// 2. Automatic JWT token attachment
// 3. FormData handling

const API = "/emergency-contact";

// ==========================================
// GET EMERGENCY CONTACTS
// ==========================================

export const getEmergencyContacts = async () => {
    const response = await api.get(API);

    return response.data;
};

// ==========================================
// ADD EMERGENCY CONTACT
// ==========================================

export const addEmergencyContact = async (data) => {
    const response = await api.post(API, data);

    return response.data;
};

// ==========================================
// UPDATE EMERGENCY CONTACT
// ==========================================

export const updateEmergencyContact = async (id, data) => {
    const response = await api.put(`${API}/${id}`, data);

    return response.data;
};

// ==========================================
// DELETE EMERGENCY CONTACT
// ==========================================

export const deleteEmergencyContact = async (id) => {
    const response = await api.delete(`${API}/${id}`);

    return response.data;
};
