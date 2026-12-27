import axios from "axios";

const API = "http://localhost:5000/api/police";

// =====================================================
// AUTH CONFIG
// =====================================================

const getConfig = () => {
    const token = localStorage.getItem("token");

    return {
        headers: {
            Authorization: `Bearer ${token}`
        }
    };
};

// =====================================================
// ADMIN: GET ALL POLICE OFFICERS
// =====================================================

export const getAllPoliceOfficers = async () => {
    const response = await axios.get(`${API}/all`, getConfig());
    return response.data;
};

// =====================================================
// ADMIN: GET SINGLE POLICE OFFICER
// =====================================================

export const getPoliceOfficerById = async (id) => {
    const response = await axios.get(
        `${API}/officer/${id}`,
        getConfig()
    );

    return response.data;
};

// =====================================================
// POLICE PROFILE
// =====================================================

export const createPoliceProfile = async (data) => {
    const response = await axios.post(
        `${API}/profile`,
        data,
        getConfig()
    );

    return response.data;
};

export const getMyPoliceProfile = async () => {
    const response = await axios.get(
        `${API}/profile`,
        getConfig()
    );

    return response.data;
};

export const updatePoliceProfile = async (data) => {
    const response = await axios.put(
        `${API}/profile`,
        data,
        getConfig()
    );

    return response.data;
};

// =====================================================
// POLICE COMPLAINTS
// =====================================================

export const getAssignedComplaints = async () => {
    const response = await axios.get(
        `${API}/complaints`,
        getConfig()
    );

    return response.data;
};

export const acceptComplaint = async (id) => {
    const response = await axios.put(
        `${API}/complaints/${id}/accept`,
        {},
        getConfig()
    );

    return response.data;
};

export const updatePoliceComplaintStatus = async (id, status) => {
    const response = await axios.put(
        `${API}/complaints/${id}/status`,
        { status },
        getConfig()
    );

    return response.data;
};

// =====================================================
// DUTY MANAGEMENT
// =====================================================

export const startPoliceDuty = async (location) => {
    const response = await axios.post(
        `${API}/duty/start`,
        {
            latitude: location.latitude,
            longitude: location.longitude,
            accuracy: location.accuracy
        },
        getConfig()
    );

    return response.data;
};

export const stopPoliceDuty = async () => {
    const response = await axios.post(
        `${API}/duty/stop`,
        {},
        getConfig()
    );

    return response.data;
};

export const getPoliceDutyStatus = async () => {
    const response = await axios.get(
        `${API}/duty/status`,
        getConfig()
    );

    return response.data;
};

// =====================================================
// POLICE LIVE LOCATION
// =====================================================

export const updatePoliceLiveLocation = async (location) => {
    const response = await axios.put(
        `${API}/location`,
        {
            latitude: location.latitude,
            longitude: location.longitude,
            accuracy: location.accuracy
        },
        getConfig()
    );

    return response.data;
};