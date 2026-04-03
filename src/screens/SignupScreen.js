import { View, TextInput, TouchableOpacity, ScrollView, Alert } from "react-native";
import I18nText from "../components/I18nText";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { PRIMARY_GRADIENT } from "../helper/color";

import * as WebBrowser from "expo-web-browser";
import * as Google from "expo-auth-session/providers/google";
import { useEffect, useState } from "react";

import { signInWithCredential, GoogleAuthProvider } from "firebase/auth";
import { auth } from "../../firebase";

WebBrowser.maybeCompleteAuthSession();

export default function SignupScreen({ navigation }) {
  const [loading, setLoading] = useState(false);

  const [request, response, promptAsync] = Google.useAuthRequest({
    webClientId: "798779110658-fv15qnb1rokv1r9k2l304i24994qvffj.apps.googleusercontent.com",
    androidClientId: "798779110658-8oirq5id6fe20hb49fdhlj283dbc23a8.apps.googleusercontent.com",
  });
  useEffect(() => {
    if (response?.type === "success") {
      handleGoogleLogin(response.authentication);
    }
  }, [response]);

  const handleGoogleLogin = async (authResponse) => {
    try {
      setLoading(true);

      const { id_token } = authResponse;

      const credential = GoogleAuthProvider.credential(id_token);

      const userCredential = await signInWithCredential(auth, credential);

      const user = userCredential.user;

      console.log("Google User:", user);

      // 👉 Navigate after login
      navigation.replace("Home");

    } catch (error) {
      console.log("Google Login Error:", error);
      Alert.alert("Login Failed", "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>

      {/* Logo */}
      <View style={styles.logoWrapper}>
        <Ionicons name="business-outline" size={28} color="#fff" />
      </View>

      <I18nText style={styles.title}>Create Account</I18nText>

      {/* Inputs */}
      <TextInput placeholder="Full Name" style={styles.input} />
      <TextInput placeholder="Email Address" style={styles.input} />
      <TextInput placeholder="Phone Number" style={styles.input} />

      {/* Button */}
      <TouchableOpacity>
        <LinearGradient colors={PRIMARY_GRADIENT} style={styles.button}>
          <I18nText style={styles.buttonText}>Create Account</I18nText>
        </LinearGradient>
      </TouchableOpacity>

      {/* Divider */}
      <View style={styles.dividerRow}>
        <View style={styles.line} />
        <I18nText style={styles.orText}>Or sign up with</I18nText>
        <View style={styles.line} />
      </View>

      {/* GOOGLE BUTTON */}
      <TouchableOpacity
        style={styles.socialBtn}
        onPress={() => promptAsync()}
        disabled={!request || loading}
      >
        <Ionicons name="logo-google" size={18} />
        <I18nText style={styles.socialText}>
          {loading ? "Signing in..." : "Google"}
        </I18nText>
      </TouchableOpacity>

    </ScrollView>
  );
}

const styles = {
  container: {
    padding: 24,
    paddingTop: 60,
    backgroundColor: "#F8F9FF",
    flexGrow: 1,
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

  input: {
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
  },

  button: {
    padding: 16,
    borderRadius: 16,
    alignItems: "center",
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
  },

  socialBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 14,
    borderRadius: 14,
    backgroundColor: "#fff",
    gap: 8,
  },

  socialText: {
    fontWeight: "500",
  },
};