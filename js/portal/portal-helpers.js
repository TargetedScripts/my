/*
Nama Script: js/portal/portal-helpers.js
File Terkoneksi / Dipakai: js/ui-portal.js, js/portal/portal-member-views.js, js/portal/portal-dj-dept.js
Tujuan Script: Menyediakan helper aman HTML, format tanggal dd/mm/yyyy untuk tampilan, serta pemetaan level DJ dan departemen portal.
*/

export function escPortal(str = "") {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Menampilkan tanggal dalam format dd/mm/yyyy untuk antarmuka pengguna.
export function formatPortalDate(dateStr = "") {
  const clean = String(dateStr || "").trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(clean);
  if (!match) return clean || "-";
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export function getDjBadgeClass(status = "") {
  const s = String(status || "").toLowerCase();
  if (s.includes("complet") || s.includes("done")) return "bg-emerald-100 text-emerald-800";
  if (s.includes("progress") || s.includes("active")) return "bg-amber-100 text-amber-800";
  return "bg-slate-100 text-slate-600";
}

export function getPortalDeptName(departments = [], deptId = "") {
  return departments.find(d => d.id === deptId)?.name || deptId || "General";
}
