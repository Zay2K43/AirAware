// Shows the built site (the "out" folder) on your own computer, for the browser tests.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, resolve, sep } from "node:path";

const root = resolve("out");
const types: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".ico": "image/x-icon",
  ".svg": "image/svg+xml",
};

createServer(async (request, response) => {
  try {
    const path = decodeURIComponent(new URL(request.url ?? "/", "http://localhost").pathname);
    let file = join(root, path);
    // Never serve anything outside the "out" folder.
    if (file !== root && !file.startsWith(root + sep)) throw new Error("outside out folder");
    if (path.endsWith("/")) file = join(file, "index.html");
    const body = await readFile(file);
    response.writeHead(200, { "Content-Type": types[extname(file)] ?? "application/octet-stream" });
    response.end(body);
  } catch {
    const notFound = await readFile(join(root, "404.html")).catch(() => "Not found");
    response.writeHead(404, { "Content-Type": types[".html"] });
    response.end(notFound);
  }
}).listen(4173, "127.0.0.1");
