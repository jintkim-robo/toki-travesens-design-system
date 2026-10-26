# Visual Grade（視覚回帰）

PPTXジェネレータの「描画して検査する」ループ。

```text
contracts/layouts.json の example × contracts/variants.json
  ↓ generator/build-gallery.mjs
編集可能な PPTX（variant ごとに1デッキ）
  ↓ LibreOffice
PDF
  ↓ Poppler (pdftoppm)
PNG
  ↓ grade/visual-grade.mjs
空白・破損・寸法・16:9・ベースラインからのずれ → HTML / JSON レポート
```

8 レイアウト × 3 variant = 24 枚を毎回描画する。

## ローカル実行

必要なもの: LibreOffice Impress、Poppler（`pdftoppm`）、ImageMagick（`identify` / `convert`）、Noto Sans CJK フォント。
Windows で揃っていない場合は CI（`.github/workflows/design-system.yml`）に任せる。

```bash
npm install
npm run slides:visual
```

出力: `grade/rendered/`、`grade/report.html`、`grade/report.json`、`grade/proposed-baseline.json`

## ベースライン

`grade/baseline.json` は、描画した各スライドの 32×18 グレースケール指紋。PNG そのものはコミットしない。
指紋はレンダラ（LibreOffice のバージョン・フォント）に依存するので、**CI と同じ環境で作ったものだけを採用する**。

意図した見た目の変更を受け入れる手順:

1. CI を走らせ、ログの `PROPOSED_BASELINE_START` 〜 `END` の間、または成果物の `grade/proposed-baseline.json` を取得する
2. 内容を確認して `grade/baseline.json` に置き換えてコミットする

CI が落ちる条件:
- 描画枚数が 8×3 に足りない
- 16:9 でない
- ほぼ単色（描画失敗）
- ベースラインから閾値（4%）以上ずれた
