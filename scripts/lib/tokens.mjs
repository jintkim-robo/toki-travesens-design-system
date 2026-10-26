import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

export const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), "utf8"));

const REF = /^\{([^}]+)\}$/;

// "{palette.ink}" のような参照を #RRGGBB に解決する
export function resolveRef(tokens, value) {
  const m = typeof value === "string" ? value.match(REF) : null;
  if (!m) return value;
  const node = m[1].split(".").reduce((o, k) => o?.[k], tokens);
  if (node === undefined) throw new Error(`未解決のトークン参照: ${value}`);
  return resolveRef(tokens, typeof node === "object" ? node.value : node);
}

export function loadTokens() {
  const raw = readJson("tokens/toki-travesens.json");
  const palette = Object.fromEntries(Object.entries(raw.palette).map(([k, v]) => [k, v.value]));
  const theme = Object.fromEntries(Object.entries(raw.theme).map(([k, v]) => [k, resolveRef(raw, v)]));
  return { raw, palette, theme, status: raw.status, type: raw.type, grid: raw.grid };
}

// pptxgenjs は '#' なしの6桁HEXを要求する
export const hex = (v) => String(v).replace(/^#/, "").toUpperCase();

function channel(c) {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

export function luminance(color) {
  const h = hex(color);
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
