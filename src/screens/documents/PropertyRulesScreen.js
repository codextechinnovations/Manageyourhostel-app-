import { showAlert } from "../../services/alertService";
import React, { useState, useCallback } from "react";
import { View,
  Text,
  Image,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Modal } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { WebView } from "react-native-webview";
import AsyncStorage from "@react-native-async-storage/async-storage";
import AppLayout from "../../layout/AppLayout";
import API from "../../services/api";
import { getPgId } from "../../helper/pgHelper";
import { safeParse } from "../../helper/safeParse";
import { getPgLogoBase64, getLogoHtml } from "../../helper/logoHelper";

const F = {
  regular: { fontFamily: "Poppins_400Regular" },
  medium: { fontFamily: "Poppins_500Medium" },
  semibold: { fontFamily: "Poppins_600SemiBold" },
  bold: { fontFamily: "Poppins_700Bold" },
};

const RULES = [
  "Maintain silence between 10:00 PM and 6:00 AM.",
  "Visitors are allowed only in the common area till 8:00 PM.",
  "Consumption of alcohol, tobacco, or illegal substances is strictly prohibited.",
  "Keep your room and common areas clean and hygienic.",
  "Switch off lights, fans, and electrical appliances when not in use.",
  "Do not damage property or furniture; charges will apply for repairs.",
  "Intimate the owner at least 30 days before vacating.",
  "Rent must be paid on or before the 5th of every month.",
  "Pets are not allowed without prior written permission.",
  "Follow all safety and fire guidelines instructed by the management.",
];

export default function PropertyRulesScreen({ navigation }) {
  const [tenants, setTenants] = useState([]);
  const [selectedTenant, setSelectedTenant] = useState(null);
  const [showDropdown, setShowDropdown] = useState(false);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [previewVisible, setPreviewVisible] = useState(false);
  const [htmlContent, setHtmlContent] = useState("");
  const [pgName, setPgName] = useState("");
  const [logoHtml, setLogoHtml] = useState("");

  const loadData = async () => {
    try {
      setLoading(true);
      const pgId = await getPgId();
      const pgs = await AsyncStorage.getItem("pgs");
      const parsedPgs = safeParse(pgs, []);
      const currentPg = parsedPgs.find((p) => p._id === pgId) || parsedPgs[0];
      setPgName(currentPg?.name || "");

      const logoBase64 = await getPgLogoBase64(pgId);
      setLogoHtml(getLogoHtml(logoBase64, 44));

      if (!pgId) {
        setTenants([]);
        return;
      }
      const res = await API.get(`/tenants?pgId=${pgId}`);
      let tenantsData = [];
      if (res?.data?.data && Array.isArray(res.data.data)) {
        tenantsData = res.data.data;
      } else if (res?.data && Array.isArray(res.data)) {
        tenantsData = res.data;
      } else if (Array.isArray(res)) {
        tenantsData = res;
      }
      setTenants(tenantsData);
    } catch (e) {
      console.log("Error loading tenants:", e);
      setTenants([]);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const buildHtml = (tenant) => {
    const today = new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" });
    const rulesHtml = RULES.map((rule, index) => `<p>${index + 1}. ${rule}</p>`).join("");

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <style>
          body { font-family: 'Helvetica', Arial, sans-serif; padding: 40px; color: #1f2937; line-height: 1.6; }
          .header { display: flex; align-items: center; justify-content: center; gap: 12px; margin-bottom: 6px; }
          h1 { text-align: center; color: #1a1a4e; margin-bottom: 6px; }
          .sub { text-align: center; color: #6b7280; margin-bottom: 24px; font-size: 14px; }
          .details { width: 100%; border-collapse: collapse; margin-bottom: 24px; }
          .details td { padding: 10px 12px; border: 1px solid #e5e7eb; vertical-align: top; }
          .details td:first-child { background: #f9fafb; font-weight: 600; width: 35%; }
          .rules { margin-bottom: 30px; }
          .rules h3 { color: #1a1a4e; margin-bottom: 12px; font-size: 16px; }
          .rules p { margin: 0 0 10px 0; text-align: justify; }
          .declaration { background: #f9fafb; border-left: 4px solid #1a1a4e; padding: 16px; margin-bottom: 30px; border-radius: 0 8px 8px 0; }
          .signatures { display: flex; justify-content: space-between; margin-top: 40px; }
          .sign-box { width: 45%; text-align: center; }
          .sign-line { border-top: 1px solid #1f2937; margin-top: 50px; padding-top: 8px; font-weight: 600; }
          .footer { margin-top: 30px; font-size: 12px; color: #6b7280; text-align: center; }
        </style>
      </head>
      <body>
        <div class="header">
          ${logoHtml}
          <h1>PROPERTY RULES & REGULATIONS</h1>
        </div>
        <div class="sub">${pgName || "PG Accommodation"}</div>

        <table class="details">
          <tr><td>Tenant Name</td><td>${tenant.name || tenant.tenantName || ""}</td></tr>
          <tr><td>Phone Number</td><td>${tenant.phone || ""}</td></tr>
          <tr><td>Room Number</td><td>${tenant.roomNumber || ""}</td></tr>
          <tr><td>Date</td><td>${today}</td></tr>
        </table>

        <div class="rules">
          <h3>House Rules</h3>
          ${rulesHtml}
        </div>

        <div class="declaration">
          I, <strong>${tenant.name || tenant.tenantName || ""}</strong>, hereby acknowledge that I have read, understood, and agree to abide by all the above property rules and regulations. I understand that violation of these rules may result in penalties or termination of tenancy.
        </div>

        <div class="signatures">
          <div class="sign-box">
            <div class="sign-line">Tenant Signature</div>
          </div>
          <div class="sign-box">
            <div class="sign-line">Owner / Manager Signature</div>
          </div>
        </div>

        <div class="footer">Generated via ManageYourPG App</div>
      </body>
      </html>
    `;
  };

  const handleSelectTenant = async (tenant) => {
    setSelectedTenant(tenant);
    setShowDropdown(false);
    const html = buildHtml(tenant);
    setHtmlContent(html);
    setPreviewVisible(true);
  };

  const generatePdf = async () => {
    if (!htmlContent) return;
    try {
      setGenerating(true);
      const { uri } = await Print.printToFileAsync({ html: htmlContent });
      await Sharing.shareAsync(uri, { mimeType: "application/pdf", dialogTitle: "Download Property Rules" });
    } catch (e) {
      console.log("PDF generation error:", e);
      showAlert("Error", "Failed to generate property rules PDF.");
    } finally {
      setGenerating(false);
    }
  };

  if (loading) {
    return (
      <AppLayout title="Property Rules" navigation={navigation}>
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          <ActivityIndicator size="large" color="#1a1a4e" />
        </View>
      </AppLayout>
    );
  }

  return (
    <AppLayout title="Property Rules" navigation={navigation}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 30 }}>
        <Text style={[styles.label, F.semibold]}>Select Tenant</Text>

        <View style={styles.dropdownWrapper}>
          <TouchableOpacity
            style={styles.dropdownTrigger}
            onPress={() => setShowDropdown(!showDropdown)}
            activeOpacity={0.8}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              {selectedTenant ? (
                selectedTenant.userPhoto ? (
                  <Image source={{ uri: selectedTenant.userPhoto }} style={styles.selectedTenantPhoto} />
                ) : (
                  <View style={[styles.selectedTenantAvatar, { backgroundColor: "#1a1a4e" }]}>
                    <Text style={styles.selectedTenantAvatarText}>
                      {(selectedTenant.name || selectedTenant.tenantName || "T").slice(0, 1).toUpperCase()}
                    </Text>
                  </View>
                )
              ) : null}
              <Text style={styles.dropdownTriggerText}>
                {selectedTenant ? selectedTenant.name || selectedTenant.tenantName : "Choose a tenant"}
              </Text>
            </View>
            <Ionicons name={showDropdown ? "chevron-up" : "chevron-down"} size={18} color="#1a1a4e" />
          </TouchableOpacity>

          {showDropdown && (
            <View style={styles.dropdownList}>
              <ScrollView nestedScrollEnabled showsVerticalScrollIndicator={false} style={{ maxHeight: 240 }}>
                {tenants.map((tenant) => (
                  <TouchableOpacity
                    key={tenant._id || tenant.id}
                    style={[
                      styles.dropdownItem,
                      selectedTenant?._id === tenant._id && styles.dropdownItemActive,
                    ]}
                    onPress={() => handleSelectTenant(tenant)}
                  >
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                      {tenant.userPhoto ? (
                        <Image source={{ uri: tenant.userPhoto }} style={styles.dropdownTenantPhoto} />
                      ) : (
                        <View style={[styles.dropdownTenantAvatar, { backgroundColor: "#1a1a4e" }]}>
                          <Text style={styles.dropdownTenantAvatarText}>
                            {(tenant.name || tenant.tenantName || "T").slice(0, 1).toUpperCase()}
                          </Text>
                        </View>
                      )}
                      <Text
                        style={[
                          styles.dropdownItemText,
                          selectedTenant?._id === tenant._id && styles.dropdownItemTextActive,
                        ]}
                      >
                        {tenant.name || tenant.tenantName} {tenant.roomNumber ? `(Room ${tenant.roomNumber})` : ""}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}
        </View>

        {generating && (
          <View style={styles.loaderBox}>
            <ActivityIndicator size="large" color="#1a1a4e" />
            <Text style={[styles.loaderText, F.medium]}>Generating rules...</Text>
          </View>
        )}
      </ScrollView>

      <Modal visible={previewVisible} transparent animationType="slide" onRequestClose={() => setPreviewVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, F.bold]}>Property Rules Preview</Text>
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

            <TouchableOpacity style={styles.downloadBtn} onPress={generatePdf} activeOpacity={0.85}>
              <Ionicons name="download-outline" size={20} color="#fff" />
              <Text style={[styles.downloadBtnText, F.semibold]}>Download / Share PDF</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </AppLayout>
  );
}

const styles = StyleSheet.create({
  label: {
    fontSize: 14,
    color: "#6B7280",
    marginBottom: 8,
    marginTop: 12,
  },
  dropdownWrapper: {
    position: "relative",
    marginBottom: 20,
  },
  dropdownTrigger: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    height: 52,
  },
  dropdownTriggerText: {
    fontSize: 15,
    color: "#111827",
    fontWeight: "600",
  },
  dropdownList: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 14,
    marginTop: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 4,
  },
  dropdownItem: {
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  dropdownItemActive: {
    backgroundColor: "#F5F3FF",
  },
  dropdownItemText: {
    fontSize: 14,
    color: "#374151",
    fontWeight: "500",
  },
  dropdownItemTextActive: {
    color: "#1a1a4e",
    fontWeight: "700",
  },
  dropdownTenantPhoto: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  dropdownTenantAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  dropdownTenantAvatarText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "700",
  },
  selectedTenantPhoto: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  selectedTenantAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  selectedTenantAvatarText: {
    color: "#fff",
    fontSize: 11,
    fontWeight: "700",
  },
  loaderBox: {
    marginTop: 40,
    alignItems: "center",
  },
  loaderText: {
    marginTop: 12,
    color: "#6B7280",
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
    backgroundColor: "#1a1a4e",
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
