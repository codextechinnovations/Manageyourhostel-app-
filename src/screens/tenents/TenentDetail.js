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

export default function TenantDetailsScreen({ route, navigation }) {
  const { id } = route.params;

  const [activeTab, setActiveTab] = useState("Tenants");
  const [tenant, setTenant] = useState(null);
  const [room, setRoom] = useState(null);
  const [latestPayment, setLatestPayment] = useState(null);
  const [showImage, setShowImage] = useState(false);
  const [loading, setLoading] = useState(true);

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
      
      console.log("Response Data :",responseData);
      
      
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
    if (status === "ACTIVE") label = "Mark as Active";
    if (status === "NOTICE_PERIOD") label = "Mark as Notice Period";
    if (status === "VACATED") label = "Vacate Tenant";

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
  
  const noticeTenant = () => {
    updateStatus("notice");
  };

  const paymentStatus = latestPayment ? "Paid" : "Pending";
  const rawStatus = tenant.status || tenant.tenantStatus || "active";
  const tenantStatus = (rawStatus === "notice_period") ? "notice" : 
                       (rawStatus === "moved_out") ? "left" : rawStatus;

  return (
    <AppLayout
      title="Tenant Details"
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
              <View style={styles.activeBadge}>
                <Text style={styles.badgeText}>
                  {tenantStatus}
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
              <Text style={styles.labelLight}>Deposit</Text>
              <Text style={styles.amount}>
                ₹{tenant.deposit || 0}
              </Text>
            </View>
          </View>
        </LinearGradient>

        {/* Personal Info */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            Personal Information
          </Text>

          {infoItem("call-outline", "Phone", tenant.phone)}
          {infoItem("mail-outline", "Email", tenant.email)}

          {/* ID Proof Preview */}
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
            <Text style={{ color: "red" }}>
              No payments found
            </Text>
          )}
        </View>

        {/* Add Payment */}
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

        {/* Status Buttons */}

        {tenantStatus === "active" && (
          <>
            <TouchableOpacity
              style={styles.noticeButton}
              onPress={() => updateStatus("notice")}
            >
              <Text style={styles.noticeCaller}>
                Mark As Notice Period
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.dangerBtn}
              onPress={() => updateStatus("left")}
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
              onPress={() => updateStatus("left")}
            >
              <Ionicons name="person-remove-outline" size={18} color="red" />
              <Text style={styles.dangerText}>
                Vacate Tenant
              </Text>
            </TouchableOpacity>
          </>
        )}

        {/* {tenant.status === "left" && (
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
              onPress={() => updateStatus("notice")}
            >
              <Text style={styles.noticeCaller}>
                Mark As Notice Period
              </Text>
            </TouchableOpacity>
          </>
        )} */}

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
    </AppLayout>
  );
}

/* Helper */
const infoItem = (icon, label, value) => (
  <View style={styles.infoRow} key={label}>
    <Ionicons name={icon} size={18} color="#1a1a4e" />
    <View style={{ marginLeft: 12 }}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  </View>
);

const styles = StyleSheet.create({
  topCard: { borderRadius: 18, padding: 20, marginBottom: 20 },
  topRow: { flexDirection: "row", alignItems: "center" },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
  },
  avatarText: { color: "#fff", fontSize: 18, fontWeight: "700" },
  name: { color: "#fff", fontWeight: "700", fontSize: 16 },
  room: { color: "#E0E7FF", fontSize: 12 },
  activeBadge: {
    backgroundColor: "#22C55E",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 4,
  },
  paidBadge: {
    backgroundColor: "#3B82F6",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: { color: "#fff", fontSize: 10 },
  divider: {
    height: 1,
    backgroundColor: "rgba(255,255,255,0.3)",
    marginVertical: 16,
  },
  amountRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  labelLight: { color: "#E0E7FF", fontSize: 12 },
  amount: { color: "#fff", fontWeight: "700", fontSize: 16 },
  card: {
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 16,
    marginBottom: 18,
  },
  sectionTitle: { fontWeight: "600", marginBottom: 12 },
  infoRow: { flexDirection: "row", alignItems: "center", marginBottom: 14 },
  label: { fontSize: 11, color: "#6B7280" },
  value: { fontWeight: "600" },
  paymentBox: {
    backgroundColor: "#D1FAE5",
    padding: 16,
    borderRadius: 14,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  paymentAmount: { fontWeight: "700" },
  paymentDate: { fontSize: 12 },
  successBadge: {
    backgroundColor: "#86EFAC",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  successText: { fontSize: 11 },
  primaryBtn: {
    backgroundColor: "#1a1a4e",
    padding: 16,
    borderRadius: 16,
    alignItems: "center",
    marginBottom: 12,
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
    color: "black", fontWeight: "600"
  },
  primaryText: { color: "#fff", fontWeight: "600" },
  dangerBtn: {
    backgroundColor: "#FEE2E2",
    padding: 16,
    borderRadius: 16,
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    marginBottom: 40,
  },
  dangerText: { color: "red", fontWeight: "600" },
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
});