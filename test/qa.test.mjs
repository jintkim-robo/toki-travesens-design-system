import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { validateDeck } from "../generator/lib/qa.mjs";

const flowDeck = (patch = {}) => ({
  meta: { title: "t" },
  slides: [
    { type: "cover", title: "表紙" },
    {
      type: "flow",
      title: "流れを示す",
      grid: { cols: 3, rows: 2 },
      nodes: [
        { id: "a", label: "取得する", col: 0, row: 0 },
        { id: "b", label: "登録する", col: 1, row: 0, status: "WIP" }
      ],
      edges: [{ from: "a", to: "b" }],
      ...patch
    }
  ]
});

test("同梱のサンプルデッキは不合格ゼロで警告もゼロ", () => {
  const deck = JSON.parse(fs.readFileSync(new URL("../generator/examples/sales-automation-flow.json", import.meta.url), "utf8"));
  const r = validateDeck(deck);
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.warnings, []);
});

test("未定義の status は不合格", () => {
  const r = validateDeck(flowDeck({ nodes: [{ id: "a", label: "x", col: 0, row: 0, status: "DONE" }, { id: "b", label: "y", col: 1, row: 0 }] }));
  assert.ok(r.errors.some((e) => e.includes('status "DONE"')));
});

test("存在しないノードを指す edge は不合格", () => {
  const r = validateDeck(flowDeck({ edges: [{ from: "a", to: "zzz" }] }));
  assert.ok(r.errors.some((e) => e.includes('"zzz"')));
});

test("grid の外にあるノードは不合格", () => {
  const r = validateDeck(flowDeck({ nodes: [{ id: "a", label: "x", col: 5, row: 0 }, { id: "b", label: "y", col: 1, row: 0 }] }));
  assert.ok(r.errors.some((e) => e.includes("grid(3x2) の外")));
});

test("同じセルのノードは重なり警告", () => {
  const r = validateDeck(flowDeck({ nodes: [{ id: "a", label: "x", col: 0, row: 0 }, { id: "b", label: "y", col: 0, row: 0 }] }));
  assert.ok(r.warnings.some((w) => w.includes("重なり")));
});

test("長すぎるラベルは折返しあふれ警告", () => {
  const r = validateDeck(flowDeck({ grid: { cols: 8, rows: 2 }, nodes: [{ id: "a", label: "とても長い名前の処理ステップを実行して結果を登録する", col: 0, row: 0 }, { id: "b", label: "y", col: 1, row: 0 }] }));
  assert.ok(r.warnings.some((w) => w.includes("あふれ")));
});

test("話題名だけの見出しは警告", () => {
  const r = validateDeck({ meta: { title: "t" }, slides: [{ type: "cover", title: "表紙" }, { type: "statement", title: "概要", body: "本文" }] });
  assert.ok(r.warnings.some((w) => w.includes("話題名")));
});

test("table の列数が合わない行は不合格", () => {
  const r = validateDeck({ meta: { title: "t" }, slides: [{ type: "cover", title: "表紙" }, { type: "table", title: "比べる", columns: ["a", "b"], rows: [["1"]] }] });
  assert.ok(r.errors.some((e) => e.includes("列数")));
});

test("未対応の type は不合格", () => {
  const r = validateDeck({ meta: { title: "t" }, slides: [{ type: "gantt", title: "x" }] });
  assert.ok(r.errors.some((e) => e.includes("未対応")));
});
