import { showAlert } from "../../services/alertService";
import React, { useState, useCallback, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Image,
  Modal,
  ActivityIndicator,
  TextInput,
  RefreshControl,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect } from "@react-navigation/native";
import { WebView } from "react-native-webview";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import AsyncStorage from "@react-native-async-storage/async-storage";
import AppLayout from "../../layout/AppLayout";
import { PRIMARY_GRADIENT } from "../../helper/color";
import API from "../../services/api";
import { getHostelId, isValidHostelId } from "../../helper/hostelHelper";
import { safeParse } from "../../helper/safeParse";
import {
  getHostelLogoBase64,
  getLogoHtml,
} from "../../helper/logoHelper";
import {
  buildApplicationFormHtml,
  fetchApplicationFormPhotos,
} from "../../helper/tenantApplicationForm";

const F = {
  regular: { fontFamily: "Poppins_400Regular" },
  medium: { fontFamily: "Poppins_500Medium" },
  semibold: { fontFamily: "Poppins_600SemiBold" },
  bold: { fontFamily: "Poppins_700Bold" },
};

const TABS = [
  { key: "basic", label: "Basic Details" },
  { key: "profile", label: "Profile Details" },
  { key: "payment", label: "Payment History" },
  { key: "activity", label: "Activity Logs" },
];

const EMPTY = "—";

export default function TenantDetailsScreen({ route, navigation }) {
  const { id } = route.params;

  const [activeTab, setActiveTab] = useState("Tenants");
  const [screenTab, setScreenTab] = useState("basic");
  const [tenant, setTenant] = useState(null);
  const [room, setRoom] = useState(null);
  const [latestPayment, setLatestPayment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  // Edit form state
  const [form, setForm] = useState({});

  const [showImage, setShowImage] = useState(false);
  const [showRoomModal, setShowRoomModal] = useState(false);
  const [availableRooms, setAvailableRooms] = useState([]);
  const [selectedNewRoom, setSelectedNewRoom] = useState(null);
  const [changingRoom, setChangingRoom] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [activationMode, setActivationMode] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [appFormHtml, setAppFormHtml] = useState("");
  const [appFormPreviewVisible, setAppFormPreviewVisible] = useState(false);
  const [appFormGenerating, setAppFormGenerating] = useState(false);
  const [hostelInfo, setHostelInfo] = useState(null);
  const [logoHtml, setLogoHtml] = useState("");
  const [walletBalance, setWalletBalance] = useState(0);
  const [expandedSections, setExpandedSections] = useState({
    bank: true,
    parent: false,
    guardian: false,
    gst: false,
    other: false,
  });

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    navigation.navigate(tab);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadTenantDetails();
    setRefreshing(false);
  };

  const loadTenantDetails = async () => {
    try {
      setLoading(true);
      const res = await API.get(`/tenants/${id}`);
      let responseData = res;
      if (res && res.data) responseData = res.data;
      if (responseData && responseData.data) responseData = responseData.data;

      const t = responseData.tenant || responseData;
      setTenant(t);
      setRoom(responseData.room || null);
      setLatestPayment(responseData.latestPayment || null);
      setForm(normalizeForm(t));
    } catch (e) {
      console.log("Error loading tenant details:", e);
    } finally {
      setLoading(false);
    }
  };

  const loadHostelInfo = async () => {
    try {
      const rawHostelId = await getHostelId();
      const hostels = await AsyncStorage.getItem("hostels");
      const parsedHostels = safeParse(hostels, []);
      const currentHostel = parsedHostels.find((p) => p._id === rawHostelId) || parsedHostels[0];
      const validHostelId = isValidHostelId(rawHostelId)
        ? rawHostelId
        : currentHostel?._id;

      // Owner details provide email and fallback phone
      const ownerRaw = await AsyncStorage.getItem("owner");
      const owner = safeParse(ownerRaw, {});

      const enrichedHostel = {
        ...(currentHostel || {}),
        phone: currentHostel?.phone || owner?.phone || "",
        email: owner?.email || "",
      };
      setHostelInfo(enrichedHostel || null);
      const logoBase64 = await getHostelLogoBase64(validHostelId);
      setLogoHtml(getLogoHtml(logoBase64, 44));
    } catch (e) {
      console.log("Load Hostel info error:", e);
    }
  };

  const loadWallet = async () => {
    try {
      const hostelId = await getHostelId();
      if (!isValidHostelId(hostelId)) {
        setWalletBalance(0);
        return;
      }
      const res = await API.get(`/wallet/${hostelId}`);
      setWalletBalance(res?.data?.data?.balance || 0);
    } catch (e) {
      console.log("Load wallet error:", e);
      setWalletBalance(0);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadTenantDetails();
      loadHostelInfo();
      loadWallet();
    }, [id]),
  );

  const normalizeForm = (t) => ({
    // Basic
    name: t.name || t.tenantName || "",
    phone: t.phone || t.contactnumber || "",
    email: t.email || "",
    aadharNumber: t.aadhaar || t.aadharNumber || "",
    permanentAddress:
      t.permanent_address || t.permanentAddress || t.address || "",
    occupation: t.occupation || "",
    occupationAddress: t.occupation_address || t.occupationAddress || "",
    // Bank
    bankAccountNumber: t.bankAccountNumber || "",
    bankIfscCode: t.bankIfscCode || "",
    bankUpiId: t.bankUpiId || "",
    // Parent
    fatherName: t.fatherName || "",
    fatherPhone: t.fatherPhone || "",
    fatherOccupation: t.fatherOccupation || "",
    motherName: t.motherName || "",
    motherPhone: t.motherPhone || "",
    motherOccupation: t.motherOccupation || "",
    // Guardian
    guardianName: t.guardianName || "",
    guardianPhone: t.guardianPhone || "",
    guardianAddress: t.guardianAddress || "",
    // GST
    gstNumber: t.gstNumber || "",
    panNumber: t.panNumber || "",
    companyName: t.companyName || "",
    companyAddress: t.companyAddress || "",
    businessOwnerName: t.businessOwnerName || "",
    // Other
    currentAddress: t.currentAddress || "",
    nationality: t.nationality || "",
    motherTongue: t.motherTongue || "",
    officeInstituteName: t.officeInstituteName || "",
    govtIdNumber: t.govtIdNumber || "",
    instituteId: t.instituteId || "",
    courseBatchName: t.courseBatchName || "",
    biometricId: t.biometricId || "",
    vehicleNumber: t.vehicleNumber || "",
  });

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const toggleSection = (key) => {
    setExpandedSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const payload = { ...form };
      await API.put(`/tenants/${id}`, payload);
      setIsEditing(false);
      loadTenantDetails();
      showAlert(
        "Success",
        screenTab === "basic"
          ? "Basic details updated"
          : "Profile details updated",
      );
    } catch (e) {
      console.log("Update error:", e);
      showAlert("Error", "Failed to update profile details");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setForm(normalizeForm(tenant));
    setIsEditing(false);
  };

  if (loading) {
    return (
      <AppLayout
        title="Tenant Details"
        activeTab={activeTab}
        onTabChange={handleTabChange}
        showBack={true}
        navigation={navigation}
      >
        <View
          style={{ flex: 1, justifyContent: "center", alignItems: "center" }}
        >
          <ActivityIndicator size="large" color="#0c2461" />
        </View>
      </AppLayout>
    );
  }

  if (!tenant) return null;

  const rawStatus = tenant.status || tenant.tenantStatus || "active";
  const tenantStatus =
    rawStatus === "notice_period"
      ? "notice"
      : rawStatus === "moved_out"
        ? "left"
        : rawStatus;
  const paymentStatus = latestPayment ? "Paid" : "Pending";
  const stayType = tenant.stayType || "monthly";
  const isDaily = stayType === "daily";

  const formatDateTime = (dateStr, timeStr) => {
    if (!dateStr) return EMPTY;
    const d = new Date(dateStr);
    const dateFormatted = d.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
    if (!timeStr) return dateFormatted;
    const [h, m] = timeStr.split(":");
    const hr = parseInt(h);
    return `${dateFormatted} at ${hr % 12 || 12}:${m} ${hr >= 12 ? "PM" : "AM"}`;
  };

  const formatPaymentDateTime = (dateStr) => {
    if (!dateStr) return EMPTY;
    const d = new Date(dateStr);
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    const hours = String(d.getHours()).padStart(2, "0");
    const minutes = String(d.getMinutes()).padStart(2, "0");
    return `${day}-${month}-${year} (${hours}:${minutes})`;
  };

  const formatAppDate = (date) => {
    if (!date) return "—";
    try {
      return new Date(date).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });
    } catch {
      return "—";
    }
  };

  const formatAppTime = (date) => {
    if (!date) return "—";
    try {
      return new Date(date).toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      });
    } catch {
      return "—";
    }
  };

  const getCheckoutDisplay = () => {
    if (isDaily && tenant.checkoutDate)
      return formatDateTime(tenant.checkoutDate, tenant.checkoutTime);
    if (!isDaily && tenant.checkinDate && tenant.stayMonths) {
      const ci = new Date(tenant.checkinDate);
      ci.setMonth(ci.getMonth() + (tenant.stayMonths || 1));
      return ci.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    }
    return EMPTY;
  };

  const getStayDurationText = () => {
    if (isDaily && tenant.checkinDate && tenant.checkoutDate) {
      const days = Math.max(
        1,
        Math.ceil(
          (new Date(tenant.checkoutDate) - new Date(tenant.checkinDate)) /
            86400000,
        ),
      );
      return `${days} day${days > 1 ? "s" : ""}`;
    }
    if (!isDaily && tenant.stayMonths) {
      const m = tenant.stayMonths || 1;
      return `${m} month${m > 1 ? "s" : ""}`;
    }
    return EMPTY;
  };

  const vacateTenant = async () => {
    showAlert("Vacate Tenant", "Are you sure?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Yes",
        onPress: async () => {
          try {
            await API.patch(`/tenants/${id}/status`, { status: "left" });
            navigation.goBack();
          } catch (e) {
            showAlert("Error", "Failed to update tenant status");
          }
        },
      },
    ]);
  };

  const updateStatus = async (status, room = null) => {
    try {
      const payload = { status };
      if (room) {
        payload.roomId = room._id || room.id;
        payload.roomNumber = room.roomNumber || room.room_number;
        payload.hostelId = room.hostelId || room.hostel_id;
      }
      await API.patch(`/tenants/${id}/status`, payload);
      loadTenantDetails();
    } catch (e) {
      showAlert("Error", "Failed to update status");
    }
  };

  const handleActivate = (currentStatus) => {
    setShowMenu(false);
    if (currentStatus === "left") {
      loadAvailableRooms();
      setActivationMode(true);
      setShowRoomModal(true);
    } else {
      showAlert("Confirm", "Are you sure?", [
        { text: "Cancel", style: "cancel" },
        {
          text: "Yes",
          onPress: () => updateStatus("active"),
        },
      ]);
    }
  };

  const confirmActivateWithRoom = async () => {
    if (!selectedNewRoom) {
      showAlert("Error", "Please select a room");
      return;
    }
    setChangingRoom(true);
    try {
      await updateStatus("active", selectedNewRoom);
      setShowRoomModal(false);
      setActivationMode(false);
      setSelectedNewRoom(null);
    } catch (e) {
      showAlert("Error", "Failed to activate tenant");
    } finally {
      setChangingRoom(false);
    }
  };

  const loadAvailableRooms = async () => {
    try {
      const hostelId = await getHostelId();
      if (!hostelId) return;
      const res = await API.get(`/rooms?hostelId=${hostelId}`);
      let allRooms = res?.data?.data || res?.data || [];
      const available = allRooms.filter(
        (r) =>
          r.isAvailable !== false && (r.occupiedBeds || 0) < (r.capacity || 0),
      );
      setAvailableRooms(available);
    } catch (e) {
      console.log("Load rooms error:", e);
    }
  };

  const openRoomChange = () => {
    loadAvailableRooms();
    setActivationMode(false);
    setSelectedNewRoom(null);
    setShowRoomModal(true);
  };

  const changeRoom = async () => {
    if (!selectedNewRoom) {
      showAlert("Error", "Please select a room");
      return;
    }
    setChangingRoom(true);
    try {
      await API.put(`/tenants/${id}`, {
        roomId: selectedNewRoom._id || selectedNewRoom.id,
        roomNumber: selectedNewRoom.roomNumber || selectedNewRoom.room_number,
        hostelId: selectedNewRoom.hostelId || selectedNewRoom.hostel_id,
      });
      showAlert("Success", "Room changed successfully");
      setShowRoomModal(false);
      loadTenantDetails();
    } catch (e) {
      showAlert("Error", "Failed to change room");
    } finally {
      setChangingRoom(false);
    }
  };

  const getTenantForForm = () => {
    if (!tenant) return null;
    return {
      ...tenant,
      roomNumber:
        tenant.roomNumber ||
        tenant.room_number ||
        room?.roomNumber ||
        room?.room_number ||
        "",
      bedNumber: tenant.bedNumber || tenant.bed_number || "",
    };
  };

  const previewApplicationForm = async () => {
    if (!tenant) return;
    setAppFormGenerating(true);
    try {
      const formTenant = getTenantForForm();
      const photos = await fetchApplicationFormPhotos(formTenant);
      const html = buildApplicationFormHtml(formTenant, photos, hostelInfo, logoHtml);
      setAppFormHtml(html);
      setAppFormPreviewVisible(true);
    } catch (e) {
      console.log("Application form preview error:", e);
      showAlert("Error", "Failed to load application form preview.");
    } finally {
      setAppFormGenerating(false);
    }
  };

  const downloadApplicationForm = async () => {
    if (!tenant) return;
    try {
      setAppFormGenerating(true);
      const formTenant = getTenantForForm();
      const photos = await fetchApplicationFormPhotos(formTenant);
      const html = buildApplicationFormHtml(formTenant, photos, hostelInfo, logoHtml);
      const { uri } = await Print.printToFileAsync({
        html,
        base64: false,
      });
      await Sharing.shareAsync(uri, {
        mimeType: "application/pdf",
        dialogTitle: "Download Application Form",
      });
    } catch (e) {
      console.log("Application form PDF error:", e);
      showAlert("Error", "Failed to generate application form PDF.");
    } finally {
      setAppFormGenerating(false);
    }
  };

  const sendReminder = async () => {
    if (walletBalance < 1) {
      showAlert(
        "Insufficient WhatsApp Credits",
        `Your Hostel wallet has ${walletBalance} credits. Each WhatsApp reminder costs 1 credit. Please contact admin to add credits.`,
      );
      return;
    }

    showAlert(
      "Send Payment Reminder",
      `Send reminder to ${tenant.name || tenant.tenantName} for ₹${tenant.rent || tenant.monthlyRent || 0}?\n\nWallet balance: ${walletBalance} credits`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Send",
          onPress: async () => {
            try {
              await API.post("/payments/reminder", { tenantId: id });
              setWalletBalance((prev) => prev - 1);
              showAlert("Success", "Reminder sent");
            } catch (e) {
              const msg =
                e?.response?.data?.message || "Failed to send reminder";
              showAlert("Error", msg);
            }
          },
        },
      ],
    );
  };

  /* ─── Renderers ─── */

  const renderProfileTab = () => (
    <>
      {isEditing && (
        <Text style={[styles.editHint, F.regular]}>
          You are in edit mode. Expand sections and update fields, then tap
          Save.
        </Text>
      )}

      <ExpandableSection
        title="Bank Details"
        icon="card-outline"
        isExpanded={expandedSections.bank}
        onToggle={() => toggleSection("bank")}
        isEditing={isEditing}
      >
        <ProfileField
          label="Account Number"
          value={form.bankAccountNumber}
          edit={isEditing}
          onChange={(v) => updateField("bankAccountNumber", v)}
        />
        <ProfileField
          label="IFSC Code"
          value={form.bankIfscCode}
          edit={isEditing}
          onChange={(v) => updateField("bankIfscCode", v)}
        />
        <ProfileField
          label="UPI ID"
          value={form.bankUpiId}
          edit={isEditing}
          onChange={(v) => updateField("bankUpiId", v)}
        />
      </ExpandableSection>

      <ExpandableSection
        title="Parent's Details"
        icon="people-outline"
        isExpanded={expandedSections.parent}
        onToggle={() => toggleSection("parent")}
        isEditing={isEditing}
      >
        <ProfileField
          label="Father's Name"
          value={form.fatherName}
          edit={isEditing}
          onChange={(v) => updateField("fatherName", v)}
        />
        <ProfileField
          label="Father's Phone"
          value={form.fatherPhone}
          edit={isEditing}
          onChange={(v) => updateField("fatherPhone", v)}
          keyboardType="phone-pad"
        />
        <ProfileField
          label="Father's Occupation"
          value={form.fatherOccupation}
          edit={isEditing}
          onChange={(v) => updateField("fatherOccupation", v)}
        />
        <ProfileField
          label="Mother's Name"
          value={form.motherName}
          edit={isEditing}
          onChange={(v) => updateField("motherName", v)}
        />
        <ProfileField
          label="Mother's Phone"
          value={form.motherPhone}
          edit={isEditing}
          onChange={(v) => updateField("motherPhone", v)}
          keyboardType="phone-pad"
        />
        <ProfileField
          label="Mother's Occupation"
          value={form.motherOccupation}
          edit={isEditing}
          onChange={(v) => updateField("motherOccupation", v)}
        />
      </ExpandableSection>

      <ExpandableSection
        title="Local Guardian's Details"
        icon="shield-checkmark-outline"
        isExpanded={expandedSections.guardian}
        onToggle={() => toggleSection("guardian")}
        isEditing={isEditing}
      >
        <ProfileField
          label="Guardian's Name"
          value={form.guardianName}
          edit={isEditing}
          onChange={(v) => updateField("guardianName", v)}
        />
        <ProfileField
          label="Guardian's Phone"
          value={form.guardianPhone}
          edit={isEditing}
          onChange={(v) => updateField("guardianPhone", v)}
          keyboardType="phone-pad"
        />
        <ProfileField
          label="Guardian's Address"
          value={form.guardianAddress}
          edit={isEditing}
          onChange={(v) => updateField("guardianAddress", v)}
          multiline
        />
      </ExpandableSection>

      <ExpandableSection
        title="GST Details"
        icon="business-outline"
        isExpanded={expandedSections.gst}
        onToggle={() => toggleSection("gst")}
        isEditing={isEditing}
      >
        <ProfileField
          label="GST Number"
          value={form.gstNumber}
          edit={isEditing}
          onChange={(v) => updateField("gstNumber", v)}
        />
        <ProfileField
          label="PAN Number"
          value={form.panNumber}
          edit={isEditing}
          onChange={(v) => updateField("panNumber", v)}
        />
        <ProfileField
          label="Company Name"
          value={form.companyName}
          edit={isEditing}
          onChange={(v) => updateField("companyName", v)}
        />
        <ProfileField
          label="Company Address"
          value={form.companyAddress}
          edit={isEditing}
          onChange={(v) => updateField("companyAddress", v)}
          multiline
        />
        <ProfileField
          label="Business Owner Name"
          value={form.businessOwnerName}
          edit={isEditing}
          onChange={(v) => updateField("businessOwnerName", v)}
        />
      </ExpandableSection>

      <ExpandableSection
        title="Other Details"
        icon="information-circle-outline"
        isExpanded={expandedSections.other}
        onToggle={() => toggleSection("other")}
        isEditing={isEditing}
      >
        <ProfileField
          label="Current Address"
          value={form.currentAddress}
          edit={isEditing}
          onChange={(v) => updateField("currentAddress", v)}
          multiline
        />
        <ProfileField
          label="Permanent Address"
          value={form.permanentAddress}
          edit={isEditing}
          onChange={(v) => updateField("permanentAddress", v)}
          multiline
        />
        <View style={styles.rowFields}>
          <View style={{ flex: 1 }}>
            <ProfileField
              label="Nationality"
              value={form.nationality}
              edit={isEditing}
              onChange={(v) => updateField("nationality", v)}
            />
          </View>
          <View style={{ flex: 1 }}>
            <ProfileField
              label="Mother Tongue"
              value={form.motherTongue}
              edit={isEditing}
              onChange={(v) => updateField("motherTongue", v)}
            />
          </View>
        </View>
        <ProfileField
          label="Office/Institute Name"
          value={form.officeInstituteName}
          edit={isEditing}
          onChange={(v) => updateField("officeInstituteName", v)}
        />
        <View style={styles.rowFields}>
          <View style={{ flex: 1 }}>
            <ProfileField
              label="Govt ID"
              value={form.govtIdNumber}
              edit={isEditing}
              onChange={(v) => updateField("govtIdNumber", v)}
            />
          </View>
          <View style={{ flex: 1 }}>
            <ProfileField
              label="Institute ID"
              value={form.instituteId}
              edit={isEditing}
              onChange={(v) => updateField("instituteId", v)}
            />
          </View>
        </View>
        <ProfileField
          label="Course/Batch Name"
          value={form.courseBatchName}
          edit={isEditing}
          onChange={(v) => updateField("courseBatchName", v)}
        />
        <View style={styles.rowFields}>
          <View style={{ flex: 1 }}>
            <ProfileField
              label="Biometric ID"
              value={form.biometricId}
              edit={isEditing}
              onChange={(v) => updateField("biometricId", v)}
            />
          </View>
          <View style={{ flex: 1 }}>
            <ProfileField
              label="Vehicle No"
              value={form.vehicleNumber}
              edit={isEditing}
              onChange={(v) => updateField("vehicleNumber", v)}
            />
          </View>
        </View>
      </ExpandableSection>
    </>
  );

  const renderBasicDetails = () => (
    <>
      <View style={styles.card}>
        <Text style={[styles.sectionTitle, F.bold]}>Personal Information</Text>
        {isEditing ? (
          <>
            <ProfileField
              label="Full Name"
              value={form.name}
              edit
              onChange={(v) => updateField("name", v)}
            />
            <ProfileField
              label="Phone"
              value={form.phone}
              edit
              onChange={(v) => updateField("phone", v)}
              keyboardType="phone-pad"
            />
            <ProfileField
              label="Email"
              value={form.email}
              edit
              onChange={(v) => updateField("email", v)}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <ProfileField
              label="Aadhaar"
              value={form.aadharNumber}
              edit
              onChange={(v) => updateField("aadharNumber", v)}
              keyboardType="numeric"
              maxLength={12}
            />
            <ProfileField
              label="Permanent Address"
              value={form.permanentAddress}
              edit
              onChange={(v) => updateField("permanentAddress", v)}
              multiline
            />
            <ProfileField
              label="Occupation"
              value={form.occupation}
              edit
              onChange={(v) => updateField("occupation", v)}
            />
            <ProfileField
              label="Work/College Address"
              value={form.occupationAddress}
              edit
              onChange={(v) => updateField("occupationAddress", v)}
              multiline
            />
          </>
        ) : (
          <>
            <InfoRow
              icon="call-outline"
              label="Phone"
              value={tenant.phone || tenant.contactnumber}
            />
            <InfoRow icon="mail-outline" label="Email" value={tenant.email} />
            <InfoRow
              icon="location-outline"
              label="Permanent Address"
              value={
                tenant.permanent_address ||
                tenant.permanentAddress ||
                tenant.address
              }
            />
            <InfoRow
              icon="briefcase-outline"
              label="Occupation"
              value={tenant.occupation}
            />
            <InfoRow
              icon="business-outline"
              label="Work/College Address"
              value={tenant.occupation_address || tenant.occupationAddress}
            />
          </>
        )}
      </View>

      <View style={styles.card}>
        <View style={styles.sectionTitleRow}>
          <Text style={[styles.sectionTitle, F.bold]}>Stay Details</Text>
          {isEditing && (
            <TouchableOpacity
              style={styles.changeRoomChip}
              onPress={openRoomChange}
            >
              <Ionicons name="bed-outline" size={14} color="#0c2461" />
              <Text style={[styles.changeRoomChipText, F.medium]}>
                Change Room
              </Text>
            </TouchableOpacity>
          )}
        </View>
        <InfoRow
          icon="calendar-outline"
          label="Stay Type"
          value={isDaily ? "Daily" : "Monthly"}
        />
        <InfoRow
          icon="log-in-outline"
          label="Check-In"
          value={formatDateTime(tenant.checkinDate, tenant.checkinTime)}
        />
        <InfoRow
          icon="log-out-outline"
          label="Check-Out"
          value={getCheckoutDisplay()}
        />
        <InfoRow
          icon="time-outline"
          label="Duration"
          value={getStayDurationText()}
        />
        <InfoRow
          icon="bed-outline"
          label="Room"
          value={`${room?.roomNumber || room?.room_number || EMPTY} - ${room?.type || "Standard"}`}
        />
      </View>

      <View style={styles.card}>
        <Text style={[styles.sectionTitle, F.bold]}>ID Proofs</Text>
        <View style={styles.idProofGrid}>
          {tenant.govtIdFront && (
            <IdProofThumb
              label="Govt ID Front"
              uri={tenant.govtIdFront}
              onPress={() => setShowImage(tenant.govtIdFront)}
            />
          )}
          {tenant.govtIdBack && (
            <IdProofThumb
              label="Govt ID Back"
              uri={tenant.govtIdBack}
              onPress={() => setShowImage(tenant.govtIdBack)}
            />
          )}
          {tenant.collegeOrJobId && (
            <IdProofThumb
              label="College/Job ID"
              uri={tenant.collegeOrJobId}
              onPress={() => setShowImage(tenant.collegeOrJobId)}
            />
          )}
          {tenant.otherId && (
            <IdProofThumb
              label="Other"
              uri={tenant.otherId}
              onPress={() => setShowImage(tenant.otherId)}
            />
          )}
          {tenant.id_proof && (
            <IdProofThumb
              label="ID Proof"
              uri={tenant.id_proof}
              onPress={() => setShowImage(tenant.id_proof)}
            />
          )}
          {tenant.userPhoto && (
            <IdProofThumb
              label="Photo"
              uri={tenant.userPhoto}
              onPress={() => setShowImage(tenant.userPhoto)}
            />
          )}
        </View>
      </View>
    </>
  );

  const renderPaymentHistory = () => (
    <View style={styles.card}>
      <Text style={[styles.sectionTitle, F.bold]}>Recent Payment</Text>
      {latestPayment ? (
        <View style={styles.paymentBox}>
          <View>
            <Text style={[styles.paymentAmount, F.bold]}>
              ₹{latestPayment.amount || 0}
            </Text>
            <Text style={[styles.paymentDate, F.regular]}>
              Paid on{" "}
              {formatPaymentDateTime(
                latestPayment.paymentDate || latestPayment.payment_date,
              )}
            </Text>
          </View>
          <View style={styles.successBadge}>
            <Text style={[styles.successText, F.medium]}>Success</Text>
          </View>
        </View>
      ) : (
        <Text style={{ color: "#ef4444", fontSize: 13 }}>
          No payments found
        </Text>
      )}

      {tenantStatus !== "left" && (
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => navigation.navigate("AddPayment", { tenantId: id })}
        >
          <LinearGradient
            colors={PRIMARY_GRADIENT}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.primaryBtn}
          >
            <Text style={[styles.primaryText, F.semibold]}>Add Payment</Text>
          </LinearGradient>
        </TouchableOpacity>
      )}
    </View>
  );

  const renderActivityLogs = () => (
    <View style={styles.card}>
      <Text style={[styles.sectionTitle, F.bold]}>Activity Logs</Text>
      <Text style={[styles.emptyText, F.regular]}>
        No activity logs available yet.
      </Text>
    </View>
  );

  return (
    <AppLayout
      title="Tenant Details"
      activeTab={activeTab}
      onTabChange={handleTabChange}
      showBack={true}
      navigation={navigation}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 120 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#0c2461"]}
          />
        }
      >
        {/* Top Card */}
        <LinearGradient colors={PRIMARY_GRADIENT} style={styles.topCard}>
          <View style={styles.topRow}>
            {tenant.userPhoto ? (
              <Image
                source={{ uri: tenant.userPhoto }}
                style={styles.avatarPhoto}
              />
            ) : (
              <View style={styles.avatar}>
                <Text style={[styles.avatarText, F.bold]}>
                  {(tenant.name || tenant.tenantName || "")
                    .slice(0, 2)
                    .toUpperCase()}
                </Text>
              </View>
            )}
            <View style={{ flex: 1, marginRight: 12 }}>
              <Text style={[styles.name, F.bold]} numberOfLines={1}>
                {tenant.name || tenant.tenantName}
              </Text>
              <Text style={[styles.room, F.regular]}>
                Room {room?.roomNumber || room?.room_number || EMPTY}
              </Text>
            </View>
            <View style={styles.topActions}>
              {tenantStatus !== "left" && (
                <TouchableOpacity
                  style={styles.iconCircle}
                  onPress={sendReminder}
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name="notifications-outline"
                    size={18}
                    color="#0c2461"
                  />
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={styles.iconCircle}
                onPress={previewApplicationForm}
                activeOpacity={0.8}
              >
                <Ionicons name="download-outline" size={18} color="#0c2461" />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.iconCircle}
                onPress={() => setShowMenu(true)}
                activeOpacity={0.8}
              >
                <Ionicons name="ellipsis-vertical" size={18} color="#0c2461" />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.topMetaRow}>
            <View
              style={[
                styles.activeBadge,
                tenantStatus === "notice"
                  ? styles.noticeBadge
                  : tenantStatus === "left"
                    ? styles.vacatedBadge
                    : styles.activeBadge,
              ]}
            >
              <Text style={[styles.badgeText, F.bold]}>
                {tenantStatus === "notice"
                  ? "NOTICE"
                  : tenantStatus === "left"
                    ? "VACATED"
                    : tenantStatus.toUpperCase()}
              </Text>
            </View>
            <View style={styles.paidBadge}>
              <Text style={[styles.badgeText, F.bold]}>{paymentStatus}</Text>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.amountRow}>
            <View>
              <Text style={[styles.labelLight, F.regular]}>Monthly Rent</Text>
              <Text style={[styles.amount, F.bold]}>
                ₹{tenant.rent || tenant.monthlyRent || 0}
              </Text>
            </View>
            <View>
              <Text style={[styles.labelLight, F.regular]}>Advance</Text>
              <Text style={[styles.amount, F.bold]}>
                ₹
                {tenant.advanceAmount ||
                  tenant.securityDeposit ||
                  tenant.deposit ||
                  0}
              </Text>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.appRow}>
            <Text style={[styles.appLabel, F.medium]}>
              Tenant app installed
            </Text>
            <View
              style={[
                styles.appBadge,
                tenant.appInstalled
                  ? styles.appBadgeActive
                  : styles.appBadgeInactive,
              ]}
            >
              <Text
                style={[
                  styles.appBadgeText,
                  tenant.appInstalled
                    ? styles.appBadgeTextActive
                    : styles.appBadgeTextInactive,
                  F.bold,
                ]}
              >
                {tenant.appInstalled ? "Active" : "Inactive"}
              </Text>
            </View>
          </View>
        </LinearGradient>

        {/* Screen Tabs */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.screenTabs}
        >
          {TABS.map((t) => (
            <TouchableOpacity
              key={t.key}
              style={[
                styles.screenTab,
                screenTab === t.key && styles.screenTabActive,
              ]}
              onPress={() => {
                setIsEditing(false);
                setScreenTab(t.key);
              }}
            >
              <Text
                style={[
                  styles.screenTabText,
                  screenTab === t.key && styles.screenTabTextActive,
                  F.semibold,
                ]}
              >
                {t.label}
              </Text>
              {screenTab === t.key && (
                <View style={styles.screenTabIndicator} />
              )}
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Tab Content */}
        {screenTab === "basic" && renderBasicDetails()}
        {screenTab === "profile" && renderProfileTab()}
        {screenTab === "payment" && renderPaymentHistory()}
        {screenTab === "activity" && renderActivityLogs()}
      </ScrollView>

      {/* Edit / Save Bar */}
      {(screenTab === "profile" || screenTab === "basic") && (
        <View style={styles.editBar}>
          {isEditing ? (
            <View style={styles.editBtnRow}>
              <TouchableOpacity style={styles.cancelBtn} onPress={handleCancel}>
                <Text style={[styles.cancelBtnText, F.semibold]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={handleSave}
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
                    <Text style={[styles.saveBtnText, F.semibold]}>Save</Text>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={styles.editBtn}
              onPress={() => setIsEditing(true)}
            >
              <Ionicons name="create-outline" size={18} color="#fff" />
              <Text style={[styles.editBtnText, F.semibold]}>
                {screenTab === "basic"
                  ? "Edit Basic Details"
                  : "Edit Profile Details"}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Three-dot Menu Modal */}
      <Modal visible={showMenu} transparent animationType="fade">
        <TouchableOpacity
          style={styles.menuOverlay}
          onPress={() => setShowMenu(false)}
          activeOpacity={1}
        >
          <View style={styles.menuContainer}>
            {tenantStatus === "active" && (
              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => {
                  setShowMenu(false);
                  updateStatus("notice_period");
                }}
              >
                <Ionicons name="time-outline" size={18} color="#B45309" />
                <Text style={[styles.menuItemText, F.semibold]}>
                  Mark as Notice Period
                </Text>
              </TouchableOpacity>
            )}

            {(tenantStatus === "notice" || tenantStatus === "left") && (
              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => handleActivate(tenantStatus)}
              >
                <Ionicons name="checkmark-outline" size={18} color="#16A34A" />
                <Text style={[styles.menuItemText, F.semibold]}>
                  Mark as Active
                </Text>
              </TouchableOpacity>
            )}

            {tenantStatus !== "left" && (
              <TouchableOpacity
                style={[styles.menuItem, styles.menuItemDanger]}
                onPress={() => {
                  setShowMenu(false);
                  vacateTenant();
                }}
              >
                <Ionicons
                  name="person-remove-outline"
                  size={18}
                  color="#EF4444"
                />
                <Text
                  style={[
                    styles.menuItemText,
                    styles.menuItemTextDanger,
                    F.semibold,
                  ]}
                >
                  Vacate Tenant
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Full Image Modal */}
      <Modal visible={!!showImage} transparent>
        <TouchableOpacity
          style={styles.modalContainer}
          onPress={() => setShowImage(false)}
        >
          <Image source={{ uri: showImage }} style={styles.fullImage} />
        </TouchableOpacity>
      </Modal>

      {/* Room Change / Activation Modal */}
      <Modal visible={showRoomModal} transparent animationType="slide">
        <View style={styles.modalBg}>
          <View style={styles.roomModal}>
            <Text style={[styles.modalTitle, F.bold]}>
              {activationMode ? "Select Room to Activate" : "Change Room"}
            </Text>
            {activationMode && (
              <Text
                style={{
                  color: "#6B7280",
                  fontSize: 12,
                  marginBottom: 12,
                  textAlign: "center",
                }}
              >
                This tenant was vacated. Choose a room to reactivate them.
              </Text>
            )}
            {availableRooms.length === 0 ? (
              <Text
                style={{
                  color: "#666",
                  textAlign: "center",
                  marginVertical: 20,
                }}
              >
                No rooms available
              </Text>
            ) : (
              <ScrollView
                showsVerticalScrollIndicator={false}
                style={{ maxHeight: 320 }}
              >
                {availableRooms.map((r) => (
                  <TouchableOpacity
                    key={r._id || r.id}
                    style={[
                      styles.roomOption,
                      selectedNewRoom?._id === r._id &&
                        styles.roomOptionSelected,
                    ]}
                    onPress={() => setSelectedNewRoom(r)}
                  >
                    <View>
                      <Text style={{ fontWeight: "600" }}>
                        Room {r.roomNumber || r.room_number}
                      </Text>
                      <Text style={{ fontSize: 12, color: "#666" }}>
                        {r.capacity} beds • {r.type}
                      </Text>
                    </View>
                    <Text>
                      {r.occupiedBeds || 0}/{r.capacity}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
            <View style={{ flexDirection: "row", gap: 10, marginTop: 16 }}>
              <TouchableOpacity
                style={[
                  styles.modalBtn,
                  { flex: 1, backgroundColor: "#f3f4f6" },
                ]}
                onPress={() => {
                  setShowRoomModal(false);
                  setActivationMode(false);
                  setSelectedNewRoom(null);
                }}
              >
                <Text style={{ textAlign: "center" }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.modalBtn,
                  { flex: 1, backgroundColor: "#0c2461" },
                ]}
                onPress={activationMode ? confirmActivateWithRoom : changeRoom}
                disabled={changingRoom}
              >
                <Text style={{ color: "#fff", textAlign: "center" }}>
                  {changingRoom
                    ? "Saving..."
                    : activationMode
                      ? "Activate"
                      : "Save"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Application Form Preview Modal */}
      <Modal
        visible={appFormPreviewVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setAppFormPreviewVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.previewModalContent}>
            <View style={styles.previewModalHeader}>
              <Text style={[styles.previewModalTitle, F.bold]}>
                Application Form Preview
              </Text>
              <TouchableOpacity onPress={() => setAppFormPreviewVisible(false)}>
                <Ionicons name="close" size={24} color="#374151" />
              </TouchableOpacity>
            </View>

            {appFormHtml ? (
              <WebView
                originWhitelist={["*"]}
                source={{ html: appFormHtml }}
                style={{ flex: 1 }}
              />
            ) : null}

            <TouchableOpacity
              style={styles.downloadBtn}
              onPress={downloadApplicationForm}
              disabled={appFormGenerating}
              activeOpacity={0.85}
            >
              {appFormGenerating ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Ionicons name="download-outline" size={20} color="#fff" />
                  <Text style={[styles.downloadBtnText, F.semibold]}>
                    Download / Share PDF
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </AppLayout>
  );
}

/* ─── Reusable Components ─── */

function ExpandableSection({
  title,
  icon,
  isExpanded,
  onToggle,
  children,
  isEditing,
}) {
  return (
    <View style={styles.sectionCard}>
      <TouchableOpacity
        style={styles.sectionHeader}
        onPress={onToggle}
        activeOpacity={0.8}
      >
        <View style={styles.sectionHeaderLeft}>
          <View style={styles.sectionIconBox}>
            <Ionicons name={icon} size={18} color="#0c2461" />
          </View>
          <Text style={[styles.sectionTitle, F.bold]}>{title}</Text>
        </View>
        <Ionicons
          name={isExpanded ? "chevron-up" : "chevron-down"}
          size={18}
          color="#6B7280"
        />
      </TouchableOpacity>
      {isExpanded && <View style={styles.sectionBody}>{children}</View>}
    </View>
  );
}

function ProfileField({
  label,
  value,
  edit,
  onChange,
  keyboardType,
  multiline,
  maxLength,
}) {
  return (
    <View style={styles.fieldContainer}>
      <Text style={[styles.fieldLabel, F.medium]}>{label}</Text>
      {edit ? (
        <TextInput
          style={[
            styles.fieldInput,
            multiline && styles.fieldInputMultiline,
            F.regular,
          ]}
          value={value}
          onChangeText={onChange}
          keyboardType={keyboardType}
          multiline={multiline}
          maxLength={maxLength}
          placeholder={`Enter ${label.toLowerCase()}`}
          placeholderTextColor="#9CA3AF"
        />
      ) : (
        <Text
          style={[styles.fieldValue, F.semibold]}
          numberOfLines={multiline ? 3 : 1}
        >
          {value || EMPTY}
        </Text>
      )}
    </View>
  );
}

function InfoRow({ icon, label, value }) {
  return (
    <View style={styles.infoRow}>
      <Ionicons name={icon} size={18} color="#0c2461" />
      <View style={{ marginLeft: 12, flex: 1 }}>
        <Text style={[styles.label, F.medium]}>{label}</Text>
        <Text style={[styles.value, F.semibold]} numberOfLines={2}>
          {value || EMPTY}
        </Text>
      </View>
    </View>
  );
}

function IdProofThumb({ label, uri, onPress }) {
  return (
    <TouchableOpacity
      style={styles.idThumb}
      onPress={onPress}
      activeOpacity={0.85}
    >
      <Image source={{ uri }} style={styles.idThumbImage} />
      <Text style={[styles.idThumbLabel, F.medium]} numberOfLines={1}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

/* ─── Styles ─── */
const styles = StyleSheet.create({
  topCard: {
    borderRadius: 18,
    padding: 20,
    margin: 16,
    marginBottom: 12,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
  },
  avatarPhoto: {
    width: 56,
    height: 56,
    borderRadius: 28,
    marginRight: 14,
    backgroundColor: "rgba(255,255,255,0.2)",
  },
  avatarText: {
    color: "#fff",
    fontSize: 18,
  },
  name: {
    color: "#fff",
    fontSize: 16,
  },
  room: {
    color: "#E0E7FF",
    fontSize: 12,
    marginTop: 2,
  },
  activeBadge: {
    backgroundColor: "#22C55E",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 4,
    alignSelf: "flex-start",
  },
  noticeBadge: { backgroundColor: "#f59e0b" },
  vacatedBadge: { backgroundColor: "#ef4444" },
  paidBadge: {
    backgroundColor: "#0c2461",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: "flex-start",
  },
  badgeText: {
    color: "#fff",
    fontSize: 10,
    letterSpacing: 0.5,
  },
  divider: {
    height: 1,
    backgroundColor: "rgba(255,255,255,0.3)",
    marginVertical: 16,
  },
  amountRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  labelLight: {
    color: "#E0E7FF",
    fontSize: 12,
  },
  amount: {
    color: "#fff",
    fontSize: 16,
    marginTop: 2,
  },
  appRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  appLabel: {
    color: "#E0E7FF",
    fontSize: 13,
  },
  appBadge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 12,
  },
  appBadgeActive: {
    backgroundColor: "#22C55E",
  },
  appBadgeInactive: {
    backgroundColor: "rgba(255,255,255,0.2)",
  },
  appBadgeText: {
    fontSize: 11,
    color: "#fff",
    letterSpacing: 0.5,
  },
  appBadgeTextActive: {
    color: "#fff",
  },
  appBadgeTextInactive: {
    color: "#fff",
  },
  topActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  iconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "rgba(255,255,255,0.95)",
    justifyContent: "center",
    alignItems: "center",
  },
  topMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 12,
  },
  sectionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  changeRoomChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#F3F4F6",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  changeRoomChipText: {
    fontSize: 12,
    color: "#0c2461",
  },

  /* Screen Tabs */
  screenTabs: {
    paddingHorizontal: 16,
    gap: 18,
    paddingBottom: 8,
  },
  screenTab: {
    paddingVertical: 10,
    position: "relative",
  },
  screenTabActive: {},
  screenTabText: {
    fontSize: 13,
    color: "#9CA3AF",
  },
  screenTabTextActive: {
    color: "#0c2461",
  },
  screenTabIndicator: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 2.5,
    backgroundColor: "#0c2461",
    borderRadius: 2,
  },

  /* Cards */
  card: {
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 16,
    marginHorizontal: 16,
    marginBottom: 16,
    borderWidth: 0.5,
    borderColor: "#F3F4F6",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  sectionCard: {
    backgroundColor: "#fff",
    borderRadius: 16,
    marginHorizontal: 16,
    marginBottom: 14,
    borderWidth: 0.5,
    borderColor: "#F3F4F6",
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
  },
  sectionHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  sectionIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "#EFF6FF",
    justifyContent: "center",
    alignItems: "center",
  },
  sectionTitle: {
    fontSize: 15,
    color: "#111827",
  },
  sectionBody: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  editHint: {
    fontSize: 12,
    color: "#6B7280",
    marginHorizontal: 16,
    marginBottom: 12,
  },

  /* Fields */
  fieldContainer: {
    marginBottom: 12,
  },
  fieldLabel: {
    fontSize: 11,
    color: "#9CA3AF",
    marginBottom: 4,
  },
  fieldValue: {
    fontSize: 14,
    color: "#111827",
  },
  fieldInput: {
    backgroundColor: "#F9FAFB",
    borderRadius: 10,
    padding: 12,
    fontSize: 14,
    borderWidth: 1,
    borderColor: "#F3F4F6",
    color: "#111827",
  },
  fieldInputMultiline: {
    height: 70,
    textAlignVertical: "top",
  },
  rowFields: {
    flexDirection: "row",
    gap: 12,
  },

  /* Info rows */
  infoRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 14,
  },
  label: {
    fontSize: 11,
    color: "#6B7280",
  },
  value: {
    fontSize: 14,
    color: "#111827",
    marginTop: 1,
  },

  /* ID Proofs */
  idProofGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  idThumb: {
    width: "30%",
    alignItems: "center",
  },
  idThumbImage: {
    width: "100%",
    aspectRatio: 1,
    borderRadius: 12,
    backgroundColor: "#F3F4F6",
  },
  idThumbLabel: {
    fontSize: 10,
    color: "#6B7280",
    marginTop: 4,
  },

  /* Payment */
  paymentBox: {
    backgroundColor: "#F0FDF4",
    padding: 16,
    borderRadius: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  paymentAmount: {
    fontSize: 16,
    color: "#111827",
  },
  paymentDate: {
    fontSize: 12,
    color: "#6B7280",
    marginTop: 2,
  },
  successBadge: {
    backgroundColor: "#86EFAC",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  successText: {
    fontSize: 11,
    color: "#14532D",
  },

  /* Empty */
  emptyText: {
    color: "#9CA3AF",
    fontSize: 13,
    textAlign: "center",
    marginTop: 10,
  },

  /* Buttons */
  primaryBtn: {
    padding: 14,
    borderRadius: 14,
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
    marginBottom: 10,
  },
  primaryText: {
    color: "#fff",
    fontSize: 14,
  },
  /* Edit Bar */
  editBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "#fff",
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
  },
  editBtn: {
    backgroundColor: "#0c2461",
    padding: 16,
    borderRadius: 14,
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
  },
  editBtnText: {
    color: "#fff",
    fontSize: 15,
  },
  editBtnRow: {
    flexDirection: "row",
    gap: 12,
  },
  cancelBtn: {
    flex: 1,
    backgroundColor: "#F3F4F6",
    padding: 16,
    borderRadius: 14,
    alignItems: "center",
  },
  cancelBtnText: {
    color: "#374151",
    fontSize: 15,
  },
  saveBtn: {
    flex: 2,
    padding: 16,
    borderRadius: 14,
    alignItems: "center",
  },
  saveBtnText: {
    color: "#fff",
    fontSize: 15,
  },

  /* Menu */
  menuOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "flex-start",
    alignItems: "flex-end",
    paddingTop: 110,
    paddingRight: 16,
  },
  menuContainer: {
    backgroundColor: "#fff",
    borderRadius: 16,
    paddingVertical: 8,
    minWidth: 210,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 6,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  menuItemText: {
    fontSize: 14,
    color: "#111827",
  },
  menuItemDanger: {},
  menuItemTextDanger: {
    color: "#EF4444",
  },

  /* Modal */
  modalContainer: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.85)",
    justifyContent: "center",
    alignItems: "center",
  },
  fullImage: {
    width: "90%",
    height: "70%",
    borderRadius: 12,
    resizeMode: "contain",
  },
  modalBg: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    padding: 20,
  },
  roomModal: { backgroundColor: "#fff", borderRadius: 16, padding: 20 },
  modalTitle: { fontSize: 18, color: "#0c2461", marginBottom: 16 },
  roomOption: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    marginBottom: 10,
  },
  roomOptionSelected: { borderColor: "#0c2461", backgroundColor: "#eef2ff" },
  modalBtn: { padding: 14, borderRadius: 10 },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  previewModalContent: {
    flex: 1,
    backgroundColor: "#fff",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    marginTop: 40,
    overflow: "hidden",
  },
  previewModalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 18,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  previewModalTitle: {
    fontSize: 17,
    color: "#111827",
  },
  downloadBtn: {
    backgroundColor: "#0c2461",
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 16,
    margin: 16,
    borderRadius: 16,
    gap: 10,
  },
  downloadBtnText: {
    color: "#fff",
    fontSize: 15,
  },
});
