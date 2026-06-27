import React, { useState, useCallback, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import AppLayout from "../../layout/AppLayout";
import AsyncStorage from "@react-native-async-storage/async-storage";
import API from "../../services/api";
import { getHostelId } from "../../helper/hostelHelper";
import { safeParse } from "../../helper/safeParse";
import { getHostelLogoBase64, getLogoHtml } from "../../helper/logoHelper";

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

/** Deterministic category icon & color */
const CATEGORY_META = {
  electricity:  { icon: "flash-outline",         color: "#F59E0B" },
  water:        { icon: "water-outline",          color: "#0c2461" },
  maintenance:  { icon: "construct-outline",      color: "#0c2461" },
  food:         { icon: "fast-food-outline",      color: "#10B981" },
  cleaning:     { icon: "sparkles-outline",       color: "#EC4899" },
  internet:     { icon: "wifi-outline",           color: "#14B8A6" },
  salary:       { icon: "people-outline",         color: "#F97316" },
  rent:         { icon: "home-outline",           color: "#EF4444" },
  other:        { icon: "receipt-outline",        color: "#6B7280" },
};

const getCategoryMeta = (category = "") => {
  const key = category.toLowerCase().trim();
  return CATEGORY_META[key] ?? CATEGORY_META.other;
};

/** Format a date string nicely */
const formatDate = (dateStr = "") => {
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  } catch {
    return dateStr;
  }
};

export default function ExpensesScreen({ navigation }) {
  const [activeTab, setActiveTab] = useState("Expenses");
  const [expenses, setExpenses] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [hostelName, setHostelName] = useState("");
  const [logoHtml, setLogoHtml] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    navigation.navigate(tab);
  };

  useEffect(() => {
    const loadHostel = async () => {
      const storedName = await AsyncStorage.getItem("hostels");
      const hostelId = await getHostelId();
      if (storedName) {
        const hostels = safeParse(storedName, []);
        setHostelName(hostels[0].name);
      }
      const logoBase64 = await getHostelLogoBase64(hostelId);
      setLogoHtml(getLogoHtml(logoBase64, 44));
    };
    loadHostel();
  }, []);

  /* ---------------- LOAD EXPENSES ---------------- */
  const onRefresh = async () => {
    setRefreshing(true);
    await loadExpenses();
    setRefreshing(false);
  };

  const loadExpenses = async () => {
    try {
      setLoading(true);
      const hostelId = await getHostelId();
      if (!hostelId) {
        setExpenses([]);
        setLoading(false);
        return;
      }

      const res = await API.get(`/expenses?hostelId=${hostelId}&month=${selectedMonth}`);
      console.log("Expenses response:", JSON.stringify(res)?.slice(0, 500));
      
      let expensesData = [];
      
      if (res?.data?.success && Array.isArray(res.data.data)) {
        expensesData = res.data.data;
      } else if (res?.data && Array.isArray(res.data)) {
        expensesData = res.data;
      } else if (Array.isArray(res)) {
        expensesData = res;
      }
      
      setExpenses(expensesData || []);
    } catch (e) {
      console.log("Error loading expenses:", e);
      setExpenses([]);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadExpenses();
    }, [selectedMonth])
  );

  /* ---------------- CALCULATIONS ---------------- */
  const filteredExpenses = expenses.filter(
    (e) =>
      (e.title || e.expenseTitle || "").toLowerCase().includes(search.toLowerCase()) ||
      (e.category || "").toLowerCase().includes(search.toLowerCase())
  );

  const totalAmount = filteredExpenses.reduce((sum, e) => sum + (e.amount || e.amountSpent || 0), 0);

  // Top category by spend
  const categoryTotals = filteredExpenses.reduce((acc, e) => {
    const cat = e.category || "Other";
    acc[cat] = (acc[cat] || 0) + (e.amount || e.amountSpent || 0);
    return acc;
  }, {});
  const topCategory = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1])[0];

  if (loading) {
    return (
      <AppLayout
        title="Expenses"
        activeTab={activeTab}
        onTabChange={handleTabChange}
        navigation={navigation}
      >
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          <ActivityIndicator size="large" color="#0c2461" />
        </View>
      </AppLayout>
    );
  }

  /* ---------------- EXPORT ---------------- */
  const exportExpenses = async () => {
    const rows = filteredExpenses
      .map(
        (e) => `
        <tr>
          <td>${e.title}</td>
          <td>${e.category || "-"}</td>
          <td>${e.expense_date}</td>
          <td>₹${e.amount}</td>
        </tr>`
      )
      .join("");

    const html = `
      <html><body style="font-family: Arial; padding: 30px;">
        <div style="text-align:center; margin-bottom:16px;">
          ${logoHtml}
        </div>
        <h2 style="text-align:center; color:#EF4444;">${hostelName || "Your Hostel"}</h2>
        <h3 style="text-align:center;">Monthly Expense Report</h3>
        <hr/>
        <table width="100%" border="1" cellspacing="0" cellpadding="8">
          <tr><th>Title</th><th>Category</th><th>Date</th><th>Amount</th></tr>
          ${rows}
        </table>
        <h3 style="margin-top:20px;">Total: ₹${totalAmount}</h3>
        <p style="text-align:center; font-size:12px; margin-top:40px;">
          Generated by ${hostelName || "Your Hostel"} Management System
        </p>
      </body></html>`;

    const { uri } = await Print.printToFileAsync({ html });
    await Sharing.shareAsync(uri);
  };

  return (
    <AppLayout
      title="Expenses"
      activeTab={activeTab}
      onTabChange={handleTabChange}
      navigation={navigation}
    >
      <ScrollView showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#0c2461"]} />}>

        {/* ── Summary Cards ── */}
        <View style={styles.summaryRow}>
          {/* Total Expenses */}
          <View style={[styles.summaryCard, styles.summaryCardRed]}>
            <View style={styles.summaryTopRow}>
              <Text style={[styles.summaryLabel, { color: "#EF4444" }]}>TOTAL EXPENSES</Text>
              <View style={[styles.summaryIconBg, { backgroundColor: "#FEF2F2" }]}>
                <Ionicons name="trending-down-outline" size={14} color="#EF4444" />
              </View>
            </View>
            <Text style={[styles.summaryAmount, { color: "#EF4444" }]}>
              ₹{totalAmount.toLocaleString()}
            </Text>
            <Text style={[styles.summaryCount, { color: "#EF4444" }]}>
              {filteredExpenses.length} expenses this month
            </Text>
          </View>

          {/* Top Category */}
          <View style={[styles.summaryCard, styles.summaryCardAmber]}>
            <View style={styles.summaryTopRow}>
              <Text style={[styles.summaryLabel, { color: "#D97706" }]}>TOP CATEGORY</Text>
              <View style={[styles.summaryIconBg, { backgroundColor: "#FFFBEB" }]}>
                <Ionicons name="stats-chart-outline" size={14} color="#D97706" />
              </View>
            </View>
            <Text style={[styles.summaryAmount, { color: "#111827", fontSize: 16 }]} numberOfLines={1}>
              {topCategory ? topCategory[0] : "—"}
            </Text>
            <Text style={[styles.summaryCount, { color: "#D97706" }]}>
              {topCategory ? `₹${topCategory[1].toLocaleString()}` : "No data"}
            </Text>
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

        {/* ── Search ── */}
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={18} color="#9CA3AF" />
          <TextInput
            placeholder="Search expenses..."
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
            onPress={() => navigation.navigate("AddExpenses")}
          >
            <Ionicons name="add-circle-outline" size={18} color="#fff" />
            <Text style={styles.addText}>Add Expense</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.exportBtn} onPress={exportExpenses}>
            <Ionicons name="download-outline" size={18} color="#fff" />
            <Text style={styles.exportText}>Export</Text>
          </TouchableOpacity>
        </View>

        {/* ── Section Header ── */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>RECENT</Text>
          <Text style={styles.sectionCount}>{filteredExpenses.length} expenses</Text>
        </View>

        {/* ── Expense Cards ── */}
        {filteredExpenses.map((e) => {
          const meta = getCategoryMeta(e.category);
          return (
            <View key={e._id || e.id} style={styles.card}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                {/* Icon + Info */}
                <View style={styles.cardLeft}>
                  <View style={[styles.iconCircle, { backgroundColor: meta.color + "20" }]}>
                    <Ionicons name={meta.icon} size={20} color={meta.color} />
                  </View>
                  <View style={styles.expenseInfo}>
                    <Text style={styles.expenseTitle}>{e.title || e.expenseTitle}</Text>
                    <Text style={styles.expenseDate}>{formatDate(e.expenseDate || e.expense_date)}</Text>
                  </View>
                </View>

                {/* Amount + Category badge */}
                <View style={styles.cardRight}>
                  <Text style={styles.expenseAmount}>-₹{((e.amount || e.amountSpent) || 0).toLocaleString()}</Text>
                  <View style={[styles.badge, { backgroundColor: meta.color + "18", borderColor: meta.color + "40" }]}>
                    <Text style={[styles.badgeText, { color: meta.color }]}>
                      {e.category || "Other"}
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          );
        })}

        {filteredExpenses.length === 0 && (
          <View style={styles.emptyState}>
            <Ionicons name="receipt-outline" size={40} color="#D1D5DB" />
            <Text style={styles.emptyText}>No expenses found</Text>
          </View>
        )}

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
  summaryCardRed: {
    backgroundColor: "#FFF5F5",
    borderColor: "#FECACA",
  },
  summaryCardAmber: {
    backgroundColor: "#FFFBEB",
    borderColor: "#FDE68A",
  },
  summaryTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  summaryLabel: {
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 0.8,
  },
  summaryIconBg: {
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
    fontSize: 11,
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
    backgroundColor: "#EF4444",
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
    backgroundColor: "#EF4444",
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
  sectionCount: {
    fontSize: 12,
    color: "#9CA3AF",
    fontWeight: "500",
  },

  /* ── Expense Card ── */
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
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  expenseInfo: {
    flex: 1,
  },
  expenseTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#111827",
  },
  expenseDate: {
    fontSize: 12,
    color: "#9CA3AF",
    marginTop: 2,
  },
  expenseAmount: {
    fontSize: 16,
    fontWeight: "800",
    color: "#EF4444",
    marginBottom: 4,
  },
  badge: {
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.3,
  },

  /* ── Empty State ── */
  emptyState: {
    alignItems: "center",
    paddingVertical: 40,
    gap: 8,
  },
  emptyText: {
    fontSize: 14,
    color: "#9CA3AF",
    fontWeight: "500",
  },
});