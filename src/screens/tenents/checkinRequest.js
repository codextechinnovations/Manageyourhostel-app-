import React, { useState, useEffect } from "react";
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    RefreshControl,
    Modal,
    TextInput,
    Image,
    Alert,
    ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import AppLayout from "../../layout/AppLayout";
import { useNavigation } from "@react-navigation/native";
import { Picker } from "@react-native-picker/picker";
import AsyncStorage from "@react-native-async-storage/async-storage";
import API from "../../services/api";
import { getPgId } from "../../helper/pgHelper";

const CheckinRequest = () => {
    const navigation = useNavigation();

    const [requests, setRequests] = useState([]);
    const [rooms, setRooms] = useState([]);
    const [bankAccount, setBankAccount] = useState(null);
    console.log(requests, ">>>>>>>>>>>>>>");
    
    const [refreshing, setRefreshing] = useState(false);
    const [loading, setLoading] = useState(true);

    const [modalVisible, setModalVisible] = useState(false);
    const [selectedRequest, setSelectedRequest] = useState(null);

    const [rejectModal, setRejectModal] = useState(false);

    const [selectedRoom, setSelectedRoom] = useState("");
    const [rent, setRent] = useState("");
    const [advance, setAdvance] = useState("");

    /* =========================
    FETCH REQUESTS
    ========================= */

    const fetchRequests = async () => {
        try {
            setLoading(true)
            const owner = await AsyncStorage.getItem("owner");
            const parsedOwner = JSON.parse(owner);

            const res = await API.get(
                `tenantRequest/owner-requests/${parsedOwner.id}`
            );
            console.log(res.data.data);
            

            if (res.data.success) {
                setRequests(res.data.data || []);
            }
        } catch (err) {
            console.log(err);
        }

        setLoading(false);
    };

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

    const fetchBankAccount = async () => {
        try {
            const pgId = await getPgId();
            if (!pgId) return;
            
            const res = await API.get(`/bank-accounts?pgId=${pgId}`);
            
            if (res && res.data && res.data.data) {
                setBankAccount(res.data.data);
            } else if (res && res.data && typeof res.data === 'object') {
                setBankAccount(res.data);
            }
        } catch (err) {
            console.log("Failed to fetch bank account:", err);
        }
    };

    useEffect(() => {
        fetchRequests();
        fetchRooms();
        fetchBankAccount();
    }, []);

    /* =========================
    PULL TO REFRESH
    ========================= */

    const onRefresh = async () => {
        setRefreshing(true);
        await fetchRequests();
        setRefreshing(false);
    };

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

            await API.put(`tenantRequest/request/${selectedRequest._id}`, {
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
            setModalVisible(false);
            setSelectedRoom("");
            setRent("");
            setAdvance("");
            fetchRequests();
            fetchRooms();

        } catch (err) {
            console.log("approveRequest error:", err);
            Alert.alert("Error", "Failed to approve request. Please try again.");
        }
    };

    /* =========================
    REJECT REQUEST
    ========================= */

    const confirmReject = async () => {
        try {
            await API.put(`tenantRequest/request/${selectedRequest._id}`, {
                status: "REJECTED",
            });

            setRejectModal(false);

            Alert.alert("Rejected", "Request Rejected");

            fetchRequests();
        } catch (err) {
            console.log(err);
        }
    };

    /* =========================
    RENDER REQUEST CARD
    ========================= */

    const renderItem = ({ item }) => (
        <TouchableOpacity
            style={styles.card}
            activeOpacity={0.9}
            onPress={() =>
                navigation.navigate("CheckinRequestDetail", { request: item })
            }
        >
            <View style={styles.row}>
                <Ionicons name="person-circle-outline" size={40} color="#1a1a4e" />

                <View style={{ flex: 1, marginLeft: 10 }}>
                    <Text style={styles.name}>{item.name}</Text>
                    <Text style={styles.phone}>{item.phone}</Text>
                </View>

                <Text style={styles.date}>
                    {new Date(item.createdAt).toLocaleDateString()}
                </Text>
            </View>

            {item.status === "PENDING" && (
                <View style={styles.buttonRow}>
                    <TouchableOpacity
                        style={styles.acceptBtn}
                        onPress={() => {
                            setSelectedRequest(item);
                            setModalVisible(true);
                        }}
                    >
                        <Ionicons name="checkmark" size={18} color="#fff" />
                        <Text style={styles.btnText}>Accept</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.declineBtn}
                        onPress={() => {
                            setSelectedRequest(item);
                            setRejectModal(true);
                        }}
                    >
                        <Ionicons name="close" size={18} color="#fff" />
                        <Text style={styles.btnText}>Decline</Text>
                    </TouchableOpacity>
                </View>
            )}
        </TouchableOpacity>
    );

    /* =========================
    LOADING SCREEN
    ========================= */

    if (loading) {
        return (
            <AppLayout navigation={navigation} showBack={true} title={"CheckIn Request"}>
                <View style={styles.center}>
                    <ActivityIndicator size="large" color="#1a1a4e" />
                    <Text style={{ marginTop: 10 }}>Loading Requests...</Text>
                </View>
            </AppLayout>
        );
    }

    /* =========================
    NO REQUESTS SCREEN
    ========================= */

    if (!loading && requests.length === 0) {
        return (
            <AppLayout navigation={navigation} showBack={true} title={"CheckIn Request"}>
                <View style={styles.center}>
                    <Ionicons name="mail-open-outline" size={70} color="#bbb" />
                    <Text style={styles.emptyTitle}>No Check-In Requests</Text>
                    <Text style={styles.emptySub}>
                        Tenant requests will appear here
                    </Text>
                    <Text onPress={fetchRequests} style={{ fontSize: 18, fontWeight: '600', marginTop: 10, color: 'blue' }}>Refresh</Text>

                </View>
            </AppLayout>
        );
    }

    return (
        <AppLayout navigation={navigation} showBack={true} title={"CheckIn Request"}>
            <FlatList
                data={requests}
                keyExtractor={(item) => item._id}
                renderItem={renderItem}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
                }
                contentContainerStyle={{ padding: 16 }}
            />

            {/* =========================
      ACCEPT MODAL
      ========================= */}

            <Modal visible={modalVisible} animationType="slide" transparent>
                <View style={styles.modalContainer}>
                    <View style={styles.modalBox}>
                        <Text style={styles.modalTitle}>Approve Check-In</Text>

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

                        <Text style={styles.label}>Payment QR</Text>

                        <Image
                            source={{
                                uri: bankAccount?.qrCode || bankAccount?.qr_code || "https://i.ibb.co/QvRGGsnK/8d2b316f609a.png",
                            }}
                            style={styles.qrImage}
                            resizeMode="contain"
                        />

                        <View style={styles.modalButtons}>
                            <TouchableOpacity
                                style={styles.cancelBtn}
                                onPress={() => setModalVisible(false)}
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
      REJECT CONFIRM MODAL
      ========================= */}

            <Modal visible={rejectModal} transparent animationType="fade">
                <View style={styles.modalContainer}>
                    <View style={styles.rejectBox}>
                        <Text style={styles.modalTitle}>Reject Request?</Text>

                        <Text style={{ color: "#666", marginBottom: 20 }}>
                            Are you sure you want to reject this tenant request?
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
                                onPress={confirmReject}
                            >
                                <Text style={{ color: "#fff" }}>Yes Reject</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </AppLayout>
    );
};

export default CheckinRequest;

const styles = StyleSheet.create({
    card: {
        backgroundColor: "#fff",
        padding: 16,
        borderRadius: 14,
        marginBottom: 16,
        elevation: 4,
    },

    row: {
        flexDirection: "row",
        alignItems: "center",
    },

    name: {
        fontSize: 16,
        fontWeight: "600",
    },

    phone: {
        fontSize: 13,
        color: "#666",
    },

    date: {
        fontSize: 12,
        color: "#999",
    },

    buttonRow: {
        flexDirection: "row",
        marginTop: 15,
        justifyContent: "space-between",
    },

    acceptBtn: {
        flexDirection: "row",
        backgroundColor: "#22C55E",
        paddingVertical: 8,
        paddingHorizontal: 18,
        borderRadius: 8,
        alignItems: "center",
    },

    declineBtn: {
        flexDirection: "row",
        backgroundColor: "#EF4444",
        paddingVertical: 8,
        paddingHorizontal: 18,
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
        borderRadius: 14,
        padding: 20,
    },

    rejectBox: {
        backgroundColor: "#fff",
        borderRadius: 14,
        padding: 20,
    },

    modalTitle: {
        fontSize: 18,
        fontWeight: "600",
        marginBottom: 10,
    },

    label: {
        marginTop: 10,
        marginBottom: 5,
        color: "#555",
    },

    input: {
        borderWidth: 1,
        borderColor: "#ddd",
        borderRadius: 8,
        padding: 10,
    },

    pickerBox: {
        borderWidth: 1,
        borderColor: "#ddd",
        borderRadius: 8,
    },

    qrImage: {
        width: "100%",
        height: 180,
        marginTop: 10,
    },

    modalButtons: {
        flexDirection: "row",
        justifyContent: "space-between",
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

    center: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
    },

    emptyTitle: {
        fontSize: 18,
        fontWeight: "600",
        marginTop: 10,
    },

    emptySub: {
        color: "#777",
        marginTop: 5,
    },
});