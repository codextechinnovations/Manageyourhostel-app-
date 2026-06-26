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
    console.log("Error downloading PG logo:", e);
    return null;
  }
};

export const getAppLogoBase64 = async () => {
  try {
    const asset = Image.resolveAssetSource(APP_LOGO_SOURCE);
    if (!asset?.uri) return null;
    return await getBase64FromUri(asset.uri);
  } catch (e) {
    console.log("Error getting app logo:", e);
    return null;
  }
};

const fetchPgFromServer = async (pgId) => {
  if (!pgId) return null;
  try {
    const res = await API.get(`/pg/${pgId}`);
    const pg = res?.data?.data || res?.data;
    return pg || null;
  } catch (e) {
    console.log("Error fetching PG from server:", e);
    return null;
  }
};

const updateStoredPg = async (pg) => {
  if (!pg?._id) return;
  try {
    const pgs = await AsyncStorage.getItem("pgs");
    const parsedPgs = safeParse(pgs, []);
    const idx = parsedPgs.findIndex((p) => p._id === pg._id);
    const updatedPg = {
      ...(idx >= 0 ? parsedPgs[idx] : {}),
      _id: pg._id,
      name: pg.name,
      address: pg.address,
      city: pg.city,
      area: pg.area,
      type: pg.type,
      qrCode: pg.qrCode,
      logo: pg.logo,
      checkin_url: pg.checkin_url,
      isVerified: pg.isVerified,
      totalRooms: pg.totalRooms,
      longTermRent: pg.longTermRent,
      shortTermRent: pg.shortTermRent,
    };
    if (idx >= 0) parsedPgs[idx] = updatedPg;
    else parsedPgs.push(updatedPg);
    await AsyncStorage.setItem("pgs", JSON.stringify(parsedPgs));
  } catch (e) {
    console.log("Error updating stored PG:", e);
  }
};

export const getPgLogoBase64 = async (pgId) => {
  try {
    let logoUrl = null;

    // 1. Try logo URL from AsyncStorage first
    const pgs = await AsyncStorage.getItem("pgs");
    const parsedPgs = safeParse(pgs, []);
    const storedPg = parsedPgs.find((p) => p._id === pgId) || parsedPgs[0];
    logoUrl = storedPg?.logo;

    // 2. If not in AsyncStorage, fetch PG from server
    if (!logoUrl && pgId) {
      const serverPg = await fetchPgFromServer(pgId);
      if (serverPg?.logo) {
        logoUrl = serverPg.logo;
        await updateStoredPg(serverPg);
      }
    }

    // 3. Download logo and convert to base64
    if (logoUrl) {
      const base64 = await downloadLogoToBase64(logoUrl, "pg_logo.png");
      if (base64) return base64;
    }

    return await getAppLogoBase64();
  } catch (e) {
    console.log("Error getting PG logo:", e);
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
