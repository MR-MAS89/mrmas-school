// يعمل فقط للروابط التي لا تطابق ملفًا مباشرًا، مثل / و /admin/ – MR.MAS
// روابط الصفحات تبقى بصيغة .html كما هي، لأن تقدم الطلاب محفوظ حسب رابط الصفحة.
import { SECURITY } from "./headers.js";
import { files } from "./files.js";
import { intro, teacherPhoto, mediaImage, talk } from "./intro.js";
const safe = r => { const x = new Response(r.body, r); for (const k in SECURITY) x.headers.set(k, SECURITY[k]); return x; };

export default {
  async fetch(req, env) {
    const u = new URL(req.url), isDir = u.pathname.endsWith("/");
    if (u.pathname.startsWith("/api/files/")) { const r = await files(req, env, u.pathname.slice(11)); const x = new Response(r.body, r); for (const k in SECURITY) if (!x.headers.has(k)) x.headers.set(k, SECURITY[k]); return x; }
    if (u.pathname.startsWith("/api/tphoto/")) return safe(await teacherPhoto(env, u.pathname.slice(12)));
    if (u.pathname.startsWith("/api/lmedia/")) return safe(await mediaImage(env, u.pathname.slice(12)));
    if (u.pathname.startsWith("/api/talk/")) return safe(await talk(env, u.pathname.slice(10)));
    if (!isDir && u.pathname.split("/").pop().includes(".")) return safe(await env.ASSETS.fetch(req));
    const it = await intro(req, env, u); if (it) return safe(it); // /ar/ و /ar10/ و /ar10/hal1/
    const page = new URL(u); page.pathname = u.pathname + (isDir ? "" : "/") + "index.html";
    const res = await env.ASSETS.fetch(new Request(page, req));
    if (isDir || res.status === 404) return safe(res);
    u.pathname += "/"; return Response.redirect(u.href, 301);
  }
};
