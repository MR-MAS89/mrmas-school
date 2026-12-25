// صفحة التعريف بالمعلم بالأسلوب المعتمد: صورة وزران، ثم الأرقام والتبويبات – MR.MAS
import { esc, gradeName, getLessons } from "./fb.js";
import { getProfile, seedOf, TEACHERS, slugOf, contactsHTML } from "./tprofile.js";
import { publicCard, sameTeacher, shortName, lessonsLink } from "./tcard.js";
const lines = s => String(s || "").split(/\n+/).map(x => x.trim()).filter(Boolean);
const two = (s, sep) => { const i = s.indexOf(sep); return i < 0 ? [s, ""] : [s.slice(0, i).trim(), s.slice(i + 1).trim()]; };
const num = v => parseInt(String(v).replace(/\D/g, ""), 10) || 0, cw = (n, w) => n === 1 ? w[0] : n === 2 ? w[1] : n >= 3 && n <= 10 ? w[2] : w[3];
const F = ["photo", "role", "intro", "qual", "years", "about", "path", "courses", "certs", "skills", "facts", "hobbies", "whatsapp", "facebook", "tiktok", "awards"];
const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z"/></svg>';
const TAB = { about: ["نبذة", '<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/>'], path: ["المسيرة", '<path d="M3 21h18M5 21V8l7-5 7 5v13M9 21v-6h6v6"/>'], skills: ["المهارات", '<path d="M12 2l3 6.5 7 .8-5.2 4.8 1.4 7-6.2-3.6-6.2 3.6 1.4-7L2 9.3l7-.8z"/>'],
  courses: ["الدورات", '<circle cx="12" cy="9" r="6"/><path d="M8.5 14L7 22l5-3 5 3-1.5-8"/>'], awards: ["الإنجازات", '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 5H4v2a3 3 0 0 0 3 3M17 5h3v2a3 3 0 0 1-3 3"/>'] };
// o: بطاقة المعلم، أو { name, subject, slug } للرابط القصير. الحقل الفارغ يكمله ملف المادة إن كان للمعلم نفسه
export async function teacherView(o, uid, icon) {
  const sub = o.subject || "", prof = await getProfile(sub), seed = seedOf(sub), same = x => x && sameTeacher(x.name, o.name) ? x : null;
  const card = uid ? publicCard(o) : null, chain = (o.slug ? [same(prof), card] : [card, same(prof)]).concat(same(seed)).filter(Boolean), p = {};
  F.forEach(k => { const h = chain.find(x => String(x[k] || "").trim()); p[k] = h ? String(h[k]).trim() : ""; });
  // وسيلة تواصل أخفاها المعلم في بطاقته لا تظهر من مصدر آخر
  if (card) ["whatsapp", "facebook", "tiktok"].forEach(k => { if (!card[k]) p[k] = ""; });
  const n1 = k => { const h = chain.find(x => x !== card && String(x[k] || "").trim()); return h ? String(h[k]).trim() : ""; };
  const name = shortName(o.name), key = TEACHERS[o.slug] ? o.slug : TEACHERS[slugOf(sub)] && sameTeacher(TEACHERS[slugOf(sub)].name, o.name) ? slugOf(sub) : "";
  const nSch = n1("schools") || String(lines(p.path).length || ""), nCo = n1("ncourses") || String(lines(p.courses).length || "");
  const S = [[p.years, ["عام في التعليم", "عامان في التعليم", "أعوام في التعليم", "عامًا في التعليم"]], [nSch, ["مدرسة", "مدرستان", "مدارس", "مدرسة"]], [nCo, ["دورة تدريبية", "دورتان تدريبيتان", "دورات تدريبية", "دورة تدريبية"]]].filter(x => num(x[0]));
  const fx = lines(p.facts).map(l => two(l, ":")), hasF = w => fx.some(([a]) => a.includes(w));
  const facts = [p.qual && !hasF("المؤهل") && ["المؤهل", p.qual], ...fx, (o.grades || []).length && !hasF("الصفوف") && ["الصفوف", o.grades.map(gradeName).join("، ")], Array.isArray(o.schools) && o.schools.length && !hasF("المدرسة") && ["المدرسة", o.schools.join("، ")]].filter(Boolean);
  const rows = s => `<ul class="rows">${lines(s).map(l => two(l, "|")).map(([a, b]) => `<li><b>${esc(a)}</b>${b ? `<span>${esc(b)}</span>` : ""}</li>`).join("")}</ul>`, chips = s => `<div class="chips">${lines(s).map(c => `<span class="chip">${esc(c)}</span>`).join("")}</div>`;
  const P = {
    about: p.about || facts.length || p.hobbies ? `<h2>نبذة عني</h2><div class="about${p.about && facts.length ? "" : " one"}">${p.about ? `<div class="card">${lines(p.about).map(x => `<p>${esc(x)}</p>`).join("")}</div>` : ""}${facts.length ? `<div class="card"><ul class="facts">${facts.map(([k, v]) => `<li><span>${esc(k)}</span><b>${esc(v)}</b></li>`).join("")}</ul></div>` : ""}</div>${p.hobbies ? `<h3 class="h3">هواياتي</h3><div class="hob">${lines(p.hobbies).map(h => { const m = h.match(/^(\p{Extended_Pictographic}\uFE0F?)\s*(.*)$/u); return `<div class="hb">${m ? `<i>${m[1]}</i>${esc(m[2])}` : esc(h)}</div>`; }).join("")}</div>` : ""}` : "",
    path: p.path ? `<h2>مسيرتي المهنية</h2><div class="card"><ol class="tl">${lines(p.path).map((l, i) => { const [a, b] = two(l, "|"); return `<li data-n="${i + 1}"><b>${esc(a)}</b>${b ? `<span>${esc(b)}</span>` : ""}</li>`; }).join("")}</ol></div>` : "",
    skills: p.skills ? `<h2>مهاراتي</h2><div class="grid3">${lines(p.skills).map(l => { const [a, b] = two(l, "|"); return `<div class="skill"><div class="ic">${STAR}</div><h3>${esc(a)}</h3>${b ? `<p>${esc(b)}</p>` : ""}</div>`; }).join("")}</div>` : "",
    courses: p.courses || p.certs ? `${p.courses ? `<h2>الدورات التدريبية</h2>${chips(p.courses)}` : ""}${p.certs ? `<h3 class="h3">الشهادات</h3><div class="card">${rows(p.certs)}</div>` : ""}` : "",
    awards: p.awards ? `<h2>إنجازاتي</h2><div class="card">${rows(p.awards)}</div>` : "" };
  const K = Object.keys(P).filter(k => P[k]);
  // زر المواد يظهر إن كان في الموقع دروس لمادته
  const all = await getLessons().catch(() => []), any = sub && all.some(l => l.visible !== false && (l.materials || []).length && l.subject === sub);
  return `<div class="hero"><div class="wrap"><div class="hgrid"><div><p class="hello">مرحبًا بكم، أنا</p><h1>المعلم ${esc(name)}</h1><p class="role">${esc(p.role || (sub ? "معلم " + sub : ""))}</p>${p.intro ? `<p class="intro">${esc(p.intro)}</p>` : ""}
    <div class="btns">${any ? `<a class="btn go" href="/lessons.html?${key ? "t=" + encodeURIComponent(key) : "s=" + encodeURIComponent(sub)}">المواد التعليمية</a>` : ""}<a class="btn go" href="/library.html${sub ? "?q=" + encodeURIComponent(sub) : ""}">مكتبة الرزم التعليمية</a></div>${contactsHTML(p)}</div>
    <span class="phw">${p.photo ? `<img class="photo" src="${esc(p.photo)}" alt="صورة المعلم ${esc(name)}">` : `<span class="photo nop">${icon("teacher", "", 110)}</span>`}<i class="phr" aria-hidden="true"></i></span></div></div></div>
   <div class="wrap">${S.length ? `<div class="stats">${S.map(([v, w]) => `<div class="stat"><b>${esc(v)}</b><span>${cw(num(v), w)}</span></div>`).join("")}</div>` : ""}
    ${lessonsLink(all, o, uid, icon)}${K.length ? `<div class="ibar">${K.map(k => `<button class="ib" type="button" data-p="${k}" aria-expanded="false" aria-controls="pn-${k}"><svg viewBox="0 0 24 24" aria-hidden="true">${TAB[k][1]}</svg><span>${TAB[k][0]}</span></button>`).join("")}</div>${K.map(k => `<div class="panel" id="pn-${k}" hidden>${P[k]}</div>`).join("")}` : ""}
    <p class="center"><a class="btn all" href="/teacher.html">كل المعلمين</a></p></div>`;
}
export function bindTabs(root) {
  const B = [...root.querySelectorAll(".ib")], pn = b => root.querySelector("#pn-" + b.dataset.p);
  B.forEach(b => b.onclick = () => { const open = pn(b).hidden; B.forEach(x => { const on = open && x === b; pn(x).hidden = !on; x.classList.toggle("on", on); x.setAttribute("aria-expanded", on); }); });
}
