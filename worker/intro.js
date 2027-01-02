// الصفحات التعريفية للمادة والصف والدرس، تُبنى من دروس لوحة التحكم عند فتح الرابط – MR.MAS
// /ar/ المادة، /ar10/ المادة والصف، /ar10/hal1/ الدرس. الأسماء والصفوف المفعّلة في assets/links.js
import { DIRS, slugFor, findLesson, isOpen, lessonLink } from "../assets/links.js";
import { icon } from "../assets/icons.js";
const DOCS = "https://firestore.googleapis.com/v1/projects/mrmas-school/databases/(default)/documents/", SITE = "https://mrmas.school";
const GRADES = ["الأول", "الثاني", "الثالث", "الرابع", "الخامس", "السادس", "السابع", "الثامن", "التاسع", "العاشر", "الحادي عشر", "الثاني عشر"];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const KIND = { study: ["book", "المادة التعليمية"], quiz: ["pen", "الاختبار"], video: ["play", "فيديو"], images: ["file", "صور"], link: ["clip", "رابط"] };
const nL = n => n === 1 ? "درس واحد" : n === 2 ? "درسان" : n <= 10 ? n + " دروس" : n + " درسًا";

// ===== قراءة الدروس (عامة القراءة) مع حفظها مؤقتًا، لتوفير حصة Firebase المجانية =====
const val = v => "stringValue" in v ? v.stringValue : "integerValue" in v ? Number(v.integerValue) : "doubleValue" in v ? v.doubleValue : "booleanValue" in v ? v.booleanValue
  : "timestampValue" in v ? v.timestampValue : "arrayValue" in v ? (v.arrayValue.values || []).map(val) : "mapValue" in v ? obj(v.mapValue.fields) : null;
const obj = f => Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [k, val(v)]));
const FIELDS = ["title", "subject", "grade", "term", "unit", "category", "order", "visible", "materials", "slug", "plannedFrom"];
const eq = (f, value) => ({ fieldFilter: { field: { fieldPath: f }, op: "EQUAL", value } });
async function lessonsOf(env, sub, grade, ttl) {
  const C = globalThis.caches && caches.default, key = new Request(`${SITE}/__intro/${encodeURIComponent(sub)}/${grade || "all"}`);
  const hit = C && await C.match(key), old = hit ? await hit.json() : null;
  if (old && Date.now() - old.at < ttl * 1000) return old.L;
  try {
    const fs = [eq("subject", { stringValue: sub })]; if (grade) fs.push(eq("grade", { integerValue: String(grade) }));
    const r = await fetch((env.DOCS_BASE || DOCS).replace(/\/$/, "") + ":runQuery", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ structuredQuery: { from: [{ collectionId: "lessons" }], select: { fields: FIELDS.map(fieldPath => ({ fieldPath })) }, where: { compositeFilter: { op: "AND", filters: fs } } } }) });
    if (!r.ok) throw new Error("firestore " + r.status);
    const L = (await r.json()).filter(x => x.document).map(x => obj(x.document.fields)).sort(cmp);
    if (C) await C.put(key, new Response(JSON.stringify({ at: Date.now(), L }), { headers: { "Cache-Control": "public, max-age=86400" } }));
    return L;
  } catch (e) { if (old) return old.L; throw e; }
}
// ترتيب assets/fb.js نفسه: الصف، ثم الفصل، ثم بداية الفترة المخططة، ثم الترتيب اليدوي
const cmp = (a, b) => { const g = a.grade - b.grade || (a.term || 1) - (b.term || 1); if (g) return g;
  const x = Date.parse(a.plannedFrom || ""), y = Date.parse(b.plannedFrom || ""); return !isNaN(x) && !isNaN(y) && x !== y ? x - y : (a.order || 0) - (b.order || 0); };

// ===== القالب =====
const CSP = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'";
const LOCAL = `(function(){try{var t=localStorage.getItem("masTheme");if(t)document.documentElement.dataset.theme=t}catch(e){}})()`;
const WHO = `(function(){try{var w=JSON.parse(localStorage.getItem("mrmas.who")||"null"),a=document.getElementById("acct");if(!w||!w.t||!a)return;a.href=w.staff?"/admin/":"/account.html";a.querySelector("span").textContent=w.t}catch(e){}})()`;
function page({ path, title, share, desc, img, crumb = [], h1, meta, body, index = true, status = 200 }) {
  const url = SITE + path, t = esc(title + " | MR.MAS"), d = esc(desc);
  return new Response(`<!DOCTYPE html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${CSP}"><script>${LOCAL}</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>${t}</title><meta name="description" content="${d}"><link rel="canonical" href="${esc(url)}">${index ? "" : '<meta name="robots" content="noindex">'}
<meta property="og:type" content="website"><meta property="og:site_name" content="MR.MAS"><meta property="og:locale" content="ar_AR"><meta property="og:url" content="${esc(url)}"><meta property="og:title" content="${t}"><meta property="og:description" content="${d}"><meta property="og:image" content="${esc(img)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" href="/favicon.png"><link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/icons/apple-touch-icon.png"><meta name="theme-color" content="#07142e">
<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700;800&display=swap" rel="stylesheet"><link rel="stylesheet" href="/assets/tokens.css"><link rel="stylesheet" href="/assets/site.css"><link rel="stylesheet" href="/assets/intro.css"></head>
<body data-t="${esc(share || title)}">
<header class="head slim"><div class="hw top"><a href="/"><img class="logo" src="/logo.png" alt="MR.MAS – الصفحة الرئيسية"></a>
<nav class="hnav" aria-label="أقسام الموقع"><a href="/">الرئيسية</a><a href="/lessons.html">الدروس</a><a href="/challenges.html">التحديات</a><a href="/library.html">الرزم</a><a href="/teacher.html">المعلمون</a></nav>
<div class="topr"><a class="acct" id="acct" href="/login.html"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/></svg><span>تسجيل الدخول</span></a></div></div></header>
<script>${WHO}</script>
<main><div class="ihead"><div class="hw">${crumb.length ? `<nav class="crumb" aria-label="موضع الصفحة">${crumb.map(([n, u]) => `<a href="${u}">${esc(n)}</a><span aria-hidden="true">←</span>`).join("")}<span aria-current="page">${esc(h1)}</span></nav>` : ""}
<h1>${esc(h1)}</h1><p class="imeta">${meta}</p></div></div>
<div class="hw"><div class="imain">${body}
<div class="iact"><button class="ibtn" type="button" id="ishare">${icon("send")}مشاركة الرابط</button><button class="ibtn" type="button" id="iqrb">${icon("app")}رمز QR</button></div><p class="imsg" id="imsg" role="status"></p></div></div></main>
<dialog class="iqr" id="iqr" aria-labelledby="iqt"><h2 id="iqt">${esc(share || title)}</h2><div id="iqc"></div><p>${esc(url.replace("https://", ""))}</p><div class="iact"><button class="ibtn pr" type="button" id="iqs">حفظ الرمز</button><button class="ibtn" type="button" id="iqx">إغلاق</button></div></dialog>
<footer><div class="hw"><img class="logo" src="/logo.png" alt="شعار MR.MAS"><small>© <span id="yr"></span> منظومة ماس التعليمية التفاعلية – mrmas.school · جميع الحقوق محفوظة</small></div></footer>
<script src="/assets/intro.js" defer></script><script src="/assets/pwa.js" defer></script>
</body></html>`, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" } });
}
// وصف غير المادة التعليمية لا يُعرض هنا: قد يكون فيه رمز دخول مسابقة، والصفحة مفتوحة للجميع
const row = (u, ic, t, s, main, ext) => `<li${main ? ' class="main"' : ""}><a class="row1" href="${esc(u)}"${ext ? ' target="_blank" rel="noopener"' : ""}>${icon(ic, "", 26)}<span><b>${esc(t)}</b>${s ? `<small>${esc(s)}</small>` : ""}</span><i aria-hidden="true">${ext ? "↗" : "←"}</i></a></li>`;
const safe = u => /^https?:\/\//i.test(u) ? u : /^[a-z][a-z0-9+.-]*:/i.test(u) ? "" : "/" + String(u).replace(/^\/+/, "");
const listUrl = (sub, g) => `/lessons.html?s=${encodeURIComponent(sub)}&g=${g}`;
const by = D => `<a href="${D.page}">${esc(D.teacher)}</a>`;
// صورة المعاينة والوصف من صفحة الدرس نفسها، حتى تتبعها عند تغييرها
async function fromPage(env, origin, L) {
  const m = [...L.materials].sort((a, b) => (b.kind === "study") - (a.kind === "study")).map(x => safe(x.url || "")).find(u => /^\/[\w\/-]+\.html$/.test(u)); if (!m) return {};
  try { const r = await env.ASSETS.fetch(new Request(origin + m)); if (!r.ok) return {}; return { img: ((await r.text()).slice(0, 20000).match(/property="?og:image"? content="([^"]+)"/) || [])[1] }; } catch (e) { return {}; }
}

async function subject(env, code, D) {
  const all = (await lessonsOf(env, D.sub, 0, 3600)).filter(isOpen), gs = [...new Set(all.map(l => Number(l.grade)))].filter(g => GRADES[g - 1]).sort((a, b) => a - b);
  return page({ path: `/${code}/`, title: D.sub, desc: `دروس ${D.sub} التفاعلية واختباراتها على منظومة ماس التعليمية التفاعلية، مرتبة حسب الصف.`, img: `${SITE}/og/${code}.jpg`, h1: D.sub, meta: `${esc(D.role)}: ${by(D)}`,
    body: `<h2>اختر الصف</h2>${gs.length ? `<ul class="rows">${gs.map(g => row(D.on.includes(g) ? `/${code}${g}/` : listUrl(D.sub, g), "school", "الصف " + GRADES[g - 1], nL(all.filter(l => l.grade === g).length))).join("")}</ul>` : "<p>ستظهر الصفوف هنا فور إضافة دروسها.</p>"}
<h2>مراجع المادة</h2><ul class="rows">${row("/library.html?q=" + encodeURIComponent(D.sub), "book", "رزم " + D.sub, "الكتب والرزم التعليمية")}</ul>` });
}
async function grade(env, code, D, g) {
  const dir = code + g, all = (await lessonsOf(env, D.sub, g, 600)).filter(isOpen), G = "الصف " + GRADES[g - 1], U = [];
  all.forEach(l => { const u = (l.unit || "").trim() || "دروس أخرى"; let x = U.find(y => y.u === u); if (!x) U.push(x = { u, L: [] }); x.L.push(l); });
  const link = l => lessonLink(l).replace(SITE, "") || listUrl(D.sub, g);
  return page({ path: `/${dir}/`, title: `${D.sub} – ${G}`, desc: `دروس ${D.sub} للصف ${GRADES[g - 1]}: المادة التعليمية والأنشطة والاختبار لكل درس، مرتبة حسب الوحدة.`, img: `${SITE}/og/${dir}.jpg`, crumb: [[D.sub, `/${code}/`]], h1: G, meta: `${esc(D.sub)} · ${all.length ? nL(all.length) + " · " : ""}إعداد: ${by(D)}`,
    body: `${U.map(x => `<h2>${esc(x.u)}</h2><ul class="rows">${x.L.map(l => row(link(l), "book", l.title, l.category)).join("")}</ul>`).join("") || "<p>ستظهر الدروس هنا فور إضافتها.</p>"}
<h2>للطالب ووليّ الأمر</h2><ul class="rows">${row(`/plans/${dir}.pdf`, "cal", "الخطة الفصلية", "ملف PDF", false, true)}${row(`/library.html?q=${encodeURIComponent(D.sub)}&g=${g}`, "file", "رزم المادة", "الكتب والرزم التعليمية")}</ul>` });
}
async function lesson(env, origin, code, D, g, slug) {
  const dir = code + g, all = await lessonsOf(env, D.sub, g, 600), l = findLesson(all, slug), G = "الصف " + GRADES[g - 1], crumb = [[D.sub, `/${code}/`], [G, `/${dir}/`]], img = `${SITE}/og/${dir}.jpg`, path = `/${dir}/${slug}/`;
  const back = `<a class="ibtn pr" href="/${dir}/">دروس ${esc(D.sub)} – ${esc(G)}</a>`;
  if (!l) return page({ path, title: "الدرس غير موجود", desc: `دروس ${D.sub} – ${G}`, img, crumb, h1: "الدرس غير موجود", meta: `${esc(D.sub)} · ${esc(G)}`, index: false, status: 404,
    body: `<div class="soon"><h2>لم نجد درسًا بهذا الرابط</h2><p>قد يكون في الرابط خطأ. تجد كل الدروس في صفحة الصف.</p>${back}</div>` });
  const meta = [esc(D.sub), esc(G), l.unit && esc(l.unit), l.category && esc(l.category)].filter(Boolean).join(" · ") + `<br>إعداد: ${by(D)}`, title = `درس «${l.title}»`, main = slugFor(l);
  const base = { path: main ? `/${dir}/${main}/` : path, title: `${title} – ${D.sub} – ${G}`, share: title, crumb, h1: l.title, meta };
  if (!isOpen(l)) return page({ ...base, desc: `${title} – ${D.sub} – ${G}. قريبًا على منظومة ماس التعليمية التفاعلية.`, img, index: false,
    body: `<div class="soon"><h2>قريبًا</h2><p>هذا الدرس قيد الإعداد، وسيُفتح من هذا الرابط نفسه.</p>${back}</div>` });
  const M = l.materials.map(m => ({ ...m, u: safe(m.url || "") })).filter(m => m.u && m.u !== "/").sort((a, b) => (b.kind === "study") - (a.kind === "study")), st = M.find(m => m.kind === "study"), P = await fromPage(env, origin, l), K = m => KIND[m.kind] || KIND.link;
  const vis = all.filter(x => isOpen(x) && lessonLink(x)), i = vis.indexOf(l), pv = vis[i - 1], nx = i >= 0 && vis[i + 1], go = (x, t, c) => x ? `<a class="${c}" href="${lessonLink(x).replace(SITE, "")}"><small>${t}</small>${esc(x.title)}</a>` : "";
  return page({ ...base, desc: `${title} – ${D.sub} – ${G}: ${[...new Set(M.map(m => K(m)[1]))].join("، ")}. ${(st && st.desc) || ""}`.trim(), img: P.img || img,
    body: `${st && st.desc ? `<p class="idesc" style="margin:0 0 22px">${esc(st.desc)}</p>` : ""}<h2>محتويات الدرس</h2><ul class="rows">${M.map(m => row(m.u, K(m)[0], m.title || K(m)[1], "", m === st, /^http/.test(m.u))).join("")}</ul>
${pv || nx ? `<nav class="inav" aria-label="الدرس السابق والتالي">${go(pv, "الدرس السابق", "pv")}${go(nx, "الدرس التالي", "nx")}</nav>` : ""}` });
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
