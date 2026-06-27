import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Modal,
  FlatList,
  TextInput,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import AppLayout from "../../layout/AppLayout";
import API from "../../services/api";

const F = {
  regular: { fontFamily: "Poppins_400Regular" },
  medium: { fontFamily: "Poppins_500Medium" },
  semibold: { fontFamily: "Poppins_600SemiBold" },
  bold: { fontFamily: "Poppins_700Bold" },
};

const DOCUMENT_TYPES = [
  {
    key: "rentAgreement",
    label: "Rent Agreement",
    icon: "document-text-outline",
    screen: "RentAgreement",
    color: "#0c2461",
    bg: "#E0E7FF",
  },
  {
    key: "idCard",
    label: "ID Card",
    icon: "id-card-outline",
    screen: "IdCardGenerator",
    color: "#0c2461",
    bg: "#E0E7FF",
  },
  {
    key: "applicationForm",
    label: "Application Form",
    icon: "newspaper-outline",
    screen: "TenantApplicationForm",
    color: "#0c2461",
    bg: "#E0E7FF",
  },
];

export default function TenantDocumentsScreen({ navigation }) {
  const [tenantList, setTenantList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedTenant, setSelectedTenant] = useState(null);
  const [showDocTypeModal, setShowDocTypeModal] = useState(false);

  useEffect(() => {
    loadTenants();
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
      if (normalizedList.length === 0) {
        setError("No active tenants found");
      }
    } catch (err) {
      console.log("Load tenants error:", err?.message);
      setError("Failed to load tenants. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const filteredTenants = tenantList.filter((t) => {
    const q = search.toLowerCase();
    return (
      t.name?.toLowerCase().includes(q) ||
      t.phone?.includes(q) ||
      t.roomNumber?.toLowerCase().includes(q) ||
      t.room_number?.toLowerCase().includes(q)
    );
  });

  const handleSelectTenant = (tenant) => {
    setSelectedTenant(tenant);
    setShowDocTypeModal(true);
  };

  const handleSelectDocType = (docType) => {
    setShowDocTypeModal(false);
    if (!selectedTenant) return;
    navigation.navigate(docType.screen, { tenant: selectedTenant });
  };

  const renderTenantItem = ({ item }) => (
    <TouchableOpacity
      style={styles.tenantItem}
      onPress={() => handleSelectTenant(item)}
      activeOpacity={0.8}
    >
      <View style={styles.tenantAvatar}>
        <Ionicons name="person-outline" size={20} color="#0c2461" />
      </View>
      <View style={styles.tenantItemContent}>
        <Text style={[styles.tenantItemName, F.semibold]} numberOfLines={1}>
          {item.name || item.tenantName}
        </Text>
        <Text style={[styles.tenantItemSub, F.regular]} numberOfLines={1}>
          {item.phone}
          {item.roomNumber ? `  •  Room ${item.roomNumber}` : ""}
          {item.room_number ? `  •  Room ${item.room_number}` : ""}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={16} color="#D1D5DB" />
    </TouchableOpacity>
  );

  return (
    <AppLayout
      title="Tenant Documents"
      showBack
      navigation={navigation}
      hideBottom
    >
      <View style={styles.container}>
        <Text style={[styles.subtitle, F.medium]}>
          Select a tenant to generate rent agreement, ID card, or application form.
        </Text>

        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={18} color="#9CA3AF" />
          <TextInput
            style={[styles.searchInput, F.regular]}
            placeholder="Search by name, phone, or room"
            value={search}
            onChangeText={setSearch}
            autoCapitalize="none"
          />
          {search !== "" && (
            <TouchableOpacity onPress={() => setSearch("")}>
              <Ionicons name="close-circle" size={18} color="#9CA3AF" />
            </TouchableOpacity>
          )}
        </View>

        {error ? (
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle-outline" size={20} color="#EF4444" />
            <Text style={[styles.errorText, F.medium]}>{error}</Text>
          </View>
        ) : null}

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color="#0c2461" />
            <Text style={[styles.loadingText, F.medium]}>Loading tenants...</Text>
          </View>
        ) : (
          <FlatList
            data={filteredTenants}
            keyExtractor={(item) => item._id || item.id}
            renderItem={renderTenantItem}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.list}
            ListEmptyComponent={
              <View style={styles.empty}>
                <Ionicons name="people-outline" size={48} color="#D1D5DB" />
                <Text style={[styles.emptyText, F.semibold]}>
                  {tenantList.length === 0
                    ? "No active tenants found"
                    : "No matching tenants"}
                </Text>
              </View>
            }
          />
        )}
      </View>

      {/* Document Type Selection Modal */}
      <Modal
        visible={showDocTypeModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDocTypeModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={[styles.modalTitle, F.bold]}>Generate Document</Text>
                <Text style={[styles.modalSubtitle, F.regular]} numberOfLines={1}>
                  for {selectedTenant?.name || selectedTenant?.tenantName || "tenant"}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setShowDocTypeModal(false)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <View style={styles.docTypeList}>
              {DOCUMENT_TYPES.map((doc) => (
                <TouchableOpacity
                  key={doc.key}
                  style={styles.docTypeItem}
                  onPress={() => handleSelectDocType(doc)}
                  activeOpacity={0.8}
                >
                  <View
                    style={[styles.docTypeIconBox, { backgroundColor: doc.bg }]}
                  >
                    <Ionicons name={doc.icon} size={22} color={doc.color} />
                  </View>
                  <Text style={[styles.docTypeLabel, F.semibold]}>
                    {doc.label}
                  </Text>
                  <Ionicons name="chevron-forward" size={16} color="#D1D5DB" />
                </TouchableOpacity>
              ))}
            </View>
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
  subtitle: {
    fontSize: 13,
    color: "#6B7280",
    marginBottom: 16,
    lineHeight: 19,
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#fff",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    paddingHorizontal: 14,
    height: 52,
    marginBottom: 16,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: "#111827",
    height: "100%",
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
  list: {
    paddingBottom: 20,
  },
  tenantItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    borderWidth: 0.5,
    borderColor: "#F3F4F6",
  },
  tenantAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#EFF6FF",
    alignItems: "center",
    justifyContent: "center",
  },
  tenantItemContent: {
    flex: 1,
  },
  tenantItemName: {
    fontSize: 14,
    color: "#111827",
  },
  tenantItemSub: {
    fontSize: 12,
    color: "#9CA3AF",
    marginTop: 2,
  },
  empty: {
    paddingVertical: 60,
    alignItems: "center",
  },
  emptyText: {
    fontSize: 14,
    color: "#6B7280",
    marginTop: 12,
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#FFF5F5",
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    color: "#EF4444",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalBox: {
    backgroundColor: "#fff",
    borderRadius: 24,
    width: "100%",
    maxWidth: 340,
    padding: 20,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 18,
  },
  modalTitle: {
    fontSize: 17,
    color: "#111827",
  },
  modalSubtitle: {
    fontSize: 12,
    color: "#9CA3AF",
    marginTop: 2,
    maxWidth: 220,
  },
  docTypeList: {
    gap: 10,
  },
  docTypeItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#F9FAFB",
    borderRadius: 16,
    padding: 14,
    borderWidth: 0.5,
    borderColor: "#F3F4F6",
  },
  docTypeIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  docTypeLabel: {
    flex: 1,
    fontSize: 14,
    color: "#111827",
  },
});
