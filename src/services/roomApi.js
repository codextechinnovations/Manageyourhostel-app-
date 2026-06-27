import API from "./api";

export const getRooms = async (hostelId) => {
  return API.get(`/rooms?hostelId=${hostelId}`);
};

export const addRoom = async (data) => {
  return API.post("/rooms", data);
};

export const updateRoom = async (id, data) => {
  return API.put(`/rooms/${id}`, data);
};

export const deleteRoom = async (id) => {
  return API.delete(`/rooms/${id}`);
};

export const getRoomDetails = async (id) => {
  return API.get(`/rooms/${id}`);
};