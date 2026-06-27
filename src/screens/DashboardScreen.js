import { showAlert } from "../services/alertService";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Image,
  RefreshControl,
} from "react-native";
import { useState, useCallback, useEffect } from "react";
import { useFocusEffect } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import AsyncStorage from "@react-native-async-storage/async-storage";
import AppLayout from "../layout/AppLayout";
import * as Sharing from "expo-sharing";
import * as FileSystem from "expo-file-system/legacy";
import { registerForPushNotificationsAsync } from "../utils/notifications";
import API from "../services/api";
import { getHostelId, isValidHostelId } from "../helper/hostelHelper";
import { useLanguage } from "../i18n/LanguageContext";
import { safeParse } from "../helper/safeParse";

const F = {
  regular: { fontFamily: "Poppins_400Regular" },
  medium: { fontFamily: "Poppins_500Medium" },
  semibold: { fontFamily: "Poppins_600SemiBold" },
  bold: { fontFamily: "Poppins_700Bold" },
  extrabold: { fontFamily: "Poppins_800ExtraBold" },
};

const HERO_GRADIENT = ["#0c2461", "#075064", "#0c7e9b"];

export default function DashboardScreen({ navigation }) {
  const { t } = useLanguage();
  const [activeTenants, setActiveTenants] = useState(0);
  const [vacantBeds, setVacantBeds] = useState(0);
  const [occupiedBeds, setOccupiedBeds] = useState(0);
  const [totalExpenses, setTotalExpenses] = useState(0);
  const [totalPayments, setTotalPayments] = useState(0);
  const [expectedRent, setExpectedRent] = useState(0);
  const [showQR, setShowQR] = useState(false);
  const [profit, setProfit] = useState(0);
  const [occupancy, setOccupancy] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedHostel, setSelectedHostel] = useState(null);
  const [activeTab, setActiveTab] = useState("Dashboard");
  const [collectedPct, setCollectedPct] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    navigation.navigate(tab);
  };

  useEffect(() => {
    registerForPushNotificationsAsync();
  }, []);
  useFocusEffect(
    useCallback(() => {
      loadHostel();
      loadDashboardData();
    }, [drawerOpen]),
  );

  const loadHostel = async () => {
    try {
      const storedHostels = await AsyncStorage.getItem("hostels");
      const selectedId = await AsyncStorage.getItem("hostel_id");
      if (!storedHostels) return;
      const parsed = safeParse(storedHostels, []);
      const sel = parsed.find((p) => p._id === selectedId) || parsed[0];
      setSelectedHostel(sel || parsed[0]);
    } catch (e) {
      try {
        await AsyncStorage.removeItem("hostels");
      } catch (err) {}
      console.log("loadHostel error:", e);
    }
  };

  const sendBulkReminders = async () => {
    showAlert(
      "Send Payment Reminders",
      "Send payment reminder to all tenants with pending payments?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Send",
          onPress: async () => {
            try {
              const hostelId = await getHostelId();
              if (!isValidHostelId(hostelId)) {
                showAlert("Error", "No hostel selected");
                return;
              }
              const res = await API.post("/payment/reminder-bulk", { hostelId });
              showAlert("Success", res.data?.message || "Reminders sent");
            } catch (e) {
              showAlert(
                "Error",
                e.response?.data?.message || "Failed to send reminders",
              );
            }
          },
        },
      ],
    );
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadDashboardData();
    await loadHostel();
    setRefreshing(false);
  };

  const loadDashboardData = async () => {
    try {
      const hostelId = await getHostelId();
      if (!isValidHostelId(hostelId)) return;

      const month = String(new Date().getMonth() + 1);
      const year = String(new Date().getFullYear());

      const res = await API.get(
        `/dashboard?hostelId=${hostelId}&month=${month}&year=${year}`,
      );
      let data = {};

      if (res && res.data) {
        if (res.data.data && typeof res.data.data === "object") {
          data = res.data.data;
        } else if (typeof res.data === "object" && !Array.isArray(res.data)) {
          data = res.data;
        }
      } else if (res && typeof res === "object" && !Array.isArray(res)) {
        data = res;
      }

      setActiveTenants(data.activeTenants || data.activeTenantsCount || 0);
      setOccupiedBeds(data.occupiedBeds || 0);
      setVacantBeds((data.totalBeds || 0) - (data.occupiedBeds || 0));
      setTotalExpenses(data.totalExpenses || 0);
      setTotalPayments(data.totalPayments || 0);
      setExpectedRent(data.expectedRent || data.expectedRent || 0);
      setProfit(data.profit || 0);
      setOccupancy(data.occupancyRate || data.occupancy || 0);
      setCollectedPct(data.collectedPercentage || data.collectedPct || 0);
    } catch (e) {
      console.log("Dashboard load error:", e);
      setActiveTenants(0);
      setOccupiedBeds(0);
      setVacantBeds(0);
      setTotalExpenses(0);
      setTotalPayments(0);
      setExpectedRent(0);
      setProfit(0);
      setOccupancy(0);
      setCollectedPct(0);
    }
  };

  const pending = expectedRent - totalPayments;
  const currentMonth = new Date().toLocaleString("en-IN", {
    month: "long",
    year: "numeric",
  });

  const fmt = (n) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0, // remove decimals (optional)
    }).format(n);
  };

  return (
    <AppLayout
      title="Dashboard"
      activeTab={activeTab}
      onTabChange={handleTabChange}
      navigation={navigation}
      drawerMovement={setDrawerOpen}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 36 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#0c2461"]}
          />
        }
      >
        {/* ══════════ HERO CARD ══════════ */}
        {selectedHostel && (
          <LinearGradient
            colors={HERO_GRADIENT}
            style={styles.heroCard}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <View style={styles.decCircle1} />
            <View style={styles.decCircle2} />

            {/* Hostel header row */}
            <View style={styles.heroTopRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.hostelName, F.bold]}>{selectedHostel.name}</Text>
                {selectedHostel.address ? (
                  <View style={styles.hostelAddrRow}>
                    <Ionicons
                      name="location-outline"
                      size={20}
                      color="rgba(255,255,255,0.5)"
                    />
                    <Text style={[styles.hostelAddr, F.regular]}>
                      {selectedHostel.address}
                    </Text>
                  </View>
                ) : null}
                <View style={styles.monthPill}>
                  <Text style={[styles.monthPillText, F.medium]}>
                    {currentMonth}
                  </Text>
                </View>
              </View>

              {selectedHostel.qrCode && (
                <TouchableOpacity
                  onPress={() => setShowQR(true)}
                  style={styles.qrWrapper}
                >
                  <View style={styles.qrBg}>
                    <Image
                      source={{ uri: selectedHostel.qrCode }}
                      style={styles.qrThumb}
                    />
                  </View>
                  <Text style={[styles.qrHint, F.medium]}>Tap to view</Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Stats glass bar */}
            <View style={styles.statsGlass}>
              <HeroStat
                icon="wallet-outline"
                label="Revenue"
                value={fmt(totalPayments)}
                color="#6EE7B7"
              />
              <View style={styles.statDivider} />
              <HeroStat
                icon="receipt-outline"
                label="Expenses"
                value={fmt(totalExpenses)}
                color="#FDBA74"
              />
              <View style={styles.statDivider} />
              <HeroStat
                icon="trending-up-outline"
                label="Profit"
                value={fmt(profit)}
                color={profit >= 0 ? "#93C5FD" : "#FCA5A5"}
              />
            </View>
          </LinearGradient>
        )}

        {/* QR Modal */}
        <Modal visible={showQR} transparent animationType="fade">
          <View style={styles.modalBg}>
            <TouchableOpacity
              style={styles.closeBtn}
              onPress={() => setShowQR(false)}
            >
              <Ionicons name="close" size={26} color="#fff" />
            </TouchableOpacity>
            <Image
              source={{ uri: selectedHostel?.qrCode }}
              style={styles.fullQR}
              resizeMode="contain"
            />
            <TouchableOpacity
              onPress={async () => {
                try {
                  const fileUri = FileSystem.cacheDirectory + "qr.png";
                  const dl = await FileSystem.downloadAsync(
                    selectedHostel.qrCode,
                    fileUri,
                  );
                  await Sharing.shareAsync(dl.uri);
                } catch (e) {
                  console.log("Share error:", e);
                }
              }}
            >
              <LinearGradient
                colors={HERO_GRADIENT}
                style={styles.shareGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                <Ionicons name="share-outline" size={18} color="#fff" />
                <Text style={[styles.shareText, F.semibold]}>Share QR</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </Modal>

        {/* ══════════ OCCUPANCY ══════════ */}
        <SecLabel text={t("occupancy")} />
        <View style={styles.card}>
          <View style={styles.cardHead}>
            <View style={[styles.cardIcon, { backgroundColor: "#EFF6FF" }]}>
              <Ionicons name="bed-outline" size={18} color="#0c2461" />
            </View>
            <Text style={[styles.cardTitle, F.semibold]}>{t("occupancy")}</Text>
            <Pill text={`${occupancy}%`} bg="#EFF6FF" color="#0c2461" />
          </View>

          <View style={styles.progBg}>
            <LinearGradient
              colors={["#0c2461", "#0891b2"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={[styles.progFill, { width: `${occupancy}%` }]}
            />
          </View>

          <View style={styles.progFooter}>
            <Text style={[styles.dimText, F.medium]}>
              {occupiedBeds} {t("occupiedBeds")}
            </Text>
            <Text style={[styles.dimText, F.medium]}>
              {vacantBeds} {t("vacantBeds")}
            </Text>
          </View>
        </View>

        {/* ══════════ RENT COLLECTION ══════════ */}
        <SecLabel text={t("payments")} />
        <View style={styles.card}>
          <View style={styles.cardHead}>
            <View style={[styles.cardIcon, { backgroundColor: "#F0FDF4" }]}>
              <Ionicons name="cash-outline" size={18} color="#10B981" />
            </View>
            <Text style={[styles.cardTitle, F.semibold]}>{t("collected")}</Text>
            <Pill
              text={`${collectedPct}% ${t("collected")}`}
              bg="#F0FDF4"
              color="#15803D"
            />
          </View>

          <RentRow
            label={t("expectedRent")}
            value={expectedRent.toLocaleString()}
            color="#374151"
          />
          <RentRow
            label={t("collected")}
            value={totalPayments.toLocaleString()}
            color="#10B981"
          />
          <RentRow
            label={t("pending")}
            value={pending.toLocaleString()}
            color={pending > 0 ? "#EF4444" : "#10B981"}
            isLast
          />

          <View style={[styles.progBg, { marginTop: 14 }]}>
            <LinearGradient
              colors={["#10B981", "#0891b2"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={[styles.progFill, { width: `${collectedPct}%` }]}
            />
          </View>
        </View>

        {/* ══════════ QUICK ACTIONS ══════════ */}
        <SecLabel text="Quick Actions" />
        <View style={styles.qaGrid}>
          <QACard
            icon="person-add-outline"
            label={t("addTenant")}
            color="#0c2461"
            bg="#EFF6FF"
            onPress={() => navigation.navigate("AddTenent")}
          />
          <QACard
            icon="card-outline"
            label={t("addPayment")}
            color="#10B981"
            bg="#F0FDF4"
            onPress={() => navigation.navigate("AddPayment")}
          />
          <QACard
            icon="receipt-outline"
            label={t("addExpense")}
            color="#EF4444"
            bg="#FFF5F5"
            onPress={() => navigation.navigate("AddExpenses")}
          />
          <QACard
            icon="bar-chart-outline"
            label={t("reports")}
            color="#0c2461"
            bg="#F5F3FF"
            onPress={() => navigation.navigate("Reports")}
          />
          <QACard
            icon="notifications-outline"
            label="Send Reminders"
            color="#F59E0B"
            bg="#FEF3C7"
            onPress={sendBulkReminders}
          />
          <QACard
            icon="bed-outline"
            label="Room Management"
            color="#0c2461"
            bg="#EFF6FF"
            onPress={() => navigation.navigate("RoomManagement")}
          />
        </View>

        {/* ══════════ OVERVIEW ══════════ */}
        <SecLabel text="Overview" />
        <View style={styles.ovRow}>
          <OvCard
            icon="people-outline"
            label={t("activeTenants")}
            value={activeTenants}
            color="#0c2461"
            bg="#EFF6FF"
          />
          <OvCard
            icon="bed-outline"
            label={t("vacantBeds")}
            value={vacantBeds}
            color="#F59E0B"
            bg="#FFFBEB"
          />
        </View>
      </ScrollView>
    </AppLayout>
  );
}

/* ─── Reusable components ─── */

const SecLabel = ({ text }) => (
  <Text style={[styles.secLabel, F.bold]}>{text.toUpperCase()}</Text>
);

const Pill = ({ text, bg, color }) => (
  <View style={[styles.pill, { backgroundColor: bg }]}>
    <Text style={[styles.pillText, F.bold, { color }]}>{text}</Text>
  </View>
);

function HeroStat({ icon, label, value, color }) {
  return (
    <View style={styles.heroStatPill}>
      <Ionicons name={icon} size={13} color={color} />
      <Text style={[styles.heroStatVal, F.bold, { color }]}>{value}</Text>
      <Text style={[styles.heroStatLbl, F.medium]}>{label}</Text>
    </View>
  );
}

function RentRow({ label, value, color, isLast }) {
  return (
    <View
      style={[
        styles.rentRow,
        isLast && { borderBottomWidth: 0, marginBottom: 0 },
      ]}
    >
      <Text style={[styles.rentLbl, F.medium]}>{label}</Text>
      <Text style={[styles.rentVal, F.bold, { color }]}>₹{value}</Text>
    </View>
  );
}

function QACard({ icon, label, color, bg, onPress }) {
  return (
    <TouchableOpacity
      style={styles.qaCard}
      onPress={onPress}
      activeOpacity={0.82}
    >
      <View style={[styles.qaIconBox, { backgroundColor: bg }]}>
        <Ionicons name={icon} size={22} color={color} />
      </View>
      <Text style={[styles.qaLabel, F.semibold]}>{label}</Text>
    </TouchableOpacity>
  );
}

function OvCard({ icon, label, value, color, bg }) {
  return (
    <View style={styles.ovCard}>
      <View style={[styles.ovIconBox, { backgroundColor: bg }]}>
        <Ionicons name={icon} size={22} color={color} />
      </View>
      <Text style={[styles.ovValue, F.extrabold]}>{value}</Text>
      <Text style={[styles.ovLabel, F.medium]}>{label}</Text>
    </View>
  );
}

/* ─── Styles ─── */
const styles = StyleSheet.create({
  /* Hero */
  heroCard: {
    borderRadius: 26,
    padding: 20,
    marginBottom: 20,
    overflow: "hidden",
    shadowColor: "#0c2461",
    shadowOpacity: 0.4,
    shadowOffset: { width: 0, height: 12 },
    shadowRadius: 24,
    elevation: 12,
  },
  decCircle1: {
    position: "absolute",
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: "rgba(255,255,255,0.04)",
    top: -70,
    right: -70,
  },
  decCircle2: {
    position: "absolute",
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: "rgba(255,255,255,0.06)",
    bottom: -36,
    right: 44,
  },
  heroTopRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 18,
    gap: 8,
  },
  hostelName: { color: "#fff", fontSize: 22, letterSpacing: -0.4, marginBottom: 6 },
  hostelAddrRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    marginBottom: 10,
  },
  hostelAddr: { color: "rgba(255,255,255,0.65)", fontSize: 12, lineHeight: 16 },
  monthPill: {
    backgroundColor: "rgba(255,255,255,0.12)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.18)",
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
    alignSelf: "flex-start",
  },
  monthPillText: { color: "rgba(255,255,255,0.9)", fontSize: 11 },
  qrWrapper: { alignItems: "center", marginLeft: 12 },
  qrBg: { backgroundColor: "#fff", padding: 5, borderRadius: 12 },
  qrThumb: { width: 52, height: 52, borderRadius: 8 },
  qrHint: { color: "rgba(255,255,255,0.4)", fontSize: 9, marginTop: 4 },

  /* Stats glass */
  statsGlass: {
    backgroundColor: "rgba(255,255,255,0.09)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.14)",
    borderRadius: 16,
    padding: 14,
    flexDirection: "row",
  },
  heroStatPill: { flex: 1, alignItems: "center", gap: 3 },
  statDivider: {
    width: 1,
    backgroundColor: "rgba(255,255,255,0.14)",
    marginVertical: 6,
  },
  heroStatVal: { fontSize: 15, lineHeight: 20 },
  heroStatLbl: { color: "rgba(255,255,255,0.45)", fontSize: 9 },

  /* Section label */
  secLabel: {
    fontSize: 10,
    letterSpacing: 1.2,
    color: "#9CA3AF",
    marginBottom: 10,
    marginTop: 2,
  },

  /* Generic card */
  card: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 16,
    marginBottom: 20,
    borderWidth: 0.5,
    borderColor: "#F3F4F6",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardHead: { flexDirection: "row", alignItems: "center", marginBottom: 14 },
  cardIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  cardTitle: { fontSize: 14, color: "#111827", flex: 1 },

  /* Pill badge */
  pill: { borderRadius: 20, paddingHorizontal: 10, paddingVertical: 3 },
  pillText: { fontSize: 11 },

  /* Progress */
  progBg: {
    height: 7,
    backgroundColor: "#F3F4F6",
    borderRadius: 10,
    overflow: "hidden",
  },
  progFill: { height: 7, borderRadius: 10 },
  progFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 8,
  },
  dimText: { fontSize: 11, color: "#9CA3AF" },

  /* Rent rows */
  rentRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 9,
    borderBottomWidth: 0.5,
    borderBottomColor: "#F3F4F6",
    marginBottom: 2,
  },
  rentLbl: { fontSize: 13, color: "#6B7280" },
  rentVal: { fontSize: 14 },

  /* Quick actions */
  qaGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginBottom: 20 },
  qaCard: {
    width: "47%",
    backgroundColor: "#fff",
    borderRadius: 18,
    padding: 16,
    alignItems: "center",
    borderWidth: 0.5,
    borderColor: "#F3F4F6",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  qaIconBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  qaLabel: { fontSize: 12, color: "#374151", textAlign: "center" },

  /* Overview */
  ovRow: { flexDirection: "row", gap: 12, marginBottom: 10 },
  ovCard: {
    flex: 1,
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 18,
    alignItems: "center",
    borderWidth: 0.5,
    borderColor: "#F3F4F6",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  ovIconBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  ovValue: { fontSize: 28, color: "#111827", lineHeight: 34 },
  ovLabel: {
    fontSize: 11,
    color: "#9CA3AF",
    marginTop: 2,
    textAlign: "center",
  },

  /* Modal */
  modalBg: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.92)",
    justifyContent: "center",
    alignItems: "center",
  },
  fullQR: {
    width: 260,
    height: 260,
    backgroundColor: "#fff",
    borderRadius: 20,
    marginBottom: 20,
  },
  closeBtn: { position: "absolute", top: 50, right: 20 },
  shareGradient: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 24,
    gap: 8,
  },
  shareText: { color: "#fff", fontSize: 14 },
});
