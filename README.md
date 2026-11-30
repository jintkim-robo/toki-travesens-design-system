# TOKI / TRAVESENS Design System

TOKI / TRAVESENS の営業資料・運用図・マニュアル・Webページを、同じ見た目と同じ作法で作るためのデザインシステムです。
[Robo-Design-System](https://github.com/jintkim-robo/Robo-Design-System) と同じ構成を、TRAVESENS のトークンで組み直しています。

> 公式ブランド規定ではなく、営業資料向けの**提案システム**です（`tokens/toki-travesens.json` の `$meta.status = proposed`）。

| スライド（概要カード） | スライド（スイムレーン / ops） | 表紙（expo） |
|---|---|---|
| ![overview](docs/preview/layouts/overview.png) | ![flow](docs/preview/variants/travesens-ops.png) | ![expo](docs/preview/variants/travesens-expo.png) |

## 何が入っているか

| 層 | 中身 | 出力 |
|---|---|---|
| トークン | 色（palette・ステータス・Web用の意味トークン light/dark）、書体、文字サイズ、余白、角丸、動き、影 | `dist/css/tokens.css` / `dist/tokens.json` / `dist/tokens.js` |
| Web用CSS | base・utilities と 8 コンポーネント（button / badge / card / field / table / alert / logo / steps） | `dist/css/toki-travesens.css` |
| ドキュメントサイト | トークン・コンポーネント見本・スライド見本・ストーリー契約（ライト/ダーク切替） | `dist/docs/`（`npm start` → http://localhost:4173） |
| スライド | 構造化JSON → 編集可能なPPTX。8 レイアウト × 3 variant | `generator/render-deck.mjs` |
| 動画 | 台本JSON＋実画面キャプチャ → 縦長または横長の説明動画（字幕・ナレーション、マニュアルの押す場所へ自動ズーム） | `video/run.sh` → `video/out/*.mp4` |
| ストーリー契約 | story-first ワークフロー、intent 7種、archetype 48種、部品、taste | `contracts/` → `AGENTS.md` |
| 視覚回帰 | 24枚を LibreOffice で描画し、指紋でずれを検査 | `grade/`（CI で実行） |
| CI | テスト・ビルド・コントラスト・契約同期・QA・描画・視覚回帰 | `.github/workflows/design-system.yml` |

## クイックスタート

```bash
npm install
npm test        # ユニットテスト24件 + トークン/CSSビルド + CSS変数 + コントラスト51組 + 契約同期 + デッキQA
npm start       # ドキュメントサイト
```

### Webページで使う

```html
<html lang="ja" data-theme="light">
<link rel="stylesheet" href="dist/css/fonts.css">
<link rel="stylesheet" href="dist/css/toki-travesens.css">

<span class="toki-badge toki-badge--wip">WIP</span>
<button class="toki-btn toki-btn--primary">デモを依頼する</button>
<article class="toki-card toki-card--accented">…</article>
```

`data-theme` を省くと OS の設定に従ってライト/ダークが切り替わります。資料の基本は白基調なので、`light` 固定を推奨します。

### スライドを作る

```bash
node generator/qa-deck.mjs my-deck.json          # 構造QA（不合格は終了コード1）
node generator/render-deck.mjs my-deck.json out.pptx
```

デッキJSONの書き方は [`generator/examples/sales-automation-flow.json`](generator/examples/sales-automation-flow.json) と、
各レイアウトの `example`（[`contracts/layouts.json`](contracts/layouts.json)）を参照してください。AIエージェントには [`AGENTS.md`](AGENTS.md) を渡します。

| type | 使いどころ |
|---|---|
| `cover` | 表紙 |
| `overview` | 2〜4枚のカード＋資料構成の帯 |
| `statement` | 1つの主張と根拠 |
| `metrics` | 2〜4個の数値と意味 |
| `comparison` | 2〜3列の比較 |
| `process` | 最大6工程 |
| `table` | 担当表・進捗共有・品質ゲート |
| `flow` | システム図・業務フロー・スイムレーン（ノード、矢印、FIN/WIP/YET/要確認） |

| variant（`meta.preset`） | 用途 |
|---|---|
| `travesens-core`（既定） | 営業資料・提案・社内共有。参照デッキと同じ標準形 |
| `travesens-ops`（別名 `ops` / `manual`） | 運用図・業務フロー・操作マニュアル。ヘッダーを詰めて図を広く |
| `travesens-expo`（別名 `expo`） | 展示会・対外紹介。表紙と区切りにロゴ扇形の Aqua × Pink |

### 動画を作る

```bash
RVG_PREVIEW=1 video/run.sh   # 場面ごとの静止画で配置を確認（数秒）
video/run.sh                 # 声つきで書き出し（RVG_SILENT=1 で字幕のみ）
```

台本の書き方・セットアップ・ステータスの色は [`video/README.md`](video/README.md) を参照してください。

## デザイントークン

| 名前 | HEX | 役割 |
|---|---|---|
| Aqua | `#5CC7CD` | アクセント（罫線・バー・点）。**文字色にしない**（白背景で 2.0:1） |
| Pink | `#EB4579` | 補助アクセント。少量のみ |
| Ink | `#17383C` | 見出し・本文 |
| Deep Teal | `#16767D` | 見出しラベル・リンク・表ヘッダー・ボタン |
| Canvas | `#F8FAF9` | 背景 |
| Border | `#CCD9DC` | 罫線・区切り |

- 書体は Noto Sans JP（欧文は Noto Sans）。角丸は小さく（2〜8px）、pill はバッジとボタンだけに使います。
- ステータス `FIN`（稼働・完了）/ `WIP`（構築中）/ `YET`（未着手）/ `要確認`（未確定）は、スライドとWebで同じ語彙と色を使います。色だけに頼らず、必ず文字を併記します。
- ダークテーマ、FIN/WIP/YET の色、ロゴの最小サイズは提案値です（DS v0.1 に定義がないため）。

## 出自

- 見た目: `TOKI_TRAVESENS_Design_System_v0.1.pptx`（2026-10-08）の配色・文字階層・部品の意味づけ
- 構成と作法: [Robo-Design-System](https://github.com/jintkim-robo/Robo-Design-System)（Presentation OS、story-first 契約、archetype registry、視覚回帰）
- 参照デッキ: `261008_RL_TOKI_営業自動化フロー_v4.pptx`

## リポジトリ構成

```
tokens/        トークンの原本（core.json = 書体・余白など / toki-travesens.json = 色・ステータス・テーマ）
src/css/       Web用CSS（base / utilities / components）
contracts/     レイアウト・variant・storytelling・archetype・部品・原則（AGENTS.md の元）
taste/         variant を選ぶ目安
generator/     PPTXジェネレータ（renderers / QA / CLI / ギャラリー / サンプル）
video/         動画ジェネレータ（Python。台本JSON → 縦長/横長MP4、見本の台本・テスト）
grade/         視覚回帰（描画 → 指紋 → ベースライン比較）
scripts/       ビルド・検査・ドキュメント生成・静的サーバ
docs/preview/  README とドキュメントサイトで使う見本画像
assets/logo/   TRAVESENS ロゴ（改変禁止。LICENSE 参照）
test/          node:test のユニットテスト
```

## 既知の制約

- ロゴは元資料の PNG（780×181）。SVG 版が手に入れば差し替えます（`.toki-logo--brand` などの塗り替えは SVG 版でのみ効きます）。
- Google Slides に変換したときの崩れは未検証です。
- `docs/preview/` の画像は PowerPoint で描画したものです。CI の視覚回帰は LibreOffice で描画するので、細部の見え方は少し違います。
