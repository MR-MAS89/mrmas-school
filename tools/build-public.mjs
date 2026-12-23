// يجهّز مجلد النشر dist/ من ملفات الموقع العامة فقط – MR.MAS
// ملفات العمل الداخلية (الأدوات، القوالب، قواعد الحماية، الدوال، مصدر نسخة عدم الاتصال) لا تُنشر.
// التشغيل: node tools/build-public.mjs
import { cpSync, rmSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
const root = join(dirname(fileURLToPath(import.meta.url)), ".."), out = join(root, "dist");
// أي مجلد أو ملف جديد يُنشر تلقائيًا ما لم يكن في هذه القائمة أو يبدأ بنقطة
const PRIVATE = new Set(["dist", "node_modules", "functions", "offline", "templates", "tools", "firestore.rules", "firebase.json", "package.json", "package-lock.json", "README.md", "CNAME"]);
rmSync(out, { recursive: true, force: true }); mkdirSync(out);
for (const n of readdirSync(root)) if (!n.startsWith(".") && !PRIVATE.has(n)) cpSync(join(root, n), join(out, n), { recursive: true });
let files = 0, bytes = 0; const walk = d => readdirSync(d).forEach(n => { const p = join(d, n), s = statSync(p); s.isDirectory() ? walk(p) : (files++, bytes += s.size); }); walk(out);
console.log(`dist: ${files} ملفًا، ${(bytes / 1048576).toFixed(1)} م.ب`);
