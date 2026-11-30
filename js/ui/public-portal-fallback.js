/**
 * Nama Script: js/ui/public-portal-fallback.js
 * File Terkoneksi / Dipakai: Diimpor oleh js/main.js
 * Tujuan Script: Menyediakan konten cadangan awal Church Portal serta helper format tanggal dd/mm/yyyy dan escape HTML.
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

export function renderFallbackChurchPortal() {
  const bannerEl = document.getElementById("public-monthly-banner");
  const detailEl = document.getElementById("public-compass-detail");
  const djEl = document.getElementById("public-dj-classes-section");
  const servicesEl = document.getElementById("public-upcoming-services");
  const devotionsEl = document.getElementById("public-devotions-list");
  const mediaEl = document.getElementById("public-media-list");

  // Menampilkan konten awal agar Church Portal langsung terisi tanpa login
  if (bannerEl) {
    bannerEl.innerHTML = `
      <p class="text-[10px] uppercase tracking-wider text-amber-300 font-bold">2026 • GENESIS • ALIGN IN PROMISE</p>
      <h3 class="text-lg font-bold text-white mt-0.5">Living in Abundance</h3>
      <p class="text-xs text-slate-200 mt-1">Genesis 41:44–57 • Palmerston North, NZ</p>
    `;
  }

  if (detailEl) {
    detailEl.innerHTML = `
      <div class="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm text-xs text-slate-700">
        Abundance speaks of fruitfulness, not fortunes, even in challenging seasons.
      </div>
    `;
  }

  if (djEl) {
    const classes = [
      { name: "Come", chapters: 8, desc: "Foundation of faith, salvation, covenant, and freedom in Christ." },
      { name: "Grow", chapters: 6, desc: "IFGF vision, mission, core DNA/values, and growth in faith." },
      { name: "Serve", chapters: 6, desc: "Healthy relationships, servant heart, volunteers, and ministry impact." },
      { name: "Lead", chapters: 6, desc: "Personal outreach, leading & multiplying iCare, and overcoming challenges." }
    ];
    djEl.innerHTML = `
      <div class="space-y-1">
        <h3 class="font-bold text-sm uppercase tracking-wider text-slate-700">Discipleship Journey (DJ)</h3>
        <p class="text-xs text-slate-500">Foundational pathways at IFGF Palmerston North</p>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        ${classes.map((c) => `
          <div class="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-1 text-xs">
            <div class="flex items-center justify-between gap-2">
              <span class="font-bold text-sm text-slate-900">${escapeHtml(c.name)}</span>
              <span class="font-mono text-[10px] px-2 py-0.5 bg-slate-900 text-amber-400 rounded font-bold">${c.chapters} Chapters</span>
            </div>
            <p class="text-slate-600">${escapeHtml(c.desc)}</p>
          </div>
        `).join("")}
      </div>
    `;
  }

  if (servicesEl) {
    servicesEl.innerHTML = `
      <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-1 text-xs">
        <span class="font-mono font-bold px-2 py-0.5 bg-slate-900 text-amber-400 rounded text-[10px]">${formatDateDdMmYyyy("2026-12-06")}</span>
        <h4 class="font-bold text-sm text-slate-900">Sunday Celebration • 4:30 PM</h4>
        <p class="text-slate-600">IFGF Palmerston North weekly worship and word gathering.</p>
      </div>
    `;
  }

  if (devotionsEl) {
    devotionsEl.innerHTML = `
      <div class="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm text-xs text-slate-600">
        Daily reflections will update automatically when connected to Firestore.
      </div>
    `;
  }

  if (mediaEl) {
    mediaEl.innerHTML = `
      <div class="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm text-xs text-slate-600">
        Sermon recordings and announcements will appear here.
      </div>
    `;
  }
}
