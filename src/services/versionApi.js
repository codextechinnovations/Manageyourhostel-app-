import Constants from "expo-constants";
import { Platform } from "react-native";
import API from "../api/axios";

const ANDROID_FALLBACK_URL =
  "https://play.google.com/store/apps/details?id=com.manageyourpg.getyourstay";

const parseNumber = (val, fallback) => {
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
};

export const getLocalVersion = () => {
  const expoCfg = Constants.expoConfig || Constants.manifest2?.extra?.expoClient;
  const nativeVersion = Constants.nativeAppVersion;
  const nativeBuild = Constants.nativeBuildVersion;

  const versionName =
    expoCfg?.version ||
    nativeVersion ||
    Constants.manifest?.version ||
    "1.0.0";

  const versionCode = parseNumber(
    expoCfg?.android?.versionCode ??
      expoCfg?.ios?.buildNumber ??
      nativeBuild,
    0
  );

  return { versionName, versionCode, platform: Platform.OS };
};

export const getRemoteVersion = async () => {
  const platform = Platform.OS === "ios" ? "ios" : "android";
  const res = await API.get(`/app/version?platform=${platform}`);
  if (res?.data?.success) return res.data.data;
  return null;
};

const compareVersions = (local, remote) => {
  if (!remote) return { hasUpdate: false, isForce: false };
  const localCode = parseNumber(local.versionCode, 0);
  const remoteCode = parseNumber(remote.versionCode, 0);
  const hasUpdate = remoteCode > localCode;
  return {
    hasUpdate,
    isForce: hasUpdate && !!remote.forceUpdate,
  };
};

export const buildStoreUrl = (remote) => {
  if (remote?.updateUrl) return remote.updateUrl;
  if (Platform.OS === "ios") return "https://apps.apple.com/";
  return ANDROID_FALLBACK_URL;
};

export const checkForUpdate = async () => {
  try {
    const local = getLocalVersion();
    const remote = await getRemoteVersion();
    const status = compareVersions(local, remote);
    if (!status.hasUpdate) return null;
    return {
      local,
      remote,
      storeUrl: buildStoreUrl(remote),
      force: status.isForce,
    };
  } catch (err) {
    return null;
  }
};
