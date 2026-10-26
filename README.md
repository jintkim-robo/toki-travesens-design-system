# TOKI / TRAVESENS Design System

TOKI / TRAVESENS の営業資料・運用図・マニュアルを、同じ見た目と同じ作法で作るためのデザインシステムです。
デザイントークン（色・文字・余白）と、構造化JSONから**編集可能なPPTX**を生成するジェネレータでできています。

> これは公式ブランド規定ではなく、営業資料向けの**提案システム**です（`tokens/toki-travesens.json` の `$meta.status = proposed`）。

| 概要カード | システムフロー | 表 |
|---|---|---|
| ![overview](docs/preview/overview.png) | ![flow](docs/preview/flow.png) | ![table](docs/preview/table.png) |

## 出自

- 見た目: `TOKI_TRAVESENS_Design_System_v0.1.pptx`（2026-10-08）の配色・文字階層・部品の意味づけ
- 作法: [Robo Presentation OS](https://github.com/jintkim-robo/Robo-Design-System) の構造化ルール（1ページ1メッセージ、見出しで筋を通す、事実と案を区別する）
- 参照デッキ: `261008_RL_TOKI_営業自動化フロー_v4.pptx`（概要カードとシステムフローを再現）

## クイックスタート

```bash
npm install
npm test                      # ユニットテスト + トークン生成 + コントラスト + 契約同期 + デッキQA
npm run slides:build:example  # generator/output/sales-automation-flow.pptx を生成
```

自作デッキ:

```bash
node generator/qa-deck.mjs my-deck.json          # 構造QA（不合格は終了コード1）
node generator/render-deck.mjs my-deck.json out.pptx
```

## デザイントークン

| 名前 | HEX | 役割 |
|---|---|---|
| Aqua | `#5CC7CD` | アクセント（罫線・バー・点）。**文字色には使わない** |
| Pink | `#EB4579` | 補助アクセント。少量のみ |
| Ink | `#17383C` | 見出し・本文 |
| Deep Teal | `#16767D` | 見出しラベル・リンク・表ヘッダー |
| Canvas | `#F8FAF9` | 背景 |
| Border | `#CCD9DC` | 罫線・区切り |
| Muted / Mist / Surface | `#617276` / `#EAF6F5` / `#F0F5F5` | 注記・淡い面・沈んだ面 |

- 書体: Noto Sans JP（PPTX）/ Noto Sans CJK JP（元資料）。16:9、外周余白 0.5 inch。
- 文字階層: 見出し 26–30pt / 説明 12–18pt / フロー処理 11–14pt / 補記 8–10pt / 出典 7–8pt
- ステータス: `FIN` 稼働・完了 / `WIP` 構築中 / `YET` 未着手 / `要確認` 未確定。**色だけに頼らず文字を併記**。
  FIN/WIP/YET の色は参照デッキのバッジから起こした提案値です。
- ビルド成果物: `dist/tokens.json`、`dist/css/tokens.css`（`npm run build`）

コントラストは `npm run check:contrast` で検査します（WCAG AA。Aqua は白背景で 2.0:1 のため文字不可）。

## レイアウト（`slide.type`）

| type | 使いどころ |
|---|---|
| `cover` | 表紙 |
| `overview` | 2〜4枚のカード＋資料構成の帯 |
| `statement` | 1つの主張と根拠 |
| `process` | 最大6工程の横並び |
| `table` | 同じ軸での比較・担当表 |
| `flow` | システム図・業務フロー・スイムレーン（ノード、矢印、ステータスバッジ、レーン） |

入力契約は [`contracts/layouts.json`](contracts/layouts.json)、エージェント向けの生成済み指示は [`AGENTS.md`](AGENTS.md)。
`flow` の書き方は [`generator/examples/sales-automation-flow.json`](generator/examples/sales-automation-flow.json) を参照してください
（`grid` のセル座標に `nodes` を置き、`edges` でつなぐ。破線は `dashed: true`、L字経路の向きは `route: "v-first"`）。

## 品質ゲート

1. **STORY** 見出しだけで筋が通る
2. **FLOW** 担当・分岐・完了条件が追える。システムの矢印と区別できる
3. **EVIDENCE** 数値・期日・実装状態に根拠がある。資料にない仕様は「要確認」
4. **VISUAL** 文字欠け・重なり・矢印の迷子がない。**PowerPoint / Google Slides で開いて目視確認**する

`generator/lib/qa.mjs` は構造（必須項目、未定義status、存在しないノードへの矢印、セルの重なり、ラベルの折返しあふれ、話題名だけの見出し）を検査しますが、
描画後の見た目までは保証しません。

## リポジトリ構成

```
tokens/        デザイントークンの原本（toki-travesens.json）
contracts/     レイアウト契約・作成原則（AGENTS.md の元）
scripts/       トークンビルド・コントラスト検査・AGENTS.md生成
generator/     PPTXジェネレータ（renderers / QA / CLI / サンプルデッキ）
assets/logo/   TRAVESENS ロゴ（改変禁止。LICENSE 参照）
test/          node:test によるユニットテスト
```

## 既知の制約

- ロゴは元資料の PNG（780×181）をそのまま使用。SVG の原本が見つかれば差し替える。
- スライド2「進捗共有」のような素の表は、このシステムの `table` で置き換えられる想定（未適用）。
- Google Slides 変換後の崩れは未検証。
