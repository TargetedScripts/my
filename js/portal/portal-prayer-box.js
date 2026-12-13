/**
 * Nama Script: js/portal/portal-prayer-box.js
 * File Terkoneksi / Dipakai: js/portal/portal-member-ui.js, js/portal/portal-member-events.js, js/portal/portal-helpers.js, js/utils/portal-disciples-helpers.js, js/db-dj-class.js, js/firebase-config.js
 * Tujuan Script: Merender dan mengelola Prayer Request Box di paling atas sub-tab Profile, menggabungkan prayer_requests dengan pastoral_notes dari disciples, serta memungkinkan penandaan Done oleh jemaat maupun role prayer.
 */

import { db } from "../firebase-config.js";
import { addDoc, collection, doc, getDocs, serverTimestamp, updateDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { getAucklandTodayISO } from "../db-dj-class.js";
import { esc, formatDisplayDate, hasPortalPermission } from "./portal-helpers.js";
import { getDisciplePastoralNotes } from "../utils/portal-disciples-helpers.js";

const BOX_ID = "myportal-prayer-box";

function getUserIdentity(profile = {}) {
  const dDoc = profile?.discipleDoc || {};
  const id = String(dDoc.id || profile?.uid || profile?.email || "").trim();
  const name = String(dDoc.full_name || profile?.displayName || profile?.name || profile?.email || "Member").trim();
  return { id, name };
}

function collectRoleAndMinistryStrings(profile = {}) {
  const dDoc = profile?.discipleDoc || {};
  const values = [profile?.role, dDoc?.role, dDoc?.department, dDoc?.department_name, dDoc?.dept_name];
  const lists = [profile?.roles, dDoc?.roles, dDoc?.departments, dDoc?.ministries, dDoc?.ministry_interests];
  lists.forEach((arr) => { if (Array.isArray(arr)) values.push(...arr); });
  return values.map((v) => String(v || "").trim().toLowerCase()).filter(Boolean);
}

export function isPrayerRoleUser(profile = {}) {
  if (hasPortalPermission(profile, "prayer")) return true;
  return collectRoleAndMinistryStrings(profile).some((t) => t === "prayer" || t.includes("prayer"));
}

export function hidePrayerBox() {
  document.querySelectorAll(`#${BOX_ID}`).forEach((el) => el.classList.add("hidden"));
}

function getOrCreateSinglePrayerBox(memberBody) {
  const existing = Array.from(document.querySelectorAll(`#${BOX_ID}`));
  const primary = existing[0] || document.createElement("div");
  primary.id = BOX_ID;
  existing.slice(1).forEach((dup) => dup.remove());
  if (memberBody && !primary.parentElement) memberBody.prepend(primary);
  return primary;
}

async function fetchActivePrayerRequests() {
  const snap = await getDocs(collection(db, "prayer_requests")).catch(() => null);
  if (!snap) return [];
  return snap.docs
    .map((d) => ({ id: d.id, source: "prayer_requests", ...d.data() }))
    .filter((item) => item.done !== true && String(item.status || "open").toLowerCase() !== "done");
}

function extractPastoralPrayerItems(portalState = {}) {
  const list = Array.isArray(portalState?.allDisciples) ? [...portalState.allDisciples] : [];
  const selfDoc = portalState?.profile?.discipleDoc;
  if (selfDoc?.id && !list.some((d) => String(d.id) === String(selfDoc.id))) list.push(selfDoc);

  return list
    .filter((d) => (d.status || "Active") === "Active")
    .map((d) => {
      const note = getDisciplePastoralNotes(d);
      if (!note) return null;
      return {
        id: `pastoral__${d.id}`,
        source: "pastoral_notes",
        disciple_id: String(d.id),
        requester_id: String(d.id),
        requester_name: String(d.full_name || d.nick_name || "Member").trim(),
        burden: note,
        prayer_points: note,
        created_date: String(d.pastoral_notes_date || d.updated_date || "").slice(0, 10)
      };
    })
    .filter(Boolean);
}

function buildMyRequestsHtml(myItems = []) {
  if (!myItems.length) return `<p class="text-xs text-slate-500">No active prayer requests submitted yet.</p>`;
  return `<div class="space-y-2">${myItems.map((item) => {
    const isPastoral = item.source === "pastoral_notes";
    const meta = isPastoral ? "Pastoral Note" : formatDisplayDate(item.created_date || "");
    return `<label class="flex items-start justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer hover:bg-slate-100/70"><div class="space-y-0.5 text-xs"><p class="font-medium text-slate-800">${esc(item.burden || item.prayer_points || "")}</p><p class="text-[11px] text-slate-500 font-mono">${esc(meta)}</p></div><span class="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 shrink-0"><input type="checkbox" data-prayer-done-id="${esc(item.id)}" data-prayer-source="${esc(item.source)}" class="rounded border-slate-300 text-slate-900" /><span>Done</span></span></label>`;
  }).join("")}</div>`;
}

function buildIntercessorListHtml(allItems = []) {
  if (!allItems.length) return `<p class="text-xs text-slate-500">No active prayer requests to pray for.</p>`;
  return `<div class="space-y-2">${allItems.map((item) => {
    const isPastoral = item.source === "pastoral_notes";
    const dateLabel = item.created_date ? formatDisplayDate(item.created_date) : "";
    return `<div class="p-3 rounded-xl bg-amber-50/70 border border-amber-200 text-xs flex items-start justify-between gap-3"><div class="space-y-1 min-w-0"><div class="flex items-center gap-2 flex-wrap font-semibold text-slate-900"><span>${esc(item.requester_name || "Member")}</span>${isPastoral ? `<span class="px-1.5 py-0.5 rounded bg-amber-200/80 text-amber-950 text-[10px] font-bold">Pastoral Note</span>` : ""}${dateLabel ? `<span class="font-mono text-[11px] text-slate-600">${esc(dateLabel)}</span>` : ""}</div><p class="text-slate-700">${esc(item.burden || item.prayer_points || "")}</p></div><label class="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 shrink-0 cursor-pointer pt-0.5"><input type="checkbox" data-prayer-done-id="${esc(item.id)}" data-prayer-source="${esc(item.source)}" class="rounded border-slate-300 text-slate-900" /><span>Done</span></label></div>`;
  }).join("")}</div>`;
}

export async function renderPrayerBoxSection(memberBody, portalState) {
  if (!memberBody) return;
  if (portalState?.activeMySubtab !== "profile") { hidePrayerBox(); return; }
  const box = getOrCreateSinglePrayerBox(memberBody);
  const isOpen = box.dataset.open === "true";
  const { id: userId } = getUserIdentity(portalState?.profile);
  const [reqItems, pastoralItems] = await Promise.all([
    fetchActivePrayerRequests(),
    Promise.resolve(extractPastoralPrayerItems(portalState))
  ]);
  const allActive = [...reqItems, ...pastoralItems].sort((a, b) => String(b.created_date || "").localeCompare(String(a.created_date || "")));
  const myActive = allActive.filter((item) => Boolean(userId && item.requester_id && String(item.requester_id) === userId));
  const canPrayForAll = isPrayerRoleUser(portalState?.profile);
  const badgeText = canPrayForAll ? `${allActive.length} active` : `${myActive.length} mine`;
  const intercessorSection = canPrayForAll
    ? `<div class="pt-4 border-t border-slate-200 space-y-2"><h4 class="text-xs font-bold uppercase tracking-wider text-slate-700">Prayer Requests to Pray For</h4>${buildIntercessorListHtml(allActive)}</div>`
    : "";

  box.className = "bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm";
  box.classList.remove("hidden");
  box.innerHTML = `<button type="button" data-prayer-accordion-toggle="true" aria-expanded="${String(isOpen)}" class="w-full flex items-center justify-between gap-2 text-left"><span class="font-bold text-sm text-slate-900">🙏 Prayer Request</span><span class="inline-flex items-center gap-2 text-xs text-slate-600"><span class="px-2 py-0.5 rounded-full bg-slate-100 font-semibold text-[11px]">${esc(badgeText)}</span><span class="font-mono text-slate-500">${isOpen ? "−" : "+"}</span></span></button>
    <div data-prayer-accordion-body="true" class="${isOpen ? "" : "hidden "}mt-3 pt-3 border-t border-slate-100 space-y-4">
      <p class="text-[11px] text-slate-500">Share your burden and prayer points with our prayer team</p>
      <form id="form-my-prayer-request" class="space-y-2.5"><textarea id="my-prayer-points-input" rows="3" required placeholder="Write your burden or prayer points..." class="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 text-slate-800"></textarea><div class="flex items-center justify-between gap-2"><span id="my-prayer-status" class="text-xs font-medium text-emerald-700"></span><button type="submit" class="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold">Submit Prayer Request</button></div></form>
      <div class="pt-3 border-t border-slate-200 space-y-2"><h4 class="text-xs font-bold uppercase tracking-wider text-slate-700">My Active Prayer Requests</h4>${buildMyRequestsHtml(myActive)}</div>
      ${intercessorSection}
    </div>`;

  if (!box.dataset.prayerAccordionBound) {
    box.dataset.prayerAccordionBound = "true";
    box.addEventListener("click", (e) => {
      if (!e.target.closest("[data-prayer-accordion-toggle]")) return;
      box.dataset.open = box.dataset.open === "true" ? "false" : "true";
      renderPrayerBoxSection(memberBody, portalState);
    });
  }
}

export async function handlePrayerRequestSubmit(formEl, memberBody, portalState) {
  const inputEl = document.getElementById("my-prayer-points-input");
  const statusEl = document.getElementById("my-prayer-status");
  const text = (inputEl?.value || "").trim();
  if (!text) return;
  const btn = formEl.querySelector('button[type="submit"]');
  if (btn) btn.disabled = true;
  try {
    const { id, name } = getUserIdentity(portalState?.profile);
    await addDoc(collection(db, "prayer_requests"), {
      requester_id: id, requester_name: name, burden: text, prayer_points: text,
      status: "open", done: false, created_date: getAucklandTodayISO(), created_at: serverTimestamp()
    });
    const box = document.getElementById(BOX_ID);
    if (box) box.dataset.open = "true";
    if (inputEl) inputEl.value = "";
    await renderPrayerBoxSection(memberBody, portalState);
    const nextStatus = document.getElementById("my-prayer-status");
    if (nextStatus) nextStatus.textContent = "Prayer request submitted.";
  } catch (err) {
    console.error("[portal-prayer-box] Failed to submit prayer request:", err);
    if (statusEl) statusEl.textContent = "Failed to submit prayer request.";
  } finally { if (btn) btn.disabled = false; }
}

export async function handlePrayerDoneToggle(checkboxEl, memberBody, portalState) {
  const docId = checkboxEl?.dataset?.prayerDoneId;
  const source = checkboxEl?.dataset?.prayerSource || "prayer_requests";
  if (!docId || !checkboxEl.checked) return;
  checkboxEl.disabled = true;
  try {
    if (source === "pastoral_notes" || docId.startsWith("pastoral__")) {
      const discipleId = docId.replace(/^pastoral__/, "");
      await updateDoc(doc(db, "disciples", discipleId), {
        pastoral_notes: "", how_can_we_help: "", notes: "", updated_at: serverTimestamp()
      });
      const localD = (portalState?.allDisciples || []).find((d) => String(d.id) === discipleId);
      if (localD) Object.assign(localD, { pastoral_notes: "", how_can_we_help: "", notes: "" });
      if (String(portalState?.profile?.discipleDoc?.id || "") === discipleId) {
        Object.assign(portalState.profile.discipleDoc, { pastoral_notes: "", how_can_we_help: "", notes: "" });
      }
    } else {
      await updateDoc(doc(db, "prayer_requests", docId), {
        done: true, status: "done", completed_date: getAucklandTodayISO(), updated_at: serverTimestamp()
      });
    }
    const box = document.getElementById(BOX_ID);
    if (box) box.dataset.open = "true";
    await renderPrayerBoxSection(memberBody, portalState);
  } catch (err) {
    console.error("[portal-prayer-box] Failed to mark prayer done:", err);
    checkboxEl.checked = false;
    checkboxEl.disabled = false;
  }
}
