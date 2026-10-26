#!/usr/bin/env node
// tokens + base + components + utilities を1枚の toki-travesens.css にまとめる。
// バンドラは使わない。デザイナーが開いて検索できる、読めるCSSのまま出力する。
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync, copyFileSync } from "node:fs";
import { join, basename } from "node:path";
import { ROOT } from "./lib/tokens.mjs";

const SRC = join(ROOT, "src", "css");
const COMPONENTS = join(SRC, "components");
const tokensPath = join(ROOT, "dist", "css", "tokens.css");
if (!existsSync(tokensPath)) {
  console.error("dist/css/tokens.css がありません。先に `npm run tokens` を実行してください。");
  process.exit(1);
}

const banner = `/*!
 * TOKI / TRAVESENS Design System
 * GENERATED FILE — 手で編集しない。原本は tokens/ と src/css/。再生成: npm run build
 *
 * 使い方:
 *   <html lang="ja">                     ライト（OSがダークならダーク）
 *   <html lang="ja" data-theme="light">  ライト固定（資料の基本は白基調）
 *   <html lang="ja" data-theme="dark">   ダーク固定
 */
`;

const parts = [banner, readFileSync(tokensPath, "utf8"), readFileSync(join(SRC, "base.css"), "utf8")];
const componentFiles = readdirSync(COMPONENTS).filter((f) => f.endsWith(".css")).sort();
for (const f of componentFiles) parts.push(readFileSync(join(COMPONENTS, f), "utf8"));
parts.push(readFileSync(join(SRC, "utilities.css"), "utf8"));

mkdirSync(join(ROOT, "dist", "css"), { recursive: true });
const out = parts.join("\n");
writeFileSync(join(ROOT, "dist", "css", "toki-travesens.css"), out, "utf8");
copyFileSync(join(SRC, "fonts.css"), join(ROOT, "dist", "css", "fonts.css"));

const kb = (Buffer.byteLength(out, "utf8") / 1024).toFixed(1);
console.log(`Bundled tokens + base + ${componentFiles.length} components + utilities -> dist/css/toki-travesens.css (${kb} KB)`);
console.log(`  components: ${componentFiles.map((f) => basename(f, ".css")).join(", ")}`);
