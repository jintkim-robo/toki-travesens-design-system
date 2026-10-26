import test from "node:test";
import assert from "node:assert/strict";
import { readJson } from "../scripts/lib/tokens.mjs";
import { validateDeck } from "../generator/lib/qa.mjs";
import { resolveVariant, loadTheme } from "../generator/lib/theme.mjs";

const layouts = readJson("contracts/layouts.json").layouts;
const variants = readJson("contracts/variants.json").variants;
const arch = readJson("contracts/archetypes.json");
const RENDERABLE = new Set(layouts.map((l) => l.id));

test("全レイアウトの example は全 variant で不合格・警告ゼロ（ギャラリーの前提）", () => {
  for (const v of variants) {
    const r = validateDeck({ meta: { title: "g", preset: v.id }, slides: layouts.map((l) => l.example) });
    assert.deepEqual(r.errors, [], v.id);
    assert.deepEqual(r.warnings, [], v.id);
  }
});

test("example の type はそれぞれのレイアウト id と一致する", () => {
  for (const l of layouts) assert.equal(l.example.type, l.id);
});

test("archetype の rendererHints と intent の既定レイアウトは、描画できるレイアウトだけを指す", () => {
  for (const a of arch.archetypes) for (const h of a.rendererHints) assert.ok(RENDERABLE.has(h), `${a.id}: ${h}`);
  for (const i of arch.intents) for (const h of i.defaultSemanticLayouts) assert.ok(RENDERABLE.has(h), `${i.id}: ${h}`);
});

test("archetype は 48 件で ID が重複しない", () => {
  const ids = arch.archetypes.map((a) => a.id);
  assert.equal(ids.length, 48);
  assert.equal(new Set(ids).size, 48);
});

test("variant の別名を解決でき、未指定は既定の core", () => {
  assert.equal(resolveVariant("manual").id, "travesens-ops");
  assert.equal(resolveVariant(undefined).id, "travesens-core");
  assert.equal(resolveVariant("nope").variant, null);
});

test("variant ごとにテーマの背景が切り替わる", () => {
  assert.equal(loadTheme({ preset: "travesens-core" }).t.bg, "F8FAF9");
  assert.equal(loadTheme({ preset: "travesens-ops" }).t.bg, "FFFFFF");
  assert.equal(loadTheme({ preset: "travesens-expo" }).v.coverAccent, "fan");
});

test("未定義の preset は不合格", () => {
  const r = validateDeck({ meta: { title: "t", preset: "robo-lab-core" }, slides: [{ type: "cover", title: "c" }] });
  assert.ok(r.errors.some((e) => e.includes("robo-lab-core")));
});

test("intent と archetype の矛盾は不合格、レイアウト不一致は警告", () => {
  const conflict = validateDeck({ meta: { title: "t" }, slides: [{ type: "cover", title: "c" }, { type: "statement", title: "言い切る", body: "b", intent: "compare", archetype: "01" }] });
  assert.ok(conflict.errors.some((e) => e.includes("矛盾")));
  const mismatch = validateDeck({ meta: { title: "t" }, slides: [{ type: "cover", title: "c" }, { type: "table", title: "並べる", columns: ["a", "b"], rows: [["1", "2"]], archetype: "01" }] });
  assert.ok(mismatch.warnings.some((w) => w.includes("archetype 01")));
});

test("条件ノードの折返しは警告", () => {
  const flow = structuredClone(layouts.find((l) => l.id === "flow").example);
  flow.nodes.find((n) => n.shape === "diamond").label = "結果は正しく反映されていますか？";
  const r = validateDeck({ meta: { title: "t" }, slides: [{ type: "cover", title: "c" }, flow] });
  assert.ok(r.warnings.some((w) => w.includes("条件ノード")));
});
