// شُعب المعلمين – MR.MAS
// teacherClasses/{معرّف المعلم}__{بصمة مفتاح الشعبة}: شعبة واحدة لمعلم واحد. status: active معتمدة، pending طلب من المعلم.
// يضيفها ويوافق عليها مدير الموقع، أو مدير المدرسة في مدرسته. ويطلبها المعلم فقط.
// مفتاح الشعبة: الصف__الشعبة__الفئة__المدرسة، والفئة: a الكل، m طلاب، f طالبات. يُستخدم في quizzes.classes وفي قواعد الحماية بالصيغة نفسها.
// البصمة (SHA-256) لأن قواعد الحماية لا تقرأ سجلًا معرّفه بحروف عربية
import { db, esc, doc, getDocs, setDoc, updateDoc, deleteDoc, collection, query, where, serverTimestamp, gradeName, errAr } from "./fb.js";
import { setMsg } from "./ui.js";
export const SEX = { a: "الكل", m: "طلاب", f: "طالبات" };
export const classKey = c => [c.grade, c.section, c.sex, c.school].join("__");
export const className = c => `${gradeName(c.grade)} – شعبة ${c.section}${c.sex === "a" ? "" : " (" + SEX[c.sex] + ")"}`;
const cid = async (uid, c) => uid + "__" + [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(classKey(c))))].map(b => b.toString(16).padStart(2, "0")).join("");
const cmp = (a, b) => a.school.localeCompare(b.school, "ar") || a.grade - b.grade || a.section - b.section || a.sex.localeCompare(b.sex);
// ctx: { user, isAdmin, schools: مدارس مدير المدرسة أو [] }
export async function loadClasses(ctx, mineOnly) {
  const col = collection(db, "teacherClasses");
  const q = mineOnly ? query(col, where("uid", "==", ctx.user.uid)) : ctx.isAdmin ? col : query(col, where("school", "in", ctx.schools.slice(0, 30)));
  return (await getDocs(q)).docs.map(d => ({ id: d.id, ...d.data() })).sort(cmp);
}
export const pendingClasses = async ctx => (await loadClasses(ctx)).filter(c => c.status === "pending").length;

/* نموذج اختيار الشعب: المدرسة، الصف، أرقام الشعب، الفئة */
const pickHTML = (p, schools, grades, n) => `<label>المدارس</label><div class="secp" id="${p}sch" role="group" aria-label="المدارس">${schools.map(x => `<button type="button" data-s="${esc(x)}" class="${schools.length === 1 ? "on" : ""}" aria-pressed="${schools.length === 1}">${esc(x)}</button>`).join("")}</div>
  ${schools.length > 1 ? '<p class="hint">يمكنك اختيار أكثر من مدرسة. تُضاف الشعب نفسها إلى كل مدرسة تختارها.</p>' : ""}
  <label for="${p}gr">الصف</label><select id="${p}gr">${grades.map(g => `<option value="${g}">${gradeName(g)}</option>`).join("")}</select>
  <label>الشعب</label><div class="secp" id="${p}sec" role="group" aria-label="أرقام الشعب">${Array.from({ length: n }, (_, i) => `<button type="button" data-n="${i + 1}" aria-pressed="false">${i + 1}</button>`).join("")}</div>
  <label>طلاب هذه الشعب</label><div class="secp" id="${p}sex" role="group" aria-label="فئة الطلاب">${Object.entries(SEX).map(([k, t]) => `<button type="button" data-x="${k}" class="${k === "a" ? "on" : ""}" aria-pressed="${k === "a"}">${t}</button>`).join("")}</div>
  <p class="hint">اختر «طلاب» أو «طالبات» إن كانت الشعبة نفسها مقسومة بينهما في المدرسة الواحدة.</p>`;
function bindPick(root, p) {
  root.querySelectorAll(`#${p}sec button, #${p}sch button`).forEach(b => b.onclick = () => b.setAttribute("aria-pressed", b.classList.toggle("on")));
  const xs = root.querySelectorAll(`#${p}sex button`);
  xs.forEach(b => b.onclick = () => xs.forEach(x => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b); }));
}
function readPick(root, p, have) {
  const schools = [...root.querySelectorAll(`#${p}sch .on`)].map(b => b.dataset.s), grade = Number(root.querySelector(`#${p}gr`).value), sex = root.querySelector(`#${p}sex .on`).dataset.x;
  const ns = [...root.querySelectorAll(`#${p}sec .on`)].map(b => Number(b.dataset.n));
  if (!schools.length) throw new Error("اختر مدرسة واحدة على الأقل.");
  if (!grade) throw new Error("اختر الصف.");
  if (!ns.length) throw new Error("اختر شعبة واحدة على الأقل.");
  const same = c => have.some(h => h.school === c.school && h.grade === c.grade && h.section === c.section && (h.sex === c.sex || h.sex === "a" || c.sex === "a"));
  const L = schools.flatMap(school => ns.map(section => ({ school, grade, section, sex }))), dup = L.filter(same);
  if (dup.length) throw new Error(`موجودة من قبل: ${dup.map(c => `شعبة ${c.section}${schools.length > 1 ? " في " + c.school : ""}`).join("، ")}. احذفها أولًا إن أردت تغيير فئتها.`);
  return L;
}
const rec = (t, c, status, by) => ({ uid: t.id, name: t.name || "", subject: t.subject || "", school: c.school, grade: c.grade, section: c.section, sex: c.sex, status, by, at: serverTimestamp() });
const chip = (c, act) => `<li><span><b>${esc(className(c))}</b><small>${esc(c.school)}</small></span>${act}</li>`;

/* لوحة المدير: شعب معلم واحد. box: مكان العرض، t: المعلم، o: { ctx, site, changed } */
export async function classEditor(box, t, o) {
  box.innerHTML = '<p class="hint">جارٍ التحميل…</p>';
  let L; try { L = (await loadClasses(o.ctx)).filter(c => c.uid === t.id); } catch (e) { box.innerHTML = `<p class="msg err">${esc(errAr(e))}</p>`; return; }
  const all = o.site.schools || [], schools = all.filter(x => (o.ctx.isAdmin || o.ctx.schools.includes(x)) && (!(t.schools || []).length || t.schools.includes(x)));
  const draw = (msg, ok) => {
    const A = L.filter(c => c.status === "active"), W = L.filter(c => c.status === "pending");
    box.innerHTML = `${W.length ? `<h3>طلبات المعلم (${W.length})</h3><ul class="clsl">${W.map(c => chip(c, `<span class="acts"><button type="button" class="btn sm ok" data-ok="${esc(c.id)}">موافقة</button><button type="button" class="btn sm ghost" data-rm="${esc(c.id)}">رفض</button></span>`)).join("")}</ul>` : ""}
     <h3>الشعب المضافة (${A.length})</h3>${A.length ? `<ul class="clsl">${A.map(c => chip(c, `<button type="button" class="btn sm ghost" data-rm="${esc(c.id)}" aria-label="حذف ${esc(className(c))}">حذف</button>`)).join("")}</ul>` : '<p class="hint">لم تُضف شعب لهذا المعلم بعد.</p>'}
     <h3>إضافة شعب</h3>${schools.length && (t.grades || []).length ? pickHTML("c_", schools, t.grades, Math.max(1, Number(o.site.sections) || 10)) + '<button type="button" class="btn gold sm" id="c_add">إضافة الشعب</button>' : '<p class="hint">حدد صفوف المعلم ومدارسه أولًا.</p>'}
     <p class="msg" id="c_m" aria-live="polite"></p>`;
    if (msg) setMsg(box.querySelector("#c_m"), msg, ok);
    if (!box.querySelector("#c_add")) return;
    bindPick(box, "c_");
  };
  box.onclick = async e => {
    const b = e.target.closest("[data-ok],[data-rm],#c_add"); if (!b) return; b.disabled = true;
    try {
      if (b.id === "c_add") {
        const N = readPick(box, "c_", L);
        for (const c of N) { const id = await cid(t.id, c); await setDoc(doc(db, "teacherClasses", id), rec(t, c, "active", o.ctx.user.uid)); L.push({ ...c, id, uid: t.id, status: "active" }); }
        L.sort(cmp); draw("أُضيفت الشعب ✓", true);
      } else if (b.dataset.ok) {
        const c = L.find(x => x.id === b.dataset.ok); await updateDoc(doc(db, "teacherClasses", c.id), { status: "active", by: o.ctx.user.uid, at: serverTimestamp() }); c.status = "active"; draw("وافقت على الشعبة ✓", true);
      } else {
        const c = L.find(x => x.id === b.dataset.rm);
        if (c.status === "active" && !confirm(`حذف «${className(c)}» من شعب المعلم؟\nلن يستطيع طلابها فتح الاختبارات المحتسبة التي أنشأها المعلم لهم. تبقى نتائجهم السابقة.`)) { b.disabled = false; return; }
        await deleteDoc(doc(db, "teacherClasses", c.id)); L = L.filter(x => x !== c); draw(c.status === "active" ? "حُذفت الشعبة." : "رُفض الطلب.", true);
      }
      if (o.changed) o.changed();
    } catch (er) { setMsg(box.querySelector("#c_m"), er.code ? errAr(er) : er.message); b.disabled = false; }
  };
  draw();
}

/* لوحة المعلم: شعبي وطلب شعب جديدة. o: { ctx, me, site } */
export async function myClasses(v, o) {
  v.innerHTML = '<p class="loading">جارٍ التحميل…</p>';
  const t = { id: o.ctx.user.uid, ...o.me };
  let L; try { L = await loadClasses(o.ctx, true); } catch (e) { v.innerHTML = `<p class="msg err">${esc(errAr(e))}</p>`; return; }
  const schools = (o.site.schools || []).filter(x => !(t.schools || []).length || t.schools.includes(x));
  const draw = (msg, ok) => {
    const A = L.filter(c => c.status === "active"), W = L.filter(c => c.status === "pending");
    v.innerHTML = `<div class="card"><h2>شُعبي</h2><p class="hint" style="margin-top:0">الاختبار المحتسب لا يفتحه إلا طلاب الشعب المعتمدة هنا.</p>
      ${A.length ? `<ul class="clsl">${A.map(c => chip(c, '<span class="pill active">معتمدة</span>')).join("")}</ul>` : '<p class="empty">لم تُعتمد لك شعب بعد. اطلب شعبك من النموذج التالي.</p>'}
      ${W.length ? `<h3>طلبات بانتظار الموافقة (${W.length})</h3><ul class="clsl">${W.map(c => chip(c, `<button type="button" class="btn sm ghost" data-rm="${esc(c.id)}">إلغاء الطلب</button>`)).join("")}</ul>` : ""}</div>
     <div class="card" style="margin-top:14px"><h2>طلب إضافة شعب</h2><p class="hint" style="margin-top:0">يصل طلبك إلى مدير الموقع ومدير المدرسة، ويوافق عليه أحدهما.</p>
      ${pickHTML("c_", schools, t.grades || [], Math.max(1, Number(o.site.sections) || 10))}<button type="button" class="btn gold" id="c_add">إرسال الطلب</button><p class="msg" id="c_m" aria-live="polite"></p></div>`;
    bindPick(v, "c_"); if (msg) setMsg(v.querySelector("#c_m"), msg, ok);
  };
  v.onclick = async e => {
    const b = e.target.closest("[data-rm],#c_add"); if (!b || !v.querySelector("#c_m")) return; b.disabled = true;
    try {
      if (b.id === "c_add") { for (const c of readPick(v, "c_", L)) { const id = await cid(t.id, c); await setDoc(doc(db, "teacherClasses", id), rec(t, c, "pending", t.id)); L.push({ ...c, id, status: "pending" }); } L.sort(cmp); draw("أُرسل طلبك ✓", true); }
      else { await deleteDoc(doc(db, "teacherClasses", b.dataset.rm)); L = L.filter(x => x.id !== b.dataset.rm); draw("أُلغي الطلب.", true); }
    } catch (er) { setMsg(v.querySelector("#c_m"), er.code ? errAr(er) : er.message); b.disabled = false; }
  };
  draw();
}

/* اختيار الشعب الموجّه لها الاختبار المحتسب. L: الشعب المعتمدة، on: المفاتيح المختارة */
export function targetHTML(L, on, isAdmin) {
  const m = new Map(); L.forEach(c => { const k = classKey(c); if (!m.has(k)) m.set(k, { ...c, who: [] }); m.get(k).who.push(c.name); });
  const S = new Set(on || []), by = {}; [...m].forEach(([k, c]) => (by[c.school] = by[c.school] || []).push([k, c]));
  if (!m.size) return `<p class="msg err">لا توجد شعب معتمدة لهذه المادة وهذا الصف. ${isAdmin ? "أضفها من «المعلمون» ← «الشعب»." : "اطلبها من «شُعبي»، ثم أكمل الاختبار بعد الموافقة."}</p>`;
  return Object.entries(by).map(([s, X]) => `<fieldset class="tgf"><legend>${esc(s)}</legend><div class="gchk">${X.map(([k, c]) => `<label title="${esc(c.who.filter(Boolean).join("، "))}"><input type="checkbox" data-ck="${esc(k)}" data-sn="${c.section}" ${S.has(k) ? "checked" : ""}>شعبة ${c.section}${c.sex === "a" ? "" : " – " + SEX[c.sex]}</label>`).join("")}</div></fieldset>`).join("");
}
