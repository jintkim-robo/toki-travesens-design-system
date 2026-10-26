#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

OUT="${1:-$ROOT/grade/rendered}"
rm -rf "$OUT"
mkdir -p "$OUT"

node generator/build-gallery.mjs

for pptx in generator/output/gallery/*.pptx; do
  name="$(basename "$pptx" .pptx)"
  work="$OUT/$name"
  mkdir -p "$work"

  libreoffice --headless --convert-to pdf --outdir "$work" "$pptx" >/tmp/toki-lo.txt 2>&1 || {
    cat /tmp/toki-lo.txt
    exit 1
  }

  pdf="$work/$name.pdf"
  test -s "$pdf"
  pdftoppm -png -r 96 "$pdf" "$work/slide" >/dev/null 2>&1
done

node grade/visual-grade.mjs "$OUT" "$ROOT/grade/baseline.json"
