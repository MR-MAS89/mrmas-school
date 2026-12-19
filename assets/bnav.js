// القائمة السفلية الموحدة للطالب على الجوال: صفحة المواد ولوحة الطالب – MR.MAS
import { ICP } from "./icons.js";
// [المفتاح، الأيقونة، التسمية، الرابط]
export const BNAV = [
  ["materials", "book", "المواد", "/#materials"],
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
.gearb.on,.bar nav .gearb.on{background:#f0b92e;border-color:#f0b92e}.gearb.on .ic{stroke:#1a1a1a}`;
document.head.appendChild(css);
export const gearHTML = (inAccount, on) => inAccount
  ? `<button type="button" class="gearb${on ? " on" : ""}" data-sec="settings" aria-label="إعداداتي" title="إعداداتي">${I("gear")}</button>`
  : `<a class="gearb" href="/account.html#settings" aria-label="إعداداتي" title="إعداداتي">${I("gear")}</a>`;
