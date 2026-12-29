import { mkdirSync, writeFileSync, readFileSync, existsSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const siteRoot = path.resolve(__dirname, "../..");
const tmp = path.join(process.env.TEMP || "/tmp", "zk-scrape");
mkdirSync(tmp, { recursive: true });

const LANGS = [
  "en_US","cs_CZ","da_DK","de_AT","de_CH","de_DE","en_AU","en_CA","en_GB",
  "es_AR","es_CL","es_ES","fr_FR","hu_HU","it_IT","nl_NL","nn_NO","pl_PL",
  "pt_PT","ro_RO","sv_SE","tr_TR","zh_CN",
];

const ASSETS = [
  "https://zulkania.com/wp-includes/css/dashicons.min.css",
  "https://zulkania.com/wp-includes/css/buttons.min.css",
  "https://zulkania.com/wp-admin/css/forms.min.css",
  "https://zulkania.com/wp-admin/css/l10n.min.css",
  "https://zulkania.com/wp-includes/css/dist/base-styles/admin-schemes.min.css",
  "https://zulkania.com/wp-admin/css/wp-tooltip.min.css",
  "https://zulkania.com/wp-admin/css/login.min.css",
  "https://zulkania.com/wp-includes/js/clipboard.min.js",
  "https://zulkania.com/wp-admin/js/user-profile.min.js",
  "https://zulkania.com/wp-includes/js/wp-tooltip.js",
];

function rewriteSiteUrls(html, depth) {
  const prefix = depth === 0 ? "" : "../".repeat(depth);
  return html
    .replace(/https?:\/\/zulkania\.com\//g, prefix)
    .replace(/https?:\/\/www\.zulkania\.com\//g, prefix);
}

async function download(url, dest) {
  mkdirSync(path.dirname(dest), { recursive: true });
  const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } });
  if (!res.ok) throw new Error(`${url} -> ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  writeFileSync(dest, buf);
}

function extractI18n(html) {
  const pick = (re) => {
    const m = html.match(re);
    return m ? m[1].replace(/<[^>]+>/g, "").replace(/&larr;/g, "←").replace(/&#8212;/g, "—").trim() : "";
  };
  return {
    htmlLang: pick(/<html lang="([^"]+)"/),
    title: pick(/<title>([^<]+)/),
    loginHeading: pick(/<h1 class="screen-reader-text">([^<]+)/),
    usernameLabel: pick(/<label for="user_login">([^<]+)/),
    passwordLabel: pick(/<label for="user_pass">([^<]+)/) || pick(/<label for="user_login">([^<]+)/),
    rememberMe: pick(/<label for="rememberme">([^<]+)/),
    rememberHelp: pick(/id="rememberme-help-toggletip-text">([^<]+)/),
    showPassword: pick(/aria-label="([^"]+)"[^>]*class="button button-secondary wp-hide-pw/),
    loginButton: pick(/id="wp-submit"[^>]*value="([^"]+)"/),
    lostPassword: pick(/class="wp-login-lost-password"[^>]*>([^<]+)/),
    goTo: pick(/id="backtoblog">\s*<a [^>]*>([^<]+)/),
    privacy: pick(/class="privacy-policy-link"[^>]*>([^<]+)/),
    language: pick(/language-switcher-locales">\s*([^<]+)/) || pick(/<label for="language-switcher-locales">\s*([^<]+)/),
    change: pick(/id="language-switcher"[\s\S]*value="([^"]+)"/),
    lostHeading: pick(/<h1 class="screen-reader-text">([^<]+)/),
    lostMessage: pick(/class="notice notice-info message"><p>([^<]+)/),
    getNewPassword: pick(/id="wp-submit"[^>]*value="([^"]+)"/),
    logInLink: pick(/class="wp-login-log-in"[^>]*>([^<]+)/),
  };
}

async function main() {
  const cookieFile = path.join(tmp, "cookies.txt");
  const checkoutSrc = path.join(tmp, "checkout.html");
  const receivedSrc = path.join(tmp, "order-received.html");
  if (!existsSync(checkoutSrc) || !existsSync(receivedSrc)) {
    throw new Error("請先下載 checkout / order-received HTML");
  }

  mkdirSync(path.join(siteRoot, "checkout", "order-received"), { recursive: true });
  writeFileSync(
    path.join(siteRoot, "checkout", "index.html"),
    rewriteSiteUrls(readFileSync(checkoutSrc, "utf8"), 1),
  );
  writeFileSync(
    path.join(siteRoot, "checkout", "order-received", "index.html"),
    rewriteSiteUrls(readFileSync(receivedSrc, "utf8"), 2),
  );

  for (const url of ASSETS) {
    const rel = url.replace("https://zulkania.com/", "");
    await download(url, path.join(siteRoot, rel));
    console.log("asset", rel);
  }

  const i18n = {};
  const scrapeDir = path.join(siteRoot, "wp-login-scrape");
  mkdirSync(scrapeDir, { recursive: true });
  for (const lang of LANGS) {
    const loginUrl = `https://zulkania.com/wp-login.php?wp_lang=${lang}`;
    const lostUrl = `https://zulkania.com/wp-login.php?action=lostpassword&wp_lang=${lang}`;
    const loginHtml = await (await fetch(loginUrl, { headers: { "User-Agent": "Mozilla/5.0" } })).text();
    const lostHtml = await (await fetch(lostUrl, { headers: { "User-Agent": "Mozilla/5.0" } })).text();
    writeFileSync(path.join(scrapeDir, `login-${lang}.html`), loginHtml);
    writeFileSync(path.join(scrapeDir, `lostpassword-${lang}.html`), lostHtml);
    i18n[lang] = { ...extractI18n(loginHtml), ...Object.fromEntries(Object.entries(extractI18n(lostHtml)).filter(([, v]) => v)) };
    console.log("lang", lang, i18n[lang].loginButton || i18n[lang].loginHeading);
  }

  const i18nPath = path.join(__dirname, "..", "src", "lib", "wp-login-i18n.json");
  writeFileSync(i18nPath, JSON.stringify(i18n, null, 2));
  console.log("wrote", i18nPath);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
