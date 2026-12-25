// القائمة السفلية الموحدة للطالب على الجوال: صفحة المواد ولوحة الطالب – MR.MAS
import { ICP } from "./icons.js";
// [المفتاح، الأيقونة، التسمية، الرابط]
export const BNAV = [
  ["materials", "book", "المواد", "/lessons.html"],
  ["challenges", "swords", "التحديات", "/challenges.html"],
  ["plan", "cal", "الخطة", "/account.html#plan"],
  ["reports", "file", "التقارير", "/account.html#reports"],
  ["results", "chart", "النتائج", "/account.html#results"],
  ["overview", "home", "حسابي", "/account.html#overview"]
];
const I = k => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICP[k]}</svg>`;
const ACC = ["overview", "results", "reports", "plan"];
// inAccount: داخل لوحة الطالب تصبح أقسامها أزرارًا (data-sec) بلا إعادة تحميل
export function bnavHTML(active, inAccount, badges = {}, disabled = false) {
  return BNAV.map(([k, ic, lb, href]) => {
    const on = k === active ? " on" : "", cur = k === active ? ' aria-current="page"' : "", n = badges[k] || 0, bd = n ? `<em class="bd">${n}</em>` : "";
    if (inAccount && ACC.includes(k)) return `<button type="button" data-sec="${k}" class="${on.trim()}"${cur}${disabled ? ' disabled style="opacity:.45"' : ""}><i>${I(ic)}</i><span class="lb">${lb}</span>${bd}</button>`;
    return `<a href="${href}" class="${on.trim()}"${cur}><i>${I(ic)}</i><span class="lb">${lb}</span>${bd}</a>`;
  }).join("");
}
const css = document.createElement("style");
css.textContent = `@media (max-width:900px){
nav.bnav.ub{display:flex;position:fixed;bottom:0;right:0;left:0;z-index:60;background:var(--card);border-top:1px solid var(--line);padding:6px 2px calc(6px + env(safe-area-inset-bottom));box-shadow:0 -6px 20px rgba(11,42,91,.08)}
nav.bnav.ub a,nav.bnav.ub button{flex:1;min-width:0;text-decoration:none;display:flex;flex-direction:column;align-items:center;gap:0;font:inherit;font-size:11px;font-weight:700;color:var(--mut);background:none;border:0;cursor:pointer;position:relative;padding:2px 0;white-space:nowrap}
nav.bnav.ub i{font-style:normal;display:flex;justify-content:center;padding:3px 12px;border-radius:12px}
nav.bnav.ub .ic{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
nav.bnav.ub .on{color:var(--ink)}nav.bnav.ub .on i{background:var(--soft,#fff3cf);color:#9a6b00}nav.bnav.ub .on .ic{stroke-width:2.2}
nav.bnav.ub .bd{position:absolute;top:0;left:calc(50% - 22px);min-width:17px;height:17px;border-radius:9px;background:#e5484d;color:#fff;font-size:11px;font-style:normal;display:flex;align-items:center;justify-content:center;padding:0 4px}
}
:root[data-theme=dark] nav.bnav.ub .on i{color:#f0b92e}@media (prefers-color-scheme:dark){:root:not([data-theme=light]) nav.bnav.ub .on i{color:#f0b92e}}
.gearb,.bar nav .gearb{display:inline-grid;place-items:center;width:38px;height:38px;border-radius:50%;border:1.5px solid rgba(255,255,255,.45);background:transparent;color:#fff;cursor:pointer;text-decoration:none;padding:0;flex:0 0 auto}
.gearb .ic{width:21px;height:21px;fill:none;stroke:#fff;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.gearb:hover,.bar nav .gearb:hover{border-color:#f0b92e;color:#f0b92e}.gearb:hover .ic{stroke:#f0b92e}
.gearb:focus-visible{outline:3px solid #f0b92e;outline-offset:2px}
.gearw{position:relative;display:inline-flex}
.gearm{position:absolute;top:calc(100% + 8px);inset-inline-end:0;z-index:80;min-width:230px;background:var(--card,#fff);color:var(--ink,#0b2a5b);border:1.5px solid var(--line,#d6dcea);border-radius:16px;box-shadow:0 14px 40px rgba(7,9,26,.28);padding:8px;font:600 15px/1.6 Cairo,Tahoma,sans-serif;text-align:start}
.gearm hr{border:0;border-top:1px solid var(--line,#d6dcea);margin:6px 2px}
.gearm .gm-h{font-size:13px;color:var(--mut,#51607d);padding:2px 8px}
.gearm>button{display:flex;align-items:center;gap:10px;width:100%;font:inherit;color:inherit;background:none;border:0;border-radius:10px;padding:8px 10px;cursor:pointer;text-align:start}
.bar nav .gearm>button{border:0;border-radius:10px;padding:8px 10px;color:var(--ink,#0b2a5b)}
.gearm>button:hover,.gearm>button:focus-visible{background:var(--bg,#f6f8fc);outline:none}
.gearm .ic{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;flex:0 0 auto}
.gearm .gm-out,.bar nav .gearm .gm-out{color:var(--no,#b3261e)}
.gm-th{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;padding:4px 2px}
.gm-th button,.bar nav .gm-th button{display:flex;flex-direction:column;align-items:center;gap:2px;font:inherit;font-size:13px;color:inherit;background:var(--bg,#f6f8fc);border:1.5px solid var(--line,#d6dcea);border-radius:10px;padding:6px 2px;cursor:pointer}
.gm-th button.sel,.bar nav .gm-th button.sel{border-color:var(--gold,#c8940f);background:var(--soft,#fff3cf)}
.gearb.on,.bar nav .gearb.on{background:#f0b92e;border-color:#f0b92e}.gearb.on .ic{stroke:#1a1a1a}`;
document.head.appendChild(css);
// زر الإعدادات: قائمة منسدلة تظهر وتختفي بالضغط
// opts: { inAccount, onSection(k, open), onLogout, hasStudent }
export function gearHTML() {
  return `<span class="gearw"><button type="button" class="gearb" id="gearb" aria-label="الإعدادات" aria-haspopup="true" aria-expanded="false" aria-controls="gearm">${I("gear")}</button>
  <div class="gearm" id="gearm" role="menu" hidden>
   <div class="gm-h">المظهر</div>
   <div class="gm-th" role="group" aria-label="المظهر">${[["auto", "auto", "تلقائي"], ["light", "sun", "فاتح"], ["dark", "moon", "داكن"]].map(([k, ic, l]) => `<button type="button" data-gth="${k}" aria-pressed="false">${I(ic)}<span>${l}</span></button>`).join("")}</div>
   <hr>
   <button type="button" role="menuitem" data-gs="avatar">${I("user")}<span>الصورة الرمزية</span></button>
   <button type="button" role="menuitem" data-gs="students">${I("users")}<span>الطلاب في الحساب</span></button>
   <button type="button" role="menuitem" data-gs="pwd">${I("key")}<span>تغيير كلمة المرور</span></button>
   <button type="button" role="menuitem" data-install hidden>${I("app")}<span>ثبّت التطبيق</span></button>
   <hr>
   <button type="button" role="menuitem" class="gm-out" data-gout>${I("x")}<span>تسجيل الخروج</span></button>
  </div></span>`;
}
export function bindGear(opts = {}) {
  const b = document.getElementById("gearb"), m = document.getElementById("gearm"); if (!b || !m) return;
  const th = () => { let t = null; try { t = localStorage.getItem("masTheme"); } catch (e) {} return t || "auto"; };
  const mark = () => m.querySelectorAll("[data-gth]").forEach(x => { const on = x.dataset.gth === th(); x.classList.toggle("sel", on); x.setAttribute("aria-pressed", on); });
  const close = () => { m.hidden = true; b.setAttribute("aria-expanded", "false"); b.classList.remove("on"); };
  const open = () => { mark(); if (window.MASInstallSync) window.MASInstallSync(); m.hidden = false; b.setAttribute("aria-expanded", "true"); b.classList.add("on"); const f = m.querySelector("button:not([hidden])"); if (f) f.focus(); };
  b.onclick = e => { e.stopPropagation(); m.hidden ? open() : close(); };
  m.addEventListener("click", e => e.stopPropagation());
  document.addEventListener("click", close);
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !m.hidden) { close(); b.focus(); } });
  m.querySelectorAll("[data-gth]").forEach(x => x.onclick = () => { const k = x.dataset.gth;
    try { if (k === "auto") localStorage.removeItem("masTheme"); else localStorage.setItem("masTheme", k); } catch (e) {}
    if (k === "auto") delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = k; mark(); });
  m.querySelectorAll("[data-gs]").forEach(x => { if (x.dataset.gs === "avatar" && opts.hasStudent === false) x.hidden = true;
    x.onclick = () => { close(); if (opts.onSection) opts.onSection(x.dataset.gs); else location.href = "/account.html?open=" + x.dataset.gs + "#settings"; }; });
  const out = m.querySelector("[data-gout]"); if (out) out.onclick = () => { close(); if (opts.onLogout) opts.onLogout(); };
}
