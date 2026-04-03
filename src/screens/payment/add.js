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
import AppLayout from "../../layout/AppLayout";
import API from "../../services/api";
import { getPgId } from "../../helper/pgHelper";

export default function AddPaymentScreen({ route, navigation }) {
  const [activeTab, setActiveTab] = useState("Payments");
  const [loading, setLoading] = useState(false);

  const [tenants, setTenants] = useState([]);
  const [tenantId, setTenantId] = useState("");
  const [roomNumber, setRoomNumber] = useState("");

  const [amount, setAmount] = useState("");
  const [mode, setMode] = useState("");
  const [month, setMonth] = useState("");
  const [notes, setNotes] = useState("");

  const passedTenantId = route?.params?.tenantId;

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    navigation.navigate(tab);
  };

  /* ---------------- LOAD TENANTS ---------------- */

  useEffect(() => {
    const loadTenants = async () => {
      try {
        const pgId = await getPgId();
        if (!pgId) return;
        
        const res = await API.get(`/tenants?pgId=${pgId}`);
        let tenantsData = [];
        if (res && res.data && Array.isArray(res.data.data)) {
          tenantsData = res.data.data;
        } else if (res && Array.isArray(res)) {
          tenantsData = res;
        }
        const activeTenants = tenantsData.filter(t => 
          (t.status || t.tenantStatus) === "active" || 
          (t.status || t.tenantStatus) === "notice_period"
        );
        setTenants(activeTenants);

        if (passedTenantId) {
          const selected = activeTenants.find(t => (t._id || t.id) === passedTenantId);
          if (selected) {
            setTenantId(selected._id || selected.id);
            setRoomNumber(selected.roomNumber || selected.room_number || "");
            setAmount(String(selected.rent || selected.monthlyRent || 0));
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
    const selected = tenants.find(t => (t._id || t.id) === id);
    if (selected) {
      setRoomNumber(selected.roomNumber || selected.room_number || "");
      setAmount(String(selected.rent || selected.monthlyRent || 0));
    }
  };

  /* ---------------- SAVE PAYMENT ---------------- */

  const handleSavePayment = async () => {
    if (!tenantId) return Alert.alert("Select Tenant");
    if (!amount) return Alert.alert("Enter amount");
    if (!month) return Alert.alert("Select month");

    try {
      setLoading(true);
      
      const paymentData = {
        tenantId: tenantId,
        amount: parseFloat(amount),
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
            {tenants.map((t) => (
              <Picker.Item
                key={t._id || t.id}
                label={`${t.name || t.tenantName} (Room ${t.roomNumber || t.room_number || "—"})`}
                value={t._id || t.id}
              />
            ))}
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
            onValueChange={(value) => setMonth(value)}
            style={{ color: 'black' }}
            dropdownIconColor={'black'}
          >
            <Picker.Item label="Select month" value="" />
            <Picker.Item label="1 (Jan)" value="1" />
            <Picker.Item label="2 (Feb)" value="2" />
            <Picker.Item label="3 (Mar)" value="3" />
            <Picker.Item label="4 (Apr)" value="4" />
            <Picker.Item label="5 (May)" value="5" />
            <Picker.Item label="6 (Jun)" value="6" />
            <Picker.Item label="7 (Jul)" value="7" />
            <Picker.Item label="8 (Aug)" value="8" />
            <Picker.Item label="9 (Sep)" value="9" />
            <Picker.Item label="10 (Oct)" value="10" />
            <Picker.Item label="11 (Nov)" value="11" />
            <Picker.Item label="12 (Dec)" value="12" />
          </Picker>
        </View>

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

        <TouchableOpacity style={styles.confirmBtn} onPress={handleSavePayment}>
          <Text style={styles.confirmText}>Confirm Payment</Text>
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
});