import API from "./api";

// ➕ Add Room
export const addRoomAPI = (data) => {
  return API.post("/rooms/add", data);
};

// 📋 Get Rooms (pagination + search)
export const getRoomsAPI = (params) => {
  return API.get("/rooms", { params });
};

// ✏️ Update Room
export const updateRoomAPI = (id, data) => {
  return API.put(`/rooms/${id}`, data);
};

// ❌ Delete Room
export const deleteRoomAPI = (id) => {
  return API.delete(`/rooms/${id}`);
};