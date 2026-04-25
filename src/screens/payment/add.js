import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from "react-native";
import { Picker } from "@react-native-picker/picker";
import { LinearGradient } from "expo-linear-gradient";
import AppLayout from "../../layout/AppLayout";
import { PRIMARY_GRADIENT } from "../../helper/color";
import API from "../../services/api";
import { getPgId } from "../../helper/pgHelper";

export default function AddPaymentScreen({ route, navigation }) {
  const [activeTab, setActiveTab] = useState("Payments");
  const [loading, setLoading] = useState(false);

  const [tenants, setTenants] = useState([]);
  const [tenantId, setTenantId] = useState("");
  const [roomNumber, setRoomNumber] = useState("");
  const [monthlyRent, setMonthlyRent] = useState(0);

  const [amount, setAmount] = useState("");
  const [mode, setMode] = useState("");
  const [month, setMonth] = useState("");
  const [notes, setNotes] = useState("");

  const [rentStatus, setRentStatus] = useState(null);
  const [checkingStatus, setCheckingStatus] = useState(false);

  const passedTenantId = route?.params?.tenantId;

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    navigation.navigate(tab);
  };

  /* ---------------- CHECK RENT STATUS ---------------- */
  const checkRentStatus = async (tid, m) => {
    if (!tid || !m) return;
    
    try {
      setCheckingStatus(true);
      const res = await API.get(`/payments/rent-status?tenantId=${tid}&month=${m}&year=${new Date().getFullYear()}`);
      
      if (res?.data?.success) {
        setRentStatus(res.data.data);
        if (res.data.data.isFullyPaid) {
          setAmount("0");
          Alert.alert(
            "Rent Fully Paid ✅",
            `${res.data.data.tenantName} has already paid ₹${res.data.data.monthlyRent} for this month. Balance: ₹0`
          );
        } else {
          const pending = res.data.data.pendingAmount;
          setAmount(String(pending));
          Alert.alert(
            "Partial Payment Due ⚠️",
            `${res.data.data.tenantName} has paid ₹${res.data.data.totalPaid} of ₹${res.data.data.monthlyRent}. Pending: ₹${pending}`
          );
        }
      }
    } catch (err) {
      console.log("Error checking rent status:", err);
      setRentStatus(null);
    } finally {
      setCheckingStatus(false);
    }
  };

  /* ---------------- LOAD TENANTS ---------------- */

  useEffect(() => {
  const loadTenants = async () => {
    try {
      const pgId = await getPgId();
      if (!pgId) return;

      const res = await API.get(`/tenants?pgId=${pgId}`);

      let tenantsData = [];

      if (res?.data?.data && Array.isArray(res.data.data)) {
        tenantsData = res.data.data;
      } else if (Array.isArray(res)) {
        tenantsData = res;
      }

      const activeTenants = tenantsData.filter(
        (t) =>
          (t.status || t.tenantStatus) === "active" ||
          (t.status || t.tenantStatus) === "notice_period"
      );

      setTenants(activeTenants);

      if (passedTenantId) {
        const selected = activeTenants.find(
          (t) => (t._id || t.id) === passedTenantId
        );

        if (selected) {
          setTenantId(selected._id || selected.id);
          setRoomNumber(
            selected.roomNumber || selected.room_number || ""
          );

          const stayType =
            selected.stayType ||
            selected.stay_type ||
            selected.rentType ||
            selected.rent_type ||
            "monthly";

          if (stayType.toLowerCase() === "daily") {
            const rent =
              selected.rent ||
              selected.dailyRent ||
              selected.rentPerBed ||
              0;

            setMonthlyRent(rent);
            setAmount(String(rent));
          } else {
            const rent =
              selected.rent ||
              selected.monthlyRent ||
              0;

            setMonthlyRent(rent);
            setAmount(String(rent));
          }
        }
      }
    } catch (e) {
      console.log("Error loading tenants:", e);
    }
  };

  loadTenants();
}, []);

  const handleTenantChange = (id) => {
    setTenantId(id);
    setMonth(""); // Reset month when tenant changes
    setRentStatus(null);
    const selected = tenants.find(t => (t._id || t.id) === id);
    if (selected) {
      setRoomNumber(selected.roomNumber || selected.room_number || "");
      const stayType = selected.stayType || selected.stay_type || selected.rentType || selected.rent_type || "monthly";
      if (stayType.toLowerCase() === "daily") {
        setMonthlyRent(selected.rent || selected.dailyRent || selected.rentPerBed || 0);
        setAmount(String(selected.rent || selected.dailyRent || selected.rentPerBed || 0));
      } else {
        setMonthlyRent(selected.rent || selected.monthlyRent || 0);
        setAmount(String(selected.rent || selected.monthlyRent || 0));
      }
    }
  };

  const handleMonthChange = (m) => {
    setMonth(m);
    setRentStatus(null);
    if (tenantId && m) {
      checkRentStatus(tenantId, m);
    }
  };

  /* ---------------- SAVE PAYMENT ---------------- */

  const handleSavePayment = async () => {
    if (!tenantId) return Alert.alert("Error", "Select Tenant");
    if (!amount) return Alert.alert("Error", "Enter amount");
    if (!month) return Alert.alert("Error", "Select month");

    const enteredAmount = parseFloat(amount);
    
    // Check if rent is already fully paid
    if (rentStatus?.isFullyPaid) {
      return Alert.alert("Payment Not Allowed", "This tenant has already paid the full rent for this month.");
    }

    // Warn if entering more than pending amount
    if (rentStatus && enteredAmount > rentStatus.pendingAmount) {
      return Alert.alert(
        "Amount Exceeds Pending",
        `Maximum pending amount is ₹${rentStatus.pendingAmount}. Please enter a valid amount.`
      );
    }

    try {
      setLoading(true);
      
      const paymentData = {
        tenantId: tenantId,
        amount: enteredAmount,
        month: parseInt(month),
        year: new Date().getFullYear(),
        mode: mode || "Cash",
        paymentDate: new Date().toISOString().split("T")[0],
      };

      await API.post("/payments", paymentData);

      Alert.alert("Success ✅", "Payment added successfully", [
        { text: "OK", onPress: () => navigation.goBack() },
      ]);
    } catch (err) {
      console.log(err);
      Alert.alert("Error", "Failed to add payment");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <AppLayout
        title="Add Payment"
        activeTab={activeTab}
        onTabChange={handleTabChange}
        showBack={true}
        navigation={navigation}
      >
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          <ActivityIndicator size="large" color="#1a1a4e" />
          <Text style={{ marginTop: 10 }}>Processing...</Text>
        </View>
      </AppLayout>
    );
  }

  return (
    <AppLayout
      title="Add Payment"
      activeTab={activeTab}
      onTabChange={handleTabChange}
      showBack={true}
      navigation={navigation}

    >
      <ScrollView showsVerticalScrollIndicator={false}>

        {/* Tenant */}
        <Text style={styles.sectionTitle}>Select Tenant</Text>
        <View style={styles.dropdown}>
          <Picker
            selectedValue={tenantId}
            onValueChange={(value) => handleTenantChange(value)}
            style={{ color: 'black' }}
            dropdownIconColor={'black'}
          >
            <Picker.Item label="Choose a tenant" value="" />
            {tenants.map((t) => {
              const stayType = t.stayType || t.stay_type || t.rentType || t.rent_type || "monthly";
              return (
                <Picker.Item
                  key={t._id || t.id}
                  label={`${t.name || t.tenantName} (Room ${t.roomNumber || t.room_number || "—"}) - ${stayType.charAt(0).toUpperCase() + stayType.slice(1)}`}
                  value={t._id || t.id}
                />
              );
            })}
          </Picker>
        </View>

        {/* Payment Details */}
        <Text style={styles.sectionTitle}>Payment Details</Text>

        <TextInput
          placeholder="Amount (₹)"
          keyboardType="numeric"
          style={styles.input}
          value={amount}
          onChangeText={setAmount}
          placeholderTextColor={'black'}

        />

        <Text style={styles.label}>Payment Mode</Text>
        <View style={styles.dropdown}>
          <Picker
            selectedValue={mode}
            onValueChange={(value) => setMode(value)}
            style={{ color: 'black' }}
            dropdownIconColor={'black'}
          >
            <Picker.Item label="Select payment mode" value="" />
            <Picker.Item label="UPI" value="UPI" />
            <Picker.Item label="Cash" value="Cash" />
            <Picker.Item label="Bank Transfer" value="Bank Transfer" />
          </Picker>
        </View>

        <Text style={styles.label}>Payment For Month</Text>
        <View style={styles.dropdown}>
          <Picker
            selectedValue={month}
            onValueChange={(value) => handleMonthChange(value)}
            style={{ color: 'black' }}
            dropdownIconColor={'black'}
            enabled={!!tenantId}
          >
            <Picker.Item label={tenantId ? "Select month" : "Select tenant first"} value="" />
            <Picker.Item label="January" value="1" />
            <Picker.Item label="February" value="2" />
            <Picker.Item label="March" value="3" />
            <Picker.Item label="April" value="4" />
            <Picker.Item label="May" value="5" />
            <Picker.Item label="June" value="6" />
            <Picker.Item label="July" value="7" />
            <Picker.Item label="August" value="8" />
            <Picker.Item label="September" value="9" />
            <Picker.Item label="October" value="10" />
            <Picker.Item label="November" value="11" />
            <Picker.Item label="December" value="12" />
          </Picker>
        </View>

        {/* Rent Status Card */}
        {checkingStatus && (
          <View style={styles.statusCard}>
            <ActivityIndicator size="small" color="#1a1a4e" />
            <Text style={styles.statusText}>Checking payment status...</Text>
          </View>
        )}

        {rentStatus && !checkingStatus && (
          <View style={[styles.statusCard, rentStatus.isFullyPaid ? styles.statusPaid : styles.statusPending]}>
            <Text style={styles.statusTitle}>
              {rentStatus.isFullyPaid ? "✓ Rent Fully Paid" : "⚠️ Pending Rent"}
            </Text>
            <Text style={styles.statusDetail}>
              Monthly Rent: ₹{rentStatus.monthlyRent}
            </Text>
            <Text style={styles.statusDetail}>
              Already Paid: ₹{rentStatus.totalPaid}
            </Text>
            {!rentStatus.isFullyPaid && (
              <Text style={[styles.statusDetail, styles.pendingAmount]}>
                Pending: ₹{rentStatus.pendingAmount}
              </Text>
            )}
          </View>
        )}

        {/* Summary */}
        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>Payment Summary</Text>
          {summaryRow("Tenant", tenants.find(t => t.id === tenantId)?.name || "—")}
          {summaryRow("Room", roomNumber || "—")}
          {summaryRow("Amount", amount ? `₹${amount}` : "₹0")}
          {summaryRow("Mode", mode || "—")}
          {summaryRow("Month", month || "—")}

          <View style={styles.divider} />
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalAmount}>₹{amount || 0}</Text>
          </View>
        </View>

        <TouchableOpacity onPress={handleSavePayment}>
          <LinearGradient colors={PRIMARY_GRADIENT} style={styles.confirmBtn}>
            <Text style={styles.confirmText}>Confirm Payment</Text>
          </LinearGradient>
        </TouchableOpacity>

      </ScrollView>
    </AppLayout>
  );
}

/* Helpers */

const summaryRow = (label, value) => (
  <View style={styles.rowBetween} key={label}>
    <Text style={styles.lightText}>{label}</Text>
    <Text style={styles.boldText}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  sectionTitle: { fontWeight: "600", marginBottom: 12, marginTop: 8 },
  label: { fontSize: 12, color: "#6B7280", marginBottom: 6, marginTop: 8 },
  input: {
    backgroundColor: "#F3F4F6",
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
  },
  dropdown: {
    backgroundColor: "#F3F4F6",
    borderRadius: 14,
    marginBottom: 14,
  },
  summaryCard: {
    backgroundColor: "#D1FAE5",
    padding: 16,
    borderRadius: 16,
    marginBottom: 20,
  },
  summaryTitle: { fontWeight: "600", marginBottom: 12 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", marginBottom: 10 },
  lightText: { fontSize: 12, color: "#065F46" },
  boldText: { fontWeight: "600", color: "#065F46" },
  divider: { height: 1, backgroundColor: "#A7F3D0", marginVertical: 10 },
  totalRow: { flexDirection: "row", justifyContent: "space-between" },
  totalLabel: { fontWeight: "700", color: "#065F46" },
  totalAmount: { fontWeight: "700", color: "#065F46" },
  confirmBtn: {
    backgroundColor: "#1a1a4e",
    padding: 16,
    borderRadius: 16,
    alignItems: "center",
    marginBottom: 40,
  },
  confirmText: { color: "#fff", fontWeight: "600" },
  statusCard: {
    padding: 14,
    borderRadius: 12,
    marginBottom: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  statusPaid: {
    backgroundColor: "#D1FAE5",
    borderWidth: 1,
    borderColor: "#A7F3D0",
  },
  statusPending: {
    backgroundColor: "#FEF3C7",
    borderWidth: 1,
    borderColor: "#FDE68A",
  },
  statusTitle: {
    fontWeight: "700",
    fontSize: 14,
    marginBottom: 4,
  },
  statusDetail: {
    fontSize: 12,
    color: "#374151",
  },
  pendingAmount: {
    fontWeight: "700",
    color: "#D97706",
    marginTop: 4,
  },
  statusText: {
    fontSize: 12,
    color: "#6B7280",
  },
});