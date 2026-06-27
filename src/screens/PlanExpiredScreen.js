import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Linking,
  ActivityIndicator,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { PRIMARY_GRADIENT } from "../helper/color";
import { fonts } from "../helper/theme";
import { getSubscriptionStatus } from "../services/subscriptionApi";

const SUPPORT_NUMBER = "919741821179";

export default function PlanExpiredScreen({ navigation, route }) {
  const [checking, setChecking] = useState(false);
  const subscription = route?.params?.subscription || {};
  const isTrial = subscription.isTrial !== false && !subscription.isPaid;

  const openWhatsApp = async () => {
    const text = encodeURIComponent(
      "My ManageYourHostel trial or plan has expired. Please help activate my account."
    );
    const url = `https://wa.me/${SUPPORT_NUMBER}?text=${text}`;
    await Linking.openURL(url);
  };

  const checkAgain = async () => {
    setChecking(true);
    navigation.replace("Login");
    setChecking(false);
  };

  return (
    <LinearGradient colors={PRIMARY_GRADIENT} style={styles.container}>
      <View style={styles.card}>
        <View style={styles.iconWrap}>
          <Ionicons name="lock-closed-outline" size={36} color="#fff" />
        </View>

        <Text style={styles.title}>Account Frozen</Text>
        <Text style={styles.message}>
          {isTrial
            ? "Your 7-day free trial has ended. Please contact support to activate your plan."
            : "Your plan has expired. Please contact support to renew and continue using the app."}
        </Text>

        <TouchableOpacity style={styles.primaryButton} onPress={openWhatsApp} activeOpacity={0.85}>
          <Ionicons name="logo-whatsapp" size={20} color="#fff" />
          <Text style={styles.primaryText}>Contact Support on WhatsApp</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.secondaryButton} onPress={checkAgain} disabled={checking}>
          {checking ? (
            <ActivityIndicator size="small" color="#0c2461" />
          ) : (
            <Text style={styles.secondaryText}>I've Paid, Check Again</Text>
          )}
        </TouchableOpacity>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    padding: 20,
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 24,
    padding: 26,
    alignItems: "center",
  },
  iconWrap: {
    width: 72,
    height: 72,
    borderRadius: 22,
    backgroundColor: "#0c2461",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontFamily: fonts.extraBold,
    color: "#0c2461",
    marginBottom: 10,
  },
  message: {
    fontSize: 14,
    fontFamily: fonts.regular,
    color: "#4b5563",
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 24,
  },
  primaryButton: {
    width: "100%",
    borderRadius: 14,
    paddingVertical: 15,
    backgroundColor: "#16a34a",
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },
  primaryText: {
    color: "#fff",
    fontSize: 15,
    fontFamily: fonts.bold,
  },
  secondaryButton: {
    width: "100%",
    borderRadius: 14,
    paddingVertical: 14,
    backgroundColor: "#eef2ff",
    alignItems: "center",
  },
  secondaryText: {
    color: "#0c2461",
    fontSize: 14,
    fontFamily: fonts.bold,
  },
});
