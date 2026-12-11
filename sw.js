// عامل خدمة MAS School — توفير الباقة: لا تحميل مسبق لأي ملف.
// تُحفظ الصفحة أو الملف فقط عند فتحه، وتُعرض النسخة المحفوظة إن انقطع الاتصال.
const V = "mas-v1";
const OFFLINE = `<!DOCTYPE html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>لا يوجد اتصال | MAS School</title>
<body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#CFEAFF;font-family:Cairo,Tahoma,sans-serif;color:#0b2a5b;text-align:center;padding:20px">
<div><img src="/icons/icon-192.png" alt="" style="width:110px;border-radius:24px"><h1 style="font-size:22px">لا يوجد اتصال بالإنترنت</h1>
<p>هذه الصفحة لم تُفتح من قبل على هذا الجهاز.<br>الدروس التي فتحتها سابقًا تعمل دون إنترنت.</p>
<button onclick="location.reload()" style="font:inherit;font-weight:700;border:0;border-radius:12px;padding:8px 22px;background:#0b2a5b;color:#fff">إعادة المحاولة</button></div></body></html>`;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));

const put = (req, res) => { if (res && res.ok && (res.type === "basic" || res.type === "cors")) { const c = res.clone(); caches.open(V).then(ca => ca.put(req, c)); } return res; };

self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET") return;
  const u = new URL(r.url);
  const same = u.origin === location.origin;
  const lib = u.hostname === "www.gstatic.com" && u.pathname.startsWith("/firebasejs/");
  const font = u.hostname === "fonts.googleapis.com" || u.hostname === "fonts.gstatic.com";
  if (!same && !lib && !font) return;           // بيانات Firebase وغيرها تمرّ كما هي
  if (same && u.pathname === "/sw.js") return;
  // ملفات ثابتة لا تتغير (مكتبات، خطوط، صور، أيقونات): من المحفوظ أولًا، ولا تُحمَّل إلا مرة واحدة
  if (lib || font || /\.(png|jpe?g|webp|gif|svg|ico|woff2?)$/i.test(u.pathname)) {
    e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => put(r, res))));
    return;
  }
  // الصفحات وملفات الموقع: من الشبكة أولًا (أحدث نسخة)، وعند انقطاع الاتصال من المحفوظ
  e.respondWith(fetch(r).then(res => put(r, res)).catch(() =>
    caches.match(r, { ignoreSearch: r.mode === "navigate" }).then(hit => hit ||
      (r.mode === "navigate" ? new Response(OFFLINE, { headers: { "Content-Type": "text/html; charset=utf-8" } }) : Response.error()))));
});
