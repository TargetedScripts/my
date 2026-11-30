/**
 * Nama Script: js/state/store.js
 * File Terkoneksi / Dipakai: Diimpor oleh js/main.js dan modul js/ui/*
 * Tujuan Script: Penyimpanan state terpusat ringan dan helper normalisasi peran/akses untuk MyIFGFPalmy.
 */

const ROLE_ALIASES = {
  super_admin: "super_admin",
  admin: "admin",
  coordinator: "coordinator",
  dept_role_manager: "dept_role_manager",
  dept_head: "dept_head",
  department_lead: "dept_head",
  leader: "leader",
  curriculum_admin: "curriculum_admin",
  media_admin: "media_admin",
  content_manager: "content_manager",
  member: "member"
};

const initialState = {
  user: null,
  profile: null,
  activeTab: "public",
  activeMyPortalSubtab: "profile",
  isLoading: true,
  errorMessage: "",
  cache: {
    departments: [],
    roles: [],
    services: [],
    disciples: []
  }
};

let currentState = {
  ...initialState,
  cache: { ...initialState.cache }
};

const listeners = new Set();

/**
 * Menormalkan nama peran atau alias penugasan ke format standar lowercase.
 */
export function normalizeRoleKey(rawRole) {
  const key = String(rawRole || "").trim().toLowerCase();
  return ROLE_ALIASES[key] || key || "member";
}

/**
 * Mengambil salinan snapshot state saat ini.
 */
export function getState() {
  return {
    ...currentState,
    cache: { ...currentState.cache }
  };
}

/**
 * Memperbarui sebagian state secara aman dan memberi tahu subscriber.
 */
export function updateState(patch = {}) {
  try {
    const nextCache = patch.cache
      ? { ...currentState.cache, ...patch.cache }
      : currentState.cache;

    currentState = {
      ...currentState,
      ...patch,
      cache: nextCache
    };

    listeners.forEach((callback) => {
      try {
        callback(getState());
      } catch (err) {
        console.error("[store] Subscriber callback error:", err);
      }
    });
  } catch (err) {
    console.error("[store] Failed to update state:", err);
  }
}

/**
 * Mendaftarkan listener perubahan state; mengembalikan fungsi unsubscribe.
 */
export function subscribe(callback) {
  if (typeof callback !== "function") {
    console.warn("[store] subscribe requires a function callback.");
    return () => {};
  }

  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

/**
 * Mengevaluasi hak akses sub-tab di dalam My Portal berdasarkan profil dan penugasan.
 */
export function getMyPortalAccess(profile = currentState.profile) {
  if (!profile) {
    return {
      canAccessMyPortal: false,
      canManageDeptRoles: false,
      canManageCurriculum: false,
      canManageMediaServices: false
    };
  }

  const role = normalizeRoleKey(profile.accessLevel || profile.role);
  const assignedRoles = Array.isArray(profile.assignedRoles)
    ? profile.assignedRoles.map(normalizeRoleKey)
    : [];
  const deptAssignments = Array.isArray(profile.departmentAssignments)
    ? profile.departmentAssignments
    : [];

  const isAdminOrCoord = ["super_admin", "admin", "coordinator"].includes(role);
  const hasDeptManagerRole =
    ["dept_role_manager", "dept_head", "leader"].includes(role) ||
    assignedRoles.some((r) => ["dept_role_manager", "dept_head", "leader"].includes(r)) ||
    deptAssignments.some((item) =>
      ["dept_role_manager", "dept_head", "leader"].includes(normalizeRoleKey(item?.role))
    );

  const canManageCurriculum =
    isAdminOrCoord ||
    role === "curriculum_admin" ||
    assignedRoles.includes("curriculum_admin");

  const canManageMediaServices =
    isAdminOrCoord ||
    ["media_admin", "content_manager"].includes(role) ||
    assignedRoles.some((r) => ["media_admin", "content_manager"].includes(r));

  return {
    canAccessMyPortal: true,
    canManageDeptRoles: isAdminOrCoord || hasDeptManagerRole,
    canManageCurriculum,
    canManageMediaServices
  };
}

/**
 * Mereset state ke kondisi awal (misalnya saat sign out).
 */
export function resetState() {
  updateState({
    user: null,
    profile: null,
    activeTab: "public",
    activeMyPortalSubtab: "profile",
    errorMessage: "",
    cache: {
      departments: [],
      roles: [],
      services: [],
      disciples: []
    }
  });
}
