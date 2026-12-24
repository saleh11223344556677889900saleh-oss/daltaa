(() => {
  if (window.__DELTA_ENHANCEMENTS_LOADED__) return;
  window.__DELTA_ENHANCEMENTS_LOADED__ = true;

  const GREEN_DARK = "#042a12";
  const GREEN_MAIN = "#0b6e35";

  // 1) تنسيقات خفيفة متوافقة مع RTL وألوان الأكاديمية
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
  `;
  document.head.appendChild(style);

  // Toast مساعد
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

  // 20) اهتزاز لمسي خفيف على الأزرار المهمة
  function haptic(ms = 16) {
    try { if (navigator.vibrate) navigator.vibrate(ms); } catch (_) {}
  }
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("button, a, [role='button']");
    if (btn) haptic(14);
  }, { passive: true });

  // 19) شريط حالة الإنترنت (تنبيه لطيف عند انقطاع/عودة النت)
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
      window.dispatchEvent(new Event("delta:retry-firebase"));
      setTimeout(() => { netBar.style.display = "none"; }, 2200);
    }
  }
  window.addEventListener("offline", updateNet);
  window.addEventListener("online", updateNet);
  updateNet();

  // 5) السحب للأسفل للتحديث (تحديث ناعم للبيانات في مكانك بدون إعادة تشغيل التطبيق أو شاشة البداية)
  const ptr = document.createElement("div");
  ptr.id = "delta-ptr";
  ptr.textContent = "↓ اسحب للتحديث";
  document.body.appendChild(ptr);
  let startY = 0;
  let pulling = false;
  let dist = 0;
  let refreshing = false;

  document.addEventListener("touchstart", (e) => {
    if (refreshing) return;
    if (e.target && e.target.closest("input, textarea, select")) return;
    if (window.scrollY <= 2 && e.touches.length === 1) {
      startY = e.touches[0].clientY;
      pulling = true;
      dist = 0;
    }
  }, { passive: true });

  document.addEventListener("touchmove", (e) => {
    if (!pulling || refreshing) return;
    dist = e.touches[0].clientY - startY;
    if (dist > 35 && window.scrollY <= 2) {
      ptr.style.top = Math.min(dist - 40, 26) + "px";
      ptr.textContent = dist > 95 ? "↑ اتركه للتحديث الآن" : "↓ اسحب للتحديث";
    } else if (dist <= 0) {
      ptr.style.top = "-60px";
    }
  }, { passive: true });

  document.addEventListener("touchend", () => {
    if (!pulling) return;
    pulling = false;
    if (dist > 95 && window.scrollY <= 2 && !refreshing) {
      refreshing = true;
      haptic(24);
      ptr.style.top = "20px";
      ptr.textContent = "جاري تحديث البيانات...";

      if (!navigator.onLine) {
        setTimeout(() => {
          ptr.style.top = "-60px";
          refreshing = false;
          showToast("لا يوجد اتصال بالإنترنت حالياً", 2200);
        }, 450);
        return;
      }

      try {
        window.dispatchEvent(new Event("delta:retry-firebase"));
        window.dispatchEvent(new Event("online"));
      } catch (_) {}

      setTimeout(() => {
        ptr.style.top = "-60px";
        refreshing = false;
        showToast("تم تحديث البيانات ✓", 1800);
      }, 750);
    } else {
      ptr.style.top = "-60px";
    }
  }, { passive: true });

  // 1) زر الرجوع الذكي (محسّن لمتصفح Chrome و PWA و Capacitor APK)
  let lastBackTime = 0;
  let guardArmed = false;

  function isHomeRoute() {
    const h = (location.hash || "").replace(/^#\/?/, "").trim();
    return h === "" || h === "home";
  }

  function pushGuard() {
    try {
      if (!history.state || !history.state.deltaGuard) {
        history.pushState({ deltaGuard: true }, "", location.href);
      }
      guardArmed = true;
    } catch (_) {}
  }

  function armOnGesture() {
    if (!guardArmed) pushGuard();
  }
  document.addEventListener("pointerdown", armOnGesture, { once: true, passive: true });
  document.addEventListener("touchstart", armOnGesture, { once: true, passive: true });
  document.addEventListener("click", armOnGesture, { once: true, passive: true });

  window.addEventListener("hashchange", () => {
    if (isHomeRoute()) pushGuard();
  });

  function handleBackPress() {
    // 1. إذا عارض الصور مفتوح → أغلقه
    const closeViewer = document.getElementById("btn-close-viewer");
    if (closeViewer) {
      closeViewer.click();
      return true;
    }
    // 2. إذا يوجد زر رجوع داخلي ظاهر (مثل صفحة المزيد/تفاصيل خبر/إشعارات) → اضغطه
    const innerBack =
      document.querySelector('button[aria-label="العودة إلى المزيد"]') ||
      document.querySelector('button[aria-label="رجوع"]');
    if (innerBack && innerBack.offsetParent !== null) {
      innerBack.click();
      return true;
    }
    // 3. إذا ليس في الصفحة الرئيسية → ارجع للرئيسية
    if (!isHomeRoute()) {
      const homeBtn = document.getElementById("nav-tab-home");
      if (homeBtn) {
        homeBtn.click();
      } else {
        location.hash = "#/home";
      }
      pushGuard();
      return true;
    }
    // 4. إذا في الرئيسية → تنبيه قبل الخروج
    const now = Date.now();
    if (now - lastBackTime < 2200) {
      return false; // اسمح بالخروج
    }
    lastBackTime = now;
    showToast("اضغط رجوع مرة أخرى للخروج", 2000);
    pushGuard();
    return true;
  }

  // دعم المتصفح و PWA
  pushGuard();
  window.addEventListener("popstate", () => {
    if (!isHomeRoute()) return;
    const now = Date.now();
    if (now - lastBackTime < 2200) return;
    lastBackTime = now;
    showToast("اضغط رجوع مرة أخرى للخروج", 2000);
    try { history.pushState({ deltaGuard: true }, "", location.href); } catch (_) {}
  });

  // دعم تطبيق APK عبر Capacitor (مع إعادة محاولة بسيطة إن تأخر تحميل الجسر)
  let capAttached = false;
  let capTries = 0;
  function attachCapBack() {
    if (capAttached || capTries >= 12) return;
    capTries++;
    try {
      const capApp = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
      if (capApp && typeof capApp.addListener === "function") {
        capAttached = true;
        capApp.addListener("backButton", () => {
          const handled = handleBackPress();
          if (!handled && typeof capApp.exitApp === "function") {
            capApp.exitApp();
          }
        });
        return;
      }
    } catch (_) {}
    setTimeout(attachCapBack, 300);
  }
  attachCapBack();
})();