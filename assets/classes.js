// شُعب المعلمين – MR.MAS
// teacherClasses/{معرّف المعلم}__{بصمة «المادة__مفتاح الشعبة»}: شعبة واحدة لمعلم واحد في مادة واحدة. status: active معتمدة، pending طلب من المعلم.
// يضيفها ويوافق عليها مدير الموقع، أو مدير المدرسة في مدرسته. ويطلبها المعلم فقط.
// مفتاح الشعبة: الصف__الشعبة__الفئة__المدرسة، والفئة: a الكل، m طلاب، f طالبات. يُستخدم في quizzes.classes وفي قواعد الحماية بالصيغة نفسها.
// البصمة (SHA-256) لأن قواعد الحماية لا تقرأ سجلًا معرّفه بحروف عربية
import { db, esc, doc, getDocs, setDoc, updateDoc, deleteDoc, collection, query, where, serverTimestamp, gradeName, errAr, subsOf, subNames, subFields } from "./fb.js";
import { setMsg } from "./ui.js";
export const SEX = { a: "الكل", m: "طلاب", f: "طالبات" };
export const classKey = c => [c.grade, c.section, c.sex, c.school].join("__");
export const className = c => `${gradeName(c.grade)} – شعبة ${c.section}${c.sex === "a" ? "" : " (" + SEX[c.sex] + ")"}`;
const cid = async (uid, c) => uid + "__" + [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(c.subject + "__" + classKey(c))))].map(b => b.toString(16).padStart(2, "0")).join("");
const cmp = (a, b) => a.school.localeCompare(b.school, "ar") || String(a.subject).localeCompare(String(b.subject), "ar") || a.grade - b.grade || a.section - b.section || a.sex.localeCompare(b.sex);
// ctx: { user, isAdmin, schools: مدارس مدير المدرسة أو [] }
export async function loadClasses(ctx, mineOnly) {
  const col = collection(db, "teacherClasses");
  const q = mineOnly ? query(col, where("uid", "==", ctx.user.uid)) : ctx.isAdmin ? col : query(col, where("school", "in", ctx.schools.slice(0, 30)));
  return (await getDocs(q)).docs.map(d => ({ id: d.id, ...d.data() })).sort(cmp);
}
export const pendingClasses = async ctx => (await loadClasses(ctx)).filter(c => c.status === "pending").length;

/* ربط المعلم خطوة بخطوة: مدرسة، ثم صفوفها، ثم شعب كل صف. وكل إضافة تُحفظ وحدها */
const rec = (t, c, status, by) => ({ uid: t.id, name: t.name || "", subject: c.subject, school: c.school, grade: c.grade, section: c.section, sex: c.sex, status, by, at: serverTimestamp() });
const secName = c => `شعبة ${c.section}${c.sex === "a" ? "" : " – " + SEX[c.sex]}`;
const seg = (id, label, items, on) => `<span class="lbl" id="${id}L">${label}</span><div class="secp" id="${id}" role="group" aria-labelledby="${id}L">${items.map(([k, t]) => `<button type="button" data-v="${esc(k)}" class="${on.includes(k) ? "on" : ""}" aria-pressed="${on.includes(k)}">${esc(t)}</button>`).join("")}</div>`;
/* o: { L, schools, subs: مواد المعلم, more: مواد جديدة يمكن إضافتها, grades(المادة) ← [[الصف، جديد؟]]، n, req (المعلم يطلب), add(list), rm(c) } */
function linkTree(box, o) {
  let op = null; // النموذج المفتوح: { k: "menu" | "school" | "grade" | "sec" | "any" | "sub", school, sub, grade }
  const secs = () => seg("c_sec", "الشعب", Array.from({ length: o.n }, (_, i) => [String(i + 1), String(i + 1)]), []) + seg("c_sex", "طلاب هذه الشعب", Object.entries(SEX), ["a"])
    + '<p class="hint">اختر «طلاب» أو «طالبات» إن كانت الشعبة نفسها مقسومة بينهما في المدرسة الواحدة.</p>';
  const grOpts = s => o.grades(s).map(([g, x]) => `<option value="${g}">${gradeName(g)}${x ? " (جديد)" : ""}</option>`).join("");
  const gradeSel = (S = o.subs().length ? o.subs() : o.more()) => `${S.length > 1 || o.more().includes(S[0]) ? `<label for="c_sb">المادة</label><select id="c_sb">${S.map(s => `<option>${esc(s)}</option>`).join("")}</select>` : ""}<label for="c_gr">الصف</label><select id="c_gr">${S.length ? grOpts(S[0]) : ""}</select>${S.some(s => o.grades(s).some(x => x[1])) ? '<p class="hint">الصف «الجديد» يُضاف إلى حساب المعلم، فيرى طلابه.</p>' : ""}`;
  const form = body => `<div class="lkf">${body}<div class="acts"><button type="button" class="btn gold sm" data-save>${o.req ? "إرسال الطلب" : "إضافة"}</button><button type="button" class="btn ghost sm" data-no>إلغاء</button></div><p class="msg" id="c_m" aria-live="polite"></p></div>`;
  const plus = (t, d) => `<button type="button" class="btn ghost sm" ${d}>+ ${t}</button>`;
  const draw = (msg, ok) => {
    const by = new Map(); o.L.slice().sort(cmp).forEach(c => { if (!by.has(c.school)) by.set(c.school, new Map()); const m = by.get(c.school); const k = c.subject + "|" + c.grade; if (!m.has(k)) m.set(k, []); m.get(k).push(c); });
    const S = [...by.keys()], free = o.schools.filter(x => !by.has(x)), at = (k, i, s, g) => op && op.k === k && op.school === S[i] && (g === undefined || (op.grade === g && op.sub === s));
    box.innerHTML = S.map((s, i) => `<section class="lk" aria-label="${esc(s)}"><div class="lkh"><b>${esc(s)}</b>${o.schools.includes(s) ? plus("إضافة صف", `data-op="grade" data-i="${i}" aria-expanded="${!!at("grade", i)}"`) : ""}</div>
      ${at("grade", i) ? form(gradeSel() + secs()) : ""}
      ${[...by.get(s).values()].map(C => { const g = C[0].grade, sb = C[0].subject; return `<div class="lkg"><div class="lkh"><span>${esc(sb)} – ${gradeName(g)}</span>${o.schools.includes(s) && o.subs().includes(sb) && o.grades(sb).some(x => x[0] === g) ? plus("إضافة شعبة", `data-op="sec" data-i="${i}" data-s="${esc(sb)}" data-g="${g}" aria-expanded="${!!at("sec", i, sb, g)}"`) : ""}</div>
        <ul class="lkc">${C.map(c => `<li class="${c.status === "pending" ? "wait" : ""}">${secName(c)}${c.status === "pending" ? " <small>بانتظار الموافقة</small>" : ""}${o.rm && (!o.req || c.status === "pending") ? `<button type="button" data-rm="${esc(c.id)}" aria-label="${o.req ? "إلغاء طلب" : "حذف"} ${esc(className(c))} من ${esc(s)}">✕</button>` : ""}</li>`).join("")}</ul>
        ${at("sec", i, sb, g) ? form(secs()) : ""}</div>`; }).join("")}</section>`).join("")
      + (S.length ? "" : `<p class="hint">${o.req ? "لم تُعتمد لك شعب بعد." : o.self ? "لم تُضف شُعبك بعد." : "لم يُربط المعلم بأي مدرسة بعد."}</p>`)
      + (!o.schools.length ? '<p class="hint">أضف المدارس أولًا من الإعدادات.</p>'
        : op && op.k === "menu" ? `<div class="lkf"><b>ماذا تريد أن تضيف؟</b><div class="acts">${free.length ? '<button type="button" class="btn sm" data-op="school">مدرسة جديدة</button>' : ""}${o.more().length ? '<button type="button" class="btn sm" data-op="sub">مادة جديدة</button>' : ""}<button type="button" class="btn sm" data-op="any">صف أو شعبة</button><button type="button" class="btn ghost sm" data-no>إلغاء</button></div>${free.length ? "" : '<p class="hint">أُضيفت كل المدارس المتاحة.</p>'}</div>`
        : op && op.k === "school" ? form(seg("c_sch", "المدرسة", free.map(x => [x, x]), free.length === 1 ? free : []) + (free.length > 1 ? '<p class="hint">يمكنك اختيار أكثر من مدرسة إن كان له فيها الصف والشعب نفسها.</p>' : "") + gradeSel() + secs())
        : op && (op.k === "any" || op.k === "sub") ? form(`<label for="c_in">في مدرسة</label><select id="c_in">${S.filter(x => o.schools.includes(x)).map(x => `<option>${esc(x)}</option>`).join("")}</select>` + (op.k === "sub" ? gradeSel(o.more()) : gradeSel()) + secs())
        : `<button type="button" class="btn ${S.length ? "ghost" : "gold"} full" data-op="${S.length ? "menu" : "school"}">+ ${S.length ? "إضافة أخرى" + (o.req || o.self ? "" : " للمعلم") : "إضافة مدرسة"}</button>`)
      + (op && op.k !== "menu" ? "" : '<p class="msg" id="c_m" aria-live="polite"></p>');
    if (msg) setMsg(box.querySelector("#c_m"), msg, ok);
  };
  const read = () => {
    const on = id => [...box.querySelectorAll(`#${id} .on`)].map(b => b.dataset.v), sel = box.querySelector("#c_gr"), inn = box.querySelector("#c_in"), sb = box.querySelector("#c_sb"), subject = op.sub || (sb ? sb.value : (o.subs()[0] || o.more()[0]));
    const schools = op.k === "school" ? on("c_sch") : [inn ? inn.value : op.school], grade = op.grade || Number(sel.value), sex = on("c_sex")[0], ns = on("c_sec").map(Number);
    if (!schools.length) throw new Error("اختر مدرسة واحدة على الأقل.");
    if (!subject) throw new Error("حدد مادة المعلم أولًا من «تعديل».");
    if (!grade) throw new Error("اختر الصف.");
    if (!ns.length) throw new Error("اختر شعبة واحدة على الأقل.");
    const N = schools.flatMap(school => ns.map(section => ({ subject, school, grade, section, sex })));
    const dup = N.filter(c => o.L.some(h => h.subject === c.subject && h.school === c.school && h.grade === c.grade && h.section === c.section && (h.sex === c.sex || h.sex === "a" || c.sex === "a")));
    if (dup.length) throw new Error(`موجودة من قبل: ${dup.map(c => `شعبة ${c.section}${schools.length > 1 ? " في " + c.school : ""}`).join("، ")}. احذفها أولًا إن أردت تغيير فئتها.`);
    return N;
  };
  box.onclick = async e => {
    const b = e.target.closest("button"); if (!b || !box.contains(b)) return; const d = b.dataset;
    if (d.v !== undefined) { // أزرار الاختيار: الفئة واحدة، والمدارس والشعب متعددة
      const one = b.parentNode.id === "c_sex"; if (one) b.parentNode.querySelectorAll("button").forEach(x => { x.classList.remove("on"); x.setAttribute("aria-pressed", false); });
      b.setAttribute("aria-pressed", one ? (b.classList.add("on"), true) : b.classList.toggle("on")); return;
    }
    if (d.op) { const s = d.i === undefined ? undefined : [...new Set(o.L.slice().sort(cmp).map(c => c.school))][+d.i], g = d.g ? Number(d.g) : undefined, same = op && op.k === d.op && op.school === s && op.grade === g && op.sub === d.s;
      op = same ? null : { k: d.op, school: s, sub: d.s, grade: g }; draw(); const f = box.querySelector(".lkf"); if (f) { f.scrollIntoView({ block: "nearest" }); const x = f.querySelector("button,select"); if (x) x.focus({ preventScroll: true }); } return; }
    if ("no" in d) { op = null; draw(); return; }
    b.disabled = true;
    try {
      if ("save" in d) { const N = read(); await o.add(N); op = null; draw(o.req ? "أُرسل طلبك ✓" : "أُضيفت ✓", true); }
      else if (d.rm) { const c = o.L.find(x => x.id === d.rm); if (await o.rm(c) === false) { b.disabled = false; return; } o.L.splice(o.L.indexOf(c), 1); op = null; draw(o.req ? "أُلغي الطلب." : "حُذفت الشعبة.", true); }
    } catch (er) { setMsg(box.querySelector("#c_m"), er.code ? errAr(er) : er.message); b.disabled = false; }
  };
  box.onchange = e => { if (e.target.id === "c_sb") box.querySelector("#c_gr").innerHTML = grOpts(e.target.value); };
  draw();
  return draw;
}

/* لوحة المدير: ربط معلم واحد. box: مكان العرض، t: المعلم، o: { ctx, site, changed, offered(المادة، الصف) } */
export async function classEditor(box, t, o) {
  box.innerHTML = '<p class="hint">جارٍ التحميل…</p>';
  let all; try { all = (await loadClasses(o.ctx)).filter(c => c.uid === t.id); } catch (e) { box.innerHTML = `<p class="msg err">${esc(errAr(e))}</p>`; return; }
  const W = all.filter(c => c.status === "pending"), L = all.filter(c => c.status === "active"), self = t.id === o.ctx.user.uid;
  // مدير الموقع يربط المعلم بمدرسة أو صف جديد، فيُضاف إلى حسابه أيضًا. ومدير المدرسة يعمل ضمن صفوف المعلم ومدارسه
  const schools = (o.site.schools || []).filter(x => o.ctx.isAdmin || (o.ctx.schools.includes(x) && (!(t.schools || []).length || t.schools.includes(x))));
  // المادة الجديدة يضيفها مدير الموقع وحده، وتُضاف إلى حساب المعلم مع صفها
  const subs = () => (self ? [...new Set([t.subject, ...L.map(c => c.subject)])].filter(Boolean) : subNames(t));
  const more = () => (o.ctx.isAdmin ? (o.site.subjects || []).filter(s => !subs().includes(s)) : []);
  const grades = s => { const mine = self ? t.grades : subsOf(t)[s] || []; return (o.ctx.isAdmin && !self ? [...new Set([...mine, ...Array.from({ length: 12 }, (_, i) => i + 1).filter(g => o.offered(s, g))])].sort((a, b) => a - b) : mine).map(g => [g, !mine.includes(g)]).sort((a, b) => a[1] - b[1]); }; // صفوفه الحالية أولًا
  box.innerHTML = '<div id="lkW"></div><div id="lkT"></div>';
  const wb = box.querySelector("#lkW"), changed = () => { if (o.changed) o.changed(); };
  const redraw = linkTree(box.querySelector("#lkT"), { L, schools, subs, more, grades, self, n: Math.max(1, Number(o.site.sections) || 10),
    add: async N => {
      if (!self && o.ctx.isAdmin) {
        const up = {}; if ((t.schools || []).length) { const s = [...new Set([...t.schools, ...N.map(c => c.school)])]; if (s.length > t.schools.length) up.schools = s; }
        const { subject: s, grade: g } = N[0], m = { ...subsOf(t) };
        if (!(m[s] || []).includes(g)) { m[s] = [...(m[s] || []), g]; const f = subFields(m, t.subject || s); Object.assign(up, { grades: f.grades }, f.subs ? { subs: f.subs } : {}); if (!t.subject) up.subject = s; }
        if (Object.keys(up).length) { await updateDoc(doc(db, "users", t.id), up); Object.assign(t, up); changed(); }
      }
      for (const c of N) { const id = await cid(t.id, c); await setDoc(doc(db, "teacherClasses", id), rec(t, c, "active", o.ctx.user.uid)); L.push({ ...c, id, uid: t.id, status: "active" }); const i = W.findIndex(x => x.id === id); if (i > -1) W.splice(i, 1); }
      waits(); changed();
    },
    rm: async c => {
      if (!confirm(`حذف «${className(c)}» في ${c.school}؟\nلن يستطيع طلابها فتح الاختبارات المحتسبة التي أنشأها المعلم لهم. تبقى نتائجهم السابقة.`)) return false;
      await deleteDoc(doc(db, "teacherClasses", c.id)); changed();
    } });
  const waits = m => {
    wb.innerHTML = W.length ? `<h3>طلبات المعلم (${W.length})</h3><ul class="clsl">${W.map(c => `<li><span><b>${esc(className(c))}</b><small>${esc(c.subject)} · ${esc(c.school)}</small></span><span class="acts"><button type="button" class="btn sm ok" data-ok="${esc(c.id)}">موافقة</button><button type="button" class="btn sm ghost" data-rj="${esc(c.id)}">رفض</button></span></li>`).join("")}</ul><p class="msg" aria-live="polite"></p>` : "";
    if (m && W.length) setMsg(wb.querySelector(".msg"), m);
  };
  wb.onclick = async e => {
    const b = e.target.closest("[data-ok],[data-rj]"); if (!b) return; b.disabled = true;
    const i = W.findIndex(x => x.id === (b.dataset.ok || b.dataset.rj)), c = W[i];
    try {
      if (b.dataset.ok) { await updateDoc(doc(db, "teacherClasses", c.id), { status: "active", by: o.ctx.user.uid, at: serverTimestamp() }); c.status = "active"; L.push(c); W.splice(i, 1); waits(); redraw("وافقت على الشعبة ✓", true); }
      else { await deleteDoc(doc(db, "teacherClasses", c.id)); W.splice(i, 1); waits(); redraw("رُفض الطلب.", true); }
      changed();
    } catch (er) { waits(er.code ? errAr(er) : er.message); }
  };
  waits();
}

/* لوحة المعلم: شعبي وطلب شعب جديدة. o: { ctx, me, site } */
export async function myClasses(v, o) {
  v.innerHTML = '<p class="loading">جارٍ التحميل…</p>';
  const t = { id: o.ctx.user.uid, ...o.me };
  let L; try { L = await loadClasses(o.ctx, true); } catch (e) { v.innerHTML = `<p class="msg err">${esc(errAr(e))}</p>`; return; }
  const schools = (o.site.schools || []).filter(x => !(t.schools || []).length || t.schools.includes(x));
  v.innerHTML = '<div class="card"><h2>شُعبي</h2><p class="hint" style="margin-top:0">الاختبار المحتسب لا يفتحه إلا طلاب الشعب المعتمدة هنا. كل إضافة تُرسل طلبًا يوافق عليه مدير الموقع أو مدير المدرسة.</p><div id="lkT"></div></div>';
  linkTree(v.querySelector("#lkT"), { L, schools, subs: () => subNames(t), more: () => [], grades: s => (subsOf(t)[s] || []).map(g => [g, false]), n: Math.max(1, Number(o.site.sections) || 10), req: true,
    add: async N => { for (const c of N) { const id = await cid(t.id, c); await setDoc(doc(db, "teacherClasses", id), rec(t, c, "pending", t.id)); L.push({ ...c, id, status: "pending" }); } },
    rm: c => deleteDoc(doc(db, "teacherClasses", c.id)) });
}

/* اختيار الشعب الموجّه لها الاختبار المحتسب. L: الشعب المعتمدة، on: المفاتيح المختارة */
export function targetHTML(L, on, isAdmin) {
  const m = new Map(); L.forEach(c => { const k = classKey(c); if (!m.has(k)) m.set(k, { ...c, who: [] }); m.get(k).who.push(c.name); });
  const S = new Set(on || []), by = {}; [...m].forEach(([k, c]) => (by[c.school] = by[c.school] || []).push([k, c]));
  if (!m.size) return `<p class="msg err">لا توجد شعب معتمدة لهذه المادة وهذا الصف. ${isAdmin ? "أضفها من «المعلمون» ← «الشعب»." : "اطلبها من «شُعبي»، ثم أكمل الاختبار بعد الموافقة."}</p>`;
  return Object.entries(by).map(([s, X]) => `<fieldset class="tgf"><legend>${esc(s)}</legend><div class="gchk">${X.map(([k, c]) => `<label title="${esc(c.who.filter(Boolean).join("، "))}"><input type="checkbox" data-ck="${esc(k)}" data-sn="${c.section}" ${S.has(k) ? "checked" : ""}>شعبة ${c.section}${c.sex === "a" ? "" : " – " + SEX[c.sex]}</label>`).join("")}</div></fieldset>`).join("");
}
