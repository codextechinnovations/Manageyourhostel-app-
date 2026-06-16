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
import { VersionProvider } from "./src/context/VersionContext";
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
  Lato_100Thin,
  Lato_100Thin_Italic,
  Lato_300Light,
  Lato_300Light_Italic,
  Lato_400Regular,
  Lato_400Regular_Italic,
  Lato_700Bold,
  Lato_700Bold_Italic,
  Lato_900Black,
  Lato_900Black_Italic,
} from "@expo-google-fonts/lato";
import {
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
  Poppins_700Bold,
  Poppins_800ExtraBold,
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
    Lato_100Thin,
    Lato_100Thin_Italic,
    Lato_300Light,
    Lato_300Light_Italic,
    Lato_400Regular,
    Lato_400Regular_Italic,
    Lato_700Bold,
    Lato_700Bold_Italic,
    Lato_900Black,
    Lato_900Black_Italic,
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
    Poppins_700Bold,
    Poppins_800ExtraBold,
  });

  if (!fontsLoaded) {
    return <AppLoading />;
  }

  const handleSplashFinish = () => {
    setShowSplash(false);
  };

  return (
    <>
      <StatusBar
        barStyle="light-content"
        backgroundColor="#0b1660"
        translucent={false}
        animated
      />
      <ClerkProvider
        publishableKey="pk_test_ZW5nYWdpbmctcGlnZW9uLTQzLmNsZXJrLmFjY291bnRzLmRldiQ"
        tokenCache={tokenCache}
      >
        <SafeAreaProvider>
          <LanguageProvider>
            <LoaderProvider>
              <VersionProvider>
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
              </VersionProvider>
            </LoaderProvider>
          </LanguageProvider>
        </SafeAreaProvider>
      </ClerkProvider>
    </>
  );
}
