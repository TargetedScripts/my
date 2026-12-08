/**
 * Nama Script: js/content/gemini-compass-ai.js
 * File Terkoneksi / Dipakai: ../media-publications-tab.js, ./publications-draft-helpers.js
 * Tujuan Script: Menyimpan/membaca Gemini API key di browser dan men-generate draf Opening & Reflection untuk The Monthly Compass (< 200 baris aktif).
 */

import { MONTH_NAMES_ID } from "./publications-draft-helpers.js";

const STORAGE_KEY = "myifgf_gemini_api_key";
const STATIC_MODELS = ["gemini-2.0-flash-lite", "gemini-2.0-flash"];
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

async function listAvailableGeminiModels(apiKey) {
  if (Array.isArray(discoveredModels) && discoveredModels.length) return discoveredModels;
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`);
  if (!res.ok) return [];
  const data = await res.json().catch(() => ({}));
  const names = (Array.isArray(data?.models) ? data.models : [])
    .filter(m => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes("generateContent"))
    .map(m => String(m.name || "").replace(/^models\//, "").trim())
    .filter(Boolean);
  const preferred = names.filter(n => n.includes("flash") || n.includes("pro"));
  discoveredModels = [...new Set([...preferred, ...names])];
  return discoveredModels;
}

async function callGeminiText(prompt, apiKey) {
  const dynamicList = await listAvailableGeminiModels(apiKey).catch(() => []);
  const candidates = [...new Set([...STATIC_MODELS, ...dynamicList])];
  let lastErr = null;

  for (const model of candidates) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.7, maxOutputTokens: 512 }
      })
    });
    if (res.ok) {
      const json = await res.json();
      const text = json?.candidates?.[0]?.content?.parts?.[0]?.text || "";
      if (String(text).trim()) return { text: String(text).trim(), model };
      lastErr = new Error(`Empty response from ${model}`);
      continue;
    }
    const errText = await res.text().catch(() => "");
    lastErr = new Error(`${model} (${res.status}): ${errText.slice(0, 120)}`);
    if (res.status !== 404 && res.status !== 400) break;
  }
  throw lastErr || new Error("Gemini API request failed.");
}

export function buildFallbackOpening(monthKey, monthDoc) {
  const label = formatMonthLabel(monthKey);
  const title = String(monthDoc?.title || monthDoc?.theme || `Tema ${label}`).trim();
  const focus = String(monthDoc?.subtitle || monthDoc?.focus || monthDoc?.topic || "").trim();
  return `Memasuki bulan ${label}, kita menyambut tema "${title}"${focus ? ` dengan fokus ${focus}` : ""}. Mari mengarahkan hati dan langkah kita untuk berjalan selaras dengan rencana Tuhan.`;
}

export function buildFallbackReflection(monthKey, monthThemeTitle, weeks = []) {
  const label = formatMonthLabel(monthKey);
  const theme = String(monthThemeTitle || `Tema ${label}`).trim();
  const list = (Array.isArray(weeks) ? weeks : []).filter(w => w?.title).map((w, i) => `${w.weekLabel || `Minggu ${i + 1}`}: "${w.title}"`).join("; ");
  return `Di sepanjang bulan ${label}, tema "${theme}" mengajak kita merenungkan kesetiaan Tuhan di setiap langkah hidup kita.${list ? ` Melalui rangkaian pesan (${list}),` : ""} kiranya firman Tuhan menguatkan iman dan menuntun pelayanan kita.`;
}

export async function generateOpeningDraftWithAI(monthKey, monthDoc, fallbackText = "") {
  const apiKey = getSavedGeminiApiKey();
  if (!apiKey) return { text: fallbackText || buildFallbackOpening(monthKey, monthDoc), usedAI: false, reason: "API key belum tersimpan." };
  const label = formatMonthLabel(monthKey);
  const title = String(monthDoc?.title || monthDoc?.theme || `Tema ${label}`).trim();
  const focus = String(monthDoc?.subtitle || monthDoc?.focus || monthDoc?.topic || "").trim();
  const prompt = `Tulis paragraf pembuka (Intro) rohani dalam Bahasa Indonesia yang hangat, jelas, dan pastoral (3-4 kalimat, tanpa markdown/bullet) untuk gereja IFGF Palmerston North.\nBulan: ${label} (${monthKey})\nTema Bulanan: ${title}${focus ? `\nFokus: ${focus}` : ""}`;
  try {
    const out = await callGeminiText(prompt, apiKey);
    return { text: out.text, usedAI: true, reason: `Berhasil di-generate dengan Gemini (${out.model}).` };
  } catch (err) {
    return { text: fallbackText || buildFallbackOpening(monthKey, monthDoc), usedAI: false, reason: `Fallback lokal: ${err.message}` };
  }
}

export async function generateReflectionDraftWithAI(monthKey, monthThemeTitle, weeks = [], fallbackText = "") {
  const apiKey = getSavedGeminiApiKey();
  if (!apiKey) return { text: fallbackText || buildFallbackReflection(monthKey, monthThemeTitle, weeks), usedAI: false, reason: "API key belum tersimpan." };
  const label = formatMonthLabel(monthKey);
  const theme = String(monthThemeTitle || `Tema ${label}`).trim();
  const weekLines = (Array.isArray(weeks) ? weeks : []).map((w, i) => `- ${w.weekLabel || `Minggu ${i + 1}`}: ${w.title || ""}${w.narrative ? ` — ${w.narrative}` : ""}`).join("\n");
  const prompt = `Tulis paragraf Monthly Reflection dalam Bahasa Indonesia yang menyatukan perjalanan mingguan berikut dengan tema bulanan secara pastoral (1 paragraf padat, tanpa markdown/bullet).\nBulan: ${label} (${monthKey})\nTema Bulanan: ${theme}\nMingguan:\n${weekLines || "- Belum ada detail mingguan"}`;
  try {
    const out = await callGeminiText(prompt, apiKey);
    return { text: out.text, usedAI: true, reason: `Berhasil di-generate dengan Gemini (${out.model}).` };
  } catch (err) {
    return { text: fallbackText || buildFallbackReflection(monthKey, theme, weeks), usedAI: false, reason: `Fallback lokal: ${err.message}` };
  }
}
