import axios from "axios";

const API =
  "http://localhost:5000/api/police-alert";


const getConfig = () => {

  const token =
    localStorage.getItem("token");

  return {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };

};


export const getPoliceAlerts = async () => {

  const response =
    await axios.get(
      API,
      getConfig()
    );

  return response.data;

};


export const updatePoliceStatus = async (
  id,
  status
) => {

  const response =
    await axios.put(
      `${API}/${id}`,
      {
        status,
      },
      getConfig()
    );

  return response.data;

};