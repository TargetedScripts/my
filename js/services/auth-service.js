// Nama Script: js/services/auth-service.js
// File Terkoneksi / Dipakai: Mengimpor dari js/config/firebase-config.js dan js/state/store.js; dipanggil oleh js/main.js dan js/ui/auth-panel.js.
// Tujuan Script: Menangani autentikasi Firebase (Email/Password, Google Sign-In, Logout) dan resolusi peran pengguna di Firestore (berdasarkan UID atau email) tanpa manipulasi DOM.

import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { collection, doc, getDoc, getDocs, query, where } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { auth, db } from "../config/firebase-config.js";
import { updateState } from "../state/store.js";

const MODULE_TAG = "[auth-service]";
const BOOTSTRAP_SUPER_ADMINS = ["tedysutedja@gmail.com"];
let listenerBound = false;

async function resolveUserProfile(user) {
  if (!user || !db) return { role: "guest", profile: null };
  const emailLower = (user.email || "").trim().toLowerCase();
  const fallbackRole = BOOTSTRAP_SUPER_ADMINS.includes(emailLower) ? "super_admin" : "member";

  try {
    const directSnap = await getDoc(doc(db, "disciples", user.uid));
    if (directSnap.exists()) {
      const data = directSnap.data() || {};
      const resolvedRole = (data.role || fallbackRole).toLowerCase();
      return { role: resolvedRole, profile: { id: snapId(directSnap), ...data } };
    }

    if (emailLower) {
      const q = query(collection(db, "disciples"), where("email", "==", emailLower));
      const querySnap = await getDocs(q);
      if (!querySnap.empty) {
        const matched = querySnap.docs[0];
        const data = matched.data() || {};
        const resolvedRole = (data.role || fallbackRole).toLowerCase();
        return { role: resolvedRole, profile: { id: matched.id, ...data } };
      }
    }

    return { role: fallbackRole, profile: { id: user.uid, email: emailLower } };
  } catch (error) {
    console.warn(`${MODULE_TAG} Failed to resolve user profile from Firestore:`, error);
    return { role: fallbackRole, profile: { id: user.uid, email: emailLower } };
  }
}

function snapId(snap) {
  return snap?.id || "";
}

export function initAuthListener(onReadyCallback) {
  if (listenerBound || !auth) return;
  listenerBound = true;

  onAuthStateChanged(auth, async (user) => {
    if (!user) {
      updateState({ auth: { initialized: true, user: null, role: "guest", profile: null, error: null } });
      if (typeof onReadyCallback === "function") await onReadyCallback(null, null);
      return;
    }

    const { role, profile } = await resolveUserProfile(user);
    updateState({ auth: { initialized: true, user, role, profile, error: null } });
    if (typeof onReadyCallback === "function") await onReadyCallback(user, profile);
  });
}

export async function loginWithEmail(email, password) {
  if (!auth) return { ok: false, error: "Authentication service is unavailable." };
  try {
    await signInWithEmailAndPassword(auth, (email || "").trim(), password || "");
    return { ok: true, error: null };
  } catch (error) {
    console.warn(`${MODULE_TAG} Email login failed:`, error);
    return { ok: false, error: error.message || "Unable to sign in with email." };
  }
}

export async function loginWithGoogle() {
  if (!auth) return { ok: false, error: "Authentication service is unavailable." };
  try {
    const provider = new GoogleAuthProvider();
    await signInWithPopup(auth, provider);
    return { ok: true, error: null };
  } catch (error) {
    console.warn(`${MODULE_TAG} Google login failed:`, error);
    return { ok: false, error: error.message || "Unable to sign in with Google." };
  }
}

export async function logoutUser() {
  if (!auth) return { ok: false, error: "Authentication service is unavailable." };
  try {
    await signOut(auth);
    return { ok: true, error: null };
  } catch (error) {
    console.error(`${MODULE_TAG} Sign out failed:`, error);
    return { ok: false, error: error.message || "Unable to sign out." };
  }
}
