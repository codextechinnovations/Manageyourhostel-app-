import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  LayoutAnimation,
  UIManager,
  Platform,
  RefreshControl,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect } from "@react-navigation/native";
import AppLayout from "../../layout/AppLayout";
import { PRIMARY_GRADIENT } from "../../helper/color";
import API from "../../services/api";
import { getPgId } from "../../helper/pgHelper";

// Enable LayoutAnimation for Android
if (Platform.OS === 'android') {
  if (UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
  }
}

export default function RoomsScreen({ navigation }) {
  const [activeTab, setActiveTab] = useState("Rooms");
  const [filter, setFilter] = useState("All");
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedRoomId, setExpandedRoomId] = useState(null); // NEW: Track expanded card
  const [refreshing, setRefreshing] = useState(false);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    navigation.navigate(tab);
  };

  const filters = ["All", "Vacant", "Partial", "Occupied"];

  const onRefresh = async () => {
    setRefreshing(true);
    await loadRooms();
    setRefreshing(false);
  };

  const loadRooms = async () => {
    try {
      setLoading(true);
      const pgId = await getPgId();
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
    if (filter === "Partial") return occupied > 0 && occupied < capacity;
    if (filter === "Occupied") return occupied == capacity;
    return true;
  });

  const getRoomStatus = (room) => {
    const occupied = room.occupiedBeds || 0;
    const capacity = room.capacity || 0;
    if (occupied == 0) return "Vacant";
    if (occupied == capacity) return "Occupied";
    return "Partial";
  };

  // NEW: Toggle expand/collapse with smooth animation
  const toggleExpand = (roomId) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedRoomId(prev => (prev === roomId ? null : roomId));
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
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#1a1a4e"]} />}>

        {/* Summary Cards */}
        <View style={styles.summaryRow}>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryValue}>{totalRooms}</Text>
            <Text style={styles.summaryLabel}>Total</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={[styles.summaryValue, { color: "#16A34A" }]}>{occupiedRooms}</Text>
            <Text style={styles.summaryLabel}>Occupied</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={[styles.summaryValue, { color: "#F97316" }]}>{vacantRooms}</Text>
            <Text style={styles.summaryLabel}>Vacant</Text>
          </View>
        </View>

        {/* Revenue */}
        <LinearGradient colors={PRIMARY_GRADIENT} style={styles.revenueCard}>
          <Text style={styles.revenueLabel}>Monthly Revenue</Text>
          <Text style={styles.revenueAmount}>₹{totalRevenue.toLocaleString()}</Text>
          <Text style={styles.revenueSub}>From {occupiedRooms} fully occupied rooms</Text>
        </LinearGradient>

        {/* Filters */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {filters.map((item) => {
            const isActive = filter === item;
            return (
              <TouchableOpacity
                key={item}
                onPress={() => setFilter(item)}
                style={[styles.filterTab, isActive && styles.activeFilter]}
              >
                <Text style={[styles.filterText, isActive && { color: "#fff" }]}>{item}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Add Room */}
        <TouchableOpacity onPress={() => navigation.navigate("AddRoom")} style={styles.addBtn}>
          <Ionicons name="add" size={18} color="#fff" />
          <Text style={styles.addText}> Add New Room</Text>
        </TouchableOpacity>

        <Text style={styles.sectionTitle}>All Rooms</Text>

        {/* Room Cards */}
        {filteredRooms.map((room) => {
          const status = getRoomStatus(room);
          const occupied = room.occupiedBeds || 0;
          const capacity = room.capacity || 0;
          const progress = capacity > 0 ? ((occupied / capacity) * 100) + "%" : "0%";
          const isExpanded = expandedRoomId === room._id;

          // Dynamic colors based on status
          const progressColor = status === "Occupied" ? "#16A34A" : status === "Partial" ? "#3B82F6" : "#F59E0B";

          return (
            <View key={room._id} style={styles.cardWrapper}>
              {/* Main Touchable Area to Expand/Collapse */}
              <TouchableOpacity
                onPress={() => toggleExpand(room._id)}
                activeOpacity={0.9}
                style={styles.card}
              >
                <View style={styles.cardHeader}>
                  <View>
                    <Text style={styles.roomName}>Room {room.roomNumber || room.room_number}</Text>
                    <Text style={styles.roomSub}>{room.type} • {capacity} Beds</Text>
                  </View>

                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <View
                      style={[
                        styles.statusBadge,
                        status === "Vacant" ? styles.vacant : status === "Partial" ? styles.partial : styles.occupied,
                      ]}
                    >
                      <Text style={[
                        styles.badgeText,
                        status === "Vacant" ? { color: "#92400E" } : status === "Partial" ? { color: "#1E40AF" } : { color: "#166534" }
                      ]}>
                        {status}
                      </Text>
                    </View>
                    
                    {/* Expand/Collapse Arrow */}
                    <Ionicons
                      name={isExpanded ? "chevron-up" : "chevron-down"}
                      size={22}
                      color="#6B7280"
                    />
                  </View>
                </View>

                {/* Collapsed View Quick Info */}
                {!isExpanded && (
                  <View style={styles.quickInfoRow}>
                    <View style={styles.quickInfoItem}>
                      <Ionicons name="people-outline" size={16} color="#6B7280" />
                      <Text style={styles.quickInfoText}>{occupied}/{capacity} Occupied</Text>
                    </View>
                    <View style={styles.quickInfoItem}>
                      <Ionicons name="cash-outline" size={16} color="#6B7280" />
                      <Text style={styles.quickInfoText}>₹{room.rentPerBed || room.rent_per_bed}/bed</Text>
                    </View>
                  </View>
                )}

                {/* Expanded View Details */}
                {isExpanded && (
                  <View style={styles.expandedContent}>
                    <Text style={styles.occupancyLabel}>Bed Occupancy</Text>
                    <View style={styles.progressBar}>
                      <View style={[styles.progressFill, { width: progress, backgroundColor: progressColor }]} />
                    </View>
                    <Text style={styles.occupancyCount}>{occupied} out of {capacity} beds filled</Text>

                    <View style={styles.detailsRow}>
                      <View style={styles.detailItem}>
                        <View style={styles.detailIconBg}>
                          <Ionicons name="cash-outline" size={18} color="#7C3AED" />
                        </View>
                        <View>
                          <Text style={styles.detailLabel}>Rent Per Bed</Text>
                          <Text style={styles.detailValue}>₹{room.rentPerBed || room.rent_per_bed}</Text>
                        </View>
                      </View>
                    </View>

                    {/* Button to Navigate to Details (stops propagation so it doesn't collapse) */}
                    <TouchableOpacity
                      style={styles.viewDetailsBtn}
                      onPress={(e) => {
                        e.stopPropagation(); // Prevents card from collapsing when clicking button
                        navigation.navigate("RoomDetail", { id: room._id });
                      }}
                    >
                      <Text style={styles.viewDetailsText}>View Full Details</Text>
                      <Ionicons name="arrow-forward" size={16} color="#fff" />
                    </TouchableOpacity>
                  </View>
                )}
              </TouchableOpacity>
            </View>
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
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  summaryValue: { fontSize: 20, fontWeight: "800" },
  summaryLabel: { fontSize: 12, color: "#6B7280", marginTop: 2 },
  
  revenueCard: {
    borderRadius: 18,
    padding: 20,
    marginBottom: 16,
    shadowColor: "#1a1a4e",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
  },
  revenueLabel: { color: "#E0E7FF", fontSize: 12, fontWeight: "500" },
  revenueAmount: { color: "#fff", fontSize: 24, fontWeight: "800", marginVertical: 4 },
  revenueSub: { color: "#C7D2FE", fontSize: 12 },

  filterTab: {
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#F3F4F6",
    marginRight: 10,
    marginVertical: 12,
  },
  activeFilter: { backgroundColor: "#1a1a4e" },
  filterText: { fontSize: 13, color: "#6B7280", fontWeight: "500" },

  addBtn: {
    backgroundColor: "#1a1a4e",
    padding: 14,
    borderRadius: 16,
    alignItems: "center",
    marginBottom: 16,
    flexDirection: "row",
    justifyContent: "center",
    shadowColor: "#1a1a4e",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  addText: { color: "#fff", fontWeight: "600", marginLeft: 6 },
  sectionTitle: { fontWeight: "700", marginBottom: 12, fontSize: 15 },

  cardWrapper: {
    marginBottom: 12,
  },
  card: {
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 18,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  roomName: { fontWeight: "700", fontSize: 16 },
  roomSub: { fontSize: 12, color: "#6B7280", marginTop: 2 },
  
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 14,
  },
  vacant: { backgroundColor: "#FEF3C7" },
  partial: { backgroundColor: "#DBEAFE" },
  occupied: { backgroundColor: "#DCFCE7" },
  badgeText: { fontSize: 11, fontWeight: "700" },

  // Collapsed State Quick Info
  quickInfoRow: {
    flexDirection: "row",
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
    gap: 20,
  },
  quickInfoItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  quickInfoText: {
    fontSize: 13,
    color: "#374151",
    fontWeight: "500",
  },

  // Expanded State Details
  expandedContent: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
  },
  occupancyLabel: {
    fontSize: 12,
    color: "#6B7280",
    fontWeight: "600",
    marginBottom: 6,
  },
  progressBar: {
    height: 8,
    backgroundColor: "#E5E7EB",
    borderRadius: 8,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 8,
  },
  occupancyCount: {
    fontSize: 12,
    color: "#6B7280",
    marginTop: 6,
  },
  detailsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 18,
  },
  detailItem: { 
    flexDirection: "row", 
    alignItems: "center", 
    gap: 10 
  },
  detailIconBg: {
    backgroundColor: "#F5F3FF",
    padding: 8,
    borderRadius: 10,
  },
  detailLabel: { fontSize: 11, color: "#6B7280" },
  detailValue: { fontWeight: "700", fontSize: 15, marginTop: 2 },

  // Navigate Button inside Expanded View
  viewDetailsBtn: {
    backgroundColor: "#1a1a4e",
    paddingVertical: 12,
    borderRadius: 12,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    marginTop: 20,
  },
  viewDetailsText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 14,
  },
});