import React from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Platform,
  Dimensions,
  ScrollView,
  KeyboardAvoidingView,
  SafeAreaView,
} from "react-native";
import { Picker } from "@react-native-picker/picker";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  FadeInDown,
} from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import API from "../api/axios";
import Toast from "react-native-toast-message";
import { fonts } from "../helper/theme";
import { PRIMARY_GRADIENT } from "../helper/color";

const { width } = Dimensions.get("window");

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

function InputField({
  icon,
  placeholder,
  value,
  onChangeText,
  keyboardType,
  maxLength,
  secureTextEntry,
  autoCapitalize,
  rightIcon,
  onRightPress,
  multiline,
  numberOfLines,
}) {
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
        style={[styles.input, multiline && styles.inputMultiline]}
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        maxLength={maxLength}
        secureTextEntry={secureTextEntry}
        autoCapitalize={autoCapitalize}
        multiline={multiline}
        numberOfLines={numberOfLines}
        onFocus={() => { focusAnim.value = 1; }}
        onBlur={() => { focusAnim.value = 0; }}
      />
      {rightIcon && (
        <TouchableOpacity onPress={onRightPress} style={styles.inputRightBtn}>
          <Ionicons name={rightIcon} size={18} color="#94a3b8" />
        </TouchableOpacity>
      )}
    </Animated.View>
  );
}

export default function SignupScreen({ navigation }) {
  const [loading, setLoading] = React.useState(false);
  const [showPassword, setShowPassword] = React.useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = React.useState(false);
  const [termsAccepted, setTermsAccepted] = React.useState(false);
  const [form, setForm] = React.useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    hostelName: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
    hostelType: "colive",
  });

  const handleChange = (key, value) => setForm({ ...form, [key]: value });

  const validate = () => {
    if (!form.name.trim()) return "Full name is required";
    if (!form.phone.trim()) return "Phone number is required";
    if (!/^\d{10}$/.test(form.phone.trim())) return "Enter a valid 10-digit phone number";
    if (!form.email.trim()) return "Email is required";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return "Enter a valid email address";
    if (!form.password) return "Password is required";
    if (form.password.length < 6) return "Password must be at least 6 characters";
    if (form.password !== form.confirmPassword) return "Passwords do not match";
    if (!form.hostelName.trim()) return "Hostel name is required";
    if (!form.address.trim()) return "Hostel address is required";
    if (!form.city.trim()) return "City is required";
    if (!form.state.trim()) return "State is required";
    if (!form.pincode.trim()) return "Pincode is required";
    if (!/^\d{6}$/.test(form.pincode.trim())) return "Enter a valid 6-digit pincode";
    if (!form.hostelType) return "Hostel type is required";
    if (!termsAccepted) return "You must accept the Terms and Conditions";
    return null;
  };

  const handleSignup = async () => {
    const error = validate();
    if (error) {
      Toast.show({ type: "error", text1: "Validation", text2: error });
      return;
    }

    try {
      setLoading(true);
      const payload = {
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        password: form.password,
        address: form.address.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        termsAccepted: true,
        termsAcceptedAt: new Date().toISOString(),
        hostels: [
          {
            name: form.hostelName.trim(),
            address: form.address.trim(),
            city: form.city.trim(),
            state: form.state.trim(),
            pincode: form.pincode.trim(),
            type: form.hostelType,
            totalRooms: 0,
          },
        ],
      };

      const res = await API.post("/hostel-owner/public-signup", payload);

      Toast.show({
        type: "success",
        text1: "Signup Successful",
        text2: res.data?.message || "Your registration is under review. Please log in once approved.",
      });

      navigation.replace("Login");
    } catch (error) {
      const message = error.response?.data?.message || "Signup failed. Please try again.";
      Toast.show({ type: "error", text1: "Signup Failed", text2: message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <LinearGradient colors={PRIMARY_GRADIENT} style={styles.container}>
        <WaveBottom />

        <SafeAreaView style={{ flex: 1 }}>
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === "ios" ? "padding" : "padding"}
            keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 0}
          >
            <ScrollView
              contentContainerStyle={{
                flexGrow: 1,
                justifyContent: "center",
                paddingVertical: 24,
                paddingBottom: 40,
              }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <Animated.View
                entering={FadeInDown.duration(600).springify()}
                style={styles.card}
              >
                <View style={styles.logoWrapper}>
                  <Ionicons name="business-outline" size={32} color="#fff" />
                </View>
                <Text style={styles.subtitle}>Create your owner account</Text>

                <InputField
                  icon="person-outline"
                  placeholder="Full Name"
                  value={form.name}
                  onChangeText={(v) => handleChange("name", v)}
                  autoCapitalize="words"
                />

                <InputField
                  icon="call-outline"
                  placeholder="Phone Number"
                  keyboardType="phone-pad"
                  value={form.phone}
                  onChangeText={(v) => handleChange("phone", v)}
                  maxLength={10}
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
                  icon="lock-closed-outline"
                  placeholder="Password"
                  value={form.password}
                  onChangeText={(v) => handleChange("password", v)}
                  secureTextEntry={!showPassword}
                  rightIcon={showPassword ? "eye-off-outline" : "eye-outline"}
                  onRightPress={() => setShowPassword(!showPassword)}
                />

                <InputField
                  icon="lock-closed-outline"
                  placeholder="Confirm Password"
                  value={form.confirmPassword}
                  onChangeText={(v) => handleChange("confirmPassword", v)}
                  secureTextEntry={!showConfirmPassword}
                  rightIcon={showConfirmPassword ? "eye-off-outline" : "eye-outline"}
                  onRightPress={() => setShowConfirmPassword(!showConfirmPassword)}
                />

                <InputField
                  icon="home-outline"
                  placeholder="Hostel Name"
                  value={form.hostelName}
                  onChangeText={(v) => handleChange("hostelName", v)}
                  autoCapitalize="words"
                />

                <InputField
                  icon="location-outline"
                  placeholder="Hostel Address"
                  value={form.address}
                  onChangeText={(v) => handleChange("address", v)}
                  autoCapitalize="sentences"
                  multiline
                  numberOfLines={2}
                />

                <InputField
                  icon="business-outline"
                  placeholder="City"
                  value={form.city}
                  onChangeText={(v) => handleChange("city", v)}
                  autoCapitalize="words"
                />

                <InputField
                  icon="map-outline"
                  placeholder="State"
                  value={form.state}
                  onChangeText={(v) => handleChange("state", v)}
                  autoCapitalize="words"
                />

                <InputField
                  icon="locate-outline"
                  placeholder="Pincode"
                  value={form.pincode}
                  onChangeText={(v) => handleChange("pincode", v)}
                  keyboardType="number-pad"
                  maxLength={6}
                />

                <View style={styles.pickerWrapper}>
                  <Ionicons
                    name="people-outline"
                    size={18}
                    color="#94a3b8"
                    style={styles.inputIcon}
                  />
                  <Picker
                    selectedValue={form.hostelType}
                    onValueChange={(v) => handleChange("hostelType", v)}
                    style={styles.picker}
                    dropdownIconColor="#94a3b8"
                  >
                    <Picker.Item label="Co-living (Male & Female)" value="colive" />
                    <Picker.Item label="Male Hostel" value="male" />
                    <Picker.Item label="Female Hostel" value="female" />
                  </Picker>
                </View>

                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => setTermsAccepted(!termsAccepted)}
                  style={styles.termsRow}
                >
                  <View style={[styles.checkbox, termsAccepted && styles.checkboxChecked]}>
                    {termsAccepted && <Ionicons name="checkmark" size={14} color="#fff" />}
                  </View>
                  <Text style={styles.termsText}>
                    I agree to the Terms and Conditions
                  </Text>
                </TouchableOpacity>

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
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  card: {
    backgroundColor: "rgba(255,255,255,0.95)",
    borderRadius: 24,
    padding: 24,
    marginHorizontal: 20,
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
    backgroundColor: "#0c2461",
    justifyContent: "center",
    alignItems: "center",
    alignSelf: "center",
    marginBottom: 16,
  },
  subtitle: {
    fontSize: 14,
    fontFamily: fonts.regular,
    color: "#6b7280",
    marginBottom: 20,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: "#e5e7eb",
    borderRadius: 14,
    backgroundColor: "#f8fafc",
    marginBottom: 12,
    paddingHorizontal: 14,
    width: "100%",
    minHeight: 52,
  },
  inputIcon: {
    marginRight: 10,
  },
  pickerWrapper: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: "#e5e7eb",
    borderRadius: 14,
    backgroundColor: "#f8fafc",
    marginBottom: 12,
    paddingHorizontal: 14,
    width: "100%",
    minHeight: 52,
  },
  picker: {
    flex: 1,
    color: "#111",
    height: 50,
  },
  input: {
    flex: 1,
    paddingVertical: 14,
    fontSize: 15,
    fontFamily: fonts.regular,
    color: "#111",
  },
  inputMultiline: {
    textAlignVertical: "top",
    minHeight: 60,
  },
  inputRightBtn: {
    padding: 4,
  },
  termsRow: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    marginBottom: 16,
    marginTop: 4,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: "#667eea",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  checkboxChecked: {
    backgroundColor: "#667eea",
  },
  termsText: {
    fontSize: 13,
    fontFamily: fonts.regular,
    color: "#4b5563",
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
    color: "#0c2461",
    fontFamily: fonts.bold,
  },
});
