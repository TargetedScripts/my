/*
Nama Script: js/services/portal-master-service.js
File Terkoneksi / Dipakai: js/firebase-config.js, js/ui/portal-dept-roles-ui.js
Tujuan Script: Menyediakan layanan baca-tulis Firestore untuk departments, roles_reference, dan disciples pada panel My Portal.
*/

import { db } from "../firebase-config.js";
import {
  collection,
  doc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const DEPTS_COL = "departments";
const ROLES_COL = "roles_reference";
const DISCIPLES_COL = "disciples";

function resolveDiscipleEmail(raw = {}) {
  return String(
    raw.email || raw.email_address || raw.contact_email || raw.mail || ""
  )
    .trim()
    .toLowerCase();
}

export async function fetchPortalDepartments() {
  try {
    const snap = await getDocs(collection(db, DEPTS_COL));
    return snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort(
        (a, b) =>
          (Number(a.sort_order) || 999) - (Number(b.sort_order) || 999) ||
          String(a.name || "").localeCompare(String(b.name || ""))
      );
  } catch (err) {
    console.error("[portal-master-service] Failed to load departments:", err);
    throw err;
  }
}

export async function fetchPortalRoles() {
  try {
    const snap = await getDocs(collection(db, ROLES_COL));
    return snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort(
        (a, b) =>
          (Number(a.sort_order) || 999) - (Number(b.sort_order) || 999) ||
          String(a.role_name || "").localeCompare(String(b.role_name || ""))
      );
  } catch (err) {
    console.error("[portal-master-service] Failed to load roles:", err);
    throw err;
  }
}

export async function fetchPortalDisciples() {
  try {
    const snap = await getDocs(collection(db, DISCIPLES_COL));
    // Normalkan field email agar jemaat dengan variasi nama field email tetap tampil di dropdown.
    return snap.docs
      .map((d) => {
        const data = d.data();
        return { id: d.id, ...data, email: resolveDiscipleEmail(data) };
      })
      .filter((d) => Boolean(d.email))
      .sort((a, b) =>
        String(a.full_name || a.name || a.nick_name || "").localeCompare(
          String(b.full_name || b.name || b.nick_name || "")
        )
      );
  } catch (err) {
    console.error("[portal-master-service] Failed to load disciples:", err);
    throw err;
  }
}

export async function savePortalDepartment(deptId, payload) {
  try {
    if (deptId) {
      await updateDoc(doc(db, DEPTS_COL, deptId), {
        ...payload,
        updated_at: serverTimestamp()
      });
      return deptId;
    }
    const created = await addDoc(collection(db, DEPTS_COL), {
      ...payload,
      created_at: serverTimestamp(),
      updated_at: serverTimestamp()
    });
    return created.id;
  } catch (err) {
    console.error("[portal-master-service] Failed to save department:", err);
    throw err;
  }
}

export async function savePortalRole(roleId, payload) {
  try {
    if (roleId) {
      await updateDoc(doc(db, ROLES_COL, roleId), {
        ...payload,
        updated_at: serverTimestamp()
      });
      return roleId;
    }
    const created = await addDoc(collection(db, ROLES_COL), {
      ...payload,
      created_at: serverTimestamp(),
      updated_at: serverTimestamp()
    });
    return created.id;
  } catch (err) {
    console.error("[portal-master-service] Failed to save role:", err);
    throw err;
  }
}

export async function togglePortalRoleActive(roleId, currentActive) {
  try {
    await updateDoc(doc(db, ROLES_COL, roleId), {
      is_active: !currentActive,
      active: !currentActive,
      updated_at: serverTimestamp()
    });
  } catch (err) {
    console.error("[portal-master-service] Failed to toggle role status:", err);
    throw err;
  }
}

export async function deletePortalRole(roleId) {
  try {
    await deleteDoc(doc(db, ROLES_COL, roleId));
  } catch (err) {
    console.error("[portal-master-service] Failed to delete role:", err);
    throw err;
  }
}
