// الزر العائم العام – MR.MAS
// يُضبط من لوحة التحكم ← الإعدادات ← «الزر العائم»: العبارة والرابط والأيقونة واللون والصفحات والجمهور وموعد الظهور.
// ويُظهر أيضًا زر المسابقة المباشرة المجدولة للطالب المستهدف في صفحات المواد والاختبارات.
import { authReady, getSite, getMe, myStudents, activeSid } from "./fb.js";
import { startFab, setAnn } from "./live-fab.js";
import { icon } from "./icons.js";

export const FAB_ICONS = {
  star: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>',
  bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2H4.5z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  megaphone: '<path d="M3.5 10v4h3l7 4V6l-7 4z"/><path d="M17 9.5a3.5 3.5 0 0 1 0 5M6.5 14l1.2 5h2.3l-1-5"/>',
  gift: '<rect x="3.5" y="8.5" width="17" height="4" rx="1"/><path d="M5 12.5v8h14v-8M12 8.5v12M12 8.5S10.5 4 8 4.5 7 8.5 12 8.5zM12 8.5S13.5 4 16 4.5 17 8.5 12 8.5z"/>',
  book: '<path d="M4 5.5A2 2 0 0 1 6 3.5h13v15H6a2 2 0 0 0-2 2z"/><path d="M4 20.5V5.5M8 7.5h7"/>',
  video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10.5l5-3v9l-5-3z"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
  quiz: '<rect x="4" y="3.5" width="16" height="17" rx="2"/><path d="M8 8.5h8M8 12.5h8M8 16.5h5"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  whatsapp: '<path d="M4 20l1.2-4A8 8 0 1 1 8 19z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1.2-1.4-1.8-.9-.8.8a4 4 0 0 1-2.6-2.6l.8-.8-.9-1.8z"/>',
  chat: '<path d="M4 5.5h16v11H9l-5 4z"/>'
};
export const FAB_COLORS = { navy: ["#0b2a5b", "#fff"], gold: ["#c8940f", "#2a1c00"], green: ["#1d7a43", "#fff"], red: ["#c4373c", "#fff"], purple: ["#5b3fa8", "#fff"], teal: ["#0f7a85", "#fff"] };

// نوع الصفحة الحالية
export function pageKind() {
  const p = location.pathname.replace(/\/+$/, "/");
  if (/\/(index\.html)?$/.test(p) && !/\/ar\d+\//.test(p) && !/\/admin\//.test(p)) return "home";
  if (/account\.html$/.test(p)) return "account";
  if (/report\.html$/.test(p)) return "account";
  if (/-quiz\.html$/.test(p)) return "quiz";
  if (/\/ar\d+\/[^/]+\.html$/.test(p) && !/arud-live/.test(p)) return "lesson";
  return "other";
}
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const LS = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
const SS = (k, v) => { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) { return null; } };

// هل يظهر الزر لهذا الزائر في هذه الصفحة الآن؟
export function fabMatch(f, { kind, user, stu, role, now = Date.now() }) {
  if (!f || !f.on || !f.text || !f.url) return false;
  const pages = f.pages && f.pages.length ? f.pages : ["all"];
  if (!pages.includes("all") && !pages.includes(kind)) return false;
  if (f.from && now < f.from) return false;
  if (f.to && now > f.to) return false;
  const aud = f.aud || "all";
  if (aud === "guests" && user) return false;
  if (aud === "users" && !user) return false;
  if (aud === "students") {
    if (role === "admin" || role === "teacher") return true; // ليراه المعلم للمعاينة
    if (!stu || stu.status !== "active") return false;
    if (f.grade && Number(stu.grade) !== Number(f.grade)) return false;
    if (f.section && Number(stu.section) !== Number(f.section)) return false;
    if (f.gender && f.gender !== "all" && stu.gender !== f.gender) return false;
  }
  return true;
}

function css() {
  if (document.getElementById("mas-sfab-css")) return;
  const st = document.createElement("style"); st.id = "mas-sfab-css";
  st.textContent = `
.sfab{position:fixed;inset-inline-start:14px;bottom:18px;z-index:69;display:flex;align-items:center;gap:6px;direction:rtl;font-family:Cairo,Tahoma,sans-serif;animation:sfIn .45s cubic-bezier(.2,1.3,.4,1)}
@keyframes sfIn{from{transform:translateY(30px) scale(.9);opacity:0}}
.sfab a{display:inline-flex;align-items:center;gap:10px;max-width:min(320px,calc(100vw - 80px));padding:10px 18px 10px 14px;border-radius:99px;background:var(--fb);color:var(--fc);text-decoration:none;font-weight:800;font-size:15px;line-height:1.35;box-shadow:0 12px 28px rgba(6,20,50,.28);transition:transform .15s,box-shadow .15s}
.sfab a:hover{transform:translateY(-2px);box-shadow:0 16px 34px rgba(6,20,50,.32)}.sfab a:active{transform:scale(.97)}
.sfab a:focus-visible{outline:3px solid #f0b92e;outline-offset:3px}
.sfab .ic{flex:none;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.18)}
.sfab .ic svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
.sfab .tx{display:flex;flex-direction:column;min-width:0}.sfab .tx span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sfab .tx small{font-weight:600;font-size:12px;opacity:.85;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sfab.pulse .ic{animation:sfP 1.8s ease-in-out infinite}@keyframes sfP{0%,100%{box-shadow:0 0 0 0 rgba(255,255,255,.55)}50%{box-shadow:0 0 0 9px rgba(255,255,255,0)}}
.sfab .x{width:28px;height:28px;border-radius:50%;border:0;background:rgba(11,42,91,.75);color:#fff;font:700 16px/1 Cairo;cursor:pointer;display:grid;place-items:center;box-shadow:0 4px 10px rgba(0,0,0,.2)}
.sfab.min a .tx{display:none}.sfab.min a{padding:8px}
@media (max-width:760px){.sfab a{font-size:14px}}
.sfab{bottom:calc(18px + env(safe-area-inset-bottom,0px))}@media (max-width:900px){body:has(.bnav) .sfab{bottom:calc(84px + env(safe-area-inset-bottom,0px))}}
@media print{.sfab{display:none!important}}
@media (prefers-reduced-motion:reduce){.sfab,.sfab *{animation:none!important}}`;
  document.head.appendChild(st);
}

export function drawFab(f) {
  css(); let w = document.getElementById("masSfab"); if (w) w.remove();
  const key = "masFabX_" + (f.v || "") + "_" + (f.text || "").length;
  if (f.closable !== false && SS(key)) return;
  const [bg, fg] = FAB_COLORS[f.color] || FAB_COLORS.navy, icon = FAB_ICONS[f.icon] || FAB_ICONS.star;
  w = document.createElement("div"); w.id = "masSfab"; w.className = "sfab" + (f.pulse ? " pulse" : ""); w.style.setProperty("--fb", bg); w.style.setProperty("--fc", fg);
  const ext = /^https?:\/\//i.test(f.url) && !f.url.includes(location.host);
  w.innerHTML = `<a href="${esc(f.url)}"${f.newTab || ext ? ' target="_blank" rel="noopener"' : ""}><span class="ic"><svg viewBox="0 0 24 24" aria-hidden="true">${icon}</svg></span><span class="tx"><span>${esc(f.text)}</span>${f.sub ? `<small>${esc(f.sub)}</small>` : ""}</span></a>${f.closable !== false ? '<button type="button" class="x" aria-label="إخفاء الزر">×</button>' : ""}`;
  const x = w.querySelector(".x"); if (x) x.onclick = () => { SS(key, "1"); w.remove(); };
  document.body.appendChild(w);
}

// رابط «ساحة التحديات» في رأس كل صفحة للطلاب
function chalLink() {
  if (/(challenges|account)\.html$/.test(location.pathname) || document.getElementById("masChLink") || document.querySelector('header nav a[href="/challenges.html"]')) return;
  const a = document.createElement("a"); a.id = "masChLink"; a.href = "/challenges.html"; a.setAttribute("aria-label", "ساحة التحديات"); a.innerHTML = icon("swords", "", 18) + '<span class="tx"> التحديات</span>'; a.style.display = "inline-flex"; a.style.alignItems = "center"; a.style.gap = "6px";
  if (!document.getElementById("masChCss")) { const st = document.createElement("style"); st.id = "masChCss"; st.textContent = "@media (max-width:560px){header nav #masChLink .tx,header .topr #masChLink .tx{display:none}}"; document.head.appendChild(st); }
  const nav = document.querySelector("header nav"), top = document.querySelector("header .topr");
  if (nav) nav.insertBefore(a, nav.firstChild);
  else if (top) { a.className = "acct"; a.style.textDecoration = "none"; top.insertBefore(a, top.firstChild); }
  else { const h = document.querySelector("header"); if (!h) return; if (getComputedStyle(h).position === "static") h.style.position = "relative";
    a.style.cssText = "position:absolute;top:12px;inset-inline-end:12px;z-index:5;display:inline-flex;gap:6px;align-items:center;padding:6px 14px;border-radius:99px;background:#fff;color:#0b2a5b;font:800 14px Cairo,Tahoma,sans-serif;text-decoration:none;box-shadow:0 4px 12px rgba(0,0,0,.15)"; h.appendChild(a); }
}
async function boot() {
  if (window.__masSfab || /\/admin\//.test(location.pathname)) return; window.__masSfab = true;
  const kind = pageKind();
  const [user, site] = await Promise.all([authReady(), getSite()]);
  let role = "", stu = null;
  if (user) {
    try { const me = await getMe(user.uid); role = me ? me.role : ""; } catch (e) {}
    if (role !== "admin" && role !== "teacher") {
      try { const ss = (await myStudents(user.uid)).filter(s => s.status === "active"); const a = activeSid.get(); stu = ss.find(s => s.id === a) || ss[0] || null; } catch (e) {}
    }
  }
  const f = site && site.fab, ok = fabMatch(f, { kind, user, stu, role });
  // للطالب: زر عائم واحد «📣» يجمع المسابقات الرسمية والإعلان والتحديات، حتى لا تتداخل الأزرار العائمة
  if (stu && !/arud-live|arud-wheel/.test(location.pathname)) { setAnn(ok ? f : null); startFab(stu).catch(() => {}); }
  if (stu) chalLink();
  else if (ok) drawFab(f);
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
