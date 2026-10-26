#!/usr/bin/env node
// tokens/*.json から dist/tokens.json と dist/css/tokens.css を生成する。
// CSS は Web 用。スライド用テーマ（theme）は PPTX ジェネレータが tokens から直接読む。
import fs from "node:fs";
import path from "node:path";
import { ROOT, readJson, loadTokens, resolveRef } from "./lib/tokens.mjs";

const { raw, palette, theme, status, type, grid } = loadTokens();
const core = readJson("tokens/core.json");
const isMeta = (k) => k.startsWith("$");
const entries = (o) => Object.entries(o).filter(([k]) => !isMeta(k));
const val = (v) => (v && typeof v === "object" && "value" in v ? v.value : v);
const rem = (px) => `${+(px / 16).toFixed(4)}rem`;

const web = Object.fromEntries(
  ["light", "dark"].map((mode) => [mode, Object.fromEntries(entries(raw.web[mode]).map(([k, v]) => [k, resolveRef(raw, v)]))])
);

function coreVars() {
  const out = [];
  const f = core.font;
  for (const [k, v] of entries(f.family)) out.push([`font-${k}`, val(v)]);
  for (const [k, v] of entries(f.weight)) out.push([`weight-${k}`, val(v)]);
  for (const [k, v] of entries(f.size)) {
    out.push([`text-${k}`, rem(v.value)]);
    out.push([`text-${k}-weight`, val(f.weight[v.weight])]);
  }
  for (const [alias, target] of entries(f.sizeAlias)) out.push([`text-${alias}`, `var(--toki-text-${target})`]);
  for (const [k, v] of entries(f.lineHeight)) out.push([`leading-${k}`, val(v)]);
  for (const [k, v] of entries(f.letterSpacing)) out.push([`tracking-${k}`, val(v)]);
  for (const [k, v] of entries(core.space)) out.push([`space-${k}`, v === 0 ? "0" : rem(v)]);
  for (const [k, v] of entries(core.radius)) out.push([`radius-${k}`, `${v}px`]);
  for (const [k, v] of entries(core.border)) out.push([`border-${k}`, `${v}px`]);
  for (const [k, v] of entries(core.motion.duration)) out.push([`duration-${k}`, v]);
  for (const [k, v] of entries(core.motion.easing)) out.push([`ease-${k}`, v]);
  for (const [k, v] of entries(core.elevation)) out.push([`elevation-${k}`, v]);
  for (const [k, v] of entries(core.focus)) out.push([`focus-${k}`, v]);
  for (const [k, v] of entries(core.container)) out.push([`container-${k}`, `${v}px`]);
  for (const [k, v] of entries(core.breakpoint)) out.push([`breakpoint-${k}`, `${v}px`]);
  return out;
}

const colorVars = (mode) =>
  Object.entries(web[mode]).map(([k, v]) => (k === "shadow-rgb" ? ["shadow-rgb", v] : [`color-${k}`, v]));

const decl = (pairs, indent = "  ") => pairs.map(([k, v]) => `${indent}--toki-${k}: ${v};`).join("\n");

const statusVars = entries(status).flatMap(([k, v]) => [
  [`status-${k.toLowerCase()}-fill`, v.fill],
  [`status-${k.toLowerCase()}-text`, v.text]
]);

const css = `/* GENERATED from tokens/*.json by scripts/build-tokens.mjs — 手で編集しない */

:root {
  color-scheme: light;

  /* palette（原色。用途は意味トークン --toki-color-* を使う） */
${decl(entries(palette))}

  /* status（FIN / WIP / YET / 要確認） */
${decl(statusVars)}

  /* core */
${decl(coreVars())}

  /* light theme */
${decl(colorVars("light"))}
}

[data-theme="dark"] {
  color-scheme: dark;
${decl(colorVars("dark"))}
}

@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    color-scheme: dark;
${decl(colorVars("dark"), "    ")}
  }
}
`;

const dist = path.join(ROOT, "dist");
fs.mkdirSync(path.join(dist, "css"), { recursive: true });
fs.writeFileSync(path.join(dist, "css", "tokens.css"), css);
fs.writeFileSync(
  path.join(dist, "tokens.json"),
  JSON.stringify({ meta: raw.$meta, palette, status, slide: { theme, type, grid }, web, core: Object.fromEntries(coreVars()) }, null, 2) + "\n"
);
fs.writeFileSync(path.join(dist, "tokens.js"), `export default ${JSON.stringify({ palette, status, web }, null, 2)};\n`);

console.log(`WROTE dist/css/tokens.css, dist/tokens.json, dist/tokens.js (${Object.keys(palette).length} palette · ${Object.keys(web.light).length} semantic × light/dark)`);
