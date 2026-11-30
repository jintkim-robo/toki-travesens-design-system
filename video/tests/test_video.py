"""Checks for the video tool that need no ffmpeg, TTS or network.

render.py runs its pipeline at import time, so it is never imported here: the tests parse it,
check the example scripts against the scenes it knows, and check config values against the tokens.
The end-to-end check is `RVG_PREVIEW=1 video/run.sh` (one PNG per scene), which CI also runs.
"""

import ast
import json
import re
from pathlib import Path

VIDEO = Path(__file__).resolve().parents[1]
ROOT = VIDEO.parent
CFG = json.loads((VIDEO / "config.json").read_text(encoding="utf-8"))
TOK = json.loads((ROOT / "tokens" / "toki-travesens.json").read_text(encoding="utf-8"))

# required keys per scene type (all scenes also need "lines")
SCENES = {
    "title": ["title"],
    "flow": ["title", "rows"],
    "step": ["step", "title"],
    "shot": ["img", "tag", "title"],
    "end": [],
}


def test_scripts_parse():
    for name in ["render.py", "tts.py", "tts_silent.py"]:
        ast.parse((VIDEO / name).read_text(encoding="utf-8"))


def test_render_knows_every_scene():
    src = (VIDEO / "render.py").read_text(encoding="utf-8")
    m = re.search(r"SC\s*=\s*dict\((.*?)\)", src, re.S)
    assert m, "scene table SC=dict(...) not found"
    known = set(re.findall(r"(\w+)\s*=\s*sc_", m.group(1)))
    assert known == set(SCENES)


def resolves(v):
    if isinstance(v, list):
        return len(v) == 3
    m = re.fullmatch(r"\{([\w-]+)\.([\w-]+)\}", v)
    if m:
        return m.group(2) in TOK.get(m.group(1), {})
    return re.fullmatch(r"#[0-9A-Fa-f]{6}", v) is not None


def test_config_colours_resolve():
    for key, st in CFG["statuses"].items():
        assert st["label"], key
        assert resolves(st["color"]), (key, st["color"])
    for key, v in CFG.get("colors", {}).items():
        assert resolves(v), (key, v)


def test_config_paths_exist():
    assert (VIDEO / CFG["tokens"]).exists()
    assert (VIDEO / CFG["logo"]).exists()
    assert (VIDEO / CFG["script"]).exists()


def test_examples_match_scenes():
    for path in sorted((VIDEO / "examples").glob("*.json")):
        script = json.loads(path.read_text(encoding="utf-8"))
        assert script, path
        for i, sc in enumerate(script):
            where = f"{path.name}[{i}]"
            assert sc["scene"] in SCENES, where
            for k in SCENES[sc["scene"]] + ["lines"]:
                assert k in sc, (where, k)
            assert sc["lines"] and all(l["sub"] for l in sc["lines"]), where
            used = (
                [sc.get("status")]
                + sc.get("statuses", [])
                + [r.get("status") for r in sc.get("rows", [])]
            )
            for s in filter(None, used):
                assert s in CFG["statuses"], (where, s)
            if "box" in sc:
                x0, y0, x1, y1 = sc["box"]
                assert x0 < x1 and y0 < y1, where


def test_formats():
    src = (VIDEO / "render.py").read_text(encoding="utf-8")
    assert '"portrait": (720, 1280)' in src and '"landscape": (1280, 720)' in src
    for path in sorted(VIDEO.glob("config*.json")):
        cfg = json.loads(path.read_text(encoding="utf-8"))
        assert cfg.get("format", "portrait") in ("portrait", "landscape"), path.name
        assert (VIDEO / cfg["script"]).exists(), path.name
