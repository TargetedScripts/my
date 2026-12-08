/**
 * Nama Script: js/content/gemini-compass-ai.js
 * File Terkoneksi / Dipakai: ../media-publications-tab.js, ./publications-draft-helpers.js
 * Tujuan Script: Menyimpan/membaca Gemini API key di browser dan men-generate draf Opening & Reflection untuk The Monthly Compass (< 200 baris aktif).
 */

import { MONTH_NAMES_ID } from "./publications-draft-helpers.js";

const STORAGE_KEY = "myifgf_gemini_api_key";
const GEMINI_MODELS = [
  "gemini-2.0-flash",
  "gemini-1.5-flash-latest",
  "gemini-1.5-flash"
];

export function getSavedGeminiApiKey() {
  try {
    return String(window.localStorage?.getItem(STORAGE_KEY) || "").trim();
  } catch {
    return "";
  }
}

export function setSavedGeminiApiKey(apiKey = "") {
  const clean = String(apiKey || "").trim();
  try {
    if (clean) {
      window.localStorage?.setItem(STORAGE_KEY, clean);
    } else {
      window.localStorage?.removeItem(STORAGE_KEY);
    }
    return true;
  } catch {
    return false;
  }
}

function formatMonthLabel(monthKey = "") {
  const [yr, mm] = String(monthKey || "").split("-");
  const name = MONTH_NAMES_ID[mm] || mm || monthKey;
  return yr ? `${name} ${yr}` : name;
}

async function callGeminiText(prompt, apiKey) {
  let lastErr = null;
  for (const model of GEMINI_MODELS) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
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
      if (String(text).trim()) return String(text).trim();
      lastErr = new Error(`Empty response from ${model}.`);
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
  const synopsis = String(monthDoc?.synopsis || "").trim();
  const focusLine = focus ? ` dengan fokus: ${focus}` : "";
  const extra = synopsis
    ? ` ${synopsis.split(/(?<=[.!?])\s+/).filter(Boolean).slice(0, 2).join(" ")}`
    : " Mari mengarahkan hati dan langkah kita untuk berjalan selaras dengan rencana Tuhan.";
  return `Memasuki bulan ${label}, kita menyambut tema "${title}"${focusLine}.${extra}`;
}

export function buildFallbackReflection(monthKey, monthThemeTitle, weeks = []) {
  const label = formatMonthLabel(monthKey);
  const theme = String(monthThemeTitle || `Tema ${label}`).trim();
  const weekHighlights = (Array.isArray(weeks) ? weeks : [])
    .filter(w => w?.title)
    .map((w, i) => `${w.weekLabel || `Minggu ${i + 1}`}: "${w.title}"`)
    .join("; ");
  const pathwayPart = weekHighlights
    ? ` Sepanjang rangkaian pesan mingguan (${weekHighlights}), Tuhan menuntun kita untuk bertumbuh dari minggu ke minggu.`
    : "";
  return `Di sepanjang bulan ${label}, tema "${theme}" mengajak kita merenungkan kesetiaan Tuhan yang bekerja di setiap proses hidup kita.${pathwayPart} Kiranya firman yang kita terima menguatkan iman, meluruskan arah pelayanan, dan memampukan kita hidup dalam ketaatan setiap hari.`;
}

export async function generateOpeningDraftWithAI(monthKey, monthDoc, fallbackText = "") {
  const apiKey = getSavedGeminiApiKey();
  const label = formatMonthLabel(monthKey);
  const title = String(monthDoc?.title || monthDoc?.theme || `Tema ${label}`).trim();
  const focus = String(monthDoc?.subtitle || monthDoc?.focus || monthDoc?.topic || "").trim();
  const scripture = String(monthDoc?.scripture || monthDoc?.passages || "").trim();
  const synopsis = String(monthDoc?.synopsis || "").trim();

  if (!apiKey) {
    return {
      text: fallbackText || buildFallbackOpening(monthKey, monthDoc),
      usedAI: false,
      reason: "API key belum tersimpan (memakai draf lokal)."
    };
  }

  const prompt = [
    "Anda adalah asisten penulisan konten rohani gereja IFGF Palmerston North.",
    "Tulis paragraf pembuka (Intro / Monthly Opening) dalam Bahasa Indonesia yang hangat, jelas, pastoral, dan menginspirasi (sekitar 3-4 kalimat, tanpa markdown atau bullet).",
    `Bulan: ${label} (${monthKey})`,
    `Tema Bulanan: ${title}`,
    focus ? `Fokus / Subtitle: ${focus}` : "",
    scripture ? `Ayat / Bacaan: ${scripture}` : "",
    synopsis ? `Sinopsis Tema: ${synopsis}` : ""
  ].filter(Boolean).join("\n");

  try {
    const text = await callGeminiText(prompt, apiKey);
    return { text, usedAI: true, reason: "Berhasil di-generate dengan Gemini AI." };
  } catch (err) {
    return {
      text: fallbackText || buildFallbackOpening(monthKey, monthDoc),
      usedAI: false,
      reason: `Fallback lokal: ${err.message}`
    };
  }
}

export async function generateReflectionDraftWithAI(monthKey, monthThemeTitle, weeks = [], fallbackText = "") {
  const apiKey = getSavedGeminiApiKey();
  const label = formatMonthLabel(monthKey);
  const theme = String(monthThemeTitle || `Tema ${label}`).trim();
  const weekSummary = (Array.isArray(weeks) ? weeks : [])
    .map((w, idx) => {
      const wLbl = w.weekLabel || `Minggu ${idx + 1}`;
      const wTitle = w.title || "";
      const wSpk = w.speaker ? ` (Speaker: ${w.speaker})` : "";
      const wNar = w.narrative ? ` — ${w.narrative}` : "";
      return `- ${wLbl}: ${wTitle}${wSpk}${wNar}`;
    })
    .join("\n");

  if (!apiKey) {
    return {
      text: fallbackText || buildFallbackReflection(monthKey, theme, weeks),
      usedAI: false,
      reason: "API key belum tersimpan (memakai draf lokal)."
    };
  }

  const prompt = [
    "Anda adalah asisten penulisan konten rohani gereja IFGF Palmerston North.",
    "Tulis bagian Monthly Reflection dalam Bahasa Indonesia yang menyatukan dan merefleksikan perjalanan mingguan di bawah ini agar selaras dengan tema bulanan (sekitar 1 paragraf padat dan pastoral, tanpa markdown atau bullet).",
    `Bulan: ${label} (${monthKey})`,
    `Tema Bulanan: ${theme}`,
    "Rangkaian Mingguan (Monthly Pathway):",
    weekSummary || "- (Belum ada detail mingguan)"
  ].join("\n");

  try {
    const text = await callGeminiText(prompt, apiKey);
    return { text, usedAI: true, reason: "Berhasil di-generate dengan Gemini AI." };
  } catch (err) {
    return {
      text: fallbackText || buildFallbackReflection(monthKey, theme, weeks),
      usedAI: false,
      reason: `Fallback lokal: ${err.message}`
    };
  }
}
