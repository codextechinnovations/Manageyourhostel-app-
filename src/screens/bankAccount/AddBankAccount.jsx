// src/screens/AddBankAccount.js
import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Image,
  Alert,
  ActivityIndicator,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import * as ImagePicker from "expo-image-picker";
import * as FileSystem from "expo-file-system/legacy";

import AppLayout from "../../layout/AppLayout";
import { PRIMARY_GRADIENT } from "../../helper/color";
import API from "../../services/api";
import { getHostelId } from "../../helper/hostelHelper";

const AddBankAccount = ({ navigation }) => {
  const [loading, setLoading] = useState(false);
  
  const [hostelName, setHostelName] = useState("");
  const [ifscCode, setIfscCode] = useState("");
  const [bankName, setBankName] = useState("");
  const [branch, setBranch] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [upiId, setUpiId] = useState("");
  const [qrCodeUri, setQrCodeUri] = useState("");

  React.useEffect(() => {
    const requestPermissions = async () => {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== "granted") {
        alert("Sorry, we need camera roll permissions to upload QR code.");
      }
    };
    requestPermissions();
  }, []);

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: false,
      quality: 0.8,
    });

    if (!result.canceled) {
      const uri = result.assets[0].uri;
      setQrCodeUri(uri);
    }
  };

  const uriToBase64 = async (uri) => {
    if (!uri) return null;
    if (uri.startsWith("data:image")) return uri;
    if (uri.startsWith("http")) return uri;

    try {
      const info = await FileSystem.getInfoAsync(uri);
      if (!info.exists) {
        throw new Error("Selected QR file does not exist");
      }

      let targetUri = uri;
      // ImagePicker sometimes gives a URI that FileSystem can't read directly.
      // Copy to cache first as a fallback.
      try {
        const cacheUri = FileSystem.cacheDirectory + `qr_upload_${Date.now()}.png`;
        await FileSystem.copyAsync({ from: uri, to: cacheUri });
        targetUri = cacheUri;
      } catch (copyErr) {
        console.log("QR copy fallback skipped:", copyErr?.message);
      }

      const base64 = await FileSystem.readAsStringAsync(targetUri, {
        encoding: FileSystem.EncodingType.Base64,
      });

      const ext = uri.split("?")[0].split(".").pop()?.toLowerCase() || "png";
      const mime = ext === "jhostel" || ext === "jpeg" ? "image/jpeg" : "image/png";
      return `data:${mime};base64,${base64}`;
    } catch (err) {
      console.log("QR base64 conversion error:", err);
      Alert.alert("QR Upload Failed", "Could not read the selected QR image. Please try again or pick a different image.");
      return null;
    }
  };

  const handleSave = async () => {
    if (!hostelName || !accountNumber) {
      alert("Please enter Hostel name and account number.");
      return;
    }

    try {
      setLoading(true);
      const hostelId = await getHostelId();

      const qrCodeBase64 = await uriToBase64(qrCodeUri);
      if (qrCodeUri && qrCodeBase64 === null) {
        setLoading(false);
        return;
      }

      const bankData = {
        hostelId,
        hostelName: hostelName.trim(),
        ifscCode: ifscCode.trim() || null,
        bankName: bankName.trim() || null,
        bankBranch: branch.trim() || null,
        accountNumber: accountNumber.trim(),
        upiId: upiId.trim() || null,
        qrCode: qrCodeBase64 || null,
      };

      const res = await API.post("/bank-accounts", bankData);
      const savedQr = res?.data?.data?.qrCode;
      if (qrCodeUri && savedQr && savedQr.startsWith("http")) {
        console.log("Bank account QR uploaded to:", savedQr);
      } else if (qrCodeUri && savedQr && savedQr.startsWith("file")) {
        Alert.alert("QR Not Uploaded", "The QR code was saved locally. Please try uploading again.");
      }

      navigation.goBack();
    } catch (error) {
      console.error("Failed to save bank account:", error);
      alert("Failed to save bank account. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <AppLayout
        title="Add Bank Account"
        navigation={navigation}
        showBack={true}
        hideBottom={true}
      >
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          <ActivityIndicator size="large" color="#0c2461" />
          <Text style={{ marginTop: 10 }}>Saving...</Text>
        </View>
      </AppLayout>
    );
  }

  return (
    <AppLayout
      title="Add Bank Account"
      navigation={navigation}
      showBack={true}
      hideBottom={true}
    >
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <Text style={styles.title}>Bank Account Details</Text>

        <View style={styles.form}>
          <Text style={styles.label}>Hostel / Owner Name</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter Hostel / Owner Name"
            value={hostelName}
            onChangeText={setHostelName}
          />
        </View>

        <View style={styles.form}>
          <Text style={styles.label}>Bank Name</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter Bank Name"
            value={bankName}
            onChangeText={setBankName}
          />
        </View>

        <View style={styles.form}>
          <Text style={styles.label}>Branch</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter Branch"
            value={branch}
            onChangeText={setBranch}
          />
        </View>

        <View style={styles.form}>
          <Text style={styles.label}>IFSC Code</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. SBIN0002499"
            value={ifscCode}
            onChangeText={setIfscCode}
            autoCapitalize="characters"
          />
        </View>

        <View style={styles.form}>
          <Text style={styles.label}>Account Number</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter Account Number"
            value={accountNumber}
            onChangeText={setAccountNumber}
            keyboardType="number-pad"
          />
        </View>

        <View style={styles.form}>
          <Text style={styles.label}>UPI ID (Optional)</Text>
          <TextInput
            style={styles.input}
            placeholder="example@upi"
            value={upiId}
            onChangeText={setUpiId}
            autoCapitalize="none"
          />
        </View>

        <View style={styles.form}>
          <Text style={styles.label}>QR Code Image (Optional)</Text>
          <TouchableOpacity onPress={pickImage} style={styles.qrPicker}>
            {!qrCodeUri ? (
              <Text style={styles.qrText}>Upload QR Code</Text>
            ) : (
              <Image source={{ uri: qrCodeUri }} style={styles.qrPreview} />
            )}
          </TouchableOpacity>
        </View>

        <TouchableOpacity onPress={handleSave}>
          <LinearGradient
            colors={PRIMARY_GRADIENT}
            style={styles.gradientButton}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Text style={styles.gradientButtonText}>Save Bank Account</Text>
          </LinearGradient>
        </TouchableOpacity>
      </ScrollView>
    </AppLayout>
  );
};

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: "#f8f9fa",
  },
  content: {
    flexGrow: 1,
    padding: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: "600",
    color: "#111",
    marginBottom: 16,
  },
  form: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: "500",
    color: "#333",
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 10,
    padding: 12,
    fontSize: 15,
    backgroundColor: "#fff",
  },

  qrPicker: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderStyle: "dashed",
    borderRadius: 10,
    paddingVertical: 32,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f9f9f9",
  },
  qrText: {
    fontSize: 15,
    color: "#666",
  },
  qrPreview: {
    width: 120,
    height: 120,
    borderRadius: 10,
  },

  gradientButton: {
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 24,
    alignItems: "center",
    marginTop: 16,
  },
  gradientButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
  },
});

export default AddBankAccount;