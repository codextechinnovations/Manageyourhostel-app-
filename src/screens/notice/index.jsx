import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import AppLayout from "../../layout/AppLayout";

const THEME_COLORS = ["#dc2626", "#b91c1c", "#7f1d1d"];
const SendNotice = ({ navigation }) => {
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");

  const handleSend = () => {
    if (!title.trim() || !message.trim()) {
      alert("Please enter both title and message.");
      return;
    }
    // TODO: send to backend / WhatsApp / email etc.
    alert("Notice sent (demo).");
    navigation.goBack();
  };

  return (
    <AppLayout
      title={"Send Notice"}
      navigation={navigation}
      showBack={true}
      hideBottom={true}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.container}>
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
          >
            <Text style={styles.heading}>Create Notice</Text>
            <Text style={styles.subHeading}>
              Send important updates to your tenants in one place.
            </Text>

            <View style={styles.card}>
              <Text style={styles.label}>Title</Text>
              <TextInput
                style={styles.input}
                placeholder="Eg. Monthly Maintenance Update"
                placeholderTextColor="#9ca3af"
                value={title}
                onChangeText={setTitle}
              />

              <Text style={[styles.label, { marginTop: 16 }]}>Message</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Write your notice message here..."
                placeholderTextColor="#9ca3af"
                multiline
                textAlignVertical="top"
                value={message}
                onChangeText={setMessage}
              />

              <Text style={styles.hint}>
                This notice will be shared with Active tenants. Make it clear
                and concise.
              </Text>
            </View>
          </ScrollView>

          {/* Bottom fixed Send button */}
          <View style={styles.footer}>
            <TouchableOpacity style={styles.footerButton} onPress={handleSend}>
              <LinearGradient
                colors={THEME_COLORS}
                style={styles.footerGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                <Text style={styles.footerButtonText}>Send Notice</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </AppLayout>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scroll: {
    flex: 1,
    backgroundColor: "#f8f9fa",
  },
  content: {
    flexGrow: 1,
    padding: 16,
    paddingBottom: 80, // space for footer
  },
  heading: {
    fontSize: 20,
    fontWeight: "700",
    color: "#1a1a4e",
    marginBottom: 4,
  },
  subHeading: {
    fontSize: 13,
    color: "#6b7280",
    marginBottom: 16,
  },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 12,
    padding: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#374151",
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: "#111827",
    backgroundColor: "#f9fafb",
  },
  textArea: {
    minHeight: 120,
  },
  hint: {
    marginTop: 12,
    fontSize: 12,
    color: "#9ca3af",
  },
  footer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: "#ffffff",
    borderTopWidth: 1,
    borderTopColor: "#e5e7eb",
  },
  footerButton: {
    width: "100%",
  },
  footerGradient: {
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  footerButtonText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#ffffff",
  },
});

export default SendNotice;