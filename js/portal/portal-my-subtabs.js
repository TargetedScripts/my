/*
Nama Script: js/portal/portal-my-subtabs.js
File Terkoneksi / Dipakai: js/ui-portal.js, js/portal/portal-member-events.js
Tujuan Script: Merender daftar sub-tab My Portal termasuk sub-tab khusus admin (Disciples) dan mengikat event klik sub-tab.
*/

const SUBTAB_CONTAINER_ID = "my-portal-subtabs-bar";

function isAdminPortalProfile(profile) {
  if (!profile) return false;
  const level = String(profile.accessLevel || "").toLowerCase();
  const sysRole = String(
    profile.system_role || profile.discipleDoc?.system_role || profile.role || ""
  ).toLowerCase();
  return (
    level === "super_admin" ||
    level === "coordinator" ||
    sysRole === "super_admin" ||
    sysRole === "coordinator" ||
    profile.isAdmin === true
  );
}

export function getAvailableMyPortalSubtabs(profile) {
  const baseTabs = [
    { key: "profile", label: "My Profile & Duties" },
    { key: "church-info", label: "Church Info" },
    { key: "announcements", label: "Announcement Board" }
  ];
  // Tampilkan sub-tab Disciples hanya untuk admin/coordinator agar hak akses tetap terjaga.
  if (isAdminPortalProfile(profile)) {
    baseTabs.push({ key: "disciples", label: "Disciples" });
  }
  return baseTabs;
}

export function renderMyPortalSubtabs(state = {}) {
  const bar = document.getElementById(SUBTAB_CONTAINER_ID);
  if (!bar) return;
  const tabs = getAvailableMyPortalSubtabs(state.profile);
  const activeKey = tabs.some((t) => t.key === state.activeSubtab)
    ? state.activeSubtab
    : "profile";

  bar.innerHTML = tabs
    .map((t) => {
      const isActive = t.key === activeKey;
      const cls = isActive
        ? "bg-slate-900 text-white border-slate-900"
        : "bg-white text-slate-700 border-slate-300 hover:bg-slate-100";
      return `<button type="button" data-my-subtab="${t.key}" class="px-3.5 py-1.5 rounded-full border text-xs font-bold transition ${cls}">${t.label}</button>`;
    })
    .join("");
}

export function bindMyPortalSubtabEvents(onSelectSubtab) {
  const bar = document.getElementById(SUBTAB_CONTAINER_ID);
  if (!bar || bar.dataset.subtabBound === "true") return;
  bar.dataset.subtabBound = "true";

  bar.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-my-subtab]");
    if (!btn) return;
    const key = btn.dataset.mySubtab;
    if (key && typeof onSelectSubtab === "function") {
      onSelectSubtab(key);
    }
  });
}
