import { existsSync, readFileSync } from "fs";
import path from "path";

export type StorefrontChromeHtml = {
  bodyClass: string;
  headHtml: string;
  headerHtml: string;
  footerHtml: string;
  inlineScripts: string[];
};

function homepageCandidates() {
  const cwd = process.cwd();
  return [
    path.join(cwd, "public", "index.html"),
    path.join(cwd, "..", "index.html"),
    path.join(cwd, "index.html"),
  ];
}

function readHomepageHtml() {
  for (const file of homepageCandidates()) {
    if (existsSync(file)) return readFileSync(file, "utf8");
  }
  throw new Error("找不到主頁 index.html");
}

function rewriteUploads(text: string) {
  return text
    .replace(/https?:\/\/zulkania\.com\/wp-content\/uploads\//g, "/wp-content/uploads/")
    .replace(/(^|["'(\s,])((?:\.\.\/)*)wp-content\/uploads\//g, "$1/wp-content/uploads/");
}

function toRootUrl(url: string) {
  const value = url.trim();
  if (
    !value ||
    value.startsWith("http://") ||
    value.startsWith("https://") ||
    value.startsWith("//") ||
    value.startsWith("/") ||
    value.startsWith("#") ||
    value.startsWith("mailto:") ||
    value.startsWith("tel:") ||
    value.startsWith("data:") ||
    value.startsWith("javascript:")
  ) {
    return value;
  }
  if (value === "index.html" || value === "./index.html") return "/";
  return `/${value.replace(/^\.\//, "")}`;
}

function absolutizeSrcset(value: string) {
  return value
    .split(",")
    .map((part) => {
      const bits = part.trim().split(/\s+/);
      if (!bits[0]) return part.trim();
      bits[0] = toRootUrl(bits[0]);
      return bits.join(" ");
    })
    .join(", ");
}

function absolutizeHtml(html: string) {
  return html.replace(
    /\s(href|src|action|srcset)=["']([^"']+)["']/gi,
    (_match, attr: string, value: string) => {
      const next = attr.toLowerCase() === "srcset" ? absolutizeSrcset(value) : toRootUrl(value);
      return ` ${attr}="${next}"`;
    },
  );
}

function extractHeadAssets(html: string) {
  const head = html.match(/<head[^>]*>([\s\S]*?)<\/head>/i)?.[1] || "";
  const links = [...head.matchAll(/<link\b[^>]*>/gi)]
    .map((match) => match[0])
    .filter((tag) => /rel=["'][^"']*stylesheet[^"']*["']/i.test(tag) || /rel=["'](?:icon|apple-touch-icon)["']/i.test(tag));
  const styles = [...head.matchAll(/<style\b[^>]*>[\s\S]*?<\/style>/gi)].map((match) => match[0]);
  return [...links, ...styles].join("\n");
}

function extractBetween(html: string, start: RegExp, end: RegExp) {
  const startMatch = html.match(start);
  if (!startMatch || startMatch.index == null) return "";
  const from = startMatch.index;
  const rest = html.slice(from);
  const endMatch = rest.match(end);
  if (!endMatch || endMatch.index == null) return rest;
  return rest.slice(0, endMatch.index + endMatch[0].length);
}

export function loadStorefrontChrome(): StorefrontChromeHtml {
  const raw = rewriteUploads(readHomepageHtml());
  const bodyClass = raw.match(/<body\b[^>]*class=["']([^"']+)["']/i)?.[1] || "wp-theme-astra theme-astra";
  const headerHtml = extractBetween(raw, /<header\b[^>]*id=["']masthead["'][^>]*>/i, /<\/header>/i);
  const headerEnd = raw.search(/<\/header>/i);
  const afterHeader = headerEnd >= 0 ? raw.slice(headerEnd) : raw;
  const overlayStart = afterHeader.search(/<div class=["']astra-mobile-cart-overlay["']/i);
  const footerStart = afterHeader.search(/<footer\b[^>]*id=["']colophon["']/i);
  const overlayHtml =
    overlayStart >= 0 && footerStart > overlayStart ? afterHeader.slice(overlayStart, footerStart) : "";
  const siteFooter = extractBetween(afterHeader, /<footer\b[^>]*id=["']colophon["'][^>]*>/i, /<\/footer>/i);
  const scrollTop = extractBetween(afterHeader, /<div id=["']ast-scroll-top["'][^>]*>/i, /<\/div>/i);
  const footerHtml = `${overlayHtml}${siteFooter}${scrollTop}`;
  const inlineScripts = [
    raw.match(/<script id=["']astra-theme-js-js-extra["']>[\s\S]*?<\/script>/i)?.[0] || "",
    raw.match(/<script id=["']astra-mobile-cart-js-extra["']>[\s\S]*?<\/script>/i)?.[0] || "",
  ]
    .map((block) => block.replace(/^<script\b[^>]*>/i, "").replace(/<\/script>$/i, "").trim())
    .filter(Boolean);
  return {
    bodyClass,
    headHtml: absolutizeHtml(extractHeadAssets(raw)),
    headerHtml: absolutizeHtml(headerHtml),
    footerHtml: absolutizeHtml(footerHtml),
    inlineScripts,
  };
}
