// حقول التاريخ بالعربية: «الثلاثاء 29 ديسمبر 2026» مهما كانت لغة المتصفح. التقويم نفسه تقويم الجهاز – MR.MAS
(() => {
  const css = document.createElement("style");
  css.textContent = `.dtf{position:relative;display:block;width:100%}
.dtf>input{width:100%;cursor:pointer}
.dtf:not(.typing)>input{color:transparent!important;caret-color:transparent}
.dtf:not(.typing)>input::-webkit-datetime-edit{opacity:0}
.dtf>input::-webkit-calendar-picker-indicator{opacity:0;width:0;margin:0;padding:0}
.dtf.typing>input{direction:ltr;text-align:right}
.dtf>span{position:absolute;inset:0;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:0 13px;pointer-events:none;color:var(--ink,inherit);font-weight:400;direction:rtl}
.dtf>span b{font-weight:inherit;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dtf>span.mt b{color:var(--mut,inherit)}
.dtf.typing>span b{visibility:hidden}
.dtf>span svg{flex:none;width:18px;height:18px;color:var(--mut,currentColor)}`;
  document.head.append(css);
  const ico = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM16 3v4M8 3v4M4 11h16"/></svg>';
  const V = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
  const text = i => {
    const v = V.get.call(i), full = i.type !== "date"; if (!v) return "";
    const d = new Date(full ? v : v + "T12:00:00"); if (isNaN(d)) return "";
    return d.toLocaleDateString("ar-EG-u-nu-latn", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).replace("،", "") + (full ? "، " + d.toLocaleTimeString("ar-EG-u-nu-latn", { hour: "numeric", minute: "2-digit" }) : "");
  };
  const wrap = i => {
    if (i.dataset.dtf) return; i.dataset.dtf = "1";
    const w = document.createElement("span"), s = document.createElement("span"); w.className = "dtf"; s.setAttribute("aria-hidden", "true"); s.innerHTML = "<b></b>" + ico;
    if (i.style.maxWidth) { w.style.maxWidth = i.style.maxWidth; i.style.maxWidth = ""; }
    i.before(w); w.append(i, s);
    const show = () => { const t = text(i); s.firstChild.textContent = t || (i.type === "date" ? "اختر التاريخ" : "اختر التاريخ والساعة"); s.className = t ? "" : "mt"; };
    // الكود يغيّر القيمة أحيانًا دون حدث
    Object.defineProperty(i, "value", { configurable: true, get() { return V.get.call(i); }, set(v) { V.set.call(i, v); show(); } });
    i.addEventListener("input", show); i.addEventListener("change", show);
    i.addEventListener("click", () => { try { i.showPicker(); } catch (e) { w.classList.add("typing"); } });
    // من يكتب بلوحة المفاتيح يرى خانات المتصفح أثناء الكتابة
    i.addEventListener("keydown", e => { if (/^(\d|Arrow.*|Backspace|Delete)$/.test(e.key)) w.classList.add("typing"); });
    i.addEventListener("blur", () => { w.classList.remove("typing"); show(); });
    show();
  };
  const Q = 'input[type="date"],input[type="datetime-local"]', scan = n => { if (n.nodeType !== 1) return; if (n.matches(Q)) wrap(n); n.querySelectorAll(Q).forEach(wrap); };
  const go = () => { scan(document.body); new MutationObserver(l => l.forEach(m => m.addedNodes.forEach(scan))).observe(document.body, { childList: true, subtree: true }); };
  document.body ? go() : addEventListener("DOMContentLoaded", go);
})();
