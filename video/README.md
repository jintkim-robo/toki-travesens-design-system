# 動画を作る（video/）

操作マニュアルや機能紹介を、TRAVESENS の見た目のまま動画（字幕＋日本語ナレーション）にします。縦長（9:16）と横長（16:9）を選べます。
画面は実画面のスクリーンショットを使い、マニュアルの青枠（押す場所）に自動でズームします。

- 描画は Python + Pillow で1コマずつ → ffmpeg で H.264。有料ツール・APIキー不要
- 色は `tokens/toki-travesens.json` から読むので、スライド・Web と同じ配色になります（Canvas 背景、Ink 文字、Deep Teal、Aqua は罫線・飾りのみ、Pink）
- ロゴは `assets/logo/travesens-logo.png` を改変せずに縮小だけして使います
- 元にしたのは [robo-video-generator](https://github.com/jintkim-robo/robo-video-generator)（MIT）。ライセンス表記は `LICENSE-robo-video-generator`

| 表紙 `title` | 工程 `flow` | まとめ `end` |
| --- | --- | --- |
| ![title](../docs/preview/video/title.png) | ![flow](../docs/preview/video/flow.png) | ![end](../docs/preview/video/end.png) |

横長（`"format": "landscape"`）では、説明を左、画面を右に大きく置きます。

| 表紙 | 工程 | 画面 | まとめ |
| --- | --- | --- | --- |
| ![title](../docs/preview/video/landscape/title.png) | ![flow](../docs/preview/video/landscape/flow.png) | ![shot](../docs/preview/video/landscape/shot.png) | ![end](../docs/preview/video/landscape/end.png) |

見本の台本は `examples/booking-arrangement.json`（マニュアル「予約手配方法」、17場面・約1分30秒）。画面キャプチャ（`shots/`）はリポジトリに含めません。

## セットアップ

```bash
# ffmpeg と日本語フォント（どちらか）
sudo apt install ffmpeg fonts-noto-cjk        # Linux
brew install ffmpeg                            # macOS（フォントはヒラギノを自動で使う）
python3 -m venv video/.venv && video/.venv/bin/pip install -r video/requirements.txt
```

フォントは `config.json` の `fonts` に並べた候補のうち、最初に見つかったものを使います。
Noto Sans JP を使いたいときは `video/fonts/NotoSansJP-Bold.ttf` と `NotoSansJP-Regular.ttf` を置いてください（`fonts/` はコミットしません）。

## 作り方

1. マニュアルの画面キャプチャを `video/shots/` に置く（`01.png`, `02.png` …）。`shots/` はコミットしません
2. 台本 JSON を書く（下の形式。見本は `examples/booking-arrangement.json`）
3. `config.json` の `script` と `out` を台本に合わせる（または別の config を作って引数で渡す）
4. 書き出す

```bash
RVG_PREVIEW=1 video/run.sh        # 場面ごとに1枚ずつ PNG（video/build/preview/）。数秒で配置を確認できる（横長は video/build/preview-landscape/）
PYTHON=video/.venv/bin/python video/run.sh   # 声つきで書き出し → video/out/*.mp4（＋字幕 .srt・サムネイル）
RVG_SILENT=1 video/run.sh         # 読み上げサービスにつながらないとき: 無音・字幕のみ
```

### 縦長と横長

`config.json` の `format` で選びます。台本はそのまま両方に使えます。

| `format` | サイズ | 向いている場所 |
| --- | --- | --- |
| `portrait`（既定） | 720×1280（9:16） | スマホ、LINE、Slack |
| `landscape` | 1280×720（16:9） | PC、会議の画面共有、YouTube |

```bash
video/run.sh video/config.landscape.json      # 横長の見本設定（out/booking-arrangement-landscape.mp4）
RVG_FORMAT=landscape video/run.sh             # 設定ファイルはそのまま、横長で書き出す（out/booking-arrangement-landscape.mp4。縦長の動画は上書きしない）
```

横長を 1920×1080 にしていないのは、マニュアルの画面キャプチャが幅650px前後で、大きくしてもぼやけるだけだからです。

字幕は1行ごとに音声を作り、その行の発話の長さに合わせて表示します（ズレにくい）。

## 台本の形式

場面（scene）の配列です。どの場面にも字幕行 `lines` を並べます。

```json
{
  "scene": "shot",
  "img": "01.png",
  "num": "1",
  "tag": "STEP 2 · 行程",
  "title": "ステータス更新を押す",
  "lines": [
    { "sub": "手配したいアイテムを開き" },
    { "sub": "ステータス更新を押します" }
  ]
}
```

- `sub`: 字幕1行（目安12〜13文字。長いと文字を小さくする）
- `tts`: 読み方（任意。英字の名前をカタカナで。例 `"TRAVESENSで"` → `"トラベセンスで"`）

| scene   | 項目                                                            | 使いどころ                               |
| ------- | --------------------------------------------------------------- | ---------------------------------------- |
| `title` | `title`, `subtitle`, `label`, `statuses`（バッジを → でつなぐ） | 表紙                                     |
| `flow`  | `title`, `rows`（`step` / `text` / `status`）, `label`, `note`  | 全体の流れ（3〜4行）                     |
| `step`  | `step`, `title`, `note`, `status`                               | STEP の区切り                            |
| `shot`  | `img`, `tag`, `title`, `num`, `box`                             | 実画面。全体を見せてから押す場所へズーム |
| `end`   | `rows`（`status` / `text`）, `label`, `note`                    | まとめ・ロゴ                             |

- `shot` のズーム先は、画像の中の青い枠（`#0000FF` 系の太線）を自動で探します。見つからない・広すぎるときは `box: [x0, y0, x1, y1]`（元画像のピクセル）で指定します
- 画像が無い場合はプレースホルダーを表示します（台本だけ先に確認できる）

## ステータスと色

`config.json` の `statuses` が、動画に出すバッジ（文字＋色）です。見本は TRAVESENS の手配ステータスです。

| key   | 表示     | 色                                                                   |
| ----- | -------- | -------------------------------------------------------------------- |
| `yet` | 要手配   | `{palette.pink}`                                                     |
| `wip` | 手配中   | `#C98A12`（WIP の黄 `#F2B544` は白地の文字に薄いため濃くした提案値） |
| `fin` | 手配済み | `#2E9664`（提案値）                                                  |

色は `{palette.xxx}` のトークン参照か `#RRGGBB` で書けます。色だけで意味を伝えず、必ず文字を併記します（デザインシステムの原則と同じ）。

## 出力

縦長 720×1280・横長 1280×720、H.264 Main L3.1、yuv420p、CRF 21、AAC 128k、`+faststart`（iPhone / Android / LINE / Slack で再生できる設定）。1分30秒で約7MB。

## テスト

```bash
python3 -m pytest video/tests     # 台本・設定・トークン参照の検査（ffmpeg・ネット不要）
```

## 注意

- edge-tts は Microsoft Edge の読み上げの **非公式** クライアントです。予告なく使えなくなることがあります。各サービスの規約に従ってください
- 実画面のキャプチャに顧客名・金額・メールアドレスなどが写る場合は、必ずぼかしてから使ってください（デモ用テナントの画面を推奨）
