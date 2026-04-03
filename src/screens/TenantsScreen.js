import React, { useState, useCallback } from "react";
import {
    View,
    Text,
    TextInput,
    ScrollView,
    TouchableOpacity,
    StyleSheet,
    Dimensions,
    ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect } from "@react-navigation/native";
import AppLayout from "../layout/AppLayout";
import { PRIMARY_GRADIENT } from "../helper/color";
import * as DocumentPicker from "expo-document-picker";
import { Alert } from "react-native";
import API from "../services/api";
import { getPgId } from "../helper/pgHelper";
export default function TenantsScreen({ navigation }) {
    const [activeTab, setActiveTab] = useState("Tenants");
    const [filter, setFilter] = useState("Tenants");
    const [search, setSearch] = useState("");
    const [tenants, setTenants] = useState([]);
    const [loading, setLoading] = useState(true);
    const [requestCount, setRequestCount] = useState(0);

    const handleTabChange = (tab) => {
        setActiveTab(tab);
        navigation.navigate(tab);
    };

    const filters = ["All", "Active", "Vacated", "Notice", "Due"];

    const loadTenants = async () => {
        try {
            setLoading(true);
            const pgId = await getPgId();
            if (!pgId) {
                setLoading(false);
                return;
            }
            
            const month = String(new Date().getMonth() + 1);
            const year = String(new Date().getFullYear());
            
            const res = await API.get(`/tenants?pgId=${pgId}&month=${month}&year=${year}`);
            console.log("Tenants response:", JSON.stringify(res)?.slice(0, 500));
            
            let tenantsData = [];
            if (res && res.data && Array.isArray(res.data.data)) {
                tenantsData = res.data.data;
            } else if (res && res.data && Array.isArray(res.data)) {
                tenantsData = res.data;
            } else if (res && Array.isArray(res)) {
                tenantsData = res;
            }
            setTenants(tenantsData);
        } catch (e) {
            console.log("Error loading tenants:", e);
            setTenants([]);
        } finally {
            setLoading(false);
        }
    };

    const fetchRequestCount = async () => {
        try {
            const owner = await AsyncStorage.getItem("owner");
            const parsedOwner = JSON.parse(owner);
            
            const res = await API.get(`tenantRequest/owner-requests/${parsedOwner.id}`);
            if (res.data && res.data.data) {
                setRequestCount(res.data.data.length);
            }
        } catch (err) {
            console.log("Error fetching request count:", err);
            setRequestCount(0);
        }
    };

    useFocusEffect(
        useCallback(() => {
            loadTenants();
            fetchRequestCount();
        }, [])
    );
const handleImport = async () => {
    try {
        const result = await DocumentPicker.getDocumentAsync({
            type: [
                "application/pdf",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                "application/vnd.ms-excel"
            ],
            copyToCacheDirectory: true
        });

        if (result.canceled) return;

        const file = result.assets[0];
        const name = file.name.toLowerCase();

        if (
            name.endsWith(".pdf") ||
            name.endsWith(".xlsx") ||
            name.endsWith(".xls")
        ) {
            Alert.alert("Import Successful", `Selected file: ${file.name}`);
            
            // later you can parse excel here
        } else {
            Alert.alert(
                "Invalid Format",
                "Only Excel (.xlsx, .xls) and PDF files are allowed."
            );
        }
    } catch (error) {
        Alert.alert("Error", "Something went wrong while importing file.");
    }
};
    /* ---------------- SUMMARY ---------------- */

    const activeTenants = tenants.filter(t => (t.status || t.tenantStatus) === "active");
    const paidTenants = activeTenants.filter(t => t.paidThisMonth || t.paid_this_month > 0);
    const dueTenants = activeTenants.filter(t => !t.paidThisMonth && t.paid_this_month === 0);

    /* ---------------- FILTER ---------------- */

    const filteredTenants = tenants
        .filter(t => {
            const status = t.status || t.tenantStatus;
            if (filter === "Active") return status === "active";
            if (filter === "Vacated") return status === "moved_out" || status === "left" || status === "vacated";
            if (filter === "Notice") return status === "notice_period" || status === "notice";

            if (filter === "Due")
                return status === "active" && !(t.paidThisMonth || t.paid_this_month > 0);
            return true;
        })
        .filter(t =>
            (t.name || t.tenantName || "").toLowerCase().includes(search.toLowerCase()) ||
            (t.phone || "").includes(search) ||
            (t.roomNumber || t.room_number || "").toLowerCase().includes(search.toLowerCase())
        );

    if (loading) {
        return (
            <AppLayout
                title="Tenants"
                activeTab={activeTab}
                onTabChange={handleTabChange}
                navigation={navigation}
            >
                <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
                    <ActivityIndicator size="large" color="#1a1a4e" />
                </View>
            </AppLayout>
        );
    }

    return (
        <AppLayout
            title="Tenants"
            activeTab={activeTab}
            onTabChange={handleTabChange}
            navigation={navigation}
        >
            <ScrollView showsVerticalScrollIndicator={false}>

                {/* Search */}
                <View style={styles.searchBox}>
                    <Ionicons name="search-outline" size={18} color="#9CA3AF" />
                    <TextInput
                        placeholder="Search by name, room, or phone..."
                        style={{ flex: 1, marginLeft: 8 }}
                        value={search}
                        onChangeText={setSearch}
                        placeholderTextColor={'black'}

                    />
                </View>

                {/* Filters */}
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 12 }}>
                    {filters.map((item) => {
                        const isActive = filter === item;
                        return (
                            <TouchableOpacity
                                key={item}
                                onPress={() => setFilter(item)}
                                style={[styles.filterTab, isActive && styles.activeFilter]}
                            >
                                <Text style={[styles.filterText, isActive && { color: "#fff" }]}>
                                    {item}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </ScrollView>

                {/* Add Tenant */}
                <View style={{ flexDirection: 'row', gap: 10 }}>
                    <TouchableOpacity style={{width:Dimensions.get('screen').width / 2.3}} onPress={() => navigation.navigate("AddTenent")} activeOpacity={0.9}>
                        <LinearGradient colors={PRIMARY_GRADIENT} style={styles.addBtn}>
                            <Ionicons name="add" size={20} color="#fff" />
                            <Text style={styles.addBtnText}>Add Tenant</Text>
                        </LinearGradient>
                    </TouchableOpacity>
                    
                       <TouchableOpacity style={{width:Dimensions.get('screen').width / 2.3}} onPress={() => navigation.navigate("CheckinRequest")} activeOpacity={0.9}>
                         <LinearGradient colors={["#10B981", "#059669"]} style={styles.addBtn}>
                           <Ionicons name="paper-plane-outline" size={20} color="#fff" />
                           <Text style={styles.addBtnText}>Requests</Text>
                           {requestCount > 0 && (
                             <View style={{position: 'absolute', right: -8, top: -8, backgroundColor: '#ef4444', borderRadius: 12, paddingHorizontal: 6, paddingVertical: 2}}>
                               <Text style={{color: '#fff', fontSize: 10, fontWeight: '600'}}>{requestCount}</Text>
                             </View>
                           )}
                         </LinearGradient>
                       </TouchableOpacity>
                </View>


                {/* Summary */}
                <View style={styles.summaryRow}>
                    <View style={styles.summaryCard}>
                        <Text style={styles.summaryValue}>{activeTenants.length}</Text>
                        <Text style={styles.summaryLabel}>Active</Text>
                    </View>

                    <View style={styles.summaryCard}>
                        <Text style={[styles.summaryValue, { color: "#16A34A" }]}>
                            {paidTenants.length}
                        </Text>
                        <Text style={styles.summaryLabel}>Paid</Text>
                    </View>

                    <View style={styles.summaryCard}>
                        <Text style={[styles.summaryValue, { color: "#F97316" }]}>
                            {dueTenants.length}
                        </Text>
                        <Text style={styles.summaryLabel}>Due</Text>
                    </View>
                </View>

                <Text style={styles.totalText}>
                    {filteredTenants.length} Tenants
                </Text>

                {/* Tenant Cards */}
                {filteredTenants.map((tenant) => (
                    <TouchableOpacity
                        key={tenant._id || tenant.id}
                        onPress={() => navigation.navigate("TenentDetail", { id: tenant._id || tenant.id })}
                        style={styles.card}
                    >
                        <View style={styles.cardHeader}>
                            <View style={styles.avatar}>
                                <Text style={{ color: "#fff", fontWeight: "600" }}>
                                    {(tenant.name || tenant.tenantName || "").slice(0, 2).toUpperCase()}
                                </Text>
                            </View>

                            <View style={{ flex: 1 }}>
                                <Text style={styles.name}>{tenant.name || tenant.tenantName}</Text>
                                <Text style={styles.room}>
                                    📍 Room {tenant.roomNumber || tenant.room_number}
                                </Text>
                            </View>
                            {((tenant.status || tenant.tenantStatus) === "active") && (
                                <View>

                                    <View style={styles.activeBadge}>
                                        <Text style={styles.badgeText}>
                                            Active
                                        </Text>
                                    </View>

                                    <View
                                        style={[
                                            styles.paidBadge,
                                            { backgroundColor: (tenant.paidThisMonth || tenant.paid_this_month > 0) ? "#D1FAE5" : "#FEE2E2" }
                                        ]}
                                    >
                                        <Text
                                            style={{
                                                fontSize: 10,
                                                color: (tenant.paidThisMonth || tenant.paid_this_month > 0) ? "#16A34A" : "red",
                                            }}
                                        >
                                            {(tenant.paidThisMonth || tenant.paid_this_month > 0) ? "Paid" : "Amount Due"}
                                        </Text>
                                    </View>
                                </View>
                            )}

                            {((tenant.status || tenant.tenantStatus) === "notice_period" || (tenant.status || tenant.tenantStatus) === "notice") && (
                                <View style={[styles.activeBadge, { backgroundColor: "#FEF3C7" }]}>
                                    <Text style={[styles.badgeText, { color: "#92400E" }]}>
                                        Notice
                                    </Text>
                                </View>
                            )}

                            {((tenant.status || tenant.tenantStatus) === "moved_out" || (tenant.status || tenant.tenantStatus) === "left" || (tenant.status || tenant.tenantStatus) === "vacated") && (
                                <View style={[styles.activeBadge, { backgroundColor: "#FEE2E2" }]}>
                                    <Text style={[styles.badgeText, { color: "#DC2626" }]}>
                                        Vacated
                                    </Text>
                                </View>
                            )}

                        </View>

                    </TouchableOpacity>
                ))}

            </ScrollView>
        </AppLayout>
    );
}
const styles = StyleSheet.create({
    searchBox: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#F3F4F6",
        padding: 5,
        borderRadius: 12,
        borderWidth:0.1
    },

    filterTab: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
        backgroundColor: "#F3F4F6",
        marginRight: 10,
        borderWidth:0.1,
        elevation:5,
        
    },

    activeFilter: {
        backgroundColor: "#1a1a4e",
    },

    filterText: {
        fontSize: 13,
        color: "#6B7280",
    },

    addBtn: {
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
        padding: 14,
        borderRadius: 14,
        marginVertical: 12,
    },

    addBtnText: {
        color: "#fff",
        fontWeight: "600",
        marginLeft: 6,
    },

    summaryRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        marginVertical: 10,
    },

    summaryCard: {
        backgroundColor: "#fff",
        width: "30%",
        padding: 14,
        borderRadius: 14,
        alignItems: "center",
    },

    summaryValue: {
        fontSize: 18,
        fontWeight: "700",
    },

    summaryLabel: {
        fontSize: 12,
        color: "#6B7280",
    },

    totalText: {
        marginVertical: 10,
        fontWeight: "500",
    },

    card: {
        backgroundColor: "#fff",
        padding: 16,
        borderRadius: 16,
        marginBottom: 16,
    },

    cardHeader: {
        flexDirection: "row",
        alignItems: "center",
        marginBottom: 10,
    },

    avatar: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: "#8B5CF6",
        justifyContent: "center",
        alignItems: "center",
        marginRight: 12,
    },

    name: {
        fontWeight: "600",
    },

    room: {
        fontSize: 12,
        color: "#6B7280",
    },

    activeBadge: {
        backgroundColor: "#DCFCE7",
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 12,
        marginBottom: 4,
    },

    paidBadge: {
        backgroundColor: "#D1FAE5",
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 12,
    },

    badgeText: {
        fontSize: 10,
        color: "#16A34A",
    },

    contactRow: {
        marginTop: 4,
    },

    contact: {
        fontSize: 12,
        color: "#6B7280",
    },

    footerRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        marginTop: 1,
    },

    joined: {
        fontSize: 11,
        color: "#9CA3AF",
    },

    viewDetails: {
        color: "#1a1a4e",
        fontWeight: "600",
        fontSize: 12,
    },
})