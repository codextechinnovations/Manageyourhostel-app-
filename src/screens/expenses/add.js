import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import AppLayout from "../../layout/AppLayout";
import { PRIMARY_GRADIENT } from "../../helper/color";
import API from "../../services/api";
import { getPgId } from "../../helper/pgHelper";

export default function AddExpenseScreen({ navigation }) {
  const [activeTab, setActiveTab] = useState("Expenses");
  const [loading, setLoading] = useState(false);

  const [category, setCategory] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [description, setDescription] = useState("");
  const [method, setMethod] = useState("");

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    navigation.navigate(tab);
  };

  const validateForm = () => {
    if (!category.trim()) return "Category is required";
    if (!amount) return "Amount is required";
    if (!date) return "Date is required";
    return null;
  };

  const handleSaveExpense = async () => {
    const error = validateForm();
    if (error) {
      Alert.alert("Validation Error", error);
      return;
    }

    try {
      setLoading(true);
      const pgId = await getPgId();

      await API.post("/expenses", {
        pgId,
        title: category.trim(),
        amount: parseFloat(amount),
        category: category.trim(),
        expenseDate: date,
        note: description || method || "",
      });

      Alert.alert("Success ✅", "Expense recorded successfully", [
        { text: "OK", onPress: () => navigation.goBack() },
      ]);

      setCategory("");
      setAmount("");
      setDescription("");
      setMethod("");

    } catch (err) {
      console.log(err);
      Alert.alert("Error", "Failed to add expense. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <AppLayout
        title="Add Expense"
        activeTab={activeTab}
        onTabChange={handleTabChange}
        showBack={true}
        navigation={navigation}
      >
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          <ActivityIndicator size="large" color="#1a1a4e" />
          <Text style={{ marginTop: 10 }}>Saving Expense...</Text>
        </View>
      </AppLayout>
    );
  }

  return (
    <AppLayout
      title="Add Expense"
      activeTab={activeTab}
      onTabChange={handleTabChange}
      showBack={true}
      navigation={navigation}

    >
      <ScrollView showsVerticalScrollIndicator={false}>

        <Text style={styles.subtitle}>
          Record a new expense
        </Text>

        {/* Category */}
        <Text style={styles.label}>Category *</Text>
        <TextInput
          placeholder="e.g., Electricity, Maintenance"
          style={styles.input}
          value={category}
          onChangeText={setCategory}
          placeholderTextColor={'black'}

        />

        {/* Amount */}
        <Text style={styles.label}>Amount *</Text>
        <TextInput
          placeholder="₹ 0"
          keyboardType="numeric"
          style={styles.input}
          value={amount}
          onChangeText={setAmount}
          placeholderTextColor={'black'}

        />

        {/* Date */}
        <Text style={styles.label}>Date *</Text>
        <TextInput
          style={styles.input}
          value={date}
          placeholderTextColor={'black'}

          onChangeText={setDate}
        />

        {/* Description */}
        <Text style={styles.label}>Description</Text>
        <TextInput
          placeholder="Additional details..."
          multiline
          numberOfLines={4}
          style={[styles.input, styles.textArea]}
          value={description}
          placeholderTextColor={'black'}

          onChangeText={setDescription}
        />

        {/* Payment Method */}
        <Text style={styles.label}>Payment Method</Text>
        <TextInput
          placeholder="Cash, UPI, Bank Transfer..."
          style={styles.input}
          value={method}
          onChangeText={setMethod}
          placeholderTextColor={'black'}

        />

        {/* Save Button */}
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={handleSaveExpense}
        >
          <LinearGradient
            colors={PRIMARY_GRADIENT}
            style={styles.saveBtn}
          >
            <Text style={styles.saveText}>Save Expense</Text>
          </LinearGradient>
        </TouchableOpacity>

      </ScrollView>
    </AppLayout>
  );
}

const styles = StyleSheet.create({
  subtitle: {
    fontSize: 12,
    color: "#6B7280",
    marginBottom: 20,
  },
  label: {
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 6,
    marginTop: 8,
  },
  input: {
    backgroundColor: "#F3F4F6",
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
  },
  textArea: {
    height: 100,
    textAlignVertical: "top",
  },
  saveBtn: {
    padding: 16,
    borderRadius: 16,
    alignItems: "center",
    marginTop: 10,
    marginBottom: 40,
  },
  saveText: {
    color: "#fff",
    fontWeight: "600",
  },
});