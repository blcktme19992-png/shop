"use client";

import { useEffect } from "react";

function appendHeadHtml(headHtml: string) {
  const box = document.createElement("div");
  box.innerHTML = headHtml;
  const added: Element[] = [];
  [...box.children].forEach((node) => {
    const clone = node.cloneNode(true) as Element;
    clone.setAttribute("data-zk-storefront-chrome", "1");
    document.head.appendChild(clone);
    added.push(clone);
  });
  return added;
}

function loadScript(src: string) {
  return new Promise<void>((resolve, reject) => {
    const existing = document.querySelector(`script[data-zk-storefront-chrome][src="${src}"]`);
    if (existing) {
      resolve();
      return;
    }
    const script = document.createElement("script");
    script.src = src;
    script.async = false;
    script.setAttribute("data-zk-storefront-chrome", "1");
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`無法載入 ${src}`));
    document.body.appendChild(script);
  });
}

export function StorefrontChromeClient({
  bodyClass,
  headHtml,
  inlineScripts,
}: {
  bodyClass: string;
  headHtml: string;
  inlineScripts: string[];
}) {
  useEffect(() => {
    const previous = document.body.className;
    document.body.className = `${bodyClass} zk-storefront-chrome`.trim();
    const mq = window.matchMedia("(max-width:921.99px)");
    const apply = (isMobile: boolean) => {
      document.body.classList.toggle("ast-header-break-point", isMobile);
      document.body.classList.toggle("ast-desktop", !isMobile);
    };
    apply(mq.matches);
    const onChange = (event: MediaQueryListEvent) => apply(event.matches);
    mq.addEventListener("change", onChange);

    const added = appendHeadHtml(headHtml);
    let cancelled = false;
    (async () => {
      try {
        await loadScript("/wp-includes/js/jquery/jquery.min.js");
        await loadScript("/wp-includes/js/jquery/jquery-migrate.min.js");
        inlineScripts.forEach((code) => {
          const script = document.createElement("script");
          script.setAttribute("data-zk-storefront-chrome", "1");
          script.text = code;
          document.body.appendChild(script);
        });
        await loadScript("/wp-content/themes/astra/assets/js/minified/frontend.min.js");
        document.dispatchEvent(new Event("DOMContentLoaded"));
        window.dispatchEvent(new Event("load"));
        await loadScript("/wp-content/themes/astra/assets/js/minified/mobile-cart.min.js");
        if (!cancelled) await loadScript("/storefront.js");
      } catch {
        // Header and footer still render if a theme script fails.
      }
    })();

    return () => {
      cancelled = true;
      mq.removeEventListener("change", onChange);
      document.body.className = previous;
      added.forEach((node) => node.remove());
      document.querySelectorAll("[data-zk-storefront-chrome]").forEach((node) => node.remove());
    };
  }, [bodyClass, headHtml, inlineScripts]);

  return null;
}
