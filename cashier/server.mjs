import { createServer } from "http";
import { parse } from "url";
import { readFile, stat } from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import next from "next";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const siteRoot = path.resolve(__dirname, "..");
const port = Number(process.env.PORT || 3000);
const dev = process.env.NODE_ENV !== "production";
const app = next({ dev, dir: __dirname });
const handle = app.getRequestHandler();

const nextPrefixes = [
  "/admin",
  "/merchant",
  "/checkout",
  "/account",
  "/login",
  "/setup",
  "/demo",
  "/api",
  "/_next",
  "/storefront.js",
  "/favicon.ico",
  "/wp-login",
  "/wp-login.php",
  "/my-account",
  "/mycart",
  "/p",
];

const mime = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".map": "application/json",
};

function isNextPath(pathname) {
  return nextPrefixes.some((prefix) => pathname === prefix || pathname.startsWith(prefix + "/") || pathname.startsWith("/_next"));
}

async function resolveStatic(pathname) {
  const clean = decodeURIComponent(pathname.split("?")[0]);
  const candidates = [];
  if (clean === "/") candidates.push(path.join(siteRoot, "index.html"));
  else {
    candidates.push(path.join(siteRoot, clean));
    candidates.push(path.join(siteRoot, clean, "index.html"));
    if (!path.extname(clean)) candidates.push(path.join(siteRoot, `${clean}.html`));
  }

  for (const file of candidates) {
    const resolved = path.resolve(file);
    if (!resolved.startsWith(siteRoot)) continue;
    try {
      const info = await stat(resolved);
      if (info.isFile()) return resolved;
    } catch {
      // try next candidate
    }
  }
  return null;
}

await app.prepare();

createServer(async (req, res) => {
  const parsed = parse(req.url || "/", true);
  const pathname = parsed.pathname || "/";

  if (isNextPath(pathname)) {
    handle(req, res, parsed);
    return;
  }

  const file = await resolveStatic(pathname);
  if (!file) {
    res.statusCode = 404;
    res.end("Not found");
    return;
  }

  const ext = path.extname(file).toLowerCase();
  let body = await readFile(file);
  if (ext === ".html") {
    let html = body.toString("utf8");
    if (!html.includes("/storefront.js")) {
      html = html.replace("</body>", '<script src="/storefront.js"></script></body>');
    }
    body = Buffer.from(html);
  }

  res.setHeader("Content-Type", mime[ext] || "application/octet-stream");
  res.end(body);
}).listen(port, () => {
  console.log(`收銀台與 A 站已啟動：http://localhost:${port}`);
});
