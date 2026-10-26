// スライド type ごとの描画。すべて編集可能なネイティブ要素（図形・テキスト・表）で出力する。
const W = 13.333;
const M = 0.5; // 外周余白
const CW = W - M * 2; // コンテンツ幅
const FOOT_Y = 6.98;

const str = (v) => String(v ?? "");

function text(slide, theme, value, opts) {
  slide.addText(value, { fontFace: theme.font, margin: 0, color: theme.t.text, ...opts });
}

function titleSize(title, scale = 1) {
  const n = str(title).length;
  return Math.round((n <= 28 ? 28 : n <= 36 ? 24 : 22) * Math.min(scale, n <= 28 ? 1.08 : 1));
}

// 共通フレーム（ロゴ・見出し・罫線・フッター）。コンテンツ開始Yを返す。
function frame({ pptx, slide, spec, index, theme, meta }) {
  slide.background = { color: theme.t.bg };
  const compact = theme.v.header === "compact";
  const dy = compact ? -0.12 : 0; // ops variant はヘッダーを詰めて図の面積を確保する
  const logoH = compact ? 0.34 : 0.44;
  const logoW = logoH * theme.logoRatio;
  slide.addImage({ path: theme.logo, x: M, y: 0.3, w: logoW, h: logoH, altText: "TRAVESENS" });
  slide.addShape(pptx.ShapeType.line, { x: M + logoW + 0.22, y: 0.32, w: 0, h: 0.4, line: { color: theme.t.border, width: 0.75 } });
  const page = String(index + 1).padStart(2, "0");
  text(slide, theme, `TOKI / TRAVESENS  |  ${meta.date ?? ""} ${meta.stage ?? ""} ${page}`.replace(/\s+/g, " ").trim(), {
    x: M + logoW + 0.4, y: compact ? 0.34 : 0.38, w: 7, h: 0.26, fontSize: 9, color: theme.t["text-muted"]
  });

  text(slide, theme, str(spec.title), {
    x: M, y: 0.92 + dy, w: CW, h: 0.8, fontSize: titleSize(spec.title, theme.v.titleScale), bold: true, valign: "middle", fit: "shrink"
  });

  let top = 1.95 + dy;
  if (spec.tag) {
    text(slide, theme, [
      { text: str(spec.tag.id), options: { bold: true, color: theme.t.primary, fontSize: 11 } },
      { text: `   ${str(spec.tag.label)}`, options: { color: theme.t["text-muted"], fontSize: 10, charSpacing: 1 } }
    ], { x: M, y: 1.76 + dy, w: 8, h: 0.26 });
    top = 2.12 + dy;
  } else if (spec.subtitle) {
    text(slide, theme, str(spec.subtitle), { x: M, y: 1.78 + dy, w: CW, h: 0.36, fontSize: 14, color: theme.t["text-muted"], fit: "shrink" });
    slide.addShape(pptx.ShapeType.line, { x: M, y: 2.24 + dy, w: CW, h: 0, line: { color: theme.v.rule, width: 1.25 } });
    top = 2.5 + dy;
  }

  slide.addShape(pptx.ShapeType.line, { x: M, y: FOOT_Y, w: CW, h: 0, line: { color: theme.t.border, width: 0.75 } });
  const note = spec.note ?? spec.source;
  if (note) text(slide, theme, str(note), { x: M, y: 7.04, w: 9.2, h: 0.2, fontSize: 7.5, color: theme.t["text-muted"], fit: "shrink" });
  slide.addShape(pptx.ShapeType.line, { x: 10.0, y: 7.14, w: 0.55, h: 0, line: { color: theme.v.footerAccent, width: 1.5 } });
  text(slide, theme, "TOKI / TRAVESENS", { x: 10.65, y: 7.04, w: 1.6, h: 0.2, fontSize: 7.5, color: theme.t["text-muted"], align: "right" });
  text(slide, theme, page, { x: 12.33, y: 7.04, w: 0.5, h: 0.2, fontSize: 7.5, color: theme.t["text-muted"], align: "right" });
  return top;
}

function card(pptx, slide, theme, x, y, w, h) {
  slide.addShape(pptx.ShapeType.rect, { x, y, w, h, fill: { color: theme.t.surface }, line: { color: theme.t.border, width: 0.75 } });
}

function dot(pptx, slide, theme, x, y, d = 0.11) {
  slide.addShape(pptx.ShapeType.ellipse, { x, y, w: d, h: d, fill: { color: theme.t.accent }, line: { color: theme.t.accent, width: 0.5 } });
}

// 表紙のアクセント罫。expo はロゴ扇形の下2本（Pink・Aqua）と同じ配色の二重罫。
function coverAccent(pptx, slide, theme, x, y) {
  if (theme.v.coverAccent === "fan") {
    slide.addShape(pptx.ShapeType.rect, { x, y: y - 0.05, w: 3.2, h: 0.09, fill: { color: theme.c.pink }, line: { color: theme.c.pink, width: 0 } });
    slide.addShape(pptx.ShapeType.rect, { x, y: y + 0.07, w: 3.2, h: 0.09, fill: { color: theme.c.aqua }, line: { color: theme.c.aqua, width: 0 } });
    return;
  }
  const color = theme.v.coverAccent === "teal" ? theme.c["deep-teal"] : theme.c.aqua;
  slide.addShape(pptx.ShapeType.line, { x, y, w: 3.2, h: 0, line: { color, width: 3 } });
}

export function renderCover(ctx) {
  const { pptx, slide, spec, theme, meta } = ctx;
  slide.background = { color: theme.t.bg };
  const logoH = 0.9;
  slide.addImage({ path: theme.logo, x: 0.8, y: 0.8, w: logoH * theme.logoRatio, h: logoH, altText: "TRAVESENS" });
  text(slide, theme, str(spec.title), { x: 0.8, y: 2.5, w: 11.4, h: 1.5, fontSize: Math.round((str(spec.title).length > 28 ? 34 : 40) * theme.v.titleScale), bold: true, valign: "middle", fit: "shrink" });
  if (spec.subtitle) text(slide, theme, str(spec.subtitle), { x: 0.8, y: 4.15, w: 10.5, h: 0.6, fontSize: 18, color: theme.t["text-muted"], fit: "shrink" });
  coverAccent(pptx, slide, theme, 0.8, 5.2);
  text(slide, theme, `TOKI / TRAVESENS  |  ${meta.date ?? ""} ${meta.stage ?? ""}`.trim(), { x: 0.8, y: 5.45, w: 8, h: 0.3, fontSize: 11, color: theme.t["text-muted"] });
  if (meta.author) text(slide, theme, str(meta.author), { x: 0.8, y: 5.8, w: 8, h: 0.3, fontSize: 11, color: theme.t["text-muted"] });
}

export function renderOverview(ctx) {
  const { pptx, slide, spec, theme } = ctx;
  const top = frame(ctx);
  const cards = spec.cards;
  const hasStrip = Boolean(spec.strip);
  const bottom = hasStrip ? 5.55 : 6.75;
  const gap = 0.28;
  const w = (CW - gap * (cards.length - 1)) / cards.length;
  cards.forEach((c, i) => {
    const x = M + i * (w + gap);
    const h = bottom - top;
    card(pptx, slide, theme, x, top, w, h);
    slide.addShape(pptx.ShapeType.rect, { x, y: top, w: 0.09, h: 0.62, fill: { color: theme.t.accent }, line: { color: theme.t.accent, width: 0 } });
    text(slide, theme, str(c.no ?? String(i + 1).padStart(2, "0")), { x: x + 0.3, y: top + 0.1, w: 0.7, h: 0.42, fontSize: 20, bold: true, color: theme.t.primary, valign: "middle" });
    text(slide, theme, str(c.title), { x: x + 1.0, y: top + 0.1, w: w - 1.15, h: 0.42, fontSize: 20, bold: true, valign: "middle", fit: "shrink" });
    if (c.lead) text(slide, theme, str(c.lead), { x: x + 0.25, y: top + 0.85, w: w - 0.5, h: 0.5, fontSize: 14, bold: true, color: theme.t.primary, align: "center", valign: "middle", fit: "shrink" });
    slide.addShape(pptx.ShapeType.line, { x: x + 0.25, y: top + 1.5, w: w - 0.5, h: 0, line: { color: theme.t.border, width: 0.75 } });
    const rowH = Math.min(0.46, (h - 1.7) / Math.max(1, (c.points ?? []).length));
    (c.points ?? []).forEach((p, j) => {
      const y = top + 1.68 + j * rowH;
      dot(pptx, slide, theme, x + 0.3, y + rowH / 2 - 0.055);
      text(slide, theme, str(p), { x: x + 0.55, y, w: w - 0.8, h: rowH, fontSize: 12, valign: "middle", fit: "shrink" });
    });
  });
  if (hasStrip) {
    const sy = 5.8, sh = 0.9;
    slide.addShape(pptx.ShapeType.rect, { x: M, y: sy, w: CW, h: sh, fill: { color: theme.t.surface }, line: { color: theme.t.accent, width: 1 } });
    slide.addShape(pptx.ShapeType.rect, { x: M, y: sy, w: 2.45, h: 0.42, fill: { color: theme.t.primary }, line: { color: theme.t.primary, width: 0 } });
    text(slide, theme, str(spec.strip.label), { x: M, y: sy, w: 2.45, h: 0.42, fontSize: 12, bold: true, color: theme.t["text-inverse"], align: "center", valign: "middle" });
    const items = spec.strip.items ?? [];
    const iw = (CW - 2.6) / Math.max(1, items.length);
    items.forEach((it, i) => {
      const x = M + 2.6 + i * iw;
      if (i > 0) slide.addShape(pptx.ShapeType.line, { x: x - 0.1, y: sy + 0.18, w: 0, h: sh - 0.36, line: { color: theme.t.border, width: 0.75 } });
      dot(pptx, slide, theme, x + 0.05, sy + 0.2, 0.1);
      text(slide, theme, [
        { text: str(it.id), options: { bold: true, color: theme.t.primary, fontSize: 11, breakLine: true } },
        { text: str(it.text), options: { fontSize: 10.5 } }
      ], { x: x + 0.25, y: sy + 0.1, w: iw - 0.4, h: sh - 0.2, valign: "middle", fit: "shrink" });
    });
    if (spec.strip.caption) text(slide, theme, str(spec.strip.caption), { x: M + 0.15, y: sy + 0.5, w: 2.2, h: 0.34, fontSize: 9.5, valign: "middle", fit: "shrink" });
  }
}

export function renderStatement(ctx) {
  const { pptx, slide, spec, theme } = ctx;
  const top = frame(ctx);
  const h = 6.6 - top;
  card(pptx, slide, theme, M, top, 7.6, h);
  slide.addShape(pptx.ShapeType.rect, { x: M, y: top, w: 0.09, h, fill: { color: theme.t.accent }, line: { color: theme.t.accent, width: 0 } });
  text(slide, theme, str(spec.body), { x: M + 0.45, y: top + 0.3, w: 6.8, h: h - 0.6, fontSize: 24, bold: true, valign: "middle", fit: "shrink" });
  if (spec.proof) {
    slide.addShape(pptx.ShapeType.line, { x: 8.65, y: top + 0.3, w: 0, h: h - 0.6, line: { color: theme.t.primary, width: 1.5 } });
    text(slide, theme, str(spec.proof), { x: 8.95, y: top + 0.3, w: 3.85, h: h - 0.6, fontSize: 15, color: theme.t["text-muted"], valign: "middle", fit: "shrink" });
  }
}

export function renderProcess(ctx) {
  const { pptx, slide, spec, theme } = ctx;
  const top = frame(ctx);
  const steps = spec.steps;
  const w = CW / steps.length;
  steps.forEach((s, i) => {
    const x = M + i * w;
    text(slide, theme, str(s.id ?? String(i + 1).padStart(2, "0")), { x, y: top + 0.1, w: 1, h: 0.3, fontSize: 12, bold: true, color: theme.t.primary });
    slide.addShape(pptx.ShapeType.line, { x, y: top + 0.55, w: w - 0.18, h: 0, line: { color: i === 0 ? theme.t.primary : theme.t.accent, width: 2 } });
    text(slide, theme, str(s.title), { x, y: top + 0.8, w: w - 0.25, h: 0.7, fontSize: 18, bold: true, fit: "shrink" });
    if (s.owner) text(slide, theme, str(s.owner), { x, y: top + 1.55, w: w - 0.25, h: 0.28, fontSize: 10, color: theme.t.primary, bold: true });
    text(slide, theme, str(s.body), { x, y: top + 1.95, w: w - 0.25, h: 2.6, fontSize: 13, color: theme.t["text-muted"], valign: "top", fit: "shrink" });
  });
}

export function renderTable(ctx) {
  const { slide, spec, theme } = ctx;
  const top = frame(ctx);
  const cols = spec.columns;
  const colW = spec.colW ?? cols.map(() => CW / cols.length);
  const border = { type: "solid", pt: 0.75, color: theme.t.border };
  const head = cols.map((c) => ({
    text: str(c),
    options: { bold: true, color: theme.t["text-inverse"], fill: { color: theme.t.primary }, fontSize: 12, fontFace: theme.font, border, valign: "middle" }
  }));
  const body = spec.rows.map((row) =>
    row.map((cell, ci) => ({
      text: Array.isArray(cell) ? cell.map((l) => `・${l}`).join("\n") : str(cell),
      options: { bold: ci === 0, color: theme.t.text, fill: { color: theme.t.surface }, fontSize: 12, fontFace: theme.font, border, valign: "middle", margin: [0.08, 0.12, 0.08, 0.12] }
    }))
  );
  const rowH = spec.rows.length <= 5 ? 0.7 : undefined;
  slide.addTable([head, ...body], { x: M, y: top, w: CW, colW, autoPage: false, ...(rowH ? { rowH: [0.45, ...spec.rows.map(() => rowH)] } : {}) });
}

// ---- flow ---------------------------------------------------------------

const SHAPES = (pptx) => ({
  box: pptx.ShapeType.rect,
  db: pptx.ShapeType.flowChartMagneticDisk,
  doc: pptx.ShapeType.flowChartDocument,
  round: pptx.ShapeType.roundRect,
  diamond: pptx.ShapeType.flowChartDecision,
  note: pptx.ShapeType.rect
});

function seg(pptx, slide, theme, x1, y1, x2, y2, { dashed, arrow }) {
  slide.addShape(pptx.ShapeType.line, {
    x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1),
    flipH: x2 < x1, flipV: y2 < y1,
    line: { color: dashed ? theme.t["text-muted"] : theme.t.primary, width: 1.1, dashType: dashed ? "dash" : "solid", endArrowType: arrow ? "triangle" : undefined }
  });
}

export function renderFlow(ctx) {
  const { pptx, slide, spec, theme } = ctx;
  const top = frame(ctx);
  const { cols, rows } = spec.grid;
  const lanes = spec.lanes ?? [];
  const laneW = lanes.length ? 1.45 : 0;
  const x0 = M + (lanes.length ? laneW + 0.15 : 0);
  const x1 = M + CW;
  const y0 = top + 0.05;
  const y1 = spec.legend === false ? 6.85 : 6.6;
  const cw = (x1 - x0) / cols;
  const ch = (y1 - y0) / rows;
  const fs = spec.grid.fontSize ?? theme.v.flowFontSize ?? 10.5;
  const shapes = SHAPES(pptx);

  lanes.forEach((l, i) => {
    const ly = y0 + l.row * ch;
    const lh = (l.span ?? 1) * ch;
    slide.addShape(pptx.ShapeType.rect, { x: M, y: ly, w: CW, h: lh, fill: { color: i % 2 ? theme.t.surface : theme.t["surface-sunken"], transparency: i % 2 ? 0 : 35 }, line: { color: theme.t.border, width: 0.75 } });
    slide.addShape(pptx.ShapeType.rect, { x: M, y: ly, w: laneW, h: lh, fill: { color: theme.t.primary }, line: { color: theme.t.border, width: 0.75 } });
    text(slide, theme, str(l.label), { x: M + 0.05, y: ly, w: laneW - 0.1, h: lh, fontSize: 10.5, bold: true, color: theme.t["text-inverse"], align: "center", valign: "middle", fit: "shrink" });
  });

  const box = {};
  spec.nodes.forEach((n) => {
    const wN = (n.wSpan ?? 0.9) * cw;
    const hN = Math.min(ch * (n.hSpan ?? 0.8), n.shape === "diamond" ? 1.1 : 0.95);
    const cx = x0 + (n.col + 0.5) * cw;
    const cy = y0 + (n.row + 0.5) * ch;
    const b = { x: cx - wN / 2, y: cy - hN / 2, w: wN, h: hN, cx, cy };
    box[n.id] = b;
    const shape = n.shape ?? "box";
    const tbc = n.status === "TBC" || n.dashed;
    const fill = shape === "db" || shape === "diamond" ? theme.c.mist : shape === "round" ? theme.t.primary : shape === "note" ? theme.t["surface-sunken"] : theme.t.surface;
    const onDark = shape === "round";
    const runs = [{ text: str(n.label), options: { fontSize: fs, bold: shape === "round", color: onDark ? theme.t["text-inverse"] : theme.t.text, breakLine: Boolean(n.sub) } }];
    if (n.sub) runs.push({ text: str(n.sub), options: { fontSize: Math.max(8, fs - 2.5), color: onDark ? theme.t["text-inverse"] : theme.t["text-muted"] } });
    slide.addText(runs, {
      shape: shapes[shape] ?? shapes.box, x: b.x, y: b.y, w: b.w, h: b.h,
      fontFace: theme.font, align: "center", valign: "middle", margin: [0.03, 0.05, 0.03, 0.05], fit: "shrink",
      fill: { color: fill }, line: { color: shape === "note" ? theme.t["text-muted"] : theme.t.primary, width: 1, dashType: tbc || shape === "note" ? "dash" : "solid" }
    });
    const st = n.status && theme.status[n.status];
    if (st) {
      slide.addText(st.label, {
        shape: pptx.ShapeType.roundRect, x: b.x + b.w - 0.46, y: b.y - 0.1, w: 0.5, h: 0.2,
        fontFace: theme.font, fontSize: 7, bold: true, align: "center", valign: "middle", margin: 0,
        color: st.text, fill: { color: st.fill }, line: { color: st.outline ?? st.fill, width: st.outline ? 0.75 : 0 }
      });
    }
  });

  (spec.edges ?? []).forEach((e) => {
    const a = box[e.from], b = box[e.to];
    if (!a || !b) return;
    const dx = b.cx - a.cx, dy = b.cy - a.cy;
    const o = { dashed: e.dashed };
    let mid;
    if (Math.abs(dy) < 0.01) {
      const sx = dx > 0 ? a.x + a.w : a.x, ex = dx > 0 ? b.x : b.x + b.w;
      seg(pptx, slide, theme, sx, a.cy, ex, b.cy, { ...o, arrow: true });
      mid = [(sx + ex) / 2, a.cy];
    } else if (Math.abs(dx) < 0.01) {
      const sy = dy > 0 ? a.y + a.h : a.y, ey = dy > 0 ? b.y : b.y + b.h;
      seg(pptx, slide, theme, a.cx, sy, b.cx, ey, { ...o, arrow: true });
      mid = [a.cx, (sy + ey) / 2];
    } else if (e.route === "v-first") {
      const sy = dy > 0 ? a.y + a.h : a.y, ex = dx > 0 ? b.x : b.x + b.w;
      seg(pptx, slide, theme, a.cx, sy, a.cx, b.cy, { ...o, arrow: false });
      seg(pptx, slide, theme, a.cx, b.cy, ex, b.cy, { ...o, arrow: true });
      mid = [a.cx, (sy + b.cy) / 2];
    } else {
      const sx = dx > 0 ? a.x + a.w : a.x, ey = dy > 0 ? b.y : b.y + b.h;
      seg(pptx, slide, theme, sx, a.cy, b.cx, a.cy, { ...o, arrow: false });
      seg(pptx, slide, theme, b.cx, a.cy, b.cx, ey, { ...o, arrow: true });
      mid = [(sx + b.cx) / 2, a.cy];
    }
    if (e.label) {
      const lw = Math.min(1.4, 0.09 * str(e.label).length + 0.2);
      text(slide, theme, str(e.label), { x: mid[0] - lw / 2, y: mid[1] - 0.1, w: lw, h: 0.2, fontSize: 8, color: theme.t["text-muted"], align: "center", valign: "middle", fill: { color: theme.t.bg } });
    }
  });

  (spec.callouts ?? []).forEach((c) => {
    const cx = x0 + c.col * cw, cy = y0 + c.row * ch;
    slide.addText(str(c.text), {
      shape: pptx.ShapeType.rect, x: cx, y: cy, w: (c.wSpan ?? 1.2) * cw, h: (c.hSpan ?? 0.6) * ch,
      fontFace: theme.font, fontSize: 9, color: theme.t.text, align: "left", valign: "middle", margin: 0.05, fit: "shrink",
      fill: { color: theme.c.mist }, line: { color: theme.t.accent, width: 0.75 }
    });
  });

  if (spec.legend !== false) {
    const ly = 6.68;
    seg(pptx, slide, theme, M, ly + 0.1, M + 0.5, ly + 0.1, { dashed: false, arrow: true });
    text(slide, theme, "主手順（実線）", { x: M + 0.6, y: ly, w: 1.3, h: 0.2, fontSize: 8, color: theme.t["text-muted"], valign: "middle" });
    seg(pptx, slide, theme, M + 2.0, ly + 0.1, M + 2.5, ly + 0.1, { dashed: true, arrow: true });
    text(slide, theme, "計画・未確定（破線）", { x: M + 2.6, y: ly, w: 1.7, h: 0.2, fontSize: 8, color: theme.t["text-muted"], valign: "middle" });
    Object.values(theme.status).forEach((st, i) => {
      slide.addText(st.label, {
        shape: pptx.ShapeType.roundRect, x: M + 4.5 + i * 0.62, y: ly, w: 0.55, h: 0.2,
        fontFace: theme.font, fontSize: 7, bold: true, align: "center", valign: "middle", margin: 0,
        color: st.text, fill: { color: st.fill }, line: { color: st.outline ?? st.fill, width: st.outline ? 0.75 : 0 }
      });
    });
  }
}

export function renderMetrics(ctx) {
  const { pptx, slide, spec, theme } = ctx;
  const top = frame(ctx);
  const items = spec.metrics;
  const gap = 0.28;
  const w = (CW - gap * (items.length - 1)) / items.length;
  const h = 6.6 - top;
  items.forEach((m, i) => {
    const x = M + i * (w + gap);
    card(pptx, slide, theme, x, top, w, h);
    slide.addShape(pptx.ShapeType.rect, { x, y: top, w: 0.09, h: 0.62, fill: { color: theme.t.accent }, line: { color: theme.t.accent, width: 0 } });
    text(slide, theme, str(m.label), { x: x + 0.35, y: top + 0.2, w: w - 0.6, h: 0.4, fontSize: 12, bold: true, color: theme.t.primary, valign: "middle", fit: "shrink" });
    text(slide, theme, str(m.value), { x: x + 0.35, y: top + 0.95, w: w - 0.6, h: 1.0, fontSize: 36, bold: true, valign: "middle", fit: "shrink" });
    slide.addShape(pptx.ShapeType.line, { x: x + 0.35, y: top + 2.15, w: w - 0.7, h: 0, line: { color: theme.t.border, width: 0.75 } });
    text(slide, theme, str(m.note), { x: x + 0.35, y: top + 2.3, w: w - 0.6, h: h - 2.5, fontSize: 12.5, color: theme.t["text-muted"], valign: "top", fit: "shrink" });
  });
}

export function renderComparison(ctx) {
  const { pptx, slide, spec, theme } = ctx;
  const top = frame(ctx);
  const cols = spec.columns;
  const gap = 0.28;
  const w = (CW - gap * (cols.length - 1)) / cols.length;
  const h = 6.6 - top;
  cols.forEach((c, i) => {
    const x = M + i * (w + gap);
    card(pptx, slide, theme, x, top, w, h);
    slide.addShape(pptx.ShapeType.rect, { x, y: top, w, h: 0.42, fill: { color: i === 0 ? theme.t.primary : theme.c.mist }, line: { color: theme.t.border, width: 0.75 } });
    text(slide, theme, str(c.label ?? `OPTION ${i + 1}`), { x: x + 0.25, y: top, w: w - 0.5, h: 0.42, fontSize: 10.5, bold: true, charSpacing: 1, color: i === 0 ? theme.t["text-inverse"] : theme.t.primary, valign: "middle" });
    text(slide, theme, str(c.title), { x: x + 0.25, y: top + 0.62, w: w - 0.5, h: 0.55, fontSize: 19, bold: true, valign: "middle", fit: "shrink" });
    const rowH = Math.min(0.55, (h - 1.6) / Math.max(1, (c.points ?? []).length));
    (c.points ?? []).forEach((p, j) => {
      const y = top + 1.45 + j * rowH;
      dot(pptx, slide, theme, x + 0.3, y + rowH / 2 - 0.055);
      text(slide, theme, str(p), { x: x + 0.55, y, w: w - 0.8, h: rowH, fontSize: 12.5, valign: "middle", fit: "shrink" });
    });
  });
}

export const RENDERERS = {
  metrics: renderMetrics,
  comparison: renderComparison,
  cover: renderCover,
  overview: renderOverview,
  statement: renderStatement,
  process: renderProcess,
  table: renderTable,
  flow: renderFlow
};
