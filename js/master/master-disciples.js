/*
Nama Script: js/master/master-disciples.js
File Terkoneksi / Dipakai: js/ui-master.js, js/master/master-roles.js, js/db-master.js
Tujuan Script: Mengelola rendering daftar Disciples, modal detail/edit anggota, checklist ministry interests, dan impor CSV.
*/

import { saveDisciple, importDisciplesFromCSV } from "../db-master.js";
import { isUniversalRole, normalizeInterestList } from "./master-roles.js";

function setFieldVal(id, value = "") {
  const el = document.getElementById(id);
  if (el) el.value = value ?? "";
}

function getFieldVal(id) {
  return (document.getElementById(id)?.value || "").trim();
}

export function renderDisciplesList(state) {
  const container = document.getElementById("list-disciples");
  const badge = document.getElementById("disciple-count-badge");
  if (!container) return;

  const q = (document.getElementById("search-disciple")?.value || "").trim().toLowerCase();
  const filtered = state.disciples.filter(d => {
    if (!q) return true;
    return [d.full_name, d.nick_name, d.email, d.phone, d.address, d.spouse_name, d.children_names, d.member_id]
      .some(v => String(v || "").toLowerCase().includes(q));
  });

  if (badge) badge.textContent = `${filtered.length} disciples`;
  container.innerHTML = filtered.map(d => {
    const interests = normalizeInterestList(d.ministry_interests);
    const familyInfo = [d.spouse_name ? `Spouse: ${d.spouse_name}` : "", d.children_names ? `Children: ${d.children_names}` : "", d.address ? `Addr: ${d.address}` : ""]
      .filter(Boolean).join(" • ");

    return `
      <div class="bg-white p-3.5 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div class="space-y-1">
          <p class="font-bold text-sm text-slate-900">${d.full_name || "Unnamed"} ${d.nick_name ? `<span class="text-xs font-normal text-slate-500">(${d.nick_name})</span>` : ""}</p>
          <p class="text-xs text-slate-500">${d.email || "No email"} • ${d.phone || "No phone"} • <span class="font-semibold">${d.status || "Active"}</span></p>
          ${familyInfo ? `<p class="text-[11px] text-slate-600">${familyInfo}</p>` : ""}
          ${interests.length ? `<div class="flex flex-wrap gap-1 pt-0.5">${interests.map(r => `<span class="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-slate-700 font-medium">${r}</span>`).join("")}</div>` : ""}
        </div>
        <button type="button" onclick="window.editDiscipleModal('${d.id}')" class="text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 self-start sm:self-center shrink-0">Edit</button>
      </div>
    `;
  }).join("");
}

export function renderDiscipleInterestsChecklist(state, getDeptLabel, selectedInterests = []) {
  const box = document.getElementById("disciple-ministry-interests-box");
  if (!box) return;
  const activeRoles = state.roles.filter(r => r.is_active !== false);
  if (!activeRoles.length) {
    box.innerHTML = `<p class="text-[11px] text-slate-500 col-span-full">No active roles in roles_reference.</p>`;
    return;
  }

  const selectedSet = new Set(normalizeInterestList(selectedInterests).map(s => s.toLowerCase()));
  const byDept = new Map();
  activeRoles.forEach(r => {
    const deptName = getDeptLabel(r.department_id);
    if (!byDept.has(deptName)) byDept.set(deptName, []);
    byDept.get(deptName).push(r);
  });

  box.innerHTML = Array.from(byDept.entries()).map(([deptName, deptRoles]) => `
    <div class="space-y-1.5">
      <p class="text-[10px] font-bold uppercase tracking-wider text-slate-500">${deptName}</p>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5">${deptRoles.map(r => {
        const rName = (r.role_name || "").trim();
        const slots = Math.max(1, Number(r.slots_count) || 1);
        const hint = slots > 1 ? ` <span class="text-[9px] text-slate-400">(${slots} slots)</span>` : "";
        if (isUniversalRole(r)) {
          return `<label class="flex items-center justify-between gap-1.5 px-2 py-1 rounded bg-slate-100 border border-slate-200 text-[11px] text-slate-600 cursor-not-allowed"><span class="flex items-center gap-1.5 min-w-0"><input type="checkbox" name="disciple-interest-cb" value="${rName}" checked disabled /><span class="truncate">${rName}${hint}</span></span><span class="text-[9px] font-bold uppercase px-1 rounded bg-slate-200 text-slate-600">All</span></label>`;
        }
        const checked = selectedSet.has(rName.toLowerCase()) ? "checked" : "";
        return `<label class="flex items-center gap-1.5 px-2 py-1 rounded bg-white border border-slate-200 hover:border-slate-400 text-[11px] text-slate-800 cursor-pointer"><input type="checkbox" name="disciple-interest-cb" value="${rName}" ${checked} class="rounded border-slate-300 text-slate-900" /><span class="truncate">${rName}${hint}</span></label>`;
      }).join("")}</div>
    </div>
  `).join("");
}

export function ensureDiscipleDetailFieldsUI() {
  const form = document.getElementById("form-disciple");
  if (!form || document.getElementById("disciple-detail-fields-wrapper")) return;

  const wrapper = document.createElement("div");
  wrapper.id = "disciple-detail-fields-wrapper";
  wrapper.className = "space-y-3 pt-3 mt-3 border-t border-slate-200 text-xs w-full";
  wrapper.innerHTML = `
    <p class="font-bold text-[11px] uppercase tracking-wider text-slate-500">Personal & Contact Details</p>
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
      <div><label class="block font-semibold text-slate-600">Member ID</label><input type="text" id="disciple-member-id" placeholder="e.g., M-001" class="w-full px-2.5 py-1.5 border rounded-lg mt-1 bg-white" /></div>
      <div><label class="block font-semibold text-slate-600">Nick Name</label><input type="text" id="disciple-nickname" placeholder="Nickname" class="w-full px-2.5 py-1.5 border rounded-lg mt-1 bg-white" /></div>
      <div><label class="block font-semibold text-slate-600">Gender</label><select id="disciple-gender" class="w-full px-2.5 py-1.5 border rounded-lg mt-1 bg-white"><option value="">— Select —</option><option value="Male">Male</option><option value="Female">Female</option></select></div>
    </div>
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
      <div><label class="block font-semibold text-slate-600">Place of Birth</label><input type="text" id="disciple-pob" placeholder="Birth city" class="w-full px-2.5 py-1.5 border rounded-lg mt-1 bg-white" /></div>
      <div><label class="block font-semibold text-slate-600">Date of Birth</label><input type="text" id="disciple-dob" placeholder="DD/MM/YYYY or YYYY-MM-DD" class="w-full px-2.5 py-1.5 border rounded-lg mt-1 bg-white" /></div>
      <div><label class="block font-semibold text-slate-600">Status in New Zealand</label><input type="text" id="disciple-nz-status" placeholder="Citizen / Resident / Visa" class="w-full px-2.5 py-1.5 border rounded-lg mt-1 bg-white" /></div>
    </div>
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
      <div><label class="block font-semibold text-slate-600">Institution / Company</label><input type="text" id="disciple-institution" placeholder="School or workplace" class="w-full px-2.5 py-1.5 border rounded-lg mt-1 bg-white" /></div>
      <div><label class="block font-semibold text-slate-600">Home Address</label><input type="text" id="disciple-address" placeholder="Street address / city" class="w-full px-2.5 py-1.5 border rounded-lg mt-1 bg-white" /></div>
    </div>
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
      <div><label class="block font-semibold text-slate-600">Marital Status</label><input type="text" id="disciple-marital-status" placeholder="Single / Married" class="w-full px-2.5 py-1.5 border rounded-lg mt-1 bg-white" /></div>
      <div><label class="block font-semibold text-slate-600">Spouse Name</label><input type="text" id="disciple-spouse-name" placeholder="Spouse name" class="w-full px-2.5 py-1.5 border rounded-lg mt-1 bg-white" /></div>
      <div><label class="block font-semibold text-slate-600">Joined an iCare</label><input type="text" id="disciple-in-icare" placeholder="Yes / No / iCare group" class="w-full px-2.5 py-1.5 border rounded-lg mt-1 bg-white" /></div>
    </div>
    <div><label class="block font-semibold text-slate-600">Children Names</label><input type="text" id="disciple-children-names" placeholder="Comma-separated names" class="w-full px-2.5 py-1.5 border rounded-lg mt-1 bg-white" /></div>
    <p class="font-bold text-[11px] uppercase tracking-wider text-slate-500 pt-1">Ministry Interests</p>
    <div id="disciple-ministry-interests-box" class="space-y-2.5 p-3 bg-slate-50 border border-slate-200 rounded-xl max-h-52 overflow-y-auto"></div>
    <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
      <div><label class="block font-semibold text-slate-600">DJ 1: Come</label><input type="text" id="disciple-dj-come" class="w-full px-2 py-1 border rounded-lg mt-1 bg-white" /></div>
      <div><label class="block font-semibold text-slate-600">DJ 2: Grow</label><input type="text" id="disciple-dj-grow" class="w-full px-2 py-1 border rounded-lg mt-1 bg-white" /></div>
      <div><label class="block font-semibold text-slate-600">DJ 3: Serve</label><input type="text" id="disciple-dj-serve" class="w-full px-2 py-1 border rounded-lg mt-1 bg-white" /></div>
      <div><label class="block font-semibold text-slate-600">DJ 4: Lead</label><input type="text" id="disciple-dj-lead" class="w-full px-2 py-1 border rounded-lg mt-1 bg-white" /></div>
    </div>
    <div><label class="block font-semibold text-slate-600">Pastoral Notes</label><textarea id="disciple-pastoral-notes" rows="2" class="w-full px-2.5 py-1.5 border rounded-lg mt-1 bg-white"></textarea></div>
  `;
  form.appendChild(wrapper);
}

export function openDiscipleFormModal(state, getDeptLabel, discipleId = null) {
  ensureDiscipleDetailFieldsUI();
  const d = discipleId ? state.disciples.find(x => x.id === discipleId) : null;
  document.getElementById("modal-disciple-title").textContent = d ? "Edit Disciple" : "Add New Disciple";
  document.getElementById("form-disciple").reset();

  const map = {
    "disciple-id": d?.id || "", "disciple-name": d?.full_name || "", "disciple-email": d?.email || "",
    "disciple-phone": d?.phone || "", "disciple-status": d?.status || "Active",
    "disciple-sysrole": d?.system_role || "member", "disciple-djlight": d?.dj_traffic_light || "red",
    "disciple-baptism-date": d?.baptism_info?.baptism_date || "", "disciple-member-id": d?.member_id || "",
    "disciple-nickname": d?.nick_name || "", "disciple-gender": d?.gender || "",
    "disciple-pob": d?.place_of_birth || "", "disciple-dob": d?.date_of_birth || "",
    "disciple-nz-status": d?.nz_status || "", "disciple-institution": d?.institution || "",
    "disciple-address": d?.address || "", "disciple-marital-status": d?.marital_status || "",
    "disciple-spouse-name": d?.spouse_name || "", "disciple-children-names": d?.children_names || "",
    "disciple-in-icare": d?.in_icare || "", "disciple-pastoral-notes": d?.pastoral_notes || "",
    "disciple-dj-come": d?.dj_progress?.come || "Not Started", "disciple-dj-grow": d?.dj_progress?.grow || "Not Started",
    "disciple-dj-serve": d?.dj_progress?.serve || "Not Started", "disciple-dj-lead": d?.dj_progress?.lead || "Not Started"
  };
  Object.entries(map).forEach(([id, val]) => setFieldVal(id, val));

  const baptEl = document.getElementById("disciple-baptized");
  if (baptEl) baptEl.checked = Boolean(d?.baptism_info?.is_baptized);
  renderDiscipleInterestsChecklist(state, getDeptLabel, d?.ministry_interests || []);
  document.getElementById("modal-disciple").classList.remove("hidden");
}

export async function handleDiscipleFormSubmit(e, state, onReload) {
  e.preventDefault();
  ensureDiscipleDetailFieldsUI();
  const id = getFieldVal("disciple-id") || null;
  const existing = id ? state.disciples.find(x => x.id === id) : null;
  const interests = normalizeInterestList(Array.from(document.querySelectorAll('input[name="disciple-interest-cb"]:checked')).map(cb => cb.value.trim()).filter(Boolean));

  await saveDisciple(id, {
    member_id: getFieldVal("disciple-member-id"), full_name: getFieldVal("disciple-name"),
    nick_name: getFieldVal("disciple-nickname"), gender: getFieldVal("disciple-gender"),
    place_of_birth: getFieldVal("disciple-pob"), date_of_birth: getFieldVal("disciple-dob"),
    nz_status: getFieldVal("disciple-nz-status"), institution: getFieldVal("disciple-institution"),
    email: getFieldVal("disciple-email"), phone: getFieldVal("disciple-phone"),
    address: getFieldVal("disciple-address"), marital_status: getFieldVal("disciple-marital-status"),
    spouse_name: getFieldVal("disciple-spouse-name"), children_names: getFieldVal("disciple-children-names"),
    in_icare: getFieldVal("disciple-in-icare"), ministry_interests: interests,
    pastoral_notes: getFieldVal("disciple-pastoral-notes"), status: getFieldVal("disciple-status") || "Active",
    system_role: getFieldVal("disciple-sysrole") || "member", dj_traffic_light: getFieldVal("disciple-djlight") || "red",
    dj_progress: {
      come: getFieldVal("disciple-dj-come") || existing?.dj_progress?.come || "Not Started",
      grow: getFieldVal("disciple-dj-grow") || existing?.dj_progress?.grow || "Not Started",
      serve: getFieldVal("disciple-dj-serve") || existing?.dj_progress?.serve || "Not Started",
      lead: getFieldVal("disciple-dj-lead") || existing?.dj_progress?.lead || "Not Started"
    },
    baptism_info: { is_baptized: Boolean(document.getElementById("disciple-baptized")?.checked), baptism_date: getFieldVal("disciple-baptism-date") }
  });
  document.getElementById("modal-disciple").classList.add("hidden");
  await onReload();
}

export async function handleCsvImport(e, onReload) {
  const file = e.target.files?.[0];
  if (!file) return;
  const res = await importDisciplesFromCSV(await file.text());
  e.target.value = "";
  await onReload();
  alert(`CSV imported: ${res.createdCount} created, ${res.updatedCount} updated.`);
}
