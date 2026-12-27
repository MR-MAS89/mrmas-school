// طلبات تجهيز الدروس وموارد المعلم (الرزم والخطط) – MR.MAS
// lessonReqs/{uid_السنة-الشهر_الرقم}: الطلب. رقم المستند يفرض الحد الشهري في قواعد الحماية
// declAccepts/{uid_النسخة}: موافقة المعلم على الإقرار (لا تُعدَّل بعد حفظها)
// teachRes/{id}: الخطط والمراجع. ownerUid فارغ = من إدارة الموقع، وإلا فهي خطة أضافها المعلم لنفسه
// teachPrefs/{uid}: الموارد التي أزالها المعلم من لوحته فقط
import { db, esc, doc, getDoc, setDoc, updateDoc, deleteDoc, addDoc, collection, query, where, getDocs, serverTimestamp, gradeName, GRADES, errAr, toDate, subsOf, subNames } from "./fb.js";
import { bookCmp, bookLinks, bookTitle, bookSubject, termName, packName } from "./books.js";
import { icon } from "./icons.js";
import { setMsg } from "./ui.js";
import { ensureProject, stageOf } from "./projects.js";
import { missingPlans, addPlans } from "./plans.js";

export const REQ_LIMIT = 4;
export const DEFAULT_DECL = `مشاركتي في مراجعة المواد وتدقيقها تطوعية، ولا أطالب بمقابل مادي عنها.
أراجع المعلومات العلمية في كل درس أعتمده، وأتأكد من دقتها بحسب علمي.
ما أقدمه من معلومات أو ملفات هو من إعدادي أو لديّ حق استخدامه، وأسمح للموقع باستعماله ضمن الدرس.
يحق لي مشاركة رابط الدرس والملفات التي يتيح لي الموقع تحميلها، لتحسين أساليبي التعليمية وبناء سمعتي المهنية، مع ذكر المصدر.
المادة الإلكترونية (التصميم والبرمجة والوسائل) ملك لموقع MR.MAS، ولا يحق لي بيعها أو إعادة نشرها باسم آخر.
أعلم أن الموقع قد يقدّم خدمات مدفوعة مستقبلًا، وأن ذلك لا يغيّر الطابع التطوعي لمشاركتي.`;
export const declOf = site => (site.decl && site.decl.text ? site.decl : { v: 1, text: DEFAULT_DECL });
export const limitOf = site => (site.reqLimit === undefined ? REQ_LIMIT : Number(site.reqLimit) || 0);
export const STATUS = { new: ["جديد", "pending"], work: ["قيد التجهيز", "pending"], review: ["بانتظار مراجعة المعلم", "pending"], changes: ["طلب المعلم تعديلًا", "blocked"], done: ["معتمد", "active"], rejected: ["معتذر عنه", "blocked"] };
const T_STATUS = { ...STATUS, review: ["جاهز لمراجعتك", "pending"], changes: ["نعمل على تعديلك", "pending"] };
const LEVELS = ["مستويات متفاوتة", "يحتاجون إلى تقوية", "متوسط", "متقدم"];
const AIDS = ["عرض تفاعلي", "ورقة عمل", "اختبار قصير", "لعبة صفية", "فيديو", "صور ورسوم", "خطة سير الحصة"];
const lines = s => String(s || "").split(/\n+/).map(x => x.trim()).filter(Boolean);
const monthKey = (d = new Date()) => d.getUTCFullYear() + "-" + (d.getUTCMonth() + 1);
const day = s => { const d = s ? new Date(s + "T12:00:00") : null; return d && !isNaN(d) ? d.toLocaleDateString("ar-EG-u-nu-latn", { weekday: "long", day: "numeric", month: "long" }) : ""; };
const stamp = t => { const d = typeof t === "number" ? new Date(t) : toDate(t); return d ? d.toLocaleString("ar-EG-u-nu-latn", { day: "numeric", month: "long", hour: "numeric", minute: "2-digit" }) : ""; };
export const okUrl = u => /^https:\/\/[^\s"'<>]+$/i.test(u) || /^\/[^\/\s"'<>][^\s"'<>]*$/.test(u);
const pill = (s, m) => `<span class="pill ${(m[s] || m.new)[1]}">${(m[s] || m.new)[0]}</span>`;
const norm = x => String(x || "").replace(/[\u064B-\u0652\u0640«»"]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/\s+/g, " ").trim();
const rows = r => r.docs.map(d => ({ id: d.id, ...d.data() }));

const CSS = `.rqh{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}.rqh h2{margin:0}
.rql{display:grid;gap:8px;margin-top:10px}.rqi{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:10px 12px;border:1px solid var(--line);border-radius:var(--r-m)}
.rqi>.ic{flex:none;color:var(--goldt)}.rqi>div:first-of-type{flex:1;min-width:170px}.rqi>div>b{display:block;overflow-wrap:anywhere}.rqi small{color:var(--mut);font-size:13.5px}
.rqs{margin:16px 0 0;font-size:16px}.rqc{margin-top:12px}.rqc h3{margin:0;font-size:18px;overflow-wrap:anywhere}.rqm{color:var(--mut);margin:4px 0 0;font-size:14.5px}
.rqlog{list-style:none;margin:12px 0 0;padding:0;display:grid;gap:8px}.rqlog li{padding:8px 12px;border-radius:var(--r-m);background:var(--tint);white-space:pre-wrap;overflow-wrap:anywhere}.rqlog li.t{background:var(--soft)}.rqlog small{display:block;color:var(--mut);font-size:13px;white-space:normal}
.rqa{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}.dcl{margin:8px 0 14px;padding-inline-start:22px;line-height:1.9}.dcl li{margin-bottom:6px}
.rqck{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px}.rqck label{display:flex;align-items:center;gap:8px;margin:0;min-height:44px;padding:4px 10px;border:1px solid var(--line);border-radius:var(--r-s);font-weight:600;cursor:pointer}.rqck input{width:auto}
.rqwarn{background:var(--soft);border-radius:var(--r-m);padding:8px 12px;margin:8px 0 0}`;
function css() { if (!document.getElementById("rqCss")) { const s = document.createElement("style"); s.id = "rqCss"; s.textContent = CSS; document.head.appendChild(s); } }
const logHTML = (log, admin) => (log || []).length ? `<ul class="rqlog">${log.map(x => `<li class="${x.by === "t" ? "t" : ""}"><small>${x.by === "t" ? (admin ? "المعلم" : "أنت") : (admin ? "أنت" : "إدارة الموقع")} · ${esc(stamp(x.at))}</small>${esc(x.text)}</li>`).join("")}</ul>` : "";
const meta = r => [r.subject, gradeName(r.grade), r.school].filter(Boolean).map(esc).join(" · ");
const details = r => `<p class="rqm">${[r.needBy && "مطلوب قبل " + day(r.needBy), "مستوى الطلاب: " + r.level, (r.aids || []).length && "الوسائل: " + r.aids.join("، ")].filter(Boolean).map(esc).join(" · ")}</p>${r.notes ? `<p style="margin:8px 0 0;white-space:pre-wrap">${esc(r.notes)}</p>` : ""}`;
const say = (r, by, text) => [...(r.log || []), { by, text, at: Date.now() }];

// أزواج (المادة، الصف) التي يدرّسها المعلم، وقائمة الاختيار منها. only: يقصرها على مادة واحدة
const pairsOf = me => subNames(me).flatMap(s => (subsOf(me)[s] || []).map(g => [s, Number(g)]));
const pairOpts = (P, s, g, only) => P.map(([a, b], i) => (only && a !== only ? "" : `<option value="${i}" ${a === s && b == g ? "selected" : ""}>${new Set(P.map(x => x[0])).size > 1 ? esc(a) + " – " : ""}${GRADES[b - 1]}</option>`)).join("");

/* ===== الموارد ===== */
export async function planDocs(ctx, g, sub) {
  const C = collection(db, "teachRes"), me = ctx.me, base = [where("ownerUid", "==", ""), where("visible", "==", true), where("subject", "==", sub), where("grade", "==", g)], sch = me.schools || [];
  const qs = [getDocs(query(C, where("ownerUid", "==", ctx.uid)))];
  if (sch.length) qs.push(getDocs(query(C, ...base, where("school", "==", ""))), getDocs(query(C, ...base, where("school", "in", sch.slice(0, 30)))));
  else qs.push(getDocs(query(C, ...base)));
  const m = {}; (await Promise.all(qs)).forEach(r => rows(r).forEach(x => { if (x.grade == g && x.subject === sub) m[x.id] = x; }));
  return Object.values(m).sort((a, b) => (a.kind > b.kind ? 1 : a.kind < b.kind ? -1 : 0) || (a.term || 9) - (b.term || 9) || String(a.title).localeCompare(String(b.title), "ar"));
}
const planLessons = p => lines(p.items).map(l => { const [a, b] = l.split("|"); return { t: a.trim(), d: (b || "").trim() }; });
function planForm(ctx, p, o) {
  const admin = !!o.admin; p = p || {};
  const grades = admin ? GRADES.map((_, i) => i + 1) : (ctx.me.grades || []), subs = ctx.site.subjects || [], P = pairsOf(ctx.me);
  ctx.openModal(p.id ? "تعديل " + (p.kind === "ref" ? "المرجع" : "الخطة") : admin ? "إضافة خطة أو مرجع" : "إضافة خطة", `
   ${admin ? `<label for="pl_k">النوع</label><select id="pl_k"><option value="plan">خطة فصلية</option><option value="ref" ${p.kind === "ref" ? "selected" : ""}>مرجع أو ملف مساعد</option></select>` : ""}
   <label for="pl_t">العنوان</label><input id="pl_t" maxlength="120" value="${esc(p.title || "")}" placeholder="مثال: خطة الفصل الأول">
   ${admin ? `<label for="pl_s">المادة</label><select id="pl_s">${subs.map(s => `<option ${s === (p.subject || o.sub) ? "selected" : ""}>${esc(s)}</option>`).join("")}</select>` : ""}
   <label for="pl_g">الصف</label><select id="pl_g">${admin ? "" : pairOpts(P, p.id ? p.subject : o.sub, p.grade || o.g)}${(admin ? grades : []).map(g => `<option value="${g}" ${g == (p.grade || o.g) ? "selected" : ""}>${GRADES[g - 1]}</option>`).join("")}</select>
   <label for="pl_r">الفصل الدراسي</label><select id="pl_r"><option value="1">الأول</option><option value="2" ${p.term == 2 ? "selected" : ""}>الثاني</option></select>
   ${admin ? `<label for="pl_c">المؤسسة</label><select id="pl_c"><option value="">كل المدارس</option>${(ctx.site.schools || []).map(s => `<option ${s === p.school ? "selected" : ""}>${esc(s)}</option>`).join("")}</select>` : ""}
   <label for="pl_u">رابط الملف (اختياري)</label><input id="pl_u" dir="ltr" maxlength="500" value="${esc(p.url || "")}" placeholder="https://drive.google.com/…">
   <label for="pl_i">دروس الخطة (اختياري)</label><textarea id="pl_i" rows="6" maxlength="8000" aria-describedby="pl_h">${esc(p.items || "")}</textarea>
   <p class="hint" id="pl_h">كل درس في سطر، ويمكن إضافة موعده وفرعه ووحدته: الدرس | الأسبوع 1 | القواعد | الوحدة الأولى. تظهر هذه الدروس عند طلب درس، وتُضاف إلى «الدروس والخطة» مع أول درس للمادة والصف.</p>
   ${admin ? `<label class="ck"><input type="checkbox" id="pl_v" ${p.id ? (p.visible ? "checked" : "") : "checked"}> ظاهر للمعلمين</label>` : ""}`, async () => {
    const val = i => document.getElementById(i), d = { kind: admin ? val("pl_k").value : "plan", title: val("pl_t").value.trim(), subject: admin ? val("pl_s").value : P[val("pl_g").value][0], grade: admin ? Number(val("pl_g").value) : P[val("pl_g").value][1], term: Number(val("pl_r").value), school: admin ? val("pl_c").value : "", url: val("pl_u").value.trim(), items: val("pl_i").value.trim(), visible: admin ? val("pl_v").checked : true, ownerUid: admin ? (p.ownerUid || "") : ctx.uid, updatedAt: serverTimestamp() };
    if (d.title.length < 3) throw new Error("اكتب عنوانًا من 3 أحرف على الأقل.");
    if (d.url && !/^https:\/\//i.test(d.url)) throw new Error("الرابط يبدأ بـ https://");
    if (!d.url && !d.items) throw new Error("أضف رابط الملف أو اكتب دروس الخطة.");
    if (admin && p.track) d.track = p.track;
    if (p.id) await setDoc(doc(db, "teachRes", p.id), d); else await addDoc(collection(db, "teachRes"), d);
    await o.done(d);
  });
  if (admin && !p.id) document.getElementById("pl_k").onchange = e => { document.getElementById("pl_v").checked = e.target.value === "plan"; };
}

/* ===== لوحة المعلم ===== */
export async function teacherRequests(v, ctx) {
  css(); v.innerHTML = '<p class="loading">جارٍ التحميل…</p>';
  const { me, uid, site } = ctx, D = declOf(site), LIM = limitOf(site);
  if (!me.reqOn) { v.innerHTML = '<div class="card center"><h2>الخدمة غير مفعّلة لحسابك</h2><p class="hint">تواصل مع مدير الموقع لتفعيل طلب تجهيز الدروس.</p></div>'; return; }
  const accepted = rows(await getDocs(query(collection(db, "declAccepts"), where("uid", "==", uid)))).some(x => x.v === D.v);
  if (!accepted) {
    v.innerHTML = `<div class="card"><h2>إقرار المشاركة في تدقيق المواد التعليمية</h2><p>قبل طلب أول درس، اقرأ الإقرار ثم وافق عليه.${D.v > 1 ? " عُدّل نص الإقرار، لذلك نطلب موافقتك من جديد." : ""}</p>
     <p>أقرّ أنا المعلم/ة <b>${esc(me.name || "")}</b> بما يلي:</p><ol class="dcl">${lines(D.text).map(x => `<li>${esc(x)}</li>`).join("")}</ol>
     <label class="ck"><input type="checkbox" id="dcOk"> قرأت الإقرار وأوافق على كل بنوده</label><p class="msg" id="dcM" aria-live="polite"></p><button class="btn gold" type="button" id="dcB">تأكيد الموافقة</button></div>`;
    const m = v.querySelector("#dcM"), b = v.querySelector("#dcB");
    b.onclick = async () => { if (!v.querySelector("#dcOk").checked) return setMsg(m, "ضع علامة الموافقة أولًا."); b.disabled = true;
      try { await setDoc(doc(db, "declAccepts", uid + "_" + D.v), { uid, name: me.name || "", v: D.v, text: D.text, at: serverTimestamp() }); teacherRequests(v, ctx); } catch (e) { setMsg(m, errAr(e)); b.disabled = false; } };
    return;
  }
  const PR = pairsOf(me);
  let reqs = [], hidden = [], [sub, g] = PR.find(x => x[1] === Number(ctx.grade)) || PR[0] || ["", 0], res = [], books = [], lessons = [];
  const loadReqs = async () => { reqs = rows(await getDocs(query(collection(db, "lessonReqs"), where("uid", "==", uid)))).sort((a, b) => (toDate(b.at) || 0) - (toDate(a.at) || 0)); };
  const loadRes = async () => { const [p, b, l] = await Promise.all([planDocs(ctx, g, sub), getDocs(query(collection(db, "books"), where("grade", "==", g))), getDocs(query(collection(db, "lessons"), where("grade", "==", g)))]);
    res = p; books = rows(b).filter(x => !x.hidden && !x.hideT && bookSubject(x) === sub).sort(bookCmp); lessons = rows(l).filter(x => x.subject === sub); };
  const pf = await getDoc(doc(db, "teachPrefs", uid)); if (pf.exists()) hidden = pf.data().hidden || [];
  await Promise.all([loadReqs(), loadRes()]);
  v.innerHTML = '<div id="rqTop"></div><div id="rqRes"></div>';
  const top = v.querySelector("#rqTop"), rb = v.querySelector("#rqRes");
  const mon = monthKey(), used = () => reqs.filter(r => r.month === mon);
  const drawTop = () => {
    const n = used().length, left = Math.max(0, LIM - n);
    top.innerHTML = `<div class="card"><div class="rqh"><h2>طلب تجهيز درس</h2><button class="btn gold" type="button" id="rqN" ${left ? "" : "disabled"}>+ طلب درس جديد</button></div>
     <p class="hint">اطلب الدرس، ونجهّز لك المادة ووسائلها، ثم تراجعها وتعتمدها. ${left ? `المتبقي لك هذا الشهر: <b>${left}</b> من ${LIM}.` : `استخدمت طلباتك لهذا الشهر (${LIM}). يتجدد العدد مع بداية الشهر القادم.`}</p>
     ${reqs.length ? "" : '<p class="empty">لم تطلب أي درس بعد.</p>'}
     ${reqs.map(r => `<article class="rqi rqc" data-r="${r.id}" style="display:block"><div class="rqh"><h3>${esc(r.lesson)}</h3>${pill(r.status, T_STATUS)}</div><p class="rqm">${meta(r)} · أُرسل ${esc(stamp(r.at))}</p>${details(r)}${logHTML(r.log)}
      <div class="rqa">${r.url && ["review", "changes", "done"].includes(r.status) && okUrl(r.url) ? `<a class="btn sm" href="${esc(r.url)}" target="_blank" rel="noopener">فتح الدرس</a>` : ""}
       ${r.status === "review" ? `<button class="btn sm ok" type="button" data-ok="${r.id}">اعتماد الدرس</button><button class="btn sm ghost" type="button" data-ch="${r.id}">طلب تعديل</button>` : ""}
       ${r.status === "new" ? `<button class="btn sm ghost" type="button" data-ed="${r.id}">تعديل الطلب</button><button class="btn sm no" type="button" data-dl="${r.id}">إلغاء الطلب</button>` : ""}
       ${["new", "work", "changes"].includes(r.status) ? `<button class="btn sm ghost" type="button" data-ms="${r.id}">إضافة ملاحظة</button>` : ""}</div></article>`).join("")}<p class="msg" id="rqM" aria-live="polite"></p></div>`;
    const R = id => reqs.find(x => x.id === id), again = async () => { await loadReqs(); drawTop(); ctx.badge(); };
    const on = (a, f) => top.querySelectorAll(`[data-${a}]`).forEach(b => b.onclick = () => f(R(b.dataset[a])));
    top.querySelector("#rqN").onclick = () => form(null, again);
    on("ed", r => form(r, again));
    on("dl", async r => { if (!confirm(`إلغاء طلب درس «${r.lesson}»؟ يُحذف الطلب ولا يُحسب من طلبات الشهر.`)) return; try { await deleteDoc(doc(db, "lessonReqs", r.id)); await again(); } catch (e) { setMsg(top.querySelector("#rqM"), errAr(e)); } });
    const note = (r, title, lab, extra) => ctx.openModal(title, `<p><b>${esc(r.lesson)}</b></p><label for="nt_t">${lab}</label><textarea id="nt_t" rows="4" maxlength="1000"></textarea>`, async () => {
      const t = document.getElementById("nt_t").value.trim(); if (t.length < 3) throw new Error("اكتب الملاحظة أولًا.");
      await updateDoc(doc(db, "lessonReqs", r.id), { ...extra, log: say(r, "t", t), aUn: true, updatedAt: serverTimestamp() }); await again(); });
    on("ms", r => note(r, "إضافة ملاحظة", "ملاحظتك", {}));
    on("ch", r => note(r, "طلب تعديل", "ما الذي تريد تعديله؟", { status: "changes" }));
    on("ok", r => ctx.openModal("اعتماد الدرس", `<p>قبل الاعتماد، افتح درس <b>${esc(r.lesson)}</b> وراجعه كاملًا.</p>
      <label class="ck"><input type="checkbox" id="ap_i"> راجعت المعلومات العلمية وتأكدت من دقتها</label><label class="ck"><input type="checkbox" id="ap_v"> أوافق على طريقة التنفيذ والعرض</label>`, async () => {
      if (!document.getElementById("ap_i").checked || !document.getElementById("ap_v").checked) throw new Error("أكّد البندين لاعتماد الدرس، أو أغلق النافذة واختر «طلب تعديل».");
      await updateDoc(doc(db, "lessonReqs", r.id), { status: "done", approve: { info: true, view: true }, approvedAt: serverTimestamp(), aUn: true, updatedAt: serverTimestamp() }); await again(); }));
  };
  const names = () => { const s = new Map(); res.filter(p => p.kind !== "ref" && !hidden.includes(p.id)).forEach(p => planLessons(p).forEach(x => s.set(norm(x.t), x.t))); lessons.forEach(l => s.set(norm(l.title), l.title)); return [...s.values()].filter(Boolean); };
  const form = (r, done) => {
    const e = r || {}, sch = (me.schools || []).length ? me.schools : [], today = new Date().toLocaleDateString("en-CA");
    ctx.openModal(r ? "تعديل الطلب" : "طلب درس جديد", `
     <label for="rq_g">${me.subs ? "المادة والصف" : "الصف"}</label><select id="rq_g">${pairOpts(PR, e.subject || sub, e.grade || g, r && r.subject)}</select>
     ${sch.length > 1 ? `<label for="rq_s">المدرسة</label><select id="rq_s">${sch.map(x => `<option ${x === e.school ? "selected" : ""}>${esc(x)}</option>`).join("")}</select>` : ""}
     <label for="rq_l">الدرس</label><input id="rq_l" list="rq_ls" maxlength="150" value="${esc(e.lesson || "")}" autocomplete="off" aria-describedby="rq_lh"><datalist id="rq_ls"></datalist><p class="hint" id="rq_lh">اختر من دروس خطتك أو اكتب عنوان الدرس.</p><p class="rqwarn" id="rq_w" role="status" hidden></p>
     <label for="rq_d">أحتاجه قبل</label><input id="rq_d" type="date" min="${today}" value="${esc(e.needBy || "")}">
     <label for="rq_v">مستوى الطلاب</label><select id="rq_v">${LEVELS.map(x => `<option ${x === e.level ? "selected" : ""}>${x}</option>`).join("")}</select>
     <p style="font-weight:700;margin:12px 0 6px" id="rq_al">الوسائل المطلوبة</p><div class="rqck" role="group" aria-labelledby="rq_al">${AIDS.map(x => `<label><input type="checkbox" value="${x}" ${(e.aids || []).includes(x) ? "checked" : ""}>${x}</label>`).join("")}</div>
     <label for="rq_n">ملاحظات (اختياري)</label><textarea id="rq_n" rows="4" maxlength="1500" placeholder="مثال: ركّزوا على التدريبات، الحصة 40 دقيقة">${esc(e.notes || "")}</textarea>`, async () => {
      const q = i => document.getElementById(i), d = { grade: PR[q("rq_g").value][1], school: q("rq_s") ? q("rq_s").value : (sch[0] || ""), lesson: q("rq_l").value.trim(), needBy: q("rq_d").value, level: q("rq_v").value, aids: [...document.querySelectorAll("#mb .rqck input:checked")].map(x => x.value), notes: q("rq_n").value.trim(), updatedAt: serverTimestamp(), aUn: true };
      if (d.lesson.length < 2) throw new Error("اكتب عنوان الدرس.");
      if (!d.needBy) throw new Error("حدد الموعد الذي تحتاج الدرس قبله.");
      if (d.needBy < today) throw new Error("اختر موعدًا من اليوم فصاعدًا.");
      if (r) await updateDoc(doc(db, "lessonReqs", r.id), d);
      else {
        await loadReqs(); const mk = monthKey(), taken = reqs.filter(x => x.month === mk).map(x => x.n); let n = 1; while (taken.includes(n)) n++;
        if (n > LIM) throw new Error("استخدمت كل طلباتك لهذا الشهر.");
        await setDoc(doc(db, "lessonReqs", `${uid}_${mk}_${n}`), { ...d, uid, teacherName: me.name || "", subject: PR[document.getElementById("rq_g").value][0], month: mk, n, status: "new", log: [], at: serverTimestamp() });
        // أول طلب يفتح مشروع المادة والمرحلة، وما بعده يدخل فيه
        await ensureProject({ uid, name: me.name }, PR[document.getElementById("rq_g").value][0], stageOf(d.grade), "t", "طلب درس: " + d.lesson).catch(e => console.warn("project", e));
      }
      await done();
    });
    const L = document.getElementById("rq_l"), W = document.getElementById("rq_w"), G = document.getElementById("rq_g");
    const fill = () => { document.getElementById("rq_ls").innerHTML = names().map(x => `<option value="${esc(x)}">`).join(""); };
    const chk = () => { const k = norm(L.value), hit = k.length > 2 && lessons.find(l => norm(l.title) === k && (l.materials || []).some(m => m.url)); W.hidden = !hit; if (hit) W.textContent = "يوجد درس منشور بهذا العنوان في الموقع. راجعه أولًا، وإن أردت نسخة مختلفة فاذكر ذلك في الملاحظات."; };
    fill(); chk(); L.oninput = chk;
    G.onchange = async () => { [sub, g] = PR[G.value]; await loadRes(); drawRes(); if (document.getElementById("rq_ls")) { fill(); chk(); } };
  };
  const drawRes = () => {
    const shown = res.filter(p => !hidden.includes(p.id)), off = res.filter(p => hidden.includes(p.id));
    const item = p => { const n = planLessons(p).length, own = p.ownerUid === uid; return `<div class="rqi">${icon(p.kind === "ref" ? "file" : "cal", "", 22)}<div><b>${esc(p.title)}</b><small>${[p.kind === "ref" ? "مرجع" : "خطة", termName(p), p.school, n && "عدد الدروس: " + n, own && "أضفتها أنت"].filter(Boolean).map(esc).join(" · ")}</small></div>
      ${p.url && /^https:\/\//i.test(p.url) ? `<a class="btn sm" href="${esc(p.url)}" target="_blank" rel="noopener">فتح الملف</a>` : ""}${own ? `<button class="btn sm ghost" type="button" data-pe="${p.id}">تعديل</button>` : ""}<button class="btn sm ghost" type="button" data-px="${p.id}">${own ? "حذف" : "إزالة من لوحتي"}</button></div>`; };
    rb.innerHTML = `<div class="card" style="margin-top:16px"><div class="rqh"><h2>مواردي</h2><button class="btn sm" type="button" id="rsA">+ إضافة خطة</button></div>
     ${PR.length > 1 ? `<label for="rsG">${me.subs ? "المادة والصف" : "الصف"}</label><select id="rsG" style="max-width:260px">${pairOpts(PR, sub, g)}</select>` : `<p class="hint">${esc(sub)} · ${gradeName(g)}</p>`}
     <h3 class="rqs">الرزم والكتب</h3>${books.length ? `<div class="rql">${books.map(b => { const k = bookLinks(b); return `<div class="rqi">${icon("book", "", 22)}<div><b>${esc(bookTitle(b))}</b><small>${[b.track, termName(b), packName(b)].filter(Boolean).map(esc).join(" · ")}</small></div><a class="btn sm" href="${esc(k.view)}" target="_blank" rel="noopener">عرض</a><a class="btn sm ghost" href="${esc(k.dl)}" target="_blank" rel="noopener">تحميل</a></div>`; }).join("")}</div>` : '<p class="hint">لا توجد رزمة متاحة لمادتك في هذا الصف بعد.</p>'}
     <h3 class="rqs">الخطط والمراجع</h3>${shown.length ? `<div class="rql">${shown.map(item).join("")}</div>` : '<p class="hint">لا توجد خطة لهذا الصف بعد. يمكنك إضافة خطتك.</p>'}
     ${off.length ? `<p style="margin-top:10px"><button class="btn sm ghost" type="button" id="rsR">استعادة ما أزلته (${off.length})</button></p>` : ""}<p class="msg" id="rsM" aria-live="polite"></p></div>`;
    const P = id => res.find(x => x.id === id), again = async () => { await loadRes(); drawRes(); }, fail = e => setMsg(rb.querySelector("#rsM"), errAr(e));
    if (rb.querySelector("#rsG")) rb.querySelector("#rsG").onchange = async e => { [sub, g] = PR[e.target.value]; try { await again(); } catch (er) { fail(er); } };
    rb.querySelector("#rsA").onclick = () => planForm(ctx, null, { g, sub, done: async d => { g = d.grade; sub = d.subject; await again(); } });
    rb.querySelectorAll("[data-pe]").forEach(b => b.onclick = () => planForm(ctx, P(b.dataset.pe), { g, sub, done: async d => { g = d.grade; sub = d.subject; await again(); } }));
    const save = async h => { try { await setDoc(doc(db, "teachPrefs", uid), { hidden: h }); hidden = h; drawRes(); } catch (e) { fail(e); } };
    rb.querySelectorAll("[data-px]").forEach(b => b.onclick = async () => { const p = P(b.dataset.px);
      if (p.ownerUid !== uid) return save([...hidden, p.id]);
      if (!confirm(`حذف «${p.title}» نهائيًا؟`)) return; try { await deleteDoc(doc(db, "teachRes", p.id)); await again(); } catch (e) { fail(e); } });
    if (rb.querySelector("#rsR")) rb.querySelector("#rsR").onclick = () => save(hidden.filter(id => !off.some(p => p.id === id)));
  };
  drawTop(); drawRes();
  // ما فتحه المعلم يُعد مقروءًا
  const un = reqs.filter(r => r.tUn); if (un.length) Promise.all(un.map(r => updateDoc(doc(db, "lessonReqs", r.id), { tUn: false }))).then(() => ctx.badge()).catch(() => {});
}

/* ===== لوحة مدير الموقع ===== */
let AF = { s: "open", sub: "", g: "" };
export async function adminRequests(v, ctx) {
  css(); v.innerHTML = '<p class="loading">جارٍ التحميل…</p>';
  const { site } = ctx; let reqs = [], res = [];
  if (!AF.sub || !(site.subjects || []).includes(AF.sub)) AF.sub = (site.subjects || [])[0] || ""; if (!AF.g) AF.g = 10;
  const load = async () => { const [a, b] = await Promise.all([getDocs(collection(db, "lessonReqs")), getDocs(collection(db, "teachRes"))]);
    reqs = rows(a).sort((x, y) => (y.aUn ? 1 : 0) - (x.aUn ? 1 : 0) || String(x.needBy).localeCompare(String(y.needBy))); res = rows(b); };
  await load();
  v.innerHTML = '<div id="rqA"></div><div id="rqB"></div>'; const A = v.querySelector("#rqA"), B = v.querySelector("#rqB");
  const drawA = () => {
    const open = ["new", "work", "review", "changes"], L = reqs.filter(r => AF.s === "open" ? open.includes(r.status) : AF.s === "all" ? true : r.status === AF.s), cnt = s => reqs.filter(r => r.status === s).length;
    A.innerHTML = `<div class="card"><div class="rqh"><h2>طلبات تجهيز الدروس</h2><div><label for="afS" style="margin:0 0 4px">عرض</label><select id="afS"><option value="open">الطلبات المفتوحة</option>${Object.entries(STATUS).map(([k, x]) => `<option value="${k}" ${AF.s === k ? "selected" : ""}>${x[0]} (${cnt(k)})</option>`).join("")}<option value="all" ${AF.s === "all" ? "selected" : ""}>كل الطلبات (${reqs.length})</option></select></div></div>
     ${L.length ? L.map(r => `<article class="rqi rqc" style="display:block"><div class="rqh"><h3>${esc(r.lesson)}</h3><span>${r.aUn ? '<span class="pill blocked">جديد عليك</span> ' : ""}${pill(r.status, STATUS)}</span></div><p class="rqm"><b>${esc(r.teacherName)}</b> · ${meta(r)}</p>${details(r)}
      <p class="rqm">${[r.scope === "shared" ? "درس مشترك" : "خاص بالمعلم", r.value && "القيمة التربوية: " + r.value].filter(Boolean).map(esc).join(" · ")}</p>${logHTML(r.log, true)}
      <div class="rqa"><button class="btn sm gold" type="button" data-m="${r.id}">إدارة الطلب</button>${r.url && okUrl(r.url) ? `<a class="btn sm ghost" href="${esc(r.url)}" target="_blank" rel="noopener">فتح الدرس</a>` : ""}</div></article>`).join("") : `<p class="empty">${reqs.length ? "لا توجد طلبات بهذه الحالة." : "لا توجد طلبات بعد. فعّل الخدمة لمعلمي التجربة من الإعدادات ← المعلمون وطلبات الدروس."}</p>`}</div>`;
    A.querySelector("#afS").onchange = e => { AF.s = e.target.value; drawA(); };
    A.querySelectorAll("[data-m]").forEach(b => b.onclick = () => manage(reqs.find(r => r.id === b.dataset.m)));
  };
  const manage = r => {
    ctx.openModal("إدارة الطلب", `<h3 style="margin:0">${esc(r.lesson)}</h3><p class="rqm">${esc(r.teacherName)} · ${meta(r)}</p>${details(r)}${logHTML(r.log, true)}
     <label for="mg_s">حالة الطلب</label><select id="mg_s">${Object.entries(STATUS).map(([k, x]) => `<option value="${k}" ${k === r.status ? "selected" : ""}>${x[0]}</option>`).join("")}</select>
     <label for="mg_u">رابط الدرس</label><input id="mg_u" dir="ltr" maxlength="500" value="${esc(r.url || "")}" placeholder="/ar10/lesson.html" aria-describedby="mg_uh"><p class="hint" id="mg_uh">رابط صفحة في الموقع أو رابط كامل يبدأ بـ https://. يراه المعلم عندما يصبح الدرس جاهزًا لمراجعته.</p>
     <label for="mg_c">ملكية الدرس</label><select id="mg_c" aria-describedby="mg_ch"><option value="private">خاص بالمعلم الذي طلبه</option><option value="shared" ${r.scope === "shared" ? "selected" : ""}>مشترك لمعلمي المادة والصف</option></select><p class="hint" id="mg_ch">الدرس المشترك انشره من «الدروس والخطة» ليصل إلى بقية المعلمين.</p>
     <label for="mg_v">القيمة التربوية</label><input id="mg_v" maxlength="120" value="${esc(r.value || "")}" placeholder="مثال: الأمانة، التعاون">
     <label for="mg_n">رسالة إلى المعلم (اختياري)</label><textarea id="mg_n" rows="3" maxlength="1000"></textarea>`, async () => {
      const q = i => document.getElementById(i), st = q("mg_s").value, url = q("mg_u").value.trim(), t = q("mg_n").value.trim();
      if (url && !okUrl(url)) throw new Error("الرابط يبدأ بـ https:// أو بـ / لصفحة داخل الموقع.");
      if (st === "review" && !url) throw new Error("أضف رابط الدرس قبل إرساله إلى المعلم للمراجعة.");
      if (st === "rejected" && r.status !== "rejected" && !t) throw new Error("اكتب للمعلم سبب الاعتذار.");
      const now = await getDoc(doc(db, "lessonReqs", r.id)); if (!now.exists()) throw new Error("ألغى المعلم هذا الطلب.");
      if (now.data().status !== r.status) throw new Error("تغيّرت حالة الطلب بعد فتح هذه النافذة. أغلقها وافتح الصفحة من جديد.");
      const d = { status: st, url, scope: q("mg_c").value, value: q("mg_v").value.trim(), aUn: false, updatedAt: serverTimestamp() };
      if (t) d.log = say(now.data(), "a", t); if (t || st !== r.status) d.tUn = true;
      await updateDoc(doc(db, "lessonReqs", r.id), d); await load(); drawA(); ctx.badge();
    });
    if (r.aUn) updateDoc(doc(db, "lessonReqs", r.id), { aUn: false }).then(() => { r.aUn = false; drawA(); ctx.badge(); }).catch(() => {});
  };
  let bk = [];
  const loadB = async () => { bk = rows(await getDocs(query(collection(db, "books"), where("grade", "==", Number(AF.g))))).filter(b => !b.hidden && bookSubject(b) === AF.sub).sort(bookCmp); };
  const drawB = () => {
    const L = res.filter(p => p.subject === AF.sub && p.grade == AF.g), nm = id => (ctx.teachers().find(t => t.id === id) || {}).name || "معلم";
    const sw = (a, id, on, t) => `<label class="sw"><input type="checkbox" data-${a}="${id}" ${on ? "checked" : ""} aria-label="إظهار ${esc(t)} للمعلمين"><span></span></label>`;
    B.innerHTML = `<div class="card" style="margin-top:16px"><div class="rqh"><h2>موارد المعلمين</h2><span style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm gold" type="button" id="abP" hidden></button><button class="btn sm" type="button" id="abA">+ إضافة خطة أو مرجع</button></span></div><p class="hint">يظهر المورد تلقائيًا في لوحة كل معلم يدرّس المادة والصف. المفتاح يُظهر المورد للمعلمين أو يخفيه.</p>
     <div class="filters"><div><label for="abS">المادة</label><select id="abS">${(site.subjects || []).map(s => `<option ${s === AF.sub ? "selected" : ""}>${esc(s)}</option>`).join("")}</select></div><div><label for="abG">الصف</label><select id="abG">${GRADES.map((x, i) => `<option value="${i + 1}" ${i + 1 == AF.g ? "selected" : ""}>${x}</option>`).join("")}</select></div></div>
     <h3 class="rqs">الرزم والكتب</h3>${bk.length ? `<div class="rql">${bk.map(b => `<div class="rqi">${icon("book", "", 22)}<div><b>${esc(bookTitle(b))}</b><small>${[b.track, termName(b), packName(b)].filter(Boolean).map(esc).join(" · ")}</small></div>${sw("bv", b.id, !b.hideT, bookTitle(b))}</div>`).join("")}</div><p class="hint">إخفاء الرزمة هنا يخصّ صفحة المعلم فقط، وتبقى ظاهرة في مكتبة الرزم للجميع.</p>` : '<p class="hint">لا توجد رزم لهذه المادة في هذا الصف. أضفها من «الرزم والكتب».</p>'}
     <h3 class="rqs">الخطط والمراجع</h3>${L.length ? `<div class="rql">${L.map(p => `<div class="rqi">${icon(p.kind === "ref" ? "file" : "cal", "", 22)}<div><b>${esc(p.title)}</b><small>${[p.kind === "ref" ? "مرجع" : "خطة", termName(p), p.ownerUid ? "أضافها " + nm(p.ownerUid) : p.school || "كل المدارس"].filter(Boolean).map(esc).join(" · ")}</small></div>${p.url && /^https:\/\//i.test(p.url) ? `<a class="btn sm ghost" href="${esc(p.url)}" target="_blank" rel="noopener">فتح الملف</a>` : ""}${p.ownerUid ? "" : `<button class="btn sm ghost" type="button" data-pe="${p.id}">تعديل</button><button class="btn sm no" type="button" data-pd="${p.id}">حذف</button>${sw("pv", p.id, p.visible, p.title)}`}</div>`).join("")}</div>` : '<p class="hint">لم تُضف خطة لهذه المادة والصف بعد.</p>'}<p class="msg" id="abM" aria-live="polite"></p></div>`;
    const fail = e => setMsg(B.querySelector("#abM"), errAr(e)), ok = t => setMsg(B.querySelector("#abM"), t, true), P = id => res.find(p => p.id === id), again = async () => { await load(); await loadB(); drawB(); };
    B.querySelector("#abS").onchange = async e => { AF.sub = e.target.value; try { await loadB(); drawB(); } catch (er) { fail(er); } };
    B.querySelector("#abG").onchange = async e => { AF.g = Number(e.target.value); try { await loadB(); drawB(); } catch (er) { fail(er); } };
    const o = { admin: true, sub: AF.sub, g: AF.g, done: async d => { AF.sub = d.subject; AF.g = d.grade; await again(); } };
    B.querySelector("#abA").onclick = () => planForm(ctx, null, o);
    missingPlans(ctx.site.subjects || []).then(L => { const b = B.querySelector("#abP"); if (!b || !L.length) return; b.hidden = false; b.textContent = `إضافة الخطط الفصلية الجاهزة (${L.length})`; b.onclick = async () => { b.disabled = true; try { await addPlans(L); await again(); } catch (e) { fail(e); b.disabled = false; } }; }).catch(() => {});
    B.querySelectorAll("[data-pe]").forEach(b => b.onclick = () => planForm(ctx, P(b.dataset.pe), o));
    B.querySelectorAll("[data-pd]").forEach(b => b.onclick = async () => { const p = P(b.dataset.pd); if (!confirm(`حذف «${p.title}» نهائيًا؟ يختفي من لوحات المعلمين.`)) return; try { await deleteDoc(doc(db, "teachRes", p.id)); await again(); } catch (e) { fail(e); } });
    const sws = (a, col, f, inv) => B.querySelectorAll(`[data-${a}]`).forEach(c => c.onchange = async () => { c.disabled = true; try { await updateDoc(doc(db, col, c.dataset[a]), { [f]: inv ? !c.checked : c.checked }); const x = (col === "books" ? bk : res).find(y => y.id === c.dataset[a]); x[f] = inv ? !c.checked : c.checked; ok(c.checked ? "أصبح المورد ظاهرًا للمعلمين ✓" : "أُخفي المورد عن المعلمين ✓"); } catch (e) { c.checked = !c.checked; fail(e); } c.disabled = false; });
    sws("bv", "books", "hideT", true); sws("pv", "teachRes", "visible");
  };
  drawA(); await loadB(); drawB();
}

// عدد ما ينتظر صاحب اللوحة
export async function requestsCount(ctx) {
  const r = await getDocs(ctx.isAdmin ? query(collection(db, "lessonReqs"), where("aUn", "==", true)) : query(collection(db, "lessonReqs"), where("uid", "==", ctx.uid)));
  return ctx.isAdmin ? r.docs.length : r.docs.filter(d => d.data().tUn).length;
}
