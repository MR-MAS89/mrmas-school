// الروابط التعريفية: المادة /ar/ ← المادة والصف /ar10/ ← الدرس /ar10/hal1/ – MR.MAS
// يستعمله worker/intro.js ولوحة التحكم. لتفعيل صف جديد أضف رقمه إلى on، ولمادة جديدة أضف سطرًا (الرمز = اسم مجلد صفحاتها).
export const DIRS = {
  ar: { sub: "اللغة العربية", on: [10], teacher: "أ. محمد السلاخي", role: "معلم اللغة العربية", page: "/arabic-mohammed/" }
};
export const dirOf = (sub, grade) => { const c = Object.keys(DIRS).find(k => DIRS[k].sub === sub); return c && DIRS[c].on.includes(Number(grade)) ? c + Number(grade) : ""; };
export const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
// أسماء صفحات الدرس داخل مجلد صفه، المادة أولًا ثم الاختبار
const bases = (l, dir) => [...(l.materials || [])].sort((a, b) => (b.kind === "study") - (a.kind === "study"))
  .map(m => (String(m.url || "").replace(/^https?:\/\/(www\.)?mrmas\.school/, "").replace(/^\/+/, "").match(new RegExp("^" + dir + "/([a-z0-9-]+)\\.html")) || [])[1]).filter(Boolean).map(s => s.replace(/-quiz$/, ""));
// اسم الدرس في الرابط: المكتوب في لوحة التحكم، وإلا فاسم صفحته
export const slugFor = l => l.slug || bases(l, dirOf(l.subject, l.grade))[0] || "";
export const isOpen = l => l.visible !== false && (l.materials || []).length > 0;
// الدرس صاحب الرابط، والظاهر مقدَّم على المخفي. ويبقى الرابط القديم صالحًا ما دامت صفحته في الدرس
export const findLesson = (list, slug) => { const L = [...list].sort((a, b) => isOpen(b) - isOpen(a));
  return L.find(l => l.slug === slug) || L.find(l => slugFor(l) === slug) || L.find(l => bases(l, dirOf(l.subject, l.grade)).includes(slug)); };
export const lessonLink = l => { const d = dirOf(l.subject, l.grade), s = d && slugFor(l); return s ? `https://mrmas.school/${d}/${s}/` : ""; };
