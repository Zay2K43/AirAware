// A small web server for a built site on your own computer. It compresses, as the real host does.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, resolve, sep } from "node:path";
import { gzipSync } from "node:zlib";

const types: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".ico": "image/x-icon",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webmanifest": "application/manifest+json",
  ".ics": "text/calendar",
};

export function serveSite(folder: string, port: number, headers: Record<string, string> = {}) {
  const root = resolve(folder);
  return createServer(async (request, response) => {
    const send = (status: number, type: string, body: Buffer | string) => {
      const zip = String(request.headers["accept-encoding"] ?? "").includes("gzip");
      response.writeHead(status, { "Content-Type": type, ...headers, ...(zip && { "Content-Encoding": "gzip" }) });
      response.end(zip ? gzipSync(body) : body);
    };
    try {
      const path = decodeURIComponent(new URL(request.url ?? "/", "http://localhost").pathname);
      let file = join(root, path);
      // Never serve anything outside the folder.
      if (file !== root && !file.startsWith(root + sep)) throw new Error("outside the folder");
      if (path.endsWith("/")) file = join(file, "index.html");
      send(200, types[extname(file)] ?? "application/octet-stream", await readFile(file));
    } catch {
      send(404, types[".html"]!, await readFile(join(root, "404.html")).catch(() => "Not found"));
    }
  }).listen(port, "127.0.0.1");
}
