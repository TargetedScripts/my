/**
 * Nama Script: js/ui/portal-sticky-nav-date.js
 * File Terkoneksi / Dipakai: Diimpor oleh js/ui-portal.js
 * Tujuan Script: Menjadikan bar navigasi utama sticky saat scroll dan menampilkan tanggal sistem TODAY() (dd/mm/yyyy, Pacific/Auckland) di sebelah paling kanan sejajar tab.
 */

function getAucklandTodayParts() {
  const parts = new Intl.DateTimeFormat("en-NZ", {
    timeZone: "Pacific/Auckland",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(new Date());
  const map = Object.fromEntries(parts.map(p => [p.type, p.value]));
  return {
    iso: `${map.year}-${map.month}-${map.day}`,
    dmy: `${map.day}/${map.month}/${map.year}`
  };
}

function findPrimaryNavBar() {
  const explicitNav = document.querySelector('nav[aria-label="Primary Navigation"]');
  if (explicitNav) return explicitNav;
  const candidates = Array.from(document.querySelectorAll("nav, header + div, main > div, div"));
  return candidates.find(el => {
    const txt = String(el.textContent || "");
    const btnCount = el.querySelectorAll("button, a").length;
    return btnCount >= 2 && txt.includes("Church Portal") && el.offsetHeight > 0 && el.offsetHeight < 140;
  }) || null;
}

function getTopOffsetPx() {
  const header = document.querySelector("header");
  if (!header || header.offsetHeight <= 0 || header.offsetHeight > 120) return 0;
  const pos = window.getComputedStyle(header).position;
  return pos === "sticky" || pos === "fixed" ? header.offsetHeight : 0;
}

export function syncStickyNavWithToday() {
  const nav = findPrimaryNavBar();
  if (!nav) return false;

  nav.style.position = "sticky";
  nav.style.top = `${getTopOffsetPx()}px`;
  nav.style.zIndex = "30";
  nav.classList.add("flex", "items-center", "gap-2");

  const { dmy } = getAucklandTodayParts();
  let dateBadge = document.getElementById("nav-today-date");
  if (!dateBadge) {
    dateBadge = document.createElement("span");
    dateBadge.id = "nav-today-date";
    dateBadge.className = "ml-auto px-3 py-1.5 rounded-lg bg-amber-100 text-amber-950 font-mono text-xs font-bold shrink-0";
    nav.appendChild(dateBadge);
  } else if (dateBadge.parentElement !== nav) {
    nav.appendChild(dateBadge);
  }
  dateBadge.textContent = dmy;
  return true;
}

function watchNavMount() {
  if (syncStickyNavWithToday() || typeof MutationObserver === "undefined") return;
  const observer = new MutationObserver(() => {
    if (syncStickyNavWithToday()) observer.disconnect();
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", watchNavMount, { once: true });
} else {
  watchNavMount();
}
