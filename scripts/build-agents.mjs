#!/usr/bin/env node
// contracts/*.json と tokens から AGENTS.md を生成する。--check で差分検査のみ行う。
import fs from "node:fs";
import path from "node:path";
import { ROOT, readJson, loadTokens } from "./lib/tokens.mjs";

const principles = readJson("contracts/principles.json");
const layouts = readJson("contracts/layouts.json");
const { raw, status } = loadTokens();

const bullets = (xs) => xs.map((x) => `- ${x}`).join("\n");
const fieldRule = (r) =>
  [r.type, r.required ? "必須" : "任意", r.maxChars ? `≤${r.maxChars}字` : null, r.minItems ? `${r.minItems}〜${r.maxItems ?? "∞"}件` : null]
    .filter(Boolean)
    .join(" / ");

const out = `<!-- GENERATED from contracts/*.json and tokens/*.json by scripts/build-agents.mjs — 手で編集しない -->
# TOKI / TRAVESENS — スライド作成契約（AIエージェント向け）

${raw.$meta.scope}
トークン version ${raw.$meta.version}（${raw.$meta.status}）。${principles.$meta.note}

## 継承（RCP Presentation OS）
${bullets(principles.inherit)}

## 置換（TOKI / TRAVESENS）
${bullets(principles.adapt)}

## ルール
${bullets(principles.rules)}

## ステータス語彙
| ラベル | 意味 | 塗り | 文字 |
|---|---|---|---|
${Object.entries(status)
  .filter(([k]) => !k.startsWith("$"))
  .map(([, v]) => `| ${v.label} | ${v.meaning} | \`${v.fill}\` | \`${v.text}\` |`)
  .join("\n")}

## 図の意味づけ
${principles.diagramSemantics.map((d) => `- **${d.kind}**: ${d.meaning}`).join("\n")}

## レイアウト（slide.type）
| type | 答える問い | フィールド |
|---|---|---|
${layouts.layouts
  .map((l) => `| \`${l.id}\` | ${l.question} | ${Object.entries(l.fields).map(([k, r]) => `\`${k}\` (${fieldRule(r)})`).join("<br>")} |`)
  .join("\n")}

## 品質ゲート（渡す前に検証）
${principles.qualityGate.map((g) => `- **${g.id}** — ${g.check}`).join("\n")}

## コマンド
\`\`\`bash
npm run slides:qa -- <deck.json>      # 構造QA（node generator/qa-deck.mjs <deck.json>）
node generator/render-deck.mjs <deck.json> <out.pptx>
\`\`\`
`;

const target = path.join(ROOT, "AGENTS.md");
if (process.argv.includes("--check")) {
  const current = fs.existsSync(target) ? fs.readFileSync(target, "utf8") : "";
  if (current !== out) {
    console.error("FAIL  AGENTS.md が contracts/ と同期していません。`npm run contracts` を実行してください。");
    process.exit(1);
  }
  console.log("PASS  AGENTS.md は contracts/ と同期済み");
} else {
  fs.writeFileSync(target, out);
  console.log("WROTE AGENTS.md");
}
