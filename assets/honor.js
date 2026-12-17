// لوحات الشرف – MR.MAS
// honors/{id}      بيانات عامة يقرؤها الجميع: الاسم الأول، المدرسة، الصف، الإنجاز، الفصل الدراسي
// honorNames/{id}  الاسم الثنائي: يقرؤه المسجّلون فقط (الزائر يرى الاسم الأول)
// تُعرض لوحة كل صف في كل مدرسة للفصل الدراسي الحالي، ثم تنتقل الأسماء إلى الأرشيف تلقائيًا مع بداية الفصل التالي.
import { db, auth, doc, getDoc, collection, query, where, getDocs, serverTimestamp, gradeName, esc, toDate } from "./fb.js";
import { writeBatch } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// الفصل الأول: من أغسطس إلى يناير، والثاني: من فبراير إلى يوليو
export function termKey(d = new Date()) {
  const y = d.getFullYear(), m = d.getMonth() + 1;
  if (m >= 8) return `${y}-${y + 1}-1`;
  return m === 1 ? `${y - 1}-${y}-1` : `${y - 1}-${y}-2`;
}
export function termLabel(k) {
  const [a, b, t] = String(k).split("-");
  return `الفصل ${t === "2" ? "الثاني" : "الأول"} ${a}–${b}`;
}
// الفصل الحالي وما قبله (للأرشيف)
export function recentTerms(n = 6) {
  const out = []; let [a, , t] = termKey().split("-").map(Number);
  for (let i = 0; i < n; i++) { out.push(`${a}-${a + 1}-${t}`); if (t === 2) t = 1; else { t = 2; a--; } }
  return out;
}
// نفس طريقة القواعد: أول كلمة قبل المسافة
export const firstName = n => String(n || "").trim().split(" ")[0];
export const twoNames = n => String(n || "").trim().split(/\s+/).slice(0, 2).join(" ");

export async function loadHonors({ school, term, site }) {
  const w = [where("term", "==", term)];
  if (site) w.push(where("site", "==", true)); else w.push(where("school", "==", school));
  const r = await getDocs(query(collection(db, "honors"), ...w));
  return r.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (toDate(b.at) || 0) - (toDate(a.at) || 0));
}
// الأسماء الثنائية للمسجّلين فقط
export async function withNames(list) {
  const u = auth.currentUser; if (!u || u.isAnonymous) return list;
  await Promise.all(list.slice(0, 120).map(h => getDoc(doc(db, "honorNames", h.id)).then(s => { if (s.exists()) h.name2 = s.data().name2; }).catch(() => {})));
  return list;
}
export const shownName = h => h.name2 || h.first;

// إضافة تكريم (مع الاسم الثنائي في سجل منفصل) – id اختياري لمنع التكرار في الإضافة التلقائية
export async function addHonor(h, id) {
  const u = auth.currentUser; if (!u) throw new Error("سجّل الدخول أولًا");
  const ref = id ? doc(db, "honors", id) : doc(collection(db, "honors"));
  const data = { kind: h.kind, first: firstName(h.name), school: h.school, grade: h.kind === "teacher" ? 0 : Number(h.grade), ach: String(h.ach).trim().slice(0, 140),
    term: termKey(), by: u.uid, auto: !!h.auto, site: !!h.site, at: serverTimestamp(), ...(h.sid ? { sid: h.sid } : {}), ...(h.tuid ? { tuid: h.tuid } : {}), ...(h.src ? { src: h.src } : {}) };
  const b = writeBatch(db);
  b.set(ref, data); b.set(doc(db, "honorNames", ref.id), { name2: twoNames(h.name) });
  await b.commit(); return ref.id;
}

// إضافة تلقائية لأصحاب المراكز الثلاثة الأولى عند انتهاء المسابقة المباشرة (الوضع الفردي)
export async function autoHonor({ code, game, title, grade, top }) {
  const R = ["الأول", "الثاني", "الثالث"];
  for (const p of top) {
    try {
      const s = await getDoc(doc(db, "students", p.id)); if (!s.exists()) continue; const st = s.data();
      await addHonor({ kind: "student", name: st.name, school: st.school, grade: st.grade || grade, sid: p.id, ach: `المركز ${R[p.rank]} في ${title}`, auto: true, src: "live" }, `lv_${code}_${game}_${p.id}`);
    } catch (e) { /* موجود مسبقًا أو لا صلاحية: يُتجاوز */ }
  }
}

/* ---------- العرض ---------- */
let cssDone = false;
export function honorCss() {
  if (cssDone) return; cssDone = true;
  const st = document.createElement("style");
  st.textContent = `
.hn-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px}
.hn-c{position:relative;display:flex;gap:12px;align-items:flex-start;background:var(--card);border:1px solid var(--line);border-inline-start:5px solid var(--gold);border-radius:16px;padding:14px;box-shadow:0 6px 18px rgba(11,42,91,.06)}
.hn-c .md{flex:none;width:48px;height:48px;border-radius:50%;display:grid;place-items:center;font-size:24px;background:radial-gradient(circle at 35% 30%,#fff3c4,var(--gold));box-shadow:inset 0 0 0 2px rgba(0,0,0,.08)}
.hn-c .bd{min-width:0;flex:1}
.hn-c h3{margin:0;font-size:17px;line-height:1.5;overflow-wrap:anywhere}
.hn-c .ac{margin:4px 0 0;line-height:1.7}
.hn-c .mt{margin-top:6px;font-size:13px;color:var(--mut);display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.hn-c .tg{display:inline-block;border-radius:20px;padding:0 8px;font-weight:700;font-size:12px;background:var(--soft);color:var(--ink)}
.hn-h{display:flex;align-items:center;gap:8px;margin:22px 0 10px;font-size:19px}
.hn-h::after{content:"";flex:1;height:2px;background:linear-gradient(90deg,var(--gold),transparent);opacity:.6}
.hn-pop{position:fixed;inset:0;z-index:70;background:rgba(7,9,26,.6);display:grid;place-items:center;padding:16px}
.hn-pop .card{max-width:440px;width:100%;margin:0;text-align:center;border-top:6px solid var(--gold);animation:hnIn .35s ease}
.hn-pop .big{font-size:52px;line-height:1}
.hn-pop ul{list-style:none;padding:0;margin:12px 0;text-align:right;display:flex;flex-direction:column;gap:8px}
.hn-pop li{background:var(--soft);border-radius:12px;padding:8px 12px;line-height:1.7}
.hn-pop .ac{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:6px}
.hn-pop .btn{min-height:44px}
@keyframes hnIn{from{opacity:0;transform:translateY(14px) scale(.97)}}
@media (prefers-reduced-motion:reduce){.hn-pop .card{animation:none}}`;
  document.head.appendChild(st);
}
const day = t => { const d = toDate(t); return d ? d.toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "long" }) : ""; };
export function honorCard(h, { showSchool, showGrade } = {}) {
  const meta = [showSchool ? esc(h.school) : "", showGrade && h.kind === "student" ? esc(gradeName(h.grade)) : "", h.kind === "teacher" ? "معلم" : "", day(h.at)].filter(Boolean).join(" · ");
  return `<article class="hn-c"><span class="md" aria-hidden="true">${h.kind === "teacher" ? "🎖️" : "🏅"}</span><div class="bd">
    <h3>${esc(shownName(h))}</h3><p class="ac">${esc(h.ach)}</p>
    <div class="mt"><span>${meta}</span>${h.auto ? '<span class="tg">🏆 من مسابقة مباشرة</span>' : ""}${h.site ? '<span class="tg">⭐ لوحة الموقع</span>' : ""}</div></div></article>`;
}

/* ---------- بطاقة التهنئة (مرة واحدة لكل تكريم جديد) ---------- */
// تظهر لطلاب الصف نفسه في المدرسة نفسها، وتكريم المعلمين يظهر لكل طلاب مدرستهم
export async function honorPop(stu) {
  if (!stu || !stu.school || !stu.grade) return;
  const K = "masHonorSeen_" + stu.id; let seen = 0;
  try { seen = Number(localStorage.getItem(K)) || 0; } catch (e) {}
  const now = Date.now(); if (!seen) seen = now - 7 * 864e5;
  let list = [];
  try { list = (await loadHonors({ school: stu.school, term: termKey() })).filter(h => (h.kind === "teacher" || h.grade === stu.grade) && (toDate(h.at) || 0) > seen); } catch (e) { return; }
  if (!list.length) return;
  await withNames(list); honorCss();
  const mine = list.find(h => h.sid === stu.id);
  const close = () => { try { localStorage.setItem(K, String(now)); } catch (e) {} d.remove(); document.removeEventListener("keydown", esc_); };
  const esc_ = e => { if (e.key === "Escape") close(); };
  const d = document.createElement("div"); d.className = "hn-pop"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-labelledby", "hnT");
  d.innerHTML = `<div class="card"><div class="big" aria-hidden="true">${mine ? "🏆" : "🏅"}</div>
    <h2 id="hnT">${mine ? `مبروك يا ${esc(firstName(stu.name))}! اسمك على لوحة الشرف` : "تهنئة من لوحة الشرف"}</h2>
    <ul>${list.slice(0, 4).map(h => `<li><b>${esc(shownName(h))}</b>${h.kind === "teacher" ? " (معلم)" : ""}<br>${esc(h.ach)}</li>`).join("")}</ul>
    ${list.length > 4 ? `<p style="margin:0;color:var(--mut)">و${list.length - 4} آخرون</p>` : ""}
    <div class="ac"><a class="btn gold" href="/honor.html?s=${encodeURIComponent(stu.school)}&g=${stu.grade}">عرض لوحة الشرف</a><button type="button" class="btn ghost">إغلاق</button></div></div>`;
  d.querySelector("button").onclick = close; d.querySelector("a").onclick = () => { try { localStorage.setItem(K, String(now)); } catch (e) {} };
  d.onclick = e => { if (e.target === d) close(); };
  document.addEventListener("keydown", esc_);
  document.body.appendChild(d); d.querySelector(".btn.gold").focus();
}
