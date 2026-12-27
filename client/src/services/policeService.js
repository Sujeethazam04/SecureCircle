
import api from "../api/axios";

// =====================================================
// API
// =====================================================

const API = "/police";

// =====================================================
// ADMIN: GET ALL POLICE OFFICERS
// =====================================================

export const getAllPoliceOfficers = async () => {
    const response = await api.get(`${API}/all`);

    return response.data;
};

// =====================================================
// ADMIN: GET SINGLE POLICE OFFICER
// =====================================================

export const getPoliceOfficerById = async (id) => {
    const response = await api.get(
        `${API}/officer/${id}`
    );

    return response.data;
};

// =====================================================
// POLICE PROFILE
// =====================================================

export const createPoliceProfile = async (data) => {
    const response = await api.post(
        `${API}/profile`,
        data
    );

    return response.data;
};

export const getMyPoliceProfile = async () => {
    const response = await api.get(
        `${API}/profile`
    );

    return response.data;
};

export const updatePoliceProfile = async (data) => {
    const response = await api.put(
        `${API}/profile`,
        data
    );

    return response.data;
};

// =====================================================
// POLICE COMPLAINTS
// =====================================================

export const getAssignedComplaints = async () => {
    const response = await api.get(
        `${API}/complaints`
    );

    return response.data;
};

export const acceptComplaint = async (id) => {
    const response = await api.put(
        `${API}/complaints/${id}/accept`,
        {}
    );

    return response.data;
};

export const updatePoliceComplaintStatus = async (id, status) => {
    const response = await api.put(
        `${API}/complaints/${id}/status`,
        {
            status
        }
    );

    return response.data;
};

// =====================================================
// DUTY MANAGEMENT
// =====================================================

export const startPoliceDuty = async (location) => {
    const response = await api.post(
        `${API}/duty/start`,
        {
            latitude: location.latitude,
            longitude: location.longitude,
            accuracy: location.accuracy
        }
    );

    return response.data;
};

export const stopPoliceDuty = async () => {
    const response = await api.post(
        `${API}/duty/stop`,
        {}
    );

    return response.data;
};

export const getPoliceDutyStatus = async () => {
    const response = await api.get(
        `${API}/duty/status`
    );

    return response.data;
};

// =====================================================
// POLICE LIVE LOCATION
// =====================================================

export const updatePoliceLiveLocation = async (location) => {
    const response = await api.put(
        `${API}/location`,
        {
            latitude: location.latitude,
            longitude: location.longitude,
            accuracy: location.accuracy
        }
    );

    return response.data;
};
