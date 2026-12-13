/**
 * Nama Script: js/portal/portal-care-icare-service.js
 * File Terkoneksi / Dipakai: js/portal/portal-care-icare-ui.js, js/portal/portal-helpers.js, js/firebase-config.js
 * Tujuan Script: Mengelola CRUD koleksi icare_groups di Firestore serta menyinkronkan field icare_id dan icare_name ke koleksi disciples dengan aturan 1 jemaat maksimal 1 iCare.
 */

import { db } from "../firebase-config.js";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  serverTimestamp,
  updateDoc,
  writeBatch
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { hasPortalPermission } from "./portal-helpers.js";

const ICARE_COLLECTION = "icare_groups";

export function canEditICareConnect(profile) {
  return (
    hasPortalPermission(profile, "icare") ||
    hasPortalPermission(profile, "care") ||
    hasPortalPermission(profile, "disciples")
  );
}

export async function fetchAllICareGroups() {
  const snap = await getDocs(collection(db, ICARE_COLLECTION)).catch(() => null);
  if (!snap) return [];
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")));
}

export async function saveICareGroupAndSyncDisciples(payload, existingGroups = [], allDisciples = []) {
  const name = String(payload.name || "").trim();
  if (!name) throw new Error("iCare Name is required.");
  const leaderId = String(payload.leaderId || "").trim();
  const schedule = String(payload.schedule || "").trim();
  const location = String(payload.location || "").trim();

  const rawMembers = Array.isArray(payload.memberIds) ? payload.memberIds.map(String).filter(Boolean) : [];
  if (leaderId && !rawMembers.includes(leaderId)) rawMembers.unshift(leaderId);
  const memberIds = Array.from(new Set(rawMembers));
  const leaderDoc = allDisciples.find((d) => String(d.id) === leaderId);
  const leaderName = String(leaderDoc?.full_name || payload.leaderName || "").trim();

  let groupId = String(payload.id || "").trim();
  const groupData = {
    name,
    leader_id: leaderId,
    leader_name: leaderName,
    schedule,
    location,
    member_ids: memberIds,
    updated_at: serverTimestamp()
  };

  if (groupId) {
    await updateDoc(doc(db, ICARE_COLLECTION, groupId), groupData);
  } else {
    const created = await addDoc(collection(db, ICARE_COLLECTION), {
      ...groupData,
      created_at: serverTimestamp()
    });
    groupId = created.id;
  }

  const prevGroup = existingGroups.find((g) => g.id === groupId);
  const prevMembers = Array.isArray(prevGroup?.member_ids) ? prevGroup.member_ids.map(String) : [];
  const memberSet = new Set(memberIds);
  const batch = writeBatch(db);

  // Lepaskan anggota yang sebelumnya ada di iCare lain (aturan 1 jemaat = 1 iCare)
  existingGroups.forEach((g) => {
    if (g.id === groupId) return;
    const gMembers = Array.isArray(g.member_ids) ? g.member_ids.map(String) : [];
    const filtered = gMembers.filter((id) => !memberSet.has(id));
    if (filtered.length !== gMembers.length) {
      const nextLeader = memberSet.has(String(g.leader_id || "")) ? "" : String(g.leader_id || "");
      const nextLeaderName = nextLeader ? String(g.leader_name || "") : "";
      batch.update(doc(db, ICARE_COLLECTION, g.id), {
        member_ids: filtered,
        leader_id: nextLeader,
        leader_name: nextLeaderName,
        updated_at: serverTimestamp()
      });
    }
  });

  // Kosongkan field iCare pada jemaat yang dikeluarkan dari kelompok ini
  prevMembers.forEach((oldId) => {
    if (memberSet.has(oldId)) return;
    batch.update(doc(db, "disciples", oldId), {
      icare_id: "",
      icare_name: "",
      icare_role: "",
      updated_at: serverTimestamp()
    });
    const localD = allDisciples.find((d) => String(d.id) === oldId);
    if (localD) Object.assign(localD, { icare_id: "", icare_name: "", icare_role: "" });
  });

  // Set field iCare pada seluruh anggota kelompok ini
  memberIds.forEach((mId) => {
    const roleLabel = mId === leaderId ? "Leader" : "Member";
    batch.update(doc(db, "disciples", mId), {
      icare_id: groupId,
      icare_name: name,
      icare_role: roleLabel,
      updated_at: serverTimestamp()
    });
    const localD = allDisciples.find((d) => String(d.id) === mId);
    if (localD) Object.assign(localD, { icare_id: groupId, icare_name: name, icare_role: roleLabel });
  });

  await batch.commit();
  return groupId;
}

export async function deleteICareGroupAndClearDisciples(group, allDisciples = []) {
  if (!group?.id) return;
  const batch = writeBatch(db);
  batch.delete(doc(db, ICARE_COLLECTION, group.id));
  const members = Array.isArray(group.member_ids) ? group.member_ids.map(String) : [];
  members.forEach((mId) => {
    batch.update(doc(db, "disciples", mId), {
      icare_id: "",
      icare_name: "",
      icare_role: "",
      updated_at: serverTimestamp()
    });
    const localD = allDisciples.find((d) => String(d.id) === mId);
    if (localD) Object.assign(localD, { icare_id: "", icare_name: "", icare_role: "" });
  });
  await batch.commit();
}
