import { loadTokens, hex, ROOT } from "../../scripts/lib/tokens.mjs";
import path from "node:path";

// pptxgenjs 用に '#' なしHEXへ変換したテーマを返す
export function loadTheme() {
  const { palette, theme, status, type, grid } = loadTokens();
  const h = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, hex(v)]));
  const statusHex = Object.fromEntries(
    Object.entries(status)
      .filter(([k]) => !k.startsWith("$"))
      .map(([k, v]) => [k, { label: v.label, fill: hex(v.fill), text: hex(v.text), outline: v.outline ? hex(v.outline) : null }])
  );
  return {
    c: h(palette),
    t: h(theme),
    status: statusHex,
    font: type.family["ja-pptx"],
    slide: grid.slide,
    margin: grid.margin_in,
    logo: path.join(ROOT, "assets/logo/travesens-logo.png"),
    logoRatio: 780 / 181
  };
}
