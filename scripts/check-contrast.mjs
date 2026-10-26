#!/usr/bin/env node
// 文字色と背景色の組み合わせがWCAG AA（通常文字4.5 / 大きい文字3.0）を満たすか検査する
import { loadTokens, contrast } from "./lib/tokens.mjs";

const { palette: p, status } = loadTokens();

// [前景, 背景, 最低コントラスト, 用途]
const PAIRS = [
  [p.ink, p.canvas, 4.5, "本文 / 背景"],
  [p.ink, p.white, 4.5, "本文 / カード"],
  [p["deep-teal"], p.white, 4.5, "見出しラベル / カード"],
  [p["deep-teal"], p.canvas, 4.5, "見出しラベル / 背景"],
  [p.white, p["deep-teal"], 4.5, "表ヘッダー文字"],
  [p.muted, p.white, 4.5, "注記 / カード"],
  [p.muted, p.canvas, 4.5, "注記 / 背景"],
  [p.ink, p.aqua, 4.5, "Aqua面の上の文字（濃色文字を使う）"],
  [p.ink, p.mist, 4.5, "淡い面の上の文字"],
  [p.ink, p.surface, 4.5, "注記ボックス"],
  [p.white, p.pink, 3.0, "Pink面の上の大きい文字のみ"],
  ...Object.entries(status)
    .filter(([k]) => !k.startsWith("$"))
    .map(([k, v]) => [v.text, v.fill, 4.5, `ステータスバッジ ${k}`])
];

let failures = 0;
for (const [fg, bg, min, label] of PAIRS) {
  const ratio = contrast(fg, bg);
  const ok = ratio >= min;
  if (!ok) failures++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${ratio.toFixed(2).padStart(5)}:1 (min ${min})  ${label}  ${fg} on ${bg}`);
}

// 文字に使ってはいけない色の明示チェック（Aquaは白背景で3:1に届かない）
const aquaOnWhite = contrast(p.aqua, p.white);
console.log(`INFO  ${aquaOnWhite.toFixed(2).padStart(5)}:1  Aqua on White — 文字色禁止（装飾のみ）`);

if (failures) {
  console.error(`\n${failures} 件のコントラスト不合格`);
  process.exit(1);
}
console.log(`\nPASS  ${PAIRS.length} 組すべて合格`);
