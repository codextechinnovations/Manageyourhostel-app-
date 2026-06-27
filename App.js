import React, { useState, useEffect, useRef } from "react";
import { NavigationContainer } from "@react-navigation/native";
import AuthNavigator from "./src/navigation/AuthNavigator";
import { SafeAreaProvider } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";
import { StatusBar, AppState, Linking } from "react-native";
import { View, StyleSheet } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { navigationRef } from "./src/navigation/RootNavigation";
import { LoaderProvider } from "./src/context/LoaderContext";
import GlobalLoader from "./src/components/GlobalLoader";
import AlertModal from "./src/components/AlertModal";
import { setAlertModalRef, showAlert } from "./src/services/alertService";
import { VersionProvider } from "./src/context/VersionContext";
import { LanguageProvider } from "./src/i18n/LanguageContext";
import * as Notifications from "expo-notifications";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import SplashScreen from "./src/components/SplashScreen";
import { ClerkProvider } from "@clerk/clerk-expo";
import * as SecureStore from "expo-secure-store";
import API from "./src/services/api";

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

const SUBSCRIPTION_REMINDER_KEY = "subscriptionReminderLastShown";
const REMINDER_DAYS_THRESHOLD = 2;

const checkSubscriptionReminder = async () => {
  try {
    const token = await AsyncStorage.getItem("accessToken");
    if (!token) return;

    const lastShown = await AsyncStorage.getItem(SUBSCRIPTION_REMINDER_KEY);
    const today = new Date().toDateString();
    if (lastShown === today) return;

    const res = await API.get("/hostel-owner/subscription", { timeout: 30000 });
    const sub = res?.data?.data;
    if (!sub || sub.isExpired) return;

    const daysLeft = sub.daysLeft || 0;
    if (daysLeft > REMINDER_DAYS_THRESHOLD) return;

    let message = "";
    if (daysLeft === 0) {
      message = "Your subscription ends today. Renew now to avoid interruption.";
    } else if (daysLeft === 1) {
      message = "Your subscription ends in 1 day. Renew now to avoid interruption.";
    } else {
      message = `Your subscription ends in ${daysLeft} days. Renew now to avoid interruption.`;
    }

    const openRenewalWhatsApp = async () => {
      const text = encodeURIComponent(
        "Hi, I want to renew my ManageYourHostel subscription before it expires."
      );
      const urls = [
        `whatsapp://send?phone=919741821179&text=${text}`,
        `https://wa.me/919741821179?text=${text}`,
      ];
      for (const url of urls) {
        try {
          const supported = await Linking.canOpenURL(url);
          if (supported) {
            await Linking.openURL(url);
            return;
          }
        } catch (err) {
          console.log("WhatsApp open error:", err);
        }
      }
    };

    showAlert("Subscription Reminder", message, [
      { text: "Later", style: "cancel" },
      { text: "Renew", onPress: openRenewalWhatsApp },
    ]);

    await AsyncStorage.setItem(SUBSCRIPTION_REMINDER_KEY, today);
  } catch (err) {
    console.log("Subscription reminder error:", err?.message);
  }
};

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const alertModalRef = React.useRef(null);
  const appState = useRef(AppState.currentState);
  const splashFinishedRef = useRef(false);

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

  const handleSplashFinish = () => {
    setShowSplash(false);
    splashFinishedRef.current = true;
  };

  useEffect(() => {
    if (!showSplash) {
      const timer = setTimeout(() => {
        checkSubscriptionReminder();
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [showSplash]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextAppState) => {
      if (
        appState.current.match(/inactive|background/) &&
        nextAppState === "active" &&
        splashFinishedRef.current
      ) {
        checkSubscriptionReminder();
      }
      appState.current = nextAppState;
    });

    return () => subscription.remove();
  }, []);

  if (!fontsLoaded) {
    return <AppLoading />;
  }

  return (
    <>
      <StatusBar
        barStyle="light-content"
        backgroundColor="#0c2461"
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

                {/* 🔥 Global Alert Modal */}
                <AlertModal
                  ref={(ref) => {
                    alertModalRef.current = ref;
                    setAlertModalRef(ref);
                  }}
                />
            </VersionProvider>
          </LoaderProvider>
        </LanguageProvider>
      </SafeAreaProvider>
      </ClerkProvider>
    </>
  );
}
