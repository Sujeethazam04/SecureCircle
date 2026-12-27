import api from "../api/axios";


export const updateLocation = async(locationData)=>{

  const response = await api.put(
    "/location/update",
    locationData
  );


  return response.data;

};