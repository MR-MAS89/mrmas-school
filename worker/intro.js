// الصفحات التعريفية للمادة والصف والدرس، تُبنى من دروس لوحة التحكم عند فتح الرابط – MR.MAS
// /ar/ المادة، /ar10/ المادة والصف، /ar10/hal1/ الدرس. الأسماء والصفوف المفعّلة في assets/links.js
import { DIRS, slugFor, findLesson, isOpen, lessonLink, learnOf } from "../assets/links.js";
import { icon } from "../assets/icons.js";
const DOCS = "https://firestore.googleapis.com/v1/projects/mrmas-school/databases/(default)/documents/", SITE = "https://mrmas.school";
const GRADES = ["الأول", "الثاني", "الثالث", "الرابع", "الخامس", "السادس", "السابع", "الثامن", "التاسع", "العاشر", "الحادي عشر", "الثاني عشر"];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const nL = n => n === 1 ? "درس واحد" : n === 2 ? "درسان" : n <= 10 ? n + " دروس" : n + " درسًا";

// ===== قراءة الدروس (عامة القراءة) مع حفظها مؤقتًا، لتوفير حصة Firebase المجانية =====
const val = v => "stringValue" in v ? v.stringValue : "integerValue" in v ? Number(v.integerValue) : "doubleValue" in v ? v.doubleValue : "booleanValue" in v ? v.booleanValue
  : "timestampValue" in v ? v.timestampValue : "arrayValue" in v ? (v.arrayValue.values || []).map(val) : "mapValue" in v ? obj(v.mapValue.fields) : null;
const obj = f => Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [k, val(v)]));
const FIELDS = ["title", "subject", "grade", "term", "unit", "category", "order", "visible", "materials", "slug", "learn", "plannedFrom", "plannedTo", "tMain", "tWith", "talk"];
const eq = (f, value) => ({ fieldFilter: { field: { fieldPath: f }, op: "EQUAL", value } });
async function lessonsOf(env, sub, grade, ttl) {
  const C = globalThis.caches && caches.default, key = new Request(`${SITE}/__intro3/${encodeURIComponent(sub)}/${grade || "all"}`);
  const hit = C && await C.match(key), old = hit ? await hit.json() : null;
  if (old && Date.now() - old.at < ttl * 1000) return old.L;
  try {
    const fs = [eq("subject", { stringValue: sub })]; if (grade) fs.push(eq("grade", { integerValue: String(grade) }));
    const r = await fetch((env.DOCS_BASE || DOCS).replace(/\/$/, "") + ":runQuery", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ structuredQuery: { from: [{ collectionId: "lessons" }], select: { fields: FIELDS.map(fieldPath => ({ fieldPath })) }, where: { compositeFilter: { op: "AND", filters: fs } } } }) });
    if (!r.ok) throw new Error("firestore " + r.status);
    const L = (await r.json()).filter(x => x.document).map(x => ({ id: x.document.name.split("/").pop(), ...obj(x.document.fields) })).sort(cmp);
    if (C) await C.put(key, new Response(JSON.stringify({ at: Date.now(), L }), { headers: { "Cache-Control": "public, max-age=86400" } }));
    return L;
  } catch (e) { if (old) return old.L; throw e; }
}
// ترتيب assets/fb.js نفسه: الصف، ثم الفصل، ثم بداية الفترة المخططة، ثم الترتيب اليدوي
const cmp = (a, b) => { const g = a.grade - b.grade || (a.term || 1) - (b.term || 1); if (g) return g;
  const x = Date.parse(a.plannedFrom || ""), y = Date.parse(b.plannedFrom || ""); return !isNaN(x) && !isNaN(y) && x !== y ? x - y : (a.order || 0) - (b.order || 0); };

// ===== معلمو الدروس: من خانة «معلم الدرس» والمشاركين، وصورهم من ملفاتهم المنشورة =====
const CARDS = "teacherCards/";
async function card(env, uid) {
  if (!/^[A-Za-z0-9]{6,128}$/.test(uid || "")) return null;
  const C = globalThis.caches && caches.default, key = new Request(`${SITE}/__tcard/${uid}`), hit = C && await C.match(key), old = hit ? await hit.json() : null;
  if (old && Date.now() - old.at < 1800e3) return old.c;
  try {
    const r = await fetch((env.DOCS_BASE || DOCS).replace(/\/?$/, "/") + CARDS + uid + "?mask.fieldPaths=name&mask.fieldPaths=photo&mask.fieldPaths=visible");
    if (!r.ok && r.status !== 403 && r.status !== 404) throw new Error("card " + r.status);
    const f = r.ok ? obj((await r.json()).fields) : null, c = f && f.visible && f.name ? { id: uid, name: f.name, photo: f.photo || "" } : null;
    if (C) await C.put(key, new Response(JSON.stringify({ at: Date.now(), c }), { headers: { "Cache-Control": "public, max-age=86400" } }));
    return c;
  } catch (e) { return old ? old.c : null; }
}
// الصورة المحفوظة نصًّا داخل ملف المعلم تُرسل صورةً مستقلة، فتُحفظ في جهاز الطالب ولا تتكرر داخل الصفحة
export async function teacherPhoto(env, uid) {
  const c = await card(env, uid); if (c && c.photo && !c.photo.startsWith("data:")) return Response.redirect(new URL(view(c).photo, SITE).href, 302);
  const m = c && c.photo.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=\s]+)$/);
  if (!m) return new Response("", { status: 404 });
  return new Response(Uint8Array.from(atob(m[2].replace(/\s/g, "")), x => x.charCodeAt(0)), { headers: { "Content-Type": m[1], "Cache-Control": "public, max-age=604800" } });
}
// صورة مرفوعة من لوحة التحكم (media:المعرّف) تُرسل صورةً مستقلة للمصغّرات
export async function mediaImage(env, id) {
  if (!/^[\w-]{6,128}$/.test(id)) return new Response("", { status: 404 });
  const C = globalThis.caches && caches.default, key = new Request(`${SITE}/__lmedia/${id}`), hit = C && await C.match(key); if (hit) return hit;
  try {
    const r = await fetch((env.DOCS_BASE || DOCS).replace(/\/?$/, "/") + "media/" + id + "?mask.fieldPaths=data"); if (!r.ok) return new Response("", { status: 404 });
    const m = String(obj((await r.json()).fields).data || "").match(/^data:(image\/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+/=\s]+)$/); if (!m) return new Response("", { status: 404 });
    const res = new Response(Uint8Array.from(atob(m[2].replace(/\s/g, "")), x => x.charCodeAt(0)), { headers: { "Content-Type": m[1], "Cache-Control": "public, max-age=604800" } });
    if (C) await C.put(key, res.clone()); return res;
  } catch (e) { return new Response("", { status: 502 }); }
}
// تعليقات الدرس وتقييمه للزائر: قراءة فقط، بلا معرّفات الحسابات، ومحفوظة دقيقة لتوفير الحصة المجانية
export async function talk(env, lid) {
  const out = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
  if (!/^[\w-]{6,128}$/.test(lid)) return out({ error: 1 }, 404);
  const C = globalThis.caches && caches.default, key = new Request(`${SITE}/__talk/${lid}`), hit = C && await C.match(key), old = hit ? await hit.json() : null;
  if (old && Date.now() - old.at < 60e3) return out(old);
  const base = (env.DOCS_BASE || DOCS).replace(/\/?$/, "/");
  try {
    const [q, t] = await Promise.all([
      fetch(base.replace(/\/$/, "") + ":runQuery", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ structuredQuery: { from: [{ collectionId: "comments" }], where: { compositeFilter: { op: "AND", filters: [eq("lid", { stringValue: lid }), eq("hidden", { booleanValue: false })] } }, limit: 300 } }) }),
      fetch(base + "lessonStats/" + lid)]);
    if (!q.ok) throw new Error("comments " + q.status);
    const L = (await q.json()).filter(x => x.document).map(x => { const c = obj(x.document.fields); return { id: x.document.name.split("/").pop(), name: c.name, av: c.av, g: c.g, role: c.role, text: c.text, parent: c.parent, to: c.to, pin: c.pin, at: Date.parse(c.at), ...(c.role === "student" ? {} : { uid: c.uid }) }; });
    const s = t.ok ? obj((await t.json()).fields) : {}, o = { at: Date.now(), c: (s.c || 0) >= 5 ? s.c : 0, s: (s.c || 0) >= 5 ? s.s : 0, L };
    if (C) await C.put(key, new Response(JSON.stringify(o), { headers: { "Cache-Control": "public, max-age=3600" } }));
    return out(o);
  } catch (e) { return old ? out(old) : out({ error: 1 }, 502); }
}
const view = c => ({ id: c.id, name: "أ. " + c.name.replace(/^أ\.\s*/, ""), page: c.page || `/teacher.html?id=${c.id}`, photo: !c.photo ? "" : c.photo.startsWith("data:") ? `/api/tphoto/${c.id}?n=${c.photo.length}` : /^(https:\/\/|\/)/.test(c.photo) ? c.photo : "/" + c.photo });
const idsOf = l => [...new Set([l.tMain, ...(l.tWith || [])].filter(Boolean))];
async function teachersOf(env, D, L) {
  const n = {}; L.forEach(l => idsOf(l).forEach((t, i) => n[t] = (n[t] || 0) + (i ? 1 : 1000)));
  const T = (await Promise.all(Object.keys(n).sort((a, b) => n[b] - n[a]).slice(0, 12).map(t => card(env, t)))).filter(Boolean).map(view);
  return T.length ? T : [view({ id: "", ...D.teacher })];
}
const av = (t, c, n) => t.photo ? `<img class="${c}" src="${esc(t.photo)}" alt="${n ? "صورة " + esc(t.name) : ""}" width="92" height="92">` : `<span class="${c} nop">${icon("teacher", "", 24)}</span>`;
const faces = T => `<div class="phs${T.length > 1 ? " many" : ""}">${T.slice(0, 3).map(t => `<a class="tph" href="${esc(t.page)}" aria-label="ملف ${esc(t.name)}">${av(t, "phi", true)}</a>`).join("")}</div>`;
const by = T => T.length > 3 ? `إعداد ${T.length} معلمين` : "إعداد: " + T.map(t => `<a href="${esc(t.page)}">${esc(t.name)}</a>`).join("، ");

// ===== محتوى الدرس =====
const comp = m => m.kind === "quiz" && (/-(live|wheel|chal)\.html/.test(m.url || "") || /مسابقة|تحدٍّ?|التحدي/.test(m.title || ""));
const kindOf = m => comp(m) ? "comp" : ["study", "quiz", "video", "images"].includes(m.kind) ? m.kind : "link";
const WORD = { study: ["مادة", "مادتان"], video: ["فيديو", "فيديوهان"], images: ["صور", "صور"], link: ["رابط", "رابطان"], quiz: ["اختبار", "اختباران"], comp: ["مسابقة", "مسابقتان"] };
const has = l => Object.keys(WORD).map(k => { const n = l.materials.filter(m => kindOf(m) === k).length; return !n ? "" : n === 1 ? WORD[k][0] : n === 2 ? WORD[k][1] : WORD[k][0]; }).filter(Boolean).join(" · ");
const CAT = [["مطالع", "book"], ["قرائي", "book"], ["قواعد", "pen"], ["نحو", "pen"], ["صرف", "pen"], ["بلاغ", "star"], ["شعر", "note"], ["عروض", "volume"], ["استماع", "volume"], ["تعبير", "send"], ["إملاء", "s_writing"], ["أدب", "s_book_2"]];
const catIcon = c => (CAT.find(([k]) => String(c || "").includes(k)) || [])[1] || "book";
const thisWeek = l => { const a = Date.parse(l.plannedFrom || ""), b = Date.parse(l.plannedTo || ""), n = Date.now(); return a <= n && n <= b; };
// ما يحتاجه assets/intro.js لحساب إنجاز الطالب المسجّل
const track = M => esc(JSON.stringify(M.map(m => ({ kind: m.kind, url: m.url, ...(m.count === false ? { count: false } : {}) }))));

// ===== القالب =====
const CSP = "default-src 'self'; script-src 'self' 'unsafe-inline' https://www.gstatic.com https://apis.google.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob: https:; media-src 'self' data: blob: https:; connect-src 'self' https://*.googleapis.com https://*.firebaseio.com wss://*.firebaseio.com https://www.gstatic.com https://fonts.googleapis.com https://fonts.gstatic.com; frame-src 'self' https://*.firebaseapp.com; worker-src 'self' blob:; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'";
const LOCAL = `(function(){try{var t=localStorage.getItem("masTheme");if(t)document.documentElement.dataset.theme=t}catch(e){}})()`;
const WHO = `(function(){try{var w=JSON.parse(localStorage.getItem("mrmas.who")||"null"),a=document.getElementById("acct");if(!w||!w.t||!a)return;a.href=w.staff?"/admin/":"/account.html";a.querySelector("span").textContent=w.t}catch(e){}})()`;
const QR = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true" focusable="false"><path d="M3 3h7v7H3zm2 2v3h3V5zM14 3h7v7h-7zm2 2v3h3V5zM3 14h7v7H3zm2 2v3h3v-3zM14 14h3v3h-3zM18 18h3v3h-3zM14 19h2v2h-2zM19 14h2v2h-2z"/></svg>';
function page({ path, title, share, desc, img, crumb = [], h1, meta, T = [], body, index = true, status = 200 }) {
  const url = SITE + path, t = esc(title + " | MR.MAS"), d = esc(desc);
  return new Response(`<!DOCTYPE html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${CSP}"><script>${LOCAL}</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>${t}</title><meta name="description" content="${d}"><link rel="canonical" href="${esc(url)}">${index ? "" : '<meta name="robots" content="noindex">'}
<meta property="og:type" content="website"><meta property="og:site_name" content="MR.MAS"><meta property="og:locale" content="ar_AR"><meta property="og:url" content="${esc(url)}"><meta property="og:title" content="${t}"><meta property="og:description" content="${d}"><meta property="og:image" content="${esc(img)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" href="/favicon.png"><link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/icons/apple-touch-icon.png"><meta name="theme-color" content="#07142e">
<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700;800&display=swap" rel="stylesheet"><link rel="stylesheet" href="/assets/tokens.css"><link rel="stylesheet" href="/assets/site.css"><link rel="stylesheet" href="/assets/intro.css"></head>
<body data-t="${esc(share || title)}">
<header class="head slim"><div class="hw top"><a href="/"><img class="logo" src="/logo.png" alt="MR.MAS – الصفحة الرئيسية"></a>
<nav class="hnav" aria-label="أقسام الموقع"><a href="/">الرئيسية</a><a href="/lessons.html">الدروس</a><a href="/challenges.html">التحديات</a><a href="/library.html">الرزم</a><a href="/teacher.html" data-teach>المعلمون</a></nav>
<div class="topr"><span data-bell hidden></span><a class="acct" id="acct" href="/login.html"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/></svg><span>تسجيل الدخول</span></a></div></div></header>
<script>${WHO}</script>
<main><div class="ihead"><div class="hw"><div class="ibar">${crumb.length ? `<nav class="crumb" aria-label="موضع الصفحة">${crumb.map(([n, u], i) => `${i ? '<span aria-hidden="true">←</span>' : ""}<a href="${u}">${esc(n)}</a>`).join("")}</nav>` : ""}
<div class="iqk"><button type="button" id="ishare">${icon("send")}مشاركة</button><button type="button" id="iqrb" aria-label="رمز QR للصفحة">${QR}QR</button></div></div>
<div class="ih">${T.length ? faces(T) : ""}<div class="iht"><h1>${esc(h1)}</h1><p class="imeta">${meta}</p></div></div><p class="imsg" id="imsg" role="status"></p></div></div>
<div class="hw imain">${body}</div></main>
<dialog class="iqr" id="iqr" aria-labelledby="iqt"><h2 id="iqt">${esc(share || title)}</h2><div id="iqc"></div><p>${esc(url.replace("https://", ""))}</p><div class="iact"><button class="ibtn pr" type="button" id="iqs">حفظ الرمز</button><button class="ibtn" type="button" id="iqx">إغلاق</button></div></dialog>
<footer><div class="hw"><img class="logo" src="/logo.png" alt="شعار MR.MAS"><small>© <span id="yr"></span> منظومة ماس التعليمية التفاعلية – mrmas.school · جميع الحقوق محفوظة</small></div></footer>
<script src="/assets/intro.js" defer></script><script src="/assets/pwa.js" defer></script>
</body></html>`, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" } });
}
const row = ({ u, ic, lead, t, s, main, ext, at = "" }) => `<li${main ? ' class="main"' : ""}${at}><a class="row1" href="${esc(u)}"${ext ? ' target="_blank" rel="noopener"' : ""}>${lead || icon(ic, "", 26)}<span><b>${esc(t)}</b>${s ? `<small>${esc(s)}</small>` : ""}</span><i aria-hidden="true">${ext ? "↗" : "←"}</i></a></li>`;
const safe = u => /^https?:\/\//i.test(u) ? u.replace(/^https?:\/\/(www\.)?mrmas\.school(?=\/)/i, "") : /^[a-z][a-z0-9+.-]*:/i.test(u) ? "" : "/" + String(u).replace(/^\/+/, "");
const listUrl = (sub, g) => `/lessons.html?s=${encodeURIComponent(sub)}&g=${g}`;
const href = l => lessonLink(l).replace(SITE, "") || `/lessons.html?lesson=${encodeURIComponent(l.id)}`;
const clean = t => String(t || "").replace(/\s+/g, " ").replace(/\s+([:،؛!؟.)])/g, "$1").replace(/\(\s+/g, "(").trim();
// الصورة المصغّرة: صورة الفيديو من يوتيوب، وأول صورة من مجموعة الصور، وشعار الموقع المرتبط. وما عداها رمز كبير
const ytId = u => (String(u || "").match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/|v\/)|youtu\.be\/)([\w-]{11})/) || [])[1] || "";
const picture = u => { u = String(u || "").trim(); if (/^media:[\w-]+$/.test(u)) return "/api/lmedia/" + u.slice(6);
  const m = u.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:[^#]*&)?id=|thumbnail\?(?:[^#]*&)?id=)([\w-]{20,})/); return m ? `https://drive.google.com/thumbnail?id=${m[1]}&sz=w640` : /^https:\/\//.test(u) ? u : ""; };
function thumb(m) {
  if (m.k === "video") { const y = ytId(m.url); return y ? `https://i.ytimg.com/vi/${y}/mqdefault.jpg` : ""; }
  if (m.k === "images") return picture(((m.images || [])[0] || {}).src);
  if (m.k !== "link") return "";
  if (/^(media:|https:)/.test(m.icon || "")) return picture(m.icon);
  try { const h = new URL(m.url).hostname; return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(h)}&sz=128`; } catch (e) { return ""; }
}
// صورة المعاينة من صفحة الدرس نفسها، حتى تتبعها عند تغييرها
async function fromPage(env, origin, L) {
  const m = [...L.materials].sort((a, b) => (b.kind === "study") - (a.kind === "study")).map(x => safe(x.url || "")).find(u => /^\/[\w\/-]+\.html$/.test(u)); if (!m) return "";
  try { const r = await env.ASSETS.fetch(new Request(origin + m)); return r.ok ? ((await r.text()).slice(0, 20000).match(/property="?og:image"? content="([^"]+)"/) || [])[1] : ""; } catch (e) { return ""; }
}

async function subject(env, code, D) {
  const all = (await lessonsOf(env, D.sub, 0, 3600)).filter(isOpen), gs = [...new Set(all.map(l => Number(l.grade)))].filter(g => GRADES[g - 1]).sort((a, b) => a - b), T = await teachersOf(env, D, all);
  return page({ path: `/${code}/`, title: D.sub, desc: `دروس ${D.sub} التفاعلية واختباراتها على منظومة ماس التعليمية التفاعلية، مرتبة حسب الصف.`, img: `${SITE}/og/${code}.jpg`, crumb: [["كل المواد", "/lessons.html"]], h1: D.sub, meta: `${all.length ? nL(all.length) + " · " : ""}${by(T)}`, T,
    body: `<h2>اختر الصف</h2>${gs.length ? `<ul class="rows two">${gs.map(g => row({ u: D.on.includes(g) ? `/${code}${g}/` : listUrl(D.sub, g), ic: "school", t: "الصف " + GRADES[g - 1], s: nL(all.filter(l => l.grade === g).length) })).join("")}</ul>` : "<p>ستظهر الصفوف هنا فور إضافة دروسها.</p>"}
<h2>مراجع المادة</h2><ul class="rows two">${row({ u: "/library.html?q=" + encodeURIComponent(D.sub), ic: "file", t: "رزم " + D.sub, s: "الكتب والرزم التعليمية" })}</ul>` });
}
async function grade(env, code, D, g) {
  const dir = code + g, all = (await lessonsOf(env, D.sub, g, 600)).filter(isOpen), G = "الصف " + GRADES[g - 1], U = [], T = await teachersOf(env, D, all), many = T.length > 1;
  all.forEach(l => { const u = (l.unit || "").trim() || "الدروس"; let x = U.find(y => y.u === u); if (!x) U.push(x = { u, L: [] }); x.L.push(l); });
  const tt = l => ` data-by="${esc(idsOf(l).join(" "))}"`, lead = l => { const t = T.find(x => x.id === l.tMain); return many && t ? av(t, "av") : ""; };
  const item = l => row({ u: href(l), ic: catIcon(l.category), lead: lead(l), t: l.title, s: [l.category, has(l)].filter(Boolean).join(" · "), at: `${tt(l)} data-m="${track(l.materials)}"` });
  return page({ path: `/${dir}/`, title: `${D.sub} – ${G}`, desc: `دروس ${D.sub} للصف ${GRADES[g - 1]}: المادة التعليمية والأنشطة والاختبار لكل درس، مرتبة حسب الوحدة.`, img: `${SITE}/og/${dir}.jpg`, crumb: [[D.sub, `/${code}/`]], h1: `${D.short || D.sub} ${G}`, meta: `${all.length ? nL(all.length) + " · " : ""}${T.length === 2 ? "إعداد معلمَيْن" : by(T)}`, T,
    body: `${many ? `<div class="flt" id="flt" role="group" aria-label="اختر المعلم"><button type="button" data-v="" aria-pressed="true">الكل</button>${T.map(t => `<button type="button" data-v="${esc(t.id)}" aria-pressed="false">${av(t, "av")}${esc(t.name)}</button>`).join("")}</div>` : ""}
<div id="icont"></div>${all.filter(thisWeek).slice(0, 3).map(l => `<a class="wkc" href="${esc(href(l))}"${tt(l)}><span><small>درس هذا الأسبوع</small><b>${esc(l.title)}</b></span><em>ابدأ</em></a>`).join("")}
${U.map(x => `<section class="unit"><h2>${esc(x.u)}<small>${nL(x.L.length)}</small></h2><ul class="rows two">${x.L.map(item).join("")}</ul></section>`).join("") || "<p>ستظهر الدروس هنا فور إضافتها.</p>"}
<h2>للطالب ووليّ الأمر</h2><ul class="rows two">${((D.plans || {})[g] || [[dir, ""]]).map(([f, n]) => row({ u: `/plans/${f}.pdf`, ic: "cal", t: "الخطة الفصلية", s: [n, "ملف PDF"].filter(Boolean).join(" · "), ext: true })).join("")}${row({ u: `/library.html?q=${encodeURIComponent(D.sub)}&g=${g}`, ic: "file", t: "رزم المادة", s: "الكتب والرزم التعليمية" })}</ul>` });
}
async function lesson(env, origin, code, D, g, slug) {
  const dir = code + g, all = await lessonsOf(env, D.sub, g, 600), l = findLesson(all, slug), G = "الصف " + GRADES[g - 1], crumb = [[D.sub, `/${code}/`], [G, `/${dir}/`]], img = `${SITE}/og/${dir}.jpg`, path = `/${dir}/${slug}/`;
  const back = `<a class="ibtn pr" href="/${dir}/">دروس ${esc(D.short || D.sub)} ${esc(G)}</a>`;
  if (!l) return page({ path, title: "الدرس غير موجود", desc: `دروس ${D.sub} – ${G}`, img, crumb, h1: "الدرس غير موجود", meta: `${esc(D.sub)} · ${esc(G)}`, index: false, status: 404,
    body: `<div class="soon"><h2>لم نجد درسًا بهذا الرابط</h2><p>قد يكون في الرابط خطأ. تجد كل الدروس في صفحة الصف.</p>${back}</div>` });
  const T = await teachersOf(env, D, [l]), meta = [l.category, l.unit].filter(Boolean).map(esc).concat("").join(" · ").replace(/ · $/, '<span class="dot"> · </span><br>') + by(T), name = clean(l.title).replace(/^درس\s*:\s*/, ""), title = `درس «${name}»`, main = slugFor(l), learn = learnOf(l);
  const base = { path: main ? `/${dir}/${main}/` : path, title: `${title} – ${D.sub} – ${G}`, share: title, crumb, h1: name, meta, T };
  if (!isOpen(l)) return page({ ...base, desc: `${title} – ${D.sub} – ${G}. قريبًا على منظومة ماس التعليمية التفاعلية.`, img, index: false,
    body: `<div class="soon"><h2>قريبًا</h2><p>هذا الدرس قيد الإعداد، وسيُفتح من هذا الرابط نفسه.</p>${back}</div>` });
  const M = l.materials.map(m => ({ ...m, u: safe(m.url || ""), k: kindOf(m) })).filter(m => m.u && m.u !== "/"), of = (...k) => k.flatMap(x => M.filter(m => m.k === x));
  // أسماء موحّدة للأزرار، ويبقى عنوان المعلم تحتها إن كان في الدرس أكثر من مادة من النوع نفسه
  const NAME = { study: ["book", "ادرس المادة التعليمية", "شرح وأنشطة تفاعلية"], video: ["play", "شاهد الفيديو", "فيديو يوتيوب"], images: ["eye", "شاهد الصور", "صور الدرس"], quiz: ["check", "اختبر نفسك", "الاختبار الإلكتروني"], comp: ["trophy", "", "مسابقة"], link: ["clip", "", "رابط خارجي"] };
  // وصف المواد الأخرى لا يُعرض هنا: قد يكون فيه رمز دخول مسابقة، والصفحة مفتوحة للجميع
  const it = (m, big) => { const [ic, n, s] = NAME[m.k], t = clean(m.title), ext = /^http/.test(m.u), th = thumb(m), many = n && of(m.k).length > 1 && t;
    return `<li class="${big ? "big " : ""}k-${m.k}" data-m="${track([m])}"${m.k === "video" ? ` data-v="/lessons.html?lesson=${esc(l.id)}"` : ""}><a class="mcd" href="${esc(m.u)}"${ext ? ' target="_blank" rel="noopener"' : ""}><span class="mpn">${icon(ic, "", 60)}${th ? `<img src="${esc(th)}" alt="" loading="lazy"${m.k === "link" ? ' class="lg"' : ""}>` : ""}${m.k === "video" ? `<span class="mpl">${icon("play", "", 28)}</span>` : ""}</span><span class="mtx"><b>${esc(n || t || "رابط")}</b><small>${esc(many ? t : s)}</small></span></a></li>`; };
  const st = of("study")[0], rest = of("study", "video", "images", "link", "quiz").filter(m => m !== st);
  const grid = (L, big) => `<ul class="mgr n${Math.min(L.length, 4)}${big ? " hasb" : ""}${L.length % 2 ? " odd" : ""}">${big ? it(big, true) : ""}${L.map(m => it(m)).join("")}</ul>`;
  const sec = (h, L, big) => L.length || big ? `<h2>${h}</h2>${grid(L, big)}` : "";
  const vis = all.filter(x => isOpen(x) && lessonLink(x)), i = vis.indexOf(l), pv = vis[i - 1], nx = i >= 0 && vis[i + 1], go = (x, t, c) => x ? `<a class="${c}" href="${href(x)}"><small>${t}</small>${esc(x.title)}</a>` : "";
  return page({ ...base, desc: learn || `${title} – ${D.sub} – ${G}: المادة التعليمية والأنشطة والاختبار.`, img: await fromPage(env, origin, l) || img,
    body: `<div class="lsn">${learn ? `<p class="idesc">${esc(learn)}</p>` : ""}${sec("ابدأ من هنا", rest, st)}${sec("تحدَّ زملاءك", of("comp"))}
${pv || nx ? `<nav class="inav" aria-label="الدرس السابق والتالي">${go(pv, "الدرس السابق", "pv")}${go(nx, "الدرس التالي", "nx")}</nav>` : ""}
<section id="talk" class="talk" data-lid="${esc(l.id)}" data-sub="${esc(l.subject)}" data-g="${Number(l.grade)}" data-title="${esc(l.title)}" data-on="${l.talk === false ? 0 : 1}" data-t="${esc(idsOf(l).join(" "))}"><noscript><p>فعّل JavaScript لعرض التقييم والتعليقات.</p></noscript></section></div>` });
}

// يعيد null إن لم يكن الرابط تعريفيًّا، فيُكمل worker/index.js كالمعتاد
export async function intro(req, env, u) {
  const m = u.pathname.match(/^\/([a-z]+)(\d{1,2})?(?:\/([a-z0-9-]+))?\/?$/i); if (!m || !/^(GET|HEAD)$/.test(req.method)) return null;
  const code = m[1].toLowerCase(), D = Object.hasOwn(DIRS, code) ? DIRS[code] : null, g = Number(m[2] || 0), slug = (m[3] || "").toLowerCase();
  if (!D || (g ? !D.on.includes(g) : slug)) return null;
  const path = `/${code}${g || ""}/${slug ? slug + "/" : ""}`;
  if (u.pathname !== path) return Response.redirect(u.origin + path + u.search, 301);
  try { return slug ? await lesson(env, u.origin, code, D, g, slug) : g ? await grade(env, code, D, g) : await subject(env, code, D); }
  catch (e) { console.error("intro", e && e.message); return Response.redirect(u.origin + (g ? listUrl(D.sub, g) : "/lessons.html?s=" + encodeURIComponent(D.sub)), 302); }
}
