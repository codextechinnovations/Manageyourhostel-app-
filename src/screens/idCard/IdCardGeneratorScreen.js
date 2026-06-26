import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Dimensions,
  Modal,
  FlatList,
  TextInput,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { WebView } from "react-native-webview";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import AppLayout from "../../layout/AppLayout";
import API from "../../services/api";
import { getPgId } from "../../helper/pgHelper";
import { safeParse } from "../../helper/safeParse";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const F = {
  regular: { fontFamily: "Poppins_400Regular" },
  medium: { fontFamily: "Poppins_500Medium" },
  semibold: { fontFamily: "Poppins_600SemiBold" },
  bold: { fontFamily: "Poppins_700Bold" },
};

const formatDate = (date) => {
  if (!date) return "N/A";
  try {
    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "N/A";
  }
};

const generateIdCardHtml = (tenant, pgName, pgLogoUrl) => {
  const tenantId = String(tenant._id).slice(-8).toUpperCase();
  const issuedOn = formatDate(tenant.checkInDate || tenant.checkinDate);
  const aadhaarFmt = tenant.aadhaar
    ? tenant.aadhaar.replace(/(\d{4})(\d{4})(\d{4})/, "$1 $2 $3")
    : "XXXX XXXX XXXX";
  const photoUrl =
    tenant.passportPhoto || tenant.userPhoto || tenant.id_proof || "";
  const displayPgName = pgName || "Your PG";

  const pgLogoHtml = pgLogoUrl
    ? `<img src="${pgLogoUrl}" style="width:100%;height:100%;object-fit:cover;border-radius:10px;" />`
    : `<div class="logo-slash"></div><span class="logo-text">PG</span>`;

  const gysLogoSvg = `
    <svg width="32" height="32" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="64" height="64" rx="12" fill="#0f1e3d"/>
      <rect x="8" y="28" width="14" height="28" rx="2" fill="#f97316"/>
      <rect x="12" y="34" width="6" height="6" rx="1" fill="#0f1e3d"/>
      <rect x="12" y="44" width="6" height="6" rx="1" fill="#0f1e3d"/>
      <rect x="25" y="14" width="14" height="42" rx="2" fill="#ffffff"/>
      <rect x="29" y="20" width="6" height="6" rx="1" fill="#0f1e3d"/>
      <rect x="29" y="30" width="6" height="6" rx="1" fill="#0f1e3d"/>
      <rect x="29" y="40" width="6" height="6" rx="1" fill="#0f1e3d"/>
      <rect x="42" y="28" width="14" height="28" rx="2" fill="#f97316"/>
      <rect x="46" y="34" width="6" height="6" rx="1" fill="#0f1e3d"/>
      <rect x="46" y="44" width="6" height="6" rx="1" fill="#0f1e3d"/>
    </svg>
  `;

  const validUntil = (() => {
    const checkin =
      tenant.checkinDate || tenant.checkInDate || tenant.joining_date || new Date();
    const months = tenant.stayMonths || 11;
    const validDate = new Date(checkin);
    validDate.setMonth(validDate.getMonth() + months);
    return formatDate(validDate);
  })();

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
      background: #f3f4f6;
      padding: 16px;
      display: flex;
      justify-content: center;
    }
    .wrapper {
      display: flex;
      flex-direction: column;
      gap: 20px;
      align-items: center;
      width: 100%;
      max-width: 360px;
    }
    .card {
      width: 100%;
      max-width: 330px;
      aspect-ratio: 330 / 510;
      border-radius: 20px;
      overflow: hidden;
      position: relative;
      box-shadow: 0 20px 60px rgba(26,26,78,0.25), 0 4px 16px rgba(0,0,0,0.1);
    }
    .front { background: #ffffff; display: flex; flex-direction: column; }
    .front-header {
      background: linear-gradient(135deg, #1a1a4e 0%, #2d2d7e 50%, #1e3a8a 100%);
      padding: 18px 18px 14px;
      position: relative;
      overflow: hidden;
      flex-shrink: 0;
    }
    .front-header::before {
      content: '';
      position: absolute;
      width: 160px; height: 160px;
      border-radius: 50%;
      background: rgba(255,255,255,0.05);
      top: -60px; right: -40px;
    }
    .front-header::after {
      content: '';
      position: absolute;
      bottom: 0; left: 0; right: 0;
      height: 3px;
      background: linear-gradient(90deg, #22c55e, #3b82f6, #8b5cf6);
    }
    .header-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 12px;
      position: relative;
      z-index: 1;
    }
    .logo-box {
      width: 38px; height: 38px;
      border-radius: 10px;
      border: 1.5px solid rgba(255,255,255,0.2);
      display: flex; align-items: center; justify-content: center;
      position: relative; overflow: hidden;
      background: linear-gradient(135deg, rgba(255,255,255,0.18), rgba(255,255,255,0.05));
      flex-shrink: 0;
    }
    .logo-slash {
      position: absolute;
      bottom: 0; left: 0; right: 0;
      height: 42%;
      background: linear-gradient(135deg, #22c55e, #15803d);
      opacity: 0.9;
      clip-path: polygon(0 60%, 100% 20%, 100% 100%, 0 100%);
    }
    .logo-text {
      color: #fff;
      font-size: 13px;
      font-weight: 800;
      letter-spacing: -0.5px;
      position: relative; z-index: 1;
    }
    .pg-title-wrap { flex: 1; padding: 0 10px; }
    .pg-title { color: #fff; font-size: 14px; font-weight: 700; letter-spacing: -0.3px; }
    .pg-sub { color: rgba(255,255,255,0.55); font-size: 9px; font-weight: 500; margin-top: 1px; }
    .active-badge {
      background: rgba(34,197,94,0.2);
      border: 1px solid rgba(34,197,94,0.5);
      color: #4ade80;
      font-size: 9px; font-weight: 700;
      padding: 3px 8px; border-radius: 20px;
      letter-spacing: 0.5px;
      white-space: nowrap;
    }
    .id-card-label {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: rgba(255,255,255,0.12);
      border: 1px solid rgba(255,255,255,0.18);
      border-radius: 6px;
      padding: 5px 12px;
      position: relative; z-index: 1;
    }
    .id-card-label-dot { width: 6px; height: 6px; border-radius: 50%; background: #22c55e; }
    .id-card-label-text {
      color: #fff; font-size: 10px; font-weight: 700;
      letter-spacing: 1.5px; text-transform: uppercase;
    }
    .front-body {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 16px 18px 0;
    }
    .photo-ring {
      width: 100px; height: 100px;
      border-radius: 50%;
      padding: 3px;
      background: linear-gradient(135deg, #22c55e, #3b82f6, #8b5cf6);
      flex-shrink: 0;
      margin-bottom: 10px;
    }
    .photo-inner {
      width: 100%; height: 100%;
      border-radius: 50%;
      overflow: hidden;
      border: 2px solid #fff;
      background: #f1f5f9;
    }
    .photo-inner img { width: 100%; height: 100%; object-fit: cover; }
    .photo-placeholder {
      width: 100%; height: 100%;
      display: flex; align-items: center; justify-content: center;
      font-size: 28px; color: #94a3b8;
    }
    .tenant-name { font-size: 16px; font-weight: 800; color: #1a1a2e; letter-spacing: -0.4px; text-align: center; margin-bottom: 2px; }
    .tenant-occ { font-size: 10px; font-weight: 500; color: #64748b; text-align: center; margin-bottom: 14px; }
    .details-grid {
      width: 100%;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
      margin-bottom: 10px;
    }
    .detail-item {
      background: #f8faff;
      border: 0.5px solid #e2e8f0;
      border-radius: 8px;
      padding: 7px 10px;
    }
    .detail-item.accent { background: #eff6ff; border-color: #bfdbfe; }
    .detail-item.full { grid-column: span 2; }
    .detail-label { font-size: 8px; font-weight: 700; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 2px; }
    .detail-value { font-size: 11px; font-weight: 600; color: #1a1a2e; }
    .detail-value.blue { color: #1e40af; }
    .back {
      background: linear-gradient(155deg, #0d0d2e 0%, #1a1a4e 40%, #1e3a8a 100%);
      display: flex; flex-direction: column;
      overflow: hidden; position: relative;
    }
    .back::before {
      content: '';
      position: absolute;
      width: 300px; height: 300px;
      border-radius: 50%;
      background: rgba(255,255,255,0.03);
      top: -100px; right: -80px;
    }
    .back::after {
      content: '';
      position: absolute;
      width: 200px; height: 200px;
      border-radius: 50%;
      background: rgba(34,197,94,0.07);
      bottom: -60px; left: -40px;
    }
    .accent-bar { height: 3px; background: linear-gradient(90deg, #22c55e, #3b82f6, #8b5cf6); flex-shrink: 0; }
    .back-header {
      padding: 16px 18px 12px;
      border-bottom: 0.5px solid rgba(255,255,255,0.1);
      display: flex; align-items: center; justify-content: space-between;
      flex-shrink: 0; position: relative; z-index: 1;
    }
    .back-title { color: #fff; font-size: 13px; font-weight: 700; }
    .back-sub { color: rgba(255,255,255,0.45); font-size: 9px; margin-top: 1px; }
    .back-body {
      flex: 1;
      padding: 14px 18px;
      display: flex; flex-direction: column;
      gap: 12px;
      position: relative; z-index: 1;
      overflow: hidden;
    }
    .qr-row { display: flex; align-items: center; gap: 14px; }
    .qr-box { background: #fff; border-radius: 12px; padding: 6px; flex-shrink: 0; }
    .qr-placeholder {
      width: 90px; height: 90px;
      background: #f1f5f9;
      border-radius: 6px;
      display: flex; align-items: center; justify-content: center;
      font-size: 9px; font-weight: bold; color: #1a1a4e;
    }
    .qr-info { flex: 1; }
    .qr-title { color: #fff; font-size: 11px; font-weight: 700; margin-bottom: 4px; }
    .qr-detail { color: rgba(255,255,255,0.55); font-size: 9.5px; line-height: 1.7; }
    .back-section-title { color: rgba(255,255,255,0.5); font-size: 8.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 6px; }
    .back-info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
    .back-info-item { background: rgba(255,255,255,0.07); border: 0.5px solid rgba(255,255,255,0.1); border-radius: 8px; padding: 7px 10px; }
    .back-info-item.full { grid-column: span 2; }
    .back-info-label { color: rgba(255,255,255,0.4); font-size: 8px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.4px; margin-bottom: 2px; }
    .back-info-value { color: #fff; font-size: 10.5px; font-weight: 600; }
    .rules-list { display: flex; flex-direction: column; gap: 4px; }
    .rule-item { display: flex; align-items: center; gap: 6px; color: rgba(255,255,255,0.6); font-size: 9.5px; }
    .rule-dot { width: 4px; height: 4px; border-radius: 50%; background: #22c55e; flex-shrink: 0; }
    .back-footer {
      padding: 10px 18px;
      border-top: 0.5px solid rgba(255,255,255,0.1);
      display: flex; align-items: center; justify-content: space-between;
      flex-shrink: 0; position: relative; z-index: 1;
    }
    .back-footer-left { color: rgba(255,255,255,0.4); font-size: 8.5px; }
    .back-footer-right { text-align: right; }
    .sig-label { color: rgba(255,255,255,0.35); font-size: 8px; }
    .sig-name { color: rgba(255,255,255,0.75); font-size: 10px; font-weight: 700; }
  </style>
</head>
<body>
  <div class="wrapper">
    <!-- FRONT -->
    <div class="card front">
      <div class="front-header">
        <div class="header-top">
          <div class="logo-box">${pgLogoHtml}</div>
          <div class="pg-title-wrap">
            <div class="pg-title">${displayPgName}</div>
            <div class="pg-sub">Tenant Identification Card</div>
          </div>
          <div class="active-badge">● ACTIVE</div>
        </div>
        <div class="id-card-label"><div class="id-card-label-dot"></div><span class="id-card-label-text">Official ID Card</span></div>
      </div>
      <div class="front-body">
        <div class="photo-ring">
          <div class="photo-inner">
            ${photoUrl ? `<img src="${photoUrl}" alt="${tenant.name}" />` : '<div class="photo-placeholder">👤</div>'}
          </div>
        </div>
        <div class="tenant-name">${tenant.name}</div>
        <div class="tenant-occ">${tenant.occupation || "Resident"}</div>
        <div class="details-grid">
          <div class="detail-item accent">
            <div class="detail-label">Tenant ID</div>
            <div class="detail-value blue">#${tenantId}</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Status</div>
            <div class="detail-value" style="color:#15803d">✓ Verified</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Mobile</div>
            <div class="detail-value">${tenant.phone}</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Check-In</div>
            <div class="detail-value">${issuedOn}</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Valid Until</div>
            <div class="detail-value">${validUntil}</div>
          </div>
          <div class="detail-item full">
            <div class="detail-label">Aadhaar</div>
            <div class="detail-value">${aadhaarFmt}</div>
          </div>
        </div>
      </div>
    </div>

    <!-- BACK -->
    <div class="card back">
      <div class="accent-bar"></div>
      <div class="back-header">
        <div>
          <div class="back-title">${displayPgName}</div>
          <div class="back-sub">Tenant ID — Reverse Side</div>
        </div>
        <div class="logo-box" style="width:32px;height:32px;border-radius:8px">
          ${pgLogoHtml}
        </div>
      </div>
      <div class="back-body">
        <div>
          <div class="back-section-title">Quick Verify</div>
          <div class="qr-row">
            <div class="qr-box"><div class="qr-placeholder">QR CODE</div></div>
            <div class="qr-info">
              <div class="qr-title">Scan to Verify</div>
              <div class="qr-detail">
                ${tenant.name}<br/>
                ID: #${tenantId}<br/>
                ${displayPgName}<br/>
                Ph: ${tenant.phone}
              </div>
            </div>
          </div>
        </div>
        <div>
          <div class="back-section-title">Tenant Details</div>
          <div class="back-info-grid">
            <div class="back-info-item full">
              <div class="back-info-label">Home Address</div>
              <div class="back-info-value">${tenant.address || tenant.permanent_address || "—"}</div>
            </div>
            <div class="back-info-item">
              <div class="back-info-label">Alt. Contact</div>
              <div class="back-info-value">${tenant.altPhone || "—"}</div>
            </div>
            <div class="back-info-item">
              <div class="back-info-label">Email</div>
              <div class="back-info-value" style="font-size:9.5px">${tenant.email || "—"}</div>
            </div>
          </div>
        </div>
        <div>
          <div class="back-section-title">Card Rules</div>
          <div class="rules-list">
            <div class="rule-item"><div class="rule-dot"></div>Must be carried within premises at all times</div>
            <div class="rule-item"><div class="rule-dot"></div>This card is strictly non-transferable</div>
            <div class="rule-item"><div class="rule-dot"></div>Report loss or damage to manager immediately</div>
            <div class="rule-item"><div class="rule-dot"></div>Invalid if lamination is removed or card is defaced</div>
          </div>
        </div>
      </div>
      <div class="back-footer">
      <div class="back-footer-left">
        <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px">
          ${gysLogoSvg}
          <span style="font-weight:700;color:rgba(255,255,255,0.7)">GetYourStay</span>
        </div>
        Issued: ${issuedOn}<br/>
        Valid Until: ${validUntil}
      </div>
        <div class="back-footer-right">
          <div class="sig-label">Authorised by</div>
          <div class="sig-name">${displayPgName} Management</div>
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;
};

export default function IdCardGeneratorScreen({ route, navigation }) {
  const preSelectedTenant = route.params?.tenant;
  const [tenant, setTenant] = useState(null);
  const [tenantList, setTenantList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [generating, setGenerating] = useState(false);
  const [showTenantModal, setShowTenantModal] = useState(false);
  const [modalSearch, setModalSearch] = useState("");
  const [pgName, setPgName] = useState("");
  const [pgLogo, setPgLogo] = useState("");
  const [webviewLoading, setWebviewLoading] = useState(false);
  const webViewRef = useRef(null);

  useEffect(() => {
    const loadPG = async () => {
      try {
        const pgId = await getPgId();
        const storedPGs = await AsyncStorage.getItem("pgs");
        if (storedPGs) {
          const pgs = safeParse(storedPGs, []);
          const current = pgs.find((p) => p._id === pgId) || pgs[0];
          setPgName(current?.name || "");
          setPgLogo(current?.logo || "");
        }
      } catch (err) {
        console.log("Load PG error:", err);
      }
    };
    loadPG();
  }, []);

  const loadTenants = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await API.get(`/tenants?status=active&limit=1000&t=${Date.now()}`, {
        timeout: 30000,
      });
      const list = res?.data?.data || res?.data || [];
      const normalizedList = Array.isArray(list) ? list : [];
      setTenantList(normalizedList);

      // Auto-select tenant when navigated from Tenant Documents
      if (preSelectedTenant?._id) {
        const matched = normalizedList.find(
          (t) =>
            t._id === preSelectedTenant._id ||
            t.id === preSelectedTenant._id ||
            t._id === preSelectedTenant.id ||
            t.id === preSelectedTenant.id,
        );
        if (matched) {
          setTenant(matched);
        } else {
          setError("Selected tenant is not active or not found");
        }
      } else if (normalizedList.length === 0) {
        setError("No active tenants found");
      }
    } catch (err) {
      console.log("Load tenants error:", err?.message);
      setError("Failed to load tenants. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const openTenantModal = () => {
    setShowTenantModal(true);
    setModalSearch("");
    if (tenantList.length === 0) {
      loadTenants();
    }
  };

  const selectTenant = (selected) => {
    setTenant(selected);
    setShowTenantModal(false);
    setError("");
  };

  const clearTenant = () => {
    setTenant(null);
    setTenantList([]);
    setError("");
    setModalSearch("");
  };

  const filteredTenants = tenantList.filter((t) => {
    const q = modalSearch.toLowerCase();
    return (
      t.name?.toLowerCase().includes(q) ||
      t.phone?.includes(q) ||
      t.roomNumber?.toLowerCase().includes(q)
    );
  });

  const renderTenantItem = ({ item }) => (
    <TouchableOpacity
      style={styles.modalItem}
      onPress={() => selectTenant(item)}
      activeOpacity={0.8}
    >
      <View style={styles.modalAvatar}>
        <Ionicons name="person-outline" size={20} color="#1a1a4e" />
      </View>
      <View style={styles.modalItemContent}>
        <Text style={[styles.modalItemName, F.semibold]} numberOfLines={1}>
          {item.name}
        </Text>
        <Text style={[styles.modalItemSub, F.regular]} numberOfLines={1}>
          {item.phone} {item.roomNumber ? `• Room ${item.roomNumber}` : ""}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={16} color="#D1D5DB" />
    </TouchableOpacity>
  );

  const handlePrint = async () => {
    if (!tenant) return;
    try {
      setGenerating(true);
      const html = generateIdCardHtml(tenant, pgName, pgLogo);
      await Print.printAsync({ html });
    } catch (err) {
      console.log("Print error:", err);
    } finally {
      setGenerating(false);
    }
  };

  const handleShare = async () => {
    if (!tenant) return;
    try {
      setGenerating(true);
      const html = generateIdCardHtml(tenant, pgName, pgLogo);
      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri);
    } catch (err) {
      console.log("Share error:", err);
    } finally {
      setGenerating(false);
    }
  };

  const htmlContent = tenant ? generateIdCardHtml(tenant, pgName, pgLogo) : "";

  return (
    <AppLayout
      title="ID Card Generator"
      showBack
      navigation={navigation}
      hideBottom
    >
      <ScrollView
        style={styles.container}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {/* Tenant Selector */}
        <View style={styles.searchCard}>
          <Text style={[styles.sectionLabel, F.semibold]}>Select Tenant</Text>

          <TouchableOpacity
            style={styles.selectorBox}
            onPress={openTenantModal}
            activeOpacity={0.85}
          >
            <Ionicons name="person-outline" size={20} color="#9CA3AF" />
            <Text
              style={[
                styles.selectorText,
                F.regular,
                tenant && { color: "#111827" },
              ]}
              numberOfLines={1}
            >
              {tenant ? `${tenant.name} - ${tenant.phone}` : "Choose an active tenant"}
            </Text>
            <Ionicons name="chevron-down" size={18} color="#9CA3AF" />
          </TouchableOpacity>

          {tenant && (
            <TouchableOpacity style={styles.clearLink} onPress={clearTenant} activeOpacity={0.8}>
              <Text style={[styles.clearLinkText, F.medium]}>Clear selection</Text>
            </TouchableOpacity>
          )}

          {error ? <Text style={[styles.errorText, F.medium]}>{error}</Text> : null}
        </View>

        {/* Preview */}
        {tenant && (
          <View style={styles.previewSection}>
            <View style={styles.actionRow}>
              <TouchableOpacity
                style={[styles.actionBtn, styles.primaryAction]}
                onPress={handlePrint}
                disabled={generating}
                activeOpacity={0.85}
              >
                <Ionicons name="print-outline" size={16} color="#fff" />
                <Text style={[styles.actionBtnText, F.semibold]}>
                  {generating ? "Generating..." : "Print ID Card"}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionBtn, styles.secondaryAction]}
                onPress={handleShare}
                disabled={generating}
                activeOpacity={0.85}
              >
                <Ionicons name="share-outline" size={16} color="#1a1a4e" />
                <Text style={[styles.actionBtnText, F.semibold, { color: "#1a1a4e" }]}>
                  Share
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.webviewContainer}>
              {webviewLoading && (
                <View style={styles.webviewLoader}>
                  <ActivityIndicator size="large" color="#1a1a4e" />
                  <Text style={[styles.webviewLoaderText, F.medium]}>
                    Generating ID card...
                  </Text>
                </View>
              )}
              <WebView
                ref={webViewRef}
                originWhitelist={["*"]}
                source={{ html: htmlContent }}
                style={styles.webview}
                scrollEnabled={true}
                bounces={false}
                showsVerticalScrollIndicator={false}
                onLoadStart={() => setWebviewLoading(true)}
                onLoadEnd={() => setWebviewLoading(false)}
              />
            </View>

            <TouchableOpacity style={styles.searchAgainBtn} onPress={clearTenant} activeOpacity={0.8}>
              <Ionicons name="refresh-outline" size={16} color="#6B7280" />
              <Text style={[styles.searchAgainText, F.semibold]}>Generate Another</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* Tenant Selection Modal */}
      <Modal
        visible={showTenantModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowTenantModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, F.bold]}>Select Active Tenant</Text>
              <TouchableOpacity
                onPress={() => setShowTenantModal(false)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <View style={styles.modalSearchBox}>
              <Ionicons name="search-outline" size={18} color="#9CA3AF" />
              <TextInput
                style={[styles.modalSearchInput, F.regular]}
                placeholder="Filter by name, phone, or room"
                value={modalSearch}
                onChangeText={setModalSearch}
                autoCapitalize="none"
              />
              {modalSearch !== "" && (
                <TouchableOpacity onPress={() => setModalSearch("")}>
                  <Ionicons name="close-circle" size={18} color="#9CA3AF" />
                </TouchableOpacity>
              )}
            </View>

            {loading ? (
              <View style={styles.modalLoader}>
                <ActivityIndicator size="large" color="#1a1a4e" />
              </View>
            ) : (
              <FlatList
                data={filteredTenants}
                keyExtractor={(item) => item._id}
                renderItem={renderTenantItem}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.modalList}
                ListEmptyComponent={
                  <View style={styles.modalEmpty}>
                    <Ionicons name="people-outline" size={40} color="#D1D5DB" />
                    <Text style={[styles.modalEmptyText, F.semibold]}>
                      {tenantList.length === 0
                        ? "No active tenants found"
                        : "No matching tenants"}
                    </Text>
                  </View>
                }
              />
            )}
          </View>
        </View>
      </Modal>
    </AppLayout>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 36,
  },
  searchCard: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
    borderWidth: 0.5,
    borderColor: "#F3F4F6",
  },
  sectionLabel: {
    fontSize: 13,
    color: "#374151",
    marginBottom: 10,
  },
  selectorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#F9FAFB",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    paddingHorizontal: 14,
    height: 54,
  },
  selectorText: {
    flex: 1,
    fontSize: 14,
    color: "#9CA3AF",
  },
  clearLink: {
    alignSelf: "flex-start",
    marginTop: 10,
  },
  clearLinkText: {
    fontSize: 12,
    color: "#EF4444",
  },
  errorText: {
    color: "#EF4444",
    fontSize: 12,
    marginTop: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalBox: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    height: "75%",
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 30,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 17,
    color: "#111827",
  },
  modalSearchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#F9FAFB",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    paddingHorizontal: 14,
    height: 48,
    marginBottom: 12,
  },
  modalSearchInput: {
    flex: 1,
    fontSize: 14,
    color: "#111827",
    height: "100%",
  },
  modalLoader: {
    paddingVertical: 40,
    alignItems: "center",
  },
  modalList: {
    paddingBottom: 20,
  },
  modalItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: "#F3F4F6",
  },
  modalAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#EFF6FF",
    alignItems: "center",
    justifyContent: "center",
  },
  modalItemContent: {
    flex: 1,
  },
  modalItemName: {
    fontSize: 14,
    color: "#111827",
  },
  modalItemSub: {
    fontSize: 12,
    color: "#9CA3AF",
    marginTop: 2,
  },
  modalEmpty: {
    paddingVertical: 50,
    alignItems: "center",
  },
  modalEmptyText: {
    fontSize: 14,
    color: "#6B7280",
    marginTop: 12,
  },
  previewSection: {
    alignItems: "center",
  },
  actionRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 16,
    width: "100%",
  },
  actionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
  },
  primaryAction: {
    backgroundColor: "#1a1a4e",
  },
  secondaryAction: {
    backgroundColor: "#E0E7FF",
  },
  actionBtnText: {
    color: "#fff",
    fontSize: 13,
  },
  webviewContainer: {
    width: SCREEN_WIDTH - 32,
    height: 680,
    borderRadius: 20,
    overflow: "hidden",
    backgroundColor: "#fff",
    borderWidth: 0.5,
    borderColor: "#E5E7EB",
  },
  webview: {
    flex: 1,
    backgroundColor: "transparent",
  },
  webviewLoader: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 10,
  },
  webviewLoaderText: {
    marginTop: 12,
    color: "#6B7280",
    fontSize: 13,
  },
  searchAgainBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: 16,
    paddingVertical: 10,
    paddingHorizontal: 16,
    backgroundColor: "#F3F4F6",
    borderRadius: 12,
  },
  searchAgainText: {
    fontSize: 13,
    color: "#6B7280",
  },
});
