import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  Image,
  Platform,
  ActivityIndicator,
  KeyboardAvoidingView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as ImagePicker from "expo-image-picker";
import AppLayout from "../../layout/AppLayout";
import { PRIMARY_GRADIENT } from "../../helper/color";
import AsyncStorage from "@react-native-async-storage/async-storage";
import DateTimePicker from "@react-native-community/datetimepicker";
import Toast from "react-native-toast-message";
import API from "../../services/api";
import { getHostelId } from "../../helper/hostelHelper";

const F = {
  regular: { fontFamily: "Poppins_400Regular" },
  medium: { fontFamily: "Poppins_500Medium" },
  semibold: { fontFamily: "Poppins_600SemiBold" },
  bold: { fontFamily: "Poppins_700Bold" },
};

const ID_PROOFS = [
  { key: "govtIdFront", label: "Govt ID Front", icon: "card-outline", mandatory: true },
  { key: "govtIdBack", label: "Govt ID Back", icon: "card-outline", mandatory: true },
  { key: "collegeOrJobId", label: "College/Job ID", icon: "school-outline", mandatory: false },
  { key: "otherId", label: "Other", icon: "document-outline", mandatory: false },
];

const RENTAL_FREQUENCIES = [
  { label: "Monthly", value: "monthly" },
  { label: "Daily", value: "daily" },
  { label: "Weekly", value: "weekly" },
  { label: "Manually", value: "manually" },
];

export default function AddTenantScreen({ navigation }) {
  const [activeTab, setActiveTab] = useState("Tenants");
  const [formTab, setFormTab] = useState("tenant"); // tenant | stay | payment

  // Personal
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [altPhone, setAltPhone] = useState("");
  const [email, setEmail] = useState("");
  const [aadhaar, setAadhaar] = useState("");
  const [permanentAddress, setPermanentAddress] = useState("");
  const [passportPhoto, setPassportPhoto] = useState(null);

  // ID Proofs
  const [idProofs, setIdProofs] = useState({
    govtIdFront: null,
    govtIdBack: null,
    collegeOrJobId: null,
    otherId: null,
  });

  // Occupation
  const [occupation, setOccupation] = useState("");
  const [occupationAddress, setOccupationAddress] = useState("");

  // Stay
  const [stayType, setStayType] = useState("monthly");
  const [moveInDate, setMoveInDate] = useState(new Date());
  const [moveOutDate, setMoveOutDate] = useState(null);
  const [stayMonths, setStayMonths] = useState("11");
  const [checkinTime, setCheckinTime] = useState("");
  const [checkoutTime, setCheckoutTime] = useState("");

  // Agreement terms
  const [lockInPeriod, setLockInPeriod] = useState("6");
  const [noticePeriod, setNoticePeriod] = useState("30");
  const [agreementPeriod, setAgreementPeriod] = useState("11");

  // Room
  const [rooms, setRooms] = useState([]);
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [showRooms, setShowRooms] = useState(false);

  // Payment
  const [monthlyRent, setMonthlyRent] = useState("");
  const [securityDeposit, setSecurityDeposit] = useState("");
  const [rentalFrequency, setRentalFrequency] = useState("monthly");
  const [rentDueDay, setRentDueDay] = useState("1");

  const [showDatePicker, setShowDatePicker] = useState(null); // 'movein'
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const today = new Date();

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    navigation.navigate(tab);
  };

  // Load available rooms
  useEffect(() => {
    const loadRooms = async () => {
      try {
        const hostelId = await getHostelId();
        if (!hostelId) return;

        const res = await API.get(`/rooms?hostelId=${hostelId}`);
        let allRooms = [];
        if (res && res.data && res.data.data && Array.isArray(res.data.data)) {
          allRooms = res.data.data;
        } else if (res && res.data && Array.isArray(res.data)) {
          allRooms = res.data;
        } else if (res && Array.isArray(res)) {
          allRooms = res;
        }

        const availableRooms = allRooms.filter(
          (r) => r.isAvailable !== false && (r.occupiedBeds || 0) < (r.capacity || 0)
        );

        setRooms(availableRooms);
      } catch (e) {
        console.log("Error loading rooms:", e);
      }
    };

    loadRooms();
  }, []);

  // Auto calculate move-out date
  useEffect(() => {
    if (stayType === "monthly" && moveInDate && stayMonths) {
      const months = parseInt(stayMonths) || 0;
      const date = new Date(moveInDate);
      date.setMonth(date.getMonth() + months);
      setMoveOutDate(date);
    }
  }, [moveInDate, stayMonths, stayType]);

  const formatDate = (date) => {
    if (!date) return "";
    const d = new Date(date);
    return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
  };

  const toISODate = (date) => {
    if (!date) return "";
    const d = new Date(date);
    return d.toISOString().split("T")[0];
  };

  /* ---------------- IMAGE PICKER ---------------- */

  const requestPermissions = async () => {
    const cameraPerm = await ImagePicker.requestCameraPermissionsAsync();
    const galleryPerm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!cameraPerm.granted || !galleryPerm.granted) {
      Alert.alert("Permission Required", "Camera & Gallery access needed.");
      return false;
    }
    return true;
  };

  const pickImage = async (source, setter) => {
    const granted = await requestPermissions();
    if (!granted) return;

    const options = { mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.7 };
    const result = source === "camera" ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);

    if (!result.canceled && result.assets?.[0]?.uri) {
      setter(result.assets[0].uri);
    }
  };

  const showImageOptions = (setter) => {
    Alert.alert("Upload Photo", "Choose an option", [
      { text: "Camera", onPress: () => pickImage("camera", setter) },
      { text: "Gallery", onPress: () => pickImage("gallery", setter) },
      { text: "Cancel", style: "cancel" },
    ]);
  };

  const updateIdProof = (key, uri) => {
    setIdProofs((prev) => ({ ...prev, [key]: uri }));
  };

  /* ---------------- UPLOAD IMAGE TO IMGBB ---------------- */
  const uploadImageToImgBB = async (imageUri) => {
    try {
      const response = await fetch(imageUri);
      const blob = await response.blob();

      const base64 = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result.split(",")[1]);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });

      const formData = new FormData();
      formData.append("image", base64);

      const imgbbResponse = await fetch(`https://api.imgbb.com/1/upload?key=48a2d45db6dcd91b2a15e9aedb530fc3`, {
        method: "POST",
        body: formData,
      });

      const imgbbData = await imgbbResponse.json();
      if (imgbbData.success) return imgbbData.data.url;
      return null;
    } catch (error) {
      console.log("Image upload error:", error);
      return null;
    }
  };

  /* ---------------- VALIDATION ---------------- */
  const validatePhone = (number) => /^[6-9]\d{9}$/.test(number);
  const validateEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const validateCurrentTab = () => {
    let newErrors = {};

    if (formTab === "tenant") {
      if (!name.trim()) newErrors.name = "Name is required";
      if (!phone.trim()) newErrors.phone = "Phone is required";
      else if (!validatePhone(phone)) newErrors.phone = "Invalid phone number";

      if (altPhone && !validatePhone(altPhone)) newErrors.altPhone = "Invalid phone number";
      if (email && !validateEmail(email)) newErrors.email = "Invalid email";
      if (!aadhaar || aadhaar.length !== 12) newErrors.aadhaar = "Aadhaar must be 12 digits";
      if (!permanentAddress.trim()) newErrors.permanentAddress = "Address required";
      if (!idProofs.govtIdFront) newErrors.govtIdFront = "Govt ID Front required";
      if (!idProofs.govtIdBack) newErrors.govtIdBack = "Govt ID Back required";
    }

    if (formTab === "stay") {
      if (!selectedRoom) newErrors.room = "Select a room";
      if (!stayMonths || parseInt(stayMonths) <= 0) newErrors.stayMonths = "Invalid stay duration";
      if (!lockInPeriod) newErrors.lockInPeriod = "Required";
      if (!noticePeriod) newErrors.noticePeriod = "Required";
      if (!agreementPeriod) newErrors.agreementPeriod = "Required";
    }

    if (formTab === "payment") {
      if (!monthlyRent) newErrors.monthlyRent = "Rent required";
      if (!securityDeposit) newErrors.securityDeposit = "Deposit required";
      if (!rentDueDay || parseInt(rentDueDay) < 1 || parseInt(rentDueDay) > 31)
        newErrors.rentDueDay = "Invalid day";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const goToTab = (tab) => {
    if (validateCurrentTab()) {
      setFormTab(tab);
      setErrors({});
    } else {
      Toast.show({ type: "error", text1: "Please fix the errors" });
    }
  };

  /* ---------------- SUBMIT ---------------- */
  const handleAddTenant = async () => {
    // Validate all tabs before submit
    let allErrors = {};

    if (!name.trim()) allErrors.name = "Name is required";
    if (!phone.trim() || !validatePhone(phone)) allErrors.phone = "Valid phone required";
    if (altPhone && !validatePhone(altPhone)) allErrors.altPhone = "Invalid alt phone";
    if (email && !validateEmail(email)) allErrors.email = "Invalid email";
    if (!aadhaar || aadhaar.length !== 12) allErrors.aadhaar = "Aadhaar must be 12 digits";
    if (!permanentAddress.trim()) allErrors.permanentAddress = "Address required";
    if (!idProofs.govtIdFront) allErrors.govtIdFront = "Govt ID Front required";
    if (!idProofs.govtIdBack) allErrors.govtIdBack = "Govt ID Back required";
    if (!selectedRoom) allErrors.room = "Select a room";
    if (!monthlyRent) allErrors.monthlyRent = "Rent required";
    if (!securityDeposit) allErrors.securityDeposit = "Deposit required";

    if (Object.keys(allErrors).length > 0) {
      setErrors(allErrors);
      Toast.show({ type: "error", text1: "Please fill all required fields" });
      return;
    }

    try {
      setLoading(true);
      const hostelId = await getHostelId();

      const uploadPromises = {
        govtIdFront: idProofs.govtIdFront ? uploadImageToImgBB(idProofs.govtIdFront) : Promise.resolve(null),
        govtIdBack: idProofs.govtIdBack ? uploadImageToImgBB(idProofs.govtIdBack) : Promise.resolve(null),
        collegeOrJobId: idProofs.collegeOrJobId ? uploadImageToImgBB(idProofs.collegeOrJobId) : Promise.resolve(null),
        otherId: idProofs.otherId ? uploadImageToImgBB(idProofs.otherId) : Promise.resolve(null),
        userPhoto: passportPhoto ? uploadImageToImgBB(passportPhoto) : Promise.resolve(null),
      };

      const uploaded = await Promise.all(Object.values(uploadPromises));
      const keys = Object.keys(uploadPromises);
      const uploadedProofs = {};
      keys.forEach((k, i) => (uploadedProofs[k] = uploaded[i]));

      const tenantData = {
        hostelId,
        name: name.trim(),
        contactnumber: phone.trim(),
        phone: phone.trim(),
        altPhone: altPhone.trim(),
        email: email.trim(),
        aadharNumber: aadhaar.trim(),
        permanentAddress: permanentAddress.trim(),
        occupation: occupation.trim(),
        occupationAddress: occupationAddress.trim(),
        userPhoto: uploadedProofs.userPhoto,
        govtIdFront: uploadedProofs.govtIdFront,
        govtIdBack: uploadedProofs.govtIdBack,
        collegeOrJobId: uploadedProofs.collegeOrJobId,
        otherId: uploadedProofs.otherId,
        roomId: selectedRoom._id || selectedRoom.id,
        bedNumber: 1,
        monthlyRent: parseFloat(monthlyRent),
        advanceAmount: parseFloat(securityDeposit || 0),
        securityDeposit: parseFloat(securityDeposit || 0),
        joiningDate: toISODate(moveInDate),
        stayType,
        stayMonths: parseInt(stayMonths) || 1,
        checkinDate: toISODate(moveInDate),
        checkoutDate: moveOutDate ? toISODate(moveOutDate) : undefined,
        checkinTime,
        checkoutTime,
        lockInPeriod: parseInt(lockInPeriod) || 0,
        noticePeriod: parseInt(noticePeriod) || 0,
        agreementPeriod: parseInt(agreementPeriod) || 0,
        rentalFrequency,
        rentDueDay: parseInt(rentDueDay) || 1,
      };

      const res = await API.post("/tenants", tenantData);

      if (!res.data?.success && !res.data?.tenant) {
        throw new Error(res.data?.message || "Failed to add tenant");
      }

      setLoading(false);
      Alert.alert("Success ✅", "Tenant added successfully!", [{ text: "OK", onPress: () => navigation.goBack() }]);
    } catch (err) {
      console.log("Add tenant error:", err.response?.data || err.message);
      setLoading(false);
      const errorMsg = err.response?.data?.message || err.response?.data?.error || "Failed to add tenant. Please try again.";
      Alert.alert("Error", errorMsg);
    }
  };

  if (loading) {
    return (
      <AppLayout title={"Add New Tenant"}>
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          <ActivityIndicator size="large" color="#0c2461" />
          <Text style={{ marginTop: 10 }}>Adding Tenant...</Text>
        </View>
      </AppLayout>
    );
  }

  return (
    <AppLayout title="Add New Tenant" activeTab={activeTab} onTabChange={handleTabChange} showBack={true} navigation={navigation}>
      {/* TABS */}
      <View style={styles.tabBar}>
        <TabButton label="Tenant Details" active={formTab === "tenant"} onPress={() => setFormTab("tenant")} />
        <TabButton label="Stay Details" active={formTab === "stay"} onPress={() => setFormTab("stay")} />
        <TabButton label="Payment Details" active={formTab === "payment"} onPress={() => setFormTab("payment")} />
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.container}>
          {formTab === "tenant" && (
            <>
              <SectionCard title="Personal Information" icon="person-outline">
                <Input label="Full Name" value={name} onChangeText={setName} error={errors.name} placeholder="Enter full name" />
                <Input
                  label="Phone Number"
                  value={phone}
                  onChangeText={setPhone}
                  error={errors.phone}
                  placeholder="Enter phone number"
                  keyboardType="numeric"
                  maxLength={10}
                />
                <Input
                  label="Alternative Contact"
                  value={altPhone}
                  onChangeText={setAltPhone}
                  error={errors.altPhone}
                  placeholder="Enter alternate number"
                  keyboardType="numeric"
                  maxLength={10}
                />
                <Input
                  label="Aadhaar Number"
                  value={aadhaar}
                  onChangeText={(text) => setAadhaar(text.replace(/[^0-9]/g, "").slice(0, 12))}
                  error={errors.aadhaar}
                  placeholder="Enter 12 digit aadhaar"
                  keyboardType="numeric"
                  maxLength={12}
                />
                <Input
                  label="Email Address"
                  value={email}
                  onChangeText={setEmail}
                  error={errors.email}
                  placeholder="Enter email"
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
                <Input
                  label="Permanent Address"
                  value={permanentAddress}
                  onChangeText={setPermanentAddress}
                  error={errors.permanentAddress}
                  placeholder="Enter permanent address"
                  multiline
                  textArea
                />
              </SectionCard>

              <SectionCard title="ID Proofs" icon="id-card-outline">
                <Text style={[styles.idProofHint, F.regular]}>
                  Govt ID Front & Back are mandatory. Swipe horizontally to see all.
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.idProofScroll}>
                  {ID_PROOFS.map((item) => (
                    <IdProofCard
                      key={item.key}
                      item={item}
                      uri={idProofs[item.key]}
                      onPress={() => showImageOptions((uri) => updateIdProof(item.key, uri))}
                      error={errors[item.key]}
                    />
                  ))}
                </ScrollView>
              </SectionCard>

              <SectionCard title="Passport Size Photo" icon="camera-outline">
                <PhotoUploader uri={passportPhoto} onPress={() => showImageOptions(setPassportPhoto)} label="Upload Passport Photo" />
              </SectionCard>

              <SectionCard title="Occupation Details" icon="briefcase-outline">
                <Input
                  label="Occupation (Job/Student/Business)"
                  value={occupation}
                  onChangeText={setOccupation}
                  error={errors.occupation}
                  placeholder="Enter occupation"
                />
                <Input
                  label="Work / College Address"
                  value={occupationAddress}
                  onChangeText={setOccupationAddress}
                  error={errors.occupationAddress}
                  placeholder="Enter work/college address"
                  multiline
                  textArea
                />
              </SectionCard>

              <TouchableOpacity style={styles.nextBtn} onPress={() => goToTab("stay")}>
                <LinearGradient colors={PRIMARY_GRADIENT} style={styles.gradientBtn}>
                  <Text style={[styles.gradientBtnText, F.semibold]}>Next: Stay Details</Text>
                  <Ionicons name="arrow-forward" size={18} color="#fff" />
                </LinearGradient>
              </TouchableOpacity>
            </>
          )}

          {formTab === "stay" && (
            <>
              <SectionCard title="Stay Duration" icon="calendar-outline">
                <DateField
                  label="Move-in Date"
                  value={moveInDate ? formatDate(moveInDate) : ""}
                  onPress={() => setShowDatePicker("movein")}
                  placeholder="Select move-in date"
                />

                <Input
                  label="Stay Duration (Months)"
                  value={stayMonths}
                  onChangeText={setStayMonths}
                  error={errors.stayMonths}
                  keyboardType="numeric"
                  placeholder="e.g. 11"
                />

                <DateField label="Move-out Date" value={moveOutDate ? formatDate(moveOutDate) : ""} placeholder="Auto calculated" disabled />

                <View style={styles.rowInputGroup}>
                  <Input
                    label="Check-in Time"
                    value={checkinTime}
                    onChangeText={setCheckinTime}
                    placeholder="09:00"
                    containerStyle={{ flex: 1 }}
                  />
                  <Input
                    label="Check-out Time"
                    value={checkoutTime}
                    onChangeText={setCheckoutTime}
                    placeholder="10:00"
                    containerStyle={{ flex: 1 }}
                  />
                </View>
              </SectionCard>

              <SectionCard title="Agreement Terms" icon="document-text-outline">
                <View style={styles.rowInputGroup}>
                  <Input
                    label="Lock-in (Months)"
                    value={lockInPeriod}
                    onChangeText={setLockInPeriod}
                    error={errors.lockInPeriod}
                    keyboardType="numeric"
                    placeholder="6"
                    containerStyle={{ flex: 1 }}
                  />
                  <Input
                    label="Notice (Days)"
                    value={noticePeriod}
                    onChangeText={setNoticePeriod}
                    error={errors.noticePeriod}
                    keyboardType="numeric"
                    placeholder="30"
                    containerStyle={{ flex: 1 }}
                  />
                  <Input
                    label="Agreement (Months)"
                    value={agreementPeriod}
                    onChangeText={setAgreementPeriod}
                    error={errors.agreementPeriod}
                    keyboardType="numeric"
                    placeholder="11"
                    containerStyle={{ flex: 1 }}
                  />
                </View>
              </SectionCard>

              <SectionCard title="Stay Type" icon="moon-outline">
                <View style={styles.stayTypeContainer}>
                  <TouchableOpacity
                    style={[styles.stayTypeBtn, stayType === "monthly" && styles.stayTypeBtnActive]}
                    onPress={() => setStayType("monthly")}
                  >
                    <Ionicons name="calendar" size={18} color={stayType === "monthly" ? "#fff" : "#6B7280"} />
                    <Text style={[styles.stayTypeBtnText, stayType === "monthly" && styles.stayTypeBtnTextActive]}>
                      Monthly Stay
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.stayTypeBtn, stayType === "daily" && styles.stayTypeBtnActiveDaily]}
                    onPress={() => setStayType("daily")}
                  >
                    <Ionicons name="today" size={18} color={stayType === "daily" ? "#fff" : "#6B7280"} />
                    <Text style={[styles.stayTypeBtnText, stayType === "daily" && styles.stayTypeBtnTextActive]}>
                      Daily Stay
                    </Text>
                  </TouchableOpacity>
                </View>
              </SectionCard>

              <SectionCard title="Room Assignment" icon="bed-outline">
                <TouchableOpacity
                  style={[styles.dropdown, errors.room && styles.errorBorder]}
                  onPress={() => setShowRooms(!showRooms)}
                >
                  <Text style={[styles.dropdownText, F.medium]}>
                    {selectedRoom ? `Room ${selectedRoom.roomNumber || selectedRoom.room_number}` : "Select a room"}
                  </Text>
                  <Ionicons name={showRooms ? "chevron-up" : "chevron-down"} size={18} color="#6B7280" />
                </TouchableOpacity>
                {errors.room && <Text style={styles.errorText}>{errors.room}</Text>}

                {showRooms && (
                  <View style={styles.dropdownMenu}>
                    {rooms.map((room) => (
                      <TouchableOpacity
                        key={room._id || room.id}
                        style={styles.dropdownItem}
                        onPress={() => {
                          setSelectedRoom(room);
                          const rent = room.rentPerBed || room.rent_per_bed || 0;
                          setMonthlyRent(String(rent));
                          setShowRooms(false);
                        }}
                      >
                        <Text style={F.regular}>
                          Room {room.roomNumber || room.room_number} • {(room.occupiedBeds || room.occupied_beds || 0)}/
                          {room.capacity} occupied
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </SectionCard>

              <View style={styles.navBtnRow}>
                <TouchableOpacity style={styles.backBtn} onPress={() => setFormTab("tenant")}>
                  <Text style={[styles.backBtnText, F.semibold]}>Back</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.nextBtnFlex} onPress={() => goToTab("payment")}>
                  <LinearGradient colors={PRIMARY_GRADIENT} style={styles.gradientBtn}>
                    <Text style={[styles.gradientBtnText, F.semibold]}>Next: Payment</Text>
                    <Ionicons name="arrow-forward" size={18} color="#fff" />
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </>
          )}

          {formTab === "payment" && (
            <>
              <SectionCard title="Payment Terms" icon="cash-outline">
                <Text style={[styles.inputLabel, F.medium]}>Rental Frequency</Text>
                <View style={styles.frequencyRow}>
                  {RENTAL_FREQUENCIES.map((freq) => (
                    <TouchableOpacity
                      key={freq.value}
                      style={[styles.freqChip, rentalFrequency === freq.value && styles.freqChipActive]}
                      onPress={() => setRentalFrequency(freq.value)}
                    >
                      <Text
                        style={[styles.freqChipText, rentalFrequency === freq.value && styles.freqChipTextActive, F.medium]}
                      >
                        {freq.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <Input
                  label="Add Rent On (Day of month)"
                  value={rentDueDay}
                  onChangeText={setRentDueDay}
                  error={errors.rentDueDay}
                  keyboardType="numeric"
                  placeholder="e.g. 1"
                  maxLength={2}
                />

                <Input
                  label="Fixed Rent (₹)"
                  value={monthlyRent}
                  onChangeText={setMonthlyRent}
                  error={errors.monthlyRent}
                  keyboardType="numeric"
                  placeholder="Enter monthly rent"
                />

                <Input
                  label="Security Deposit (₹)"
                  value={securityDeposit}
                  onChangeText={setSecurityDeposit}
                  error={errors.securityDeposit}
                  keyboardType="numeric"
                  placeholder="Enter security deposit"
                />
              </SectionCard>

              <View style={styles.navBtnRow}>
                <TouchableOpacity style={styles.backBtn} onPress={() => setFormTab("stay")}>
                  <Text style={[styles.backBtnText, F.semibold]}>Back</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.nextBtnFlex} onPress={handleAddTenant}>
                  <LinearGradient colors={PRIMARY_GRADIENT} style={styles.gradientBtn}>
                    <Text style={[styles.gradientBtnText, F.semibold]}>Add Tenant</Text>
                    <Ionicons name="checkmark" size={18} color="#fff" />
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      {showDatePicker && (
        <DateTimePicker
          value={moveInDate || today}
          mode="date"
          display="default"
          onChange={(event, selectedDate) => {
            setShowDatePicker(null);
            if (selectedDate) setMoveInDate(selectedDate);
          }}
        />
      )}
    </AppLayout>
  );
}

/* ─── Reusable Components ─── */

function TabButton({ label, active, onPress }) {
  return (
    <TouchableOpacity style={[styles.tabBtn, active && styles.tabBtnActive]} onPress={onPress} activeOpacity={0.8}>
      <Text style={[styles.tabBtnText, active && styles.tabBtnTextActive, F.semibold]}>{label}</Text>
      {active && <View style={styles.tabIndicator} />}
    </TouchableOpacity>
  );
}

function SectionCard({ title, icon, children }) {
  return (
    <View style={styles.sectionCard}>
      <View style={styles.sectionHeader}>
        <View style={styles.sectionIconBox}>
          <Ionicons name={icon} size={18} color="#0c2461" />
        </View>
        <Text style={[styles.sectionTitle, F.bold]}>{title}</Text>
      </View>
      {children}
    </View>
  );
}

function Input({ label, value, onChangeText, placeholder, keyboardType, autoCapitalize, multiline, textArea, maxLength, error, containerStyle }) {
  return (
    <View style={[{ marginBottom: 14 }, containerStyle]}>
      <Text style={[styles.inputLabel, F.medium]}>{label}</Text>
      <TextInput
        style={[styles.input, textArea && styles.textArea, error && styles.errorBorder, F.regular]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#9CA3AF"
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        multiline={multiline}
        maxLength={maxLength}
      />
      {error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
}

function DateField({ label, value, onPress, placeholder, disabled }) {
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={[styles.inputLabel, F.medium]}>{label}</Text>
      <TouchableOpacity
        style={[styles.dateField, !value && styles.dateFieldEmpty, disabled && styles.dateFieldDisabled]}
        onPress={onPress}
        disabled={disabled}
        activeOpacity={0.8}
      >
        <Text style={[styles.dateFieldText, !value && styles.dateFieldPlaceholder, F.regular]}>{value || placeholder}</Text>
        <Ionicons name="calendar-outline" size={18} color={disabled ? "#9CA3AF" : "#0c2461"} />
      </TouchableOpacity>
    </View>
  );
}

function IdProofCard({ item, uri, onPress, error }) {
  return (
    <TouchableOpacity style={[styles.idProofCard, error && styles.errorBorder]} onPress={onPress} activeOpacity={0.85}>
      {uri ? (
        <Image source={{ uri }} style={styles.idProofImage} />
      ) : (
        <View style={styles.idProofPlaceholder}>
          <Ionicons name={item.icon} size={24} color="#9CA3AF" />
        </View>
      )}
      <View style={styles.idProofLabelRow}>
        <Text style={[styles.idProofLabel, F.medium]} numberOfLines={1}>
          {item.label}
        </Text>
        {item.mandatory && <Text style={styles.mandatoryDot}>●</Text>}
      </View>
      {uri && (
        <View style={styles.idProofClear}>
          <Ionicons name="refresh-outline" size={14} color="#fff" />
        </View>
      )}
    </TouchableOpacity>
  );
}

function PhotoUploader({ uri, onPress, label }) {
  return (
    <TouchableOpacity style={styles.photoUploader} onPress={onPress} activeOpacity={0.85}>
      {uri ? (
        <Image source={{ uri }} style={styles.passportPreview} />
      ) : (
        <>
          <View style={styles.photoIconBox}>
            <Ionicons name="person-outline" size={24} color="#0c2461" />
          </View>
          <Text style={[styles.photoUploaderText, F.semibold]}>{label}</Text>
          <Text style={[styles.photoUploaderSub, F.regular]}>Tap to capture or select</Text>
        </>
      )}
    </TouchableOpacity>
  );
}

/* ─── Styles ─── */
const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 36,
  },

  /* Tabs */
  tabBar: {
    flexDirection: "row",
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  tabBtn: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 14,
    position: "relative",
  },
  tabBtnActive: {},
  tabBtnText: {
    fontSize: 12,
    color: "#9CA3AF",
  },
  tabBtnTextActive: {
    color: "#0c2461",
  },
  tabIndicator: {
    position: "absolute",
    bottom: 0,
    width: "60%",
    height: 3,
    backgroundColor: "#0c2461",
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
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
    gap: 10,
    marginBottom: 16,
  },
  sectionIconBox: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: "#EFF6FF",
    justifyContent: "center",
    alignItems: "center",
  },
  sectionTitle: {
    fontSize: 15,
    color: "#111827",
  },

  /* Inputs */
  inputLabel: {
    fontSize: 12,
    color: "#6B7280",
    marginBottom: 6,
  },
  input: {
    backgroundColor: "#F9FAFB",
    borderRadius: 14,
    padding: 14,
    fontSize: 14,
    borderWidth: 1,
    borderColor: "#F3F4F6",
    color: "#111827",
  },
  textArea: {
    height: 80,
    textAlignVertical: "top",
  },
  errorBorder: {
    borderColor: "#EF4444",
  },
  errorText: {
    color: "#EF4444",
    fontSize: 11,
    marginTop: 5,
  },

  /* Date Field */
  dateField: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#F9FAFB",
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: "#F3F4F6",
  },
  dateFieldEmpty: {},
  dateFieldDisabled: {
    backgroundColor: "#F3F4F6",
  },
  dateFieldText: {
    fontSize: 14,
    color: "#111827",
  },
  dateFieldPlaceholder: {
    color: "#9CA3AF",
  },

  /* Row inputs */
  rowInputGroup: {
    flexDirection: "row",
    gap: 12,
  },

  /* ID Proofs */
  idProofHint: {
    fontSize: 12,
    color: "#6B7280",
    marginBottom: 12,
  },
  idProofScroll: {
    paddingRight: 16,
    gap: 12,
  },
  idProofCard: {
    width: 130,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: "#E5E7EB",
    borderStyle: "dashed",
    padding: 12,
    alignItems: "center",
    backgroundColor: "#FAFAFA",
    position: "relative",
  },
  idProofPlaceholder: {
    width: 90,
    height: 90,
    borderRadius: 12,
    backgroundColor: "#F3F4F6",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
  },
  idProofImage: {
    width: 90,
    height: 90,
    borderRadius: 12,
    marginBottom: 10,
  },
  idProofLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  idProofLabel: {
    fontSize: 11,
    color: "#374151",
  },
  mandatoryDot: {
    fontSize: 8,
    color: "#EF4444",
  },
  idProofClear: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },

  /* Photo Uploader */
  photoUploader: {
    borderWidth: 1.5,
    borderColor: "#E5E7EB",
    borderStyle: "dashed",
    borderRadius: 16,
    padding: 24,
    alignItems: "center",
    backgroundColor: "#FAFAFA",
  },
  photoIconBox: {
    width: 50,
    height: 50,
    borderRadius: 14,
    backgroundColor: "#EFF6FF",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
  },
  photoUploaderText: {
    fontSize: 14,
    color: "#111827",
  },
  photoUploaderSub: {
    fontSize: 11,
    color: "#9CA3AF",
    marginTop: 4,
  },
  passportPreview: {
    width: 100,
    height: 120,
    borderRadius: 12,
  },

  /* Stay Type */
  stayTypeContainer: {
    flexDirection: "row",
    gap: 12,
  },
  stayTypeBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: 14,
    borderRadius: 14,
    backgroundColor: "#F9FAFB",
    borderWidth: 1,
    borderColor: "#F3F4F6",
  },
  stayTypeBtnActive: {
    backgroundColor: "#0c2461",
    borderColor: "#0c2461",
  },
  stayTypeBtnActiveDaily: {
    backgroundColor: "#0c2461",
    borderColor: "#0c2461",
  },
  stayTypeBtnText: {
    fontSize: 13,
    color: "#6B7280",
  },
  stayTypeBtnTextActive: {
    color: "#fff",
  },

  /* Dropdown */
  dropdown: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#F9FAFB",
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: "#F3F4F6",
  },
  dropdownText: {
    fontSize: 14,
    color: "#111827",
  },
  dropdownMenu: {
    backgroundColor: "#fff",
    borderRadius: 12,
    marginTop: 8,
    borderWidth: 1,
    borderColor: "#F3F4F6",
  },
  dropdownItem: {
    padding: 14,
    borderBottomWidth: 0.5,
    borderBottomColor: "#F3F4F6",
  },

  /* Frequency chips */
  frequencyRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 16,
  },
  freqChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#F3F4F6",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  freqChipActive: {
    backgroundColor: "#0c2461",
    borderColor: "#0c2461",
  },
  freqChipText: {
    fontSize: 12,
    color: "#6B7280",
  },
  freqChipTextActive: {
    color: "#fff",
  },

  /* Navigation Buttons */
  nextBtn: {
    marginTop: 6,
    marginBottom: 20,
  },
  nextBtnFlex: {
    flex: 1,
  },
  gradientBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: 16,
    borderRadius: 16,
  },
  gradientBtnText: {
    color: "#fff",
    fontSize: 15,
  },
  navBtnRow: {
    flexDirection: "row",
    gap: 12,
    marginTop: 6,
    marginBottom: 20,
  },
  backBtn: {
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderRadius: 16,
    backgroundColor: "#F3F4F6",
    justifyContent: "center",
  },
  backBtnText: {
    color: "#374151",
    fontSize: 15,
  },
});
