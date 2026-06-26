import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { registerForPushNotificationsAsync } from "../utils/notifications";
import { navigationRef } from "../navigation/RootNavigation";
import Toast from "react-native-toast-message";
import { safeParse } from "../helper/safeParse";

const NotificationContext = createContext();

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

const navigateFromNotification = (data) => {
  if (!navigationRef.isReady()) return;

  const screen = data?.screen || data?.targetScreen;
  const params = safeParse(data?.params, data) || data;

  switch (screen) {
    case "TenantDetail":
    case "TenentDetail":
      navigationRef.navigate("TenentDetail", {
        id: params.tenantId || params.id,
      });
      break;
    case "Payment":
      navigationRef.navigate("Payment");
      break;
    case "Room":
    case "RoomManagement":
      navigationRef.navigate("RoomManagement");
      break;
    case "Complaint":
    case "Support":
      navigationRef.navigate("Support");
      break;
    case "Notice":
    case "SendNotice":
      navigationRef.navigate("SendNotice");
      break;
    case "Notification":
      navigationRef.navigate("Notification");
      break;
    case "Dashboard":
    default:
      navigationRef.navigate("Dashboard");
      break;
  }
};

export const NotificationProvider = ({ children }) => {
  const [expoPushToken, setExpoPushToken] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const notificationListener = useRef();
  const responseListener = useRef();

  useEffect(() => {
    let isMounted = true;

    const setup = async () => {
      const token = await registerForPushNotificationsAsync();
      if (isMounted) setExpoPushToken(token);

      const lastCount = await AsyncStorage.getItem("notificationBadgeCount");
      if (lastCount && isMounted) {
        setUnreadCount(parseInt(lastCount, 10) || 0);
      }
    };

    setup();

    notificationListener.current =
      Notifications.addNotificationReceivedListener((notification) => {
        const { title, body, data } = notification.request.content;
        console.log("[Notification] received:", { title, body, data });

        setUnreadCount((prev) => {
          const next = prev + 1;
          AsyncStorage.setItem("notificationBadgeCount", String(next));
          return next;
        });

        Toast.show({
          type: "info",
          text1: title || "New Notification",
          text2: body || "",
          visibilityTime: 4000,
          onPress: () => navigateFromNotification(data),
        });
      });

    responseListener.current =
      Notifications.addNotificationResponseReceivedListener((response) => {
        const { data } = response.notification.request.content;
        console.log("[Notification] tapped:", data);
        navigateFromNotification(data);
      });

    Notifications.getLastNotificationResponseAsync().then((response) => {
      if (response?.notification?.request?.content?.data) {
        navigateFromNotification(response.notification.request.content.data);
      }
    });

    return () => {
      isMounted = false;
      if (notificationListener.current) {
        Notifications.removeNotificationSubscription(
          notificationListener.current,
        );
      }
      if (responseListener.current) {
        Notifications.removeNotificationSubscription(responseListener.current);
      }
    };
  }, []);

  const clearBadge = async () => {
    setUnreadCount(0);
    await AsyncStorage.setItem("notificationBadgeCount", "0");
    if (Platform.OS === "ios") {
      await Notifications.setBadgeCountAsync(0);
    }
  };

  const value = {
    expoPushToken,
    unreadCount,
    clearBadge,
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => useContext(NotificationContext);
