import { getRemoteImageBase64, getImageHtml } from "./logoHelper";

const formatAppDate = (date) => {
  if (!date) return "—";
  try {
    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  } catch {
    return "—";
  }
};

const formatAppTime = (date) => {
  if (!date) return "—";
  try {
    return new Date(date).toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  } catch {
    return "—";
  }
};

export const fetchApplicationFormPhotos = async (t) => {
  const tenantPhotoUrl = t?.userPhoto || t?.passportPhoto || "";
  const aadhaarPhotoUrl =
    t?.govtIdFront || t?.aadhaarPhoto || t?.idProof || t?.id_proof || "";
  console.log("[ApplicationForm] tenantPhotoUrl:", tenantPhotoUrl);
  console.log("[ApplicationForm] aadhaarPhotoUrl:", aadhaarPhotoUrl);
  const [tenantPhotoBase64, aadhaarPhotoBase64] = await Promise.all([
    tenantPhotoUrl
      ? getRemoteImageBase64(
          tenantPhotoUrl,
          `tenant_photo_${t?._id || "x"}.png`,
        )
      : null,
    aadhaarPhotoUrl
      ? getRemoteImageBase64(
          aadhaarPhotoUrl,
          `aadhaar_photo_${t?._id || "x"}.png`,
        )
      : null,
  ]);
  console.log("[ApplicationForm] tenantPhotoBase64 length:", tenantPhotoBase64?.length || 0);
  console.log("[ApplicationForm] aadhaarPhotoBase64 length:", aadhaarPhotoBase64?.length || 0);
  return { tenantPhotoBase64, aadhaarPhotoBase64 };
};

export const buildApplicationFormHtml = (t, photos = {}, hostelInfo = {}, logoHtml = "") => {
  const hostel = hostelInfo || {};
  const hostelName = hostel.name || "Your Hostel";
  const hostelAddress = hostel.address || "Address Line, City, State";
  const hostelPhone = hostel.phone || "+91 XXXXX XXXXX";
  const hostelEmail = hostel.email || "hostel@email.com";
  const joiningDate = formatAppDate(
    t.createdAt || t.joiningDate || t.checkInDate,
  );
  const joiningTime = formatAppTime(
    t.createdAt || t.joiningDate || t.checkInDate,
  );
  const refNo = `Hostel-CIF-${String(t._id || t.id || "")
    .slice(-6)
    .toUpperCase()}`;
  const aadhaar = t.aadhaar || t.aadharNumber || "";
  const aadhaarMasked = aadhaar
    ? aadhaar.replace(/(\d{4})(\d{4})(\d{4})/, "$1 $2 $3")
    : "XXXX XXXX XXXX";
  const roomNo = t.roomNumber || t.room_number || "";
  const bedNo = t.bedNumber || t.bed_number || "";
  const roomBedDisplay = roomNo && bedNo
    ? `${roomNo} / Bed ${bedNo}`
    : roomNo || bedNo || "—";
  const tenantPhotoUrl = t.userPhoto || t.passportPhoto || "";
  const aadhaarPhotoUrl =
    t.govtIdFront || t.aadhaarPhoto || t.idProof || t.id_proof || "";

  const tenantPhotoHtml = photos.tenantPhotoBase64
    ? getImageHtml(
        photos.tenantPhotoBase64,
        "width:100%;height:100%;object-fit:cover;",
      )
    : tenantPhotoUrl
      ? `<img src="${tenantPhotoUrl}" style="width:100%;height:100%;object-fit:cover;" />`
      : `<span style="font-size:8px;color:#94a3b8;text-align:center;padding:8px">Passport<br/>Photo</span>`;
  const aadhaarPhotoHtml = photos.aadhaarPhotoBase64
    ? getImageHtml(
        photos.aadhaarPhotoBase64,
        "width:100%;height:100%;object-fit:cover;",
      )
    : aadhaarPhotoUrl
      ? `<img src="${aadhaarPhotoUrl}" style="width:100%;height:100%;object-fit:cover;" />`
      : `<span style="font-size:8px;color:#94a3b8;text-align:center;padding:8px">Aadhaar<br/>Image</span>`;

  return `
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1.0"/>
<style>
* { box-sizing: border-box; margin: 0; padding: 0; }
body {
  font-family: 'Helvetica', Arial, sans-serif;
  font-size: 11px;
  color: #0c2461;
  background: #fff;
}
.page {
  width: 100%;
  max-width: 800px;
  margin: 0 auto;
  padding: 0;
  background: #fff;
  position: relative;
  overflow: hidden;
}
.watermark {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%) rotate(-35deg);
  font-size: 72px;
  font-weight: 800;
  color: rgba(26,26,78,0.04);
  white-space: nowrap;
  pointer-events: none;
  z-index: 0;
  letter-spacing: 4px;
}
.header {
  background: #0c2461;
  padding: 18px 24px 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  position: relative;
  z-index: 1;
}
.header-left { display: flex; align-items: center; gap: 14px; }
.hostel-name { font-size: 16px; font-weight: 700; color: #fff; letter-spacing: -0.3px; margin-bottom: 3px; }
.hostel-meta { font-size: 9px; color: rgba(255,255,255,0.65); line-height: 1.6; }
.header-right { text-align: right; color: rgba(255,255,255,0.9); }
.form-title { font-size: 13px; font-weight: 700; color: #fff; }
.form-subtitle { font-size: 9px; color: rgba(255,255,255,0.6); margin-top: 2px; }
.meta-bar {
  background: #f8faff;
  border-bottom: 1px solid #e2e8f0;
  padding: 7px 24px;
  display: flex;
  gap: 24px;
  align-items: center;
  flex-wrap: wrap;
  position: relative;
  z-index: 1;
  font-size: 9.5px;
}
.meta-item { display: flex; align-items: center; gap: 5px; }
.meta-label { color: #64748b; font-weight: 500; }
.meta-value { color: #0c2461; font-weight: 700; }
.meta-bar-right { margin-left: auto; color: #64748b; font-size: 9px; font-style: italic; }
.body { padding: 16px 24px; position: relative; z-index: 1; }
.section { margin-bottom: 14px; }
.section-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
  padding-bottom: 5px;
  border-bottom: 1.5px solid #e2e8f0;
}
.section-number {
  width: 20px; height: 20px;
  border-radius: 6px;
  background: #0c2461;
  color: #fff;
  font-size: 10px;
  font-weight: 700;
  display: flex; align-items: center; justify-content: center;
  flex-shrink: 0;
}
.section-title { font-size: 11px; font-weight: 700; color: #0c2461; letter-spacing: 0.3px; text-transform: uppercase; }
.grid { display: grid; gap: 8px; }
.grid-2 { grid-template-columns: 1fr 1fr; }
.grid-3 { grid-template-columns: 1fr 1fr 1fr; }
.grid-4 { grid-template-columns: 1fr 1fr 1fr 1fr; }
.field { display: flex; flex-direction: column; gap: 3px; }
.field.span-2 { grid-column: span 2; }
.field.span-3 { grid-column: span 3; }
.field-label { font-size: 8.5px; font-weight: 600; color: #64748b; text-transform: uppercase; letter-spacing: 0.4px; }
.field-label .req { color: #ef4444; }
.field-value { font-size: 11px; font-weight: 500; color: #0c2461; border-bottom: 1px solid #cbd5e1; padding: 4px 0 3px; min-height: 22px; line-height: 1.3; }
.field-value.empty { color: #94a3b8; font-style: italic; font-weight: 400; }
.field-value.highlighted { background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 5px; padding: 4px 8px; color: #1e40af; font-weight: 600; }
.photo-area { display: flex; justify-content: flex-end; margin-bottom: -10px; margin-top: -4px; }
.photo-wrapper { display: flex; flex-direction: column; align-items: center; gap: 4px; }
.photo-box {
  width: 90px; height: 110px;
  border: 1.5px solid #cbd5e1;
  border-radius: 8px;
  overflow: hidden;
  background: #f8faff;
  display: flex; align-items: center; justify-content: center;
}
.photo-box img { width: 100%; height: 100%; object-fit: cover; }
.photo-label { font-size: 8px; color: #64748b; text-align: center; line-height: 1.4; font-weight: 500; }
.aadhaar-row { display: flex; gap: 16px; align-items: flex-start; margin-top: 8px; }
.aadhaar-photo-box {
  width: 160px; height: 100px;
  border: 1.5px solid #cbd5e1;
  border-radius: 8px;
  overflow: hidden;
  background: #f8faff;
  flex-shrink: 0;
  display: flex; align-items: center; justify-content: center;
}
.aadhaar-photo-box img { width: 100%; height: 100%; object-fit: cover; }
.aadhaar-fields { flex: 1; display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.status-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 10px;
  border-radius: 20px;
  font-size: 9px;
  font-weight: 700;
}
.status-approved { background: #dcfce7; color: #15803d; border: 1px solid #bbf7d0; }
.status-pending { background: #fef3c7; color: #d97706; border: 1px solid #fde68a; }
.checklist { display: grid; grid-template-columns: 1fr 1fr; gap: 5px; margin-top: 8px; }
.check-item { display: flex; align-items: center; gap: 7px; padding: 5px 8px; background: #f8faff; border: 0.5px solid #e2e8f0; border-radius: 6px; font-size: 9.5px; color: #374151; }
.check-box { width: 14px; height: 14px; border: 1.5px solid #cbd5e1; border-radius: 3px; flex-shrink: 0; background: #fff; }
.declaration { background: #f8faff; border: 0.5px solid #bfdbfe; border-left: 3px solid #0e7490; border-radius: 0 6px 6px 0; padding: 10px 12px; font-size: 9.5px; color: #374151; line-height: 1.6; margin: 12px 0 14px; }
.sig-row { display: flex; justify-content: space-between; margin-top: 10px; gap: 20px; }
.sig-block { flex: 1; text-align: center; }
.sig-line { border-top: 1px solid #94a3b8; margin-top: 30px; padding-top: 5px; font-size: 9px; color: #64748b; font-weight: 500; }
.sig-sub { font-size: 8.5px; color: #94a3b8; margin-top: 2px; }
.page-footer {
  background: #0c2461;
  padding: 7px 24px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 8px;
}
.footer-left { color: rgba(255,255,255,0.6); font-size: 8px; }
.footer-center { color: rgba(255,255,255,0.9); font-size: 8.5px; font-weight: 600; }
.footer-right { color: rgba(255,255,255,0.6); font-size: 8px; }
.terms-body { padding: 16px 24px 60px; position: relative; z-index: 1; }
.terms-intro { background: #eff6ff; border: 0.5px solid #bfdbfe; border-radius: 8px; padding: 8px 12px; font-size: 9.5px; color: #1e40af; margin-bottom: 14px; font-style: italic; }
.terms-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0 20px; }
.term-item { padding: 8px 0; border-bottom: 0.5px solid #f1f5f9; }
.term-title { font-size: 10px; font-weight: 700; color: #0c2461; margin-bottom: 3px; display: flex; align-items: baseline; gap: 5px; }
.term-num { font-size: 8px; font-weight: 700; color: #fff; background: #0c2461; border-radius: 3px; padding: 1px 5px; flex-shrink: 0; }
.term-text { font-size: 9px; color: #475569; line-height: 1.6; }
.tenant-ack { background: #f8faff; border: 0.5px solid #bfdbfe; border-left: 3px solid #22c55e; border-radius: 0 6px 6px 0; padding: 10px 12px; font-size: 9.5px; color: #374151; line-height: 1.6; margin: 14px 0; }
</style>
</head>
<body>

<div class="page">
  <div class="watermark">CONFIDENTIAL</div>
  <div class="header">
    <div class="header-left">
      ${logoHtml}
      <div class="hostel-details">
        <div class="hostel-name">${hostelName}</div>
        <div class="hostel-meta">${hostelAddress}<br/>Ph: ${hostelPhone} &nbsp;|&nbsp; ${hostelEmail}</div>
      </div>
    </div>
    <div class="header-right">
      <div class="form-title">TENANT CHECK-IN FORM</div>
      <div class="form-subtitle">Complete all <span style="color:#f87171">*</span> fields before submission</div>
    </div>
  </div>

  <div class="meta-bar">
    <div class="meta-item"><span class="meta-label">REF NO:</span><span class="meta-value">${refNo}</span></div>
    <div class="meta-item"><span class="meta-label">CHECK-IN DATE:</span><span class="meta-value">${joiningDate}</span></div>
    <div class="meta-item"><span class="meta-label">CHECK-IN TIME:</span><span class="meta-value">${joiningTime}</span></div>
    <div class="meta-item"><span class="meta-label">STATUS:</span><span class="status-badge ${(t.status || "").toUpperCase() === "APPROVED" ? "status-approved" : "status-pending"}">● ${(t.status || "PENDING").toUpperCase()}</span></div>
    <div class="meta-bar-right">Page 1 of 2 &nbsp;|&nbsp; Confidential — For internal Hostel records only</div>
  </div>

  <div class="body">
    <div class="photo-area">
      <div class="photo-wrapper">
        <div class="photo-box">
          ${tenantPhotoHtml}
        </div>
        <div class="photo-label">PASSPORT SIZE<br/>PHOTO 3.5×4.5 cm</div>
      </div>
    </div>

    <div class="section">
      <div class="section-header"><div class="section-number">1</div><div class="section-title">Personal Details</div></div>
      <div class="grid grid-3" style="margin-bottom:8px">
        <div class="field span-2"><div class="field-label">Full Name <span class="req">*</span></div><div class="field-value">${t.name || ""}</div></div>
        <div class="field"><div class="field-label">Phone Number <span class="req">*</span></div><div class="field-value">${t.phone || ""}</div></div>
      </div>
      <div class="grid grid-3" style="margin-bottom:8px">
        <div class="field span-2"><div class="field-label">Email Address</div><div class="field-value">${t.email || ""}</div></div>
        <div class="field"><div class="field-label">Alternate Contact</div><div class="field-value">${t.altPhone || t.alt_phone || ""}</div></div>
      </div>
      <div class="grid grid-4">
        <div class="field"><div class="field-label">Occupation <span class="req">*</span></div><div class="field-value">${t.occupation || ""}</div></div>
        <div class="field span-2"><div class="field-label">Company / Institution / College</div><div class="field-value">${t.occupationAddress || t.occupation_address || ""}</div></div>
        <div class="field"><div class="field-label">Gender</div><div class="field-value empty">—</div></div>
      </div>
    </div>

    <div class="section">
      <div class="section-header"><div class="section-number">2</div><div class="section-title">Identity Verification</div></div>
      <div class="aadhaar-row">
        <div>
          <div class="field-label" style="margin-bottom:6px">AADHAAR CARD COPY <span class="req">*</span></div>
          <div class="aadhaar-photo-box">
            ${aadhaarPhotoHtml}
          </div>
        </div>
        <div class="aadhaar-fields">
          <div class="field"><div class="field-label">ID Type <span class="req">*</span></div><div class="field-value">Aadhaar</div></div>
          <div class="field"><div class="field-label">Aadhaar Number <span class="req">*</span></div><div class="field-value highlighted">${aadhaarMasked}</div></div>
          <div class="field span-2" style="grid-column:span 2"><div class="field-label">Permanent / Home Address <span class="req">*</span></div><div class="field-value">${t.permanentAddress || t.permanent_address || t.address || ""}</div></div>
        </div>
      </div>
    </div>

    <div class="section">
      <div class="section-header"><div class="section-number">3</div><div class="section-title">Stay Details</div></div>
      <div class="grid grid-4">
        <div class="field"><div class="field-label">Room / Bed No. <span class="req">*</span></div><div class="field-value">${roomBedDisplay}</div></div>
        <div class="field"><div class="field-label">Check-In Date <span class="req">*</span></div><div class="field-value">${joiningDate}</div></div>
        <div class="field"><div class="field-label">Monthly Rent (₹) <span class="req">*</span></div><div class="field-value">${t.monthlyRent || t.rent || "—"}</div></div>
        <div class="field"><div class="field-label">Security Deposit (₹) <span class="req">*</span></div><div class="field-value">${t.securityDeposit || t.deposit || t.advanceAmount || "—"}</div></div>
      </div>
    </div>

    <div class="section">
      <div class="section-header"><div class="section-number">4</div><div class="section-title">Emergency Contact</div></div>
      <div class="grid grid-3">
        <div class="field"><div class="field-label">Contact Name <span class="req">*</span></div><div class="field-value">${t.fatherName || t.motherName || t.guardianName || "—"}</div></div>
        <div class="field"><div class="field-label">Relationship</div><div class="field-value empty">—</div></div>
        <div class="field"><div class="field-label">Contact Phone <span class="req">*</span></div><div class="field-value">${t.fatherPhone || t.motherPhone || t.guardianPhone || t.altPhone || ""}</div></div>
      </div>
    </div>

    <div class="section">
      <div class="section-header"><div class="section-number">5</div><div class="section-title">Check-In Checklist — Completed by Manager</div></div>
      <div class="checklist">
        <div class="check-item"><div class="check-box"></div>ID copy collected &amp; verified</div>
        <div class="check-item"><div class="check-box"></div>Passport-size photo received &amp; filed</div>
        <div class="check-item"><div class="check-box"></div>Rent agreement signed by tenant</div>
        <div class="check-item"><div class="check-box"></div>Security deposit receipt issued</div>
        <div class="check-item"><div class="check-box"></div>Room / bed inspection completed</div>
        <div class="check-item"><div class="check-box"></div>House rules explained &amp; acknowledged</div>
        <div class="check-item"><div class="check-box"></div>Emergency contact recorded</div>
        <div class="check-item"><div class="check-box"></div>WiFi credentials / key handed over</div>
        <div class="check-item"><div class="check-box"></div>Tenant onboarded in app system</div>
        <div class="check-item"><div class="check-box"></div>Welcome kit / orientation provided</div>
      </div>
    </div>

    <div class="section">
      <div class="section-header"><div class="section-number">6</div><div class="section-title">Declaration &amp; Signatures</div></div>
      <div class="declaration">
        I declare that all information provided above is true and complete. I agree to abide by the rules
        and regulations of this Hostel accommodation. I understand that misrepresentation may lead to immediate
        termination of tenancy without refund of deposit. Signing this form confirms acceptance of all
        Terms &amp; Conditions on Page 2.
      </div>
      <div class="sig-row">
        <div class="sig-block"><div class="sig-line">Tenant Signature</div><div class="sig-sub">${t.name || "Full Name"} &amp; Date</div></div>
        <div class="sig-block"><div class="sig-line">Manager / Owner Signature</div><div class="sig-sub">Name, Designation &amp; Date</div></div>
        <div class="sig-block"><div class="sig-line">Witness Signature</div><div class="sig-sub">Name &amp; Date</div></div>
      </div>
    </div>
  </div>

  <div class="page-footer">
    <div class="footer-left">Powered by Codex Tech Innovations &amp; Consultants LLP</div>
    <div class="footer-center">${hostelName} — Hostel Management Platform</div>
    <div class="footer-right">Page 1 of 2 &nbsp;|&nbsp; ${refNo}</div>
  </div>
</div>

<div class="page">
  <div class="watermark">CONFIDENTIAL</div>
  <div class="header">
    <div class="header-left">
      ${logoHtml}
      <div class="hostel-details">
        <div class="hostel-name">${hostelName}</div>
        <div class="hostel-meta">${hostelAddress}<br/>Ph: ${hostelPhone} &nbsp;|&nbsp; ${hostelEmail}</div>
      </div>
    </div>
    <div class="header-right">
      <div class="form-title">TERMS &amp; CONDITIONS</div>
      <div class="form-subtitle">Read carefully — signing Page 1 implies acceptance</div>
    </div>
  </div>

  <div class="meta-bar">
    <div class="meta-item"><span class="meta-label">REF NO:</span><span class="meta-value">${refNo}</span></div>
    <div class="meta-item"><span class="meta-label">CHECK-IN DATE:</span><span class="meta-value">${joiningDate}</span></div>
    <div class="meta-item"><span class="meta-label">TENANT:</span><span class="meta-value">${t.name || "—"}</span></div>
    <div class="meta-bar-right">Page 2 of 2 &nbsp;|&nbsp; Confidential — For internal Hostel records only</div>
  </div>

  <div class="terms-body">
    <div class="terms-intro">Signing the check-in form (Page 1) constitutes full acceptance of these terms and conditions of residency.</div>

    <div class="section-header"><div class="section-number" style="background:#064e3b">T</div><div class="section-title">Terms &amp; Conditions of Residency</div></div>
    <div class="terms-grid">
      <div class="term-item"><div class="term-title"><span class="term-num">1</span> Rent &amp; Payment</div><div class="term-text">Monthly rent is due on or before the 5th of each calendar month. A late fee of ₹50/day applies thereafter. Accepted modes: UPI, bank transfer, or approved digital channels. Two months of non-payment may result in termination.</div></div>
      <div class="term-item"><div class="term-title"><span class="term-num">2</span> Security Deposit</div><div class="term-text">A refundable deposit is collected at check-in and refunded within 15 business days of vacating, after deducting outstanding dues or damages. It does not substitute for rent and no interest is payable.</div></div>
      <div class="term-item"><div class="term-title"><span class="term-num">3</span> Notice Period &amp; Vacating</div><div class="term-text">A minimum 30-day written notice is required before vacating. Inadequate notice results in forfeiture of one month's rent from the deposit. Vacate by 12:00 noon on the last day and return all keys and access items.</div></div>
      <div class="term-item"><div class="term-title"><span class="term-num">4</span> Check-In &amp; Check-Out Timings</div><div class="term-text">Standard check-in: 10:00 AM – 8:00 PM. Check-out: before 12:00 noon. Early check-in or late check-out requires prior written approval and may attract additional charges.</div></div>
      <div class="term-item"><div class="term-title"><span class="term-num">5</span> House Rules &amp; Conduct</div><div class="term-text">Residents must maintain decorum and respect for co-residents and staff. Noise must be minimal between 10:00 PM and 7:00 AM. Smoking, alcohol, and prohibited substances are strictly not allowed.</div></div>
      <div class="term-item"><div class="term-title"><span class="term-num">6</span> Visitors &amp; Guests</div><div class="term-text">Visitors are permitted only in designated common areas and must register at reception. No overnight guests without prior written approval from management. Residents are fully responsible for guest behaviour.</div></div>
      <div class="term-item"><div class="term-title"><span class="term-num">7</span> Maintenance &amp; Property Care</div><div class="term-text">Damage beyond normal wear and tear will be charged to the resident. Maintenance requests must be submitted via the Hostel app or in writing. No alterations or modifications without written consent.</div></div>
      <div class="term-item"><div class="term-title"><span class="term-num">8</span> Privacy &amp; Safety</div><div class="term-text">Management may inspect rooms with 24-hour prior notice. Emergency entry may occur without notice. Tampering with CCTV, security systems, or fire safety equipment is strictly prohibited.</div></div>
      <div class="term-item"><div class="term-title"><span class="term-num">9</span> Utilities &amp; Amenities</div><div class="term-text">Electricity, water, and WiFi are subject to fair usage policies. Excess usage will be billed at actuals. Management may revise utility inclusions with 30 days' prior notice.</div></div>
      <div class="term-item"><div class="term-title"><span class="term-num">10</span> Liability &amp; Governing Law</div><div class="term-text">Management is not liable for loss or theft of personal belongings. These terms are governed by Indian law. Disputes shall be resolved through mutual discussion or arbitration under the Arbitration and Conciliation Act, 1996.</div></div>
    </div>

    <div class="tenant-ack">
      I have read, understood, and agree to abide by all Terms &amp; Conditions stated above. I acknowledge that
      violation of any clause may result in termination of tenancy and / or forfeiture of the security deposit
      as deemed appropriate by the Hostel management.
    </div>

    <div class="sig-row">
      <div class="sig-block"><div class="sig-line">Tenant Signature</div><div class="sig-sub">${t.name || "Full Name"} &amp; Date</div></div>
      <div class="sig-block"><div class="sig-line">Authorised Signatory</div><div class="sig-sub">Name, Designation &amp; Official Stamp</div></div>
    </div>
  </div>

  <div class="page-footer">
    <div class="footer-left">Powered by Codex Tech Innovations &amp; Consultants LLP</div>
    <div class="footer-center">${hostelName} — Hostel Management Platform</div>
    <div class="footer-right">Page 2 of 2 &nbsp;|&nbsp; ${refNo}</div>
  </div>
</div>

</body>
</html>`;
};
