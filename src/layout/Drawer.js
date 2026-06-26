import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Modal,
  Image,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { safeParse } from "../helper/safeParse";
import Svg, {
  Defs,
  LinearGradient as SvgGrad,
  Stop,
  Rect,
  Polygon,
  Text as SvgText,
  ClipPath,
} from "react-native-svg";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { clearTokens } from "../services/tokenService";
import { useLanguage } from "../i18n/LanguageContext";
import { Linking } from "react-native";
import API from "../services/api";
import { getPgId } from "../helper/pgHelper";
const F = {
  regular: { fontFamily: "Poppins_400Regular" },
  medium: { fontFamily: "Poppins_500Medium" },
  semibold: { fontFamily: "Poppins_600SemiBold" },
  bold: { fontFamily: "Poppins_700Bold" },
  extrabold: { fontFamily: "Poppins_800ExtraBold" },
};

const HERO = ["#1a1a4e", "#2d2d7e", "#1e3a8a"];

/* ─── Inline PGHub Logo (SVG) ─── */
function PGLogo({ size = 52, borderRadius = 14 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 52 52">
      <Defs>
        <SvgGrad id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#1a1a4e" />
          <Stop offset="50%" stopColor="#2d2d7e" />
          <Stop offset="100%" stopColor="#1e3a8a" />
        </SvgGrad>
        <SvgGrad id="slash" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#22c55e" />
          <Stop offset="100%" stopColor="#15803d" />
        </SvgGrad>
        <ClipPath id="clip">
          <Rect width="52" height="52" rx={borderRadius} />
        </ClipPath>
      </Defs>
      <Rect width="52" height="52" rx={borderRadius} fill="url(#bg)" />
      <Polygon
        points="0,36 52,14 52,52 0,52"
        fill="url(#slash)"
        clipPath="url(#clip)"
        opacity="0.85"
      />
      <SvgText
        x="26"
        y="29"
        textAnchor="middle"
        dominantBaseline="middle"
        fontFamily="Poppins_800ExtraBold"
        fontWeight="800"
        fontSize="20"
        fill="white"
        letterSpacing="-1"
      >
        PG
      </SvgText>
    </Svg>
  );
}

/* ─── Small logo for header / footer ─── */
function PGLogoSmall({ size = 22 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 22 22">
      <Defs>
        <SvgGrad id="sbg" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#1a1a4e" />
          <Stop offset="100%" stopColor="#1e3a8a" />
        </SvgGrad>
        <SvgGrad id="sslash" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#22c55e" />
          <Stop offset="100%" stopColor="#15803d" />
        </SvgGrad>
        <ClipPath id="sclip">
          <Rect width="22" height="22" rx="6" />
        </ClipPath>
      </Defs>
      <Rect width="22" height="22" rx="6" fill="url(#sbg)" />
      <Polygon
        points="0,14 22,5 22,22 0,22"
        fill="url(#sslash)"
        clipPath="url(#sclip)"
        opacity="0.85"
      />
      <SvgText
        x="11"
        y="12"
        textAnchor="middle"
        dominantBaseline="middle"
        fontFamily="Poppins_800ExtraBold"
        fontWeight="800"
        fontSize="9"
        fill="white"
      >
        PG
      </SvgText>
    </Svg>
  );
}

export default function CustomDrawer({ onClose, navigation }) {
  const openLink = async (url) => {
    const supported = await Linking.canOpenURL(url);
    if (supported) {
      await Linking.openURL(url);
    } else {
      console.log("Can't open URL:", url);
    }
  };

  const { t, locale, changeLanguage, languages } = useLanguage();
  const [showPGs, setShowPGs] = useState(false);
  const [showLangModal, setShowLangModal] = useState(false);
  const [pgName, setPgName] = useState("");
  const [pgAddr, setPgAddr] = useState("");
  const [pgs, setPgs] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [walletBalance, setWalletBalance] = useState(0);
  const [walletLoading, setWalletLoading] = useState(false);

  const loadWallet = async (pgId) => {
    try {
      setWalletLoading(true);
      const id = pgId || (await getPgId());
      const res = await API.get(`/wallet/${id}`, { timeout: 30000 });
      setWalletBalance(res?.data?.data?.balance || 0);
    } catch (e) {
      console.log("Load wallet error:", e?.message);
    } finally {
      setWalletLoading(false);
    }
  };

  useEffect(() => {
    const loadPG = async () => {
      const storedPGs = await AsyncStorage.getItem("pgs");
      const currentId = await AsyncStorage.getItem("pg_id");
      if (storedPGs) {
        const parsed = safeParse(storedPGs, []);
        setPgs(parsed);
        setSelectedId(currentId);
        const current = parsed.find((p) => p._id === currentId) || parsed[0];
        setPgName(current?.name || "");
        setPgAddr(current?.address || "");
        await loadWallet(current?._id || currentId);
      }
    };
    loadPG();
  }, []);

  const handleSelectPG = async (pg) => {
    await AsyncStorage.setItem("pg_id", pg._id);
    setPgName(pg.name);
    setPgAddr(pg.address || "");
    setSelectedId(pg._id);
    setShowPGs(false);
    await loadWallet(pg._id);
  };

  const handleLogout = async () => {
    try {
      await clearTokens();
      await AsyncStorage.multiRemove(["owner", "pgs", "pg_id"]);
      navigation.navigate("Login");
    } catch (err) {
      console.log("Logout error:", err);
    }
  };

  const navigate = (screen) => {
    onClose?.();
    navigation.navigate(screen);
  };

  return (
    <ScrollView
      style={styles.drawer}
      showsVerticalScrollIndicator={false}
      bounces={false}
    >
      {/* ══════════ HEADER ══════════ */}
      <LinearGradient
        colors={HERO}
        style={styles.header}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        {/* Decorative circles */}
        <View style={styles.dec1} />
        <View style={styles.dec2} />

        {/* Top row: app logo + name + close */}
        <View style={styles.headerTopRow}>
          <View style={styles.appNameRow}>
            <PGLogoSmall size={22} />
            <Text style={[styles.appName, F.bold]}>MY Pg</Text>
          </View>
          <TouchableOpacity
            style={styles.closeBtn}
            onPress={onClose}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="close" size={18} color="#fff" />
          </TouchableOpacity>
        </View>

        {/* PG logo + info */}
        <TouchableOpacity
          onPress={() => navigation.navigate("MyProfile")}
          style={styles.pgRow}
        >
          <View style={styles.logoBg}>
            {(() => {
              const currentPG = pgs.find((p) => p._id === selectedId) || pgs[0];
              return currentPG?.logo ? (
                <Image
                  source={{ uri: currentPG.logo }}
                  style={styles.headerLogo}
                />
              ) : (
                <PGLogo size={52} borderRadius={12} />
              );
            })()}
          </View>
          <View style={styles.pgInfo}>
            <Text style={[styles.pgName, F.bold]} numberOfLines={1}>
              {pgName || "Your PG"}
            </Text>
            <View style={styles.pgStatusRow}>
              <View style={styles.activeDot} />
              <Text style={[styles.activeText, F.medium]}>Active</Text>
            </View>
            <TouchableOpacity
              style={styles.walletPill}
              onPress={() => navigate("CreditHistory")}
              activeOpacity={0.8}
              disabled={walletLoading}
            >
              <Ionicons name="wallet-outline" size={10} color="#fff" />
              <Text style={[styles.walletText, F.medium]}>
                {walletLoading ? "..." : `${walletBalance} WhatsApp Credits`}
              </Text>
              <Ionicons
                name="chevron-forward-outline"
                size={10}
                color="#fff"
                style={{ marginLeft: 4 }}
              />
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </LinearGradient>
      <SectionLabel label="Switch PG" />

      <TouchableOpacity
        style={styles.pgSelector}
        onPress={() => setShowPGs(!showPGs)}
        activeOpacity={0.85}
      >
        <View style={styles.pgSelectorLeft}>
          {(() => {
            const currentPG = pgs.find((p) => p._id === selectedId) || pgs[0];
            return currentPG?.logo ? (
              <Image
                source={{ uri: currentPG.logo }}
                style={styles.pgSelectorLogo}
              />
            ) : (
              <View
                style={[styles.menuIconBox, { backgroundColor: "#F0FDF4" }]}
              >
                <Ionicons name="business-outline" size={18} color="#10B981" />
              </View>
            );
          })()}
          <Text style={[styles.pgSelectorText, F.semibold]} numberOfLines={1}>
            {pgName || "Select PG"}
          </Text>
        </View>
        <Ionicons
          name={showPGs ? "chevron-up" : "chevron-down"}
          size={16}
          color="#9CA3AF"
        />
      </TouchableOpacity>

      {showPGs && (
        <View style={styles.pgDropdown}>
          {pgs.map((pg) => {
            const isSelected = pg._id === selectedId;
            return (
              <TouchableOpacity
                key={pg._id}
                style={[styles.pgOption, isSelected && styles.pgOptionActive]}
                onPress={() => handleSelectPG(pg)}
                activeOpacity={0.8}
              >
                {pg.logo ? (
                  <Image
                    source={{ uri: pg.logo }}
                    style={styles.pgOptionLogo}
                  />
                ) : (
                  <View
                    style={[
                      styles.pgOptionDot,
                      { backgroundColor: isSelected ? "#10B981" : "#D1D5DB" },
                    ]}
                  />
                )}
                <Text
                  style={[
                    styles.pgOptionText,
                    F.medium,
                    isSelected && styles.pgOptionTextActive,
                  ]}
                >
                  {pg.name}
                </Text>
                {isSelected && (
                  <Ionicons name="checkmark" size={14} color="#10B981" />
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      <Divider />

      {/* ══════════ MAIN MENU ══════════ */}
      <SectionLabel label="Main Menu" />

      <MenuItem
        icon="person-circle-outline"
        label="My Profile"
        color="#3FA9F5"
        bg="#EFF6FF"
        onPress={() => navigate("MyProfile")}
      />
      <MenuItem
        icon="cash-outline"
        label="Bank Details"
        color="#8B5CF6"
        bg="#F5F3FF"
        onPress={() => navigate("BankAccount")}
      />

      {/* ══════════ PG SWITCH ══════════ */}

      <MenuItem
        icon="pizza-outline"
        label="Food Menu"
        color="#8B5CF6"
        bg="#F5F3FF"
        onPress={() => navigate("FoodMenu")}
      />
      <MenuItem
        icon="sparkles-outline"
        label="Cleaning And Pest Control"
        color="#8B5CF6"
        bg="#F5F3FF"
        onPress={() => navigate("CoomingSoon")}
      />
      <MenuItem
        icon="camera-outline"
        label="CCTV"
        color="#8B5CF6"
        bg="#F5F3FF"
        onPress={() => navigate("CoomingSoon")}
      />
      <MenuItem
        icon="camera-outline"
        label="Expenses"
        color="#8B5CF6"
        bg="#F5F3FF"
        onPress={() => navigate("Expenses")}
      />
      <MenuItem
        icon="folder-open-outline"
        label="Tenant Documents"
        color="#1a1a4e"
        bg="#E0E7FF"
        onPress={() => navigate("TenantDocuments")}
      />
      <MenuItem
        icon="wallet-outline"
        label="WhatsApp Credits"
        color="#25D366"
        bg="#DCFCE7"
        onPress={() => navigate("CreditHistory")}
      />
      <MenuItem
        icon="globe-outline"
        label="Website"
        color="#8B5CF6"
        bg="#F5F3FF"
        onPress={() => openLink("https://owner.manageyourpg.com")}
      />

      {/* ══════════ HELP ══════════ */}
      <SectionLabel label="Help" />

      <TouchableOpacity
        style={styles.menuItem}
        onPress={() => setShowLangModal(true)}
        activeOpacity={0.8}
      >
        <View style={[styles.menuIconBox, { backgroundColor: "#EEF2FF" }]}>
          <Ionicons name="language-outline" size={19} color="#6366F1" />
        </View>
        <View style={styles.langMenuContent}>
          <Text style={[styles.menuLabel, F.semibold]}>{t("language")}</Text>
          <Text style={styles.currentLang}>
            {languages.find((l) => l.code === locale)?.nativeName || "English"}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={15} color="#D1D5DB" />
      </TouchableOpacity>

      <MenuItem
        icon="headset-outline"
        label="Support"
        color="#F59E0B"
        bg="#FFFBEB"
        onPress={() => navigate("Support")}
      />

      {/* ══════════ LOGOUT ══════════ */}
      <TouchableOpacity
        style={styles.logoutBtn}
        onPress={handleLogout}
        activeOpacity={0.85}
      >
        <View style={styles.logoutIconBox}>
          <Ionicons name="log-out-outline" size={18} color="#EF4444" />
        </View>
        <Text style={[styles.logoutText, F.semibold]}>Logout</Text>
      </TouchableOpacity>

      {/* ══════════ LANGUAGE MODAL ══════════ */}
      <Modal visible={showLangModal} transparent animationType="fade">
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowLangModal(false)}
        >
          <View style={styles.langModal}>
            <View style={styles.langModalHeader}>
              <Text style={[styles.langModalTitle, F.bold]}>
                Select Language
              </Text>
              <TouchableOpacity onPress={() => setShowLangModal(false)}>
                <Ionicons name="close" size={22} color="#374151" />
              </TouchableOpacity>
            </View>

            {languages.map((lang) => (
              <TouchableOpacity
                key={lang.code}
                style={[
                  styles.langOption,
                  locale === lang.code && styles.langOptionActive,
                ]}
                onPress={() => {
                  changeLanguage(lang.code);
                  setShowLangModal(false);
                }}
              >
                <View style={styles.langOptionLeft}>
                  <Text
                    style={[
                      styles.langOptionText,
                      F.semibold,
                      locale === lang.code && styles.langOptionTextActive,
                    ]}
                  >
                    {lang.nativeName}
                  </Text>
                  <Text style={styles.langOptionSubtext}>{lang.name}</Text>
                </View>
                {locale === lang.code && (
                  <Ionicons name="checkmark-circle" size={22} color="#10B981" />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* ══════════ FOOTER ══════════ */}
      <View style={styles.footer}>
        <View style={styles.footerLogoRow}>
          <PGLogoSmall size={20} />
          <View>
            <Text style={[styles.footerAppName, F.extrabold]}>MY PG</Text>
            <Text style={[styles.footerTagline, F.medium]}>MANAGE YOUR PG</Text>
          </View>
        </View>

        <View style={styles.footerLinks}>
          <TouchableOpacity
            onPress={() =>
              openLink("https://codextechinnovations.com/#workflow")
            }
          >
            <Text style={[styles.footerLink, F.medium]}>About Us</Text>
          </TouchableOpacity>
          <Text style={styles.footerDot}>·</Text>
          <TouchableOpacity
            onPress={() => openLink("https://manageyourpg.com/")}
          >
            <Text style={[styles.footerLink, F.medium]}>Contact Us</Text>
          </TouchableOpacity>
          <Text style={styles.footerDot}>·</Text>
          <TouchableOpacity
            onPress={() => openLink("https://getyourstay.in/privacy")}
          >
            <Text style={[styles.footerLink, F.medium]}>Privacy</Text>
          </TouchableOpacity>
          {/* <TouchableOpacity onPress={() => openLink("https://owner.manageyourpg.com/login")}><Text style={[styles.footerLink, F.medium]}>Use Our website</Text></TouchableOpacity> */}
        </View>

        <Text style={[styles.version, F.regular]}>Version 1.0.0</Text>
        <TouchableOpacity
          onPress={() => openLink("https://codextechinnovations.com/")}
          activeOpacity={0.8}
        >
          <Text style={[styles.powered, F.regular]}>
            © 2026 Codex Tech Innovations and Consultants LLP
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

/* ─── Helpers ─── */

function SectionLabel({ label }) {
  return (
    <Text style={[styles.sectionLabel, F.bold]}>{label.toUpperCase()}</Text>
  );
}

function Divider() {
  return <View style={styles.divider} />;
}

function MenuItem({ icon, label, color, bg, onPress }) {
  return (
    <TouchableOpacity
      style={styles.menuItem}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <View style={[styles.menuIconBox, { backgroundColor: bg }]}>
        <Ionicons name={icon} size={19} color={color} />
      </View>
      <Text style={[styles.menuLabel, F.semibold]}>{label}</Text>
      <Ionicons name="chevron-forward" size={15} color="#D1D5DB" />
    </TouchableOpacity>
  );
}

/* ─── Styles ─── */
const styles = StyleSheet.create({
  drawer: {
    width: 280,
    flex: 1,
    backgroundColor: "#F9FAFB",
  },

  /* Header */
  header: {
    paddingTop: 52,
    paddingBottom: 22,
    paddingHorizontal: 18,
    overflow: "hidden",
  },
  dec1: {
    position: "absolute",
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: "rgba(255,255,255,0.05)",
    top: -60,
    right: -50,
  },
  dec2: {
    position: "absolute",
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "rgba(34,197,94,0.12)",
    bottom: -30,
    left: 20,
  },
  headerTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 22,
    position: "relative",
    zIndex: 1,
  },
  appNameRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  appName: { color: "#fff", fontSize: 15, letterSpacing: -0.3 },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: "rgba(255,255,255,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },

  pgRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    position: "relative",
    zIndex: 1,
  },
  logoBg: {
    padding: 3,
    backgroundColor: "rgba(255,255,255,0.12)",
    borderRadius: 16,
  },
  headerLogo: {
    width: 52,
    height: 52,
    borderRadius: 12,
    backgroundColor: "#fff",
  },
  pgInfo: { flex: 1 },
  pgName: { color: "#fff", fontSize: 15, letterSpacing: -0.3, marginBottom: 4 },
  pgStatusRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  activeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#4ade80",
  },
  activeText: { color: "#4ade80", fontSize: 11 },
  walletPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    alignSelf: "flex-start",
    marginTop: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: "rgba(255,255,255,0.15)",
    borderRadius: 12,
  },
  walletText: { color: "#fff", fontSize: 10 },
  pgAddrText: { color: "rgba(255,255,255,0.45)", fontSize: 10 },

  /* Section label */
  sectionLabel: {
    fontSize: 9,
    letterSpacing: 1.2,
    color: "#9CA3AF",
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 8,
  },

  /* Menu item */
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 11,
    paddingHorizontal: 18,
  },
  menuIconBox: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  menuLabel: { flex: 1, fontSize: 13, color: "#111827" },

  /* Divider */
  divider: {
    height: 1,
    backgroundColor: "#F3F4F6",
    marginHorizontal: 18,
    marginVertical: 4,
  },

  /* PG selector */
  pgSelector: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginHorizontal: 18,
    paddingVertical: 10,
    paddingHorizontal: 14,
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 0.5,
    borderColor: "#E5E7EB",
  },
  pgSelectorLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  pgSelectorText: { fontSize: 13, color: "#111827", flex: 1 },
  pgSelectorLogo: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: "#F3F4F6",
  },

  /* PG dropdown */
  pgDropdown: {
    marginHorizontal: 18,
    marginTop: 6,
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 0.5,
    borderColor: "#E5E7EB",
    overflow: "hidden",
  },
  pgOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderBottomWidth: 0.5,
    borderBottomColor: "#F3F4F6",
  },
  pgOptionActive: { backgroundColor: "#F0FDF4" },
  pgOptionDot: { width: 7, height: 7, borderRadius: 4 },
  pgOptionLogo: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: "#F3F4F6",
  },
  pgOptionText: { flex: 1, fontSize: 12, color: "#374151" },
  pgOptionTextActive: { color: "#10B981" },

  /* Logout */
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 11,
    paddingHorizontal: 18,
    marginTop: 6,
  },
  logoutIconBox: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: "#FFF5F5",
    alignItems: "center",
    justifyContent: "center",
  },
  logoutText: { fontSize: 13, color: "#EF4444" },

  /* Footer */
  footer: {
    padding: 20,
    borderTopWidth: 1,
    borderColor: "#F3F4F6",
    marginTop: 10,
  },
  footerLogoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 14,
  },
  footerAppName: { fontSize: 13, color: "#1a1a4e", lineHeight: 17 },
  footerTagline: { fontSize: 8, color: "#9CA3AF", letterSpacing: 1.2 },
  footerLinks: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexWrap: "wrap",
    marginBottom: 10,
  },
  footerLink: {
    fontSize: 11,
    color: "#4B5563",
    textDecorationLine: "underline",
  },
  footerDot: { fontSize: 11, color: "#D1D5DB" },
  version: { fontSize: 10, color: "#9CA3AF", marginBottom: 3 },
  powered: { fontSize: 10, color: "#C4C9D4" },

  /* Language Menu */
  langMenuContent: { flex: 1 },
  currentLang: { fontSize: 11, color: "#9CA3AF", marginTop: 2 },

  /* Language Modal */
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  langModal: {
    backgroundColor: "#fff",
    borderRadius: 20,
    width: "100%",
    maxWidth: 320,
    overflow: "hidden",
  },
  langModalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 18,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  langModalTitle: { fontSize: 17, color: "#111827" },
  langOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderBottomWidth: 0.5,
    borderBottomColor: "#F3F4F6",
  },
  langOptionActive: { backgroundColor: "#F0FDF4" },
  langOptionLeft: { flex: 1 },
  langOptionText: { fontSize: 15, color: "#374151" },
  langOptionTextActive: { color: "#10B981" },
  langOptionSubtext: { fontSize: 12, color: "#9CA3AF", marginTop: 2 },
});
