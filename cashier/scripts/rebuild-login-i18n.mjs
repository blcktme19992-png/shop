import { readdirSync, readFileSync, writeFileSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dir = path.resolve(__dirname, "../../wp-login-scrape");

function pick(html, re) {
  const m = html.match(re);
  if (!m) return "";
  return m[1]
    .replace(/<[^>]+>/g, "")
    .replace(/&larr;/g, "←")
    .replace(/&quot;/g, '"')
    .replace(/&#8217;/g, "'")
    .replace(/&#8211;/g, "–")
    .trim();
}

const i18n = {};
for (const file of readdirSync(dir).filter((name) => name.startsWith("login-"))) {
  const lang = file.slice(6, -5);
  const login = readFileSync(path.join(dir, file), "utf8");
  const lost = readFileSync(path.join(dir, `lostpassword-${lang}.html`), "utf8");
  i18n[lang] = {
    htmlLang: pick(login, /<html lang="([^"]+)"/),
    loginTitle: pick(login, /<title>([^<]+)/),
    loginHeading: pick(login, /<h1 class="screen-reader-text">([^<]+)/),
    usernameLabel: pick(login, /<label for="user_login">([^<]+)/),
    passwordLabel: pick(login, /<label for="user_pass">([^<]+)/),
    rememberMe: pick(login, /<label for="rememberme">([^<]+)/),
    rememberHelp: pick(login, /rememberme-help-toggletip-text">([^<]+)/),
    showPassword: pick(login, /aria-label="([^"]+)"[^>]*wp-hide-pw/) || pick(login, /wp-hide-pw[^>]*aria-label="([^"]+)"/),
    loginButton: pick(login, /id="wp-submit"[^>]*value="([^"]+)"/),
    lostPassword: pick(login, /class="wp-login-lost-password"[^>]*>([^<]+)/),
    goTo: pick(login, /id="backtoblog">[\s\S]*?<a [^>]*>([^<]+)/),
    privacy: pick(login, /class="privacy-policy-link"[^>]*>([^<]+)/),
    language: pick(login, /<label for="language-switcher-locales">\s*([^<]+)/),
    change: pick(login, /id="language-switcher"[\s\S]*class="button" value="([^"]+)"/),
    lostTitle: pick(lost, /<title>([^<]+)/),
    lostHeading: pick(lost, /<h1 class="screen-reader-text">([^<]+)/),
    lostMessage: pick(lost, /class="notice notice-info message"><p>([^<]+)/),
    getNewPassword: pick(lost, /id="wp-submit"[^>]*value="([^"]+)"/),
    logInLink: pick(lost, /class="wp-login-log-in"[^>]*>([^<]+)/),
  };
}

writeFileSync(path.join(__dirname, "../src/lib/wp-login-i18n.json"), JSON.stringify(i18n, null, 2));
console.log(i18n.en_US.loginButton, i18n.it_IT.loginButton, i18n.en_US.passwordLabel);
