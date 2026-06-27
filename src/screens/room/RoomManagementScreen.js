import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect } from "@react-navigation/native";
import AppLayout from "../../layout/AppLayout";
import { PRIMARY_GRADIENT } from "../../helper/color";
import API from "../../services/api";
import { getHostelId } from "../../helper/hostelHelper";

const F = {
  regular: { fontFamily: "Poppins_400Regular" },
  medium: { fontFamily: "Poppins_500Medium" },
  semibold: { fontFamily: "Poppins_600SemiBold" },
  bold: { fontFamily: "Poppins_700Bold" },
};

const THEME = "#0c2461";

export default function RoomManagementScreen({ navigation }) {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState("All");
  const [floorFilter, setFloorFilter] = useState("All Floors");
  const [showFloorDropdown, setShowFloorDropdown] = useState(false);

  const filters = ["All", "Vacant", "Partial", "Occupied"];

  const loadRooms = async () => {
    try {
      setLoading(true);
      const hostelId = await getHostelId();
      if (!hostelId) {
        setRooms([]);
        return;
      }
      const res = await API.get(`/rooms?hostelId=${hostelId}`);
      let roomsData = [];
      if (res?.data?.data && Array.isArray(res.data.data)) {
        roomsData = res.data.data;
      } else if (res?.data && Array.isArray(res.data)) {
        roomsData = res.data;
      } else if (Array.isArray(res)) {
        roomsData = res;
      }
      setRooms(roomsData || []);
    } catch (e) {
      console.log("Error loading rooms:", e);
      setRooms([]);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadRooms();
    setRefreshing(false);
  };

  useFocusEffect(
    useCallback(() => {
      loadRooms();
    }, []),
  );

  const getStatus = (room) => {
    const occupied = room.occupiedBeds || 0;
    const capacity = room.capacity || 0;
    if (occupied === 0) return "Vacant";
    if (occupied >= capacity) return "Occupied";
    return "Partial";
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "Vacant":
        return { bg: "#FFF7ED", text: "#F97316", icon: "bed-outline" };
      case "Occupied":
        return {
          bg: "#F0FDF4",
          text: "#16A34A",
          icon: "checkmark-circle-outline",
        };
      case "Partial":
        return {
          bg: "#EFF6FF",
          text: "#0c2461",
          icon: "ellipsis-horizontal-circle-outline",
        };
      default:
        return { bg: "#F3F4F6", text: "#6B7280", icon: "bed-outline" };
    }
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
      const status = getStatus(room);
      const statusMatch = filter === "All" || filter === status;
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

  const totalRooms = rooms.length;
  const vacantRooms = rooms.filter((r) => getStatus(r) === "Vacant").length;
  const occupiedRooms = rooms.filter((r) => getStatus(r) === "Occupied").length;
  const partialRooms = rooms.filter((r) => getStatus(r) === "Partial").length;

  const totalBeds = rooms.reduce((sum, r) => sum + (r.capacity || 0), 0);
  const occupiedBeds = rooms.reduce((sum, r) => sum + (r.occupiedBeds || 0), 0);
  const availableBeds = totalBeds - occupiedBeds;
  const bedOccupancy =
    totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0;

  const totalRevenue = rooms.reduce((sum, r) => {
    return sum + (r.occupiedBeds || 0) * (r.rentPerBed || r.rent_per_bed || 0);
  }, 0);

  const renderBedIcons = (occupied, capacity) => {
    const icons = [];
    const total = Math.max(0, capacity);
    const filled = Math.min(occupied, total);
    for (let i = 0; i < total; i++) {
      icons.push(
        <Ionicons
          key={i}
          name="bed"
          size={14}
          color={i < filled ? "#16A34A" : "#E5E7EB"}
          style={{ marginRight: 3 }}
        />,
      );
    }
    return <View style={styles.bedRow}>{icons}</View>;
  };

  if (loading) {
    return (
      <AppLayout title="Room Management" navigation={navigation}>
        <View
          style={{ flex: 1, justifyContent: "center", alignItems: "center" }}
        >
          <ActivityIndicator size="large" color={THEME} />
        </View>
      </AppLayout>
    );
  }

  return (
    <AppLayout title="Room Management" navigation={navigation}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 30 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[THEME]}
          />
        }
      >
        {/* Room Stats */}
        <View style={styles.statsGrid}>
          <StatCard value={totalRooms} label="Total Rooms" color={THEME} />
          <StatCard
            value={vacantRooms}
            label="Vacant"
            color="#F97316"
            bg="#FFF7ED"
          />
          <StatCard
            value={occupiedRooms}
            label="Occupied"
            color="#16A34A"
            bg="#F0FDF4"
          />
          <StatCard
            value={partialRooms}
            label="Partial"
            color="#0c2461"
            bg="#EFF6FF"
          />
        </View>

        {/* Bed Stats Card */}
        <LinearGradient colors={PRIMARY_GRADIENT} style={styles.bedStatsCard}>
          <View style={styles.bedStatsHeader}>
            <Ionicons name="bed-outline" size={22} color="#fff" />
            <Text style={[styles.bedStatsTitle, F.bold]}>Bed Management</Text>
          </View>

          <View style={styles.bedStatsRow}>
            <BedStat value={totalBeds} label="Total Beds" />
            <BedStat value={occupiedBeds} label="Occupied" />
            <BedStat value={availableBeds} label="Available" />
          </View>

          <View style={styles.occupancyBarBg}>
            <View
              style={[
                styles.occupancyBarFill,
                { width: `${bedOccupancy}%`, backgroundColor: "#6EE7B7" },
              ]}
            />
          </View>
          <Text style={[styles.occupancyText, F.medium]}>
            Bed Occupancy: {bedOccupancy}%
          </Text>
        </LinearGradient>

        {/* Revenue Card */}
        <LinearGradient
          colors={["#F59E0B", "#F97316"]}
          style={styles.revenueCard}
        >
          <Text style={[styles.revenueLabel, F.medium]}>
            Monthly Bed Revenue
          </Text>
          <Text style={[styles.revenueAmount, F.bold]}>
            ₹{totalRevenue.toLocaleString("en-IN")}
          </Text>
          <Text style={[styles.revenueSub, F.regular]}>
            From {occupiedBeds} occupied beds
          </Text>
        </LinearGradient>

        {/* Filters */}
        <View style={styles.filterSection}>
          <Text style={[styles.sectionTitle, F.semibold]}>Filter Rooms</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterTabs}
          >
            {filters.map((f) => (
              <TouchableOpacity
                key={f}
                style={[
                  styles.filterTab,
                  filter === f && styles.filterTabActive,
                ]}
                onPress={() => setFilter(f)}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.filterTabText,
                    F.medium,
                    filter === f && styles.filterTabTextActive,
                  ]}
                >
                  {f}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <View style={styles.dropdownWrapper}>
            <TouchableOpacity
              style={styles.floorDropdown}
              onPress={() => setShowFloorDropdown(!showFloorDropdown)}
              activeOpacity={0.8}
            >
              <Text style={[styles.floorDropdownText, F.medium]}>
                {floorFilter}
              </Text>
              <Ionicons
                name={showFloorDropdown ? "chevron-up" : "chevron-down"}
                size={16}
                color="#64748B"
              />
            </TouchableOpacity>

            {showFloorDropdown && (
              <View style={styles.floorDropdownMenu}>
                <ScrollView
                  nestedScrollEnabled
                  showsVerticalScrollIndicator={false}
                  style={{ maxHeight: 200 }}
                >
                  {floorOptions.map((floor) => (
                    <TouchableOpacity
                      key={floor}
                      style={[
                        styles.floorDropdownItem,
                        floorFilter === floor && styles.floorDropdownItemActive,
                      ]}
                      onPress={() => {
                        setFloorFilter(floor);
                        setShowFloorDropdown(false);
                      }}
                    >
                      <Text
                        style={[
                          styles.floorDropdownItemText,
                          F.medium,
                          floorFilter === floor &&
                            styles.floorDropdownItemTextActive,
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

        {/* Room List */}
        <Text style={[styles.sectionTitle, F.semibold]}>
          {filter === "All" ? "All Rooms" : `${filter} Rooms`} (
          {filteredRooms.length})
        </Text>

        {filteredRooms.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="bed-outline" size={48} color="#D1D5DB" />
            <Text style={[styles.emptyText, F.medium]}>
              No rooms found for the selected filter.
            </Text>
          </View>
        ) : (
          filteredRooms.map((room) => {
            const status = getStatus(room);
            const statusStyle = getStatusColor(status);
            const occupied = room.occupiedBeds || 0;
            const capacity = room.capacity || 0;
            const available = Math.max(0, capacity - occupied);
            const rentPerBed = room.rentPerBed || room.rent_per_bed || 0;

            return (
              <TouchableOpacity
                key={room._id || room.id}
                style={styles.roomCard}
                onPress={() =>
                  navigation.navigate("RoomDetail", {
                    id: room._id || room.id,
                  })
                }
                activeOpacity={0.85}
              >
                <View style={styles.roomCardHeader}>
                  <View style={styles.roomInfo}>
                    <Text style={[styles.roomNumber, F.bold]}>
                      Room {room.roomNumber || room.room_number || "—"}
                    </Text>
                    <Text style={[styles.roomFloor, F.regular]}>
                      {room.floor || "1st Floor"} ·{" "}
                      {room.type || room.roomType || "Room"}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.statusBadge,
                      { backgroundColor: statusStyle.bg },
                    ]}
                  >
                    <Ionicons
                      name={statusStyle.icon}
                      size={12}
                      color={statusStyle.text}
                    />
                    <Text
                      style={[
                        styles.statusText,
                        F.semibold,
                        { color: statusStyle.text },
                      ]}
                    >
                      {status.toUpperCase()}
                    </Text>
                  </View>
                </View>

                <View style={styles.roomCardBody}>
                  <View style={styles.metricRow}>
                    <View style={styles.metric}>
                      <Text style={[styles.metricValue, F.bold]}>
                        {occupied}/{capacity}
                      </Text>
                      <Text style={[styles.metricLabel, F.regular]}>
                        Beds Filled
                      </Text>
                    </View>
                    <View style={styles.metric}>
                      <Text style={[styles.metricValue, F.bold]}>
                        {available}
                      </Text>
                      <Text style={[styles.metricLabel, F.regular]}>
                        Beds Free
                      </Text>
                    </View>
                    <View style={styles.metric}>
                      <Text style={[styles.metricValue, F.bold]}>
                        ₹{rentPerBed.toLocaleString("en-IN")}
                      </Text>
                      <Text style={[styles.metricLabel, F.regular]}>
                        Rent/Bed
                      </Text>
                    </View>
                  </View>

                  {renderBedIcons(occupied, capacity)}
                </View>

                <View style={styles.roomCardFooter}>
                  <Text style={[styles.viewDetailText, F.medium]}>
                    View Details
                  </Text>
                  <Ionicons name="chevron-forward" size={16} color={THEME} />
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>
    </AppLayout>
  );
}

const StatCard = ({ value, label, color, bg }) => (
  <View style={[styles.statCard, { backgroundColor: bg || "#fff" }]}>
    <Text style={[styles.statValue, F.bold, { color: color || THEME }]}>
      {value}
    </Text>
    <Text style={[styles.statLabel, F.medium]}>{label}</Text>
  </View>
);

const BedStat = ({ value, label }) => (
  <View style={styles.bedStatItem}>
    <Text style={[styles.bedStatValue, F.bold]}>{value}</Text>
    <Text style={[styles.bedStatLabel, F.regular]}>{label}</Text>
  </View>
);

const styles = StyleSheet.create({
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    minWidth: "22%",
    backgroundColor: "#fff",
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  statValue: {
    fontSize: 22,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 10,
    color: "#6B7280",
    textAlign: "center",
  },
  bedStatsCard: {
    borderRadius: 18,
    padding: 18,
    marginBottom: 16,
  },
  bedStatsHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 16,
  },
  bedStatsTitle: {
    color: "#fff",
    fontSize: 16,
  },
  bedStatsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  bedStatItem: {
    alignItems: "center",
    flex: 1,
  },
  bedStatValue: {
    fontSize: 24,
    color: "#fff",
    marginBottom: 4,
  },
  bedStatLabel: {
    fontSize: 11,
    color: "rgba(255,255,255,0.75)",
  },
  occupancyBarBg: {
    height: 8,
    backgroundColor: "rgba(255,255,255,0.25)",
    borderRadius: 4,
    marginBottom: 8,
    overflow: "hidden",
  },
  occupancyBarFill: {
    height: "100%",
    borderRadius: 4,
  },
  occupancyText: {
    color: "rgba(255,255,255,0.9)",
    fontSize: 12,
    textAlign: "center",
  },
  revenueCard: {
    borderRadius: 18,
    padding: 18,
    marginBottom: 16,
  },
  revenueLabel: {
    color: "rgba(255,255,255,0.85)",
    fontSize: 12,
    marginBottom: 6,
  },
  revenueAmount: {
    color: "#fff",
    fontSize: 26,
    marginBottom: 4,
  },
  revenueSub: {
    color: "rgba(255,255,255,0.75)",
    fontSize: 12,
  },
  filterSection: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 14,
    color: "#111827",
    marginBottom: 12,
  },
  filterTabs: {
    flexDirection: "row",
    gap: 8,
    paddingBottom: 4,
  },
  filterTab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: "#F3F4F6",
  },
  filterTabActive: {
    backgroundColor: THEME,
  },
  filterTabText: {
    fontSize: 12,
    color: "#6B7280",
  },
  filterTabTextActive: {
    color: "#fff",
  },
  dropdownWrapper: {
    position: "relative",
    marginTop: 12,
  },
  floorDropdown: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    height: 46,
  },
  floorDropdownText: {
    fontSize: 14,
    color: "#374151",
  },
  floorDropdownMenu: {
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
  floorDropdownItem: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  floorDropdownItemActive: {
    backgroundColor: "#F5F3FF",
  },
  floorDropdownItemText: {
    fontSize: 13,
    color: "#374151",
  },
  floorDropdownItemTextActive: {
    color: THEME,
    fontWeight: "700",
  },
  roomCard: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  roomCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 14,
  },
  roomInfo: {
    flex: 1,
  },
  roomNumber: {
    fontSize: 16,
    color: "#111827",
    marginBottom: 2,
  },
  roomFloor: {
    fontSize: 12,
    color: "#6B7280",
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  statusText: {
    fontSize: 9,
  },
  roomCardBody: {
    marginBottom: 12,
  },
  metricRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  metric: {
    flex: 1,
    alignItems: "center",
  },
  metricValue: {
    fontSize: 16,
    color: "#111827",
    marginBottom: 2,
  },
  metricLabel: {
    fontSize: 10,
    color: "#9CA3AF",
  },
  bedRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    marginTop: 4,
  },
  roomCardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
    paddingTop: 10,
  },
  viewDetailText: {
    fontSize: 12,
    color: THEME,
    marginRight: 2,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 50,
  },
  emptyText: {
    marginTop: 12,
    fontSize: 13,
    color: "#9CA3AF",
  },
});
