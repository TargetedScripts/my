// Nama Script: js/app-data-sync.js
// File Terkoneksi / Dipakai: Mengimpor dari js/state/store.js, js/services/content-service.js, js/services/roster-service.js, js/services/disciples-service.js, dan js/services/dept-role-service.js; diimpor oleh js/main.js.
// Tujuan Script: Mengelola pengambilan dan penyegaran data portal konten, roster, disciples, serta departemen/peran layanan di luar js/main.js agar ukuran modul tetap ringkas.

import { updateState } from "./state/store.js";
import { fetchPortalContentBundle } from "./services/content-service.js";
import { fetchRosterBundle } from "./services/roster-service.js";
import { fetchDisciplesList, resolveDiscipleForCurrentUser } from "./services/disciples-service.js";
import { fetchDepartmentsAndRoles } from "./services/dept-role-service.js";

const MODULE_TAG = "[app-data-sync]";

export const portalDataStore = {
  content: {
    announcements: [],
    churchProfile: [],
    reflections: [],
    archives: [],
    djClasses: [],
    snapshot: { activeDisciples: 0, departmentsCount: 0, rolesCount: 0 }
  },
  roster: {
    assignments: [],
    unavailability: [],
    departments: [],
    roles: [],
    currentMember: null
  },
  disciples: {
    items: [],
    currentMember: null
  }
};

export function resetProtectedPortalData() {
  portalDataStore.roster = {
    assignments: [],
    unavailability: [],
    departments: [],
    roles: [],
    currentMember: null
  };
  portalDataStore.disciples = {
    items: [],
    currentMember: null
  };
}

export async function syncPortalContent() {
  updateState({ ui: { loading: true }, data: { error: null } });
  try {
    const bundle = await fetchPortalContentBundle();
    if (bundle && typeof bundle === "object") {
      portalDataStore.content = bundle;
    }
    updateState({
      data: { ready: true, lastSyncedAt: new Date().toISOString(), error: null },
      ui: { loading: false }
    });
  } catch (error) {
    console.error(`${MODULE_TAG} Failed to load portal content:`, error);
    updateState({
      data: { ready: false, error: error?.message || "Unexpected error loading content." },
      ui: { loading: false }
    });
  }
}

export async function syncProtectedTabData(activeTab, stateSnapshot) {
  const user = stateSnapshot?.auth?.user || null;
  if (!user || !["roster", "disciples", "my-portal"].includes(activeTab)) return;

  updateState({ ui: { loading: true }, data: { error: null } });
  try {
    if (activeTab === "roster" || activeTab === "my-portal") {
      const [rosterRes, deptRoleRes, memberRes] = await Promise.all([
        fetchRosterBundle(),
        fetchDepartmentsAndRoles(stateSnapshot.auth),
        resolveDiscipleForCurrentUser()
      ]);
      portalDataStore.roster = {
        assignments: rosterRes.assignments || [],
        unavailability: rosterRes.unavailability || [],
        departments: deptRoleRes.departments?.length ? deptRoleRes.departments : (rosterRes.departments || []),
        roles: deptRoleRes.roles || [],
        currentMember: memberRes.record || { id: user.uid, ...(stateSnapshot.auth?.profile || {}) }
      };
    }

    if (activeTab === "disciples") {
      const [listRes, memberRes] = await Promise.all([
        fetchDisciplesList(),
        resolveDiscipleForCurrentUser()
      ]);
      portalDataStore.disciples = {
        items: listRes.items || [],
        currentMember: memberRes.record || { id: user.uid, ...(stateSnapshot.auth?.profile || {}) }
      };
    }

    updateState({
      data: { ready: true, lastSyncedAt: new Date().toISOString(), error: null },
      ui: { loading: false }
    });
  } catch (error) {
    console.error(`${MODULE_TAG} Failed to load ${activeTab} data:`, error);
    updateState({
      data: { error: error?.message || "Failed to load module data." },
      ui: { loading: false }
    });
  }
}
