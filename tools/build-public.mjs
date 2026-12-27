// يجهّز مجلد النشر dist/ من ملفات الموقع العامة فقط – MR.MAS
// ملفات العمل الداخلية (الأدوات، القوالب، قواعد الحماية، الدوال، مصدر نسخة عدم الاتصال) لا تُنشر.
// التشغيل: node tools/build-public.mjs
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, cpSync, rmSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { join, dirname, posix, relative } from "node:path";
import { fileURLToPath } from "node:url";
const root = join(dirname(fileURLToPath(import.meta.url)), ".."), out = join(root, "dist");
// أي مجلد أو ملف جديد يُنشر تلقائيًا ما لم يكن في هذه القائمة أو يبدأ بنقطة
const PRIVATE = new Set(["dist", "node_modules", "functions", "offline", "templates", "tools", "worker", "wrangler.jsonc", "firestore.rules", "firebase.json", "package.json", "package-lock.json", "README.md", "CNAME"]);
rmSync(out, { recursive: true, force: true }); mkdirSync(out);
for (const n of readdirSync(root)) if (!n.startsWith(".") && !PRIVATE.has(n)) cpSync(join(root, n), join(out, n), { recursive: true });
// رقم الإصدار لملفات البرمجة والتنسيق: يُضاف ?v= إلى كل رابط لها، فتُؤخذ من جهاز الزائر فورًا حتى يتغير الموقع (sw.js)
{
  const all = d => readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? all(join(d, e.name)) : [join(d, e.name)]), H = createHash("sha256"), F = all(out);
  F.filter(f => /[\\/]assets[\\/].*\.(js|css)$/.test(f)).sort().forEach(f => H.update(readFileSync(f))); const v = H.digest("hex").slice(0, 10);
  const inAssets = (dir, p) => (p.startsWith("/") ? p.slice(1) : posix.normalize(posix.join(dir, p))).startsWith("assets/");
  let n = 0; for (const f of F) { if (!/\.(html|js)$/.test(f) || f === join(out, "sw.js") || /[\\/]vendor[\\/]/.test(f)) continue;
    const s = readFileSync(f, "utf8"), dir = posix.dirname(relative(out, f).split("\\").join("/")), add = (m, a, p, z) => inAssets(dir, p) ? (n++, a + p + "?v=" + v + z) : m;
    const t = s.replace(/(\b(?:src|href)=["']?)((?:\.{1,2}\/|\/)?[\w\/.-]+\.(?:js|css))(["'\s>])/g, add).replace(/(\b(?:from|import)\s*\(?\s*["'])((?:\.{1,2}\/|\/)[\w\/.-]+\.js)(["'])/g, add);
    if (t !== s) writeFileSync(f, t); }
  console.log(`الإصدار ${v}: ${n} رابطًا`);
}
// الصور والأيقونات تُحفظ في جهاز الزائر أسبوعًا، وبقية الملفات يُتحقق من تحديثها في كل زيارة
// ترويسات الحماية لكل الصفحات (ويضيفها worker/index.js للروابط التي تمر به)
const { SECURITY } = await import("../worker/headers.js");
const sec = "/*\n" + Object.entries(SECURITY).map(([k, v]) => `  ${k}: ${v}\n`).join("");
writeFileSync(join(out, "_headers"), sec + ["/icons/*", "/og/*", "/teachers/*", "/logo.png", "/photo.jpg", "/favicon.png"].map(p => `${p}\n  Cache-Control: public, max-age=604800\n`).join(""));
let files = 0, bytes = 0; const walk = d => readdirSync(d).forEach(n => { const p = join(d, n), s = statSync(p); s.isDirectory() ? walk(p) : (files++, bytes += s.size); }); walk(out);
console.log(`dist: ${files} ملفًا، ${(bytes / 1048576).toFixed(1)} م.ب`);
