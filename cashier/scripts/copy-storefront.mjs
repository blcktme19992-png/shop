import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const cashierRoot = path.resolve(__dirname, "..");
const siteRoot = path.resolve(cashierRoot, "..");
const publicRoot = path.join(cashierRoot, "public");

const SKIP_TOP = new Set(["cashier", ".git", "node_modules", ".cursor", "wp-login-scrape", "my-account"]);
const TEXT_EXT = new Set([".html", ".css", ".js", ".svg", ".json"]);

function rewriteUploads(text) {
  return text
    .replace(/https?:\/\/zulkania\.com\/wp-content\/uploads\//g, "/wp-content/uploads/")
    .replace(/(^|["'(\s,])((?:\.\.\/)*)wp-content\/uploads\//g, "$1/wp-content/uploads/");
}

function stripInlineCss(html) {
  return html.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "");
}

function injectRuntime(html) {
  const snippet =
    '<style id="zk-hide-overlays">#moove_gdpr_cookie_info_bar,#moove_gdpr_cookie_modal,.ht-ctc-chat,.ht-ctc-chat *{display:none!important}</style><script src="/storefront.js"></script>';
  if (html.includes("/storefront.js")) return html;
  if (html.includes("</body>")) return html.replace("</body>", `${snippet}</body>`);
  return html + snippet;
}

function transformFile(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (!TEXT_EXT.has(ext)) return;
  let text = readFileSync(filePath, "utf8");
  text = rewriteUploads(text);
  if (ext === ".html") {
    text = injectRuntime(text);
  }
  writeFileSync(filePath, text);
}

function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else transformFile(full);
  }
}

function copyTopLevel() {
  for (const entry of readdirSync(siteRoot, { withFileTypes: true })) {
    if (SKIP_TOP.has(entry.name)) continue;
    const from = path.join(siteRoot, entry.name);
    const to = path.join(publicRoot, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "wp-content") {
        mkdirSync(to, { recursive: true });
        for (const child of readdirSync(from, { withFileTypes: true })) {
          cpSync(path.join(from, child.name), path.join(to, child.name), { recursive: true });
        }
        continue;
      }
      cpSync(from, to, { recursive: true });
      continue;
    }
    cpSync(from, to);
  }
}

if (!existsSync(path.join(siteRoot, "index.html"))) {
  if (existsSync(path.join(publicRoot, "index.html"))) {
    console.log("site root missing, using existing public storefront");
    process.exit(0);
  }
  throw new Error("找不到 A 站 index.html");
}

for (const name of readdirSync(publicRoot)) {
  if (["storefront.js", "file.svg", "globe.svg", "next.svg", "vercel.svg", "window.svg"].includes(name)) continue;
  rmSync(path.join(publicRoot, name), { recursive: true, force: true });
}

copyTopLevel();
walk(publicRoot);

const copied = [];
function collect(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) collect(full);
    else copied.push(full);
  }
}
collect(publicRoot);
const bytes = copied.reduce((sum, file) => sum + statSync(file).size, 0);
console.log(`copied ${copied.length} files, ${(bytes / 1024 / 1024).toFixed(1)} MB`);
