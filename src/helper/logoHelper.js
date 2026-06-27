import { Image } from "react-native";
import * as FileSystem from "expo-file-system/legacy";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { safeParse } from "./safeParse";
import API from "../services/api";

const APP_LOGO_SOURCE = require("../../assets/logo.png");

const getBase64FromUri = async (uri) => {
  try {
    const base64 = await FileSystem.readAsStringAsync(uri, {
      encoding: FileSystem.EncodingType.Base64,
    });
    return base64;
  } catch (e) {
    console.log("Error reading image as base64:", e);
    return null;
  }
};

const downloadLogoToBase64 = async (logoUrl, fileName) => {
  if (!logoUrl) return null;
  try {
    const fileUri = FileSystem.cacheDirectory + fileName;
    await FileSystem.downloadAsync(logoUrl, fileUri);
    return await getBase64FromUri(fileUri);
  } catch (e) {
    console.log("Error downloading Hostel logo:", e);
    return null;
  }
};

export const getAppLogoBase64 = async () => {
  try {
    const asset = Image.resolveAssetSource(APP_LOGO_SOURCE);
    if (!asset?.uri) return null;

    let uri = asset.uri;
    // In dev mode the asset URI is a packager URL (http://...), which
    // FileSystem.readAsStringAsync cannot read directly. Download it to
    // the cache first so it works in both dev and production builds.
    if (uri.startsWith("http://") || uri.startsWith("https://")) {
      const cachedUri = FileSystem.cacheDirectory + "app_logo.png";
      const { uri: downloadedUri } = await FileSystem.downloadAsync(
        uri,
        cachedUri,
      );
      uri = downloadedUri;
    }

    return await getBase64FromUri(uri);
  } catch (e) {
    console.log("Error getting app logo:", e);
    return null;
  }
};

const fetchHostelFromServer = async (hostelId) => {
  if (!hostelId) return null;
  try {
    const res = await API.get(`/hostel/${hostelId}`);
    const hostel = res?.data?.data || res?.data;
    return hostel || null;
  } catch (e) {
    console.log("Error fetching Hostel from server:", e);
    return null;
  }
};

const updateStoredHostel = async (hostel) => {
  if (!hostel?._id) return;
  try {
    const hostels = await AsyncStorage.getItem("hostels");
    const parsedHostels = safeParse(hostels, []);
    const idx = parsedHostels.findIndex((p) => p._id === hostel._id);
    const updatedHostel = {
      ...(idx >= 0 ? parsedHostels[idx] : {}),
      _id: hostel._id,
      name: hostel.name,
      address: hostel.address,
      city: hostel.city,
      area: hostel.area,
      type: hostel.type,
      qrCode: hostel.qrCode,
      logo: hostel.logo,
      checkin_url: hostel.checkin_url,
      isVerified: hostel.isVerified,
      totalRooms: hostel.totalRooms,
      longTermRent: hostel.longTermRent,
      shortTermRent: hostel.shortTermRent,
    };
    if (idx >= 0) parsedHostels[idx] = updatedHostel;
    else parsedHostels.push(updatedHostel);
    await AsyncStorage.setItem("hostels", JSON.stringify(parsedHostels));
  } catch (e) {
    console.log("Error updating stored Hostel:", e);
  }
};

export const getHostelLogoBase64 = async (hostelId) => {
  try {
    let logoUrl = null;

    // 1. Try logo URL from AsyncStorage first
    const hostels = await AsyncStorage.getItem("hostels");
    const parsedHostels = safeParse(hostels, []);
    const storedHostel = parsedHostels.find((p) => p._id === hostelId) || parsedHostels[0];
    logoUrl = storedHostel?.logo;

    // 2. If not in AsyncStorage, fetch Hostel from server
    if (!logoUrl && hostelId) {
      const serverHostel = await fetchHostelFromServer(hostelId);
      if (serverHostel?.logo) {
        logoUrl = serverHostel.logo;
        await updateStoredHostel(serverHostel);
      }
    }

    // 3. Download logo and convert to base64
    if (logoUrl) {
      const base64 = await downloadLogoToBase64(logoUrl, "hostel_logo.png");
      if (base64) return base64;
    }

    return await getAppLogoBase64();
  } catch (e) {
    console.log("Error getting Hostel logo:", e);
    return getAppLogoBase64();
  }
};

export const getRemoteImageBase64 = async (
  url,
  fileName = "remote_image.png",
) => {
  if (!url) return null;

  // Handle inline base64 data URIs directly
  if (url.startsWith("data:image")) {
    try {
      const base64 = url.split(",")[1];
      return base64 || null;
    } catch (e) {
      console.log("Error parsing data URI:", e);
      return null;
    }
  }

  try {
    const fileUri = FileSystem.cacheDirectory + fileName;
    await FileSystem.downloadAsync(url, fileUri);
    const base64 = await FileSystem.readAsStringAsync(fileUri, {
      encoding: FileSystem.EncodingType.Base64,
    });
    return base64;
  } catch (e) {
    console.log("Error converting remote image to base64:", e);
    return null;
  }
};

export const getImageHtml = (
  base64,
  sizeStyle = "",
  mimeType = "image/png",
) => {
  if (!base64) return "";
  return `<img src="data:${mimeType};base64,${base64}" style="${sizeStyle}" />`;
};

export const getLogoHtml = (base64, size = 40) => {
  if (!base64) return "";
  return `<img src="data:image/png;base64,${base64}" style="width:${size}px; height:${size}px; object-fit:contain; border-radius:8px;" />`;
};
