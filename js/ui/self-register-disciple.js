/**
 * Nama Script: js/ui/self-register-disciple.js
 * File Terkoneksi / Dipakai: js/main.js, js/firebase-config.js, js/db-master.js
 * Tujuan Script: Menampilkan layar Add Disciple saat user terautentikasi tetapi belum ada di koleksi disciples, dengan pengaman anti-spam dan default peran aman.
 */

import { auth, APP_TIMEZONE } from "../firebase-config.js";
import { saveDisciple } from "../db-master.js";

const MAX_SUBMIT_ATTEMPTS_PER_SESSION = 3;
let isSubmitting = false;

function getAttemptKey(uid = "") {
  return `myifgf_self_reg_attempts_${uid || "anon"}`;
}

function getAttemptsCount(uid = "") {
  try {
    return Number(window.sessionStorage.getItem(getAttemptKey(uid)) || "0");
  } catch (_) {
    return 0;
  }
}

function incrementAttemptsCount(uid = "") {
  const next = getAttemptsCount(uid) + 1;
  try {
    window.sessionStorage.setItem(getAttemptKey(uid), String(next));
  } catch (_) {}
  return next;
}

function ensureModalDom() {
  if (document.getElementById("modal-self-register-disciple")) return;
  const mount = document.getElementById("modals-mount") || document.body;
  const el = document.createElement("div");
  el.id = "modal-self-register-disciple";
  el.className = "hidden fixed inset-0 z-50 bg-slate-900/80 flex items-center justify-center p-4 overflow-y-auto";
  el.innerHTML = `
    <div class="w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-200 p-5 sm:p-6 space-y-4 text-xs my-auto max-h-[90vh] overflow-y-auto text-slate-900">
      <div class="border-b border-slate-200 pb-3">
        <span class="inline-block px-2.5 py-0.5 bg-amber-100 text-amber-900 text-[10px] font-bold rounded-full mb-1">IFGF PALMERSTON NORTH • NEW MEMBER PROFILE</span>
        <h3 class="font-bold text-lg text-slate-900">Complete Your Disciple Profile</h3>
        <p class="text-[11px] text-slate-500 mt-0.5">Your account is not in the disciples directory yet. Please fill in your details to continue.</p>
      </div>
      <form id="form-self-register-disciple" class="space-y-3">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block font-semibold text-slate-700">Full Name *</label>
            <input type="text" id="self-reg-fullname" required maxlength="120" placeholder="Full name" class="w-full px-3 py-2 border border-slate-300 rounded-lg mt-1 bg-white" />
          </div>
          <div>
            <label class="block font-semibold text-slate-700">Nick Name</label>
            <input type="text" id="self-reg-nickname" maxlength="60" placeholder="Preferred name" class="w-full px-3 py-2 border border-slate-300 rounded-lg mt-1 bg-white" />
          </div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block font-semibold text-slate-700">Email (Verified Account)</label>
            <input type="email" id="self-reg-email" readonly class="w-full px-3 py-2 border border-slate-200 rounded-lg mt-1 bg-slate-100 text-slate-600 cursor-not-allowed" />
          </div>
          <div>
            <label class="block font-semibold text-slate-700">Mobile Phone *</label>
            <input type="tel" id="self-reg-phone" required maxlength="30" placeholder="e.g., +64 21 ..." class="w-full px-3 py-2 border border-slate-300 rounded-lg mt-1 bg-white" />
          </div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block font-semibold text-slate-700">Gender</label>
            <select id="self-reg-gender" class="w-full px-3 py-2 border border-slate-300 rounded-lg mt-1 bg-white">
              <option value="">— Select —</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
            </select>
          </div>
          <div>
            <label class="block font-semibold text-slate-700">Suburb / Home Address</label>
            <input type="text" id="self-reg-address" maxlength="180" placeholder="e.g., Highbury, Palmerston North" class="w-full px-3 py-2 border border-slate-300 rounded-lg mt-1 bg-white" />
          </div>
        </div>
        <p id="self-reg-status" class="text-[11px] font-semibold text-red-600 hidden"></p>
        <div class="flex items-center justify-between gap-3 pt-3 border-t border-slate-100">
          <button type="button" id="btn-self-reg-signout" class="px-3.5 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 font-semibold">Sign Out</button>
          <button type="submit" id="btn-self-reg-submit" class="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold disabled:opacity-50">Save Profile</button>
        </div>
      </form>
    </div>
  `;
  mount.appendChild(el);
}

function setStatusMsg(msg, isError = true) {
  const el = document.getElementById("self-reg-status");
  if (!el) return;
  if (!msg) {
    el.classList.add("hidden");
    el.textContent = "";
    return;
  }
  el.classList.remove("hidden", "text-emerald-700", "text-red-600");
  el.classList.add(isError ? "text-red-600" : "text-emerald-700");
  el.textContent = msg;
}

export function hideSelfRegisterDiscipleModal() {
  document.getElementById("modal-self-register-disciple")?.classList.add("hidden");
}

export function openSelfRegisterDiscipleModal(profile, onSaved, onSignOut) {
  ensureModalDom();
  const modal = document.getElementById("modal-self-register-disciple");
  const form = document.getElementById("form-self-register-disciple");
  const submitBtn = document.getElementById("btn-self-reg-submit");
  const signOutBtn = document.getElementById("btn-self-reg-signout");
  if (!modal || !form) return;

  const activeEmail = String(auth?.currentUser?.email || profile?.email || "").trim().toLowerCase();
  const activeUid = String(auth?.currentUser?.uid || profile?.uid || "").trim();
  const suggestedName = String(profile?.authDisplayName || auth?.currentUser?.displayName || "").trim();

  form.reset();
  setStatusMsg("");
  isSubmitting = false;

  const emailInput = document.getElementById("self-reg-email");
  const nameInput = document.getElementById("self-reg-fullname");
  if (emailInput) emailInput.value = activeEmail;
  if (nameInput && suggestedName) nameInput.value = suggestedName;

  const lockedByAttempts = getAttemptsCount(activeUid) >= MAX_SUBMIT_ATTEMPTS_PER_SESSION;
  if (submitBtn) submitBtn.disabled = lockedByAttempts;
  if (lockedByAttempts) {
    setStatusMsg("Submission limit reached for this session. Please sign out or contact an admin.");
  }

  const freshSignOut = signOutBtn.cloneNode(true);
  signOutBtn.parentNode.replaceChild(freshSignOut, signOutBtn);
  freshSignOut.addEventListener("click", async () => {
    hideSelfRegisterDiscipleModal();
    await onSignOut?.();
  });

  const freshForm = form.cloneNode(true);
  form.parentNode.replaceChild(freshForm, form);
  if (emailInput) {
    const reEmail = freshForm.querySelector("#self-reg-email");
    if (reEmail) reEmail.value = activeEmail;
  }
  if (nameInput && suggestedName) {
    const reName = freshForm.querySelector("#self-reg-fullname");
    if (reName) reName.value = suggestedName;
  }

  freshForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (getAttemptsCount(activeUid) >= MAX_SUBMIT_ATTEMPTS_PER_SESSION) {
      setStatusMsg("Submission limit reached for this session.");
      return;
    }

    const fullName = String(freshForm.querySelector("#self-reg-fullname")?.value || "").trim();
    const nickName = String(freshForm.querySelector("#self-reg-nickname")?.value || "").trim();
    const phone = String(freshForm.querySelector("#self-reg-phone")?.value || "").trim();
    const gender = String(freshForm.querySelector("#self-reg-gender")?.value || "").trim();
    const address = String(freshForm.querySelector("#self-reg-address")?.value || "").trim();
    const verifiedEmail = String(auth?.currentUser?.email || profile?.email || "").trim().toLowerCase();

    if (!fullName || !phone || !verifiedEmail) {
      setStatusMsg("Please complete your full name and mobile phone number.");
      return;
    }

    isSubmitting = true;
    const btn = freshForm.querySelector("#btn-self-reg-submit");
    if (btn) btn.disabled = true;
    incrementAttemptsCount(activeUid);
    setStatusMsg("Saving profile...", false);

    try {
      await saveDisciple(null, {
        full_name: fullName,
        nick_name: nickName,
        email: verifiedEmail,
        phone,
        gender,
        address,
        status: "Active",
        system_role: "member",
        dj_traffic_light: "red",
        dj_progress: { come: "Not Started", grow: "Not Started", serve: "Not Started", lead: "Not Started" },
        pastoral_notes: "",
        ministry_interests: [],
        self_registered_tz: APP_TIMEZONE
      });
      hideSelfRegisterDiscipleModal();
      await onSaved?.();
    } catch (err) {
      console.error("[self-register-disciple] Failed to save disciple profile:", err);
      setStatusMsg(err?.message || "Unable to save profile. Please try again.");
      if (btn && getAttemptsCount(activeUid) < MAX_SUBMIT_ATTEMPTS_PER_SESSION) {
        btn.disabled = false;
      }
    } finally {
      isSubmitting = false;
    }
  });

  modal.classList.remove("hidden");
}
