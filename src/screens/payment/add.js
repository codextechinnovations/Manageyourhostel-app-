import { showAlert } from "../../services/alertService";
import React, { useState, useEffect } from "react";
import { View,
  Text,
  Image,
  TextInput,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator } from "react-native";
import { Ionicons, FontAwesome5 } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import AppLayout from "../../layout/AppLayout";
import API from "../../services/api";
import { getHostelId } from "../../helper/hostelHelper";
import { PRIMARY_GRADIENT } from "../../helper/color";

const MONTHS = [
  { label: "January", value: "1" },
  { label: "February", value: "2" },
  { label: "March", value: "3" },
  { label: "April", value: "4" },
  { label: "May", value: "5" },
  { label: "June", value: "6" },
  { label: "July", value: "7" },
  { label: "August", value: "8" },
  { label: "September", value: "9" },
  { label: "October", value: "10" },
  { label: "November", value: "11" },
  { label: "December", value: "12" },
];

const PAYMENT_MODES = [
  { label: "Cash", value: "Cash", icon: "money-bill-wave" },
  { label: "UPI", value: "UPI", icon: "mobile-alt" },
  { label: "Bank Transfer", value: "Bank Transfer", icon: "university" },
  { label: "Card", value: "Card", icon: "credit-card" },
];

const PAYMENT_TYPES = [
  { label: "Rent", value: "rent" },
  { label: "Deposit / Advance", value: "deposit" },
];

export default function AddPaymentScreen({ route, navigation }) {
  const [activeTab, setActiveTab] = useState("Payments");
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1);

  const [tenants, setTenants] = useState([]);
  const [tenantId, setTenantId] = useState("");
  const [roomNumber, setRoomNumber] = useState("");
  const [monthlyRent, setMonthlyRent] = useState(0);

  const [amount, setAmount] = useState("");
  const [mode, setMode] = useState("Cash");
  const [paymentType, setPaymentType] = useState("rent");
  const [month, setMonth] = useState("");
  const [notes, setNotes] = useState("");

  const [rentStatus, setRentStatus] = useState(null);
  const [checkingStatus, setCheckingStatus] = useState(false);

  const [openDropdown, setOpenDropdown] = useState(null);

  const passedTenantId = route?.params?.tenantId;
  const passedMonth = route?.params?.month;
  const passedYear = route?.params?.year;

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    navigation.navigate(tab);
  };

  /* ---------------- CHECK RENT STATUS ---------------- */
  const checkRentStatus = async (tid, m) => {
    if (!tid || !m) return;

    try {
      setCheckingStatus(true);
      const res = await API.get(
        `/payments/rent-status?tenantId=${tid}&month=${m}&year=${new Date().getFullYear()}`
      );

      if (res?.data?.success) {
        setRentStatus(res.data.data);
        if (res.data.data.isFullyPaid) {
          setAmount("0");
        } else {
          const pending = res.data.data.pendingAmount;
          setAmount(String(pending));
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
        const hostelId = await getHostelId();
        if (!hostelId) return;

        const res = await API.get(`/tenants?hostelId=${hostelId}`);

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
              const rent = selected.rent || selected.monthlyRent || 0;

              setMonthlyRent(rent);
              setAmount(String(rent));
            }

            // Auto-select passed month (from payment list) or current month for pre-selected tenant
            const targetMonth = passedMonth ? String(passedMonth) : String(new Date().getMonth() + 1);
            setMonth(targetMonth);
            checkRentStatus(selected._id || selected.id, targetMonth);
          }
        }
      } catch (e) {
        console.log("Error loading tenants:", e);
      }
    };

    loadTenants();
  }, []);

  const selectedTenant = tenants.find((t) => (t._id || t.id) === tenantId);

  const handleTenantChange = (id) => {
    setTenantId(id);
    setMonth("");
    setRentStatus(null);
    const selected = tenants.find((t) => (t._id || t.id) === id);
    if (selected) {
      setRoomNumber(selected.roomNumber || selected.room_number || "");
      const stayType =
        selected.stayType ||
        selected.stay_type ||
        selected.rentType ||
        selected.rent_type ||
        "monthly";
      if (stayType.toLowerCase() === "daily") {
        setMonthlyRent(
          selected.rent || selected.dailyRent || selected.rentPerBed || 0
        );
        setAmount(
          String(selected.rent || selected.dailyRent || selected.rentPerBed || 0)
        );
      } else {
        setMonthlyRent(selected.rent || selected.monthlyRent || 0);
        setAmount(String(selected.rent || selected.monthlyRent || 0));
      }
    } else {
      setRoomNumber("");
      setMonthlyRent(0);
      setAmount("");
    }
    setOpenDropdown(null);
  };

  const handleMonthChange = (m) => {
    setMonth(m);
    setRentStatus(null);
    if (tenantId && m) {
      checkRentStatus(tenantId, m);
    }
    setOpenDropdown(null);
  };

  const handleModeChange = (value) => {
    setMode(value);
    setOpenDropdown(null);
  };

  const handlePaymentTypeChange = (value) => {
    setPaymentType(value);
    setOpenDropdown(null);
  };

  const canGoNext = () => {
    if (step === 1) {
      return !!tenantId && !!month;
    }
    return true;
  };

  const handleNext = () => {
    if (!tenantId) return showAlert("Error", "Select a tenant");
    if (!month) return showAlert("Error", "Select a month");
    setStep(2);
  };

  const handleBack = () => {
    setStep(1);
  };

  /* ---------------- SAVE PAYMENT ---------------- */
  const handleSavePayment = async () => {
    if (!tenantId) return showAlert("Error", "Select Tenant");
    if (!amount) return showAlert("Error", "Enter amount");
    if (!month) return showAlert("Error", "Select month");

    const enteredAmount = parseFloat(amount);

    if (paymentType === "rent") {
      if (rentStatus?.isFullyPaid) {
        return showAlert(
          "Payment Not Allowed",
          "This tenant has already paid the full rent for this month."
        );
      }

      if (rentStatus && enteredAmount > rentStatus.pendingAmount) {
        return showAlert(
          "Amount Exceeds Pending",
          `Maximum pending amount is ₹${rentStatus.pendingAmount}. Please enter a valid amount.`
        );
      }
    }

    try {
      setLoading(true);

      const paymentData = {
        tenantId: tenantId,
        amount: enteredAmount,
        month: parseInt(month),
        year: new Date().getFullYear(),
        mode: mode || "Cash",
        type: paymentType,
        paymentDate: new Date().toISOString().split("T")[0],
        notes: notes.trim() || undefined,
      };

      await API.post("/payments", paymentData);

      showAlert("Success ✅", "Payment added successfully", [
        { text: "OK", onPress: () => navigation.goBack() },
      ]);
    } catch (err) {
      console.log(err);
      const message =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        "Failed to add payment";
      showAlert("Error", message);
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
        <View
          style={{ flex: 1, justifyContent: "center", alignItems: "center" }}
        >
          <ActivityIndicator size="large" color="#0c2461" />
          <Text style={{ marginTop: 10, color: "#64748b" }}>
            Processing...
          </Text>
        </View>
      </AppLayout>
    );
  }

  /* ---------------- DROPDOWN HELPER ---------------- */
  const renderDropdown = ({
    id,
    label,
    placeholder,
    value,
    options,
    onSelect,
    icon,
    disabled,
    renderLabel,
    renderItem,
  }) => {
    const isOpen = openDropdown === id;

    return (
      <View style={{ marginBottom: 14 }}>
        <Text style={styles.label}>{label}</Text>
        <TouchableOpacity
          style={[
            styles.dropdownField,
            isOpen && styles.dropdownFieldActive,
            disabled && styles.dropdownFieldDisabled,
          ]}
          onPress={() => !disabled && setOpenDropdown(isOpen ? null : id)}
          activeOpacity={disabled ? 1 : 0.7}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            {icon}
            {value ? (
              renderLabel ? (
                (() => {
                  const labelNode = renderLabel(value);
                  return typeof labelNode === "string" || typeof labelNode === "number" ? (
                    <Text style={styles.dropdownValue}>{labelNode}</Text>
                  ) : (
                    labelNode
                  );
                })()
              ) : (
                <Text style={styles.dropdownValue}>{value}</Text>
              )
            ) : (
              <Text style={styles.dropdownPlaceholder}>{placeholder}</Text>
            )}
          </View>
          <Ionicons
            name={isOpen ? "chevron-up" : "chevron-down"}
            size={18}
            color={disabled ? "#cbd5e1" : "#64748b"}
          />
        </TouchableOpacity>

        {isOpen && (
          <View style={styles.dropdownMenu}>
            <ScrollView
              nestedScrollEnabled
              showsVerticalScrollIndicator={true}
              style={{ maxHeight: 220 }}
            >
              {options.map((item, index) => (
                <TouchableOpacity
                  key={item.value || item}
                  style={[
                    styles.dropdownItem,
                    index === options.length - 1 && styles.dropdownItemLast,
                  ]}
                  onPress={() => onSelect(item.value || item)}
                >
                  {renderItem ? (
                    renderItem(item)
                  ) : (
                    <Text style={styles.dropdownItemText}>{item.label || item}</Text>
                  )}
                  {(value === (item.value || item) || value === item.label) && (
                    <Ionicons name="checkmark" size={18} color="#0c2461" />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}
      </View>
    );
  };

  /* ---------------- STEP 1: TENANT & MONTH ---------------- */
  const renderStep1 = () => (
    <View style={styles.stepContainer}>
      {/* Select Tenant */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={[styles.cardIcon, { backgroundColor: "#f0f4ff" }]}>
            <Ionicons name="people-outline" size={16} color="#0c2461" />
          </View>
          <Text style={styles.cardTitle}>Select Tenant</Text>
        </View>

        {renderDropdown({
          id: "tenant",
          label: "Tenant *",
          placeholder: "Choose a tenant",
          value: tenantId,
          options: tenants.map((t) => ({
            value: t._id || t.id,
            label: `${t.name || t.tenantName} (Room ${
              t.roomNumber || t.room_number || "—"
            })`,
            tenant: t,
          })),
          onSelect: handleTenantChange,
          icon: <Ionicons name="person-outline" size={16} color="#94a3b8" />,
          renderLabel: (val) => {
            const t = tenants.find((x) => (x._id || x.id) === val);
            if (!t) return val;
            return (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                {t.userPhoto ? (
                  <Image source={{ uri: t.userPhoto }} style={styles.selectedTenantPhoto} />
                ) : (
                  <View style={[styles.selectedTenantAvatar, { backgroundColor: "#0c2461" }]}>
                    <Text style={styles.selectedTenantAvatarText}>
                      {(t.name || t.tenantName || "T").slice(0, 1).toUpperCase()}
                    </Text>
                  </View>
                )}
                <Text style={styles.dropdownValue}>
                  {t.name || t.tenantName} (Room {t.roomNumber || t.room_number || "—"})
                </Text>
              </View>
            );
          },
          renderItem: (item) => {
            const t = item.tenant;
            return (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                {t.userPhoto ? (
                  <Image source={{ uri: t.userPhoto }} style={styles.dropdownTenantPhoto} />
                ) : (
                  <View style={[styles.dropdownTenantAvatar, { backgroundColor: "#0c2461" }]}>
                    <Text style={styles.dropdownTenantAvatarText}>
                      {(t.name || t.tenantName || "T").slice(0, 1).toUpperCase()}
                    </Text>
                  </View>
                )}
                <Text style={styles.dropdownItemText}>{item.label}</Text>
              </View>
            );
          },
        })}

        {selectedTenant && (
          <View style={styles.tenantInfo}>
            <View style={styles.tenantInfoRow}>
              <Ionicons name="bed-outline" size={14} color="#64748b" />
              <Text style={styles.tenantInfoText}>
                Room {selectedTenant.roomNumber || selectedTenant.room_number || "—"}
              </Text>
            </View>
            <View style={styles.tenantInfoRow}>
              <FontAwesome5 name="rupee-sign" size={12} color="#64748b" />
              <Text style={styles.tenantInfoText}>
                Expected Rent: ₹{monthlyRent || 0}
              </Text>
            </View>
            <View style={styles.tenantInfoRow}>
              <Ionicons name="calendar-clear-outline" size={14} color="#64748b" />
              <Text style={styles.tenantInfoText}>
                Check-in: {selectedTenant.joiningDate || selectedTenant.joining_date || selectedTenant.checkInDate
                  ? new Date(selectedTenant.joiningDate || selectedTenant.joining_date || selectedTenant.checkInDate).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
                  : "—"}
              </Text>
            </View>
          </View>
        )}
      </View>

      {/* Select Month */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={[styles.cardIcon, { backgroundColor: "#fff7ed" }]}>
            <Ionicons name="calendar-outline" size={16} color="#ea580c" />
          </View>
          <Text style={styles.cardTitle}>Payment Period</Text>
        </View>

        {renderDropdown({
          id: "month",
          label: "Payment For Month *",
          placeholder: tenantId ? "Select month" : "Select tenant first",
          value: month,
          options: MONTHS,
          onSelect: handleMonthChange,
          icon: <Ionicons name="calendar-outline" size={16} color="#94a3b8" />,
          disabled: !tenantId,
          renderLabel: (val) =>
            MONTHS.find((m) => m.value === val)?.label || val,
        })}

        {checkingStatus && (
          <View style={styles.statusCard}>
            <ActivityIndicator size="small" color="#0c2461" />
            <Text style={styles.statusText}>Checking payment status...</Text>
          </View>
        )}

        {rentStatus && !checkingStatus && (
          <View
            style={[
              styles.statusCard,
              rentStatus.isFullyPaid ? styles.statusPaid : styles.statusPending,
            ]}
          >
            <Ionicons
              name={rentStatus.isFullyPaid ? "checkmark-circle" : "alert-circle"}
              size={22}
              color={rentStatus.isFullyPaid ? "#059669" : "#D97706"}
            />
            <View style={{ flex: 1 }}>
              <Text
                style={[
                  styles.statusTitle,
                  { color: rentStatus.isFullyPaid ? "#059669" : "#D97706" },
                ]}
              >
                {rentStatus.isFullyPaid
                  ? "Rent Fully Paid"
                  : "Partial Payment Due"}
              </Text>
              <Text style={styles.statusDetail}>
                Total: ₹{rentStatus.monthlyRent} | Paid: ₹{rentStatus.totalPaid}
              </Text>
              {!rentStatus.isFullyPaid && (
                <Text style={[styles.statusDetail, styles.pendingAmount]}>
                  Pending: ₹{rentStatus.pendingAmount}
                </Text>
              )}
            </View>
          </View>
        )}
      </View>

      <TouchableOpacity onPress={handleNext} activeOpacity={0.85}>
        <LinearGradient
          colors={PRIMARY_GRADIENT}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.primaryBtn}
        >
          <Text style={styles.primaryBtnText}>Next: Payment Details</Text>
          <Ionicons name="arrow-forward" size={18} color="#fff" />
        </LinearGradient>
      </TouchableOpacity>
    </View>
  );

  /* ---------------- STEP 2: PAYMENT DETAILS ---------------- */
  const renderStep2 = () => (
    <View style={styles.stepContainer}>
      {/* Amount & Mode */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={[styles.cardIcon, { backgroundColor: "#f0fdf4" }]}>
            <FontAwesome5 name="rupee-sign" size={14} color="#059669" />
          </View>
          <Text style={styles.cardTitle}>Payment Details</Text>
        </View>

        <Text style={styles.label}>Amount *</Text>
        <View
          style={[
            styles.inputWrap,
            paymentType === "rent" && rentStatus?.isFullyPaid && styles.inputWrapDisabled,
          ]}
        >
          <Text style={styles.inputPrefix}>₹</Text>
          <TextInput
            placeholder="0"
            keyboardType="numeric"
            style={styles.input}
            value={amount}
            onChangeText={setAmount}
            placeholderTextColor="#94a3b8"
            editable={paymentType !== "rent" || !rentStatus?.isFullyPaid}
          />
        </View>
        {paymentType === "rent" && rentStatus?.isFullyPaid && (
          <Text style={styles.helperText}>
            Rent is fully paid for this month
          </Text>
        )}

        {renderDropdown({
          id: "mode",
          label: "Payment Mode *",
          placeholder: "Select payment mode",
          value: mode,
          options: PAYMENT_MODES,
          onSelect: handleModeChange,
          icon: <Ionicons name="card-outline" size={16} color="#94a3b8" />,
          renderLabel: (val) =>
            PAYMENT_MODES.find((m) => m.value === val)?.label || val,
          renderItem: (item) => (
            <View style={styles.modeItem}>
              <FontAwesome5
                name={item.icon}
                size={14}
                color="#64748b"
                style={{ width: 24 }}
              />
              <Text style={styles.dropdownItemText}>{item.label}</Text>
            </View>
          ),
        })}

        {renderDropdown({
          id: "paymentType",
          label: "Payment Type *",
          placeholder: "Select payment type",
          value: paymentType,
          options: PAYMENT_TYPES,
          onSelect: handlePaymentTypeChange,
          icon: <Ionicons name="list-outline" size={16} color="#94a3b8" />,
          renderLabel: (val) =>
            PAYMENT_TYPES.find((t) => t.value === val)?.label || val,
        })}

        <Text style={styles.label}>Notes (Optional)</Text>
        <View style={styles.textAreaWrap}>
          <TextInput
            placeholder="Add any note or transaction reference..."
            style={styles.textArea}
            value={notes}
            onChangeText={setNotes}
            placeholderTextColor="#94a3b8"
            multiline
            numberOfLines={3}
            textAlignVertical="top"
          />
        </View>
      </View>

      {/* Summary */}
      <View style={styles.summaryCard}>
        <View style={styles.summaryHeader}>
          <Ionicons name="receipt-outline" size={18} color="#0c2461" />
          <Text style={styles.summaryTitle}>Payment Summary</Text>
        </View>

        {summaryRow("Tenant", selectedTenant?.name || selectedTenant?.tenantName || "—")}
        {summaryRow("Room", roomNumber || "—")}
        {summaryRow(
          "Month",
          MONTHS.find((m) => m.value === month)?.label || "—"
        )}
        {summaryRow(
          "Mode",
          PAYMENT_MODES.find((m) => m.value === mode)?.label || "—"
        )}
        {summaryRow(
          "Type",
          PAYMENT_TYPES.find((t) => t.value === paymentType)?.label || "—"
        )}

        <View style={styles.divider} />
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Total Amount</Text>
          <Text style={styles.totalAmount}>₹{amount || 0}</Text>
        </View>
      </View>

      <View style={styles.buttonRow}>
        <TouchableOpacity
          onPress={handleBack}
          style={styles.secondaryBtn}
          activeOpacity={0.8}
        >
          <Ionicons name="arrow-back" size={18} color="#0c2461" />
          <Text style={styles.secondaryBtnText}>Back</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleSavePayment}
          style={{ flex: 1 }}
          activeOpacity={0.85}
        >
          <LinearGradient
            colors={PRIMARY_GRADIENT}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.primaryBtn}
          >
            <Ionicons name="checkmark-circle" size={18} color="#fff" />
            <Text style={styles.primaryBtnText}>Confirm Payment</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <AppLayout
      title="Add Payment"
      activeTab={activeTab}
      onTabChange={handleTabChange}
      showBack={true}
      navigation={navigation}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        nestedScrollEnabled
        contentContainerStyle={{ paddingBottom: 40 }}
      >
        {/* Stepper */}
        <View style={styles.stepper}>
          {[1, 2].map((s, index) => (
            <View key={s} style={styles.stepWrapper}>
              <View
                style={[
                  styles.stepCircle,
                  step >= s && styles.stepCircleActive,
                ]}
              >
                <Text
                  style={[
                    styles.stepNumber,
                    step >= s && styles.stepNumberActive,
                  ]}
                >
                  {s}
                </Text>
              </View>
              <Text
                style={[
                  styles.stepLabel,
                  step >= s && styles.stepLabelActive,
                ]}
              >
                {s === 1 ? "Tenant" : "Payment"}
              </Text>
              {index < 1 && <View style={styles.stepLine} />}
            </View>
          ))}
        </View>

        {step === 1 ? renderStep1() : renderStep2()}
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
  stepper: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: "#fff",
    marginBottom: 16,
    borderRadius: 16,
    marginHorizontal: 16,
    marginTop: 12,
    borderWidth: 1,
    borderColor: "#f1f5f9",
  },
  stepWrapper: {
    flex: 1,
    alignItems: "center",
    flexDirection: "row",
  },
  stepCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#f1f5f9",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#e2e8f0",
  },
  stepCircleActive: {
    backgroundColor: "#0c2461",
    borderColor: "#0c2461",
  },
  stepNumber: {
    fontSize: 14,
    fontWeight: "700",
    color: "#64748b",
  },
  stepNumberActive: {
    color: "#fff",
  },
  stepLabel: {
    fontSize: 12,
    color: "#64748b",
    marginLeft: 8,
    fontWeight: "600",
  },
  stepLabelActive: {
    color: "#0c2461",
  },
  stepLine: {
    flex: 1,
    height: 2,
    backgroundColor: "#e2e8f0",
    marginHorizontal: 8,
  },

  stepContainer: {
    paddingHorizontal: 16,
  },

  card: {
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
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 16,
  },
  cardIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#0f172a",
  },

  label: {
    fontSize: 12,
    fontWeight: "600",
    color: "#475569",
    marginBottom: 6,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },

  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f8fafc",
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: "#e2e8f0",
    marginBottom: 14,
    height: 48,
  },
  inputWrapDisabled: {
    backgroundColor: "#f1f5f9",
    borderColor: "#e2e8f0",
  },
  inputPrefix: {
    paddingLeft: 14,
    fontSize: 15,
    fontWeight: "700",
    color: "#64748b",
  },
  input: {
    flex: 1,
    padding: 13,
    fontSize: 14,
    color: "#1e293b",
    height: 48,
  },
  helperText: {
    fontSize: 12,
    color: "#059669",
    marginTop: -10,
    marginBottom: 14,
    fontWeight: "500",
  },

  textAreaWrap: {
    backgroundColor: "#f8fafc",
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: "#e2e8f0",
    padding: 12,
    minHeight: 80,
  },
  textArea: {
    fontSize: 14,
    color: "#1e293b",
    lineHeight: 20,
  },

  dropdownField: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#f8fafc",
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: "#e2e8f0",
    paddingHorizontal: 14,
    height: 48,
  },
  dropdownFieldActive: {
    borderColor: "#234681",
    backgroundColor: "#f0f4ff",
  },
  dropdownFieldDisabled: {
    backgroundColor: "#f1f5f9",
  },
  dropdownValue: {
    fontSize: 14,
    color: "#1e293b",
    fontWeight: "600",
  },
  dropdownPlaceholder: {
    fontSize: 14,
    color: "#94a3b8",
  },
  dropdownMenu: {
    backgroundColor: "#fff",
    borderRadius: 12,
    marginTop: 6,
    borderWidth: 1.5,
    borderColor: "#e2e8f0",
    overflow: "hidden",
    shadowColor: "#0c2461",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  dropdownItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    height: 48,
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
  },
  dropdownItemLast: {
    borderBottomWidth: 0,
  },
  dropdownItemText: {
    fontSize: 14,
    color: "#1e293b",
    fontWeight: "500",
  },
  dropdownTenantPhoto: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  dropdownTenantAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  dropdownTenantAvatarText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "700",
  },
  selectedTenantPhoto: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  selectedTenantAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  selectedTenantAvatarText: {
    color: "#fff",
    fontSize: 11,
    fontWeight: "700",
  },
  modeItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  tenantInfo: {
    backgroundColor: "#f8fafc",
    borderRadius: 12,
    padding: 12,
    marginTop: -4,
    gap: 8,
  },
  tenantInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  tenantInfoText: {
    fontSize: 13,
    color: "#475569",
    fontWeight: "500",
  },

  statusCard: {
    padding: 14,
    borderRadius: 12,
    marginTop: 4,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  statusPaid: {
    backgroundColor: "#ecfdf5",
    borderColor: "#a7f3d0",
  },
  statusPending: {
    backgroundColor: "#fffbeb",
    borderColor: "#fde68a",
  },
  statusTitle: {
    fontWeight: "700",
    fontSize: 14,
    marginBottom: 2,
  },
  statusDetail: {
    fontSize: 12,
    color: "#475569",
  },
  pendingAmount: {
    fontWeight: "700",
    color: "#D97706",
  },
  statusText: {
    fontSize: 12,
    color: "#64748b",
  },

  summaryCard: {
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
  summaryHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 14,
  },
  summaryTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#0f172a",
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  lightText: {
    fontSize: 13,
    color: "#64748b",
    fontWeight: "500",
  },
  boldText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#0f172a",
  },
  divider: {
    height: 1,
    backgroundColor: "#f1f5f9",
    marginVertical: 12,
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  totalLabel: {
    fontSize: 15,
    fontWeight: "700",
    color: "#0f172a",
  },
  totalAmount: {
    fontSize: 20,
    fontWeight: "800",
    color: "#f97316",
    letterSpacing: -0.5,
  },

  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: 16,
    borderRadius: 14,
  },
  primaryBtnText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 15,
    letterSpacing: 0.3,
  },
  secondaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: 16,
    borderRadius: 14,
    backgroundColor: "#f1f5f9",
    marginRight: 12,
  },
  secondaryBtnText: {
    color: "#0c2461",
    fontWeight: "700",
    fontSize: 15,
  },
  buttonRow: {
    flexDirection: "row",
    gap: 0,
    marginBottom: 20,
  },
});
