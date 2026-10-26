#!/usr/bin/env node
// contracts/layouts.json の全 example × 全 variant でギャラリーデッキを生成する（視覚回帰の入力）。
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { ROOT, readJson } from "../scripts/lib/tokens.mjs";

const layouts = readJson("contracts/layouts.json");
const variants = readJson("contracts/variants.json").variants.filter((v) => !v.deprecated);
const jsonDir = path.join(ROOT, "generator/output/gallery-json");
const pptxDir = path.join(ROOT, "generator/output/gallery");
fs.mkdirSync(jsonDir, { recursive: true });
fs.mkdirSync(pptxDir, { recursive: true });

for (const variant of variants) {
  const deck = {
    meta: { title: `TRAVESENS Layout Gallery — ${variant.label}`, preset: variant.id, author: "TOKI", date: "GALLERY", stage: variant.mode.toUpperCase(), language: "ja" },
    slides: layouts.layouts.map((l) => structuredClone(l.example))
  };
  const json = path.join(jsonDir, `${variant.id}.json`);
  const pptx = path.join(pptxDir, `${variant.id}.pptx`);
  fs.writeFileSync(json, JSON.stringify(deck, null, 2) + "\n");
  const run = spawnSync(process.execPath, [path.join(ROOT, "generator/render-deck.mjs"), json, pptx], { stdio: "inherit" });
  if (run.status !== 0) process.exit(run.status || 1);
}
console.log(`WROTE ${variants.length} gallery decks (${variants.length * layouts.layouts.length} layout × variant renders).`);
