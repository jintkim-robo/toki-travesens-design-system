#!/usr/bin/env node
// ドキュメントサイトを dist/docs/ に生成する。ページ自体がこのデザインシステムのCSSで組まれた見本になっている。
// 前提: npm run build（dist/css/toki-travesens.css）が済んでいること。
import fs from "node:fs";
import path from "node:path";
import { ROOT, readJson, loadTokens, resolveRef, contrast } from "./lib/tokens.mjs";

const OUT = path.join(ROOT, "dist", "docs");
const bundle = path.join(ROOT, "dist", "css", "toki-travesens.css");
if (!fs.existsSync(bundle)) {
  console.error("dist/css/toki-travesens.css がありません。先に `npm run build` を実行してください。");
  process.exit(1);
}

const { raw, palette, status } = loadTokens();
const core = readJson("tokens/core.json");
const layouts = readJson("contracts/layouts.json").layouts;
const variants = readJson("contracts/variants.json").variants;
const arch = readJson("contracts/archetypes.json");
const principles = readJson("contracts/principles.json");
const story = readJson("contracts/storytelling.json");
const pkg = readJson("package.json");

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const web = (mode) =>
  Object.fromEntries(Object.entries(raw.web[mode]).filter(([k]) => !k.startsWith("$")).map(([k, v]) => [k, resolveRef(raw, v)]));

// ---- 素材のコピー --------------------------------------------------------
fs.mkdirSync(path.join(OUT, "css"), { recursive: true });
fs.mkdirSync(path.join(OUT, "assets"), { recursive: true });
for (const f of ["toki-travesens.css", "fonts.css"]) fs.copyFileSync(path.join(ROOT, "dist/css", f), path.join(OUT, "css", f));
fs.copyFileSync(path.join(ROOT, "assets/logo/travesens-logo.png"), path.join(OUT, "assets/travesens-logo.png"));
const previewSrc = path.join(ROOT, "docs/preview");
const copyDir = (src, dst) => {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dst, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, e.name), d = path.join(dst, e.name);
    e.isDirectory() ? copyDir(s, d) : fs.copyFileSync(s, d);
  }
};
copyDir(previewSrc, path.join(OUT, "preview"));
const hasPreview = (rel) => fs.existsSync(path.join(previewSrc, rel));

// ---- セクション ----------------------------------------------------------
const swatches = Object.entries(raw.palette)
  .map(([k, v]) => {
    const onWhite = contrast(v.value, "#FFFFFF").toFixed(2);
    const onInk = contrast(v.value, palette.ink).toFixed(2);
    return `<div class="swatch">
      <div class="swatch__chip" style="background:${v.value}"></div>
      <div class="swatch__meta"><strong>${esc(v.name)}</strong> <code>${esc(v.value)}</code>
        <p class="toki-caption">${esc(v.role)}</p>
        <p class="toki-caption">白に対して ${onWhite}:1 / Ink に対して ${onInk}:1 · ${esc(v.origin)}</p></div>
    </div>`;
  })
  .join("\n");

const semanticRows = (() => {
  const l = web("light"), d = web("dark");
  return Object.keys(l)
    .filter((k) => k !== "shadow-rgb")
    .map((k) => `<tr><td><code>--toki-color-${k}</code></td>
      <td><span class="chip" style="background:${l[k]}"></span> <code>${l[k]}</code></td>
      <td><span class="chip" style="background:${d[k]}"></span> <code>${d[k]}</code></td></tr>`)
    .join("\n");
})();

const statusBadges = Object.entries(status)
  .filter(([k]) => !k.startsWith("$"))
  .map(([k, v]) => `<span class="toki-badge toki-badge--${k.toLowerCase()}">${esc(v.label)}</span> <span class="toki-caption">${esc(v.meaning)}</span>`)
  .join("<br>");

const typeRows = Object.entries(core.font.size)
  .map(([k, v]) => `<tr><td><code>--toki-text-${k}</code></td><td>${v.value}px / ${v.weight}</td><td><span style="font-size:var(--toki-text-${k});font-weight:var(--toki-text-${k}-weight);line-height:1.3">見出しで結論を書く Aa</span></td><td class="toki-caption">${esc(v.role)}</td></tr>`)
  .join("\n");

const spaceRow = Object.entries(core.space)
  .filter(([k]) => !k.startsWith("$") && k !== "0")
  .map(([k, v]) => `<div class="space"><div class="space__bar" style="width:${v}px"></div><code>space-${k}</code> <span class="toki-caption">${v}px</span></div>`)
  .join("");

const radiusRow = Object.entries(core.radius)
  .filter(([k]) => !k.startsWith("$"))
  .map(([k, v]) => `<div class="radius" style="border-radius:${Math.min(v, 40)}px"><code>${k}</code><span class="toki-caption">${v}px</span></div>`)
  .join("");

const layoutCards = layouts
  .map((l) => `<article class="toki-card">
    ${hasPreview(`layouts/${l.id}.png`) ? `<img class="shot" src="preview/layouts/${l.id}.png" alt="${esc(l.label)} のスライド見本" loading="lazy">` : ""}
    <span class="toki-badge toki-badge--eyebrow">${esc(l.id)}</span>
    <h3 class="toki-card__title">${esc(l.label)}</h3>
    <p class="toki-card__body">${esc(l.purpose)}</p>
    <p class="toki-caption">問い: ${esc(l.answers)}</p>
  </article>`)
  .join("\n");

const variantCards = variants
  .map((v) => `<article class="toki-card toki-card--accented">
    ${hasPreview(`variants/${v.id}.png`) ? `<img class="shot" src="preview/variants/${v.id}.png" alt="${esc(v.label)} の見本" loading="lazy">` : ""}
    <h3 class="toki-card__title">${esc(v.label)}</h3>
    <p class="toki-card__body">${esc(v.fit)}</p>
    <p class="toki-caption"><code>meta.preset: "${esc(v.id)}"</code> · ${esc(v.composition.density)} · 見出し×${v.composition.titleScale}</p>
  </article>`)
  .join("\n");

const intentRows = arch.intents
  .map((i) => `<tr><td><code>${esc(i.id)}</code></td><td>${esc(i.question)}</td><td>${arch.archetypes.filter((a) => a.intent === i.id).length}</td><td>${i.defaultSemanticLayouts.map((x) => `<code>${esc(x)}</code>`).join(" ")}</td></tr>`)
  .join("\n");

const html = `<!doctype html>
<html lang="ja" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>TOKI / TRAVESENS Design System</title>
<link rel="stylesheet" href="css/fonts.css">
<link rel="stylesheet" href="css/toki-travesens.css">
<style>
  /* ドキュメントページ専用のレイアウト。値はすべてトークンから取る。 */
  body { background: var(--toki-color-surface); }
  .site-header { position: sticky; top: 0; z-index: 10; background: var(--toki-color-surface-raised); border-bottom: var(--toki-border-hairline) solid var(--toki-color-border); }
  .site-header__inner { display: flex; align-items: center; gap: var(--toki-space-6); padding-block: var(--toki-space-3); flex-wrap: wrap; }
  .site-header img { height: 28px; width: auto; }
  .site-header nav { display: flex; gap: var(--toki-space-4); flex-wrap: wrap; font-size: var(--toki-text-body-sm); }
  .site-header nav a { text-decoration: none; }
  .site-header .spacer { flex: 1; }
  [data-theme="dark"] .site-header img { background: #FFFFFF; padding: 4px 6px; border-radius: var(--toki-radius-sm); }
  section { padding-block: var(--toki-space-12); border-bottom: var(--toki-border-hairline) solid var(--toki-color-border); }
  section > h2 { margin-bottom: var(--toki-space-2); }
  section > .toki-lead { margin-bottom: var(--toki-space-8); max-width: 60em; }
  .grid { display: grid; gap: var(--toki-space-6); grid-template-columns: repeat(auto-fit, minmax(min(300px, 100%), 1fr)); }
  .swatch { display: flex; gap: var(--toki-space-4); align-items: flex-start; }
  .swatch__chip { width: 72px; height: 72px; flex-shrink: 0; border: var(--toki-border-hairline) solid var(--toki-color-border); border-radius: var(--toki-radius-md); }
  .chip { display: inline-block; width: 1.1em; height: 1.1em; vertical-align: -0.2em; border: var(--toki-border-hairline) solid var(--toki-color-border); border-radius: var(--toki-radius-sm); }
  .space { display: flex; align-items: center; gap: var(--toki-space-3); margin-bottom: var(--toki-space-2); }
  .space__bar { height: 12px; background: var(--toki-color-accent-line); }
  .radius-row { display: flex; gap: var(--toki-space-4); flex-wrap: wrap; }
  .radius { width: 96px; height: 72px; display: grid; place-content: center; text-align: center; background: var(--toki-color-primary-subtle); border: var(--toki-border-hairline) solid var(--toki-color-primary); }
  .demo { display: flex; gap: var(--toki-space-3); flex-wrap: wrap; align-items: center; margin-bottom: var(--toki-space-4); }
  .shot { width: 100%; height: auto; border: var(--toki-border-hairline) solid var(--toki-color-border); margin-bottom: var(--toki-space-3); }
  .hero { padding-block: var(--toki-space-16); }
  .hero img { height: 64px; width: auto; margin-bottom: var(--toki-space-8); }
  .hero .bars { display: grid; gap: 6px; width: 220px; margin-block: var(--toki-space-6); }
  .hero .bars span { height: 8px; }
  pre { background: var(--toki-color-surface-sunken); padding: var(--toki-space-4); border-radius: var(--toki-radius-md); overflow-x: auto; font-size: var(--toki-text-body-sm); }
  .toki-card > .toki-badge { align-self: flex-start; }
  .muted-list li { color: var(--toki-color-text-muted); margin-bottom: var(--toki-space-2); }
</style>
</head>
<body>
<header class="site-header">
  <div class="toki-container site-header__inner">
    <img src="assets/travesens-logo.png" alt="TRAVESENS">
    <nav aria-label="目次">
      <a href="#tokens">トークン</a><a href="#type">文字</a><a href="#components">Webコンポーネント</a>
      <a href="#slides">スライド</a><a href="#story">ストーリー契約</a><a href="#usage">使い方</a>
    </nav>
    <span class="spacer"></span>
    <button class="toki-btn toki-btn--secondary toki-btn--sm" id="theme-toggle" type="button">ダーク表示</button>
  </div>
</header>

<main>
<div class="toki-container hero">
  <img src="assets/travesens-logo.png" alt="TRAVESENS">
  <p class="toki-eyebrow">TOKI / TRAVESENS Design System · v${esc(pkg.version)}</p>
  <h1 class="toki-heading">営業資料・運用図・マニュアル・Webページを、同じ文法でつくる</h1>
  <div class="bars" aria-hidden="true"><span style="background:var(--toki-pink)"></span><span style="background:var(--toki-aqua)"></span></div>
  <p class="toki-lead">デザイントークン、Web用CSSコンポーネント、編集可能なPPTXを生成するジェネレータ、AIエージェント向けのストーリー契約をひとつにまとめたもの。
  公式ブランド規定ではなく、<code>${esc(raw.$meta.source.split(" / ")[0])}</code> を基にした提案システム（${esc(raw.$meta.status)}）。</p>
  <div class="demo"><a class="toki-btn toki-btn--primary" href="#usage">使い方を見る</a><a class="toki-btn toki-btn--ghost" href="#slides">スライドの見本</a></div>
</div>

<section id="tokens"><div class="toki-container">
  <p class="toki-eyebrow">Tokens</p>
  <h2>白を基調に、深い文字色とターコイズ。ピンクは少量</h2>
  <p class="toki-lead">原色（palette）は役割を決めて使う。Aqua は白背景で 2.0:1 のため文字色にしない。用途はいつも意味トークン <code>--toki-color-*</code> を通す。</p>
  <div class="grid">${swatches}</div>
  <h3 style="margin-top:var(--toki-space-10)">意味トークン（ライト / ダーク）</h3>
  <p class="toki-caption">ダークは提案値。資料の基本は白基調。</p>
  <div class="toki-table-wrap"><table class="toki-table toki-table--zebra"><thead><tr><th>トークン</th><th>Light</th><th>Dark</th></tr></thead><tbody>${semanticRows}</tbody></table></div>
  <h3 style="margin-top:var(--toki-space-10)">ステータス</h3>
  <p>${statusBadges}</p>
  <h3 style="margin-top:var(--toki-space-10)">余白・角丸</h3>
  <div class="grid"><div>${spaceRow}</div><div class="radius-row">${radiusRow}</div></div>
</div></section>

<section id="type"><div class="toki-container">
  <p class="toki-eyebrow">Typography</p>
  <h2>Noto Sans JP。見出しは結論を短く、2行以内</h2>
  <p class="toki-lead">スライドの文字階層（見出し26–30pt／説明12–18pt／フロー11–14pt／補記8–10pt／出典7–8pt）を画面用に置き換えた尺度。</p>
  <div class="toki-table-wrap"><table class="toki-table"><thead><tr><th>トークン</th><th>値</th><th>見本</th><th>用途</th></tr></thead><tbody>${typeRows}</tbody></table></div>
</div></section>

<section id="components"><div class="toki-container">
  <p class="toki-eyebrow">Web components</p>
  <h2>ボタン・バッジ・カード・入力・表・アラート・工程</h2>
  <p class="toki-lead">クラスを付けるだけで使える、フレームワーク非依存のCSS。<code>dist/css/toki-travesens.css</code> 1枚に入っている。</p>

  <h3>Button</h3>
  <div class="demo">
    <button class="toki-btn toki-btn--primary">デモを依頼する</button>
    <button class="toki-btn toki-btn--secondary">資料をダウンロード</button>
    <button class="toki-btn toki-btn--ghost">詳しく見る</button>
    <button class="toki-btn toki-btn--danger">削除</button>
    <button class="toki-btn toki-btn--primary toki-btn--sm">小</button>
    <button class="toki-btn toki-btn--primary toki-btn--lg">大</button>
    <button class="toki-btn toki-btn--primary" disabled>無効</button>
  </div>

  <h3>Badge</h3>
  <div class="demo">
    <span class="toki-badge">既定</span><span class="toki-badge toki-badge--eyebrow">SYSTEM FLOW</span>
    <span class="toki-badge toki-badge--accent">EXPO</span><span class="toki-badge toki-badge--solid">確定</span>
    <span class="toki-badge toki-badge--outline">参考</span>
    <span class="toki-badge toki-badge--fin">FIN</span><span class="toki-badge toki-badge--wip">WIP</span>
    <span class="toki-badge toki-badge--yet">YET</span><span class="toki-badge toki-badge--tbc">要確認</span>
  </div>

  <h3>Card</h3>
  <div class="toki-card-grid" style="margin-bottom:var(--toki-space-8)">
    <article class="toki-card toki-card--accented"><span class="toki-eyebrow">01</span><h4 class="toki-card__title">システムフロー</h4><p class="toki-card__body">情報源・DB・連携方向を確認する。</p><div class="toki-card__footer"><span class="toki-badge toki-badge--fin">FIN</span><span class="toki-caption">S-01</span></div></article>
    <article class="toki-card"><span class="toki-eyebrow">02</span><h4 class="toki-card__title">オペレーションフロー</h4><p class="toki-card__body">誰が・いつ・何をするかを追う。</p><div class="toki-card__footer"><span class="toki-badge toki-badge--wip">WIP</span><span class="toki-caption">OP-00〜05</span></div></article>
    <article class="toki-card toki-card--sunken"><span class="toki-eyebrow">03</span><h4 class="toki-card__title">操作マニュアル</h4><p class="toki-card__body">工程ごとの具体的な手順を開く。</p><div class="toki-card__footer"><span class="toki-badge toki-badge--tbc">要確認</span></div></article>
    <article class="toki-card toki-card--inverse"><h4 class="toki-card__title">反転カード</h4><p>強調したい1枚だけに使う。</p></article>
  </div>

  <h3>Field</h3>
  <form class="grid" style="margin-bottom:var(--toki-space-8)" onsubmit="return false">
    <div class="toki-field"><label class="toki-field__label" for="f1" data-required>会社名</label><input class="toki-input" id="f1" placeholder="株式会社〇〇"><span class="toki-field__hint">名刺の表記どおりに入力</span></div>
    <div class="toki-field"><label class="toki-field__label" for="f2">区分</label><select class="toki-select" id="f2"><option>TRV</option><option>TE</option><option>行政</option></select></div>
    <div class="toki-field"><label class="toki-field__label" for="f3">メモ</label><textarea class="toki-textarea" id="f3" rows="3"></textarea><span class="toki-field__error">担当者が未確定です（要確認）</span></div>
  </form>

  <h3>Table</h3>
  <div class="toki-table-wrap" style="margin-bottom:var(--toki-space-8)"><table class="toki-table toki-table--hover">
    <thead><tr><th>担当</th><th>状況</th><th>次にやること</th><th data-numeric>残件</th></tr></thead>
    <tbody>
      <tr><td>取込担当</td><td><span class="toki-badge toki-badge--fin">FIN</span></td><td>週次取得</td><td data-numeric>0</td></tr>
      <tr><td>TOKI Claw</td><td><span class="toki-badge toki-badge--wip">WIP</span></td><td>3DB更新（Skill名は要確認）</td><td data-numeric>—</td></tr>
      <tr><td>結果確認担当</td><td><span class="toki-badge toki-badge--yet">YET</span></td><td>漏れ・重複を照合</td><td data-numeric>—</td></tr>
    </tbody></table></div>

  <h3>Alert</h3>
  <div class="toki-stack" style="margin-bottom:var(--toki-space-8)">
    <div class="toki-alert toki-alert--info" role="note"><div class="toki-alert__content"><strong class="toki-alert__title">情報</strong><span class="toki-alert__body">実線は資料に示された主手順、破線は計画・未確定の連携。</span></div></div>
    <div class="toki-alert toki-alert--success" role="status"><div class="toki-alert__content"><strong class="toki-alert__title">完了</strong><span class="toki-alert__body">3DBの更新と照合が終わりました。</span></div></div>
    <div class="toki-alert toki-alert--warning" role="status"><div class="toki-alert__content"><strong class="toki-alert__title">要確認</strong><span class="toki-alert__body">結果確認担当が未確定です。</span></div></div>
    <div class="toki-alert toki-alert--danger" role="alert"><div class="toki-alert__content"><strong class="toki-alert__title">エラー</strong><span class="toki-alert__body">関連付けに失敗したレコードがあります。</span></div></div>
  </div>

  <h3>Steps（操作マニュアル）</h3>
  <ol class="toki-steps" style="margin-bottom:var(--toki-space-8)">
    <li class="toki-step"><span class="toki-step__id">OP-02-01</span><span class="toki-step__title">週次取得</span><span class="toki-step__owner">取込担当（要確認）</span><span class="toki-step__body">Travesensから最新情報をダウンロードする。</span></li>
    <li class="toki-step"><span class="toki-step__id">OP-02-02</span><span class="toki-step__title">更新依頼</span><span class="toki-step__owner">取込担当（要確認）</span><span class="toki-step__body">Slackでシートを添付し、TOKI Clawに依頼する。</span></li>
    <li class="toki-step"><span class="toki-step__id">OP-02-03</span><span class="toki-step__title">3DB更新</span><span class="toki-step__owner">TOKI Claw</span><span class="toki-step__body">会社・人・案件を登録または更新する。</span></li>
  </ol>
  <ol class="toki-steps toki-steps--vertical">
    <li class="toki-step"><span class="toki-step__title">結果照合</span><span class="toki-step__body">漏れ・重複・関連付けを、元情報と更新結果で確認する。</span></li>
    <li class="toki-step"><span class="toki-step__title">完了／追加対応</span><span class="toki-step__body">正しければ完了。未反映は整理して追加対応を依頼する。</span></li>
  </ol>
</div></section>

<section id="slides"><div class="toki-container">
  <p class="toki-eyebrow">Slides</p>
  <h2>構造化JSONから、編集可能なPPTXを生成する</h2>
  <p class="toki-lead">${layouts.length} レイアウト × ${variants.length} variant。図形・文字・矢印はすべてネイティブ要素で、PowerPoint / Google Slides でそのまま直せる。</p>
  <h3>Variant</h3>
  <div class="grid" style="margin-bottom:var(--toki-space-10)">${variantCards}</div>
  <h3>レイアウト</h3>
  <div class="grid">${layoutCards}</div>
</div></section>

<section id="story"><div class="toki-container">
  <p class="toki-eyebrow">Story contract</p>
  <h2>見出しだけで筋が通る資料にする</h2>
  <p class="toki-lead">Robo Presentation OS の story-first 契約を継承。intent → archetype → レイアウトの順に決める。全文は <code>AGENTS.md</code>。</p>
  <ol class="toki-steps toki-steps--vertical" style="margin-bottom:var(--toki-space-10)">
    ${story.workflow.map((w) => `<li class="toki-step"><span class="toki-step__title">${esc(w.label)}</span><span class="toki-step__body">${esc(w.rule)}</span></li>`).join("")}
  </ol>
  <div class="toki-table-wrap" style="margin-bottom:var(--toki-space-10)"><table class="toki-table"><thead><tr><th>intent</th><th>問い</th><th>archetype数</th><th>既定レイアウト</th></tr></thead><tbody>${intentRows}</tbody></table></div>
  <div class="grid">
    <div><h3>ルール</h3><ul class="muted-list">${principles.rules.map((r) => `<li>${esc(r)}</li>`).join("")}</ul></div>
    <div><h3>品質ゲート</h3><ul class="muted-list">${principles.qualityGate.map((g) => `<li><strong>${esc(g.id)}</strong> — ${esc(g.check)}</li>`).join("")}</ul></div>
  </div>
</div></section>

<section id="usage"><div class="toki-container">
  <p class="toki-eyebrow">Usage</p>
  <h2>使い方</h2>
  <h3>Webページ</h3>
<pre><code>&lt;html lang="ja" data-theme="light"&gt;
&lt;link rel="stylesheet" href="dist/css/fonts.css"&gt;
&lt;link rel="stylesheet" href="dist/css/toki-travesens.css"&gt;

&lt;span class="toki-badge toki-badge--wip"&gt;WIP&lt;/span&gt;
&lt;button class="toki-btn toki-btn--primary"&gt;デモを依頼する&lt;/button&gt;</code></pre>
  <h3>スライド</h3>
<pre><code>npm run build
node generator/qa-deck.mjs my-deck.json
node generator/render-deck.mjs my-deck.json out.pptx</code></pre>
  <p class="toki-caption">${esc(raw.$meta.scope)}</p>
</div></section>
</main>

<script>
  // テーマ切替。保存はこの閲覧者のブラウザだけ。
  const root = document.documentElement, btn = document.getElementById("theme-toggle");
  const set = (t) => { root.dataset.theme = t; btn.textContent = t === "dark" ? "ライト表示" : "ダーク表示"; try { localStorage.setItem("toki-theme", t); } catch (e) {} };
  const q = new URLSearchParams(location.search).get("theme");
  if (q === "dark" || q === "light") set(q);
  else try { const saved = localStorage.getItem("toki-theme"); if (saved) set(saved); } catch (e) {}
  btn.addEventListener("click", () => set(root.dataset.theme === "dark" ? "light" : "dark"));
</script>
</body>
</html>
`;

fs.writeFileSync(path.join(OUT, "index.html"), html);
console.log(`WROTE dist/docs/index.html (${(Buffer.byteLength(html) / 1024).toFixed(1)} KB)`);
