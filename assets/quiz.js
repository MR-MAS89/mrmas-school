// محرك ربط الاختبارات بالنظام – MR.MAS
// الاستخدام في صفحة الاختبار:
//   <script type="module" src="../assets/quiz.js" data-quiz="معرّف-الاختبار"></script>
//   window.mrmasCollect = () => ({ score, max, answers })   // تُستدعى عند انتهاء الوقت
//   عند ضغط «إنهاء»: MRMAS.finish({ score, max, answers })
//   صفحات بلا إجابات: await MRMAS.grade(الإجابات، التلميحات) تعيد { raw, s, keys, ex } ثم MRMAS.finish كالمعتاد.
//   المحتسب (counted): لطلاب الشعب الموجّه لها فقط، ويصححه الموقع دائمًا.
//   التدريبي: للجميع. تُحفظ درجة الطالب المسجل، وغيره يرى درجته وتحليله دون الإجابات الصحيحة.
//   من يصحح التدريبي يحدده مدير الموقع (gradeBy): site = خدمة الحسابات، وغيره = جهاز الطالب بمفتاح يُحمَّل عند البدء
import { auth, db, authReady, getMe, myStudents, activeSid, doc, getDoc, setDoc, updateDoc, collection, query, where, getDocs, serverTimestamp,
  quizState, finalScore, weighted, toDate, MODES, r2, gradeName, esc, minAr, countLabel, mkey, getSite, gradeLabel, inClasses } from "./fb.js";

// تصحيح سؤال واحد من 0 إلى 1. النسخة نفسها في tools/password-service.gs، وأي تعديل هنا يلزم هناك
export function gradeOne(k, a) {
  if (k.t === "mc" || k.t === "tf" || k.t === "od") return a === k.a ? 1 : 0;
  if (!Array.isArray(a)) return 0;
  if (k.t === "ck") { const s = [...new Set(a)], h = s.filter(x => k.a.includes(x)).length; return Math.max(0, (h - (s.length - h)) / k.a.length); }
  return k.a.filter((x, j) => a[j] === x).length / k.a.length;
}
const HINT = .25, wait = ms => new Promise(r => setTimeout(r, ms));

const tag = document.querySelector("script[data-quiz]");
const QID = tag && tag.dataset.quiz;
const ROOT = new URL("../", import.meta.url).href;
const M = window.MRMAS = { mode: "loading", reveal: "answers", student: null, finish: async () => ({ saved: false }), label: r => gradeLabel(r) };
// يُعلم صفحة الاختبار بتغيّر الوضع: free | preview | guest | student
const setMode = m => { M.mode = m; window.dispatchEvent(new CustomEvent("mrmas:mode", { detail: m })); };
getSite().then(st => { M.label = r => gradeLabel(r, st.scale); }).catch(() => {});

/* ---------- الواجهة ---------- */
const css = document.createElement("style");
css.textContent = `
.mq-ov{position:fixed;inset:0;z-index:9998;background:rgba(7,9,26,.93);display:grid;place-items:center;padding:16px;font-family:Cairo,Tahoma,sans-serif;direction:rtl;overflow:auto}
.mq-bx{background:#fff;color:#0b2a5b;border-radius:22px;padding:24px;max-width:430px;width:100%;text-align:center;box-shadow:0 20px 60px rgba(0,0,0,.4)}
.mq-bx img{height:64px}.mq-bx h2{margin:6px 0 4px;font-size:22px}.mq-bx p{color:#51607d;margin:6px 0}
.mq-inf{list-style:none;padding:0;margin:14px 0;text-align:right;border:1px solid #d6dcea;border-radius:14px}
.mq-inf li{display:flex;justify-content:space-between;gap:10px;padding:7px 14px;border-bottom:1px dashed #d6dcea}.mq-inf li:last-child{border:0}
.mq-inf span{color:#51607d}
.mq-b{display:block;box-sizing:border-box;width:100%;text-align:center;font:inherit;font-weight:700;padding:10px;border-radius:30px;border:2px solid #0b2a5b;background:#0b2a5b;color:#fff;cursor:pointer;text-decoration:none;margin-top:10px}
.mq-b.g{background:#c8940f;border-color:#c8940f;color:#1a1a1a}.mq-b.o{background:#fff;color:#0b2a5b;border-color:#d6dcea}
.mq-b:disabled{opacity:.6;cursor:wait}
.mq-sc{font-size:46px;font-weight:800;color:#8a6400;line-height:1.3;margin:6px 0}
.mq-w{display:inline-block;background:#e9eef8;border-radius:20px;padding:2px 14px;font-weight:700}
.mq-e{color:#b3261e;font-weight:700}
.mq-tm{position:fixed;top:0;left:0;right:0;z-index:9997;background:#0b2a5b;color:#fff;font:700 16px Cairo,Tahoma,sans-serif;direction:rtl;display:flex;justify-content:center;align-items:center;gap:10px;padding:5px;box-shadow:0 2px 10px rgba(0,0,0,.3)}
.mq-tm b{font-size:19px;direction:ltr;min-width:64px;text-align:center}.mq-tm.low{background:#b3261e;animation:mqp 1s infinite}
.mq-tm i{position:absolute;bottom:0;right:0;height:3px;background:#c8940f}
@keyframes mqp{50%{opacity:.75}}
.mq-bn{position:fixed;bottom:0;left:0;right:0;z-index:9997;background:#fbefe2;color:#7a3e0c;font:600 14px Cairo,Tahoma,sans-serif;text-align:center;padding:6px;direction:rtl}`;
document.head.appendChild(css);
const ov = document.createElement("div"); ov.className = "mq-ov";
function screen(html) { ov.innerHTML = `<div class="mq-bx"><img src="${ROOT}logo.png" alt="">${html}</div>`; if (!ov.isConnected) document.body.appendChild(ov); document.documentElement.style.overflow = "hidden"; }
function closeOv() { ov.remove(); document.documentElement.style.overflow = ""; }
function banner(t) { const b = document.createElement("div"); b.className = "mq-bn"; b.textContent = t; document.body.appendChild(b); }
const $ = s => ov.querySelector(s);
const loginUrl = ROOT + "login.html?next=" + encodeURIComponent(location.pathname.replace(/^\//, ""));
if (QID) screen("<p>جارٍ التحميل…</p>");

/* ---------- المؤقت ---------- */
let tmEl, tmInt;
function startTimer(endMs, totalMs, onEnd) {
  tmEl = document.createElement("div"); tmEl.className = "mq-tm"; tmEl.innerHTML = "⏱ الوقت المتبقي <b></b><i></i>"; document.body.appendChild(tmEl);
  document.body.style.paddingTop = "40px";
  const tick = () => {
    const left = Math.max(0, endMs - Date.now()), s = Math.ceil(left / 1000);
    tmEl.querySelector("b").textContent = String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
    tmEl.querySelector("i").style.width = (left / totalMs * 100) + "%";
    tmEl.classList.toggle("low", s <= 60);
    if (left <= 0) { clearInterval(tmInt); onEnd(); }
  };
  tick(); tmInt = setInterval(tick, 500);
}
function stopTimer() { clearInterval(tmInt); if (tmEl) tmEl.remove(); document.body.style.paddingTop = ""; }
function timeUp() { timeUpRun(); }

/* ---------- التصحيح ---------- */
let KEY = null, SITE = null;   // SITE: بيانات الطلب حين يصحح الموقع (محاولة طالب، أو تدريب دون حفظ)
async function loadKey() { if (!KEY) { const d = await getDoc(doc(db, "quizKeys", QID)); if (!d.exists()) throw new Error("nokey"); KEY = JSON.parse(d.data().key).k; } return KEY; }
const askRetry = (t, btn) => new Promise(r => { screen(`<h2>لم يكتمل التصحيح</h2><p class="mq-e">${esc(t)}</p><p>إجاباتك محفوظة ما دامت هذه الصفحة مفتوحة. لا تغلقها.</p><button class="mq-b g" id="rt">${btn}</button>`); $("#rt").onclick = r; });
M.grade = async (ans, hints) => {
  stopTimer();
  if (SITE) {
    for (let n = 0; ; n++) {
      screen("<p>جارٍ تصحيح الاختبار…</p>");
      try {
        const r = await fetch(SITE.url, { method: "POST", body: JSON.stringify({ ...(await SITE.body()), ans, hints }) }).then(x => x.json());
        if (r.ok) { SITE.saved = true; if (M.mode === "preview") closeOv(); return r; }
        if (["done", "late", "off"].includes(r.code)) { screen(`<h2>تعذّر تسليم المحاولة</h2><p class="mq-e">${esc(r.error)}</p>${SITE.free ? `<button class="mq-b" onclick="location.reload()">تحديث الصفحة</button>` : `<a class="mq-b" href="${ROOT}account.html">نتائجي</a>`}`); return new Promise(() => {}); }
        throw new Error(r.error || "");
      } catch (e) {
        // محاولتان تلقائيتان بفاصل عشوائي حتى لا تتزاحم أجهزة الصف، ثم يعيد الطالب بنفسه
        if (n < 2) { await wait(1500 + Math.random() * 3000); continue; }
        await askRetry("تعذّر الوصول إلى خدمة التصحيح. تأكد من الإنترنت.", "إعادة إرسال الإجابات"); n = 0;
      }
    }
  }
  for (;;) {
    try { const k = await loadKey(), raw = k.map((q, i) => gradeOne(q, ans[i])); if (M.mode === "free" || M.mode === "preview") closeOv(); return { raw, s: raw.map((v, i) => (hints[i] ? Math.max(0, v - HINT) : v)), keys: k.map(q => q.a), ex: k.map(q => q.e || "") }; }
    catch (e) { await askRetry("تعذّر تحميل مفتاح التصحيح. تأكد من الإنترنت.", "إعادة المحاولة"); screen("<p>جارٍ التصحيح…</p>"); }
  }
};
async function timeUpRun() { const r = typeof window.mrmasCollect === "function" ? await window.mrmasCollect() : null; M.finish(r || { score: 0, max: 0 }, true); }

/* ---------- البدء ---------- */
async function main() {
  if (!QID) return;
  let q;
  try { const s = await getDoc(doc(db, "quizzes", QID)); if (!s.exists()) { setMode("free"); return closeOv(); } q = { id: s.id, ...s.data() }; }
  catch (e) { setMode("free"); return closeOv(); }
  M.reveal = q.reveal || "answers";
  const site = q.gradeBy === "site";
  // تصحيح تدريب لا تُحفظ درجته: للزائر، ولمن لا تصله صلاحية المفتاح في المعاينة
  const freeGrade = async () => { const conf = await getSite(); if (!conf.pwService) return false; SITE = { url: conf.pwService, free: true, body: () => ({ action: "gradeFree", quiz: QID }) }; return true; };
  // صفحات بلا إجابات: يُحمَّل المفتاح مبكرًا حتى يعمل التصحيح ولو انقطع الإنترنت بعد البدء
  if (!site) loadKey().catch(() => {});
  const user = await authReady();
  const st = quizState(q);
  const timerMin = Number(q.timer) || 0, limit = Number(q.attempts) || 0;
  const info = extra => `<ul class="mq-inf">
    <li><span>الاختبار</span><b>${esc(q.title)}</b></li>
    <li><span>الوقت</span><b>${timerMin ? minAr(timerMin) : "مفتوح"}</b></li>
    <li><span>عدد المحاولات</span><b>${limit ? limit : "مفتوح"}</b></li>
    <li><span>فئة الاختبار</span><b>${countLabel(q)}</b></li>${extra || ""}</ul>`;

  // المعلم والمدير: معاينة
  if (user) {
    const me = await getMe(user.uid).catch(() => null);
    if (me && (me.role === "admin" || me.role === "teacher")) { if (site) { try { await loadKey(); } catch (e) { if (q.counted) return screen(`<h2>${esc(q.title)}</h2><p>المعاينة لمعلم المادة ومدير الموقع فقط.</p><a class="mq-b o" href="${ROOT}">الصفحة الرئيسية</a>`); await freeGrade(); } } M.student = { name: "معاينة المعلم", section: "" }; setMode("preview"); banner("وضع المعاينة للمعلم – لا تُحفظ النتيجة"); return closeOv(); }
  }
  if (!st.open) return screen(`<h2>${esc(q.title)}</h2><p class="mq-e">${st.why}</p><a class="mq-b o" href="${ROOT}">الصفحة الرئيسية</a>`);

  const asGuest = (why) => {
    if (q.counted) return screen(`<h2>${esc(q.title)}</h2><p class="mq-e">${why || "هذا اختبار محتسب، يفتحه الطلاب المسجلون في الشعب الموجّه لها. سجّل الدخول لتبدأ."}</p>${info()}${user ? `<a class="mq-b" href="${ROOT}account.html">إلى حسابي</a>` : `<a class="mq-b" href="${loginUrl}">تسجيل الدخول</a>`}<a class="mq-b o" href="${ROOT}">الصفحة الرئيسية</a>`);
    screen(`<h2>${esc(q.title)}</h2>${why ? `<p class="mq-e">${why}</p>` : ""}${info()}
      <p>${user ? "" : "اختبار تدريبي. سجّل الدخول لتُحفظ درجتك وترى الإجابات الصحيحة، أو حلّه الآن لتعرف درجتك ومستواك."}</p>
      ${user ? "" : `<a class="mq-b" href="${loginUrl}">تسجيل الدخول</a>`}
      <button class="mq-b o" id="g">الحل دون حفظ الدرجة</button><p class="mq-e" id="er"></p>`);
    $("#g").onclick = async e => { e.target.disabled = true; if (site && !await freeGrade()) { $("#er").textContent = "خدمة التصحيح غير متاحة الآن. حاول لاحقًا."; e.target.disabled = false; return; }
      if (site) M.noKeys = user ? "الإجابات الصحيحة تظهر لطلاب هذا الصف بعد التسليم." : "سجّل الدخول وحلّ الاختبار بحسابك لترى الإجابات الصحيحة وتُحفظ درجتك."; M.student = { name: "زائر", section: "" }; setMode("guest"); closeOv(); banner("تدريب دون حفظ الدرجة"); if (timerMin) startTimer(Date.now() + timerMin * 60000, timerMin * 60000, timeUp); };
  };
  if (!user) return asGuest();

  const list = await myStudents(user.uid).catch(() => []);
  const stu = list.find(s => s.id === activeSid.get() && s.status === "active") || (list.filter(s => s.status === "active").length === 1 ? list.find(s => s.status === "active") : null);
  if (!stu) return screen(`<h2>${esc(q.title)}</h2><p class="mq-e">اختر الطالب أولًا من صفحة حسابك، أو انتظر موافقة المعلم على الحساب.</p><a class="mq-b" href="${ROOT}account.html">إلى حسابي</a>`);
  if (q.counted && !inClasses(q, stu)) return asGuest(`هذا اختبار محتسب موجّه لشعب محددة، وشعبة ${esc(stu.name.split(" ")[0])} (${gradeName(stu.grade)} – ${stu.section}) ليست منها. إن كان ذلك خطأ فأخبر المعلم.`);
  if (q.counted && !site) return screen(`<h2>${esc(q.title)}</h2><p class="mq-e">الاختبار غير جاهز للتصحيح بعد. أخبر معلمك.</p>`);
  if (Number(stu.grade) !== Number(q.grade)) return asGuest(`هذا الاختبار ${gradeName(q.grade).replace(/^ال/, "لل")}، و${esc(stu.name.split(" ")[0])} في ${gradeName(stu.grade)}.`);

  let atts = (await getDocs(query(collection(db, "attempts"), where("ownerUid", "==", user.uid), where("quizId", "==", QID)))).docs
    .map(d => ({ id: d.id, ...d.data() })).filter(a => a.studentId === stu.id);
  const now = Date.now();
  const live = atts.find(a => a.status === "started" && (!timerMin || toDate(a.startedAt).getTime() + timerMin * 60000 > now));
  const used = atts.length, left = limit ? limit - used : Infinity;
  const fs = finalScore(atts, q.scoreMode);
  const fsLine = fs ? `<li><span>درجتك المعتمدة (${MODES[q.scoreMode] || "الأعلى"})</span><b>${fs.score} من ${fs.max}${q.counted && !q.asIs ? ` = ${weighted(fs, q)} من ${q.weight}` : ""}</b></li>` : "";

  let cur = null;
  if (site) { const conf = await getSite(); if (!conf.pwService) return screen(`<h2>${esc(q.title)}</h2><p class="mq-e">خدمة التصحيح غير متاحة الآن. أخبر معلمك.</p>`); SITE = { url: conf.pwService, body: async () => ({ action: "grade", idToken: await auth.currentUser.getIdToken(), attempt: cur.id }) }; }
  const begin = async (resume) => {
    if (resume) cur = live;
    else {
      const n = atts.reduce((m, a) => Math.max(m, a.n || 0), 0) + 1, id = `${QID}__${stu.id}__${n}`;
      await setDoc(doc(db, "attempts", id), { quizId: QID, studentId: stu.id, ownerUid: user.uid, studentName: stu.name, grade: stu.grade, section: stu.section, school: stu.school, subject: q.subject || "", phone: stu.phone || "", n, status: "started", startedAt: serverTimestamp() });
      cur = { id, n, startedAt: new Date() };
    }
    M.student = { name: stu.name, section: `${gradeName(stu.grade)} – شعبة ${stu.section}`, grade: stu.grade, sec: stu.section, g: stu.gender || "", att: cur.id }; setMode("student"); closeOv(); banner(`${stu.name} – المحاولة ${cur.n}${limit ? " من " + limit : ""}`);
    if (timerMin) { const t0 = toDate(cur.startedAt).getTime(); startTimer(t0 + timerMin * 60000, timerMin * 60000, timeUp); }
  };

  if (live) {
    screen(`<h2>${esc(q.title)}</h2><p>لديك محاولة لم تُسلَّم بعد.${timerMin ? " الوقت مستمر منذ بدأتها." : ""}</p>${info()}<button class="mq-b g" id="go">متابعة المحاولة</button>`);
    $("#go").onclick = () => begin(true);
  } else if (left <= 0) {
    return screen(`<h2>${esc(q.title)}</h2><p class="mq-e">استنفدت عدد المحاولات المسموح.</p>${info(fsLine)}<a class="mq-b o" href="${ROOT}account.html">نتائجي</a>`);
  } else {
    screen(`<h2>${esc(q.title)}</h2><p>الطالب: <b>${esc(stu.name)}</b></p>${info(fsLine + `<li><span>المحاولات المتبقية</span><b>${limit ? left : "مفتوحة"}</b></li>`)}
      ${timerMin ? `<p>يبدأ العدّ التنازلي فور الضغط على «ابدأ»، ويُسلَّم الاختبار تلقائيًا عند انتهاء الوقت.</p>` : ""}
      <button class="mq-b g" id="go">ابدأ الاختبار</button><p class="mq-e" id="er"></p>`);
    $("#go").onclick = async e => { e.target.disabled = true; try { await begin(false); } catch (er) { $("#er").textContent = "تعذّر بدء الاختبار: " + (er.code || er.message); e.target.disabled = false; } };
  }

  /* ---------- التسليم ---------- */
  let done = false;
  M.finish = async (res, auto) => {
    if (done || M.mode !== "student" || !cur) return { saved: false };
    done = true; stopTimer();
    res = res || {}; const score = Math.max(0, Number(res.score) || 0), max = Math.max(0, Number(res.max) || 0);
    screen(`<p>جارٍ حفظ النتيجة…</p>`);
    let saved = true, err = "";
    try {
      const data = { status: "submitted", score: Math.min(score, max), max, submittedAt: serverTimestamp(), durationSec: Math.round((Date.now() - toDate(cur.startedAt).getTime()) / 1000) };
      if (res.answers) data.answers = JSON.parse(JSON.stringify(res.answers));
      if (!(SITE && SITE.saved)) { if (SITE) throw new Error("لم يصححه الموقع"); await updateDoc(doc(db, "attempts", cur.id), data); }
      setDoc(doc(db, "progress", stu.id), { ownerUid: user.uid, grade: stu.grade, school: stu.school || "", updatedAt: serverTimestamp(), done: { [mkey(location.pathname)]: serverTimestamp() } }, { merge: true }).catch(e => console.warn(e));
    } catch (er) { saved = false; err = er.code || er.message; }
    const all = atts.filter(a => a.id !== cur.id).concat(saved ? [{ status: "submitted", score: Math.min(score, max), max, submittedAt: new Date() }] : []);
    const f = finalScore(all, q.scoreMode), rem = limit ? limit - (used + (live ? 0 : 1)) : Infinity;
    screen(`<h2>${auto ? "⏰ انتهى الوقت" : "✓ تم تسليم الاختبار"}</h2>
      <div class="mq-sc">${r2(Math.min(score, max))} <small style="font-size:24px">من</small> ${max}</div>
      ${q.counted && max ? `<span class="mq-w">${q.asIs ? "اختبار محتسب" : `المحتسب: ${r2(score / max * q.weight)} من ${q.weight}`}</span>` : ""}
      ${saved ? "<p>حُفظت نتيجتك ✓</p>" : `<p class="mq-e">تعذّر حفظ النتيجة (${esc(err)}). صوّر هذه الشاشة وأرسلها لمعلمك.</p>`}
      ${f && f.n > 1 ? `<p>درجتك المعتمدة (${MODES[q.scoreMode] || "الأعلى"}): <b>${f.score} من ${f.max}</b></p>` : ""}
      <button class="mq-b" id="rv">${M.reveal === "answers" ? "مراجعة الإجابات وتحليل أدائي" : "عرض تحليل أدائي"}</button>
      ${rem > 0 ? `<button class="mq-b g" id="ag">محاولة جديدة${limit ? ` (متبقٍ ${rem})` : ""}</button>` : ""}
      <a class="mq-b o" href="${ROOT}account.html">نتائجي</a>`);
    if ($("#rv")) $("#rv").onclick = closeOv;
    if ($("#ag")) $("#ag").onclick = () => location.reload();
    return { saved };
  };
}

// الزائر: عرض الدرجة عند الإنهاء
const _guestFinish = async (res, auto) => {
  if (M.mode !== "guest") return { saved: false };
  stopTimer(); res = res || {};
  screen(`<h2>${auto ? "⏰ انتهى الوقت" : "نتيجتك"}</h2><div class="mq-sc">${r2(Number(res.score) || 0)} <small style="font-size:24px">من</small> ${Number(res.max) || 0}</div>
    <p>هذه درجتك في التدريب، ولم تُحفظ.</p><button class="mq-b" id="rv">${M.reveal === "answers" && !SITE ? "مراجعة الإجابات وتحليل أدائي" : "عرض تحليل أدائي"}</button>
    ${auth.currentUser ? "" : `<a class="mq-b g" href="${loginUrl}">سجّل الدخول لتُحفظ درجاتك</a>`}`);
  if ($("#rv")) $("#rv").onclick = closeOv;
  return { saved: false };
};
M.finish = _guestFinish;
main().catch(e => { console.error(e); setMode("free"); closeOv(); });
