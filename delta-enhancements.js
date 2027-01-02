```javascript
(() => {
  if (window.__DELTA_ENHANCEMENTS_LOADED__) return;
  window.__DELTA_ENHANCEMENTS_LOADED__ = true;

  const GREEN_DARK = "#042a12";
  const GREEN_MAIN = "#0b6e35";
  const RTDB_URL = "https://dalta-d4f41-default-rtdb.firebaseio.com";
  const LAST_TAB_KEY = "delta_last_tab_v1";
  const VALID_TABS = new Set(["home", "schedules", "team", "news", "more"]);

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
      padding: 8px 12px; text-align: center; font-family: Cairo, Tajawal, sans-serif;
      font-size: 12px; font-weight: 700; color: #fff; display: none;
      align-items: center; justify-content: center; gap: 10px;
      box-shadow: 0 4px 14px rgba(0,0,0,.25); direction: rtl;
    }
    #delta-net-bar.visible { display: flex; }
    #delta-net-retry {
      background: rgba(255,255,255,.22); color: #fff; border: 1px solid rgba(255,255,255,.35);
      border-radius: 999px; padding: 3px 10px; font-family: inherit;
      font-size: 11px; font-weight: 700; cursor: pointer;
    }
    #delta-scroll-top {
      position: fixed; left: 14px; bottom: 82px; z-index: 99989;
      width: 42px; height: 42px; border-radius: 50%; border: 1px solid rgba(255,255,255,.22);
      background: ${GREEN_MAIN}; color: #fff; font-size: 18px; font-weight: 900;
      display: flex; align-items: center; justify-content: center;
      box-shadow: 0 6px 18px rgba(0,0,0,.32); cursor: pointer;
      opacity: 0; transform: translateY(14px) scale(.9); pointer-events: none;
      transition: opacity .22s ease, transform .22s ease;
    }
    #delta-scroll-top.show {
      opacity: 1; transform: translateY(0) scale(1); pointer-events: auto;
    }
    #delta-scroll-top:active { transform: scale(.92); }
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

  // 19) شريط حالة الإنترنت المطوّر (مع زر إعادة المحاولة)
  const netBar = document.createElement("div");
  netBar.id = "delta-net-bar";
  const netText = document.createElement("span");
  const netRetry = document.createElement("button");
  netRetry.id = "delta-net-retry";
  netRetry.type = "button";
  netRetry.textContent = "إعادة المحاولة";
  netBar.appendChild(netText);
  netBar.appendChild(netRetry);
  document.body.appendChild(netBar);

  netRetry.addEventListener("click", () => {
    haptic(20);
    if (navigator.onLine) {
      window.dispatchEvent(new Event("delta:retry-firebase"));
      window.dispatchEvent(new Event("online"));
      showToast("جاري إعادة الاتصال...", 1600);
    } else {
      showToast("لا يزال الهاتف بدون اتصال بالإنترنت", 2000);
    }
  });

  function updateNet() {
    if (!navigator.onLine) {
      netBar.style.background = "#991b1b";
      netText.textContent = "أنت بدون إنترنت — يتم عرض آخر بيانات محفوظة";
      netRetry.style.display = "inline-block";
      netBar.classList.add("visible");
    } else if (netBar.classList.contains("visible")) {
      netBar.style.background = GREEN_MAIN;
      netText.textContent = "عاد الاتصال بالإنترنت ✓";
      netRetry.style.display = "none";
      window.dispatchEvent(new Event("delta:retry-firebase"));
      setTimeout(() => { netBar.classList.remove("visible"); }, 2200);
    }
  }
  window.addEventListener("offline", updateNet);
  window.addEventListener("online", updateNet);
  updateNet();

  // زر «العودة للأعلى» (↑)
  const topBtn = document.createElement("button");
  topBtn.id = "delta-scroll-top";
  topBtn.type = "button";
  topBtn.setAttribute("aria-label", "العودة للأعلى");
  topBtn.textContent = "↑";
  document.body.appendChild(topBtn);

  function updateScrollTop() {
    if (window.scrollY > 300) {
      topBtn.classList.add("show");
    } else {
      topBtn.classList.remove("show");
    }
  }
  window.addEventListener("scroll", updateScrollTop, { passive: true });
  topBtn.addEventListener("click", () => {
    haptic(18);
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  // حفظ واستعادة آخر تبويب مفتوح
  function saveCurrentTabFromHash() {
    const raw = (location.hash || "").replace(/^#\/?/, "").split("/")[0].trim();
    if (VALID_TABS.has(raw)) {
      try { localStorage.setItem(LAST_TAB_KEY, raw); } catch (_) {}
    }
  }
  window.addEventListener("hashchange", saveCurrentTabFromHash);

  function restoreLastTab() {
    try {
      const saved = localStorage.getItem(LAST_TAB_KEY);
      if (!saved || !VALID_TABS.has(saved) || saved === "home") return;
      let tries = 0;
      const timer = setInterval(() => {
        tries++;
        const btn = document.getElementById("nav-tab-" + saved);
        if (btn) {
          clearInterval(timer);
          const cur = (location.hash || "").replace(/^#\/?/, "").split("/")[0].trim();
          if (cur === "" || cur === "home") {
            btn.click();
          }
        } else if (tries >= 24) {
          clearInterval(timer);
        }
      }, 350);
    } catch (_) {}
  }
  restoreLastTab();

  // 5) السحب للأسفل للتحديث (تحديث ناعم في نفس الصفحة بدون إعادة تشغيل التطبيق)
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

  // 1) زر الرجوع الذكي (متوافق مع Chrome و PWA و Capacitor APK)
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
    const closeViewer = document.getElementById("btn-close-viewer");
    if (closeViewer) {
      closeViewer.click();
      return true;
    }
    const innerBack =
      document.querySelector('button[aria-label="العودة إلى المزيد"]') ||
      document.querySelector('button[aria-label="رجوع"]');
    if (innerBack && innerBack.offsetParent !== null) {
      innerBack.click();
      return true;
    }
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
    const now = Date.now();
    if (now - lastBackTime < 2200) {
      return false;
    }
    lastBackTime = now;
    showToast("اضغط رجوع مرة أخرى للخروج", 2000);
    pushGuard();
    return true;
  }

  pushGuard();
  window.addEventListener("popstate", () => {
    if (!isHomeRoute()) return;
    const now = Date.now();
    if (now - lastBackTime < 2200) return;
    lastBackTime = now;
    showToast("اضغط رجوع مرة أخرى للخروج", 2000);
    try { history.pushState({ deltaGuard: true }, "", location.href); } catch (_) {}
  });

  // دعم زر الرجوع داخل Capacitor APK
  let capBackAttached = false;
  let capBackTries = 0;
  function attachCapBack() {
    if (capBackAttached || capBackTries >= 12) return;
    capBackTries++;
    try {
      const capApp = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
      if (capApp && typeof capApp.addListener === "function") {
        capBackAttached = true;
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

  // إشعارات الدفع الخارجية (FCM Push Notifications) داخل تطبيق APK
  let pushAttached = false;
  let pushTries = 0;
  let tokenSaveTimer = null;

  function makeSafeTokenKey(token) {
    const s = String(token || "");
    // Full non-colliding deterministic hash (prevents overwriting when FCM prefixes match)
    let h1 = 0x811c9dc5;
    let h2 = 0x9e3779b9;
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      h1 ^= c;
      h1 = Math.imul(h1, 0x01000193);
      h2 ^= c + i;
      h2 = Math.imul(h2, 0x85ebca6b);
    }
    const hex1 = (h1 >>> 0).toString(16).padStart(8, "0");
    const hex2 = (h2 >>> 0).toString(16).padStart(8, "0");
    const tail = s.replace(/[^A-Za-z0-9_-]/g, "_").slice(-16);
    return `dev_${hex1}${hex2}_${tail}`;
  }

  function savePushToken(token, attempt) {
    const clean = String(token || "").trim();
    if (clean.length < 20) return;
    const tries = Number(attempt || 0);
    try { localStorage.setItem("delta_fcm_token", clean); } catch (_) {}
    try {
      const key = makeSafeTokenKey(clean);
      fetch(`${RTDB_URL}/PushTokens/${key}.json`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: clean,
          platform: "android",
          updatedAt: Date.now()
        })
      })
        .then((res) => {
          if (res && res.ok) {
            try { localStorage.setItem("delta_fcm_synced", String(Date.now())); } catch (_) {}
          } else if (tries < 3) {
            clearTimeout(tokenSaveTimer);
            tokenSaveTimer = setTimeout(() => savePushToken(clean, tries + 1), (tries + 1) * 4000);
          }
        })
        .catch(() => {
          if (tries < 3) {
            clearTimeout(tokenSaveTimer);
            tokenSaveTimer = setTimeout(() => savePushToken(clean, tries + 1), (tries + 1) * 4000);
          }
        });
    } catch (_) {}
  }

  function resyncSavedToken() {
    try {
      const cached = localStorage.getItem("delta_fcm_token");
      if (cached && cached.length >= 20) savePushToken(cached, 0);
    } catch (_) {}
  }

  window.addEventListener("online", resyncSavedToken);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") resyncSavedToken();
  });

  function attachPushNotifications() {
    if (pushAttached || pushTries >= 30) return;
    pushTries++;
    try {
      const Push = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.PushNotifications;
      if (!Push || typeof Push.requestPermissions !== "function") {
        setTimeout(attachPushNotifications, 350);
        return;
      }
      pushAttached = true;

      if (typeof Push.createChannel === "function") {
        Push.createChannel({
          id: "delta_alerts",
          name: "إشعارات أكاديمية دلتا أبين",
          description: "أخبار ومباريات وتنبيهات الأكاديمية",
          importance: 5,
          visibility: 1,
          sound: "default",
          vibration: true
        }).catch(() => {});
      }

      Push.addListener("registration", (tokenObj) => {
        if (tokenObj && tokenObj.value) {
          savePushToken(tokenObj.value, 0);
        }
      });

      Push.addListener("registrationError", () => {});

      Push.addListener("pushNotificationReceived", (notification) => {
        haptic(30);
        const title = (notification && notification.title) || "إشعار جديد";
        const body = (notification && notification.body) || "";
        showToast(body ? `${title}: ${body}` : title, 3600);
      });

      Push.addListener("pushNotificationActionPerformed", (action) => {
        try {
          const data = action && action.notification && action.notification.data;
          if (data && data.target) {
            location.hash = data.target;
          } else {
            location.hash = "#/notifications";
          }
        } catch (_) {
          location.hash = "#/notifications";
        }
      });

      Push.checkPermissions()
        .then((res) => {
          if (res && res.receive === "granted") {
            return Push.register();
          }
          return Push.requestPermissions().then((perm) => {
            if (perm && perm.receive === "granted") {
              return Push.register();
            }
          });
        })
        .catch(() => {});

      // Re-sync cached token right away in case previous write failed offline
      resyncSavedToken();
    } catch (_) {
      setTimeout(attachPushNotifications, 350);
    }
  }
  attachPushNotifications();

  // ربط خيار صوت النقر الأصلي للتطبيق بمفتاح الإعدادات
  const SOUND_KEY = "delta_tap_sound_v1";
  window.__DELTA_TAP_SOUND__ = {
    isEnabled: () => { try { return localStorage.getItem(SOUND_KEY) !== "off"; } catch (_) { return true; } },
    setEnabled: (on) => { try { localStorage.setItem(SOUND_KEY, on ? "on" : "off"); } catch (_) {} return !!on; },
    toggle: () => {
      const next = !window.__DELTA_TAP_SOUND__.isEnabled();
      return window.__DELTA_TAP_SOUND__.setEnabled(next);
    }
  };
})();
```
