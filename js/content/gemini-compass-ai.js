/**
 * Nama Script: js/content/gemini-compass-ai.js
 * File Terkoneksi / Dipakai: ../media-publications-tab.js, ./publications-draft-helpers.js
 * Tujuan Script: Menyimpan/membaca Gemini API key di browser dan men-generate pasangan Pembukaan (Blok 1) & Refleksi (Blok 3) yang nyambung (< 200 baris aktif).
 */

import { MONTH_NAMES_ID } from "./publications-draft-helpers.js";

const STORAGE_KEY = "myifgf_gemini_api_key";
const EXCLUDED_KEYWORDS = ["tts", "image", "embed", "aqa", "audio", "robotics", "computer-use", "deep-research", "veo", "imagen", "lyria"];
let discoveredModels = null;

export function getSavedGeminiApiKey() {
  try { return String(window.localStorage?.getItem(STORAGE_KEY) || "").trim(); } catch { return ""; }
}

export function setSavedGeminiApiKey(apiKey = "") {
  const clean = String(apiKey || "").trim();
  try {
    if (clean) window.localStorage?.setItem(STORAGE_KEY, clean);
    else window.localStorage?.removeItem(STORAGE_KEY);
    return true;
  } catch { return false; }
}

function formatMonthLabel(monthKey = "") {
  const [yr, mm] = String(monthKey || "").split("-");
  const name = MONTH_NAMES_ID[mm] || mm || monthKey;
  return yr ? `${name} ${yr}` : name;
}

function isStandardTextModel(name = "") {
  const low = name.toLowerCase();
  if (!low.startsWith("gemini-")) return false;
  return !EXCLUDED_KEYWORDS.some(bad => low.includes(bad));
}

async function listAvailableTextModels(apiKey) {
  if (Array.isArray(discoveredModels) && discoveredModels.length) return discoveredModels;
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`);
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`ListModels (${res.status}): ${errText.slice(0, 120)}`);
  }
  const data = await res.json().catch(() => ({}));
  const names = (Array.isArray(data?.models) ? data.models : [])
    .filter(m => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes("generateContent"))
    .map(m => String(m.name || "").replace(/^models\//, "").trim())
    .filter(isStandardTextModel);
  const flashLite = names.filter(n => n.includes("flash-lite"));
  const flash = names.filter(n => n.includes("flash") && !n.includes("flash-lite"));
  const others = names.filter(n => !n.includes("flash"));
  discoveredModels = [...new Set([...flashLite, ...flash, ...others])];
  return discoveredModels;
}

async function callGeminiText(prompt, apiKey) {
  const candidates = await listAvailableTextModels(apiKey);
  if (!candidates.length) throw new Error("Tidak ada model teks Gemini aktif untuk API key ini.");
  const errors = [];

  for (const model of candidates) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.7, maxOutputTokens: 900 }
      })
    });
    if (res.ok) {
      const json = await res.json();
      const text = json?.candidates?.[0]?.content?.parts?.[0]?.text || "";
      if (String(text).trim()) return { text: String(text).trim(), model };
      errors.push(`${model}: empty`);
      continue;
    }
    const errJson = await res.json().catch(() => ({}));
    const msg = errJson?.error?.message || `HTTP ${res.status}`;
    errors.push(`${model} (${res.status}): ${msg.slice(0, 90)}`);
    if (res.status === 401 || res.status === 403) break;
  }
  throw new Error(errors.slice(0, 2).join(" | ") || "Gemini API request failed.");
}

export function buildFallbackOpening(monthKey, monthDoc) {
  const label = formatMonthLabel(monthKey);
  const title = String(monthDoc?.title || monthDoc?.theme || `Tema ${label}`).trim();
  const focus = String(monthDoc?.subtitle || monthDoc?.focus || monthDoc?.topic || "").trim();
  return `Selamat datang dan selamat memasuki bulan ${label} di keluarga besar IFGF Palmerston North. Membuka perjalanan bulan ini, mari kita arahkan pandangan hati kita pada tema "${title}"${focus ? ` (${focus})` : ""}, dengan keyakinan bahwa Tuhan senantiasa melihat dan menyertai setiap langkah kita.`;
}

export function buildFallbackReflection(monthKey, monthThemeTitle, weeks = []) {
  const label = formatMonthLabel(monthKey);
  const theme = String(monthThemeTitle || `Tema ${label}`).trim();
  const titles = (Array.isArray(weeks) ? weeks : []).map(w => String(w?.title || "").trim()).filter(Boolean);
  const flow = titles.length ? ` Sepanjang rangkaian pesan mulai dari ${titles.slice(0, -1).join(", ")}${titles.length > 1 ? ` hingga ${titles.at(-1)}` : titles[0]},` : "";
  return `Melanjutkan ajakan pembuka bulan ${label} dalam tema "${theme}",${flow} kita diajak melihat bagaimana kasih dan ketetapan Tuhan bekerja menumbuhkan iman kita. Kiranya seluruh perjalanan ini meneguhkan hati kita untuk terus melangkah dalam pengharapan dan ketaatan kepada-Nya.`;
}

function parsePairResponse(rawText = "", fallbackOpening = "", fallbackReflection = "") {
  const clean = String(rawText || "").replace(/\*\*/g, "").trim();
  const openMatch = clean.match(/PEMBUKAAN\s*:\s*([\s\S]*?)(?=\n\s*REFLEKSI\s*:|$)/i);
  const reflMatch = clean.match(/REFLEKSI\s*:\s*([\s\S]*)$/i);
  const opening = (openMatch?.[1] || "").trim();
  const reflection = (reflMatch?.[1] || "").trim();
  if (opening && reflection) return { opening, reflection };
  const parts = clean.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
  return {
    opening: parts[0] || fallbackOpening,
    reflection: parts.slice(1).join(" ") || fallbackReflection
  };
}

export async function generateCompassPairWithAI(monthKey, monthDoc, weeks = [], fallbackIntro = "", fallbackReflection = "") {
  const apiKey = getSavedGeminiApiKey();
  const defIntro = fallbackIntro || buildFallbackOpening(monthKey, monthDoc);
  const defRefl = fallbackReflection || buildFallbackReflection(monthKey, monthDoc?.title || monthDoc?.theme || "", weeks);
  if (!apiKey) return { opening: defIntro, reflection: defRefl, usedAI: false, reason: "API key belum tersimpan." };

  const label = formatMonthLabel(monthKey);
  const title = String(monthDoc?.title || monthDoc?.theme || `Tema ${label}`).trim();
  const focus = String(monthDoc?.subtitle || monthDoc?.focus || monthDoc?.topic || "").trim();
  const weekLines = (Array.isArray(weeks) ? weeks : []).map((w, i) => `- ${w.weekLabel || `Minggu ${i + 1}`}: ${w.title || ""}${w.narrative ? ` (${w.narrative})` : ""}`).join("\n");

  const prompt = [
    "Anda adalah penulis konten pastoral untuk gereja IFGF Palmerston North.",
    "Buat dua paragraf yang saling menyambung secara mulus sebagai satu alur utuh: PEMBUKAAN (sambutan & pengantar tema bulanan) lalu REFLEKSI (penutup/perenungan yang merangkum perjalanan mingguan dan menyambung dengan pembukaan).",
    "Gunakan Bahasa Indonesia yang hangat, mengalir, dan pastoral, tanpa markdown/bullet/penomoran.",
    "Format keluaran WAJIB persis seperti ini:\nPEMBUKAAN: <1 paragraf pembukaan>\nREFLEKSI: <1 paragraf refleksi>",
    `Bulan: ${label} (${monthKey})`,
    `Tema Bulanan: ${title}`,
    focus ? `Fokus Tema: ${focus}` : "",
    "Rangkaian Mingguan:\n" + (weekLines || "- Belum ada detail mingguan")
  ].filter(Boolean).join("\n");

  try {
    const out = await callGeminiText(prompt, apiKey);
    const parsed = parsePairResponse(out.text, defIntro, defRefl);
    return { ...parsed, usedAI: true, reason: `Berhasil di-generate (Blok 1 & 3 nyambung) via ${out.model}.` };
  } catch (err) {
    return { opening: defIntro, reflection: defRefl, usedAI: false, reason: `Fallback lokal: ${err.message}` };
  }
}

export const generateOpeningDraftWithAI = async (monthKey, monthDoc, fallbackText = "") => {
  const res = await generateCompassPairWithAI(monthKey, monthDoc, [], fallbackText, "");
  return { text: res.opening, usedAI: res.usedAI, reason: res.reason };
};

export const generateReflectionDraftWithAI = async (monthKey, monthThemeTitle, weeks = [], fallbackText = "") => {
  const res = await generateCompassPairWithAI(monthKey, { title: monthThemeTitle }, weeks, "", fallbackText);
  return { text: res.reflection, usedAI: res.usedAI, reason: res.reason };
};
