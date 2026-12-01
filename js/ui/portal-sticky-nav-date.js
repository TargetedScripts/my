/*
Nama Script: js/ui/portal-sticky-nav-date.js
File Terkoneksi / Dipakai: Diimpor oleh js/ui-portal.js
Tujuan Script: Menjadikan bar tab Church Portal & My Portal sticky saat scroll dan menampilkan hari serta tanggal hari ini (format "Wed, 2 Dec 2026", Pacific/Auckland) di paling kanan sebagai teks polos tanpa box/background dengan font lebih besar.
*/

function getAucklandDayAndDateLabel() {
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

function findPortalTabBar() {
  const explicit = document.querySelector('[data-portal-sticky-tabs], nav[aria-label="Primary Navigation"]');
  if (explicit) return explicit;

  const items = Array.from(document.querySelectorAll("button, a"));
  const churchBtn = items.find(el => String(el.textContent || "").trim().includes("Church Portal"));
  const myBtn = items.find(el => String(el.textContent || "").trim().includes("My Portal"));
  if (!churchBtn || !myBtn) return null;

  let node = churchBtn.parentElement;
  while (node && node !== document.body) {
    if (node.contains(myBtn) && node.offsetHeight > 20 && node.offsetHeight < 140) {
      return node;
    }
    node = node.parentElement;
  }
  return churchBtn.parentElement;
}

function clearBlockingOverflow(el) {
  let curr = el;
  let depth = 0;
  while (curr && curr !== document.body && depth < 4) {
    const style = window.getComputedStyle(curr);
    if (style.overflowX === "hidden" || style.overflowX === "clip" || style.overflowY === "hidden") {
      curr.style.overflow = "visible";
    }
    curr = curr.parentElement;
    depth += 1;
  }
}

function getStickyTopPx() {
  const header = document.querySelector("header");
  if (!header || header.offsetHeight <= 0 || header.offsetHeight > 120) return 8;
  const pos = window.getComputedStyle(header).position;
  return (pos === "sticky" || pos === "fixed" ? header.offsetHeight : 0) + 8;
}

export function syncStickyNavWithToday() {
  const tabBar = findPortalTabBar();
  if (!tabBar) return false;

  clearBlockingOverflow(tabBar);
  tabBar.style.position = "sticky";
  tabBar.style.top = `${getStickyTopPx()}px`;
  tabBar.style.zIndex = "40";
  tabBar.classList.add("flex", "flex-wrap", "items-center", "justify-between", "gap-2", "bg-white/95", "backdrop-blur", "shadow-sm");

  const label = getAucklandDayAndDateLabel();
  let dateEl = document.getElementById("nav-today-date");
  if (!dateEl) {
    dateEl = document.createElement("span");
    dateEl.id = "nav-today-date";
    dateEl.className = "ml-auto px-1 py-0.5 text-slate-900 text-base sm:text-lg font-bold tracking-tight shrink-0 bg-transparent border-0 shadow-none rounded-none";
    tabBar.appendChild(dateEl);
  } else if (dateEl.parentElement !== tabBar) {
    tabBar.appendChild(dateEl);
  }
  dateEl.className = "ml-auto px-1 py-0.5 text-slate-900 text-base sm:text-lg font-bold tracking-tight shrink-0 bg-transparent border-0 shadow-none rounded-none";
  dateEl.textContent = label;
  return true;
}

function watchTabBarMount() {
  if (syncStickyNavWithToday()) return;
  if (typeof MutationObserver !== "undefined") {
    const observer = new MutationObserver(() => {
      if (syncStickyNavWithToday()) observer.disconnect();
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
  }
  window.addEventListener("load", () => syncStickyNavWithToday(), { once: true });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", watchTabBarMount, { once: true });
} else {
  watchTabBarMount();
}
