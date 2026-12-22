/* إعدادات الصفحة — عدّل هذه القيم فقط */
const CONFIG = {
  email: "info@jadeed-sy.com",
  whatsapp: "963996648996",
  // مفتاح مجاني من web3forms.com لاستلام الطلبات على البريد مباشرة.
  // إذا بقي فارغاً يُفتح برنامج البريد عند الزائر برسالة جاهزة.
  web3formsKey: "",
  // غيّرها إلى true لإظهار زر "أرسل الطلب عبر واتساب" بعد الإرسال.
  whatsappQuote: false
};

// الوضع النهاري / الليلي
const root = document.documentElement;
const themeButton = document.querySelector(".theme");
const themeMeta = document.querySelector('meta[name="theme-color"]');

function applyTheme(theme) {
  root.dataset.theme = theme;
  themeButton.setAttribute("aria-pressed", theme === "dark");
  themeMeta.content = theme === "dark" ? "#0f172a" : "#ffffff";
}
applyTheme(root.dataset.theme);
themeButton.addEventListener("click", () => {
  const theme = root.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(theme);
  try { localStorage.setItem("theme", theme); } catch {}
});

// قائمة اللغات
const lang = document.querySelector(".lang");
const langButton = lang.querySelector("button");
const langMenu = lang.querySelector("ul");

function setMenu(open) {
  langMenu.hidden = !open;
  langButton.setAttribute("aria-expanded", open);
}
langButton.addEventListener("click", () => setMenu(langMenu.hidden));
document.addEventListener("click", event => {
  if (!lang.contains(event.target) || event.target.closest("a")) setMenu(false);
});
lang.addEventListener("focusout", event => {
  if (event.relatedTarget && !lang.contains(event.relatedTarget)) setMenu(false);
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && !langMenu.hidden) {
    setMenu(false);
    langButton.focus();
  }
});

// الحركة عند التمرير
function countUp(element) {
  const to = Number(element.dataset.count);
  const from = Number(element.dataset.from);
  const start = performance.now();
  const step = now => {
    const progress = Math.min((now - start) / 1400, 1);
    const eased = 1 - (1 - progress) ** 3;
    element.textContent = Math.round(from + (to - from) * eased);
    if (progress < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  root.classList.add("anim");
  document.querySelectorAll("[data-count]").forEach(n => (n.textContent = n.dataset.from));
  const observer = new IntersectionObserver(entries => {
    let order = 0;
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.style.setProperty("--d", `${Math.min(order++, 4) * 90}ms`);
      entry.target.classList.add("in");
      entry.target.querySelectorAll("[data-count]").forEach(countUp);
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.15 });
  document.querySelectorAll(".reveal").forEach(el => observer.observe(el));
}

// خريطة التغطية
const picked = document.querySelector(".picked");
document.querySelectorAll(".gov").forEach(area => {
  area.addEventListener("click", () => {
    document.querySelector(".gov.on")?.classList.remove("on");
    area.classList.add("on");
    picked.textContent = area.dataset.info;
  });
});

// لوحة التحكم التجريبية
const room = document.querySelector(".room");
document.querySelectorAll("[data-toggle]").forEach(button => {
  button.addEventListener("click", () => {
    const on = room.classList.toggle(button.dataset.toggle);
    button.setAttribute("aria-pressed", on);
  });
});

// نموذج طلب عرض السعر
const form = document.querySelector("#quote-form");
const status = form.querySelector(".status");
const waLink = form.querySelector(".wa-send");

function summary(data) {
  const lines = [];
  form.querySelectorAll("[data-label]").forEach(field => {
    const name = field.dataset.label;
    const value = data.getAll(field.dataset.name).join("، ");
    if (value) lines.push(`${name}: ${value}`);
  });
  return lines.join("\n");
}

form.addEventListener("submit", async event => {
  event.preventDefault();
  const data = new FormData(form);
  if (data.get("botcheck")) return;

  const text = summary(data);
  const subject = form.dataset.subject;
  const button = form.querySelector("[type=submit]");

  if (CONFIG.whatsappQuote) {
    waLink.href = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(`${subject}\n${text}`)}`;
    waLink.hidden = false;
  }

  if (!CONFIG.web3formsKey) {
    location.href = `mailto:${CONFIG.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
    status.textContent = form.dataset.mail;
    return;
  }

  button.disabled = true;
  status.textContent = form.dataset.sending;
  try {
    const response = await fetch("https://api.web3forms.com/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        access_key: CONFIG.web3formsKey,
        subject,
        from_name: data.get("name"),
        email: data.get("email") || CONFIG.email,
        message: text
      })
    });
    const result = await response.json();
    if (!result.success) throw new Error(result.message);
    status.textContent = form.dataset.ok;
    form.reset();
  } catch {
    status.textContent = form.dataset.fail;
  } finally {
    button.disabled = false;
  }
});
