import api from "../api/axios";


export const createSOS = async () => {

  const response = await api.post(
    "/sos/create"
  );

  return response.data;

};

// Delete SOS History
export const deleteSosHistory = async (id) => {
  const response = await axios.delete(
    `${API}/history/${id}`,
    getConfig()
  );

  return response.data;
};