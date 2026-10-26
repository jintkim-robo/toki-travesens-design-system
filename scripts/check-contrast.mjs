#!/usr/bin/env node
// 文字色と背景色の組み合わせがWCAG AA（通常文字4.5 / 大きい文字3.0）を満たすか検査する
import { loadTokens, contrast, resolveRef } from "./lib/tokens.mjs";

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

// Web 用の意味トークン（light / dark それぞれ）
const { raw } = loadTokens();
for (const mode of ["light", "dark"]) {
  const w = Object.fromEntries(Object.entries(raw.web[mode]).filter(([k]) => !k.startsWith("$")).map(([k, v]) => [k, resolveRef(raw, v)]));
  PAIRS.push(
    [w.text, w.surface, 4.5, `[web ${mode}] 本文 / 背景`],
    [w.text, w["surface-raised"], 4.5, `[web ${mode}] 本文 / カード`],
    [w.text, w["surface-sunken"], 4.5, `[web ${mode}] 本文 / 沈んだ面`],
    [w["text-muted"], w.surface, 4.5, `[web ${mode}] 補足文 / 背景`],
    [w["text-muted"], w["surface-raised"], 4.5, `[web ${mode}] 補足文 / カード`],
    [w["text-subtle"], w.surface, 3.0, `[web ${mode}] プレースホルダ / 背景（大きい文字・非本質）`],
    [w["primary-text"], w["surface-raised"], 4.5, `[web ${mode}] リンク / カード`],
    [w["primary-text"], w["primary-subtle"], 4.5, `[web ${mode}] バッジ文字 / 淡い面`],
    [w["on-primary"], w["primary-strong"], 4.5, `[web ${mode}] ボタン文字`],
    [w["on-primary"], w["primary-hover"], 4.5, `[web ${mode}] ボタン文字（hover）`],
    [w["accent-text"], w["accent-subtle"], 4.5, `[web ${mode}] アクセントバッジ`],
    [w["text-inverse"], w["surface-inverse"], 4.5, `[web ${mode}] 反転面`],
    [w["success-text"], w["surface-raised"], 4.5, `[web ${mode}] 成功`],
    [w["warning-text"], w["surface-raised"], 4.5, `[web ${mode}] 警告`],
    [w["danger-text"], w["surface-raised"], 4.5, `[web ${mode}] エラー`],
    [w["info-text"], w["surface-raised"], 4.5, `[web ${mode}] 情報`],
    [w.focus, w.surface, 3.0, `[web ${mode}] フォーカスリング（UI 3:1）`],
    [w["border-strong"], w["surface-raised"], 3.0, `[web ${mode}] 入力欄の枠（UI 3:1）`]
  );
}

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
