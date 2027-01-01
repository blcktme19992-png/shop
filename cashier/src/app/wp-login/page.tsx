import { redirect } from "next/navigation";
import { getAuthUser, getMemberForUser } from "@/lib/auth";
import { memberNext } from "@/lib/safe-next";
import { decodeHtml, LOGIN_LANGS, loginCopy, registerCopy, resolveLoginLang } from "@/lib/wp-login";

function loginHref(params: Record<string, string | undefined>) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value) query.set(key, value);
  });
  const text = query.toString();
  return text ? `/wp-login.php?${text}` : "/wp-login.php";
}

export default async function WpLoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const pick = (key: string) => {
    const value = raw[key];
    return Array.isArray(value) ? value[0] : value;
  };

  const lang = resolveLoginLang(pick("wp_lang"));
  const copy = loginCopy(lang);
  const register = registerCopy(lang);
  const action = pick("action") || "login";
  const next = memberNext(pick("redirect_to") || pick("next"));
  const error = pick("error") || pick("login");
  const checkemail = pick("checkemail");
  const resetKey = pick("key") || "";
  const user = await getAuthUser();
  const member = user ? await getMemberForUser(user.id) : null;
  const loggedIn = Boolean(member);
  if (loggedIn && (action === "login" || !action)) {
    redirect("/my-account");
  }

  return (
    <>
      <link rel="stylesheet" href="/wp-includes/css/dashicons.min.css" />
      <link rel="stylesheet" href="/wp-includes/css/buttons.min.css" />
      <link rel="stylesheet" href="/wp-admin/css/forms.min.css" />
      <link rel="stylesheet" href="/wp-admin/css/l10n.min.css" />
      <link rel="stylesheet" href="/wp-includes/css/dist/base-styles/admin-schemes.min.css" />
      <link rel="stylesheet" href="/wp-admin/css/wp-tooltip.min.css" />
      <link rel="stylesheet" href="/wp-admin/css/login.min.css" />
      <style>{`
        html, body { margin: 0; min-height: 100%; background: #f0f0f1 !important; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen-Sans, Ubuntu, Cantarell, "Helvetica Neue", sans-serif; }
      `}</style>
      <script dangerouslySetInnerHTML={{ __html: "document.body.classList.add('login','wp-core-ui','admin-color-modern');" }} />
      <div className={`login login-action-${action} wp-core-ui admin-color-modern`} lang={copy.htmlLang}>
        <h1 className="screen-reader-text">
          {action === "lostpassword" || action === "rp"
            ? copy.lostHeading
            : action === "register"
              ? register.register
              : copy.loginHeading}
        </h1>
        <div id="login">
          <h1 role="presentation" className="wp-login-logo">
            <a href="/">ZULKANIA</a>
          </h1>

          {loggedIn && (action === "login" || !action) ? (
            <>
              <div className="notice notice-info message">
                <p>You are logged in as {member?.username || member?.email}.</p>
              </div>
              <p>
                <a className="button button-primary button-large" href={next}>
                  Continue
                </a>
              </p>
              <form action={`/api/auth/logout?next=${encodeURIComponent(next)}`} method="post">
                <p className="submit">
                  <button type="submit" className="button button-secondary button-large">
                    Log out
                  </button>
                </p>
              </form>
            </>
          ) : null}

          {!loggedIn && action === "login" ? (
            <>
              {error ? (
                <div id="login_error" className="notice notice-error">
                  <p>
                    <strong>Error:</strong> The username, email, or password is incorrect.
                  </p>
                </div>
              ) : null}
              <form name="loginform" id="loginform" action="/api/auth/login" method="post">
                <p>
                  <label htmlFor="user_login">{copy.usernameLabel}</label>
                  <input
                    type="text"
                    name="log"
                    id="user_login"
                    className="input ltr"
                    autoCapitalize="off"
                    autoComplete="username"
                    required
                  />
                </p>
                <div className="user-pass-wrap">
                  <label htmlFor="user_pass">{copy.passwordLabel}</label>
                  <div className="wp-pwd">
                    <input
                      type="password"
                      name="pwd"
                      id="user_pass"
                      className="input password-input ltr"
                      autoComplete="current-password"
                      spellCheck={false}
                      required
                    />
                    <button type="button" className="button button-secondary wp-hide-pw hide-if-no-js" data-toggle="0" aria-label={copy.showPassword}>
                      <span className="dashicons dashicons-visibility" aria-hidden="true" />
                    </button>
                  </div>
                </div>
                <p className="forgetmenot">
                  <input name="rememberme" type="checkbox" id="rememberme" value="forever" />
                  <label htmlFor="rememberme">{copy.rememberMe}</label>
                </p>
                <p className="submit">
                  <input type="submit" name="wp-submit" id="wp-submit" className="button button-primary button-large" value={copy.loginButton} />
                  <input type="hidden" name="mode" value="member" />
                  <input type="hidden" name="site" value="A" />
                  <input type="hidden" name="next" value={next} />
                  <input type="hidden" name="wp_lang" value={lang} />
                </p>
              </form>
              <p id="nav">
                <a className="wp-login-lost-password" href={loginHref({ action: "lostpassword", redirect_to: next, wp_lang: lang })}>
                  {copy.lostPassword}
                </a>
                {" | "}
                <a href={loginHref({ action: "register", redirect_to: next, wp_lang: lang })}>{register.register}</a>
              </p>
            </>
          ) : null}

          {action === "register" ? (
            <>
              {error ? (
                <div id="login_error" className="notice notice-error">
                  <p>
                    <strong>Error:</strong> Registration failed. Please try another username or email.
                  </p>
                </div>
              ) : null}
              <form name="registerform" id="registerform" action="/api/auth/register" method="post">
                <p>
                  <label htmlFor="user_login">{register.username}</label>
                  <input type="text" name="username" id="user_login" className="input ltr" autoCapitalize="off" autoComplete="username" required />
                </p>
                <p>
                  <label htmlFor="user_email">{register.email}</label>
                  <input type="email" name="email" id="user_email" className="input ltr" autoComplete="email" required />
                </p>
                <div className="user-pass-wrap">
                  <label htmlFor="user_pass">{register.password}</label>
                  <div className="wp-pwd">
                    <input
                      type="password"
                      name="password"
                      id="user_pass"
                      className="input password-input ltr"
                      autoComplete="new-password"
                      minLength={6}
                      required
                    />
                  </div>
                </div>
                <p className="submit">
                  <input type="submit" className="button button-primary button-large" value={register.register} />
                  <input type="hidden" name="site" value="A" />
                  <input type="hidden" name="next" value={next} />
                  <input type="hidden" name="wp_lang" value={lang} />
                </p>
              </form>
              <p id="nav">
                <a href={loginHref({ redirect_to: next, wp_lang: lang })}>{register.haveAccount}</a>
              </p>
            </>
          ) : null}

          {action === "lostpassword" ? (
            <>
              <div className="notice notice-info message">
                <p>{copy.lostMessage}</p>
              </div>
              {error ? (
                <div id="login_error" className="notice notice-error">
                  <p>
                    <strong>Error:</strong> No account found with that username or email.
                  </p>
                </div>
              ) : null}
              {checkemail === "confirm" ? (
                <div className="notice notice-info message">
                  <p>
                    Check your email for the reset link.
                    {pick("reset") ? (
                      <>
                        {" "}
                        Testing link: <a href={pick("reset")}>{pick("reset")}</a>
                      </>
                    ) : null}
                  </p>
                </div>
              ) : (
                <form name="lostpasswordform" id="lostpasswordform" action="/api/auth/lost-password" method="post">
                  <p>
                    <label htmlFor="user_login">{copy.usernameLabel}</label>
                    <input type="text" name="user_login" id="user_login" className="input ltr" autoCapitalize="off" autoComplete="username" required />
                  </p>
                  <input type="hidden" name="redirect_to" value={next} />
                  <input type="hidden" name="wp_lang" value={lang} />
                  <p className="submit">
                    <input type="submit" className="button button-primary button-large" value={copy.getNewPassword} />
                  </p>
                </form>
              )}
              <p id="nav">
                <a className="wp-login-log-in" href={loginHref({ redirect_to: next, wp_lang: lang })}>
                  {copy.logInLink}
                </a>
              </p>
            </>
          ) : null}

          {action === "rp" ? (
            <>
              {error ? (
                <div id="login_error" className="notice notice-error">
                  <p>
                    <strong>Error:</strong> This reset link is invalid or expired.
                  </p>
                </div>
              ) : null}
              <form name="resetpassform" id="resetpassform" action="/api/auth/reset-password" method="post">
                <p>
                  <label htmlFor="pass1">{copy.passwordLabel}</label>
                  <input type="password" name="password" id="pass1" className="input ltr" autoComplete="new-password" minLength={6} required />
                </p>
                <input type="hidden" name="key" value={resetKey} />
                <input type="hidden" name="redirect_to" value={next} />
                <input type="hidden" name="wp_lang" value={lang} />
                <p className="submit">
                  <input type="submit" className="button button-primary button-large" value={copy.getNewPassword} />
                </p>
              </form>
            </>
          ) : null}

          <p id="backtoblog">
            <a href="/">{decodeHtml(copy.goTo)} ZULKANIA</a>
          </p>
          <div className="privacy-policy-page-link">
            <a className="privacy-policy-link" href="/privacy-policy/" rel="privacy-policy">
              {copy.privacy}
            </a>
          </div>
        </div>

        <div className="language-switcher">
          <form id="language-switcher" method="get" action="/wp-login.php">
            <label htmlFor="language-switcher-locales">
              {copy.language}
              <span className="dashicons dashicons-translation" aria-hidden="true" />
            </label>
            <select name="wp_lang" id="language-switcher-locales" defaultValue={lang}>
              {LOGIN_LANGS.map((item) => (
                <option key={item.value} value={item.value} lang={item.lang}>
                  {item.label}
                </option>
              ))}
            </select>
            {action !== "login" ? <input type="hidden" name="action" value={action} /> : null}
            {next !== "/" ? <input type="hidden" name="redirect_to" value={next} /> : null}
            {resetKey ? <input type="hidden" name="key" value={resetKey} /> : null}
            <input type="submit" className="button" value={copy.change} />
          </form>
        </div>
      </div>
      <script
        dangerouslySetInnerHTML={{
          __html: `
            document.body.classList.add('login','wp-core-ui');
            document.querySelectorAll('.wp-hide-pw').forEach(function(btn){
              btn.addEventListener('click', function(){
                var input = btn.parentElement.querySelector('input');
                if (!input) return;
                input.type = input.type === 'password' ? 'text' : 'password';
              });
            });
            var user = document.getElementById('user_login');
            if (user) { user.focus(); }
          `,
        }}
      />
    </>
  );
}
