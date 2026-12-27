
import api from "../api/axios";

// =====================================================
// API
// =====================================================

const API = "/police-alert";

// =====================================================
// GET POLICE ALERTS
// =====================================================

export const getPoliceAlerts = async () => {
    const response = await api.get(API);

    return response.data;
};

// =====================================================
// UPDATE POLICE STATUS
// =====================================================

export const updatePoliceStatus = async (id, status) => {
    const response = await api.put(
        `${API}/${id}`,
        {
            status
        }
    );

    return response.data;
};
