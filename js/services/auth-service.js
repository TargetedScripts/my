// Nama Script: js/services/auth-service.js
// File Terkoneksi / Dipakai: Mengimpor dari js/config/firebase-config.js dan js/state/store.js; dipanggil oleh js/main.js dan js/ui/auth-panel.js.
// Tujuan Script: Menangani autentikasi Firebase (Email/Password, Google Sign-In, Logout) dan resolusi peran pengguna di Firestore tanpa manipulasi DOM.

import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { auth, db } from "../config/firebase-config.js";
import { updateState } from "../state/store.js";

const MODULE_TAG = "[auth-service]";
let listenerBound = false;

async function resolveUserProfile(user) {
  if (!user || !db) return { role: "guest", profile: null };
  try {
    const snap = await getDoc(doc(db, "disciples", user.uid));
    if (snap.exists()) {
      const data = snap.data() || {};
      return { role: (data.role || "member").toLowerCase(), profile: { id: snap.id, ...data } };
    }
    return { role: "member", profile: { id: user.uid, email: user.email || "" } };
  } catch (error) {
    console.warn(`${MODULE_TAG} Failed to resolve user profile from Firestore:`, error);
    return { role: "member", profile: { id: user.uid, email: user.email || "" } };
  }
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
