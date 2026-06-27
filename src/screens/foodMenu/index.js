import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect } from "@react-navigation/native";
import AppLayout from "../../layout/AppLayout";
import API from "../../services/api";
import { getHostelId } from "../../helper/hostelHelper";
import { PRIMARY_GRADIENT } from "../../helper/color";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const F = {
  regular: { fontFamily: "Poppins_400Regular" },
  medium: { fontFamily: "Poppins_500Medium" },
  semibold: { fontFamily: "Poppins_600SemiBold" },
  bold: { fontFamily: "Poppins_700Bold" },
};

const MealCard = ({ icon, title, value, color }) => (
  <View style={styles.mealCard}>
    <View style={[styles.mealIconBox, { backgroundColor: color + "20" }]}>
      <Ionicons name={icon} size={18} color={color} />
    </View>
    <View style={styles.mealContent}>
      <Text style={[styles.mealLabel, F.medium]}>{title}</Text>
      <Text style={[styles.mealValue, F.regular]} numberOfLines={2}>
        {value || "Not set"}
      </Text>
    </View>
  </View>
);

export default function FoodMenuScreen({ navigation }) {
  const [activeTab, setActiveTab] = useState("FoodMenu");
  const [menu, setMenu] = useState({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    navigation.navigate(tab);
  };

  const loadMenu = async () => {
    try {
      setLoading(true);
      const hostelId = await getHostelId();
      if (!hostelId) {
        setMenu({});
        setLoading(false);
        return;
      }
      const res = await API.get(`/food-menu?hostelId=${hostelId}`);
      setMenu(res?.data?.data || {});
    } catch (e) {
      console.log("Error loading food menu:", e);
      setMenu({});
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadMenu();
    setRefreshing(false);
  };

  useFocusEffect(
    useCallback(() => {
      loadMenu();
    }, [])
  );

  if (loading) {
    return (
      <AppLayout title="Food Menu" activeTab={activeTab} onTabChange={handleTabChange} navigation={navigation}>
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          <ActivityIndicator size="large" color="#0c2461" />
        </View>
      </AppLayout>
    );
  }

  return (
    <AppLayout
      title="Food Menu"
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
          <Text style={[styles.headerTitle, F.bold]}>Weekly Food Menu</Text>
          <Text style={[styles.headerSubtitle, F.regular]}>Plan breakfast, lunch & dinner for your Hostel</Text>
        </LinearGradient>

        <TouchableOpacity
          style={styles.editBtn}
          onPress={() => navigation.navigate("EditFoodMenu", { menu })}
          activeOpacity={0.85}
        >
          <Ionicons name="create-outline" size={18} color="#fff" />
          <Text style={[styles.editBtnText, F.semibold]}>Edit Menu</Text>
        </TouchableOpacity>

        {DAYS.map((day) => {
          const item = menu[day] || {};
          return (
            <View key={day} style={styles.dayCard}>
              <View style={styles.dayHeader}>
                <Text style={[styles.dayName, F.bold]}>{day}</Text>
              </View>
              <View style={styles.mealRow}>
                <MealCard icon="sunny-outline" title="Breakfast" value={item.breakfast} color="#F59E0B" />
                <MealCard icon="restaurant-outline" title="Lunch" value={item.lunch} color="#10B981" />
                <MealCard icon="moon-outline" title="Dinner" value={item.dinner} color="#0c2461" />
              </View>
            </View>
          );
        })}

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
    color: "#fff",
    fontSize: 18,
  },
  headerSubtitle: {
    color: "#E0E7FF",
    fontSize: 13,
    marginTop: 4,
  },
  editBtn: {
    backgroundColor: "#0c2461",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: 14,
    borderRadius: 14,
    marginBottom: 16,
  },
  editBtnText: {
    color: "#fff",
    fontSize: 14,
  },
  dayCard: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    borderWidth: 0.5,
    borderColor: "#F3F4F6",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  dayHeader: {
    marginBottom: 12,
  },
  dayName: {
    fontSize: 15,
    color: "#111827",
  },
  mealRow: {
    gap: 10,
  },
  mealCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F9FAFB",
    borderRadius: 12,
    padding: 12,
  },
  mealIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  mealContent: {
    flex: 1,
  },
  mealLabel: {
    fontSize: 11,
    color: "#6B7280",
    marginBottom: 2,
  },
  mealValue: {
    fontSize: 13,
    color: "#111827",
  },
});
