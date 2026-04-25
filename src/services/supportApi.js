import API from "./api";

export const supportApi = {
  submitRequest: async (data) => {
    const response = await API.post("/support", data);
    return response.data;
  },
  
  getMyRequests: async (ownerId) => {
    const response = await API.get(`/support/owner/${ownerId}`);
    return response.data;
  }
};
