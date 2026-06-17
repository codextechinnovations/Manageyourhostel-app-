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
    Image,
    Alert,
    RefreshControl,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect } from "@react-navigation/native";
import AppLayout from "../layout/AppLayout";
import { PRIMARY_GRADIENT } from "../helper/color";
import * as DocumentPicker from "expo-document-picker";
import AsyncStorage from "@react-native-async-storage/async-storage";
import API from "../services/api";
import { getPgId } from "../helper/pgHelper";
import { safeParse } from "../helper/safeParse";

const F = {
    regular: { fontFamily: "Poppins_400Regular" },
    medium: { fontFamily: "Poppins_500Medium" },
    semibold: { fontFamily: "Poppins_600SemiBold" },
    bold: { fontFamily: "Poppins_700Bold" },
};

export default function TenantsScreen({ navigation }) {
    const [activeTab, setActiveTab] = useState("Tenants");
    const [filter, setFilter] = useState("Tenants");
    const [search, setSearch] = useState("");
    const [tenants, setTenants] = useState([]);

    const [loading, setLoading] = useState(true);
    const [requestCount, setRequestCount] = useState(0);
    const [refreshing, setRefreshing] = useState(false);

    const handleTabChange = (tab) => {
        setActiveTab(tab);
        navigation.navigate(tab);
    };

    const filters = ["All", "Active", "Vacated", "Notice", "Due", "Daily Stay", "Monthly Stay"];

    const onRefresh = async () => {
        setRefreshing(true);
        await loadTenants();
        await fetchRequestCount();
        setRefreshing(false);
    };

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
            const parsedOwner = safeParse(owner, null);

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
    const dailyStayTenants = tenants.filter(t => {
        const stayType = (t.stayType || t.stay_type || t.rentType || t.rent_type || "").toLowerCase();
        return stayType === "daily" || stayType === "daily stay";
    });
    const monthlyStayTenants = tenants.filter(t => {
        const stayType = (t.stayType || t.stay_type || t.rentType || t.rent_type || "").toLowerCase();
        return stayType === "monthly" || stayType === "monthly stay";
    });

    /* ---------------- FILTER ---------------- */

    const filteredTenants = tenants
        .filter(t => {
            const status = t.status || t.tenantStatus;
            const stayType = (t.stayType || t.stay_type || t.rentType || t.rent_type || "").toLowerCase();

            if (filter === "Active") return status === "active";
            if (filter === "Vacated") return status === "moved_out" || status === "left" || status === "vacated";
            if (filter === "Notice") return status === "notice_period" || status === "notice";
            if (filter === "Due")
                return status === "active" && !(t.paidThisMonth || t.paid_this_month > 0);
            if (filter === "Daily Stay")
                return stayType === "daily" || stayType === "daily stay";
            if (filter === "Monthly Stay")
                return stayType === "monthly" || stayType === "monthly stay";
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
            <ScrollView showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#1a1a4e"]} />}>

                {/* Search */}
                <View style={styles.searchBox}>
                    <Ionicons name="search-outline" size={18} color="#9CA3AF" />
                    <TextInput
                        placeholder="Search by name, room, or phone..."
                        style={styles.searchInput}
                        value={search}
                        onChangeText={setSearch}
                        placeholderTextColor="#9CA3AF"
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
                <View style={styles.actionRow}>
                    <TouchableOpacity style={styles.actionBtn} onPress={() => navigation.navigate("AddTenent")} activeOpacity={0.9}>
                        <LinearGradient colors={PRIMARY_GRADIENT} style={styles.addBtn}>
                            <Ionicons name="add" size={20} color="#fff" />
                            <Text style={styles.addBtnText}>Add Tenant</Text>
                        </LinearGradient>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.actionBtn} onPress={() => navigation.navigate("CheckinRequest")} activeOpacity={0.9}>
                        <LinearGradient colors={["#10B981", "#059669"]} style={styles.addBtn}>
                            <Ionicons name="paper-plane-outline" size={20} color="#fff" />
                            <Text style={styles.addBtnText}>Requests</Text>
                            {requestCount > 0 && (
                                <View style={styles.requestBadge}>
                                    <Text style={styles.requestBadgeText}>{requestCount}</Text>
                                </View>
                            )}
                        </LinearGradient>
                    </TouchableOpacity>
                </View>

                {/* Security Deposits */}
                <TouchableOpacity
                    style={styles.depositCard}
                    onPress={() => navigation.navigate("SecurityDeposits")}
                    activeOpacity={0.85}
                >
                    <View style={styles.depositCardLeft}>
                        <View style={styles.depositIconBox}>
                            <Ionicons name="wallet-outline" size={20} color="#1a1a4e" />
                        </View>
                        <View>
                            <Text style={[styles.depositCardTitle, F.semibold]}>Security Deposits</Text>
                            <Text style={[styles.depositCardSub, F.regular]}>View all tenant deposits</Text>
                        </View>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
                </TouchableOpacity>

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

                {/* Daily / Monthly Summary */}
                <View style={styles.stayTypeSummary}>
                    <TouchableOpacity
                        onPress={() => setFilter(filter === 'Daily Stay' ? 'All' : 'Daily Stay')}
                        style={[styles.stayTypeSummaryCard, filter === 'Daily Stay' && styles.stayTypeSummaryCardActive]}
                    >
                        <Ionicons name="today" size={16} color={filter === 'Daily Stay' ? '#fff' : '#6366F1'} />
                        <Text style={[styles.stayTypeSummaryLabel, filter === 'Daily Stay' && styles.stayTypeSummaryTextActive]}>Short Stay</Text>
                        <Text style={[styles.stayTypeSummaryValue, filter === 'Daily Stay' && styles.stayTypeSummaryTextActive]}>{dailyStayTenants.length}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        onPress={() => setFilter(filter === 'Monthly Stay' ? 'All' : 'Monthly Stay')}
                        style={[styles.stayTypeSummaryCard, filter === 'Monthly Stay' && styles.stayTypeSummaryCardActive]}
                    >
                        <Ionicons name="calendar" size={16} color={filter === 'Monthly Stay' ? '#fff' : '#F59E0B'} />
                        <Text style={[styles.stayTypeSummaryLabel, filter === 'Monthly Stay' && styles.stayTypeSummaryTextActive]}>Monthly Stay</Text>
                        <Text style={[styles.stayTypeSummaryValue, filter === 'Monthly Stay' && styles.stayTypeSummaryTextActive]}>{monthlyStayTenants.length}</Text>
                    </TouchableOpacity>
                </View>

                <Text style={styles.totalText}>
                    {filteredTenants.length} Tenant{filteredTenants.length !== 1 ? "s" : ""}
                    {filter !== "All" ? ` (${filter})` : ""}
                </Text>

                {/* Tenant Cards */}
                {filteredTenants.length === 0 && (
                    <View style={styles.emptyState}>
                        <Ionicons name="people-outline" size={48} color="#D1D5DB" />
                        <Text style={styles.emptyText}>No tenants found</Text>
                        <Text style={styles.emptySubText}>
                            {filter !== "All"
                                ? `No tenants match the "${filter}" filter.`
                                : "Add your first tenant to get started."}
                        </Text>
                    </View>
                )}

                {filteredTenants.map((tenant) => {
                    const stayType = (tenant.stayType || tenant.stay_type || tenant.rentType || tenant.rent_type || "").toLowerCase();
                    const isDaily = stayType === "daily" || stayType === "daily stay";
                    const isMonthly = stayType === "monthly" || stayType === "monthly stay";
                    const status = tenant.status || tenant.tenantStatus;

                    return (
                        <TouchableOpacity
                            key={tenant._id || tenant.id}
                            onPress={() => navigation.navigate("TenentDetail", { id: tenant._id || tenant.id })}
                            style={styles.card}
                        >
                            <View style={styles.cardHeader}>
                                {tenant.userPhoto ? (
                                    <Image source={{ uri: tenant.userPhoto }} style={styles.avatarPhoto} />
                                ) : (
                                    <View style={[styles.avatar, isDaily && styles.avatarDaily, isMonthly && styles.avatarMonthly]}>
                                        <Text style={{ color: "#fff", fontWeight: "600" }}>
                                            {(tenant.name || tenant.tenantName || "").slice(0, 2).toUpperCase()}
                                        </Text>
                                    </View>
                                )}

                                <View style={{ flex: 1, marginLeft: 12 }}>
                                    <Text style={styles.name}>{tenant.name || tenant.tenantName}</Text>
                                    <View style={styles.roomRow}>
                                        <Ionicons name="location-outline" size={12} color="#6B7280" />
                                        <Text style={styles.room}>Room {tenant.roomNumber || tenant.room_number}</Text>
                                    </View>
                                    {/* Stay Type Badge */}
                                    {stayType && (
                                        <View style={[
                                            styles.stayTypeBadge,
                                            isDaily && styles.stayTypeBadgeDaily,
                                            isMonthly && styles.stayTypeBadgeMonthly,
                                        ]}>
                                            <Ionicons
                                                name={isDaily ? "today" : "calendar"}
                                                size={10}
                                                color={isDaily ? "#6366F1" : "#F59E0B"}
                                            />
                                            <Text style={[
                                                styles.stayTypeBadgeText,
                                                isDaily && { color: "#6366F1" },
                                                isMonthly && { color: "#F59E0B" },
                                            ]}>
                                                {stayType.charAt(0).toUpperCase() + stayType.slice(1)}
                                            </Text>
                                        </View>
                                    )}
                                </View>

                                <View>
                                    {status === "active" && (
                                        <View>
                                            <View style={styles.activeBadge}>
                                                <Text style={styles.badgeText}>Active</Text>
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

                                    {(status === "notice_period" || status === "notice") && (
                                        <View style={[styles.activeBadge, { backgroundColor: "#FEF3C7" }]}>
                                            <Text style={[styles.badgeText, { color: "#92400E" }]}>Notice</Text>
                                        </View>
                                    )}

                                    {(status === "moved_out" || status === "left" || status === "vacated") && (
                                        <View style={[styles.activeBadge, { backgroundColor: "#FEE2E2" }]}>
                                            <Text style={[styles.badgeText, { color: "#DC2626" }]}>Vacated</Text>
                                        </View>
                                    )}
                                </View>
                            </View>
                        </TouchableOpacity>
                    );
                })}

            </ScrollView>
        </AppLayout>
    );
}

const styles = StyleSheet.create({
    searchBox: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#F3F4F6",
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 12,
    },
    searchInput: {
        flex: 1,
        marginLeft: 10,
        fontSize: 14,
        color: "#111827",
    },

    actionRow: {
        flexDirection: "row",
        gap: 12,
        marginVertical: 12,
    },
    actionBtn: {
        flex: 1,
    },
    requestBadge: {
        position: "absolute",
        right: -8,
        top: -8,
        backgroundColor: "#ef4444",
        borderRadius: 12,
        paddingHorizontal: 6,
        paddingVertical: 2,
    },
    requestBadgeText: {
        color: "#fff",
        fontSize: 10,
        fontWeight: "600",
    },

    filterTab: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
        backgroundColor: "#F3F4F6",
        marginRight: 10,
        borderWidth: 0.1,
        elevation: 5,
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
    },

    addBtnText: {
        color: "#fff",
        fontWeight: "600",
        marginLeft: 6,
    },

    depositCard: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        backgroundColor: "#fff",
        borderRadius: 14,
        padding: 14,
        marginBottom: 12,
        borderWidth: 0.5,
        borderColor: "#F3F4F6",
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 8,
        elevation: 2,
    },
    depositCardLeft: {
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
    },
    depositIconBox: {
        width: 40,
        height: 40,
        borderRadius: 12,
        backgroundColor: "#E0E7FF",
        justifyContent: "center",
        alignItems: "center",
    },
    depositCardTitle: {
        fontSize: 14,
        color: "#111827",
    },
    depositCardSub: {
        fontSize: 12,
        color: "#6B7280",
        marginTop: 2,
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

    stayTypeSummary: {
        flexDirection: "row",
        justifyContent: "space-between",
        marginVertical: 10,
    },

    stayTypeSummaryCard: {
        backgroundColor: "#fff",
        width: "47%",
        padding: 14,
        borderRadius: 14,
        alignItems: "center",
        flexDirection: "row",
        justifyContent: "center",
        gap: 8,
        borderWidth: 1,
        borderColor: "#F3F4F6",
    },
    stayTypeSummaryCardActive: {
        backgroundColor: "#1a1a4e",
        borderColor: "#1a1a4e",
    },

    stayTypeSummaryValue: {
        fontSize: 12,
        fontWeight: "700",
        color: "#1a1a4e",
    },

    stayTypeSummaryLabel: {
        fontSize: 12,
        color: "#6B7280",
    },
    stayTypeSummaryTextActive: {
        color: "#fff",
    },

    totalText: {
        marginVertical: 10,
        fontWeight: "500",
    },

    emptyState: {
        alignItems: "center",
        justifyContent: "center",
        paddingVertical: 40,
    },

    emptyText: {
        fontSize: 16,
        fontWeight: "600",
        color: "#6B7280",
        marginTop: 12,
    },

    emptySubText: {
        fontSize: 13,
        color: "#9CA3AF",
        marginTop: 4,
        textAlign: "center",
        paddingHorizontal: 40,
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
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: "#1a1a4e",
        justifyContent: "center",
        alignItems: "center",
    },
    avatarPhoto: {
        width: 50,
        height: 50,
        borderRadius: 25,
    },

    avatarDaily: {
        backgroundColor: "#6366F1",
    },

    avatarMonthly: {
        backgroundColor: "#F59E0B",
    },

    name: {
        fontWeight: "600",
    },

    roomRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        marginTop: 2,
    },
    room: {
        fontSize: 12,
        color: "#6B7280",
    },

    stayTypeBadge: {
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        backgroundColor: "#F3F4F6",
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 10,
        marginTop: 4,
        alignSelf: "flex-start",
    },

    stayTypeBadgeDaily: {
        backgroundColor: "#EEF2FF",
    },

    stayTypeBadgeMonthly: {
        backgroundColor: "#FFFBEB",
    },

    stayTypeBadgeText: {
        fontSize: 10,
        color: "#6B7280",
        fontWeight: "500",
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
});