/*
Nama Script: js/tools/sync-merged-disciples.js
Tujuan Script: Menggabungkan data CSV & RAW_DISCIPLES_LIST lalu meng-upsert ke koleksi Firestore `disciples` (melengkapi field kosong jika sudah ada, menambah jika belum ada).
*/
import { collection, getDocs, doc, setDoc, updateDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase-config.js";

const normKey = (name = "") =>
  String(name).toLowerCase().replace(/\([^)]*\)/g, "").replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();

const mergeUnique = (a = [], b = []) => Array.from(new Set([...(a || []), ...(b || [])].filter(Boolean)));

function buildPatch(existing, incoming) {
  const patch = {};
  const scalarFields = [
    "member_id", "nick_name", "gender", "place_of_birth", "date_of_birth",
    "nz_status", "institution", "email", "phone", "address",
    "marital_status", "spouse_name", "children_names", "status"
  ];
  for (const f of scalarFields) {
    if (!existing[f] && incoming[f]) patch[f] = incoming[f];
  }
  const mergedGroups = mergeUnique(existing.icare_groups, incoming.icare_groups);
  if (mergedGroups.length > (existing.icare_groups || []).length) patch.icare_groups = mergedGroups;
  if (!existing.in_icare && (incoming.in_icare || mergedGroups.length > 0)) patch.in_icare = true;

  const mergedInterests = mergeUnique(existing.ministry_interests, incoming.ministry_interests);
  if (mergedInterests.length > (existing.ministry_interests || []).length) patch.ministry_interests = mergedInterests;

  if (!existing.dj_progress && incoming.dj_progress) patch.dj_progress = incoming.dj_progress;
  if (Object.keys(patch).length > 0) patch.updated_at = serverTimestamp();
  return patch;
}

export async function syncDisciplesToFirebase(records) {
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
      const newRef = doc(colRef);
      await setDoc(newRef, { ...item, created_at: serverTimestamp(), updated_at: serverTimestamp() });
      added++;
    }
  }
  return { total: records.length, updated, added, unchanged };
}
