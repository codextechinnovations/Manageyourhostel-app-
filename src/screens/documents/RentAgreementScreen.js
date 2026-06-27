import { showAlert } from "../../services/alertService";
import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Modal,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { WebView } from "react-native-webview";
import AsyncStorage from "@react-native-async-storage/async-storage";
import AppLayout from "../../layout/AppLayout";
import API from "../../services/api";
import { getHostelId } from "../../helper/hostelHelper";
import { safeParse } from "../../helper/safeParse";
import { getHostelLogoBase64, getLogoHtml } from "../../helper/logoHelper";

const F = {
  regular: { fontFamily: "Poppins_400Regular" },
  medium: { fontFamily: "Poppins_500Medium" },
  semibold: { fontFamily: "Poppins_600SemiBold" },
  bold: { fontFamily: "Poppins_700Bold" },
};

export default function RentAgreementScreen({ route, navigation }) {
  const preSelectedTenant = route.params?.tenant;
  const [tenants, setTenants] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [selectedFloor, setSelectedFloor] = useState("All Floors");
  const [selectedRoom, setSelectedRoom] = useState("All Rooms");
  const [selectedTenant, setSelectedTenant] = useState(null);
  const [showFloorDropdown, setShowFloorDropdown] = useState(false);
  const [showRoomDropdown, setShowRoomDropdown] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [previewVisible, setPreviewVisible] = useState(false);
  const [htmlContent, setHtmlContent] = useState("");
  const [hostelName, setHostelName] = useState("");
  const [hostelAddress, setHostelAddress] = useState("");
  const [logoHtml, setLogoHtml] = useState("");
  const [ownerName, setOwnerName] = useState("");

  const loadData = async () => {
    try {
      setLoading(true);
      const hostelId = await getHostelId();
      const owner = await AsyncStorage.getItem("owner");
      const parsedOwner = safeParse(owner, {});
      const hostels = await AsyncStorage.getItem("hostels");
      const parsedHostels = safeParse(hostels, []);
      const currentHostel = parsedHostels.find((p) => p._id === hostelId) || parsedHostels[0];

      const currentHostelName = currentHostel?.name || "";
      const currentHostelAddress = currentHostel?.address || "";
      const currentOwnerName = parsedOwner?.name || "";

      setHostelName(currentHostelName);
      setHostelAddress(currentHostelAddress);
      setOwnerName(currentOwnerName);

      const logoBase64 = await getHostelLogoBase64(hostelId);
      const currentLogoHtml = getLogoHtml(logoBase64, 44);
      setLogoHtml(currentLogoHtml);

      if (!hostelId) {
        setTenants([]);
        return;
      }
      const [tRes, rRes] = await Promise.all([
        API.get(`/tenants?hostelId=${hostelId}`),
        API.get(`/rooms?hostelId=${hostelId}`),
      ]);

      let tenantsData = [];
      if (tRes?.data?.data && Array.isArray(tRes.data.data)) {
        tenantsData = tRes.data.data;
      } else if (tRes?.data && Array.isArray(tRes.data)) {
        tenantsData = tRes.data;
      } else if (Array.isArray(tRes)) {
        tenantsData = tRes;
      }
      setTenants(tenantsData);

      let roomsData = [];
      if (rRes?.data?.data && Array.isArray(rRes.data.data)) {
        roomsData = rRes.data.data;
      } else if (rRes?.data && Array.isArray(rRes.data)) {
        roomsData = rRes.data;
      } else if (Array.isArray(rRes)) {
        roomsData = rRes;
      }
      setRooms(roomsData);

      // Auto-select tenant when navigated from Tenant Documents
      if (preSelectedTenant?._id) {
        const matched = tenantsData.find(
          (t) =>
            t._id === preSelectedTenant._id ||
            t.id === preSelectedTenant._id ||
            t._id === preSelectedTenant.id ||
            t.id === preSelectedTenant.id,
        );
        if (matched) {
          setSelectedTenant(matched);
          const html = buildHtml(
            matched,
            currentHostelName,
            currentHostelAddress,
            currentOwnerName,
            currentLogoHtml,
          );
          setHtmlContent(html);
          setPreviewVisible(true);
        }
      }
    } catch (e) {
      console.log("Error loading tenants/rooms:", e);
      setTenants([]);
      setRooms([]);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, []),
  );

  const formatDate = (date) => {
    if (!date) return "__/__/____";
    const d = new Date(date);
    if (isNaN(d.getTime())) return "__/__/____";
    return d.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  const getFloorRank = (floor) => {
    if (!floor) return 999;
    const lower = String(floor).toLowerCase();
    if (lower.includes("ground")) return 0;
    const match = floor.match(/(\d+)/);
    return match ? parseInt(match[1]) : 999;
  };

  const getRoomNumberValue = (roomNumber) => {
    if (!roomNumber) return 0;
    const match = String(roomNumber).match(/(\d+)/);
    return match ? parseInt(match[1]) : roomNumber;
  };

  const floorOptions = [
    "All Floors",
    ...Array.from(new Set(rooms.map((r) => r.floor || "1"))).sort(
      (a, b) => getFloorRank(a) - getFloorRank(b),
    ),
  ];

  const roomOptions = [
    "All Rooms",
    ...rooms
      .filter(
        (r) => selectedFloor === "All Floors" || r.floor === selectedFloor,
      )
      .sort(
        (a, b) =>
          getRoomNumberValue(a.roomNumber || a.room_number) -
          getRoomNumberValue(b.roomNumber || b.room_number),
      )
      .map((r) => r.roomNumber || r.room_number || ""),
  ];

  const roomByNumber = {};
  rooms.forEach((r) => {
    const num = r.roomNumber || r.room_number;
    if (num) roomByNumber[num] = r;
  });

  const filteredTenants = tenants.filter((t) => {
    const roomNum = t.roomNumber || t.room_number;
    const tenantRoom = roomByNumber[roomNum];
    const tenantFloor = tenantRoom?.floor || t.floor;
    const floorMatch =
      selectedFloor === "All Floors" || tenantFloor === selectedFloor;
    const roomMatch = selectedRoom === "All Rooms" || roomNum === selectedRoom;
    return floorMatch && roomMatch;
  });

  const addMonths = (date, months) => {
    const d = new Date(date);
    d.setMonth(d.getMonth() + months);
    return d;
  };

  const ordinalSuffix = (n) => {
    const m = n % 100;
    if (m >= 11 && m <= 13) return "th";
    switch (n % 10) {
      case 1:
        return "st";
      case 2:
        return "nd";
      case 3:
        return "rd";
      default:
        return "th";
    }
  };

  const buildHtml = (
    tenant,
    hostelNameArg,
    hostelAddressArg,
    ownerNameArg,
    logoHtmlArg,
  ) => {
    const theme = "#0c2461";
    const themeLight = "#EEF2FF";
    const today = new Date();
    const todayStr = today.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
    const startDate = tenant.joiningDate ? new Date(tenant.joiningDate) : today;
    const startDateStr = startDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
    const agreementMonths = 11;
    const endDate = addMonths(startDate, agreementMonths);
    const endDateStr = endDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
    const lockIn = 6;
    const notice = 30;
    const curfew = "10:00 PM";
    const fine = 500;

    const rent = tenant.monthlyRent || tenant.rent || 0;
    const deposit =
      tenant.securityDeposit || tenant.deposit || tenant.advanceAmount || 0;
    const tenantName = tenant.name || tenant.tenantName || "";
    const hostel = hostelNameArg || hostelName || "My Hostel";
    const hostelAddr = hostelAddressArg || hostelAddress || "";
    const owner = ownerNameArg || ownerName || "";
    const logo = logoHtmlArg || logoHtml || "";
    const roomNo = tenant.roomNumber || tenant.room_number || "___";
    const sharing = tenant.stayType || tenant.stay_type || "___";
    const rentDueDay = tenant.rentDueDay || 5;
    const aadhaar = tenant.aadhaar || tenant.aadharNumber || "___";
    const permanentAddress = tenant.permanentAddress || tenant.address || "___";

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <style>
          * { box-sizing: border-box; }
          body {
            font-family: 'Helvetica', Arial, sans-serif;
            padding: 0;
            margin: 0;
            color: #1f2937;
            line-height: 1.6;
            font-size: 13px;
          }
          .page {
            padding: 32px 36px;
            max-width: 800px;
            margin: 0 auto;
          }
          .top-bar {
            background: ${theme};
            color: #fff;
            padding: 14px 36px;
            display: flex;
            justify-content: space-between;
            align-items: center;
          }
          .top-bar-left { display: flex; align-items: center; gap: 12px; }
          .top-bar-title { font-size: 18px; font-weight: 700; }
          .top-bar-sub { font-size: 10px; color: #c7d2fe; }
          .doc-title {
            text-align: center;
            color: ${theme};
            font-size: 22px;
            font-weight: 800;
            margin: 26px 0 6px;
          }
          .doc-subtitle {
            text-align: center;
            color: #6b7280;
            font-size: 13px;
            margin-bottom: 22px;
          }
          .section {
            margin-bottom: 18px;
            page-break-inside: avoid;
          }
          .section-title {
            background: ${theme};
            color: #fff;
            padding: 8px 14px;
            font-size: 14px;
            font-weight: 700;
            border-radius: 6px;
            margin-bottom: 12px;
          }
          .field-row {
            display: flex;
            border-bottom: 1px solid #e5e7eb;
            padding: 7px 0;
          }
          .field-label {
            width: 42%;
            font-weight: 600;
            color: #374151;
            padding-right: 12px;
          }
          .field-value {
            flex: 1;
            color: #111827;
          }
          p { margin: 0 0 8px 0; text-align: justify; }
          .clause { margin-bottom: 8px; text-align: justify; }
          .clause-number { font-weight: 700; color: ${theme}; }
          .annexure-list { margin: 0; padding-left: 18px; }
          .annexure-list li { margin-bottom: 6px; }
          .handover-table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 8px;
          }
          .handover-table th, .handover-table td {
            border: 1px solid #d1d5db;
            padding: 8px 12px;
            text-align: left;
          }
          .handover-table th {
            background: ${themeLight};
            color: ${theme};
            font-weight: 700;
          }
          .signatures {
            display: flex;
            justify-content: space-between;
            margin-top: 40px;
            gap: 40px;
          }
          .sign-box {
            flex: 1;
            text-align: center;
          }
          .sign-line {
            border-top: 1px solid #1f2937;
            margin-top: 50px;
            padding-top: 8px;
            font-weight: 600;
          }
          .bottom-footer {
            background: ${theme};
            color: #fff;
            text-align: center;
            padding: 10px 36px;
            font-size: 11px;
            margin-top: 30px;
          }
          .footer-note {
            text-align: center;
            font-size: 11px;
            color: #6b7280;
            margin-top: 12px;
          }
          @media print {
            .page { padding: 24px; }
          }
        </style>
      </head>
      <body>
        <div class="top-bar">
          <div class="top-bar-left">
            ${logo}
            <div>
              <div class="top-bar-title">${hostel}</div>
              <div class="top-bar-sub">${hostelAddr}</div>
            </div>
          </div>
        </div>

        <div class="page">
          <div class="doc-title">Rent Agreement &amp; Property Rules</div>
          <div class="doc-subtitle">Generated via ManageYourHostel App</div>

          <div class="section">
            <div class="section-title">1. Renting Details</div>
            <div class="field-row"><div class="field-label">Rented Property Address</div><div class="field-value">${hostelAddr}</div></div>
            <div class="field-row"><div class="field-label">Unit / Room No.</div><div class="field-value">${roomNo}</div></div>
            <div class="field-row"><div class="field-label">Room Sharing Type</div><div class="field-value">${sharing}</div></div>
            <div class="field-row"><div class="field-label">Agreement Duration</div><div class="field-value">${agreementMonths} months — from ${startDateStr} to ${endDateStr}</div></div>
            <div class="field-row"><div class="field-label">Monthly Rent</div><div class="field-value">₹${rent.toLocaleString("en-IN")} per month</div></div>
            <div class="field-row"><div class="field-label">Rent Due Date</div><div class="field-value">On or before the ${rentDueDay}${ordinalSuffix(rentDueDay)} of every month</div></div>
            <div class="field-row"><div class="field-label">Security Deposit</div><div class="field-value">₹${deposit.toLocaleString("en-IN")} (one-time, interest-free)</div></div>
            <div class="field-row"><div class="field-label">Lock-In Period</div><div class="field-value">${lockIn} months</div></div>
            <div class="field-row"><div class="field-label">Notice Period</div><div class="field-value">${notice} days</div></div>
          </div>

          <div class="section">
            <div class="section-title">2. Parties to the Agreement</div>
            <p>This Leave and License Agreement is made and executed on <strong>${todayStr}</strong> between <strong>${owner || "____________________"}</strong>, residing at <strong>${hostelAddr}</strong> (hereinafter the “Owner”),</p>
            <p>AND</p>
            <p><strong>${tenantName}</strong>, holding ID/UID <strong>${aadhaar}</strong>, residing at <strong>${permanentAddress}</strong> (hereinafter the “Tenant”).</p>
            <p>The Owner and the Tenant may individually be referred to as a “Party” and collectively as the “Parties.”</p>
            <p>Whereas the Owner is the absolute owner and in physical possession of the rented property described above (the “Said Premises”), and the Tenant has approached the Owner to take the Said Premises on rent, and the Owner has agreed to let it out on the following terms and conditions:</p>
          </div>

          <div class="section">
            <div class="section-title">3. Terms &amp; Conditions</div>
            <div class="clause"><span class="clause-number">1.</span> The tenancy of the Said Premises shall commence with effect from <strong>${startDateStr}</strong> and shall be valid for a limited period of <strong>${agreementMonths} months</strong> (the “Term”). On expiry of the Term, the Tenant shall vacate and hand over vacant possession of the Said Premises to the Owner without any hitch or hindrance.</div>
            <div class="clause"><span class="clause-number">2.</span> The Tenant agrees to pay the Owner an aggregate monthly rent of <strong>₹${rent.toLocaleString("en-IN")}</strong> (the “Rent”), payable in advance for every month, on or before the <strong>${rentDueDay}${ordinalSuffix(rentDueDay)}</strong> of every month.</div>
            <div class="clause"><span class="clause-number">3.</span> The Tenant shall pay <strong>₹${deposit.toLocaleString("en-IN")}</strong> as an interest-free security deposit to the Owner, which shall be refunded on expiry of the Term after deducting any arrears on rent, electricity, repairs, or other dues.</div>
            <div class="clause"><span class="clause-number">4.</span> A minimum lock-in period of <strong>${lockIn} months</strong> is mandatory. In case of early vacating within the lock-in period, the Owner shall be entitled to forfeit a proportionate amount for the shortfall period from the Security Deposit.</div>
            <div class="clause"><span class="clause-number">5.</span> The Tenant shall pay rent on time through the ManageYourHostel Tenant App or by online transfer to the Owner's designated bank account, on or before the due date mentioned above.</div>
            <div class="clause"><span class="clause-number">6.</span> The Owner may send rent reminders through the ManageYourHostel App and WhatsApp. Payment receipts will be issued digitally through the app.</div>
            <div class="clause"><span class="clause-number">7.</span> The Tenant shall use the Said Premises only for residential purposes for self, and not for any other purpose.</div>
            <div class="clause"><span class="clause-number">8.</span> The Tenant shall not sublet the Said Premises, or any portion thereof, to any other person under any circumstances.</div>
            <div class="clause"><span class="clause-number">9.</span> One set of original keys has been handed over to the Tenant. If any key is lost, the Tenant shall bear the cost of replacement, either directly or by deduction from the Security Deposit.</div>
            <div class="clause"><span class="clause-number">10.</span> The Owner shall be entitled to inspect the Said Premises at any reasonable time, with prior intimation, in the presence of the Tenant.</div>
            <div class="clause"><span class="clause-number">11.</span> The Tenant shall maintain the Said Premises in a neat, clean, and tenantable condition, and shall not damage the premises or alter any portion of it under any circumstances.</div>
            <div class="clause"><span class="clause-number">12.</span> If this Agreement is renewed for a further period, the Parties agree to execute a new agreement on mutually agreeable rent and terms.</div>
            <div class="clause"><span class="clause-number">13.</span> Either Party may terminate this Agreement earlier by giving <strong>${notice} days'</strong> advance written notice to the other Party, after the lock-in period ends. Failure to pay rent for any month shall entitle the Owner to terminate this Agreement without serving the notice period mentioned above.</div>
            <div class="clause"><span class="clause-number">14.</span> The Tenant shall comply with all applicable rules and regulations of the concerned government authorities, including those relating to water, electricity, and other local agencies governing the Said Premises.</div>
            <div class="clause"><span class="clause-number">15.</span> The Tenant has no ownership rights whatsoever over the Said Premises and shall not encumber the property in any manner.</div>
            <div class="clause"><span class="clause-number">16.</span> All electricity, water, and maintenance charges due before the Agreement Date are the Owner's responsibility; charges arising thereafter shall be borne by the Tenant.</div>
            <div class="clause"><span class="clause-number">17.</span> The cost of any damage to the Said Premises, or to fittings and fixtures, shall be recovered by the Owner from the interest-free Security Deposit.</div>
            <div class="clause"><span class="clause-number">18.</span> Both Parties shall abide by the applicable Rent Control Act and the terms and conditions of this Agreement.</div>
            <div class="clause"><span class="clause-number">19.</span> This Agreement reflects the terms finalized and understood by the Owner and the Tenant on their own, in a language understood by them, without the involvement of any other person or entity. Neither the platform, technology provider, nor any other person shall be responsible or liable for any dispute, litigation, or stamp duty matter arising in connection with this Agreement.</div>
            <div class="clause"><span class="clause-number">20.</span> <strong>Miscellaneous:</strong> This Agreement constitutes the entire understanding between the Parties concerning its subject matter and supersedes any prior written or oral representations. No modification, amendment, or waiver of any provision shall bind the Parties unless made in writing and signed by both Parties. If any provision of this Agreement is held unenforceable, the remaining provisions shall continue in full force and effect.</div>
          </div>

          <div class="section">
            <div class="section-title">4. Annexure 1 — Tasks via ManageYourHostel App</div>
            <p style="font-weight:600; margin:10px 0 6px;">Tenant KYC</p>
            <ul class="annexure-list">
              <li>To complete Background Screening, the Joining Form, the Rent Agreement, and Police Verification as required by applicable tenancy regulations, the Tenant must submit complete details and a Government ID through the app's check-in link within 24 hours of the Joining Date.</li>
              <li>The Tenant's KYC data may be shared with authorized technology and government partners to complete Background Screening, e-KYC, and Police Tenant Verification/Registration.</li>
            </ul>
            <p style="font-weight:600; margin:10px 0 6px;">Payments</p>
            <ul class="annexure-list">
              <li>All dues — rent, electricity, water, and maintenance — will be shown in real time on the ManageYourHostel Tenant App.</li>
              <li>The Tenant shall make payments only through the payment link shared on WhatsApp, the Tenant App, or the official payment QR code.</li>
              <li>Supported payment methods include UPI (Paytm, PhonePe, GPay, BHIM), NEFT/RTGS, and credit/debit cards.</li>
              <li>Cash payments are accepted only through the in-app “Cash via OTP” method, paid to the authorized rent collector list for ${hostel}.</li>
              <li>A digital payment receipt will be issued automatically via WhatsApp, email, and the Tenant App.</li>
            </ul>
            <p style="font-weight:600; margin:10px 0 6px;">Food Menu</p>
            <ul class="annexure-list">
              <li>The weekly food menu and meal timings will be updated on the Tenant App.</li>
              <li>If the Tenant arrives after meal timings, arranging food becomes the Tenant's own responsibility.</li>
            </ul>
            <p style="font-weight:600; margin:10px 0 6px;">Announcements / Digital Notice Board</p>
            <ul class="annexure-list">
              <li>Important notices and announcements (electricity cuts, water issues, Wi-Fi, mess timings, etc.) will be sent via the Tenant App, with additional alerts via WhatsApp/SMS.</li>
            </ul>
            <p style="font-weight:600; margin:10px 0 6px;">Complaints</p>
            <ul class="annexure-list">
              <li>Feedback, complaints, and suggestions from tenants are welcome at any time.</li>
              <li>Maintenance issues (plumbing, wiring, etc.) should be reported immediately through the Tenant App's complaint feature.</li>
              <li>Complaints must be genuine; repeated fake complaints may attract a fine of ₹${fine}.</li>
              <li>The Tenant will receive real-time notifications when a complaint is assigned and when it is resolved.</li>
            </ul>
            <p style="font-weight:600; margin:10px 0 6px;">Leave Property / Eviction Notice</p>
            <ul class="annexure-list">
              <li>A minimum notice period of ${notice} days is required before vacating, submitted via the Tenant App.</li>
              <li>Eviction terms and rules are displayed on the Tenant App and must be met for approval.</li>
              <li>Notices of leaving/eviction submitted through any other mode will not be accepted.</li>
            </ul>
            <p style="font-weight:600; margin:10px 0 6px;">Late Check-in</p>
            <ul class="annexure-list">
              <li>Where a night curfew applies, the Tenant must register a “Late Check-in Request” by 9 PM via the Tenant App.</li>
              <li>Entry gates close at ${curfew}. Without a Late Check-in request, entry after this time may not be permitted.</li>
            </ul>
            <p style="font-weight:600; margin:10px 0 6px;">Guest Invite</p>
            <ul class="annexure-list">
              <li>Tenants must add guest details in the Tenant App for management's information and approval before any guest visits.</li>
            </ul>
          </div>

          <div class="section">
            <div class="section-title">5. Annexure 2 — Handover Item List</div>
            <p>Items provided by the Owner at the time of handover of the Said Premises to the Tenant:</p>
            <table class="handover-table">
              <tr><th>Item</th><th>Quantity</th></tr>
              <tr><td>AC</td><td>___</td></tr>
              <tr><td>Almirah / Cupboard</td><td>___</td></tr>
              <tr><td>Bed</td><td>___</td></tr>
              <tr><td>Mattress</td><td>___</td></tr>
              <tr><td>Chair</td><td>___</td></tr>
              <tr><td>Study Table</td><td>___</td></tr>
              <tr><td>Electric Geyser</td><td>___</td></tr>
              <tr><td>Fan</td><td>___</td></tr>
              <tr><td>Other Item</td><td>___</td></tr>
            </table>
          </div>

          <div class="section">
            <div class="section-title">6. Dispute Resolution</div>
            <div class="clause"><span class="clause-number">1.</span> A Party raising a dispute shall notify the other Party in writing, requesting an amicable settlement within fifteen (15) days of receipt of such notice.</div>
            <div class="clause"><span class="clause-number">2.</span> The matter will be referred for negotiation between designated representatives of both Parties, with the agreed course of action documented within a further 30 days.</div>
            <div class="clause"><span class="clause-number">3.</span> Any dispute not resolved through negotiation may be referred to arbitration under the Arbitration and Conciliation Act, 1996 (as amended), to be held at the location specified under Governing Law. The arbitration award shall be final and binding.</div>
            <p><strong>Governing Law:</strong> This Agreement shall be governed by the applicable laws of India. Any dispute shall be subject to the exclusive jurisdiction of the courts at Bangalore, India.</p>
          </div>

          <p style="margin-top:24px;"><strong>IN WITNESS WHEREOF</strong>, the Parties have executed this Agreement to be effective on the date, month, and year first written above.</p>

          <div class="signatures">
            <div class="sign-box">
              <div class="sign-line">Owner Signature</div>
              <div style="margin-top:6px; color:#6b7280; font-size:12px;">${owner || ""}</div>
            </div>
            <div class="sign-box">
              <div class="sign-line">Tenant Signature</div>
              <div style="margin-top:6px; color:#6b7280; font-size:12px;">${tenantName}</div>
            </div>
          </div>

          <div class="footer-note">Generated via ManageYourHostel App</div>
        </div>

        <div class="bottom-footer">
          ${hostel} &nbsp;|&nbsp; ${hostelAddr}
        </div>
      </body>
      </html>
    `;
  };

  const handleSelectTenant = async (tenant) => {
    setSelectedTenant(tenant);
    setShowDropdown(false);
    const html = buildHtml(
      tenant,
      hostelName,
      hostelAddress,
      ownerName,
      logoHtml,
    );
    setHtmlContent(html);
    setPreviewVisible(true);
  };

  const generatePdf = async () => {
    if (!htmlContent) return;
    try {
      setGenerating(true);
      const { uri } = await Print.printToFileAsync({ html: htmlContent });
      await Sharing.shareAsync(uri, {
        mimeType: "application/pdf",
        dialogTitle: "Download Rent Agreement",
      });
    } catch (e) {
      console.log("PDF generation error:", e);
      showAlert("Error", "Failed to generate rent agreement PDF.");
    } finally {
      setGenerating(false);
    }
  };

  if (loading) {
    return (
      <AppLayout title="Rent Agreement" navigation={navigation}>
        <View
          style={{ flex: 1, justifyContent: "center", alignItems: "center" }}
        >
          <ActivityIndicator size="large" color="#0c2461" />
        </View>
      </AppLayout>
    );
  }

  return (
    <AppLayout title="Rent Agreement" navigation={navigation}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 30 }}
      >
        <Text style={[styles.label, F.semibold]}>Filters</Text>

        <View style={styles.filtersRow}>
          <View style={[styles.dropdownWrapper, { flex: 1 }]}>
            <TouchableOpacity
              style={styles.dropdownTrigger}
              onPress={() => {
                setShowFloorDropdown(!showFloorDropdown);
                setShowRoomDropdown(false);
                setShowDropdown(false);
              }}
              activeOpacity={0.8}
            >
              <Text style={styles.dropdownTriggerText}>{selectedFloor}</Text>
              <Ionicons
                name={showFloorDropdown ? "chevron-up" : "chevron-down"}
                size={18}
                color="#0c2461"
              />
            </TouchableOpacity>

            {showFloorDropdown && (
              <View style={[styles.dropdownList, { zIndex: 10 }]}>
                <ScrollView
                  nestedScrollEnabled
                  showsVerticalScrollIndicator={false}
                  style={{ maxHeight: 200 }}
                >
                  {floorOptions.map((floor) => (
                    <TouchableOpacity
                      key={floor}
                      style={[
                        styles.dropdownItem,
                        selectedFloor === floor && styles.dropdownItemActive,
                      ]}
                      onPress={() => {
                        setSelectedFloor(floor);
                        setSelectedRoom("All Rooms");
                        setSelectedTenant(null);
                        setShowFloorDropdown(false);
                      }}
                    >
                      <Text
                        style={[
                          styles.dropdownItemText,
                          selectedFloor === floor &&
                            styles.dropdownItemTextActive,
                        ]}
                      >
                        {floor}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}
          </View>

          <View style={[styles.dropdownWrapper, { flex: 1 }]}>
            <TouchableOpacity
              style={styles.dropdownTrigger}
              onPress={() => {
                setShowRoomDropdown(!showRoomDropdown);
                setShowFloorDropdown(false);
                setShowDropdown(false);
              }}
              activeOpacity={0.8}
            >
              <Text style={styles.dropdownTriggerText}>{selectedRoom}</Text>
              <Ionicons
                name={showRoomDropdown ? "chevron-up" : "chevron-down"}
                size={18}
                color="#0c2461"
              />
            </TouchableOpacity>

            {showRoomDropdown && (
              <View style={[styles.dropdownList, { zIndex: 10 }]}>
                <ScrollView
                  nestedScrollEnabled
                  showsVerticalScrollIndicator={false}
                  style={{ maxHeight: 200 }}
                >
                  {roomOptions.map((room) => (
                    <TouchableOpacity
                      key={room}
                      style={[
                        styles.dropdownItem,
                        selectedRoom === room && styles.dropdownItemActive,
                      ]}
                      onPress={() => {
                        setSelectedRoom(room);
                        setSelectedTenant(null);
                        setShowRoomDropdown(false);
                      }}
                    >
                      <Text
                        style={[
                          styles.dropdownItemText,
                          selectedRoom === room &&
                            styles.dropdownItemTextActive,
                        ]}
                      >
                        {room === "All Rooms" ? room : `Room ${room}`}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}
          </View>
        </View>

        <Text style={[styles.label, F.semibold]}>Select Tenant</Text>

        <View style={styles.dropdownWrapper}>
          <TouchableOpacity
            style={styles.dropdownTrigger}
            onPress={() => {
              setShowDropdown(!showDropdown);
              setShowFloorDropdown(false);
              setShowRoomDropdown(false);
            }}
            activeOpacity={0.8}
          >
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 10 }}
            >
              {selectedTenant ? (
                selectedTenant.userPhoto ? (
                  <Image
                    source={{ uri: selectedTenant.userPhoto }}
                    style={styles.selectedTenantPhoto}
                  />
                ) : (
                  <View
                    style={[
                      styles.selectedTenantAvatar,
                      { backgroundColor: "#0c2461" },
                    ]}
                  >
                    <Text style={styles.selectedTenantAvatarText}>
                      {(selectedTenant.name || selectedTenant.tenantName || "T")
                        .slice(0, 1)
                        .toUpperCase()}
                    </Text>
                  </View>
                )
              ) : null}
              <Text style={styles.dropdownTriggerText}>
                {selectedTenant
                  ? selectedTenant.name || selectedTenant.tenantName
                  : "Choose a tenant"}
              </Text>
            </View>
            <Ionicons
              name={showDropdown ? "chevron-up" : "chevron-down"}
              size={18}
              color="#0c2461"
            />
          </TouchableOpacity>

          {showDropdown && (
            <View style={styles.dropdownList}>
              <ScrollView
                nestedScrollEnabled
                showsVerticalScrollIndicator={false}
                style={{ maxHeight: 240 }}
              >
                {filteredTenants.map((tenant) => (
                  <TouchableOpacity
                    key={tenant._id || tenant.id}
                    style={[
                      styles.dropdownItem,
                      selectedTenant?._id === tenant._id &&
                        styles.dropdownItemActive,
                    ]}
                    onPress={() => handleSelectTenant(tenant)}
                  >
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 10,
                      }}
                    >
                      {tenant.userPhoto ? (
                        <Image
                          source={{ uri: tenant.userPhoto }}
                          style={styles.dropdownTenantPhoto}
                        />
                      ) : (
                        <View
                          style={[
                            styles.dropdownTenantAvatar,
                            { backgroundColor: "#0c2461" },
                          ]}
                        >
                          <Text style={styles.dropdownTenantAvatarText}>
                            {(tenant.name || tenant.tenantName || "T")
                              .slice(0, 1)
                              .toUpperCase()}
                          </Text>
                        </View>
                      )}
                      <Text
                        style={[
                          styles.dropdownItemText,
                          selectedTenant?._id === tenant._id &&
                            styles.dropdownItemTextActive,
                        ]}
                      >
                        {tenant.name || tenant.tenantName}{" "}
                        {tenant.roomNumber ? `(Room ${tenant.roomNumber})` : ""}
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
            <ActivityIndicator size="large" color="#0c2461" />
            <Text style={[styles.loaderText, F.medium]}>
              Generating agreement...
            </Text>
          </View>
        )}
      </ScrollView>

      <Modal
        visible={previewVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setPreviewVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, F.bold]}>
                Rent Agreement Preview
              </Text>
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

            <TouchableOpacity
              style={styles.downloadBtn}
              onPress={generatePdf}
              activeOpacity={0.85}
            >
              <Ionicons name="download-outline" size={20} color="#fff" />
              <Text style={[styles.downloadBtnText, F.semibold]}>
                Download / Share PDF
              </Text>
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
  filtersRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 4,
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
    color: "#0c2461",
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
    backgroundColor: "#0c2461",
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
