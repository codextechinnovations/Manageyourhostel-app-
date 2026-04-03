import API from "./api";

export const getBankAccount = async (pgId) => {
  return API.get(`/bank-account?pgId=${pgId}`);
};

export const addBankAccount = async (data) => {
  return API.post("/bank-account", data);
};

export const updateBankAccount = async (id, data) => {
  return API.put(`/bank-account/${id}`, data);
};

export const deleteBankAccount = async (id) => {
  return API.delete(`/bank-account/${id}`);
};