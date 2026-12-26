/**
 * Nama Script: js/auth.js
 * File Terkoneksi / Dipakai: Diimpor secara dinamis oleh js/main.js; memakai js/firebase-config.js
 * Tujuan Script: Menangani login Google, Magic Sign-In Link, logout, deteksi status pendaftaran disciples, dan pemantauan status login anggota MyIFGFPalmy.
 */

import { auth, db, isFirebaseConfigured } from "./firebase-config.js";
import {
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  sendSignInLinkToEmail,
  isSignInWithEmailLink,
  signInWithEmailLink,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  where
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const googleProvider = new GoogleAuthProvider();
const REDIRECT_GUARD_KEY = "myifgf_redirect_attempted";

function showAuthFeedback(message, isError = true) {
  const statusEl = document.getElementById("magic-status");
  if (!statusEl) return;
  statusEl.classList.remove("hidden", "text-emerald-700", "text-red-600");
  statusEl.classList.add(isError ? "text-red-600" : "text-emerald-700");
  statusEl.textContent = message;
}

export async function resolveFirestoreRoleData(user) {
  const fallback = {
    role: "member",
    accessLevel: "member",
    system_role: "",
    permissions: [],
    isAdmin: false,
    discipleDoc: null,
    isRegistered: false,
    lookupError: null
  };
  if (!db || !user) return fallback;

  try {
    const emailLower = String(user.email || "").trim().toLowerCase();
    let matchedDoc = null;

    if (emailLower) {
      const qEmail = query(collection(db, "disciples"), where("email", "==", emailLower), limit(1));
      const snapEmail = await getDocs(qEmail);
      if (!snapEmail.empty) {
        matchedDoc = { id: snapEmail.docs[0].id, ...snapEmail.docs[0].data() };
      } else if (user.email) {
        const qOrig = query(collection(db, "disciples"), where("email", "==", user.email), limit(1));
        const snapOrig = await getDocs(qOrig);
        if (!snapOrig.empty) {
          matchedDoc = { id: snapOrig.docs[0].id, ...snapOrig.docs[0].data() };
        }
      }
    }

    if (!matchedDoc && user.uid) {
      const snapUid = await getDoc(doc(db, "users", user.uid));
      if (snapUid.exists()) matchedDoc = { id: snapUid.id, ...snapUid.data() };
    }

    if (!matchedDoc) {
      return { ...fallback, isRegistered: false, lookupError: null };
    }

    const rawRole = String(matchedDoc.system_role || matchedDoc.role || matchedDoc.accessLevel || "member").trim();
    return {
      role: rawRole || "member",
      accessLevel: rawRole || "member",
      system_role: String(matchedDoc.system_role || "").trim(),
      permissions: Array.isArray(matchedDoc.permissions) ? matchedDoc.permissions : [],
      isAdmin: ["super_admin", "admin", "coordinator"].includes(rawRole.toLowerCase()),
      discipleDoc: matchedDoc,
      isRegistered: true,
      lookupError: null
    };
  } catch (err) {
    console.warn("[auth] Role lookup error:", err);
    return {
      ...fallback,
      isRegistered: false,
      lookupError: err?.code || "lookup-failed"
    };
  }
}

export async function buildUserProfile(user) {
  if (!user) return null;
  const roleData = await resolveFirestoreRoleData(user);
  return {
    uid: user.uid,
    email: user.email || "",
    displayName: roleData.discipleDoc?.nick_name || roleData.discipleDoc?.full_name || roleData.discipleDoc?.name || user.displayName || user.email || "Member",
    authDisplayName: user.displayName || "",
    ...roleData
  };
}

export async function loginWithGoogle() {
  if (!isFirebaseConfigured || !auth) {
    showAuthFeedback("Firebase API key is not configured properly in js/firebase-config.js.", true);
    return;
  }

  try {
    await signInWithPopup(auth, googleProvider);
    window.sessionStorage.removeItem(REDIRECT_GUARD_KEY);
    document.getElementById("magic-status")?.classList.add("hidden");
  } catch (err) {
    if (err?.code === "auth/popup-closed-by-user") {
      window.sessionStorage.removeItem(REDIRECT_GUARD_KEY);
      showAuthFeedback("Sign-in was cancelled.", false);
      return;
    }
    if (err?.code === "auth/popup-blocked" || err?.code === "auth/cancelled-popup-request") {
      if (window.sessionStorage.getItem(REDIRECT_GUARD_KEY) === "1") {
        window.sessionStorage.removeItem(REDIRECT_GUARD_KEY);
        showAuthFeedback("Popup diblokir di browser ini. Silakan buka langsung lewat Chrome atau Safari.", true);
        return;
      }
      try {
        window.sessionStorage.setItem(REDIRECT_GUARD_KEY, "1");
        await signInWithRedirect(auth, googleProvider);
        return;
      } catch (redirectErr) {
        window.sessionStorage.removeItem(REDIRECT_GUARD_KEY);
        console.error("[auth] Redirect sign-in error:", redirectErr);
      }
    }
    console.error("[auth] Google sign-in error:", err);
    showAuthFeedback(err?.message || "Failed to sign in with Google.", true);
  }
}

export async function sendMagicLink(email) {
  const cleanEmail = String(email || "").trim();
  if (!cleanEmail) {
    return { success: false, message: "Please enter an email address first." };
  }
  if (!isFirebaseConfigured || !auth) {
    return { success: false, message: "Firebase API key is not configured properly." };
  }

  const actionCodeSettings = {
    url: window.location.href,
    handleCodeInApp: true
  };

  try {
    window.localStorage.setItem("myifgf_magic_email", cleanEmail);
    await sendSignInLinkToEmail(auth, cleanEmail, actionCodeSettings);
    return { success: true, message: "Sign-in link has been sent to your email." };
  } catch (err) {
    console.error("[auth] Magic link error:", err);
    return { success: false, message: err?.message || "Failed to send magic link." };
  }
}

export async function logoutUser() {
  if (!auth) return;
  try {
    window.sessionStorage.removeItem(REDIRECT_GUARD_KEY);
    await signOut(auth);
  } catch (err) {
    console.error("[auth] Logout error:", err);
  }
}

export function observeAuthState(onSignedIn, onSignedOut) {
  if (!auth) {
    onSignedOut?.();
    return () => {};
  }

  getRedirectResult(auth)
    .then((result) => {
      window.sessionStorage.removeItem(REDIRECT_GUARD_KEY);
      if (result?.user) {
        document.getElementById("magic-status")?.classList.add("hidden");
      }
    })
    .catch((err) => {
      window.sessionStorage.removeItem(REDIRECT_GUARD_KEY);
      console.error("[auth] Redirect result error:", err);
      showAuthFeedback(err?.message || "Google redirect sign-in failed. Please open in Chrome/Safari.", true);
    });

  if (isSignInWithEmailLink(auth, window.location.href)) {
    const savedEmail = window.localStorage.getItem("myifgf_magic_email") || "";
    if (savedEmail) {
      signInWithEmailLink(auth, savedEmail, window.location.href)
        .then(() => {
          window.localStorage.removeItem("myifgf_magic_email");
        })
        .catch(err => {
          console.error("[auth] Email link sign-in failed:", err);
        });
    }
  }

  return onAuthStateChanged(auth, async user => {
    if (user) {
      window.sessionStorage.removeItem(REDIRECT_GUARD_KEY);
      const profile = await buildUserProfile(user);
      onSignedIn?.(profile);
    } else {
      onSignedOut?.();
    }
  });
}
