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
import { getPgId } from "../../helper/pgHelper";
export default function AddTenantScreen({ navigation }) {
  const [activeTab, setActiveTab] = useState("Tenants");

  const [stayType, setStayType] = useState("monthly");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [rent, setRent] = useState("");
  const [deposit, setDeposit] = useState("");
  const [moveInDate, setMoveInDate] = useState("");
  const [checkinDate, setCheckinDate] = useState("");
  const [checkoutDate, setCheckoutDate] = useState("");
  const [checkinTime, setCheckinTime] = useState("");
  const [checkoutTime, setCheckoutTime] = useState("");
  const [stayMonths, setStayMonths] = useState("1");
  const [idProof, setIdProof] = useState(null);
  const [passportPhoto, setPassportPhoto] = useState(null);

  const [rooms, setRooms] = useState([]);
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [showRooms, setShowRooms] = useState(false);
  const [altPhone, setAltPhone] = useState("");
  const [aadhaar, setAadhaar] = useState("");
  const [permanentAddress, setPermanentAddress] = useState("");
  const [occupation, setOccupation] = useState("");
  const [occupationAddress, setOccupationAddress] = useState("");
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false)
  const today = new Date();
  const handleTabChange = (tab) => {
    setActiveTab(tab);
    navigation.navigate(tab);
  };
  const validatePhone = (number) => {
    const phoneRegex = /^[6-9]\d{9}$/;
    return phoneRegex.test(number);
  };
  const validateEmail = (email) => {
    const emailRegex =
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };
  // Load available rooms
  useEffect(() => {
    const loadRooms = async () => {
      try {
        const pgId = await getPgId();
        if (!pgId) return;

        const res = await API.get(`/rooms?pgId=${pgId}`);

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

  /* ---------------- IMAGE PICKER ---------------- */

  const requestPermissions = async () => {
    const cameraPerm = await ImagePicker.requestCameraPermissionsAsync();
    const galleryPerm =
      await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!cameraPerm.granted || !galleryPerm.granted) {
      Alert.alert("Permission Required", "Camera & Gallery access needed.");
      return false;
    }
    return true;
  };

  const openGallery = async () => {
    const granted = await requestPermissions();
    if (!granted) return;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
    });

    if (!result.canceled) {
      setIdProof(result.assets[0].uri);
    }
  };

  const openCamera = async () => {
    const granted = await requestPermissions();
    if (!granted) return;

    const result = await ImagePicker.launchCameraAsync({
      quality: 0.7,
    });

    if (!result.canceled) {
      setIdProof(result.assets[0].uri);
    }
  };

  const showImageOptions = () => {
    Alert.alert("Upload ID Proof", "Choose an option", [
      { text: "Camera", onPress: openCamera },
      { text: "Gallery", onPress: openGallery },
      { text: "Cancel", style: "cancel" },
    ]);
  };

  const openCameraPassport = async () => {
    const granted = await requestPermissions();
    if (!granted) return;

    const result = await ImagePicker.launchCameraAsync({
      quality: 0.7,
    });

    if (!result.canceled) {
      setPassportPhoto(result.assets[0].uri);
    }
  };

  const openGalleryPassport = async () => {
    const granted = await requestPermissions();
    if (!granted) return;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
    });

    if (!result.canceled) {
      setPassportPhoto(result.assets[0].uri);
    }
  };

  const showPassportOptions = () => {
    Alert.alert("Upload Passport Photo", "Choose an option", [
      { text: "Camera", onPress: openCameraPassport },
      { text: "Gallery", onPress: openGalleryPassport },
      { text: "Cancel", style: "cancel" },
    ]);
  };

  /* ---------------- UPLOAD IMAGE TO IMGBB ---------------- */
  const uploadImageToImgBB = async (imageUri) => {
    try {
      const response = await fetch(imageUri);
      const blob = await response.blob();
      
      const base64 = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result.split(',')[1]);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });

      const formData = new FormData();
      formData.append('image', base64);

      const imgbbResponse = await fetch(
        `https://api.imgbb.com/1/upload?key=48a2d45db6dcd91b2a15e9aedb530fc3`,
        {
          method: 'POST',
          body: formData,
        }
      );

      const imgbbData = await imgbbResponse.json();
      if (imgbbData.success) {
        return imgbbData.data.url;
      }
      return null;
    } catch (error) {
      console.log("Image upload error:", error);
      return null;
    }
  };

  const validateForm = () => {
    let newErrors = {};

    if (!name.trim()) newErrors.name = "Name is required";

    if (!phone.trim()) newErrors.phone = "Phone is required";
    else if (!validatePhone(phone))
      newErrors.phone = "Invalid phone number";

    if (!altPhone.trim()) newErrors.altPhone = "Alternative Phone is required";
    else if (!validatePhone(altPhone))
      newErrors.altPhone = " Alternative Invalid phone number";

    if (!email.trim()) newErrors.email = "Email is required";
    else if (!validateEmail(email))
      newErrors.email = "Invalid email";

    if (!aadhaar) newErrors.aadhaar = "Aadhaar required";
    else if (aadhaar.length !== 12)
      newErrors.aadhaar = "Must be 12 digits";

    if (!permanentAddress.trim())
      newErrors.permanentAddress = "Address required";

    if (!idProof) newErrors.idProof = "Upload ID proof";

    if (!occupation) newErrors.occupation = "Occupation required";

    if (!occupationAddress) newErrors.occupationAddress = "occupationAddress required";

    if (!selectedRoom) newErrors.room = "Select a room";

    if (!rent) newErrors.rent = "Rent required";

    if (stayType === "monthly") {
      if (!deposit) newErrors.deposit = "Deposit required";
      if (!moveInDate) newErrors.moveInDate = "Select move-in date";
    } else {
      if (!checkinDate) newErrors.checkinDate = "Select check-in date";
      if (!checkoutDate) newErrors.checkoutDate = "Select check-out date";
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  const handleAddTenant = async () => {
    const isValid = validateForm();

    if (!isValid) {
      Toast.show({
        type: "error",
        text1: "Please fix errors",
      });
      return;
    }

    try {
      setLoading(true)
      const pgId = await getPgId();
      const selectedPG = await AsyncStorage.getItem("pgs");
      const pgName = selectedPG ? JSON.parse(selectedPG)[0]?.name : "My PG";

      let uploadedIdProofUrl = null;
      if (idProof) {
        uploadedIdProofUrl = await uploadImageToImgBB(idProof);
      }

      let uploadedUserPhotoUrl = null;
      if (passportPhoto) {
        uploadedUserPhotoUrl = await uploadImageToImgBB(passportPhoto);
      }

      const tenantData = {
        pgId,
        name: name.trim(),
        contactnumber: phone.trim(),
        phone: phone.trim(),
        altPhone: altPhone.trim(),
        email: email.trim(),
        aadharNumber: aadhaar.trim(),
        permanentAddress: permanentAddress.trim(),
        occupation: occupation.trim(),
        occupationAddress: occupationAddress.trim(),
        aadharCardPhoto: uploadedIdProofUrl,
        userPhoto: uploadedUserPhotoUrl,
        roomId: selectedRoom._id || selectedRoom.id,
        bedNumber: 1,
        monthlyRent: parseFloat(rent),
        advanceAmount: parseFloat(deposit || 0),
        joiningDate: stayType === "monthly" ? moveInDate : checkinDate,
        stayType: stayType,
        stayMonths: stayType === "monthly" ? parseInt(stayMonths) || 1 : undefined,
        checkinDate: stayType === "daily" ? checkinDate : undefined,
        checkoutDate: stayType === "daily" ? checkoutDate : undefined,
        checkinTime: stayType === "daily" ? checkinTime : undefined,
        checkoutTime: stayType === "daily" ? checkoutTime : undefined,
      };

      await API.post("/tenants", tenantData);

      try {
        await API.post(
          "email/tenant-add",
          {
            tenantName: name,
            tenantEmail: email,
            phone: phone,
            pgName: pgName,
            roomNumber: selectedRoom.roomNumber || selectedRoom.room_number,
            advance: parseFloat(deposit || 0),
            rent: parseFloat(rent),
            moveInDate: moveInDate,
          },
        );
      } catch (emailErr) {
        console.log("Email sending failed:", emailErr);
      }

      setLoading(false)
      Alert.alert(
        "Success ✅",
        "Tenant added successfully!",
        [{ text: "OK", onPress: () => navigation.goBack() }]
      );

    } catch (err) {
      console.log("Add tenant error:", err.response?.data || err.message);
      setLoading(false)
      const errorMsg = err.response?.data?.message || err.response?.data?.error || "Failed to add tenant. Please try again.";
      Alert.alert(
        "Error",
        errorMsg
      );
    }
  };

  if (loading) {
    return (
      <AppLayout title={"Add New Tenant"}>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color="#1a1a4e" />
          <Text style={{ marginTop: 10 }}>Adding Tenant...</Text>
        </View>
      </AppLayout>
    );
  }

  return (
    <AppLayout
      title="Add New Tenant"
      activeTab={activeTab}
      onTabChange={handleTabChange}
      showBack={true}
      navigation={navigation}

    >
      <ScrollView showsVerticalScrollIndicator={false}>

        <Text style={styles.sectionTitle}>Personal Information</Text>

        <TextInput
          placeholder="Full Name"
          style={[
            styles.input,
            errors.name && { borderWidth: 1, borderColor: "red" },
          ]}
          value={name}
          onChangeText={setName}
          placeholderTextColor={'black'}

        />
        {errors.name && (
          <Text style={styles.errorText}>{errors.name}</Text>
        )}

        <TextInput
          placeholder="Phone Number"
          style={[
            styles.input,
            errors.phone && { borderWidth: 1, borderColor: "red" },
          ]}
          value={phone}
          onChangeText={setPhone}
          placeholderTextColor={'black'}
          maxLength={10}
          keyboardType="numeric"


        />
        {errors.phone && (
          <Text style={styles.errorText}>{errors.phone}</Text>
        )}
        <TextInput
          placeholder="Alternative Contact Number"
          style={[
            styles.input,
            errors.altPhone && { borderWidth: 1, borderColor: "red" },
          ]}
          value={altPhone}
          onChangeText={setAltPhone}
          placeholderTextColor="black"
          maxLength={10}
          keyboardType="numeric"

        />
        {errors.altPhone && (
          <Text style={styles.errorText}>{errors.altPhone}</Text>
        )}
        <TextInput
          placeholder="Aadhaar Number"
          style={[styles.input, errors.aadhaar && styles.errorInput]}
          value={aadhaar}
          onChangeText={(text) =>
            setAadhaar(text.replace(/[^0-9]/g, "").slice(0, 12))
          }
          keyboardType="numeric"
          maxLength={12}
          placeholderTextColor="black"
        />
        {errors.aadhaar && (
          <Text style={styles.errorText}>{errors.aadhaar}</Text>
        )}
        <TextInput
          placeholder="Email Address"
          style={[styles.input, errors.email && styles.errorInput]}
          value={email}
          onChangeText={setEmail}
          placeholderTextColor={'black'}

        />
        {errors.email && (
          <Text style={styles.errorText}>{errors.email}</Text>
        )}
        <TextInput
          placeholder="Permanent Address"
          style={[styles.input, errors.permanentAddress && styles.errorInput, { height: 90 }]}
          value={permanentAddress}
          onChangeText={setPermanentAddress}
          multiline
          placeholderTextColor="black"
        />
        {errors.permanentAddress && (
          <Text style={styles.errorText}>{errors.permanentAddress}</Text>
        )}
        {/* ID Proof */}
        <Text style={styles.sectionTitle}>ID Proof</Text>

        <TouchableOpacity style={[
          styles.uploadBox,
          errors.idProof && { borderColor: "red" },
        ]} onPress={showImageOptions}>
          {idProof ? (
            <Image source={{ uri: idProof }} style={styles.previewImage} />
          ) : (
            <>
              <Ionicons name="camera-outline" size={28} color="#9CA3AF" />
              <Text style={styles.uploadTitle}>
                Capture or Upload Aadhar
              </Text>
              <Text style={styles.uploadSub}>
                Aadhar, PAN, or Driving License
              </Text>
            </>
          )}
          {errors.idProof && (
            <Text style={styles.errorText}>{errors.idProof}</Text>
          )}
        </TouchableOpacity>
        {/* Passport Size Photo */}
        <Text style={styles.sectionTitle}>Passport Size Photo</Text>

        <TouchableOpacity style={[
          styles.uploadBox,
        ]} onPress={showPassportOptions}>
          {passportPhoto ? (
            <>
              <Image source={{ uri: passportPhoto }} style={styles.previewImage} />
              <Text style={styles.uploadTitle}>
                Change Photo
              </Text>
            </>
          ) : (
            <>
              <Ionicons name="person-outline" size={28} color="#9CA3AF" />
              <Text style={styles.uploadTitle}>
                Upload Passport Photo
              </Text>
              <Text style={styles.uploadSub}>
                Tap to capture or select from gallery
              </Text>
            </>
          )}
        </TouchableOpacity>
        <Text style={styles.sectionTitle}>Occupation Details</Text>

        <TextInput
          placeholder="Occupation (Job/Student/Business)"
          style={[styles.input, errors.occupation && styles.errorInput]}
          value={occupation}
          onChangeText={setOccupation}
          placeholderTextColor="black"
        />
        {errors.occupation && (
          <Text style={styles.errorText}>{errors.occupation}</Text>
        )}

        <TextInput
          placeholder="Work / College Address"
          style={[styles.input, errors.occupationAddress && styles.errorInput, { height: 90 }]}
          value={occupationAddress}
          onChangeText={setOccupationAddress}
          multiline
          placeholderTextColor="black"
        />
        {errors.occupationAddress && (
          <Text style={styles.errorText}>{errors.occupationAddress}</Text>
        )}
        {/* Room Dropdown */}
        <Text style={styles.sectionTitle}>Room Assignment</Text>

        <TouchableOpacity
          style={[
            styles.dropdown,
            errors.room && { borderWidth: 1, borderColor: "red" },
          ]}
          onPress={() => setShowRooms(!showRooms)}
        >
          <Text style={{ color: selectedRoom ? "#000" : "#9CA3AF" }}>
            {selectedRoom
              ? `Room ${selectedRoom.room_number}`
              : "Select a room"}
          </Text>
          <Ionicons name="chevron-down" size={18} color="#6B7280" />
        </TouchableOpacity>
        {errors.room && (
          <Text style={styles.errorText}>{errors.room}</Text>
        )}
        {showRooms && (
          <View style={styles.dropdownMenu}>
            {rooms.map((room) => (
              <TouchableOpacity
                key={room._id || room.id}
                style={styles.dropdownItem}
                onPress={() => {
                  setSelectedRoom(room);
                  if (stayType === "daily") {
                    const dailyRate = room.dailyRent || Math.ceil((room.rentPerBed || room.rent_per_bed || 0) / 30);
                    setRent(String(dailyRate));
                  } else {
                    setRent(String(room.rentPerBed || room.rent_per_bed));
                  }
                  setShowRooms(false);
                }}
              >
                <Text>
                  Room {room.roomNumber || room.room_number} • {(room.occupiedBeds || room.occupied_beds || 0)}/{room.capacity}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        <Text style={styles.sectionTitle}>Stay Type</Text>
        <View style={styles.stayTypeContainer}>
          <TouchableOpacity
            style={[
              styles.stayTypeBtn,
              stayType === "monthly" && styles.stayTypeBtnActive
            ]}
            onPress={() => {
              setStayType("monthly");
              if (selectedRoom) {
                setRent(String(selectedRoom.rentPerBed || selectedRoom.rent_per_bed));
              }
            }}
          >
            <Ionicons 
              name="calendar" 
              size={18} 
              color={stayType === "monthly" ? "#fff" : "#6B7280"} 
            />
            <Text style={[
              styles.stayTypeBtnText,
              stayType === "monthly" && styles.stayTypeBtnTextActive
            ]}>
              Monthly Stay
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.stayTypeBtn,
              stayType === "daily" && styles.stayTypeBtnActiveDaily
            ]}
            onPress={() => {
              setStayType("daily");
              if (selectedRoom) {
                const dailyRate = selectedRoom.dailyRent || Math.ceil((selectedRoom.rentPerBed || selectedRoom.rent_per_bed || 0) / 30);
                setRent(String(dailyRate));
              }
            }}
          >
            <Ionicons 
              name="today" 
              size={18} 
              color={stayType === "daily" ? "#fff" : "#6B7280"} 
            />
            <Text style={[
              styles.stayTypeBtnText,
              stayType === "daily" && styles.stayTypeBtnTextActive
            ]}>
              Daily Stay
            </Text>
          </TouchableOpacity>
        </View>

        {stayType === "monthly" ? (
          <>
            <TextInput
              placeholder="Monthly Rent (₹)"
              keyboardType="numeric"
              style={[styles.input, errors.rent && styles.errorInput]}
              value={rent}
              onChangeText={setRent}
              placeholderTextColor={'black'}
            />
            {errors.rent && (
              <Text style={styles.errorText}>{errors.rent}</Text>
            )}
            <TextInput
              placeholder="Stay Months (1-12)"
              keyboardType="numeric"
              style={styles.input}
              value={stayMonths}
              onChangeText={setStayMonths}
              placeholderTextColor={'black'}
            />
          </>
        ) : (
          <>
            <TextInput
              placeholder="Rent per Day (₹)"
              keyboardType="numeric"
              style={[styles.input, errors.rent && styles.errorInput]}
              value={rent}
              onChangeText={setRent}
              placeholderTextColor={'black'}
            />
            {errors.rent && (
              <Text style={styles.errorText}>{errors.rent}</Text>
            )}
            <View style={styles.dateRow}>
              <TouchableOpacity
                style={[styles.halfInput, errors.checkinDate && styles.errorInput]}
                onPress={() => setShowDatePicker("checkin")}
              >
                <Text style={{ color: checkinDate ? "#000" : "#9CA3AF" }}>
                  {checkinDate || "Check-in Date"}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.halfInput, errors.checkoutDate && styles.errorInput]}
                onPress={() => setShowDatePicker("checkout")}
              >
                <Text style={{ color: checkoutDate ? "#000" : "#9CA3AF" }}>
                  {checkoutDate || "Check-out Date"}
                </Text>
              </TouchableOpacity>
            </View>
            {errors.checkinDate && (
              <Text style={styles.errorText}>{errors.checkinDate}</Text>
            )}
            {errors.checkoutDate && (
              <Text style={styles.errorText}>{errors.checkoutDate}</Text>
            )}
            <View style={styles.timeRow}>
              <View style={styles.halfInput}>
                <Text style={{ color: "#6B7280", marginBottom: 4 }}>Check-in Time</Text>
                <TextInput
                  placeholder="09:00"
                  style={styles.timeInput}
                  value={checkinTime}
                  onChangeText={setCheckinTime}
                  placeholderTextColor="#9CA3AF"
                />
              </View>
              <View style={styles.halfInput}>
                <Text style={{ color: "#6B7280", marginBottom: 4 }}>Check-out Time</Text>
                <TextInput
                  placeholder="10:00"
                  style={styles.timeInput}
                  value={checkoutTime}
                  onChangeText={setCheckoutTime}
                  placeholderTextColor="#9CA3AF"
                />
              </View>
            </View>
          </>
        )}
        {stayType === "monthly" && (
          <>
            <TouchableOpacity
              style={[styles.input, errors.moveInDate && styles.errorInput]}
              onPress={() => setShowDatePicker("movein")}
            >
              <Text style={{ color: moveInDate ? "#000" : "#9CA3AF" }}>
                {moveInDate || "Select Move-in Date"}
              </Text>
            </TouchableOpacity>
            {errors.moveInDate && (
              <Text style={styles.errorText}>{errors.moveInDate}</Text>
            )}
          </>
        )}
        <TextInput
          placeholder="Security Deposit (₹)"
          keyboardType="numeric"
          style={[styles.input, errors.deposit && styles.errorInput]}
          value={deposit}
          onChangeText={setDeposit}
          placeholderTextColor={'black'}
        />
        {errors.deposit && (
          <Text style={styles.errorText}>{errors.deposit}</Text>
        )}
        <TouchableOpacity onPress={handleAddTenant}>
          <LinearGradient colors={PRIMARY_GRADIENT} style={styles.saveBtn}>
            <Text style={styles.saveText}>Add Tenant</Text>
          </LinearGradient>
        </TouchableOpacity>

      </ScrollView>
      {showDatePicker && (
        <DateTimePicker
          value={today}
          mode="date"
          display="default"
          minimumDate={showDatePicker === "checkout" && checkinDate ? new Date(checkinDate) : today}
          onChange={(event, selectedDate) => {
            setShowDatePicker(false);

            if (selectedDate) {
              const formatted = selectedDate.toISOString().split("T")[0];
              if (showDatePicker === "checkin") {
                setCheckinDate(formatted);
              } else if (showDatePicker === "checkout") {
                setCheckoutDate(formatted);
              } else {
                setMoveInDate(formatted);
              }
            }
          }}
        />
      )}
    </AppLayout>
  );
}

const styles = StyleSheet.create({
  sectionTitle: { fontWeight: "600", marginBottom: 12, marginTop: 8 },
  input: {
    backgroundColor: "#F3F4F6",
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
  },
  uploadBox: {
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "#D1D5DB",
    borderRadius: 16,
    padding: 20,
    alignItems: "center",
    marginBottom: 20,
  },
  previewImage: {
    width: 220,
    height: 140,
    borderRadius: 12,
  },
  uploadTitle: { marginTop: 8, fontWeight: "600" },
  uploadSub: {
    fontSize: 11,
    color: "#6B7280",
    marginTop: 4,
    textAlign: "center",
  },
  dropdown: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#F3F4F6",
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
  },
  dropdownMenu: {
    backgroundColor: "#fff",
    borderRadius: 12,
    marginBottom: 14,
    elevation: 4,
  },
  dropdownItem: {
    padding: 14,
    borderBottomWidth: 0.5,
    borderColor: "#E5E7EB",
  },
  saveBtn: {
    backgroundColor: "#1a1a4e",
    padding: 16,
    borderRadius: 16,
    alignItems: "center",
    marginBottom: 30,
  },
  saveText: { color: "#fff", fontWeight: "600" },
  errorText: {
    color: "red",
    fontSize: 12,
    marginBottom: 10,
    marginLeft: 4,
  },
  errorInput: {
    borderWidth: 1,
    borderColor: "red",
  },
  stayTypeContainer: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 16,
  },
  stayTypeBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: 14,
    borderRadius: 12,
    backgroundColor: "#F3F4F6",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  stayTypeBtnActive: {
    backgroundColor: "#1a1a4e",
    borderColor: "#1a1a4e",
  },
  stayTypeBtnActiveDaily: {
    backgroundColor: "#6366F1",
    borderColor: "#6366F1",
  },
  stayTypeBtnText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#6B7280",
  },
  stayTypeBtnTextActive: {
    color: "#fff",
  },
  dateRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 14,
  },
  timeRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 14,
  },
  halfInput: {
    flex: 1,
    backgroundColor: "#F3F4F6",
    borderRadius: 14,
    padding: 14,
  },
  timeInput: {
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 10,
  },
});