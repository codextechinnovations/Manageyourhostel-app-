import React, { useState } from "react";
import { NavigationContainer } from "@react-navigation/native";
import AuthNavigator from "./src/navigation/AuthNavigator";
import { SafeAreaProvider } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";
import { StatusBar } from "react-native";
import { View, StyleSheet } from "react-native";

import { navigationRef } from "./src/navigation/RootNavigation";
import { LoaderProvider } from "./src/context/LoaderContext";
import GlobalLoader from "./src/components/GlobalLoader";
import { LanguageProvider } from "./src/i18n/LanguageContext";
import * as Notifications from "expo-notifications";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import SplashScreen from "./src/components/SplashScreen";
import { ClerkProvider } from "@clerk/clerk-expo";
import * as SecureStore from "expo-secure-store";

// Token cache — keeps user logged in between app restarts
const tokenCache = {
  async getToken(key) {
    return SecureStore.getItemAsync(key);
  },
  async saveToken(key, value) {
    return SecureStore.setItemAsync(key, value);
  },
};
// ✅ FONT IMPORTS
import {
  useFonts,
  Poppins_100Thin,
  Poppins_100Thin_Italic,
  Poppins_200ExtraLight,
  Poppins_200ExtraLight_Italic,
  Poppins_300Light,
  Poppins_300Light_Italic,
  Poppins_400Regular,
  Poppins_400Regular_Italic,
  Poppins_500Medium,
  Poppins_500Medium_Italic,
  Poppins_600SemiBold,
  Poppins_600SemiBold_Italic,
  Poppins_700Bold,
  Poppins_700Bold_Italic,
  Poppins_800ExtraBold,
  Poppins_800ExtraBold_Italic,
  Poppins_900Black,
  Poppins_900Black_Italic,
} from "@expo-google-fonts/poppins";
import AppLoading from "expo-app-loading";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export default function App() {
  const [showSplash, setShowSplash] = useState(true);

  const [fontsLoaded] = useFonts({
    Poppins_100Thin,
    Poppins_100Thin_Italic,
    Poppins_200ExtraLight,
    Poppins_200ExtraLight_Italic,
    Poppins_300Light,
    Poppins_300Light_Italic,
    Poppins_400Regular,
    Poppins_400Regular_Italic,
    Poppins_500Medium,
    Poppins_500Medium_Italic,
    Poppins_600SemiBold,
    Poppins_600SemiBold_Italic,
    Poppins_700Bold,
    Poppins_700Bold_Italic,
    Poppins_800ExtraBold,
    Poppins_800ExtraBold_Italic,
    Poppins_900Black,
    Poppins_900Black_Italic,
  });

  if (!fontsLoaded) {
    return <AppLoading />;
  }

  const handleSplashFinish = () => {
    setShowSplash(false);
  };

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor="#0b1660" />
      <ClerkProvider
        publishableKey="pk_test_ZW5nYWdpbmctcGlnZW9uLTQzLmNsZXJrLmFjY291bnRzLmRldiQ"
        tokenCache={tokenCache}
      >
        <SafeAreaProvider>
          <LanguageProvider>
            <LoaderProvider>
              <GestureHandlerRootView style={{ flex: 1 }}>
                {showSplash ? (
                  <SplashScreen onFinish={handleSplashFinish} />
                ) : (
                  <NavigationContainer ref={navigationRef}>
                    <AuthNavigator />
                  </NavigationContainer>
                )}
              </GestureHandlerRootView>

              {/* 🔥 Global Loader */}
              <GlobalLoader />

              {/* 🔥 Global Toast */}
              <Toast />
            </LoaderProvider>
          </LanguageProvider>
        </SafeAreaProvider>
      </ClerkProvider>
    </>
  );
}
