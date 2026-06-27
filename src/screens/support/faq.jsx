import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import AppLayout from "../../layout/AppLayout";

const faqData = [
  {
    category: "Account",
    question: "How do I update my Hostel details?",
    answer: "Go to Settings → Hostel Profile and update your details like name, address, and contact info.",
  },
  {
    category: "Tenants",
    question: "How do I add a new tenant?",
    answer: "Navigate to Tenants → Add Tenant and fill in tenant details.",
  },
  {
    category: "Payments",
    question: "How do I track tenant payments?",
    answer: "Go to Payments section to view all transactions and payment status.",
  },
  {
    category: "Payments",
    question: "Why is a payment not showing?",
    answer: "Ensure the tenant completed payment successfully. You can refresh or check transaction logs.",
  },
  {
    category: "Support",
    question: "How do I contact HostelHub support?",
    answer: "Go to Support → Chat with Agent or Raise Request.",
  },
  {
    category: "Technical",
    question: "App is slow or not loading properly",
    answer: "Try restarting the app or checking your internet connection. If issue persists, contact support.",
  },
  {
    category: "Data",
    question: "Is my data सुरक्षित (safe)?",
    answer: "Yes, your data is securely stored and backed up regularly.",
  },
];

export default function FAQScreen({ navigation }) {
  const [activeTab, setActiveTab] = useState("Support");
  const [search, setSearch] = useState("");
  const [expandedIndex, setExpandedIndex] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState("All");

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    navigation.navigate(tab);
  };

  const categories = ["All", "Account", "Tenants", "Payments", "Support", "Technical", "Data"];

  const filteredFAQ = faqData
    .filter((item) => {
      if (selectedCategory === "All") return true;
      return item.category === selectedCategory;
    })
    .filter((item) =>
      item.question.toLowerCase().includes(search.toLowerCase())
    );

  const toggleExpand = (index) => {
    setExpandedIndex(index === expandedIndex ? null : index);
  };

  return (
    <AppLayout
      title="FAQs"
      activeTab={activeTab}
      onTabChange={handleTabChange}
      navigation={navigation}
      showBack={true}
    >
      <ScrollView showsVerticalScrollIndicator={false}>

        {/* SEARCH */}
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={18} color="#9CA3AF" />
          <TextInput
            placeholder="Search help..."
            style={{ flex: 1, marginLeft: 8 }}
            value={search}
            onChangeText={setSearch}
            placeholderTextColor={"black"}
          />
        </View>

        {/* CATEGORY FILTER */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 10 }}>
          {categories.map((cat) => {
            const isActive = selectedCategory === cat;
            return (
              <TouchableOpacity
                key={cat}
                onPress={() => setSelectedCategory(cat)}
                style={[styles.filterTab, isActive && styles.activeFilter]}
              >
                <Text style={[styles.filterText, isActive && { color: "#fff" }]}>
                  {cat}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* FAQ LIST */}
        {filteredFAQ.map((item, index) => {
          const isOpen = expandedIndex === index;

          return (
            <TouchableOpacity
              key={index}
              style={styles.card}
              onPress={() => toggleExpand(index)}
              activeOpacity={0.9}
            >
              <View style={styles.row}>
                <Text style={styles.question}>{item.question}</Text>
                <Ionicons
                  name={isOpen ? "chevron-up" : "chevron-down"}
                  size={18}
                  color="#6B7280"
                />
              </View>

              {isOpen && (
                <Text style={styles.answer}>{item.answer}</Text>
              )}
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
    padding: 12,
    borderRadius: 12,
  },

  filterTab: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#F3F4F6",
    marginRight: 10,
  },

  activeFilter: {
    backgroundColor: "#0c2461",
  },

  filterText: {
    fontSize: 12,
    color: "#6B7280",
  },

  card: {
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
  },

  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  question: {
    fontWeight: "600",
    fontSize: 14,
    flex: 1,
    marginRight: 10,
  },

  answer: {
    marginTop: 10,
    fontSize: 12,
    color: "#6B7280",
    lineHeight: 18,
  },
});