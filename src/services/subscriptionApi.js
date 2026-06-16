import API from "./api";

export const getSubscriptionStatus = async () => {
  const response = await API.get("/pg-owner/subscription");
  return response.data?.data || response.data || response;
};
