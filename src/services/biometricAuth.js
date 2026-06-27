// import * as LocalAuthentication from "expo-local-authentication";
import AsyncStorage from "@react-native-async-storage/async-storage";

const BIOMETRIC_ENABLED_KEY = "biometricEnabled";

export const isBiometricAvailable = async () => {
 
  return null; // Disable biometric authentication for now  
};

export const getBiometricTypes = async () => {
  return null; // Disable biometric authentication for now
};

export const isBiometricEnabled = async () => {
  try {
    const value = await AsyncStorage.getItem(BIOMETRIC_ENABLED_KEY);
    return value === "true";
  } catch {
    return false;
  }
};

export const setBiometricEnabled = async (enabled) => {
  await AsyncStorage.setItem(BIOMETRIC_ENABLED_KEY, enabled ? "true" : "false");
};

export const authenticateWithBiometric = async (
  promptMessage = "Unlock ManageYourHostel",
  fallbackLabel = "Use passcode",
) => {
  return null; // Disable biometric authentication for now
};
