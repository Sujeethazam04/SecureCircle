
import api from "../api/axios";

// ==========================================
// GET ALL SOS ALERTS
// ==========================================

export const getAdminSOSAlerts = async () => {
    const response = await api.get("/admin/police-alerts");
    return response.data;
};

// ==========================================
// GET APPROVED POLICE OFFICERS
// ==========================================

export const getAssignablePoliceOfficers = async () => {
    const response = await api.get(
        "/admin/police-alerts/available-officers"
    );

    return response.data;
};

// ==========================================
// ASSIGN / REASSIGN POLICE OFFICER
// ==========================================

export const assignPoliceToSOS = async (alertId, policeId) => {
    const response = await api.put(
        `/admin/police-alerts/${alertId}/assign`,
        { policeId }
    );

    return response.data;
};
