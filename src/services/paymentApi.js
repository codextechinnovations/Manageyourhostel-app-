import API from "./api";

export const getPayments = async (hostelId, month, year) => {
  return API.get(`/payments?hostelId=${hostelId}&month=${month}&year=${year}`);
};

export const addPayment = async (data) => {
  return API.post("/payments", data);
};

export const getPaymentHistory = async (tenantId) => {
  return API.get(`/payments/tenant/${tenantId}`);
};

export const getAllPayments = async (hostelId) => {
  return API.get(`/payments/all?hostelId=${hostelId}`);
};