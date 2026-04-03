import React, { useCallback, useEffect, useState } from "react";
import {
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    Image,
    TextInput,
    ActivityIndicator,
    Modal,
    Alert
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import AppLayout from "../../layout/AppLayout";
import { PRIMARY_GRADIENT } from "../../helper/color";
import { FlatList } from "react-native";
import { Picker } from "@react-native-picker/picker";
import { ScrollView } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import API from "../../services/api";

export default function ProfileScreen({ navigation }) {
    const [activeTab, setActiveTab] = useState("Profile");
    const [owner, setOwner] = useState(null);
    const [pg, setPg] = useState([]);
    const [selectedPG, setSelectedPG] = useState(null);
    const [loading, setLoading] = useState(true);
    const [editModalVisible, setEditModalVisible] = useState(false);
    const [editName, setEditName] = useState("");
    const [editEmail, setEditEmail] = useState("");
    const [editPhone, setEditPhone] = useState("");
    const [editAltPhone, setEditAltPhone] = useState("");
    const [editAddress, setEditAddress] = useState("");
    const [saving, setSaving] = useState(false);


    useFocusEffect(
        useCallback(() => {
            loadData();
        }, [])
    );

    const handleTabChange = (tab) => {
        setActiveTab(tab);
        navigation.navigate(tab);
    };

    const loadData = async () => {
        try {
            setLoading(true);
            const ownerData = await AsyncStorage.getItem("owner");
            const pgsData = await AsyncStorage.getItem("pgs");
            const currentPgId = await AsyncStorage.getItem("pg_id");

            if (ownerData) {
                const parsed = JSON.parse(ownerData);
                console.log(parsed);
                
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
                const current = parsed.find(p => p._id === currentPgId) || parsed[0];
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
                address: editAddress.trim() || undefined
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
            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.container}
            >
                {/* PROFILE CARD */}
                <LinearGradient colors={PRIMARY_GRADIENT} style={styles.header}>
                    <TouchableOpacity style={styles.editBtn} onPress={openEditModal}>
                        <Ionicons name="create-outline" size={18} color="#fff" />
                    </TouchableOpacity>
                    <View style={styles.avatar}>
                        <Text style={{ color: "#fff", fontWeight: "700" }}>
                            {owner.name?.slice(0, 2).toUpperCase()}
                        </Text>
                    </View>

                    <Text style={styles.name}>{owner.name}</Text>
                    {owner.phone && <Text style={styles.email}>{owner.phone}</Text>}
                    {owner.email && <Text style={styles.email}>{owner.email}</Text>}
                </LinearGradient>

                {/* PG COUNT */}
                <Text style={styles.numberof}>
                    Number Of PG's : {pg.length}
                </Text>

                {/* PICKER */}
                <View style={styles.pickerWrapper}>
                    <Picker
                        selectedValue={selectedPG?._id || ""}
                        onValueChange={(value) => {
                            const found = pg.find(p => p._id === value);
                            setSelectedPG(found);
                        }}
                        style={styles.picker}
                    >
                        <Picker.Item label="Select PG" value="" />
                        {pg.map((item) => (
                            <Picker.Item
                                key={item._id}
                                label={item.name}
                                value={item._id}
                            />
                        ))}
                    </Picker>
                </View>

                {/* PG DETAILS */}
                {selectedPG && (
                    <View style={styles.card}>

                        <View style={styles.cardHeader}>
                            <Text style={styles.cardTitle}>PG Details</Text>
                        </View>

                        <Text style={styles.label}>PG Name</Text>
                        <Text style={styles.value}>{selectedPG.name}</Text>

                        <Text style={styles.label}>Address</Text>
                        <Text style={styles.value}>{selectedPG.address || "Not provided"}</Text>

                        <Text style={styles.label}>Total Rooms</Text>
                        <Text style={styles.value}>{selectedPG.totalRooms || "N/A"}</Text>

                        <Text style={styles.label}>PG QR Code</Text>

                        {selectedPG.qrCode ? (
                            <View style={styles.qrContainer}>
                                <Image source={{ uri: selectedPG.qrCode }} style={styles.qr} />
                            </View>
                        ) : (
                            <Text style={styles.value}>No QR Available</Text>
                        )}

                    </View>
                )}

            </ScrollView>

            {/* EDIT PROFILE MODAL */}
            <Modal visible={editModalVisible} animationType="slide" transparent>
                <View style={styles.modalContainer}>
                    <View style={styles.modalBox}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Edit Profile</Text>
                            <TouchableOpacity onPress={() => setEditModalVisible(false)}>
                                <Ionicons name="close" size={24} color="#666" />
                            </TouchableOpacity>
                        </View>

                        <Text style={styles.inputLabel}>Name *</Text>
                        <TextInput
                            style={styles.input}
                            value={editName}
                            onChangeText={setEditName}
                            placeholder="Enter name"
                        />

                        <Text style={styles.inputLabel}>Phone</Text>
                        <TextInput
                            style={styles.input}
                            value={editPhone}
                            onChangeText={setEditPhone}
                            placeholder="Enter phone"
                            keyboardType="phone-pad"
                        />

                        <Text style={styles.inputLabel}>Email</Text>
                        <TextInput
                            style={styles.input}
                            value={editEmail}
                            onChangeText={setEditEmail}
                            placeholder="Enter email"
                            keyboardType="email-address"
                            autoCapitalize="none"
                        />

                        <Text style={styles.inputLabel}>Alt Phone</Text>
                        <TextInput
                            style={styles.input}
                            value={editAltPhone}
                            onChangeText={setEditAltPhone}
                            placeholder="Enter alternate phone"
                            keyboardType="phone-pad"
                        />

                        <Text style={styles.inputLabel}>Address</Text>
                        <TextInput
                            style={[styles.input, styles.textArea]}
                            value={editAddress}
                            onChangeText={setEditAddress}
                            placeholder="Enter address"
                            multiline
                            numberOfLines={3}
                        />

                        <TouchableOpacity
                            style={styles.saveBtn}
                            onPress={saveProfile}
                            disabled={saving}
                        >
                            {saving ? (
                                <ActivityIndicator color="#fff" />
                            ) : (
                                <Text style={styles.saveBtnText}>Save Changes</Text>
                            )}
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </AppLayout>
    );
}

const styles = StyleSheet.create({
    qrContainer: {
        marginTop: 10,
        alignItems: "center",
    },
    numberof: {
        color: 'black',
        marginTop: 20,
        textAlign: 'center',
        fontWeight: '600'
    },
    cardHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 10,
    },

    cardTitle: {
        fontSize: 14,
        fontWeight: "700",
    },
    qr: {
        width: 140,
        height: 140,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: "#E5E7EB",
    },
    container: {
        padding: 16,
    },
    pickerWrapper: {
        backgroundColor: "#F3F4F6",
        borderRadius: 12,
        marginTop: 10,
        overflow: "hidden",
    },

    picker: {
        height: 70,
        color: "#374151",
    },

    header: {
        padding: 20,
        borderRadius: 16,
        alignItems: "center",
    },
    searchBox: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#F3F4F6",
        padding: 12,
        borderRadius: 12,
        marginTop: 16,
    },

    pgHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
    },

    pgTitle: {
        fontSize: 14,
        fontWeight: "600",
    },

    avatar: {
        width: 70,
        height: 70,
        borderRadius: 35,
        backgroundColor: "rgba(255,255,255,0.3)",
        justifyContent: "center",
        alignItems: "center",
        marginBottom: 10,
    },

    name: {
        color: "#fff",
        fontSize: 18,
        fontWeight: "700",
    },

    email: {
        color: "#E0E7FF",
        fontSize: 12,
    },

    card: {
        backgroundColor: "#fff",
        padding: 16,
        borderRadius: 16,
        marginTop: 16,
    },

    label: {
        fontSize: 12,
        color: "#6B7280",
    },

    value: {
        fontSize: 14,
        fontWeight: "600",
        marginBottom: 10,
    },

    btn: {
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
        padding: 14,
        borderRadius: 14,
        marginTop: 20,
    },

    btnText: {
        color: "#fff",
        marginLeft: 6,
        fontWeight: "600",
    },

    logout: {
        marginTop: 20,
        alignItems: "center",
    },

    loadingContainer: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
    },

    editBtn: {
        position: "absolute",
        top: 10,
        right: 10,
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: "rgba(255,255,255,0.2)",
        justifyContent: "center",
        alignItems: "center",
    },

    modalContainer: {
        flex: 1,
        justifyContent: "center",
        backgroundColor: "rgba(0,0,0,0.4)",
        padding: 20,
    },

    modalBox: {
        backgroundColor: "#fff",
        borderRadius: 16,
        padding: 20,
        maxHeight: "90%",
    },

    modalHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 16,
    },

    modalTitle: {
        fontSize: 18,
        fontWeight: "700",
    },

    inputLabel: {
        fontSize: 12,
        color: "#6B7280",
        marginBottom: 4,
        marginTop: 10,
    },

    input: {
        borderWidth: 1,
        borderColor: "#E5E7EB",
        borderRadius: 10,
        padding: 12,
        fontSize: 14,
        backgroundColor: "#F9FAFB",
    },

    textArea: {
        height: 80,
        textAlignVertical: "top",
    },

    saveBtn: {
        backgroundColor: "#1a1a4e",
        padding: 14,
        borderRadius: 12,
        alignItems: "center",
        marginTop: 20,
    },

    saveBtnText: {
        color: "#fff",
        fontWeight: "600",
        fontSize: 16,
    },
});