import axios from "axios";

const API = axios.create({
  baseURL: " https://impulsive-bert-beardlike.ngrok-free.dev/api",
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor
API.interceptors.request.use(
  async (config) => {
    // attach token here if needed
    const token = null;

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor
API.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const code = error.response?.data?.code;
    if (error.response?.status === 401 && code === "SUBSCRIPTION_REQUIRED") {
      const subscriptionError = new Error("SUBSCRIPTION_REQUIRED");
      subscriptionError.subscriptionHandled = true;
      subscriptionError.subscription = error.response.data.subscription;
      return Promise.reject(subscriptionError);
    }
    if (error.response?.status === 403 && code === "SUBSCRIPTION_REQUIRED") {
      const subscriptionError = new Error("SUBSCRIPTION_REQUIRED");
      subscriptionError.subscriptionHandled = true;
      subscriptionError.subscription = error.response.data.subscription;
      return Promise.reject(subscriptionError);
    }
    return Promise.reject(error);
  }
);

export default API;
