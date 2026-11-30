# TOKI / TRAVESENS video renderer.
# Derived from robo-video-generator (MIT, (c) 2026 Robo Co-op; see video/LICENSE-robo-video-generator).
# Colours come from tokens/toki-travesens.json, so the video follows the same palette as the slides and web CSS.
#
# Reads build/script.json + build/durs.json (from tts.py or tts_silent.py) in the current directory and writes
# video.mp4, audio.m4a and subtitles.srt there. With RVG_PREVIEW=1 it writes one PNG per scene to preview/ (landscape: preview-landscape/) instead.
import json, math, os, re, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

CFG_PATH = os.path.abspath(os.environ.get("RVG_CONFIG", "config.json"))
CFG = json.load(open(CFG_PATH, encoding="utf-8"))
BASE = os.path.dirname(CFG_PATH)


def P(p):
    return os.path.join(BASE, os.path.expanduser(p))


# format: "portrait" 720x1280 (9:16, phones / LINE / Slack) or "landscape" 1280x720 (16:9, PC / slides / YouTube).
# 1280x720 rather than 1920x1080 because manual screenshots are ~650px wide: a bigger frame only enlarges blur.
FORMAT = (os.environ.get("RVG_FORMAT") or CFG.get("format", "portrait")).lower()
SIZES = {"portrait": (720, 1280), "landscape": (1280, 720)}
if FORMAT not in SIZES:
    sys.exit(f'format must be "portrait" or "landscape", got "{FORMAT}"')
W, H = SIZES[FORMAT]
LAND = W > H
FPS = 30

# ---------- tokens ----------
TOK = json.load(
    open(P(CFG.get("tokens", "../tokens/toki-travesens.json")), encoding="utf-8")
)


def hexrgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i : i + 2], 16) for i in (0, 2, 4))


def resolve(v):
    """'{palette.pink}' / '#EB4579' / [r,g,b] -> (r,g,b)"""
    if isinstance(v, (list, tuple)):
        return tuple(v)
    m = re.fullmatch(r"\{([\w-]+)\.([\w-]+)\}", v)
    if m:
        node = TOK[m.group(1)][m.group(2)]
        return resolve(node["value"] if isinstance(node, dict) else node)
    return hexrgb(v)


pal = {k: resolve(v["value"]) for k, v in TOK["palette"].items() if isinstance(v, dict)}
# roles (tokens/toki-travesens.json "theme")
C = dict(
    bg=pal["canvas"],
    surface=pal["white"],
    sunken=pal["surface"],
    text=pal["ink"],
    muted=pal["muted"],
    border=pal["border"],
    primary=pal["deep-teal"],
    accent=pal["aqua"],
    accent2=pal["pink"],
    onprimary=pal["white"],
)
C.update({k: resolve(v) for k, v in CFG.get("colors", {}).items()})
# app statuses shown as badges (label + colour; never colour alone)
ST = {k: (v["label"], resolve(v["color"])) for k, v in CFG.get("statuses", {}).items()}
R = dict(sm=4, md=8, lg=12, pill=999)  # core.json: small radii; pill only for badges


# ---------- fonts ----------
def pick(cands):
    for c in cands if isinstance(cands, list) else [cands]:
        if os.path.exists(P(c)):
            return P(c)
    raise SystemExit(f"font not found: {cands} (see video/README.md)")


FB, FR = pick(CFG["fonts"]["bold"]), pick(CFG["fonts"]["regular"])
_fc = {}


def F(sz, bold=True):
    k = (sz, bold)
    if k not in _fc:
        _fc[k] = ImageFont.truetype(FB if bold else FR, sz, index=0)
    return _fc[k]


# ---------- assets ----------
def png(path, w):
    im = Image.open(P(path)).convert(
        "RGBA"
    )  # logo is used unmodified (LICENSE): resize only
    return im.resize((w, int(im.height * w / im.width)), Image.LANCZOS)


LOGO = png(CFG.get("logo", "../assets/logo/travesens-logo.png"), 440)
LOGO_S = png(CFG.get("logo", "../assets/logo/travesens-logo.png"), 300)


def ease(t):  # approx cubic-bezier(0.16,1,0.3,1)
    t = min(max(t, 0), 1)
    return 1 - (1 - t) ** 4


def lerp(a, b, t):
    return a + (b - a) * t


def a(c, al):
    return tuple(c[:3]) + (int(255 * max(0, min(1, al))),)


# ---------- timeline ----------
S = json.load(open("script.json", encoding="utf-8"))
T = json.load(open("durs.json"))
LG, SP, XF = 0.12, 0.30, 0.35  # gap between lines, pad at scene end, crossfade
SUB, AUD, dur, t = [], [], [], 0.0
for i, sc in enumerate(S):
    t0 = t
    for j, l in enumerate(sc["lines"]):
        SUB.append((t, t + T[i][j], l["sub"].rstrip("、。")))
        AUD.append((t, f"a{i}_{j}.wav"))
        t += T[i][j] + LG
    t += SP - LG
    dur.append(t - t0)
starts = np.cumsum([0] + dur[:-1])
TOTAL = sum(dur)

# ---------- background: canvas + soft drifting aqua / pink / teal glows + faint grid ----------
BW, BH = W // 4, H // 4
yy, xx = np.mgrid[0:BH, 0:BW].astype(np.float32)


def background(t):
    img = np.zeros((BH, BW, 3), np.float32)
    img[:] = C["bg"]
    for col, cx, cy, r, ph in [
        (C["accent"], 0.2, 0.2, 130, 0),
        (C["primary"], 0.85, 0.7, 105, 2),
        (C["accent2"], 0.3, 0.95, 75, 4),
    ]:
        x = BW * (cx + 0.08 * math.sin(t * 0.5 + ph))
        y = BH * (cy + 0.05 * math.cos(t * 0.4 + ph))
        g = np.exp(-((xx - x) ** 2 + (yy - y) ** 2) / (2 * r * r))[..., None] * 0.12
        img = img * (1 - g) + np.array(col, np.float32) * g
    return (
        Image.fromarray(img.clip(0, 255).astype(np.uint8))
        .resize((W, H), Image.BILINEAR)
        .convert("RGBA")
    )


GRID = Image.new("RGBA", (W, H + 48), (0, 0, 0, 0))
_gd = ImageDraw.Draw(GRID)
for x in range(0, W, 48):
    _gd.line([(x, 0), (x, H + 48)], fill=a(C["text"], 0.04))
for y in range(0, H + 48, 48):
    _gd.line([(0, y), (W, y)], fill=a(C["text"], 0.04))


# ---------- drawing helpers ----------
def rr(d, box, r, fill=None, outline=None, w=2):
    d.rounded_rectangle(box, radius=r, fill=fill, outline=outline, width=w)


def tw(d, s, f):
    b = d.textbbox((0, 0), s, font=f)
    return b[2] - b[0]


def ctext(d, y, s, f, fill, x=None):
    x = W // 2 if x is None else x
    b = d.textbbox((0, 0), s, font=f)
    d.text((x - (b[2] - b[0]) // 2 - b[0], y), s, font=f, fill=fill)


def wrap(d, s, f, maxw):
    """Japanese has no spaces: break by character, keeping brackets with their words where possible."""
    nostart = "ーっゃゅょッャュョ」』）、。！？・"  # never start a line with these (kinsoku)
    lines, cur = [], ""
    for ch in s:
        if tw(d, cur + ch, f) > maxw and cur:
            if ch in nostart and len(cur) > 1:
                lines.append(cur[:-1])
                cur = cur[-1] + ch
            else:
                lines.append(cur)
                cur = ch
        else:
            cur += ch
    return lines + [cur] if cur else lines


def label(d, y, s, col=None, x=None):
    """Pill label, centred (x=None) or starting at x."""
    col = col or C["primary"]
    f = F(26)
    w = tw(d, s, f) + 44
    x0 = W // 2 - w // 2 if x is None else x
    rr(d, (x0, y - 4, x0 + w, y + 44), R["pill"], fill=a(col, 0.10), outline=a(col, 0.9))
    ctext(d, y + 1, s, f, col, x0 + w // 2)


def badge(d, x, y, key, al=1, f=None, cx=False):
    s, col = ST[key]
    f = f or F(28)
    b = d.textbbox((0, 0), s, font=f)
    w = b[2] - b[0] + 40
    if cx:
        x = x - w // 2
    rr(d, (x, y, x + w, y + 50), R["pill"], fill=a(col, 0.14 * al), outline=a(col, al))
    d.text((x + 20, y + 25 - (b[3] + b[1]) // 2), s, font=f, fill=a(col, al))
    return w


def badge_w(d, key, f):
    return tw(d, ST[key][0], f) + 40


def card(L, d, box, al):
    x0, y0, x1, y1 = (int(v) for v in box)
    m = 24
    sh = Image.new("RGBA", (x1 - x0 + 2 * m, y1 - y0 + 2 * m), (0, 0, 0, 0))
    ImageDraw.Draw(sh).rounded_rectangle(
        (m, m + 8, m + x1 - x0, m + y1 - y0 + 8), R["lg"], fill=a(C["text"], 0.16 * al)
    )
    L.alpha_composite(sh.filter(ImageFilter.GaussianBlur(10)), (max(x0 - m, 0), max(y0 - m, 0)))
    rr(d, (x0, y0, x1, y1), R["lg"], fill=a(C["surface"], al), outline=a(C["border"], al), w=2)


def window_dots(d, x, y, al):
    for k, cc in enumerate([C["accent2"], C["border"], C["accent"]]):
        d.ellipse((x + k * 22, y, x + 12 + k * 22, y + 12), fill=a(cc, al))


def num_bubble(d, cx, cy, n, al, r=34):
    """Step number, like the manual's ①②③."""
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=a(C["primary"], al))
    n = str(n)
    ctext(d, cy - int(r * 0.7), n, F(int(r * (1.18 if len(n) < 2 else 1.0))), a(C["onprimary"], al), cx)


# Layout per format. Portrait stacks everything; landscape puts text beside the screenshot.
if LAND:
    LY = dict(
        title=dict(logo=(440, 96), label=244, title=304, title_f=64, sub=396, sub_f=30, badges=466),
        flow=dict(label=56, title=104, title_f=48, top=200, h=270, note=500),
        step=dict(bar=196, step=216, title=286, note=386, badge=452),
        end=dict(label=70, row0=146, row_h=82, logo=446, note=532),
        sub=dict(y=H - 100, h=72, f=(36, 32)),
    )
else:
    LY = dict(
        title=dict(logo=(440, 300), label=470, title=560, title_f=68, sub=660, sub_f=32, badges=800),
        flow=dict(label=170, title=240, title_f=56, top=380, h=170, note=None),
        step=dict(bar=370, step=400, title=480, note=600, badge=700),
        end=dict(label=250, row0=360, row_h=120, logo=780, note=880),
        sub=dict(y=1130, h=84, f=(44, 38)),
    )


# ---------- scenes (lt = local time, dd = scene duration) ----------
def sc_title(L, lt, d, sc, dd):
    ly = LY["title"]
    p = ease(lt / 0.9)
    v = LOGO.copy()
    v.putalpha(v.getchannel("A").point(lambda x: int(x * p)))
    L.alpha_composite(v, (W // 2 - v.width // 2, ly["logo"][1] + int((1 - p) * 30)))
    q = ease((lt - 0.4) / 0.8)
    if sc.get("label"):
        label(d, ly["label"], sc["label"])
    ctext(d, ly["title"] + int((1 - q) * 20), sc["title"], F(ly["title_f"]), a(C["text"], q))
    if sc.get("subtitle"):
        ctext(d, ly["sub"] + int((1 - q) * 20), sc["subtitle"], F(ly["sub_f"], False), a(C["muted"], q))
    keys = sc.get("statuses", [])
    if keys:  # status flow: badge -> badge -> badge
        f = F(28)
        ws = [badge_w(d, k, f) for k in keys]
        gap = 54
        x = W // 2 - (sum(ws) + gap * (len(ws) - 1)) // 2
        for k, key in enumerate(keys):
            r = ease((lt - 0.9 - k * 0.35) / 0.5)
            if r > 0:
                badge(d, x, ly["badges"], key, r, f)
                if k < len(keys) - 1:
                    ctext(d, ly["badges"] + 2, "→", F(32), a(C["muted"], r), x + ws[k] + gap // 2)
            x += ws[k] + gap


def sc_flow(L, lt, d, sc, dd):
    ly = LY["flow"]
    label(d, ly["label"], sc.get("label", "FLOW"))
    ctext(d, ly["title"], sc["title"], F(ly["title_f"]), C["text"])
    rows = sc["rows"]
    n = len(rows)
    for i, row in enumerate(rows):
        p = ease((lt - 0.2 - i * 0.6) / 0.7)
        if p <= 0:
            continue
        col = ST[row["status"]][1] if row.get("status") else C["accent"]
        if LAND:  # side by side, left to right
            gap, mx = 28, 64
            cw = (W - 2 * mx - gap * (n - 1)) // n
            x, y = mx + i * (cw + gap), ly["top"] + int((1 - p) * 40)
            card(L, d, (x, y, x + cw, y + ly["h"]), p)
            rr(d, (x, y, x + cw, y + 10), R["sm"], fill=a(col, p))
            d.text((x + 28, y + 34), row.get("step", ""), font=F(26), fill=a(C["primary"], p))
            for k, ln in enumerate(wrap(d, row["text"], F(28), cw - 48)[:2]):
                d.text((x + 28, y + 78 + k * 44), ln, font=F(28), fill=a(C["text"], p))
            if row.get("status"):
                badge(d, x + 28, y + ly["h"] - 72, row["status"], p, F(24))
            if i < n - 1:
                ctext(d, y + ly["h"] // 2 - 20, "›", F(40), a(C["muted"], p), x + cw + gap // 2)
        else:  # stacked, top to bottom
            y = ly["top"] + i * 210 + int((1 - p) * 40)
            card(L, d, (70, y, W - 70, y + ly["h"]), p)
            rr(d, (70, y, 82, y + ly["h"]), R["sm"], fill=a(col, p))
            d.text((110, y + 26), row.get("step", ""), font=F(28), fill=a(C["primary"], p))
            d.text((110, y + 70), row["text"], font=F(38), fill=a(C["text"], p))
            if row.get("status"):
                f = F(24)
                badge(d, W - 110 - badge_w(d, row["status"], f), y + 30, row["status"], p, f)
    if sc.get("note"):
        q = ease((lt - 0.4 - n * 0.6) / 0.6)
        y = ly["note"] if ly["note"] is not None else ly["top"] + n * 210 + 10
        ctext(d, y, sc["note"], F(26, False), a(C["muted"], q))


def sc_step(L, lt, d, sc, dd):
    ly = LY["step"]
    p = ease(lt / 0.7)
    rr(d, (W // 2 - 60, ly["bar"], W // 2 + 60, ly["bar"] + 6), R["pill"], fill=a(C["accent"], p))
    ctext(d, ly["step"] + int((1 - p) * 30), sc["step"], F(40), a(C["primary"], p))
    ctext(d, ly["title"] + int((1 - p) * 30), sc["title"], F(60), a(C["text"], p))
    q = ease((lt - 0.5) / 0.6)
    if sc.get("note"):
        ctext(d, ly["note"], sc["note"], F(30, False), a(C["muted"], q))
    if sc.get("status"):
        badge(d, W // 2, ly["badge"], sc["status"], q, F(34), cx=True)


SHOT = {}
# screenshot area (inner size) per format: portrait = full width under the title, landscape = right of the text panel
SHOT_MAX = (786, 488) if LAND else (W - 2 * 24 - 2 * 12, 752)


def focus_box(src, sc):
    """Manuals mark each click with a blue box: find it so the camera can push in on it.
    A script "box": [x0,y0,x1,y1] (source pixels) overrides the detection."""
    if sc.get("box"):
        return sc["box"]
    px = np.asarray(src.convert("RGB")).astype(int)
    m = (px[..., 2] > 200) & (px[..., 0] < 40) & (px[..., 1] < 70)
    rows = np.nonzero(m.sum(1) > 25)[0]
    cols = np.nonzero(m.sum(0) > 15)[0]
    if len(rows) == 0 or len(cols) == 0:
        return None
    return [int(cols.min()), int(rows.min()), int(cols.max()), int(rows.max())]


def load_shot(sc):
    if sc["img"] not in SHOT:
        fp = P(os.path.join(CFG.get("shots_dir", "shots"), sc["img"]))
        if os.path.exists(fp):
            src = Image.open(fp).convert("RGB")
        else:  # placeholder when the screenshot is missing (shots/ is not committed)
            src = Image.new("RGB", (644, 360), C["sunken"])
            ImageDraw.Draw(src).text((40, 160), "screenshot: " + sc["img"], font=F(30, False), fill=C["muted"])
        k = min(SHOT_MAX[0] / src.width, SHOT_MAX[1] / src.height)
        bx = focus_box(src, sc)
        SHOT[sc["img"]] = (
            src.resize((int(src.width * k), int(src.height * k)), Image.LANCZOS),
            [v * k for v in bx] if bx else None,
        )
    return SHOT[sc["img"]]


def sc_shot(L, lt, d, sc, dd):
    im, bx = load_shot(sc)
    vw, vh = im.size
    p = ease(lt / 0.8)
    if LAND:  # text panel on the left, screenshot on the right
        px0, pw = 56, 340
        label(d, 112, sc["tag"], x=px0)
        y = 200
        if sc.get("num"):
            num_bubble(d, px0 + 36, y + 36, sc["num"], p, 36)
            y += 104
        for ln in wrap(d, sc["title"], F(38), pw):
            d.text((px0, y), ln, font=F(38), fill=C["text"])
            y += 56
        ax0, ax1, ay0, ay1 = 426, W - 40, 40, H - 132
        cw, ch = vw + 24, vh + 48
        fx0 = ax0 + (ax1 - ax0 - cw) // 2
        top = ay0 + (ay1 - ay0 - ch) // 2
    else:  # title on top, screenshot full width
        label(d, 150, sc["tag"])
        ctext(d, 220, sc["title"], F(46), C["text"])
        cw, ch = vw + 24, vh + 48
        fx0 = (W - cw) // 2
        top = 300 + max(0, (1100 - 300 - ch) // 2)
    fy0 = top + int((1 - p) * 50)
    fx1, fy1 = fx0 + cw, fy0 + ch
    card(L, d, (fx0, fy0, fx1, fy1), p)
    window_dots(d, fx0 + 18, fy0 + 12, 0.8 * p)
    vx0, vy0 = fx0 + 12, fy0 + 36
    k = ease(min(max((lt / dd - 0.22) / 0.5, 0), 1))  # show the whole screen first, then push in on the click
    if bx:
        bw, bh = bx[2] - bx[0], bx[3] - bx[1]
        zt = max(1.0, min(1.9, vw / (bw * 1.2 + 40), vh / (bh * 1.2 + 40)))
        fcx, fcy = (bx[0] + bx[2]) / 2, (bx[1] + bx[3]) / 2
    else:
        zt, fcx, fcy = 1.04, vw / 2, vh / 2
    z = lerp(1.0, zt, k)
    sw, shh = vw / z, vh / z
    cx = min(max(lerp(vw / 2, fcx, k) - sw / 2, 0), vw - sw)
    cy = min(max(lerp(vh / 2, fcy, k) - shh / 2, 0), vh - shh)
    crop = im.crop((int(cx), int(cy), int(cx + sw), int(cy + shh))).resize((vw, vh), Image.BICUBIC).convert("RGBA")
    m = Image.new("L", (vw, vh), 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, vw, vh), R["md"], fill=int(255 * p))
    crop.putalpha(m)
    L.alpha_composite(crop, (vx0, vy0))
    if sc.get("num") and not LAND:
        num_bubble(d, fx1 - 22, fy0 - 8, sc["num"], p)


def sc_end(L, lt, d, sc, dd):
    ly = LY["end"]
    label(d, ly["label"], sc.get("label", "まとめ"))
    rows = sc.get("rows", [])
    f = F(30)
    bw = max([badge_w(d, r["status"], F(26)) for r in rows] + [0])
    tw_ = max([tw(d, r["text"], f) for r in rows] + [0])
    x0 = (W - (bw + 30 + tw_)) // 2 if LAND else 70  # landscape: centre the block
    for i, row in enumerate(rows):
        p = ease((lt - 0.2 - i * 0.4) / 0.6)
        if p <= 0:
            continue
        y = ly["row0"] + i * ly["row_h"]
        badge(d, x0, y, row["status"], p, F(26))
        d.text((x0 + (bw + 30 if LAND else 180), y + 6), row["text"], font=f, fill=a(C["text"], p))
    q = ease((lt - 1.4) / 0.8)
    v = LOGO_S.copy()
    v.putalpha(v.getchannel("A").point(lambda x: int(x * q)))
    L.alpha_composite(v, (W // 2 - v.width // 2, ly["logo"]))
    if sc.get("note"):
        ctext(d, ly["note"], sc["note"], F(28, False), a(C["muted"], q))


SC = dict(title=sc_title, flow=sc_flow, step=sc_step, shot=sc_shot, end=sc_end)


def scene_layer(i, t):
    lt = t - starts[i]
    L = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(L)
    sc = S[i]
    SC[sc["scene"]](L, lt, d, sc, dur[i])
    zoom = (
        1 if sc["scene"] == "shot" else 1 + 0.03 * (lt / dur[i])
    )  # subtle push-in (not on screenshots: keeps UI text sharp)
    if zoom != 1:
        nw, nh = int(W * zoom), int(H * zoom)
        L = L.resize((nw, nh), Image.BILINEAR).crop(
            ((nw - W) // 2, (nh - H) // 2, (nw - W) // 2 + W, (nh - H) // 2 + H)
        )
    return L


def draw_sub(L, t):
    ly = LY["sub"]
    for a0, a1, s in SUB:
        if a0 <= t < a1:
            d = ImageDraw.Draw(L)
            f = F(ly["f"][0] if len(s) <= 12 else ly["f"][1])
            b = d.textbbox((0, 0), s, font=f)
            w = b[2] - b[0] + 56
            y = ly["y"]
            rr(d, (W // 2 - w // 2, y, W // 2 + w // 2, y + ly["h"]), R["pill"],
               fill=a(C["text"], 0.92), outline=a(C["accent"], 0.6))
            ctext(d, y + ly["h"] // 2 - (b[3] + b[1]) // 2, s, f, C["onprimary"])


def frame(t, only=None):
    bg = background(t)
    off = int(t * 12) % 48
    bg.alpha_composite(GRID.crop((0, off, W, off + H)))
    i = only if only is not None else int(np.searchsorted(starts, t, side="right") - 1)
    lay = scene_layer(i, t)
    if only is None:
        if (
            i + 1 < len(S) and t > starts[i + 1] - XF
        ):  # fade out into the next scene (blend over the shared background)
            k = (t - (starts[i + 1] - XF)) / XF
            lay.putalpha(lay.getchannel("A").point(lambda v, k=k: int(v * (1 - k))))
        if i > 0 and t - starts[i] < XF:
            k = (t - starts[i]) / XF
            lay.putalpha(lay.getchannel("A").point(lambda v, k=k: int(v * k)))
    bg.alpha_composite(lay)
    draw_sub(bg, t)
    return bg.convert("RGB")


if os.environ.get(
    "RVG_PREVIEW"
):  # one still per scene, near its end: quick layout check without encoding
    PV = "preview" if FORMAT == "portrait" else "preview-landscape"
    os.makedirs(PV, exist_ok=True)
    for i in range(len(S)):
        frame(starts[i] + dur[i] * 0.85, only=i).save(
            f"{PV}/{i:02}-{S[i]['scene']}.png"
        )
    print("preview:", len(S), "scenes")
    raise SystemExit


def ts(x):
    return f"{int(x // 3600):02}:{int(x % 3600 // 60):02}:{int(x % 60):02},{int(x * 1000 % 1000):03}"


with open("subtitles.srt", "w", encoding="utf-8") as srt:
    for k, (a0, a1, s) in enumerate(SUB):
        srt.write(f"{k + 1}\n{ts(a0)} --> {ts(a1)}\n{s}\n\n")
N = int(TOTAL * FPS)
ff = subprocess.Popen(
    [
        "ffmpeg",
        "-y",
        "-loglevel",
        "error",
        "-f",
        "rawvideo",
        "-pix_fmt",
        "rgb24",
        "-s",
        f"{W}x{H}",
        "-r",
        str(FPS),
        "-i",
        "-",
        "-c:v",
        "libx264",
        "-preset",
        "medium",
        "-crf",
        "20",
        "-pix_fmt",
        "yuv420p",
        "video.mp4",
    ],
    stdin=subprocess.PIPE,
)
for n in range(N):
    ff.stdin.write(frame(n / FPS).tobytes())
    if n % 300 == 0:
        print(n, N, flush=True)
ff.stdin.close()
ff.wait()

inp, fc = [], ""
for k, (t0, f) in enumerate(AUD):
    inp += ["-i", f]
    fc += f"[{k}:a]adelay={int(t0 * 1000)}:all=1[d{k}];"
fc += (
    "".join(f"[d{k}]" for k in range(len(AUD)))
    + f"amix=inputs={len(AUD)}:normalize=0,apad=whole_dur={TOTAL}[a]"
)
subprocess.run(
    [
        "ffmpeg",
        "-y",
        "-loglevel",
        "error",
        *inp,
        "-filter_complex",
        fc,
        "-map",
        "[a]",
        "-ar",
        "44100",
        "-c:a",
        "aac",
        "-b:a",
        "128k",
        "audio.m4a",
    ],
    check=True,
)
print("total", TOTAL)
