// ملف المعلم في الصفحة الرئيسية حسب المادة – MR.MAS
// profiles/{المادة}: الملف المنشور (يقرؤه الجميع، يكتبه مدير الموقع)
// profileDrafts/{uid}: تعديل المعلم على ملفه، ينتظر موافقة مدير الموقع
import { db, doc, getDoc, esc } from "./fb.js";

// بيانات مبدئية لمادة لم يُنشر ملفها بعد (الملف المنشور من لوحة التحكم يُقدَّم عليها)
export const SEED = {
  "الرياضيات": {
    name: "رامي السكني", role: "معلم الرياضيات", photo: "/teachers/rami-alsakni.jpg",
    intro: "أدرّس الرياضيات منذ 16 عامًا في المدارس الحكومية ومدارس وكالة الغوث والمؤسسات التعليمية الخاصة.",
    years: "16", schools: "12", ncourses: "4",
    about: `معلم رياضيات حاصل على بكالوريوس التربية من جامعة الأزهر – غزة، وعلى دورة القيادة الإدارية.
أجمع بين التخطيط التربوي وإدارة الصف وتحليل نتائج الطلبة، وأسعى إلى توظيف خبرتي في الإدارة المدرسية أو الإشراف التربوي، لمساندة المعلمين ورفع جودة التعليم.`,
    facts: `المؤهل: بكالوريوس تربية – رياضيات
الجامعة: الأزهر – غزة
الخبرة: 16 عامًا
مكان العمل: غزة – فلسطين`,
    path: `مدرسة صلاح الدين الأيوبي | مديرية التربية والتعليم – شرق غزة
مدرسة أسعد الصفطاوي الأساسية | مديرية التربية والتعليم – شرق غزة
مدرسة صفد الأساسية | مديرية التربية والتعليم – شرق غزة
مدرسة جعفر بن أبي طالب الأساسية | مديرية التربية والتعليم – شرق غزة
مدرسة أبو بكر الرازي | مديرية التربية والتعليم – شرق غزة
مدرسة عبد الفتاح حمود الثانوية | مديرية التربية والتعليم – شرق غزة
مدرسة الحرية الثانوية | مديرية التربية والتعليم – شرق غزة
مدرسة غزة الجديدة | وكالة الغوث (الأونروا)
مدرسة الرمال | وكالة الغوث (الأونروا)
مدرسة الشجاعية | وكالة الغوث (الأونروا)
مدرسة البحرين | وكالة الغوث (الأونروا)
مدرسة المشتل | وكالة الغوث (الأونروا)
مؤسسات ومراكز تعليمية خاصة | تدريس الرياضيات لمراحل دراسية مختلفة`,
    skills: `التخطيط والمتابعة | إعداد الخطط التعليمية ومتابعة تنفيذها
التقويم وتحليل النتائج | بناء الاختبارات وأدوات التقويم، وتحديد جوانب القوة والاحتياج
إدارة الصف | تنظيم الصفوف والبيئات التعليمية
التعلم النشط | تطبيق استراتيجيات التعلم النشط والتعليم الحديث
التكنولوجيا في التعليم | توظيف التكنولوجيا والوسائل التعليمية في التدريس
العمل المؤسسي | التواصل الفعّال، والعمل ضمن فريق، وحل المشكلات`,
    courses: `القيادة الإدارية
استراتيجيات التعلم النشط
المنهاج التكاملي
برنامج MathType لكتابة المعادلات`
  },
  "الفيزياء": {
    name: "محمد قرموط", role: "معلم الفيزياء للمرحلة الثانوية", photo: "/teachers/mohammed-qarmout.jpg",
    intro: "معلم فيزياء للمرحلة الثانوية في وزارة التربية والتعليم الفلسطينية، حاصل على البكالوريوس والماجستير في الفيزياء من جامعة الأزهر – غزة.",
    years: "7", schools: "4", ncourses: "1",
    courses: `التعلم النشط`,
    about: `معلم فيزياء للمرحلة الثانوية في وزارة التربية والتعليم الفلسطينية، حاصل على درجتي البكالوريوس والماجستير في الفيزياء من جامعة الأزهر – غزة، مع خبرة تدريسية ممتدة عبر عدة مدارس ثانوية حكومية في قطاع غزة.
أهتم بتبسيط المفاهيم النظرية والتطبيقية في منهاج الفيزياء، وإعداد الأوراق والاختبارات والأنشطة الصفية الموجهة للطلبة.
أشارك في إعداد دروس فيزياء تفاعلية على موقع MR.MAS، أولها درس «المسافة والإزاحة» للصف العاشر.`,
    facts: `المؤهل: ماجستير في الفيزياء – جامعة الأزهر
في التعليم منذ: عام 2019
البكالوريوس: الفيزياء – جامعة الأزهر (ممتاز مع مرتبة الشرف)
جهة العمل: وزارة التربية والتعليم الفلسطينية
المدرسة الحالية: مدرسة السرايا الثانوية`,
    path: `مدرسة الحرية
مدرسة شهداء الشجاعية
مدرسة أحمد الجعبري
مدرسة السرايا الثانوية`,
    skills: `تدريس الفيزياء | منهاج الفيزياء للمرحلة الثانوية العامة
تبسيط المفاهيم | شرح المفاهيم النظرية والتطبيقية بأسلوب واضح
إعداد الاختبارات | الأوراق والاختبارات والأنشطة الصفية الموجهة للطلبة`
  }
};

// حقول الملف: [المفتاح، التسمية، النوع، تلميح]
// صفحة خاصة لكل معلم: mrmas.school/<المادة>-<المعلم>
export const TEACHERS = {
  "arabic-mohammed": { sub: "اللغة العربية", name: "أ. محمد السلاخي", role: "معلم اللغة العربية" },
  "math-rami": { sub: "الرياضيات", name: "أ. رامي السكني", role: "معلم الرياضيات" },
  "physics-mohammed": { sub: "الفيزياء", name: "أ. محمد قرموط", role: "معلم الفيزياء" }
};
export const slugOf = sub => Object.keys(TEACHERS).find(k => TEACHERS[k].sub === sub) || "";
export const FIELDS = [
  ["name", "اسم المعلم", "text", "يظهر بعد كلمة «المعلم»"],
  ["role", "سطر التعريف", "text", "مثل: معلم الرياضيات منذ عام 2015"],
  ["intro", "جملة التقديم", "area", "سطران أو ثلاثة تحت الاسم"],
  ["years", "عدد سنوات التعليم", "text", "مثل: +10"],
  ["schools", "عدد المدارس", "text", ""],
  ["ncourses", "عدد الدورات", "text", ""],
  ["about", "النبذة", "area", "فقرة أو أكثر، كل فقرة في سطر"],
  ["facts", "البطاقة", "area", "كل سطر: العنوان: القيمة — مثل: المؤهل: بكالوريوس رياضيات"],
  ["hobbies", "الهوايات", "area", "كل هواية في سطر، ويمكن أن تبدأ برمز: 🏊 السباحة"],
  ["path", "المسيرة المهنية", "area", "كل مدرسة في سطر: المدرسة | المديرية"],
  ["skills", "المهارات", "area", "كل مهارة في سطر: المهارة | وصف قصير"],
  ["courses", "الدورات التدريبية", "area", "كل دورة في سطر"],
  ["whatsapp", "رقم واتساب للتواصل", "text", "بالأرقام مع رمز الدولة، مثل: 970599123456"],
  ["facebook", "رابط صفحة فيسبوك", "text", "مثل: https://www.facebook.com/name"],
  ["tiktok", "حساب تيك توك", "text", "مثل: @name"]
];
export const KEYS = ["photo", ...FIELDS.map(f => f[0])];
export const pick = o => { const r = {}; KEYS.forEach(k => { r[k] = String((o && o[k]) || "").trim(); }); return r; };

const cache = {};
export async function getProfile(sub) {
  if (!sub) return null;
  if (sub in cache) return cache[sub];
  let p = null;
  try { const s = await getDoc(doc(db, "profiles", sub)); if (s.exists()) p = s.data(); } catch (e) {}
  if (!p && SEED[sub]) p = SEED[sub];
  return (cache[sub] = p && p.name ? p : null);
}

const lines = s => String(s || "").split(/\n+/).map(x => x.trim()).filter(Boolean);
const two = (s, sep) => { const i = s.indexOf(sep); return i < 0 ? [s, ""] : [s.slice(0, i).trim(), s.slice(i + 1).trim()]; };
const SKI = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z"/></svg>';

const SOC = {
  whatsapp: ["واتساب", v => "https://wa.me/" + String(v).replace(/\D/g, "")],
  facebook: ["فيسبوك", v => /^https?:/.test(v) ? v : "https://www.facebook.com/" + v.replace(/^@/, "")],
  tiktok: ["تيك توك", v => /^https?:/.test(v) ? v : "https://www.tiktok.com/@" + v.replace(/^@/, "")]
};
export function contactsHTML(p) {
  const a = Object.keys(SOC).filter(k => p && p[k]).map(k => { const u = SOC[k][1](p[k]); return /^https:\/\//.test(u) ? `<a class="soc soc-${k}" href="${esc(u)}" target="_blank" rel="noopener">${SOC[k][0]}</a>` : ""; }).join("");
  return a ? `<div class="socs">${a}</div>` : "";
}
// روابط تذييل الصفحة (.soc .wa/.fb/.tt) حسب حسابات معلم الصفحة
const FOOT = { whatsapp: ".wa", facebook: ".fb", tiktok: ".tt" };
const fcss = document.createElement("style"); fcss.textContent = "footer .soc[hidden],footer .soc a[hidden]{display:none}"; document.head.appendChild(fcss);
function setFooter(p, own) {
  const box = document.querySelector("footer .soc"); if (!box) return;
  let n = 0;
  Object.keys(FOOT).forEach(k => { const a = box.querySelector(FOOT[k]); if (!a) return;
    const u = p && p[k] ? SOC[k][1](p[k]) : "";
    if (/^https:\/\//.test(u)) { a.href = u; a.hidden = false; n++; } else if (!own) a.hidden = true; else n++; });
  box.hidden = !n;
}

let saved = null;
function snap(q) { return q ? { el: q, html: q.innerHTML, hidden: q.hidden } : null; }
function save() {
  if (saved) return;
  const $ = s => document.querySelector(s);
  saved = [".hgrid", ".stats", ".ibar", "#about", "#path", "#skills", "#courses", "footer .soc"].map(s => snap($(s))).filter(Boolean);
}
export function restore() {
  if (!saved) return;
  saved.forEach(x => { x.el.innerHTML = x.html; x.el.hidden = x.hidden; });
  bindPanels(); document.documentElement.dataset.prof = "";
}
function bindPanels() {
  document.querySelectorAll(".panel").forEach(x => x.hidden = true);
  document.querySelectorAll(".ib").forEach(b => { b.classList.remove("on"); b.setAttribute("aria-expanded", "false"); });
}

// يعرض ملف معلم المادة بدل الملف الافتراضي (ويعيد الافتراضي إن لم يوجد)
export async function showFor(sub) {
  save();
  const p = await getProfile(sub);
  if (!p) { restore(); return; }
  // صفحة صاحب الموقع: كل قسم لم يُعبّأ في لوحة التحكم يبقى بسيرته الأصلية
  const own = sub === "اللغة العربية", keep = sel => { const x = saved.find(y => y.el === document.querySelector(sel)); if (x) { x.el.innerHTML = x.html; x.el.hidden = x.hidden; } };
  const $ = s => document.querySelector(s), first = String(p.name).replace(/^(أ\.|الأستاذ|المعلم)\s*/, "");
  const hg = $(".hgrid");
  if (hg) {
    const H = hg.dataset.h || "h1", txt = hg.firstElementChild, img = hg.querySelector("img.photo");
    const btns = saved.find(x => x.el === hg);
    const tmp = document.createElement("div"); tmp.innerHTML = btns.html; const b = tmp.querySelector(".btns");
    txt.innerHTML = `<p class="hello">مرحبًا بكم، أنا</p><${H}>المعلم ${esc(first)}</${H}>${p.role ? `<p class="role">${esc(p.role)}</p>` : ""}${p.intro ? `<p class="intro">${esc(p.intro)}</p>` : ""}${b ? b.outerHTML : ""}`;
    if (img) { img.src = p.photo || "photo.jpg"; img.alt = "صورة المعلم " + first; }
  }
  // تمييز العدد بالصيغة الصحيحة: 1 مفرد، 2 مثنى، 3–10 جمع، فوق 10 مفرد منصوب
  const num = v => parseInt(String(v).replace(/\D/g, ""), 10), cw = (v, w) => { const n = num(v); return n === 1 ? w[0] : n === 2 ? w[1] : n >= 3 && n <= 10 ? w[2] : w[3]; };
  const stats = $(".stats"), S = [[p.years, cw(p.years, ["عام في التعليم", "عامان في التعليم", "أعوام في التعليم", "عامًا في التعليم"])], [p.schools, cw(p.schools, ["مدرسة", "مدرستان", "مدارس", "مدرسة"])], [p.ncourses, cw(p.ncourses, ["دورة تدريبية", "دورتان تدريبيتان", "دورات تدريبية", "دورة تدريبية"])]].filter(x => x[0]);
  if (stats) { stats.innerHTML = S.map(x => `<div class="stat"><b>${esc(x[0])}</b><span>${x[1]}</span></div>`).join(""); stats.hidden = !S.length; }
  const has = { about: !!(p.about || p.facts || p.hobbies), path: !!p.path, skills: !!p.skills, courses: !!p.courses };
  const ab = $("#about");
  if (ab) ab.innerHTML = `<h2>نبذة عني</h2><div class="about">${p.about ? `<div class="card">${lines(p.about).map(x => `<p>${esc(x)}</p>`).join("")}</div>` : ""}${p.facts ? `<div class="card"><ul class="facts">${lines(p.facts).map(l => { const [k, v] = two(l, ":"); return `<li><span>${esc(k)}</span><b>${esc(v)}</b></li>`; }).join("")}</ul></div>` : ""}</div>${p.hobbies ? `<h3 class="h3">هواياتي</h3><div class="hob">${lines(p.hobbies).map(h => { const m = h.match(/^(\p{Extended_Pictographic}\uFE0F?)\s*(.*)$/u); return `<div class="hb">${m ? `<i>${m[1]}</i>${esc(m[2])}` : esc(h)}</div>`; }).join("")}</div>` : ""}`;
  const pa = $("#path");
  if (pa) pa.innerHTML = `<h2>مسيرتي المهنية</h2><div class="card"><ol class="tl">${lines(p.path).map((l, i) => { const [a, b2] = two(l, "|"); return `<li data-n="${i + 1}"><b>${esc(a)}</b>${b2 ? `<span>${esc(b2)}</span>` : ""}</li>`; }).join("")}</ol></div>`;
  const sk = $("#skills");
  if (sk) sk.innerHTML = `<h2>مهاراتي</h2><div class="grid3">${lines(p.skills).map(l => { const [a, b2] = two(l, "|"); return `<div class="skill"><div class="ic">${SKI}</div><h3>${esc(a)}</h3>${b2 ? `<p>${esc(b2)}</p>` : ""}</div>`; }).join("")}</div>`;
  const co = $("#courses");
  if (co) co.innerHTML = `<h2>الدورات التدريبية</h2><div class="chips">${lines(p.courses).map(c => `<span class="chip">${esc(c)}</span>`).join("")}</div>`;
  document.querySelectorAll(".ib").forEach(b => { b.hidden = !has[b.dataset.p]; });
  const ib = $(".ibar"); if (ib) ib.hidden = !Object.values(has).some(Boolean);
  if (own) {
    if (!S.length) keep(".stats");
    [["#about", has.about], ["#path", has.path], ["#skills", has.skills], ["#courses", has.courses]].forEach(([q, v]) => { if (!v) { keep(q); has[q.slice(1)] = true; } });
    document.querySelectorAll(".ib").forEach(b => { b.hidden = !has[b.dataset.p]; }); if (ib) ib.hidden = false;
  }
  setFooter(p, own);
  bindPanels(); document.documentElement.dataset.prof = sub;
}

// ---------- محرّر الملف (لوحة التحكم) ----------
export function editorHTML(p) {
  p = pick(p);
  const ph = p.photo ? `<img id="pf_img" src="${esc(p.photo)}" alt="" style="width:96px;height:96px;object-fit:cover;border-radius:50%;border:2px solid var(--gold,#c8940f)">` : `<img id="pf_img" alt="" hidden style="width:96px;height:96px;object-fit:cover;border-radius:50%">`;
  return `<p class="hint" style="margin-top:0">الحقول الفارغة لا تظهر في الصفحة الرئيسية.</p>
  <label>الصورة الشخصية</label><div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">${ph}<input id="pf_file" type="file" accept="image/*"><input id="pf_photo" type="hidden" value="${esc(p.photo)}"></div>
  ${FIELDS.map(([k, l, t, h]) => `<label for="pf_${k}">${l}</label>${t === "area" ? `<textarea id="pf_${k}" rows="${k === "about" ? 4 : 3}">${esc(p[k])}</textarea>` : `<input id="pf_${k}" value="${esc(p[k])}">`}${h ? `<p class="hint" style="margin:2px 0 8px">${h}</p>` : ""}`).join("")}`;
}
export function bindEditor(compressImage) {
  const f = document.getElementById("pf_file");
  if (f) f.onchange = async () => {
    const file = f.files[0]; if (!file) return;
    const r = await compressImage(file, 520, 160000);
    document.getElementById("pf_photo").value = r.data;
    const im = document.getElementById("pf_img"); im.src = r.data; im.hidden = false;
  };
}
export function readEditor() {
  const r = { photo: document.getElementById("pf_photo").value.trim() };
  FIELDS.forEach(([k]) => { r[k] = document.getElementById("pf_" + k).value.trim(); });
  if (!r.name) throw new Error("اكتب اسم المعلم.");
  return r;
}
