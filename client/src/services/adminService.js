
import axios from "axios";

// =====================================================
// API
// =====================================================

const API = "http://localhost:5000/api/admin";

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
// GET APPROVED LAWYERS
// Existing function for lawyer assignment
// =====================================================

export const getAllLawyers = async () => {
    const response = await axios.get(
        `${API}/lawyers`,
        getConfig()
    );

    return response.data;
};

// =====================================================
// GET ALL REGISTERED LAWYERS
// Admin Lawyer Management
// =====================================================

export const getAllRegisteredLawyers = async () => {
    const response = await axios.get(
        `${API}/lawyers/registered`,
        getConfig()
    );

    return response.data;
};
