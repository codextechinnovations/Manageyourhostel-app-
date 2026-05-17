import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Image,
  Alert,
  Modal,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect } from "@react-navigation/native";
import AppLayout from "../../layout/AppLayout";
import { PRIMARY_GRADIENT } from "../../helper/color";
import API from "../../services/api";
import { getPgId } from "../../helper/pgHelper";

export default function TenantDetailsScreen({ route, navigation }) {
  const styles = StyleSheet.create({
    topCard: {
      borderRadius: 18,
      padding: 20,
      marginBottom: 20,
    },
    topRow: {
      flexDirection: "row",
      alignItems: "center",
    },
    avatar: {
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: "rgba(255,255,255,0.2)",
      justifyContent: "center",
      alignItems: "center",
      marginRight: 14,
    },
    avatarText: {
      color: "#fff",
      fontSize: 18,
      fontWeight: "700",
    },
    name: {
      color: "#fff",
      fontWeight: "700",
      fontSize: 16,
    },
    room: {
      color: "#E0E7FF",
      fontSize: 12,
    },
    activeBadge: {
      backgroundColor: "#22C55E",
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 12,
      marginBottom: 4,
    },
    noticeBadge: {
      backgroundColor: "#f59e0b",
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 12,
    },
    vacantBadge: {
      backgroundColor: "#ef4444",
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 12,
    },
    paidBadge: {
      backgroundColor: "#3B82F6",
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 12,
    },
    badgeText: {
      color: "#fff",
      fontSize: 10,
      fontWeight: "700",
      letterSpacing: 0.5,
    },
    divider: {
      height: 1,
      backgroundColor: "rgba(255,255,255,0.3)",
      marginVertical: 16,
    },
    amountRow: {
      flexDirection: "row",
      justifyContent: "space-between",
    },
    labelLight: {
      color: "#E0E7FF",
      fontSize: 12,
    },
    amount: {
      color: "#fff",
      fontWeight: "700",
      fontSize: 16,
    },
    card: {
      backgroundColor: "#fff",
      padding: 16,
      borderRadius: 16,
      marginBottom: 18,
    },
    sectionTitle: {
      fontWeight: "600",
      marginBottom: 12,
    },
    infoRow: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 14,
    },
    label: {
      fontSize: 11,
      color: "#6B7280",
    },
    value: {
      fontWeight: "600",
      fontSize: 14,
    },

    /* =========================
    STAY DETAILS CARD
    ========================= */

    stayCard: {
      backgroundColor: "#fff",
      borderRadius: 16,
      marginBottom: 18,
      borderWidth: 1,
      borderColor: "#f1f5f9",
      shadowColor: "#0f2744",
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.04,
      shadowRadius: 8,
      elevation: 2,
      overflow: "hidden",
    },

    stayHeader: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      marginBottom: 14,
    },

    stayIcon: {
      width: 40,
      height: 40,
      borderRadius: 12,
      backgroundColor: "linear-gradient(135deg, #f97316, #ea580c)",
      alignItems: "center",
      justifyContent: "center",
    },

    stayTitle: {
      fontSize: 16,
      fontWeight: "700",
      color: "#0f172a",
    },

    staySub: {
      fontSize: 12,
      color: "#64748b",
      marginTop: 1,
    },

    stayTypeBadge: {
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 6,
      gap: 4,
    },

    stayBadgeDaily: {
      backgroundColor: "#fff7ed",
      borderWidth: 1,
      borderColor: "#fdba74",
    },

    stayBadgeMonthly: {
      backgroundColor: "#f0f4ff",
      borderWidth: 1,
      borderColor: "#a5b4fc",
    },

    stayTypeBadgeText: {
      fontSize: 10,
      fontWeight: "700",
      color: "#1e293b",
      letterSpacing: 0.5,
    },

    stayGrid: {
      flexDirection: "row",
      gap: 12,
    },

    stayCell: {
      flex: 1,
      backgroundColor: "#f8fafc",
      borderRadius: 12,
      padding: 14,
      borderWidth: 1,
      borderColor: "#e2e8f0",
    },

    stayCellRight: {
      backgroundColor: isDaily ? "#fff7ed" : "#f0f4ff",
      borderColor: isDaily ? "#fdba74" : "#a5b4fc",
    },

    stayCellIcon: {
      width: 32,
      height: 32,
      borderRadius: 8,
      backgroundColor: isDaily ? "#fff7ed" : "#f0f4ff",
      alignItems: "center",
      justifyContent: "center",
    },

    stayCellIconRight: {
      backgroundColor: isDaily ? "#fed7aa" : "#c7d2fe",
    },

    stayCellContent: {
      flex: 1,
      marginLeft: 10,
    },

    stayCellLabel: {
      fontSize: 11,
      color: "#94a3b8",
      fontWeight: "600",
      textTransform: "uppercase",
      letterSpacing: 0.4,
    },

    stayCellValue: {
      fontSize: 14,
      color: "#1e293b",
      fontWeight: 600,
      marginTop: 2,
    },

    stayCellValueRight: {
      color: isDaily ? "#9a3412" : "#1a365d",
    },

    durationBar: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      backgroundColor: isDaily ? "#fff7ed" : "#f0f4ff",
      borderWidth: 1,
      borderColor: isDaily ? "#fdba74" : "#a5b4fc",
      borderRadius: 10,
      padding: 10,
      marginTop: 14,
    },

    durationText: {
      fontSize: 13,
      fontWeight: "600",
      color: isDaily ? "#9a3412" : "#1a365d",
    },

    /* =========================
    OTHER STYLES
    ========================= */

    paymentBox: {
      backgroundColor: "#D1FAE5",
      padding: 16,
      borderRadius: 14,
      flexDirection: "row",
      justifyContent: "space-between",
    },

    paymentAmount: {
      fontWeight: "700",
    },

    paymentDate: {
      fontSize: 12,
    },

    successBadge: {
      backgroundColor: "#86EFAC",
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 12,
    },

    successText: {
      fontSize: 11,
    },

    primaryBtn: {
      backgroundColor: "#1a1a4e",
      padding: 16,
      borderRadius: 16,
      alignItems: "center",
      marginBottom: 12,
    },

    primaryText: {
      color: "#fff",
      fontWeight: "600",
    },

    noticeButton: {
      backgroundColor: "#f6f606",
      padding: 16,
      borderRadius: 16,
      alignItems: "center",
      flexDirection: "row",
      justifyContent: "center",
      marginBottom: 40,
    },

    noticeCaller: {
      color: "black",
      fontWeight: "600",
    },

    dangerBtn: {
      backgroundColor: "#FEE2E2",
      padding: 16,
      borderRadius: 16,
      alignItems: "center",
      flexDirection: "row",
      justifyContent: "center",
      marginBottom: 40,
    },

    dangerText: {
      color: "red",
      fontWeight: "600",
    },

    modalContainer: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.8)",
      justifyContent: "center",
      alignItems: "center",
    },

    fullImage: {
      width: "90%",
      height: "70%",
      borderRadius: 12,
      resizeMode: "contain",
    },

    /* Room Change Modal */
    modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
    roomModal: { backgroundColor: '#fff', borderRadius: 16, padding: 20 },
    modalTitle: { fontSize: 18, fontWeight: '700', marginBottom: 16, color: '#1a1a4e' },
    roomOption: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 14, borderRadius: 10, borderWidth: 1, borderColor: '#e5e7eb', marginBottom: 10 },
    roomOptionSelected: { borderColor: '#1a1a4e', backgroundColor: '#eef2ff' },
    modalBtn: { padding: 14, borderRadius: 10 },
  });
  const infoItem = (icon, label, value) => (
  <View style={styles.infoRow} key={label}>
    <Ionicons name={icon} size={18} color="#1a1a4e" />
    <View style={{ marginLeft: 12 }}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  </View>
);
  const { id } = route.params;

  const [activeTab, setActiveTab] = useState("Tenants");
  const [tenant, setTenant] = useState(null);
  const [room, setRoom] = useState(null);
  const [latestPayment, setLatestPayment] = useState(null);
  const [showImage, setShowImage] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showRoomModal, setShowRoomModal] = useState(false);
  const [availableRooms, setAvailableRooms] = useState([]);
  const [selectedNewRoom, setSelectedNewRoom] = useState(null);
  const [changingRoom, setChangingRoom] = useState(false);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    navigation.navigate(tab);
  };

  const loadTenantDetails = async () => {
    try {
      setLoading(true);
      const res = await API.get(`/tenants/${id}`);
      let responseData = res;
      if (res && res.data) {
        responseData = res.data;
      }
      if (responseData && responseData.data) {
        responseData = responseData.data;
      }

      console.log("Response Data :", responseData);

      setTenant(responseData.tenant || responseData);
      setRoom(responseData.room || null);
      setLatestPayment(responseData.latestPayment || null);
    } catch (e) {
      console.log("Error loading tenant details:", e);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadTenantDetails();
    }, [id])
  );

  if (loading) {
    return (
      <AppLayout
        title="Tenant Details"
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

  if (!tenant) return null;

  const rawStatus = tenant.status || tenant.tenantStatus || "active";
  const tenantStatus = (rawStatus === "notice_period")
    ? "notice"
    : (rawStatus === "moved_out")
      ? "left"
      : rawStatus;

  const paymentStatus = latestPayment ? "Paid" : "Pending";

  /* =========================
  STAY INFO HELPERS
  ========================= */

  const stayType = tenant.stayType || "monthly";
  const isDaily = stayType === "daily";

  const formatDateTime = (dateStr, timeStr) => {
    if (!dateStr) return "—";
    const d = new Date(dateStr);
    const dateFormatted = d.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
    if (!timeStr) return dateFormatted;
    const [h, m] = timeStr.split(":");
    const hr = parseInt(h);
    return `${dateFormatted} at ${hr % 12 || 12}:${m} ${hr >= 12 ? "PM" : "AM"}`;
  };

  const getCheckoutDisplay = () => {
    if (isDaily && tenant.checkoutDate) {
      return formatDateTime(tenant.checkoutDate, tenant.checkoutTime);
    }
    if (!isDaily && tenant.checkinDate && tenant.stayMonths) {
      const ci = new Date(tenant.checkinDate);
      ci.setMonth(ci.getMonth() + (tenant.stayMonths || 1));
      return ci.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    }
    return "—";
  };

  const getStayDurationText = () => {
    if (isDaily && tenant.checkinDate && tenant.checkoutDate) {
      const days = Math.max(
        1,
        Math.ceil(
          (new Date(tenant.checkoutDate) -
            new Date(tenant.checkinDate)) /
          86400000
        )
      );
      return `${days} day${days > 1 ? "s" : ""}`;
    }
    if (!isDaily && tenant.stayMonths) {
      const m = tenant.stayMonths || 1;
      return `${m} month${m > 1 ? "s" : ""}`;
    }
    return "—";
  };

  const vacateTenant = async () => {
    Alert.alert(
      "Vacate Tenant",
      "Are you sure you want to vacate this tenant?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Yes",
          onPress: async () => {
            try {
              await API.patch(`/tenants/${id}/status`, { status: "left" });
              navigation.goBack();
            } catch (e) {
              Alert.alert("Error", "Failed to update tenant status");
            }
          },
        },
      ]
    );
  };

  const updateStatus = async (status) => {
    let label = "";
    if (status === "active") label = "Mark as Active";
    if (status === "notice") label = "Mark as Notice Period";
    if (status === "left") label = "Vacate Tenant";

    Alert.alert(
      label,
      "Are you sure?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Yes",
          onPress: async () => {
            try {
              await API.patch(`/tenants/${id}/status`, { status });
              loadTenantDetails();
            } catch (e) {
              Alert.alert("Error", "Failed to update status");
            }
          },
        },
      ]
    );
  };

  const noticeTenant = () => updateStatus("notice");
  const noticePeriod = () => updateStatus("notice_period");

const loadAvailableRooms = async () => {
    try {
      const pgId = await getPgId();
      if (!pgId) return;
      const res = await API.get(`/rooms?pgId=${pgId}`);
      let allRooms = res?.data?.data || res?.data || [];
      const available = allRooms.filter(
        (r) => r.isAvailable !== false && (r.occupiedBeds || 0) < (r.capacity || 0)
      );
      setAvailableRooms(available);
    } catch (e) {
      console.log("Load rooms error:", e);
    }
  };

  const openRoomChange = () => {
    loadAvailableRooms();
    setShowRoomModal(true);
  };

  const changeRoom = async () => {
    if (!selectedNewRoom) {
      Alert.alert("Error", "Please select a room");
      return;
    }
    setChangingRoom(true);
    try {
      await API.put(`/tenants/${id}`, {
        roomId: selectedNewRoom._id || selectedNewRoom.id,
        roomNumber: selectedNewRoom.roomNumber || selectedNewRoom.room_number,
        pgId: selectedNewRoom.pgId || selectedNewRoom.pg_id,
      });
      Alert.alert("Success", "Room changed successfully");
      setShowRoomModal(false);
      loadTenantDetails();
    } catch (e) {
      Alert.alert("Error", "Failed to change room");
    } finally {
      setChangingRoom(false);
    }
  };

  const sendReminder = async () => {
    Alert.alert(
      "Send Payment Reminder",
      `Send payment reminder to ${tenant.name || tenant.tenantName} for ₹${tenant.rent || tenant.monthlyRent || 0}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Send",
          onPress: async () => {
            try {
              await API.post("/payments/reminder", { tenantId: id });
              Alert.alert("Success", "Reminder sent successfully");
            } catch (e) {
              Alert.alert("Error", "Failed to send reminder");
            }
          },
        },
      ]
    );
  };

  return (
    <AppLayout
      title="Tenant Details"
      activeTab={activeTab}
      onTabChange={handleTabChange}
      showBack={true}
      navigation={navigation}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 40 }}
      >
        {/* Top Card */}
        <LinearGradient
          colors={PRIMARY_GRADIENT}
          style={styles.topCard}
        >
          <View style={styles.topRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {(tenant.name || tenant.tenantName || "").slice(0, 2).toUpperCase()}
              </Text>
            </View>

            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{tenant.name || tenant.tenantName}</Text>
              <Text style={styles.room}>
                Room {room?.roomNumber || room?.room_number || "—"}
              </Text>
            </View>

            <View>
              <View
                style={[
                  styles.activeBadge,
                  tenantStatus === "notice"
                    ? styles.noticeBadge
                    : tenantStatus === "left"
                      ? styles.vacatedBadge
                      : styles.activeBadge,
                ]}
              >
                <Text style={styles.badgeText}>
                  {tenantStatus === "notice"
                    ? "NOTICE PERIOD"
                    : tenantStatus === "left"
                      ? "VACATED"
                      : tenantStatus.toUpperCase()}
                </Text>
              </View>

              <View style={styles.paidBadge}>
                <Text style={styles.badgeText}>
                  {paymentStatus}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.amountRow}>
            <View>
              <Text style={styles.labelLight}>Monthly Rent</Text>
              <Text style={styles.amount}>
                ₹{tenant.rent || tenant.monthlyRent || 0}
              </Text>
            </View>

            <View>
              <Text style={styles.labelLight}>Advance</Text>
              <Text style={styles.amount}>
                ₹{tenant.advanceAmount || tenant.securityDeposit || tenant.deposit || 0}
              </Text>
            </View>
          </View>
        </LinearGradient>

        {/* Stay Details */}
        <View style={[styles.card, styles.stayCard]}>
          <View style={styles.stayHeader}>
            <View style={styles.stayIcon}>
              <Ionicons
                name={isDaily ? "sunny" : "calendar"}
                size={18}
                color="#fff"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.stayTitle}>
                {isDaily ? "Daily Stay" : "Monthly Stay"}
              </Text>
              <Text style={styles.staySub}>
                {getStayDurationText()}
              </Text>
            </View>
            <View
              style={[
                styles.stayTypeBadge,
                isDaily
                  ? styles.stayBadgeDaily
                  : styles.stayBadgeMonthly,
              ]}
            >
              <Text style={styles.stayTypeBadgeText}>
                {isDaily ? "DAILY" : "MONTHLY"}
              </Text>
            </View>
          </View>

          <View style={styles.stayGrid}>
            <View style={styles.stayCell}>
              <View style={styles.stayCellIcon}>
                <Ionicons
                  name="log-in-outline"
                  size={16}
                  color="#0f2744"
                />
              </View>
              <View style={styles.stayCellContent}>
                <Text style={styles.stayCellLabel}>Check-In</Text>
                <Text style={styles.stayCellValue}>
                  {formatDateTime(tenant.checkinDate, tenant.checkinTime)}
                </Text>
              </View>
            </View>

            <View style={[styles.stayCell, styles.stayCellRight]}>
              <View style={[styles.stayCellIcon, styles.stayCellIconRight]}>
                <Ionicons
                  name="log-out-outline"
                  size={16}
                  color={isDaily ? "#ea580c" : "#0f2744"}
                />
              </View>
              <View style={styles.stayCellContent}>
                <Text style={styles.stayCellLabel}>Check-Out</Text>
                <Text style={[styles.stayCellValue, styles.stayCellValueRight]}>
                  {getCheckoutDisplay()}
                </Text>
              </View>
            </View>
          </View>

          {/* Duration highlight */}
          {((isDaily && tenant.checkinDate && tenant.checkoutDate) ||
            (!isDaily && tenant.checkinDate && tenant.stayMonths)) && (
              <View style={styles.durationBar}>
                <Ionicons
                  name="time-outline"
                  size={14}
                  color={isDaily ? "#ea580c" : "#0f2744"}
                />
                <Text style={styles.durationText}>
                  {isDaily
                    ? `Total Duration: ${getStayDurationText()}`
                    : `Duration: ${getStayDurationText()}`}
                </Text>
              </View>
            )}
        </View>

        {/* Personal Info */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            Personal Information
          </Text>

          {infoItem("call-outline", "Phone", tenant.phone)}
          {infoItem("mail-outline", "Email", tenant.email)}

          <TouchableOpacity
            style={{ marginTop: 10 }}
            onPress={() => setShowImage(true)}
          >
            <Text style={{ color: "#1a1a4e", fontWeight: "600" }}>
              View ID Proof
            </Text>
          </TouchableOpacity>
        </View>

        {/* Room Details */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            Room Details
          </Text>

          {infoItem(
            "location-outline",
            "Room",
            `${room?.roomNumber || room?.room_number || "—"} - ${room?.type || "Standard"}`
          )}

          {infoItem(
            "calendar-outline",
            "Move-in Date",
            tenant.joiningDate || tenant.joining_date || "—"
          )}
        </View>

        {/* Recent Payment */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            Recent Payment
          </Text>

          {latestPayment ? (
            <View style={styles.paymentBox}>
              <View>
                <Text style={styles.paymentAmount}>
                  ₹{latestPayment.amount || 0}
                </Text>
                <Text style={styles.paymentDate}>
                  Paid on {latestPayment.paymentDate || latestPayment.payment_date || "—"}
                </Text>
              </View>

              <View style={styles.successBadge}>
                <Text style={styles.successText}>
                  Success
                </Text>
              </View>
            </View>
          ) : (
            <Text style={{ color: "#ef4444", fontSize: 13 }}>
              No payments found
            </Text>
          )}
        </View>

        {tenantStatus !== "left" && (
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() =>
              navigation.navigate("AddPayment", { tenantId: id })
            }
          >
            <Text style={styles.primaryText}>
              Add Payment
            </Text>
          </TouchableOpacity>
        )}

        {/* Change Room */}
        {tenantStatus !== "left" && (
          <TouchableOpacity
            style={styles.noticeButton}
            onPress={openRoomChange}
          >
            <Text style={styles.noticeCaller}>
              Change Room
            </Text>
          </TouchableOpacity>
        )}

        {/* Send Reminder */}
        {tenantStatus !== "left" && (
          <TouchableOpacity
            style={styles.dangerBtn}
            onPress={sendReminder}
          >
            <Ionicons name="notifications-outline" size={18} color="red" />
            <Text style={styles.dangerText}>
              Send Reminder
            </Text>
          </TouchableOpacity>
        )}

        {/* Status Buttons */}
        {tenantStatus === "active" && (
          <>
            <TouchableOpacity
              style={styles.noticeButton}
              onPress={noticePeriod}
            >
              <Text style={styles.noticeCaller}>
                Mark As Notice Period
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.dangerBtn}
              onPress={vacateTenant}
            >
              <Ionicons name="person-remove-outline" size={18} color="red" />
              <Text style={styles.dangerText}>
                Vacate Tenant
              </Text>
            </TouchableOpacity>
          </>
        )}

        {tenantStatus === "notice" && (
          <>
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={() => updateStatus("active")}
            >
              <Text style={styles.primaryText}>
                Mark As Active
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.dangerBtn}
              onPress={vacateTenant}
            >
              <Ionicons name="person-remove-outline" size={18} color="red" />
              <Text style={styles.dangerText}>
                Vacate Tenant
              </Text>
            </TouchableOpacity>
          </>
        )}

        {tenantStatus === "left" && (
          <>
            <TouchableOpacity
              style={styles.primaryBtn}
              onPress={() => updateStatus("active")}
            >
              <Text style={styles.primaryText}>
                Mark As Active
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.noticeButton}
              onPress={noticePeriod}
            >
              <Text style={styles.noticeCaller}>
                Mark As Notice Period
              </Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>

      {/* Full Image Modal */}
      <Modal visible={showImage} transparent>
        <TouchableOpacity
          style={styles.modalContainer}
          onPress={() => setShowImage(false)}
        >
          <Image
            source={{ uri: tenant.id_proof }}
            style={styles.fullImage}
          />
        </TouchableOpacity>
      </Modal>

      {/* Room Change Modal */}
      <Modal visible={showRoomModal} transparent animationType="slide">
        <View style={styles.modalBg}>
          <View style={styles.roomModal}>
            <Text style={styles.modalTitle}>Change Room</Text>
            
            {availableRooms.length === 0 ? (
              <Text style={{ color: '#666', textAlign: 'center', marginVertical: 20 }}>
                No rooms available
              </Text>
            ) : (
              availableRooms.map((r) => (
                <TouchableOpacity
                  key={r._id || r.id}
                  style={[
                    styles.roomOption,
                    selectedNewRoom?._id === r._id && styles.roomOptionSelected
                  ]}
                  onPress={() => setSelectedNewRoom(r)}
                >
                  <View>
                    <Text style={{ fontWeight: '600' }}>
                      Room {r.roomNumber || r.room_number}
                    </Text>
                    <Text style={{ fontSize: 12, color: '#666' }}>
                      {r.capacity} beds • {r.type}
                    </Text>
                  </View>
                  {(r.occupiedBeds || 0)}/{r.capacity}
                </TouchableOpacity>
              ))
            )}

            <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
              <TouchableOpacity
                style={[styles.modalBtn, { flex: 1, backgroundColor: '#f3f4f6' }]}
                onPress={() => setShowRoomModal(false)}
              >
                <Text style={{ textAlign: 'center' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, { flex: 1, backgroundColor: '#1a1a4e' }]}
                onPress={changeRoom}
                disabled={changingRoom}
              >
                <Text style={{ color: '#fff', textAlign: 'center' }}>
                  {changingRoom ? 'Saving...' : 'Save'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </AppLayout>
  );
}

/* Helper */


