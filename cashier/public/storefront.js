(function () {
  const CART_KEY = "zk_cart_A";
  let catalog = { ready: false, products: [] };
  let loggedIn = false;
  const catalogPromise = fetch("/api/storefront/catalog")
    .then((res) => res.json())
    .then((data) => {
      catalog = data;
      return data;
    })
    .catch(() => catalog);

  function readCart() {
    try {
      return JSON.parse(localStorage.getItem(CART_KEY) || "[]");
    } catch {
      return [];
    }
  }

  function writeCart(items) {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
    updateCartCount(items);
  }

  function updateCartCount(items) {
    const count = items.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
    document.querySelectorAll(".ast-cart-menu-wrap .count, .ast-addon-cart-wrap .count, [data-zk-cart-count], .ast-site-header-cart .count").forEach((el) => {
      el.textContent = String(count);
    });
    document.querySelectorAll(".ast-site-header-cart i.astra-icon").forEach((el) => {
      el.setAttribute("data-cart-total", String(count));
    });
  }

  function money(amount, currency) {
    const code = currency || "HKD";
    try {
      return new Intl.NumberFormat("en-HK", { style: "currency", currency: code === "USD" ? "HKD" : code }).format(amount);
    } catch {
      return "HKD " + Number(amount).toFixed(2);
    }
  }

  function toast(message) {
    let box = document.getElementById("zk-toast");
    if (!box) {
      box = document.createElement("div");
      box.id = "zk-toast";
      box.style.cssText =
        "position:fixed;right:16px;bottom:16px;z-index:2147483647;background:#111;color:#fff;padding:12px 16px;border-radius:8px;font-size:14px;box-shadow:0 8px 24px rgba(0,0,0,.25)";
      document.body.appendChild(box);
    }
    box.textContent = message;
    box.style.display = "block";
    setTimeout(() => {
      box.style.display = "none";
    }, 1800);
  }

  function slugFromPath(pathname) {
    const match = (pathname || location.pathname).match(/\/pieces\/([^/]+)/);
    return match ? decodeURIComponent(match[1]).trim() : "";
  }

  function resolvePath(href) {
    if (!href) return "";
    try {
      return new URL(href, location.href).pathname;
    } catch {
      return href;
    }
  }

  function cleanSlug(value) {
    return decodeURIComponent(String(value || "").replace(/\/index\.html$/, "").trim());
  }

  function slugFromHref(href) {
    if (!href) return "";
    const path = resolvePath(href);
    const fromPath = path.match(/\/pieces\/([^/?#]+)/);
    if (fromPath) return cleanSlug(fromPath[1]);
    const fromHref = String(href).match(/pieces\/([^/?#]+)/);
    if (fromHref) return cleanSlug(fromHref[1]);
    if (slugFromPath()) {
      const sibling = String(href).match(/(?:^|\/)\.\.\/([^/?#]+)\/(?:index\.html)?$/);
      if (sibling) return cleanSlug(sibling[1]);
    }
    return "";
  }

  function productMaps() {
    const products = catalog.products || [];
    return {
      bySlug: new Map(products.map((item) => [item.slug, item])),
      bySku: new Map(products.filter((item) => item.sku).map((item) => [item.sku, item])),
    };
  }

  function findProduct(el) {
    const { bySlug, bySku } = productMaps();
    const sku = el.getAttribute("data-product_sku") || el.closest("[data-product_sku]")?.getAttribute("data-product_sku");
    if (sku && bySku.get(sku)) return bySku.get(sku);
    const href = el.getAttribute("href") || el.closest("a")?.getAttribute("href") || "";
    const fromHref = slugFromHref(href);
    if (fromHref && bySlug.get(fromHref)) return bySlug.get(fromHref);
    const card = el.closest("li, .product, .type-product, .ast-grid-common-col, .elementor-widget-container");
    const cardLink = card?.querySelector("a[href*='pieces/']");
    const fromCard = slugFromHref(cardLink?.getAttribute("href") || "");
    if (fromCard && bySlug.get(fromCard)) return bySlug.get(fromCard);
    return bySlug.get(slugFromPath()) || null;
  }

  async function addToCart(product, quantity) {
    if (!catalog.ready) {
      toast("載入商品中...");
      await catalogPromise;
    }
    if (!product) {
      toast("找不到商品資料");
      return;
    }
    if (!product.published) {
      toast("此商品已下架");
      return;
    }
    const qty = Math.max(1, Number(quantity || 1));
    if (!product.stock_unlimited && product.stock_qty < qty) {
      toast("庫存不足");
      return;
    }
    const cart = readCart();
    const existing = cart.find((item) => item.slug === product.slug);
    if (existing) existing.quantity += qty;
    else cart.push({ slug: product.slug, quantity: qty });
    writeCart(cart);
    toast("已加入購物車");
  }

  function isAddToCartTarget(el) {
    return Boolean(
      el.closest(
        ".add_to_cart_button, .single_add_to_cart_button, .ajax_add_to_cart, .ast-on-card-button, button[name='add-to-cart'], a[href*='add-to-cart']",
      ),
    );
  }

  function isQuickViewTarget(el) {
    return Boolean(el.closest(".yith-wcqv-button, a.yith-wcqv-button"));
  }

  function escapeHtml(value) {
    return String(value || "").replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    })[ch]);
  }

  function plainText(html) {
    const box = document.createElement("div");
    box.innerHTML = String(html || "");
    let text = box.textContent || box.innerText || "";
    if (/&[a-z]+;|&#\d+;/i.test(text)) {
      box.innerHTML = text;
      text = box.textContent || box.innerText || text;
    }
    return text.replace(/\u00a0/g, " ").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  }

  function productImageUrl(url) {
    if (!url) return "";
    if (/^https?:\/\//i.test(url)) return url;
    if (url.startsWith("/")) return url;
    return url;
  }

  function closeQuickView() {
    document.getElementById("zk-quick-view")?.remove();
    document.querySelectorAll("#yith-quick-view-modal").forEach((el) => {
      el.classList.remove("loading", "open");
      el.style.display = "none";
    });
  }

  async function openQuickView(trigger) {
    closeQuickView();
    const overlay = document.createElement("div");
    overlay.id = "zk-quick-view";
    overlay.style.cssText =
      "position:fixed;inset:0;z-index:2147483646;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:20px";
    overlay.innerHTML =
      "<div style='background:#fff;max-width:860px;width:100%;max-height:90vh;overflow:auto;padding:24px;position:relative'><p>Loading...</p></div>";
    overlay.addEventListener("click", (event) => {
      if (event.target === overlay) closeQuickView();
    });
    document.body.appendChild(overlay);

    await catalogPromise;
    const product = findProduct(trigger);
    const cardImg = trigger.closest("li, .product, .type-product")?.querySelector("img")?.currentSrc ||
      trigger.closest("li, .product, .type-product")?.querySelector("img")?.src ||
      "";
    if (!product) {
      overlay.innerHTML =
        "<div style='background:#fff;max-width:520px;width:100%;padding:24px'><p>找不到商品資料</p><p><button type='button' id='zk-qv-close'>Close</button></p></div>";
      overlay.querySelector("#zk-qv-close").onclick = closeQuickView;
      return;
    }

    let detail = product;
    try {
      const res = await fetch("/api/storefront/product?slug=" + encodeURIComponent(product.slug));
      const data = await res.json();
      if (data.product) detail = { ...product, ...data.product };
    } catch {
      detail = product;
    }

    const image = productImageUrl(detail.image_url) || cardImg;
    const stockText = detail.stock_unlimited || detail.stock_qty > 0 ? "In stock" : "Out of stock";
    overlay.innerHTML = `
      <div style="background:#fff;max-width:860px;width:100%;max-height:90vh;overflow:auto;padding:24px;position:relative">
        <button type="button" id="zk-qv-close" style="position:absolute;right:12px;top:8px;border:0;background:transparent;font-size:24px;cursor:pointer">×</button>
        <div style="display:grid;gap:24px;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));align-items:start">
          <div>${image ? `<img src="${escapeHtml(image)}" alt="${escapeHtml(detail.name)}" style="width:100%;height:auto;display:block">` : ""}</div>
          <div>
            <h2 style="margin:0 0 12px">${escapeHtml(detail.name)}</h2>
            <p style="font-size:22px;font-weight:700;margin:0 0 8px">${money(detail.price, detail.currency)}</p>
            <p style="margin:0 0 12px">Availability: ${stockText}</p>
            ${detail.sku ? `<p style="margin:0 0 12px">SKU: ${escapeHtml(detail.sku)}</p>` : ""}
            <p style="display:flex;gap:8px;flex-wrap:wrap;margin:0 0 16px">
              <button type="button" id="zk-qv-cart" style="background:#2271b1;color:#fff;border:0;padding:10px 16px;cursor:pointer">Add to cart</button>
              <a href="/pieces/${encodeURIComponent(detail.slug)}" style="display:inline-block;background:#111;color:#fff;padding:10px 16px;text-decoration:none">View details</a>
            </p>
            ${detail.description ? `<div style="margin:0;line-height:1.5;white-space:pre-wrap">${escapeHtml(plainText(detail.description))}</div>` : ""}
          </div>
        </div>
      </div>
    `;
    overlay.querySelector("#zk-qv-close").onclick = closeQuickView;
    overlay.querySelector("#zk-qv-cart").onclick = () => addToCart(detail, 1);
  }

  function hideOverlays() {
    document.querySelectorAll("#moove_gdpr_cookie_info_bar, #moove_gdpr_cookie_modal, .ht-ctc-chat").forEach((el) => {
      el.remove();
    });
  }

  function pageHost() {
    return (
      document.querySelector("#primary .woocommerce, .entry-content .woocommerce, main .woocommerce, #main .woocommerce") ||
      document.querySelector("#primary, .site-content, #content") ||
      document.body
    );
  }

  function hideNativeCommerce() {
    document.querySelectorAll("#primary .woocommerce > :not(#zk-cart-box):not(#zk-account-box):not(#zk-checkout-box), .entry-content .woocommerce > :not(#zk-cart-box):not(#zk-account-box):not(#zk-checkout-box)").forEach((el) => {
      el.style.display = "none";
    });
  }

  function rewriteNav() {
    document.querySelectorAll("a[href]").forEach((link) => {
      const href = link.getAttribute("href") || "";
      if (!href || href === "#" || href.startsWith("#") || href.startsWith("javascript:") || href.startsWith("mailto:") || href.startsWith("tel:")) {
        return;
      }
      const path = resolvePath(href);
      if (/\/cart\/?$/.test(path) || /\/cart\/index\.html$/.test(path)) {
        link.setAttribute("href", "/cart/");
      }
      if (path.includes("lost-password") || href.includes("action=lostpassword")) {
        link.setAttribute("href", "/wp-login.php?action=lostpassword");
      } else if (path.includes("my-account") || href.includes("wp-login.php") || path.includes("wp-login.php")) {
        const next = encodeURIComponent(location.pathname + location.search);
        link.setAttribute("href", loggedIn ? "/my-account" : "/wp-login.php?redirect_to=" + next);
      }
      if (path.includes("stripe-checkout") || /\/checkout\/?$/.test(path) || /\/checkout\/index\.html$/.test(path)) {
        link.setAttribute("href", "/checkout/");
      }
      const slug = slugFromHref(href);
      if (slug) link.setAttribute("href", "/pieces/" + encodeURI(slug) + "/");
    });
    document.querySelectorAll(".cart-container, a.cart-container").forEach((el) => {
      el.setAttribute("href", "/cart/");
    });
  }

  function applyCatalog() {
    const { bySlug, bySku } = productMaps();
    document.querySelectorAll("li.product, .product, .type-product").forEach((card) => {
      const link = [...card.querySelectorAll("a[href]")].find((item) => slugFromHref(item.getAttribute("href") || ""));
      const skuEl = card.querySelector("[data-product_sku]");
      const product =
        (skuEl && bySku.get(skuEl.getAttribute("data-product_sku"))) ||
        bySlug.get(slugFromHref(link?.getAttribute("href") || ""));
      if (!product) return;
      if (!product.published) {
        card.style.display = "none";
        return;
      }
      card.querySelectorAll(".price, .woocommerce-Price-amount, .amount").forEach((el) => {
        if (el.closest(".price") && el !== card.querySelector(".price")) return;
      });
      const priceBox = card.querySelector(".price");
      if (priceBox) priceBox.innerHTML = "<span class='woocommerce-Price-amount amount'>" + money(product.price, product.currency) + "</span>";
    });

    const pageSlug = slugFromPath();
    if (pageSlug) {
      const product = bySlug.get(pageSlug);
      if (!product) return;
      if (!product.published) {
        const host = document.querySelector(".product, #primary, .site-content") || document.body;
        const note = document.createElement("p");
        note.textContent = "此商品已下架";
        note.style.cssText = "padding:16px;background:#fff;border:1px solid #ddd;margin:16px 0";
        host.prepend(note);
        document.querySelectorAll(".single_add_to_cart_button, form.cart").forEach((el) => {
          el.style.display = "none";
        });
        return;
      }
      document.querySelectorAll(".summary .price, .entry-summary .price, p.price").forEach((el) => {
        el.innerHTML = "<span class='woocommerce-Price-amount amount'>" + money(product.price, product.currency) + "</span>";
      });
    }
  }

  function renderCartPage() {
    if (!/\/cart\/?$/.test(location.pathname) && !location.pathname.endsWith("/cart/index.html")) return;
    const map = productMaps().bySlug;
    const cart = readCart();
    const host = pageHost();
    let box = document.getElementById("zk-cart-box");
    if (!box) {
      box = document.createElement("div");
      box.id = "zk-cart-box";
      host.prepend(box);
    }
    hideNativeCommerce();
    box.style.cssText = "max-width:960px;margin:24px auto;padding:16px;background:#fff;position:relative;z-index:20;visibility:visible";
    if (!cart.length) {
      box.innerHTML = "<h2>Cart</h2><p>Your cart is empty.</p><p><a href='/shop/'>Return to shop</a></p>";
      return;
    }
    let total = 0;
    const rows = cart
      .map((item) => {
        const product = map.get(item.slug);
        if (!product || !product.published) return "";
        const line = Number(product.price) * Number(item.quantity);
        total += line;
        return `<tr>
          <td style="padding:8px 0">${product.name}</td>
          <td>${item.quantity}</td>
          <td>${money(line, product.currency)}</td>
          <td><button data-remove="${product.slug}" type="button">Remove</button></td>
        </tr>`;
      })
      .join("");
    box.innerHTML = `
      <h2>Cart</h2>
      <table style="width:100%;margin-top:12px;border-collapse:collapse">${rows}</table>
      <p style="text-align:right;font-weight:700;margin-top:16px">Total ${money(total, "HKD")}</p>
      <p style="text-align:right"><a href="/checkout/" style="display:inline-block;background:#111;color:#fff;padding:10px 16px;text-decoration:none">Proceed to checkout</a></p>
    `;
    box.querySelectorAll("[data-remove]").forEach((btn) => {
      btn.addEventListener("click", () => {
        writeCart(readCart().filter((item) => item.slug !== btn.getAttribute("data-remove")));
        renderCartPage();
      });
    });
  }

  async function renderAccountPage() {
    if (/\/my-account\/lost-password/.test(location.pathname)) {
      location.replace("/wp-login.php?action=lostpassword");
      return;
    }
    if (/\/my-account\/?$/.test(location.pathname) || location.pathname.endsWith("/my-account/index.html")) {
      return;
    }
  }

  function isCheckoutPath() {
    return /\/checkout\/?$/.test(location.pathname) || location.pathname.endsWith("/checkout/index.html");
  }

  function isThankYouPath() {
    return location.pathname.includes("/checkout/order-received");
  }

  function collectBilling(form) {
    const billing = {};
    [
      "billing_first_name",
      "billing_last_name",
      "billing_country",
      "billing_address_1",
      "billing_address_2",
      "billing_city",
      "billing_state",
      "billing_postcode",
      "billing_phone",
      "billing_email",
      "shipping_first_name",
      "shipping_last_name",
      "shipping_country",
      "shipping_address_1",
      "shipping_address_2",
      "shipping_city",
      "shipping_state",
      "shipping_postcode",
      "order_comments",
    ].forEach((name) => {
      const field = form.querySelector("[name='" + name + "']");
      billing[name] = field ? field.value : "";
    });
    const ship = form.querySelector("[name='ship_to_different_address']");
    billing.ship_to_different_address = ship && ship.checked ? "1" : "";
    return billing;
  }

  function clearCardFields(form) {
    ["dhpay_number", "expiryDate", "dhpay_checkcode", "cardnocardno", "cvvcvv"].forEach((name) => {
      form.querySelectorAll("[name='" + name + "'], #" + name).forEach((el) => {
        el.value = "";
      });
    });
  }

  function prepareMockCardFields(form) {
    const card = form.querySelector("#cardnocardno, [name='dhpay_number']");
    const expiry = form.querySelector("#expiryDate, [name='expiryDate']");
    const cvv = form.querySelector("#cvvcvv, [name='dhpay_checkcode']");
    if (card) {
      card.setAttribute("pattern", "[0-9 ]*");
      card.removeAttribute("required");
    }
    if (expiry) {
      expiry.removeAttribute("pattern");
      expiry.removeAttribute("required");
      expiry.setAttribute("maxlength", "7");
      expiry.setAttribute("placeholder", "MM/YY");
      if (expiry.getAttribute("data-zk-expiry") !== "1") {
        expiry.setAttribute("data-zk-expiry", "1");
        expiry.addEventListener("input", () => {
          const digits = expiry.value.replace(/\D/g, "").slice(0, 4);
          expiry.value = digits.length > 2 ? digits.slice(0, 2) + "/" + digits.slice(2) : digits;
        });
      }
    }
    if (cvv) {
      cvv.setAttribute("pattern", "[0-9]*");
      cvv.removeAttribute("required");
    }
  }

  async function renderCheckoutPage() {
    if (/\/stripe-checkout\/?/.test(location.pathname) || location.pathname.includes("/stripe-checkout")) {
      location.replace("/checkout/");
      return;
    }

    if (isThankYouPath()) {
      const orderNo = new URLSearchParams(location.search).get("order");
      const notice = document.querySelector(".woocommerce-thankyou-order-received, .woocommerce-order");
      if (notice && orderNo && !document.getElementById("zk-order-no")) {
        const p = document.createElement("p");
        p.id = "zk-order-no";
        p.textContent = "Order number: " + orderNo;
        notice.appendChild(p);
      }
      return;
    }

    if (!isCheckoutPath()) return;

    await catalogPromise;
    const cart = readCart();
    if (!cart.length) {
      location.replace("/cart/");
      return;
    }

    const map = productMaps().bySlug;
    let total = 0;
    const rows = cart
      .map((item) => {
        const product = map.get(item.slug);
        if (!product || !product.published) return "";
        const line = Number(product.price) * Number(item.quantity);
        total += line;
        return `<tr class="cart_item"><td class="product-name">${escapeHtml(product.name)} <strong class="product-quantity">× ${item.quantity}</strong></td><td class="product-total">${money(line, product.currency)}</td></tr>`;
      })
      .join("");

    const tbody = document.querySelector(".woocommerce-checkout-review-order-table tbody, #order_review tbody");
    if (tbody) tbody.innerHTML = rows;
    document.querySelectorAll(".cart-subtotal .amount, .cart-subtotal .woocommerce-Price-amount, .order-total .amount, .order-total .woocommerce-Price-amount").forEach((el) => {
      el.textContent = money(total, "HKD");
    });
    document.querySelectorAll(".cart-subtotal td, .order-total td").forEach((cell) => {
      if (!cell.querySelector(".amount")) cell.innerHTML = money(total, "HKD");
    });

    const form = document.querySelector("form.checkout, form.woocommerce-checkout");
    if (!form || form.getAttribute("data-zk-bound") === "1") return;
    form.setAttribute("data-zk-bound", "1");
    form.setAttribute("action", "/checkout/");
    prepareMockCardFields(form);

    const session = await fetch("/api/auth/session").then((res) => res.json()).catch(() => ({ loggedIn: false }));
    if (session.loggedIn && session.email) {
      const emailField = form.querySelector("#billing_email");
      if (emailField && !emailField.value) emailField.value = session.email;
    }

    const payBox = document.querySelector("#payment, .form-row.place-order") || form;
    if (!document.getElementById("zk-pay-fail")) {
      const note = document.createElement("p");
      note.id = "zk-pay-note";
      note.style.cssText = "margin:12px 0;font-size:13px;color:#555";
      note.textContent = "Mock payment is enabled for testing. Card numbers are not sent or stored.";
      const fail = document.createElement("button");
      fail.type = "button";
      fail.id = "zk-pay-fail";
      fail.className = "button";
      fail.textContent = "Simulate failed payment";
      fail.style.marginLeft = "8px";
      payBox.appendChild(note);
      payBox.appendChild(fail);
    }

    const msg = document.createElement("p");
    msg.id = "zk-pay-msg";
    payBox.appendChild(msg);

    async function submitCheckout(result) {
      msg.textContent = "Processing...";
      const billing = collectBilling(form);
      clearCardFields(form);
      const res = await fetch("/api/checkout/guest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: readCart(), billing, result }),
      });
      const data = await res.json();
      if (!res.ok || data.status === "failed") {
        msg.textContent = data.error || "Payment failed";
        return;
      }
      localStorage.removeItem(CART_KEY);
      location.href = data.redirect || "/checkout/order-received/";
    }

    form.addEventListener(
      "submit",
      (event) => {
        event.preventDefault();
        event.stopPropagation();
        submitCheckout("success");
      },
      true,
    );
    document.getElementById("zk-pay-fail").onclick = () => submitCheckout("fail");
  }

  document.addEventListener(
    "click",
    function (event) {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;
      if (isQuickViewTarget(target)) {
        event.preventDefault();
        event.stopPropagation();
        if (typeof event.stopImmediatePropagation === "function") event.stopImmediatePropagation();
        openQuickView(target.closest(".yith-wcqv-button, a.yith-wcqv-button"));
        return;
      }
      if (!isAddToCartTarget(target)) return;
      event.preventDefault();
      event.stopPropagation();
      if (typeof event.stopImmediatePropagation === "function") event.stopImmediatePropagation();
      const el = target.closest(
        ".add_to_cart_button, .single_add_to_cart_button, .ajax_add_to_cart, .ast-on-card-button, button[name='add-to-cart'], a[href*='add-to-cart']",
      );
      const qtyInput = document.querySelector("input.qty");
      const qty = Math.max(1, Number(el.getAttribute("data-quantity") || (qtyInput && qtyInput.value) || 1));
      catalogPromise.then(() => addToCart(findProduct(el), qty)).catch(() => toast("加入購物車失敗"));
    },
    true,
  );

  document.addEventListener(
    "submit",
    function (event) {
      const form = event.target;
      if (!(form instanceof HTMLFormElement)) return;
      if (!form.classList.contains("cart") && !form.querySelector("[name='add-to-cart']")) return;
      event.preventDefault();
      const qtyInput = form.querySelector("input.qty");
      catalogPromise.then(() => addToCart(findProduct(form), qtyInput ? qtyInput.value : 1)).catch(() => toast("加入購物車失敗"));
    },
    true,
  );

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeQuickView();
  });

  async function boot() {
    hideOverlays();
    const session = await fetch("/api/auth/session").then((res) => res.json()).catch(() => ({ loggedIn: false }));
    loggedIn = Boolean(session.loggedIn);
    rewriteNav();
    updateCartCount(readCart());
    await catalogPromise;
    applyCatalog();
    updateCartCount(readCart());
    renderCartPage();
    await renderAccountPage();
    await renderCheckoutPage();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
