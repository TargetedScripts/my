/**
 * Nama Script: js/ui/public-portal-fallback.js
 * File Terkoneksi / Dipakai: Diimpor oleh js/main.js dan js/ui/public-portal-view.js
 * Tujuan Script: Merender 5 bagian utama Church Portal (Announcement Board, DJ Classes, Next Sunday Service, Today's Reflection, Ministry Hub Snapshot) beserta helper format tanggal dd/mm/yyyy.
 */

export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function formatDateDdMmYyyy(input) {
  const raw = String(input || "").trim();
  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    return `${match[3]}/${match[2]}/${match[1]}`;
  }
  return raw;
}

function buildAnnouncementHtml() {
  return `
    <div class="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2 text-xs">
      <div class="flex items-center justify-between">
        <h3 class="font-bold text-sm text-slate-900">Announcement Board</h3>
        <span class="text-slate-500">1 active</span>
      </div>
      <div class="p-3.5 rounded-xl border border-amber-300 bg-amber-50/40 space-y-1">
        <div class="flex items-center gap-2 text-[10px] font-bold">
          <span class="px-2 py-0.5 rounded bg-amber-300 text-slate-950">PINNED</span>
          <span class="px-2 py-0.5 rounded bg-slate-100 text-slate-700">General</span>
          <span class="font-mono text-slate-500">${escapeHtml(formatDateDdMmYyyy("2026-11-26"))}</span>
        </div>
        <h4 class="font-bold text-sm text-slate-9
