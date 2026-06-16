import React from "react";
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Linking,
  Pressable,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { PRIMARY_GRADIENT } from "../helper/color";

const NewVersionModal = ({ info, onClose }) => {
  if (!info) return null;
  const { remote, local, storeUrl, force } = info;

  const openStore = async () => {
    try {
      const can = await Linking.canOpenURL(storeUrl);
      if (can) await Linking.openURL(storeUrl);
    } catch (err) {}
  };

  return (
    <Modal
      transparent
      visible
      animationType="fade"
      onRequestClose={() => {
        if (!force) onClose?.();
      }}
    >
      <View style={styles.overlay}>
        <View style={styles.card}>
          <LinearGradient
            colors={PRIMARY_GRADIENT}
            style={styles.header}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <Ionicons name="cloud-download" size={36} color="#fff" />
            <Text style={styles.headerTitle}>New Version Available</Text>
            <Text style={styles.headerSubtitle}>
              {remote?.versionName || "Latest"} is now live
            </Text>
          </LinearGradient>

          <View style={styles.body}>
            <View style={styles.row}>
              <View style={styles.col}>
                <Text style={styles.colLabel}>Current</Text>
                <Text style={styles.colValue}>{local?.versionName || "—"}</Text>
                <Text style={styles.colMeta}>({local?.versionCode || 0})</Text>
              </View>
              <Ionicons name="arrow-forward" size={20} color="#2d2d7e" />
              <View style={styles.col}>
                <Text style={styles.colLabel}>Latest</Text>
                <Text style={styles.colValue}>{remote?.versionName || "—"}</Text>
                <Text style={styles.colMeta}>({remote?.versionCode || 0})</Text>
              </View>
            </View>

            {remote?.releaseNotes ? (
              <View style={styles.notesBox}>
                <Text style={styles.notesTitle}>What's new</Text>
                <Text style={styles.notesText}>{remote.releaseNotes}</Text>
              </View>
            ) : null}

            {force ? (
              <View style={styles.forceBadge}>
                <Ionicons name="alert-circle" size={16} color="#b91c1c" />
                <Text style={styles.forceText}>
                  This update is required to continue
                </Text>
              </View>
            ) : null}
          </View>

          <View style={styles.actions}>
            <TouchableOpacity
              activeOpacity={0.85}
              style={[styles.updateBtn, force && styles.updateBtnFull]}
              onPress={openStore}
            >
              <Text style={styles.updateBtnText}>
                {force ? "Update Now" : "Update"}
              </Text>
            </TouchableOpacity>
            {!force ? (
              <Pressable onPress={onClose} style={styles.laterBtn}>
                <Text style={styles.laterText}>Later</Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  card: {
    width: "100%",
    maxWidth: 380,
    backgroundColor: "#fff",
    borderRadius: 20,
    overflow: "hidden",
    elevation: 12,
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
  },
  header: {
    paddingVertical: 22,
    alignItems: "center",
  },
  headerTitle: {
    color: "#fff",
    fontSize: 19,
    fontWeight: "700",
    marginTop: 8,
  },
  headerSubtitle: {
    color: "rgba(255,255,255,0.85)",
    fontSize: 13,
    marginTop: 4,
  },
  body: { padding: 18 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  col: { alignItems: "center", flex: 1 },
  colLabel: { fontSize: 11, color: "#6b7280", marginBottom: 4 },
  colValue: { fontSize: 18, fontWeight: "700", color: "#0b1660" },
  colMeta: { fontSize: 11, color: "#6b7280", marginTop: 2 },
  notesBox: {
    backgroundColor: "#f3f4f6",
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
  },
  notesTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: "#0b1660",
    marginBottom: 4,
  },
  notesText: { fontSize: 12, color: "#374151", lineHeight: 18 },
  forceBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#fee2e2",
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
    marginTop: 4,
  },
  forceText: { color: "#b91c1c", fontSize: 12, fontWeight: "600" },
  actions: {
    padding: 16,
    paddingTop: 0,
    gap: 10,
  },
  updateBtn: {
    backgroundColor: "#2d2d7e",
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: "center",
  },
  updateBtnFull: { backgroundColor: "#1e3a8a" },
  updateBtnText: { color: "#fff", fontWeight: "700", fontSize: 15 },
  laterBtn: { alignItems: "center", paddingVertical: 8 },
  laterText: { color: "#6b7280", fontSize: 14, fontWeight: "500" },
});

export default NewVersionModal;
