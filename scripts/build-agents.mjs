#!/usr/bin/env node
// contracts/*.json と tokens から AGENTS.md を生成する。--check で差分検査のみ行う。
import fs from "node:fs";
import path from "node:path";
import { ROOT, readJson, loadTokens } from "./lib/tokens.mjs";

const principles = readJson("contracts/principles.json");
const layouts = readJson("contracts/layouts.json");
const story = readJson("contracts/storytelling.json");
const arch = readJson("contracts/archetypes.json");
const variants = readJson("contracts/variants.json");
const components = readJson("contracts/components.json");
const taste = readJson("taste/presets.json");
const { raw, status } = loadTokens();

const bullets = (xs) => xs.map((x) => `- ${x}`).join("\n");
const cell = (s) => String(s).replace(/\|/g, "\\|").replace(/\n/g, " ");
const fieldRule = (r) =>
  [r.type, r.required ? "必須" : "任意", r.maxChars ? `≤${r.maxChars}字` : null, r.minItems ? `${r.minItems}〜${r.maxItems ?? "∞"}件` : null]
    .filter(Boolean)
    .join(" / ");

const out = `<!-- GENERATED from contracts/*.json, taste/*.json and tokens/*.json by scripts/build-agents.mjs — 手で編集しない -->
# TOKI / TRAVESENS — 資料作成契約（AIエージェント向け）

${raw.$meta.scope}
トークン version ${raw.$meta.version}（${raw.$meta.status}）。${principles.$meta.note}

スライドは構造化JSON → \`generator/render-deck.mjs\` で編集可能なPPTXに、Webページは \`dist/css/toki-travesens.css\` のクラスで組む。
どちらも同じトークン・同じステータス語彙・同じ作法に従う。

## 継承（RCP Presentation OS）
${bullets(principles.inherit)}

## 置換（TOKI / TRAVESENS）
${bullets(principles.adapt)}

## ルール
${bullets(principles.rules)}

## Story-first ワークフロー
${story.workflow.map((w, i) => `${i + 1}. **${w.label}** — ${w.rule}`).join("\n")}

### 見出し
${bullets(story.headline.rules)}
- 日本語の目安: ${story.headline.japaneseGuidance.targetChars.join("〜")}字、1行目 ${story.headline.japaneseGuidance.firstLineTargetChars}字以内、最大${story.headline.japaneseGuidance.maxLines}行。${story.headline.japaneseGuidance.note}

避けること: ${story.headline.antiPatterns.join(" / ")}

### ストーリーライン
${bullets(story.storyline.rules)}

### 根拠
${bullets(story.evidence.rules)}

### 視覚文法
${Object.entries(story.visualGrammar.lineStyles).map(([k, v]) => `- 線 \`${k}\`: ${v}`).join("\n")}
${bullets(story.visualGrammar.rules)}

## ステータス語彙
| ラベル | 意味 | 塗り | 文字 | Web クラス |
|---|---|---|---|---|
${Object.entries(status)
  .filter(([k]) => !k.startsWith("$"))
  .map(([k, v]) => `| ${v.label} | ${v.meaning} | \`${v.fill}\` | \`${v.text}\` | \`.toki-badge--${k.toLowerCase()}\` |`)
  .join("\n")}

## 図の意味づけ
${principles.diagramSemantics.map((d) => `- **${d.kind}**: ${d.meaning}`).join("\n")}

## Variant（\`meta.preset\`）
| id | 用途 | 表情 |
|---|---|---|
${variants.variants.map((v) => `| \`${v.id}\` | ${cell(v.fit)} | ${v.composition.density} / 見出し×${v.composition.titleScale} / ヘッダー ${v.composition.header} |`).join("\n")}

選び方: ${taste.selection.join("。")}。既定は \`${variants.$meta.default}\`。

## レイアウト（\`slide.type\`）
| type | 答える問い | フィールド | 向く / 避ける |
|---|---|---|---|
${layouts.layouts
  .map((l) => `| \`${l.id}\` | ${cell(l.answers)} | ${Object.entries(l.fields).map(([k, r]) => `\`${k}\` (${fieldRule(r)})`).join("<br>")} | ${cell(l.bestFor.join("、"))} / ${cell(l.avoid.join("、"))} |`)
  .join("\n")}

## Intent（\`slide.intent\`）
| intent | 問い | 既定レイアウト |
|---|---|---|
${arch.intents.map((i) => `| \`${i.id}\` | ${cell(i.question)} | ${i.defaultSemanticLayouts.map((x) => `\`${x}\``).join(", ")} |`).join("\n")}

## Archetype（\`slide.archetype\`、任意）
Archetype は構図の判断材料。描画の契約は \`slide.type\`。
| ID | intent | archetype | レイアウト候補 |
|---|---|---|---|
${arch.archetypes.map((a) => `| \`${a.id}\` | \`${a.intent}\` | ${cell(a.label)} | ${a.rendererHints.map((x) => `\`${x}\``).join(", ")} |`).join("\n")}

## 部品
| 部品 | 役割 | スライド | Web |
|---|---|---|---|
${components.components.map((c) => `| \`${c.id}\` | ${cell(c.purpose)} | \`${cell(c.slide)}\` | \`${cell(c.web)}\` |`).join("\n")}

## 品質ゲート（渡す前に検証）
${principles.qualityGate.map((g) => `- **${g.id}** — ${g.check}`).join("\n")}

## コマンド
\`\`\`bash
node generator/qa-deck.mjs <deck.json>                 # 構造QA
node generator/render-deck.mjs <deck.json> <out.pptx>  # 編集可能なPPTXを生成
npm start                                              # ドキュメントサイト（トークン・Webコンポーネント・スライド見本）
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
