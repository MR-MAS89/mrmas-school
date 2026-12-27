// اتصال الموقع بـ Firebase + أدوات مشتركة – MR.MAS
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, updatePassword, reauthenticateWithCredential, EmailAuthProvider } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getDocFromCache, getDocsFromCache, getFirestore, initializeFirestore, persistentLocalCache, persistentMultipleTabManager, doc, getDoc, setDoc, updateDoc, addDoc, deleteDoc, collection, query, where, getDocs, serverTimestamp, increment } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

export const firebaseConfig = {
  apiKey: "AIzaSyCQ8WOWlO5MUNhOR9Kuqp1jbsqrEoH9iY0",
  authDomain: "mrmas-school.firebaseapp.com",
  projectId: "mrmas-school",
  storageBucket: "mrmas-school.firebasestorage.app",
  messagingSenderId: "310565112595",
  appId: "1:310565112595:web:f2a29a8c2ce575998468e6"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
// نسخة محلية من البيانات على الجهاز: تظهر الصفحات فورًا وتعمل عند انقطاع الاتصال، ثم تُحدَّث من الموقع
let _db; try { _db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) }); } catch (e) { _db = getFirestore(app); }
export const db = _db;
export { initializeApp, getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, updatePassword, reauthenticateWithCredential, EmailAuthProvider,
  doc, getDoc, setDoc, updateDoc, addDoc, deleteDoc, collection, query, where, getDocs, serverTimestamp, increment };

export const GRADES = ["الأول","الثاني","الثالث","الرابع","الخامس","السادس","السابع","الثامن","التاسع","العاشر","الحادي عشر","الثاني عشر"];
export const gradeName = g => "الصف " + (GRADES[g - 1] || g);

export const DEFAULT_SITE = {
  guestAccess: true,       // السماح للزوار بتصفح المواد
  autoApprove: true,       // قبول الحسابات تلقائيًا
  smsVerify: false,        // تأكيد رقم الجوال برسالة عند التسجيل
  sections: 10,            // عدد الشعب
  schools: ["مدرسة السرايا الثانوية"],
  scale: [{ min: 90, label: "ممتاز" }, { min: 80, label: "جيد جدًا" }, { min: 70, label: "جيد" }, { min: 50, label: "مقبول" }, { min: 0, label: "ضعيف" }],
  subjects: ["اللغة العربية"]
};

// تحويل الأرقام العربية إلى إنجليزية وتوحيد رقم الجوال إلى 05XXXXXXXX
export function normPhone(v) {
  let s = String(v || "").replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[۰-۹]/g, d => "۰۱۲۳۴۵۶۷۸۹".indexOf(d)).replace(/[^\d+]/g, "");
  s = s.replace(/^\+/, "").replace(/^00/, "");
  if (/^(970|972)5\d{8}$/.test(s)) s = "0" + s.slice(3);
  if (/^5\d{8}$/.test(s)) s = "0" + s;
  return /^05\d{8}$/.test(s) ? s : null;
}
export const phoneEmail = p => p + "@phone.mrmas.school";

// قوة كلمة المرور: تعيد سبب الرفض، أو نصًا فارغًا إن كانت مقبولة. حسابات المعلمين والإدارة أطول
export const PW_MIN = staff => (staff ? 10 : 8);
export function weakPw(pw, phone, staff) {
  const n = PW_MIN(staff), p = String(pw || ""), low = p.toLowerCase(), dig = p.replace(/\D/g, "");
  if (p.length < n) return `كلمة المرور قصيرة: ${n} أحرف أو أرقام على الأقل.`;
  if (phone && dig.length >= 7 && (phone.includes(dig) || dig.includes(phone.slice(1)))) return "لا تستعمل رقم جوالك كلمة مرور.";
  const step = [...p].slice(1).map((c, i) => c.charCodeAt(0) - p.charCodeAt(i));
  const seq = step.every(d => d === step[0]) && Math.abs(step[0]) <= 1, same = new Set(low).size < 4;
  if (seq || same || /^(12345678|87654321|01234567|password|qwerty|admin|abcd1234|1234abcd|11223344|12341234)/.test(low)) return "كلمة المرور سهلة التخمين. اختر غيرها.";
  return "";
}
// اقتراح عشوائي بحروف وأرقام لا تتشابه
export function genPw(staff) {
  const A = staff ? "abcdefghjkmnpqrstuvwxyz23456789" : "0123456789", n = staff ? 12 : 8;
  for (;;) { const s = [...crypto.getRandomValues(new Uint32Array(n))].map(x => A[x % A.length]).join(""); if (!weakPw(s, "", staff)) return s; }
}

/* القراءة السريعة: النسخة المحفوظة في الجهاز أولًا، والتحقق من الموقع في الخلفية.
   إن اختلفت بيانات الحساب أو الطلاب أُعيد تحميل الصفحة مرة واحدة. الصلاحيات نفسها في قواعد الحماية */
async function quick(cache, net, sig) {
  let c = null; try { c = await cache(); } catch (e) {} if (!c) return net();
  net().then(n => { if (!sig || sig(n) === sig(c)) return; const K = "mrmas.rl", t = Number(sessionStorage.getItem(K)) || 0; if (Date.now() - t < 15000) return; sessionStorage.setItem(K, Date.now()); location.reload(); }).catch(() => {});
  return c;
}
let _site = null;
export async function getSite(force, fast) {
  if (_site && !force) return _site;
  try {
    const R = doc(db, "settings", "site"), s = await (fast ? quick(async () => { const d = await getDocFromCache(R); return d.exists() ? d : null; }, () => getDoc(R)) : getDoc(R));
    _site = s.exists() ? { ...DEFAULT_SITE, ...s.data(), _exists: true } : { ...DEFAULT_SITE, _exists: false };
  } catch (e) { _site = { ...DEFAULT_SITE, _exists: false, _error: true }; }
  return _site;
}

// دخول الضيف (المشرف بلا حساب) يخص صفحة إدارة المسابقة فقط؛ في باقي الصفحات يُعامَل كزائر ويُخرَج
export function authReady() {
  return new Promise(res => { const u = onAuthStateChanged(auth, x => {
    u(); if (x && x.isAnonymous && !/arud-live-host/.test(location.pathname)) { signOut(auth).catch(() => {}); who.set(null); return res(null); } if (!x) who.set(null); res(x); }); });
}

export async function getMe(uid, fast) {
  const R = doc(db, "users", uid), V = s => (s.exists() ? { id: s.id, ...s.data() } : null), net = async () => V(await getDoc(R));
  return fast ? quick(async () => V(await getDocFromCache(R)), net, m => JSON.stringify(m && [m.role, m.status, m.name, m.email, m.emailOk, m.phoneOk, m.phone, m.subject, m.grades, m.subs, m.schools, m.reqOn])) : net();
}

export async function myStudents(uid, fast) {
  const q = query(collection(db, "students"), where("ownerUid", "==", uid));
  const V = r => r.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (a.name > b.name ? 1 : -1)), net = async () => V(await getDocs(q));
  return fast ? quick(async () => { const L = V(await getDocsFromCache(q)); return L.length ? L : null; }, net, L => JSON.stringify(L.map(s => [s.id, s.status, s.name, s.grade, s.section, s.school, s.gender]))) : net();
}

const KEY = "mrmas.sid";
// ما يظهر في الترويسة قبل اكتمال التحقق من الدخول (السكربت القصير بعد الترويسة)
export const who = { get: () => { try { return JSON.parse(localStorage.getItem("mrmas.who") || "null"); } catch (e) { return null; } },
  set: v => { try { v ? localStorage.setItem("mrmas.who", JSON.stringify(v)) : localStorage.removeItem("mrmas.who"); } catch (e) {} } };
export const activeSid = { get: () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } },
  set: v => { try { v ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY); } catch (e) {} } };

export function errAr(e) {
  const c = (e && e.code) || "";
  const m = {
    "auth/invalid-credential": "رقم الجوال أو كلمة المرور غير صحيحة.",
    "auth/wrong-password": "كلمة المرور غير صحيحة.",
    "auth/user-not-found": "لا يوجد حساب بهذا الرقم.",
    "auth/email-already-in-use": "هذا الرقم مسجّل من قبل. سجّل الدخول، ثم أضف الطالب من صفحة حسابك.",
    "auth/weak-password": "كلمة المرور قصيرة: 8 أحرف أو أرقام على الأقل.",
    "auth/too-many-requests": "محاولات كثيرة. انتظر قليلًا ثم حاول مجددًا.",
    "auth/network-request-failed": "تعذّر الاتصال بالإنترنت.",
    "auth/requires-recent-login": "سجّل الخروج ثم الدخول من جديد، ثم أعد المحاولة.",
    "permission-denied": "لا تملك صلاحية لهذه العملية."
  };
  return m[c] || ("حدث خطأ: " + (c || (e && e.message) || "غير معروف"));
}

// الاسم الأول فقط: يُعرض للعموم في التحديات والمسابقات (لوحة الترتيب والدردشة وقائمة اللاعبين)
export const firstName = s => (String(s == null ? "" : s).trim().split(/\s+/)[0] || "").slice(0, 40);
export const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* ===== الاختبارات ===== */
export const MODES = { max: "الأعلى", last: "الأخيرة", avg: "المتوسط" };
export const toDate = t => (t ? (t.toDate ? t.toDate() : new Date(t)) : null);
export function quizState(q, now = new Date()) {
  if (!q.open) return { open: false, why: "الاختبار مغلق حاليًا." };
  const a = toDate(q.openAt), b = toDate(q.closeAt);
  if (a && now < a) return { open: false, why: "يُفتح الاختبار في " + fmtDate(a) + "." };
  if (b && now > b) return { open: false, why: "انتهى موعد الاختبار في " + fmtDate(b) + "." };
  return { open: true };
}
export const fmtDate = d => d ? d.toLocaleString("ar-EG-u-nu-latn", { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" }) : "";
export const r2 = n => Math.round(n * 100) / 100;
// الدرجة المعتمدة من مجموعة محاولات مسلَّمة حسب الطريقة
export function finalScore(atts, mode) {
  const s = atts.filter(a => a.status === "submitted" && a.max > 0);
  if (!s.length) return null;
  if (mode === "avg") { const v = s.reduce((t, a) => t + a.score / a.max, 0) / s.length; return { ratio: v, score: r2(v * s[0].max), max: s[0].max, n: s.length }; }
  const pick = mode === "last"
    ? [...s].sort((x, y) => (toDate(y.submittedAt) || 0) - (toDate(x.submittedAt) || 0))[0]
    : s.reduce((b, a) => (a.score / a.max > b.score / b.max ? a : b));
  return { ratio: pick.score / pick.max, score: r2(pick.score), max: pick.max, n: s.length };
}
// الدرجة المحتسبة: محوّلة إلى درجة الاحتساب، أو كما هي
export const weighted = (fs, q) => (fs && q.counted ? (q.asIs ? r2(fs.score) : r2(fs.ratio * (Number(q.weight) || 0))) : null);
export const wMax = (q, fs) => (q.asIs ? ((fs && fs.max) || q.max || "") : q.weight);
// مواد المعلم: subs خريطة «المادة ← صفوفها» لمن يدرّس أكثر من مادة، وغيره subject وgrades. الصيغة نفسها في قواعد الحماية (subHas)
export const subsOf = u => u.subs || (u.subject ? { [u.subject]: u.grades || [] } : {});
// أسماء مواده، والأساسية أولًا
export const subNames = u => Object.keys(subsOf(u)).sort((a, b) => (b === u.subject) - (a === u.subject) || a.localeCompare(b, "ar"));
export const teaches = (u, s, g) => (subsOf(u)[s] || []).includes(Number(g));
// حقول الحساب من خريطة المواد: مادة واحدة تُحفظ بالصيغة البسيطة
export const subFields = (m, main) => { const K = Object.keys(m), n = a => [...new Set(a.map(Number))].sort((x, y) => x - y); return { subject: main, grades: n(K.flatMap(k => m[k])), subs: K.length > 1 ? Object.fromEntries(K.map(k => [k, n(m[k])])) : null }; };
// الاختبار المحتسب موجّه لشعب محددة (classes). الصيغة نفسها في assets/classes.js وقواعد الحماية
export const inClasses = (q, s) => (q.classes || []).some(k => ["a", s.gender || "-"].some(x => k === [s.grade, s.section, x, s.school || ""].join("__")));
// لمن يظهر الاختبار: المحتسب الإلكتروني لشعبه، وغيره بحسب أرقام الشعب
export const quizFor = (q, s) => (q.counted && Array.isArray(q.classes) ? inClasses(q, s) : !Array.isArray(q.sections) || !q.sections.length || q.sections.map(Number).includes(Number(s.section)));
export const countLabel = q => (!q.counted ? "تدريبي" : q.asIs ? "محتسب بدرجته" : "محتسب من " + q.weight);
export const DEFAULT_SCALE = [{ min: 90, label: "ممتاز" }, { min: 80, label: "جيد جدًا" }, { min: 70, label: "جيد" }, { min: 50, label: "مقبول" }, { min: 0, label: "ضعيف" }];
export function gradeLabel(ratio, scale) {
  if (ratio == null || isNaN(ratio)) return "";
  const p = ratio * 100, sc = [...(scale && scale.length ? scale : DEFAULT_SCALE)].sort((a, b) => b.min - a.min);
  return (sc.find(x => p >= x.min - 1e-9) || sc[sc.length - 1]).label;
}
export const minAr = n => n == 1 ? "دقيقة واحدة" : n == 2 ? "دقيقتان" : (n >= 3 && n <= 10 ? n + " دقائق" : n + " دقيقة");
export const outOf = (a, b) => `${a} من ${b}`;

/* ===== عداد الزوار ===== */
// يُحسب الزائر مرة واحدة في اليوم من كل جهاز، ولا يُخزَّن عنه أي شيء سوى زيادة العدد
export const dayKey = (d = new Date()) => d.toLocaleDateString("en-CA");
export async function countVisit() {
  try {
    const k = dayKey(); if (localStorage.getItem("mrmasV") === k) return;
    localStorage.setItem("mrmasV", k);
    await Promise.all([setDoc(doc(db, "visits", k), { count: increment(1) }, { merge: true }), setDoc(doc(db, "visits", "total"), { count: increment(1) }, { merge: true })]);
  } catch (e) {}
}

/* ===== الدروس والإنجاز ===== */
export const KINDS = { study: "📘 المادة التعليمية", images: "🖼️ صور", video: "🎬 فيديو يوتيوب", quiz: "📝 الاختبار", link: "🔗 رابط" };
// معرّف فيديو يوتيوب من أي صيغة رابط (watch، youtu.be، shorts، embed، live)
export const ytId = u => { const m = String(u || "").match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/|v\/)|youtu\.be\/)([\w-]{11})/); return m ? m[1] : ""; };
export const pageKey = u => { const y = ytId(u); if (y) return "yt/" + y; u = String(u || "").replace(/^https?:\/\/[^/]+/, "").replace(/^\/+/, "").replace(/#.*$/, ""); const g = u.match(/^view\.html\?g=([\w-]+)/); return g ? "view.html?g=" + g[1] : u.replace(/\?.*$/, ""); };
export const mkey = u => pageKey(u).replace(/[^a-zA-Z0-9]/g, "_");
export async function getLessons(filter) {
  const r = await getDocs(collection(db, "lessons"));
  return r.docs.map(d => ({ id: d.id, ...d.data() }))
    .filter(l => !filter || ((!filter.grade || l.grade == filter.grade) && (!filter.subject || l.subject === filter.subject)))
    .sort(lessonCmp);
}
// ترتيب الدروس: الصف، ثم المادة، ثم الفصل، ثم تاريخ بدايتها في الخطة الفصلية، ثم الترتيب اليدوي
const planT = l => { const d = l.plannedFrom && toDate(l.plannedFrom); return d && !isNaN(d) ? d.getTime() : null; };
export function lessonCmp(a, b) {
  const base = a.grade - b.grade || (a.subject > b.subject ? 1 : a.subject < b.subject ? -1 : 0) || (a.term || 1) - (b.term || 1);
  if (base) return base;
  const ta = planT(a), tb = planT(b);
  if (ta !== null && tb !== null && ta !== tb) return ta - tb;
  return (a.order || 0) - (b.order || 0);
}
export const trackable = m => m && (m.kind === "study" || m.kind === "quiz" || m.kind === "images" || (m.kind === "video" && m.count !== false)) && m.url;
// نسبة إنجاز طالب في مجموعة دروس
export function progressOf(lessons, done) {
  done = done || {};
  const mats = lessons.filter(l => l.visible !== false).flatMap(l => (l.materials || []).filter(trackable));
  const n = mats.filter(m => done[mkey(m.url)]).length;
  return { total: mats.length, done: n, pct: mats.length ? Math.round(n / mats.length * 100) : 0 };
}
export async function getProgress(sid) {
  try { const s = await getDoc(doc(db, "progress", sid)); return s.exists() ? s.data() : null; } catch (e) { return null; }
}
// مؤشر المنهاج: المخطط حتى اليوم مقابل ما دُرِّس
export function planStatus(lessons, now = new Date()) {
  const planned = lessons.filter(l => l.plannedTo && toDate(l.plannedTo) < now).length;
  const taught = lessons.filter(l => l.taughtAt).length, total = lessons.length;
  const diff = taught - planned;
  const label = !total ? "" : diff > 0 ? `متقدّم بـ ${diff} ${diff === 1 ? "درس" : "دروس"}` : diff < 0 ? `متأخّر بـ ${-diff} ${diff === -1 ? "درس" : "دروس"}` : "في الموعد";
  return { planned, taught, total, diff, label, cls: diff < 0 ? "blocked" : "active", pct: total ? Math.round(taught / total * 100) : 0, ppct: total ? Math.round(planned / total * 100) : 0 };
}
export const fmtDay = d => (d = toDate(d)) ? d.toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "long" }) : "";

/* ===== الصور ===== */
// ضغط صورة من الجهاز وحفظها في قاعدة البيانات (بلا تكلفة)
export function compressImage(file, maxDim = 1600, maxBytes = 700000) {
  return new Promise((res, rej) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      let w = img.naturalWidth, h = img.naturalHeight, dim = maxDim, q = 0.82, data;
      for (let k = 0; k < 8; k++) {
        const sc = Math.min(1, dim / Math.max(w, h)), c = document.createElement("canvas");
        c.width = Math.round(w * sc); c.height = Math.round(h * sc);
        const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
        data = c.toDataURL("image/jpeg", q);
        if (data.length <= maxBytes) return res({ data, w: c.width, h: c.height });
        if (q > 0.6) q -= 0.1; else dim = Math.round(dim * 0.8);
      }
      rej(new Error("الصورة كبيرة جدًا ولم يمكن ضغطها."));
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error("تعذّر قراءة الصورة: " + file.name)); };
    img.src = url;
  });
}
const _media = {};
// تحويل روابط مشاركة Google Drive إلى رابط صورة مباشر
export function imageUrl(u) {
  u = String(u || "").trim();
  const m = u.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:[^#]*&)?id=|thumbnail\?(?:[^#]*&)?id=)([\w-]{20,})/) || u.match(/docs\.google\.com\/[^?#]*\/d\/([\w-]{20,})/);
  return m ? "https://drive.google.com/thumbnail?id=" + m[1] + "&sz=w2000" : u;
}
export async function mediaSrc(src) {
  if (!String(src).startsWith("media:")) return imageUrl(src);
  const id = src.slice(6);
  if (!_media[id]) _media[id] = getDoc(doc(db, "media", id)).then(d => (d.exists() ? d.data().data : ""));
  return _media[id];
}
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/* ===== تقارير الأداء ===== */
export const inRange = (t, from, to) => { t = toDate(t); return !!t && (!from || t >= from) && (!to || t <= to); };
// بناء لقطة تقرير لطالب: الاختبارات الرسمية، المتوسط العام، مقارنة بالصف، الإنجاز، الفروع
export function buildReport({ stu, quizzes, attsByQuiz, lessons, progByStudent, roster, scale, from, to }) {
  const branchOf = {};
  lessons.forEach(l => (l.materials || []).forEach(m => { if (m.url) branchOf[pageKey(m.url)] = l.category || "عام"; }));
  const official = [], br = {};
  let sS = 0, sM = 0;
  const classRatios = {}; // studentId -> {sum, max}
  quizzes.filter(q => q.counted && (quizFor(q, stu) || (attsByQuiz[q.id] || []).some(a => a.studentId === stu.id))).forEach(q => {
    const atts = (attsByQuiz[q.id] || []).filter(a => a.status === "submitted" && inRange(a.submittedAt, from, to));
    const by = {}; atts.forEach(a => (by[a.studentId] = by[a.studentId] || []).push(a));
    const per = roster.map(s => ({ s, fs: finalScore(by[s.id] || [], q.scoreMode) })).filter(x => x.fs);
    if (!per.length) return;
    per.forEach(({ s, fs }) => { const c = classRatios[s.id] = classRatios[s.id] || { sum: 0, max: 0 }; const mx = Number(wMax(q, fs)) || 0; c.sum += Number(weighted(fs, q)) || 0; c.max += mx; });
    const classPct = Math.round(per.reduce((t, x) => t + x.fs.ratio, 0) / per.length * 100);
    const mine = per.find(x => x.s.id === stu.id);
    const branch = (q.branch || "").trim() || (q.type === "manual" ? "اختبارات عامة" : (branchOf[pageKey(q.page)] || "اختبارات عامة"));
    const row = { title: q.title, type: q.type === "manual" ? "ورقي" : "إلكتروني", branch, classPct, date: Math.max(...atts.map(a => (toDate(a.submittedAt) || 0) - 0)) };
    if (mine) {
      const w = weighted(mine.fs, q), mx = Number(wMax(q, mine.fs)) || 0;
      Object.assign(row, { score: w, max: mx, pct: Math.round(mine.fs.ratio * 100), label: gradeLabel(mine.fs.ratio, scale) });
      sS += Number(w) || 0; sM += mx;
      (br[branch] = br[branch] || { sum: 0, n: 0, cls: 0 }); br[branch].sum += mine.fs.ratio; br[branch].n++; br[branch].cls += classPct / 100;
    } else Object.assign(row, { score: null, max: Number(wMax(q, null)) || q.max || "", label: "لم يُقدَّم" });
    official.push(row);
  });
  official.sort((a, b) => a.date - b.date);
  const cl = Object.values(classRatios).filter(c => c.max > 0).map(c => c.sum / c.max);
  const overall = sM ? { score: r2(sS), max: r2(sM), pct: Math.round(sS / sM * 100), label: gradeLabel(sS / sM, scale), classPct: cl.length ? Math.round(cl.reduce((a, b) => a + b, 0) / cl.length * 100) : null } : null;
  const vis = lessons.filter(l => l.visible !== false);
  const mp = progressOf(vis, (progByStudent[stu.id] || {}).done);
  const allP = roster.map(s => progressOf(vis, (progByStudent[s.id] || {}).done).pct);
  const progress = mp.total ? { ...mp, classPct: allP.length ? Math.round(allP.reduce((a, b) => a + b, 0) / allP.length) : null } : null;
  const branches = Object.entries(br).map(([name, b]) => ({ name, pct: Math.round(b.sum / b.n * 100), classPct: Math.round(b.cls / b.n * 100), n: b.n }))
    .sort((a, b) => b.pct - a.pct);
  return { official, overall, progress, branches };
}
export const REPORT_PARTS = { official: "الاختبارات الرسمية والتقدير العام", compare: "المقارنة بمتوسط الصف", progress: "نسبة الإنجاز في المواد", branches: "نقاط القوة والضعف حسب الفرع" };
// نص طلب جاهز للذكاء الاصطناعي (بلا أسماء)
export function aiPromptStudent(r) {
  const d = r.data, L = [];
  L.push(`أنت مساعد لمعلم ${r.subject} في مدرسة فلسطينية. حلّل أداء طالب في ${gradeNameOf(r.grade)} خلال الفترة ${fmtDayY(r.from)} – ${fmtDayY(r.to)}، ثم اكتب ملاحظة المعلم لولي الأمر.`);
  L.push("", "البيانات:");
  if (d.official.length) { L.push("الاختبارات الرسمية:"); d.official.forEach(o => L.push(`- ${o.title} (${o.type}، فرع ${o.branch}): ${o.score == null ? "لم يُقدَّم" : `${o.score} من ${o.max} (${o.pct}%)`}، متوسط الصف ${o.classPct}%`)); }
  if (d.overall) L.push(`المجموع: ${d.overall.score} من ${d.overall.max} (${d.overall.pct}%، ${d.overall.label})، متوسط الصف ${d.overall.classPct}%`);
  if (d.progress) L.push(`نسبة الإنجاز في المواد التعليمية على الموقع: ${d.progress.pct}% (${d.progress.done} من ${d.progress.total})، ومتوسط الصف ${d.progress.classPct}%`);
  if (d.branches.length) { L.push("الأداء حسب الفرع:"); d.branches.forEach(b => L.push(`- ${b.name}: ${b.pct}% (متوسط الصف ${b.classPct}%)`)); }
  L.push("", "المطلوب: ملاحظة واحدة بالعربية الفصحى السهلة، من 4 إلى 6 جمل، موجّهة إلى ولي الأمر بنبرة مشجّعة وصادقة: ابدأ بنقطة قوة حقيقية، ثم حدّد بوضوح ما يحتاج إلى تحسين، ثم قدّم توصيتين عمليتين يمكن تطبيقهما في البيت. لا تذكر أرقامًا كثيرة، ولا تخترع معلومات غير موجودة في البيانات. اكتب الملاحظة فقط دون مقدمة.");
  return L.join("\n");
}
const gradeNameOf = g => "الصف " + (GRADES[g - 1] || g);
export const fmtDayY = d => (d = toDate(d)) ? d.toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "long", year: "numeric" }) : "";
