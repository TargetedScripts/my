/**
 * Nama Script: js/auth.js
 * File Terkoneksi / Dipakai: Diimpor oleh js/main.js dan js/state/store.js
 * Tujuan Script: Mengelola autentikasi Firebase (Google & Magic Link) serta pemetaan profil/peran pengguna MyIFGFPalmy.
 */

import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailLink,
  sendSignInLinkToEmail,
  isSignInWithEmailLink,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getFirestore,
  collection,
  query,
  where,
  getDocs,
  doc,
  getDoc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { normalizeRoleKey } from "./state/store.js";

const FIREBASE_CONFIG = {
  apiKey: "REPLACE_WITH_MYIFGFPALMY_API_KEY",
  authDomain: "myifgfpalmy.firebaseapp.com",
  projectId: "myifgfpalmy",
  storageBucket: "myifgfpalmy.appspot.com",
  messagingSenderId: "REPLACE_WITH_SENDER_ID",
  appId: "REPLACE_WITH_APP_ID"
};

const MAGIC_EMAIL_STORAGE_KEY = "myifgfpalmy_magic_email";

export const isFirebaseConfigured = Boolean(
  FIREBASE_CONFIG.apiKey &&
  !FIREBASE_CONFIG.apiKey.startsWith("REPLACE_WITH_") &&
  FIREBASE_CONFIG.projectId === "myifgfpalmy"
);

const app = getApps().length ? getApps()[0] : initializeApp(FIREBASE_CONFIG);
export const auth = getAuth(app);
export const db = getFirestore(app);

let isHandlingProfile = false;

async function resolveUserProfile(firebaseUser) {
  const emailLower = String(firebaseUser.email || "").trim().toLowerCase();
  const baseProfile = {
    uid: firebaseUser.uid,
    email: firebaseUser.email || "",
    displayName: firebaseUser.displayName || emailLower || "Member",
    accessLevel: "member",
    role: "member",
    assignedRoles: [],
    departmentAssignments: [],
    ledDepartments: [],
    isLinkedDisciple: false
  };

  if (!isFirebaseConfigured) {
    console.warn("[auth] Firebase configuration placeholder detected; using fallback profile.");
    return baseProfile;
  }

  try {
    // Cari profil disciple berdasarkan email terlebih dahulu
    if (emailLower) {
      const qByEmail = query(collection(db, "disciples"), where("emailLower", "==", emailLower));
      const snapByEmail = await getDocs(qByEmail);
      if (!snapByEmail.empty) {
        const docSnap = snapByEmail.docs[0];
        const data = docSnap.data() || {};
        const roleKey = normalizeRoleKey(data.accessLevel || data.role || "member");
        return {
          ...baseProfile,
          ...data,
          discipleId: docSnap.id,
          displayName: data.name || data.displayName || baseProfile.displayName,
          accessLevel: roleKey,
          role: roleKey,
          isLinkedDisciple: true
        };
      }
    }

    // Fallback cek dokumen dengan ID sesuai UID pengguna
    const directSnap = await getDoc(doc(db, "disciples", firebaseUser.uid));
    if (directSnap.exists()) {
      const data = directSnap.data() || {};
      const roleKey = normalizeRoleKey(data.accessLevel || data.role || "member");
      return {
        ...baseProfile,
        ...data,
        discipleId: directSnap.id,
        displayName: data.name || data.displayName || baseProfile.displayName,
        accessLevel: roleKey,
        role: roleKey,
        isLinkedDisciple: true
      };
    }
  } catch (err) {
    console.error("[auth] Failed to fetch user profile from Firestore:", err);
  }

  return baseProfile;
}

export async function loginWithGoogle() {
  try {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    const credential = await signInWithPopup(auth, provider);
    return { success: true, user: credential.user };
  } catch (err) {
    console.error("[auth] Google sign-in error:", err);
    return { success: false, message: err?.message || "Google sign-in failed." };
  }
}

export async function sendMagicLink(email) {
  const cleanEmail = String(email || "").trim();
  if (!cleanEmail) {
    return { success: false, message: "Please enter a valid email address." };
  }

  try {
    const actionCodeSettings = {
      url: `${window.location.origin}${window.location.pathname}`,
      handleCodeInApp: true
    };
    await sendSignInLinkToEmail(auth, cleanEmail, actionCodeSettings);
    window.localStorage.setItem(MAGIC_EMAIL_STORAGE_KEY, cleanEmail);
    return { success: true };
  } catch (err) {
    console.error("[auth] Failed to send magic sign-in link:", err);
    return { success: false, message: err?.message || "Unable to send sign-in link." };
  }
}

async function completeMagicLinkIfPresent() {
  if (!isSignInWithEmailLink(auth, window.location.href)) return;

  try {
    let email = window.localStorage.getItem(MAGIC_EMAIL_STORAGE_KEY) || "";
    if (!email) {
      email = window.prompt("Please confirm your email address to complete sign-in:") || "";
    }
    if (!email.trim()) return;

    await signInWithEmailLink(auth, email.trim(), window.location.href);
    window.localStorage.removeItem(MAGIC_EMAIL_STORAGE_KEY);
    window.history.replaceState({}, document.title, window.location.pathname);
  } catch (err) {
    console.error("[auth] Magic link completion error:", err);
  }
}

export async function logoutUser() {
  try {
    await signOut(auth);
    return { success: true };
  } catch (err) {
    console.error("[auth] Sign-out error:", err);
    return { success: false, message: err?.message || "Failed to sign out." };
  }
}

export function observeAuthState(onSignedIn, onSignedOut) {
  completeMagicLinkIfPresent().catch((err) => {
    console.warn("[auth] Magic link check skipped:", err);
  });

  return onAuthStateChanged(auth, async (user) => {
    if (!user) {
      isHandlingProfile = false;
      onSignedOut?.();
      return;
    }

    if (isHandlingProfile) return;
    isHandlingProfile = true;

    try {
      const profile = await resolveUserProfile(user);
      await onSignedIn?.(profile, user);
    } catch (err) {
      console.error("[auth] Auth state callback error:", err);
    } finally {
      isHandlingProfile = false;
    }
  });
}

export const initAuthObserver = observeAuthState;
