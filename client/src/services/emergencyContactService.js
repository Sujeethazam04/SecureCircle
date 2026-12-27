import axios from "axios";

const API =
  "http://localhost:5000/api/emergency-contact";

// ============================
// AUTH CONFIG
// ============================

const getConfig = () => {
  return {
    headers: {
      Authorization:
        `Bearer ${localStorage.getItem("token")}`,
    },
  };
};

// ============================
// GET CONTACTS
// ============================

export const getEmergencyContacts =
  async () => {
    const response = await axios.get(
      API,
      getConfig()
    );

    return response.data;
  };

// ============================
// ADD CONTACT
// ============================

export const addEmergencyContact =
  async (data) => {
    const response = await axios.post(
      API,
      data,
      getConfig()
    );

    return response.data;
  };

// ============================
// UPDATE CONTACT
// ============================

export const updateEmergencyContact =
  async (id, data) => {
    const response = await axios.put(
      `${API}/${id}`,
      data,
      getConfig()
    );

    return response.data;
  };

// ============================
// DELETE CONTACT
// ============================

export const deleteEmergencyContact =
  async (id) => {
    const response = await axios.delete(
      `${API}/${id}`,
      getConfig()
    );

    return response.data;
  };