import API from "./api";

export const getPayments = async (pgId, month, year) => {
  return API.get(`/payments?pgId=${pgId}&month=${month}&year=${year}`);
};

export const addPayment = async (data) => {
  return API.post("/payments", data);
};

export const getPaymentHistory = async (tenantId) => {
  return API.get(`/payments/tenant/${tenantId}`);
};

export const getAllPayments = async (pgId) => {
  return API.get(`/payments/all?pgId=${pgId}`);
};