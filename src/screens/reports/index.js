import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { Picker } from "@react-native-picker/picker";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import AsyncStorage from "@react-native-async-storage/async-storage";
import AppLayout from "../../layout/AppLayout";
import API from "../../services/api";
import { getPgId } from "../../helper/pgHelper";

export default function ReportsScreen({ navigation }) {
  const [activeTab, setActiveTab] = useState("Dashboard");
  const [selectedMonth, setSelectedMonth] = useState(
    new Date().getMonth() + 1
  );
  const [selectedYear, setSelectedYear] = useState(
    new Date().getFullYear()
  );
  const [pgName, setPgName] = useState("");
  const [loading, setLoading] = useState(false);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    navigation.navigate(tab);
  };

  /* -------- LOAD PG NAME -------- */
  useEffect(() => {
    const loadPG = async () => {
   const storedName = await AsyncStorage.getItem("pgs");

  if (!storedName) {
   return null
  } else {
    const pgs = JSON.parse(storedName);
    setPgName(pgs[0].name);
  }
    };
    loadPG();
  }, []);

  /* -------- GENERATE REPORT -------- */
  const generateReport = async (type) => {
    try {
      setLoading(true);
      const pgId = await getPgId();
      const month = String(selectedMonth).padStart(2, "0");
      const year = String(selectedYear);

      let htmlContent = "";

      /* ---------- TENANTS ---------- */
      if (type === "Tenants") {
        const res = await API.get(`/tenants?pgId=${pgId}`);
        let tenantsData = [];
        if (res && res.data && Array.isArray(res.data)) {
          tenantsData = res.data;
        } else if (res && Array.isArray(res)) {
          tenantsData = res;
        }
        const tenants = tenantsData;

        const rows = tenants
          .map(
            (t) => `
            <tr>
              <td>${t.name || t.tenantName || "-"}</td>
              <td>${t.phone || "-"}</td>
              <td>${t.joiningDate || t.joining_date || "-"}</td>
              <td>${t.status || t.tenantStatus || "-"}</td>
            </tr>`
          )
          .join("");

        htmlContent = `
          <h3>Tenants Report</h3>
          <table border="1" width="100%" cellspacing="0" cellpadding="6">
            <tr>
              <th>Name</th>
              <th>Phone</th>
              <th>Joined</th>
              <th>Status</th>
            </tr>
            ${rows}
          </table>`;
      }

      /* ---------- PAYMENTS ---------- */
      else if (type === "Payments") {
        const res = await API.get(`/payments?pgId=${pgId}&month=${selectedMonth}&year=${selectedYear}`);
        let paymentsData = [];
        if (res && res.data && Array.isArray(res.data)) {
          paymentsData = res.data;
        } else if (res && Array.isArray(res)) {
          paymentsData = res;
        }
        const payments = paymentsData;

        const rows = payments
          .map(
            (p) => `
            <tr>
              <td>${p.name || p.tenantName || "-"}</td>
              <td>₹${p.amount || 0}</td>
              <td>${p.month || "-"}/${p.year || "-"}</td>
              <td>${p.paymentDate || p.payment_date || "-"}</td>
            </tr>`
          )
          .join("");

        htmlContent = `
          <h3>Payments Report - ${month}/${year}</h3>
          <table border="1" width="100%" cellspacing="0" cellpadding="6">
            <tr>
              <th>Tenant</th>
              <th>Amount</th>
              <th>Month</th>
              <th>Date</th>
            </tr>
            ${rows}
          </table>`;
      }

      /* ---------- EXPENSES ---------- */
      else if (type === "Expenses") {
        const res = await API.get(`/expenses?pgId=${pgId}&month=${selectedMonth}`);
        let expensesData = [];
        if (res && res.data && Array.isArray(res.data)) {
          expensesData = res.data;
        } else if (res && Array.isArray(res)) {
          expensesData = res;
        }
        const expenses = expensesData;

        const rows = expenses
          .map(
            (e) => `
            <tr>
              <td>${e.title || e.expenseTitle || "-"}</td>
              <td>₹${e.amount || e.amountSpent || 0}</td>
              <td>${e.category || "-"}</td>
              <td>${e.expenseDate || e.expense_date || "-"}</td>
            </tr>`
          )
          .join("");

        htmlContent = `
          <h3>Expenses Report - ${month}/${year}</h3>
          <table border="1" width="100%" cellspacing="0" cellpadding="6">
            <tr>
              <th>Title</th>
              <th>Amount</th>
              <th>Category</th>
              <th>Date</th>
            </tr>
            ${rows}
          </table>`;
      }

      /* ---------- ROOMS ---------- */
      else if (type === "Rooms") {
        const res = await API.get(`/rooms?pgId=${pgId}`);
        let roomsData = [];
        if (res && res.data && Array.isArray(res.data)) {
          roomsData = res.data;
        } else if (res && Array.isArray(res)) {
          roomsData = res;
        }
        const rooms = roomsData;

        const rows = rooms
          .map(
            (r) => `
            <tr>
              <td>${r.roomNumber || r.room_number || "-"}</td>
              <td>${r.type || "-"}</td>
              <td>${r.capacity || 0}</td>
              <td>${r.occupiedBeds || r.occupied_beds || 0}</td>
              <td>₹${r.rentPerBed || r.rent_per_bed || 0}</td>
            </tr>`
          )
          .join("");

        htmlContent = `
          <h3>Rooms Report</h3>
          <table border="1" width="100%" cellspacing="0" cellpadding="6">
            <tr>
              <th>Room</th>
              <th>Type</th>
              <th>Capacity</th>
              <th>Occupied</th>
              <th>Rent/Bed</th>
            </tr>
            ${rows}
          </table>`;
      }

      if (!htmlContent) {
        setLoading(false);
        return;
      }

      const fullHtml = `
        <html>
          <body style="font-family: Arial, sans-serif; padding: 20px;">
            <h2 style="text-align:center; color:#1a1a4e;">${pgName || "My PG"}</h2>
            <h4 style="text-align:center;">${month}/${year}</h4>
            ${htmlContent}
            <p style="text-align:center; margin-top: 30px; color: #666;">
              Generated on ${new Date().toLocaleString()}
            </p>
          </body>
        </html>
      `;

      const { uri } = await Print.printToFileAsync({ html: fullHtml });
      await Sharing.shareAsync(uri);

    } catch (error) {
      console.log("Report generation error:", error);
      alert("Failed to generate report. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <AppLayout
        title="Reports"
        activeTab={activeTab}
        onTabChange={handleTabChange}
        navigation={navigation}
      >
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          <ActivityIndicator size="large" color="#1a1a4e" />
          <Text style={{ marginTop: 10 }}>Generating Report...</Text>
        </View>
      </AppLayout>
    );
  }

  return (
          ${rows}
        </table>
      `;
    }

    /* ---------- ROOMS ---------- */
    if (type === "Rooms") {
      const rooms = db.getAllSync(`
        SELECT room_number, type, capacity, rent_per_bed
        FROM rooms
      `);

      const rows = rooms
        .map(
          (r) => `
          <tr>
            <td>${r.room_number}</td>
            <td>${r.type}</td>
            <td>${r.capacity}</td>
            <td>₹${r.rent_per_bed}</td>
          </tr>`
        )
        .join("");

      htmlContent = `
        <h3>Rooms Report</h3>
        <table border="1" width="100%" cellspacing="0" cellpadding="6">
          <tr>
            <th>Room</th>
            <th>Type</th>
            <th>Capacity</th>
            <th>Rent/Bed</th>
          </tr>
          ${rows}
        </table>
      `;
    }

    /* ---------- PAYMENTS ---------- */
    if (type === "Payments") {
      const payments = db.getAllSync(
        `
        SELECT p.amount, p.payment_date, t.name
        FROM payments p
        LEFT JOIN tenants t ON t.id = p.tenant_id
        WHERE strftime('%m', p.payment_date) = ?
        AND strftime('%Y', p.payment_date) = ?
      `,
        [month, year]
      );

      const total = payments.reduce((sum, p) => sum + p.amount, 0);

      const rows = payments
        .map(
          (p) => `
          <tr>
            <td>${p.name}</td>
            <td>${p.payment_date}</td>
            <td>₹${p.amount}</td>
          </tr>`
        )
        .join("");

      htmlContent = `
        <h3>Payments Report (${selectedMonth}/${year})</h3>
        <table border="1" width="100%" cellspacing="0" cellpadding="6">
          <tr>
            <th>Tenant</th>
            <th>Date</th>
            <th>Amount</th>
          </tr>
          ${rows}
        </table>
        <h4>Total Collected: ₹${total}</h4>
      `;
    }

    /* ---------- EXPENSES ---------- */
    if (type === "Expenses") {
      const expenses = db.getAllSync(
        `
        SELECT title, expense_date, amount
        FROM expenses
        WHERE strftime('%m', expense_date) = ?
        AND strftime('%Y', expense_date) = ?
      `,
        [month, year]
      );

      const total = expenses.reduce((sum, e) => sum + e.amount, 0);

      const rows = expenses
        .map(
          (e) => `
          <tr>
            <td>${e.title}</td>
            <td>${e.expense_date}</td>
            <td>₹${e.amount}</td>
          </tr>`
        )
        .join("");

      htmlContent = `
        <h3>Expenses Report (${selectedMonth}/${year})</h3>
        <table border="1" width="100%" cellspacing="0" cellpadding="6">
          <tr>
            <th>Title</th>
            <th>Date</th>
            <th>Amount</th>
          </tr>
          ${rows}
        </table>
        <h4>Total Expenses: ₹${total}</h4>
      `;
    }

    /* ---------- PROFIT ---------- */
    if (type === "Profit") {
      const revenue = db.getFirstSync(
        `
        SELECT SUM(amount) as total
        FROM payments
        WHERE strftime('%m', payment_date) = ?
        AND strftime('%Y', payment_date) = ?
      `,
        [month, year]
      )?.total || 0;

      const expense = db.getFirstSync(
        `
        SELECT SUM(amount) as total
        FROM expenses
        WHERE strftime('%m', expense_date) = ?
        AND strftime('%Y', expense_date) = ?
      `,
        [month, year]
      )?.total || 0;

      const profit = revenue - expense;

      htmlContent = `
        <h3>Profit Report (${selectedMonth}/${year})</h3>
        <p><strong>Total Revenue:</strong> ₹${revenue}</p>
        <p><strong>Total Expenses:</strong> ₹${expense}</p>
        <h2 style="color:${profit >= 0 ? "green" : "red"};">
          Net Profit: ₹${profit}
        </h2>
      `;
    }

    const html = `
      <html>
      <body style="font-family: Arial; padding: 30px;">
        <h2 style="text-align:center; color:#1a1a4e;">
          ${pgName || "Your PG"}
        </h2>
        <hr/>
        ${htmlContent}
        <hr/>
        <p style="text-align:center; font-size:12px;">
          Generated by ${pgName || "Your PG"} Management System
        </p>
      </body>
      </html>
    `;

    const { uri } = await Print.printToFileAsync({ html });
    await Sharing.shareAsync(uri);
  };

  return (
    <AppLayout
      title="Reports"
      activeTab={activeTab}
      onTabChange={handleTabChange}
      navigation={navigation}
    >
      <ScrollView>

        <Text style={styles.sectionTitle}>Select Month</Text>
        <Picker
          selectedValue={selectedMonth}
          onValueChange={(val) => setSelectedMonth(val)}
          style={{color : 'black'}}
          dropdownIconColor={'black'}
          
        >
          {[
            "January","February","March","April","May","June",
            "July","August","September","October","November","December"
          ].map((m, i) => (
            <Picker.Item key={i} label={m} value={i + 1} />
          ))}
        </Picker>

        <Text style={styles.sectionTitle}>Select Year</Text>
        <Picker
          selectedValue={selectedYear}
          onValueChange={(val) => setSelectedYear(val)}
           style={{color : 'black'}}
          dropdownIconColor={'black'}
        >
          {[2024, 2025, 2026, 2027].map((y) => (
            <Picker.Item key={y} label={String(y)} value={y} />
          ))}
        </Picker>

        <Text style={styles.sectionTitle}>Generate Report</Text>

        {["Tenants","Rooms","Payments","Expenses","Profit"].map((type) => (
          <TouchableOpacity
            key={type}
            style={styles.button}
            onPress={() => generateReport(type)}
          >
            <Text style={styles.buttonText}>{type} Report</Text>
          </TouchableOpacity>
        ))}

      </ScrollView>
    </AppLayout>
  );
}

const styles = StyleSheet.create({
  sectionTitle: {
    fontWeight: "600",
    marginTop: 20,
    marginBottom: 10,
  },
  button: {
    backgroundColor: "#1a1a4e",
    padding: 16,
    borderRadius: 14,
    marginBottom: 12,
    alignItems: "center",
  },
  buttonText: {
    color: "#fff",
    fontWeight: "600",
  },
});