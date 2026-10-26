<!-- GENERATED from contracts/*.json, taste/*.json and tokens/*.json by scripts/build-agents.mjs — 手で編集しない -->
# TOKI / TRAVESENS — 資料作成契約（AIエージェント向け）

営業資料・運用図・マニュアル向けの提案システム。公式ブランド規定ではない。
トークン version 0.2.0（proposed）。RCP Presentation OS の構造化ルールを継承し、TOKI / TRAVESENS の表現に置き換えたもの。公式ブランド規定ではない。

スライドは構造化JSON → `generator/render-deck.mjs` で編集可能なPPTXに、Webページは `dist/css/toki-travesens.css` のクラスで組む。
どちらも同じトークン・同じステータス語彙・同じ作法に従う。

## 継承（RCP Presentation OS）
- 読み手と、決めたいことを先に定める
- 1ページ1メッセージで、見出しを先につなぐ
- 事実・案・未確定を区別する
- 意味に合わせて構図を選び、描画後に検証する

## 置換（TOKI / TRAVESENS）
- 白を基調に、深い文字色（Ink）とターコイズ（Deep Teal / Aqua）を使う
- TRAVESENS の既存ロゴをそのまま使う（改変・再配色しない）
- ピンクは少量のアクセントに限定する
- 細い罫線・角形の処理箱・読みやすい日本語で統一する

## ルール
- 見出しは結論・判断を短く書く（26〜30pt、原則2行以内）。見出しだけ読んで筋が通ること。
- 色だけに意味を依存しない。状態は FIN / WIP / YET / 要確認 と文字でも示す。
- 明るい色面（Aqua など）には濃色文字（Ink）を使う。Aqua は文字色にしない。
- 実線＝資料に示された主手順。破線＝計画・補足案・未確定の連携。
- WIP の実線は、システムが稼働検証済みであることを示さない。
- 資料にない仕様・担当・名称は捏造せず「要確認」のまま残す。
- 数値・期日・実装状態には根拠（出典・算出根拠・明示的プレースホルダ）を付ける。
- 本文を縮小して詰め込まない。長ければ短文化するかページを分割する。
- 図の文字・矢印・図形は編集可能な要素として保持する（画像化しない）。
- ブランド資産は権利者に許可された利用範囲に限定する。

## Story-first ワークフロー
1. **Frame the decision** — Define the audience, decision or action, evidence boundary, and required output before slide design.
2. **Write the governing claim** — State the deck conclusion first, then write one conclusion-oriented headline per slide before drawing.
3. **Build the headline ledger** — For multi-slide decks, verify that headlines form a coherent argument and that peer slides use one consistent split.
4. **Choose intent and archetype** — Select the slide's communication intent first, then select a numbered archetype, then map it to the closest supported semantic layout.
5. **Apply semantic layout and brand grammar** — Use the semantic layout as the rendering contract and the TOKI / TRAVESENS variant as the visual grammar.
6. **Measure and verify** — Run structural QA, render the deck, and inspect overflow, collisions, hierarchy, consistency, and evidence traceability.

### 見出し
- One slide has one governing message.
- Prefer a complete claim with an explicit judgment or implication over a topic label.
- Keep evidence and judgment in the same headline when it remains readable.
- Use sentence-pattern variety across adjacent slides.
- Do not use the headline to count elements; use it to state what the elements mean.
- Move secondary evidence into the body before weakening the claim.
- 日本語の目安: 20〜40字、1行目 30字以内、最大2行。DS v0.1: 見出し26〜30pt、原則2行以内。結論・判断を短く書く。

避けること: topic-only headings / two disconnected claims joined only by punctuation / self-reference such as 'this slide' or 'this page' / ornamental slogans that cannot be proven by the body / invented numbers or unsourced precision

### ストーリーライン
- Headlines read alone should reconstruct the core argument.
- Adjacent slides should have an explicit logical bridge such as cause, consequence, contrast, or evidence.
- Sibling slides should share one segmentation logic and comparable granularity.
- Decision decks should identify the questions that require an explicit choice.
- The final decision slide should resolve decisions, owners or timing rather than merely summarize.

### 根拠
- Every material number needs a source, a stated calculation basis, or an explicit placeholder.
- Facts, assumptions, estimates, recommendations, and decisions must remain distinguishable.
- Each major clause in a headline should be supported by a visible body element.
- Do not fabricate screenshots, quotes, system output, customer names, or measured results.
- Unknown specs, owners, or names stay as 要確認; never invent them.

### 視覚文法
- 線 `solid`: 資料に示された主手順・稼働中の連携
- 線 `dashed`: 計画・補足案・未確定の連携（WIPの実線は稼働検証済みを意味しない）
- 線 `dotted`: 参照・境界・補助的な関係
- Choose axes before placing objects.
- Do not introduce a third visual axis into one diagram; split the view instead.
- Encode magnitude with proportional length, area, width, or weight when magnitude is part of the claim.
- Keep compared elements in stable positions whenever possible.
- Use color semantically and sparingly; brand variants remain the source of truth for actual colors.
- System diagrams and business flows must not mix semantics: system = data movement between systems; business flow = lanes are owners, horizontal is time.

## ステータス語彙
| ラベル | 意味 | 塗り | 文字 | Web クラス |
|---|---|---|---|---|
| FIN | 稼働・完了済み | `#617276` | `#FFFFFF` | `.toki-badge--fin` |
| WIP | 構築・検証中 | `#F2B544` | `#17383C` | `.toki-badge--wip` |
| YET | 未着手・予定 | `#8CCB6A` | `#17383C` | `.toki-badge--yet` |
| 要確認 | 仕様・担当・名称が未確定 | `#FFFFFF` | `#17383C` | `.toki-badge--tbc` |

## 図の意味づけ
- **システム図**: 要素＝システム・DB・中継データ。矢印＝情報移動。手動バッチ・Skill実行・自動連携を区別する。
- **業務フロー**: 縦＝担当、横＝時系列・工程。四角＝処理、ひし形＝条件、丸角＝開始／完了。
- **操作マニュアル**: 工程IDでフローと対応。実画面・クリック・成功条件・例外を書く。未知の画面は捏造しない。

## Variant（`meta.preset`）
| id | 用途 | 表情 |
|---|---|---|
| `travesens-core` | 営業資料・提案・社内共有。参照デッキ（営業自動化フロー v4）と同じ標準形。 | balanced / 見出し×1 / ヘッダー full |
| `travesens-ops` | 運用図・業務フロー・操作マニュアル。図の面積を優先し、ヘッダーを詰める。 | dense / 見出し×0.86 / ヘッダー compact |
| `travesens-expo` | 展示会・イベント・対外紹介。ロゴの扇形の配色（Aqua × Pink）を表紙と区切りにだけ使う。 | airy / 見出し×1.08 / ヘッダー full |

選び方: 社外に出す・展示会で投影する → travesens-expo。図・手順が主役で、担当者が手元で読む → travesens-ops。それ以外（提案・社内共有・レビュー） → travesens-core。既定は `travesens-core`。

## レイアウト（`slide.type`）
| type | 答える問い | フィールド | 向く / 避ける |
|---|---|---|---|
| `cover` | この資料は何のためのものか | `title` (string / 必須 / ≤40字)<br>`subtitle` (string / 任意 / ≤70字) | デッキの冒頭、単独で配る資料 / 根拠の詰め込み |
| `overview` | 全体はどう分かれ、各部は何を答えるか | `title` (string / 必須 / ≤40字)<br>`subtitle` (string / 任意 / ≤70字)<br>`cards` (array / 必須 / 2〜4件)<br>`strip` (object / 任意) | 資料の地図、3部構成の導入 / カードごとに粒度が違う分け方 |
| `statement` | このページで言い切ることは何か | `title` (string / 必須 / ≤40字)<br>`body` (string / 必須 / ≤120字)<br>`proof` (string / 任意 / ≤160字) | 判断の要約、原則の宣言 / 根拠のない標語 |
| `metrics` | 量で見ると何が言えるか | `title` (string / 必須 / ≤40字)<br>`metrics` (array / 必須 / 2〜4件) | 進捗・件数・期日の要約 / 出典のない数値、5個以上の数値 |
| `comparison` | どちらを選ぶと何が違うか | `title` (string / 必須 / ≤40字)<br>`columns` (array / 必須 / 2〜3件) | 方式比較、現状と案 / 列ごとに違う軸で書くこと |
| `process` | 何がどの順で進み、どこで完了か | `title` (string / 必須 / ≤40字)<br>`steps` (array / 必須 / 2〜6件) | 運用ループ、導入ステップ / 分岐の多い手順（flow を使う） |
| `table` | 誰が何を持ち、どこまで進んでいるか | `title` (string / 必須 / ≤40字)<br>`columns` (array / 必須 / 2〜5件)<br>`rows` (array / 必須 / 1〜8件) | 進捗共有、品質ゲート、担当表 / 9行以上（分割する） |
| `flow` | 情報・作業はどこからどこへ流れるか | `title` (string / 必須 / ≤40字)<br>`grid` (object / 必須)<br>`nodes` (array / 必須 / 2〜30件)<br>`edges` (array / 必須 / 1〜40件) | システム構成、担当別の業務フロー / システム図と業務フローの混在、25ノード以上（分割する） |

## Intent（`slide.intent`）
| intent | 問い | 既定レイアウト |
|---|---|---|
| `decide` | What should the audience decide, prioritize, or carry forward? | `cover`, `statement`, `metrics`, `comparison`, `overview` |
| `decompose` | What creates the total, loss, value, or outcome? | `metrics`, `process`, `flow`, `table` |
| `compare` | How do alternatives differ on a common basis? | `comparison`, `flow`, `table` |
| `change` | What changes while the frame of reference stays stable? | `comparison`, `metrics` |
| `relationship` | Where do entities sit and how are variables or groups related? | `metrics`, `comparison`, `flow` |
| `time` | How does work, governance, or value move over time? | `process`, `flow` |
| `map` | How is a system, organization, ecosystem, or value chain structured? | `flow`, `comparison`, `overview` |

## Archetype（`slide.archetype`、任意）
Archetype は構図の判断材料。描画の契約は `slide.type`。
| ID | intent | archetype | レイアウト候補 |
|---|---|---|---|
| `01` | `decide` | Section / navigation | `cover`, `statement` |
| `02` | `decide` | Executive decision summary | `statement`, `comparison` |
| `03` | `decide` | Decision close | `statement`, `process` |
| `04` | `decide` | Repeatable catalog | `overview`, `table`, `comparison` |
| `05` | `decide` | KPI timeline | `metrics`, `process` |
| `06` | `decide` | Priority bubble map | `comparison`, `metrics` |
| `07` | `decompose` | Waterfall bridge | `metrics`, `process` |
| `08` | `decompose` | Funnel loss | `process`, `metrics` |
| `09` | `decompose` | Value-chain economics | `process`, `flow` |
| `10` | `decompose` | Distribution cascade | `process`, `metrics` |
| `11` | `decompose` | Logic tree | `flow` |
| `12` | `decompose` | Formula driver tree | `flow`, `metrics` |
| `13` | `decompose` | Active vs waiting band | `metrics`, `comparison` |
| `46` | `decompose` | Vertical issue tree | `flow` |
| `14` | `compare` | Aligned small multiples | `comparison`, `metrics` |
| `15` | `compare` | Shared-process comparison | `comparison`, `process` |
| `16` | `compare` | Common-scale structure | `comparison` |
| `17` | `compare` | Mirrored flow | `flow`, `comparison`, `process` |
| `18` | `compare` | Mirrored organization | `comparison`, `flow` |
| `19` | `compare` | Risk footprint map | `comparison`, `metrics` |
| `45` | `compare` | Evidence-to-implication table | `table`, `comparison`, `statement` |
| `20` | `change` | Anchored before / after | `comparison` |
| `21` | `change` | Area recomposition | `comparison`, `metrics` |
| `22` | `change` | Assumption shift table | `table`, `comparison`, `statement` |
| `23` | `relationship` | Area-efficiency map | `metrics`, `comparison` |
| `24` | `relationship` | Quantitative area grid | `metrics`, `comparison` |
| `25` | `relationship` | Trajectory scatter | `metrics` |
| `26` | `relationship` | Cycle scatter | `metrics` |
| `27` | `relationship` | Reference-line scatter | `metrics` |
| `28` | `relationship` | Scatter small multiples + table | `metrics`, `comparison` |
| `29` | `relationship` | Interval scatter | `metrics` |
| `30` | `relationship` | Overlap / Venn | `flow`, `comparison` |
| `31` | `relationship` | Actual-to-forecast stacked area | `metrics` |
| `32` | `relationship` | Decision 2x2 | `comparison` |
| `33` | `relationship` | Lifecycle + policy | `process`, `comparison` |
| `34` | `relationship` | Complementary fit | `comparison`, `flow` |
| `35` | `time` | Horizon swimlanes | `flow`, `process` |
| `36` | `time` | Modular plan | `process` |
| `37` | `time` | Phase plan | `process` |
| `38` | `time` | Dual-level plan | `process`, `flow` |
| `39` | `time` | Governance handoffs | `flow`, `process` |
| `40` | `time` | Value / cash crossing | `process`, `flow` |
| `47` | `time` | Role swimlane flow | `flow`, `process` |
| `41` | `map` | Layered ecosystem map | `flow` |
| `42` | `map` | Value-chain coverage map | `flow`, `table`, `process` |
| `43` | `map` | Organization classification map | `flow` |
| `44` | `map` | Overview + detail zoom | `flow`, `comparison` |
| `48` | `map` | Stakeholder network | `flow` |

## 部品
| 部品 | 役割 | スライド | Web |
|---|---|---|---|
| `header-identity` | ロゴ＋縦罫＋「TOKI / TRAVESENS \| 日付 段階 ページ」。 | `frame()` | `.toki-logo / .toki-cobrand` |
| `section-tag` | S-01 SYSTEM FLOW のような工程ID＋英字ラベル。 | `slide.tag` | `.toki-eyebrow` |
| `numbered-card` | 01〜04の番号付きカード。左上に Aqua のバー。 | `overview.cards` | `.toki-card.toki-card--accented` |
| `status-badge` | FIN / WIP / YET / 要確認。 | `flow.nodes[].status` | `.toki-badge--fin / --wip / --yet / --tbc` |
| `flow-node` | 処理（四角）・DB（円柱）・文書・条件（ひし形）・開始／完了（丸角）。 | `flow.nodes[].shape` | `—` |
| `flow-edge` | 実線＝主手順、破線＝計画・未確定。 | `flow.edges[]` | `—` |
| `lane` | スイムレーン。縦＝担当。 | `flow.lanes[]` | `—` |
| `evidence-strip` | 資料構成・工程ID・出典を帯で示す。 | `overview.strip / note` | `.toki-alert--info` |
| `step` | 番号付き工程（担当・本文つき）。 | `process.steps` | `.toki-steps / .toki-step` |

## 品質ゲート（渡す前に検証）
- **STORY** — 見出しだけで全体の筋が通る。各ページの主張が図と一致する。
- **FLOW** — 担当・タイミング・分岐・合流・完了条件が追える。システムの矢印と区別できる。
- **EVIDENCE** — 数値・期日・実装状態に根拠がある。資料にない仕様は『要確認』のまま残す。
- **VISUAL** — 文字欠け・重なり・読みづらい改行・矢印の迷子がない。Google Slides 変換後も確認する。

## コマンド
```bash
node generator/qa-deck.mjs <deck.json>                 # 構造QA
node generator/render-deck.mjs <deck.json> <out.pptx>  # 編集可能なPPTXを生成
npm start                                              # ドキュメントサイト（トークン・Webコンポーネント・スライド見本）
```
