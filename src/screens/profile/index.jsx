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
import {
  isBiometricAvailable,
  isBiometricEnabled,
  setBiometricEnabled,
  authenticateWithBiometric,
} from "../../services/biometricAuth";

const F = {
  regular: { fontFamily: "Poppins_400Regular" },
  medium: { fontFamily: "Poppins_500Medium" },
  semibold: { fontFamily: "Poppins_600SemiBold" },
  bold: { fontFamily: "Poppins_700Bold" },
  extrabold: { fontFamily: "Poppins_800ExtraBold" },
};

const formatDate = (dateStr = "") => {
  if (!dateStr) return "N/A";
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "N/A";
  }
};

export default function ProfileScreen({ navigation }) {
  const [activeTab, setActiveTab] = useState("Profile");
  const [owner, setOwner] = useState(null);
  const [hostel, setHostel] = useState([]);
  const [selectedHostel, setSelectedHostel] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editAltPhone, setEditAltPhone] = useState("");
  const [editAddress, setEditAddress] = useState("");
  const [saving, setSaving] = useState(false);

  const [hostelEditModalVisible, setHostelEditModalVisible] = useState(false);
  const [editHostelName, setEditHostelName] = useState("");
  const [editHostelAddress, setEditHostelAddress] = useState("");
  const [editRentalType, setEditRentalType] = useState("long_term");
  const [editLongSingle, setEditLongSingle] = useState("");
  const [editLongDouble, setEditLongDouble] = useState("");
  const [editLongTriple, setEditLongTriple] = useState("");
  const [editShortSingle, setEditShortSingle] = useState("");
  const [editShortDouble, setEditShortDouble] = useState("");
  const [editShortTriple, setEditShortTriple] = useState("");
  const [savingHostel, setSavingHostel] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [biometricSupported, setBiometricSupported] = useState(false);
  const [biometricEnabled, setBiometricOn] = useState(false);

  const [subscription, setSubscription] = useState(null);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, []),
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
      const hostelsData = await AsyncStorage.getItem("hostels");
      const currentHostelId = await AsyncStorage.getItem("hostel_id");

      if (ownerData) {
        const parsed = JSON.parse(ownerData);
        setOwner(parsed);
        setEditName(parsed.name || "");
        setEditEmail(parsed.email || "");
        setEditPhone(parsed.phone || "");
        setEditAltPhone(parsed.altPhone || "");
        setEditAddress(parsed.address || "");
      }

      if (hostelsData) {
        const parsed = JSON.parse(hostelsData);
        setHostel(parsed);
        const current = parsed.find((p) => p._id === currentHostelId) || parsed[0];
        setSelectedHostel(current);
      }

      const supported = await isBiometricAvailable();
      setBiometricSupported(supported);
      const enabled = await isBiometricEnabled();
      setBiometricOn(enabled);

      const subRes = await API.get("/hostel-owner/subscription", {
        timeout: 30000,
      });
      if (subRes?.data?.success) {
        setSubscription(subRes.data.data);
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

  const openHostelEditModal = () => {
    if (!selectedHostel) return;
    setEditHostelName(selectedHostel.name || "");
    setEditHostelAddress(selectedHostel.address || "");
    setEditRentalType(selectedHostel.rentalType || "long_term");
    setEditLongSingle(String(selectedHostel.longTermRent?.single || ""));
    setEditLongDouble(String(selectedHostel.longTermRent?.double || ""));
    setEditLongTriple(String(selectedHostel.longTermRent?.triple || ""));
    setEditShortSingle(String(selectedHostel.shortTermRent?.single || ""));
    setEditShortDouble(String(selectedHostel.shortTermRent?.double || ""));
    setEditShortTriple(String(selectedHostel.shortTermRent?.triple || ""));
    setHostelEditModalVisible(true);
  };

  const saveHostelDetails = async () => {
    if (!selectedHostel) return;

    try {
      setSavingHostel(true);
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

      const res = await API.put(`/hostel/${selectedHostel._id}`, {
        name: editHostelName.trim(),
        address: editHostelAddress.trim(),
        rentalType: editRentalType,
        longTermRent,
        shortTermRent,
      });

      if (res.data?.success) {
        const updatedHostel = { ...selectedHostel, ...res.data.data };
        const updatedHostels = hostel.map((p) =>
          p._id === selectedHostel._id ? { ...p, ...updatedHostel } : p,
        );
        setHostel(updatedHostels);
        setSelectedHostel(updatedHostel);
        await AsyncStorage.setItem("hostels", JSON.stringify(updatedHostels));
        setHostelEditModalVisible(false);
        Alert.alert("Success", "Hostel details updated successfully");
      }
    } catch (err) {
      console.log("Save Hostel error:", err);
      Alert.alert("Error", "Failed to update Hostel details");
    } finally {
      setSavingHostel(false);
    }
  };

  const requestImagePermissions = async () => {
    const cameraPerm = await ImagePicker.requestCameraPermissionsAsync();
    const galleryPerm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!cameraPerm.granted || !galleryPerm.granted) {
      Alert.alert(
        "Permission Required",
        "Camera & Gallery access needed to upload logo.",
      );
      return false;
    }
    return true;
  };

  const pickLogoImage = async (fromCamera = false) => {
    if (!selectedHostel) return;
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
      const base64 = await FileSystem.readAsStringAsync(uri, {
        encoding: "base64",
      });
      const mimeType = result.assets[0].mimeType || "image/jpeg";
      const dataUri = `data:${mimeType};base64,${base64}`;

      const res = await API.put(`/hostel/${selectedHostel._id}`, { logo: dataUri });

      if (res.data?.success) {
        const updatedHostel = { ...selectedHostel, ...res.data.data };
        const updatedHostels = hostel.map((p) =>
          p._id === selectedHostel._id ? { ...p, ...updatedHostel } : p,
        );
        setHostel(updatedHostels);
        setSelectedHostel(updatedHostel);
        await AsyncStorage.setItem("hostels", JSON.stringify(updatedHostels));
        Alert.alert("Success", "Hostel logo updated successfully");
      }
    } catch (err) {
      console.log("Upload logo error:", err);
      Alert.alert("Error", "Failed to upload Hostel logo");
    } finally {
      setUploadingLogo(false);
    }
  };

  const showLogoOptions = () => {
    Alert.alert("Update Hostel Logo", "Choose an option", [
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
      const res = await API.put(`/hostel-owner/${owner.id}`, {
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

  const toggleBiometric = async () => {
    if (!biometricSupported) {
      Alert.alert(
        "Not Available",
        "Fingerprint or face unlock is not set up on this device.",
      );
      return;
    }

    const next = !biometricEnabled;
    if (next) {
      const auth = await authenticateWithBiometric(
        "Confirm fingerprint to enable biometric unlock",
        "Use passcode",
      );
      if (!auth.success) {
        Alert.alert(
          "Failed",
          "Could not verify biometrics. Unlock remains disabled.",
        );
        return;
      }
    }

    await setBiometricEnabled(next);
    setBiometricOn(next);
    Alert.alert(
      next ? "Enabled" : "Disabled",
      next
        ? "Fingerprint unlock has been enabled for this app."
        : "Fingerprint unlock has been disabled.",
    );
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
      <AppLayout
        title="Profile"
        navigation={navigation}
        showBack={true}
        hideBottom
      >
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#0c2461" />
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
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#0c2461"]}
          />
        }
      >
        {/* ══════════ PROFILE HEADER ══════════ */}
        <LinearGradient
          colors={PRIMARY_GRADIENT}
          style={styles.header}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <View style={styles.headerDecor1} />
          <View style={styles.headerDecor2} />

          <View style={styles.headerTopRow}>
            <View style={styles.avatar}>
              <Text style={[styles.avatarText, F.bold]}>
                {owner.name?.slice(0, 2).toUpperCase()}
              </Text>
            </View>
            <TouchableOpacity style={styles.editBtn} onPress={openEditModal}>
              <Ionicons name="create-outline" size={18} color="#0c2461" />
            </TouchableOpacity>
          </View>

          <Text style={[styles.name, F.extrabold]}>{owner.name}</Text>
          <View style={styles.infoRow}>
            {owner.phone && (
              <View style={styles.infoPill}>
                <Ionicons
                  name="call-outline"
                  size={12}
                  color="rgba(255,255,255,0.8)"
                />
                <Text style={[styles.infoPillText, F.medium]}>
                  {owner.phone}
                </Text>
              </View>
            )}
            {owner.email && (
              <View style={styles.infoPill}>
                <Ionicons
                  name="mail-outline"
                  size={12}
                  color="rgba(255,255,255,0.8)"
                />
                <Text style={[styles.infoPillText, F.medium]} numberOfLines={1}>
                  {owner.email}
                </Text>
              </View>
            )}
          </View>
          {owner.address ? (
            <View style={styles.addressRow}>
              <Ionicons
                name="location-outline"
                size={12}
                color="rgba(255,255,255,0.7)"
              />
              <Text style={[styles.addressText, F.regular]} numberOfLines={1}>
                {owner.address}
              </Text>
            </View>
          ) : null}
        </LinearGradient>

        {/* ══════════ STATS CARDS ══════════ */}
        <View style={styles.statsRow}>
          <StatCard
            icon="business-outline"
            value={hostel.length}
            label="Total Hostels"
            color="#0c2461"
            bg="#EFF6FF"
          />
          <StatCard
            icon="checkmark-circle-outline"
            value={hostel.filter((p) => p.isVerified).length}
            label="Verified"
            color="#10B981"
            bg="#F0FDF4"
          />
        </View>

        {/* ══════════ SUBSCRIPTION ══════════ */}
        {subscription && (
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <View
                style={[styles.sectionIconBox, { backgroundColor: "#F5F3FF" }]}
              >
                <Ionicons name="calendar-outline" size={18} color="#0c2461" />
              </View>
              <Text style={[styles.sectionTitle, F.bold]}>Subscription</Text>
              <View
                style={[
                  styles.statusBadge,
                  {
                    backgroundColor: subscription.isExpired
                      ? "#FEE2E2"
                      : subscription.isTrial
                        ? "#FEF3C7"
                        : "#DCFCE7",
                  },
                ]}
              >
                <Text
                  style={[
                    styles.statusBadgeText,
                    F.semibold,
                    {
                      color: subscription.isExpired
                        ? "#EF4444"
                        : subscription.isTrial
                          ? "#D97706"
                          : "#16A34A",
                    },
                  ]}
                >
                  {subscription.isExpired
                    ? "Expired"
                    : subscription.isTrial
                      ? "Trial"
                      : subscription.plan
                        ? subscription.plan
                            .replace("_", " ")
                            .replace(/\b\w/g, (l) => l.toUpperCase())
                        : "Active"}
                </Text>
              </View>
            </View>

            <View style={styles.infoGrid}>
              <InfoRow
                icon="play-outline"
                label="Activation Date"
                value={formatDate(
                  subscription.subscriptionStartDate ||
                    subscription.paidAt ||
                    subscription.createdAt,
                )}
              />
              <InfoRow
                icon="flag-outline"
                label="Subscription End Date"
                value={formatDate(
                  subscription.isTrial
                    ? subscription.trialEndsAt
                    : subscription.subscriptionEndsAt,
                )}
              />
              {!subscription.isExpired && subscription.daysLeft > 0 && (
                <InfoRow
                  icon="time-outline"
                  label="Days Left"
                  value={`${subscription.daysLeft} day${
                    subscription.daysLeft === 1 ? "" : "s"
                  }`}
                />
              )}
            </View>
          </View>
        )}

        {/* ══════════ Hostel SELECTOR ══════════ */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <View
              style={[styles.sectionIconBox, { backgroundColor: "#F0FDF4" }]}
            >
              <Ionicons
                name="swap-horizontal-outline"
                size={18}
                color="#10B981"
              />
            </View>
            <Text style={[styles.sectionTitle, F.bold]}>Switch Hostel</Text>
          </View>

          <View style={styles.pickerWrapper}>
            <Picker
              selectedValue={selectedHostel?._id || ""}
              onValueChange={(value) => {
                const found = hostel.find((p) => p._id === value);
                setSelectedHostel(found);
                if (found) AsyncStorage.setItem("hostel_id", found._id);
              }}
              style={styles.picker}
            >
              <Picker.Item label="Select Hostel" value="" />
              {hostel.map((item) => (
                <Picker.Item
                  key={item._id}
                  label={item.name}
                  value={item._id}
                />
              ))}
            </Picker>
          </View>
        </View>

        {/* ══════════ Hostel DETAILS ══════════ */}
        {selectedHostel && (
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <View
                style={[styles.sectionIconBox, { backgroundColor: "#EFF6FF" }]}
              >
                <Ionicons name="home-outline" size={18} color="#0c2461" />
              </View>
              <Text style={[styles.sectionTitle, F.bold]}>Hostel Details</Text>
              <TouchableOpacity
                style={styles.sectionEditBtn}
                onPress={openHostelEditModal}
              >
                <Ionicons name="create-outline" size={16} color="#0c2461" />
              </TouchableOpacity>
            </View>

            {/* Hostel LOGO */}
            <TouchableOpacity
              style={styles.logoContainer}
              onPress={showLogoOptions}
              disabled={uploadingLogo}
              activeOpacity={0.85}
            >
              {uploadingLogo ? (
                <ActivityIndicator size="small" color="#0c2461" />
              ) : selectedHostel.logo ? (
                <Image
                  source={{ uri: selectedHostel.logo }}
                  style={styles.logoImage}
                />
              ) : (
                <View style={styles.logoPlaceholder}>
                  <Ionicons name="business-outline" size={34} color="#9CA3AF" />
                </View>
              )}
              <View style={styles.logoEditBadge}>
                <Ionicons name="camera-outline" size={12} color="#fff" />
              </View>
            </TouchableOpacity>
            <Text style={[styles.logoHint, F.medium]}>
              Tap to change Hostel logo
            </Text>

            {/* INFO ROWS */}
            <View style={styles.infoGrid}>
              <InfoRow
                icon="home-outline"
                label="Hostel Name"
                value={selectedHostel.name}
              />
              <InfoRow
                icon="location-outline"
                label="Address"
                value={selectedHostel.address || "Not provided"}
              />
              <InfoRow
                icon="bed-outline"
                label="Total Rooms"
                value={String(selectedHostel.totalRooms || "N/A")}
              />
              <InfoRow
                icon="time-outline"
                label="Rental Type"
                value={getRentalLabel(selectedHostel.rentalType)}
              />
            </View>

            {/* RENT PRICING */}
            {selectedHostel.longTermRent && (
              <View style={styles.pricingSection}>
                <Text style={[styles.pricingTitle, F.semibold]}>
                  <Ionicons name="calendar-outline" size={14} color="#0c2461" />{" "}
                  Monthly Rent
                </Text>
                <View style={styles.pricingRow}>
                  <PricingPill
                    label="Single"
                    value={selectedHostel.longTermRent.single || 0}
                  />
                  <PricingPill
                    label="Double"
                    value={selectedHostel.longTermRent.double || 0}
                  />
                  <PricingPill
                    label="Triple"
                    value={selectedHostel.longTermRent.triple || 0}
                  />
                </View>
              </View>
            )}

            {selectedHostel.shortTermRent &&
              (selectedHostel.shortTermRent.single > 0 ||
                selectedHostel.shortTermRent.double > 0 ||
                selectedHostel.shortTermRent.triple > 0) && (
                <View style={styles.pricingSection}>
                  <Text style={[styles.pricingTitle, F.semibold]}>
                    <Ionicons name="sunny-outline" size={14} color="#0c2461" />{" "}
                    Daily Rent
                  </Text>
                  <View style={styles.pricingRow}>
                    <PricingPill
                      label="Single"
                      value={selectedHostel.shortTermRent.single || 0}
                    />
                    <PricingPill
                      label="Double"
                      value={selectedHostel.shortTermRent.double || 0}
                    />
                    <PricingPill
                      label="Triple"
                      value={selectedHostel.shortTermRent.triple || 0}
                    />
                  </View>
                </View>
              )}

            {/* QR CODE */}
            {selectedHostel.qrCode && (
              <View style={styles.qrSection}>
                <Text style={[styles.pricingTitle, F.semibold]}>
                  <Ionicons name="qr-code-outline" size={14} color="#0c2461" />{" "}
                  Check-in QR
                </Text>
                <View style={styles.qrContainer}>
                  <Image
                    source={{ uri: selectedHostel.qrCode }}
                    style={styles.qr}
                  />
                </View>
              </View>
            )}
          </View>
        )}

        {/* ══════════ SECURITY ══════════ */}
        <View style={styles.securitySection}>
          <Text style={[styles.sectionTitle, F.semibold]}>Security</Text>
          <TouchableOpacity
            style={styles.biometricRow}
            onPress={toggleBiometric}
            activeOpacity={0.8}
            disabled={!biometricSupported}
          >
            <View style={styles.biometricLeft}>
              <Ionicons
                name={
                  biometricEnabled ? "finger-print" : "finger-print-outline"
                }
                size={22}
                color={biometricSupported ? "#0c2461" : "#9CA3AF"}
              />
              <View style={{ marginLeft: 12 }}>
                <Text style={[styles.biometricTitle, F.semibold]}>
                  Fingerprint Unlock
                </Text>
                <Text style={[styles.biometricSub, F.regular]}>
                  {biometricSupported
                    ? biometricEnabled
                      ? "Enabled"
                      : "Disabled"
                    : "Not available on this device"}
                </Text>
              </View>
            </View>
            <View
              style={[
                styles.toggleTrack,
                biometricEnabled && styles.toggleTrackActive,
                !biometricSupported && styles.toggleTrackDisabled,
              ]}
            >
              <View
                style={[
                  styles.toggleThumb,
                  biometricEnabled && styles.toggleThumbActive,
                ]}
              />
            </View>
          </TouchableOpacity>
        </View>

        {/* ══════════ LOGOUT ══════════ */}
        <TouchableOpacity
          style={styles.logoutBtn}
          onPress={logout}
          activeOpacity={0.85}
        >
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
              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => setEditModalVisible(false)}
              >
                <Ionicons name="close" size={20} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <InputField
                label="Name *"
                value={editName}
                onChangeText={setEditName}
                placeholder="Enter name"
              />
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

              <TouchableOpacity
                activeOpacity={0.85}
                onPress={saveProfile}
                disabled={saving}
              >
                <LinearGradient
                  colors={PRIMARY_GRADIENT}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.saveBtn}
                >
                  {saving ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={[styles.saveBtnText, F.semibold]}>
                      Save Changes
                    </Text>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ══════════ EDIT Hostel MODAL ══════════ */}
      <Modal visible={hostelEditModalVisible} animationType="slide" transparent>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.modalContainer}
        >
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, F.bold]}>Edit Hostel Details</Text>
              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => setHostelEditModalVisible(false)}
              >
                <Ionicons name="close" size={20} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <InputField
                label="Hostel Name"
                value={editHostelName}
                onChangeText={setEditHostelName}
                placeholder="Enter Hostel name"
              />
              <InputField
                label="Address"
                value={editHostelAddress}
                onChangeText={setEditHostelAddress}
                placeholder="Enter address"
                multiline
                numberOfLines={2}
                textArea
              />

              <Text style={[styles.inputLabel, F.medium]}>Rental Type</Text>
              <View style={styles.pickerWrapper}>
                <Picker
                  selectedValue={editRentalType}
                  onValueChange={(value) => setEditRentalType(value)}
                  style={styles.picker}
                >
                  <Picker.Item label="Long Term Only" value="long_term" />
                  <Picker.Item label="Short Term Only" value="short_term" />
                  <Picker.Item label="Both Long & Short Term" value="both" />
                </Picker>
              </View>

              <Text style={[styles.sectionFormHeader, F.semibold]}>
                Monthly Rent (Long Term)
              </Text>
              <View style={styles.pricingInputRow}>
                <PricingInput
                  label="Single"
                  value={editLongSingle}
                  onChangeText={setEditLongSingle}
                />
                <PricingInput
                  label="Double"
                  value={editLongDouble}
                  onChangeText={setEditLongDouble}
                />
                <PricingInput
                  label="Triple"
                  value={editLongTriple}
                  onChangeText={setEditLongTriple}
                />
              </View>

              <Text style={[styles.sectionFormHeader, F.semibold]}>
                Daily Rent (Short Term)
              </Text>
              <View style={styles.pricingInputRow}>
                <PricingInput
                  label="Single"
                  value={editShortSingle}
                  onChangeText={setEditShortSingle}
                />
                <PricingInput
                  label="Double"
                  value={editShortDouble}
                  onChangeText={setEditShortDouble}
                />
                <PricingInput
                  label="Triple"
                  value={editShortTriple}
                  onChangeText={setEditShortTriple}
                />
              </View>

              <TouchableOpacity
                activeOpacity={0.85}
                onPress={saveHostelDetails}
                disabled={savingHostel}
              >
                <LinearGradient
                  colors={PRIMARY_GRADIENT}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.saveBtn}
                >
                  {savingHostel ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={[styles.saveBtnText, F.semibold]}>
                      Save Hostel Details
                    </Text>
                  )}
                </LinearGradient>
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
        <Ionicons name={icon} size={16} color="#0c2461" />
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

function InputField({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  autoCapitalize,
  multiline,
  numberOfLines,
  textArea,
}) {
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
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusBadgeText: {
    fontSize: 11,
    textTransform: "capitalize",
  },

  /* Hostel Logo */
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
    backgroundColor: "#0c2461",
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
    color: "#0c2461",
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
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FECACA",
    borderRadius: 14,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 8,
  },
  logoutText: {
    color: "#EF4444",
    fontSize: 15,
    fontWeight: "600",
  },

  /* Security / Biometric */
  securitySection: {
    marginTop: 8,
    marginBottom: 8,
  },
  biometricRow: {
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  biometricLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  biometricTitle: {
    fontSize: 14,
    color: "#111827",
  },
  biometricSub: {
    fontSize: 12,
    color: "#6B7280",
    marginTop: 2,
  },
  toggleTrack: {
    width: 46,
    height: 26,
    borderRadius: 13,
    backgroundColor: "#E5E7EB",
    padding: 2,
    justifyContent: "center",
  },
  toggleTrackActive: {
    backgroundColor: "#0c2461",
  },
  toggleTrackDisabled: {
    backgroundColor: "#F3F4F6",
  },
  toggleThumb: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "#fff",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
    elevation: 2,
  },
  toggleThumbActive: {
    transform: [{ translateX: 20 }],
  },
  saveBtn: {
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 12,
    marginBottom: 20,
  },
  saveBtnText: {
    color: "#fff",
    fontSize: 15,
  },
});
