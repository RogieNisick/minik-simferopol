(() => {
  const API_BASE = "https://minik-bot.onrender.com";
  const params = new URLSearchParams(location.search);
  const referrer = readReferrer();
  const counter = 116275344;
  const live = location.origin === "https://rogienisick.github.io" &&
    location.pathname.startsWith("/minik-simferopol/");

  // Send only the landing URL and campaign tags. Never pass form fields to goals.
  if (live) {
    try {
      const page = new URL(location.origin + location.pathname);
      for (const key of ["utm_source", "utm_campaign", "utm_medium", "job"]) {
        const value = params.get(key);
        if (value && /^[\p{L}\d_-]{1,64}$/u.test(value)) page.searchParams.set(key, value);
      }
      window.ym = window.ym || function () {
        (window.ym.a = window.ym.a || []).push(arguments);
      };
      window.ym.l = Date.now();
      const tag = document.createElement("script");
      tag.async = true;
      tag.src = "https://mc.yandex.ru/metrika/tag.js?id=" + counter;
      document.head.append(tag);
      window.ym(counter, "init", {
        url: page.href, referrer: referrer?.origin || "", webvisor: false,
        clickmap: false, trackLinks: false, accurateTrackBounce: true
      });
    } catch { /* Analytics must never block the calculator or form. */ }
  }

  function goal(name) {
    if (live) {
      try { window.ym?.(counter, "reachGoal", name); } catch {}
    }
  }

  function readReferrer() {
    try {
      const url = new URL(document.referrer);
      if (url.protocol === "https:" || url.protocol === "http:") return url;
    } catch {}
    return null;
  }

  function sessionGet(key) {
    try { return sessionStorage.getItem(key); } catch { return null; }
  }

  function sessionSet(key, value) {
    try { sessionStorage.setItem(key, value); } catch {}
  }

  function detectSource() {
    const utm = (params.get("utm_source") || params.get("src") || "").trim().toLowerCase().slice(0, 64);
    if (utm) return utm;
    const saved = sessionGet("minik_src");
    if (saved) return saved.slice(0, 64);
    const host = referrer?.hostname || "";
    const isDomain = domain => host === domain || host.endsWith("." + domain);
    let src = "direct";
    if (isDomain("vk.com") || isDomain("vk.ru")) src = "vk";
    else if (isDomain("avito.ru")) src = "avito";
    else if (isDomain("uslugi.yandex.ru") || isDomain("uslugi.yandex.com")) src = "yandex_uslugi";
    else if (isDomain("maps.yandex.ru") || isDomain("maps.yandex.com") ||
      (/^yandex\.(ru|com)$/.test(host) && /^\/(maps|profile)(\/|$)/.test(referrer.pathname))) src = "yandex_maps";
    else if (isDomain("ya.ru") || /(^|\.)yandex\.(ru|com|by|kz|uz|com\.tr)$/.test(host)) src = "yandex_search";
    else if (isDomain("profi.ru")) src = "profi";
    else if (isDomain("perevozka24.com") || isDomain("perevozka24.ru")) src = "perevozka24";
    else if (isDomain("exkavator.ru")) src = "exkavator";
    else if (isDomain("stroyportal.ru")) src = "stroyportal";
    else if (isDomain("instacrim.ru")) src = "instacrim";
    else if (isDomain("flagma.ru")) src = "flagma";
    else if (isDomain("drom.ru")) src = "drom";
    else if (isDomain("2gis.ru") || isDomain("2gis.com")) src = "2gis";
    else if (/(^|\.)google\.(com|[a-z]{2}|(?:co|com)\.[a-z]{2})$/.test(host)) src = "google_search";
    else if (host && host !== location.hostname) src = "referral";
    return src;
  }

  const source = detectSource();
  sessionSet("minik_src", source);
  const tagged = params.has("utm_source") || params.has("src");
  function attribution(key, max) {
    const saved = tagged ? "" : sessionGet("minik_" + key);
    const value = (params.get(key) ?? saved ?? "").trim().slice(0, max);
    sessionSet("minik_" + key, value);
    return value;
  }
  const campaign = attribution("utm_campaign", 128);
  const medium = attribution("utm_medium", 64);
  const eventUrl = API_BASE + "/api/event";

  function sendEvent(eventName, meta = {}) {
    if (eventName !== "visit") goal(eventName);
    const payload = JSON.stringify({
      event: eventName,
      source,
      campaign,
      medium,
      path: location.pathname.slice(0, 256),
      referrer: referrer?.origin.slice(0, 512) || "",
      meta
    });
    if (eventName !== "visit") {
      try {
        const blob = new Blob([payload], { type: "application/json" });
        if (navigator.sendBeacon?.(eventUrl, blob)) return;
      } catch {}
    }

    fetch(eventUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
      keepalive: true,
      credentials: "omit",
      redirect: "error"
    }).then(response => {
      if (eventName === "visit" && response.ok) sessionSet("minik_visit_sent", "1");
    }).catch(() => {});
  }

  if (!sessionGet("minik_visit_sent")) sendEvent("visit");

  // Клики по телефону, ВК, Авито
  document.addEventListener("click", (e) => {
    const a = e.target.closest?.("a");
    if (!a) return;
    const href = a.getAttribute("href") || "";
    const tag = a.dataset.track || "";
    if (href.startsWith("tel:") || tag === "phone") sendEvent("click_phone", { href });
    else if (tag === "vk" || href.includes("vk.ru") || href.includes("vk.com")) sendEvent("click_vk", { href });
    else if (tag === "avito" || href.includes("avito.ru")) sendEvent("click_avito", { href });
  });

  const prepareBtn = document.querySelector("#prepare");
  if (prepareBtn) {
    prepareBtn.addEventListener("click", () => {
      const total = document.querySelector("#total")?.textContent || "";
      const hours = document.querySelector("#hours")?.textContent || "";
      sendEvent("open_lead", { total, hours });
    });
  }

  const leadForm = document.querySelector("#leadForm");
  const sendBtn = document.querySelector("#sendLeadBtn");
  const statusEl = document.querySelector("#status");
  if (leadForm && sendBtn && statusEl) {
    let submittedBody;
    leadForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (sendBtn.disabled) return;
      const name = (document.querySelector("#leadName")?.value || "").trim();
      const phoneEl = document.querySelector("#leadPhone");
      const phone = phoneEl.value.trim();
      const text = (document.querySelector("#message")?.value || "").trim();
      const total = document.querySelector("#total")?.textContent || "";
      const hours = document.querySelector("#hours")?.textContent || "";

      const digits = phone.replace(/\D/g, "");
      if (!/^([78]?[0-9]{10})$/.test(digits) || !/^\+?[\d\s()-]+$/.test(phone)) {
        statusEl.textContent = "Укажите номер телефона из 10–11 цифр, чтобы оператор смог перезвонить.";
        phoneEl.focus();
        return;
      }

      const body = JSON.stringify({ name, phone, message: text, total, hours, source, campaign, medium });
      if (body === submittedBody) {
        statusEl.textContent = "Эта заявка уже принята. Оператор свяжется с вами по указанному телефону.";
        return;
      }

      sendBtn.disabled = true;
      statusEl.textContent = "Отправляем заявку оператору…";
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 60000);
      try {
        const res = await fetch(API_BASE + "/api/lead", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body,
          credentials: "omit",
          redirect: "error",
          signal: controller.signal
        });
        if (!res.ok || (await res.json())?.ok !== true) throw new Error("Lead rejected");
        submittedBody = body;
        if (digits.slice(-10) !== "0000000000") goal("lead_delivered");
        statusEl.textContent = "Заявка принята. Оператор свяжется с вами по указанному телефону.";
      } catch {
        statusEl.textContent = "Сайт не получил подтверждение заявки. Скопируйте расчёт для чата или позвоните +7 978 292-30-95.";
      } finally {
        clearTimeout(timeout);
        sendBtn.disabled = false;
      }
    });
    sendBtn.disabled = false;
  }
})();
