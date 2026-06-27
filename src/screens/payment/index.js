import { showAlert } from "../../services/alertService";
import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Modal,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import * as FileSystem from "expo-file-system/legacy";
import { Linking, Share } from "react-native";
import AppLayout from "../../layout/AppLayout";
import AsyncStorage from "@react-native-async-storage/async-storage";
import API from "../../services/api";
import { getHostelId } from "../../helper/hostelHelper";
import { safeParse } from "../../helper/safeParse";
import { getHostelLogoBase64, getLogoHtml } from "../../helper/logoHelper";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const MONTHS_FULL = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const YEARS = [2023, 2024, 2025, 2026];

const getInitials = (name = "") =>
  name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");

const AVATAR_COLORS = [
  "#0c2461",
  "#10B981",
  "#F59E0B",
  "#0c2461",
  "#EF4444",
  "#EC4899",
  "#14B8A6",
  "#F97316",
];
const avatarColor = (name = "") => {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash += name.charCodeAt(i);
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
};

const getDueStatus = (year, month, rentDueDay = 1) => {
  const dueDay = Math.max(1, Math.min(31, rentDueDay || 1));
  const dueDate = new Date(year, month - 1, dueDay);
  dueDate.setHours(0, 0, 0, 0);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const diffTime = dueDate - today;
  const daysUntil = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (daysUntil > 0) {
    return { status: "DUE_IN", days: daysUntil };
  }

  if (daysUntil === 0) {
    return { status: "DUE_TODAY", days: 0 };
  }

  return { status: "OVERDUE", days: Math.abs(daysUntil) };
};

const numberToWords = (amount) => {
  if (amount === 0) return "Zero Rupees Only";
  const a = [
    "",
    "One",
    "Two",
    "Three",
    "Four",
    "Five",
    "Six",
    "Seven",
    "Eight",
    "Nine",
    "Ten",
    "Eleven",
    "Twelve",
    "Thirteen",
    "Fourteen",
    "Fifteen",
    "Sixteen",
    "Seventeen",
    "Eighteen",
    "Nineteen",
  ];
  const b = [
    "",
    "",
    "Twenty",
    "Thirty",
    "Forty",
    "Fifty",
    "Sixty",
    "Seventy",
    "Eighty",
    "Ninety",
  ];
  const inWords = (num) => {
    if (num < 20) return a[num];
    if (num < 100)
      return b[Math.floor(num / 10)] + (num % 10 ? " " + a[num % 10] : "");
    if (num < 1000)
      return (
        a[Math.floor(num / 100)] +
        " Hundred" +
        (num % 100 ? " and " + inWords(num % 100) : "")
      );
    if (num < 100000)
      return (
        inWords(Math.floor(num / 1000)) +
        " Thousand" +
        (num % 1000 ? " " + inWords(num % 1000) : "")
      );
    if (num < 10000000)
      return (
        inWords(Math.floor(num / 100000)) +
        " Lakh" +
        (num % 100000 ? " " + inWords(num % 100000) : "")
      );
    return (
      inWords(Math.floor(num / 10000000)) +
      " Crore" +
      (num % 10000000 ? " " + inWords(num % 10000000) : "")
    );
  };
  return inWords(Math.round(amount)) + " Rupees Only";
};

export default function PaymentsScreen({ navigation }) {
  const [activeTab, setActiveTab] = useState("Payments");
  const [search, setSearch] = useState("");
  const [hostelName, setHostelName] = useState("");
  const [hostelAddress, setHostelAddress] = useState("");
  const [logoHtml, setLogoHtml] = useState("");
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [stayFilter, setStayFilter] = useState("All");
  const [tenantsData, setTenantsData] = useState([]);
  const [showMonthDropdown, setShowMonthDropdown] = useState(false);
  const [showYearDropdown, setShowYearDropdown] = useState(false);
  const [pendingFilter, setPendingFilter] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [historyModal, setHistoryModal] = useState(false);
  const [selectedTenant, setSelectedTenant] = useState(null);
  const [paymentHistory, setPaymentHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const [reminderModal, setReminderModal] = useState(false);
  const [reminderTenant, setReminderTenant] = useState(null);
  const [bankAccount, setBankAccount] = useState(null);
  const [reminderLoading, setReminderLoading] = useState(false);
  const [showTenantDropdown, setShowTenantDropdown] = useState(false);

  const [loading, setLoading] = useState(true);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    navigation.navigate(tab);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    await loadHostelName();
    setRefreshing(false);
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const hostelId = await getHostelId();
      if (!hostelId) {
        setLoading(false);
        return;
      }
      let url = `/payments/summary?hostelId=${hostelId}&month=${selectedMonth}&year=${selectedYear}`;
      if (stayFilter !== "All") {
        const typeParam = stayFilter === "Daily Stay" ? "daily" : "monthly";
        url += `&stayType=${typeParam}`;
      }
      const res = await API.get(url);
      let paymentsData = [];
      if (res?.data?.data && Array.isArray(res.data.data))
        paymentsData = res.data.data;
      else if (res?.data?.tenants && Array.isArray(res.data.tenants))
        paymentsData = res.data.tenants;
      else if (res?.data && Array.isArray(res.data)) paymentsData = res.data;
      setTenantsData(paymentsData);
    } catch (e) {
      console.log("Error loading payments:", e);
      setTenantsData([]);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
      loadHostelName();
    }, [selectedMonth, selectedYear, stayFilter]),
  );

  const loadHostelName = async () => {
    const storedName = await AsyncStorage.getItem("hostels");
    const hostelId = await getHostelId();
    if (storedName) {
      const hostels = safeParse(storedName, []);
      setHostelAddress(hostels[0]?.address || "");
      setHostelName(hostels[0]?.name || "My Hostel");
    }
    const logoBase64 = await getHostelLogoBase64(hostelId);
    setLogoHtml(getLogoHtml(logoBase64, 44));
  };

  const openHistory = async (tenant) => {
    setSelectedTenant(tenant);
    setHistoryModal(true);
    setHistoryLoading(true);
    try {
      const res = await API.get(`/payments/tenant/${tenant._id || tenant.id}`);
      let data = [];
      if (res?.data && Array.isArray(res.data)) data = res.data;
      else if (res?.data?.data && Array.isArray(res.data.data))
        data = res.data.data;
      else if (res?.data?.payments && Array.isArray(res.data.payments))
        data = res.data.payments;
      setPaymentHistory(data);
    } catch (e) {
      console.log("Error loading payment history:", e);
      setPaymentHistory([]);
    } finally {
      setHistoryLoading(false);
    }
  };

  const closeHistory = () => {
    setHistoryModal(false);
    setSelectedTenant(null);
    setPaymentHistory([]);
  };

  const pendingTenants = (tenantsData || []).filter(
    (t) => (t.balance || 0) > 0 && t.status !== "moved_out" && t.status !== "left",
  );

  const openReminderModalForTenant = async (tenant) => {
    setReminderTenant(tenant);
    setReminderModal(true);
    setReminderLoading(true);
    try {
      const hostelId = await getHostelId();
      const res = await API.get(`/bank-accounts?hostelId=${hostelId}`);
      let data = res?.data?.data || res?.data || null;

      // If QR is saved as a local file URI, upload it to S3 so it can be shared
      if (data?.qrCode && !isCloudUrl(data.qrCode)) {
        try {
          const info = await FileSystem.getInfoAsync(data.qrCode);
          if (!info.exists) throw new Error("Local QR file not found");

          let targetUri = data.qrCode;
          try {
            const cacheUri = FileSystem.cacheDirectory + `reminder_qr_upload_${Date.now()}.png`;
            await FileSystem.copyAsync({ from: data.qrCode, to: cacheUri });
            targetUri = cacheUri;
          } catch (copyErr) {
            console.log("Reminder QR copy fallback skipped:", copyErr?.message);
          }

          const base64 = await FileSystem.readAsStringAsync(targetUri, {
            encoding: FileSystem.EncodingType.Base64,
          });
          const ext = data.qrCode.split("?")[0].split(".").pop()?.toLowerCase() || "png";
          const mime = ext === "jhostel" || ext === "jpeg" ? "image/jpeg" : "image/png";
          const qrBase64 = `data:${mime};base64,${base64}`;
          const uploadRes = await API.post("/bank-accounts/upload-qr", {
            qrCode: qrBase64,
            bankAccountId: data._id || data.id,
            hostelId,
          });
          const s3Url = uploadRes?.data?.qrCode || uploadRes?.data?.data?.qrCode;
          if (s3Url) {
            data = { ...data, qrCode: s3Url };
          }
        } catch (uploadErr) {
          console.log("QR upload error:", uploadErr);
        }
      }

      setBankAccount(data);
    } catch (e) {
      console.log("Load bank account error:", e);
      setBankAccount(null);
    } finally {
      setReminderLoading(false);
    }
  };

  const closeReminderModal = () => {
    setReminderModal(false);
    setReminderTenant(null);
    setBankAccount(null);
    setShowTenantDropdown(false);
  };

  const getReminderMessage = (tenant) => {
    const amount = tenant.balance || 0;
    return `Hey ${tenant.name || tenant.tenantName || "Tenant"}!\n\nPlease pay your dues of ₹ ${amount.toLocaleString("en-IN")}/-.\n\nRegards,\n${hostelName || "Your Hostel"}\npowered by GetYourStay.in`;
  };

  const isCloudUrl = (url) => {
    return url && (url.startsWith("http://") || url.startsWith("https://"));
  };

  const shareViaWhatsApp = async (tenant) => {
    if (!tenant?.phone) return;
    const message = getReminderMessage(tenant);
    const qrUrl = bankAccount?.qrCode || "";

    if (qrUrl && !isCloudUrl(qrUrl)) {
      showAlert(
        "QR Code Not Uploaded",
        "This QR code is saved locally. Please re-upload it in Bank Details to share via WhatsApp.",
      );
      return;
    }

    const fullMessage = qrUrl ? `${message}\n\nScan QR to pay:\n${qrUrl}` : message;
    const url = `whatsapp://send?phone=91${tenant.phone}&text=${encodeURIComponent(fullMessage)}`;
    const supported = await Linking.canOpenURL(url);
    if (supported) {
      await Linking.openURL(url);
    } else {
      showAlert("WhatsApp not installed", "Could not open WhatsApp.");
    }
  };

  const shareViaSMS = async (tenant) => {
    if (!tenant?.phone) return;
    const message = getReminderMessage(tenant);
    const qrUrl = bankAccount?.qrCode || "";

    if (qrUrl && !isCloudUrl(qrUrl)) {
      showAlert(
        "QR Code Not Uploaded",
        "This QR code is saved locally. Please re-upload it in Bank Details to share via SMS.",
      );
      return;
    }

    const fullMessage = qrUrl ? `${message}\n\nScan QR to pay:\n${qrUrl}` : message;
    const url = `sms:${tenant.phone}?body=${encodeURIComponent(fullMessage)}`;
    const supported = await Linking.canOpenURL(url);
    if (supported) {
      await Linking.openURL(url);
    } else {
      showAlert("SMS not available", "Could not open SMS app.");
    }
  };

  const shareReminder = async (tenant) => {
    const message = getReminderMessage(tenant);
    const qrUrl = bankAccount?.qrCode;

    if (qrUrl && !isCloudUrl(qrUrl)) {
      showAlert(
        "QR Code Not Uploaded",
        "This QR code is saved locally. Please re-upload it in Bank Details to share the image.",
      );
      return;
    }

    if (qrUrl) {
      try {
        const extension = qrUrl.split("?")[0].split(".").pop()?.toLowerCase() || "png";
        const mimeType = extension === "jhostel" || extension === "jpeg" ? "image/jpeg" : "image/png";
        const localUri = FileSystem.cacheDirectory + `reminder_qr_${Date.now()}.${extension === "jhostel" ? "jhostel" : "png"}`;
        await FileSystem.downloadAsync(qrUrl, localUri);
        await Sharing.shareAsync(localUri, {
          mimeType,
          dialogTitle: "Send Reminder",
        });
        return;
      } catch (e) {
        console.log("QR share error:", e);
      }
    }

    await Share.share({
      message,
    }, {
      dialogTitle: "Send Reminder",
    });
  };

  const deletePayment = (payment) => {
    showAlert(
      "Delete Payment",
      `Are you sure you want to delete this payment of ₹${(payment.amount || 0).toLocaleString()}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              setHistoryLoading(true);
              await API.delete(`/payments/${payment._id || payment.id}`);
              showAlert("Deleted", "Payment deleted successfully");
              await openHistory(selectedTenant);
              await loadData();
            } catch (e) {
              console.log("Error deleting payment:", e);
              showAlert("Error", "Failed to delete payment");
            } finally {
              setHistoryLoading(false);
            }
          },
        },
      ],
    );
  };

  const totalCollected = (tenantsData || []).reduce(
    (sum, t) => sum + (t.totalPaid || 0),
    0,
  );
  const totalPending = (tenantsData || []).reduce(
    (sum, t) => sum + ((t.balance || 0) > 0 ? t.balance : 0),
    0,
  );
  const paidCount = (tenantsData || []).filter(
    (t) => (t.balance || 0) <= 0,
  ).length;
  const dueCount = (tenantsData || []).filter(
    (t) => (t.balance || 0) > 0,
  ).length;

  const exportReport = async () => {
    const theme = "#0c2461";
    const themeLight = "#EEF2FF";
    const today = new Date().toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
    const rows = tenantsData
      .map(
        (t) => `
      <tr>
        <td>${t.name || t.tenantName || "—"}</td>
        <td>${t.room_number || t.roomNumber || "—"}</td>
        <td style="text-align:right;">₹${(t.totalExpected || 0).toLocaleString("en-IN")}</td>
        <td style="text-align:right;">₹${(t.totalPaid || 0).toLocaleString("en-IN")}</td>
        <td style="text-align:right; color:${(t.balance || 0) > 0 ? "#dc2626" : "#16a34a"}; font-weight:700;">₹${(t.balance || 0).toLocaleString("en-IN")}</td>
        <td style="text-align:center;">
          <span class="badge ${(t.balance || 0) > 0 ? "badge-due" : "badge-paid"}">${(t.balance || 0) > 0 ? "DUE" : "PAID"}</span>
        </td>
      </tr>`,
      )
      .join("");

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <style>
          * { box-sizing: border-box; }
          body {
            font-family: 'Helvetica', Arial, sans-serif;
            margin: 0;
            padding: 0;
            color: #1f2937;
            font-size: 12px;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .top-bar {
            background: ${theme};
            color: #fff;
            padding: 16px 28px;
            display: flex;
            align-items: center;
            gap: 14px;
          }
          .top-bar-title { font-size: 18px; font-weight: 800; }
          .top-bar-sub { font-size: 10px; color: #c7d2fe; margin-top: 2px; }
          .page { padding: 28px; max-width: 800px; margin: 0 auto; }
          .doc-title {
            text-align: center;
            color: ${theme};
            font-size: 20px;
            font-weight: 800;
            margin-bottom: 4px;
          }
          .doc-subtitle {
            text-align: center;
            color: #6b7280;
            font-size: 12px;
            margin-bottom: 20px;
          }
          .summary-grid {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 12px;
            margin-bottom: 22px;
          }
          .summary-card {
            background: ${themeLight};
            border: 1px solid #c7d2fe;
            border-radius: 10px;
            padding: 14px;
            text-align: center;
          }
          .summary-label {
            font-size: 9px;
            font-weight: 800;
            color: ${theme};
            text-transform: uppercase;
            letter-spacing: 0.8px;
            margin-bottom: 6px;
          }
          .summary-value {
            font-size: 18px;
            font-weight: 900;
            color: ${theme};
          }
          .summary-card.danger { background: #fef2f2; border-color: #fecaca; }
          .summary-card.danger .summary-label,
          .summary-card.danger .summary-value { color: #dc2626; }
          .summary-card.success { background: #f0fdf4; border-color: #bbf7d0; }
          .summary-card.success .summary-label,
          .summary-card.success .summary-value { color: #16a34a; }
          table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 18px;
            font-size: 12px;
          }
          thead tr { background: ${theme}; }
          thead th {
            color: #fff;
            text-align: left;
            padding: 10px 12px;
            font-size: 10px;
            font-weight: 800;
            letter-spacing: 0.8px;
            text-transform: uppercase;
          }
          thead th:nth-child(3), thead th:nth-child(4), thead th:nth-child(5) { text-align: right; }
          thead th:nth-child(6) { text-align: center; }
          tbody td { padding: 10px 12px; border-bottom: 1px solid #e5e7eb; color: #374151; }
          tbody td:nth-child(3), tbody td:nth-child(4), tbody td:nth-child(5) { text-align: right; }
          tbody tr:nth-child(even) { background: #f8fafc; }
          .badge {
            display: inline-block;
            padding: 3px 8px;
            border-radius: 999px;
            font-size: 9px;
            font-weight: 800;
            text-transform: uppercase;
            letter-spacing: 0.5px;
          }
          .badge-paid { background: #dcfce7; color: #16a34a; }
          .badge-due { background: #fee2e2; color: #dc2626; }
          .total-row {
            background: ${theme};
            color: #fff;
            font-weight: 800;
          }
          .total-row td { border: none; padding: 12px; }
          .total-row td:nth-child(2) { text-align: right; }
          .bottom-footer {
            background: ${theme};
            color: #fff;
            text-align: center;
            padding: 10px 28px;
            font-size: 10px;
          }
          .no-data {
            text-align: center;
            padding: 30px;
            color: #6b7280;
            font-style: italic;
          }
        </style>
      </head>
      <body>
        <div class="top-bar">
          ${logoHtml}
          <div>
            <div class="top-bar-title">${hostelName || "My Hostel"}</div>
            <div class="top-bar-sub">${hostelAddress || ""}</div>
          </div>
        </div>

        <div class="page">
          <div class="doc-title">Payment Report</div>
          <div class="doc-subtitle">${stayFilter === "All" ? "All Tenants" : stayFilter} &nbsp;·&nbsp; ${MONTHS_FULL[selectedMonth - 1]} ${selectedYear} &nbsp;·&nbsp; Generated on ${today}</div>

          <div class="summary-grid">
            <div class="summary-card success">
              <div class="summary-label">Paid Tenants</div>
              <div class="summary-value">${paidCount}</div>
            </div>
            <div class="summary-card danger">
              <div class="summary-label">Due Tenants</div>
              <div class="summary-value">${dueCount}</div>
            </div>
            <div class="summary-card">
              <div class="summary-label">Total Collected</div>
              <div class="summary-value">₹${totalCollected.toLocaleString("en-IN")}</div>
            </div>
            <div class="summary-card">
              <div class="summary-label">Total Pending</div>
              <div class="summary-value">₹${totalPending.toLocaleString("en-IN")}</div>
            </div>
          </div>

          ${
            tenantsData.length === 0
              ? '<div class="no-data">No payment records found for the selected period.</div>'
              : `
          <table>
            <thead>
              <tr>
                <th>Tenant</th>
                <th>Room</th>
                <th style="text-align:right;">Expected</th>
                <th style="text-align:right;">Paid</th>
                <th style="text-align:right;">Balance</th>
                <th style="text-align:center;">Status</th>
              </tr>
            </thead>
            <tbody>
              ${rows}
              <tr class="total-row">
                <td>TOTAL</td>
                <td></td>
                <td style="text-align:right;">₹${totalCollected.toLocaleString("en-IN")}</td>
                <td></td>
                <td style="text-align:right;">₹${totalPending.toLocaleString("en-IN")}</td>
                <td style="text-align:center;">—</td>
              </tr>
            </tbody>
          </table>
          `
          }
        </div>

        <div class="bottom-footer">
          ${hostelName || "My Hostel"} &nbsp;|&nbsp; ${hostelAddress || ""} &nbsp;|&nbsp; Generated via ManageYourHostel App
        </div>
      </body>
      </html>`;

    const { uri } = await Print.printToFileAsync({ html });
    await Sharing.shareAsync(uri, {
      mimeType: "application/pdf",
      dialogTitle: "Share Payment Report",
    });
  };

  // ─── RECEIPT ──────────────────────────────────────────────────────────────
  const shareReceipt = async (tenant) => {
    const now = new Date();
    const dateStr = now.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
    const timeStr = now.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });

    const receiptNo = `RCP-${selectedYear}-${String(Math.floor(Math.random() * 9000) + 1000)}`;
    const txnId =
      tenant.transactionId ||
      tenant.transaction_id ||
      `TXN-${String(Math.floor(Math.random() * 90000) + 10000)}`;
    const pMethod = tenant.paymentMethod || tenant.payment_method || "Cash";

    const roomNo = tenant.roomNumber || tenant.room_number || "—";
    const tenantName = tenant.name || tenant.tenantName || "Unknown";
    const rent = tenant.totalExpected || tenant.amount || 0;
    const paid = tenant.totalPaid || tenant.amount || 0;
    const balance = tenant.balance || 0;
    const isPaid = balance <= 0;
    const billingPeriod = `${MONTHS_FULL[selectedMonth - 1]} ${selectedYear}`;

    const html = `
      <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
          @page { size: A4; margin: 14mm; }
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body {
            font-family: Arial, sans-serif;
            color: #111827;
            background: #fff;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            font-size: 12px;
          }

          /* ── DIGITAL BANNER ── */
          .digital-banner {
            background: #0c2461;
            color: #fff;
            text-align: center;
            padding: 8px 16px;
            font-size: 11px;
            font-weight: 700;
            letter-spacing: 1.5px;
            text-transform: uppercase;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            border-radius: 6px 6px 0 0;
            margin-bottom: 0;
          }

          /* ── HEADER ── */
          .header {
            text-align: center;
            padding: 20px 16px 14px;
            border-bottom: 3px solid #0c2461;
            margin-bottom: 16px;
          }
          .hostel-logo-box {
            width: 54px; height: 54px;
            background: #0c2461;
            color: #fff;
            font-size: 28px;
            font-weight: 900;
            border-radius: 12px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            margin-bottom: 10px;
          }
          .hostel-name {
            font-size: 22px;
            font-weight: 800;
            color: #0c2461;
            letter-spacing: 2px;
            text-transform: uppercase;
            margin-bottom: 3px;
          }
          .hostel-tagline {
            font-size: 10px;
            color: #6b7280;
            letter-spacing: 1.5px;
            text-transform: uppercase;
            margin-bottom: 12px;
          }
          .receipt-title {
            font-size: 18px;
            font-weight: 800;
            color: #111827;
            letter-spacing: 3px;
            text-transform: uppercase;
            border-top: 1px solid #e5e7eb;
            padding-top: 10px;
            margin-top: 6px;
          }

          /* ── META ROW ── */
          .meta {
            display: flex;
            justify-content: space-between;
            margin-bottom: 14px;
            font-size: 12px;
            color: #374151;
            background: #f9fafb;
            padding: 9px 14px;
            border-radius: 6px;
            border: 1px solid #e5e7eb;
          }

          /* ── INFO GRID ── */
          .info-grid {
            display: grid;
            grid-template-columns: 1fr 1fr 1fr 1fr;
            border: 1px solid #e5e7eb;
            border-radius: 8px;
            overflow: hidden;
            margin-bottom: 18px;
          }
          .info-cell { padding: 10px 12px; border-right: 1px solid #e5e7eb; }
          .info-cell:last-child { border-right: none; }
          .info-cell-label {
            font-size: 9px;
            font-weight: 700;
            color: #6b7280;
            text-transform: uppercase;
            letter-spacing: 0.8px;
            background: #f3f4f6;
            padding: 4px 0;
            text-align: center;
            margin: -10px -12px 8px;
            border-bottom: 1px solid #e5e7eb;
          }
          .info-cell-value { font-size: 13px; font-weight: 700; color: #111827; }
          .status-paid { color: #16a34a !important; }
          .status-due  { color: #dc2626 !important; }

          /* ── SECTION LABEL ── */
          .section-label {
            font-size: 11px;
            font-weight: 800;
            color: #0c2461;
            letter-spacing: 1.5px;
            text-transform: uppercase;
            border-left: 4px solid #0c2461;
            padding-left: 8px;
            margin-bottom: 8px;
          }

          /* ── TABLE ── */
          table { width: 100%; border-collapse: collapse; margin-bottom: 14px; font-size: 12px; }
          thead tr { background: #0c2461; }
          thead th {
            color: #fff;
            text-align: left;
            padding: 9px 12px;
            font-size: 10px;
            font-weight: 700;
            letter-spacing: 1px;
            text-transform: uppercase;
          }
          thead th:last-child { text-align: right; }
          tbody td { padding: 8px 12px; border-bottom: 1px solid #f3f4f6; color: #374151; }
          tbody td:last-child { text-align: right; font-weight: 600; }
          tbody tr:nth-child(even) { background: #f9fafb; }
          .divider-row td {
            border-top: 2px solid #e5e7eb;
            font-weight: 700;
            color: #111827;
            background: #f3f4f6;
          }

          /* ── TOTAL BOX ── */
          .total-box {
            background: #f0fdf4;
            border: 1.5px solid #bbf7d0;
            border-radius: 8px;
            padding: 14px 16px;
            margin-bottom: 16px;
            display: flex;
            justify-content: space-between;
            align-items: center;
          }
          .total-label { font-size: 10px; font-weight: 700; color: #16a34a; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 3px; }
          .total-words { font-size: 11px; color: #374151; font-style: italic; }
          .total-amount { font-size: 24px; font-weight: 900; color: #111827; }

          /* ── TXN GRID ── */
          .txn-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            border: 1px solid #e5e7eb;
            border-radius: 8px;
            overflow: hidden;
            margin-bottom: 14px;
          }
          .txn-cell {
            padding: 10px 14px;
            background: #fffbeb;
            border-right: 1px solid #e5e7eb;
            border-bottom: 1px solid #e5e7eb;
          }
          .txn-cell:nth-child(2n) { border-right: none; }
          .txn-cell:nth-child(3), .txn-cell:nth-child(4) { border-bottom: none; }
          .txn-cell-label { font-size: 9px; font-weight: 700; color: #6b7280; text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 4px; }
          .txn-cell-value { font-size: 13px; font-weight: 700; color: #111827; }

          /* ── CONFIRMATION ── */
          .confirmation {
            text-align: center;
            background: #eff6ff;
            border: 1px solid #bfdbfe;
            border-radius: 6px;
            padding: 9px;
            font-size: 12px;
            font-weight: 600;
            color: #1e40af;
            margin-bottom: 12px;
          }

          .queries-line { text-align: center; font-size: 10px; color: #6b7280; margin-bottom: 16px; }

          /* ── SIGNATURE ROW ── */
          .sig-row {
            display: flex;
            justify-content: space-between;
            align-items: flex-end;
            padding-top: 14px;
            border-top: 1px solid #e5e7eb;
            margin-bottom: 16px;
          }
          .sig-box { text-align: center; width: 42%; }
          .sig-line { border-top: 1.5px solid #374151; margin-bottom: 5px; height: 30px; }
          .sig-label { font-size: 10px; color: #374151; font-weight: 600; letter-spacing: 0.5px; }

          /* ── DIGITAL SEAL ── */
          .digital-seal { text-align: center; margin-bottom: 14px; }
          .seal-box {
            display: inline-block;
            border: 2px solid #0c2461;
            border-radius: 8px;
            padding: 8px 24px;
            background: #f0f4ff;
          }
          .seal-top { font-size: 9px; font-weight: 700; color: #6b7280; text-transform: uppercase; letter-spacing: 1.5px; }
          .seal-name { font-size: 14px; font-weight: 900; color: #0c2461; margin: 2px 0; }
          .seal-verified { font-size: 10px; font-weight: 700; color: #16a34a; letter-spacing: 0.5px; }

          /* ── PAGE FOOTER ── */
          .page-footer {
            text-align: center;
            font-size: 10px;
            color: #6b7280;
            border-top: 1px solid #e5e7eb;
            padding-top: 10px;
            line-height: 1.9;
          }
          .page-footer strong { color: #374151; }
        </style>
      </head>
      <body>

        <!-- DIGITALLY SIGNED BANNER -->
        <div class="digital-banner">
          🔒 &nbsp; This is a Digitally Signed Receipt &nbsp;·&nbsp; Verified &amp; Authenticated
        </div>

        <!-- HEADER -->
        <div class="header">
          <div style="margin-bottom:10px;">${logoHtml}</div>
          <div class="hostel-name">${hostelName || "My Hostel"}</div>
          <div class="hostel-tagline">Premium Hostel Accommodation</div>
          <div class="receipt-title">Payment Receipt</div>
        </div>

        <!-- META ROW -->
        <div class="meta">
          <div>Receipt No. &nbsp;<strong>${receiptNo}</strong></div>
          <div>Date: &nbsp;<strong>${dateStr}</strong></div>
        </div>

        <!-- INFO GRID -->
        <div class="info-grid">
          <div class="info-cell">
            <div class="info-cell-label">Billed To</div>
            <div class="info-cell-value">${tenantName}</div>
          </div>
          <div class="info-cell">
            <div class="info-cell-label">Room</div>
            <div class="info-cell-value">${roomNo}</div>
          </div>
          <div class="info-cell">
            <div class="info-cell-label">Billing Period</div>
            <div class="info-cell-value">${billingPeriod}</div>
          </div>
          <div class="info-cell">
            <div class="info-cell-label">Status</div>
            <div class="info-cell-value ${isPaid ? "status-paid" : "status-due"}">
              ${isPaid ? "✓ PAID IN FULL" : "✗ AMOUNT DUE"}
            </div>
          </div>
        </div>

        <!-- PAYMENT BREAKDOWN -->
        <div class="section-label">Payment Breakdown</div>
        <table>
          <thead>
            <tr><th>Description</th><th>Amount</th></tr>
          </thead>
          <tbody>
            <tr><td>Monthly Rent – Room ${roomNo}</td><td>₹${(rent || 0).toLocaleString()}</td></tr>
            <tr><td>Advance / Deposit</td><td>₹${(tenant.advanceAmount || tenant.deposit || 0).toLocaleString()}</td></tr>
            <tr class="divider-row"><td>Subtotal</td><td>₹${(rent || 0).toLocaleString()}</td></tr>
            <tr>
              <td style="color:#16a34a; font-weight:800;">Paid</td>
              <td style="color:#16a34a; font-weight:800;">₹${(paid || 0).toLocaleString()}</td>
            </tr>
            <tr>
              <td style="color:${balance > 0 ? "#dc2626" : "#16a34a"}; font-weight:800;">${balance > 0 ? "Balance Due" : "Advance Balance"}</td>
              <td style="color:${balance > 0 ? "#dc2626" : "#16a34a"}; font-weight:800;">₹${(balance || 0).toLocaleString()}</td>
            </tr>
            <tr>
              <td style="font-weight:700;">Balance Due</td>
              <td style="color:${balance > 0 ? "#dc2626" : "#16a34a"}; font-weight:800;">₹${balance.toLocaleString()}</td>
            </tr>
          </tbody>
        </table>

        <!-- TOTAL BOX -->
        <div class="total-box">
          <div>
            <div class="total-label">Total Amount Paid</div>
            <div class="total-words">${numberToWords(paid)}</div>
          </div>
          <div class="total-amount">Rs. ${(paid || 0).toLocaleString()}.00</div>
        </div>

        <!-- TRANSACTION DETAILS -->
        <div class="section-label">Transaction Details</div>
        <div class="txn-grid">
          <div class="txn-cell">
            <div class="txn-cell-label">Transaction ID</div>
            <div class="txn-cell-value">${txnId}</div>
          </div>
          <div class="txn-cell">
            <div class="txn-cell-label">Payment Method</div>
            <div class="txn-cell-value">${pMethod}</div>
          </div>
          <div class="txn-cell">
            <div class="txn-cell-label">Received By</div>
            <div class="txn-cell-value">Block Manager</div>
          </div>
          <div class="txn-cell">
            <div class="txn-cell-label">Timestamp</div>
            <div class="txn-cell-value">${dateStr}, ${timeStr}</div>
          </div>
        </div>

        <!-- CONFIRMATION -->
        <div class="confirmation">
          ✓ &nbsp;Payment confirmed. Your account is ${isPaid ? "clear" : "not clear"} for this period.
        </div>

        <!-- QUERIES -->
        <div class="queries-line">
          For any queries, contact us at ${hostelAddress || "the Hostel premises"}.
        </div>

        <!-- SIGNATURES -->
        <div class="sig-row">
          <div class="sig-box">
            <div class="sig-line"></div>
            <div class="sig-label">Tenant Signature</div>
          </div>
          <div class="sig-box">
            <div class="sig-line"></div>
            <div class="sig-label">Authorised Signatory</div>
          </div>
        </div>

        <!-- DIGITAL SEAL -->
        <div class="digital-seal">
          <div class="seal-box">
            <div class="seal-top">Digitally Signed By</div>
            <div class="seal-name">${hostelName || "My Hostel"} Management</div>
            <div class="seal-verified">🔒 Verified &amp; Authenticated</div>
          </div>
        </div>

        <!-- PAGE FOOTER -->
        <div class="page-footer">
          <strong>${hostelName || "My Hostel"}</strong> &nbsp;·&nbsp; Premium Hostel Accommodation<br/>
          ${hostelAddress || "Bangalore, Karnataka"}<br/>
          <span style="font-size:9px; color:#9ca3af;">
            This is a computer-generated digitally signed document. No physical signature required.
          </span>
        </div>

      </body>
      </html>`;

    const { uri } = await Print.printToFileAsync({ html, base64: false });
    await Sharing.shareAsync(uri, {
      mimeType: "application/pdf",
      dialogTitle: "Share Receipt",
    });
  };

  const filteredTenants = tenantsData.filter((t) => {
    const matchesSearch = (t.name || t.tenantName || "")
      .toLowerCase()
      .includes(search.toLowerCase());
    const matchesPending = pendingFilter ? (t.balance || 0) > 0 : true;
    return matchesSearch && matchesPending;
  });

  if (loading) {
    return (
      <AppLayout
        title="Payments"
        activeTab={activeTab}
        onTabChange={handleTabChange}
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

  return (
    <AppLayout
      title="Payments"
      activeTab={activeTab}
      onTabChange={handleTabChange}
      navigation={navigation}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#0c2461"]}
          />
        }
      >
        {/* Month & Year Dropdown Filters */}
        <View style={styles.filterRow}>
          <View style={styles.filterCol}>
            <Text style={styles.selectorLabel}>Month</Text>
            <TouchableOpacity
              style={[
                styles.dropdown,
                showMonthDropdown && styles.dropdownActive,
              ]}
              onPress={() => {
                setShowMonthDropdown(!showMonthDropdown);
                setShowYearDropdown(false);
              }}
              activeOpacity={0.8}
            >
              <Text style={styles.dropdownText}>
                {MONTHS[selectedMonth - 1]}
              </Text>
              <Ionicons
                name={showMonthDropdown ? "chevron-up" : "chevron-down"}
                size={16}
                color="#64748B"
              />
            </TouchableOpacity>
            {showMonthDropdown && (
              <View style={styles.dropdownMenu}>
                {MONTHS.map((m, i) => (
                  <TouchableOpacity
                    key={m}
                    style={[
                      styles.dropdownItem,
                      i === MONTHS.length - 1 && styles.dropdownItemLast,
                    ]}
                    onPress={() => {
                      setSelectedMonth(i + 1);
                      setShowMonthDropdown(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.dropdownItemText,
                        selectedMonth === i + 1 &&
                          styles.dropdownItemTextActive,
                      ]}
                    >
                      {m}
                    </Text>
                    {selectedMonth === i + 1 && (
                      <Ionicons name="checkmark" size={16} color="#0c2461" />
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>

          <View style={styles.filterCol}>
            <Text style={styles.selectorLabel}>Year</Text>
            <TouchableOpacity
              style={[
                styles.dropdown,
                showYearDropdown && styles.dropdownActive,
              ]}
              onPress={() => {
                setShowYearDropdown(!showYearDropdown);
                setShowMonthDropdown(false);
              }}
              activeOpacity={0.8}
            >
              <Text style={styles.dropdownText}>{selectedYear}</Text>
              <Ionicons
                name={showYearDropdown ? "chevron-up" : "chevron-down"}
                size={16}
                color="#64748B"
              />
            </TouchableOpacity>
            {showYearDropdown && (
              <View style={styles.dropdownMenu}>
                {YEARS.map((y, i) => (
                  <TouchableOpacity
                    key={y}
                    style={[
                      styles.dropdownItem,
                      i === YEARS.length - 1 && styles.dropdownItemLast,
                    ]}
                    onPress={() => {
                      setSelectedYear(y);
                      setShowYearDropdown(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.dropdownItemText,
                        selectedYear === y && styles.dropdownItemTextActive,
                      ]}
                    >
                      {y}
                    </Text>
                    {selectedYear === y && (
                      <Ionicons name="checkmark" size={16} color="#0c2461" />
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        </View>

        {/* Summary Cards */}
        <View style={styles.summaryRow}>
          <View style={[styles.summaryCard, styles.summaryCardGreen]}>
            <View style={styles.summaryTopRow}>
              <Text style={styles.summaryLabel}>TOTAL PAID</Text>
              <View style={styles.summaryIconBg}>
                <Ionicons name="checkmark" size={14} color="#10B981" />
              </View>
            </View>
            <Text style={styles.summaryAmount}>
              ₹{(totalCollected || 0).toLocaleString()}
            </Text>
            <Text style={styles.summaryCount}>{paidCount} tenants</Text>
          </View>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => setPendingFilter((p) => !p)}
            style={[
              styles.summaryCard,
              styles.summaryCardRed,
              pendingFilter && styles.summaryCardRedActive,
            ]}
          >
            <View style={styles.summaryTopRow}>
              <Text style={[styles.summaryLabel, { color: "#EF4444" }]}>
                PENDING
              </Text>
              <View
                style={[styles.summaryIconBg, { backgroundColor: "#FEF2F2" }]}
              >
                <Ionicons name="time-outline" size={14} color="#EF4444" />
              </View>
            </View>
            <Text style={[styles.summaryAmount, { color: "#EF4444" }]}>
              ₹{(totalPending || 0).toLocaleString()}
            </Text>
            <Text style={[styles.summaryCount, { color: "#EF4444" }]}>
              {dueCount} tenants
            </Text>
          </TouchableOpacity>
        </View>

        {/* Security Deposits */}
        <TouchableOpacity
          style={styles.depositCard}
          onPress={() => navigation.navigate("SecurityDeposits")}
          activeOpacity={0.85}
        >
          <View style={styles.depositCardLeft}>
            <View style={styles.depositIconBox}>
              <Ionicons name="wallet-outline" size={22} color="#0c2461" />
            </View>
            <View>
              <Text style={styles.depositCardTitle}>Security Deposits</Text>
              <Text style={styles.depositCardSub}>
                View all tenant deposits
              </Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={22} color="#9CA3AF" />
        </TouchableOpacity>

        {/* Stay Type Filter */}
        <View style={styles.stayFilterContainer}>
          {[
            { key: "All", label: "All Types", icon: "layers-outline" },
            { key: "Daily Stay", label: "Daily", icon: "today-outline" },
            { key: "Monthly Stay", label: "Monthly", icon: "calendar-outline" },
          ].map((item) => (
            <TouchableOpacity
              key={item.key}
              onPress={() => setStayFilter(item.key)}
              style={[
                styles.stayFilterBtn,
                stayFilter === item.key && styles.stayFilterBtnActive,
              ]}
              activeOpacity={0.8}
            >
              <Ionicons
                name={item.icon}
                size={16}
                color={stayFilter === item.key ? "#FFFFFF" : "#6B7280"}
                style={{ marginRight: 6 }}
              />
              <Text
                style={[
                  styles.stayFilterText,
                  stayFilter === item.key && styles.stayFilterTextActive,
                ]}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Search */}
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={18} color="#9CA3AF" />
          <TextInput
            placeholder="Search tenant..."
            placeholderTextColor="#9CA3AF"
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
          />
        </View>

        {/* Action Buttons */}
        <View style={styles.buttonRow}>
          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => navigation.navigate("AddPayment")}
          >
            <Ionicons name="add-circle-outline" size={18} color="#fff" />
            <Text style={styles.addText}>Add Payment</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.exportBtn} onPress={exportReport}>
            <Ionicons name="download-outline" size={18} color="#fff" />
            <Text style={styles.exportText}>Export</Text>
          </TouchableOpacity>
        </View>

        {/* Section Header */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            {pendingFilter ? "PENDING TENANTS" : "RECENT"}
            {stayFilter !== "All" && !pendingFilter ? ` (${stayFilter})` : ""}
          </Text>
          {pendingFilter && (
            <TouchableOpacity
              onPress={() => setPendingFilter(false)}
              style={styles.clearFilterBtn}
            >
              <Text style={styles.clearFilterText}>Show All</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Empty State */}
        {filteredTenants.length === 0 && !loading && (
          <View style={styles.emptyState}>
            <Ionicons name="receipt-outline" size={40} color="#D1D5DB" />
            <Text style={styles.emptyText}>No payments found</Text>
          </View>
        )}

        {/* Tenant Cards */}
        {filteredTenants.map((t) => {
          const isPaid = t.balance <= 0;
          const dueStatus = !isPaid
            ? getDueStatus(selectedYear, selectedMonth, t.rentDueDay)
            : null;
          const isOverdue = dueStatus?.status === "OVERDUE";
          const isDueToday = dueStatus?.status === "DUE_TODAY";
          const isDueIn = dueStatus?.status === "DUE_IN";
          const dueDay = t.rentDueDay || 1;
          const dueDateObj = new Date(selectedYear, selectedMonth - 1, dueDay);
          const dueMonthYear = dueDateObj.toLocaleDateString("en-IN", {
            month: "long",
            year: "numeric",
          });
          const dueDateStr = dueDateObj.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
          });
          return (
            <View key={t._id || t.id} style={styles.card}>
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <View style={styles.cardLeft}>
                  {t.userPhoto ? (
                    <Image
                      source={{ uri: t.userPhoto }}
                      style={styles.avatarPhoto}
                    />
                  ) : (
                    <View
                      style={[
                        styles.avatar,
                        {
                          backgroundColor: avatarColor(t.name || t.tenantName),
                        },
                      ]}
                    >
                      <Text style={styles.avatarText}>
                        {getInitials(t.name || t.tenantName)}
                      </Text>
                    </View>
                  )}
                  <View style={styles.tenantInfo}>
                    <Text style={styles.tenantName}>
                      {t.name || t.tenantName}
                    </Text>
                    <Text style={styles.tenantRoom}>
                      Room {t.roomNumber || t.room_number || "—"}
                    </Text>
                    {!isPaid && (
                      <View style={styles.dueInfoRow}>
                        <Ionicons
                          name="calendar-outline"
                          size={12}
                          color="#64748b"
                        />
                        <Text style={styles.dueInfoText}>{dueMonthYear}</Text>
                      </View>
                    )}
                    <View
                      style={[styles.stayBadge, { backgroundColor: "#F0F4FF" }]}
                    >
                      <Text
                        style={[styles.stayBadgeText, { color: "#0c2461" }]}
                      >
                        Rent
                      </Text>
                    </View>
                  </View>
                </View>
                <View style={styles.cardRight}>
                  <TouchableOpacity
                    style={styles.historyIconBtn}
                    onPress={() => openHistory(t)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Ionicons name="time-outline" size={18} color="#64748B" />
                  </TouchableOpacity>
                  <Text
                    style={[
                      styles.cardAmount,
                      { color: isPaid ? "#10B981" : "#EF4444" },
                    ]}
                  >
                    ₹
                    {((isPaid ? t.totalPaid : t.balance) || 0).toLocaleString()}
                  </Text>
                  <View
                    style={[
                      styles.badge,
                      isPaid
                        ? styles.badgePaid
                        : isOverdue
                          ? styles.badgeOverdue
                          : styles.badgeDue,
                    ]}
                  >
                    <Text
                      style={[
                        styles.badgeText,
                        isPaid
                          ? styles.badgeTextPaid
                          : isOverdue
                            ? styles.badgeTextOverdue
                            : styles.badgeTextDue,
                      ]}
                    >
                      {isPaid
                        ? "PAID"
                        : isOverdue
                          ? `OVERDUE ${dueStatus.days}D`
                          : isDueToday
                            ? "DUE TODAY"
                            : `DUE IN ${dueStatus.days}D`}
                    </Text>
                  </View>
                  {!isPaid && (
                    <Text style={styles.dueDateBelowBadge}>{dueDateStr}</Text>
                  )}
                </View>
              </View>

              {isPaid ? (
                <TouchableOpacity
                  style={styles.receiptBtn}
                  onPress={() => shareReceipt(t)}
                >
                  <Ionicons name="share-outline" size={15} color="#0c2461" />
                  <Text style={styles.receiptText}>Share Receipt</Text>
                </TouchableOpacity>
              ) : (
                <View style={styles.cardActionRow}>
                  <TouchableOpacity
                    style={[styles.cardActionBtn, styles.addPaymentBtn]}
                    onPress={() =>
                      navigation.navigate("AddPayment", {
                        tenantId: t._id || t.id,
                        month: selectedMonth,
                        year: selectedYear,
                      })
                    }
                  >
                    <Ionicons name="add-circle-outline" size={14} color="#fff" />
                    <Text style={styles.addPaymentBtnText}>Add Payment</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.cardActionBtn, styles.reminderCardBtn]}
                    onPress={() => openReminderModalForTenant(t)}
                    activeOpacity={0.85}
                  >
                    <Ionicons name="logo-whatsapp" size={14} color="#fff" />
                    <Text style={styles.reminderCardBtnText}>Remind</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          );
        })}

        <View style={{ height: 24 }} />
      </ScrollView>

      {/* Payment History Modal */}
      <Modal
        visible={historyModal}
        transparent
        animationType="slide"
        onRequestClose={closeHistory}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Payment History</Text>
                <Text style={styles.modalSubtitle}>
                  {selectedTenant?.name || selectedTenant?.tenantName} — Room{" "}
                  {selectedTenant?.roomNumber ||
                    selectedTenant?.room_number ||
                    "—"}
                </Text>
              </View>
              <TouchableOpacity
                onPress={closeHistory}
                style={styles.modalCloseBtn}
              >
                <Ionicons name="close" size={24} color="#374151" />
              </TouchableOpacity>
            </View>

            {historyLoading ? (
              <View style={styles.modalLoading}>
                <ActivityIndicator size="large" color="#0c2461" />
              </View>
            ) : paymentHistory.length === 0 ? (
              <View style={styles.modalEmpty}>
                <Ionicons name="receipt-outline" size={40} color="#D1D5DB" />
                <Text style={styles.modalEmptyText}>No payments found</Text>
              </View>
            ) : (
              <ScrollView showsVerticalScrollIndicator={false}>
                {paymentHistory.map((p) => {
                  const pDate = p.payment_date
                    ? new Date(p.payment_date).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })
                    : "—";
                  return (
                    <View key={p._id || p.id} style={styles.historyItem}>
                      <View style={styles.historyItemLeft}>
                        <View style={styles.historyIcon}>
                          <Ionicons
                            name="card-outline"
                            size={16}
                            color="#0c2461"
                          />
                        </View>
                        <View>
                          <Text style={styles.historyAmount}>
                            ₹{(p.amount || 0).toLocaleString()}
                          </Text>
                          <Text style={styles.historyMeta}>
                            {MONTHS_FULL[(p.month || 1) - 1]} {p.year} ·{" "}
                            {p.mode || "Cash"}
                          </Text>
                          <Text style={styles.historyDate}>{pDate}</Text>
                        </View>
                      </View>
                      <TouchableOpacity
                        style={styles.historyDeleteBtn}
                        onPress={() => deletePayment(p)}
                      >
                        <Ionicons
                          name="trash-outline"
                          size={18}
                          color="#EF4444"
                        />
                      </TouchableOpacity>
                    </View>
                  );
                })}
                <View style={{ height: 20 }} />
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      {/* Reminder Modal */}
      <Modal
        visible={reminderModal}
        transparent
        animationType="slide"
        onRequestClose={closeReminderModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.reminderModalContent}>
            <View style={styles.reminderModalHeader}>
              <Text style={styles.reminderModalTitle}>Remind to Pay</Text>
              <TouchableOpacity onPress={closeReminderModal}>
                <Ionicons name="close" size={24} color="#374151" />
              </TouchableOpacity>
            </View>

            {reminderLoading ? (
              <View style={styles.modalLoading}>
                <ActivityIndicator size="large" color="#0c2461" />
              </View>
            ) : (
              <ScrollView showsVerticalScrollIndicator={false}>
                {/* Tenant Selector */}
                <View style={styles.reminderTenantSelector}>
                  <Text style={styles.reminderLabel}>Select Tenant</Text>
                  <TouchableOpacity
                    style={styles.reminderDropdownTrigger}
                    onPress={() => setShowTenantDropdown(!showTenantDropdown)}
                    activeOpacity={0.85}
                  >
                    <Text style={styles.reminderDropdownText}>
                      {reminderTenant
                        ? `${reminderTenant.name || reminderTenant.tenantName} — ₹${(reminderTenant.balance || 0).toLocaleString("en-IN")}`
                        : "Select tenant"}
                    </Text>
                    <Ionicons
                      name={showTenantDropdown ? "chevron-up" : "chevron-down"}
                      size={18}
                      color="#6B7280"
                    />
                  </TouchableOpacity>

                  {showTenantDropdown && (
                    <View style={styles.reminderDropdownList}>
                      {pendingTenants.map((t) => (
                        <TouchableOpacity
                          key={t._id || t.id}
                          style={styles.reminderDropdownItem}
                          onPress={() => {
                            setReminderTenant(t);
                            setShowTenantDropdown(false);
                          }}
                        >
                          <Text style={styles.reminderDropdownItemText}>
                            {t.name || t.tenantName} — ₹{(t.balance || 0).toLocaleString("en-IN")}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}
                </View>

                {reminderTenant && (
                  <>
                    <View style={styles.reminderTenantInfo}>
                      <View>
                        <Text style={styles.reminderTenantName}>
                          {reminderTenant.name || reminderTenant.tenantName}
                        </Text>
                        <Text style={styles.reminderTenantRoom}>
                          🛏 {reminderTenant.roomNumber || reminderTenant.room_number || "—"}
                        </Text>
                      </View>
                      <Text style={styles.reminderAmount}>
                        ₹{(reminderTenant.balance || 0).toLocaleString("en-IN")}
                      </Text>
                    </View>

                    <Text style={styles.reminderDepositText}>
                      Money will deposit into
                    </Text>
                    <View style={styles.reminderVerifiedRow}>
                      <Text style={styles.reminderVerifiedText}>Verified Account</Text>
                      <Ionicons name="checkmark-circle" size={18} color="#22c55e" />
                    </View>

                    {bankAccount?.qrCode ? (
                      <View style={styles.reminderQrBox}>
                        <Image
                          source={{ uri: bankAccount.qrCode }}
                          style={styles.reminderQrImage}
                          resizeMode="contain"
                        />
                        <Text style={styles.reminderQrHint}>
                          Scan with a UPI App or Google Lens
                        </Text>
                      </View>
                    ) : (
                      <View style={styles.reminderQrPlaceholder}>
                        <Ionicons name="qr-code-outline" size={48} color="#D1D5DB" />
                        <Text style={styles.reminderQrPlaceholderText}>
                          No QR code added
                        </Text>
                        <Text style={styles.reminderQrPlaceholderSub}>
                          Add a bank account QR in Bank Details
                        </Text>
                      </View>
                    )}

                    {/* Action Buttons */}
                    <View style={styles.reminderActionRow}>
                      <TouchableOpacity
                        style={[styles.reminderActionBtn, styles.reminderSmsBtn]}
                        onPress={() => shareViaSMS(reminderTenant)}
                        activeOpacity={0.85}
                      >
                        <Ionicons name="chatbubble-outline" size={20} color="#fff" />
                        <Text style={styles.reminderActionBtnText}>SMS</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.reminderActionBtn, styles.reminderWaBtn]}
                        onPress={() => shareViaWhatsApp(reminderTenant)}
                        activeOpacity={0.85}
                      >
                        <Ionicons name="logo-whatsapp" size={20} color="#fff" />
                        <Text style={styles.reminderActionBtnText}>WhatsApp</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.reminderActionBtn, styles.reminderShareBtn]}
                        onPress={() => shareReminder(reminderTenant)}
                        activeOpacity={0.85}
                      >
                        <Ionicons name="share-outline" size={20} color="#fff" />
                        <Text style={styles.reminderActionBtnText}>Share Link</Text>
                      </TouchableOpacity>
                    </View>

                    <View style={styles.reminderMessagePreview}>
                      <Text style={styles.reminderMessageTitle}>Message Preview</Text>
                      <Text style={styles.reminderMessageText}>
                        {getReminderMessage(reminderTenant)}
                      </Text>
                    </View>
                  </>
                )}

                <View style={{ height: 24 }} />
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </AppLayout>
  );
}

const styles = StyleSheet.create({
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 20,
    gap: 12,
  },
  summaryCard: { flex: 1, borderRadius: 18, padding: 16, borderWidth: 1.5 },
  summaryCardGreen: { backgroundColor: "#F0FDF4", borderColor: "#BBF7D0" },
  summaryCardRed: { backgroundColor: "#FFF5F5", borderColor: "#FECACA" },
  summaryCardRedActive: {
    backgroundColor: "#FEE2E2",
    borderColor: "#EF4444",
    borderWidth: 2,
  },
  summaryTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  summaryLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: "#10B981",
    letterSpacing: 0.8,
  },
  summaryIconBg: {
    backgroundColor: "#DCFCE7",
    borderRadius: 20,
    width: 26,
    height: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  summaryAmount: {
    fontSize: 22,
    fontWeight: "800",
    color: "#111827",
    marginBottom: 2,
  },
  summaryCount: { fontSize: 12, color: "#10B981", fontWeight: "500" },

  depositCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#fff",
    borderRadius: 18,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  depositCardLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  depositIconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "#E0E7FF",
    justifyContent: "center",
    alignItems: "center",
  },
  depositCardTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#111827",
  },
  depositCardSub: {
    fontSize: 13,
    color: "#6B7280",
    marginTop: 2,
  },

  selectorLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: "#374151",
    marginBottom: 6,
    marginLeft: 4,
  },

  filterRow: {
    flexDirection: "row",
    gap: 12,
    paddingHorizontal: 16,
    marginTop: 4,
    marginBottom: 12,
  },
  filterCol: {
    flex: 1,
  },
  dropdown: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  dropdownActive: {
    borderColor: "#0c2461",
  },
  dropdownText: {
    fontSize: 14,
    color: "#111827",
    fontWeight: "600",
  },
  dropdownMenu: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    marginTop: 6,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 4,
  },
  dropdownItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  dropdownItemLast: {
    borderBottomWidth: 0,
  },
  dropdownItemText: {
    fontSize: 14,
    color: "#374151",
  },
  dropdownItemTextActive: {
    color: "#0c2461",
    fontWeight: "700",
  },

  stayFilterContainer: {
    flexDirection: "row",
    backgroundColor: "#F3F4F6",
    borderRadius: 16,
    padding: 4,
    marginVertical: 16,
    elevation: 2,
  },
  stayFilterBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: 12,
    marginHorizontal: 2,
  },
  stayFilterBtnActive: { backgroundColor: "#0c2461", elevation: 4 },
  stayFilterText: { fontSize: 13, fontWeight: "600", color: "#6B7280" },
  stayFilterTextActive: { color: "#FFFFFF" },

  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F9FAFB",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    marginBottom: 16,
  },
  searchInput: { flex: 1, marginLeft: 10, fontSize: 14, color: "#111827" },

  buttonRow: { flexDirection: "row", gap: 12, marginBottom: 20 },
  addBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#0c2461",
    paddingVertical: 14,
    borderRadius: 14,
  },
  addText: { color: "#fff", fontWeight: "700", fontSize: 14 },
  exportBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#10B981",
    paddingVertical: 14,
    borderRadius: 14,
  },
  exportText: { color: "#fff", fontWeight: "700", fontSize: 14 },

  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "800",
    color: "#111827",
    letterSpacing: 1,
  },
  clearFilterBtn: {
    backgroundColor: "#F3F4F6",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  clearFilterText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#374151",
  },

  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#9CA3AF",
    marginTop: 10,
  },

  card: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#F3F4F6",
    elevation: 3,
  },
  cardLeft: { flexDirection: "row", alignItems: "center", flex: 1 },
  cardRight: { alignItems: "flex-end" },
  historyIconBtn: {
    padding: 6,
    marginBottom: 4,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  avatarPhoto: { width: 46, height: 46, borderRadius: 23, marginRight: 12 },
  avatarText: { color: "#fff", fontWeight: "800", fontSize: 15 },
  tenantName: { fontSize: 15, fontWeight: "700", color: "#111827" },
  tenantRoom: { fontSize: 12, color: "#9CA3AF", marginTop: 2 },
  dueInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 4,
  },
  dueInfoText: { fontSize: 12, color: "#64748b", fontWeight: "500" },
  dueDateBelowBadge: {
    fontSize: 11,
    color: "#94a3b8",
    marginTop: 4,
    fontWeight: "500",
  },

  stayBadge: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    alignSelf: "flex-start",
  },
  stayBadgeText: { fontSize: 10, fontWeight: "700", marginLeft: 4 },

  cardAmount: { fontSize: 17, fontWeight: "800", marginBottom: 4 },
  badge: {
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderWidth: 1,
  },
  badgePaid: { backgroundColor: "#F0FDF4", borderColor: "#BBF7D0" },
  badgeDue: { backgroundColor: "#FFF5F5", borderColor: "#FECACA" },
  badgeOverdue: { backgroundColor: "#FEF2F2", borderColor: "#EF4444" },
  badgeText: { fontSize: 10, fontWeight: "800", letterSpacing: 0.5 },
  badgeTextPaid: { color: "#10B981" },
  badgeTextDue: { color: "#EF4444" },
  badgeTextOverdue: { color: "#991B1B" },

  receiptBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E0E7FF",
    backgroundColor: "#F5F7FF",
  },
  receiptText: { color: "#0c2461", fontWeight: "700", fontSize: 13 },
  cardActionRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 14,
  },
  cardActionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
  },
  addPaymentBtn: {
    backgroundColor: "#f97316",
  },
  addPaymentBtnText: { color: "#fff", fontWeight: "700", fontSize: 12 },
  reminderCardBtn: {
    backgroundColor: "#25D366",
  },
  reminderCardBtnText: { color: "#fff", fontWeight: "700", fontSize: 12 },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 30,
    maxHeight: "80%",
    minHeight: 300,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#111827",
  },
  modalSubtitle: {
    fontSize: 13,
    color: "#6B7280",
    marginTop: 2,
  },
  modalCloseBtn: {
    padding: 4,
  },
  modalLoading: {
    paddingVertical: 60,
    alignItems: "center",
  },
  modalEmpty: {
    paddingVertical: 60,
    alignItems: "center",
  },
  modalEmptyText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#9CA3AF",
    marginTop: 12,
  },
  historyItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#F9FAFB",
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
  },
  historyItemLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },
  historyIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: "#E0E7FF",
    alignItems: "center",
    justifyContent: "center",
  },
  historyAmount: {
    fontSize: 15,
    fontWeight: "800",
    color: "#111827",
  },
  historyMeta: {
    fontSize: 12,
    color: "#6B7280",
    marginTop: 2,
  },
  historyDate: {
    fontSize: 11,
    color: "#9CA3AF",
    marginTop: 2,
  },
  historyDeleteBtn: {
    padding: 10,
    backgroundColor: "#FEF2F2",
    borderRadius: 10,
  },

  reminderModalContent: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 30,
    maxHeight: "92%",
    minHeight: 400,
  },
  reminderModalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  reminderModalTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#111827",
  },
  reminderTenantSelector: {
    marginBottom: 16,
  },
  reminderLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: "#6B7280",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  reminderDropdownTrigger: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#F9FAFB",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  reminderDropdownText: {
    fontSize: 14,
    color: "#111827",
    fontWeight: "600",
  },
  reminderDropdownList: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 14,
    marginTop: 8,
    overflow: "hidden",
  },
  reminderDropdownItem: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  reminderDropdownItemText: {
    fontSize: 14,
    color: "#374151",
  },
  reminderTenantInfo: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 16,
  },
  reminderTenantName: {
    fontSize: 20,
    fontWeight: "800",
    color: "#111827",
  },
  reminderTenantRoom: {
    fontSize: 13,
    color: "#6B7280",
    marginTop: 4,
  },
  reminderAmount: {
    fontSize: 22,
    fontWeight: "800",
    color: "#EF4444",
  },
  reminderDepositText: {
    fontSize: 14,
    color: "#6B7280",
    textAlign: "center",
    marginBottom: 6,
  },
  reminderVerifiedRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginBottom: 20,
  },
  reminderVerifiedText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#22c55e",
  },
  reminderQrBox: {
    alignItems: "center",
    marginBottom: 20,
  },
  reminderQrImage: {
    width: 220,
    height: 220,
    borderRadius: 16,
    backgroundColor: "#F9FAFB",
  },
  reminderQrHint: {
    fontSize: 12,
    color: "#0c2461",
    marginTop: 10,
    textAlign: "center",
  },
  reminderQrPlaceholder: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F9FAFB",
    borderRadius: 16,
    padding: 30,
    marginBottom: 20,
  },
  reminderQrPlaceholderText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#6B7280",
    marginTop: 10,
  },
  reminderQrPlaceholderSub: {
    fontSize: 11,
    color: "#9CA3AF",
    marginTop: 4,
    textAlign: "center",
  },
  reminderActionRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 20,
  },
  reminderActionBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    borderRadius: 14,
  },
  reminderSmsBtn: { backgroundColor: "#0c2461" },
  reminderWaBtn: { backgroundColor: "#25D366" },
  reminderShareBtn: { backgroundColor: "#0c2461" },
  reminderActionBtnText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "700",
  },
  reminderMessagePreview: {
    backgroundColor: "#F9FAFB",
    borderRadius: 16,
    padding: 14,
  },
  reminderMessageTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: "#6B7280",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  reminderMessageText: {
    fontSize: 13,
    color: "#374151",
    lineHeight: 20,
  },
});
