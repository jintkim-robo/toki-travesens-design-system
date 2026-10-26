#!/usr/bin/env node
// src/css が参照する var(--toki-*) がすべて dist/css/tokens.css で定義されているか検査する
import fs from "node:fs";
import path from "node:path";
import { ROOT } from "./lib/tokens.mjs";

const tokens = fs.readFileSync(path.join(ROOT, "dist/css/tokens.css"), "utf8");
const defined = new Set([...tokens.matchAll(/(--toki-[a-z0-9-]+)\s*:/g)].map((m) => m[1]));

const files = [];
const walk = (dir) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (p.endsWith(".css")) files.push(p);
  }
};
walk(path.join(ROOT, "src/css"));

let missing = 0;
for (const f of files) {
  const css = fs.readFileSync(f, "utf8");
  const local = new Set([...css.matchAll(/(--[_a-z0-9-]+)\s*:/g)].map((m) => m[1]));
  for (const [, name] of css.matchAll(/var\((--toki-[a-z0-9-]+)/g)) {
    if (!defined.has(name) && !local.has(name)) {
      missing++;
      console.error(`FAIL  ${path.relative(ROOT, f)}: ${name} が未定義`);
    }
  }
}
if (missing) process.exit(1);
console.log(`PASS  ${files.length} CSS ファイルの参照はすべて定義済み（${defined.size} 変数）`);
