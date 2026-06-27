import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Linking,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import AppLayout from "../../layout/AppLayout";
import { PRIMARY_GRADIENT } from "../../helper/color";

const ADMIN_WHATSAPP_NUMBER = "9741821179";
const ADMIN_WHATSAPP_FULL = `91${ADMIN_WHATSAPP_NUMBER}`;

export default function SupportScreen({ navigation }) {
  const [activeTab, setActiveTab] = useState("Support");

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    navigation.navigate(tab);
  };

  const openWhatsApp = async () => {
    const message = encodeURIComponent(
      "Hi, I need support with ManageYourHostel app."
    );
    const urls = [
      `whatsapp://send?phone=${ADMIN_WHATSAPP_FULL}&text=${message}`,
      `https://wa.me/${ADMIN_WHATSAPP_FULL}?text=${message}`,
    ];

    for (const url of urls) {
      try {
        const supported = await Linking.canOpenURL(url);
        if (supported) {
          await Linking.openURL(url);
          return;
        }
      } catch (err) {
        console.log("WhatsApp open error:", err);
      }
    }
  };

  return (
    <AppLayout
      title="Support"
      activeTab={activeTab}
      onTabChange={handleTabChange}
      navigation={navigation}
    >
      <ScrollView showsVerticalScrollIndicator={false}>

        {/* HEADER CARD */}
        <LinearGradient colors={PRIMARY_GRADIENT} style={styles.headerCard}>
          <Text style={styles.headerTitle}>Need Help?</Text>
          <Text style={styles.headerSubtitle}>
            We're here to assist you anytime 💙
          </Text>
        </LinearGradient>

        {/* OPTIONS */}

        {/* CHAT WITH AGENT */}
        <TouchableOpacity
          style={styles.card}
          onPress={() => navigation.navigate("AgentChat")}
          activeOpacity={0.9}
        >
          <View style={styles.cardLeft}>
            <View style={[styles.iconBox, { backgroundColor: "#E0E7FF" }]}>
              <Ionicons name="chatbubble-ellipses-outline" size={22} color="#0c2461" />
            </View>

            <View>
              <Text style={styles.title}>Chat with Agent</Text>
              <Text style={styles.desc}>
                Talk to our support team instantly
              </Text>
            </View>
          </View>

          <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
        </TouchableOpacity>

        {/* WHATSAPP SUPPORT */}
        <TouchableOpacity
          style={styles.card}
          onPress={openWhatsApp}
          activeOpacity={0.9}
        >
          <View style={styles.cardLeft}>
            <View style={[styles.iconBox, { backgroundColor: "#DCFCE7" }]}>
              <Ionicons name="logo-whatsapp" size={24} color="#25D366" />
            </View>

            <View>
              <Text style={styles.title}>WhatsApp Support</Text>
              <Text style={styles.desc}>
                Chat with us on WhatsApp
              </Text>
            </View>
          </View>

          <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
        </TouchableOpacity>

        {/* CONTACT / RAISE REQUEST */}
        <TouchableOpacity
          style={styles.card}
          onPress={() => navigation.navigate("Request")}
          activeOpacity={0.9}
        >
          <View style={styles.cardLeft}>
            <View style={[styles.iconBox, { backgroundColor: "#FEF3C7" }]}>
              <Ionicons name="help-circle-outline" size={22} color="#D97706" />
            </View>

            <View>
              <Text style={styles.title}>Raise a Request</Text>
              <Text style={styles.desc}>
                Submit your issue and we’ll get back to you
              </Text>
            </View>
          </View>

          <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
        </TouchableOpacity>

        {/* OPTIONAL EXTRA (VERY USEFUL) */}
        <TouchableOpacity
          style={styles.card}
          onPress={() => navigation.navigate("FAQ")}
          activeOpacity={0.9}
        >
          <View style={styles.cardLeft}>
            <View style={[styles.iconBox, { backgroundColor: "#DCFCE7" }]}>
              <Ionicons name="book-outline" size={22} color="#16A34A" />
            </View>

            <View>
              <Text style={styles.title}>FAQs</Text>
              <Text style={styles.desc}>
                Find answers to common questions
              </Text>
            </View>
          </View>

          <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
        </TouchableOpacity>

      </ScrollView>
    </AppLayout>
  );
}

const styles = StyleSheet.create({
  headerCard: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
  },

  headerTitle: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "700",
  },

  headerSubtitle: {
    color: "#E0E7FF",
    marginTop: 4,
    fontSize: 13,
  },

  card: {
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 16,
    marginBottom: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  cardLeft: {
    flexDirection: "row",
    alignItems: "center",
  },

  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },

  title: {
    fontWeight: "600",
    fontSize: 14,
  },

  desc: {
    fontSize: 12,
    color: "#6B7280",
    marginTop: 2,
  },
});