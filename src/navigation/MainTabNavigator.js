import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
} from "react-native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PRIMARY_GRADIENT } from "../helper/color";

import DashboardScreen from "../screens/DashboardScreen";
import TenantsScreen from "../screens/TenantsScreen";
import Room from "../screens/room/index";
import Payment from "../screens/payment/index";
import SendNotice from "../screens/notice/index";

const Tab = createBottomTabNavigator();

const TAB_CONFIG = {
  Dashboard: { icon: "home", label: "Dashboard" },
  Tenents: { icon: "people", label: "Tenants" },
  Room: { icon: "business", label: "Rooms" },
  Payment: { icon: "card", label: "Payments" },
  SendNotice: { icon: "receipt", label: "Notice Board" },
};

const CustomTabBar = ({ state, descriptors, navigation }) => {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.wrapper,
        { paddingBottom: Math.max(insets.bottom, 8) },
      ]}
    >
      <View style={styles.container}>
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const isFocused = state.index === index;
          const tab = TAB_CONFIG[route.name] || {
            icon: "ellipse",
            label: route.name,
          };

          const onPress = () => {
            const event = navigation.emit({
              type: "tabPress",
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          return (
            <TouchableOpacity
              key={route.key}
              onPress={onPress}
              activeOpacity={0.8}
              style={styles.tab}
            >
              {isFocused ? (
                <LinearGradient
                  colors={PRIMARY_GRADIENT}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.iconBox}
                >
                  <Ionicons name={tab.icon} size={20} color="#fff" />
                </LinearGradient>
              ) : (
                <View style={styles.iconBox}>
                  <Ionicons name={tab.icon} size={20} color="#64748B" />
                </View>
              )}

              <Text
                style={[styles.label, isFocused && styles.activeLabel]}
                numberOfLines={1}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: "#F1F5F9",
    paddingTop: 8,
  },
  container: {
    flexDirection: "row",
    height: 72,
    marginHorizontal: 14,
    backgroundColor: "#fff",
    borderRadius: 18,
    elevation: 10,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    justifyContent: "space-around",
    alignItems: "center",
  },
  tab: {
    alignItems: "center",
    justifyContent: "center",
    flex: 1,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    fontSize: 10,
    color: "#64748B",
    marginTop: 3,
    fontFamily: "Poppins_400Regular",
  },
  activeLabel: {
    color: "#0c2461",
    fontWeight: "600",
  },
});

export default function MainTabNavigator() {
  return (
    <Tab.Navigator
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tab.Screen name="Dashboard" component={DashboardScreen} />
      <Tab.Screen name="Tenents" component={TenantsScreen} />
      <Tab.Screen name="Room" component={Room} />
      <Tab.Screen name="Payment" component={Payment} />
      <Tab.Screen name="SendNotice" component={SendNotice} />
    </Tab.Navigator>
  );
}
