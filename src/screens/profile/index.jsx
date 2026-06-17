import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  TextInput,
  ActivityIndicator,
  Modal,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  RefreshControl,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Picker } from "@react-native-picker/picker";
import { useFocusEffect } from "@react-navigation/native";
import * as ImagePicker from "expo-image-picker";
import * as FileSystem from "expo-file-system/legacy";
import AppLayout from "../../layout/AppLayout";
import { PRIMARY_GRADIENT } from "../../helper/color";
import API from "../../services/api";

const F = {
  regular: { fontFamily: "Poppins_400Regular" },
  medium: { fontFamily: "Poppins_500Medium" },
  semibold: { fontFamily: "Poppins_600SemiBold" },
  bold: { fontFamily: "Poppins_700Bold" },
  extrabold: { fontFamily: "Poppins_800ExtraBold" },
};

export default function ProfileScreen({ navigation }) {
  const [activeTab, setActiveTab] = useState("Profile");
  const [owner, setOwner] = useState(null);
  const [pg, setPg] = useState([]);
  const [selectedPG, setSelectedPG] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editAltPhone, setEditAltPhone] = useState("");
  const [editAddress, setEditAddress] = useState("");
  const [saving, setSaving] = useState(false);

  const [pgEditModalVisible, setPgEditModalVisible] = useState(false);
  const [editPgName, setEditPgName] = useState("");
  const [editPgAddress, setEditPgAddress] = useState("");
  const [editRentalType, setEditRentalType] = useState("long_term");
  const [editLongSingle, setEditLongSingle] = useState("");
  const [editLongDouble, setEditLongDouble] = useState("");
  const [editLongTriple, setEditLongTriple] = useState("");
  const [editShortSingle, setEditShortSingle] = useState("");
  const [editShortDouble, setEditShortDouble] = useState("");
  const [editShortTriple, setEditShortTriple] = useState("");
  const [savingPg, setSavingPg] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    navigation.navigate(tab);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const ownerData = await AsyncStorage.getItem("owner");
      const pgsData = await AsyncStorage.getItem("pgs");
      const currentPgId = await AsyncStorage.getItem("pg_id");

      if (ownerData) {
        const parsed = JSON.parse(ownerData);
        setOwner(parsed);
        setEditName(parsed.name || "");
        setEditEmail(parsed.email || "");
        setEditPhone(parsed.phone || "");
        setEditAltPhone(parsed.altPhone || "");
        setEditAddress(parsed.address || "");
      }

      if (pgsData) {
        const parsed = JSON.parse(pgsData);
        setPg(parsed);
        const current = parsed.find((p) => p._id === currentPgId) || parsed[0];
        setSelectedPG(current);
      }
    } catch (err) {
      console.log("Load data error:", err);
    } finally {
      setLoading(false);
    }
  };

  const openEditModal = () => {
    setEditName(owner?.name || "");
    setEditEmail(owner?.email || "");
    setEditPhone(owner?.phone || "");
    setEditAltPhone(owner?.altPhone || "");
    setEditAddress(owner?.address || "");
    setEditModalVisible(true);
  };

  const openPgEditModal = () => {
    if (!selectedPG) return;
    setEditPgName(selectedPG.name || "");
    setEditPgAddress(selectedPG.address || "");
    setEditRentalType(selectedPG.rentalType || "long_term");
    setEditLongSingle(String(selectedPG.longTermRent?.single || ""));
    setEditLongDouble(String(selectedPG.longTermRent?.double || ""));
    setEditLongTriple(String(selectedPG.longTermRent?.triple || ""));
    setEditShortSingle(String(selectedPG.shortTermRent?.single || ""));
    setEditShortDouble(String(selectedPG.shortTermRent?.double || ""));
    setEditShortTriple(String(selectedPG.shortTermRent?.triple || ""));
    setPgEditModalVisible(true);
  };

  const savePgDetails = async () => {
    if (!selectedPG) return;

    try {
      setSavingPg(true);
      const longTermRent = {
        single: parseFloat(editLongSingle) || 0,
        double: parseFloat(editLongDouble) || 0,
        triple: parseFloat(editLongTriple) || 0,
      };
      const shortTermRent = {
        single: parseFloat(editShortSingle) || 0,
        double: parseFloat(editShortDouble) || 0,
        triple: parseFloat(editShortTriple) || 0,
      };

      const res = await API.put(`/pg/${selectedPG._id}`, {
        name: editPgName.trim(),
        address: editPgAddress.trim(),
        rentalType: editRentalType,
        longTermRent,
        shortTermRent,
      });

      if (res.data?.success) {
        const updatedPG = { ...selectedPG, ...res.data.data };
        const updatedPGs = pg.map((p) =>
          p._id === selectedPG._id ? { ...p, ...updatedPG } : p
        );
        setPg(updatedPGs);
        setSelectedPG(updatedPG);
        await AsyncStorage.setItem("pgs", JSON.stringify(updatedPGs));
        setPgEditModalVisible(false);
        Alert.alert("Success", "PG details updated successfully");
      }
    } catch (err) {
      console.log("Save PG error:", err);
      Alert.alert("Error", "Failed to update PG details");
    } finally {
      setSavingPg(false);
    }
  };

  const requestImagePermissions = async () => {
    const cameraPerm = await ImagePicker.requestCameraPermissionsAsync();
    const galleryPerm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!cameraPerm.granted || !galleryPerm.granted) {
      Alert.alert("Permission Required", "Camera & Gallery access needed to upload logo.");
      return false;
    }
    return true;
  };

  const pickLogoImage = async (fromCamera = false) => {
    if (!selectedPG) return;
    const granted = await requestImagePermissions();
    if (!granted) return;

    try {
      setUploadingLogo(true);
      const pickerOptions = {
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.7,
        allowsEditing: true,
        aspect: [1, 1],
      };
      const result = fromCamera
        ? await ImagePicker.launchCameraAsync(pickerOptions)
        : await ImagePicker.launchImageLibraryAsync(pickerOptions);

      if (result.canceled || !result.assets?.[0]?.uri) {
        setUploadingLogo(false);
        return;
      }

      const uri = result.assets[0].uri;
      const base64 = await FileSystem.readAsStringAsync(uri, { encoding: "base64" });
      const mimeType = result.assets[0].mimeType || "image/jpeg";
      const dataUri = `data:${mimeType};base64,${base64}`;

      const res = await API.put(`/pg/${selectedPG._id}`, { logo: dataUri });

      if (res.data?.success) {
        const updatedPG = { ...selectedPG, ...res.data.data };
        const updatedPGs = pg.map((p) =>
          p._id === selectedPG._id ? { ...p, ...updatedPG } : p
        );
        setPg(updatedPGs);
        setSelectedPG(updatedPG);
        await AsyncStorage.setItem("pgs", JSON.stringify(updatedPGs));
        Alert.alert("Success", "PG logo updated successfully");
      }
    } catch (err) {
      console.log("Upload logo error:", err);
      Alert.alert("Error", "Failed to upload PG logo");
    } finally {
      setUploadingLogo(false);
    }
  };

  const showLogoOptions = () => {
    Alert.alert("Update PG Logo", "Choose an option", [
      { text: "Camera", onPress: () => pickLogoImage(true) },
      { text: "Gallery", onPress: () => pickLogoImage(false) },
      { text: "Cancel", style: "cancel" },
    ]);
  };

  const saveProfile = async () => {
    if (!editName.trim()) {
      Alert.alert("Error", "Name is required");
      return;
    }

    try {
      setSaving(true);
      const res = await API.put(`/pg-owner/${owner.id}`, {
        name: editName.trim(),
        email: editEmail.trim() || undefined,
        phone: editPhone.trim() || undefined,
        altPhone: editAltPhone.trim() || undefined,
        address: editAddress.trim() || undefined,
      });

      if (res.data?.success) {
        const updatedOwner = { ...owner, ...res.data.data };
        await AsyncStorage.setItem("owner", JSON.stringify(updatedOwner));
        setOwner(updatedOwner);
        setEditModalVisible(false);
        Alert.alert("Success", "Profile updated successfully");
      }
    } catch (err) {
      console.log("Save profile error:", err);
      Alert.alert("Error", "Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  const logout = async () => {
    await AsyncStorage.clear();
    navigation.replace("Login");
  };

  const getRentalLabel = (type) => {
    switch (type) {
      case "long_term":
        return "Long Term Only";
      case "short_term":
        return "Short Term Only";
      case "both":
        return "Long & Short Term";
      default:
        return "Long Term";
    }
  };

  if (loading) {
    return (
      <AppLayout title="Profile" navigation={navigation} showBack={true} hideBottom>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#1a1a4e" />
        </View>
      </AppLayout>
    );
  }

  if (!owner) return null;

  return (
    <AppLayout
      title="Profile"
      activeTab={activeTab}
      onTabChange={handleTabChange}
      navigation={navigation}
      showBack={true}
      hideBottom
    >
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.container} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#1a1a4e"]} />}>
        {/* ══════════ PROFILE HEADER ══════════ */}
        <LinearGradient colors={PRIMARY_GRADIENT} style={styles.header} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
          <View style={styles.headerDecor1} />
          <View style={styles.headerDecor2} />

          <View style={styles.headerTopRow}>
            <View style={styles.avatar}>
              <Text style={[styles.avatarText, F.bold]}>{owner.name?.slice(0, 2).toUpperCase()}</Text>
            </View>
            <TouchableOpacity style={styles.editBtn} onPress={openEditModal}>
              <Ionicons name="create-outline" size={18} color="#1a1a4e" />
            </TouchableOpacity>
          </View>

          <Text style={[styles.name, F.extrabold]}>{owner.name}</Text>
          <View style={styles.infoRow}>
            {owner.phone && (
              <View style={styles.infoPill}>
                <Ionicons name="call-outline" size={12} color="rgba(255,255,255,0.8)" />
                <Text style={[styles.infoPillText, F.medium]}>{owner.phone}</Text>
              </View>
            )}
            {owner.email && (
              <View style={styles.infoPill}>
                <Ionicons name="mail-outline" size={12} color="rgba(255,255,255,0.8)" />
                <Text style={[styles.infoPillText, F.medium]} numberOfLines={1}>
                  {owner.email}
                </Text>
              </View>
            )}
          </View>
          {owner.address ? (
            <View style={styles.addressRow}>
              <Ionicons name="location-outline" size={12} color="rgba(255,255,255,0.7)" />
              <Text style={[styles.addressText, F.regular]} numberOfLines={1}>
                {owner.address}
              </Text>
            </View>
          ) : null}
        </LinearGradient>

        {/* ══════════ STATS CARDS ══════════ */}
        <View style={styles.statsRow}>
          <StatCard icon="business-outline" value={pg.length} label="Total PGs" color="#1a1a4e" bg="#EFF6FF" />
          <StatCard
            icon="checkmark-circle-outline"
            value={pg.filter((p) => p.isVerified).length}
            label="Verified"
            color="#10B981"
            bg="#F0FDF4"
          />
        </View>

        {/* ══════════ PG SELECTOR ══════════ */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <View style={[styles.sectionIconBox, { backgroundColor: "#F0FDF4" }]}>
              <Ionicons name="swap-horizontal-outline" size={18} color="#10B981" />
            </View>
            <Text style={[styles.sectionTitle, F.bold]}>Switch PG</Text>
          </View>

          <View style={styles.pickerWrapper}>
            <Picker
              selectedValue={selectedPG?._id || ""}
              onValueChange={(value) => {
                const found = pg.find((p) => p._id === value);
                setSelectedPG(found);
                if (found) AsyncStorage.setItem("pg_id", found._id);
              }}
              style={styles.picker}
            >
              <Picker.Item label="Select PG" value="" />
              {pg.map((item) => (
                <Picker.Item key={item._id} label={item.name} value={item._id} />
              ))}
            </Picker>
          </View>
        </View>

        {/* ══════════ PG DETAILS ══════════ */}
        {selectedPG && (
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <View style={[styles.sectionIconBox, { backgroundColor: "#EFF6FF" }]}>
                <Ionicons name="home-outline" size={18} color="#1a1a4e" />
              </View>
              <Text style={[styles.sectionTitle, F.bold]}>PG Details</Text>
              <TouchableOpacity style={styles.sectionEditBtn} onPress={openPgEditModal}>
                <Ionicons name="create-outline" size={16} color="#1a1a4e" />
              </TouchableOpacity>
            </View>

            {/* PG LOGO */}
            <TouchableOpacity
              style={styles.logoContainer}
              onPress={showLogoOptions}
              disabled={uploadingLogo}
              activeOpacity={0.85}
            >
              {uploadingLogo ? (
                <ActivityIndicator size="small" color="#1a1a4e" />
              ) : selectedPG.logo ? (
                <Image source={{ uri: selectedPG.logo }} style={styles.logoImage} />
              ) : (
                <View style={styles.logoPlaceholder}>
                  <Ionicons name="business-outline" size={34} color="#9CA3AF" />
                </View>
              )}
              <View style={styles.logoEditBadge}>
                <Ionicons name="camera-outline" size={12} color="#fff" />
              </View>
            </TouchableOpacity>
            <Text style={[styles.logoHint, F.medium]}>Tap to change PG logo</Text>

            {/* INFO ROWS */}
            <View style={styles.infoGrid}>
              <InfoRow icon="home-outline" label="PG Name" value={selectedPG.name} />
              <InfoRow icon="location-outline" label="Address" value={selectedPG.address || "Not provided"} />
              <InfoRow icon="bed-outline" label="Total Rooms" value={String(selectedPG.totalRooms || "N/A")} />
              <InfoRow icon="time-outline" label="Rental Type" value={getRentalLabel(selectedPG.rentalType)} />
            </View>

            {/* RENT PRICING */}
            {selectedPG.longTermRent && (
              <View style={styles.pricingSection}>
                <Text style={[styles.pricingTitle, F.semibold]}>
                  <Ionicons name="calendar-outline" size={14} color="#1a1a4e" /> Monthly Rent
                </Text>
                <View style={styles.pricingRow}>
                  <PricingPill label="Single" value={selectedPG.longTermRent.single || 0} />
                  <PricingPill label="Double" value={selectedPG.longTermRent.double || 0} />
                  <PricingPill label="Triple" value={selectedPG.longTermRent.triple || 0} />
                </View>
              </View>
            )}

            {selectedPG.shortTermRent &&
              (selectedPG.shortTermRent.single > 0 ||
                selectedPG.shortTermRent.double > 0 ||
                selectedPG.shortTermRent.triple > 0) && (
                <View style={styles.pricingSection}>
                  <Text style={[styles.pricingTitle, F.semibold]}>
                    <Ionicons name="sunny-outline" size={14} color="#1a1a4e" /> Daily Rent
                  </Text>
                  <View style={styles.pricingRow}>
                    <PricingPill label="Single" value={selectedPG.shortTermRent.single || 0} />
                    <PricingPill label="Double" value={selectedPG.shortTermRent.double || 0} />
                    <PricingPill label="Triple" value={selectedPG.shortTermRent.triple || 0} />
                  </View>
                </View>
              )}

            {/* QR CODE */}
            {selectedPG.qrCode && (
              <View style={styles.qrSection}>
                <Text style={[styles.pricingTitle, F.semibold]}>
                  <Ionicons name="qr-code-outline" size={14} color="#1a1a4e" /> Check-in QR
                </Text>
                <View style={styles.qrContainer}>
                  <Image source={{ uri: selectedPG.qrCode }} style={styles.qr} />
                </View>
              </View>
            )}
          </View>
        )}

        {/* ══════════ LOGOUT ══════════ */}
        <TouchableOpacity style={styles.logoutBtn} onPress={logout} activeOpacity={0.85}>
          <Ionicons name="log-out-outline" size={20} color="#EF4444" />
          <Text style={[styles.logoutText, F.semibold]}>Logout</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* ══════════ EDIT PROFILE MODAL ══════════ */}
      <Modal visible={editModalVisible} animationType="slide" transparent>
        <View style={styles.modalContainer}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, F.bold]}>Edit Profile</Text>
              <TouchableOpacity style={styles.modalCloseBtn} onPress={() => setEditModalVisible(false)}>
                <Ionicons name="close" size={20} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <InputField label="Name *" value={editName} onChangeText={setEditName} placeholder="Enter name" />
              <InputField
                label="Phone"
                value={editPhone}
                onChangeText={setEditPhone}
                placeholder="Enter phone"
                keyboardType="phone-pad"
              />
              <InputField
                label="Email"
                value={editEmail}
                onChangeText={setEditEmail}
                placeholder="Enter email"
                keyboardType="email-address"
                autoCapitalize="none"
              />
              <InputField
                label="Alt Phone"
                value={editAltPhone}
                onChangeText={setEditAltPhone}
                placeholder="Enter alternate phone"
                keyboardType="phone-pad"
              />
              <InputField
                label="Address"
                value={editAddress}
                onChangeText={setEditAddress}
                placeholder="Enter address"
                multiline
                numberOfLines={3}
                textArea
              />

              <TouchableOpacity style={styles.saveBtn} onPress={saveProfile} disabled={saving}>
                {saving ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={[styles.saveBtnText, F.semibold]}>Save Changes</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ══════════ EDIT PG MODAL ══════════ */}
      <Modal visible={pgEditModalVisible} animationType="slide" transparent>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.modalContainer}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, F.bold]}>Edit PG Details</Text>
              <TouchableOpacity style={styles.modalCloseBtn} onPress={() => setPgEditModalVisible(false)}>
                <Ionicons name="close" size={20} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <InputField label="PG Name" value={editPgName} onChangeText={setEditPgName} placeholder="Enter PG name" />
              <InputField
                label="Address"
                value={editPgAddress}
                onChangeText={setEditPgAddress}
                placeholder="Enter address"
                multiline
                numberOfLines={2}
                textArea
              />

              <Text style={[styles.inputLabel, F.medium]}>Rental Type</Text>
              <View style={styles.pickerWrapper}>
                <Picker selectedValue={editRentalType} onValueChange={(value) => setEditRentalType(value)} style={styles.picker}>
                  <Picker.Item label="Long Term Only" value="long_term" />
                  <Picker.Item label="Short Term Only" value="short_term" />
                  <Picker.Item label="Both Long & Short Term" value="both" />
                </Picker>
              </View>

              <Text style={[styles.sectionFormHeader, F.semibold]}>Monthly Rent (Long Term)</Text>
              <View style={styles.pricingInputRow}>
                <PricingInput label="Single" value={editLongSingle} onChangeText={setEditLongSingle} />
                <PricingInput label="Double" value={editLongDouble} onChangeText={setEditLongDouble} />
                <PricingInput label="Triple" value={editLongTriple} onChangeText={setEditLongTriple} />
              </View>

              <Text style={[styles.sectionFormHeader, F.semibold]}>Daily Rent (Short Term)</Text>
              <View style={styles.pricingInputRow}>
                <PricingInput label="Single" value={editShortSingle} onChangeText={setEditShortSingle} />
                <PricingInput label="Double" value={editShortDouble} onChangeText={setEditShortDouble} />
                <PricingInput label="Triple" value={editShortTriple} onChangeText={setEditShortTriple} />
              </View>

              <TouchableOpacity style={styles.saveBtn} onPress={savePgDetails} disabled={savingPg}>
                {savingPg ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={[styles.saveBtnText, F.semibold]}>Save PG Details</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </AppLayout>
  );
}

/* ─── Reusable Components ─── */

function StatCard({ icon, value, label, color, bg }) {
  return (
    <View style={[styles.statCard, { shadowColor: color }]}>
      <View style={[styles.statIconBox, { backgroundColor: bg }]}>
        <Ionicons name={icon} size={20} color={color} />
      </View>
      <Text style={[styles.statValue, F.extrabold]}>{value}</Text>
      <Text style={[styles.statLabel, F.medium]}>{label}</Text>
    </View>
  );
}

function InfoRow({ icon, label, value }) {
  return (
    <View style={styles.infoRowContainer}>
      <View style={styles.infoRowIconBox}>
        <Ionicons name={icon} size={16} color="#1a1a4e" />
      </View>
      <View style={styles.infoRowContent}>
        <Text style={[styles.infoRowLabel, F.medium]}>{label}</Text>
        <Text style={[styles.infoRowValue, F.semibold]} numberOfLines={2}>
          {value}
        </Text>
      </View>
    </View>
  );
}

function PricingPill({ label, value }) {
  return (
    <View style={styles.pricingPill}>
      <Text style={[styles.pricingPillLabel, F.medium]}>{label}</Text>
      <Text style={[styles.pricingPillValue, F.bold]}>₹{value}</Text>
    </View>
  );
}

function PricingInput({ label, value, onChangeText }) {
  return (
    <View style={styles.pricingInputGroup}>
      <Text style={[styles.pricingInputLabel, F.medium]}>{label}</Text>
      <TextInput
        style={[styles.pricingInput, F.regular]}
        value={value}
        onChangeText={onChangeText}
        placeholder="₹0"
        keyboardType="numeric"
        placeholderTextColor="#9CA3AF"
      />
    </View>
  );
}

function InputField({ label, value, onChangeText, placeholder, keyboardType, autoCapitalize, multiline, numberOfLines, textArea }) {
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={[styles.inputLabel, F.medium]}>{label}</Text>
      <TextInput
        style={[styles.input, textArea && styles.textArea, F.regular]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        multiline={multiline}
        numberOfLines={numberOfLines}
        placeholderTextColor="#9CA3AF"
      />
    </View>
  );
}

/* ─── Styles ─── */
const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 36,
  },

  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  /* Header */
  header: {
    borderRadius: 24,
    padding: 22,
    overflow: "hidden",
    marginBottom: 16,
  },
  headerDecor1: {
    position: "absolute",
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: "rgba(255,255,255,0.05)",
    top: -60,
    right: -50,
  },
  headerDecor2: {
    position: "absolute",
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "rgba(34,197,94,0.12)",
    bottom: -30,
    left: 20,
  },
  headerTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 14,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "rgba(255,255,255,0.18)",
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.25)",
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    color: "#fff",
    fontSize: 22,
  },
  editBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  name: {
    color: "#fff",
    fontSize: 22,
    marginBottom: 10,
  },
  infoRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 8,
  },
  infoPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(255,255,255,0.12)",
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.15)",
  },
  infoPillText: {
    color: "rgba(255,255,255,0.9)",
    fontSize: 11,
    maxWidth: 140,
  },
  addressRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  addressText: {
    color: "rgba(255,255,255,0.65)",
    fontSize: 11,
    flex: 1,
  },

  /* Stats */
  statsRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: "#fff",
    borderRadius: 18,
    padding: 14,
    alignItems: "center",
    borderWidth: 0.5,
    borderColor: "#F3F4F6",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  statIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  statValue: {
    fontSize: 22,
    color: "#111827",
  },
  statLabel: {
    fontSize: 11,
    color: "#9CA3AF",
    marginTop: 2,
  },

  /* Section Card */
  sectionCard: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
    borderWidth: 0.5,
    borderColor: "#F3F4F6",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
    gap: 10,
  },
  sectionIconBox: {
    width: 36,
    height: 36,
    borderRadius: 11,
    justifyContent: "center",
    alignItems: "center",
  },
  sectionTitle: {
    flex: 1,
    fontSize: 15,
    color: "#111827",
  },
  sectionEditBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: "#F3F4F6",
    justifyContent: "center",
    alignItems: "center",
  },

  /* PG Logo */
  logoContainer: {
    alignSelf: "center",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
    position: "relative",
  },
  logoImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 3,
    borderColor: "#E5E7EB",
    backgroundColor: "#F3F4F6",
  },
  logoPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "#F3F4F6",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 3,
    borderColor: "#E5E7EB",
  },
  logoEditBadge: {
    position: "absolute",
    bottom: 2,
    right: 2,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "#1a1a4e",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#fff",
  },
  logoHint: {
    textAlign: "center",
    fontSize: 11,
    color: "#6B7280",
    marginBottom: 18,
  },

  /* Info Grid */
  infoGrid: {
    gap: 12,
  },
  infoRowContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  infoRowIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "#F3F4F6",
    justifyContent: "center",
    alignItems: "center",
  },
  infoRowContent: {
    flex: 1,
  },
  infoRowLabel: {
    fontSize: 11,
    color: "#9CA3AF",
    marginBottom: 2,
  },
  infoRowValue: {
    fontSize: 14,
    color: "#111827",
  },

  /* Pricing */
  pricingSection: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
  },
  pricingTitle: {
    fontSize: 13,
    color: "#374151",
    marginBottom: 10,
  },
  pricingRow: {
    flexDirection: "row",
    gap: 10,
  },
  pricingPill: {
    flex: 1,
    backgroundColor: "#F9FAFB",
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#F3F4F6",
  },
  pricingPillLabel: {
    fontSize: 10,
    color: "#9CA3AF",
    marginBottom: 2,
  },
  pricingPillValue: {
    fontSize: 14,
    color: "#1a1a4e",
  },

  /* QR */
  qrSection: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
  },
  qrContainer: {
    alignItems: "center",
    marginTop: 8,
  },
  qr: {
    width: 150,
    height: 150,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    backgroundColor: "#fff",
  },

  /* Picker */
  pickerWrapper: {
    backgroundColor: "#F9FAFB",
    borderRadius: 14,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#F3F4F6",
  },
  picker: {
    height: 52,
    color: "#374151",
  },

  /* Logout */
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#FFF5F5",
    paddingVertical: 14,
    borderRadius: 14,
    marginTop: 4,
    borderWidth: 1,
    borderColor: "#FEE2E2",
  },
  logoutText: {
    color: "#EF4444",
    fontSize: 14,
  },

  /* Modal */
  modalContainer: {
    flex: 1,
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.45)",
    padding: 18,
  },
  modalBox: {
    backgroundColor: "#fff",
    borderRadius: 22,
    padding: 20,
    maxHeight: "92%",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 8,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 18,
  },
  modalTitle: {
    fontSize: 18,
    color: "#111827",
  },
  modalCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: "#F3F4F6",
    justifyContent: "center",
    alignItems: "center",
  },

  /* Inputs */
  inputLabel: {
    fontSize: 12,
    color: "#6B7280",
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    padding: 13,
    fontSize: 14,
    backgroundColor: "#F9FAFB",
    color: "#111827",
  },
  textArea: {
    height: 80,
    textAlignVertical: "top",
  },
  sectionFormHeader: {
    fontSize: 13,
    color: "#374151",
    marginTop: 16,
    marginBottom: 10,
  },
  pricingInputRow: {
    flexDirection: "row",
    gap: 10,
  },
  pricingInputGroup: {
    flex: 1,
  },
  pricingInputLabel: {
    fontSize: 11,
    color: "#9CA3AF",
    marginBottom: 5,
    textAlign: "center",
  },
  pricingInput: {
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    padding: 12,
    fontSize: 14,
    backgroundColor: "#F9FAFB",
    textAlign: "center",
    color: "#111827",
  },

  /* Save Button */
  saveBtn: {
    backgroundColor: "#1a1a4e",
    padding: 15,
    borderRadius: 14,
    alignItems: "center",
    marginTop: 24,
    marginBottom: 8,
  },
  saveBtnText: {
    color: "#fff",
    fontSize: 15,
  },
});
