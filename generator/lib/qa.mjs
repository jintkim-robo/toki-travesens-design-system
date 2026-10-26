import { readJson } from "../../scripts/lib/tokens.mjs";
import { resolveVariant } from "./theme.mjs";

const LAYOUTS = new Map(readJson("contracts/layouts.json").layouts.map((l) => [l.id, l]));
const STATUSES = new Set(Object.keys(readJson("tokens/toki-travesens.json").status).filter((k) => !k.startsWith("$")));
const ARCH = readJson("contracts/archetypes.json");
const INTENTS = new Map(ARCH.intents.map((i) => [i.id, i]));
const ARCHETYPES = new Map(ARCH.archetypes.map((a) => [a.id, a]));
const GENERIC = new Set(["概要", "目次", "背景", "課題", "まとめ", "次のステップ", "overview", "summary", "agenda"]);
const PLACEHOLDER = /\b(TODO|TBD|LOREM)\b|ここに入力|XXX/i;

function validateField(value, rule, where, errors, warnings) {
  if (rule.required && (value === undefined || value === null || value === "")) {
    errors.push(`${where}: 必須です。`);
    return;
  }
  if (value === undefined || value === null) return;
  if (rule.type === "array" && !Array.isArray(value)) errors.push(`${where}: 配列である必要があります。`);
  if (rule.type === "object" && (typeof value !== "object" || Array.isArray(value))) errors.push(`${where}: オブジェクトである必要があります。`);
  if (rule.type === "string" && typeof value !== "string") errors.push(`${where}: 文字列である必要があります。`);
  if (Array.isArray(value)) {
    if (rule.minItems && value.length < rule.minItems) errors.push(`${where}: ${rule.minItems}件以上必要です。`);
    if (rule.maxItems && value.length > rule.maxItems) errors.push(`${where}: ${rule.maxItems}件までです。`);
  }
  if (typeof value === "string" && rule.maxChars && value.length > rule.maxChars) {
    warnings.push(`${where}: ${value.length}字で目安の${rule.maxChars}字を超えています。`);
  }
}

// 全角=1em・半角=0.55em として、指定幅（inch）での折返し行数を概算する
function estimateLines(label, widthIn, fontPt) {
  const em = fontPt / 72;
  const width = [...String(label ?? "")].reduce((w, ch) => w + (ch.charCodeAt(0) > 255 ? 1 : 0.55), 0) * em;
  return Math.max(1, Math.ceil(width / Math.max(0.1, widthIn)));
}

function validateFlow(slide, n, errors, warnings) {
  const { cols, rows } = slide.grid ?? {};
  if (!Number.isFinite(cols) || !Number.isFinite(rows)) {
    errors.push(`Slide ${n}: grid.cols / grid.rows は数値で指定してください。`);
    return;
  }
  const laneW = (slide.lanes ?? []).length ? 1.6 : 0;
  const cellW = (12.33 - laneW) / cols;
  const ids = new Set();
  const occupied = new Map();
  for (const node of slide.nodes ?? []) {
    if (!node.id) errors.push(`Slide ${n}: node に id がありません。`);
    else if (ids.has(node.id)) errors.push(`Slide ${n}: node id "${node.id}" が重複しています。`);
    ids.add(node.id);
    if (node.col < 0 || node.col >= cols || node.row < 0 || node.row >= rows) {
      errors.push(`Slide ${n}: node "${node.id}" が grid(${cols}x${rows}) の外にあります。`);
    }
    if (node.status !== undefined && !STATUSES.has(node.status)) {
      errors.push(`Slide ${n}: node "${node.id}" の status "${node.status}" は未定義です（${[...STATUSES].join(" / ")}）。`);
    }
    const key = `${node.col},${node.row}`;
    if (occupied.has(key)) warnings.push(`Slide ${n}: node "${node.id}" と "${occupied.get(key)}" が同じセル(${key})にあり重なります。`);
    occupied.set(key, node.id);
    // ひし形は内接する文字領域が幅の約55%しかない
    const usable = ((node.wSpan ?? 0.9) * cellW - 0.1) * (node.shape === "diamond" ? 0.55 : 1);
    const lines = estimateLines(node.label, usable, slide.grid.fontSize ?? 10.5);
    if (node.shape === "diamond" && lines > 1) warnings.push(`Slide ${n}: 条件ノード "${node.id}" が折り返します。問いを短く（例「正しく反映？」）。`);
    if (lines > 2) warnings.push(`Slide ${n}: node "${node.id}" のラベルが約${lines}行に折り返され、枠からあふれます。動詞で短く（または wSpan を広げる）。`);
  }
  for (const e of slide.edges ?? []) {
    if (!ids.has(e.from)) errors.push(`Slide ${n}: edge の from "${e.from}" が存在しません。`);
    if (!ids.has(e.to)) errors.push(`Slide ${n}: edge の to "${e.to}" が存在しません。`);
  }
  if ((slide.nodes ?? []).length > 24) warnings.push(`Slide ${n}: node が${slide.nodes.length}個で過密です。ページを分割してください。`);
  if ((slide.grid.fontSize ?? 10.5) < 9) warnings.push(`Slide ${n}: フローの文字が${slide.grid.fontSize}ptです。短文化または分割を優先してください。`);
}

export function validateDeck(deck) {
  const errors = [];
  const warnings = [];
  if (!deck || typeof deck !== "object") return { errors: ["Deck はオブジェクトである必要があります。"], warnings };
  if (!deck.meta?.title) errors.push("meta.title は必須です。");
  if (!Array.isArray(deck.slides) || deck.slides.length === 0) errors.push("slides は1枚以上必要です。");
  if (errors.length) return { errors, warnings };

  const preset = resolveVariant(deck.meta.preset);
  if (!preset.variant) errors.push(`meta.preset "${deck.meta.preset}" は contracts/variants.json に定義がありません。`);

  const titles = new Map();
  deck.slides.forEach((slide, i) => {
    const n = i + 1;
    const contract = LAYOUTS.get(slide.type);
    if (!contract) {
      errors.push(`Slide ${n}: 未対応の type "${slide.type}"（${[...LAYOUTS.keys()].join(" / ")}）。`);
      return;
    }
    for (const [field, rule] of Object.entries(contract.fields)) validateField(slide[field], rule, `Slide ${n} ${field}`, errors, warnings);

    if (slide.intent !== undefined && !INTENTS.has(slide.intent)) errors.push(`Slide ${n}: 未定義の intent "${slide.intent}"。`);
    if (slide.archetype !== undefined) {
      const a = ARCHETYPES.get(String(slide.archetype).padStart(2, "0"));
      if (!a) errors.push(`Slide ${n}: 未定義の archetype "${slide.archetype}"。`);
      else {
        if (slide.intent !== undefined && slide.intent !== a.intent) errors.push(`Slide ${n}: intent "${slide.intent}" が archetype ${a.id}（${a.intent}）と矛盾しています。`);
        if (!a.rendererHints.includes(slide.type)) warnings.push(`Slide ${n}: archetype ${a.id}「${a.label}」は通常 ${a.rendererHints.join(" / ")} で描きます（現在 ${slide.type}）。`);
      }
    }

    const title = String(slide.title ?? "").trim();
    if (titles.has(title)) warnings.push(`Slide ${n}: 見出しが Slide ${titles.get(title)} と重複しています。`);
    else if (title) titles.set(title, n);
    if (GENERIC.has(title.toLowerCase())) warnings.push(`Slide ${n}: 見出しが話題名です。結論・判断を書いてください。`);
    if (/このページ|このスライド/.test(title)) warnings.push(`Slide ${n}: 見出しが自己言及です。主張を直接書いてください。`);
    if (PLACEHOLDER.test(JSON.stringify(slide))) warnings.push(`Slide ${n}: プレースホルダ文字列が残っています。`);
    if (slide.type === "flow") validateFlow(slide, n, errors, warnings);
    if (slide.type === "table" && Array.isArray(slide.rows)) {
      slide.rows.forEach((r, ri) => {
        if (r.length !== slide.columns.length) errors.push(`Slide ${n}: rows[${ri}] の列数(${r.length})が columns(${slide.columns.length})と一致しません。`);
      });
    }
  });
  if (deck.slides[0]?.type !== "cover") warnings.push("先頭スライドが cover ではありません。");
  return { errors, warnings };
}

export function formatQa(result) {
  const lines = [];
  for (const e of result.errors) lines.push(`FAIL  ${e}`);
  for (const w of result.warnings) lines.push(`WARN  ${w}`);
  if (!result.errors.length) lines.push(`PASS  警告 ${result.warnings.length} 件、不合格 0 件`);
  return lines.join("\n");
}
