import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import Constants from "expo-constants";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import API from "../services/api";
import { safeParse } from "../helper/safeParse";

const PLATFORM = Platform.OS === "ios" ? "ios" : "android";

export async function registerForPushNotificationsAsync() {
  let token;

  if (Device.isDevice) {
    const { status: existingStatus } =
      await Notifications.getPermissionsAsync();

    let finalStatus = existingStatus;

    if (existingStatus !== "granted") {
      const { status } =
        await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== "granted") {
      console.log("Push notification permission not granted");
      return null;
    }

    token = (await Notifications.getExpoPushTokenAsync()).data;
    console.log("EXPO TOKEN:", token);

    // Register token with backend so admin can send push notifications
    await syncPushTokenWithBackend(token);
  } else {
    console.log("Use real device for push notifications");
  }

  return token;
}

async function syncPushTokenWithBackend(token) {
  try {
    const ownerString = await AsyncStorage.getItem("owner");
    if (!ownerString) return;

    const owner = safeParse(ownerString, null);
    if (!owner?._id) return;

    await API.post("/notifications/push-token", {
      userId: owner._id,
      userType: "owner",
      token,
      platform: PLATFORM,
    });
    console.log("Push token synced with backend");
  } catch (err) {
    console.error("Failed to sync push token:", err?.response?.data || err.message);
  }
}

export async function unregisterPushToken(token) {
  try {
    const ownerString = await AsyncStorage.getItem("owner");
    if (!ownerString) return;

    const owner = safeParse(ownerString, null);
    if (!owner?._id) return;

    await API.delete("/notifications/push-token", {
      data: { userId: owner._id, token },
    });
  } catch (err) {
    console.error("Failed to unregister push token:", err?.response?.data || err.message);
  }
}
