import API from "./api";

export const getTenants = async (hostelId) => {
  return API.get(`/tenants?hostelId=${hostelId}`);
};

export const addTenant = async (data) => {
  return API.post("/tenants", data);
};

export const updateTenant = async (id, data) => {
  return API.put(`/tenants/${id}`, data);
};

export const deleteTenant = async (id) => {
  return API.delete(`/tenants/${id}`);
};

export const getTenantDetails = async (id) => {
  return API.get(`/tenants/${id}`);
};

export const updateTenantStatus = async (id, status) => {
  return API.patch(`/tenants/${id}/status`, { status });
};