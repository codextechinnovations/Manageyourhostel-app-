import { showAlert } from "../../services/alertService";
import React, { useState, useCallback } from "react";
import { View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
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

const MealInput = ({ icon, title, value, onChange, color }) => (
  <View style={styles.inputWrap}>
    <View style={[styles.inputIconBox, { backgroundColor: color + "20" }]}>
      <Ionicons name={icon} size={16} color={color} />
    </View>
    <View style={styles.inputContent}>
      <Text style={[styles.inputLabel, F.medium]}>{title}</Text>
      <TextInput
        style={[styles.input, F.regular]}
        value={value}
        onChangeText={onChange}
        placeholder={`Enter ${title.toLowerCase()} menu`}
        placeholderTextColor="#9CA3AF"
        multiline
        numberOfLines={2}
      />
    </View>
  </View>
);

export default function EditFoodMenuScreen({ navigation, route }) {
  const initialMenu = route.params?.menu || {};

  const [menu, setMenu] = useState(() => {
    const state = {};
    DAYS.forEach((day) => {
      state[day] = {
        breakfast: initialMenu[day]?.breakfast || "",
        lunch: initialMenu[day]?.lunch || "",
        dinner: initialMenu[day]?.dinner || "",
      };
    });
    return state;
  });

  const [saving, setSaving] = useState(false);

  const updateMeal = (day, meal, value) => {
    setMenu((prev) => ({
      ...prev,
      [day]: { ...prev[day], [meal]: value },
    }));
  };

  const saveMenu = async () => {
    try {
      setSaving(true);
      const hostelId = await getHostelId();
      if (!hostelId) {
        showAlert("Error", "Hostel not selected");
        setSaving(false);
        return;
      }

      await API.post("/food-menu/bulk", {
        hostelId,
        menu,
      });

      showAlert("Success", "Food menu saved successfully");
      navigation.goBack();
    } catch (e) {
      console.log("Save food menu error:", e);
      showAlert("Error", "Failed to save food menu");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppLayout title="Edit Food Menu" showBack={true} hideBottom={true} navigation={navigation}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.container}>
        <LinearGradient colors={PRIMARY_GRADIENT} style={styles.headerCard} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
          <Text style={[styles.headerTitle, F.bold]}>Edit Weekly Menu</Text>
          <Text style={[styles.headerSubtitle, F.regular]}>Add breakfast, lunch & dinner for all 7 days</Text>
        </LinearGradient>

        {DAYS.map((day) => (
          <View key={day} style={styles.dayCard}>
            <View style={styles.dayHeader}>
              <Ionicons name="calendar-outline" size={16} color="#0c2461" />
              <Text style={[styles.dayName, F.bold]}>{day}</Text>
            </View>
            <MealInput
              icon="sunny-outline"
              title="Breakfast"
              value={menu[day].breakfast}
              onChange={(v) => updateMeal(day, "breakfast", v)}
              color="#F59E0B"
            />
            <MealInput
              icon="restaurant-outline"
              title="Lunch"
              value={menu[day].lunch}
              onChange={(v) => updateMeal(day, "lunch", v)}
              color="#10B981"
            />
            <MealInput
              icon="moon-outline"
              title="Dinner"
              value={menu[day].dinner}
              onChange={(v) => updateMeal(day, "dinner", v)}
              color="#0c2461"
            />
          </View>
        ))}

        <TouchableOpacity onPress={saveMenu} disabled={saving} activeOpacity={0.85}>
          <LinearGradient
            colors={PRIMARY_GRADIENT}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.saveBtn}
          >
            {saving ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Ionicons name="save-outline" size={18} color="#fff" />
                <Text style={[styles.saveBtnText, F.semibold]}>Save Menu</Text>
              </>
            )}
          </LinearGradient>
        </TouchableOpacity>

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
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },
  dayName: {
    fontSize: 15,
    color: "#111827",
  },
  inputWrap: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: "#F9FAFB",
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
  },
  inputIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
    marginTop: 2,
  },
  inputContent: {
    flex: 1,
  },
  inputLabel: {
    fontSize: 11,
    color: "#6B7280",
    marginBottom: 4,
  },
  input: {
    fontSize: 13,
    color: "#111827",
    padding: 0,
    minHeight: 40,
    textAlignVertical: "top",
  },
  saveBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: 16,
    borderRadius: 14,
    marginTop: 6,
  },
  saveBtnText: {
    color: "#fff",
    fontSize: 15,
  },
});
