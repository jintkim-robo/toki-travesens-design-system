#!/bin/bash
# usage: video/run.sh [config.json]   TTS -> render -> phone-safe encode
#   config "format": "portrait" (720x1280, default) or "landscape" (1280x720). RVG_FORMAT=landscape overrides it
#   RVG_SILENT=1   no voice: subtitles only (when the TTS service can't be reached)
#   RVG_PREVIEW=1  one PNG per scene in video/build/preview/ (layout check, no encode)
set -e
PY=${PYTHON:-python3}
export PYTHONUTF8=1  # Windows の既定(cp932)ではなく UTF-8 で読み書きする
# PYTHON がパスなら、cd する前の場所を基準に絶対パスにする（空白を含むパスも可）
case $PY in
  */*)
    # Windows の venv は bin/ ではなく Scripts/ にできる
    if [ ! -x "$PY" ] && [ -x "${PY%bin/python}Scripts/python.exe" ]; then PY="${PY%bin/python}Scripts/python.exe"; fi
    case $PY in /*|?:*) ;; *) PY="$PWD/$PY";; esac
    PYCMD=("$PY");;
  *) PYCMD=($PY);;
esac
HERE=$(cd "$(dirname "$0")" && pwd)
# a config given as an argument is relative to where you ran the command
export RVG_CONFIG=$(realpath "${1:-${RVG_CONFIG:-$HERE/config.json}}")
cd "$HERE"
cfg() { "${PYCMD[@]}" -c "import json,os;c=json.load(open(os.environ['RVG_CONFIG'],encoding='utf-8'));print(c.get('$1','$2'))"; }
CDIR=$(dirname "$RVG_CONFIG"); OUT="$CDIR/$(cfg out out/video.mp4)"; SCRIPT="$CDIR/$(cfg script script.json)"
CFMT=$(cfg format portrait | tr A-Z a-z); FMT=$(echo "${RVG_FORMAT:-$CFMT}" | tr A-Z a-z)
# RVG_FORMAT different from the config's format: keep both videos (out/x.mp4 and out/x-landscape.mp4)
[ "$FMT" != "$CFMT" ] && OUT="${OUT%.*}-$FMT.${OUT##*.}"
mkdir -p "$(dirname "$OUT")" build
cp "$SCRIPT" build/script.json
TTS=tts.py; { [ -n "$RVG_SILENT" ] || [ -n "$RVG_PREVIEW" ]; } && TTS=tts_silent.py
(cd build && "${PYCMD[@]}" ../$TTS && "${PYCMD[@]}" ../render.py)
PV=preview; [ "$FMT" = landscape ] && PV=preview-landscape
[ -n "$RVG_PREVIEW" ] && { echo "preview: $(pwd)/build/$PV"; exit 0; }
# H.264 Main L3.1 / yuv420p / 720x1280 or 1280x720 / AAC / faststart = plays on iOS/Android/LINE/Slack
ffmpeg -y -loglevel error -i build/video.mp4 -i build/audio.m4a -c:v libx264 -profile:v main -level 3.1 -crf 21 -pix_fmt yuv420p -c:a aac -b:a 128k -shortest -movflags +faststart "$OUT"
cp build/subtitles.srt "${OUT%.*}.srt"
ffmpeg -y -loglevel error -ss 3 -i "$OUT" -frames:v 1 "${OUT%.*}-frame.png"
echo "done: $OUT"
