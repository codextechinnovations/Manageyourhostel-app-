import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { Picker } from "@react-native-picker/picker";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import AsyncStorage from "@react-native-async-storage/async-storage";
import AppLayout from "../../layout/AppLayout";
import API from "../../services/api";
import { getHostelId, isValidHostelId } from "../../helper/hostelHelper";
import { safeParse } from "../../helper/safeParse";
import { showAlert } from "../../services/alertService";
import { getHostelLogoBase64, getLogoHtml } from "../../helper/logoHelper";
import { PRIMARY_GRADIENT } from "../../helper/color";

const MONTHS = [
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

// ─── Shared HTML helpers ────────────────────────────────────────────────────

const buildPageHtml = ({
  hostelName,
  hostelPhone,
  hostelEmail,
  hostelAddress,
  logoHtml,
  reportTitle,
  reportSubtitle,
  reportPeriod,
  statsCards,
  tableHtml,
  footerNote,
}) => `
<html>
<head>
  <meta charset="UTF-8" />
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;700&display=swap');

    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Poppins', Arial, sans-serif;
      background: #f5f6fa;
      color: #0c2461;
      padding: 0;
    }

    /* ── Header ── */
    .header {
      background: #0c2461;
      color: #fff;
      padding: 22px 32px 16px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .header-left { display: flex; align-items: center; gap: 12px; }
    .header-brand { font-size: 20px; font-weight: 700; letter-spacing: 0.5px; }
    .header-brand span { color: #f59e0b; }
    .header-tagline { font-size: 10px; color: #a5b4fc; margin-top: 3px; }
    .header-contact { text-align: right; font-size: 10px; color: #a5b4fc; line-height: 1.8; }

    /* ── Report title banner ── */
    .title-banner {
      background: #e8eaf6;
      border-left: 6px solid #0c2461;
      padding: 18px 32px;
    }
    .report-label {
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 2px;
      color: #6b7280;
      text-transform: uppercase;
      margin-bottom: 4px;
    }
    .report-title {
      font-size: 26px;
      font-weight: 700;
      color: #0c2461;
      letter-spacing: 1px;
      text-transform: uppercase;
    }
    .report-subtitle {
      font-size: 12px;
      color: #6b7280;
      margin-top: 4px;
    }
    .report-period {
      display: inline-block;
      margin-top: 10px;
      background: #0c2461;
      color: #fff;
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 1px;
      padding: 4px 14px;
      border-radius: 20px;
    }

    /* ── Stat cards ── */
    .stats-row {
      display: flex;
      gap: 16px;
      padding: 20px 32px;
      background: #fff;
      border-bottom: 1px solid #e5e7eb;
    }
    .stat-card {
      flex: 1;
      background: #f9fafb;
      border: 1px solid #e5e7eb;
      border-radius: 10px;
      padding: 14px 18px;
      text-align: center;
    }
    .stat-value {
      font-size: 28px;
      font-weight: 700;
      color: #0c2461;
      line-height: 1;
    }
    .stat-value.green  { color: #10b981; }
    .stat-value.red    { color: #ef4444; }
    .stat-value.orange { color: #f59e0b; }
    .stat-label {
      font-size: 10px;
      font-weight: 600;
      color: #9ca3af;
      text-transform: uppercase;
      letter-spacing: 1px;
      margin-top: 6px;
    }

    /* ── Table ── */
    .table-wrap { padding: 20px 32px; }
    table {
      width: 100%;
      border-collapse: collapse;
      background: #fff;
      border-radius: 10px;
      overflow: hidden;
      box-shadow: 0 1px 4px rgba(0,0,0,0.06);
    }
    thead tr { background: #0c2461; color: #fff; }
    thead th {
      padding: 12px 14px;
      text-align: left;
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 1px;
      text-transform: uppercase;
    }
    tbody tr:nth-child(even) { background: #f9fafb; }
    tbody td {
      padding: 11px 14px;
      font-size: 12px;
      color: #374151;
      border-bottom: 1px solid #f3f4f6;
      vertical-align: middle;
    }
    .no-data td { text-align: center; color: #9ca3af; padding: 28px; }

    /* row index */
    .row-index {
      width: 36px;
      font-weight: 700;
      color: #9ca3af;
      text-align: center;
    }

    /* Status badge */
    .badge {
      display: inline-block;
      padding: 3px 10px;
      border-radius: 20px;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.5px;
      text-transform: uppercase;
    }
    .badge-active   { background: #d1fae5; color: #065f46; }
    .badge-inactive { background: #f3f4f6; color: #6b7280; }
    .badge-paid     { background: #d1fae5; color: #065f46; }
    .badge-pending  { background: #fef3c7; color: #92400e; }

    /* Summary box for profit */
    .summary-box {
      background: #fff;
      border-radius: 12px;
      padding: 28px 32px;
      box-shadow: 0 1px 4px rgba(0,0,0,0.06);
    }
    .summary-row { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #f3f4f6; font-size: 14px; }
    .summary-row:last-child { border-bottom: none; }
    .profit-line { font-size: 20px; font-weight: 700; margin-top: 8px; }
    .profit-line.green { color: #10b981; }
    .profit-line.red   { color: #ef4444; }

    /* footer note (total) */
    .footer-note {
      padding: 12px 32px;
      font-size: 13px;
      font-weight: 600;
      color: #374151;
      background: #fff;
      border-top: 2px solid #e5e7eb;
      text-align: right;
    }

    /* ── Page footer ── */
    .page-footer {
      margin-top: 24px;
      background: #0c2461;
      color: #a5b4fc;
      text-align: center;
      padding: 14px 32px;
      font-size: 10px;
      line-height: 1.8;
    }
    .page-footer strong { color: #fff; }
    .generated { text-align: center; color: #9ca3af; font-size: 10px; padding: 10px 32px 4px; }
  </style>
</head>
<body>

  <!-- HEADER -->
  <div class="header">
    <div class="header-left">
      ${logoHtml}
      <div>
        <div class="header-brand">${hostelName || "My Hostel"}</div>
        <div class="header-tagline">by Codex Tech Innovations &amp; Consultants LLP</div>
        <div class="header-tagline" style="margin-top:6px;">www.getyourstay.in</div>
      </div>
    </div>
    <div class="header-contact">
      <div><strong style="color:#fff;">${hostelName || "My Hostel"}</strong></div>
      ${hostelAddress ? `<div>${hostelAddress}</div>` : ""}
      ${hostelPhone ? `<div>Ph: ${hostelPhone}</div>` : ""}
      ${hostelEmail ? `<div>Email: ${hostelEmail}</div>` : ""}
    </div>
  </div>

  <!-- TITLE BANNER -->
  <div class="title-banner">
    <div class="report-label">Report</div>
    <div class="report-title">${reportTitle}</div>
    <div class="report-subtitle">${hostelName || "My Hostel"} &nbsp;•&nbsp; ${reportSubtitle}</div>
    ${reportPeriod ? `<div class="report-period">📅 ${reportPeriod}</div>` : ""}
  </div>

  <!-- STATS CARDS -->
  ${statsCards ? `<div class="stats-row">${statsCards}</div>` : ""}

  <!-- TABLE / CONTENT -->
  ${tableHtml}

  <!-- OPTIONAL TOTAL -->
  ${footerNote ? `<div class="footer-note">${footerNote}</div>` : ""}

  <!-- GENERATED ON -->
  <div class="generated">Generated on: ${new Date().toLocaleString("en-IN", { day: "2-digit", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" })} &nbsp;|&nbsp; Powered by Get Your Stay</div>

  <!-- PAGE FOOTER -->
  <div class="page-footer">
    <strong>Get Your Stay</strong> &nbsp;|&nbsp; Hostel Management Platform<br/>
    Codex Tech Innovations &amp; Consultants LLP &nbsp;|&nbsp; www.getyourstay.in &nbsp;|&nbsp; Bangalore, Karnataka
  </div>

</body>
</html>`;

const statCard = (value, label, colorClass = "") => `
  <div class="stat-card">
    <div class="stat-value ${colorClass}">${value}</div>
    <div class="stat-label">${label}</div>
  </div>`;

const badge = (status) => {
  const s = (status || "active").toLowerCase();
  if (s === "active") return `<span class="badge badge-active">ACTIVE</span>`;
  if (s === "inactive")
    return `<span class="badge badge-inactive">INACTIVE</span>`;
  if (s === "paid") return `<span class="badge badge-paid">PAID</span>`;
  if (s === "pending")
    return `<span class="badge badge-pending">PENDING</span>`;
  return `<span class="badge">${status.toUpperCase()}</span>`;
};

const emptyRow = (cols) =>
  `<tr class="no-data"><td colspan="${cols}">No records found</td></tr>`;

// ─── Screen ─────────────────────────────────────────────────────────────────

export default function ReportsScreen({ navigation }) {
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [hostelName, setHostelName] = useState("");
  const [hostelPhone, setHostelPhone] = useState("");
  const [hostelEmail, setHostelEmail] = useState("");
  const [hostelAddress, setHostelAddress] = useState("");
  const [logoHtml, setLogoHtml] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const loadHostel = async () => {
      const hostelId = await getHostelId();
      try {
        const res = await API.get(`/hostel/${hostelId}`);
        const hostel = res?.data?.data || res?.data || {};
        setHostelName(hostel.name || "My Hostel");
        setHostelPhone(hostel.phone || "");
        setHostelEmail(hostel.email || "");
        setHostelAddress(hostel.address || "");
      } catch (e) {
        const storedName = await AsyncStorage.getItem("hostels");
        if (storedName) {
          const hostels = safeParse(storedName, []);
          const hostel = hostels.find((p) => p._id === hostelId) || hostels[0] || {};
          setHostelName(hostel.name || "My Hostel");
          setHostelAddress(hostel.address || "");
        }
      }
      const logoBase64 = await getHostelLogoBase64(hostelId);
      setLogoHtml(getLogoHtml(logoBase64, 44));
    };
    loadHostel();
  }, []);

  const formatDate = (date) => {
    if (!date) return "-";
    try {
      return new Date(date).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
    } catch {
      return date;
    }
  };

  const generateReport = async (type) => {
    try {
      setLoading(true);
      const hostelId = await getHostelId();
      const monthName = MONTHS[selectedMonth - 1];

      let html = "";

      // ── TENANTS ────────────────────────────────────────────────────────────
      if (type === "Tenants") {
        const res = await API.get(`/tenants?hostelId=${hostelId}`);
        const data = res?.data?.data ?? res?.data ?? res ?? [];
        const tenants = Array.isArray(data) ? data : [];

        const active = tenants.filter(
          (t) => (t.status || "active").toLowerCase() === "active",
        ).length;
        const inactive = tenants.length - active;
        const rooms = [
          ...new Set(
            tenants.map((t) => t.roomNumber || t.room_number).filter(Boolean),
          ),
        ].length;

        const rows = tenants.length
          ? tenants
              .map(
                (t, i) => `
              <tr>
                <td class="row-index">${i + 1}</td>
                <td>
                  <strong>${t.name || t.tenantName || "-"}</strong>
                  <div style="font-size:10px;color:#9ca3af;">Tenant</div>
                </td>
                <td>${t.phone || "-"}</td>
                <td>${t.roomNumber || t.room_number || "-"}</td>
                <td>${formatDate(t.joiningDate || t.checkInDate)}</td>
                <td>${formatDate(t.checkoutDate)}</td>
                <td>${badge(t.status || t.tenantStatus || "active")}</td>
              </tr>`,
              )
              .join("")
          : emptyRow(7);

        html = buildPageHtml({
          hostelName,
          hostelPhone,
          hostelEmail,
          hostelAddress,
          logoHtml,
          reportTitle: "Tenants Report",
          reportSubtitle: "Tenant Occupancy Report",
          reportPeriod: `${monthName} ${selectedYear}`,
          statsCards:
            statCard(tenants.length, "Total Tenants") +
            statCard(inactive, "Inactive", "red") +
            statCard(active, "Active", "green") +
            statCard(rooms, "Rooms Used", "orange"),
          tableHtml: `
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Tenant Name</th>
                    <th>Phone Number</th>
                    <th>Room</th>
                    <th>Check-In Date</th>
                    <th>Check-Out Date</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>${rows}</tbody>
              </table>
            </div>`,
          footerNote: `${tenants.length} Total Tenants &nbsp;|&nbsp; ${active} Active &nbsp;|&nbsp; ${inactive} Inactive`,
        });
      }

      // ── PAYMENTS ───────────────────────────────────────────────────────────
      else if (type === "Payments") {
        const res = await API.get(
          `/payments?hostelId=${hostelId}&month=${selectedMonth}&year=${selectedYear}`,
        );
        const data = res?.data?.data ?? res?.data ?? res ?? [];
        const payments = Array.isArray(data) ? data : [];

        const total = payments.reduce((s, p) => s + (p.amount || 0), 0);
        const paid = payments.filter(
          (p) => (p.status || "paid").toLowerCase() === "paid",
        ).length;
        const pending = payments.length - paid;

        const rows = payments.length
          ? payments
              .map(
                (p, i) => `
              <tr>
                <td class="row-index">${i + 1}</td>
                <td><strong>${p.name || p.tenantName || "-"}</strong></td>
                <td>₹${(p.amount || 0).toLocaleString("en-IN")}</td>
                <td>${p.month || "-"}/${p.year || "-"}</td>
                <td>${formatDate(p.paymentDate || p.payment_date)}</td>
                <td>${p.mode || "Cash"}</td>
                <td>${badge(p.status || "paid")}</td>
              </tr>`,
              )
              .join("")
          : emptyRow(7);

        html = buildPageHtml({
          hostelName,
          hostelPhone,
          hostelEmail,
          hostelAddress,
          logoHtml,
          reportTitle: "Payments Report",
          reportSubtitle: `${monthName} ${selectedYear}`,
          reportPeriod: `${monthName} ${selectedYear}`,
          statsCards:
            statCard(payments.length, "Total Entries") +
            statCard(paid, "Paid", "green") +
            statCard(pending, "Pending", "orange") +
            statCard(`₹${total.toLocaleString("en-IN")}`, "Total Collected"),
          tableHtml: `
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Tenant</th>
                    <th>Amount</th>
                    <th>Month / Year</th>
                    <th>Paid On</th>
                    <th>Mode</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>${rows}</tbody>
              </table>
            </div>`,
          footerNote: `Total Collected: ₹${total.toLocaleString("en-IN")}`,
        });
      }

      // ── EXPENSES ───────────────────────────────────────────────────────────
      else if (type === "Expenses") {
        const res = await API.get(
          `/expenses?hostelId=${hostelId}&month=${selectedMonth}`,
        );
        const data = res?.data?.data ?? res?.data ?? res ?? [];
        const expenses = Array.isArray(data) ? data : [];

        const total = expenses.reduce((s, e) => s + (e.amount || 0), 0);
        const categories = [
          ...new Set(expenses.map((e) => e.category).filter(Boolean)),
        ].length;

        const rows = expenses.length
          ? expenses
              .map(
                (e, i) => `
              <tr>
                <td class="row-index">${i + 1}</td>
                <td><strong>${e.title || e.expenseTitle || "-"}</strong></td>
                <td>₹${(e.amount || 0).toLocaleString("en-IN")}</td>
                <td>${e.category || "-"}</td>
                <td>${formatDate(e.expenseDate || e.expense_date)}</td>
              </tr>`,
              )
              .join("")
          : emptyRow(5);

        html = buildPageHtml({
          hostelName,
          hostelPhone,
          hostelEmail,
          hostelAddress,
          logoHtml,
          reportTitle: "Expenses Report",
          reportSubtitle: `${monthName} ${selectedYear}`,
          reportPeriod: `${monthName} ${selectedYear}`,
          statsCards:
            statCard(expenses.length, "Total Expenses") +
            statCard(categories, "Categories") +
            statCard(`₹${total.toLocaleString("en-IN")}`, "Total Spent", "red"),
          tableHtml: `
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Title</th>
                    <th>Amount</th>
                    <th>Category</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>${rows}</tbody>
              </table>
            </div>`,
          footerNote: `Total Expenses: ₹${total.toLocaleString("en-IN")}`,
        });
      }

      // ── ROOMS ──────────────────────────────────────────────────────────────
      else if (type === "Rooms") {
        const res = await API.get(`/rooms?hostelId=${hostelId}`);
        const data = res?.data?.data ?? res?.data ?? res ?? [];
        const rooms = Array.isArray(data) ? data : [];

        const totalBeds = rooms.reduce((s, r) => s + (r.capacity || 0), 0);
        const occupiedBeds = rooms.reduce(
          (s, r) => s + (r.occupiedBeds || r.occupied_beds || 0),
          0,
        );
        const vacant = totalBeds - occupiedBeds;

        const rows = rooms.length
          ? rooms
              .map(
                (r, i) => `
              <tr>
                <td class="row-index">${i + 1}</td>
                <td><strong>${r.roomNumber || r.room_number || "-"}</strong></td>
                <td>${(r.type || r.roomType || "-").toUpperCase()}</td>
                <td>${r.capacity || 0}</td>
                <td>${r.occupiedBeds || r.occupied_beds || 0}</td>
                <td>${(r.capacity || 0) - (r.occupiedBeds || r.occupied_beds || 0)}</td>
                <td>₹${(r.rentPerBed || r.rent_per_bed || 0).toLocaleString("en-IN")}</td>
              </tr>`,
              )
              .join("")
          : emptyRow(7);

        html = buildPageHtml({
          hostelName,
          hostelPhone,
          hostelEmail,
          hostelAddress,
          logoHtml,
          reportTitle: "Rooms Report",
          reportSubtitle: "Room Occupancy Overview",
          reportPeriod: `${monthName} ${selectedYear}`,
          statsCards:
            statCard(rooms.length, "Total Rooms") +
            statCard(totalBeds, "Total Beds") +
            statCard(occupiedBeds, "Occupied", "red") +
            statCard(vacant, "Vacant", "green"),
          tableHtml: `
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Room No.</th>
                    <th>Type</th>
                    <th>Capacity</th>
                    <th>Occupied</th>
                    <th>Vacant</th>
                    <th>Rent / Bed</th>
                  </tr>
                </thead>
                <tbody>${rows}</tbody>
              </table>
            </div>`,
          footerNote: `${rooms.length} Rooms &nbsp;|&nbsp; ${occupiedBeds} Occupied Beds &nbsp;|&nbsp; ${vacant} Vacant Beds`,
        });
      }

      // ── PROFIT ─────────────────────────────────────────────────────────────
      else if (type === "Profit") {
        const [pRes, eRes] = await Promise.all([
          API.get(
            `/payments?hostelId=${hostelId}&month=${selectedMonth}&year=${selectedYear}`,
          ),
          API.get(`/expenses?hostelId=${hostelId}&month=${selectedMonth}`),
        ]);

        const pData = pRes?.data?.data ?? pRes?.data ?? pRes ?? [];
        const eData = eRes?.data?.data ?? eRes?.data ?? eRes ?? [];
        const payments = Array.isArray(pData) ? pData : [];
        const expenses = Array.isArray(eData) ? eData : [];

        const revenue = payments.reduce((s, p) => s + (p.amount || 0), 0);
        const expTotal = expenses.reduce((s, e) => s + (e.amount || 0), 0);
        const profit = revenue - expTotal;
        const isProfit = profit >= 0;

        html = buildPageHtml({
          hostelName,
          hostelPhone,
          hostelEmail,
          hostelAddress,
          logoHtml,
          reportTitle: "Profit Report",
          reportSubtitle: `Financial Summary • ${monthName} ${selectedYear}`,
          reportPeriod: `${monthName} ${selectedYear}`,
          statsCards:
            statCard(
              `₹${revenue.toLocaleString("en-IN")}`,
              "Total Revenue",
              "green",
            ) +
            statCard(
              `₹${expTotal.toLocaleString("en-IN")}`,
              "Total Expenses",
              "red",
            ) +
            statCard(
              `₹${Math.abs(profit).toLocaleString("en-IN")}`,
              isProfit ? "Net Profit" : "Net Loss",
              isProfit ? "green" : "red",
            ),
          tableHtml: `
            <div class="table-wrap">
              <div class="summary-box">
                <div class="summary-row">
                  <span>Total Revenue Collected</span>
                  <span style="color:#10b981;font-weight:700;">₹${revenue.toLocaleString("en-IN")}</span>
                </div>
                <div class="summary-row">
                  <span>Total Expenses Incurred</span>
                  <span style="color:#ef4444;font-weight:700;">₹${expTotal.toLocaleString("en-IN")}</span>
                </div>
                <div class="summary-row">
                  <span>Net ${isProfit ? "Profit" : "Loss"}</span>
                  <span class="profit-line ${isProfit ? "green" : "red"}">
                    ${isProfit ? "+" : "-"}₹${Math.abs(profit).toLocaleString("en-IN")}
                  </span>
                </div>
                <div class="summary-row" style="margin-top:8px;">
                  <span style="color:#9ca3af;font-size:12px;">Profit Margin</span>
                  <span style="color:#9ca3af;font-size:12px;">
                    ${revenue > 0 ? ((profit / revenue) * 100).toFixed(1) + "%" : "N/A"}
                  </span>
                </div>
              </div>
            </div>`,
          footerNote: null,
        });
      }

      // ── SECURITY DEPOSIT ───────────────────────────────────────────────────
      else if (type === "Security Deposit") {
        const [tRes, pRes] = await Promise.all([
          API.get(`/tenants?hostelId=${hostelId}`),
          API.get(`/payments?hostelId=${hostelId}&type=deposit`),
        ]);
        const tData = tRes?.data?.data ?? tRes?.data ?? tRes ?? [];
        const tenants = Array.isArray(tData) ? tData : [];
        const pData = pRes?.data?.data ?? pRes?.data ?? pRes ?? [];
        const depositPayments = Array.isArray(pData) ? pData : [];

        const depositDateMap = {};
        depositPayments.forEach((p) => {
          const tid = p.tenant_id || p.tenantId;
          if (tid) {
            depositDateMap[tid.toString()] =
              p.paymentDate || p.payment_date || p.createdAt || p.created_at;
          }
        });

        const rows = tenants.length
          ? tenants
              .map(
                (t, i) => `
              <tr>
                <td class="row-index">${i + 1}</td>
                <td><strong>${t.name || t.tenantName || "-"}</strong></td>
                <td>${t.phone || "-"}</td>
                <td>${t.roomNumber || t.room_number || "-"}</td>
                <td>₹${(t.securityDeposit || t.deposit || t.advanceAmount || 0).toLocaleString("en-IN")}</td>
                <td>${formatDate(depositDateMap[(t._id || t.id)?.toString()])}</td>
                <td>${badge(t.status || t.tenantStatus || "active")}</td>
              </tr>`,
              )
              .join("")
          : emptyRow(7);

        const totalDeposits = tenants.reduce(
          (s, t) =>
            s + (t.securityDeposit || t.deposit || t.advanceAmount || 0),
          0,
        );
        const activeDeposits = tenants
          .filter((t) => (t.status || "active").toLowerCase() === "active")
          .reduce(
            (s, t) =>
              s + (t.securityDeposit || t.deposit || t.advanceAmount || 0),
            0,
          );
        const vacatedDeposits = tenants
          .filter((t) => (t.status || "").toLowerCase() === "moved_out")
          .reduce(
            (s, t) =>
              s + (t.securityDeposit || t.deposit || t.advanceAmount || 0),
            0,
          );

        html = buildPageHtml({
          hostelName,
          hostelPhone,
          hostelEmail,
          hostelAddress,
          logoHtml,
          reportTitle: "Security Deposit Report",
          reportSubtitle: "Tenant Deposit Summary",
          reportPeriod: `${monthName} ${selectedYear}`,
          statsCards:
            statCard(tenants.length, "Total Tenants") +
            statCard(
              `₹${totalDeposits.toLocaleString("en-IN")}`,
              "Total Deposits",
            ) +
            statCard(
              `₹${activeDeposits.toLocaleString("en-IN")}`,
              "Held (Active)",
              "orange",
            ) +
            statCard(
              `₹${vacatedDeposits.toLocaleString("en-IN")}`,
              "To Refund",
              "red",
            ),
          tableHtml: `
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Tenant Name</th>
                    <th>Phone Number</th>
                    <th>Room</th>
                    <th>Security Deposit</th>
                    <th>Deposit Paid On</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>${rows}</tbody>
              </table>
            </div>`,
          footerNote: `Total Security Deposits: ₹${totalDeposits.toLocaleString("en-IN")}`,
        });
      }

      if (!html) {
        setLoading(false);
        return;
      }

      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri);
    } catch (error) {
      console.log("Report generation error:", error);
      showAlert("Error", "Failed to generate report. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <AppLayout title="Reports" navigation={navigation}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#0c2461" />
          <Text style={{ marginTop: 10 }}>Generating Report...</Text>
        </View>
      </AppLayout>
    );
  }

  return (
    <AppLayout title="Reports" navigation={navigation}>
      <ScrollView style={styles.container}>
        <Text style={styles.sectionTitle}>Select Month</Text>
        <View style={styles.pickerContainer}>
          <Picker
            selectedValue={selectedMonth}
            onValueChange={(val) => setSelectedMonth(val)}
            style={{ color: "black" }}
          >
            {MONTHS.map((m, i) => (
              <Picker.Item key={i} label={m} value={i + 1} />
            ))}
          </Picker>
        </View>

        <Text style={styles.sectionTitle}>Select Year</Text>
        <View style={styles.pickerContainer}>
          <Picker
            selectedValue={selectedYear}
            onValueChange={(val) => setSelectedYear(val)}
            style={{ color: "black" }}
          >
            {[2024, 2025, 2026, 2027].map((y) => (
              <Picker.Item key={y} label={String(y)} value={y} />
            ))}
          </Picker>
        </View>

        <Text style={styles.sectionTitle}>Generate Report</Text>
        {[
          { key: "Tenants", icon: "people-outline" },
          { key: "Rooms", icon: "business-outline" },
          { key: "Payments", icon: "card-outline" },
          { key: "Expenses", icon: "receipt-outline" },
          { key: "Profit", icon: "trending-up-outline" },
          { key: "Security Deposit", icon: "shield-checkmark-outline" },
        ].map(({ key: type, icon }) => (
          <TouchableOpacity
            key={type}
            activeOpacity={0.85}
            onPress={() => generateReport(type)}
            style={styles.buttonWrapper}
          >
            <LinearGradient
              colors={PRIMARY_GRADIENT}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.button}
            >
              <Ionicons name={icon} size={18} color="#fff" />
              <Text style={styles.buttonText}>{type} Report</Text>
            </LinearGradient>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </AppLayout>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16 },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  sectionTitle: {
    fontWeight: "600",
    marginTop: 16,
    marginBottom: 8,
    fontSize: 14,
    color: "#374151",
  },
  pickerContainer: {
    backgroundColor: "#f3f4f6",
    borderRadius: 12,
    overflow: "hidden",
  },
  buttonWrapper: {
    borderRadius: 14,
    marginBottom: 12,
    overflow: "hidden",
  },
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
    paddingHorizontal: 16,
  },
  buttonText: { color: "#fff", fontWeight: "600", fontSize: 15 },
});
