import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect } from "@react-navigation/native";
import AppLayout from "../layout/AppLayout";
import API from "../services/api";
import { getHostelId } from "../helper/hostelHelper";
import { PRIMARY_GRADIENT } from "../helper/color";

const F = {
  regular: { fontFamily: "Poppins_400Regular" },
  medium: { fontFamily: "Poppins_500Medium" },
  semibold: { fontFamily: "Poppins_600SemiBold" },
  bold: { fontFamily: "Poppins_700Bold" },
};

export default function SecurityDepositsScreen({ navigation }) {
  const [activeTab, setActiveTab] = useState("Tenants");
  const [tenants, setTenants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    navigation.navigate(tab);
  };

  const loadDeposits = async () => {
    try {
      setLoading(true);
      const hostelId = await getHostelId();
      if (!hostelId) {
        setTenants([]);
        setLoading(false);
        return;
      }

      const res = await API.get(`/tenants?hostelId=${hostelId}`);
      let tenantsData = [];
      if (res && res.data && Array.isArray(res.data.data)) {
        tenantsData = res.data.data;
      } else if (res && res.data && Array.isArray(res.data)) {
        tenantsData = res.data;
      } else if (res && Array.isArray(res)) {
        tenantsData = res;
      }

      // Sort by deposit amount descending
      tenantsData.sort((a, b) => (b.securityDeposit || b.advanceAmount || 0) - (a.securityDeposit || a.advanceAmount || 0));
      setTenants(tenantsData);
    } catch (e) {
      console.log("Error loading deposits:", e);
      setTenants([]);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadDeposits();
    setRefreshing(false);
  };

  useFocusEffect(
    useCallback(() => {
      loadDeposits();
    }, [])
  );

  const totalDeposits = tenants.reduce((sum, t) => sum + (t.securityDeposit || t.advanceAmount || 0), 0);

  if (loading) {
    return (
      <AppLayout title="Security Deposits" activeTab={activeTab} onTabChange={handleTabChange} navigation={navigation}>
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          <ActivityIndicator size="large" color="#0c2461" />
        </View>
      </AppLayout>
    );
  }

  return (
    <AppLayout
      title="Security Deposits"
      activeTab={activeTab}
      onTabChange={handleTabChange}
      navigation={navigation}
      showBack={true}
      hideBottom={true}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.container}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#0c2461"]} />}
      >
        <LinearGradient colors={PRIMARY_GRADIENT} style={styles.headerCard} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
          <Text style={[styles.headerTitle, F.bold]}>Total Deposits</Text>
          <Text style={[styles.headerAmount, F.bold]}>₹{totalDeposits.toLocaleString()}</Text>
          <Text style={[styles.headerSubtitle, F.regular]}>{tenants.length} tenants</Text>
        </LinearGradient>

        {tenants.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="wallet-outline" size={40} color="#D1D5DB" />
            <Text style={[styles.emptyText, F.medium]}>No deposits found</Text>
          </View>
        ) : (
          tenants.map((t) => {
            const deposit = t.securityDeposit || t.advanceAmount || t.deposit || 0;
            const status = t.status === "active" ? "Active" : t.status === "notice" || t.status === "notice_period" ? "Notice" : "Vacated";
            return (
              <TouchableOpacity
                key={t._id || t.id}
                style={styles.card}
                onPress={() => navigation.navigate("TenentDetail", { id: t._id || t.id })}
                activeOpacity={0.85}
              >
                <View style={styles.cardLeft}>
                  {t.userPhoto ? (
                    <Image source={{ uri: t.userPhoto }} style={styles.avatarPhoto} />
                  ) : (
                    <View style={styles.avatar}>
                      <Text style={[styles.avatarText, F.bold]}>
                        {(t.name || "T").slice(0, 2).toUpperCase()}
                      </Text>
                    </View>
                  )}
                  <View>
                    <Text style={[styles.tenantName, F.semibold]}>{t.name || t.tenantName}</Text>
                    <Text style={[styles.tenantRoom, F.regular]}>Room {t.roomNumber || t.room_number || "—"}</Text>
                    <View style={[styles.statusBadge, status === "Active" ? styles.activeBadge : status === "Notice" ? styles.noticeBadge : styles.vacatedBadge]}>
                      <Text style={[styles.statusText, F.bold]}>{status}</Text>
                    </View>
                  </View>
                </View>
                <View style={styles.cardRight}>
                  <Text style={[styles.depositAmount, F.bold]}>₹{deposit.toLocaleString()}</Text>
                  <Text style={[styles.depositLabel, F.medium]}>Deposit</Text>
                </View>
              </TouchableOpacity>
            );
          })
        )}

        <View style={{ height: 24 }} />
      </ScrollView>
    </AppLayout>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
  },
  headerCard: {
    borderRadius: 18,
    padding: 20,
    marginBottom: 16,
  },
  headerTitle: {
    color: "#E0E7FF",
    fontSize: 13,
  },
  headerAmount: {
    color: "#fff",
    fontSize: 28,
    marginTop: 4,
  },
  headerSubtitle: {
    color: "#E0E7FF",
    fontSize: 13,
    marginTop: 2,
  },
  emptyState: {
    alignItems: "center",
    marginTop: 60,
  },
  emptyText: {
    color: "#9CA3AF",
    fontSize: 14,
    marginTop: 12,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 0.5,
    borderColor: "#F3F4F6",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  cardLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#0c2461",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
  },
  avatarPhoto: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 14,
  },
  avatarText: {
    color: "#fff",
    fontSize: 14,
  },
  tenantName: {
    fontSize: 14,
    color: "#111827",
  },
  tenantRoom: {
    fontSize: 12,
    color: "#6B7280",
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    alignSelf: "flex-start",
    marginTop: 6,
  },
  activeBadge: {
    backgroundColor: "#DCFCE7",
  },
  noticeBadge: {
    backgroundColor: "#FEF3C7",
  },
  vacatedBadge: {
    backgroundColor: "#FEE2E2",
  },
  statusText: {
    fontSize: 10,
    color: "#111827",
  },
  cardRight: {
    alignItems: "flex-end",
  },
  depositAmount: {
    fontSize: 16,
    color: "#0c2461",
  },
  depositLabel: {
    fontSize: 11,
    color: "#6B7280",
    marginTop: 2,
  },
});
