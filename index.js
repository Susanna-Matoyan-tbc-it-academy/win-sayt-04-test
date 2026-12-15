/* =========================================================
   НАСТРОЙКИ
   ========================================================= */
const CONFIG = {
  // Куда отправлять анкету. Например, адрес Formspree
  // ("https://formspree.io/f/xxxxxxx") или Google Apps Script.
  // Пока пусто — анкета не уходит никуда, только показывается "спасибо".
  // ВАЖНО: перед публикацией сайта обязательно заполните!
  formEndpoint: "",

  petalsCount: 14,       // сколько лепестков падает одновременно

  // Дата и время свадьбы для обратного отсчёта (формат: ГГГГ-ММ-ДДTЧЧ:ММ:СС+часовой пояс;
  // сейчас 17 ноября 2035, 16:00, Санкт-Петербург).
  // ИЗМЕНИТЕ на вашу дату. Если дата уже прошла, таймер покажет нули.
  weddingDate: "2035-11-17T16:00:00+03:00"
};

document.documentElement.classList.add("js");

/* =========================================================
   1. Загрузка: запуск первого экрана
   ========================================================= */
// Если на странице есть входной конверт — первый экран запускается при его открытии (см. раздел 1.1)
if (!document.getElementById("intro")) {
  window.addEventListener("load", () => {
    requestAnimationFrame(() => document.documentElement.classList.add("is-loaded"));
  });
  // Если load задерживается (медленные картинки) — не ждём дольше 1.2 c
  setTimeout(() => document.documentElement.classList.add("is-loaded"), 1200);
}

/* =========================================================
   1.1 Входной конверт: нажали — створки раскрылись — виден сайт
       + при нажатии включается музыка
   ========================================================= */
(function initIntro() {
  const intro = document.getElementById("intro");
  if (!intro) return;

  const root = document.documentElement;
  const main = document.querySelector(".invitation");
  const seal = document.getElementById("introSeal");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Сайт всегда начинается сверху, даже после обновления страницы
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  window.scrollTo(0, 0);

  root.classList.add("intro-active");
  if (main) main.inert = true;                       // пока конверт закрыт, под ним ничего не фокусируется
  if (seal) seal.focus({ preventScroll: true });

  let opened = false;
  const open = () => {
    if (opened) return;
    opened = true;

    // МУЗЫКА: запускается именно здесь, внутри нажатия гостя
    // (браузеры не разрешают играть звук без действия пользователя)
    const music = document.getElementById("bgMusic");
    if (music) { music.volume = 0.6; music.play().catch(() => {}); }

    intro.classList.add("is-open");
    if (main) main.inert = false;
    // Обложка начинает свою анимацию, когда створки уже разошлись
    setTimeout(() => root.classList.add("is-loaded"), reduce ? 100 : 650);
    // Убираем конверт с экрана совсем
    setTimeout(() => {
      intro.remove();
      root.classList.remove("intro-active");
    }, reduce ? 700 : 2000);
  };

  intro.addEventListener("click", open);             // нажатие в любое место конверта
})();

/* =========================================================
   2. Появление блоков при прокрутке
   ========================================================= */
(function initReveal() {
  const items = document.querySelectorAll("[data-reveal], [data-stagger]");
  if (!("IntersectionObserver" in window)) {
    items.forEach(el => el.classList.add("is-visible"));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: "0px 0px -6% 0px" });
  items.forEach(el => io.observe(el));
})();

/* =========================================================
   3. Падающие лепестки
   ========================================================= */
(function initPetals() {
  const box = document.getElementById("petals");
  if (!box || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const count = window.innerWidth < 600 ? Math.round(CONFIG.petalsCount * 0.6) : CONFIG.petalsCount;
  const rnd = (min, max) => Math.random() * (max - min) + min;

  for (let i = 0; i < count; i++) {
    const p = document.createElement("span");
    p.className = "petal";
    p.style.left = rnd(0, 100) + "%";
    p.style.setProperty("--s", rnd(9, 17).toFixed(1) + "px");
    p.style.setProperty("--d", rnd(11, 20).toFixed(1) + "s");
    p.style.setProperty("--delay", (-rnd(0, 20)).toFixed(1) + "s");
    p.style.setProperty("--x1", rnd(-60, 60).toFixed(0) + "px");
    p.style.setProperty("--x2", rnd(-110, 110).toFixed(0) + "px");
    box.appendChild(p);
  }

  // Пауза, когда вкладка неактивна — экономим батарею
  document.addEventListener("visibilitychange", () => {
    box.style.display = document.hidden ? "none" : "";
  });
})();

/* =========================================================
   4. Ссылки-заглушки (href="#"): не прыгаем в начало страницы,
      пока вы не вставили настоящую ссылку на карту
   ========================================================= */
document.querySelectorAll('a[href="#"]').forEach(a => {
  a.addEventListener("click", (e) => e.preventDefault());
});

/* =========================================================
   5. Анкета гостя
   ========================================================= */
(function initForm() {
  const form = document.getElementById("rsvp");
  if (!form) return;

  const status = document.getElementById("rsvpStatus");

  const setError = (name, on) => {
    const err = form.querySelector(`[data-error-for="${name}"]`);
    if (err) err.closest(".ank__field").classList.toggle("has-error", on);
  };

  form.addEventListener("input", (e) => {
    if (e.target.name) setError(e.target.name, false);
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const data = new FormData(form);
    const name = (data.get("name") || "").toString().trim();

    setError("name", !name);
    if (!name) {
      form.querySelector("#name").focus();
      return;
    }

    const payload = {
      name,
      presence: data.get("presence") || "",
      meal: data.get("meal") || ""
    };

    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    status.textContent = "Sending…";

    try {
      if (CONFIG.formEndpoint) {
        const res = await fetch(CONFIG.formEndpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", "Accept": "application/json" },
          body: JSON.stringify(payload)
        });
        if (!res.ok) throw new Error("Ошибка сервера");
      } else {
        console.warn("formEndpoint не задан в CONFIG — анкета никуда не отправлена:", payload);
      }
      form.classList.add("is-sent");
      status.textContent = "Thank you! Your response has been received.";
    } catch (err) {
      btn.disabled = false;
      status.textContent = "Could not send. Please check your connection and try again.";
    }
  });
})();

/* =========================================================
   6. Обратный отсчёт «До нашей встречи»
   ========================================================= */
(function initCountdown() {
  const section = document.getElementById("countdown");
  if (!section) return;

  const el = {
    days: document.getElementById("cdDays"),
    daysLbl: document.getElementById("cdDaysLbl"),
    hours: document.getElementById("cdHours"),
    hoursLbl: document.getElementById("cdHoursLbl"),
    mins: document.getElementById("cdMins"),
    minsLbl: document.getElementById("cdMinsLbl")
  };

  const target = new Date(CONFIG.weddingDate).getTime();
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pad = (n) => String(n).padStart(2, "0");

  // Единственное / множественное число: 1 day, 2 days
  const plural = (n, [one, many]) => (n === 1 ? one : many);

  const calc = () => {
    const diff = Math.max(0, target - Date.now());
    return {
      days: Math.floor(diff / 86400000),
      hours: Math.floor(diff / 3600000) % 24,
      mins: Math.floor(diff / 60000) % 60
    };
  };

  const render = (v) => {
    el.days.textContent = v.days;
    el.hours.textContent = pad(v.hours);
    el.mins.textContent = pad(v.mins);
    el.daysLbl.textContent = plural(v.days, ["day", "days"]);
    el.hoursLbl.textContent = plural(v.hours, ["hour", "hours"]);
    el.minsLbl.textContent = plural(v.mins, ["minute", "minutes"]);
  };

  let started = false;
  const tick = () => render(calc());

  // Числа «набегают» от нуля, когда блок появляется на экране
  const countUp = () => {
    const end = calc();
    if (reduce) { render(end); return; }
    const dur = 1800;
    const t0 = performance.now();
    const ease = (t) => 1 - Math.pow(1 - t, 3);
    const step = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      const k = ease(p);
      render({
        days: Math.round(end.days * k),
        hours: Math.round(end.hours * k),
        mins: Math.round(end.mins * k)
      });
      if (p < 1) requestAnimationFrame(step);
      else tick();
    };
    requestAnimationFrame(step);
  };

  const start = () => {
    if (started) return;
    started = true;
    countUp();
    setInterval(tick, 20000);
  };

  // Показываем реальные числа сразу (на случай, если JS-анимация не запустится)
  tick();

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      if (entries.some(e => e.isIntersecting)) { start(); io.disconnect(); }
    }, { threshold: 0.25 });
    io.observe(section);
  } else {
    start();
  }
})();