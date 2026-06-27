import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Modal,
  Linking,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import AppLayout from "../../layout/AppLayout";
import AsyncStorage from "@react-native-async-storage/async-storage";
import API from "../../services/api";
import { getHostelId, isValidHostelId } from "../../helper/hostelHelper";
import { safeParse } from "../../helper/safeParse";

const ADMIN_WHATSAPP_NUMBER = "9741821179";
const ADMIN_WHATSAPP_FULL = `91${ADMIN_WHATSAPP_NUMBER}`;

const F = {
  regular: { fontFamily: "Poppins_400Regular" },
  medium: { fontFamily: "Poppins_500Medium" },
  semibold: { fontFamily: "Poppins_600SemiBold" },
  bold: { fontFamily: "Poppins_700Bold" },
};

const formatDate = (dateStr = "") => {
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
};

const formatTime = (dateStr = "") => {
  try {
    const d = new Date(dateStr);
    return d.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
};

export default function CreditHistoryScreen({ navigation }) {
  const [hostelName, setHostelName] = useState("");
  const [balance, setBalance] = useState(0);
  const [totalCredited, setTotalCredited] = useState(0);
  const [totalUsed, setTotalUsed] = useState(0);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showRechargeModal, setShowRechargeModal] = useState(false);
  const [autoReminder, setAutoReminder] = useState(false);
  const [updatingReminder, setUpdatingReminder] = useState(false);

  const loadData = async () => {
    try {
      const hostelId = await getHostelId();
      if (!isValidHostelId(hostelId)) {
        setTransactions([]);
        return;
      }

      const storedHostels = await AsyncStorage.getItem("hostels");
      if (storedHostels) {
        const hostels = safeParse(storedHostels, []);
        const current = hostels.find((p) => p._id === hostelId) || hostels[0];
        setHostelName(current?.name || "");
      }

      const [walletRes, txRes, reminderRes] = await Promise.all([
        API.get(`/wallet/${hostelId}`, { timeout: 30000 }),
        API.get(`/wallet/transactions/${hostelId}?limit=100`, { timeout: 30000 }),
        API.get(`/wallet/auto-reminder/${hostelId}`, { timeout: 30000 }),
      ]);

      const wallet = walletRes?.data?.data;
      if (wallet) {
        setBalance(wallet.balance || 0);
        setTotalCredited(wallet.totalCredited || 0);
        setTotalUsed(wallet.totalUsed || 0);
      }

      const txData = txRes?.data?.data || [];
      setTransactions(Array.isArray(txData) ? txData : []);

      const reminderData = reminderRes?.data?.data;
      if (reminderData) {
        setAutoReminder(!!reminderData.autoRentReminder);
      }
    } catch (e) {
      console.log("Load wallet history error:", e?.message);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      loadData();
    }, [])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const toggleAutoReminder = async () => {
    const hostelId = await getHostelId();
    if (!isValidHostelId(hostelId)) return;

    const newValue = !autoReminder;
    setUpdatingReminder(true);
    try {
      await API.patch(`/wallet/auto-reminder/${hostelId}`, {
        autoRentReminder: newValue,
      });
      setAutoReminder(newValue);
    } catch (e) {
      console.log("Update auto reminder error:", e?.message);
    } finally {
      setUpdatingReminder(false);
    }
  };

  const openWhatsApp = async () => {
    const message = encodeURIComponent(
      `Hi, I want to recharge WhatsApp credits for my Hostel ${hostelName || ""}.`
    );
    const urls = [
      `whatsapp://send?phone=${ADMIN_WHATSAPP_FULL}&text=${message}`,
      `https://wa.me/${ADMIN_WHATSAPP_FULL}?text=${message}`,
    ];

    for (const url of urls) {
      try {
        const supported = await Linking.canOpenURL(url);
        if (supported) {
          await Linking.openURL(url);
          setShowRechargeModal(false);
          return;
        }
      } catch (err) {
        console.log("WhatsApp open error:", err);
      }
    }

    setShowRechargeModal(false);
  };

  const renderTransaction = (item, index) => {
    const isCredit = item.type === "credit";
    const icon = isCredit ? "add-circle-outline" : "remove-circle-outline";
    const color = isCredit ? "#10B981" : "#EF4444";
    const sign = isCredit ? "+" : "-";

    return (
      <View key={item._id || index} style={styles.txRow}>
        <View style={[styles.txIconBox, { backgroundColor: `${color}15` }]}>
          <Ionicons name={icon} size={20} color={color} />
        </View>
        <View style={styles.txContent}>
          <Text style={[styles.txReason, F.semibold]} numberOfLines={1}>
            {item.reason || (isCredit ? "Credit" : "Debit")}
          </Text>
          <Text style={[styles.txDate, F.regular]}>
            {formatDate(item.createdAt)} · {formatTime(item.createdAt)}
          </Text>
        </View>
        <Text style={[styles.txAmount, F.bold, { color }]}>
          {sign}{item.amount}
        </Text>
      </View>
    );
  };

  return (
    <AppLayout
      title="WhatsApp Credits"
      showBack
      navigation={navigation}
      hideBottom
    >
      <ScrollView
        style={styles.container}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Balance Card */}
        <View style={styles.balanceCard}>
          <View style={styles.balanceHeader}>
            <View>
              <Text style={[styles.balanceLabel, F.medium]}>
                Available Credits
              </Text>
              <Text style={[styles.balanceValue, F.bold]}>{balance}</Text>
            </View>
            <View style={styles.coinBadge}>
              <Ionicons name="logo-whatsapp" size={24} color="#fff" />
            </View>
          </View>

          <View style={styles.balanceFooter}>
            <Text style={[styles.balanceSub, F.regular]}>
              1 credit = 1 WhatsApp reminder
            </Text>
            <TouchableOpacity
              style={styles.addCreditBtn}
              onPress={() => setShowRechargeModal(true)}
              activeOpacity={0.85}
            >
              <Ionicons name="add-outline" size={16} color="#fff" />
              <Text style={[styles.addCreditText, F.semibold]}>Add Credit</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Stats */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={[styles.statValue, F.bold, { color: "#10B981" }]}>
              {totalCredited}
            </Text>
            <Text style={[styles.statLabel, F.medium]}>Total Credited</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statValue, F.bold, { color: "#EF4444" }]}>
              {totalUsed}
            </Text>
            <Text style={[styles.statLabel, F.medium]}>Total Used</Text>
          </View>
        </View>

        {/* Auto Reminder */}
        <View style={styles.reminderCard}>
          <View style={styles.reminderContent}>
            <View style={styles.reminderIconBox}>
              <Ionicons name="alarm-outline" size={22} color="#0c2461" />
            </View>
            <View style={styles.reminderTextBox}>
              <Text style={[styles.reminderTitle, F.semibold]}>
                Automatic Rent Reminder
              </Text>
              <Text style={[styles.reminderSub, F.regular]}>
                Send daily WhatsApp reminders to tenants with pending rent.
                Each reminder uses 1 credit.
              </Text>
            </View>
          </View>
          <TouchableOpacity
            style={[
              styles.toggleTrack,
              autoReminder && styles.toggleTrackActive,
            ]}
            onPress={toggleAutoReminder}
            disabled={updatingReminder}
            activeOpacity={0.85}
          >
            <View
              style={[
                styles.toggleThumb,
                autoReminder && styles.toggleThumbActive,
              ]}
            >
              {updatingReminder ? (
                <ActivityIndicator size="small" color="#0c2461" />
              ) : null}
            </View>
          </TouchableOpacity>
        </View>

        {/* History */}
        <View style={styles.historyCard}>
          <View style={styles.historyHeader}>
            <Text style={[styles.historyTitle, F.bold]}>Credit History</Text>
            <Text style={[styles.historyCount, F.medium]}>
              {transactions.length} transactions
            </Text>
          </View>

          {loading && !refreshing ? (
            <View style={styles.loaderBox}>
              <ActivityIndicator size="large" color="#0c2461" />
            </View>
          ) : transactions.length === 0 ? (
            <View style={styles.emptyBox}>
              <Ionicons name="receipt-outline" size={44} color="#D1D5DB" />
              <Text style={[styles.emptyTitle, F.semibold]}>
                No transactions yet
              </Text>
              <Text style={[styles.emptySub, F.regular]}>
                Your WhatsApp credit usage will appear here.
              </Text>
            </View>
          ) : (
            transactions.map(renderTransaction)
          )}
        </View>

        <View style={{ height: 30 }} />
      </ScrollView>

      {/* Recharge Modal */}
      <Modal
        visible={showRechargeModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowRechargeModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalIconCircle}>
              <Ionicons name="logo-whatsapp" size={32} color="#25D366" />
            </View>
            <Text style={[styles.modalTitle, F.bold]}>
              Contact Admin for Recharge
            </Text>
            <Text style={[styles.modalMessage, F.regular]}>
              To add WhatsApp credits, please message our admin on WhatsApp.
            </Text>
            <Text style={[styles.modalNumber, F.semibold]}>
              +91 {ADMIN_WHATSAPP_NUMBER.replace(/(\d{5})(\d{5})/, "$1 $2")}
            </Text>

            <TouchableOpacity
              style={styles.whatsappBtn}
              onPress={openWhatsApp}
              activeOpacity={0.85}
            >
              <Ionicons name="logo-whatsapp" size={20} color="#fff" />
              <Text style={[styles.whatsappBtnText, F.semibold]}>
                Chat on WhatsApp
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={() => setShowRechargeModal(false)}
              activeOpacity={0.8}
            >
              <Text style={[styles.cancelBtnText, F.semibold]}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </AppLayout>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  balanceCard: {
    backgroundColor: "#0c2461",
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
  },
  balanceHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 18,
  },
  balanceLabel: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 13,
    marginBottom: 4,
  },
  balanceValue: {
    color: "#fff",
    fontSize: 42,
    letterSpacing: -1,
  },
  coinBadge: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  balanceFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  balanceSub: {
    color: "rgba(255,255,255,0.55)",
    fontSize: 11,
    flex: 1,
  },
  addCreditBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#22c55e",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  addCreditText: {
    color: "#fff",
    fontSize: 12,
  },
  statsRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 16,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#F3F4F6",
  },
  statValue: {
    fontSize: 24,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 11,
    color: "#9CA3AF",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  reminderCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#F3F4F6",
  },
  reminderContent: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    flex: 1,
    paddingRight: 12,
  },
  reminderIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: "#E0E7FF",
    alignItems: "center",
    justifyContent: "center",
  },
  reminderTextBox: {
    flex: 1,
  },
  reminderTitle: {
    fontSize: 14,
    color: "#111827",
    marginBottom: 3,
  },
  reminderSub: {
    fontSize: 11,
    color: "#9CA3AF",
    lineHeight: 16,
  },
  toggleTrack: {
    width: 52,
    height: 30,
    borderRadius: 15,
    backgroundColor: "#E5E7EB",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  toggleTrackActive: {
    backgroundColor: "#22c55e",
  },
  toggleThumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#fff",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
    justifyContent: "center",
    alignItems: "center",
  },
  toggleThumbActive: {
    transform: [{ translateX: 22 }],
  },
  historyCard: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: "#F3F4F6",
  },
  historyHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  historyTitle: {
    fontSize: 15,
    color: "#111827",
  },
  historyCount: {
    fontSize: 11,
    color: "#9CA3AF",
  },
  txRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  txIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  txContent: {
    flex: 1,
  },
  txReason: {
    fontSize: 13,
    color: "#111827",
    marginBottom: 2,
  },
  txDate: {
    fontSize: 11,
    color: "#9CA3AF",
  },
  txAmount: {
    fontSize: 15,
  },
  loaderBox: {
    paddingVertical: 40,
    alignItems: "center",
  },
  emptyBox: {
    paddingVertical: 48,
    alignItems: "center",
  },
  emptyTitle: {
    fontSize: 14,
    color: "#374151",
    marginTop: 12,
  },
  emptySub: {
    fontSize: 12,
    color: "#9CA3AF",
    marginTop: 4,
    textAlign: "center",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalBox: {
    backgroundColor: "#fff",
    borderRadius: 24,
    width: "100%",
    maxWidth: 320,
    padding: 24,
    alignItems: "center",
  },
  modalIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#DCFCE7",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 17,
    color: "#111827",
    marginBottom: 8,
    textAlign: "center",
  },
  modalMessage: {
    fontSize: 13,
    color: "#6B7280",
    textAlign: "center",
    marginBottom: 6,
    lineHeight: 20,
  },
  modalNumber: {
    fontSize: 15,
    color: "#111827",
    marginBottom: 20,
  },
  whatsappBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#25D366",
    width: "100%",
    paddingVertical: 13,
    borderRadius: 12,
    marginBottom: 10,
  },
  whatsappBtnText: {
    color: "#fff",
    fontSize: 14,
  },
  cancelBtn: {
    width: "100%",
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: "#F3F4F6",
    alignItems: "center",
  },
  cancelBtnText: {
    color: "#374151",
    fontSize: 14,
  },
});
