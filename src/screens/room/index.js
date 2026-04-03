import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect } from "@react-navigation/native";
import AppLayout from "../../layout/AppLayout";
import { PRIMARY_GRADIENT } from "../../helper/color";
import API from "../../services/api";
import { getPgId } from "../../helper/pgHelper";

export default function RoomsScreen({ navigation }) {
  const [activeTab, setActiveTab] = useState("Rooms");
  const [filter, setFilter] = useState("All");
  const [rooms, setRooms] = useState([]);
  console.log(rooms);
  
  const [loading, setLoading] = useState(true);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    navigation.navigate(tab);
  };

  const filters = ["All", "Vacant", "Partial", "Occupied"];

  const loadRooms = async () => {
    try {
      setLoading(true);
      const pgId = await getPgId();
      console.log(pgId);
      
      if (!pgId) {
        setLoading(false);
        setRooms([]);
        return;
      }
      const res = await API.get(`/rooms?pgId=${pgId}`);
      let roomsData = [];
      if (res) {
        if (res.data && res.data.data && Array.isArray(res.data.data)) {
          roomsData = res.data.data;
        } else if (res.data && Array.isArray(res.data)) {
          roomsData = res.data;
        } else if (Array.isArray(res)) {
          roomsData = res;
        }
      }
      setRooms(roomsData || []);
    } catch (e) {
      console.log("Error loading rooms:", e);
      setRooms([]);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadRooms();
    }, [])
  );

  const totalRooms = rooms.length;
  const occupiedRooms = rooms.filter(
    (r) => r.occupiedBeds == r.capacity && r.capacity !== 0
  ).length;

  const vacantRooms = rooms.filter(
    (r) => r.occupiedBeds == 0
  ).length;

  const totalRevenue = rooms.reduce((sum, r) => {
    return sum + (r.occupiedBeds || 0) * (r.rentPerBed || r.rent_per_bed || 0);
  }, 0);

  const filteredRooms = rooms.filter((room) => {
    const occupied = room.occupiedBeds || 0;
    const capacity = room.capacity || 0;
    if (filter === "Vacant") return occupied == 0;
    if (filter === "Partial")
      return occupied > 0 && occupied < capacity;
    if (filter === "Occupied")
      return occupied == capacity;
    return true;
  });

  const getRoomStatus = (room) => {
    const occupied = room.occupiedBeds || 0;
    const capacity = room.capacity || 0;
    if (occupied == 0) return "Vacant";
    if (occupied == capacity) return "Occupied";
    return "Partial";
  };

  if (loading) {
    return (
      <AppLayout title="Rooms" activeTab={activeTab} onTabChange={handleTabChange} navigation={navigation}>
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          <ActivityIndicator size="large" color="#1a1a4e" />
        </View>
      </AppLayout>
    );
  }

  return (
    <AppLayout
      title="Rooms"
      activeTab={activeTab}
      onTabChange={handleTabChange}
      navigation={navigation}
    >
      <ScrollView showsVerticalScrollIndicator={false}>

        {/* Summary Cards */}
        <View style={styles.summaryRow}>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryValue}>{totalRooms}</Text>
            <Text style={styles.summaryLabel}>Total</Text>
          </View>

          <View style={styles.summaryCard}>
            <Text style={[styles.summaryValue, { color: "#16A34A" }]}>
              {occupiedRooms}
            </Text>
            <Text style={styles.summaryLabel}>Occupied</Text>
          </View>

          <View style={styles.summaryCard}>
            <Text style={[styles.summaryValue, { color: "#F97316" }]}>
              {vacantRooms}
            </Text>
            <Text style={styles.summaryLabel}>Vacant</Text>
          </View>
        </View>

        {/* Revenue */}
        <LinearGradient
          colors={PRIMARY_GRADIENT}
          style={styles.revenueCard}
        >
          <Text style={styles.revenueLabel}>Monthly Revenue</Text>
          <Text style={styles.revenueAmount}>₹{totalRevenue}</Text>
          <Text style={styles.revenueSub}>
            From {occupiedRooms} fully occupied rooms
          </Text>
        </LinearGradient>

        {/* Filters */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {filters.map((item) => {
            const isActive = filter === item;
            return (
              <TouchableOpacity
                key={item}
                onPress={() => setFilter(item)}
                style={[
                  styles.filterTab,
                  isActive && styles.activeFilter,
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    isActive && { color: "#fff" },
                  ]}
                >
                  {item}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Add Room */}
        <TouchableOpacity
          onPress={() => navigation.navigate("AddRoom")}
          style={styles.addBtn}
        >
          <Ionicons name="add" size={18} color="#fff" />
          <Text style={styles.addText}> Add New Room</Text>
        </TouchableOpacity>

        <Text style={styles.sectionTitle}>All Rooms</Text>

        {filteredRooms.map((room) => {
          const status = getRoomStatus(room);
          const occupied = room.occupiedBeds || 0;
          const capacity = room.capacity || 0;
          const progress =
            capacity > 0 ? ((occupied / capacity) * 100) + "%" : "0%";

          return (
            <TouchableOpacity
              key={room._id}
              onPress={() =>
                navigation.navigate("RoomDetail", { id: room._id })
              }
              style={styles.card}
            >
              <View style={styles.cardHeader}>
                <View>
                  <Text style={styles.roomName}>
                    Room {room.roomNumber || room.room_number}
                  </Text>
                  <Text style={styles.roomSub}>
                    {room.type} • {capacity} Beds
                  </Text>
                </View>

                <View
                  style={[
                    styles.statusBadge,
                    status === "Vacant"
                      ? styles.vacant
                      : status === "Partial"
                      ? styles.partial
                      : styles.occupied,
                  ]}
                >
                  <Text style={styles.badgeText}>{status}</Text>
                </View>
              </View>

              <Text style={styles.occupancyLabel}>Bed Occupancy</Text>
              <View style={styles.progressBar}>
                <View
                  style={[
                    styles.progressFill,
                    { width: progress },
                  ]}
                />
              </View>
              <Text style={styles.occupancyCount}>
                {occupied}/{capacity}
              </Text>

              <View style={styles.detailsRow}>
                <View style={styles.detailItem}>
                  <Ionicons name="cash-outline" size={18} color="#7C3AED" />
                  <View>
                    <Text style={styles.detailLabel}>Rent</Text>
                    <Text style={styles.detailValue}>
                      ₹{room.rentPerBed || room.rent_per_bed}/bed
                    </Text>
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          );
        })}

      </ScrollView>
    </AppLayout>
  );
}

const styles = StyleSheet.create({
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  summaryCard: {
    backgroundColor: "#fff",
    width: "30%",
    padding: 14,
    borderRadius: 14,
    alignItems: "center",
  },
  summaryValue: { fontSize: 18, fontWeight: "700" },
  summaryLabel: { fontSize: 12, color: "#6B7280" },
  revenueCard: {
    borderRadius: 18,
    padding: 18,
    marginBottom: 14,
  },
  revenueLabel: { color: "#E0E7FF", fontSize: 12 },
  revenueAmount: { color: "#fff", fontSize: 22, fontWeight: "700" },
  revenueSub: { color: "#E0E7FF", fontSize: 12 },
  filterTab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#F3F4F6",
    marginRight: 10,
    marginVertical: 10,
  },
  activeFilter: { backgroundColor: "#1a1a4e" },
  filterText: { fontSize: 13, color: "#6B7280" },
  addBtn: {
    backgroundColor: "#1a1a4e",
    padding: 14,
    borderRadius: 16,
    alignItems: "center",
    marginBottom: 14,
    flexDirection: "row",
    justifyContent: "center",
  },
  addText: { color: "#fff", fontWeight: "600" },
  sectionTitle: { fontWeight: "600", marginBottom: 10 },
  card: {
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 18,
    marginBottom: 16,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  roomName: { fontWeight: "700" },
  roomSub: { fontSize: 12, color: "#6B7280" },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 14,
  },
  vacant: { backgroundColor: "#FEF3C7" },
  partial: { backgroundColor: "#DBEAFE" },
  occupied: { backgroundColor: "#DCFCE7" },
  badgeText: { fontSize: 11 },
  occupancyLabel: {
    marginTop: 12,
    fontSize: 12,
    color: "#6B7280",
  },
  progressBar: {
    height: 6,
    backgroundColor: "#E5E7EB",
    borderRadius: 6,
    marginTop: 6,
  },
  progressFill: {
    height: 6,
    backgroundColor: "#16A34A",
    borderRadius: 6,
  },
  occupancyCount: {
    fontSize: 11,
    color: "#6B7280",
    marginTop: 4,
  },
  detailsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 14,
  },
  detailItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  detailLabel: { fontSize: 11, color: "#6B7280" },
  detailValue: { fontWeight: "600" },
});