import { loadStorefrontChrome } from "@/lib/storefront-chrome";
import { StorefrontChromeClient } from "./storefront-chrome-client";

export function StorefrontChrome({ children }: { children: React.ReactNode }) {
  const chrome = loadStorefrontChrome();

  return (
    <>
      <style>{`
        html, body { margin: 0; background: #fff !important; color: #334155; }
        body.zk-storefront-chrome { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen-Sans, Ubuntu, Cantarell, "Helvetica Neue", sans-serif; }
        #moove_gdpr_cookie_info_bar, #moove_gdpr_cookie_modal, .ht-ctc-chat, .ht-ctc-chat * { display: none !important; }
        .zk-account-main { max-width: 960px; margin: 0 auto; padding: 32px 20px 48px; }
        .zk-account-main h1 { margin: 0 0 8px; font-size: 32px; }
        .zk-account-main h2 { margin: 0 0 12px; font-size: 22px; }
        .zk-account-card { border: 1px solid #e5e7eb; padding: 20px; margin-top: 20px; background: #fff; }
        .zk-account-logout { border: 1px solid #111; background: #111; color: #fff; padding: 8px 16px; cursor: pointer; }
      `}</style>
      <StorefrontChromeClient bodyClass={chrome.bodyClass} headHtml={chrome.headHtml} inlineScripts={chrome.inlineScripts} />
      <div className="hfeed site" id="page">
        <div dangerouslySetInnerHTML={{ __html: chrome.headerHtml }} />
        <div id="content" className="site-content">
          <div className="ast-container">
            <div id="primary" className="content-area primary">
              <main id="main" className="site-main">
                {children}
              </main>
            </div>
          </div>
        </div>
        <div dangerouslySetInnerHTML={{ __html: chrome.footerHtml }} />
      </div>
    </>
  );
}
