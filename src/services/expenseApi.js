import API from "./api";

export const getExpenses = async (hostelId, month) => {
  return API.get(`/expenses?hostelId=${hostelId}&month=${month}`);
};

export const addExpense = async (data) => {
  return API.post("/expenses", data);
};

export const updateExpense = async (id, data) => {
  return API.put(`/expenses/${id}`, data);
};

export const deleteExpense = async (id) => {
  return API.delete(`/expenses/${id}`);
};