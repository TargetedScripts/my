/**
 * Nama Script: js/ui/portal-member-view.js
 * File Terkoneksi / Dipakai: Diimpor oleh js/ui-portal.js; memakai ../utils/format-helpers.js, ../db-portal.js, ../db-roster.js, dan ../db-dj-class.js
 * Tujuan Script: Merender dan menangani aksi Member Self-Service (tugas pelayanan, tanggal halangan, profil, progres DJ, dan subtab Church Info) dengan format dd/mm/yyyy.
 */

import { escapeHtml, formatDateAuckland } from "../utils/format-helpers.js";
import { respondToAssignment, updateMyContactProfile } from "../db-portal.js";
import { addUnavailability, deleteUnavailability } from "../db-roster.js";
import {
  DJ_LEVEL_ORDER,
  normalizeDjKey,
  getAucklandTodayISO,
  isDjOfferingDisabled,
  isDjOfferingHidden,
  isRegistrationOpen,
  isDjLevelCompleted,
  getHighestCompletedDjLevel,
  validateDjEnrollmentEligibility,
  registerDiscipleToDjClass
} from "../db-dj-class.js";

function formatDateRangeLabel(start, end) {
  const sLabel = start ? formatDateAuckland(start, start) : "-";
  if (!end || start === end) return sLabel;
  return `${sLabel} → ${formatDateAuckland(end, end)}`;
}

export function renderMyProfileHeader(discipleDoc, myDuties, isSysAdmin, managedDepts) {
  const nameEl = document.getElementById("my-profile-name");
  const metaEl = document.getElementById("my-profile-meta");
  if (!nameEl || !metaEl) return;

  const djColor = String(discipleDoc.dj_traffic_light || "red").toLowerCase();
  const djBadgeClass =
    djColor === "green"
      ? "bg-emerald-100 text-emerald-800 border-emerald-200"
      : djColor === "amber"
      ? "bg-amber-100 text-amber-800 border-amber-200"
      : "bg-red-100 text-red-800 border-red-200";
  const confirmedCount = (myDuties || []).filter(d => d.status === "Confirmed").length;

  let scopeBadge = "";
  if (isSysAdmin) {
    scopeBadge = `<span class="px-2 py-0.5 rounded-full font-bold text-[10px] bg-slate-900 text-amber-400">SYSTEM ADMIN (ALL ROSTERS)</span>`;
  } else if (managedDepts?.length) {
    scopeBadge = `<span class="px-2 py-0.5 rounded-full font-bold text-[10px] bg-blue-100 text-blue-900 border border-blue-200">HEAD OF DEPT: ${escapeHtml(managedDepts.map(d => d.name).join(", "))}</span>`;
  }

  nameEl.textContent = discipleDoc.full_name || "Member";
  metaEl.innerHTML = `
    <span class="inline-flex flex-wrap items-center gap-2 mt-1">
      <span class="font-mono font-semibold text-slate-700">${escapeHtml(discipleDoc.member_id || "Member")}</span>
      <span>•</span>
      <span>${escapeHtml(discipleDoc.email || "")}</span>
      <span>•</span>
      <span class="px-2 py-0.5 border rounded-full font-bold text-[10px] ${djBadgeClass}">DJ: ${escapeHtml(djColor.toUpperCase())}</span>
      ${scopeBadge ? `<span>•</span>${scopeBadge}` : ""}
      <span>•</span>
      <span class="font-semibold text-slate-700">Upcoming Duties: ${(myDuties || []).length} (${confirmedCount} Confirmed)</span>
    </span>
  `;
}

export function renderMyInterestsChecklist(roles, savedInterests = []) {
  const container = document.getElementById("my-interests-checklist");
  if (!container) return;
  if (!roles?.length) {
    container.innerHTML = `<p class="text-[11px] text-slate-500 col-span-full">No ministry roles available yet.</p>`;
    return;
  }

  const savedSet = new Set((Array.isArray(savedInterests) ? savedInterests : []).map(s => String(s || "").trim().toLowerCase()).filter(Boolean));
  container.classList.remove("grid", "grid-cols-1", "sm:grid-cols-2");
  container.classList.add("space-y-3");

  const byDept = new Map();
  roles.forEach(r => {
    const key = r._deptName || "General Ministry";
    if (!byDept.has(key)) byDept.set(key, []);
    byDept.get(key).push(r);
  });

  container.innerHTML = Array.from(byDept.entries()).map(([deptName, deptRoles]) => `
    <div class="space-y-1.5">
      <p class="text-[10px] font-bold uppercase tracking-wider text-slate-500">${escapeHtml(deptName)}</p>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
        ${deptRoles.map(r => {
          const checked = savedSet.has(String(r._label || "").toLowerCase()) ? "checked" : "";
          return `<label class="flex items-center gap-2 px-2.5 py-1.5 bg-white rounded-lg border border-slate-200 hover:border-slate-400 cursor-pointer select-none"><input type="checkbox" name="my-interest-role" value="${escapeHtml(r._label)}" ${checked} class="rounded border-slate-300 text-slate-900" /><span class="text-xs font-medium text-slate-800 truncate">${escapeHtml(r._label)}</span></label>`;
        }).join("")}
      </div>
    </div>
  `).join("");
}

export function renderMyDuties(myDuties, weeks, serviceTime = "4:30 PM", onReload) {
  const container = document.getElementById("my-duties-list");
  if (!container) return;
  if (!myDuties?.length) {
    container.innerHTML = `<div class="p-4 bg-white rounded-xl border border-slate-200 text-xs text-slate-500">You have no upcoming ministry roster assignments yet.</div>`;
    return;
  }

  container.innerHTML = myDuties.map(d => {
    const insight = (weeks || []).find(w => w.service_date === d.service_date);
    const status = d.status || "Pending";
    const badgeCls = status === "Confirmed" ? "bg-emerald-100 text-emerald-800 border border-emerald-200" : status === "Declined" ? "bg-red-100 text-red-800 border border-red-200" : "bg-amber-100 text-amber-800 border border-amber-200";
    return `
      <div class="p-4 bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="space-y-1">
          <div class="flex flex-wrap items-center gap-2">
            <span class="text-xs font-mono font-bold px-2.5 py-0.5 bg-slate-900 text-amber-400 rounded">${escapeHtml(formatDateAuckland(d.service_date, d.service_date || "-"))}</span>
            <span class="text-[11px] font-semibold text-slate-500">${escapeHtml(serviceTime)}</span>
            <span class="text-xs font-bold text-slate-900">${escapeHtml(d.role_name)}</span>
            <span class="text-[10px] px-2 py-0.5 rounded-full font-bold ${badgeCls}">${escapeHtml(status)}</span>
          </div>
          ${insight ? `<p class="text-xs text-slate-600"><strong>${escapeHtml(insight.title)}</strong>${insight.speaker ? ` • ${escapeHtml(insight.speaker)}` : ""}</p>` : ""}
        </div>
        <div class="flex items-center gap-2 shrink-0">
          <button type="button" data-duty-id="${escapeHtml(d.id)}" data-duty-status="Confirmed" class="px-3 py-1.5 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white">Confirm</button>
          <button type="button" data-duty-id="${escapeHtml(d.id)}" data-duty-status="Declined" class="px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-red-100 text-slate-700 hover:text-red-700">Decline</button>
        </div>
      </div>
    `;
  }).join("");

  container.querySelectorAll("button[data-duty-id]").forEach(btn => {
    btn.addEventListener("click", async () => {
      try {
        await respondToAssignment(btn.dataset.dutyId, btn.dataset.dutyStatus);
        if (typeof onReload === "function") await onReload();
      } catch (err) {
        console.error("[portal-member-view] Failed to update duty status:", err);
        alert(`Error: Failed to update duty status (${err?.message || err})`);
      }
    });
  });
}

export function renderMyBlockouts(myBlockouts, onReload) {
  const container = document.getElementById("my-blockouts-list");
  if (!container) return;
  if (!myBlockouts?.length) {
    container.innerHTML = `<p class="text-xs text-slate-500">No upcoming unavailable dates set.</p>`;
    return;
  }

  container.innerHTML = myBlockouts.map(b => `
    <div class="p-2.5 bg-slate-50 rounded-lg border border-slate-200 flex items-center justify-between gap-2 text-xs">
      <div><span class="font-mono font-bold text-red-700">${escapeHtml(formatDateRangeLabel(b.start_date, b.end_date))}</span>${b.reason ? `<span class="text-slate-600 ml-1.5">— ${escapeHtml(b.reason)}</span>` : ""}</div>
      <button type="button" data-del-blockout="${escapeHtml(b.id)}" class="text-red-600 hover:underline font-medium shrink-0">Remove</button>
    </div>
  `).join("");

  container.querySelectorAll("button[data-del-blockout]").forEach(btn => {
    btn.addEventListener("click", async () => {
      try {
        await deleteUnavailability(btn.dataset.delBlockout);
        if (typeof onReload === "function") await onReload();
      } catch (err) {
        console.error("[portal-member-view] Failed to remove unavailable date:", err);
        alert(`Error: Failed to remove unavailable date (${err?.message || err})`);
      }
    });
  });
}

export function renderMyDjClassesSection({ discipleDoc, djOfferings, allDjEnrollments, onEnrollDone }) {
  const bodyEl = document.getElementById("member-selfservice-body");
  if (!bodyEl) return;
  let container = document.getElementById("my-portal-dj-classes-card");
  if (!container) {
    container = document.createElement("div");
    container.id = "my-portal-dj-classes-card";
    bodyEl.appendChild(container);
  }
  if (!discipleDoc || discipleDoc._isAdminFallback) {
    container.innerHTML = "";
    return;
  }

  const todayISO = getAucklandTodayISO();
  const highest = getHighestCompletedDjLevel(discipleDoc, allDjEnrollments);
  const highestIdx = highest ? DJ_LEVEL_ORDER.indexOf(highest) : -1;
  const myEnrollments = (allDjEnrollments || []).filter(e => e.disciple_id === discipleDoc.id);
  const visible = (djOfferings || []).filter(o => !isDjOfferingHidden(o) && !isDjOfferingDisabled(o));

  container.innerHTML = `
    <div class="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
      <h3 class="font-bold text-sm text-slate-900">My Discipleship Journey (DJ) Progress &amp; Classes</h3>
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
        ${DJ_LEVEL_ORDER.map((lvl, idx) => {
          const isDone = isDjLevelCompleted(discipleDoc, lvl, allDjEnrollments) || highestIdx >= idx;
          const statusText = isDone ? "Completed" : (String(discipleDoc?.dj_progress?.[lvl] || "").trim() || "Not Started");
          return `<div class="p-2.5 rounded-xl border text-center ${isDone ? "bg-emerald-100 text-emerald-900 border-emerald-200" : "bg-slate-100 text-slate-600 border-slate-200"}"><p class="text-[10px] font-extrabold uppercase">DJ ${idx + 1}: ${escapeHtml(lvl.toUpperCase())}</p><p class="text-xs font-bold mt-0.5">${escapeHtml(statusText)}</p></div>`;
        }).join("")}
      </div>
      <div class="space-y-2 pt-1">
        ${visible.length ? visible.map(o => {
          const isOpen = isRegistrationOpen(o, todayISO);
          const myEnr = myEnrollments.find(e => e.offering_id === o.id);
          const rightEl = myEnr
            ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-900">${escapeHtml(myEnr.status || "Enrolled")}</span>`
            : isOpen
            ? `<button type="button" data-my-enroll-dj="${escapeHtml(o.id)}" class="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg text-[10px]">Enroll</button>`
            : `<span class="text-[10px] text-slate-400 font-semibold">${String(o.status || "").toLowerCase() === "completed" ? "Completed" : "Closed"}</span>`;
          return `<div class="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-2 text-xs"><div><span class="font-bold text-slate-900">${escapeHtml(o.class_title || o.class_name || "DJ Class")}</span> <span class="text-[11px] text-slate-600">• ${escapeHtml(o.facilitator_name || "TBA")}</span></div><div>${rightEl}</div></div>`;
        }).join("") : `<p class="text-xs text-slate-500">No visible DJ classes published yet.</p>`}
      </div>
    </div>
  `;

  container.querySelectorAll("button[data-my-enroll-dj]").forEach(btn => {
    btn.addEventListener("click", async () => {
      const offering = visible.find(o => o.id === btn.dataset.myEnrollDj);
      if (!offering) return;
      const levelKey = normalizeDjKey(offering.class_key || offering.class_name);
      const check = validateDjEnrollmentEligibility(discipleDoc, levelKey, allDjEnrollments);
      if (!check.allowed) {
        alert(check.message);
        return;
      }
      try {
        await registerDiscipleToDjClass({ offering, disciple: discipleDoc, allEnrollments: allDjEnrollments });
        if (typeof onEnrollDone === "function") await onEnrollDone();
      } catch (err) {
        console.error("[portal-member-view] Failed to enroll in DJ class:", err);
        alert(`Error: Failed to enroll in DJ class (${err?.message || err})`);
      }
    });
  });
}

function hideDuplicateTopProfileButton(panel, bar) {
  panel.querySelectorAll("button, a").forEach(el => {
    if (bar.contains(el) || el.hasAttribute("data-my-subtab")) return;
    const label = String(el.textContent || "").trim().toLowerCase().replace(/\s+/g, " ");
    if (label === "my profile & duties") {
      const cardWrapper = el.closest("div.rounded-xl, div.rounded-2xl, div.bg-white");
      el.remove();
      if (cardWrapper && !cardWrapper.contains(bar) && cardWrapper.textContent.trim() === "") {
        cardWrapper.remove();
      }
    }
  });

  let prev = bar.previousElementSibling;
  while (prev) {
    const target = prev;
    prev = prev.previousElementSibling;
    if (target.id !== "member-unregistered-notice" && target.textContent.trim() === "" && target.querySelectorAll("input, select, textarea, button, a").length === 0) {
      target.remove();
    }
  }
}

export function renderMyPortalSubtabs({ churchProfile, isManager, activeSubtab = "profile" }) {
  const panel = document.getElementById("panel-myportal");
  if (!panel) return;
  const selfBody = document.getElementById("member-selfservice-body");
  if (!selfBody) return;

  let bar = document.getElementById("my-portal-subtabs-bar");
  if (!bar) {
    bar = document.createElement("div");
    bar.id = "my-portal-subtabs-bar";
    bar.className = "flex flex-wrap items-center gap-2 bg-white p-2.5 rounded-xl border border-slate-200 shadow-sm mb-4";
    selfBody.parentNode.insertBefore(bar, selfBody);
  }

  hideDuplicateTopProfileButton(panel, bar);

  let subPanel = document.getElementById("my-subpanel-church-info");
  if (!subPanel) {
    subPanel = document.createElement("div");
    subPanel.id = "my-subpanel-church-info";
    subPanel.className = "hidden bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4";
    selfBody.parentNode.insertBefore(subPanel, selfBody.nextSibling);
  }

  const showChurchTab = isManager && activeSubtab === "church-info";
  const profileCls = !showChurchTab ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200";
  const churchCls = showChurchTab ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200";

  bar.innerHTML = `
    <button type="button" data-my-subtab="profile" class="px-3.5 py-2 rounded-lg text-xs font-bold transition ${profileCls}">My Profile &amp; Duties</button>
    ${isManager ? `<button type="button" data-my-subtab="church-info" class="px-3.5 py-2 rounded-lg text-xs font-bold transition ${churchCls}">Church Info</button>` : ""}
  `;

  selfBody.classList.toggle("hidden", showChurchTab);
  subPanel.classList.toggle("hidden", !showChurchTab);

  if (!isManager) {
    subPanel.innerHTML = "";
    return;
  }

  const cp = churchProfile || {};
  subPanel.innerHTML = `
    <div class="space-y-1">
      <h3 class="font-bold text-sm text-slate-900">Church Info Settings</h3>
      <p class="text-xs text-slate-500">Update church details shown on the Church Portal header and schedule.</p>
    </div>
    <form id="form-my-church-info" class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
      <div><label class="font-semibold text-slate-700">Church Name</label><input type="text" id="my-cp-name" value="${escapeHtml(cp.name || "")}" required class="w-full px-3 py-2 rounded-xl border border-slate-300 mt-1" /></div>
      <div><label class="font-semibold text-slate-700">Service Day</label><input type="text" id="my-cp-day" value="${escapeHtml(cp.service_day || "")}" required class="w-full px-3 py-2 rounded-xl border border-slate-300 mt-1" /></div>
      <div><label class="font-semibold text-slate-700">Service Time</label><input type="text" id="my-cp-time" value="${escapeHtml(cp.service_time || "")}" required class="w-full px-3 py-2 rounded-xl border border-slate-300 mt-1" /></div>
      <div><label class="font-semibold text-slate-700">Website URL</label><input type="url" id="my-cp-website" value="${escapeHtml(cp.website_url || "")}" required class="w-full px-3 py-2 rounded-xl border border-slate-300 mt-1" /></div>
      <div class="sm:col-span-2"><label class="font-semibold text-slate-700">Address</label><input type="text" id="my-cp-address" value="${escapeHtml(cp.address || "")}" required class="w-full px-3 py-2 rounded-xl border border-slate-300 mt-1" /></div>
      <div class="sm:col-span-2 flex items-center gap-3 pt-1">
        <button type="submit" class="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl">Save Church Info</button>
        <span id="my-cp-status" class="text-xs text-slate-500"></span>
      </div>
    </form>
  `;
}

export function bindMemberSelfServiceForms({ getProfile, onReload, onSelectSubtab, onSaveChurchInfo }) {
  const panel = document.getElementById("panel-myportal");
  if (panel && panel.dataset.subtabBound !== "1") {
    panel.dataset.subtabBound = "1";
    panel.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-my-subtab]");
      if (btn && typeof onSelectSubtab === "function") onSelectSubtab(btn.dataset.mySubtab);
    });
    panel.addEventListener("submit", async (e) => {
      if (e.target.id !== "form-my-church-info" || typeof onSaveChurchInfo !== "function") return;
      e.preventDefault();
      await onSaveChurchInfo({
        name: document.getElementById("my-cp-name")?.value.trim() || "",
        service_day: document.getElementById("my-cp-day")?.value.trim() || "",
        service_time: document.getElementById("my-cp-time")?.value.trim() || "",
        address: document.getElementById("my-cp-address")?.value.trim() || "",
        website_url: document.getElementById("my-cp-website")?.value.trim() || ""
      });
    });
  }

  const blockoutForm = document.getElementById("form-my-blockout");
  if (blockoutForm && blockoutForm.dataset.bound !== "1") {
    blockoutForm.dataset.bound = "1";
    blockoutForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const discipleDoc = getProfile()?.discipleDoc;
      if (!discipleDoc || discipleDoc._isAdminFallback) return;
      const fromDate = document.getElementById("my-blockout-from")?.value || "";
      const toDate = document.getElementById("my-blockout-to")?.value || fromDate;
      const reason = document.getElementById("my-blockout-reason")?.value.trim() || "";
      if (!fromDate) return;
      if (toDate < fromDate) {
        alert("'To Date' cannot be earlier than 'From Date'.");
        return;
      }
      try {
        await addUnavailability({ disciple_id: discipleDoc.id, disciple_name: discipleDoc.full_name, start_date: fromDate, end_date: toDate, reason });
        blockoutForm.reset();
        if (typeof onReload === "function") await onReload();
      } catch (err) {
        console.error("[portal-member-view] Failed to save blockout:", err);
        alert(`Error: Failed to save unavailable date (${err?.message || err})`);
      }
    });
  }

  const profileForm = document.getElementById("form-my-profile");
  if (profileForm && profileForm.dataset.bound !== "1") {
    profileForm.dataset.bound = "1";
    profileForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const discipleDoc = getProfile()?.discipleDoc;
      if (!discipleDoc || discipleDoc._isAdminFallback) return;
      const phone = document.getElementById("my-phone-input")?.value.trim() || "";
      const address = document.getElementById("my-address-input")?.value.trim() || "";
      const interests = Array.from(document.querySelectorAll('input[name="my-interest-role"]:checked')).map(cb => cb.value.trim()).filter(Boolean);
      try {
        await updateMyContactProfile(discipleDoc.id, { phone, address, ministry_interests: interests });
        discipleDoc.phone = phone;
        discipleDoc.address = address;
        discipleDoc.ministry_interests = interests;
        if (typeof onReload === "function") await onReload();
      } catch (err) {
        console.error("[portal-member-view] Failed to update profile:", err);
        alert(`Error: Failed to update profile (${err?.message || err})`);
      }
    });
  }
}
