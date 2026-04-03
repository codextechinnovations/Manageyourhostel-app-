import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
} from "react-native";
import { Picker } from "@react-native-picker/picker";
import { Ionicons } from "@expo/vector-icons";
import AppLayout from "../../layout/AppLayout";
import API from "../../services/api";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getPgId } from "../../helper/pgHelper";

const CheckinRequestDetail = ({ route, navigation }) => {
  const { request } = route.params;

  const [rooms, setRooms] = useState([]);
  const [approveModal, setApproveModal] = useState(false);
  const [rejectModal, setRejectModal] = useState(false);

  const [selectedRoom, setSelectedRoom] = useState("");
  const [rent, setRent] = useState("");
  const [advance, setAdvance] = useState("");

  useEffect(() => {
    const fetchRooms = async () => {
      try {
        const pgId = await getPgId();
        if (!pgId) return;
        
        const res = await API.get(`/rooms?pgId=${pgId}`);
        let roomData = [];
        
        if (res && res.data) {
          if (res.data.data && Array.isArray(res.data.data)) {
            roomData = res.data.data;
          } else if (Array.isArray(res.data)) {
            roomData = res.data;
          }
        }
        const availableRooms = roomData.filter(room => {
          const occupied = room.occupiedBeds || room.occupied_beds || 0;
          const capacity = room.capacity || 1;
          return occupied < capacity;
        });
        setRooms(availableRooms);
      } catch (err) {
        console.log("Failed to fetch rooms:", err);
      }
    };
    fetchRooms();
  }, []);

  /* =========================
  APPROVE REQUEST
  ========================= */

  const approveRequest = async () => {
    if (!selectedRoom) {
      Alert.alert("Error", "Please select a room");
      return;
    }

    try {
      const owner = await AsyncStorage.getItem("owner");
      const parsedOwner = JSON.parse(owner);

      const currentMonth = new Date().toLocaleString("en-IN", {
        month: "long",
        year: "numeric",
      });

      const dueDay = "05";
      const nextMonth = new Date();
      nextMonth.setMonth(nextMonth.getMonth() + 1);
      const dueDate =
        `${dueDay}/` +
        String(nextMonth.getMonth() + 1).padStart(2, "0") +
        `/${nextMonth.getFullYear()}`;

      await API.put(`tenantRequest/request/${request._id}`, {
        status: "APPROVED",
        roomId: selectedRoom,
        monthlyRent: rent,
        advance,
        owner_id: parsedOwner.id,
        invoice: {
          monthlyRent: Number(rent) || 0,
          securityDeposit: Number(advance) || 0,
          billingMonth: currentMonth,
          dueDate: dueDate,
          discount: 0,
        },
      });

      Alert.alert("Success", "Tenant added successfully! Payment records have been created.");

      navigation.goBack();
    } catch (err) {
      console.log(err);
      Alert.alert("Error", "Failed to approve request");
    }
  };

  /* =========================
  REJECT REQUEST
  ========================= */

  const rejectRequest = async () => {
    try {
      const owner = await AsyncStorage.getItem("owner");
      const parsedOwner = JSON.parse(owner);
      let owner_id = parsedOwner.id
      await API.put(`tenantRequest/request/${request._id}`, {
        status: "REJECTED",
        owner_id
      });

      Alert.alert("Rejected", "Tenant Request Rejected");

      navigation.goBack();
    } catch (err) {
      console.log(err);
    }
  };

  return (
    <AppLayout title={"Request Details"}>
      <ScrollView style={styles.container}>
        {/* PROFILE */}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Tenant Information</Text>

          <View style={styles.row}>
            <Ionicons name="person-outline" size={20} />
            <Text style={styles.value}>{request.name}</Text>
          </View>

          <View style={styles.row}>
            <Ionicons name="call-outline" size={20} />
            <Text style={styles.value}>{request.phone}</Text>
          </View>

          {request.altPhone && (
            <View style={styles.row}>
              <Ionicons name="call-outline" size={20} />
              <Text style={styles.value}>{request.altPhone}</Text>
            </View>
          )}

          <View style={styles.row}>
            <Ionicons name="mail-outline" size={20} />
            <Text style={styles.value}>{request.email}</Text>
          </View>
        </View>

        {/* ADDRESS */}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Address</Text>
          <Text style={styles.value}>{request.address}</Text>
        </View>

        {/* OCCUPATION */}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Occupation</Text>

          <Text style={styles.label}>Profession</Text>
          <Text style={styles.value}>{request.occupation}</Text>

          <Text style={styles.label}>Work Address</Text>
          <Text style={styles.value}>{request.occupationAddress}</Text>
        </View>

        {/* DOCUMENTS */}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Documents</Text>

          <Text style={styles.label}>Aadhaar Number</Text>
          <Text style={styles.value}>{request.aadhaar}</Text>

          {request.aadhaarPhoto && (
            <>
              <Text style={styles.label}>Aadhaar Photo</Text>
              <Image
                source={{ uri: request.aadhaarPhoto }}
                style={styles.image}
              />
            </>
          )}

          {request.passportPhoto && (
            <>
              <Text style={styles.label}>Tenant Photo</Text>
              <Image
                source={{ uri: request.passportPhoto }}
                style={styles.image}
              />
            </>
          )}
        </View>

        {/* ACTION BUTTONS */}

        {request.status === "PENDING" && (
          <View style={styles.buttonRow}>
            <TouchableOpacity
              style={styles.acceptBtn}
              onPress={() => setApproveModal(true)}
            >
              <Ionicons name="checkmark" size={18} color="#fff" />
              <Text style={styles.btnText}>Approve</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.declineBtn}
              onPress={() => setRejectModal(true)}
            >
              <Ionicons name="close" size={18} color="#fff" />
              <Text style={styles.btnText}>Reject</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* =========================
      APPROVE MODAL
      ========================= */}

      <Modal visible={approveModal} transparent animationType="slide">
        <View style={styles.modalContainer}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Approve Tenant</Text>

            <Text style={styles.label}>Select Room</Text>

            <View style={styles.pickerBox}>
              <Picker
                selectedValue={selectedRoom}
                onValueChange={(value) => {
                  setSelectedRoom(value);
                  const selected = rooms.find(r => r._id === value);
                  if (selected && selected.rentPerBed) {
                    setRent(String(selected.rentPerBed));
                  }
                }}
              >
                <Picker.Item label="Select Room" value="" />
                {rooms.map((room) => (
                  <Picker.Item 
                    key={room._id} 
                    label={`Room ${room.roomNumber || room.room_number || ''} - ₹${room.rentPerBed || 0}/bed`}
                    value={room._id} 
                  />
                ))}
              </Picker>
            </View>

            <Text style={styles.label}>Monthly Rent</Text>

            <TextInput
              style={styles.input}
              placeholder="Enter Rent"
              keyboardType="numeric"
              value={rent}
              onChangeText={setRent}
            />

            <Text style={styles.label}>Advance</Text>

            <TextInput
              style={styles.input}
              placeholder="Enter Advance"
              keyboardType="numeric"
              value={advance}
              onChangeText={setAdvance}
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setApproveModal(false)}
              >
                <Text style={{ color: "#fff" }}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.confirmBtn}
                onPress={approveRequest}
              >
                <Text style={{ color: "#fff" }}>Confirm</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* =========================
      REJECT MODAL
      ========================= */}

      <Modal visible={rejectModal} transparent animationType="fade">
        <View style={styles.modalContainer}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Reject Request?</Text>

            <Text style={{ color: "#666", marginBottom: 20 }}>
              Are you sure you want to reject this request?
            </Text>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setRejectModal(false)}
              >
                <Text style={{ color: "#fff" }}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.confirmBtn}
                onPress={rejectRequest}
              >
                <Text style={{ color: "#fff" }}>Reject</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </AppLayout>
  );
};

export default CheckinRequestDetail;

const styles = StyleSheet.create({
  container: {
    padding: 16,
  },

  card: {
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    elevation: 3,
  },

  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 10,
  },

  label: {
    color: "#666",
    marginTop: 8,
  },

  value: {
    fontSize: 15,
    marginTop: 3,
  },

  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 6,
  },

  image: {
    width: "100%",
    height: 180,
    borderRadius: 8,
    marginTop: 8,
  },

  buttonRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 40,
  },

  acceptBtn: {
    flexDirection: "row",
    backgroundColor: "#22C55E",
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
  },

  declineBtn: {
    flexDirection: "row",
    backgroundColor: "#EF4444",
    padding: 12,
    borderRadius: 8,
    alignItems: "center",
  },

  btnText: {
    color: "#fff",
    marginLeft: 5,
    fontWeight: "500",
  },

  modalContainer: {
    flex: 1,
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.4)",
    padding: 20,
  },

  modalBox: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 20,
  },

  modalTitle: {
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 10,
  },

  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    padding: 10,
    marginTop: 5,
  },

  pickerBox: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
  },

  modalButtons: {
    flexDirection: "row",
    marginTop: 20,
  },

  cancelBtn: {
    backgroundColor: "#EF4444",
    padding: 12,
    borderRadius: 8,
    flex: 1,
    alignItems: "center",
    marginRight: 10,
  },

  confirmBtn: {
    backgroundColor: "#22C55E",
    padding: 12,
    borderRadius: 8,
    flex: 1,
    alignItems: "center",
  },
});