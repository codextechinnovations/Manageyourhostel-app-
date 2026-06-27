import { showAlert } from "../../services/alertService";
import React, { useState, useEffect } from "react";
import { View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Modal,
  TextInput,
  RefreshControl } from "react-native";
import { Picker } from "@react-native-picker/picker";
import { Ionicons, FontAwesome5, MaterialIcons } from "@expo/vector-icons";
import AppLayout from "../../layout/AppLayout";
import API from "../../services/api";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getHostelId } from "../../helper/hostelHelper";
import { safeParse } from "../../helper/safeParse";

const CheckinRequestDetail = ({ route, navigation }) => {
  const { request } = route.params;

  const [rooms, setRooms] = useState([]);
  const [bankAccount, setBankAccount] = useState(null);
  const [approveModal, setApproveModal] = useState(false);
  const [rejectModal, setRejectModal] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [selectedRoom, setSelectedRoom] = useState("");
  const [rent, setRent] = useState("");
  const [advance, setAdvance] = useState("");

  const fetchRooms = async () => {
    try {
      const hostelId = await getHostelId();
      if (!hostelId) return;

      const res = await API.get(`/rooms?hostelId=${hostelId}`);
      let roomData = [];

      if (res && res.data) {
        if (res.data.data && Array.isArray(res.data.data)) {
          roomData = res.data.data;
        } else if (Array.isArray(res.data)) {
          roomData = res.data;
        }
      }
      const availableRooms = roomData.filter((room) => {
        const occupied = room.occupiedBeds || room.occupied_beds || 0;
        const capacity = room.capacity || 1;
        return room.isAvailable !== false && occupied < capacity;
      });
      setRooms(availableRooms);
    } catch (err) {
      console.log("Failed to fetch rooms:", err);
    }
  };

  const fetchBankAccount = async () => {
    try {
      const hostelId = await getHostelId();
      if (!hostelId) return;

      const res = await API.get(`/bank-accounts?hostelId=${hostelId}`);

      if (res && res.data && res.data.data) {
        setBankAccount(res.data.data);
      } else if (res && res.data && typeof res.data === "object") {
        setBankAccount(res.data);
      }
    } catch (err) {
      console.log("Failed to fetch bank account:", err);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchRooms();
    await fetchBankAccount();
    setRefreshing(false);
  };

  useEffect(() => {
    fetchRooms();
    fetchBankAccount();
  }, []);

  /* =========================
  HELPERS
  ========================= */

  const maskAadhaar = (aadhaar) => {
    if (!aadhaar || aadhaar.length < 4) return "XXXX XXXX XXXX";
    return "XXXX XXXX " + aadhaar.slice(-4);
  };

  const formatStayInfo = () => {
    if (!request.stayType) return null;

    if (request.stayType === "daily" && request.checkinDate && request.checkoutDate) {
      const ci = new Date(request.checkinDate).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
      const co = new Date(request.checkoutDate).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
      const days = Math.max(
        1,
        Math.ceil(
          (new Date(request.checkoutDate) - new Date(request.checkinDate)) /
            86400000
        )
      );
      return {
        label: "Daily Stay",
        date: `${ci}  →  ${co}`,
        duration: `${days} day${days > 1 ? "s" : ""}`,
        time: request.checkinTime
          ? `Check-in: ${formatTime(request.checkinTime)}${request.checkoutTime ? ` · Check-out: ${formatTime(request.checkoutTime)}` : ""}`
          : null,
      };
    }

    if (request.stayType === "monthly" && request.checkinDate) {
      const ci = new Date(request.checkinDate).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
      const m = request.stayMonths || 1;
      const co = new Date(request.checkinDate);
      co.setMonth(co.getMonth() + m);
      const coFormatted = co.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
      return {
        label: "Monthly Stay",
        date: `From ${ci}`,
        duration: `${m} month${m > 1 ? "s" : ""}`,
        time: request.checkinTime
          ? `Check-in: ${formatTime(request.checkinTime)}`
          : null,
        checkout: `Approx. check-out: ${coFormatted}`,
      };
    }

    return null;
  };

  const formatTime = (t) => {
    if (!t) return "";
    const [h, m] = t.split(":");
    const hr = parseInt(h);
    return `${hr % 12 || 12}:${m} ${hr >= 12 ? "PM" : "AM"}`;
  };

  const formatDate = (d) => {
    if (!d) return "—";
    return new Date(d).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const stayInfo = formatStayInfo();

  /* =========================
  APPROVE REQUEST
  ========================= */

  const approveRequest = async () => {
    if (!selectedRoom) {
      showAlert("Error", "Please select a room");
      return;
    }

    try {
      const owner = await AsyncStorage.getItem("owner");
      const parsedOwner = safeParse(owner, null);

      const currentMonth = new Date().toLocaleString("en-IN", {
        month: "long",
        year: "numeric",
      });

      const dueDay = "05";
      const nextMonth = new Date();
      nextMonth.setMonth(nextMonth.getMonth() + 1);
      const dueDate =
        `${dueDay}/` +
        String(nextMonth.getMonth() + 1).padStart(2, "0") +
        `/${nextMonth.getFullYear()}`;

      await API.put(`tenantRequest/request/${request._id}`, {
        status: "APPROVED",
        roomId: selectedRoom,
        monthlyRent: rent,
        advance,
        owner_id: parsedOwner.id,
        invoice: {
          monthlyRent: Number(rent) || 0,
          securityDeposit: Number(advance) || 0,
          billingMonth: currentMonth,
          dueDate: dueDate,
          discount: 0,
        },
      });

      showAlert(
        "Success",
        "Tenant added successfully! Payment records have been created."
      );

      navigation.goBack();
    } catch (err) {
      console.log(err);
      showAlert("Error", "Failed to approve request");
    }
  };

  /* =========================
  REJECT REQUEST
  ========================= */

  const rejectRequest = async () => {
    try {
      const owner = await AsyncStorage.getItem("owner");
      const parsedOwner = safeParse(owner, null);
      let owner_id = parsedOwner.id;
      await API.put(`tenantRequest/request/${request._id}`, {
        status: "REJECTED",
        owner_id,
      });

      showAlert("Rejected", "Tenant Request Rejected");

      navigation.goBack();
    } catch (err) {
      console.log(err);
    }
  };

  /* =========================
  INFO ROW COMPONENT
  ========================= */

  const InfoRow = ({ icon, iconPack, value, mono }) => (
    <View style={styles.infoRow}>
      <View style={styles.infoIcon}>
        {iconPack === "fa" ? (
          <FontAwesome5 name={icon} size={14} color="#94a3b8" />
        ) : iconPack === "mat" ? (
          <MaterialIcons name={icon} size={15} color="#94a3b8" />
        ) : (
          <Ionicons name={icon} size={16} color="#94a3b8" />
        )}
      </View>
      <Text
        style={[styles.infoValue, mono && styles.monoText]}
        numberOfLines={2}
      >
        {value || "—"}
      </Text>
    </View>
  );

  /* =========================
  RENDER
  ========================= */

  return (
    <AppLayout
      showBack={true}
      title={"Request Details"}
      navigation={navigation}
    >
      <ScrollView
        style={styles.container}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 100 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#0c2461"]} />}
      >
        {/* ── PROFILE HEADER ── */}
        <View style={styles.profileCard}>
          <View style={styles.accentBar} />

          <View style={styles.profileHeader}>
            <View style={styles.profileAvatarWrap}>
              {request.passportPhoto ? (
                <Image
                  source={{ uri: request.passportPhoto }}
                  style={styles.profileAvatar}
                />
              ) : (
                <View style={styles.profileAvatarFallback}>
                  <Ionicons name="person" size={32} color="#94a3b8" />
                </View>
              )}
              <View
                style={[
                  styles.onlineDot,
                  request.status === "PENDING" && styles.pendingDotBg,
                  request.status === "APPROVED" && styles.approvedDotBg,
                  request.status === "REJECTED" && styles.rejectedDotBg,
                ]}
              />
            </View>

            <View style={styles.profileInfo}>
              <Text style={styles.profileName}>{request.name}</Text>
              <Text style={styles.profilePhone}>{request.phone}</Text>
            </View>

            <View
              style={[
                styles.statusBadge,
                request.status === "PENDING" && styles.pendingBadge,
                request.status === "APPROVED" && styles.approvedBadge,
                request.status === "REJECTED" && styles.rejectedBadge,
              ]}
            >
              <View
                style={[
                  styles.statusDot,
                  request.status === "PENDING" && styles.pendingDot,
                  request.status === "APPROVED" && styles.approvedDot,
                  request.status === "REJECTED" && styles.rejectedDot,
                ]}
              />
              <Text
                style={[
                  styles.statusText,
                  request.status === "PENDING" && styles.pendingText,
                  request.status === "APPROVED" && styles.approvedText,
                  request.status === "REJECTED" && styles.rejectedText,
                ]}
              >
                {request.status}
              </Text>
            </View>
          </View>

          {/* Applied date */}
          <View style={styles.appliedRow}>
            <MaterialIcons name="schedule" size={13} color="#94a3b8" />
            <Text style={styles.appliedText}>
              Applied on {formatDate(request.createdAt)}
            </Text>
          </View>
        </View>

        {/* ── STAY DETAILS ── */}
        {stayInfo && (
          <View
            style={[
              styles.stayCard,
              request.stayType === "daily"
                ? styles.stayCardDaily
                : styles.stayCardMonthly,
            ]}
          >
            <View style={styles.stayCardHeader}>
              <View
                style={[
                  styles.stayCardIcon,
                  request.stayType === "daily"
                    ? styles.stayIconDaily
                    : styles.stayIconMonthly,
                ]}
              >
                <Ionicons
                  name={request.stayType === "daily" ? "sunny" : "calendar"}
                  size={18}
                  color="#fff"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.stayCardTitle}>{stayInfo.label}</Text>
                <Text style={styles.stayCardSub}>{stayInfo.duration}</Text>
              </View>
            </View>

            <View style={styles.stayDateBox}>
              <Ionicons
                name="navigate-outline"
                size={14}
                color={request.stayType === "daily" ? "#9a3412" : "#1a365d"}
              />
              <Text
                style={[
                  styles.stayDateText,
                  request.stayType === "daily"
                    ? styles.stayDateDaily
                    : styles.stayDateMonthly,
                ]}
              >
                {stayInfo.date}
              </Text>
            </View>

            {stayInfo.time && (
              <View style={styles.stayTimeBox}>
                <Ionicons
                  name="time-outline"
                  size={13}
                  color="#64748b"
                />
                <Text style={styles.stayTimeText}>{stayInfo.time}</Text>
              </View>
            )}

            {stayInfo.checkout && (
              <View style={styles.stayCheckoutBox}>
                <Ionicons
                  name="log-out-outline"
                  size={13}
                  color="#64748b"
                />
                <Text style={styles.stayCheckoutText}>{stayInfo.checkout}</Text>
              </View>
            )}
          </View>
        )}

        {/* ── CONTACT DETAILS ── */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Ionicons name="people-outline" size={16} color="#0c2461" />
            <Text style={styles.sectionTitle}>Contact Details</Text>
          </View>

          <View style={styles.infoGrid}>
            <InfoRow
              icon="call-outline"
              value={request.phone}
            />
            <InfoRow
              icon="call-outline"
              value={request.altPhone || "Not provided"}
            />
            <InfoRow
              icon="mail-outline"
              value={request.email}
            />
            <InfoRow
              icon="id-card"
              iconPack="fa"
              value={maskAadhaar(request.aadhaar)}
              mono
            />
          </View>
        </View>

        {/* ── ADDRESS ── */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Ionicons name="location-outline" size={16} color="#0c2461" />
            <Text style={styles.sectionTitle}>Permanent Address</Text>
          </View>
          <Text style={styles.addressText}>{request.address}</Text>
        </View>

        {/* ── OCCUPATION ── */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Ionicons name="briefcase-outline" size={16} color="#0c2461" />
            <Text style={styles.sectionTitle}>Occupation Details</Text>
          </View>

          <View style={styles.occGrid}>
            <View style={styles.occCell}>
              <Text style={styles.occLabel}>Profession</Text>
              <Text style={styles.occValue}>{request.occupation || "—"}</Text>
            </View>
            <View style={styles.occCellFull}>
              <Text style={styles.occLabel}>Work / College Address</Text>
              <Text style={styles.occValue}>
                {request.occupationAddress || "—"}
              </Text>
            </View>
          </View>
        </View>

        {/* ── DOCUMENTS ── */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Ionicons name="document-text-outline" size={16} color="#0c2461" />
            <Text style={styles.sectionTitle}>Documents</Text>
          </View>

          {request.aadhaarPhoto && (
            <View style={styles.docBlock}>
              <View style={styles.docLabelRow}>
                <FontAwesome5
                  name="id-card"
                  size={12}
                  color="#64748b"
                />
                <Text style={styles.docLabel}>Aadhaar Card</Text>
              </View>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() =>
                  navigation.navigate("ImageViewer", {
                    uri: request.aadhaarPhoto,
                    title: "Aadhaar Card",
                  })
                }
              >
                <Image
                  source={{ uri: request.aadhaarPhoto }}
                  style={styles.docImage}
                />
                <View style={styles.docOverlay}>
                  <Ionicons name="expand-outline" size={18} color="#fff" />
                </View>
              </TouchableOpacity>
            </View>
          )}

          {request.passportPhoto && (
            <View style={styles.docBlock}>
              <View style={styles.docLabelRow}>
                <Ionicons
                  name="person-outline"
                  size={13}
                  color="#64748b"
                />
                <Text style={styles.docLabel}>Passport Size Photo</Text>
              </View>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() =>
                  navigation.navigate("ImageViewer", {
                    uri: request.passportPhoto,
                    title: "Tenant Photo",
                  })
                }
              >
                <Image
                  source={{ uri: request.passportPhoto }}
                  style={styles.docImage}
                />
                <View style={styles.docOverlay}>
                  <Ionicons name="expand-outline" size={18} color="#fff" />
                </View>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* ── ACTION BUTTONS ── */}
        {request.status === "PENDING" && (
          <View style={styles.actionRow}>
            <TouchableOpacity
              style={styles.acceptBtn}
              onPress={() => setApproveModal(true)}
            >
              <Ionicons name="checkmark-circle" size={18} color="#fff" />
              <Text style={styles.btnText}>Approve</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.declineBtn}
              onPress={() => setRejectModal(true)}
            >
              <Ionicons name="close-circle" size={18} color="#fff" />
              <Text style={styles.btnText}>Reject</Text>
            </TouchableOpacity>
          </View>
        )}

        {request.status === "APPROVED" && (
          <View style={styles.approvedBanner}>
            <Ionicons name="checkmark-circle" size={20} color="#059669" />
            <Text style={styles.approvedBannerText}>
              This request has been approved
            </Text>
          </View>
        )}

        {request.status === "REJECTED" && (
          <View style={styles.rejectedBanner}>
            <Ionicons name="close-circle" size={20} color="#dc2626" />
            <Text style={styles.rejectedBannerText}>
              This request has been rejected
            </Text>
          </View>
        )}
      </ScrollView>

      {/* =========================
      APPROVE MODAL
      ========================= */}

      <Modal visible={approveModal} animationType="slide" transparent>
        <View style={styles.modalContainer}>
          <View style={styles.modalBox}>
            {/* Modal header */}
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderIcon}>
                <Ionicons name="checkmark-done-circle" size={22} color="#fff" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>Approve Check-In</Text>
                <Text style={styles.modalSubTitle}>
                  {request.name} · {request.phone}
                </Text>
              </View>
            </View>

            {/* Stay info */}
            {stayInfo && (
              <View
                style={[
                  styles.modalStayInfo,
                  request.stayType === "daily"
                    ? styles.modalDailyInfo
                    : styles.modalMonthlyInfo,
                ]}
              >
                <Ionicons
                  name={request.stayType === "daily" ? "sunny" : "calendar"}
                  size={16}
                  color="#fff"
                />
                <Text style={styles.modalStayText}>
                  {stayInfo.label} · {stayInfo.date} · {stayInfo.duration}
                </Text>
              </View>
            )}

            <Text style={styles.label}>Select Room</Text>

            <View style={styles.pickerBox}>
              <Picker
                selectedValue={selectedRoom}
                onValueChange={(value) => {
                  setSelectedRoom(value);
                  const selected = rooms.find((r) => r._id === value);
                  if (selected && selected.rentPerBed) {
                    setRent(String(selected.rentPerBed));
                  }
                }}
              >
                <Picker.Item label="Select Room" value="" />
                {rooms.map((room) => (
                  <Picker.Item
                    key={room._id}
                    label={`Room ${
                      room.roomNumber || room.room_number || ""
                    } - ₹${room.rentPerBed || 0}/bed`}
                    value={room._id}
                  />
                ))}
              </Picker>
            </View>

            <Text style={styles.label}>Monthly Rent</Text>

            <View style={styles.inputWrap}>
              <Text style={styles.inputPrefix}>₹</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter Rent"
                keyboardType="numeric"
                value={rent}
                onChangeText={setRent}
              />
            </View>

            <Text style={styles.label}>Advance / Security Deposit</Text>

            <View style={styles.inputWrap}>
              <Text style={styles.inputPrefix}>₹</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter Advance"
                keyboardType="numeric"
                value={advance}
                onChangeText={setAdvance}
              />
            </View>

            {/* Total display */}
            {(rent || advance) && (
              <View style={styles.totalBox}>
                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>Monthly Rent</Text>
                  <Text style={styles.totalValue}>₹{Number(rent) || 0}</Text>
                </View>
                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>Security Deposit</Text>
                  <Text style={styles.totalValue}>₹{Number(advance) || 0}</Text>
                </View>
                <View style={[styles.totalRow, styles.totalFinalRow]}>
                  <Text style={[styles.totalLabel, styles.totalFinalLabel]}>
                    Total to Collect
                  </Text>
                  <Text style={[styles.totalValue, styles.totalFinalValue]}>
                    ₹{(Number(rent) || 0) + (Number(advance) || 0)}
                  </Text>
                </View>
              </View>
            )}

            <Text style={styles.label}>Payment QR Code</Text>

            <View style={styles.qrWrap}>
              <Image
                source={{
                  uri:
                    bankAccount?.qrCode ||
                    bankAccount?.qr_code ||
                    "https://i.ibb.co/QvRGGsnK/8d2b316f609a.png",
                }}
                style={styles.qrImage}
                resizeMode="contain"
              />
            </View>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setApproveModal(false)}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.confirmBtn}
                onPress={approveRequest}
              >
                <Ionicons name="checkmark" size={16} color="#fff" />
                <Text style={styles.confirmBtnText}>Confirm</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* =========================
      REJECT MODAL
      ========================= */}

      <Modal visible={rejectModal} transparent animationType="fade">
        <View style={styles.modalContainer}>
          <View style={styles.rejectBox}>
            <View style={styles.rejectIconWrap}>
              <Ionicons name="alert-circle" size={40} color="#EF4444" />
            </View>
            <Text style={styles.rejectTitle}>Reject Request?</Text>
            <Text style={styles.rejectSubText}>
              Are you sure you want to reject{" "}
              <Text style={{ fontWeight: "600", color: "#1e293b" }}>
                {request.name}
              </Text>
              's check-in request? This action cannot be undone.
            </Text>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setRejectModal(false)}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.rejectConfirmBtn}
                onPress={rejectRequest}
              >
                <Ionicons name="close" size={16} color="#fff" />
                <Text style={styles.rejectConfirmText}>Yes, Reject</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </AppLayout>
  );
};

export default CheckinRequestDetail;

const styles = StyleSheet.create({
  /* =========================
  CONTAINER
  ========================= */

  container: {
    padding: 16,
  },

  /* =========================
  PROFILE HEADER CARD
  ========================= */

  profileCard: {
    backgroundColor: "#fff",
    borderRadius: 18,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#f1f5f9",
    shadowColor: "#0c2461",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 14,
    elevation: 3,
    marginBottom: 16,
  },

  accentBar: {
    height: 4,
    backgroundColor: "#f97316",
  },

  profileHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 12,
  },

  profileAvatarWrap: {
    marginRight: 14,
    position: "relative",
  },

  profileAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 2.5,
    borderColor: "#e2e8f0",
  },

  profileAvatarFallback: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#f1f5f9",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2.5,
    borderColor: "#e2e8f0",
  },

  onlineDot: {
    position: "absolute",
    bottom: 1,
    right: 1,
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2.5,
    borderColor: "#fff",
  },

  pendingDotBg: { backgroundColor: "#f59e0b" },
  approvedDotBg: { backgroundColor: "#22c55e" },
  rejectedDotBg: { backgroundColor: "#ef4444" },

  profileInfo: {
    flex: 1,
  },

  profileName: {
    fontSize: 19,
    fontWeight: "700",
    color: "#0f172a",
    letterSpacing: -0.3,
  },

  profilePhone: {
    fontSize: 14,
    color: "#64748b",
    marginTop: 1,
  },

  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 5,
  },

  pendingBadge: { backgroundColor: "#fef3c7" },
  approvedBadge: { backgroundColor: "#dcfce7" },
  rejectedBadge: { backgroundColor: "#fee2e2" },

  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },

  pendingDot: { backgroundColor: "#f59e0b" },
  approvedDot: { backgroundColor: "#22c55e" },
  rejectedDot: { backgroundColor: "#ef4444" },

  statusText: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.4,
  },

  pendingText: { color: "#92400e" },
  approvedText: { color: "#15803d" },
  rejectedText: { color: "#991b1b" },

  appliedRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingBottom: 14,
    gap: 5,
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
    paddingTop: 10,
  },

  appliedText: {
    fontSize: 12,
    color: "#94a3b8",
  },

  /* =========================
  STAY DETAILS CARD
  ========================= */

  stayCard: {
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1.5,
    overflow: "hidden",
  },

  stayCardDaily: {
    backgroundColor: "#fff7ed",
    borderColor: "#fdba74",
  },

  stayCardMonthly: {
    backgroundColor: "#f0f4ff",
    borderColor: "#a5b4fc",
  },

  stayCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
  },

  stayCardIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },

  stayIconDaily: {
    backgroundColor: "#ea580c",
  },

  stayIconMonthly: {
    backgroundColor: "#234681",
  },

  stayCardTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#0f172a",
  },

  stayCardSub: {
    fontSize: 13,
    color: "#64748b",
    marginTop: 1,
  },

  stayDateBox: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: "rgba(255,255,255,0.7)",
    gap: 8,
  },

  stayDateText: {
    fontSize: 14,
    fontWeight: "600",
  },

  stayDateDaily: { color: "#9a3412" },
  stayDateMonthly: { color: "#1a365d" },

  stayTimeBox: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
    paddingHorizontal: 12,
    gap: 6,
  },

  stayTimeText: {
    fontSize: 12,
    color: "#64748b",
    fontWeight: "500",
  },

  stayCheckoutBox: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 6,
    paddingHorizontal: 12,
    gap: 6,
  },

  stayCheckoutText: {
    fontSize: 12,
    color: "#64748b",
    fontWeight: "500",
  },

  /* =========================
  SECTION CARDS
  ========================= */

  sectionCard: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#f1f5f9",
    shadowColor: "#0c2461",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 14,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
  },

  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#0f172a",
  },

  /* ── Info Grid ── */

  infoGrid: {
    gap: 4,
  },

  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: "#f8fafc",
    borderRadius: 10,
    gap: 10,
  },

  infoIcon: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: "#f1f5f9",
    alignItems: "center",
    justifyContent: "center",
  },

  infoValue: {
    flex: 1,
    fontSize: 14,
    color: "#1e293b",
    fontWeight: "500",
  },

  monoText: {
    fontFamily: "monospace",
    letterSpacing: 0.5,
  },

  /* ── Address ── */

  addressText: {
    fontSize: 14,
    color: "#334155",
    lineHeight: 22,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: "#f8fafc",
    borderRadius: 10,
  },

  /* ── Occupation ── */

  occGrid: {
    gap: 10,
  },

  occCell: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: "#f8fafc",
    borderRadius: 10,
  },

  occCellFull: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: "#f8fafc",
    borderRadius: 10,
  },

  occLabel: {
    fontSize: 11,
    color: "#94a3b8",
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.4,
    marginBottom: 3,
  },

  occValue: {
    fontSize: 14,
    color: "#1e293b",
    fontWeight: "500",
    lineHeight: 20,
  },

  /* ── Documents ── */

  docBlock: {
    marginBottom: 16,
  },

  docLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 8,
  },

  docLabel: {
    fontSize: 12,
    color: "#64748b",
    fontWeight: "600",
  },

  docImage: {
    width: "100%",
    height: 200,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: "#e2e8f0",
  },

  docOverlay: {
    position: "absolute",
    bottom: 12,
    right: 12,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "rgba(15, 23, 42, 0.6)",
    alignItems: "center",
    justifyContent: "center",
  },

  /* =========================
  ACTION BUTTONS
  ========================= */

  actionRow: {
    flexDirection: "row",
    gap: 12,
    marginTop: 4,
  },

  acceptBtn: {
    flex: 1,
    flexDirection: "row",
    backgroundColor: "#059669",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },

  declineBtn: {
    flex: 1,
    flexDirection: "row",
    backgroundColor: "#dc2626",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },

  btnText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "700",
    letterSpacing: 0.2,
  },

  /* ── Status Banners ── */

  approvedBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: 16,
    backgroundColor: "#dcfce7",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#bbf7d0",
    marginTop: 4,
  },

  approvedBannerText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#15803d",
  },

  rejectedBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: 16,
    backgroundColor: "#fee2e2",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#fecaca",
    marginTop: 4,
  },

  rejectedBannerText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#991b1b",
  },

  /* =========================
  MODAL
  ========================= */

  modalContainer: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(10, 25, 41, 0.5)",
  },

  modalBox: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 36,
  },

  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },

  modalHeaderIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: "#059669",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },

  modalTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#0f172a",
  },

  modalSubTitle: {
    fontSize: 13,
    color: "#64748b",
    marginTop: 1,
  },

  modalStayInfo: {
    flexDirection: "row",
    alignItems: "center",
    padding: 10,
    borderRadius: 10,
    marginBottom: 16,
    gap: 8,
  },

  modalDailyInfo: {
    backgroundColor: "#fff7ed",
    borderWidth: 1,
    borderColor: "#fdba74",
  },

  modalMonthlyInfo: {
    backgroundColor: "#f0f4ff",
    borderWidth: 1,
    borderColor: "#a5b4fc",
  },

  modalStayText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#334155",
    flex: 1,
  },

  label: {
    marginTop: 14,
    marginBottom: 6,
    color: "#475569",
    fontSize: 13,
    fontWeight: "600",
  },

  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: "#e2e8f0",
    borderRadius: 10,
    backgroundColor: "#f8fafc",
  },

  inputPrefix: {
    paddingLeft: 14,
    fontSize: 15,
    fontWeight: "600",
    color: "#64748b",
  },

  input: {
    flex: 1,
    padding: 12,
    fontSize: 14,
    color: "#1e293b",
    borderLeftWidth: 1,
    borderLeftColor: "#e2e8f0",
  },

  pickerBox: {
    borderWidth: 1.5,
    borderColor: "#e2e8f0",
    borderRadius: 10,
    backgroundColor: "#f8fafc",
  },

  totalBox: {
    marginTop: 14,
    backgroundColor: "#f8fafc",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    padding: 14,
  },

  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 3,
  },

  totalLabel: {
    fontSize: 13,
    color: "#64748b",
  },

  totalValue: {
    fontSize: 13,
    color: "#1e293b",
    fontWeight: "500",
  },

  totalFinalRow: {
    marginTop: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#e2e8f0",
  },

  totalFinalLabel: {
    fontWeight: "700",
    color: "#0f172a",
    fontSize: 14,
  },

  totalFinalValue: {
    fontWeight: "700",
    color: "#f97316",
    fontSize: 16,
  },

  qrWrap: {
    marginTop: 8,
    borderWidth: 1.5,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    padding: 12,
    backgroundColor: "#f8fafc",
    alignItems: "center",
  },

  qrImage: {
    width: "100%",
    height: 180,
  },

  modalButtons: {
    flexDirection: "row",
    marginTop: 24,
    gap: 12,
  },

  cancelBtn: {
    backgroundColor: "#f1f5f9",
    padding: 14,
    borderRadius: 10,
    flex: 1,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },

  cancelBtnText: {
    color: "#475569",
    fontWeight: "600",
    fontSize: 14,
  },

  confirmBtn: {
    backgroundColor: "#059669",
    padding: 14,
    borderRadius: 10,
    flex: 1,
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
  },

  confirmBtnText: {
    color: "#fff",
    fontWeight: "600",
    fontSize: 14,
  },

  /* ── Reject Modal ── */

  rejectBox: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 28,
    marginHorizontal: 24,
    alignItems: "center",
  },

  rejectIconWrap: {
    marginBottom: 14,
  },

  rejectTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#0f172a",
    marginBottom: 8,
  },

  rejectSubText: {
    color: "#64748b",
    fontSize: 13,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 8,
  },

  rejectConfirmBtn: {
    backgroundColor: "#dc2626",
    padding: 14,
    borderRadius: 10,
    flex: 1,
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
  },

  rejectConfirmText: {
    color: "#fff",
    fontWeight: "600",
    fontSize: 14,
  },
});