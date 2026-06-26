import { showAlert } from "../services/alertService";
import React from "react";
import { View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Modal,
  Platform,
  Dimensions } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  FadeInDown,
} from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { WebView } from "react-native-webview";
import axios from "axios";
import { fonts } from "../helper/theme";

const { width } = Dimensions.get("window");
const PRIMARY_GRADIENT = ["#1a1a4e", "#2d2d7e", "#1e3a8a"];
const API_BASE_URL = "https://api.manageyourpg.com/api";

function WaveBottom() {
  return (
    <Svg
      width={width}
      height={120}
      viewBox={`0 0 ${width} 120`}
      style={{ position: "absolute", bottom: 0 }}
    >
      <Path
        d={`M0,60 Q${width * 0.25},-20 ${width * 0.5},40 Q${width * 0.75},100 ${width},20 L${width},120 L0,120 Z`}
        fill="rgba(255,255,255,0.08)"
      />
      <Path
        d={`M0,80 Q${width * 0.3},30 ${width * 0.6},70 Q${width * 0.85},100 ${width},50 L${width},120 L0,120 Z`}
        fill="rgba(255,255,255,0.05)"
      />
    </Svg>
  );
}

function InputField({ icon, placeholder, value, onChangeText, keyboardType, maxLength, secureTextEntry, autoCapitalize }) {
  const focusAnim = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    borderColor: withSpring(focusAnim.value ? "#667eea" : "#e5e7eb", { damping: 15 }),
  }));

  return (
    <Animated.View style={[styles.inputWrapper, animatedStyle]}>
      <Ionicons name={icon} size={18} color="#94a3b8" style={styles.inputIcon} />
      <TextInput
        placeholder={placeholder}
        placeholderTextColor="#94a3b8"
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        maxLength={maxLength}
        secureTextEntry={secureTextEntry}
        autoCapitalize={autoCapitalize}
        onFocus={() => { focusAnim.value = 1; }}
        onBlur={() => { focusAnim.value = 0; }}
      />
    </Animated.View>
  );
}

export default function SignupScreen({ navigation }) {
  const [loading, setLoading] = React.useState(false);
  const [webviewVisible, setWebviewVisible] = React.useState(false);
  const [form, setForm] = React.useState({
    name: "",
    email: "",
    phone: "",
  });

  const handleChange = (key, value) => setForm({ ...form, [key]: value });

  const handleSignup = async () => {
    if (!form.name) return showAlert("Error", "Name is required");
    if (!form.email) return showAlert("Error", "Email is required");
    if (!form.phone) return showAlert("Error", "Phone number is required");

    try {
      setLoading(true);
      await axios.post(`${API_BASE_URL}/pg-en/apply`, {
        ownerName: form.name,
        email: form.email,
        phone: form.phone,
        pgName: "N/A",
        address: "N/A",
      });
    } catch (error) {
      showAlert(
        "Notification Failed",
        error.response?.data?.message || "Could not send notification. Please try again."
      );
      return;
    } finally {
      setLoading(false);
      setWebviewVisible(true);
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <LinearGradient colors={PRIMARY_GRADIENT} style={styles.container}>
        <WaveBottom />

        <Animated.View
          entering={FadeInDown.duration(600).springify()}
          style={styles.card}
        >
          <View style={styles.logoWrapper}>
            <Ionicons name="business-outline" size={32} color="#fff" />
          </View>
          {/* <Text style={styles.title}>MY PG</Text> */}
          <Text style={styles.subtitle}>Create your owner account</Text>

          <InputField
            icon="person-outline"
            placeholder="Full Name"
            value={form.name}
            onChangeText={(v) => handleChange("name", v)}
            autoCapitalize="words"
          />

          <InputField
            icon="mail-outline"
            placeholder="Email Address"
            keyboardType="email-address"
            value={form.email}
            onChangeText={(v) => handleChange("email", v)}
            autoCapitalize="none"
          />

          <InputField
            icon="call-outline"
            placeholder="Phone Number"
            keyboardType="phone-pad"
            value={form.phone}
            onChangeText={(v) => handleChange("phone", v)}
            maxLength={10}
          />

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleSignup}
            disabled={loading}
            style={styles.btnOuter}
          >
            <LinearGradient
              colors={PRIMARY_GRADIENT}
              style={[styles.button, loading && { opacity: 0.6 }]}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.buttonText}>Sign Up</Text>
              )}
            </LinearGradient>
          </TouchableOpacity>

          <View style={styles.footer}>
            <Text style={styles.footerText}>Already have an account? </Text>
            <TouchableOpacity onPress={() => navigation.navigate("Login")}>
              <Text style={styles.footerLink}>Sign In</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </LinearGradient>

      <Modal
        visible={webviewVisible}
        animationType="slide"
        onRequestClose={() => setWebviewVisible(false)}
      >
        <View style={styles.modalContainer}>
          <LinearGradient colors={PRIMARY_GRADIENT} style={styles.modalHeader}>
            <View style={styles.modalHeaderContent}>
              <Ionicons name="business-outline" size={22} color="#fff" />
              <Text style={styles.modalTitle}>MY PG</Text>
            </View>
            <TouchableOpacity onPress={() => setWebviewVisible(false)} style={styles.modalCloseBtn}>
              <Ionicons name="close" size={22} color="#fff" />
            </TouchableOpacity>
          </LinearGradient>
          <WebView
            source={{ uri: "https://sales.manageyourpg.com/pgownersignup" }}
            style={{ flex: 1 }}
            startInLoadingState
            renderLoading={() => (
              <View style={styles.loadingOverlay}>
                <ActivityIndicator size="large" color="#1e3a8a" />
              </View>
            )}
          />
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  card: {
    backgroundColor: "rgba(255,255,255,0.95)",
    borderRadius: 24,
    padding: 28,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
    elevation: 12,
  },
   logoWrapper: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: "#1a1a4e",
    justifyContent: "center",
    alignItems: "center",
    alignSelf: "center",
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontFamily: fonts.extraBold,
    color: "#1a1a4e",
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    fontFamily: fonts.regular,
    color: "#6b7280",
    marginBottom: 24,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: "#e5e7eb",
    borderRadius: 14,
    backgroundColor: "#f8fafc",
    marginBottom: 14,
    paddingHorizontal: 14,
    width: "100%",
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    paddingVertical: 14,
    fontSize: 15,
    fontFamily: fonts.regular,
    color: "#111",
  },
  btnOuter: {
    alignSelf: "center",
    width: 280,
  },
  button: {
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: "center",
  },
  buttonText: {
    color: "#fff",
    fontFamily: fonts.bold,
    fontSize: 16,
  },
  footer: {
    flexDirection: "row",
    marginTop: 20,
  },
  footerText: {
    fontSize: 13,
    fontFamily: fonts.regular,
    color: "#6b7280",
  },
  footerLink: {
    fontSize: 13,
    color: "#1e3a8a",
    fontFamily: fonts.bold,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: "#fff",
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: Platform.OS === "ios" ? 50 : 12,
    paddingBottom: 12,
  },
  modalHeaderContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#fff",
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
  },
  loadingOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#fff",
  },
});
