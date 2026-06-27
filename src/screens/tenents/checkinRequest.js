import { showAlert } from "../../services/alertService";
import React, { useState, useEffect } from "react";
import { View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    RefreshControl,
    Modal,
    TextInput,
    Image,
    ActivityIndicator,
    ScrollView } from "react-native";
import { Ionicons, FontAwesome5, MaterialIcons } from "@expo/vector-icons";
import AppLayout from "../../layout/AppLayout";
import { useNavigation } from "@react-navigation/native";
import { Picker } from "@react-native-picker/picker";
import AsyncStorage from "@react-native-async-storage/async-storage";
import API from "../../services/api";
import { getHostelId } from "../../helper/hostelHelper";
import { safeParse } from "../../helper/safeParse";

const CheckinRequest = () => {
    const navigation = useNavigation();

    const [requests, setRequests] = useState([]);
    const [rooms, setRooms] = useState([]);
    const [bankAccount, setBankAccount] = useState(null);

    const [refreshing, setRefreshing] = useState(false);
    const [loading, setLoading] = useState(true);

    const [modalVisible, setModalVisible] = useState(false);
    const [selectedRequest, setSelectedRequest] = useState(null);

    const [rejectModal, setRejectModal] = useState(false);

    const [selectedRoom, setSelectedRoom] = useState("");
    const [selectedRoomData, setSelectedRoomData] = useState(null);
    const [roomRentType, setRoomRentType] = useState("monthly");
    const [rent, setRent] = useState("");
    const [advance, setAdvance] = useState("");

    /* =========================
    FETCH REQUESTS
    ========================= */

    const fetchRequests = async () => {
        try {
            setLoading(true);
            const owner = await AsyncStorage.getItem("owner");
            const parsedOwner = safeParse(owner, null);

            const res = await API.get(
                `tenantRequest/owner-requests/${parsedOwner.id}`
            );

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
            const hostelId = await getHostelId();
            if (!hostelId) return;

            const res = await API.get(`/rooms?hostelId=${hostelId}`);
            let roomData = [];

            if (res && res.data) {
                if (res.data.data && Array.isArray(res.data.data)) {
                    roomData = res.data.data;
                } else if (Array.isArray(res.data)) {
                    roomData = res.data;
                }
            }
const availableRooms = roomData.filter((room) => {
              const occupied = room.occupiedBeds || room.occupied_beds || 0;
              const capacity = room.capacity || 1;
              return room.isAvailable !== false && occupied < capacity;
            });
            setRooms(availableRooms);
        } catch (err) {
            console.log("Failed to fetch rooms:", err);
        }
    };

    const fetchBankAccount = async () => {
        try {
            const hostelId = await getHostelId();
            if (!hostelId) return;

            const res = await API.get(`/bank-accounts?hostelId=${hostelId}`);

            if (res && res.data && res.data.data) {
                setBankAccount(res.data.data);
            } else if (res && res.data && typeof res.data === "object") {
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
    STAY DAYS CALCULATOR
    ========================= */

    const getStayDays = () => {
        if (!selectedRequest?.checkinDate || !selectedRequest?.checkoutDate) return 0;
        return Math.max(
            1,
            Math.ceil(
                (new Date(selectedRequest.checkoutDate) -
                    new Date(selectedRequest.checkinDate)) /
                86400000
            )
        );
    };

    const stayDays = getStayDays();

    const getCalcBreakdown = () => {
        if (!selectedRoomData || !selectedRequest) return null;

        const rt = selectedRoomData.rentType || "monthly";

        if (selectedRequest.stayType === "daily" && stayDays > 0) {
            if (rt === "daily") {
                const rate = selectedRoomData.dailyRent || selectedRoomData.rentPerBed || selectedRoomData.rent_per_bed || 0;
                return {
                    line1: `₹${rate.toLocaleString("en-IN")}/day`,
                    line2: `× ${stayDays} day${stayDays > 1 ? "s" : ""}`,
                    total: rate * stayDays,
                    unit: "total stay rent",
                };
            } else {
                const monthlyRate = selectedRoomData.monthlyRent || selectedRoomData.rentPerBed || selectedRoomData.rent_per_bed || 0;
                const dailyRate = Math.ceil(monthlyRate / 30);
                return {
                    line1: `₹${monthlyRate.toLocaleString("en-IN")}/mo ÷ 30`,
                    line2: `= ₹${dailyRate.toLocaleString("en-IN")}/day × ${stayDays} day${stayDays > 1 ? "s" : ""}`,
                    total: dailyRate * stayDays,
                    unit: "total stay rent",
                };
            }
        }

        return null;
    };

    const calcBreakdown = getCalcBreakdown();

    /* =========================
    ROOM SELECTION HANDLER
    ========================= */

    const handleRoomSelect = (value) => {
        setSelectedRoom(value);
        setRent("");
        setRoomRentType("monthly");
        setSelectedRoomData(null);

        if (!value) return;

        const room = rooms.find((r) => r._id === value);
        if (!room) return;

        setSelectedRoomData(room);

        const rt = room.rentType || "monthly";
        setRoomRentType(rt);

        if (selectedRequest?.stayType === "daily" && stayDays > 0) {
            if (rt === "daily") {
                const rate = room.dailyRent || room.rentPerBed || room.rent_per_bed || 0;
                setRent(String(rate * stayDays));
            } else {
                const monthlyRate = room.monthlyRent || room.rentPerBed || room.rent_per_bed || 0;
                const dailyRate = Math.ceil(monthlyRate / 30);
                setRent(String(dailyRate * stayDays));
            }
        } else {
            if (rt === "daily") {
                const dailyAmount = room.dailyRent || room.rentPerBed || room.rent_per_bed || 0;
                setRent(String(dailyAmount));
            } else {
                const monthlyAmount = room.monthlyRent || room.rentPerBed || room.rent_per_bed || 0;
                setRent(String(monthlyAmount));
            }
        }
    };

    /* =========================
    STAY/ROOM MISMATCH CHECK
    ========================= */

    const isMismatch =
        selectedRequest?.stayType &&
        roomRentType &&
        selectedRequest.stayType !== roomRentType &&
        selectedRequest.stayType !== "daily";

    const getMismatchText = () => {
        if (!isMismatch) return null;
        if (selectedRequest.stayType === "monthly" && roomRentType === "daily") {
            const est = rent ? (parseFloat(rent) * 30).toLocaleString("en-IN") : "—";
            return `Tenant requested monthly stay but this room has daily pricing. Est. monthly: ₹${est}.`;
        }
        return null;
    };

    /* =========================
    APPROVE REQUEST
    ========================= */

    const approveRequest = async () => {
        if (!selectedRoom) {
            showAlert("Error", "Please select a room");
            return;
        }

        if (!rent || isNaN(rent) || parseFloat(rent) <= 0) {
            showAlert("Error", "Please enter a valid rent amount");
            return;
        }

        try {
            const owner = await AsyncStorage.getItem("owner");
            const parsedOwner = safeParse(owner, null);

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

            const rentAmount = Number(rent) || 0;

            await API.put(`tenantRequest/request/${selectedRequest._id}`, {
                status: "APPROVED",
                roomId: selectedRoom,
                monthlyRent: rentAmount,
                advance,
                owner_id: parsedOwner.id,

                invoice: {
                    monthlyRent: rentAmount,
                    securityDeposit: Number(advance) || 0,
                    billingMonth: currentMonth,
                    dueDate: dueDate,
                    discount: 0,
                },
            });

            showAlert(
                "Success",
                "Tenant added successfully! Payment records have been created."
            );
            setModalVisible(false);
            setSelectedRoom("");
            setSelectedRoomData(null);
            setRoomRentType("monthly");
            setRent("");
            setAdvance("");
            fetchRequests();
            fetchRooms();
        } catch (err) {
            console.log("approveRequest error:", err);
            showAlert(
                "Error",
                "Failed to approve request. Please try again."
            );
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

            showAlert("Rejected", "Request Rejected");

            fetchRequests();
        } catch (err) {
            console.log(err);
        }
    };

    /* =========================
    HELPERS
    ========================= */

    const maskAadhaar = (aadhaar) => {
        if (!aadhaar || aadhaar.length < 4) return "XXXX XXXX XXXX";
        return (
            "XXXX XXXX " + aadhaar.slice(-4)
        );
    };

    const formatStayInfo = (item) => {
        if (!item.stayType) return null;

        if (item.stayType === "daily" && item.checkinDate && item.checkoutDate) {
            const ci = new Date(item.checkinDate).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
            });
            const co = new Date(item.checkoutDate).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
            });
            const days = Math.max(
                1,
                Math.ceil(
                    (new Date(item.checkoutDate) - new Date(item.checkinDate)) /
                        86400000
                )
            );
            return { text: `${ci} → ${co}`, sub: `${days} day${days > 1 ? "s" : ""}` };
        }

        if (item.stayType === "monthly" && item.checkinDate) {
            const ci = new Date(item.checkinDate).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
            });
            const m = item.stayMonths || 1;
            return {
                text: `From ${ci}`,
                sub: `${m} month${m > 1 ? "s" : ""}`,
            };
        }

        return { text: item.stayType, sub: "" };
    };

    const formatTime = (t) => {
        if (!t) return "";
        const [h, m] = t.split(":");
        const hr = parseInt(h);
        return `${hr % 12 || 12}:${m} ${hr >= 12 ? "PM" : "AM"}`;
    };

    const formatRoomRentLabel = (room) => {
        const rt = room.rentType || "monthly";
        const amount = rt === "daily"
            ? (room.dailyRent || room.rentPerBed || room.rent_per_bed || 0)
            : (room.monthlyRent || room.rentPerBed || room.rent_per_bed || 0);
        const unit = rt === "daily" ? "/day" : "/mo";
        return `Room ${room.roomNumber || room.room_number || ""} · ₹${amount.toLocaleString("en-IN")}${unit}/bed`;
    };

    /* =========================
    RENDER REQUEST CARD
    ========================= */

    const renderItem = ({ item }) => {
        const stayInfo = formatStayInfo(item);

        return (
            <TouchableOpacity
                style={styles.card}
                activeOpacity={0.85}
                onPress={() =>
                    navigation.navigate("CheckinRequestDetail", {
                        request: item,
                    })
                }
            >
                <View style={styles.accentBar} />

                <View style={styles.headerRow}>
                    <View style={styles.avatarWrap}>
                        {item.passportPhoto ? (
                            <Image
                                source={{ uri: item.passportPhoto }}
                                style={styles.avatar}
                            />
                        ) : (
                            <View style={styles.avatarFallback}>
                                <Ionicons
                                    name="person"
                                    size={22}
                                    color="#94a3b8"
                                />
                            </View>
                        )}
                    </View>

                    <View style={styles.headerInfo}>
                        <Text style={styles.name}>{item.name}</Text>
                        <Text style={styles.phone}>{item.phone}</Text>
                    </View>

                    {item.stayType && (
                        <View
                            style={[
                                styles.stayBadge,
                                item.stayType === "daily"
                                    ? styles.dailyBadge
                                    : styles.monthlyBadge,
                            ]}
                        >
                            <Ionicons
                                name={
                                    item.stayType === "daily"
                                        ? "sunny"
                                        : "calendar"
                                }
                                size={11}
                                color="#fff"
                            />
                            <Text style={styles.stayBadgeText}>
                                {item.stayType === "daily" ? "DAILY" : "MONTHLY"}
                            </Text>
                        </View>
                    )}
                </View>

                {stayInfo && (
                    <View style={styles.stayStrip}>
                        <Ionicons
                            name="time-outline"
                            size={14}
                            color="#f97316"
                        />
                        <Text style={styles.stayStripText}>
                            {stayInfo.text}
                            {stayInfo.sub ? `  ·  ${stayInfo.sub}` : ""}
                            {item.checkinTime
                                ? `  ·  In: ${formatTime(item.checkinTime)}`
                                : ""}
                        </Text>
                    </View>
                )}

                <View style={styles.detailGrid}>
                    <View style={styles.detailCell}>
                        <Ionicons
                            name="mail-outline"
                            size={13}
                            color="#94a3b8"
                        />
                        <Text style={styles.detailText} numberOfLines={1}>
                            {item.email || "—"}
                        </Text>
                    </View>

                    <View style={styles.detailCell}>
                        <Ionicons
                            name="briefcase-outline"
                            size={13}
                            color="#94a3b8"
                        />
                        <Text style={styles.detailText} numberOfLines={1}>
                            {item.occupation || "—"}
                        </Text>
                    </View>

                    <View style={styles.detailCell}>
                        <FontAwesome5
                            name="id-card"
                            size={12}
                            color="#94a3b8"
                        />
                        <Text style={styles.detailText}>
                            {maskAadhaar(item.aadhaar)}
                        </Text>
                    </View>

                    <View style={styles.detailCell}>
                        <Ionicons
                            name="call-outline"
                            size={13}
                            color="#94a3b8"
                        />
                        <Text style={styles.detailText}>
                            {item.altPhone || "—"}
                        </Text>
                    </View>
                </View>

                <View style={styles.dateRow}>
                    <View style={styles.dateChip}>
                        <MaterialIcons
                            name="event"
                            size={12}
                            color="#94a3b8"
                        />
                        <Text style={styles.dateChipText}>
                            Applied:{" "}
                            {new Date(item.createdAt).toLocaleDateString("en-IN", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                            })}
                        </Text>
                    </View>

                    <View
                        style={[
                            styles.statusChip,
                            item.status === "PENDING"
                                ? styles.pendingChip
                                : item.status === "APPROVED"
                                ? styles.approvedChip
                                : styles.rejectedChip,
                        ]}
                    >
                        <View
                            style={[
                                styles.statusDot,
                                item.status === "PENDING"
                                    ? styles.pendingDot
                                    : item.status === "APPROVED"
                                    ? styles.approvedDot
                                    : styles.rejectedDot,
                            ]}
                        />
                        <Text
                            style={[
                                styles.statusText,
                                item.status === "PENDING"
                                    ? styles.pendingText
                                    : item.status === "APPROVED"
                                    ? styles.approvedText
                                    : styles.rejectedText,
                            ]}
                        >
                            {item.status}
                        </Text>
                    </View>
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
                            <Ionicons name="checkmark-circle" size={16} color="#fff" />
                            <Text style={styles.btnText}>Accept</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.declineBtn}
                            onPress={() => {
                                setSelectedRequest(item);
                                setRejectModal(true);
                            }}
                        >
                            <Ionicons name="close-circle" size={16} color="#fff" />
                            <Text style={styles.btnText}>Decline</Text>
                        </TouchableOpacity>
                    </View>
                )}
            </TouchableOpacity>
        );
    };

    /* =========================
    LOADING SCREEN
    ========================= */

    if (loading) {
        return (
            <AppLayout
                navigation={navigation}
                showBack={true}
                title={"Check-In Requests"}
            >
                <View style={styles.center}>
                    <ActivityIndicator size="large" color="#0c2461" />
                    <Text style={{ marginTop: 10, color: "#64748b", fontSize: 14 }}>
                        Loading Requests...
                    </Text>
                </View>
            </AppLayout>
        );
    }

    /* =========================
    NO REQUESTS SCREEN
    ========================= */

    if (!loading && requests.length === 0) {
        return (
            <AppLayout
                navigation={navigation}
                showBack={true}
                title={"Check-In Requests"}
            >
                <View style={styles.center}>
                    <View style={styles.emptyIconWrap}>
                        <Ionicons
                            name="mail-open-outline"
                            size={50}
                            color="#94a3b8"
                        />
                    </View>
                    <Text style={styles.emptyTitle}>No Check-In Requests</Text>
                    <Text style={styles.emptySub}>
                        Tenant requests will appear here
                    </Text>
                    <TouchableOpacity onPress={fetchRequests} style={styles.refreshBtn}>
                        <Ionicons name="refresh" size={16} color="#f97316" />
                        <Text style={styles.refreshBtnText}>Refresh</Text>
                    </TouchableOpacity>
                </View>
            </AppLayout>
        );
    }

    /* =========================
    RENT LABEL HELPERS
    ========================= */

    const getRentLabel = () => {
        if (selectedRequest?.stayType === "daily" && stayDays > 0) {
            return `Total Rent (${stayDays} day${stayDays > 1 ? "s" : ""})`;
        }
        if (roomRentType === "daily") {
            return "Rent per Bed (Daily) ₹";
        }
        return "Monthly Rent per Bed (₹)";
    };

    const getRentPlaceholder = () => {
        if (selectedRequest?.stayType === "daily" && stayDays > 0) {
            return "Auto-calculated total rent";
        }
        if (roomRentType === "daily") {
            return "Daily rent amount";
        }
        return "Monthly rent amount";
    };

    const getRentSuffix = () => {
        if (selectedRequest?.stayType === "daily" && stayDays > 0) {
            return "total";
        }
        if (roomRentType === "daily") {
            return "/day";
        }
        return "/month";
    };

    const getTotalRentLabel = () => {
        if (selectedRequest?.stayType === "daily" && stayDays > 0) {
            return `Total Rent (${stayDays} day${stayDays > 1 ? "s" : ""})`;
        }
        if (roomRentType === "daily") {
            return "Daily Rent per Bed";
        }
        return "Monthly Rent per Bed";
    };

    /* =========================
    MODAL
    ========================= */

    return (
        <AppLayout
            navigation={navigation}
            showBack={true}
            title={"Check-In Requests"}
        >
            <View style={styles.listHeader}>
                <Text style={styles.listCount}>
                    {requests.length} Pending Request{requests.length !== 1 ? "s" : ""}
                </Text>
            </View>

            <FlatList
                data={requests}
                keyExtractor={(item) => item._id}
                renderItem={renderItem}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        colors={["#0c2461"]}
                        tintColor="#0c2461"
                    />
                }
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
            />

            <Modal visible={modalVisible} animationType="slide" transparent>
                <View style={styles.modalContainer}>
                    <ScrollView
                        style={styles.modalScrollView}
                        showsVerticalScrollIndicator={false}
                    >
                        <View style={styles.modalBox}>
                            {/* Modal header */}
                            <View style={styles.modalHeader}>
                                <View style={styles.modalHeaderIcon}>
                                    <Ionicons
                                        name="checkmark-done-circle"
                                        size={22}
                                        color="#fff"
                                    />
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.modalTitle}>
                                        Approve Check-In
                                    </Text>
                                    <Text style={styles.modalSubTitle}>
                                        {selectedRequest?.name} · {selectedRequest?.phone}
                                    </Text>
                                </View>
                            </View>

                            {/* Stay info in modal */}
                            {selectedRequest?.stayType && (
                                <View
                                    style={[
                                        styles.modalStayInfo,
                                        selectedRequest?.stayType === "daily"
                                            ? styles.modalDailyInfo
                                            : styles.modalMonthlyInfo,
                                    ]}
                                >
                                    <Ionicons
                                        name={
                                            selectedRequest?.stayType === "daily"
                                                ? "sunny"
                                                : "calendar"
                                        }
                                        size={16}
                                        color="#fff"
                                    />
                                    <Text style={styles.modalStayText}>
                                        {selectedRequest?.stayType === "daily"
                                            ? "DAILY STAY"
                                            : "MONTHLY STAY"}
                                        {"  ·  "}
                                        {(() => {
                                            const info = formatStayInfo(selectedRequest);
                                            return info ? `${info.text}  ·  ${info.sub}` : "";
                                        })()}
                                    </Text>
                                </View>
                            )}

                            {/* Room selector */}
                            <Text style={styles.label}>Select Room</Text>

                            <View style={styles.pickerBox}>
                                <Picker
                                    selectedValue={selectedRoom}
                                    onValueChange={handleRoomSelect}
                                >
                                    <Picker.Item label="Select Room" value="" />
                                    {rooms.map((room) => (
                                        <Picker.Item
                                            key={room._id}
                                            label={formatRoomRentLabel(room)}
                                            value={room._id}
                                        />
                                    ))}
                                </Picker>
                            </View>

                            {/* Room rent type indicator */}
                            {selectedRoom && (
                                <View
                                    style={[
                                        styles.roomRentBadge,
                                        roomRentType === "daily"
                                            ? styles.roomRentBadgeDaily
                                            : styles.roomRentBadgeMonthly,
                                    ]}
                                >
                                    <Ionicons
                                        name={roomRentType === "daily" ? "sunny" : "calendar"}
                                        size={13}
                                        color={roomRentType === "daily" ? "#9a3412" : "#1a365d"}
                                    />
                                    <Text
                                        style={[
                                            styles.roomRentBadgeText,
                                            roomRentType === "daily"
                                                ? styles.roomRentBadgeTextDaily
                                                : styles.roomRentBadgeTextMonthly,
                                        ]}
                                    >
                                        Room pricing: {roomRentType === "daily" ? "Daily" : "Monthly"}
                                        {" · "}
                                        {selectedRoomData?.capacity || 0} bed{(selectedRoomData?.capacity || 0) !== 1 ? "s" : ""} available
                                    </Text>
                                </View>
                            )}

                            {/* Auto-calculation breakdown for daily stays */}
                            {calcBreakdown && (
                                <View style={styles.calcBox}>
                                    <View style={styles.calcHeader}>
                                        <Ionicons
                                            name="calculator"
                                            size={14}
                                            color="#ea580c"
                                        />
                                        <Text style={styles.calcHeaderText}>
                                            Auto-Calculated Rent
                                        </Text>
                                    </View>
                                    <View style={styles.calcBody}>
                                        <Text style={styles.calcLine1}>
                                            {calcBreakdown.line1}
                                        </Text>
                                        <Text style={styles.calcLine2}>
                                            {calcBreakdown.line2}
                                        </Text>
                                    </View>
                                    <View style={styles.calcTotalRow}>
                                        <Text style={styles.calcTotalLabel}>
                                            {calcBreakdown.unit}
                                        </Text>
                                        <Text style={styles.calcTotalValue}>
                                            ₹{calcBreakdown.total.toLocaleString("en-IN")}
                                        </Text>
                                    </View>
                                </View>
                            )}

                            {/* Mismatch warning (only for monthly stays) */}
                            {isMismatch && (
                                <View style={styles.mismatchBox}>
                                    <View style={styles.mismatchIconWrap}>
                                        <Ionicons name="alert-triangle" size={16} color="#d97706" />
                                    </View>
                                    <Text style={styles.mismatchText}>
                                        {getMismatchText()}
                                    </Text>
                                </View>
                            )}

                            {/* Rent input */}
                            <Text style={styles.label}>{getRentLabel()} *</Text>

                            <View style={styles.inputWrap}>
                                <Text style={styles.inputPrefix}>₹</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder={getRentPlaceholder()}
                                    keyboardType="numeric"
                                    value={rent}
                                    onChangeText={setRent}
                                />
                                <Text style={styles.inputSuffix}>
                                    {getRentSuffix()}
                                </Text>
                            </View>

                            {/* Conversion hint only for non-daily-stay daily rooms */}
                            {selectedRequest?.stayType !== "daily" && roomRentType === "daily" && rent && (
                                <View style={styles.conversionHint}>
                                    <Ionicons
                                        name="swap-horizontal"
                                        size={13}
                                        color="#64748b"
                                    />
                                    <Text style={styles.conversionText}>
                                        Est. monthly: ₹{(parseFloat(rent) * 30).toLocaleString("en-IN")} (×30 days)
                                    </Text>
                                </View>
                            )}

                            <Text style={styles.label}>Advance / Security Deposit</Text>

                            <View style={styles.inputWrap}>
                                <Text style={styles.inputPrefix}>₹</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="Enter Advance"
                                    keyboardType="numeric"
                                    value={advance}
                                    onChangeText={setAdvance}
                                />
                            </View>

                            {/* Total display */}
                            {(rent || advance) && (
                                <View style={styles.totalBox}>
                                    <View style={styles.totalRow}>
                                        <Text style={styles.totalLabel}>
                                            {getTotalRentLabel()}
                                        </Text>
                                        <Text style={styles.totalValue}>
                                            ₹{(Number(rent) || 0).toLocaleString("en-IN")}
                                            <Text style={styles.totalUnit}>
                                                {selectedRequest?.stayType === "daily" && stayDays > 0
                                                    ? ""
                                                    : roomRentType === "daily"
                                                        ? "/day"
                                                        : "/mo"}
                                            </Text>
                                        </Text>
                                    </View>

                                    {selectedRequest?.stayType !== "daily" && roomRentType === "daily" && rent && (
                                        <View style={styles.totalRow}>
                                            <Text style={styles.totalLabel}>
                                                Est. Monthly per Bed
                                            </Text>
                                            <Text style={styles.totalValue}>
                                                ₹{(parseFloat(rent) * 30).toLocaleString("en-IN")}
                                                <Text style={styles.totalUnit}>/mo</Text>
                                            </Text>
                                        </View>
                                    )}

                                    <View style={styles.totalRow}>
                                        <Text style={styles.totalLabel}>
                                            Security Deposit
                                        </Text>
                                        <Text style={styles.totalValue}>
                                            ₹{(Number(advance) || 0).toLocaleString("en-IN")}
                                        </Text>
                                    </View>

                                    <View
                                        style={[
                                            styles.totalRow,
                                            styles.totalFinalRow,
                                        ]}
                                    >
                                        <Text
                                            style={[
                                                styles.totalLabel,
                                                styles.totalFinalLabel,
                                            ]}
                                        >
                                            Total to Collect
                                        </Text>
                                        <Text
                                            style={[
                                                styles.totalValue,
                                                styles.totalFinalValue,
                                            ]}
                                        >
                                            ₹
                                            {((Number(rent) || 0) +
                                                (Number(advance) || 0)).toLocaleString("en-IN")}
                                        </Text>
                                    </View>
                                </View>
                            )}

                            <Text style={styles.label}>Payment QR Code</Text>

                            <View style={styles.qrWrap}>
                                <Image
                                    source={{
                                        uri:
                                            bankAccount?.qrCode ||
                                            bankAccount?.qr_code ||
                                            "https://i.ibb.co/QvRGGsnK/8d2b316f609a.png",
                                    }}
                                    style={styles.qrImage}
                                    resizeMode="contain"
                                />
                            </View>

                            <View style={styles.modalButtons}>
                                <TouchableOpacity
                                    style={styles.cancelBtn}
                                    onPress={() => {
                                        setModalVisible(false);
                                        setSelectedRoom("");
                                        setSelectedRoomData(null);
                                        setRoomRentType("monthly");
                                        setRent("");
                                        setAdvance("");
                                    }}
                                >
                                    <Text style={styles.cancelBtnText}>Cancel</Text>
                                </TouchableOpacity>

                                <TouchableOpacity
                                    style={styles.confirmBtn}
                                    onPress={approveRequest}
                                >
                                    <Ionicons
                                        name="checkmark"
                                        size={16}
                                        color="#fff"
                                    />
                                    <Text style={styles.confirmBtnText}>
                                        Confirm
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        </View>
                    </ScrollView>
                </View>
            </Modal>

            <Modal visible={rejectModal} transparent animationType="fade">
                <View style={styles.modalContainer}>
                    <View style={styles.rejectBox}>
                        <View style={styles.rejectIconWrap}>
                            <Ionicons name="alert-circle" size={36} color="#EF4444" />
                        </View>
                        <Text style={styles.rejectTitle}>Reject Request?</Text>

                        <Text style={styles.rejectSubText}>
                            Are you sure you want to reject{" "}
                            <Text style={{ fontWeight: "600", color: "#1e293b" }}>
                                {selectedRequest?.name}
                            </Text>
                            's check-in request? This action cannot be undone.
                        </Text>

                        <View style={styles.modalButtons}>
                            <TouchableOpacity
                                style={styles.cancelBtn}
                                onPress={() => setRejectModal(false)}
                            >
                                <Text style={styles.cancelBtnText}>Cancel</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={styles.rejectConfirmBtn}
                                onPress={confirmReject}
                            >
                                <Ionicons name="close" size={16} color="#fff" />
                                <Text style={styles.rejectConfirmText}>
                                    Yes, Reject
                                </Text>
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
    listHeader: {
        paddingHorizontal: 16,
        paddingTop: 4,
        paddingBottom: 8,
    },

    listCount: {
        fontSize: 13,
        color: "#64748b",
        fontWeight: "500",
    },

    listContent: {
        paddingHorizontal: 16,
        paddingBottom: 24,
    },

    /* =========================
    CARD
    ========================= */

    card: {
        backgroundColor: "#fff",
        borderRadius: 16,
        marginBottom: 16,
        overflow: "hidden",
        borderWidth: 1,
        borderColor: "#f1f5f9",
        shadowColor: "#0c2461",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.06,
        shadowRadius: 12,
        elevation: 3,
    },

    accentBar: {
        height: 3,
        backgroundColor: "#f97316",
    },

    headerRow: {
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 16,
        paddingTop: 14,
        paddingBottom: 10,
    },

    avatarWrap: {
        marginRight: 12,
    },

    avatar: {
        width: 46,
        height: 46,
        borderRadius: 23,
        borderWidth: 2,
        borderColor: "#e2e8f0",
    },

    avatarFallback: {
        width: 46,
        height: 46,
        borderRadius: 23,
        backgroundColor: "#f1f5f9",
        alignItems: "center",
        justifyContent: "center",
        borderWidth: 2,
        borderColor: "#e2e8f0",
    },

    headerInfo: {
        flex: 1,
    },

    name: {
        fontSize: 16,
        fontWeight: "700",
        color: "#0f172a",
        letterSpacing: -0.2,
    },

    phone: {
        fontSize: 13,
        color: "#64748b",
        marginTop: 1,
    },

    stayBadge: {
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 6,
        gap: 4,
    },

    dailyBadge: {
        backgroundColor: "#fff7ed",
        borderWidth: 1,
        borderColor: "#fdba74",
    },

    monthlyBadge: {
        backgroundColor: "#f0f4ff",
        borderWidth: 1,
        borderColor: "#a5b4fc",
    },

    stayBadgeText: {
        fontSize: 10,
        fontWeight: "700",
        color: "#1e293b",
        letterSpacing: 0.5,
    },

    stayStrip: {
        flexDirection: "row",
        alignItems: "center",
        marginHorizontal: 16,
        paddingVertical: 8,
        paddingHorizontal: 12,
        backgroundColor: "#fff7ed",
        borderRadius: 8,
        gap: 6,
    },

    stayStripText: {
        fontSize: 12,
        color: "#9a3412",
        fontWeight: "500",
        flex: 1,
    },

    detailGrid: {
        flexDirection: "row",
        flexWrap: "wrap",
        paddingHorizontal: 16,
        paddingTop: 10,
        gap: 6,
    },

    detailCell: {
        flexDirection: "row",
        alignItems: "center",
        width: "48%",
        paddingVertical: 4,
        gap: 6,
    },

    detailText: {
        fontSize: 12,
        color: "#475569",
        flex: 1,
    },

    dateRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingHorizontal: 16,
        paddingTop: 10,
        paddingBottom: 4,
    },

    dateChip: {
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
    },

    dateChipText: {
        fontSize: 11,
        color: "#94a3b8",
    },

    statusChip: {
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 20,
        gap: 5,
    },

    pendingChip: { backgroundColor: "#fef3c7" },
    approvedChip: { backgroundColor: "#dcfce7" },
    rejectedChip: { backgroundColor: "#fee2e2" },

    statusDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
    },

    pendingDot: { backgroundColor: "#f59e0b" },
    approvedDot: { backgroundColor: "#22c55e" },
    rejectedDot: { backgroundColor: "#ef4444" },

    statusText: {
        fontSize: 10,
        fontWeight: "600",
        letterSpacing: 0.3,
    },

    pendingText: { color: "#92400e" },
    approvedText: { color: "#15803d" },
    rejectedText: { color: "#991b1b" },

    buttonRow: {
        flexDirection: "row",
        marginTop: 8,
        paddingHorizontal: 16,
        paddingBottom: 14,
        gap: 10,
    },

    acceptBtn: {
        flex: 1,
        flexDirection: "row",
        backgroundColor: "#059669",
        paddingVertical: 10,
        paddingHorizontal: 16,
        borderRadius: 10,
        alignItems: "center",
        justifyContent: "center",
        gap: 5,
    },

    declineBtn: {
        flex: 1,
        flexDirection: "row",
        backgroundColor: "#dc2626",
        paddingVertical: 10,
        paddingHorizontal: 16,
        borderRadius: 10,
        alignItems: "center",
        justifyContent: "center",
        gap: 5,
    },

    btnText: {
        color: "#fff",
        fontSize: 13,
        fontWeight: "600",
    },

    /* =========================
    MODAL
    ========================= */

    modalContainer: {
        flex: 1,
        justifyContent: "flex-end",
        backgroundColor: "rgba(10, 25, 41, 0.5)",
    },

    modalScrollView: {
        maxHeight: "92%",
    },

    modalBox: {
        backgroundColor: "#fff",
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: 24,
        paddingBottom: 32,
    },

    modalHeader: {
        flexDirection: "row",
        alignItems: "center",
        marginBottom: 16,
    },

    modalHeaderIcon: {
        width: 44,
        height: 44,
        borderRadius: 12,
        backgroundColor: "#059669",
        alignItems: "center",
        justifyContent: "center",
        marginRight: 14,
    },

    modalTitle: {
        fontSize: 18,
        fontWeight: "700",
        color: "#0f172a",
    },

    modalSubTitle: {
        fontSize: 13,
        color: "#64748b",
        marginTop: 1,
    },

    modalStayInfo: {
        flexDirection: "row",
        alignItems: "center",
        padding: 10,
        borderRadius: 10,
        marginBottom: 16,
        gap: 8,
    },

    modalDailyInfo: {
        backgroundColor: "#fff7ed",
        borderWidth: 1,
        borderColor: "#fdba74",
    },

    modalMonthlyInfo: {
        backgroundColor: "#f0f4ff",
        borderWidth: 1,
        borderColor: "#a5b4fc",
    },

    modalStayText: {
        fontSize: 12,
        fontWeight: "600",
        color: "#334155",
        flex: 1,
    },

    /* ── Room Rent Type Badge ── */

    roomRentBadge: {
        flexDirection: "row",
        alignItems: "center",
        paddingVertical: 8,
        paddingHorizontal: 12,
        borderRadius: 8,
        marginTop: 8,
        marginBottom: 4,
        gap: 6,
    },

    roomRentBadgeDaily: {
        backgroundColor: "#fff7ed",
        borderWidth: 1,
        borderColor: "#fdba74",
    },

    roomRentBadgeMonthly: {
        backgroundColor: "#f0f4ff",
        borderWidth: 1,
        borderColor: "#a5b4fc",
    },

    roomRentBadgeText: {
        fontSize: 12,
        fontWeight: "600",
        flex: 1,
    },

    roomRentBadgeTextDaily: {
        color: "#9a3412",
    },

    roomRentBadgeTextMonthly: {
        color: "#1a365d",
    },

    /* ── Auto-Calc Box ── */

    calcBox: {
        backgroundColor: "#fff7ed",
        borderWidth: 1.5,
        borderColor: "#fdba74",
        borderRadius: 12,
        padding: 14,
        marginTop: 8,
        marginBottom: 4,
        overflow: "hidden",
    },

    calcHeader: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        marginBottom: 10,
    },

    calcHeaderText: {
        fontSize: 12,
        fontWeight: 700,
        color: "#9a3412",
        textTransform: "uppercase",
        letterSpacing: 0.5,
    },

    calcBody: {
        backgroundColor: "rgba(255,255,255,0.6)",
        borderRadius: 8,
        padding: 10,
    },

    calcLine1: {
        fontSize: 13,
        color: "#334155",
        fontWeight: "600",
    },

    calcLine2: {
        fontSize: 12,
        color: "#64748b",
        fontWeight: 500,
        marginTop: 2,
    },

    calcTotalRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        backgroundColor: "rgba(255,255,255,0.6)",
        borderRadius: 8,
        padding: 10,
        marginTop: 8,
    },

    calcTotalLabel: {
        fontSize: 11,
        fontWeight: 600,
        color: "#9a3412",
        textTransform: "uppercase",
        letterSpacing: 0.4,
    },

    calcTotalValue: {
        fontSize: 20,
        fontWeight: 800,
        color: "#ea580c",
        letterSpacing: -0.5,
    },

    /* ── Mismatch Warning ── */

    mismatchBox: {
        flexDirection: "row",
        alignItems: "flex-start",
        backgroundColor: "#fffbeb",
        borderWidth: 1,
        borderColor: "#fde68a",
        borderRadius: 10,
        padding: 12,
        marginTop: 8,
        marginBottom: 4,
        gap: 8,
    },

    mismatchIconWrap: {
        marginTop: 1,
    },

    mismatchText: {
        flex: 1,
        fontSize: 12,
        color: "#92400e",
        fontWeight: "500",
        lineHeight: 18,
    },

    /* ── Conversion Hint ── */

    conversionHint: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        backgroundColor: "#f8fafc",
        borderWidth: 1,
        borderColor: "#e2e8f0",
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 8,
        marginTop: -6,
        marginBottom: 4,
    },

    conversionText: {
        fontSize: 11,
        color: "#64748b",
        fontWeight: "500",
        flex: 1,
    },

    /* ── Modal Inputs ── */

    label: {
        marginTop: 14,
        marginBottom: 6,
        color: "#475569",
        fontSize: 13,
        fontWeight: "600",
    },

    inputWrap: {
        flexDirection: "row",
        alignItems: "center",
        borderWidth: 1.5,
        borderColor: "#e2e8f0",
        borderRadius: 10,
        backgroundColor: "#f8fafc",
    },

    inputPrefix: {
        paddingLeft: 14,
        fontSize: 15,
        fontWeight: "600",
        color: "#64748b",
    },

    input: {
        flex: 1,
        padding: 12,
        fontSize: 14,
        color: "#1e293b",
        borderLeftWidth: 1,
        borderLeftColor: "#e2e8f0",
    },

    inputSuffix: {
        paddingRight: 14,
        fontSize: 11,
        color: "#94a3b8",
        fontWeight: "600",
    },

    pickerBox: {
        borderWidth: 1.5,
        borderColor: "#e2e8f0",
        borderRadius: 10,
        backgroundColor: "#f8fafc",
    },

    /* ── Total Box ── */

    totalBox: {
        marginTop: 14,
        backgroundColor: "#f8fafc",
        borderRadius: 10,
        borderWidth: 1,
        borderColor: "#e2e8f0",
        padding: 14,
    },

    totalRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        paddingVertical: 4,
    },

    totalLabel: {
        fontSize: 13,
        color: "#64748b",
    },

    totalValue: {
        fontSize: 13,
        color: "#1e293b",
        fontWeight: "600",
    },

    totalUnit: {
        fontSize: 11,
        color: "#94a3b8",
        fontWeight: "400",
    },

    totalFinalRow: {
        marginTop: 8,
        paddingTop: 10,
        borderTopWidth: 1,
        borderTopColor: "#e2e8f0",
    },

    totalFinalLabel: {
        fontWeight: "700",
        color: "#0f172a",
        fontSize: 14,
    },

    totalFinalValue: {
        fontWeight: "700",
        color: "#f97316",
        fontSize: 16,
    },

    /* ── QR ── */

    qrWrap: {
        marginTop: 8,
        borderWidth: 1.5,
        borderColor: "#e2e8f0",
        borderRadius: 12,
        padding: 12,
        backgroundColor: "#f8fafc",
        alignItems: "center",
    },

    qrImage: {
        width: "100%",
        height: 180,
    },

    /* ── Modal Buttons ── */

    modalButtons: {
        flexDirection: "row",
        justifyContent: "space-between",
        marginTop: 24,
        gap: 12,
    },

    cancelBtn: {
        backgroundColor: "#f1f5f9",
        padding: 13,
        borderRadius: 10,
        flex: 1,
        alignItems: "center",
        borderWidth: 1,
        borderColor: "#e2e8f0",
    },

    cancelBtnText: {
        color: "#475569",
        fontWeight: "600",
        fontSize: 14,
    },

    confirmBtn: {
        backgroundColor: "#059669",
        padding: 13,
        borderRadius: 10,
        flex: 1,
        alignItems: "center",
        flexDirection: "row",
        justifyContent: "center",
        gap: 6,
    },

    confirmBtnText: {
        color: "#fff",
        fontWeight: "600",
        fontSize: 14,
    },

    /* ── Reject Modal ── */

    rejectBox: {
        backgroundColor: "#fff",
        borderRadius: 20,
        padding: 28,
        marginHorizontal: 24,
        alignItems: "center",
    },

    rejectIconWrap: {
        marginBottom: 12,
    },

    rejectTitle: {
        fontSize: 18,
        fontWeight: "700",
        color: "#0f172a",
        marginBottom: 8,
    },

    rejectSubText: {
        color: "#64748b",
        fontSize: 13,
        textAlign: "center",
        lineHeight: 20,
        marginBottom: 8,
    },

    rejectConfirmBtn: {
        backgroundColor: "#dc2626",
        padding: 13,
        borderRadius: 10,
        flex: 1,
        alignItems: "center",
        flexDirection: "row",
        justifyContent: "center",
        gap: 6,
    },

    rejectConfirmText: {
        color: "#fff",
        fontWeight: "600",
        fontSize: 14,
    },

    /* =========================
    EMPTY / LOADING
    ========================= */

    center: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
    },

    emptyIconWrap: {
        width: 90,
        height: 90,
        borderRadius: 45,
        backgroundColor: "#f1f5f9",
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 8,
    },

    emptyTitle: {
        fontSize: 17,
        fontWeight: "700",
        color: "#1e293b",
    },

    emptySub: {
        color: "#94a3b8",
        fontSize: 13,
        marginTop: 4,
    },

    refreshBtn: {
        flexDirection: "row",
        alignItems: "center",
        marginTop: 16,
        paddingHorizontal: 16,
        paddingVertical: 8,
        backgroundColor: "#fff7ed",
        borderRadius: 20,
        borderWidth: 1,
        borderColor: "#fdba74",
        gap: 6,
    },

    refreshBtnText: {
        fontSize: 13,
        fontWeight: "600",
        color: "#ea580c",
    },
});