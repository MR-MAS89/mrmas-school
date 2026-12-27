// ملفات مشاريع المعلمين على Cloudflare R2 – MR.MAS
// الصلاحية من قواعد Firestore نفسها: يُقرأ المشروع برمز المستخدم، فمن لا تسمح له القواعد لا يصل إلى ملفاته.
// المسار: p/{المشروع}/{رمز عشوائي}.{الامتداد}. الملف لا يتغير بعد رفعه، والنسخة الجديدة ملف جديد باسم جديد.
const DOCS = "https://firestore.googleapis.com/v1/projects/mrmas-school/databases/(default)/documents/";
const MB = 1048576, MAX = 50 * MB, TOTAL = 9 * 1024 * MB, PER = 1024 * MB; // سقف الموقع 9 جيجا من 10 المجانية، وللمشروع 1 جيجا
export const TYPES = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif", mp3: "audio/mpeg", m4a: "audio/mp4", aac: "audio/aac", wav: "audio/wav", ogg: "audio/ogg", weba: "audio/webm", mp4: "video/mp4", webm: "video/webm", mov: "video/quicktime", pdf: "application/pdf", doc: "application/msword", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", ppt: "application/vnd.ms-powerpoint", pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation", xls: "application/vnd.ms-excel", xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", txt: "text/plain; charset=utf-8", zip: "application/zip" };
const PID = /^[A-Za-z0-9]{6,128}__[lmh]__[a-f0-9]{64}$/, KEY = /^p\/([A-Za-z0-9]{6,128}__[lmh]__[a-f0-9]{64})\/[a-f0-9]{32}\.([a-z0-9]{2,5})$/;
const out = (status, o) => new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
const no = (status, error, code = "") => out(status, { ok: false, error, code });
const read = (env, path, token) => fetch((env.DOCS_BASE || DOCS) + path, { headers: { Authorization: "Bearer " + token } });

// يُستعمل بعد أن تقبل Firestore الرمز، أي بعد التحقق من توقيعه
const uidOf = t => { try { const s = t.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"); return JSON.parse(atob(s)).user_id || ""; } catch (e) { return ""; } };
async function sum(b, prefix) { let n = 0, own = 0, cursor; do { const l = await b.list({ prefix: "p/", cursor }); for (const o of l.objects) { n += o.size; if (o.key.startsWith(prefix)) own += o.size; } cursor = l.truncated ? l.cursor : null; } while (cursor); return { n, own }; }

export async function files(req, env, path) {
  const B = env.FILES;
  if (path === "status") return out(200, { ok: true, on: !!B });
  if (!B) return no(503, "تخزين الملفات غير مفعّل بعد.", "off");
  const token = (req.headers.get("Authorization") || "").replace(/^Bearer /, ""); if (!token) return no(401, "سجّل الدخول أولًا.");
  // ما في projectBase يقرؤه مدير الموقع وحده، فالرد عليه (موجود أو غير موجود) يعني أنه المدير
  const admin = async () => { const r = await read(env, "projectBase/check", token); return r.status === 200 || r.status === 404; };
  if (path === "usage") { if (!(await admin())) return no(403, "لمدير الموقع فقط."); return out(200, { ok: true, used: (await sum(B, "-")).n, max: TOTAL }); }

  if (req.method === "POST") {
    if (!PID.test(path)) return no(400, "المشروع غير محدد.");
    const ext = (new URL(req.url).searchParams.get("ext") || "").toLowerCase(), size = Number(req.headers.get("Content-Length"));
    if (!Object.hasOwn(TYPES, ext)) return no(415, "هذا النوع من الملفات غير مدعوم.");
    if (!(size > 0)) return no(411, "الملف فارغ."); if (size > MAX) return no(413, "حجم الملف أكبر من 50 ميجا.");
    const r = await read(env, "projects/" + path, token); if (!r.ok) return no(403, "لا تملك صلاحية الرفع إلى هذا المشروع.");
    if (((await r.json()).fields?.status?.stringValue) !== "open") return no(403, "هذا المشروع مؤرشف.");
    const s = await sum(B, `p/${path}/`);
    if (s.n + size > TOTAL) return no(507, "امتلأت مساحة ملفات الموقع. أبلغ إدارة الموقع.", "full"); if (s.own + size > PER) return no(507, "امتلأت مساحة هذا المشروع. أبلغ إدارة الموقع.", "full");
    const key = `p/${path}/${[...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, "0")).join("")}.${ext}`;
    await B.put(key, req.body, { httpMetadata: { contentType: TYPES[ext] }, customMetadata: { by: uidOf(token) } });
    return out(200, { ok: true, key, size });
  }
  const m = KEY.exec(path); if (!m) return no(404, "الملف غير موجود.");
  if (req.method === "DELETE") { if (!(await admin())) {
    // صاحب الملف يحذفه مع رسالته ما دام المشروع يسمح له بالقراءة
    const h = await B.head(path); if (!h) return no(404, "حُذف هذا الملف.");
    if (!(await read(env, "projects/" + m[1], token)).ok || !h.customMetadata?.by || h.customMetadata.by !== uidOf(token)) return no(403, "تحذف الملفات التي رفعتها أنت فقط.");
  } await B.delete(path); return out(200, { ok: true }); }
  if (req.method !== "GET") return no(405, "طلب غير مدعوم.");
  if (!(await read(env, "projects/" + m[1], token)).ok) return no(403, "لا تملك صلاحية فتح هذا الملف.");
  const o = await B.get(path); if (!o) return no(404, "حُذف هذا الملف.");
  return new Response(o.body, { headers: { "Content-Type": TYPES[m[2]] || "application/octet-stream", "Content-Length": String(o.size), "Content-Disposition": "attachment", "Cache-Control": "private, no-store", "Content-Security-Policy": "sandbox" } });
}
