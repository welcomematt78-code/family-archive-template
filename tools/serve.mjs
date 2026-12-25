/* npm start  Shows dist/ at http://localhost:4173, on this computer only. */
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { ROOT, run, isMain } from "./family.mjs";

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".json": "application/json" };

export function serve(port = 4173, out = path.join(ROOT, "dist")) {
  const headers = Object.fromEntries(fs.readFileSync(path.join(out, "_headers"), "utf8").split("\n")
    .filter(l => /^\s+\S+:/.test(l)).map(l => l.trim().split(/:\s*(.*)/s).slice(0, 2)));
  const files = new Map(fs.readdirSync(out, { recursive: true }).map(f => ["/" + String(f).split(path.sep).join("/"), path.join(out, String(f))]));
  return new Promise((resolve, reject) => {
    const server = http.createServer((request, response) => {
      const url = request.url.split("?")[0], file = files.get(url === "/" ? "/index.html" : url);
      if (!file || url === "/_headers" || !fs.statSync(file, { throwIfNoEntry: false })?.isFile()) return response.writeHead(404).end("Not found");
      response.writeHead(200, { ...headers, "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" });
      fs.createReadStream(file).pipe(response);
    });
    server.once("error", reject).listen(port, "127.0.0.1", () => resolve(server));
  });
}

if (isMain(import.meta.url)) run(async () => {
  await serve(+process.env.PORT || 4173);
  console.log(`Open http://localhost:${+process.env.PORT || 4173}  (press Control-C to stop)`);
});
