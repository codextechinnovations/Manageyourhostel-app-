import React, { useState, useEffect } from "react";
import {
  View,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Dimensions,
  Text,
  Modal,
  Linking,
  Pressable,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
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
import { setTokens, getAccessToken } from "../services/tokenService";
import Toast from "react-native-toast-message";
import { PRIMARY_GRADIENT } from "../helper/color";
import { fonts } from "../helper/theme";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getSubscriptionStatus } from "../services/subscriptionApi";
import {
  isBiometricAvailable,
  isBiometricEnabled,
  setBiometricEnabled,
  authenticateWithBiometric,
} from "../services/biometricAuth";
import { registerForPushNotificationsAsync } from "../utils/notifications";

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
  secureTextEntry,
  autoCapitalize,
  rightIcon,
  onRightPress,
}) {
  const focusAnim = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    borderColor: withSpring(focusAnim.value ? "#667eea" : "#e5e7eb", {
      damping: 15,
    }),
  }));

  return (
    <Animated.View style={[styles.inputWrapper, animatedStyle]}>
      <Ionicons
        name={icon}
        size={18}
        color="#94a3b8"
        style={styles.inputIcon}
      />
      <TextInput
        placeholder={placeholder}
        placeholderTextColor="#94a3b8"
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        secureTextEntry={secureTextEntry}
        autoCapitalize={autoCapitalize}
        onFocus={() => {
          focusAnim.value = 1;
        }}
        onBlur={() => {
          focusAnim.value = 0;
        }}
      />
      {rightIcon && (
        <TouchableOpacity onPress={onRightPress} style={styles.inputRightBtn}>
          <Ionicons name={rightIcon} size={18} color="#94a3b8" />
        </TouchableOpacity>
      )}
    </Animated.View>
  );
}

export default function LoginScreen({ navigation }) {
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [forgotVisible, setForgotVisible] = useState(false);

  const openForgotPassword = () => setForgotVisible(true);
  const closeForgotPassword = () => setForgotVisible(false);

  const handleWhatsapp = async () => {
    const message = encodeURIComponent(
      "Hi, I forgot my ManageYourHostel password. Please help me reset it.",
    );
    const url = `https://wa.me/919741821179?text=${message}`;
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        Toast.show({
          type: "error",
          text1: "WhatsApp not available",
          text2: "Please install WhatsApp to contact support.",
        });
      }
    } catch (err) {
      Toast.show({
        type: "error",
        text1: "Unable to open WhatsApp",
      });
    }
  };

  useEffect(() => {
    const checkLogin = async () => {
      const token = await getAccessToken();
      if (token) {
        try {
          const subscription = await getSubscriptionStatus();
          if (subscription?.isExpired) {
            navigation.replace("PlanExpired", { subscription });
          } else {
            navigation.replace("Dashboard");
          }
        } catch (error) {
          if (error.response?.data?.code === "SUBSCRIPTION_REQUIRED") {
            navigation.replace("PlanExpired", {
              subscription: error.response.data.subscription,
            });
          }
        }
      }
    };
    checkLogin();
  }, []);

  const handleLogin = async () => {
    try {
      const res = await API.post("/hostel-owner/login", {
        phone,
        password,
      });

      const responseData = res?.data || {};
      const { accessToken, refreshToken, owner, hostels } = responseData;

      await setTokens(accessToken, refreshToken);

      await AsyncStorage.setItem("owner", JSON.stringify(owner));

      const minimalHostels = hostels.map((hostel) => ({
        _id: hostel._id,
        name: hostel.name,
        address: hostel.address,
        city: hostel.city,
        area: hostel.area,
        type: hostel.type,
        qrCode: hostel.qrCode,
        logo: hostel.logo,
        checkin_url: hostel.checkin_url,
        isVerified: hostel.isVerified,
        totalRooms: hostel.totalRooms,
        longTermRent: hostel.longTermRent,
        shortTermRent: hostel.shortTermRent,
      }));
      await AsyncStorage.setItem("hostels", JSON.stringify(minimalHostels));

      if (hostels?.length > 0) {
        await AsyncStorage.setItem("hostel_id", hostels[0]._id);
      }

      try {
        const subscription = await getSubscriptionStatus();
        if (subscription?.isExpired) {
          navigation.replace("PlanExpired", { subscription });
          return;
        }
      } catch (subError) {
        if (subError?.subscriptionHandled) {
          navigation.replace("PlanExpired", {
            subscription: subError.subscription,
          });
          return;
        }
        if (subError?.response?.data?.code === "SUBSCRIPTION_REQUIRED") {
          navigation.replace("PlanExpired", {
            subscription: subError.response.data.subscription,
          });
          return;
        }
        throw subError;
      }

      Toast.show({
        type: "success",
        text1: "Login Successful",
        text2: `Welcome ${owner.name}`,
      });

      // Register push token now that owner data is available
      try {
        await registerForPushNotificationsAsync();
      } catch (e) {
        console.log("Push token registration after login failed:", e);
      }

      // Prompt to enable biometric unlock if available and not set yet
      try {
        const supported = await isBiometricAvailable();
        const alreadyEnabled = await isBiometricEnabled();
        if (supported && !alreadyEnabled) {
          Alert.alert(
            "Enable Fingerprint Unlock?",
            "Use your fingerprint to unlock the app next time.",
            [
              {
                text: "Not Now",
                style: "cancel",
                onPress: () => navigation.replace("Dashboard"),
              },
              {
                text: "Enable",
                onPress: async () => {
                  const auth = await authenticateWithBiometric(
                    "Confirm your fingerprint",
                  );
                  if (auth.success) {
                    await setBiometricEnabled(true);
                    Toast.show({
                      type: "success",
                      text1: "Fingerprint unlock enabled",
                    });
                  }
                  navigation.replace("Dashboard");
                },
              },
            ],
            { cancelable: false },
          );
          return;
        }
      } catch (bioErr) {
        console.log("Biometric prompt error:", bioErr);
      }

      navigation.replace("Dashboard");
    } catch (error) {
      if (error?.subscriptionHandled) {
        navigation.replace("PlanExpired", { subscription: error.subscription });
        return;
      }
      if (error?.response?.data?.code === "SUBSCRIPTION_REQUIRED") {
        navigation.replace("PlanExpired", {
          subscription: error.response.data.subscription,
        });
        return;
      }
      const message = error.response?.data?.message || "Login failed";
      Toast.show({
        type: "error",
        text1: "Login Failed",
        text2: message,
      });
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
                paddingBottom: 60,
              }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <Animated.View
                entering={FadeInDown.duration(600).springify()}
                style={styles.card}
              >
                <View style={styles.logoWrapper}>
                  <Ionicons name="business-outline" size={28} color="#fff" />
                </View>
                <Text style={styles.title}>Welcome Back</Text>
                <Text style={styles.subtitle}>
                  Sign in to manage your property
                </Text>

                <InputField
                  icon="call-outline"
                  placeholder="Phone Number"
                  keyboardType="phone-pad"
                  value={phone}
                  onChangeText={setPhone}
                />

                <InputField
                  icon="lock-closed-outline"
                  placeholder="Password"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  rightIcon={showPassword ? "eye-off-outline" : "eye-outline"}
                  onRightPress={() => setShowPassword(!showPassword)}
                />

                <TouchableOpacity
                  style={styles.forgotRow}
                  onPress={openForgotPassword}
                >
                  <Text style={styles.forgotText}>Forgot Password?</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={handleLogin}
                  style={styles.btnOuter}
                >
                  <LinearGradient
                    colors={PRIMARY_GRADIENT}
                    style={styles.button}
                  >
                    <Text style={styles.buttonText}>Sign In</Text>
                  </LinearGradient>
                </TouchableOpacity>

                <View style={styles.footer}>
                  <Text style={styles.footerText}>Don't have an account? </Text>
                  <TouchableOpacity
                    onPress={() => navigation.navigate("Signup")}
                  >
                    <Text style={styles.footerLink}>Sign Up</Text>
                  </TouchableOpacity>
                </View>
              </Animated.View>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </LinearGradient>

      <Modal
        transparent
        visible={forgotVisible}
        animationType="fade"
        onRequestClose={closeForgotPassword}
      >
        <Pressable style={styles.forgotOverlay} onPress={closeForgotPassword}>
          <Pressable style={styles.forgotCard} onPress={() => {}}>
            <View style={styles.forgotIconWrap}>
              <Ionicons name="lock-closed" size={28} color="#fff" />
            </View>
            <Text style={styles.forgotTitle}>Forgot Password?</Text>
            <Text style={styles.forgotSubtitle}>
              Our team will help you reset your password. Tap below to chat with
              admin on WhatsApp.
            </Text>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleWhatsapp}
              style={styles.whatsappBtn}
            >
              <Ionicons name="logo-whatsapp" size={20} color="#fff" />
              <Text style={styles.whatsappBtnText}>
                Contact Admin on WhatsApp
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={closeForgotPassword}
              style={styles.forgotClose}
            >
              <Text style={styles.forgotCloseText}>Cancel</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>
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
    padding: 28,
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
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontFamily: fonts.extraBold,
    color: "#0c2461",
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
  inputRightBtn: {
    padding: 4,
  },
  forgotRow: {
    alignSelf: "flex-end",
    marginBottom: 18,
  },
  forgotText: {
    fontSize: 13,
    color: "#667eea",
    fontFamily: fonts.semiBold,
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
    marginTop: 22,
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
  forgotOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  forgotCard: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 24,
    alignItems: "center",
  },
  forgotIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#25D366",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  forgotTitle: {
    fontSize: 19,
    fontFamily: fonts.bold,
    color: "#0c2461",
    marginBottom: 8,
  },
  forgotSubtitle: {
    fontSize: 13,
    fontFamily: fonts.regular,
    color: "#6b7280",
    textAlign: "center",
    lineHeight: 19,
    marginBottom: 20,
  },
  whatsappBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#25D366",
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 14,
    width: "100%",
  },
  whatsappBtnText: {
    color: "#fff",
    fontFamily: fonts.bold,
    fontSize: 15,
  },
  forgotClose: {
    marginTop: 14,
    paddingVertical: 8,
  },
  forgotCloseText: {
    color: "#6b7280",
    fontFamily: fonts.semiBold,
    fontSize: 14,
  },
});
