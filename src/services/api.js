import axios from "axios";
import Toast from "react-native-toast-message";
import {
  getAccessToken,
  getRefreshToken,
  setTokens,
  clearTokens
} from "./tokenService";
import { navigate } from "../navigation/RootNavigation";

const API = axios.create({
  baseURL: "https://api.manageyourpg.com/api",
  timeout: 10000,
});

// ==============================
// 🔁 REFRESH CONTROL
// ==============================
let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach(prom => {
    if (error) prom.reject(error);
    else prom.resolve(token);
  });
  failedQueue = [];
};


// ==============================
// 📤 REQUEST INTERCEPTOR
// ==============================
API.interceptors.request.use(
  async (config) => {
    const token = await getAccessToken();

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);


// ==============================
// 📥 RESPONSE INTERCEPTOR
// ==============================
API.interceptors.response.use(
  (response) => response,

  async (error) => {
    const originalRequest = error.config;

    // 🔥 HANDLE 401 (TOKEN EXPIRED)
    if (error.response?.status === 401) {

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then((token) => {
          originalRequest.headers.Authorization = `Bearer ${token}`;
          return API(originalRequest);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const refreshToken = await getRefreshToken();

        const res = await axios.post(
          "https://api.manageyourpg.com/api/pg-owner/refresh",
          { refreshToken }
        );

        const { accessToken, refreshToken: newRefresh } = res.data;

        await setTokens(accessToken, newRefresh);

        processQueue(null, accessToken);

        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return API(originalRequest);

      } catch (err) {
        processQueue(err, null);

        await clearTokens();
        navigate("Login");

        return Promise.reject(err);

      } finally {
        isRefreshing = false;
      }
    }

    // 🔥 GLOBAL ERROR HANDLER
    if (
      error.code === "ECONNABORTED" ||
      error.message === "Network Error" ||
      !error.response
    ) {
      return Promise.reject(error);
    }
    const message =
      error.response?.data?.message || "Something went wrong";

    Toast.show({
      type: "error",
      text1: "Error",
      text2: message,
    });

    return Promise.reject(error);
  }
);

export default API;