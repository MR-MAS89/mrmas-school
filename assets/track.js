// متابعة الطالب في صفحات الدروس: حفظ موضع القراءة، والمتابعة من حيث توقف، وزر «أنهيت الدرس»،
// وزر «العودة إلى مواد الدرس» في نهاية الصفحة (يفتح الدرس نفسه في الصفحة الرئيسية)
import { db, authReady, getMe, myStudents, activeSid, doc, setDoc, serverTimestamp, getProgress, mkey, pageKey, countVisit } from "./fb.js";

const ROOT = new URL("../", import.meta.url).href;
const BACK = `<a class="mt-bk" href="${ROOT}lessons.html?open=${encodeURIComponent(pageKey(location.pathname))}">العودة إلى مواد الدرس ←</a>`;
const isQuizPage = !!document.querySelector("script[data-quiz]");

const css = document.createElement("style");
css.textContent = `.mt-bar{position:fixed;left:50%;transform:translateX(-50%);bottom:14px;z-index:9996;display:flex;flex-wrap:wrap;justify-content:center;gap:8px;align-items:center;font:700 15px Cairo,Tahoma,sans-serif;direction:rtl;
 background:#0b2a5b;color:#fff;border-radius:30px;padding:6px 8px 6px 16px;box-shadow:0 6px 24px rgba(0,0,0,.3);transition:.3s;max-width:calc(100% - 20px)}
 .mt-bar button,.mt-bar .mt-bk{font:inherit;border:0;border-radius:30px;padding:5px 16px;cursor:pointer;background:#c8940f;color:#1a1a1a;text-decoration:none;white-space:nowrap}
 .mt-bar .mt-bk{background:#fff;color:#0b2a5b}
 .mt-bar .x{background:transparent;color:#fff;padding:5px 8px;opacity:.7}.mt-bar.ok{background:#1d7a43}
 .mt-bar span{white-space:nowrap}
 .mt-hide{opacity:0;pointer-events:none;transform:translate(-50%,20px)}
 .mt-end{box-sizing:border-box;max-width:760px;margin:26px auto 6px;width:calc(100% - 28px);padding:14px 18px;border:1.5px solid #c8940f;border-radius:18px;background:#fff8e6;color:#0b2a5b;display:flex;flex-wrap:wrap;gap:10px 14px;align-items:center;justify-content:center;font:700 16px Cairo,Tahoma,sans-serif;direction:rtl;text-align:center}
 .mt-end[hidden]{display:none}
 .mt-end button,.mt-end .mt-bk{font:inherit;border:0;border-radius:30px;padding:6px 18px;cursor:pointer;background:#c8940f;color:#1a1a1a;text-decoration:none;white-space:nowrap}
 .mt-end .mt-bk{background:#0b2a5b;color:#fff}
 .mt-end.ok{border-color:#1d7a43;background:#e2f4e8;color:#14532d}
 @media (prefers-color-scheme:dark){.mt-end{background:#2a2410;color:#f3e7c4;border-color:#f0b92e}.mt-end .mt-bk{background:#eef2fb;color:#0b2a5b}.mt-end.ok{background:#12341f;color:#bfeccc;border-color:#7fd69c}}
 @media print{.mt-bar,.mt-end{display:none!important}}`;
document.head.appendChild(css);
const bar = document.createElement("div"); bar.className = "mt-bar mt-hide"; document.body.appendChild(bar);
const show = (html, cls) => { bar.innerHTML = html; bar.className = "mt-bar " + (cls || ""); };
// بطاقة نهاية الدرس: داخل الصفحة نفسها (لا تطفو فوق المحتوى)، بعد المحتوى وقبل سطر الحقوق
const endCard = document.createElement("div"); endCard.className = "mt-end"; endCard.hidden = true; endCard.setAttribute("role", "status");
(function place() { const m = document.querySelector("main"), cp = document.querySelector(".mas-copy");
  if (m) m.after(endCard); else if (cp) cp.before(endCard); else document.body.appendChild(endCard); })();
const endShow = (html, cls) => { endCard.innerHTML = html; endCard.className = "mt-end " + (cls || ""); endCard.hidden = false; };
const endHide = () => { endCard.hidden = true; };
const hide = () => bar.classList.add("mt-hide");
const pct = () => { const h = document.documentElement.scrollHeight - innerHeight; return h <= 0 ? 1 : Math.min(1, scrollY / h); };

// الزائر والمعلم ومن لم يُختر له طالب: زر العودة وحده عند نهاية الصفحة
function simpleEnd() {
  if (isQuizPage) return;
  endShow(`<span>وصلت إلى نهاية الدرس</span>${BACK}`);
}

// صفحات الاختبار: لا «أنهيت الدرس»؛ بعد ظهور النتيجة يظهر «العودة إلى الدرس»
// (صفحة المادة إن وُجدت، وإلا الدرس نفسه في الصفحة الرئيسية)، ويُسجَّل الإنجاز تلقائيًا عند الحاجة
let onQuizResult = null;
function quizEnd() {
  const res = () => { const r = document.querySelector("#s2, #res"); return r && !r.hidden && r.offsetParent !== null; };
  let href = `${ROOT}lessons.html?open=${encodeURIComponent(pageKey(location.pathname))}`, fired = false, on = false;
  const study = location.pathname.replace(/-quiz(\.html)?$/, "$1");
  if (study !== location.pathname) fetch(study, { method: "HEAD" }).then(r => { if (r.ok) href = study; }).catch(() => {});
  const chk = () => {
    if (!res()) { if (on) { on = false; endHide(); } return; }
    if (!fired) { fired = true; if (onQuizResult) onQuizResult(); }
    if (!on) { on = true; endShow(`<span>انتهى الاختبار</span><a class="mt-bk" href="${href}">العودة إلى الدرس ←</a>`); }
  };
  setInterval(chk, 800);
}
if (isQuizPage) quizEnd();

// مخاطبة الطالبة بصيغة المؤنث في عبارات الاختبار العامة (لا تُمسّ نصوص الأسئلة)
const FEM = [[/أحسنت، يمكنك التسليم الآن/g, "أحسنتِ، يمكنكِ التسليم الآن"], [/أحسنت(?!ِ)/g, "أحسنتِ"], [/أداؤك(?!ِ)/g, "أداؤكِ"], [/عندك(?!ِ)(?=[:\s])/g, "عندكِ"],
  [/نتيجتك في حسابك، ويراها معلمك/g, "نتيجتكِ في حسابكِ، ويراها معلمكِ"], [/علامتك(?!ِ)/g, "علامتكِ"], [/مسارك المقترح/g, "مساركِ المقترح"], [/رسالة من معلمك(?!ِ)/g, "رسالة من معلمكِ"],
  [/استخدمت(?!ِ) /g, "استخدمتِ "], [/أعد حل أسئلتك الخاطئة/g, "أعيدي حل أسئلتكِ الخاطئة"], [/لم تسلّمه بعد/g, "لم تسلّميه بعد"], [/ابدأ الحل/g, "ابدئي الحل"], [/ابدأ الاختبار/g, "ابدئي الاختبار"]];
function feminize() {
  if (!isQuizPage) return;
  const fix = root => {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) { if (n.parentElement && n.parentElement.closest("#s1,.q")) continue; let t = n.nodeValue, o = t; FEM.forEach(([r, v]) => t = t.replace(r, v)); if (t !== o) n.nodeValue = t; }
  };
  fix(document.body);
  let busy = false; new MutationObserver(() => { if (busy) return; busy = true; requestAnimationFrame(() => { fix(document.body); busy = false; }); }).observe(document.body, { childList: true, subtree: true, characterData: true });
}

const user = await authReady();
if (!user) { simpleEnd(); countVisit(); }
else run().catch(e => { console.error(e); simpleEnd(); });

async function run() {
  const me = await getMe(user.uid).catch(() => null);
  if (me && (me.role === "admin" || me.role === "teacher")) return simpleEnd();
  countVisit();
  const list = await myStudents(user.uid);
  const stu = list.find(s => s.id === activeSid.get() && s.status === "active") || (list.filter(s => s.status === "active").length === 1 ? list.find(s => s.status === "active") : null);
  const F = stu && stu.gender === "f", g = (m, f) => (F ? f : m); // مخاطبة الطالبة بصيغة المؤنث
  if (!stu) return simpleEnd();
  if (F) feminize();
  const K = mkey(location.pathname), P = await getProgress(stu.id) || {};
  const ref = doc(db, "progress", stu.id);
  const save = data => setDoc(ref, { ownerUid: user.uid, grade: stu.grade, school: stu.school || "", updatedAt: serverTimestamp(), ...data }, { merge: true }).catch(e => console.warn(e));
  save({ last: { url: pageKey(location.pathname), title: document.title.split("|")[0].trim(), at: serverTimestamp() } });

  // المتابعة من حيث توقف
  const pos = (P.pos || {})[K], done = !!(P.done || {})[K];
  let mode = "idle";
  if (pos > 0.08 && pos < 0.95 && !done) {
    mode = "resume";
    show(`<span>📍 ${g("تابع من حيث توقفت؟", "تابعي من حيث توقفتِ؟")}</span><button type="button" id="mtgo">${g("تابع", "تابعي")}</button><button type="button" class="x" id="mtx" aria-label="إغلاق">✕</button>`);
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
    if (mode === "resume" && pct() >= 0.85) { hide(); mode = "idle"; }
    if (endCard.dataset.st === (isDone ? "done" : "fin")) return;
    endCard.dataset.st = isDone ? "done" : "fin";
    if (isDone) endShow(`<span>✓ ${g("أنجزت", "أنجزتِ")} هذا الدرس</span>${BACK}`, "ok");
    else {
      endShow(`<span>${g("وصلت", "وصلتِ")} إلى نهاية الدرس</span><button type="button" id="mtf">✓ ${g("أنهيت", "أنهيتُ")} الدرس</button>`);
      endCard.querySelector("#mtf").onclick = async () => { isDone = true; endCard.dataset.st = "done"; await save({ done: { [K]: serverTimestamp() }, pos: { [K]: 1 } }); endShow(`<span>🎉 ${g("أحسنت", "أحسنتِ")}! سُجّل إنجازك</span>${BACK}`, "ok"); };
    }
  }
  setTimeout(check, 800);
}
