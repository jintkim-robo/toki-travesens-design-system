#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import PptxGenJS from "pptxgenjs";
import { loadTheme } from "./lib/theme.mjs";
import { validateDeck, formatQa } from "./lib/qa.mjs";
import { RENDERERS } from "./lib/renderers.mjs";

const [, , inputArg, outputArg] = process.argv;
if (!inputArg) {
  console.error("Usage: node generator/render-deck.mjs <deck.json> [output.pptx]");
  process.exit(2);
}

const input = path.resolve(inputArg);
const output = path.resolve(outputArg || input.replace(/\.json$/i, ".pptx"));
const deck = JSON.parse(fs.readFileSync(input, "utf8"));
const qa = validateDeck(deck);
console.log(formatQa(qa));
if (qa.errors.length) process.exit(1);

fs.mkdirSync(path.dirname(output), { recursive: true });

const theme = loadTheme(deck.meta);
const pptx = new PptxGenJS();
pptx.layout = "LAYOUT_WIDE"; // 13.333 x 7.5 in (16:9)
pptx.author = deck.meta.author || "TOKI";
pptx.company = "TOKI";
pptx.title = deck.meta.title;
pptx.subject = deck.meta.subject || deck.meta.title;
pptx.lang = "ja-JP";
pptx.theme = { headFontFace: theme.font, bodyFontFace: theme.font, lang: "ja-JP" };

deck.slides.forEach((spec, index) => {
  const slide = pptx.addSlide();
  RENDERERS[spec.type]({ pptx, slide, spec, index, theme, meta: deck.meta });
  if (spec.notes) slide.addNotes(String(spec.notes));
});

await pptx.writeFile({ fileName: output });
console.log(`WROTE ${output}`);
