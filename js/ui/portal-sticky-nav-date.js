/**
 * Nama Script: js/ui/portal-sticky-nav-date.js
 * File Terkoneksi / Dipakai: Diimpor oleh js/ui-portal.js; memakai ../utils/format-helpers.js
 * Tujuan Script: Menjadikan bar navigasi utama sticky saat scroll dan menampilkan tanggal sistem TODAY() (dd/mm/yyyy, Pacific/Auckland) di sebelah paling kanan.
 */

import { escapeHtml, formatDateAuckland, toIsoDateAuckland } from "../utils/format-helpers.js";

export function syncStickyNavWithToday() {
  const nav = document.querySelector('nav[aria-label="Primary Navigation"]');
  if (!nav) return;

  nav.classList.add("sticky", "top-[58px]", "z-20");

  const todayISO = toIsoDateAuckland(new Date()) || new Date().toLocaleDateString("en-CA", { timeZone: "Pacific/Auckland" });
  const todayLabel = formatDateAuckland(todayISO, todayISO);

  let dateBadge = document.getElementById("nav-today-date");
  if (!dateBadge) {
    dateBadge = document.createElement("span");
    dateBadge.id = "nav-today-date";
    dateBadge.className = "ml-auto px-3 py-1.5 rounded-lg bg-amber-100 text-amber-950 font-mono text-xs font-bold shrink-0";
    nav.appendChild(dateBadge);
  }
  dateBadge.textContent = escapeHtml(todayLabel);
}
