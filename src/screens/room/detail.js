import { showAlert } from "../../services/alertService";
import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  TextInput,
  Linking,
  Share,
  Image,
  RefreshControl,
  Modal,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect } from "@react-navigation/native";
import AppLayout from "../../layout/AppLayout";
import { PRIMARY_GRADIENT } from "../../helper/color";
import API from "../../services/api";

const F = {
  regular: { fontFamily: "Poppins_400Regular" },
  medium: { fontFamily: "Poppins_500Medium" },
  semibold: { fontFamily: "Poppins_600SemiBold" },
  bold: { fontFamily: "Poppins_700Bold" },
};

const TABS = [
  { key: "tenants", label: "Room's Tenants" },
  { key: "details", label: "Room Details" },
];

const SHARING_OPTIONS = [
  { label: "Single", capacity: 1 },
  { label: "Double", capacity: 2 },
  { label: "Triple", capacity: 3 },
  { label: "Four", capacity: 4 },
  { label: "Five", capacity: 5 },
  { label: "Six", capacity: 6 },
  { label: "Seven", capacity: 7 },
  { label: "Eight", capacity: 8 },
  { label: "Nine", capacity: 9 },
];

const FLOOR_OPTIONS = [
  "Ground Floor",
  "1st Floor",
  "2nd Floor",
  "3rd Floor",
  "4th Floor",
  "5th Floor",
  "6th Floor",
  "7th Floor",
  "8th Floor",
  "9th Floor",
  "10th Floor",
];

export default function RoomDetailsScreen({ route, navigation }) {
  const { id } = route.params;
  const [activeTab, setActiveTab] = useState("Rooms");
  const [screenTab, setScreenTab] = useState("tenants");
  const [room, setRoom] = useState(null);
  const [tenants, setTenants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [detailsExpanded, setDetailsExpanded] = useState(true);
  const [editForm, setEditForm] = useState({});
  const [refreshing, setRefreshing] = useState(false);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    navigation.navigate(tab);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadRoomDetails();
    setRefreshing(false);
  };

  const loadRoomDetails = async () => {
    if (!id) {
      showAlert("Error", "Room ID is missing");
      navigation.goBack();
      return;
    }
    try {
      setLoading(true);
      const res = await API.get(`/rooms/${id}`);
      let responseData = res;
      if (res && res.data) responseData = res.data;
      if (responseData && responseData.data) responseData = responseData.data;

      const r = responseData.room || responseData;
      const t = responseData.tenants || [];
      setRoom(r);
      setTenants(t);
      setEditForm({
        roomNumber: r.roomNumber || r.room_number || "",
        unitType: (r.unitType || "ROOM").toUpperCase(),
        floor: r.floor || "Ground Floor",
        type: capitalize(r.type || r.roomType || "single"),
        capacity: String(r.capacity || 1),
        rentPerBed: String(
          r.rentPerBed || r.rent_per_bed || r.monthlyRent || 0,
        ),
        dailyRent: String(r.dailyRent || 0),
      });
    } catch (e) {
      console.log("Error loading room details:", e);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadRoomDetails();
    }, [id]),
  );

  const capitalize = (s) => {
    if (!s) return "";
    return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
  };

  const formatCurrency = (amount) => {
    return `₹${Number(amount || 0).toLocaleString("en-IN")}`;
  };

  const handleCall = (phone) => {
    if (!phone) return;
    Linking.openURL(`tel:${phone}`);
  };

  const handleWhatsApp = (phone) => {
    if (!phone) return;
    const clean = phone.replace(/\D/g, "");
    const url = `https://wa.me/+91${clean}`;
    Linking.openURL(url).catch(() =>
      showAlert("Error", "Could not open WhatsApp"),
    );
  };

  const handleShareRoom = async () => {
    try {
      await Share.share({
        message: `Room ${room?.roomNumber || room?.room_number} - ${room?.type} sharing, ${formatCurrency(room?.rentPerBed || room?.rent_per_bed)}/bed`,
      });
    } catch (e) {
      console.log("Share error:", e);
    }
  };

  const filteredTenants = tenants.filter((t) => {
    const term = search.toLowerCase();
    return (
      (t.name || "").toLowerCase().includes(term) ||
      (t.phone || "").includes(term)
    );
  });

  const handleSaveRoom = async () => {
    try {
      setSaving(true);
      const selected = SHARING_OPTIONS.find((s) => s.label === editForm.type);
      const payload = {
        roomNumber: editForm.roomNumber.trim(),
        floor: editForm.floor,
        type: editForm.type.toLowerCase(),
        roomType: editForm.type.toLowerCase(),
        capacity: selected
          ? selected.capacity
          : parseInt(editForm.capacity) || 1,
        rentPerBed: parseFloat(editForm.rentPerBed) || 0,
        dailyRent: parseFloat(editForm.dailyRent) || 0,
      };

      await API.put(`/rooms/${id}`, payload);
      setIsEditing(false);
      loadRoomDetails();
      showAlert("Success", "Room details updated");
    } catch (e) {
      console.log("Save room error:", e);
      showAlert("Error", "Failed to update room details");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    const r = room;
    setEditForm({
      roomNumber: r.roomNumber || r.room_number || "",
      unitType: (r.unitType || "ROOM").toUpperCase(),
      floor: r.floor || "Ground Floor",
      type: capitalize(r.type || r.roomType || "single"),
      capacity: String(r.capacity || 1),
      rentPerBed: String(r.rentPerBed || r.rent_per_bed || r.monthlyRent || 0),
      dailyRent: String(r.dailyRent || 0),
    });
    setIsEditing(false);
  };

  const markRoomVacant = async () => {
    showAlert("Confirm", "This will mark all tenants as left. Continue?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Yes",
        onPress: async () => {
          try {
            for (const tenant of tenants) {
              await API.patch(`/tenants/${tenant._id || tenant.id}/status`, {
                status: "left",
              });
            }
            loadRoomDetails();
          } catch (e) {
            showAlert("Error", "Failed to update tenants");
          }
        },
      },
    ]);
  };

  if (loading) {
    return (
      <AppLayout
        title="Room Details"
        activeTab={activeTab}
        onTabChange={handleTabChange}
        showBack={true}
        navigation={navigation}
      >
        <View
          style={{ flex: 1, justifyContent: "center", alignItems: "center" }}
        >
          <ActivityIndicator size="large" color="#0c2461" />
        </View>
      </AppLayout>
    );
  }

  if (!room) return null;

  const capacity = room.capacity || 0;
  const occupied = tenants.length;

  const renderTabs = () => (
    <View style={styles.tabBar}>
      {TABS.map((t) => (
        <TouchableOpacity
          key={t.key}
          style={[styles.tabItem, screenTab === t.key && styles.tabItemActive]}
          onPress={() => setScreenTab(t.key)}
          activeOpacity={0.8}
        >
          <Text
            style={[
              styles.tabText,
              screenTab === t.key && styles.tabTextActive,
              F.semibold,
            ]}
          >
            {t.label}
          </Text>
          {screenTab === t.key && <View style={styles.tabIndicator} />}
        </TouchableOpacity>
      ))}
    </View>
  );

  const renderTenantsTab = () => (
    <>
      <View style={styles.searchBar}>
        <Ionicons name="search-outline" size={18} color="#9CA3AF" />
        <TextInput
          style={[styles.searchInput, F.regular]}
          placeholder="Type to search tenants"
          placeholderTextColor="#9CA3AF"
          value={search}
          onChangeText={setSearch}
        />
      </View>

      <View style={styles.countPill}>
        <Ionicons name="people-outline" size={14} color="#0c2461" />
        <Text style={[styles.countPillText, F.semibold]}>
          {filteredTenants.length} Current Tenants
        </Text>
      </View>

      {filteredTenants.map((t) => (
        <View style={styles.tenantCard} key={t._id || t.id}>
          <View style={styles.tenantTopRow}>
            <View style={styles.tenantLeft}>
              {t.userPhoto ? (
                <Image
                  source={{ uri: t.userPhoto }}
                  style={styles.tenantPhoto}
                />
              ) : (
                <View style={styles.tenantAvatar}>
                  <Text style={[styles.avatarText, F.bold]}>
                    {(t.name || "").slice(0, 2).toUpperCase()}
                  </Text>
                </View>
              )}
              <View style={styles.tenantInfo}>
                <View style={styles.nameRow}>
                  <Text style={[styles.tenantName, F.bold]} numberOfLines={1}>
                    {t.name || t.tenantName}
                  </Text>
                  {(t.dues || 0) > 0 && (
                    <Ionicons name="alert-circle" size={16} color="#F97316" />
                  )}
                </View>
                <Text style={[styles.tenantRent, F.medium]}>
                  Rent: {formatCurrency(t.monthlyRent)}/
                  {capitalize(t.stayType || "monthly")}
                </Text>
              </View>
            </View>
            <View style={styles.actionBtns}>
              <TouchableOpacity
                style={[styles.iconBtn, { backgroundColor: "#FFF7ED" }]}
                onPress={() => handleCall(t.phone)}
              >
                <Ionicons name="call-outline" size={18} color="#F97316" />
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.iconBtn, { backgroundColor: "#F0FDF4" }]}
                onPress={() => handleWhatsApp(t.phone)}
              >
                <Ionicons name="logo-whatsapp" size={18} color="#16A34A" />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.duesRow}>
            <View style={styles.duesLabel}>
              <Text style={[styles.duesText, F.semibold]}>
                Dues: {formatCurrency(t.dues)}
              </Text>
              <Ionicons
                name="open-outline"
                size={16}
                color="#0c2461"
                style={{ marginLeft: 4 }}
              />
            </View>
            <TouchableOpacity
              style={styles.duesBtn}
              onPress={() =>
                navigation.navigate("AddPayment", { tenantId: t._id || t.id })
              }
            >
              <Ionicons name="add" size={16} color="#0c2461" />
              <Text style={[styles.duesBtnText, F.semibold]}>Dues</Text>
            </TouchableOpacity>
          </View>
        </View>
      ))}
    </>
  );

  const renderDetailsTab = () => {
    const sharingLabel = editForm.type;
    const bedIcons = [];
    for (let i = 0; i < Math.min(capacity, 9); i++) {
      const occupiedBed = i < occupied;
      bedIcons.push(
        <View
          key={i}
          style={[
            styles.bedIconBox,
            occupiedBed ? styles.bedOccupied : styles.bedVacant,
          ]}
        >
          <Ionicons
            name="bed"
            size={18}
            color={occupiedBed ? "#fff" : "#EF4444"}
          />
        </View>,
      );
    }

    return (
      <>
        <View style={styles.infoCard}>
          <View style={styles.infoHeader}>
            <View style={{ flex: 1, marginRight: 12 }}>
              <Text style={[styles.roomName, F.bold]} numberOfLines={1}>
                Room {room.roomNumber || room.room_number}
              </Text>
              <Text style={[styles.roomMeta, F.medium]}>
                {capitalize(room.type || room.roomType || "Room")} • {capacity}{" "}
                Beds
              </Text>
            </View>
            <TouchableOpacity style={styles.shareBtn} onPress={handleShareRoom}>
              <Ionicons name="share-outline" size={14} color="#0c2461" />
              <Text style={[styles.shareText, F.semibold]}>Share</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.infoRowCompact}>
            <View style={styles.bedIconsRowCompact}>{bedIcons}</View>
            <Text style={[styles.rentCompact, F.bold]}>
              {formatCurrency(
                room.rentPerBed || room.rent_per_bed || room.monthlyRent || 0,
              )}
              /bed
            </Text>
          </View>

          <View style={styles.infoActionsRow}>
            <View style={styles.occupancyPill}>
              <Ionicons name="bed-outline" size={14} color="#0c2461" />
              <Text style={[styles.occupancyText, F.medium]}>
                {occupied}/{capacity} Occupied
              </Text>
            </View>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => navigation.navigate("AddTenent", { roomId: id })}
            >
              <LinearGradient
                colors={PRIMARY_GRADIENT}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.addTenantBtn}
              >
                <Ionicons name="add" size={16} color="#fff" />
                <Text style={[styles.addTenantText, F.semibold]}>Add Tenant</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.detailsSection}>
          <TouchableOpacity
            style={styles.detailsHeader}
            onPress={() => setDetailsExpanded(!detailsExpanded)}
            activeOpacity={0.8}
          >
            <Text style={[styles.detailsTitle, F.bold]}>
              Room Renting Details
            </Text>
            <View style={styles.detailsHeaderRight}>
              <Ionicons
                name={detailsExpanded ? "chevron-up" : "chevron-down"}
                size={20}
                color="#0c2461"
              />
            </View>
          </TouchableOpacity>

          {detailsExpanded && (
            <View style={styles.detailsBody}>
              <DetailField
                label="Room Name"
                value={editForm.roomNumber}
                edit={isEditing}
                onChange={(v) => setEditForm((p) => ({ ...p, roomNumber: v }))}
              />

              <View style={styles.fieldRow}>
                <DetailDropdown
                  label="Floor"
                  value={editForm.floor}
                  edit={isEditing}
                  options={FLOOR_OPTIONS}
                  onSelect={(v) => setEditForm((p) => ({ ...p, floor: v }))}
                />
                <DetailDropdown
                  label="Sharing Type"
                  value={`${sharingLabel} Sharing`}
                  edit={isEditing}
                  options={SHARING_OPTIONS.map((s) => `${s.label} Sharing`)}
                  onSelect={(v) => {
                    const label = v.replace(" Sharing", "");
                    const selected = SHARING_OPTIONS.find(
                      (s) => s.label === label,
                    );
                    setEditForm((p) => ({
                      ...p,
                      type: label,
                      capacity: String(selected?.capacity || 1),
                    }));
                  }}
                />
              </View>

              <View style={styles.fieldRow}>
                <DetailField
                  label="Rent/Bed"
                  value={editForm.rentPerBed}
                  edit={isEditing}
                  onChange={(v) =>
                    setEditForm((p) => ({ ...p, rentPerBed: v }))
                  }
                  prefix="₹"
                  keyboardType="numeric"
                />
                <DetailField
                  label="Daily Stay Charges"
                  value={editForm.dailyRent}
                  edit={isEditing}
                  onChange={(v) => setEditForm((p) => ({ ...p, dailyRent: v }))}
                  prefix="₹"
                  keyboardType="numeric"
                />
              </View>

              {isEditing ? (
                <View style={styles.editActions}>
                  <TouchableOpacity
                    style={styles.cancelBtn}
                    onPress={handleCancel}
                  >
                    <Text style={[styles.cancelBtnText, F.semibold]}>
                      Cancel
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={handleSaveRoom}
                    disabled={saving}
                  >
                    <LinearGradient
                      colors={PRIMARY_GRADIENT}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.saveBtn}
                    >
                      {saving ? (
                        <ActivityIndicator color="#fff" />
                      ) : (
                        <Text style={[styles.saveBtnText, F.semibold]}>Save</Text>
                      )}
                    </LinearGradient>
                  </TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => setIsEditing(true)}
                >
                  <LinearGradient
                    colors={PRIMARY_GRADIENT}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.editMainBtn}
                  >
                    <Text style={[styles.editMainBtnText, F.bold]}>Edit</Text>
                  </LinearGradient>
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>

        {occupied > 0 && (
          <TouchableOpacity style={styles.vacantBtn} onPress={markRoomVacant}>
            <Ionicons name="person-remove-outline" size={18} color="#EF4444" />
            <Text style={[styles.vacantText, F.semibold]}>
              Mark Room as Vacant
            </Text>
          </TouchableOpacity>
        )}
      </>
    );
  };

  return (
    <AppLayout
      title={`Room ${room.roomNumber || room.room_number || ""}`}
      activeTab={activeTab}
      onTabChange={handleTabChange}
      showBack={true}
      navigation={navigation}
    >
      <LinearGradient colors={PRIMARY_GRADIENT} style={styles.headerGradient}>
        <View style={styles.headerContent}>
          <Text style={[styles.headerTitle, F.bold]} numberOfLines={1}>
            Room {room.roomNumber || room.room_number}
          </Text>
          <Text style={[styles.headerSub, F.medium]}>
            {capitalize(room.type || room.roomType || "Room")} • {capacity} Beds
            • {occupied}/{capacity} Occupied
          </Text>
        </View>
      </LinearGradient>

      {renderTabs()}

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#0c2461"]}
          />
        }
      >
        {screenTab === "tenants" && renderTenantsTab()}
        {screenTab === "details" && renderDetailsTab()}
      </ScrollView>
    </AppLayout>
  );
}

/* ─── Reusable Components ─── */

function DetailField({ label, value, edit, onChange, prefix, keyboardType }) {
  return (
    <View style={styles.detailField}>
      <Text style={[styles.detailLabel, F.medium]}>{label}</Text>
      {edit ? (
        <View style={styles.detailInputWrap}>
          {prefix && <Text style={styles.detailPrefix}>{prefix}</Text>}
          <TextInput
            style={[styles.detailInput, F.regular]}
            value={value}
            onChangeText={onChange}
            keyboardType={keyboardType}
          />
        </View>
      ) : (
        <View style={styles.detailValueWrap}>
          {prefix && <Text style={styles.detailValuePrefix}>{prefix}</Text>}
          <Text style={[styles.detailValue, F.semibold]} numberOfLines={1}>
            {value || "—"}
          </Text>
        </View>
      )}
    </View>
  );
}

function DetailDropdown({ label, value, edit, options, onSelect }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={[styles.detailField, { zIndex: open ? 100 : 1 }]}>
      <Text style={[styles.detailLabel, F.medium]}>{label}</Text>
      {edit ? (
        <View>
          <TouchableOpacity
            style={styles.detailInputWrap}
            onPress={() => setOpen(!open)}
          >
            <Text style={[styles.detailInput, F.regular]} numberOfLines={1}>
              {value || "—"}
            </Text>
            <Ionicons
              name={open ? "chevron-up" : "chevron-down"}
              size={16}
              color="#6B7280"
            />
          </TouchableOpacity>

          <Modal
            visible={open}
            transparent
            animationType="fade"
            onRequestClose={() => setOpen(false)}
          >
            <TouchableOpacity
              style={styles.dropdownModalOverlay}
              activeOpacity={1}
              onPress={() => setOpen(false)}
            >
              <View style={styles.dropdownModalContent}>
                <Text style={[styles.dropdownModalTitle, F.bold]}>
                  Select {label}
                </Text>
                <ScrollView
                  showsVerticalScrollIndicator={true}
                  style={{ maxHeight: 320 }}
                >
                  {options.map((opt) => (
                    <TouchableOpacity
                      key={opt}
                      style={styles.dropdownModalItem}
                      onPress={() => {
                        onSelect(opt);
                        setOpen(false);
                      }}
                    >
                      <Text
                        style={[styles.dropdownModalItemText, F.regular]}
                        numberOfLines={1}
                      >
                        {opt}
                      </Text>
                      {value === opt && (
                        <Ionicons name="checkmark" size={18} color="#0c2461" />
                      )}
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            </TouchableOpacity>
          </Modal>
        </View>
      ) : (
        <View style={styles.detailValueWrap}>
          <Text style={[styles.detailValue, F.semibold]} numberOfLines={1}>
            {value || "—"}
          </Text>
        </View>
      )}
    </View>
  );
}

/* ─── Styles ─── */
const styles = StyleSheet.create({
  headerGradient: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 24,
  },
  headerContent: {
    alignItems: "center",
  },
  headerTitle: {
    color: "#fff",
    fontSize: 22,
    textAlign: "center",
  },
  headerSub: {
    color: "#E0E7FF",
    fontSize: 13,
    marginTop: 6,
    textAlign: "center",
  },

  container: {
    padding: 16,
    paddingBottom: 40,
  },

  /* Tabs */
  tabBar: {
    flexDirection: "row",
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 14,
    position: "relative",
  },
  tabItemActive: {
    backgroundColor: "#F9FAFB",
  },
  tabText: {
    fontSize: 13,
    color: "#6B7280",
  },
  tabTextActive: {
    color: "#0c2461",
  },
  tabIndicator: {
    position: "absolute",
    bottom: 0,
    left: "15%",
    right: "15%",
    height: 3,
    backgroundColor: "#0c2461",
    borderRadius: 2,
  },

  /* Search */
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    fontSize: 14,
    color: "#111827",
  },

  /* Count pill */
  countPill: {
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EFF6FF",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
    marginBottom: 16,
  },
  countPillText: {
    color: "#0c2461",
    fontSize: 13,
  },

  /* Tenant Card */
  tenantCard: {
    backgroundColor: "#fff",
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#F3F4F6",
  },
  tenantTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 14,
  },
  tenantLeft: {
    flexDirection: "row",
    flex: 1,
  },
  tenantAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#0c2461",
    justifyContent: "center",
    alignItems: "center",
  },
  tenantPhoto: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  avatarText: {
    color: "#fff",
    fontSize: 16,
  },
  tenantInfo: {
    marginLeft: 12,
    flex: 1,
    justifyContent: "center",
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  tenantName: {
    fontSize: 16,
    color: "#111827",
  },
  tenantRent: {
    fontSize: 12,
    color: "#6B7280",
    marginTop: 4,
  },
  actionBtns: {
    flexDirection: "row",
    gap: 8,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: "center",
    alignItems: "center",
  },

  /* Dues */
  duesRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
    paddingTop: 12,
    marginBottom: 12,
  },
  duesLabel: {
    flexDirection: "row",
    alignItems: "center",
  },
  duesText: {
    color: "#0c2461",
    fontSize: 14,
  },
  duesBtn: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#0c2461",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
    gap: 4,
  },
  duesBtnText: {
    color: "#0c2461",
    fontSize: 13,
  },

  /* Room Details Tab */
  infoCard: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#F3F4F6",
  },
  infoHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  roomName: {
    fontSize: 18,
    color: "#111827",
  },
  roomMeta: {
    fontSize: 12,
    color: "#6B7280",
    marginTop: 2,
  },
  shareBtn: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
    gap: 4,
  },
  shareText: {
    color: "#0c2461",
    fontSize: 12,
  },
  infoRowCompact: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  bedIconsRowCompact: {
    flexDirection: "row",
    gap: 6,
    flexWrap: "wrap",
    flex: 1,
    marginRight: 12,
  },
  bedIconBox: {
    width: 34,
    height: 34,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
  },
  bedOccupied: {
    backgroundColor: "#22C55E",
  },
  bedVacant: {
    backgroundColor: "#FEE2E2",
  },
  rentCompact: {
    fontSize: 16,
    color: "#111827",
  },
  infoActionsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
    paddingTop: 12,
  },
  occupancyPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F9FAFB",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 6,
  },
  occupancyText: {
    fontSize: 12,
    color: "#374151",
  },
  addTenantBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    gap: 4,
  },
  addTenantText: {
    color: "#fff",
    fontSize: 13,
  },

  /* Details Section */
  detailsSection: {
    backgroundColor: "#fff",
    borderRadius: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#F3F4F6",
    overflow: "hidden",
  },
  detailsHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
  },
  detailsTitle: {
    fontSize: 16,
    color: "#0c2461",
  },
  detailsHeaderRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  detailsBody: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  fieldRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 12,
  },
  detailField: {
    flex: 1,
    marginBottom: 12,
    position: "relative",
    zIndex: 1,
  },
  detailLabel: {
    fontSize: 11,
    color: "#9CA3AF",
    marginBottom: 6,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  detailValueWrap: {
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
  },
  detailValue: {
    fontSize: 14,
    color: "#111827",
  },
  detailValuePrefix: {
    fontSize: 14,
    color: "#111827",
    marginRight: 2,
  },
  detailInputWrap: {
    borderWidth: 1,
    borderColor: "#0c2461",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  detailInput: {
    flex: 1,
    fontSize: 14,
    color: "#111827",
    padding: 0,
  },
  detailPrefix: {
    fontSize: 14,
    color: "#111827",
    marginRight: 2,
  },
  dropdownModalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  dropdownModalContent: {
    backgroundColor: "#fff",
    borderRadius: 18,
    padding: 16,
    width: "100%",
    maxHeight: 420,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  dropdownModalTitle: {
    fontSize: 16,
    color: "#111827",
    marginBottom: 12,
    textAlign: "center",
  },
  dropdownModalItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  dropdownModalItemText: {
    fontSize: 15,
    color: "#111827",
  },

  editActions: {
    flexDirection: "row",
    gap: 12,
    marginTop: 8,
  },
  cancelBtn: {
    flex: 1,
    backgroundColor: "#F3F4F6",
    padding: 14,
    borderRadius: 14,
    alignItems: "center",
  },
  cancelBtnText: {
    color: "#374151",
    fontSize: 15,
  },
  saveBtn: {
    flex: 2,
    padding: 14,
    borderRadius: 14,
    alignItems: "center",
  },
  saveBtnText: {
    color: "#fff",
    fontSize: 15,
  },
  editMainBtn: {
    padding: 16,
    borderRadius: 14,
    alignItems: "center",
    marginTop: 8,
  },
  editMainBtnText: {
    color: "#fff",
    fontSize: 15,
  },

  /* Vacant */
  vacantBtn: {
    backgroundColor: "#FEE2E2",
    padding: 16,
    borderRadius: 14,
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
    marginBottom: 20,
  },
  vacantText: {
    color: "#EF4444",
    fontSize: 14,
  },
});
