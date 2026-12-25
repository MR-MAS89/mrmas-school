// يعمل فقط للروابط التي لا تطابق ملفًا مباشرًا، مثل / و /admin/ – MR.MAS
// روابط الصفحات تبقى بصيغة .html كما هي، لأن تقدم الطلاب محفوظ حسب رابط الصفحة.
import { SECURITY } from "./headers.js";
const safe = r => { const x = new Response(r.body, r); for (const k in SECURITY) x.headers.set(k, SECURITY[k]); return x; };

export default {
  async fetch(req, env) {
    const u = new URL(req.url), isDir = u.pathname.endsWith("/");
    if (!isDir && u.pathname.split("/").pop().includes(".")) return safe(await env.ASSETS.fetch(req));
    const page = new URL(u); page.pathname = u.pathname + (isDir ? "" : "/") + "index.html";
    const res = await env.ASSETS.fetch(new Request(page, req));
    if (isDir || res.status === 404) return safe(res);
    u.pathname += "/"; return Response.redirect(u.href, 301);
  }
};
