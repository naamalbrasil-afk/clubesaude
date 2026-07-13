(function () {
  "use strict";
  var PIXEL_ID = "1583382319812723";
  var GA_MEASUREMENT_ID = "G-E2G17C166H";
  var CONSENT_KEY = "csm_meta_consent";
  var initialized = false;
  var analyticsInitialized = false;
  var pricingViewed = false;

  function injectStyles() {
    var style = document.createElement("style");
    style.textContent =
      ".csm-cookie{position:fixed;left:18px;right:18px;bottom:18px;z-index:99999;max-width:760px;margin:auto;padding:18px 20px;background:#071d2b;color:#fff;border:1px solid rgba(255,255,255,.16);border-radius:18px;box-shadow:0 18px 55px rgba(0,0,0,.3);font:14px/1.45 Arial,sans-serif;display:flex;gap:18px;align-items:center}" +
      ".csm-cookie p{margin:0;flex:1}.csm-cookie-actions{display:flex;gap:9px;flex-wrap:wrap}" +
      ".csm-cookie button{border:0;border-radius:999px;padding:10px 16px;font-weight:700;cursor:pointer}" +
      ".csm-cookie-accept{background:#e7b656;color:#071d2b}.csm-cookie-reject{background:transparent;color:#fff;outline:1px solid rgba(255,255,255,.45)}" +
      ".csm-privacy{position:fixed;left:12px;bottom:10px;z-index:9998;border:0;background:rgba(7,29,43,.88);color:#fff;border-radius:999px;padding:7px 11px;font:11px Arial,sans-serif;cursor:pointer}" +
      "@media(max-width:640px){.csm-cookie{align-items:stretch;flex-direction:column}.csm-cookie-actions button{flex:1}}";
    document.head.appendChild(style);
  }

  function initPixel() {
    if (initialized) return;
    initialized = true;
    !(function (f, b, e, v, n, t, s) {
      if (f.fbq) return;
      n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n;
      n.push = n; n.loaded = true; n.version = "2.0"; n.queue = [];
      t = b.createElement(e); t.async = true; t.src = v;
      s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
    })(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
    fbq("init", PIXEL_ID);
    fbq("track", "PageView");
    fbq("track", "ViewContent", {
      content_ids: ["clube_saude_mental"], content_name: "Clube da Saúde Mental",
      content_type: "product", value: 9.9, currency: "BRL"
    });
    observePricing();
  }

  function initAnalytics() {
    if (analyticsInitialized) return;
    analyticsInitialized = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    var script = document.createElement("script");
    script.async = true;
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(GA_MEASUREMENT_ID);
    document.head.appendChild(script);
    gtag("js", new Date());
    gtag("config", GA_MEASUREMENT_ID, {
      anonymize_ip: true,
      send_page_view: true
    });
    observePricing();
  }

  function initTracking() {
    initPixel();
    initAnalytics();
  }

  function trackCheckout(link) {
    var annual = /anual/i.test(link.textContent) || /[?&]off=/.test(link.href);
    var plan = annual ? "plano_anual" : "plano_mensal";
    var value = annual ? 99.9 : 9.9;
    var name = annual ? "Clube da Saúde Mental - Anual" : "Clube da Saúde Mental - Mensal";
    if (initialized && typeof fbq === "function") {
      fbq("trackCustom", "SelectPlan", { plan: plan, value: value, currency: "BRL" });
      fbq("track", "InitiateCheckout", {
        content_ids: [plan], content_name: name,
        content_type: "product", num_items: 1, value: value, currency: "BRL"
      });
    }
    if (analyticsInitialized && typeof gtag === "function") {
      var item = { item_id: plan, item_name: name, item_category: "Assinatura", price: value, quantity: 1 };
      gtag("event", "select_item", { item_list_name: "Planos", items: [item] });
      gtag("event", "begin_checkout", { currency: "BRL", value: value, items: [item] });
    }
  }

  function observePricing() {
    var pricing = document.getElementById("oferta");
    if (!pricing || !("IntersectionObserver" in window)) return;
    var observer = new IntersectionObserver(function (entries) {
      if (!pricingViewed && entries[0] && entries[0].isIntersecting) {
        pricingViewed = true;
        if (initialized && typeof fbq === "function") {
          fbq("trackCustom", "ViewPricing", { product: "clube_saude_mental" });
        }
        if (analyticsInitialized && typeof gtag === "function") {
          gtag("event", "view_item_list", {
            item_list_id: "planos_clube_saude",
            item_list_name: "Planos",
            items: [
              { item_id: "plano_mensal", item_name: "Clube da Saúde Mental - Mensal", item_category: "Assinatura", price: 9.9 },
              { item_id: "plano_anual", item_name: "Clube da Saúde Mental - Anual", item_category: "Assinatura", price: 99.9 }
            ]
          });
        }
        observer.disconnect();
      }
    }, { threshold: 0.35 });
    observer.observe(pricing);
  }

  function preserveCampaignParameters() {
    var source = new URLSearchParams(window.location.search);
    var allowed = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid"];
    document.querySelectorAll('a[href*="pay.hotmart.com"]').forEach(function (link) {
      try {
        var target = new URL(link.href);
        allowed.forEach(function (key) {
          if (source.get(key) && !target.searchParams.get(key)) target.searchParams.set(key, source.get(key));
        });
        link.href = target.toString();
      } catch (_) {}
    });
  }

  function removeBanner() {
    var banner = document.querySelector(".csm-cookie");
    if (banner) banner.remove();
  }

  function setConsent(value) {
    localStorage.setItem(CONSENT_KEY, value);
    removeBanner();
    if (value === "granted") initTracking();
  }

  function showBanner() {
    removeBanner();
    var banner = document.createElement("div");
    banner.className = "csm-cookie";
    banner.setAttribute("role", "dialog");
    banner.setAttribute("aria-label", "Preferências de privacidade");
    banner.innerHTML = "<p>Usamos cookies de medição para entender visitas, uso da página e compras originadas pelos nossos canais. Você pode aceitar ou recusar o rastreamento.</p>" +
      '<div class="csm-cookie-actions"><button class="csm-cookie-reject" type="button">Recusar</button><button class="csm-cookie-accept" type="button">Aceitar</button></div>';
    banner.querySelector(".csm-cookie-accept").addEventListener("click", function () { setConsent("granted"); });
    banner.querySelector(".csm-cookie-reject").addEventListener("click", function () { setConsent("denied"); });
    document.body.appendChild(banner);
  }

  function addPrivacyControl() {
    var button = document.createElement("button");
    button.className = "csm-privacy"; button.type = "button"; button.textContent = "Privacidade";
    button.addEventListener("click", showBanner);
    document.body.appendChild(button);
  }

  document.addEventListener("click", function (event) {
    var link = event.target.closest && event.target.closest('a[href*="pay.hotmart.com"]');
    if (link) trackCheckout(link);
  }, true);

  document.addEventListener("DOMContentLoaded", function () {
    injectStyles(); preserveCampaignParameters(); addPrivacyControl();
    var consent = localStorage.getItem(CONSENT_KEY);
    if (consent === "granted") initTracking();
    else if (consent !== "denied") showBanner();
  });
})();
