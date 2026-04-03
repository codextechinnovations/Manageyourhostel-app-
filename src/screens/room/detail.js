import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import AppLayout from "../../layout/AppLayout";
import { PRIMARY_GRADIENT } from "../../helper/color";
import API from "../../services/api";

export default function RoomDetailsScreen({ route, navigation }) {
  const { id } = route.params;
  const [activeTab, setActiveTab] = useState("Rooms");
  const [room, setRoom] = useState(null);
  const [tenants, setTenants] = useState([]);
  const [loading, setLoading] = useState(true);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    navigation.navigate(tab);
  };

  const loadRoomDetails = async () => {
    try {
      setLoading(true);
      const res = await API.get(`/rooms/${id}`);
      let responseData = res;
      if (res && res.data) {
        responseData = res.data;
      }
      if (responseData && responseData.data) {
        responseData = responseData.data;
      }
      
      setRoom(responseData.room || responseData);
      setTenants(responseData.tenants || responseData.tenants || []);
    } catch (e) {
      console.log("Error loading room details:", e);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadRoomDetails();
    }, [id])
  );

  if (loading) {
    return (
      <AppLayout
        title="Room Details"
        activeTab={activeTab}
        onTabChange={handleTabChange}
        showBack={true}
        navigation={navigation}
      >
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          <ActivityIndicator size="large" color="#1a1a4e" />
        </View>
      </AppLayout>
    );
  }

  if (!room) return null;

  const occupiedBeds = tenants.length;
  const capacity = room.capacity || 0;
  const availableBeds = capacity - occupiedBeds;
  const rentPerBed = room.rentPerBed || room.rent_per_bed || 0;
  const totalRevenue = occupiedBeds * rentPerBed;

  const getRoomStatus = () => {
    if (occupiedBeds === 0) return "Vacant";
    if (occupiedBeds === capacity) return "Fully Occupied";
    return "Partially Occupied";
  };

  const markRoomVacant = async () => {
    Alert.alert(
      "Confirm",
      "This will mark all tenants as left. Continue?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Yes",
          onPress: async () => {
            try {
              for (const tenant of tenants) {
                await API.patch(`/tenants/${tenant._id || tenant.id}/status`, { status: "left" });
              }
              loadRoomDetails();
            } catch (e) {
              Alert.alert("Error", "Failed to update tenants");
            }
          },
        },
      ]
    );
  };

  return (
    <AppLayout
      title="Room Details"
      activeTab={activeTab}
      onTabChange={handleTabChange}
      showBack={true}
      navigation={navigation}

    >
      <ScrollView showsVerticalScrollIndicator={false}>

        {/* Top Card */}
        <LinearGradient
          colors={PRIMARY_GRADIENT}
          style={styles.topCard}
        >
          <View style={styles.topHeader}>
            <View>
              <Text style={styles.roomTitle}>
                Room {room.roomNumber || room.room_number}
              </Text>
              <Text style={styles.roomSub}>
                {room.type} • {capacity} Beds
              </Text>
            </View>

            <View style={styles.statusBadge}>
              <Text style={styles.badgeText}>
                {getRoomStatus()}
              </Text>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.statsRow}>
            {statItem("Total Beds", capacity)}
            {statItem("Occupied", occupiedBeds)}
            {statItem("Available", availableBeds)}
          </View>
        </LinearGradient>

        {/* Rent Info */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Rent Information</Text>

          <View style={styles.rowBetween}>
            <Text style={styles.lightText}>Rent per Bed</Text>
            <Text style={styles.boldText}>
              ₹{rentPerBed}/month
            </Text>
          </View>

          <View style={styles.rowBetween}>
            <Text style={styles.lightText}>
              Total Monthly Revenue
            </Text>
            <Text style={styles.boldText}>₹{totalRevenue}</Text>
          </View>
        </View>

        {/* Beds */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Bed Availability</Text>

          <View style={styles.bedRow}>
            {[...Array(capacity)].map((_, index) => {
              const tenant = tenants[index];
              return (
                <View style={styles.bedCard} key={index}>
                  <Ionicons
                    name="bed-outline"
                    size={18}
                    color={tenant ? "#16A34A" : "#9CA3AF"}
                  />
                  <Text style={styles.bedTitle}>
                    Bed {index + 1}
                  </Text>
                  <Text style={styles.bedName}>
                    {tenant ? (tenant.name || tenant.tenantName) : "Available"}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Tenants */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            Assigned Tenants ({occupiedBeds})
          </Text>

          {tenants.map((t) => (
            <View style={styles.tenantRow} key={t._id || t.id}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {(t.name || t.tenantName || "").slice(0, 2).toUpperCase()}
                </Text>
              </View>

              <View style={{ flex: 1 }}>
                <Text style={styles.boldText}>{t.name || t.tenantName}</Text>
                <Text style={styles.lightText}>
                  +91 {t.phone}
                </Text>
              </View>
            </View>
          ))}
        </View>

        {occupiedBeds > 0 && (
          <TouchableOpacity
            style={styles.vacantBtn}
            onPress={markRoomVacant}
          >
            <Ionicons
              name="person-remove-outline"
              size={18}
              color="red"
            />
            <Text style={styles.vacantText}>
              Mark Room as Vacant
            </Text>
          </TouchableOpacity>
        )}

      </ScrollView>
    </AppLayout>
  );
}

/* Helpers */

const statItem = (label, value) => (
  <View style={styles.statItem} key={label}>
    <Text style={styles.statLabel}>{label}</Text>
    <Text style={styles.statValue}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  topCard: { borderRadius: 18, padding: 20, marginBottom: 20 },
  topHeader: { flexDirection: "row", justifyContent: "space-between" },
  roomTitle: { color: "#fff", fontSize: 20, fontWeight: "700" },
  roomSub: { color: "#E0E7FF", fontSize: 12 },
  statusBadge: {
    backgroundColor: "#22C55E",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
  },
  badgeText: { color: "#fff", fontSize: 11 },
  divider: {
    height: 1,
    backgroundColor: "rgba(255,255,255,0.3)",
    marginVertical: 16,
  },
  statsRow: { flexDirection: "row", justifyContent: "space-between" },
  statItem: { alignItems: "center" },
  statLabel: { color: "#E0E7FF", fontSize: 12 },
  statValue: { color: "#fff", fontSize: 18, fontWeight: "700" },
  card: {
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 16,
    marginBottom: 18,
  },
  sectionTitle: { fontWeight: "600", marginBottom: 14 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between" },
  lightText: { fontSize: 12, color: "#6B7280" },
  boldText: { fontWeight: "600" },
  bedRow: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  bedCard: {
    width: "48%",
    backgroundColor: "#F3F4F6",
    padding: 14,
    borderRadius: 14,
    alignItems: "center",
    marginBottom: 10,
  },
  bedTitle: { fontWeight: "600", marginTop: 6 },
  bedName: { fontSize: 12 },
  tenantRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#8B5CF6",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  avatarText: { color: "#fff", fontWeight: "700" },
  vacantBtn: {
    backgroundColor: "#FEE2E2",
    padding: 16,
    borderRadius: 16,
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    marginBottom: 40,
  },
  vacantText: { color: "red", fontWeight: "600", marginLeft: 6 },
});