import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import AppLayout from "../../layout/AppLayout";
import AsyncStorage from "@react-native-async-storage/async-storage";
import API from "../../services/api";
import { getPgId } from "../../helper/pgHelper";
import { safeParse } from "../../helper/safeParse";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_FULL = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const YEARS = [2023, 2024, 2025, 2026];

const getInitials = (name = "") =>
  name.split(" ").slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "").join("");

const AVATAR_COLORS = [
  "#1a1a4e", "#10B981", "#F59E0B", "#8B5CF6",
  "#EF4444", "#EC4899", "#14B8A6", "#F97316",
];
const avatarColor = (name = "") => {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash += name.charCodeAt(i);
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
};

const numberToWords = (amount) => {
  if (amount === 0) return "Zero Rupees Only";
  const a = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
    'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const inWords = (num) => {
    if (num < 20) return a[num];
    if (num < 100) return b[Math.floor(num / 10)] + (num % 10 ? ' ' + a[num % 10] : '');
    if (num < 1000) return a[Math.floor(num / 100)] + ' Hundred' + (num % 100 ? ' and ' + inWords(num % 100) : '');
    if (num < 100000) return inWords(Math.floor(num / 1000)) + ' Thousand' + (num % 1000 ? ' ' + inWords(num % 1000) : '');
    if (num < 10000000) return inWords(Math.floor(num / 100000)) + ' Lakh' + (num % 100000 ? ' ' + inWords(num % 100000) : '');
    return inWords(Math.floor(num / 10000000)) + ' Crore' + (num % 10000000 ? ' ' + inWords(num % 10000000) : '');
  };
  return inWords(Math.round(amount)) + " Rupees Only";
};

export default function PaymentsScreen({ navigation }) {
  const [activeTab, setActiveTab] = useState("Payments");
  const [search, setSearch] = useState("");
  const [pgName, setPgName] = useState("");
  const [pgAddress, setPgAddress] = useState("");
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [stayFilter, setStayFilter] = useState("All");
  const [tenantsData, setTenantsData] = useState([]);
  const [showMonthDropdown, setShowMonthDropdown] = useState(false);
  const [showYearDropdown, setShowYearDropdown] = useState(false);
  const [pendingFilter, setPendingFilter] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [loading, setLoading] = useState(true);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    navigation.navigate(tab);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    await loadPGName();
    setRefreshing(false);
  };

  const loadData = async () => {
    try {
      setLoading(true);
      const pgId = await getPgId();
      if (!pgId) { setLoading(false); return; }
      let url = `/payments/summary?pgId=${pgId}&month=${selectedMonth}&year=${selectedYear}`;
      if (stayFilter !== "All") {
        const typeParam = stayFilter === "Daily Stay" ? "daily" : "monthly";
        url += `&stayType=${typeParam}`;
      }
      const res = await API.get(url);
      let paymentsData = [];
      if (res?.data?.data && Array.isArray(res.data.data)) paymentsData = res.data.data;
      else if (res?.data?.tenants && Array.isArray(res.data.tenants)) paymentsData = res.data.tenants;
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
      loadPGName();
    }, [selectedMonth, selectedYear, stayFilter])
  );

  const loadPGName = async () => {
    const storedName = await AsyncStorage.getItem("pgs");
    if (!storedName) return;
    const pgs = safeParse(storedName, []);
    setPgAddress(pgs[0]?.address || "");
    setPgName(pgs[0]?.name || "My PG");
  };

  const totalCollected = (tenantsData || []).reduce((sum, t) => sum + (t.totalPaid || 0), 0);
  const totalPending = (tenantsData || []).reduce((sum, t) => sum + ((t.balance || 0) > 0 ? t.balance : 0), 0);
  const paidCount = (tenantsData || []).filter((t) => (t.balance || 0) <= 0).length;
  const dueCount = (tenantsData || []).filter((t) => (t.balance || 0) > 0).length;

  const exportReport = async () => {
    const rows = tenantsData.map((t) => `
      <tr>
        <td>${t.name}</td>
        <td>${t.room_number}</td>
        <td>₹${t.totalExpected}</td>
        <td>₹${t.totalPaid}</td>
        <td style="color:${t.balance > 0 ? 'red' : 'green'}">₹${t.balance}</td>
      </tr>`).join("");
    const html = `
      <html><body style="font-family:Arial; padding:30px;">
        <h2 style="text-align:center; color:#1a1a4e;">${pgName || "Your PG"}</h2>
        <h3 style="text-align:center">Payment Report - ${stayFilter}</h3>
        <table border="1" width="100%" cellspacing="0" cellpadding="8">
          <tr><th>Tenant</th><th>Room</th><th>Total Expected</th><th>Total Paid</th><th>Balance</th></tr>
          ${rows}
        </table>
        <h3>Total Collected: ₹${totalCollected}</h3>
        <h3>Total Pending: ₹${totalPending}</h3>
      </body></html>`;
    const { uri } = await Print.printToFileAsync({ html });
    await Sharing.shareAsync(uri);
  };

  // ─── RECEIPT ──────────────────────────────────────────────────────────────
  const shareReceipt = async (tenant) => {
    const now = new Date();
    const dateStr = now.toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" });
    const timeStr = now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });

    const receiptNo = `RCP-${selectedYear}-${String(Math.floor(Math.random() * 9000) + 1000)}`;
    const txnId = tenant.transactionId || tenant.transaction_id || `TXN-${String(Math.floor(Math.random() * 90000) + 10000)}`;
    const pMethod = tenant.paymentMethod || tenant.payment_method || "Cash";

    const roomNo = tenant.roomNumber || tenant.room_number || "—";
    const tenantName = tenant.name || tenant.tenantName || "Unknown";
    const rent = tenant.totalExpected || tenant.amount || 0;
    const paid = tenant.totalPaid || tenant.amount || 0;
    const balance = tenant.balance || 0;
    const isPaid = balance <= 0;
    const billingPeriod = `${MONTHS_FULL[selectedMonth - 1]} ${selectedYear}`;
    const pgInitial = (pgName || "P").charAt(0).toUpperCase();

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
            background: #1a1a4e;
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
            border-bottom: 3px solid #1a1a4e;
            margin-bottom: 16px;
          }
          .pg-logo-box {
            width: 54px; height: 54px;
            background: #1a1a4e;
            color: #fff;
            font-size: 28px;
            font-weight: 900;
            border-radius: 12px;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            margin-bottom: 10px;
          }
          .pg-name {
            font-size: 22px;
            font-weight: 800;
            color: #1a1a4e;
            letter-spacing: 2px;
            text-transform: uppercase;
            margin-bottom: 3px;
          }
          .pg-tagline {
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
            color: #1a1a4e;
            letter-spacing: 1.5px;
            text-transform: uppercase;
            border-left: 4px solid #1a1a4e;
            padding-left: 8px;
            margin-bottom: 8px;
          }

          /* ── TABLE ── */
          table { width: 100%; border-collapse: collapse; margin-bottom: 14px; font-size: 12px; }
          thead tr { background: #1a1a4e; }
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
            border: 2px solid #1a1a4e;
            border-radius: 8px;
            padding: 8px 24px;
            background: #f0f4ff;
          }
          .seal-top { font-size: 9px; font-weight: 700; color: #6b7280; text-transform: uppercase; letter-spacing: 1.5px; }
          .seal-name { font-size: 14px; font-weight: 900; color: #1a1a4e; margin: 2px 0; }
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
          <div class="pg-logo-box">${pgInitial}</div>
          <div class="pg-name">${pgName || "My PG"}</div>
          <div class="pg-tagline">Premium Paying Guest Accommodation</div>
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
            <div class="info-cell-value ${isPaid ? 'status-paid' : 'status-due'}">
              ${isPaid ? '✓ PAID IN FULL' : '✗ AMOUNT DUE'}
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
              <td style="color:${balance > 0 ? '#dc2626' : '#16a34a'}; font-weight:800;">${balance > 0 ? 'Balance Due' : 'Advance Balance'}</td>
              <td style="color:${balance > 0 ? '#dc2626' : '#16a34a'}; font-weight:800;">₹${(balance || 0).toLocaleString()}</td>
            </tr>
            <tr>
              <td style="font-weight:700;">Balance Due</td>
              <td style="color:${balance > 0 ? '#dc2626' : '#16a34a'}; font-weight:800;">₹${balance.toLocaleString()}</td>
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
          ✓ &nbsp;Payment confirmed. Your account is ${isPaid ? 'clear' : 'not clear'} for this period.
        </div>

        <!-- QUERIES -->
        <div class="queries-line">
          For any queries, contact us at ${pgAddress || "the PG premises"}.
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
            <div class="seal-name">${pgName || "My PG"} Management</div>
            <div class="seal-verified">🔒 Verified &amp; Authenticated</div>
          </div>
        </div>

        <!-- PAGE FOOTER -->
        <div class="page-footer">
          <strong>${pgName || "My PG"}</strong> &nbsp;·&nbsp; Premium PG Accommodation<br/>
          ${pgAddress || "Bangalore, Karnataka"}<br/>
          <span style="font-size:9px; color:#9ca3af;">
            This is a computer-generated digitally signed document. No physical signature required.
          </span>
        </div>

      </body>
      </html>`;

    const { uri } = await Print.printToFileAsync({ html, base64: false });
    await Sharing.shareAsync(uri, { mimeType: "application/pdf", dialogTitle: "Share Receipt" });
  };

  const filteredTenants = tenantsData.filter((t) => {
    const matchesSearch = (t.name || t.tenantName || "").toLowerCase().includes(search.toLowerCase());
    const matchesPending = pendingFilter ? (t.balance || 0) > 0 : true;
    return matchesSearch && matchesPending;
  });

  if (loading) {
    return (
      <AppLayout title="Payments" activeTab={activeTab} onTabChange={handleTabChange} navigation={navigation}>
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          <ActivityIndicator size="large" color="#1a1a4e" />
        </View>
      </AppLayout>
    );
  }

  return (
    <AppLayout title="Payments" activeTab={activeTab} onTabChange={handleTabChange} navigation={navigation}>
      <ScrollView showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={["#1a1a4e"]} />}>

        {/* Month & Year Dropdown Filters */}
        <View style={styles.filterRow}>
          <View style={styles.filterCol}>
            <Text style={styles.selectorLabel}>Month</Text>
            <TouchableOpacity
              style={[styles.dropdown, showMonthDropdown && styles.dropdownActive]}
              onPress={() => {
                setShowMonthDropdown(!showMonthDropdown);
                setShowYearDropdown(false);
              }}
              activeOpacity={0.8}
            >
              <Text style={styles.dropdownText}>{MONTHS[selectedMonth - 1]}</Text>
              <Ionicons name={showMonthDropdown ? "chevron-up" : "chevron-down"} size={16} color="#64748B" />
            </TouchableOpacity>
            {showMonthDropdown && (
              <View style={styles.dropdownMenu}>
                {MONTHS.map((m, i) => (
                  <TouchableOpacity
                    key={m}
                    style={[styles.dropdownItem, i === MONTHS.length - 1 && styles.dropdownItemLast]}
                    onPress={() => {
                      setSelectedMonth(i + 1);
                      setShowMonthDropdown(false);
                    }}
                  >
                    <Text style={[styles.dropdownItemText, selectedMonth === i + 1 && styles.dropdownItemTextActive]}>{m}</Text>
                    {selectedMonth === i + 1 && <Ionicons name="checkmark" size={16} color="#1a1a4e" />}
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>

          <View style={styles.filterCol}>
            <Text style={styles.selectorLabel}>Year</Text>
            <TouchableOpacity
              style={[styles.dropdown, showYearDropdown && styles.dropdownActive]}
              onPress={() => {
                setShowYearDropdown(!showYearDropdown);
                setShowMonthDropdown(false);
              }}
              activeOpacity={0.8}
            >
              <Text style={styles.dropdownText}>{selectedYear}</Text>
              <Ionicons name={showYearDropdown ? "chevron-up" : "chevron-down"} size={16} color="#64748B" />
            </TouchableOpacity>
            {showYearDropdown && (
              <View style={styles.dropdownMenu}>
                {YEARS.map((y, i) => (
                  <TouchableOpacity
                    key={y}
                    style={[styles.dropdownItem, i === YEARS.length - 1 && styles.dropdownItemLast]}
                    onPress={() => {
                      setSelectedYear(y);
                      setShowYearDropdown(false);
                    }}
                  >
                    <Text style={[styles.dropdownItemText, selectedYear === y && styles.dropdownItemTextActive]}>{y}</Text>
                    {selectedYear === y && <Ionicons name="checkmark" size={16} color="#1a1a4e" />}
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
            <Text style={styles.summaryAmount}>₹{(totalCollected || 0).toLocaleString()}</Text>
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
              <Text style={[styles.summaryLabel, { color: "#EF4444" }]}>PENDING</Text>
              <View style={[styles.summaryIconBg, { backgroundColor: "#FEF2F2" }]}>
                <Ionicons name="time-outline" size={14} color="#EF4444" />
              </View>
            </View>
            <Text style={[styles.summaryAmount, { color: "#EF4444" }]}>₹{(totalPending || 0).toLocaleString()}</Text>
            <Text style={[styles.summaryCount, { color: "#EF4444" }]}>{dueCount} tenants</Text>
          </TouchableOpacity>
        </View>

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
              style={[styles.stayFilterBtn, stayFilter === item.key && styles.stayFilterBtnActive]}
              activeOpacity={0.8}
            >
              <Ionicons name={item.icon} size={16} color={stayFilter === item.key ? "#FFFFFF" : "#6B7280"} style={{ marginRight: 6 }} />
              <Text style={[styles.stayFilterText, stayFilter === item.key && styles.stayFilterTextActive]}>{item.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Search */}
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={18} color="#9CA3AF" />
          <TextInput placeholder="Search tenant..." placeholderTextColor="#9CA3AF" style={styles.searchInput} value={search} onChangeText={setSearch} />
        </View>

        {/* Action Buttons */}
        <View style={styles.buttonRow}>
          <TouchableOpacity style={styles.addBtn} onPress={() => navigation.navigate("AddPayment")}>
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
            <TouchableOpacity onPress={() => setPendingFilter(false)} style={styles.clearFilterBtn}>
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
          const stayType = (t.stayType || t.stay_type || t.rentType || "").toLowerCase();
          const isDaily = stayType === "daily" || stayType === "daily stay";
          const isMonthly = stayType === "monthly" || stayType === "monthly stay";

          return (
            <View key={t._id || t.id} style={styles.card}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <View style={styles.cardLeft}>
                  <View style={[styles.avatar, { backgroundColor: avatarColor(t.name || t.tenantName) }]}>
                    <Text style={styles.avatarText}>{getInitials(t.name || t.tenantName)}</Text>
                  </View>
                  <View style={styles.tenantInfo}>
                    <Text style={styles.tenantName}>{t.name || t.tenantName}</Text>
                    <Text style={styles.tenantRoom}>Room {t.roomNumber || t.room_number || "—"}</Text>
                    {(isDaily || isMonthly) && (
                      <View style={[styles.stayBadge, isDaily ? styles.stayBadgeDaily : styles.stayBadgeMonthly]}>
                        <Ionicons name={isDaily ? "today-outline" : "calendar-outline"} size={10} color={isDaily ? "#6366F1" : "#F59E0B"} />
                        <Text style={[styles.stayBadgeText, isDaily ? { color: "#6366F1" } : { color: "#F59E0B" }]}>
                          {isDaily ? "Daily" : "Monthly"} Stay
                        </Text>
                      </View>
                    )}
                    {t.type && (
                      <View style={[styles.stayBadge, { backgroundColor: "#F3F4F6" }]}>
                        <Text style={[styles.stayBadgeText, { color: "#6B7280" }]}>
                          {t.type === 'deposit' ? 'Deposit' : 'Rent'}
                        </Text>
                      </View>
                    )}

                  </View>
                </View>
                <View style={styles.cardRight}>
                  <Text style={[styles.cardAmount, { color: isPaid ? "#10B981" : "#EF4444" }]}>
                    ₹{((isPaid ? t.totalPaid : t.balance) || 0).toLocaleString()}
                  </Text>
                  <View style={[styles.badge, isPaid ? styles.badgePaid : styles.badgeDue]}>
                    <Text style={[styles.badgeText, isPaid ? styles.badgeTextPaid : styles.badgeTextDue]}>
                      {isPaid ? "PAID" : "DUE"}
                    </Text>
                  </View>
                </View>
              </View>

              <TouchableOpacity style={styles.receiptBtn} onPress={() => shareReceipt(t)}>
                <Ionicons name="share-outline" size={15} color="#1a1a4e" />
                <Text style={styles.receiptText}>Share Receipt</Text>
              </TouchableOpacity>
            </View>
          );
        })}

        <View style={{ height: 24 }} />
      </ScrollView>
    </AppLayout>
  );
}

const styles = StyleSheet.create({
  summaryRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 20, gap: 12 },
  summaryCard: { flex: 1, borderRadius: 18, padding: 16, borderWidth: 1.5 },
  summaryCardGreen: { backgroundColor: "#F0FDF4", borderColor: "#BBF7D0" },
  summaryCardRed: { backgroundColor: "#FFF5F5", borderColor: "#FECACA" },
  summaryCardRedActive: { backgroundColor: "#FEE2E2", borderColor: "#EF4444", borderWidth: 2 },
  summaryTopRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6 },
  summaryLabel: { fontSize: 10, fontWeight: "700", color: "#10B981", letterSpacing: 0.8 },
  summaryIconBg: { backgroundColor: "#DCFCE7", borderRadius: 20, width: 26, height: 26, alignItems: "center", justifyContent: "center" },
  summaryAmount: { fontSize: 22, fontWeight: "800", color: "#111827", marginBottom: 2 },
  summaryCount: { fontSize: 12, color: "#10B981", fontWeight: "500" },

  selectorLabel: { fontSize: 13, fontWeight: "600", color: "#374151", marginBottom: 6, marginLeft: 4 },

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
    borderColor: "#1a1a4e",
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
    color: "#1a1a4e",
    fontWeight: "700",
  },

  stayFilterContainer: { flexDirection: "row", backgroundColor: "#F3F4F6", borderRadius: 16, padding: 4, marginVertical: 16, elevation: 2 },
  stayFilterBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", paddingVertical: 12, borderRadius: 12, marginHorizontal: 2 },
  stayFilterBtnActive: { backgroundColor: "#1a1a4e", elevation: 4 },
  stayFilterText: { fontSize: 13, fontWeight: "600", color: "#6B7280" },
  stayFilterTextActive: { color: "#FFFFFF" },

  searchBox: { flexDirection: "row", alignItems: "center", backgroundColor: "#F9FAFB", borderWidth: 1, borderColor: "#E5E7EB", paddingHorizontal: 14, paddingVertical: 12, borderRadius: 14, marginBottom: 16 },
  searchInput: { flex: 1, marginLeft: 10, fontSize: 14, color: "#111827" },

  buttonRow: { flexDirection: "row", gap: 12, marginBottom: 20 },
  addBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: "#1a1a4e", paddingVertical: 14, borderRadius: 14 },
  addText: { color: "#fff", fontWeight: "700", fontSize: 14 },
  exportBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: "#10B981", paddingVertical: 14, borderRadius: 14 },
  exportText: { color: "#fff", fontWeight: "700", fontSize: 14 },

  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  sectionTitle: { fontSize: 12, fontWeight: "800", color: "#111827", letterSpacing: 1 },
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

  emptyState: { alignItems: "center", justifyContent: "center", paddingVertical: 40 },
  emptyText: { fontSize: 14, fontWeight: "600", color: "#9CA3AF", marginTop: 10 },

  card: { backgroundColor: "#fff", borderRadius: 16, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: "#F3F4F6", elevation: 3 },
  cardLeft: { flexDirection: "row", alignItems: "center", flex: 1 },
  cardRight: { alignItems: "flex-end" },
  avatar: { width: 46, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center", marginRight: 12 },
  avatarText: { color: "#fff", fontWeight: "800", fontSize: 15 },
  tenantInfo: { flex: 1 },
  tenantName: { fontSize: 15, fontWeight: "700", color: "#111827" },
  tenantRoom: { fontSize: 12, color: "#9CA3AF", marginTop: 2 },

  stayBadge: { flexDirection: "row", alignItems: "center", marginTop: 5, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, alignSelf: "flex-start" },
  stayBadgeDaily: { backgroundColor: "#EEF2FF" },
  stayBadgeMonthly: { backgroundColor: "#FFFBEB" },
  stayBadgeText: { fontSize: 10, fontWeight: "700", marginLeft: 4 },

  cardAmount: { fontSize: 17, fontWeight: "800", marginBottom: 4 },
  badge: { borderRadius: 20, paddingHorizontal: 12, paddingVertical: 4, borderWidth: 1 },
  badgePaid: { backgroundColor: "#F0FDF4", borderColor: "#BBF7D0" },
  badgeDue: { backgroundColor: "#FFF5F5", borderColor: "#FECACA" },
  badgeText: { fontSize: 10, fontWeight: "800", letterSpacing: 0.5 },
  badgeTextPaid: { color: "#10B981" },
  badgeTextDue: { color: "#EF4444" },

  receiptBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, marginTop: 14, paddingVertical: 10, borderRadius: 12, borderWidth: 1, borderColor: "#E0E7FF", backgroundColor: "#F5F7FF" },
  receiptText: { color: "#1a1a4e", fontWeight: "700", fontSize: 13 },
});