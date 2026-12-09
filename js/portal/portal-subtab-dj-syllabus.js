/**
 * Nama Script: js/portal/portal-subtab-dj-syllabus.js
 * File Terkoneksi / Dipakai: js/portal/portal-member-ui.js, js/db-dj-class.js, js/portal/portal-helpers.js
 * Tujuan Script: Merender panel sub-tab DJ Syllabus (Come, Grow, Serve, Lead) dengan kata pengantar, tautan materi siswa, dan daftar bab read-only.
 */
import { DJ_LEVEL_ORDER, normalizeDjKey, getDefaultDjChapters, getDjClassesSyllabus, isDjLevelCompleted } from "../db-dj-class.js";
import { esc } from "./portal-helpers.js";

const STUDENT_MATERIAL_URLS = {
  come: "https://drive.google.com/file/d/1iJkmXzfm0wGEfVZWZGxNS3_8bxto99nh/view?usp=drive_link",
  grow: "https://drive.google.com/file/d/1sPjkJQ3t5ph3fA_WLOOsnarcmA1yKTys/view?usp=drive_link",
  serve: "https://drive.google.com/file/d/1N0UzR3EfnBiddoguMdPgqp1WphR58xun/view?usp=drive_link",
  lead: "https://drive.google.com/file/d/19RwlhuR_K-o3wGf7V4ARlrflSLFvcAPc/view?usp=drive_link"
};

const CLASS_INTRODUCTIONS = {
  come: {
    heading: "Class Introduction — COME",
    paragraphs: [
      "Keselamatan adalah anugerah Allah yang disediakan bagi semua manusia di dunia. Ia sudah mengirimkan Yesus Kristus, Anak-Nya yang tunggal untuk mati di kayu salib dan menebus manusia satu kali untuk selamanya.",
      "Sayangnya banyak manusia yang tidak memahami anugerah yang sangat indah ini, sehingga mereka kehilangan kesempatan untuk menikmati hidup kekal yang disiapkan Tuhan bagi mereka. Melalui kelas COME, setiap detail mengenai keselamatan akan dibahas sehingga Anda bisa memahami rencana keselamatan Allah bagi Anda semua. Selain membahas keselamatan Anda juga akan belajar mengenai Baptisan Air, Roh Kudus, Setiap Hari Bersama Kristus, Ikatan Perjanjian dalam Gereja Lokal, Karya Salib, dan Pelayanan Pelepasan.",
      "Doa saya setelah Anda mengikuti kelas ini Anda dapat memahami betapa besarnya kasih karunia Allah dalam kehidupan Anda dan Anda bisa menikmati anugerah keselamatan yang diberikannya kepada Anda."
    ],
    signOff: "Dalam kasih-Nya, Pdt. Dr. Jimmy Oentoro — Pendiri IFGF"
  },
  grow: {
    heading: "Class Introduction — GROW",
    paragraphs: [
      "Gereja IFGF dibangun melalui pernyataan misi “People Is Our Mission” di mana setiap jiwa dibawa untuk memiliki hubungan dengan Tuhan (Connect with God) dan kemudian dapat memuridkan yang lain (Make Disciples).",
      "Kelas HOME akan mengajarkan kepada Anda betapa indahnya memiliki rumah rohani di mana kita mendapat tempat perlindungan dan pertumbuhan.",
      "Dengan mengikuti kelas ini, Anda akan menjadi pribadi yang bukan hanya mencintai Rumah Tuhan, tapi juga setia dan terus bertumbuh. Selamat bertumbuh."
    ],
    signOff: "Dalam kasih-Nya, Pdt. Dr. Jimmy Oentoro — Pendiri IFGF"
  },
  serve: {
    heading: "Class Introduction — SERVE",
    paragraphs: [
      "Tidak ada hal yang lebih indah kecuali melayani Tuhan dan melayani pekerjaan-Nya di dunia ini. Namun dunia pelayanan memiliki banyak aspek yang perlu Anda pahami karena ketika Anda masuk ke dalamnya tanpa pemahaman yang benar dan berbagai kendala muncul dalam pelayanan yang Anda lakukan, maka kemungkinan besar Anda tidak akan bertahan.",
      "Kelas iServe akan mengajarkan kepada Anda betapa indahnya melayani Tuhan, serta bagaimana Anda bisa mengenali potensi-potensi yang Anda miliki, melayani dengan relevan sehingga dapat membawa dampak dalam berbagai bidang kehidupan.",
      "Dengan mengikuti kelas ini, Anda akan menjadi pelayan-pelayan yang bukan hanya mencintai Rumah Tuhan, tapi juga setia dan bertahan dalam menghadapi semua tantangan. Selamat bertumbuh dan selamat melayani."
    ],
    signOff: "Dalam kasih-Nya, Pdt. DR. Jimmy Oentoro — Pendiri IFGF"
  },
  lead: {
    heading: "Class Introduction — LEAD",
    paragraphs: [
      "Suatu sukacita yang melimpah ketika Anda dapat melihat dan memimpin orang lain datang kepada Kristus dan kemudian bertumbuh bersama dalam perjalanan menjadi murid Kristus. Surga bersukacita dan kabar baik dapat terus diberitakan.",
      "Kelas iLead ini akan mengajarkan Anda untuk dapat memimpin orang lain datang kepada Kristus dan kemudian memuridkannya di dalam iCare. Dengan mengikuti kelas iLead ini Anda akan diajarkan langkah-langkah praktis untuk mengenalkan Kristus secara one to one, dan juga untuk dapat memulai sebuah iCare group yang menjadi tempat pertumbuhan bagi para anggotanya.",
      "Selamat belajar, bertumbuh dan memimpin."
    ],
    signOff: "Dalam kasih-Nya, Pdt. DR. Jimmy Oentoro — Pendiri IFGF"
  }
};

let activeSyllabusLevel = "come";
let userPickedLevel = false;
let syllabusCache = null;
let loadingSyllabus = false;

function getSyllabusMap() {
  if (syllabusCache) return syllabusCache;
  return {
    come: getDefaultDjChapters("come"),
    grow: getDefaultDjChapters("grow"),
    serve: getDefaultDjChapters("serve"),
    lead: getDefaultDjChapters("lead")
  };
}

function resolveDefaultLevel(discipleDoc = {}, allEnrollments = []) {
  for (const lvl of DJ_LEVEL_ORDER) {
    const prog = String(discipleDoc?.dj_progress?.[lvl] || "").trim().toLowerCase();
    if (prog === "in progress") return lvl;
  }
  const activeEnr = Array.isArray(allEnrollments)
    ? allEnrollments.find(e => e.disciple_id === discipleDoc?.id && String(e.status || "").toLowerCase() !== "completed")
    : null;
  if (activeEnr) return normalizeDjKey(activeEnr.class_key || activeEnr.class_name);
  for (const lvl of DJ_LEVEL_ORDER) {
    if (!isDjLevelCompleted(discipleDoc, lvl, allEnrollments)) return lvl;
  }
  return "come";
}

function renderClassIntroductionHtml(levelKey) {
  const intro = CLASS_INTRODUCTIONS[levelKey];
  if (!intro) return "";
  const bodyHtml = intro.paragraphs.map(p => `<p class="text-xs leading-relaxed text-slate-700">${esc(p)}</p>`).join("");
  return `<div class="p-4 rounded-xl bg-amber-50/70 border border-amber-200/80 space-y-2"><p class="text-[11px] font-extrabold uppercase tracking-wider text-amber-900">${esc(intro.heading)}</p>${bodyHtml}<p class="text-xs font-semibold text-slate-800 pt-1">${esc(intro.signOff)}</p></div>`;
}

function renderStudentMaterialBarHtml(levelKey) {
  const url = STUDENT_MATERIAL_URLS[levelKey];
  if (!url) return "";
  const label = levelKey.toUpperCase();
  return `<div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"><div class="space-y-0.5"><p class="text-xs font-bold text-slate-900">Student Material — ${esc(label)}</p><p class="text-[11px] text-slate-500">Download the study material for the ${esc(label)} class before or while attending.</p></div><a href="${esc(url)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center justify-center px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold transition shrink-0">Download Student Material</a></div>`;
}

export function getOrCreateDjSyllabusPanel(bodyEl) {
  let panel = document.getElementById("my-portal-dj-syllabus-panel");
  if (!panel && bodyEl) {
    panel = document.createElement("section");
    panel.id = "my-portal-dj-syllabus-panel";
    bodyEl.appendChild(panel);
  }
  return panel;
}

export function renderDjSyllabusSubtab(panelEl, state) {
  if (!panelEl) return;
  const discipleDoc = state?.profile?.discipleDoc || {};
  const allEnrollments = state?.allDjEnrollments || [];
  if (!userPickedLevel) activeSyllabusLevel = resolveDefaultLevel(discipleDoc, allEnrollments);
  if (!syllabusCache && !loadingSyllabus) {
    loadingSyllabus = true;
    getDjClassesSyllabus()
      .then(data => {
        syllabusCache = data;
        loadingSyllabus = false;
        if (!panelEl.classList.contains("hidden")) renderDjSyllabusSubtab(panelEl, state);
      })
      .catch(err => {
        loadingSyllabus = false;
        console.error("[portal-subtab-dj-syllabus] Failed to fetch dj_classes:", err);
      });
  }
  const map = getSyllabusMap();
  const chapters = map[activeSyllabusLevel] || [];
  const introHtml = renderClassIntroductionHtml(activeSyllabusLevel);
  const materialHtml = renderStudentMaterialBarHtml(activeSyllabusLevel);
  const tabsHtml = DJ_LEVEL_ORDER.map(lvl => {
    const count = (map[lvl] || []).length;
    const isDone = isDjLevelCompleted(discipleDoc, lvl, allEnrollments);
    const isActive = lvl === activeSyllabusLevel;
    return `<button type="button" data-dj-subtab-level="${esc(lvl)}" class="px-3 py-1.5 rounded-lg text-xs font-bold transition ${isActive ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}">${esc(lvl.toUpperCase())} (${count})${isDone ? " ✓" : ""}</button>`;
  }).join("");
  const chaptersHtml = chapters.length
    ? chapters.map(ch => {
        const metaParts = [ch.page ? `Page ${ch.page}` : "", ch.notes ? ch.notes : ""].filter(Boolean).join(" • ");
        return `<li class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-3"><div class="space-y-1"><p class="text-xs font-bold text-slate-900">${esc(ch.title)}</p>${ch.summary ? `<p class="text-[11px] text-slate-600">${esc(ch.summary)}</p>` : ""}${metaParts ? `<p class="text-[10px] text-slate-500">${esc(metaParts)}</p>` : ""}</div><span class="px-2 py-0.5 rounded bg-white border border-slate-200 font-mono text-[10px] font-semibold text-slate-600 shrink-0">Ch. ${esc(String(ch.chapter_no))}</span></li>`;
      }).join("")
    : `<li class="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-500">No chapters available for this DJ class yet.</li>`;
  panelEl.innerHTML = `<div class="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4"><div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3"><div><h2 class="text-sm font-bold text-slate-900">📖 Discipleship Journey (DJ) Class Syllabus</h2><p class="text-[11px] text-slate-500">Read-only class introduction, student material, and chapters for Come, Grow, Serve, and Lead</p></div><div class="flex items-center gap-1.5 flex-wrap">${tabsHtml}</div></div>${introHtml}${materialHtml}<ul class="space-y-2">${chaptersHtml}</ul></div>`;
  if (panelEl.dataset.djSyllabusBound !== "1") {
    panelEl.dataset.djSyllabusBound = "1";
    panelEl.addEventListener("click", event => {
      const btn = event.target.closest("[data-dj-subtab-level]");
      if (!btn) return;
      userPickedLevel = true;
      activeSyllabusLevel = normalizeDjKey(btn.getAttribute("data-dj-subtab-level"));
      try { renderDjSyllabusSubtab(panelEl, state); } catch (err) { console.error("[portal-subtab-dj-syllabus] Failed to switch DJ level:", err); }
    });
  }
}
