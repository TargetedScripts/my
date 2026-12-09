/**
 * Nama Script: js/services/portal-disciples-service.js
 * File Terkoneksi / Dipakai: js/firebase-config.js, js/ui/portal-disciples-ui.js, js/ui/portal-access-rights-ui.js
 * Tujuan Script: Menyediakan layanan baca-tulis Firestore untuk koleksi disciples dan portal_permissions pada panel My Portal.
 */

import { db } from "../firebase-config.js";
import {
  collection,
  doc,
  getDocs,
  addDoc,
  updateDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const DISCIPLES_COL = "disciples";

export async function fetchAllPortalDisciples() {
  try {
    const snap = await getDocs(collection(db, DISCIPLES_COL));
    return snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) =>
        String(a.full_name || a.nick_name || a.email || "").localeCompare(
          String(b.full_name || b.nick_name || b.email || "")
        )
      );
  } catch (err) {
    console.error("[portal-disciples-service] Failed to load disciples:", err);
    throw err;
  }
}

export async function savePortalDisciple(discipleId, payload) {
  try {
    if (discipleId) {
      await updateDoc(doc(db, DISCIPLES_COL, discipleId), {
        ...payload,
        updated_at: serverTimestamp()
      });
      return discipleId;
    }
    const created = await addDoc(collection(db, DISCIPLES_COL), {
      ...payload,
      created_at: serverTimestamp(),
      updated_at: serverTimestamp()
    });
    return created.id;
  } catch (err) {
    console.error("[portal-disciples-service] Failed to save disciple:", err);
    throw err;
  }
}

export async function updatePortalDisciplePermissions(discipleId, permissions = {}) {
  if (!discipleId) throw new Error("Missing disciple ID for access rights update.");
  try {
    await updateDoc(doc(db, DISCIPLES_COL, discipleId), {
      portal_permissions: permissions,
      updated_at: serverTimestamp()
    });
  } catch (err) {
    console.error("[portal-disciples-service] Failed to update access rights:", err);
    throw err;
  }
}
