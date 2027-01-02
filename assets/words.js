// تنقية ما يكتبه الطلاب: الألفاظ غير اللائقة والروابط وأرقام الجوال. تستعملها دردشة المسابقات وتعليقات الدروس – MR.MAS
// فلتر كلمات غير لائقة (يُستبدل بنجوم) + منع الروابط
const BAD = ["كلب", "حمار", "غبي", "تافه", "حقير", "زفت", "خرا", "قذر", "وسخ", "منيوك", "شرموط", "شرموطه", "عرص", "كس", "طيز", "زب", "يلعن", "خول", "fuck", "shit", "bitch", "stupid", "idiot"];
const norm = t => t.replace(/[ًٌٍَُِّْـ]/g, "").replace(/[إأآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").toLowerCase();
const root = w => { let x = norm(w).replace(/[^؀-ۿa-z]/g, ""); for (const p of ["يا", "وال", "بال", "فال", "ال", "و"]) if (x.startsWith(p) && BAD.includes(x.slice(p.length))) return x.slice(p.length); return x; };
export function cleanText(t, max) {
  let s = String(t || "").replace(/\s+/g, " ").trim().slice(0, max);
  s = s.replace(/(https?:\/\/|www\.)\S+/gi, "[رابط محذوف]");
  return s.split(" ").map(w => BAD.includes(root(w)) ? "★★★" : w).join(" ");
}
// رقم من سبع خانات فأكثر، بالأرقام العربية أو الهندية وإن فُصلت بمسافات أو شرطات
export const noPhone = s => s.replace(/[0-9٠-٩۰-۹](?:[\s.\-]?[0-9٠-٩۰-۹]){6,}/g, "[رقم محذوف]");
