#!/usr/bin/env node
// ドキュメント確認用の小さな静的サーバ。Node 標準モジュールのみ。
//   node scripts/serve.mjs [port]
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { join, extname, normalize, resolve, sep } from "node:path";
import { ROOT as REPO } from "./lib/tokens.mjs";

const ROOT = resolve(REPO, "dist", "docs");
const PORT = Number(process.argv[2]) || 4173;
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".woff2": "font/woff2"
};

const server = createServer(async (req, res) => {
  try {
    const rel = decodeURIComponent(new URL(req.url, `http://localhost:${PORT}`).pathname);
    // dist/docs の外に出るパスは拒否する
    const target = resolve(join(ROOT, normalize(rel)));
    if (target !== ROOT && !target.startsWith(ROOT + sep)) {
      res.writeHead(403).end("Forbidden");
      return;
    }
    const info = await stat(target).catch(() => null);
    if (!info) {
      res.writeHead(404).end("Not found");
      return;
    }
    const file = info.isDirectory() ? join(target, "index.html") : target;
    res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream", "cache-control": "no-store" });
    res.end(await readFile(file));
  } catch (err) {
    res.writeHead(500).end(String(err));
  }
});

server.listen(PORT, () => {
  console.log(`TOKI / TRAVESENS Design System docs -> http://localhost:${PORT}`);
});
