// الملف الشخصي للمعلم (ملف لكل معلم) – MR.MAS
// teacherCards/{uid}: النسخة المعتمدة. يقرؤها الزوار إن كانت visible فقط، ويكتبها مدير الموقع وحده
// profileDrafts/{uid}: نسخة المعلم الخاصة بكل حقولها، وفيها وسائل التواصل التي اختار إخفاءها
import { esc, gradeName } from "./fb.js";
import { contactsHTML } from "./tprofile.js";

// [المفتاح، التسمية، النوع، تلميح]
export const GROUPS = [
  ["الأساسيات", "user", [
    ["name", "الاسم الظاهر", "text", "الاسم الأول واسم العائلة فقط، مثل: محمد قرموط"],
    ["role", "سطر التعريف", "text", "مثل: معلم الرياضيات للمرحلة الثانوية"],
    ["intro", "نبذة قصيرة", "area", "سطران أو ثلاثة تحت الاسم"],
    ["qual", "المؤهل العلمي", "text", "مثل: بكالوريوس تربية – رياضيات، جامعة الأزهر"],
    ["years", "عدد سنوات الخبرة", "text", "رقم فقط، مثل: 10"]]],
  ["السيرة المهنية", "book", [
    ["about", "عني", "area", "كل فقرة في سطر"],
    ["path", "المدارس التي درّست فيها", "area", "كل مدرسة في سطر: المدرسة | المديرية"],
    ["courses", "الدورات التدريبية", "area", "كل دورة في سطر"],
    ["certs", "الشهادات", "area", "كل شهادة في سطر: الشهادة | الجهة المانحة"],
    ["skills", "المهارات", "area", "كل مهارة في سطر: المهارة | وصف قصير"],
    ["facts", "معلومات إضافية", "area", "كل سطر: العنوان: القيمة"],
    ["hobbies", "الهوايات", "area", "كل هواية في سطر"]]],
  ["التواصل", "chat", [
    ["whatsapp", "رقم واتساب", "text", "بالأرقام مع رمز الدولة، مثل: 970599123456"],
    ["facebook", "صفحة فيسبوك", "text", "مثل: https://www.facebook.com/name"],
    ["tiktok", "حساب تيك توك", "text", "مثل: @name"]]],
  ["الإنجازات", "trophy", [
    ["awards", "إنجازاتي", "area", "كل إنجاز في سطر: الإنجاز | التفاصيل أو السنة"]]]
];
export const CONTACTS = ["whatsapp", "facebook", "tiktok"];
const ALL = GROUPS.flatMap(g => g[2].map(f => f[0]));
const lines = s => String(s || "").split(/\n+/).map(x => x.trim()).filter(Boolean);
const two = (s, sep) => { const i = s.indexOf(sep); return i < 0 ? [s, ""] : [s.slice(0, i).trim(), s.slice(i + 1).trim()]; };
export const shortName = n => { const a = String(n || "").replace(/^(أ\.|الأستاذ|الأستاذة|المعلم|المعلمة)\s*/, "").trim().split(/\s+/).filter(Boolean); return a.length > 2 ? a[0] + " " + a[a.length - 1] : a.join(" "); };
export const sameTeacher = (a, b) => !!a && !!b && shortName(a) === shortName(b);

export function pickCard(o) {
  o = o || {}; const r = { photo: String(o.photo || "").trim() };
  ALL.forEach(k => r[k] = String(o[k] || "").trim());
  // ملف قديم بلا اختيار: ما كان منشورًا يبقى ظاهرًا
  r.show = Array.isArray(o.show) ? CONTACTS.filter(k => o.show.includes(k)) : CONTACTS.filter(k => r[k]);
  return r;
}
// ما يُنشر: وسائل التواصل المخفية تُحذف قيمتها ولا تصل إلى جهاز الزائر
export function publicCard(o) { const r = pickCard(o); CONTACTS.forEach(k => { if (!r.show.includes(k)) r[k] = ""; }); r.show = r.show.filter(k => r[k]); return r; }

export function cardEditor(o, icon) {
  const p = pickCard(o);
  const field = ([k, l, t, h]) => `<label for="pf_${k}">${l}</label>${t === "area" ? `<textarea id="pf_${k}" rows="3" maxlength="5000" aria-describedby="ph_${k}">${esc(p[k])}</textarea>` : `<input id="pf_${k}" maxlength="200" value="${esc(p[k])}" ${CONTACTS.includes(k) ? 'dir="ltr"' : ""} aria-describedby="ph_${k}">`}<p class="hint" id="ph_${k}" style="margin:2px 0 6px">${h}</p>${CONTACTS.includes(k) ? `<label class="ck" style="margin-bottom:10px"><input type="checkbox" id="ps_${k}" ${p.show.includes(k) ? "checked" : ""}> إظهاره للزوار</label>` : ""}`;
  return `<p class="hint" style="margin-top:0">الحقول الفارغة لا تظهر في الصفحة.</p>${GROUPS.map(([t, ic, fs], i) => `<fieldset class="pfg"><legend>${icon(ic, "", 18)} ${t}</legend>
    ${i === 0 ? `<label for="pf_file">الصورة الشخصية</label><div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap"><img id="pf_img" src="${esc(p.photo)}" alt="" ${p.photo ? "" : "hidden"} style="width:88px;height:88px;object-fit:cover;border-radius:50%;border:2px solid var(--gold)"><input id="pf_file" type="file" accept="image/*" style="flex:1;min-width:0"><input id="pf_photo" type="hidden" value="${esc(p.photo)}"></div>` : ""}
    ${fs.map(field).join("")}</fieldset>`).join("")}`;
}
export function readCard() {
  const v = id => document.getElementById(id), r = { photo: v("pf_photo").value.trim() };
  ALL.forEach(k => r[k] = v("pf_" + k).value.trim());
  r.show = CONTACTS.filter(k => v("ps_" + k).checked);
  if (!r.name) throw new Error("اكتب الاسم الظاهر.");
  if (r.whatsapp && !/^\d{10,15}$/.test(r.whatsapp.replace(/[\s+\-]/g, ""))) throw new Error("رقم واتساب يُكتب بالأرقام مع رمز الدولة، مثل: 970599123456");
  return r;
}

const cw = (n, w) => n === 1 ? w[0] : n === 2 ? w[1] : n >= 3 && n <= 10 ? w[2] : w[3];
const stat = (v, w) => { const n = parseInt(String(v).replace(/\D/g, ""), 10); return n ? `<div class="pst"><b>${n}</b><span>${cw(n, w)}</span></div>` : ""; };
// الحلقة المضيئة جزء من صورة المعلم وقد لا تكون في منتصفها: نقيس مركزها ونصف قطرها، ثم نزيح العرض ليتساوى الفراغ حولها.
// لا تُمس الصورة المحفوظة، والصورة التي بلا حلقة تبقى كما هي
const RING = 0.965;
function centerRing(im) {
  try {
    const n = 200, c = document.createElement("canvas"); c.width = c.height = n;
    const x = c.getContext("2d", { willReadFrequently: true }), m = Math.min(im.naturalWidth, im.naturalHeight); if (!m) return;
    x.drawImage(im, (im.naturalWidth - m) / 2, (im.naturalHeight - m) / 2, m, m, 0, 0, n, n);
    const D = x.getImageData(0, 0, n, n).data, H = (n - 1) / 2, P = [];
    for (let k = 0; k < 72; k++) { const t = k * Math.PI / 36, V = [];
      for (let r = .8; r < 1; r += .005) { const q = (Math.round(H + H * r * Math.sin(t)) * n + Math.round(H + H * r * Math.cos(t))) * 4; V.push([Math.min(D[q], D[q + 1], D[q + 2]), r]); }
      const S = V.map(v => v[0]).sort((a, b) => a - b), top = V.find(v => v[0] === S.at(-1)); if (S.at(-1) - S[S.length >> 1] > 40) P.push([top[1] * Math.cos(t), top[1] * Math.sin(t)]); }
    // أقرب دائرة إلى النقاط، مع استبعاد النقاط الشاذة
    let Q = P, a = 0, b = 0, R = 0;
    for (let z = 0; z < 4; z++) { const N = Q.length; if (N < 50) return;
      const g = f => Q.reduce((s, p) => s + f(p[0], p[1]), 0) / N, mx = g(u => u), my = g((u, v) => v), w = (u, v) => (u - mx) ** 2 + (v - my) ** 2;
      const uu = g(u => (u - mx) ** 2), vv = g((u, v) => (v - my) ** 2), uv = g((u, v) => (u - mx) * (v - my)), A = g((u, v) => (u - mx) * w(u, v)) / 2, B = g((u, v) => (v - my) * w(u, v)) / 2, d = uu * vv - uv * uv; if (!d) return;
      const p = (A * vv - B * uv) / d, q = (B * uu - A * uv) / d; a = p + mx; b = q + my; R = Math.sqrt(p * p + q * q + uu + vv);
      Q = P.filter(e => Math.abs(Math.hypot(e[0] - a, e[1] - b) - R) < .02); }
    if (Q.length < 58 || Math.hypot(a, b) > .1) return;
    const s = Math.max(RING / R, 1 / (1 - Math.max(Math.abs(a), Math.abs(b))));
    im.style.transform = `translate(${(-a * s * 50).toFixed(2)}%,${(-b * s * 50).toFixed(2)}%) scale(${s.toFixed(4)})`;
  } catch (e) {}
}
document.addEventListener("load", e => { if (e.target.matches && e.target.matches(".tph img")) centerRing(e.target); }, true);
export const photoHTML = (p, icon, n = 48) => p.photo ? `<span class="phc" style="display:block;width:100%;height:100%;overflow:hidden"><img src="${esc(p.photo)}" alt="صورة ${esc(p.name)}"></span>` : `<span class="noph">${icon("teacher", "", n)}</span>`;
// ترتيب ثابت لكل المعلمين: كل قسم بعرض الصفحة كاملًا، فتبقى الحواف منتظمة مهما اختلف المحتوى
// دروس المعلم: tMain معلم الدرس، وtWith من شاركوا فيه. يحددهما مدير الموقع، والإعداد كله من MR.MAS
const nL = n => n === 1 ? "درس واحد" : n === 2 ? "درسان" : n <= 10 ? n + " دروس" : n + " درسًا";
export function lessonsOf(all, uid) {
  const L = all.filter(l => l.visible !== false && (l.materials || []).length), own = L.filter(l => l.tMain === uid);
  return { own, shared: L.filter(l => l.tMain !== uid && (l.tWith || []).includes(uid)) };
}
// صفحة دروس المعلم: teacher.html?id=…&p=lessons. صفوف مطوية، يُفتح أولها، ولا طيّ إن كان الصف واحدًا
const gradeBlocks = (L, open) => {
  const gs = [...new Set(L.map(l => Number(l.grade)))].sort((a, b) => a - b), subs = new Set(L.map(l => l.subject)).size > 1;
  const row = l => `<li><a href="/?lesson=${encodeURIComponent(l.id)}"><b>${esc(l.title)}</b><span>${esc([subs && l.subject, l.category].filter(Boolean).join(" · "))}</span><i aria-hidden="true">←</i></a></li>`;
  return gs.map((g, k) => { const G = L.filter(l => Number(l.grade) === g), body = `<ul class="tls2">${G.map(row).join("")}</ul>`, h = `<b>${esc(gradeName(g))}</b><small>${nL(G.length)}</small>`;
    return gs.length === 1 ? `<div class="tgd"><div class="gh">${h}</div>${body}</div>` : `<details class="tgd"${open && !k ? " open" : ""}><summary class="gh">${h}</summary>${body}</details>`; }).join("");
};
const listed = ({ own, shared }, o) => { const T = new Set([...own, ...shared].map(l => l.title.trim())); return [...new Set(o.audited || [])].filter(t => !T.has(String(t).trim())); };
export function lessonsPage(les, o, id, icon) {
  const n = les.own.length + les.shared.length + listed(les, o).length, back = `teacher.html?id=${encodeURIComponent(id)}`;
  return `<header class="thd sm"><div class="tph">${photoHTML(o, icon, 34)}</div><div><h1>دروس ${esc(o.name)}</h1><p class="rl">${n ? nL(n) + " في الموقع" : "لا دروس منشورة بعد"}</p></div><a class="bk" href="${back}">ملف المعلم</a></header>${lessonsView(les, o, icon)}`;
}
function lessonsView({ own, shared }, o, icon) {
  const names = listed({ own, shared }, o);
  const note = '<p class="tcr">إعداد الدروس وتصميمها: MR.MAS</p>';
  return (own.length ? `<section class="card"><h2>${icon("book", "", 22)}دروس المعلم</h2>${gradeBlocks(own, true)}${note}</section>` : "")
    + (shared.length || names.length ? `<section class="card"><h2>${icon("users", "", 22)}دروس بالمشاركة</h2>${gradeBlocks(shared, !own.length)}${names.length ? `<ul class="tch">${names.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}${own.length ? "" : note}</section>` : "");
}
export function cardView(o, icon, les, id) {
  les = les || { own: [], shared: [] };
  const p = publicCard(o), sec = (t, ic, h) => h ? `<section class="card"><h2>${icon(ic, "", 22)}${t}</h2>${h}</section>` : "";
  // صفوف: العنوان في عمود، والتفصيل بجانبه
  const rows = (s, num) => { const L = lines(s).map(l => two(l, "|")); if (!L.length) return ""; const t = num ? "ol" : "ul", d = L.some(x => x[1]);
    return `<${t} class="trw${num ? " n" : ""}${d ? "" : " one"}">${L.map(([a, b]) => `<li><b>${esc(a)}</b>${b ? `<span>${esc(b)}</span>` : ""}</li>`).join("")}</${t}>`; };
  const chips = s => { const a = lines(s); return a.length ? `<ul class="tch">${a.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : ""; };
  const facts = [p.qual && ["المؤهل العلمي", p.qual], (o.grades || []).length && ["الصفوف", o.grades.map(gradeName).join("، ")], (o.schools || []).length && ["المدرسة", o.schools.join("، ")], ...lines(p.facts).map(l => two(l, ":"))].filter(x => x && x[0]);
  const about = lines(p.about).map(x => `<p>${esc(x)}</p>`).join("");
  const nLes = les.own.length + les.shared.length + listed(les, o).length;
  const st = stat(p.years, ["عام في التعليم", "عامان في التعليم", "أعوام في التعليم", "عامًا في التعليم"]) + stat(lines(p.path).length, ["مدرسة", "مدرستان", "مدارس", "مدرسة"]) + stat(lines(p.courses).length, ["دورة تدريبية", "دورتان تدريبيتان", "دورات تدريبية", "دورة تدريبية"]);
  return `<header class="thd"><div class="tph">${photoHTML(p, icon, 64)}</div><div><h1>${esc(p.name)}</h1><p class="rl">${esc(p.role || (o.subject ? "معلم " + o.subject : ""))}</p>${p.intro ? `<p class="in">${esc(p.intro)}</p>` : ""}${contactsHTML(p)}</div></header>
   ${st ? `<div class="sts">${st}</div>` : ""}
   ${nLes ? `<a class="lgo" href="teacher.html?id=${encodeURIComponent(id)}&p=lessons">${icon("book", "", 32)}<span><b>دروس ${esc(p.name)} في الموقع</b><small>${[les.own.length && nL(les.own.length), (nLes - les.own.length) && `${nL(nLes - les.own.length)} بالمشاركة`].filter(Boolean).join(" · ")}</small></span><i>عرض الدروس ←</i></a>` : ""}
   ${sec("نبذة", "user", about || facts.length ? `<div class="tab2${about && facts.length ? "" : " one"}">${about ? `<div class="abt">${about}</div>` : ""}${facts.length ? `<dl class="tdl">${facts.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join("")}</dl>` : ""}</div>` : "")}
   ${sec("الإنجازات", "trophy", rows(p.awards))}${sec("المسيرة المهنية", "school", rows(p.path, true))}${sec("المهارات", "star", rows(p.skills))}${sec("الشهادات", "ok", rows(p.certs))}
   <div class="tpr">${sec("الدورات التدريبية", "book", chips(p.courses))}${sec("الهوايات", "heart", chips(p.hobbies))}</div>`;
}
