import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import AppLayout from "../../layout/AppLayout";
import AsyncStorage from "@react-native-async-storage/async-storage";
import API from "../../services/api";
import { getPgId } from "../../helper/pgHelper";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const YEARS = [2023, 2024, 2025, 2026];

/** Returns initials (up to 2 chars) from a name */
const getInitials = (name = "") =>
  name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");

/** Deterministic color from name for avatar background */
const AVATAR_COLORS = [
  "#1a1a4e", "#10B981", "#F59E0B", "#8B5CF6",
  "#EF4444", "#EC4899", "#14B8A6", "#F97316",
];
const avatarColor = (name = "") => {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash += name.charCodeAt(i);
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
};

export default function PaymentsScreen({ navigation }) {
  const [activeTab, setActiveTab] = useState("Payments");
  const [search, setSearch] = useState("");
  const [pgName, setPgName] = useState("");
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [tenantsData, setTenantsData] = useState([]);
  const [loading, setLoading] = useState(true);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    navigation.navigate(tab);
  };

  /* ================= LOAD DATA WITH CARRY FORWARD ================= */
  const loadData = async () => {
    try {
      setLoading(true);
      const pgId = await getPgId();
      if (!pgId) {
        setLoading(false);
        return;
      }

      const res = await API.get(`/payments?pgId=${pgId}&month=${selectedMonth}&year=${selectedYear}`);
      console.log("Payments response:", JSON.stringify(res)?.slice(0, 500));
      
      let paymentsData = [];
      
      // Handle response format: { success: true, data: [...], pagination: {...} }
      if (res && res.data && Array.isArray(res.data.data)) {
        paymentsData = res.data.data;
      } else if (res && res.data && Array.isArray(res.data)) {
        paymentsData = res.data;
      } else if (res && res.data && res.data.success && Array.isArray(res.data.data)) {
        paymentsData = res.data.data;
      }
      setTenantsData(paymentsData);
    } catch (e) {
      console.log("Error loading payments:", e);
      setTenantsData([]);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
      loadPGName();
    }, [selectedMonth, selectedYear])
  );

  const loadPGName = async () => {
    const storedName = await AsyncStorage.getItem("pgs");
    if (!storedName) return null;
    const pgs = JSON.parse(storedName);
    setPgName(pgs[0].name);
  };

  /* ================= SUMMARY ================= */
  const totalCollected = tenantsData.reduce((sum, t) => sum + t.totalPaid, 0);
  const totalPending = tenantsData.reduce((sum, t) => sum + (t.balance > 0 ? t.balance : 0), 0);
  const paidCount = tenantsData.filter((t) => t.balance <= 0).length;
  const dueCount = tenantsData.filter((t) => t.balance > 0).length;

  /* ================= EXPORT ================= */
  const exportReport = async () => {
    const rows = tenantsData
      .map(
        (t) => `
        <tr>
          <td>${t.name}</td>
          <td>${t.room_number}</td>
          <td>₹${t.totalExpected}</td>
          <td>₹${t.totalPaid}</td>
          <td style="color:${t.balance > 0 ? "red" : "green"}">₹${t.balance}</td>
        </tr>`
      )
      .join("");

    const html = `
      <html><body style="font-family: Arial; padding: 30px;">
        <h2 style="text-align:center; color:#EF4444;">${pgName || "Your PG"}</h2>
        <h3 style="text-align:center">Carry Forward Payment Report</h3>
        <table border="1" width="100%" cellspacing="0" cellpadding="8">
          <tr><th>Tenant</th><th>Room</th><th>Total Expected</th><th>Total Paid</th><th>Balance</th></tr>
          ${rows}
        </table>
        <h3>Total Collected: ₹${totalCollected}</h3>
        <h3>Total Pending: ₹${totalPending}</h3>
      </body></html>`;

    const { uri } = await Print.printToFileAsync({ html });
    await Sharing.shareAsync(uri);
  };

  const shareReceipt = async (tenant) => {
    const today = new Date().toLocaleDateString();
    const html = `
      <html><body style="font-family: Arial; padding: 30px;">
        <h2 style="text-align:center; color:#1a1a4e;">${pgName}</h2>
        <h3 style="text-align:center;">Payment Receipt</h3>
        <hr/>
        <p><strong>Tenant Name:</strong> ${tenant.name}</p>
        <p><strong>Room Number:</strong> ${tenant.room_number}</p>
        <p><strong>Date:</strong> ${today}</p>
        <table border="1" width="100%" cellspacing="0" cellpadding="10" style="margin-top:20px;">
          <tr style="background:#F3F4F6;"><th>Description</th><th>Amount</th></tr>
          <tr><td>Total Expected Rent</td><td>₹${tenant.totalExpected}</td></tr>
          <tr><td>Total Paid</td><td>₹${tenant.totalPaid}</td></tr>
          <tr><td>Balance</td><td style="color:${tenant.balance > 0 ? "red" : "green"};">₹${tenant.balance}</td></tr>
        </table>
        <p style="margin-top:30px;">Thank you for your payment.</p>
        <p style="margin-top:40px;"><strong>${pgName}</strong></p>
      </body></html>`;

    const { uri } = await Print.printToFileAsync({ html });
    await Sharing.shareAsync(uri);
  };

  const filteredTenants = tenantsData.filter((t) =>
    (t.name || t.tenantName || "").toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <AppLayout
        title="Payments"
        activeTab={activeTab}
        onTabChange={handleTabChange}
        navigation={navigation}
      >
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          <ActivityIndicator size="large" color="#1a1a4e" />
        </View>
      </AppLayout>
    );
  }

  return (
    <AppLayout
      title="Payments"
      activeTab={activeTab}
      onTabChange={handleTabChange}
      navigation={navigation}
    >
      <ScrollView showsVerticalScrollIndicator={false}>

        {/* ── Summary Cards ── */}
        <View style={styles.summaryRow}>
          {/* Total Paid */}
          <View style={[styles.summaryCard, styles.summaryCardGreen]}>
            <View style={styles.summaryTopRow}>
              <Text style={styles.summaryLabel}>TOTAL PAID</Text>
              <View style={styles.summaryIconBg}>
                <Ionicons name="checkmark" size={14} color="#10B981" />
              </View>
            </View>
            <Text style={styles.summaryAmount}>₹{totalCollected.toLocaleString()}</Text>
            <Text style={styles.summaryCount}>{paidCount} tenants</Text>
          </View>

          {/* Pending */}
          <View style={[styles.summaryCard, styles.summaryCardRed]}>
            <View style={styles.summaryTopRow}>
              <Text style={[styles.summaryLabel, { color: "#EF4444" }]}>PENDING</Text>
              <View style={[styles.summaryIconBg, { backgroundColor: "#FEF2F2" }]}>
                <Ionicons name="time-outline" size={14} color="#EF4444" />
              </View>
            </View>
            <Text style={[styles.summaryAmount, { color: "#EF4444" }]}>
              ₹{totalPending.toLocaleString()}
            </Text>
            <Text style={[styles.summaryCount, { color: "#EF4444" }]}>{dueCount} tenants</Text>
          </View>
        </View>

        {/* ── Month Selector ── */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
          {MONTHS.map((m, i) => (
            <TouchableOpacity
              key={i}
              onPress={() => setSelectedMonth(i + 1)}
              style={[styles.chip, selectedMonth === i + 1 && styles.chipActive]}
            >
              <Text style={[styles.chipText, selectedMonth === i + 1 && styles.chipTextActive]}>
                {m}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* ── Year Selector ── */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
          {YEARS.map((y) => (
            <TouchableOpacity
              key={y}
              onPress={() => setSelectedYear(y)}
              style={[styles.chip, selectedYear === y && styles.chipActive]}
            >
              <Text style={[styles.chipText, selectedYear === y && styles.chipTextActive]}>
                {y}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* ── Search ── */}
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={18} color="#9CA3AF" />
          <TextInput
            placeholder="Search tenant..."
            placeholderTextColor="#9CA3AF"
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
          />
        </View>

        {/* ── Action Buttons ── */}
        <View style={styles.buttonRow}>
          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => navigation.navigate("AddPayment")}
          >
            <Ionicons name="add-circle-outline" size={18} color="#fff" />
            <Text style={styles.addText}>Add Payment</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.exportBtn} onPress={exportReport}>
            <Ionicons name="download-outline" size={18} color="#fff" />
            <Text style={styles.exportText}>Export</Text>
          </TouchableOpacity>
        </View>

        {/* ── Recent Header ── */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>RECENT</Text>
          <TouchableOpacity>
            <Text style={styles.viewAll}>View all →</Text>
          </TouchableOpacity>
        </View>

        {/* ── Tenant Cards ── */}
        {filteredTenants.map((t) => {
          const isPaid = t.balance <= 0;
          return (
            <View key={t._id || t.id} style={styles.card}>
              {/* Top row: Avatar+Info on left, Amount+Badge on right */}
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <View style={styles.cardLeft}>
                  <View style={[styles.avatar, { backgroundColor: avatarColor(t.name || t.tenantName) }]}>
                    <Text style={styles.avatarText}>{getInitials(t.name || t.tenantName)}</Text>
                  </View>
                  <View style={styles.tenantInfo}>
                    <Text style={styles.tenantName}>{t.name || t.tenantName}</Text>
                    <Text style={styles.tenantRoom}>Room {t.roomNumber || t.room_number || "—"}</Text>
                  </View>
                </View>

                <View style={styles.cardRight}>
                  <Text style={[styles.cardAmount, { color: isPaid ? "#10B981" : "#EF4444" }]}>
                    ₹{(isPaid ? t.totalPaid : t.balance).toLocaleString()}
                  </Text>
                  <View style={[styles.badge, isPaid ? styles.badgePaid : styles.badgeDue]}>
                    <Text style={[styles.badgeText, isPaid ? styles.badgeTextPaid : styles.badgeTextDue]}>
                      {isPaid ? "PAID" : "DUE"}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Share Receipt */}
              <TouchableOpacity style={styles.receiptBtn} onPress={() => shareReceipt(t)}>
                <Ionicons name="share-outline" size={15} color="#1a1a4e" />
                <Text style={styles.receiptText}>Share Receipt</Text>
              </TouchableOpacity>
            </View>
          );
        })}

        <View style={{ height: 24 }} />
      </ScrollView>
    </AppLayout>
  );
}

const styles = StyleSheet.create({
  /* ── Summary ── */
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 18,
    gap: 12,
  },
  summaryCard: {
    flex: 1,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1.5,
  },
  summaryCardGreen: {
    backgroundColor: "#F0FDF4",
    borderColor: "#BBF7D0",
  },
  summaryCardRed: {
    backgroundColor: "#FFF5F5",
    borderColor: "#FECACA",
  },
  summaryTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  summaryLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: "#10B981",
    letterSpacing: 0.8,
  },
  summaryIconBg: {
    backgroundColor: "#DCFCE7",
    borderRadius: 20,
    width: 26,
    height: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  summaryAmount: {
    fontSize: 22,
    fontWeight: "800",
    color: "#111827",
    marginBottom: 2,
  },
  summaryCount: {
    fontSize: 12,
    color: "#10B981",
    fontWeight: "500",
  },

  /* ── Chips ── */
  chipRow: {
    marginBottom: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginRight: 6,
    borderRadius: 20,
    backgroundColor: "#F3F4F6",
  },
  chipActive: {
    backgroundColor: "#1a1a4e",
  },
  chipText: {
    fontSize: 13,
    color: "#374151",
    fontWeight: "500",
  },
  chipTextActive: {
    color: "#fff",
    fontWeight: "700",
  },

  /* ── Search ── */
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F9FAFB",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 14,
    marginTop: 10,
    marginBottom: 14,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 14,
    color: "#111827",
  },

  /* ── Buttons ── */
  buttonRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 18,
  },
  addBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "#1a1a4e",
    paddingVertical: 13,
    borderRadius: 14,
  },
  addText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 14,
  },
  exportBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "#10B981",
    paddingVertical: 13,
    borderRadius: 14,
  },
  exportText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 14,
  },

  /* ── Section Header ── */
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "800",
    color: "#111827",
    letterSpacing: 1,
  },
  viewAll: {
    fontSize: 13,
    color: "#1a1a4e",
    fontWeight: "600",
  },

  /* ── Tenant Card ── */
  card: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#F3F4F6",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  cardLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  cardRight: {
    alignItems: "flex-end",
  },
  /* Full-width top row wrapping left+right */
  /* We use a row wrapper to put left & right side by side */

  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  avatarText: {
    color: "#fff",
    fontWeight: "800",
    fontSize: 14,
  },
  tenantInfo: {
    flex: 1,
  },
  tenantName: {
    fontSize: 15,
    fontWeight: "700",
    color: "#111827",
  },
  tenantRoom: {
    fontSize: 12,
    color: "#9CA3AF",
    marginTop: 2,
  },
  cardAmount: {
    fontSize: 16,
    fontWeight: "800",
    marginBottom: 4,
  },
  badge: {
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderWidth: 1,
  },
  badgePaid: {
    backgroundColor: "#F0FDF4",
    borderColor: "#BBF7D0",
  },
  badgeDue: {
    backgroundColor: "#FFF5F5",
    borderColor: "#FECACA",
  },
  badgeText: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  badgeTextPaid: {
    color: "#10B981",
  },
  badgeTextDue: {
    color: "#EF4444",
  },

  /* ── Receipt Button ── */
  receiptBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: 12,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#BFDBFE",
    backgroundColor: "#EFF6FF",
  },
  receiptText: {
    color: "#1a1a4e",
    fontWeight: "700",
    fontSize: 13,
  },
});