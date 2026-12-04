/*
Nama Script: js/tools/sync-merged-disciples.js
File Terkoneksi / Dipakai: js/firebase-config.js, js/disciples-seed-data.js
Tujuan Script: Melengkapi field kosong pada dokumen Firestore `disciples` yang sudah ada dan menambahkan jemaat baru dari RAW_DISCIPLES_LIST.
*/

import { collection, getDocs, doc, setDoc, updateDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { db } from "../firebase-config.js";
import { RAW_DISCIPLES_LIST } from "../disciples-seed-data.js";

const normKey = (name = "") =>
  String(name).toLowerCase().replace(/\([^)]*\)/g, "").replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();

const mergeUnique = (a = [], b = []) => Array.from(new Set([...(a || []), ...(b || [])].filter(Boolean)));

function buildPatch(existing, incoming) {
  const patch = {};
  const fields = [
    "member_id", "nick_name", "gender", "place_of_birth", "date_of_birth",
    "nz_status", "institution", "email", "phone", "address",
    "marital_status", "spouse_name", "children_names", "status"
  ];
  for (const f of fields) {
    if (!existing[f] && incoming[f]) patch[f] = incoming[f];
  }
  const groups = mergeUnique(existing.icare_groups, incoming.icare_groups);
  if (groups.length > (existing.icare_groups || []).length) patch.icare_groups = groups;
  if (!existing.in_icare && (incoming.in_icare || groups.length > 0)) patch.in_icare = true;

  const interests = mergeUnique(existing.ministry_interests, incoming.ministry_interests);
  if (interests.length > (existing.ministry_interests || []).length) patch.ministry_interests = interests;

  if (!existing.dj_progress && incoming.dj_progress) patch.dj_progress = incoming.dj_progress;
  if (Object.keys(patch).length > 0) patch.updated_at = serverTimestamp();
  return patch;
}

export async function syncMergedDisciplesToFirebase(records = RAW_DISCIPLES_LIST) {
  const colRef = collection(db, "disciples");
  const snap = await getDocs(colRef);
  const byEmail = new Map();
  const byName = new Map();

  snap.forEach(d => {
    const data = d.data();
    const em = String(data.email || "").trim().toLowerCase();
    const nk = normKey(data.full_name || "");
    if (em) byEmail.set(em, { id: d.id, ...data });
    if (nk) byName.set(nk, { id: d.id, ...data });
  });

  let updated = 0, added = 0, unchanged = 0;
  for (const item of records) {
    const em = String(item.email || "").trim().toLowerCase();
    const nk = normKey(item.full_name || "");
    const match = (em && byEmail.get(em)) || (nk && byName.get(nk));

    if (match) {
      const patch = buildPatch(match, item);
      if (Object.keys(patch).length > 0) {
        await updateDoc(doc(db, "disciples", match.id), patch);
        updated++;
      } else {
        unchanged++;
      }
    } else {
      await setDoc(doc(colRef), { ...item, created_at: serverTimestamp(), updated_at: serverTimestamp() });
      added++;
    }
  }
  return { total: records.length, updated, added, unchanged };
}
