import { showAlert } from "../../services/alertService";
import React, { useState } from "react";
import { View,
  Text,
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

export default function AddRoomScreen({ navigation }) {
  const [activeTab, setActiveTab] = useState("Rooms");
  const [loading, setLoading] = useState(false);

  const [roomNumber, setRoomNumber] = useState("");
  const [floor, setFloor] = useState("");
  const [type, setType] = useState("");
  const [beds, setBeds] = useState("");
  const [monthlyRent, setMonthlyRent] = useState("");
  const [dailyRent, setDailyRent] = useState("");
  const [rentType, setRentType] = useState("monthly");
  const [showTypeOptions, setShowTypeOptions] = useState(false);
  const [showFloorOptions, setShowFloorOptions] = useState(false);

  const roomTypes = [
    { label: "Single", capacity: 1 },
    { label: "Double", capacity: 2 },
    { label: "Triple", capacity: 3 },
    { label: "Four", capacity: 4 },
    { label: "Five", capacity: 5 },
    { label: "Six", capacity: 6 },
    { label: "Seven", capacity: 7 },
    { label: "Eight", capacity: 8 },
    { label: "Nine", capacity: 9 },
  ];

  const FLOOR_OPTIONS = [
    "Ground Floor",
    "1st Floor",
    "2nd Floor",
    "3rd Floor",
    "4th Floor",
    "5th Floor",
    "6th Floor",
    "7th Floor",
    "8th Floor",
    "9th Floor",
    "10th Floor",
  ];

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    navigation.navigate(tab);
  };

  const monthlyRevenue =
    monthlyRent && beds
      ? parseFloat(monthlyRent) * parseInt(beds)
      : 0;

  const dailyRevenue =
    dailyRent && beds ? parseFloat(dailyRent) * parseInt(beds) : 0;

  const selectRoomType = (item) => {
    setType(item.label);
    setBeds(String(item.capacity));
    setShowTypeOptions(false);
  };

  const validateForm = () => {
    if (!roomNumber.trim()) return "Room number is required";
    if (!type) return "Please select room type";
    if (!beds || isNaN(beds)) return "Invalid bed count";

    if (rentType === "monthly") {
      if (!monthlyRent || isNaN(monthlyRent) || parseFloat(monthlyRent) <= 0)
        return "Monthly rent amount is required";
    }

    if (rentType === "daily") {
      if (!dailyRent || isNaN(dailyRent) || parseFloat(dailyRent) <= 0)
        return "Daily rent amount is required";
    }

    return null;
  };

  const handleAddRoom = async () => {
    const error = validateForm();
    if (error) {
      showAlert("Validation Error", error);
      return;
    }

    try {
      setLoading(true);
      const hostelId = await getHostelId();

      await API.post("/rooms/add", {
        hostelId,
        roomNumber: roomNumber.trim(),
        floor: floor.trim() || undefined,
        type,
        capacity: parseInt(beds),
        rentType,
        monthlyRent: monthlyRent ? parseFloat(monthlyRent) : undefined,
        dailyRent: dailyRent ? parseFloat(dailyRent) : undefined,
        rentPerBed:
          rentType === "monthly"
            ? parseFloat(monthlyRent)
            : parseFloat(dailyRent),
      });

      showAlert("Success", "Room added successfully!", [
        {
          text: "OK",
          onPress: () => navigation.goBack(),
        },
      ]);

      setRoomNumber("");
      setFloor("");
      setType("");
      setBeds("");
      setMonthlyRent("");
      setDailyRent("");
      setRentType("monthly");
    } catch (err) {
      console.log(err);
      const message =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        "Failed to add room. Please try again.";
      showAlert("Error", message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <AppLayout
        title="Add New Room"
        activeTab={activeTab}
        onTabChange={handleTabChange}
        showBack={true}
        navigation={navigation}
      >
        <View
          style={{
            flex: 1,
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <ActivityIndicator size="large" color="#0c2461" />
          <Text style={{ marginTop: 10, color: "#64748b", fontSize: 14 }}>
            Adding Room...
          </Text>
        </View>
      </AppLayout>
    );
  }

  return (
    <AppLayout
      title="Add New Room"
      activeTab={activeTab}
      onTabChange={handleTabChange}
      showBack={true}
      navigation={navigation}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 40 }}
      >
        {/* ── ROOM INFORMATION ── */}
        <View style={styles.sectionHeader}>
          <View style={styles.sectionIcon}>
            <Ionicons name="home-outline" size={16} color="#0c2461" />
          </View>
          <Text style={styles.sectionTitle}>Room Information</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Room Number *</Text>
          <View style={styles.inputWrap}>
            <Ionicons
              name="hash-outline"
              size={16}
              color="#94a3b8"
              style={styles.inputIcon}
            />
            <TextInput
              placeholder="e.g. 101, A1, B-203"
              style={styles.input}
              value={roomNumber}
              onChangeText={setRoomNumber}
              placeholderTextColor="#94a3b8"
            />
          </View>

          <Text style={styles.label}>Floor Number</Text>
          <TouchableOpacity
            style={[
              styles.inputWrap,
              styles.dropdown,
              showFloorOptions && styles.dropdownActive,
            ]}
            onPress={() => setShowFloorOptions(!showFloorOptions)}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <Ionicons
                name="layers-outline"
                size={16}
                color="#94a3b8"
              />
              {floor ? (
                <Text style={{ fontSize: 14, color: "#1e293b", fontWeight: "600" }}>
                  {floor}
                </Text>
              ) : (
                <Text style={styles.placeholder}>Select floor</Text>
              )}
            </View>
            <Ionicons
              name={showFloorOptions ? "chevron-up" : "chevron-down"}
              size={18}
              color="#64748b"
            />
          </TouchableOpacity>

          {showFloorOptions && (
            <View style={styles.dropdownMenu}>
              {FLOOR_OPTIONS.map((item, index) => (
                <TouchableOpacity
                  key={item}
                  style={[
                    styles.dropdownItem,
                    index === FLOOR_OPTIONS.length - 1 &&
                      styles.dropdownItemLast,
                  ]}
                  onPress={() => {
                    setFloor(item);
                    setShowFloorOptions(false);
                  }}
                >
                  <View style={styles.dropdownItemLeft}>
                    <Ionicons
                      name="layers-outline"
                      size={16}
                      color="#64748b"
                    />
                    <Text style={styles.dropdownItemText}>{item}</Text>
                  </View>
                  {floor === item && (
                    <Ionicons name="checkmark" size={18} color="#0c2461" />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          )}

          <Text style={styles.label}>Room Type *</Text>
          <TouchableOpacity
            style={[
              styles.inputWrap,
              styles.dropdown,
              showTypeOptions && styles.dropdownActive,
            ]}
            onPress={() => setShowTypeOptions(!showTypeOptions)}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              {type ? (
                <View style={styles.selectedTypeChip}>
                  <Ionicons name="bed-outline" size={13} color="#0c2461" />
                  <Text style={styles.selectedTypeText}>{type}</Text>
                </View>
              ) : (
                <Text style={styles.placeholder}>Select room type</Text>
              )}
            </View>
            <Ionicons
              name={showTypeOptions ? "chevron-up" : "chevron-down"}
              size={18}
              color="#64748b"
            />
          </TouchableOpacity>

          {showTypeOptions && (
            <View style={styles.dropdownMenu}>
              {roomTypes.map((item, index) => (
                <TouchableOpacity
                  key={item.label}
                  style={[
                    styles.dropdownItem,
                    index === roomTypes.length - 1 &&
                      styles.dropdownItemLast,
                  ]}
                  onPress={() => selectRoomType(item)}
                >
                  <View style={styles.dropdownItemLeft}>
                    <Ionicons
                      name="bed-outline"
                      size={16}
                      color="#64748b"
                    />
                    <Text style={styles.dropdownItemText}>{item.label}</Text>
                  </View>
                  <Text style={styles.dropdownItemCap}>
                    {item.capacity} bed{item.capacity > 1 ? "s" : ""}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          <Text style={styles.label}>Total Beds *</Text>
          <View style={styles.inputWrap}>
            <Ionicons
              name="people-outline"
              size={16}
              color="#94a3b8"
              style={styles.inputIcon}
            />
            <TextInput
              placeholder="Auto-filled by room type"
              keyboardType="numeric"
              style={styles.input}
              value={beds}
              onChangeText={setBeds}
              placeholderTextColor="#94a3b8"
            />
          </View>
        </View>

        {/* ── PRICING ── */}
        <View style={styles.sectionHeader}>
          <View style={styles.sectionIcon}>
            <FontAwesome5 name="rupee-sign" size={14} color="#0c2461" />
          </View>
          <Text style={styles.sectionTitle}>Pricing</Text>
        </View>

        {/* Primary rent type selector */}
        <View style={styles.rentTypeCard}>
          <Text style={styles.rentTypeCardLabel}>Primary Pricing</Text>
          <Text style={styles.rentTypeCardSub}>
            Select which rent type is used for this room. Both rates will be saved.
          </Text>
          <View style={styles.rentTypeRow}>
            <TouchableOpacity
              style={[
                styles.rentTypeOption,
                rentType === "monthly" && styles.rentTypeActive,
              ]}
              onPress={() => setRentType("monthly")}
            >
              <View
                style={[
                  styles.rentTypeIconBox,
                  rentType === "monthly" && styles.rentTypeIconBoxActive,
                ]}
              >
                <Ionicons
                  name="calendar"
                  size={18}
                  color={rentType === "monthly" ? "#fff" : "#64748b"}
                />
              </View>
              <Text
                style={[
                  styles.rentTypeLabel,
                  rentType === "monthly" && styles.rentTypeLabelActive,
                ]}
              >
                Monthly
              </Text>
              <Text
                style={[
                  styles.rentTypeDesc,
                  rentType === "monthly" && styles.rentTypeDescActive,
                ]}
              >
                Per bed / month
              </Text>
              {rentType === "monthly" && (
                <View style={styles.rentTypeCheck}>
                  <Ionicons name="checkmark" size={10} color="#fff" />
                </View>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.rentTypeOption,
                rentType === "daily" && styles.rentTypeActive,
              ]}
              onPress={() => setRentType("daily")}
            >
              <View
                style={[
                  styles.rentTypeIconBox,
                  rentType === "daily" && styles.rentTypeIconBoxActive,
                ]}
              >
                <Ionicons
                  name="sunny"
                  size={18}
                  color={rentType === "daily" ? "#fff" : "#64748b"}
                />
              </View>
              <Text
                style={[
                  styles.rentTypeLabel,
                  rentType === "daily" && styles.rentTypeLabelActive,
                ]}
              >
                Daily
              </Text>
              <Text
                style={[
                  styles.rentTypeDesc,
                  rentType === "daily" && styles.rentTypeDescActive,
                ]}
              >
                Per bed / day
              </Text>
              {rentType === "daily" && (
                <View style={styles.rentTypeCheck}>
                  <Ionicons name="checkmark" size={10} color="#fff" />
                </View>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* ── BOTH RENT INPUTS ── */}
        <View style={styles.card}>
          {/* Monthly Rent */}
          <View style={styles.rentInputBlock}>
            <View style={styles.rentInputHeader}>
              <View style={styles.rentInputHeaderLeft}>
                <Ionicons name="calendar" size={14} color="#0c2461" />
                <Text style={styles.rentInputTitle}>Monthly Rent per Bed</Text>
              </View>
              {rentType === "monthly" ? (
                <View style={styles.primaryChip}>
                  <Text style={styles.primaryChipText}>PRIMARY</Text>
                </View>
              ) : (
                <View style={styles.optionalChip}>
                  <Text style={styles.optionalChipText}>OPTIONAL</Text>
                </View>
              )}
            </View>
            <View
              style={[
                styles.inputWrap,
                rentType === "monthly" && styles.inputWrapPrimary,
              ]}
            >
              <Text style={styles.inputPrefix}>₹</Text>
              <TextInput
                placeholder="e.g. 8000"
                keyboardType="numeric"
                style={styles.input}
                value={monthlyRent}
                onChangeText={setMonthlyRent}
                placeholderTextColor="#94a3b8"
              />
              <Text style={styles.inputSuffix}>/month</Text>
            </View>
          </View>

          {/* Daily Rent */}
          <View style={styles.rentInputBlock}>
            <View style={styles.rentInputHeader}>
              <View style={styles.rentInputHeaderLeft}>
                <Ionicons name="sunny" size={14} color="#ea580c" />
                <Text style={styles.rentInputTitle}>Daily Rent per Bed</Text>
              </View>
              {rentType === "daily" ? (
                <View style={styles.primaryChipDaily}>
                  <Text style={styles.primaryChipText}>PRIMARY</Text>
                </View>
              ) : (
                <View style={styles.optionalChip}>
                  <Text style={styles.optionalChipText}>OPTIONAL</Text>
                </View>
              )}
            </View>
            <View
              style={[
                styles.inputWrap,
                rentType === "daily" && styles.inputWrapPrimaryDaily,
              ]}
            >
              <Text style={styles.inputPrefix}>₹</Text>
              <TextInput
                placeholder="e.g. 500"
                keyboardType="numeric"
                style={styles.input}
                value={dailyRent}
                onChangeText={setDailyRent}
                placeholderTextColor="#94a3b8"
              />
              <Text style={styles.inputSuffix}>/day</Text>
            </View>

            {/* Auto conversion hint */}
            {dailyRent && (
              <View style={styles.conversionHint}>
                <Ionicons
                  name="swap-horizontal"
                  size={13}
                  color="#f97316"
                />
                <Text style={styles.conversionText}>
                  ≈ ₹{(parseFloat(dailyRent) * 30).toLocaleString("en-IN")}/month
                  per bed (×30 days)
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* ── REVENUE PROJECTION ── */}
        <View style={styles.projectionCard}>
          <View style={styles.projectionHeader}>
            <View style={styles.projectionIconBox}>
              <Ionicons name="trending-up" size={16} color="#fff" />
            </View>
            <Text style={styles.projectionTitle}>Revenue Projection</Text>
          </View>

          <View style={styles.projectionBody}>
            {/* Monthly */}
            <View style={styles.projSectionLabel}>
              <Ionicons name="calendar" size={12} color="#0c2461" />
              <Text style={styles.projSectionLabelText}>Monthly</Text>
              {rentType === "monthly" && (
                <View style={styles.projPrimaryDot}>
                  <Text style={styles.projPrimaryDotText}>Primary</Text>
                </View>
              )}
            </View>
            <View style={styles.projRow}>
              <Text style={styles.projLabel}>Rent per Bed</Text>
              <Text style={styles.projValue}>
                ₹{(parseFloat(monthlyRent) || 0).toLocaleString("en-IN")}
                <Text style={styles.projUnit}>/mo</Text>
              </Text>
            </View>
            {monthlyRent && beds && (
              <View style={styles.projTotalRow}>
                <View>
                  <Text style={styles.projTotalLabel}>
                    Monthly Revenue (if full)
                  </Text>
                  <Text style={styles.projTotalSub}>
                    {beds} beds × ₹
                    {parseFloat(monthlyRent).toLocaleString("en-IN")}
                  </Text>
                </View>
                <Text style={styles.projTotalValue}>
                  ₹{monthlyRevenue.toLocaleString("en-IN")}
                </Text>
              </View>
            )}

            {/* Divider */}
            {(monthlyRent || dailyRent) && (
              <View style={styles.projDivider} />
            )}

            {/* Daily */}
            <View style={styles.projSectionLabel}>
              <Ionicons name="sunny" size={12} color="#ea580c" />
              <Text style={styles.projSectionLabelText}>Daily</Text>
              {rentType === "daily" && (
                <View style={styles.projPrimaryDotDaily}>
                  <Text style={styles.projPrimaryDotText}>Primary</Text>
                </View>
              )}
            </View>
            <View style={styles.projRow}>
              <Text style={styles.projLabel}>Rent per Bed</Text>
              <Text style={styles.projValue}>
                ₹{(parseFloat(dailyRent) || 0).toLocaleString("en-IN")}
                <Text style={styles.projUnit}>/day</Text>
              </Text>
            </View>
            {dailyRent && beds && (
              <View style={styles.projTotalRow}>
                <View>
                  <Text style={styles.projTotalLabel}>
                    Daily Revenue (if full)
                  </Text>
                  <Text style={styles.projTotalSub}>
                    {beds} beds × ₹
                    {parseFloat(dailyRent).toLocaleString("en-IN")}
                  </Text>
                </View>
                <Text style={styles.projTotalValueDaily}>
                  ₹{dailyRevenue.toLocaleString("en-IN")}
                </Text>
              </View>
            )}

            {dailyRent && (
              <View style={styles.projMonthlyEst}>
                <Ionicons
                  name="information-circle-outline"
                  size={13}
                  color="#64748b"
                />
                <Text style={styles.projMonthlyEstText}>
                  Daily est. monthly: ₹
                  {(dailyRevenue * 30).toLocaleString("en-IN")} (×30 days)
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* ── SUBMIT BUTTON ── */}
        <TouchableOpacity onPress={handleAddRoom} activeOpacity={0.85}>
          <LinearGradient
            colors={PRIMARY_GRADIENT}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.addBtn}
          >
            <Ionicons name="add-circle" size={18} color="#fff" />
            <Text style={styles.addText}>Add Room</Text>
          </LinearGradient>
        </TouchableOpacity>
      </ScrollView>
    </AppLayout>
  );
}

const styles = StyleSheet.create({
  /* =========================
  SECTION HEADER
  ========================= */

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
    marginTop: 6,
  },

  sectionIcon: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: "#f0f4ff",
    alignItems: "center",
    justifyContent: "center",
  },

  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#0f172a",
  },

  /* =========================
  CARD
  ========================= */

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
  },

  inputWrapPrimary: {
    borderColor: "#234681",
    backgroundColor: "#f0f4ff",
  },

  inputWrapPrimaryDaily: {
    borderColor: "#ea580c",
    backgroundColor: "#fff7ed",
  },

  inputIcon: {
    paddingLeft: 14,
  },

  input: {
    flex: 1,
    padding: 13,
    fontSize: 14,
    color: "#1e293b",
  },

  placeholder: {
    color: "#94a3b8",
    fontSize: 14,
  },

  inputPrefix: {
    paddingLeft: 14,
    fontSize: 15,
    fontWeight: "700",
    color: "#64748b",
  },

  inputSuffix: {
    paddingRight: 14,
    fontSize: 12,
    color: "#94a3b8",
    fontWeight: "500",
  },

  /* =========================
  DROPDOWN
  ========================= */

  dropdown: {
    paddingRight: 14,
    height: 48,
  },

  dropdownActive: {
    borderColor: "#234681",
    backgroundColor: "#f0f4ff",
  },

  selectedTypeChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#f0f4ff",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },

  selectedTypeText: {
    fontSize: 14,
    color: "#0f172a",
    fontWeight: "600",
  },

  dropdownMenu: {
    backgroundColor: "#fff",
    borderRadius: 12,
    marginBottom: 14,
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

  dropdownItemLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  dropdownItemText: {
    fontSize: 14,
    color: "#1e293b",
    fontWeight: "500",
  },

  dropdownItemCap: {
    fontSize: 12,
    color: "#94a3b8",
    fontWeight: "500",
  },

  /* =========================
  RENT TYPE SELECTOR
  ========================= */

  rentTypeCard: {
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

  rentTypeCardLabel: {
    fontSize: 15,
    fontWeight: "700",
    color: "#0f172a",
    marginBottom: 4,
  },

  rentTypeCardSub: {
    fontSize: 12,
    color: "#94a3b8",
    marginBottom: 14,
    lineHeight: 16,
  },

  rentTypeRow: {
    flexDirection: "row",
    gap: 12,
  },

  rentTypeOption: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 16,
    paddingHorizontal: 10,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: "#e2e8f0",
    backgroundColor: "#f8fafc",
    position: "relative",
    gap: 4,
  },

  rentTypeActive: {
    borderColor: "#0c2461",
    backgroundColor: "#f0f4ff",
    shadowColor: "#0c2461",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },

  rentTypeIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#f1f5f9",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },

  rentTypeIconBoxActive: {
    backgroundColor: "#0c2461",
  },

  rentTypeLabel: {
    fontSize: 14,
    fontWeight: "700",
    color: "#475569",
  },

  rentTypeLabelActive: {
    color: "#0f172a",
  },

  rentTypeDesc: {
    fontSize: 11,
    color: "#94a3b8",
    fontWeight: "500",
  },

  rentTypeDescActive: {
    color: "#64748b",
  },

  rentTypeCheck: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#0c2461",
    alignItems: "center",
    justifyContent: "center",
  },

  /* =========================
  RENT INPUTS
  ========================= */

  rentInputBlock: {
    marginBottom: 18,
  },

  rentInputHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 6,
  },

  rentInputHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },

  rentInputTitle: {
    fontSize: 13,
    fontWeight: "600",
    color: "#1e293b",
  },

  primaryChip: {
    backgroundColor: "#0c2461",
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 6,
  },

  primaryChipDaily: {
    backgroundColor: "#ea580c",
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 6,
  },

  primaryChipText: {
    fontSize: 9,
    fontWeight: "700",
    color: "#fff",
    letterSpacing: 0.5,
  },

  optionalChip: {
    backgroundColor: "#e2e8f0",
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 6,
  },

  optionalChipText: {
    fontSize: 9,
    fontWeight: "700",
    color: "#64748b",
    letterSpacing: 0.5,
  },

  /* =========================
  CONVERSION HINT
  ========================= */

  conversionHint: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#fff7ed",
    borderWidth: 1,
    borderColor: "#fdba74",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: -8,
    marginBottom: 2,
  },

  conversionText: {
    fontSize: 12,
    color: "#9a3412",
    fontWeight: "500",
    flex: 1,
  },

  /* =========================
  REVENUE PROJECTION
  ========================= */

  projectionCard: {
    backgroundColor: "#fff",
    borderRadius: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#f1f5f9",
    overflow: "hidden",
    shadowColor: "#0c2461",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },

  projectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
  },

  projectionIconBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: "#0c2461",
    alignItems: "center",
    justifyContent: "center",
  },

  projectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#0f172a",
  },

  projectionBody: {
    padding: 16,
  },

  projSectionLabel: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 8,
  },

  projSectionLabelText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#334155",
  },

  projPrimaryDot: {
    backgroundColor: "#e0e7ff",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    marginLeft: 6,
  },

  projPrimaryDotDaily: {
    backgroundColor: "#ffedd5",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    marginLeft: 6,
  },

  projPrimaryDotText: {
    fontSize: 9,
    fontWeight: 700,
    color: "#234681",
    letterSpacing: 0.3,
  },

  projRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 5,
  },

  projLabel: {
    fontSize: 13,
    color: "#64748b",
    fontWeight: "500",
  },

  projValue: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1e293b",
  },

  projUnit: {
    fontSize: 11,
    color: "#94a3b8",
    fontWeight: "400",
  },

  projDivider: {
    height: 1,
    backgroundColor: "#f1f5f9",
    marginVertical: 14,
  },

  projTotalRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
  },

  projTotalLabel: {
    fontSize: 14,
    fontWeight: "700",
    color: "#0f172a",
  },

  projTotalSub: {
    fontSize: 11,
    color: "#94a3b8",
    marginTop: 2,
  },

  projTotalValue: {
    fontSize: 20,
    fontWeight: "800",
    color: "#f97316",
    letterSpacing: -0.5,
  },

  projTotalValueDaily: {
    fontSize: 20,
    fontWeight: "800",
    color: "#ea580c",
    letterSpacing: -0.5,
  },

  projMonthlyEst: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
  },

  projMonthlyEstText: {
    fontSize: 12,
    color: "#64748b",
    fontWeight: "500",
  },

  /* =========================
  SUBMIT BUTTON
  ========================= */

  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: 16,
    borderRadius: 14,
    marginBottom: 10,
  },

  addText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 15,
    letterSpacing: 0.3,
  },
});