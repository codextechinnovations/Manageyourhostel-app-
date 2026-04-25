import React from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import * as WebBrowser from "expo-web-browser";
import { useOAuth } from "@clerk/clerk-expo";
import { useWarmUpBrowser } from "../hooks/useWarmUpBrowser";
import { useClerk } from "@clerk/clerk-expo";
import axios from "axios";
import { Ionicons } from "@expo/vector-icons";
import * as AuthSession from 'expo-auth-session';
import { useUser } from "@clerk/clerk-expo";
WebBrowser.maybeCompleteAuthSession();

const PRIMARY_GRADIENT = ["#1a1a4e", "#2d2d7e", "#1e3a8a"];
const API_BASE_URL = "https://api.manageyourpg.com/api";

export default function LoginScreen({ navigation }) {
  const { user } = useUser();
  const { startOAuthFlow } = useOAuth({ strategy: "oauth_google" });
  const [loading, setLoading] = React.useState(false);
  const [modalVisible, setModalVisible] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [userData, setUserData] = React.useState(null);

  const { signOut } = useClerk();

  const [form, setForm] = React.useState({
    name: "",
    email: "",
    phone: "",
    password: "",
  });

  const [pgForm, setPgForm] = React.useState({
    ownerName: "",
    pgName: "",
    phone: "",
    email: "",
    address: "",
  });

  useWarmUpBrowser();

  const handleChange = (key, value) => {
    setForm({ ...form, [key]: value });
  };

  const handlePgFormChange = (key, value) => {
    setPgForm({ ...pgForm, [key]: value });
  };

  const handleLogout = async () => {
    await signOut();
    navigation.replace("Login");
  };

  const showAccessModal = (userData) => {
    setUserData(userData);
    setPgForm({
      ownerName: userData?.name || "",
      pgName: "",
      phone: userData?.phone || "",
      email: userData?.email || "",
      address: "",
    });
    setModalVisible(true);
  };

  const handleSignup = async () => {
    if (!form.email || !form.password) {
      return Alert.alert("Error", "Email & Password required");
    }

    if (!form.name) {
      return Alert.alert("Error", "Name is required");
    }

    try {
      setLoading(true);

      // Uncomment and modify this when you have a backend signup endpoint
      /*
      const response = await axios.post(`${API_BASE_URL}/auth/signup`, {
        name: form.name,
        email: form.email,
        phone: form.phone,
        password: form.password,
      });

      if (response.data.success) {
        showAccessModal(form);
      } else {
        Alert.alert("Error", response.data.message || "Signup failed");
      }
      */

      // For now, simulating successful signup
      console.log("Form Data:", form);
      showAccessModal(form);
    } catch (error) {
      console.error("Signup error:", error);
      Alert.alert(
        "Signup Failed",
        error.response?.data?.message || "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      setLoading(true);
      const { createdSessionId, setActive, signIn } = await startOAuthFlow({
        redirectUrl: AuthSession.makeRedirectUri({
          scheme: "myapp",
          useProxy: false
        }),
      });

      if (createdSessionId) {
        await setActive({ session: createdSessionId });

        // Get user data from Clerk
        const userData = {
          name: user?.fullName || "",
          email: user?.primaryEmailAddress?.emailAddress || "",
          phone: user?.primaryPhoneNumber?.phoneNumber || "",
        };
        showAccessModal(userData);
      }
    } catch (error) {
      console.error("Google Sign-in error:", error);
      Alert.alert("Google Sign-in failed", error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleApplyForApproval = async () => {
    // Validation
    if (!pgForm.ownerName.trim()) {
      return Alert.alert("Error", "Owner name is required");
    }
    if (!pgForm.pgName.trim()) {
      return Alert.alert("Error", "PG name is required");
    }
    if (!pgForm.phone.trim()) {
      return Alert.alert("Error", "Phone number is required");
    }
    if (!pgForm.email.trim()) {
      return Alert.alert("Error", "Email is required");
    }
    if (!pgForm.address.trim()) {
      return Alert.alert("Error", "Address is required");
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(pgForm.email)) {
      return Alert.alert("Error", "Please enter a valid email address");
    }

    // Phone validation
    const phoneRegex = /^[0-9]{10}$/;
    if (!phoneRegex.test(pgForm.phone.replace(/\s/g, ""))) {
      return Alert.alert("Error", "Please enter a valid 10-digit phone number");
    }

    try {
      setSubmitting(true);

      const response = await axios.post(`${API_BASE_URL}/pg-en/apply`, {
        ownerName: pgForm.ownerName.trim(),
        pgName: pgForm.pgName.trim(),
        phone: pgForm.phone.trim(),
        email: pgForm.email.trim(),
        address: pgForm.address.trim(),
      });

      if (response.data.success) {
        setModalVisible(false);
        Alert.alert(
          "Application Submitted! 🎉",
          "Your PG access application has been submitted successfully. We will review it and get back to you within 24-48 hours.",
          [
            {
              text: "OK",
              onPress: () => navigation.replace("Signup"),
            },
          ]
        );
      } else {
        Alert.alert("Error", response.data.message || "Application failed");
      }
    } catch (error) {
      console.error("Application error:", error);

      if (error.response) {
        // Server responded with error status
        Alert.alert(
          "Application Failed",
          error.response.data.message || "Server error occurred"
        );
      } else if (error.request) {
        // Request was made but no response received
        Alert.alert(
          "Network Error",
          "Unable to connect to server. Please check your internet connection."
        );
      } else {
        // Something happened in setting up the request
        Alert.alert("Error", "Something went wrong. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleCloseModal = () => {
    Alert.alert(
      "Skip Application?",
      "You need to apply for PG access to use the app. Are you sure you want to logout?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Logout",
          style: "destructive",
          onPress: async () => {
            setModalVisible(false);
            await handleLogout();
          },
        },
      ]
    );
  };

  return (
    <LinearGradient colors={PRIMARY_GRADIENT} style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Welcome 👋</Text>
        <Text style={styles.subtitle}>Create your account</Text>

        {/* Inputs */}
        <TextInput
          placeholder="Full Name"
          style={styles.input}
          placeholderTextColor="#9ca3af"
          onChangeText={(v) => handleChange("name", v)}
          value={form.name}
        />

        <TextInput
          placeholder="Email"
          style={styles.input}
          keyboardType="email-address"
          placeholderTextColor="#9ca3af"
          onChangeText={(v) => handleChange("email", v)}
          value={form.email}
          autoCapitalize="none"
        />

        <TextInput
          placeholder="Phone Number"
          style={styles.input}
          keyboardType="phone-pad"
          placeholderTextColor="#9ca3af"
          onChangeText={(v) => handleChange("phone", v)}
          value={form.phone}
          maxLength={10}
        />

        <TextInput
          placeholder="Password"
          style={styles.input}
          secureTextEntry
          placeholderTextColor="#9ca3af"
          onChangeText={(v) => handleChange("password", v)}
          value={form.password}
        />

        {/* Signup Button */}
        <TouchableOpacity
          style={[styles.primaryBtn, loading && styles.disabledBtn]}
          onPress={handleSignup}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.primaryText}>Sign Up</Text>
          )}
        </TouchableOpacity>

        {/* Divider */}
        <Text style={styles.or}>OR</Text>

        {/* Google Button */}
        {loading ? (
          <ActivityIndicator size="large" color="#1a1a4e" />
        ) : (
          <TouchableOpacity
            style={styles.googleBtn}
            onPress={handleGoogleSignIn}
          >
            <Text style={styles.googleText}>Continue with Google</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* PG Access Application Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={handleCloseModal}
      >
        <View style={styles.modalOverlay}>
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            style={styles.modalContainer}
          >
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.modalScrollContent}
            >
              {/* Modal Header */}
              <View style={styles.modalHeader}>
                <TouchableOpacity
                  onPress={handleCloseModal}
                  style={styles.closeBtn}
                >
                  <Ionicons name="close" size={24} color="#6b7280" />
                </TouchableOpacity>
              </View>

              {/* Modal Content */}
              <View style={styles.modalBody}>
                {/* Icon */}
                <View style={styles.modalIconContainer}>
                  <Ionicons name="business" size={48} color="#1e3a8a" />
                </View>

                <Text style={styles.modalTitle}>Apply for PG Access</Text>
                <Text style={styles.modalSubtitle}>
                  Fill in your PG details to apply for admin access. Our team
                  will review your application within 24-48 hours.
                </Text>

                {/* Owner Name */}
                <Text style={styles.label}>Owner Name *</Text>
                <TextInput
                  style={styles.modalInput}
                  placeholder="Enter owner's full name"
                  placeholderTextColor="#9ca3af"
                  value={pgForm.ownerName}
                  onChangeText={(v) => handlePgFormChange("ownerName", v)}
                />

                {/* PG Name */}
                <Text style={styles.label}>PG Name *</Text>
                <TextInput
                  style={styles.modalInput}
                  placeholder="Enter your PG name"
                  placeholderTextColor="#9ca3af"
                  value={pgForm.pgName}
                  onChangeText={(v) => handlePgFormChange("pgName", v)}
                />

                {/* Phone Number */}
                <Text style={styles.label}>Phone Number *</Text>
                <TextInput
                  style={styles.modalInput}
                  placeholder="Enter 10-digit phone number"
                  placeholderTextColor="#9ca3af"
                  keyboardType="phone-pad"
                  maxLength={10}
                  value={pgForm.phone}
                  onChangeText={(v) => handlePgFormChange("phone", v)}
                />

                {/* Email */}
                <Text style={styles.label}>Email *</Text>
                <TextInput
                  style={styles.modalInput}
                  placeholder="Enter email address"
                  placeholderTextColor="#9ca3af"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={pgForm.email}
                  onChangeText={(v) => handlePgFormChange("email", v)}
                />

                {/* Address */}
                <Text style={styles.label}>Address *</Text>
                <TextInput
                  style={[styles.modalInput, styles.addressInput]}
                  placeholder="Enter complete PG address"
                  placeholderTextColor="#9ca3af"
                  multiline={true}
                  numberOfLines={3}
                  value={pgForm.address}
                  onChangeText={(v) => handlePgFormChange("address", v)}
                />

                {/* Info Box */}
                <View style={styles.infoBox}>
                  <Ionicons name="information-circle" size={18} color="#1e3a8a" />
                  <Text style={styles.infoText}>
                    Your application will be reviewed by our team. You'll receive
                    a confirmation email once approved.
                  </Text>
                </View>

                {/* Submit Button */}
                <TouchableOpacity
                  style={[styles.submitBtn, submitting && styles.disabledBtn]}
                  onPress={handleApplyForApproval}
                  disabled={submitting}
                >
                  {submitting ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <>
                      <Ionicons name="send" size={18} color="#fff" />
                      <Text style={styles.submitBtnText}>
                        Apply for Approval
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
  },

  card: {
    backgroundColor: "#fff",
    margin: 20,
    borderRadius: 20,
    padding: 24,
    elevation: 6,
  },

  title: {
    fontSize: 26,
    fontWeight: "800",
    color: "#1a1a4e",
  },

  subtitle: {
    fontSize: 14,
    color: "#6b7280",
    marginBottom: 20,
  },

  input: {
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    fontSize: 14,
    color: "#111",
    backgroundColor: "#f9fafb",
  },

  primaryBtn: {
    backgroundColor: "#1e3a8a",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 10,
  },

  primaryText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 16,
  },

  disabledBtn: {
    opacity: 0.6,
  },

  or: {
    textAlign: "center",
    marginVertical: 14,
    color: "#9ca3af",
    fontSize: 12,
  },

  googleBtn: {
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 12,
    padding: 14,
    alignItems: "center",
  },

  googleText: {
    fontWeight: "600",
    color: "#111827",
  },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end",
  },

  modalContainer: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "92%",
    elevation: 10,
  },

  modalScrollContent: {
    paddingBottom: 30,
  },

  modalHeader: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    paddingRight: 16,
    paddingTop: 16,
  },

  closeBtn: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: "#f3f4f6",
  },

  modalBody: {
    paddingHorizontal: 24,
  },

  modalIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#eff6ff",
    justifyContent: "center",
    alignItems: "center",
    alignSelf: "center",
    marginTop: 10,
    marginBottom: 16,
  },

  modalTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: "#1a1a4e",
    textAlign: "center",
    marginBottom: 8,
  },

  modalSubtitle: {
    fontSize: 14,
    color: "#6b7280",
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 24,
  },

  label: {
    fontSize: 13,
    fontWeight: "600",
    color: "#374151",
    marginBottom: 6,
    marginTop: 8,
  },

  modalInput: {
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 12,
    padding: 14,
    fontSize: 14,
    color: "#111",
    backgroundColor: "#f9fafb",
    marginBottom: 4,
  },

  addressInput: {
    height: 80,
    textAlignVertical: "top",
  },

  infoBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: "#eff6ff",
    borderRadius: 12,
    padding: 14,
    marginTop: 16,
    marginBottom: 20,
    gap: 10,
  },

  infoText: {
    fontSize: 12,
    color: "#1e40af",
    lineHeight: 18,
    flex: 1,
  },

  submitBtn: {
    backgroundColor: "#1e3a8a",
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    gap: 10,
  },

  submitBtnText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 16,
  },
});