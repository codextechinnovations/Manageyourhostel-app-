import AsyncStorage from "@react-native-async-storage/async-storage";
import { safeParse } from "./safeParse";

export const getPgId = async () => {
  try {
    const pgId = await AsyncStorage.getItem("pg_id");
    return pgId;
  } catch (e) {
    console.log("Error getting pg_id:", e);
    return null;
  }
};

export const getPgDetails = async () => {
  try {
    const pgs = await AsyncStorage.getItem("pgs");
    const pgId = await AsyncStorage.getItem("pg_id");
    if (pgs) {
      const parsed = safeParse(pgs, []);
      const current = parsed.find(p => p._id === pgId) || parsed[0];
      return current;
    }
    return null;
  } catch (e) {
    console.log("Error getting pg details:", e);
    return null;
  }
};