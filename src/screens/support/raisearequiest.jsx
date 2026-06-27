import React, { useState, useEffect } from "react";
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
import { supportApi } from "../../services/supportApi";
import { getAccessToken } from "../../services/tokenService";

const issueTypes = [
    "App Crash",
    "Payment Issue",
    "Login Problem",
    "Slow Performance",
    "Maintenance Issue",
    "Tenant Issue",
    "Other"
];

export default function RaiseIssueScreen({ navigation }) {
    const [activeTab, setActiveTab] = useState("Support");
    const [loading, setLoading] = useState(false);
    const [userInfo, setUserInfo] = useState(null);

    const [form, setForm] = useState({
        title: "",
        issueType: "App Crash",
        description: "",
        priority: "Medium",
    });

    const [image, setImage] = useState(null);

    useEffect(() => {
        loadUserInfo();
    }, []);

    const loadUserInfo = async () => {
        try {
            const token = await getAccessToken();
            if (token) {
                const payload = JSON.parse(atob(token.split('.')[1]));
                setUserInfo({
                    ownerId: payload.id || payload.userId,
                    name: payload.name || payload.phone,
                    phone: payload.phone
                });
            }
        } catch (err) {
            console.log("Error loading user info:", err);
        }
    };

    const handleTabChange = (tab) => {
        setActiveTab(tab);
        navigation.navigate(tab);
    };

    const pickImage = async () => {
        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

        if (!permission.granted) {
            Alert.alert("Permission required", "Please allow access to your photo library");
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

    const submitRequest = async () => {
        if (!form.title.trim()) {
            Alert.alert("Error", "Please enter a title");
            return;
        }

        if (!userInfo?.ownerId) {
            Alert.alert("Error", "Unable to get user information");
            return;
        }

        setLoading(true);

        try {
            const requestData = {
                ownerId: userInfo.ownerId,
                ownerName: userInfo.name || "Hostel Owner",
                ownerPhone: userInfo.phone || "",
                title: form.title.trim(),
                issueType: form.issueType,
                description: form.description.trim(),
                priority: form.priority,
                image: image || null
            };

            const response = await supportApi.submitRequest(requestData);

            if (response.success) {
                Alert.alert("Success", "Your request has been submitted!", [
                    { text: "OK", onPress: () => navigation.goBack() }
                ]);
            } else {
                Alert.alert("Error", response.message || "Something went wrong");
            }
        } catch (err) {
            console.log("Submit error:", err);
            Alert.alert("Error", "Failed to submit request. Please try again.");
        } finally {
            setLoading(false);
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
            <ScrollView showsVerticalScrollIndicator={false} style={styles.container}>
                
                {/* TITLE INPUT */}
                <Text style={styles.label}>Title *</Text>
                <TextInput
                    style={styles.input}
                    placeholder="Brief title for your request"
                    placeholderTextColor="#9CA3AF"
                    value={form.title}
                    onChangeText={(text) => setForm({ ...form, title: text })}
                />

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

                {/* DESCRIPTION */}
                <Text style={styles.label}>Description</Text>
                <TextInput
                    style={[styles.input, styles.textArea]}
                    placeholder="Describe your issue in detail..."
                    placeholderTextColor="#9CA3AF"
                    value={form.description}
                    onChangeText={(text) => setForm({ ...form, description: text })}
                    multiline
                    numberOfLines={4}
                    textAlignVertical="top"
                />

                {/* PRIORITY SELECTOR */}
                <Text style={styles.label}>Priority</Text>
                <View style={styles.priorityRow}>
                    {["Low", "Medium", "High"].map((level) => (
                        <TouchableOpacity
                            key={level}
                            style={[
                                styles.priorityBtn,
                                form.priority === level && styles.priorityBtnActive
                            ]}
                            onPress={() => setForm({ ...form, priority: level })}
                        >
                            <Text
                                style={[
                                    styles.priorityText,
                                    form.priority === level && styles.priorityTextActive
                                ]}
                            >
                                {level}
                            </Text>
                        </TouchableOpacity>
                    ))}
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
                    <View style={styles.imageContainer}>
                        <Image source={{ uri: image }} style={styles.preview} />
                        <TouchableOpacity 
                            style={styles.removeImageBtn}
                            onPress={() => setImage(null)}
                        >
                            <Ionicons name="close-circle" size={24} color="#EF4444" />
                        </TouchableOpacity>
                    </View>
                )}

                {/* SUBMIT BUTTON */}
                <TouchableOpacity 
                    onPress={submitRequest} 
                    activeOpacity={0.9}
                    disabled={loading}
                    style={styles.submitBtnContainer}
                >
                    <LinearGradient 
                        colors={loading ? ["#9CA3AF", "#6B7280"] : PRIMARY_GRADIENT} 
                        style={styles.submitBtn}
                    >
                        <Ionicons name="send" size={18} color="#fff" />
                        <Text style={styles.submitText}>
                            {loading ? "Submitting..." : "Submit Request"}
                        </Text>
                    </LinearGradient>
                </TouchableOpacity>

            </ScrollView>
        </AppLayout>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 16,
    },
    label: {
        marginTop: 14,
        marginBottom: 6,
        fontWeight: "600",
        color: "#374151",
    },
    input: {
        backgroundColor: "#F3F4F6",
        padding: 12,
        borderRadius: 12,
        fontSize: 14,
        color: "#374151",
    },
    textArea: {
        height: 100,
        paddingTop: 12,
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
    priorityRow: {
        flexDirection: "row",
        gap: 10,
        marginTop: 4,
    },
    priorityBtn: {
        flex: 1,
        paddingVertical: 12,
        borderRadius: 12,
        backgroundColor: "#F3F4F6",
        alignItems: "center",
    },
    priorityBtnActive: {
        backgroundColor: "#0c2461",
    },
    priorityText: {
        fontSize: 14,
        color: "#6B7280",
        fontWeight: "500",
    },
    priorityTextActive: {
        color: "#fff",
    },
    uploadBox: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#F9FAFB",
        padding: 14,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: "#E5E7EB",
        borderStyle: "dashed",
    },
    imageContainer: {
        position: "relative",
        marginTop: 10,
    },
    preview: {
        width: "100%",
        height: 180,
        borderRadius: 12,
    },
    removeImageBtn: {
        position: "absolute",
        top: -8,
        right: -8,
        backgroundColor: "#fff",
        borderRadius: 12,
    },
    submitBtnContainer: {
        marginTop: 24,
        marginBottom: 40,
    },
    submitBtn: {
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
        padding: 16,
        borderRadius: 14,
    },
    submitText: {
        color: "#fff",
        marginLeft: 8,
        fontWeight: "600",
        fontSize: 16,
    },
});
