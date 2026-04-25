import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
  ActivityIndicator,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Picker } from "@react-native-picker/picker";
import { Ionicons } from "@expo/vector-icons";
import AppLayout from "../../layout/AppLayout";
import API from "../../services/api";
import { getPgId } from "../../helper/pgHelper";
import AsyncStorage from "@react-native-async-storage/async-storage";

const THEME_COLORS = ["#dc2626", "#b91c1c", "#7f1d1d"];
const SendNotice = ({ navigation }) => {
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [tenantType, setTenantType] = useState("active");
  const [pgId, setPgId] = useState("");
  const [pgs, setPgs] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadPGs();
  }, []);

  const loadPGs = async () => {
    try {
      const stored = await AsyncStorage.getItem("pgs");
      if (stored) {
        const parsed = JSON.parse(stored);
        setPgs(parsed || []);
        if (parsed.length > 0) {
          setPgId(parsed[0]._id || parsed[0].id || "");
        }
      }
    } catch (e) {
      console.log("Error loading PGs:", e);
    }
  };

  const handleSend = async () => {
    if (!title.trim() || !message.trim()) {
      Alert.alert("Error", "Please enter both title and message.");
      return;
    }

    try {
      setLoading(true);
      
      const payload = {
        subject: title.trim(),
        message: message.trim(),
        tenantType: tenantType,
      };

      if (pgId) {
        payload.pgId = pgId;
      }

      const res = await API.post("/email/bulk", payload);

      Alert.alert(
        "Success ✅",
        `Notice sent to ${res.data?.results?.total || 0} tenants`,
        [{ text: "OK", onPress: () => navigation.goBack() }]
      );
    } catch (err) {
      console.log("Send notice error:", err.response?.data || err.message);
     
    } finally {
      setLoading(false);
    }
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
              Send important updates to your tenants via email.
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

              <Text style={[styles.label, { marginTop: 16 }]}>Send To</Text>
              <View style={styles.pickerContainer}>
                <Picker
                  selectedValue={tenantType}
                  onValueChange={(value) => setTenantType(value)}
                  style={styles.picker}
                >
                  <Picker.Item label="Active Tenants" value="active" />
                  <Picker.Item label="Tenants on Notice" value="notice" />
                  <Picker.Item label="Moved Out Tenants" value="moved_out" />
                </Picker>
              </View>

              {pgs.length > 1 && (
                <>
                  <Text style={[styles.label, { marginTop: 16 }]}>Select PG (Optional)</Text>
                  <View style={styles.pickerContainer}>
                    <Picker
                      selectedValue={pgId}
                      onValueChange={(value) => setPgId(value)}
                      style={styles.picker}
                    >
                      <Picker.Item label="All PGs" value="" />
                      {pgs.map((pg) => (
                        <Picker.Item
                          key={pg._id || pg.id}
                          label={pg.name || "PG"}
                          value={pg._id || pg.id}
                        />
                      ))}
                    </Picker>
                  </View>
                </>
              )}

              <View style={styles.infoBox}>
                <Ionicons name="information-circle-outline" size={18} color="#6b7280" />
                <Text style={styles.infoText}>
                  This notice will be sent via email to {tenantType === "active" ? "active" : tenantType === "notice" ? "tenants on notice" : "moved out"} tenants.
                </Text>
              </View>
            </View>
          </ScrollView>

          {/* Bottom fixed Send button */}
          <View style={styles.footer}>
            <TouchableOpacity 
              style={styles.footerButton} 
              onPress={handleSend}
              disabled={loading}
            >
              <LinearGradient
                colors={THEME_COLORS}
                style={styles.footerGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={styles.footerButtonText}>Send Notice</Text>
                )}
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
  pickerContainer: {
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 10,
    backgroundColor: "#f9fafb",
    overflow: "hidden",
  },
  picker: {
    height: 50,
    color: "#111827",
  },
  infoBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginTop: 16,
    padding: 12,
    backgroundColor: "#f3f4f6",
    borderRadius: 8,
    gap: 8,
  },
  infoText: {
    flex: 1,
    fontSize: 12,
    color: "#6b7280",
    lineHeight: 18,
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