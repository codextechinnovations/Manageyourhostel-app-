import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Modal,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { WebView } from "react-native-webview";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import AppLayout from "../../layout/AppLayout";
import API from "../../services/api";
import { showAlert } from "../../services/alertService";
import { getHostelId } from "../../helper/hostelHelper";
import { safeParse } from "../../helper/safeParse";
import {
  getHostelLogoBase64,
  getLogoHtml,
} from "../../helper/logoHelper";
import {
  buildApplicationFormHtml,
  fetchApplicationFormPhotos,
} from "../../helper/tenantApplicationForm";
import AsyncStorage from "@react-native-async-storage/async-storage";

const F = {
  regular: { fontFamily: "Poppins_400Regular" },
  medium: { fontFamily: "Poppins_500Medium" },
  semibold: { fontFamily: "Poppins_600SemiBold" },
  bold: { fontFamily: "Poppins_700Bold" },
};

export default function TenantApplicationFormScreen({ route, navigation }) {
  const tenant = route.params?.tenant;
  console.log("TenantApplicationFormScreen tenant:", tenant);

  const [hostelInfo, setHostelInfo] = useState(null);
  const [logoHtml, setLogoHtml] = useState("");
  const [htmlContent, setHtmlContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [previewVisible, setPreviewVisible] = useState(false);

  useEffect(() => {
    if (!tenant) {
      showAlert("Error", "No tenant selected");
      navigation.goBack();
      return;
    }
    loadData();
  }, [tenant]);

  const loadData = async () => {
    try {
      setLoading(true);
      const hostelId = await getHostelId();
      const storedHostels = await AsyncStorage.getItem("hostels");
      const hostels = safeParse(storedHostels, []);
      const currentHostel = hostels.find((p) => p._id === hostelId) || hostels[0];

      // Owner details provide email and fallback phone
      const ownerRaw = await AsyncStorage.getItem("owner");
      const owner = safeParse(ownerRaw, {});

      const info = {
        name: currentHostel?.name || "Your Hostel",
        address: currentHostel?.address || "Address Line, City, State",
        phone: currentHostel?.phone || owner?.phone || "+91 XXXXX XXXXX",
        email: owner?.email || "hostel@email.com",
      };
      setHostelInfo(info);

      const logoBase64 = await getHostelLogoBase64(hostelId);
      const logoHtmlString = getLogoHtml(logoBase64, 44);
      setLogoHtml(logoHtmlString);

      // Fetch full tenant details so Aadhaar copy and other fields are available
      let fullTenant = tenant;
      let roomData = null;
      if (tenant?._id) {
        try {
          const res = await API.get(`/tenants/${tenant._id}`);
          const responseData = res?.data?.data || res?.data || {};
          if (responseData.tenant) {
            fullTenant = responseData.tenant;
            roomData = responseData.room || null;
          } else {
            fullTenant = responseData;
          }
        } catch (err) {
          console.log("Fetch tenant details error:", err?.message);
          // Ensure list tenant idProof is preserved on fetch failure
          fullTenant = {
            ...tenant,
            ...fullTenant,
          };
        }
      }

      // Merge room number from room object when tenant doesn't have it directly
      fullTenant = {
        ...fullTenant,
        roomNumber:
          fullTenant.roomNumber ||
          fullTenant.room_number ||
          roomData?.roomNumber ||
          roomData?.room_number ||
          "",
        bedNumber: fullTenant.bedNumber || fullTenant.bed_number || "",
        // Keep ID proof from list tenant if full tenant fetch didn't bring it back
        govtIdFront:
          fullTenant.govtIdFront ||
          fullTenant.idProof ||
          fullTenant.id_proof ||
          tenant.idProof ||
          tenant.id_proof ||
          "",
      };
      console.log("[TenantApplicationForm] fullTenant keys:", Object.keys(fullTenant));
      console.log("[TenantApplicationForm] idProof/id_proof:", fullTenant.idProof || fullTenant.id_proof || tenant.idProof || tenant.id_proof);

      const photos = await fetchApplicationFormPhotos(fullTenant);
      const html = buildApplicationFormHtml(
        fullTenant,
        photos,
        info,
        logoHtmlString,
      );
      setHtmlContent(html);
    } catch (e) {
      console.log("Application form load error:", e);
      showAlert("Error", "Failed to load application form");
    } finally {
      setLoading(false);
    }
  };

  const handlePreview = () => {
    if (!htmlContent) return;
    setPreviewVisible(true);
  };

  const handleShare = async () => {
    if (!htmlContent) return;
    try {
      setGenerating(true);
      const { uri } = await Print.printToFileAsync({
        html: htmlContent,
        base64: false,
      });
      await Sharing.shareAsync(uri, {
        mimeType: "application/pdf",
        dialogTitle: "Download Application Form",
      });
    } catch (e) {
      console.log("Application form PDF error:", e);
      showAlert("Error", "Failed to generate application form PDF.");
    } finally {
      setGenerating(false);
    }
  };

  if (loading) {
    return (
      <AppLayout title="Application Form" showBack navigation={navigation} hideBottom>
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#0c2461" />
          <Text style={[styles.loadingText, F.medium]}>
            Loading application form...
          </Text>
        </View>
      </AppLayout>
    );
  }

  return (
    <AppLayout
      title="Application Form"
      showBack
      navigation={navigation}
      hideBottom
    >
      <View style={styles.container}>
        <View style={styles.tenantCard}>
          <Ionicons name="person-circle-outline" size={28} color="#0c2461" />
          <View style={styles.tenantInfo}>
            <Text style={[styles.tenantName, F.semibold]} numberOfLines={1}>
              {tenant.name || tenant.tenantName || "Tenant"}
            </Text>
            <Text style={[styles.tenantSub, F.regular]}>
              {tenant.phone}
              {tenant.roomNumber ? `  •  Room ${tenant.roomNumber}` : ""}
            </Text>
          </View>
        </View>

        <View style={styles.actionRow}>
          <TouchableOpacity
            style={[styles.actionBtn, styles.primaryAction]}
            onPress={handlePreview}
            activeOpacity={0.85}
          >
            <Ionicons name="eye-outline" size={16} color="#fff" />
            <Text style={[styles.actionBtnText, F.semibold]}>Preview</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionBtn, styles.secondaryAction]}
            onPress={handleShare}
            disabled={generating}
            activeOpacity={0.85}
          >
            <Ionicons name="share-outline" size={16} color="#0c2461" />
            <Text style={[styles.actionBtnText, F.semibold, { color: "#0c2461" }]}>
              {generating ? "Generating..." : "Share PDF"}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.hintBox}>
          <Ionicons name="information-circle-outline" size={16} color="#64748B" />
          <Text style={[styles.hintText, F.regular]}>
            Preview the check-in form before sharing. The PDF includes tenant details,
            Aadhaar copy, stay details, checklist, terms & conditions, and signature blocks.
          </Text>
        </View>
      </View>

      <Modal
        visible={previewVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setPreviewVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, F.bold]}>
                Application Form Preview
              </Text>
              <TouchableOpacity onPress={() => setPreviewVisible(false)}>
                <Ionicons name="close" size={24} color="#374151" />
              </TouchableOpacity>
            </View>

            {htmlContent ? (
              <WebView
                originWhitelist={["*"]}
                source={{ html: htmlContent }}
                style={{ flex: 1 }}
              />
            ) : null}

            <TouchableOpacity
              style={styles.downloadBtn}
              onPress={handleShare}
              disabled={generating}
              activeOpacity={0.85}
            >
              <Ionicons name="download-outline" size={20} color="#fff" />
              <Text style={[styles.downloadBtnText, F.semibold]}>
                {generating ? "Generating..." : "Download / Share PDF"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </AppLayout>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    marginTop: 12,
    color: "#6B7280",
    fontSize: 14,
  },
  tenantCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 0.5,
    borderColor: "#F3F4F6",
  },
  tenantInfo: {
    flex: 1,
  },
  tenantName: {
    fontSize: 15,
    color: "#111827",
  },
  tenantSub: {
    fontSize: 12,
    color: "#9CA3AF",
    marginTop: 2,
  },
  actionRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 16,
  },
  actionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 13,
    borderRadius: 12,
  },
  primaryAction: {
    backgroundColor: "#0c2461",
  },
  secondaryAction: {
    backgroundColor: "#E0E7FF",
  },
  actionBtnText: {
    color: "#fff",
    fontSize: 13,
  },
  hintBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    backgroundColor: "#F8FAFF",
    borderRadius: 14,
    padding: 14,
    borderWidth: 0.5,
    borderColor: "#E2E8F0",
  },
  hintText: {
    flex: 1,
    fontSize: 12,
    color: "#64748B",
    lineHeight: 18,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    flex: 1,
    backgroundColor: "#fff",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    marginTop: 40,
    overflow: "hidden",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 18,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  modalTitle: {
    fontSize: 17,
    color: "#111827",
  },
  downloadBtn: {
    backgroundColor: "#0c2461",
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 16,
    margin: 16,
    borderRadius: 16,
    gap: 10,
  },
  downloadBtnText: {
    color: "#fff",
    fontSize: 15,
  },
});
