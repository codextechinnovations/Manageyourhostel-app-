import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { PRIMARY_GRADIENT } from "../helper/color";
import { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

import API from "../services/api";

export default function Header({
  title,
  onMenuPress,
  onBackPress,
  showBack = false,
  navigation
}) {
  const [count, setCount] = useState(0);
  const [ownerId, setOwnerId] = useState(null);


  useEffect(() => {
    const loadOwner = async () => {
      const owner = await AsyncStorage.getItem("owner");
      if (owner) {
        const parsed = JSON.parse(owner);
        setOwnerId(parsed.id);
      }
    };

    loadOwner();
  }, []);

  useEffect(() => {
    if (!ownerId) return;

    const fetchPendingCount = async () => {
      try {
        const res = await API.get(`/tenantRequest/owner-requests/${ownerId}`);
        if (res && res.data && Array.isArray(res.data.data)) {
          setCount(res.data.data.length);
        } else if (res && res.data && Array.isArray(res.data)) {
          setCount(res.data.length);
        }
      } catch (err) {
        console.log("Failed to fetch pending requests count:", err);
      }
    };

    fetchPendingCount();
    const interval = setInterval(fetchPendingCount, 30000);
    return () => clearInterval(interval);
  }, [ownerId]);

  return (
    <LinearGradient
      colors={PRIMARY_GRADIENT}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.container}
    >
      {/* LEFT */}
      {showBack ? (
        <TouchableOpacity onPress={onBackPress}>
          <Ionicons name="arrow-back-outline" size={24} color="#fff" />
        </TouchableOpacity>
      ) : (
        <TouchableOpacity onPress={onMenuPress}>
          <Ionicons name="menu-outline" size={24} color="#fff" />
        </TouchableOpacity>
      )}

      {/* TITLE */}
      <Text style={styles.title}>{title}</Text>

      {/* RIGHT */}
      <TouchableOpacity onPress={() => navigation.navigate("Notification")}>
        <View style={styles.iconWrapper}>
          <Ionicons name="notifications-outline" size={22} color="#fff" />

          {count > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>
                {count > 9 ? "9+" : count}
              </Text>
            </View>
          )}
        </View>
      </TouchableOpacity>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 70,
    paddingHorizontal: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  title: {
    fontSize: 18,
    fontWeight: "700",
    color: "#fff",
    fontFamily: 'Poppins_700Bold'
  },

  iconWrapper: {
    position: "relative",
  },

  badge: {
    position: "absolute",
    top: -6,
    right: -8,
    backgroundColor: "#EF4444",
    borderRadius: 10,
    paddingHorizontal: 5,
    paddingVertical: 1,
    minWidth: 16,
    alignItems: "center",
    justifyContent: "center",
  },

  badgeText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "700",
  },
});