/*
Nama Script: js/utils/portal-disciples-helpers.js
File Terkoneksi / Dipakai: js/ui/portal-disciples-ui.js
Tujuan Script: Menyediakan helper murni untuk status aktif/nonaktif, tahap DJ, kelengkapan data, dan ekstraksi minat pelayanan serta catatan pastoral jemaat.
*/

export const DJ_STAGES = [
  "Not Started", "Come - In Progress", "Come - Completed",
  "Grow - In Progress", "Grow - Completed", "Serve - In Progress",
  "Serve - Completed", "Lead - In Progress", "Lead - Completed"
];

export function escapeHtml(str = "") {
  return String(str || "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function normalizeDiscipleStatus(rawStatus) {
  return String(rawStatus || "Active").trim().toLowerCase() === "inactive" ? "Inactive" : "Active";
}

// Samakan pembacaan tahap DJ dengan form agar dokumen lama tanpa dj_stage tetap terbaca akurat.
export function resolveDiscipleDjStage(d) {
  if (d?.dj_stage && DJ_STAGES.includes(d.dj_stage)) return d.dj_stage;
  const p = d?.dj_progress || {};
  if (p.lead === "Completed") return "Lead - Completed";
  if (p.lead === "In Progress") return "Lead - In Progress";
  if (p.serve === "Completed") return "Serve - Completed";
  if (p.serve === "In Progress") return "Serve - In Progress";
  if (p.grow === "Completed") return "Grow - Completed";
  if (p.grow === "In Progress") return "Grow - In Progress";
  if (p.come === "Completed") return "Come - Completed";
  if (p.come === "In Progress") return "Come - In Progress";
  return "Not Started";
}

export function getDiscipleMinistryInterests(d) {
  const raw = Array.isArray(d?.ministry_interests) ? d.ministry_interests : d?.ministryInterests;
  return Array.isArray(raw) ? raw.map((x) => String(x || "").trim()).filter(Boolean) : [];
}

export function getDisciplePastoralNotes(d) {
  return String(d?.pastoral_notes ?? d?.how_can_we_help ?? d?.notes ?? "").trim();
}

export function getDiscipleMissingFields(d) {
  const missing = [];
  if (!String(d?.email || "").trim()) missing.push("Email");
  if (!String(d?.address || "").trim()) missing.push("Address");
  if (!String(d?.phone || "").trim()) missing.push("Phone");
  return missing;
}
