import AsyncStorage from "@react-native-async-storage/async-storage";
import { safeParse } from "./safeParse";

export const getHostelId = async () => {
  try {
    const hostelId = await AsyncStorage.getItem("hostel_id");
    // AsyncStorage stores only strings; guard against the literal "null" string
    if (!hostelId || hostelId === "null" || hostelId === "undefined") {
      return null;
    }
    return hostelId;
  } catch (e) {
    console.log("Error getting hostel_id:", e);
    return null;
  }
};

export const isValidHostelId = (id) => {
  return typeof id === "string" && /^[0-9a-fA-F]{24}$/.test(id);
};

export const getHostelDetails = async () => {
  try {
    const hostels = await AsyncStorage.getItem("hostels");
    const hostelId = await AsyncStorage.getItem("hostel_id");
    if (hostels) {
      const parsed = safeParse(hostels, []);
      const current = parsed.find(p => p._id === hostelId) || parsed[0];
      return current;
    }
    return null;
  } catch (e) {
    console.log("Error getting hostel details:", e);
    return null;
  }
};