import axios from "axios";


// =====================================================
// API
// =====================================================

const API =
    "http://localhost:5000/api/complaints";


// =====================================================
// AUTH CONFIG
// =====================================================

const getConfig = () => {

    const token =
        localStorage.getItem("token");

    return {
        headers: {
            Authorization: `Bearer ${token}`
        }
    };

};


// =====================================================
// CREATE COMPLAINT
// =====================================================

export const createComplaint = async (
    formData
) => {

    const response =
        await axios.post(
            `${API}/`,
            formData,
            {
                ...getConfig(),
                headers: {
                    ...getConfig().headers,
                    "Content-Type":
                        "multipart/form-data"
                }
            }
        );

    return response.data;

};


// =====================================================
// CREATE LAWYER CASE
// =====================================================

export const createLawyerCase = async (
    formData
) => {

    const response =
        await axios.post(
            `${API}/lawyer/create`,
            formData,
            {
                ...getConfig(),
                headers: {
                    ...getConfig().headers,
                    "Content-Type":
                        "multipart/form-data"
                }
            }
        );

    return response.data;

};


// =====================================================
// GET MY COMPLAINTS
// =====================================================

export const getMyComplaints = async () => {

    const response =
        await axios.get(
            `${API}/my`,
            getConfig()
        );

    return response.data;

};


// =====================================================
// GET POLICE COMPLAINTS
// =====================================================

export const getPoliceComplaints = async () => {

    const response =
        await axios.get(
            `${API}/all`,
            getConfig()
        );

    return response.data;

};


// =====================================================
// GET COMPLAINT BY ID
// =====================================================

export const getComplaintById = async (
    id
) => {

    const response =
        await axios.get(
            `${API}/${id}`,
            getConfig()
        );

    return response.data;

};


// =====================================================
// UPDATE COMPLAINT
// =====================================================

export const updateComplaint = async (
    id,
    data
) => {

    const response =
        await axios.put(
            `${API}/${id}`,
            data,
            getConfig()
        );

    return response.data;

};

// =====================================================
// ACCEPT POLICE COMPLAINT
// =====================================================

export const acceptPoliceComplaint = async (id) => {
    const response = await axios.put(
        `http://localhost:5000/api/police/complaints/${id}/accept`,
        {},
        getConfig()
    );

    return response.data;
};
// =====================================================
// UPDATE COMPLAINT STATUS
// =====================================================

// =====================================================
// UPDATE POLICE COMPLAINT STATUS
// =====================================================

export const updateComplaintStatus = async (
    id,
    status
) => {

    const response =
        await axios.put(
            `http://localhost:5000/api/police/complaints/${id}/status`,
            {
                status
            },
            getConfig()
        );

    return response.data;

};

// =====================================================
// ASSIGN POLICE
// =====================================================

export const assignPolice = async (
    id,
    policeId
) => {

    const response =
        await axios.put(
            `${API}/assign/${id}`,
            {
                policeId
            },
            getConfig()
        );

    return response.data;

};


// =====================================================
// ASSIGN LAWYER
// =====================================================

export const assignLawyer = async (
    id,
    lawyerId
) => {

    const response =
        await axios.put(
            `${API}/assign-lawyer/${id}`,
            {
                lawyerId
            },
            getConfig()
        );

    return response.data;

};


// =====================================================
// GET LAWYER COMPLAINTS
// =====================================================

export const getLawyerComplaints =
    async () => {

        const response =
            await axios.get(
                `${API}/lawyer/my-cases`,
                getConfig()
            );

        return response.data;

    };


// =====================================================
// GET LAWYER COMPLAINT BY ID
// =====================================================

export const getLawyerComplaintById =
    async (id) => {

        const response =
            await axios.get(
                `${API}/lawyer/cases/${id}`,
                getConfig()
            );

        return response.data;

    };


// =====================================================
// ADD LAWYER NOTE
// =====================================================

export const addLawyerNote = async (
    id,
    note
) => {

    const response =
        await axios.post(
            `${API}/lawyer/cases/${id}/note`,
            {
                note
            },
            getConfig()
        );

    return response.data;

};


// =====================================================
// DELETE COMPLAINT
// =====================================================

export const deleteComplaint = async (
    id
) => {

    const response =
        await axios.delete(
            `${API}/${id}`,
            getConfig()
        );

    return response.data;

};


// =====================================================
// GET COMPLAINT HISTORY
// =====================================================

export const getComplaintHistory = async (
    id
) => {

    const response =
        await axios.get(
            `${API}/history/${id}`,
            getConfig()
        );

    return response.data;

};


// =====================================================
// ADD INVESTIGATION NOTE
// =====================================================

export const addInvestigationNote = async (
    id,
    note
) => {

    const response =
        await axios.post(
            `${API}/investigation/${id}`,
            {
                note
            },
            getConfig()
        );

    return response.data;

};


// =====================================================
// GENERATE AI CASE ANALYSIS
// =====================================================

export const generateAiCaseAnalysis =
    async (id) => {

        const token =
            localStorage.getItem("token");

        const response =
            await axios.post(
                `http://localhost:5000/api/lawyer-ai/cases/${id}/analyze`,
                {},
                {
                    headers: {
                        Authorization:
                            `Bearer ${token}`
                    }
                }
            );

        return response.data;

    };


// =====================================================
// DOWNLOAD LEGAL REPORT PDF
// =====================================================

export const downloadLegalReportPdf =
    async (id) => {

        const token =
            localStorage.getItem("token");


        const response =
            await axios.get(
                `http://localhost:5000/api/lawyer-cases/${id}/report/pdf`,
                {
                    headers: {
                        Authorization:
                            `Bearer ${token}`
                    },

                    responseType: "blob"
                }
            );


        return response;

    };