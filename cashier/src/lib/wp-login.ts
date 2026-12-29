import i18n from "./wp-login-i18n.json";

export type LoginCopy = (typeof i18n)["en_US"];

export const LOGIN_LANGS: { value: string; label: string; lang: string }[] = [
  { value: "en_US", label: "English (United States)", lang: "en" },
  { value: "cs_CZ", label: "Čeština", lang: "cs" },
  { value: "da_DK", label: "Dansk", lang: "da" },
  { value: "de_AT", label: "Deutsch (Österreich)", lang: "de" },
  { value: "de_CH", label: "Deutsch (Schweiz)", lang: "de" },
  { value: "de_DE", label: "Deutsch", lang: "de" },
  { value: "en_AU", label: "English (Australia)", lang: "en" },
  { value: "en_CA", label: "English (Canada)", lang: "en" },
  { value: "en_GB", label: "English (UK)", lang: "en" },
  { value: "es_AR", label: "Español de Argentina", lang: "es" },
  { value: "es_CL", label: "Español de Chile", lang: "es" },
  { value: "es_ES", label: "Español", lang: "es" },
  { value: "fr_FR", label: "Français", lang: "fr" },
  { value: "hu_HU", label: "Magyar", lang: "hu" },
  { value: "it_IT", label: "Italiano", lang: "it" },
  { value: "nl_NL", label: "Nederlands", lang: "nl" },
  { value: "nn_NO", label: "Norsk nynorsk", lang: "nn" },
  { value: "pl_PL", label: "Polski", lang: "pl" },
  { value: "pt_PT", label: "Português", lang: "pt" },
  { value: "ro_RO", label: "Română", lang: "ro" },
  { value: "sv_SE", label: "Svenska", lang: "sv" },
  { value: "tr_TR", label: "Türkçe", lang: "tr" },
  { value: "zh_CN", label: "简体中文", lang: "zh" },
];

const REGISTER: Record<string, { register: string; username: string; email: string; password: string; haveAccount: string }> = {
  en_US: { register: "Register", username: "Username", email: "Email Address", password: "Password", haveAccount: "Already have an account? Log in" },
  zh_CN: { register: "注册", username: "用户名", email: "邮箱地址", password: "密码", haveAccount: "已有账号？登录" },
  fr_FR: { register: "S’inscrire", username: "Identifiant", email: "Adresse e-mail", password: "Mot de passe", haveAccount: "Déjà un compte ? Connexion" },
  de_DE: { register: "Registrieren", username: "Benutzername", email: "E-Mail-Adresse", password: "Passwort", haveAccount: "Schon ein Konto? Anmelden" },
  es_ES: { register: "Registrarse", username: "Nombre de usuario", email: "Dirección de correo", password: "Contraseña", haveAccount: "¿Ya tienes cuenta? Acceder" },
  it_IT: { register: "Registrati", username: "Nome utente", email: "Indirizzo email", password: "Password", haveAccount: "Hai già un account? Accedi" },
  pt_PT: { register: "Registar", username: "Nome de utilizador", email: "Endereço de email", password: "Palavra-passe", haveAccount: "Já tem conta? Iniciar sessão" },
  nl_NL: { register: "Registreren", username: "Gebruikersnaam", email: "E-mailadres", password: "Wachtwoord", haveAccount: "Al een account? Inloggen" },
  pl_PL: { register: "Zarejestruj się", username: "Nazwa użytkownika", email: "Adres e-mail", password: "Hasło", haveAccount: "Masz już konto? Zaloguj się" },
  tr_TR: { register: "Kayıt ol", username: "Kullanıcı adı", email: "E-posta adresi", password: "Parola", haveAccount: "Zaten hesabınız var mı? Oturum aç" },
  cs_CZ: { register: "Registrovat", username: "Uživatelské jméno", email: "E-mail", password: "Heslo", haveAccount: "Už máte účet? Přihlásit se" },
  da_DK: { register: "Registrer", username: "Brugernavn", email: "E-mailadresse", password: "Adgangskode", haveAccount: "Har du allerede en konto? Log ind" },
  sv_SE: { register: "Registrera", username: "Användarnamn", email: "E-postadress", password: "Lösenord", haveAccount: "Har du redan ett konto? Logga in" },
  ro_RO: { register: "Înregistrare", username: "Nume utilizator", email: "Adresă email", password: "Parolă", haveAccount: "Ai deja un cont? Autentificare" },
  hu_HU: { register: "Regisztráció", username: "Felhasználónév", email: "E-mail cím", password: "Jelszó", haveAccount: "Már van fiókod? Bejelentkezés" },
};

export function resolveLoginLang(value?: string | null) {
  if (value && value in i18n) return value;
  return "en_US";
}

export function loginCopy(lang: string): LoginCopy {
  return (i18n as Record<string, LoginCopy>)[resolveLoginLang(lang)] || i18n.en_US;
}

export function registerCopy(lang: string) {
  const key = resolveLoginLang(lang);
  if (REGISTER[key]) return REGISTER[key];
  if (key.startsWith("en_")) return REGISTER.en_US;
  if (key.startsWith("de_")) return REGISTER.de_DE;
  if (key.startsWith("es_")) return REGISTER.es_ES;
  return REGISTER.en_US;
}

export function decodeHtml(value: string) {
  return value
    .replace(/&lsaquo;/g, "‹")
    .replace(/&rsaquo;/g, "›")
    .replace(/&mdash;/g, "—")
    .replace(/&#8212;/g, "—")
    .replace(/&#8211;/g, "–")
    .replace(/&larr;/g, "←")
    .replace(/&quot;/g, '"')
    .replace(/&#8217;/g, "'")
    .replace(/&amp;/g, "&");
}
