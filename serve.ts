// Tiny static server for local play: node serve.ts, then open
// http://localhost:8080 in a desktop browser. Standard library only.

import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const gameRoot = join(fileURLToPath(new URL(".", import.meta.url)), "game");
const port = Number(process.env.PORT || 8080);

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
};

const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url || "/", "http://localhost");
    const relative = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, "");
    const filePath = join(gameRoot, relative === "/" ? "index.html" : relative);
    if (!filePath.startsWith(gameRoot)) throw new Error("outside game root");
    const body = await readFile(filePath);
    response.writeHead(200, { "content-type": MIME[extname(filePath)] || "application/octet-stream" });
    response.end(body);
  } catch {
    response.writeHead(404, { "content-type": "text/plain" });
    response.end("Not found");
  }
});

server.listen(port, () => {
  console.log(`Embervale is playable at http://localhost:${port}`);
});
