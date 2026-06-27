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
  ActivityIndicator,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Picker } from "@react-native-picker/picker";
import { Ionicons } from "@expo/vector-icons";
import AppLayout from "../../layout/AppLayout";
import API from "../../services/api";
import { showAlert } from "../../services/alertService";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { isValidHostelId } from "../../helper/hostelHelper";

const THEME_COLORS = ["#0c2461", "#0e7490", "#0891b2"];
const SendNotice = ({ navigation }) => {
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [tenantType, setTenantType] = useState("active");
  const [hostelId, setHostelId] = useState("");
  const [hostels, setHostels] = useState([]);
  const [loading, setLoading] = useState(false);
  const [sendEmail, setSendEmail] = useState(true);
  const [sendWhatsApp, setSendWhatsApp] = useState(false);
  const [walletBalance, setWalletBalance] = useState(0);
  const [estimatedCount, setEstimatedCount] = useState(0);

  useEffect(() => {
    loadHostels();
  }, []);

  useEffect(() => {
    if (isValidHostelId(hostelId)) {
      loadWalletBalance();
    } else {
      setWalletBalance(0);
    }
  }, [hostelId]);

  useEffect(() => {
    estimateTenantCount();
  }, [tenantType, hostelId]);

  const loadHostels = async () => {
    try {
      const stored = await AsyncStorage.getItem("hostels");
      if (stored) {
        const parsed = JSON.parse(stored);
        setHostels(parsed || []);
        if (parsed.length > 0) {
          const firstId = parsed[0]._id || parsed[0].id || "";
          setHostelId(isValidHostelId(firstId) ? firstId : "");
        }
      }
    } catch (e) {
      console.log("Error loading Hostels:", e);
    }
  };

  const loadWalletBalance = async () => {
    try {
      if (!isValidHostelId(hostelId)) {
        setWalletBalance(0);
        return;
      }
      const res = await API.get(`/wallet/${hostelId}`);
      const wallet = res?.data?.data;
      if (wallet) {
        setWalletBalance(wallet.balance || 0);
      }
    } catch (err) {
      console.log("Load wallet error:", err?.message);
      setWalletBalance(0);
    }
  };

  const estimateTenantCount = async () => {
    try {
      const params = { status: tenantType, limit: 1000 };
      if (isValidHostelId(hostelId)) params.hostelId = hostelId;
      const res = await API.get("/tenants", { params });
      const list = res?.data?.data || [];
      setEstimatedCount(Array.isArray(list) ? list.length : 0);
    } catch (err) {
      console.log("Estimate tenant count error:", err?.message);
      setEstimatedCount(0);
    }
  };

  const handleSend = async () => {
    if (!title.trim() || !message.trim()) {
      showAlert("Error", "Please enter both title and message.");
      return;
    }

    if (!sendEmail && !sendWhatsApp) {
      showAlert("Error", "Please select at least one sending method (Email or WhatsApp).");
      return;
    }

    try {
      setLoading(true);
      
      const payload = {
        subject: title.trim(),
        message: message.trim(),
        tenantType: tenantType,
        sendEmail,
        sendWhatsApp,
      };

      if (isValidHostelId(hostelId)) {
        payload.hostelId = hostelId;
      }

      const res = await API.post("/email/bulk", payload);

      const results = res.data?.results || {};
      const emailPart = sendEmail
        ? `Email: ${results.email?.success || 0}/${results.email?.total || 0}`
        : "";
      const whatsappPart = sendWhatsApp
        ? `WhatsApp: ${results.whatsapp?.success || 0}/${results.whatsapp?.total || 0} (used ${results.whatsapp?.creditsUsed || 0} credit${results.whatsapp?.creditsUsed === 1 ? "" : "s"})`
        : "";
      const summary = [emailPart, whatsappPart].filter(Boolean).join("\n");

      showAlert(
        "Notice Sent ✅",
        summary || `Notice sent to ${results.total || 0} tenants`
      );

      // Refresh wallet balance after WhatsApp sends
      if (sendWhatsApp) {
        loadWalletBalance();
      }
    } catch (err) {
      console.log("Send notice error:", err.response?.data || err.message);
      const errorMsg = err.response?.data?.message || err.message || "Failed to send notice";
      showAlert("Error", errorMsg);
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
              Send important updates to your tenants via email and/or WhatsApp.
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

              {hostels.length > 1 && (
                <>
                  <Text style={[styles.label, { marginTop: 16 }]}>Select Hostel (Optional)</Text>
                  <View style={styles.pickerContainer}>
                    <Picker
                      selectedValue={hostelId}
                      onValueChange={(value) => setHostelId(value)}
                      style={styles.picker}
                    >
                      <Picker.Item label="All Hostels" value="" />
                      {hostels.map((hostel) => (
                        <Picker.Item
                          key={hostel._id || hostel.id}
                          label={hostel.name || "Hostel"}
                          value={hostel._id || hostel.id}
                        />
                      ))}
                    </Picker>
                  </View>
                </>
              )}

              <Text style={[styles.label, { marginTop: 16 }]}>Send Via</Text>
              <TouchableOpacity
                style={styles.checkRow}
                onPress={() => setSendEmail((v) => !v)}
                activeOpacity={0.7}
              >
                <Ionicons
                  name={sendEmail ? "checkbox-outline" : "square-outline"}
                  size={22}
                  color={sendEmail ? "#0c2461" : "#9ca3af"}
                />
                <Text style={styles.checkLabel}>Email</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.checkRow}
                onPress={() => setSendWhatsApp((v) => !v)}
                activeOpacity={0.7}
              >
                <Ionicons
                  name={sendWhatsApp ? "checkbox-outline" : "square-outline"}
                  size={22}
                  color={sendWhatsApp ? "#0c2461" : "#9ca3af"}
                />
                <View style={styles.checkLabelContainer}>
                  <Text style={styles.checkLabel}>WhatsApp</Text>
                  <Text style={styles.checkSublabel}>1 credit per tenant</Text>
                </View>
              </TouchableOpacity>

              {sendWhatsApp && (
                <View style={styles.creditBox}>
                  <Ionicons name="wallet-outline" size={18} color="#0c2461" />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.creditText}>
                      Estimated usage: <Text style={styles.creditHighlight}>{estimatedCount} credit{estimatedCount === 1 ? "" : "s"}</Text>
                    </Text>
                    <Text style={styles.creditBalance}>
                      Wallet balance: <Text style={walletBalance >= estimatedCount ? styles.creditEnough : styles.creditLow}>{walletBalance} credit{walletBalance === 1 ? "" : "s"}</Text>
                    </Text>
                    {walletBalance < estimatedCount && estimatedCount > 0 && (
                      <Text style={styles.creditWarning}>
                        Not enough credits. Please add credits from Credit History.
                      </Text>
                    )}
                  </View>
                </View>
              )}

              <View style={styles.infoBox}>
                <Ionicons name="information-circle-outline" size={18} color="#6b7280" />
                <Text style={styles.infoText}>
                  This notice will be sent to {tenantType === "active" ? "active" : tenantType === "notice" ? "tenants on notice" : "moved out"} tenants
                  {sendEmail && sendWhatsApp ? " via Email and WhatsApp" : sendEmail ? " via Email" : sendWhatsApp ? " via WhatsApp" : ""}.
                </Text>
              </View>
            </View>
          </ScrollView>

          {/* Bottom fixed Send button */}
          <View style={styles.footer}>
            <TouchableOpacity
              style={[
                styles.footerButton,
                sendWhatsApp && walletBalance < estimatedCount && estimatedCount > 0 && styles.disabledButton,
              ]}
              onPress={handleSend}
              disabled={loading || (sendWhatsApp && walletBalance < estimatedCount && estimatedCount > 0)}
            >
              <LinearGradient
                colors={THEME_COLORS}
                style={[
                  styles.footerGradient,
                  sendWhatsApp && walletBalance < estimatedCount && estimatedCount > 0 && { opacity: 0.6 },
                ]}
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
    color: "#0c2461",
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
  checkRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#f3f4f6",
  },
  checkLabelContainer: {
    flexDirection: "column",
  },
  checkLabel: {
    fontSize: 14,
    color: "#374151",
    fontWeight: "500",
  },
  checkSublabel: {
    fontSize: 11,
    color: "#9ca3af",
    marginTop: 2,
  },
  creditBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginTop: 14,
    padding: 12,
    backgroundColor: "#E0E7FF",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#c7d2fe",
  },
  creditText: {
    fontSize: 13,
    color: "#1e1b4b",
  },
  creditHighlight: {
    fontWeight: "700",
    color: "#0c2461",
  },
  creditBalance: {
    fontSize: 13,
    color: "#4338ca",
    marginTop: 2,
  },
  creditEnough: {
    fontWeight: "700",
    color: "#16a34a",
  },
  creditLow: {
    fontWeight: "700",
    color: "#dc2626",
  },
  creditWarning: {
    fontSize: 11,
    color: "#dc2626",
    marginTop: 6,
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
  disabledButton: {
    opacity: 0.6,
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