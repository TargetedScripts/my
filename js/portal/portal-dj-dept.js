/*
Nama Script: js/portal/portal-dj-stage.js
File Terkoneksi / Dipakai: js/portal/portal-helpers.js, js/portal/portal-dj-dept.js
Tujuan Script: Memetakan tahap DJ tunggal berurutan dan mengevaluasi progres kelas DJ secara kumulatif.
*/

export const DJ_STAGE_OPTIONS = [
  "Not Started", "Come - In Progress", "Come - Completed",
  "Grow - In Progress", "Grow - Completed", "Serve - In Progress",
  "Serve - Completed", "Lead - In Progress", "Lead - Completed"
];

// Turunkan tahap DJ tunggal dari field baru maupun struktur lama dj_progress.
export function getDiscipleDjStage(disciple = {}) {
  if (disciple?.dj_stage && DJ_STAGE_OPTIONS.includes(disciple.dj_stage)) return disciple.dj_stage;
  const p = disciple?.dj_progress || {};
  if (p.lead === "Completed") return "Lead - Completed";
  if (p.lead === "In Progress") return "Lead - In Progress";
  if (p.serve === "Completed") return "Serve - Completed";
  if (p.serve === "In Progress") return "Serve - In Progress";
  if (p.grow === "Completed") return "Grow - Completed";
  if (p.grow === "In Progress") return "Grow - In Progress";
  if (p.come === "Completed") return "Come - Completed";
  if (p.come === "In Progress") return "Come - In Progress";
  return "Not Started";
}

// Evaluasi kumulatif: tahap lanjutan otomatis memenuhi status kelas sebelumnya.
export function getCumulativeDjProgress(disciple = {}) {
  const idx = Math.max(0, DJ_STAGE_OPTIONS.indexOf(getDiscipleDjStage(disciple)));
  const lvl = (inProgIdx, compIdx) =>
    idx >= compIdx ? "Completed" : idx >= inProgIdx ? "In Progress" : "Not Started";
  return { come: lvl(1, 2), grow: lvl(3, 4), serve: lvl(5, 6), lead: lvl(7, 8) };
}
