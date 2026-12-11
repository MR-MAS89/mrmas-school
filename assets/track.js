// متابعة الطالب في صفحات الدروس: حفظ موضع القراءة، والمتابعة من حيث توقف، وزر «أنهيت الدرس»،
// وزر «العودة إلى مواد الدرس» في نهاية الصفحة (يفتح الدرس نفسه في الصفحة الرئيسية)
import { db, authReady, getMe, myStudents, activeSid, doc, setDoc, serverTimestamp, getProgress, mkey, pageKey, countVisit } from "./fb.js";

const ROOT = new URL("../", import.meta.url).href;
const BACK = `<a class="mt-bk" href="${ROOT}?open=${encodeURIComponent(pageKey(location.pathname))}#materials">العودة إلى مواد الدرس ←</a>`;
const isQuizPage = !!document.querySelector("script[data-quiz]");

const css = document.createElement("style");
css.textContent = `.mt-bar{position:fixed;left:50%;transform:translateX(-50%);bottom:14px;z-index:9996;display:flex;flex-wrap:wrap;justify-content:center;gap:8px;align-items:center;font:700 15px Cairo,Tahoma,sans-serif;direction:rtl;
 background:#0b2a5b;color:#fff;border-radius:30px;padding:6px 8px 6px 16px;box-shadow:0 6px 24px rgba(0,0,0,.3);transition:.3s;max-width:calc(100% - 20px)}
 .mt-bar button,.mt-bar .mt-bk{font:inherit;border:0;border-radius:30px;padding:5px 16px;cursor:pointer;background:#c8940f;color:#1a1a1a;text-decoration:none;white-space:nowrap}
 .mt-bar .mt-bk{background:#fff;color:#0b2a5b}
 .mt-bar .x{background:transparent;color:#fff;padding:5px 8px;opacity:.7}.mt-bar.ok{background:#1d7a43}
 .mt-bar span{white-space:nowrap}
 .mt-hide{opacity:0;pointer-events:none;transform:translate(-50%,20px)}
 @media print{.mt-bar{display:none!important}}`;
document.head.appendChild(css);
const bar = document.createElement("div"); bar.className = "mt-bar mt-hide"; document.body.appendChild(bar);
const show = (html, cls) => { bar.innerHTML = html; bar.className = "mt-bar " + (cls || ""); };
const hide = () => bar.classList.add("mt-hide");
const pct = () => { const h = document.documentElement.scrollHeight - innerHeight; return h <= 0 ? 1 : Math.min(1, scrollY / h); };

// الزائر والمعلم ومن لم يُختر له طالب: زر العودة وحده عند نهاية الصفحة
function simpleEnd() {
  if (isQuizPage) return;
  let on = false;
  const chk = () => { const end = pct() >= 0.85; if (end && !on) { on = true; show(`<span>وصلت إلى نهاية الدرس</span>${BACK}`); } else if (!end && on) { on = false; hide(); } };
  addEventListener("scroll", chk, { passive: true }); setTimeout(chk, 800);
}

// صفحات الاختبار: لا «أنهيت الدرس»؛ بعد ظهور النتيجة يظهر «العودة إلى الدرس»
// (صفحة المادة إن وُجدت، وإلا الدرس نفسه في الصفحة الرئيسية)، ويُسجَّل الإنجاز تلقائيًا عند الحاجة
let onQuizResult = null;
function quizEnd() {
  const res = () => { const r = document.querySelector("#s2, #res"); return r && !r.hidden && r.offsetParent !== null; };
  let href = `${ROOT}?open=${encodeURIComponent(pageKey(location.pathname))}#materials`, fired = false, on = false;
  const study = location.pathname.replace(/-quiz(\.html)?$/, "$1");
  if (study !== location.pathname) fetch(study, { method: "HEAD" }).then(r => { if (r.ok) href = study; }).catch(() => {});
  const chk = () => {
    if (!res()) { if (on) { on = false; hide(); } return; }
    if (!fired) { fired = true; if (onQuizResult) onQuizResult(); }
    const end = pct() >= 0.85;
    if (end && !on) { on = true; show(`<span>انتهى الاختبار</span><a class="mt-bk" href="${href}">العودة إلى الدرس ←</a>`); }
    else if (!end && on) { on = false; hide(); }
  };
  addEventListener("scroll", chk, { passive: true }); setInterval(chk, 800);
}
if (isQuizPage) quizEnd();

const user = await authReady();
if (!user) { simpleEnd(); countVisit(); }
else run().catch(e => { console.error(e); simpleEnd(); });

async function run() {
  const me = await getMe(user.uid).catch(() => null);
  if (me && (me.role === "admin" || me.role === "teacher")) return simpleEnd();
  countVisit();
  const list = await myStudents(user.uid);
  const stu = list.find(s => s.id === activeSid.get() && s.status === "active") || (list.filter(s => s.status === "active").length === 1 ? list.find(s => s.status === "active") : null);
  if (!stu) return simpleEnd();
  const K = mkey(location.pathname), P = await getProgress(stu.id) || {};
  const ref = doc(db, "progress", stu.id);
  const save = data => setDoc(ref, { ownerUid: user.uid, grade: stu.grade, updatedAt: serverTimestamp(), ...data }, { merge: true }).catch(e => console.warn(e));
  save({ last: { url: pageKey(location.pathname), title: document.title.split("|")[0].trim(), at: serverTimestamp() } });

  // المتابعة من حيث توقف
  const pos = (P.pos || {})[K], done = !!(P.done || {})[K];
  let mode = "idle";
  if (pos > 0.08 && pos < 0.95 && !done) {
    mode = "resume";
    show(`<span>📍 تابع من حيث توقفت؟</span><button type="button" id="mtgo">تابع</button><button type="button" class="x" id="mtx" aria-label="إغلاق">✕</button>`);
    bar.querySelector("#mtgo").onclick = () => { scrollTo({ top: pos * (document.documentElement.scrollHeight - innerHeight), behavior: "smooth" }); hide(); mode = "idle"; };
    bar.querySelector("#mtx").onclick = () => { hide(); mode = "idle"; };
    setTimeout(() => { if (mode === "resume") { hide(); mode = "idle"; } }, 12000);
  }

  // هل الصفحة اختبار مربوط بالنظام؟ (يُحتسب إنجازه عند التسليم)
  let isQuiz = false;
  if (isQuizPage) {
    for (let i = 0; i < 25 && (!window.MRMAS || window.MRMAS.mode === "loading"); i++) await new Promise(r => setTimeout(r, 200));
    isQuiz = !!(window.MRMAS && window.MRMAS.mode !== "free");
    if (!isQuiz) onQuizResult = () => save({ done: { [K]: serverTimestamp() }, pos: { [K]: 1 } });
    if (mode === "resume") { hide(); mode = "idle"; }
  }

  // حفظ الموضع
  let lastSaved = pos || 0, t;
  const savePos = () => { const p = Math.round(pct() * 100) / 100; if (Math.abs(p - lastSaved) >= 0.03) { lastSaved = p; save({ pos: { [K]: p } }); } };
  addEventListener("scroll", () => { clearTimeout(t); t = setTimeout(savePos, 3000); check(); }, { passive: true });
  addEventListener("visibilitychange", () => { if (document.hidden) savePos(); });

  // زر «أنهيت الدرس» ثم «العودة إلى مواد الدرس»
  let isDone = done;
  function check() {
    if (isQuizPage) return;
    if (mode === "resume") { if (pct() < 0.85) return; mode = "idle"; }
    if (pct() >= 0.85) {
      if (isDone) { if (mode !== "done") { mode = "done"; show(`<span>✔ أنجزت هذا الدرس</span>${BACK}`, "ok"); } }
      else if (mode !== "fin") {
        mode = "fin";
        show(`<span>وصلت إلى نهاية الدرس</span><button type="button" id="mtf">✔ أنهيت الدرس</button>`);
        bar.querySelector("#mtf").onclick = async () => { isDone = true; await save({ done: { [K]: serverTimestamp() }, pos: { [K]: 1 } }); mode = "done"; show(`<span>🎉 أحسنت! سُجّل إنجازك</span>${BACK}`, "ok"); };
      }
    } else if (mode === "fin" || mode === "done") { mode = "idle"; hide(); }
  }
  setTimeout(check, 800);
}
