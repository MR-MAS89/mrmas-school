// تطبيق MAS School: تسجيل عامل الخدمة، وزر التثبيت، وإرشاد آيفون، والتذكير بعد الزيارة الثالثة
(function () {
  var LS = function (k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
  if ("serviceWorker" in navigator) addEventListener("load", function () { navigator.serviceWorker.register("/sw.js").catch(function () {}); });
  var evt = null;
  var standalone = function () { return matchMedia("(display-mode: standalone)").matches || navigator.standalone === true; };
  var ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  var can = function () { return !standalone() && (evt || ios); };
  function sync() { document.querySelectorAll("[data-install]").forEach(function (b) { b.hidden = !can(); }); document.querySelectorAll("[data-install-card]").forEach(function (c) { c.hidden = !can() && !standalone(); }); }
  window.MASInstallSync = sync;
  addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); evt = e; sync(); remind(); });
  addEventListener("appinstalled", function () { evt = null; sync(); hideBar(); });

  var css = ".mas-ov{position:fixed;inset:0;z-index:9999;background:rgba(7,9,26,.55);display:flex;align-items:flex-end;justify-content:center;font-family:Cairo,Tahoma,sans-serif;direction:rtl}" +
    ".mas-sh{background:#fff;color:#0b2a5b;width:100%;max-width:440px;border-radius:20px 20px 0 0;padding:18px 20px calc(20px + env(safe-area-inset-bottom));box-shadow:0 -10px 30px rgba(0,0,0,.25)}" +
    ".mas-sh h3{margin:0 0 6px;font-size:18px;display:flex;align-items:center;gap:10px}.mas-sh h3 img{width:44px;height:44px;border-radius:11px}" +
    ".mas-sh ol{margin:8px 0 14px;padding-inline-start:22px;line-height:2.1;font-size:15.5px}.mas-sh b{color:#0a58ca}" +
    ".mas-sh svg{vertical-align:-5px}.mas-x{width:100%;font:inherit;font-weight:700;border:0;border-radius:12px;padding:10px;background:#0b2a5b;color:#fff;cursor:pointer}" +
    ".mas-bar{position:fixed;right:12px;left:12px;bottom:calc(14px + env(safe-area-inset-bottom));z-index:9998;max-width:520px;margin:0 auto;background:#fff;color:#0b2a5b;border:1.5px solid #f0b92e;border-radius:16px;padding:10px 12px;display:flex;align-items:center;gap:10px;box-shadow:0 10px 30px rgba(11,42,91,.2);font-family:Cairo,Tahoma,sans-serif;direction:rtl}" +
    ".mas-bar img{width:40px;height:40px;border-radius:10px}.mas-bar span{flex:1;font-weight:700;font-size:14.5px;line-height:1.5}" +
    ".mas-bar .a{font:inherit;font-weight:800;border:0;border-radius:10px;padding:6px 14px;background:#f0b92e;color:#1a1a1a;cursor:pointer}" +
    ".mas-bar .c{font:inherit;border:0;background:none;color:#51607d;font-size:20px;cursor:pointer;padding:0 4px}" +
    ".mas-copy{text-align:center;font:13px/1.8 Cairo,Tahoma,sans-serif;opacity:.7;padding:14px 10px 18px;direction:rtl}@media print{.mas-copy{display:none}}@media (max-width:900px){body:has(.bnav) .mas-copy{padding-bottom:88px}}" +
    "@media (max-width:900px){body:has(.bnav) .mas-bar{bottom:calc(76px + env(safe-area-inset-bottom))}}";
  css += "button.mas-rl.mas-rl{flex:none;display:inline-grid;place-items:center;width:44px;height:44px;padding:0;border-radius:50%;border:1.5px solid rgba(255,255,255,.35);background:none;color:#fff;cursor:pointer}button.mas-rl.mas-rl:hover{border-color:#f0b92e;color:#f0b92e}.mas-rl:focus-visible{outline:3px solid #f0b92e;outline-offset:2px}.bar.adm .mas-rl{margin-inline-start:auto}button.mas-rl.mas-rl.fl{position:fixed;left:14px;bottom:14px;z-index:9000;background:#0b2a5b;box-shadow:0 6px 18px rgba(7,9,26,.3)}@media print{.mas-rl{display:none}}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  var SHARE = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#0a58ca" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="M8 7l4-4 4 4"/><path d="M5 11v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8"/></svg>';
  var PLUS = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#0a58ca" stroke-width="2" stroke-linecap="round"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/></svg>';
  function iosGuide() {
    var o = document.createElement("div"); o.className = "mas-ov";
    o.innerHTML = '<div class="mas-sh" role="dialog" aria-label="تثبيت التطبيق على آيفون"><h3><img src="/icons/apple-touch-icon.png" alt="">ثبّت MAS School على شاشتك</h3>' +
      '<ol><li>اضغط زر <b>المشاركة</b> ' + SHARE + ' أسفل الشاشة في سفاري.</li><li>اختر <b>إضافة إلى الشاشة الرئيسية</b> ' + PLUS + '</li><li>اضغط <b>إضافة</b>.</li></ol>' +
      '<button class="mas-x" type="button">فهمت</button></div>';
    o.addEventListener("click", function (e) { if (e.target === o || e.target.classList.contains("mas-x")) o.remove(); });
    document.body.appendChild(o);
  }
  window.MASInstall = function () {
    if (evt) { evt.prompt(); evt.userChoice.then(function () { evt = null; sync(); }); }
    else if (ios) iosGuide();
  };
  document.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest("[data-install]"); if (b) { e.preventDefault(); hideBar(); window.MASInstall(); } });

  // التذكير بعد الزيارة الثالثة (مرة واحدة في كل جلسة تُحسب زيارة)
  try { if (!sessionStorage.getItem("masV")) { sessionStorage.setItem("masV", "1"); LS("masVisits", String((+LS("masVisits") || 0) + 1)); } } catch (e) {}
  var bar = null;
  function hideBar() { if (bar) { bar.remove(); bar = null; } }
  function remind() {
    if (bar || !can() || LS("masRemindOff") === "1" || (+LS("masVisits") || 0) < 3 || /\/ar10\//.test(location.pathname)) return;
    bar = document.createElement("div"); bar.className = "mas-bar";
    bar.innerHTML = '<img src="/icons/apple-touch-icon.png" alt=""><span>أضف MAS School إلى شاشتك ليفتح بضغطة واحدة</span><button class="a" type="button">أضف</button><button class="c" type="button" aria-label="إغلاق">×</button>';
    bar.querySelector(".a").onclick = function () { hideBar(); window.MASInstall(); };
    bar.querySelector(".c").onclick = function () { LS("masRemindOff", "1"); hideBar(); };
    document.body.appendChild(bar);
  }
  function copy() {
    if (document.body.textContent.indexOf("جميع الحقوق محفوظة") > -1) return;
    var d = document.createElement("div"); d.className = "mas-copy"; d.textContent = "© " + new Date().getFullYear() + " MR.MAS – " + (/^\/([a-z]+\d+|arabic-mohammed)\//.test(location.pathname) ? "المعلم محمد السلاخي" : "منظومة ماس التعليمية التفاعلية") + " · جميع الحقوق محفوظة";
    document.body.appendChild(d);
  }
  // تطبيق الحاسوب بلا شريط متصفح، فنضيف زر تحديث في ترويسة الصفحة، أو عائمًا حيث لا ترويسة
  function reloadBtn() {
    if (!standalone() || !matchMedia("(hover: hover) and (pointer: fine)").matches || document.querySelector(".mas-rl")) return;
    var b = document.createElement("button"), h = document.querySelector(".topr, .bar.adm .in, .bar .in nav, .bar .in"); b.type = "button"; b.className = "mas-rl" + (h ? "" : " fl"); b.title = "تحديث الصفحة (F5)"; b.setAttribute("aria-label", "تحديث الصفحة");
    b.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 0 0-14.6-4.5L4 8"/><path d="M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.6 4.5L20 16"/><path d="M20 20v-4h-4"/></svg>';
    b.onclick = function () { b.disabled = true; location.reload(); setTimeout(function () { b.disabled = false; }, 3000); }; (h || document.body).appendChild(b);
  }
  function ready() { sync(); copy(); reloadBtn(); if (ios) setTimeout(remind, 1500); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ready); else ready();
})();
