/**
 * Nama Script: js/ui/portal-sticky-nav-date.js
 * File Terkoneksi / Dipakai: Diimpor oleh js/ui-portal.js
 * Tujuan Script: Menjadikan bar tab utama (Church Portal & My Portal) sticky saat scroll dan menampilkan hari serta tanggal hari ini (format "Wed, 2 Dec 2026", Pacific/Auckland) di paling kanan dengan font lebih besar.
 */

function getAucklandTodayFormatted() {
  const parts = new Intl.DateTimeFormat("en-NZ", {
    timeZone: "Pacific/Auckland",
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric"
  }).formatToParts(new Date());
  const map = Object.fromEntries(parts.map(p => [p.type, p.value]));
  return `${map.weekday}, ${map.day} ${map.month} ${map.year}`;
}

function findPrimaryTabBar() {
  const explicitNav = document.querySelector('nav[aria-label="Primary Navigation"]');
  if (explicitNav) return explicitNav;

  const buttons = Array.from(document.querySelectorAll("button, a"));
  const churchBtn = buttons.find(el => String(el.textContent || "").includes("Church Portal"));
  const myBtn = buttons.find(el => String(el.textContent || "").includes("My Portal"));
  if (churchBtn && myBtn) {
    let parent = churchBtn.parentElement;
    while (parent && parent !== document.body) {
      if (parent.contains(myBtn) && parent.offsetHeight > 0 && parent.offsetHeight < 120) {
        return parent;
      }
      parent = parent.parentElement;
    }
  }
  return null;
}

function getTopOffsetPx() {
  const header = document.querySelector("header");
  if (!header || header.offsetHeight <= 0 || header.offsetHeight > 120) return 0;
  const pos = window.getComputedStyle(header).position;
  return pos === "sticky" || pos === "fixed" ? header.offsetHeight : 0;
}

export function syncStickyNavWithToday() {
  const nav = findPrimaryTabBar();
  if (!nav) return false;

  nav.style.position = "sticky";
  nav.style.top = `${getTopOffsetPx() + 8}px`;
  nav.style.zIndex = "30";
  nav.classList.add("flex", "flex-wrap", "items-center", "gap-2", "bg-white/95", "backdrop-blur", "shadow-sm");

  const label = getAucklandTodayFormatted();
  let dateBadge = document.getElementById("nav-today-date");
  if (!dateBadge) {
    dateBadge = document.createElement("span");
    dateBadge.id = "nav-today-date";
    dateBadge.className = "ml-auto px-3.5 py-1.5 rounded-xl bg-amber-100 text-amber-950 border border-amber-200 text-sm sm:text-base font-bold tracking-tight shrink-0";
    nav.appendChild(dateBadge);
  } else if (dateBadge.parentElement !== nav) {
    nav.appendChild(dateBadge);
  }
  dateBadge.textContent = label;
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
