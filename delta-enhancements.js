(() => {
  if (window.__DELTA_ENHANCEMENTS_LOADED__) return;
  window.__DELTA_ENHANCEMENTS_LOADED__ = true;

  const WA_MAIN = "967771033789";
  const WA_STORE = "967733417468";
  const GREEN_DARK = "#042a12";
  const GREEN_MAIN = "#0b6e35";

  const style = document.createElement("style");
  style.textContent = `
    #delta-ptr {
      position: fixed; top: -60px; left: 50%; transform: translateX(-50%);
      z-index: 99998; background: ${GREEN_DARK}; color: #fff;
      padding: 8px 18px; border-radius: 999px; font-family: Cairo, Tajawal, sans-serif;
      font-size: 13px; font-weight: 700; box-shadow: 0 6px 20px rgba(0,0,0,.28);
      border: 1px solid rgba(255,255,255,.18); transition: top .2s ease; pointer-events: none;
    }
    #delta-toast {
      position: fixed; bottom: 86px; left: 50%; transform: translateX(-50%) translateY(20px);
      z-index: 99999; background: ${GREEN_DARK}; color: #fff; padding: 9px 18px;
      border-radius: 12px; font-family: Cairo, Tajawal, sans-serif; font-size: 13px;
      font-weight: 700; box-shadow: 0 8px 24px rgba(0,0,0,.32); opacity: 0;
      transition: opacity .25s ease, transform .25s ease; pointer-events: none;
      max-width: 90vw; text-align: center;
    }
    #delta-toast.show { opacity: 1; transform: translateX(-50%) translateY(0); }
    #delta-net-bar {
      position: fixed; top: 0; left: 0; right: 0; z-index: 99999;
      padding: 6px 12px; text-align: center; font-family: Cairo, Tajawal, sans-serif;
      font-size: 12px; font-weight: 700; color: #fff; display: none;
    }
    #delta-wa-fab {
      position: fixed; left: 14px; bottom: 84px; z-index: 99990;
      width: 48px; height: 48px; border-radius: 50%; border: none;
      background: #16a34a; color: #fff; font-size: 23px; cursor: pointer;
      display: flex; align-items: center; justify-content: center;
      box-shadow: 0 6px 18px rgba(22,163,74,.45); transition: transform .15s ease;
    }
    #delta-wa-fab:active { transform: scale(.92); }
    #delta-wa-sheet {
      position: fixed; inset: 0; z-index: 99997; background: rgba(0,0,0,.45);
      display: none; align-items: flex-end; justify-content: center;
    }
    #delta-wa-sheet.open { display: flex; }
    .delta-wa-card {
      width: 100%; max-width: 460px; background: #fff; color: #111;
      border-radius: 20px 20px 0 0; padding: 18px 18px 26px;
      font-family: Cairo, Tajawal, sans-serif; direction: rtl;
      box-shadow: 0 -10px 30px rgba(0,0,0,.22);
    }
    .delta-wa-card h3 { margin: 0 0 12px; font-size: 16px; color: ${GREEN_DARK}; font-weight: 800; }
    .delta-wa-btn {
      display: flex; align-items: center; justify-content: space-between;
      width: 100%; padding: 12px 14px; margin-bottom: 10px; border-radius: 12px;
      border: 1px solid #d1fae5; background: #f0fdf4; color: ${GREEN_DARK};
      font-family: inherit; font-size: 14px; font-weight: 700; text-decoration: none;
    }
    .delta-wa-cancel {
      width: 100%; padding: 10px; border: none; border-radius: 12px;
      background: #f3f4f6; color: #374151; font-family: inherit;
      font-size: 14px; font-weight: 700; cursor: pointer;
    }
  `;
  document.head.appendChild(style);

  const toastEl = document.createElement("div");
  toastEl.id = "delta-toast";
  document.body.appendChild(toastEl);
  let toastTimer = null;
  function showToast(msg, ms = 2200) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), ms);
  }

  function haptic(ms = 16) {
    try { if (navigator.vibrate) navigator.vibrate(ms); } catch (_) {}
  }
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("button, a, [role='button']");
    if (btn) haptic(14);
  }, { passive: true });

  const netBar = document.createElement("div");
  netBar.id = "delta-net-bar";
  document.body.appendChild(netBar);
  function updateNet() {
    if (!navigator.onLine) {
      netBar.style.display = "block";
      netBar.style.background = "#b91c1c";
      netBar.textContent = "لا يوجد اتصال بالإنترنت — يتم عرض آخر بيانات محفوظة";
    } else if (netBar.style.display === "block") {
      netBar.style.background = GREEN_MAIN;
      netBar.textContent = "عاد الاتصال بالإنترنت ✓";
      setTimeout(() => { netBar.style.display = "none"; }, 2200);
    }
  }
  window.addEventListener("offline", updateNet);
  window.addEventListener("online", updateNet);
  updateNet();

  const ptr = document.createElement("div");
  ptr.id = "delta-ptr";
  ptr.textContent = "↓ اسحب للتحديث";
  document.body.appendChild(ptr);
  let startY = 0;
  let pulling = false;
  let dist = 0;
  document.addEventListener("touchstart", (e) => {
    if (window.scrollY <= 2 && e.touches.length === 1) {
      startY = e.touches[0].clientY;
      pulling = true;
      dist = 0;
    }
  }, { passive: true });
  document.addEventListener("touchmove", (e) => {
    if (!pulling) return;
    dist = e.touches[0].clientY - startY;
    if (dist > 35 && window.scrollY <= 2) {
      ptr.style.top = Math.min(dist - 40, 26) + "px";
      ptr.textContent = dist > 95 ? "↑ اتركه للتحديث الآن" : "↓ اسحب للتحديث";
    }
  }, { passive: true });
  document.addEventListener("touchend", () => {
    if (!pulling) return;
    pulling = false;
    if (dist > 95 && window.scrollY <= 2) {
      haptic(24);
      ptr.style.top = "20px";
      ptr.textContent = "جاري تحديث البيانات...";
      setTimeout(() => location.reload(), 280);
    } else {
      ptr.style.top = "-60px";
    }
  }, { passive: true });

  const waFab = document.createElement("button");
  waFab.id = "delta-wa-fab";
  waFab.type = "button";
  waFab.setAttribute("aria-label", "تواصل واتساب");
  waFab.innerHTML = `<svg viewBox="0 0 32 32" width="26" height="26" fill="currentColor"><path d="M16 .5C7.4.5.5 7.4.5 16c0 2.8.7 5.5 2.1 7.9L.5 31.5l7.8-2c2.3 1.3 5 2 7.7 2 8.6 0 15.5-6.9 15.5-15.5S24.6.5 16 .5zm0 28.2c-2.4 0-4.7-.6-6.8-1.8l-.5-.3-4.6 1.2 1.2-4.5-.3-.5c-1.3-2.1-2-4.5-2-7 0-7.1 5.8-12.9 12.9-12.9S28.9 8.7 28.9 16 23.1 28.7 16 28.7zm7.1-9.6c-.4-.2-2.3-1.1-2.6-1.3-.4-.1-.6-.2-.9.2s-1 1.3-1.2 1.5-.4.3-.8.1c-.4-.2-1.6-.6-3.1-1.9-1.1-1-1.9-2.3-2.1-2.7-.2-.4 0-.6.2-.8l.6-.7c.2-.2.3-.4.4-.6.1-.3.1-.5 0-.7s-.9-2.1-1.2-2.9c-.3-.8-.6-.7-.9-.7h-.7c-.3 0-.7.1-1 .5s-1.3 1.3-1.3 3.1 1.4 3.6 1.6 3.9c.2.2 2.7 4.2 6.6 5.8 3.9 1.7 3.9 1.1 4.6 1 .7-.1 2.3-.9 2.6-1.8.3-.9.3-1.7.2-1.8-.1-.2-.4-.3-.8-.5z"/></svg>`;
  document.body.appendChild(waFab);

  const waSheet = document.createElement("div");
  waSheet.id = "delta-wa-sheet";
  waSheet.innerHTML = `
    <div class="delta-wa-card">
      <h3>تواصل مع أكاديمية دلتا أبين</h3>
      <a id="delta-wa-main" class="delta-wa-btn" href="#" target="_blank" rel="noopener">
        <span>إدارة الأكاديمية والاستفسارات</span>
        <span dir="ltr">+967 771 033 789</span>
      </a>
      <a id="delta-wa-store" class="delta-wa-btn" href="#" target="_blank" rel="noopener">
        <span>المتجر ومتابعة الطلبات</span>
        <span dir="ltr">+967 733 417 468</span>
      </a>
      <button type="button" class="delta-wa-cancel">إغلاق</button>
    </div>
  `;
  document.body.appendChild(waSheet);

  function buildWaLink(phone, label) {
    const title = document.title || "تطبيق أكاديمية دلتا أبين الرياضية";
    const msg = `السلام عليكم، أتواصل معكم من داخل ${title} بخصوص: ${label}`;
    return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
  }

  waFab.addEventListener("click", () => {
    haptic(20);
    waSheet.querySelector("#delta-wa-main").href = buildWaLink(WA_MAIN, "استفسار عام");
    waSheet.querySelector("#delta-wa-store").href = buildWaLink(WA_STORE, "طلب من المتجر / متابعة حالة الطلب");
    waSheet.classList.add("open");
  });
  waSheet.addEventListener("click", (e) => {
    if (e.target === waSheet || e.target.closest(".delta-wa-cancel")) {
      waSheet.classList.remove("open");
    }
  });

  let lastBackTime = 0;
  try { history.pushState({ deltaGuard: true }, "", location.href); } catch (_) {}
  window.addEventListener("popstate", () => {
    if (waSheet.classList.contains("open")) {
      waSheet.classList.remove("open");
      history.pushState({ deltaGuard: true }, "", location.href);
      return;
    }
    const backBtn = document.querySelector("[aria-label*='رجوع'], [aria-label*='Back'], [title*='رجوع']");
    if (backBtn && backBtn.offsetParent !== null) {
      backBtn.click();
      history.pushState({ deltaGuard: true }, "", location.href);
      return;
    }
    const now = Date.now();
    if (now - lastBackTime < 2200) {
      return;
    }
    lastBackTime = now;
    showToast("اضغط رجوع مرة أخرى للخروج من التطبيق", 2000);
    history.pushState({ deltaGuard: true }, "", location.href);
  });

  window.DeltaApp = { showToast, haptic, WA_MAIN, WA_STORE };
})();