// يجهّز مجلد النشر dist/ من ملفات الموقع العامة فقط – MR.MAS
// ملفات العمل الداخلية (الأدوات، القوالب، قواعد الحماية، الدوال، مصدر نسخة عدم الاتصال) لا تُنشر.
// التشغيل: node tools/build-public.mjs
import { writeFileSync, cpSync, rmSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const root = join(dirname(fileURLToPath(import.meta.url)), ".."), out = join(root, "dist");
// أي مجلد أو ملف جديد يُنشر تلقائيًا ما لم يكن في هذه القائمة أو يبدأ بنقطة
const PRIVATE = new Set(["dist", "node_modules", "functions", "offline", "templates", "tools", "worker", "wrangler.jsonc", "firestore.rules", "firebase.json", "package.json", "package-lock.json", "README.md", "CNAME"]);
rmSync(out, { recursive: true, force: true }); mkdirSync(out);
for (const n of readdirSync(root)) if (!n.startsWith(".") && !PRIVATE.has(n)) cpSync(join(root, n), join(out, n), { recursive: true });
// الصور والأيقونات تُحفظ في جهاز الزائر أسبوعًا، وبقية الملفات يُتحقق من تحديثها في كل زيارة
// ترويسات الحماية لكل الصفحات (ويضيفها worker/index.js للروابط التي تمر به)
const { SECURITY } = await import("../worker/headers.js");
const sec = "/*\n" + Object.entries(SECURITY).map(([k, v]) => `  ${k}: ${v}\n`).join("");
writeFileSync(join(out, "_headers"), sec + ["/icons/*", "/og/*", "/teachers/*", "/logo.png", "/photo.jpg", "/favicon.png"].map(p => `${p}\n  Cache-Control: public, max-age=604800\n`).join(""));
let files = 0, bytes = 0; const walk = d => readdirSync(d).forEach(n => { const p = join(d, n), s = statSync(p); s.isDirectory() ? walk(p) : (files++, bytes += s.size); }); walk(out);
console.log(`dist: ${files} ملفًا، ${(bytes / 1048576).toFixed(1)} م.ب`);
