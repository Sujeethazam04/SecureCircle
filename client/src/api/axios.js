import axios from "axios";

const api = axios.create({
    baseURL: "http://localhost:5000/api",
    headers: {
        "Content-Type": "application/json",
    },
});

// ==========================================
// AUTOMATICALLY ATTACH JWT TOKEN
// ==========================================

api.interceptors.request.use(
    (config) => {

        const token = localStorage.getItem("token");

        if (token) {
            config.headers.Authorization =
                `Bearer ${token}`;
        }

        // ==========================================
        // IMPORTANT
        // If request is FormData, remove the default
        // JSON Content-Type.
        // Browser will automatically create the correct
        // multipart/form-data boundary.
        // ==========================================

        if (config.data instanceof FormData) {
            delete config.headers["Content-Type"];
        }

        return config;
    },

    (error) => {
        return Promise.reject(error);
    }
);

export default api;