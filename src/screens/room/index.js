import { showAlert } from "../../services/alertService";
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
import { getHostelId } from "../../helper/hostelHelper";

// Enable LayoutAnimation for Android
if (Platform.OS === "android") {
  if (UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
  }
}

export default function RoomsScreen({ navigation }) {
  const [activeTab, setActiveTab] = useState("Rooms");
  const [filter, setFilter] = useState("All");
  const [showStatusDropdown, setShowStatusDropdown] = useState(false);
  const [floorFilter, setFloorFilter] = useState("All Floors");
  const [showFloorDropdown, setShowFloorDropdown] = useState(false);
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
      const hostelId = await getHostelId();
      if (!hostelId) {
        setLoading(false);
        setRooms([]);
        return;
      }
      const res = await API.get(`/rooms?hostelId=${hostelId}`);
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
    }, []),
  );

  const totalRooms = rooms.length;
  const occupiedRooms = rooms.filter(
    (r) => r.occupiedBeds == r.capacity && r.capacity !== 0,
  ).length;
  const partialRooms = rooms.filter(
    (r) => r.occupiedBeds > 0 && r.occupiedBeds < r.capacity,
  ).length;
  const vacantRooms = rooms.filter((r) => r.occupiedBeds == 0).length;

  const totalRevenue = rooms.reduce((sum, r) => {
    return sum + (r.occupiedBeds || 0) * (r.rentPerBed || r.rent_per_bed || 0);
  }, 0);

  const getRoomStatus = (room) => {
    const occupied = room.occupiedBeds || 0;
    const capacity = room.capacity || 0;
    if (occupied == 0) return "Vacant";
    if (occupied == capacity) return "Occupied";
    return "Partial";
  };

  const getFloorRank = (floor) => {
    if (!floor) return 999;
    const lower = String(floor).toLowerCase();
    if (lower.includes("ground")) return 0;
    const match = floor.match(/(\d+)/);
    return match ? parseInt(match[1]) : 999;
  };

  const getRoomNumberValue = (roomNumber) => {
    if (!roomNumber) return 0;
    const match = String(roomNumber).match(/(\d+)/);
    return match ? parseInt(match[1]) : roomNumber;
  };

  const floorOptions = [
    "All Floors",
    ...Array.from(new Set(rooms.map((r) => r.floor || "1"))).sort(
      (a, b) => getFloorRank(a) - getFloorRank(b),
    ),
  ];

  const filteredRooms = rooms
    .filter((room) => {
      const occupied = room.occupiedBeds || 0;
      const capacity = room.capacity || 0;
      let statusMatch = true;
      if (filter === "Vacant") statusMatch = occupied == 0;
      else if (filter === "Partial")
        statusMatch = occupied > 0 && occupied < capacity;
      else if (filter === "Occupied") statusMatch = occupied == capacity;

      const floorMatch =
        floorFilter === "All Floors" || room.floor === floorFilter;

      return statusMatch && floorMatch;
    })
    .sort((a, b) => {
      const floorDiff = getFloorRank(a.floor) - getFloorRank(b.floor);
      if (floorDiff !== 0) return floorDiff;
      const roomDiff =
        getRoomNumberValue(a.roomNumber) - getRoomNumberValue(b.roomNumber);
      if (typeof roomDiff === "number" && !isNaN(roomDiff)) return roomDiff;
      return String(a.roomNumber || "").localeCompare(
        String(b.roomNumber || ""),
      );
    });

  // NEW: Toggle expand/collapse with smooth animation
  const toggleExpand = (roomId) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedRoomId((prev) => (prev === roomId ? null : roomId));
  };

  const handleDeleteRoom = (room) => {
    const status = getRoomStatus(room);
    if (status !== "Vacant") {
      showAlert(
        "Cannot Delete",
        `This room is ${status.toLowerCase()}. Only vacant rooms can be deleted.`,
      );
      return;
    }

    showAlert(
      "Delete Room",
      `Are you sure you want to delete Room ${room.roomNumber || room.room_number}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await API.delete(`/rooms/${room._id || room.id}`);
              showAlert("Deleted", "Room deleted successfully");
              loadRooms();
            } catch (e) {
              console.log("Delete room error:", e);
              showAlert(
                "Error",
                e.response?.data?.message || "Failed to delete room",
              );
            }
          },
        },
      ],
    );
  };

  if (loading) {
    return (
      <AppLayout
        title="Rooms"
        activeTab={activeTab}
        onTabChange={handleTabChange}
        navigation={navigation}
      >
        <View
          style={{ flex: 1, justifyContent: "center", alignItems: "center" }}
        >
          <ActivityIndicator size="large" color="#0c2461" />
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
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 20 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#0c2461"]}
          />
        }
      >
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
            <Text style={[styles.summaryValue, { color: "#0c2461" }]}>
              {partialRooms}
            </Text>
            <Text style={styles.summaryLabel}>Partial</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={[styles.summaryValue, { color: "#F97316" }]}>
              {vacantRooms}
            </Text>
            <Text style={styles.summaryLabel}>Vacant</Text>
          </View>
        </View>

        {/* Revenue */}
        <LinearGradient colors={PRIMARY_GRADIENT} style={styles.revenueCard}>
          <Text style={styles.revenueLabel}>Monthly Revenue</Text>
          <Text style={styles.revenueAmount}>
            ₹{totalRevenue.toLocaleString()}
          </Text>
          <Text style={styles.revenueSub}>
            From {occupiedRooms} fully occupied rooms
          </Text>
        </LinearGradient>

        {/* Filters */}
        <View style={styles.filtersRow}>
          {/* Status Dropdown */}
          <View style={styles.dropdownWrapper}>
            <Text style={styles.dropdownLabel}>Room Status</Text>
            <TouchableOpacity
              style={styles.dropdownTrigger}
              onPress={() => {
                setShowStatusDropdown(!showStatusDropdown);
                setShowFloorDropdown(false);
              }}
              activeOpacity={0.8}
            >
              <Text style={styles.dropdownTriggerText}>{filter}</Text>
              <Ionicons
                name={showStatusDropdown ? "chevron-up" : "chevron-down"}
                size={18}
                color="#0c2461"
              />
            </TouchableOpacity>

            {showStatusDropdown && (
              <View style={styles.dropdownList}>
                <ScrollView
                  nestedScrollEnabled
                  showsVerticalScrollIndicator={false}
                  style={{ maxHeight: 200 }}
                >
                  {filters.map((item) => (
                    <TouchableOpacity
                      key={item}
                      style={[
                        styles.dropdownItem,
                        filter === item && styles.dropdownItemActive,
                      ]}
                      onPress={() => {
                        setFilter(item);
                        setShowStatusDropdown(false);
                      }}
                    >
                      <Text
                        style={[
                          styles.dropdownItemText,
                          filter === item && styles.dropdownItemTextActive,
                        ]}
                      >
                        {item}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}
          </View>

          {/* Floor Filter Dropdown */}
          <View style={styles.dropdownWrapper}>
            <Text style={styles.dropdownLabel}>Choose Floor</Text>
            <TouchableOpacity
              style={styles.dropdownTrigger}
              onPress={() => {
                setShowFloorDropdown(!showFloorDropdown);
                setShowStatusDropdown(false);
              }}
              activeOpacity={0.8}
            >
              <Text style={styles.dropdownTriggerText}>{floorFilter}</Text>
              <Ionicons
                name={showFloorDropdown ? "chevron-up" : "chevron-down"}
                size={18}
                color="#0c2461"
              />
            </TouchableOpacity>

            {showFloorDropdown && (
              <View style={styles.dropdownList}>
                <ScrollView
                  nestedScrollEnabled
                  showsVerticalScrollIndicator={false}
                  style={{ maxHeight: 200 }}
                >
                  {floorOptions.map((floor) => (
                    <TouchableOpacity
                      key={floor}
                      style={[
                        styles.dropdownItem,
                        floorFilter === floor && styles.dropdownItemActive,
                      ]}
                      onPress={() => {
                        setFloorFilter(floor);
                        setShowFloorDropdown(false);
                      }}
                    >
                      <Text
                        style={[
                          styles.dropdownItemText,
                          floorFilter === floor &&
                            styles.dropdownItemTextActive,
                        ]}
                      >
                        {floor}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}
          </View>
        </View>

        {/* Add Room */}
        <TouchableOpacity
          onPress={() => navigation.navigate("AddRoom")}
          activeOpacity={0.85}
        >
          <LinearGradient
            colors={PRIMARY_GRADIENT}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.addBtn}
          >
            <Ionicons name="add" size={18} color="#fff" />
            <Text style={styles.addText}> Add New Room</Text>
          </LinearGradient>
        </TouchableOpacity>

        <Text style={styles.sectionTitle}>All Rooms</Text>

        {/* Room Cards */}
        {filteredRooms.map((room) => {
          const status = getRoomStatus(room);
          const occupied = room.occupiedBeds || 0;
          const capacity = room.capacity || 0;
          const progress =
            capacity > 0 ? (occupied / capacity) * 100 + "%" : "0%";
          const isExpanded = expandedRoomId === room._id;

          // Dynamic colors based on status
          const progressColor =
            status === "Occupied"
              ? "#16A34A"
              : status === "Partial"
                ? "#0c2461"
                : "#F59E0B";

          return (
            <View key={room._id} style={styles.cardWrapper}>
              {/* Main Touchable Area to Expand/Collapse */}
              <TouchableOpacity
                onPress={() => toggleExpand(room._id)}
                onLongPress={() => handleDeleteRoom(room)}
                activeOpacity={0.9}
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
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 8,
                    }}
                  >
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
                      <Text
                        style={[
                          styles.badgeText,
                          status === "Vacant"
                            ? { color: "#92400E" }
                            : status === "Partial"
                              ? { color: "#0c2461" }
                              : { color: "#166534" },
                        ]}
                      >
                        {status.toUpperCase()}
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
                    <View style={styles.bedsRowCompact}>
                      {Array.from({ length: capacity }).map((_, index) => (
                        <Ionicons
                          key={index}
                          name="bed"
                          size={14}
                          color={index < occupied ? "#16A34A" : "#EF4444"}
                          style={{ marginRight: 2 }}
                        />
                      ))}
                    </View>
                    <Text style={styles.quickInfoText}>
                      {occupied}/{capacity}
                    </Text>
                  </View>
                )}

                {/* Expanded View Details */}
                {isExpanded && (
                  <View style={styles.expandedContent}>
                    <Text style={styles.occupancyLabel}>Bed Occupancy</Text>
                    <View style={styles.bedsRow}>
                      {Array.from({ length: capacity }).map((_, index) => (
                        <Ionicons
                          key={index}
                          name="bed"
                          size={18}
                          color={index < occupied ? "#16A34A" : "#EF4444"}
                          style={{ marginRight: 4 }}
                        />
                      ))}
                    </View>
                    <Text style={styles.occupancyCount}>
                      {occupied} out of {capacity} beds filled
                    </Text>

                    <View style={styles.detailsRow}>
                      <View style={styles.detailItem}>
                        <View style={styles.detailIconBg}>
                          <Ionicons
                            name="cash-outline"
                            size={18}
                            color="#0c2461"
                          />
                        </View>
                        <View>
                          <Text style={styles.detailLabel}>Rent Per Bed</Text>
                          <Text style={styles.detailValue}>
                            ₹{room.rentPerBed || room.rent_per_bed}
                          </Text>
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
                      <Text style={styles.viewDetailsText}>
                        View Full Details
                      </Text>
                      <Ionicons name="arrow-forward" size={16} color="#fff" />
                    </TouchableOpacity>

                    {status === "Vacant" && (
                      <TouchableOpacity
                        style={styles.deleteRoomBtn}
                        onPress={(e) => {
                          e.stopPropagation();
                          handleDeleteRoom(room);
                        }}
                      >
                        <Ionicons
                          name="trash-outline"
                          size={16}
                          color="#EF4444"
                        />
                        <Text style={styles.deleteRoomText}>Delete Room</Text>
                      </TouchableOpacity>
                    )}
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
    gap: 8,
    marginBottom: 16,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: "#fff",
    paddingVertical: 14,
    paddingHorizontal: 6,
    borderRadius: 14,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  summaryValue: { fontSize: 18, fontWeight: "800" },
  summaryLabel: { fontSize: 11, color: "#6B7280", marginTop: 2 },

  revenueCard: {
    borderRadius: 18,
    padding: 20,
    marginBottom: 16,
    shadowColor: "#0c2461",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
  },
  revenueLabel: { color: "#E0E7FF", fontSize: 12, fontWeight: "500" },
  revenueAmount: {
    color: "#fff",
    fontSize: 24,
    fontWeight: "800",
    marginVertical: 4,
  },
  revenueSub: { color: "#C7D2FE", fontSize: 12 },

  addBtn: {
    padding: 14,
    borderRadius: 16,
    alignItems: "center",
    marginBottom: 16,
    flexDirection: "row",
    justifyContent: "center",
    shadowColor: "#0c2461",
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
    alignItems: "center",
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
    gap: 10,
  },
  bedsRowCompact: {
    flexDirection: "row",
    flexWrap: "wrap",
    flex: 1,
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
  bedsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 4,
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
    gap: 10,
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
    backgroundColor: "#0c2461",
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
  deleteRoomBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: "#FECACA",
    borderRadius: 12,
    backgroundColor: "#FEF2F2",
  },
  deleteRoomText: {
    color: "#EF4444",
    fontWeight: "600",
    marginLeft: 6,
    fontSize: 13,
  },

  // Filter Dropdowns
  filtersRow: {
    flexDirection: "row",
    marginTop: 12,
    marginBottom: 2,
    gap: 12,
  },
  dropdownWrapper: {
    flex: 1,
    position: "relative",
  },
  dropdownLabel: {
    fontSize: 12,
    color: "#6B7280",
    fontWeight: "600",
    marginBottom: 6,
    marginLeft: 4,
  },
  dropdownTrigger: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  dropdownTriggerText: {
    fontSize: 14,
    color: "#111827",
    fontWeight: "600",
  },
  dropdownList: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    marginTop: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 4,
  },
  dropdownItem: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  dropdownItemActive: {
    backgroundColor: "#F5F3FF",
  },
  dropdownItemText: {
    fontSize: 14,
    color: "#374151",
    fontWeight: "500",
  },
  dropdownItemTextActive: {
    color: "#0c2461",
    fontWeight: "700",
  },
});
