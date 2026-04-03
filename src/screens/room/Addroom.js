import React, { useState } from "react";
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
import { Ionicons } from "@expo/vector-icons";
import AppLayout from "../../layout/AppLayout";
import API from "../../services/api";
import { getPgId } from "../../helper/pgHelper";

export default function AddRoomScreen({ navigation }) {
  const [activeTab, setActiveTab] = useState("Rooms");
  const [loading, setLoading] = useState(false);

  const [roomNumber, setRoomNumber] = useState("");
  const [floor, setFloor] = useState("");
  const [type, setType] = useState("");
  const [beds, setBeds] = useState("");
  const [rent, setRent] = useState("");
  const [showTypeOptions, setShowTypeOptions] = useState(false);

  const roomTypes = [
    { label: "Single", capacity: 1 },
    { label: "Double", capacity: 2 },
    { label: "Triple", capacity: 3 },
    { label: "Four", capacity: 4 },

  ];

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    navigation.navigate(tab);
  };

  const monthlyRevenue =
    rent && beds ? parseFloat(rent) * parseInt(beds) : 0;

  const selectRoomType = (item) => {
    setType(item.label);
    setBeds(String(item.capacity));
    setShowTypeOptions(false);
  };

  const validateForm = () => {
    if (!roomNumber.trim()) return "Room number is required";
    if (!type) return "Please select room type";
    if (!beds || isNaN(beds)) return "Invalid bed count";
    if (!rent || isNaN(rent)) return "Invalid rent amount";
    return null;
  };

  const handleAddRoom = async () => {
    const error = validateForm();
    if (error) {
      Alert.alert("Validation Error", error);
      return;
    }

    try {
      setLoading(true);
      const pgId = await getPgId();
      
      await API.post("/rooms/add", {
        pgId,
        roomNumber: roomNumber.trim(),
        type,
        capacity: parseInt(beds),
        rentPerBed: parseFloat(rent),
      });

      Alert.alert("Success ✅", "Room added successfully!", [
        {
          text: "OK",
          onPress: () => navigation.goBack(),
        },
      ]);

      setRoomNumber("");
      setFloor("");
      setType("");
      setBeds("");
      setRent("");

    } catch (err) {
      console.log(err);
      Alert.alert("Error", "Failed to add room. Please try again.");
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
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          <ActivityIndicator size="large" color="#1a1a4e" />
          <Text style={{ marginTop: 10 }}>Adding Room...</Text>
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
      >
        <Text style={styles.sectionTitle}>Room Information</Text>

        <TextInput
          placeholder="Room Number"
          style={styles.input}
          value={roomNumber}
          onChangeText={setRoomNumber}
          placeholderTextColor={'black'}

        />

        <TextInput
          placeholder="Floor Number (Optional)"
          style={styles.input}
          value={floor}
          onChangeText={setFloor}
          placeholderTextColor={'black'}

        />

        <Text style={styles.label}>Room Type</Text>

        <TouchableOpacity
          style={styles.dropdown}
          onPress={() => setShowTypeOptions(!showTypeOptions)}
        >
          <Text style={{ color: type ? "#000" : "#9CA3AF" }}>
            {type || "Select room type"}
          </Text>
          <Ionicons
            name={showTypeOptions ? "chevron-up" : "chevron-down"}
            size={18}
            color="#6B7280"
          />
        </TouchableOpacity>

        {showTypeOptions && (
          <View style={styles.dropdownMenu}>
            {roomTypes.map((item) => (
              <TouchableOpacity
                key={item.label}
                style={styles.dropdownItem}
                onPress={() => selectRoomType(item)}
              >
                <Text>{item.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        <TextInput
          placeholder="Total Beds"
          keyboardType="numeric"
          style={styles.input}
          value={beds}
          onChangeText={setBeds}
          placeholderTextColor={'black'}

        />

        <Text style={styles.sectionTitle}>Pricing</Text>

        <TextInput
          placeholder="Rent per Bed (₹)"
          keyboardType="numeric"
          style={styles.input}
          value={rent}
          onChangeText={setRent}
          placeholderTextColor={'black'}

        />

        <View style={styles.projectionCard}>
          <Text style={styles.projectionTitle}>Revenue Projection</Text>

          <View style={styles.rowBetween}>
            <Text style={styles.lightText}>Rent per Bed</Text>
            <Text style={styles.boldText}>₹{rent || 0}</Text>
          </View>

          <View style={styles.rowBetween}>
            <Text style={styles.lightText}>Total Beds</Text>
            <Text style={styles.boldText}>{beds || 0}</Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.rowBetween}>
            <Text style={styles.revenueLabel}>
              Monthly Revenue (if full)
            </Text>
            <Text style={styles.revenueValue}>
              ₹{monthlyRevenue}
            </Text>
          </View>
        </View>

        <TouchableOpacity style={styles.addBtn} onPress={handleAddRoom}>
          <Text style={styles.addText}>Add Room</Text>
        </TouchableOpacity>
      </ScrollView>
    </AppLayout>
  );
}

const styles = StyleSheet.create({
  sectionTitle: {
    fontWeight: "600",
    marginBottom: 12,
    marginTop: 8,
  },

  label: {
    fontSize: 12,
    color: "#6B7280",
    marginBottom: 6,
  },

  input: {
    backgroundColor: "#F3F4F6",
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
  },

  dropdown: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#F3F4F6",
    borderRadius: 14,
    padding: 14,
  },

  dropdownMenu: {
    backgroundColor: "#fff",
    borderRadius: 12,
    marginVertical: 10,
    elevation: 4,
  },

  dropdownItem: {
    padding: 14,
    borderBottomWidth: 0.5,
    borderColor: "#E5E7EB",
  },

  projectionCard: {
    backgroundColor: "#EEF2FF",
    padding: 16,
    borderRadius: 16,
    marginBottom: 20,
  },

  projectionTitle: {
    fontWeight: "600",
    marginBottom: 12,
  },

  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
  },

  lightText: {
    fontSize: 12,
    color: "#6B7280",
  },

  boldText: {
    fontWeight: "600",
  },

  divider: {
    height: 1,
    backgroundColor: "#D1D5DB",
    marginVertical: 10,
  },

  revenueLabel: {
    fontWeight: "600",
  },

  revenueValue: {
    fontWeight: "700",
    color: "#1a1a4e",
  },

  addBtn: {
    backgroundColor: "#1a1a4e",
    padding: 16,
    borderRadius: 16,
    alignItems: "center",
    marginBottom: 40,
  },

  addText: {
    color: "#fff",
    fontWeight: "600",
  },
});