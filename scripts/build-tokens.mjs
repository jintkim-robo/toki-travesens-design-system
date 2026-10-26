#!/usr/bin/env node
// tokens/toki-travesens.json から dist/tokens.json と dist/css/tokens.css を生成する
import fs from "node:fs";
import path from "node:path";
import { ROOT, loadTokens } from "./lib/tokens.mjs";

const { raw, palette, theme, status, type, grid } = loadTokens();
const dist = path.join(ROOT, "dist");
fs.mkdirSync(path.join(dist, "css"), { recursive: true });

fs.writeFileSync(
  path.join(dist, "tokens.json"),
  JSON.stringify({ meta: raw.$meta, palette, theme, status, type, grid }, null, 2) + "\n"
);

const lines = [
  "/* GENERATED from tokens/toki-travesens.json by scripts/build-tokens.mjs — 手で編集しない */",
  ":root {"
];
for (const [k, v] of Object.entries(palette)) lines.push(`  --toki-${k}: ${v};`);
lines.push("");
for (const [k, v] of Object.entries(theme)) lines.push(`  --toki-${k}: ${v};`);
lines.push("");
for (const [k, v] of Object.entries(status)) {
  if (k.startsWith("$")) continue;
  lines.push(`  --toki-status-${k.toLowerCase()}-fill: ${v.fill};`);
  lines.push(`  --toki-status-${k.toLowerCase()}-text: ${v.text};`);
}
lines.push("");
lines.push(`  --toki-font-ja: "${type.family.ja}", ${type.family.fallback};`);
for (const [k, v] of Object.entries(type.scale)) lines.push(`  --toki-type-${k}: ${v.pt[1]}pt;`);
lines.push("}", "");
fs.writeFileSync(path.join(dist, "css", "tokens.css"), lines.join("\n"));

console.log(`WROTE dist/tokens.json, dist/css/tokens.css (${Object.keys(palette).length} palette colors)`);
