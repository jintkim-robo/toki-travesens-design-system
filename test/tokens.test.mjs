import test from "node:test";
import assert from "node:assert/strict";
import { loadTokens, resolveRef, contrast, hex } from "../scripts/lib/tokens.mjs";

test("参照 {palette.x} が解決される", () => {
  const { raw } = loadTokens();
  assert.equal(resolveRef(raw, "{palette.ink}"), "#17383C");
});

test("未定義の参照は例外", () => {
  const { raw } = loadTokens();
  assert.throws(() => resolveRef(raw, "{palette.nope}"), /未解決/);
});

test("既存デザインシステム v0.1 の7色が保たれている", () => {
  const { palette } = loadTokens();
  assert.equal(palette.aqua, "#5CC7CD");
  assert.equal(palette.pink, "#EB4579");
  assert.equal(palette.ink, "#17383C");
  assert.equal(palette["deep-teal"], "#16767D");
  assert.equal(palette.canvas, "#F8FAF9");
  assert.equal(palette.border, "#CCD9DC");
});

test("コントラスト計算: 黒/白は21:1", () => {
  assert.ok(Math.abs(contrast("#000000", "#FFFFFF") - 21) < 0.01);
});

test("Aqua は白背景で文字色として使えない（3:1未満）", () => {
  const { palette } = loadTokens();
  assert.ok(contrast(palette.aqua, palette.white) < 3);
});

test("hex は # を外して大文字化する", () => {
  assert.equal(hex("#5cc7cd"), "5CC7CD");
});
