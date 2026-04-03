import React, { useState } from "react";
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    ScrollView,
    StyleSheet,
    Alert,
    Image,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as ImagePicker from "expo-image-picker";
import { Picker } from "@react-native-picker/picker";
import AppLayout from "../../layout/AppLayout";
import { PRIMARY_GRADIENT } from "../../helper/color";

export default function RaiseIssueScreen({ navigation }) {
    const [activeTab, setActiveTab] = useState("Support");

    const [form, setForm] = useState({
        title: "",
        issueType: "App Crash",
        priority: "Medium",
    });

    const [image, setImage] = useState(null);

    const issueTypes = [
        "App Crash",
        "Payment Issue",
        "Login Problem",
        "Slow Performance",
        "Other",
    ];

    const handleTabChange = (tab) => {
        setActiveTab(tab);
        navigation.navigate(tab);
    };

    /* IMAGE PICK */
    const pickImage = async () => {
        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

        if (!permission.granted) {
            Alert.alert("Permission required");
            return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            quality: 0.7,
        });

        if (!result.canceled) {
            setImage(result.assets[0].uri);
        }
    };

    /* SUBMIT */
    const submitRequest = async () => {
        if (!form.title) {
            Alert.alert("Error", "Please enter title");
            return;
        }

        try {
            const res = await fetch("http://YOUR_SERVER/api/support", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    ...form,
                    image,
                }),
            });

            const data = await res.json();

            if (res.ok) {
                Alert.alert("Success", "Request submitted!");
                navigation.goBack();
            } else {
                Alert.alert("Error", data.message || "Something went wrong");
            }
        } catch (err) {
            Alert.alert("Error", "Server error");
        }
    };

    return (
        <AppLayout
            title="Raise Request"
            activeTab={activeTab}
            onTabChange={handleTabChange}
            showBack={true}
            navigation={navigation}
        >
            <ScrollView showsVerticalScrollIndicator={false}>


                {/* ISSUE TYPE DROPDOWN */}
                <Text style={styles.label}>Issue Type</Text>
                <View style={styles.pickerWrapper}>
                    <Picker
                        selectedValue={form.issueType}
                        onValueChange={(itemValue) =>
                            setForm({ ...form, issueType: itemValue })
                        }
                        style={styles.picker}
                        dropdownIconColor="#6B7280"
                    >
                        {issueTypes.map((item) => (
                            <Picker.Item key={item} label={item} value={item} />
                        ))}
                    </Picker>
                </View>

                {/* IMAGE PICKER */}
                <Text style={styles.label}>Upload Screenshot</Text>
                <TouchableOpacity style={styles.uploadBox} onPress={pickImage}>
                    <Ionicons name="image-outline" size={20} color="#6B7280" />
                    <Text style={{ marginLeft: 8, color: "#6B7280" }}>
                        {image ? "Change Image" : "Select Image"}
                    </Text>
                </TouchableOpacity>

                {image && (
                    <Image
                        source={{ uri: image }}
                        style={styles.preview}
                    />
                )}

                {/* SUBMIT */}
                <TouchableOpacity onPress={submitRequest} activeOpacity={0.9}>
                    <LinearGradient colors={PRIMARY_GRADIENT} style={styles.submitBtn}>
                        <Ionicons name="send" size={18} color="#fff" />
                        <Text style={styles.submitText}>Submit Request</Text>
                    </LinearGradient>
                </TouchableOpacity>

            </ScrollView>
        </AppLayout>
    );
}

const styles = StyleSheet.create({
    label: {
        marginTop: 14,
        marginBottom: 6,
        fontWeight: "600",
    },

    input: {
        backgroundColor: "#F3F4F6",
        padding: 12,
        borderRadius: 12,
    },
    pickerWrapper: {
        backgroundColor: "#F3F4F6",
        borderRadius: 12,
        overflow: "hidden",
    },

    picker: {
        height: 50,
        color: "#374151",
    },

    dropdownBtn: {
        width: "100%",
        height: 50,
        backgroundColor: "#F3F4F6",
        borderRadius: 12,
    },
    dropdownMenu: {
        borderRadius: 12,
        elevation: 5,          // Android
        zIndex: 9999,          // iOS fix
    },

    dropdownRow: {
        borderBottomColor: "#E5E7EB",
    },

    dropdownRowText: {
        fontSize: 14,
        color: "#374151",
    },

    dropdownText: {
        fontSize: 14,
        color: "#374151",
        textAlign: "left",
    },

    priorityRow: {
        flexDirection: "row",
        gap: 10,
        marginTop: 8,
    },

    priorityBtn: {
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 20,
        backgroundColor: "#F3F4F6",
    },

    activePriority: {
        backgroundColor: "#1a1a4e",
    },

    priorityText: {
        fontSize: 12,
        color: "#6B7280",
    },

    uploadBox: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#F9FAFB",
        padding: 14,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: "#E5E7EB",
    },

    preview: {
        width: "100%",
        height: 180,
        borderRadius: 12,
        marginTop: 10,
    },

    submitBtn: {
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
        padding: 14,
        borderRadius: 14,
        marginTop: 24,
    },

    submitText: {
        color: "#fff",
        marginLeft: 6,
        fontWeight: "600",
    },
});