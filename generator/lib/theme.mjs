import path from "node:path";
import { loadTokens, hex, resolveRef, readJson, ROOT } from "../../scripts/lib/tokens.mjs";

// meta.preset（別名可）から variant を解決する。未指定は既定の travesens-core。
export function resolveVariant(preset) {
  const contract = readJson("contracts/variants.json");
  const requested = preset ?? contract.$meta.default;
  const id = contract.$meta.aliases?.[requested] ?? requested;
  return { requested, id, variant: contract.variants.find((v) => v.id === id) ?? null, alias: id !== requested };
}

// pptxgenjs 用に '#' なしHEXへ変換したテーマを返す
export function loadTheme(meta = {}) {
  const { raw, palette, theme, status, type, grid } = loadTokens();
  const { id, variant } = resolveVariant(meta.preset);
  if (!variant) throw new Error(`未定義の variant: ${meta.preset}`);
  const h = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, hex(v)]));
  const visual = h(Object.fromEntries(Object.entries(variant.visual).map(([k, v]) => [k, resolveRef(raw, v)])));
  const statusHex = Object.fromEntries(
    Object.entries(status)
      .filter(([k]) => !k.startsWith("$"))
      .map(([k, v]) => [k, { label: v.label, fill: hex(v.fill), text: hex(v.text), outline: v.outline ? hex(v.outline) : null }])
  );
  return {
    variantId: id,
    c: h(palette),
    t: { ...h(theme), bg: visual.bg, surface: visual.surface },
    v: { ...visual, ...variant.composition },
    status: statusHex,
    font: type.family["ja-pptx"],
    slide: grid.slide,
    margin: grid.margin_in,
    logo: path.join(ROOT, "assets/logo/travesens-logo.png"),
    logoRatio: 780 / 181
  };
}
