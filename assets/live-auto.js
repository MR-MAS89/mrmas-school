/* التشغيل التلقائي للمسابقات المباشرة: تسير المسابقة وحدها على جهاز المعلم (أو جهاز العرض) في غيابه.
   يُستعمل في كل مسابقة مباشرة: autoFields() في الإعدادات، readAuto/fillAuto للحفظ والتعديل، pilot() في صفحة المعلم. */

export const AUTO_WAIT = [1, 2, 3, 5, 10, 15], AUTO_REV = [5, 8, 12, 20];

export function autoFields() {
  return `<label class="ck"><input type="checkbox" id="sAuto"> 🤖 تشغيل تلقائي بلا معلم (تسير المسابقة وحدها)</label>
  <div id="sAutoBox" class="hide" style="grid-column:1/-1;display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px">
    <label>مهلة انتظار الطلاب قبل البدء<select id="sAutoWait">${AUTO_WAIT.map(m => `<option value="${m}"${m === 3 ? " selected" : ""}>${m === 1 ? "دقيقة واحدة" : m === 2 ? "دقيقتان" : m + (m <= 10 ? " دقائق" : " دقيقة")}</option>`).join("")}</select></label>
    <label>عرض الإجابة والترتيب قبل السؤال التالي<select id="sAutoRev">${AUTO_REV.map(s => `<option value="${s}"${s === 8 ? " selected" : ""}>${s} ${s <= 10 ? "ثوانٍ" : "ثانية"}</option>`).join("")}</select></label>
    <p class="mu" style="grid-column:1/-1;margin:0">تُحسب المهلة من إنشاء المسابقة، أو من موعدها إن كانت مجدولة. بعدها تبدأ بمن أكّد حضوره، وتدور العجلة وتنتقل بين الأسئلة وتعرض النتيجة وحدها. يعمل ما دامت صفحة المعلم مفتوحة وظاهرة على جهازك أو جهاز العرض في الصف، ويمكنك إيقافه في أي لحظة.</p>
  </div>`;
}
export function bindAuto($) { const f = () => $("#sAutoBox").classList.toggle("hide", !$("#sAuto").checked); $("#sAuto").addEventListener("change", f); f(); }
export function readAuto($, startMs) {
  const auto = $("#sAuto").checked, autoWait = +$("#sAutoWait").value || 3, autoRev = +$("#sAutoRev").value || 8;
  return { auto, autoWait, autoRev, autoAt: auto ? (startMs || Date.now()) + autoWait * 6e4 : 0 };
}
export function fillAuto($, x) {
  $("#sAuto").checked = !!x.auto; if (x.autoWait) $("#sAutoWait").value = String(x.autoWait); if (x.autoRev) $("#sAutoRev").value = String(x.autoRev);
  $("#sAutoBox").classList.toggle("hide", !x.auto);
}
export const mmss = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };

/* o: { L(), host(), present(), busy(), msg(text), on: { begin, spin, go, next, unstick } } */
export function pilot(o) {
  let key = "", at = 0, fired = "", wl = null;
  const wake = async on => {
    try {
      if (on && !wl && navigator.wakeLock && document.visibilityState === "visible") { wl = await navigator.wakeLock.request("screen"); wl.addEventListener("release", () => wl = null); }
      else if (!on && wl) { const w = wl; wl = null; await w.release(); }
    } catch (e) {}
  };
  document.addEventListener("visibilitychange", () => { const L = o.L(); wake(!!(L.auto && o.host())); });
  setInterval(() => {
    const L = o.L(), on = !!(L.auto && o.host()); wake(on);
    if (!on) { o.msg(""); return; }
    const k = L.game + "_" + L.status + "_" + L.round;
    if (k !== key) { key = k; at = Date.now(); fired = ""; }
    if (L.paused) { at = Date.now(); o.msg("🤖 التشغيل التلقائي متوقف مؤقتًا"); return; }
    const el = (Date.now() - at) / 1000, once = f => { if (fired === k) return; fired = k; try { f(); } catch (e) {} };
    if (L.status === "lobby") {
      const r = ((L.autoAt || 0) - Date.now()) / 1000, n = o.present().length;
      o.msg(r > 0 ? `🤖 تبدأ المسابقة تلقائيًا بعد ${mmss(r)}` : n ? "🤖 جارٍ البدء…" : "🤖 حان وقت البدء، وننتظر أول متسابق يضغط «أنا حاضر»");
      if (r <= 0 && n) once(o.on.begin);
      return;
    }
    o.msg(["end", "closed"].includes(L.status) ? "" : "🤖 التشغيل التلقائي يدير المسابقة");
    if (L.status === "wheel" && el >= 3 && !o.busy()) once(o.on.spin);
    else if (L.status === "spin" && el >= 15) once(o.on.unstick);
    else if (L.status === "ready" && L.cdM && el >= 2) once(o.on.go);
    else if (L.status === "reveal" && el >= (L.autoRev || 8)) once(o.on.next);
  }, 1000);
}
