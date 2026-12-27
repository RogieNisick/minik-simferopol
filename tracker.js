(() => {
  // После деплоя облачного бота укажите его базовый URL, например: "https://minik-bot.onrender.com"
  const DEFAULT_API_BASE = "";

  const params = new URLSearchParams(location.search);
  const apiOverride = params.get("api");
  const API_BASE = (apiOverride || window.MINIK_API_BASE || DEFAULT_API_BASE).replace(/\/+$/, "");

  function detectSource() {
    const utm = (params.get("utm_source") || params.get("src") || "").trim().toLowerCase();
    if (utm) {
      sessionStorage.setItem("minik_src", utm);
      return utm;
    }
    const saved = sessionStorage.getItem("minik_src");
    if (saved) return saved;
    const ref = (document.referrer || "").toLowerCase();
    let src = "direct";
    if (ref.includes("vk.com") || ref.includes("vk.ru")) src = "vk";
    else if (ref.includes("avito.ru")) src = "avito";
    else if (ref.includes("yandex.") || ref.includes("ya.ru")) src = "yandex_search";
    else if (ref.includes("profi.ru")) src = "profi";
    else if (ref.includes("perevozka24")) src = "perevozka24";
    else if (ref.includes("exkavator.ru")) src = "exkavator";
    else if (ref.includes("google.")) src = "google_search";
    else if (ref) src = "referral";
    sessionStorage.setItem("minik_src", src);
    return src;
  }

  const source = detectSource();
  const campaign = (params.get("utm_campaign") || "").trim();
  const medium = (params.get("utm_medium") || "").trim();

  function sendEvent(eventName, meta = {}) {
    if (!API_BASE) return;
    const payload = JSON.stringify({
      event: eventName,
      source,
      campaign,
      medium,
      path: location.pathname,
      referrer: document.referrer || "",
      meta
    });
    const url = API_BASE + "/api/event";
    if (navigator.sendBeacon) {
      const blob = new Blob([payload], { type: "application/json" });
      navigator.sendBeacon(url, blob);
    } else {
      fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: payload, keepalive: true }).catch(() => {});
    }
  }

  // 1 визит на сессию
  if (!sessionStorage.getItem("minik_visit_sent")) {
    sessionStorage.setItem("minik_visit_sent", "1");
    sendEvent("visit");
  }

  // Клики по телефону, ВК, Авито
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a");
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

  // Отправка заявки напрямую в Telegram-бота
  const sendBtn = document.querySelector("#sendLeadBtn");
  const statusEl = document.querySelector("#status");
  if (sendBtn) {
    sendBtn.addEventListener("click", async () => {
      const name = (document.querySelector("#leadName")?.value || "").trim();
      const phone = (document.querySelector("#leadPhone")?.value || "").trim();
      const text = (document.querySelector("#message")?.value || "").trim();
      const total = document.querySelector("#total")?.textContent || "";
      const hours = document.querySelector("#hours")?.textContent || "";

      if (phone.replace(/\D/g, "").length < 10) {
        statusEl.textContent = "Укажите номер телефона (10–11 цифр), чтобы оператор смог перезвонить.";
        document.querySelector("#leadPhone")?.focus();
        return;
      }

      if (!API_BASE) {
        statusEl.textContent = "Онлайн-отправка подключается. Нажмите «Скопировать» и отправьте во ВКонтакте/Авито или позвоните +7 978 292-30-95.";
        return;
      }

      sendBtn.disabled = true;
      statusEl.textContent = "Отправляем заявку оператору…";
      try {
        const res = await fetch(API_BASE + "/api/lead", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, phone, message: text, total, hours, source, campaign, medium })
        });
        if (!res.ok) throw new Error("HTTP " + res.status);
        statusEl.textContent = "Заявка отправлена! Оператор свяжется с вами в ближайшее время.";
      } catch {
        statusEl.textContent = "Не удалось отправить онлайн. Скопируйте текст ниже или позвоните +7 978 292-30-95.";
      } finally {
        sendBtn.disabled = false;
      }
    });
  }
})();
