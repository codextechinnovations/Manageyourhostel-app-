import { showAlert } from "../services/alertService";
import React, { useState, useCallback } from "react";
import { View,
    Text,
    TextInput,
    ScrollView,
    TouchableOpacity,
    StyleSheet,
    Dimensions,
    ActivityIndicator,
    Image,
    RefreshControl } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect } from "@react-navigation/native";
import { Swipeable, GestureHandlerRootView } from "react-native-gesture-handler";
import AppLayout from "../layout/AppLayout";
import { PRIMARY_GRADIENT } from "../helper/color";
import * as DocumentPicker from "expo-document-picker";
import AsyncStorage from "@react-native-async-storage/async-storage";
import API from "../services/api";
import { getHostelId } from "../helper/hostelHelper";
import { safeParse } from "../helper/safeParse";

const F = {
    regular: { fontFamily: "Poppins_400Regular" },
    medium: { fontFamily: "Poppins_500Medium" },
    semibold: { fontFamily: "Poppins_600SemiBold" },
    bold: { fontFamily: "Poppins_700Bold" },
};

export default function TenantsScreen({ navigation }) {
    const [activeTab, setActiveTab] = useState("Tenants");
    const [filter, setFilter] = useState("Active");
    const [showFilterDropdown, setShowFilterDropdown] = useState(false);
    const [stayTypeFilter, setStayTypeFilter] = useState("Stay Type");
    const [showStayTypeDropdown, setShowStayTypeDropdown] = useState(false);
    const [search, setSearch] = useState("");
    const [tenants, setTenants] = useState([]);

    const [loading, setLoading] = useState(true);
    const [requestCount, setRequestCount] = useState(0);
    const [refreshing, setRefreshing] = useState(false);

    const handleTabChange = (tab) => {
        setActiveTab(tab);
        navigation.navigate(tab);
    };

    const filters = ["All", "Active", "Vacated", "Notice", "Due"];
    const stayTypeOptions = ["Stay Type", "Daily Stay", "Monthly Stay"];

    const onRefresh = async () => {
        setRefreshing(true);
        await loadTenants();
        await fetchRequestCount();
        setRefreshing(false);
    };

    const loadTenants = async () => {
        try {
            setLoading(true);
            const hostelId = await getHostelId();
            if (!hostelId) {
                setLoading(false);
                return;
            }

            const month = String(new Date().getMonth() + 1);
            const year = String(new Date().getFullYear());

            const res = await API.get(`/tenants?hostelId=${hostelId}&month=${month}&year=${year}&limit=1000`);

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

    const handleDeleteTenant = (tenant) => {
        showAlert(
            "Delete Tenant",
            `Are you sure you want to permanently delete ${tenant.name || tenant.tenantName || "this tenant"}?`,
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Delete",
                    style: "destructive",
                    onPress: async () => {
                        try {
                            await API.delete(`/tenants/${tenant._id || tenant.id}`);
                            await loadTenants();
                            await fetchRequestCount();
                            showAlert("Deleted", "Tenant deleted permanently.");
                        } catch (e) {
                            console.log("Error deleting tenant:", e);
                            showAlert("Error", "Failed to delete tenant.");
                        }
                    },
                },
            ]
        );
    };

    const handleVacateTenant = (tenant) => {
        showAlert(
            "Vacate Tenant",
            `Mark ${tenant.name || tenant.tenantName || "this tenant"} as vacated?`,
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Vacate",
                    onPress: async () => {
                        try {
                            await API.patch(`/tenants/${tenant._id || tenant.id}/status`, { status: "vacated" });
                            await loadTenants();
                            showAlert("Vacated", "Tenant marked as vacated.");
                        } catch (e) {
                            console.log("Error vacating tenant:", e);
                            showAlert("Error", "Failed to vacate tenant.");
                        }
                    },
                },
            ]
        );
    };

    const renderRightActions = (tenant) => {
        const status = tenant.status || tenant.tenantStatus;
        const isVacated = status === "moved_out" || status === "left" || status === "vacated";

        return (
            <View style={styles.actionsContainer}>
                {isVacated ? (
                    <TouchableOpacity
                        style={styles.deleteAction}
                        onPress={() => handleDeleteTenant(tenant)}
                        activeOpacity={0.8}
                    >
                        <Ionicons name="trash-outline" size={22} color="#fff" />
                        <Text style={styles.actionText}>Delete</Text>
                    </TouchableOpacity>
                ) : (
                    <TouchableOpacity
                        style={styles.vacateAction}
                        onPress={() => handleVacateTenant(tenant)}
                        activeOpacity={0.8}
                    >
                        <Ionicons name="log-out-outline" size={22} color="#fff" />
                        <Text style={styles.actionText}>Vacate</Text>
                    </TouchableOpacity>
                )}
            </View>
        );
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
                showAlert("Import Successful", `Selected file: ${file.name}`);
                // later you can parse excel here
            } else {
                showAlert(
                    "Invalid Format",
                    "Only Excel (.xlsx, .xls) and PDF files are allowed."
                );
            }
        } catch (error) {
            showAlert("Error", "Something went wrong while importing file.");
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
            const stayType = (t.stayType || t.stay_type || t.rentType || t.rent_type || "").toLowerCase();

            if (filter === "Active") return status === "active";
            if (filter === "Vacated") return status === "moved_out" || status === "left" || status === "vacated";
            if (filter === "Notice") return status === "notice_period" || status === "notice";
            if (filter === "Due")
                return status === "active" && !(t.paidThisMonth || t.paid_this_month > 0);
            return true;
        })
        .filter(t => {
            if (stayTypeFilter === "Stay Type") return true;
            const stayType = (t.stayType || t.stay_type || t.rentType || t.rent_type || "").toLowerCase();
            if (stayTypeFilter === "Daily Stay") return stayType === "daily" || stayType === "daily stay";
            if (stayTypeFilter === "Monthly Stay") return stayType === "monthly" || stayType === "monthly stay";
            return true;
        })
        .filter(t =>
            (t.name || t.tenantName || "").toLowerCase().includes(search.toLowerCase()) ||
            (t.phone || "").includes(search) ||
            (t.roomNumber || t.room_number || "").toLowerCase().includes(search.toLowerCase())
        )
        .sort((a, b) => {
            const nameA = (a.name || a.tenantName || "").toLowerCase();
            const nameB = (b.name || b.tenantName || "").toLowerCase();
            return nameA.localeCompare(nameB);
        });

    if (loading) {
        return (
            <AppLayout
                title="Tenants"
                activeTab={activeTab}
                onTabChange={handleTabChange}
                navigation={navigation}
            >
                <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
                    <ActivityIndicator size="large" color="#0c2461" />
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
            <GestureHandlerRootView style={{ flex: 1 }}>
            <ScrollView showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#0c2461"]} />}>

                {/* Search + Filter */}
                <View style={styles.searchFilterRow}>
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

                    <View style={styles.filterDropdownWrapper}>
                        <TouchableOpacity
                            style={styles.filterDropdownTrigger}
                            onPress={() => setShowFilterDropdown(!showFilterDropdown)}
                            activeOpacity={0.8}
                        >
                            <Text style={styles.filterDropdownTriggerText}>{filter}</Text>
                            <Ionicons
                                name={showFilterDropdown ? "chevron-up" : "chevron-down"}
                                size={16}
                                color="#0c2461"
                            />
                        </TouchableOpacity>

                        {showFilterDropdown && (
                            <View style={styles.filterDropdownList}>
                                <ScrollView nestedScrollEnabled showsVerticalScrollIndicator={false} style={{ maxHeight: 260 }}>
                                    {filters.map((item) => (
                                        <TouchableOpacity
                                            key={item}
                                            style={[
                                                styles.filterDropdownItem,
                                                filter === item && styles.filterDropdownItemActive,
                                            ]}
                                            onPress={() => {
                                                setFilter(item);
                                                setShowFilterDropdown(false);
                                            }}
                                        >
                                            <Text
                                                style={[
                                                    styles.filterDropdownItemText,
                                                    filter === item && styles.filterDropdownItemTextActive,
                                                ]}
                                            >
                                                {item}
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </ScrollView>
                            </View>
                        )}
                    </View>
                </View>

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

                {/* Stay Type Filter */}
                <View style={styles.stayTypeDropdownWrapperStandalone}>
                    <TouchableOpacity
                        style={styles.stayTypeDropdownTriggerStandalone}
                        onPress={() => setShowStayTypeDropdown(!showStayTypeDropdown)}
                        activeOpacity={0.8}
                    >
                        <Text style={styles.stayTypeDropdownTriggerText}>{stayTypeFilter}</Text>
                        <Ionicons
                            name={showStayTypeDropdown ? "chevron-up" : "chevron-down"}
                            size={16}
                            color="#0c2461"
                        />
                    </TouchableOpacity>

                    {showStayTypeDropdown && (
                        <View style={styles.stayTypeDropdownList}>
                            <ScrollView nestedScrollEnabled showsVerticalScrollIndicator={false} style={{ maxHeight: 180 }}>
                                {stayTypeOptions.map((item) => (
                                    <TouchableOpacity
                                        key={item}
                                        style={[
                                            styles.stayTypeDropdownItem,
                                            stayTypeFilter === item && styles.stayTypeDropdownItemActive,
                                        ]}
                                        onPress={() => {
                                            setStayTypeFilter(item);
                                            setShowStayTypeDropdown(false);
                                        }}
                                    >
                                        <Text
                                            style={[
                                                styles.stayTypeDropdownItemText,
                                                stayTypeFilter === item && styles.stayTypeDropdownItemTextActive,
                                            ]}
                                        >
                                            {item}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </ScrollView>
                        </View>
                    )}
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
                        <Swipeable
                            key={tenant._id || tenant.id}
                            renderRightActions={() => renderRightActions(tenant)}
                            friction={2}
                            rightThreshold={40}
                        >
                            <TouchableOpacity
                                onPress={() => navigation.navigate("TenentDetail", { id: tenant._id || tenant.id })}
                                style={styles.card}
                                activeOpacity={0.9}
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

                                    <View style={{ flex: 1, marginLeft: 12, marginRight: 12 }}>
                                        <Text style={styles.name} numberOfLines={1}>{tenant.name || tenant.tenantName}</Text>
                                        <View style={styles.roomRow}>
                                            <Ionicons name="location-outline" size={12} color="#6B7280" />
                                            <Text style={styles.room} numberOfLines={1}>Room {tenant.roomNumber || tenant.room_number}</Text>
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
                                                    color={isDaily ? "#0c2461" : "#F59E0B"}
                                                />
                                                <Text style={[
                                                    styles.stayTypeBadgeText,
                                                    isDaily && { color: "#0c2461" },
                                                    isMonthly && { color: "#F59E0B" },
                                                ]}>
                                                    {stayType.charAt(0).toUpperCase() + stayType.slice(1)}
                                                </Text>
                                            </View>
                                        )}
                                    </View>

                                    <View style={styles.badgeColumn}>
                                        {status === "active" && (
                                            <>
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
                                                        {(tenant.paidThisMonth || tenant.paid_this_month > 0) ? "Paid" : "Due"}
                                                    </Text>
                                                </View>
                                            </>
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
                        </Swipeable>
                    );
                })}

            </ScrollView>
            </GestureHandlerRootView>
        </AppLayout>
    );
}

const styles = StyleSheet.create({
    searchFilterRow: {
        flexDirection: "row",
        alignItems: "flex-start",
        gap: 10,
        marginBottom: 12,
    },
    searchBox: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#fff",
        borderWidth: 1,
        borderColor: "#E5E7EB",
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 12,
        height: 44,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 4,
        elevation: 2,
    },
    searchInput: {
        flex: 1,
        marginLeft: 10,
        fontSize: 17,
        color: "#111827",
        paddingVertical: 0,
    },

    filterDropdownWrapper: {
        width: 120,
        position: "relative",
    },
    filterDropdownTrigger: {
        height: 44,
        backgroundColor: "#fff",
        borderWidth: 1,
        borderColor: "#E5E7EB",
        borderRadius: 12,
        paddingHorizontal: 12,
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
    },
    filterDropdownTriggerText: {
        fontSize: 13,
        color: "#111827",
        fontWeight: "600",
    },
    filterDropdownList: {
        backgroundColor: "#fff",
        borderWidth: 1,
        borderColor: "#E5E7EB",
        borderRadius: 12,
        marginTop: 6,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 4,
    },
    filterDropdownItem: {
        paddingHorizontal: 12,
        paddingVertical: 11,
        borderBottomWidth: 1,
        borderBottomColor: "#F3F4F6",
    },
    filterDropdownItemActive: {
        backgroundColor: "#F5F3FF",
    },
    filterDropdownItemText: {
        fontSize: 13,
        color: "#374151",
        fontWeight: "500",
    },
    filterDropdownItemTextActive: {
        color: "#0c2461",
        fontWeight: "700",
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

    stayTypeDropdownWrapperStandalone: {
        position: "relative",
        marginBottom: 12,
    },
    stayTypeDropdownTriggerStandalone: {
        backgroundColor: "#fff",
        borderWidth: 1,
        borderColor: "#E5E7EB",
        borderRadius: 14,
        paddingHorizontal: 14,
        paddingVertical: 12,
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        height: 48,
    },
    stayTypeDropdownTriggerText: {
        fontSize: 14,
        color: "#111827",
        fontWeight: "600",
    },
    stayTypeDropdownList: {
        backgroundColor: "#fff",
        borderWidth: 1,
        borderColor: "#E5E7EB",
        borderRadius: 14,
        marginTop: 6,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 4,
    },
    stayTypeDropdownItem: {
        paddingHorizontal: 14,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: "#F3F4F6",
    },
    stayTypeDropdownItemActive: {
        backgroundColor: "#F5F3FF",
    },
    stayTypeDropdownItemText: {
        fontSize: 14,
        color: "#374151",
        fontWeight: "500",
    },
    stayTypeDropdownItemTextActive: {
        color: "#0c2461",
        fontWeight: "700",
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
        marginHorizontal: 4,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 5,
        elevation: 3,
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
        padding: 14,
        borderRadius: 16,
        marginBottom: 12,
        marginHorizontal: 8,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 6,
        elevation: 4,
    },

    cardHeader: {
        flexDirection: "row",
        alignItems: "flex-start",
    },

    avatar: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: "#0c2461",
        justifyContent: "center",
        alignItems: "center",
        marginTop: 2,
    },
    avatarPhoto: {
        width: 48,
        height: 48,
        borderRadius: 24,
        marginTop: 2,
    },

    avatarDaily: {
        backgroundColor: "#0c2461",
    },

    avatarMonthly: {
        backgroundColor: "#F59E0B",
    },

    name: {
        fontWeight: "600",
        fontSize: 15,
        color: "#111827",
    },

    roomRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        marginTop: 3,
    },
    room: {
        fontSize: 12,
        color: "#6B7280",
        flex: 1,
    },

    stayTypeBadge: {
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        backgroundColor: "#F3F4F6",
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 10,
        marginTop: 6,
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

    badgeColumn: {
        alignItems: "flex-end",
        justifyContent: "flex-start",
        minWidth: 68,
    },

    activeBadge: {
        backgroundColor: "#DCFCE7",
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 10,
        marginBottom: 4,
    },

    paidBadge: {
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 10,
    },

    badgeText: {
        fontSize: 10,
        color: "#16A34A",
        fontWeight: "600",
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
        color: "#0c2461",
        fontWeight: "600",
        fontSize: 12,
    },

    actionsContainer: {
        flexDirection: "row",
        alignItems: "center",
        marginBottom: 16,
        marginLeft: 10,
        gap: 8,
    },
    vacateAction: {
        backgroundColor: "#F59E0B",
        justifyContent: "center",
        alignItems: "center",
        width: 70,
        borderRadius: 16,
        paddingVertical: 8,
    },
    deleteAction: {
        backgroundColor: "#DC2626",
        justifyContent: "center",
        alignItems: "center",
        width: 70,
        borderRadius: 16,
        paddingVertical: 8,
    },
    actionText: {
        color: "#fff",
        fontSize: 11,
        fontWeight: "700",
        marginTop: 4,
    },
});