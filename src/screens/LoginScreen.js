import React, { useState, useEffect } from "react";
import {
  View,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import I18nText from "../components/I18nText";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import API from "../api/axios"; // axios instance
import { setTokens, getAccessToken } from "../services/tokenService";
import Toast from "react-native-toast-message";
import { PRIMARY_GRADIENT } from "../helper/color";
import AsyncStorage from "@react-native-async-storage/async-storage";
export default function LoginScreen({ navigation }) {

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false)

  useEffect(() => {
    const checkLogin = async () => {
      const token = await getAccessToken();

      if (token) {
        navigation.replace("Dashboard");
      }
    };

    checkLogin();
  }, []);

  const handleLogin = async () => {
    try {
      const res = await API.post("/pg-owner/login", {
       phone : email,
        password,
      });

      // 🔥 IMPORTANT FIX
      const { accessToken, refreshToken, owner, pgs } = res;

      // ✅ store tokens properly
      await setTokens(accessToken, refreshToken);
console.log(res);
       

      

       // ✅ store user data
       await AsyncStorage.setItem("owner", JSON.stringify(owner));
       
       // Store only essential PG fields (skip large images array to avoid AsyncStorage limit)
       const minimalPgs = pgs.map(pg => ({
         _id: pg._id,
         name: pg.name,
         address: pg.address,
         city: pg.city,
         area: pg.area,
         type: pg.type,
         qrCode: pg.qrCode,
         checkin_url: pg.checkin_url,
         isVerified: pg.isVerified,
         totalRooms: pg.totalRooms,
         longTermRent: pg.longTermRent,
         shortTermRent: pg.shortTermRent
       }));
       await AsyncStorage.setItem("pgs", JSON.stringify(minimalPgs));

      // ✅ store default pg
      if (pgs?.length > 0) {
        await AsyncStorage.setItem("pg_id", pgs[0]._id);
      }

      Toast.show({
        type: "success",
        text1: "Login Successful",
        text2: `Welcome ${owner.name}`,
      });

      navigation.replace("Dashboard");

    } catch (error) {
      console.log("🚀 ~ handleLogin ~ error:", error)


      const message =
        error.response?.data?.message || "Login failed";

      Toast.show({
        type: "error",
        text1: "Login Failed",
        text2: message,
      });

      console.log("Login error:", message);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#F8F9FF" }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.container}>

            {/* Logo */}
            <View style={styles.logoWrapper}>
              <Ionicons name="business-outline" size={28} color="#fff" />
            </View>

            {/* Title */}
            <I18nText t="welcomeBack" style={styles.title} />
            <I18nText style={styles.subtitle}>
              Sign in to manage your property
            </I18nText>

            {/* Email */}
            <TextInput
              placeholder="Phone Number"
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholderTextColor="black"
              keyboardType='name-phone-pad'
            />

            {/* Password */}
            <View style={styles.passwordWrapper}>
              <TextInput
                placeholder="Password"
                secureTextEntry={showPassword ? false : true}
                style={styles.passwordInput}
                value={password}
                onChangeText={setPassword}
                placeholderTextColor="black"
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                <Ionicons name={showPassword ? "eye-off-outline" : "eye-outline"} size={18} color="#999" />
              </TouchableOpacity>
            </View>

            {/* Remember / Forgot */}


            {/* Login Button */}
            <TouchableOpacity style={{ width: '95%' }} onPress={handleLogin} activeOpacity={0.9}>
              <LinearGradient
                colors={PRIMARY_GRADIENT}
                style={styles.button}
              >
                <I18nText style={styles.buttonText}>
                  Sign In
                </I18nText>
              </LinearGradient>
            </TouchableOpacity>

            {/* Divider */}


            {/* Social */}


            {/* Footer */}
             <View style={styles.footer}>
              <I18nText>Don't have an account?</I18nText>
              <TouchableOpacity onPress={() => navigation.navigate("Signup")}>
                <I18nText style={styles.link}> Sign Up</I18nText>
              </TouchableOpacity>
            </View> 

          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 24,
    paddingTop: 40,
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center'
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
    fontWeight: "700",
    textAlign: "center",
  },

  subtitle: {
    textAlign: "center",
    color: "#777",
    marginBottom: 30,
  },

  input: {
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#E6E6F0",
    width: '95%'
  },

  passwordWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 14,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: "#E6E6F0",
    marginBottom: 14,
    width: '95%'
  },

  passwordInput: {
    width: '95%',
    paddingVertical: 14,
    color: 'black'
  },

  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 26,
  },

  rememberRow: {
    flexDirection: "row",
    alignItems: "center",
  },

  checkbox: {
    width: 16,
    height: 16,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: "#999",
    marginRight: 8,
  },

  rememberText: {
    fontSize: 12,
    color: "#555",
  },

  forgot: {
    fontSize: 12,
    color: "#1a1a4e",
    fontWeight: "600",
  },

  button: {
    padding: 16,
    borderRadius: 16,
    alignItems: "center",
    width: '100%'
  },

  buttonText: {
    color: "#fff",
    fontWeight: "600",
  },

  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 28,
  },

  line: {
    flex: 1,
    height: 1,
    backgroundColor: "#DDD",
  },

  orText: {
    marginHorizontal: 10,
    color: "#999",
    fontSize: 12,
  },

  socialRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },

  socialBtn: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E6E6F0",
    padding: 14,
    borderRadius: 14,
    width: "48%",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "#fff",
  },

  socialText: {
    fontWeight: "500",
  },

  footer: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 30,
  },

  link: {
    color: "#1a1a4e",
    fontWeight: "600",
  },
});