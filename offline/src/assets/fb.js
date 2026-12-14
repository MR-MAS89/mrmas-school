// نسخة بدون إنترنت من fb.js: لا حسابات ولا Firebase.
// المعلم = من يفتح لوحة المعلم على اللابتوب، والطالب يكتب اسمه مرة واحدة على جواله.
import { db, doc, getDoc as _getDoc, setDoc, updateDoc, deleteDoc, addDoc, collection, query, where, getDocs, serverTimestamp, startSync, Timestamp } from "./off/fs.js";
export { db, doc, setDoc, updateDoc, deleteDoc, addDoc, collection, query, where, getDocs, serverTimestamp, Timestamp };

window.MRMAS_OFFLINE = true;
const LS = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } };

// عنوان دخول الطلاب (عنوان اللابتوب على الشبكة المحلية)
try {
  const r = await fetch("/api/info", { cache: "no-store" }), j = await r.json();
  const ip = (j.ips || [])[0], loc = /^(localhost|127\.)/.test(location.hostname);
  window.MRMAS_BASE = ip ? `http://${ip}:${j.port}` : location.origin; window.MRMAS_IPS = j.ips || []; window.MRMAS_PORT = j.port;
  window.MRMAS_NOIP = !ip && loc;   // لم يُعرف عنوان الجهاز على الشبكة (يحدث أحيانًا في أندرويد)
} catch (e) { window.MRMAS_BASE = location.origin; }
await startSync();

// هوية الجهاز
let uid = LS("offUid"); if (!uid) { uid = "d" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); LS("offUid", uid); }
const isHost = /arud-live-host/.test(location.pathname);
export const auth = { currentUser: { uid, isAnonymous: false } };
export const authReady = async () => ({ uid, isAnonymous: false });
export const getSite = async () => ({ offline: true });
export async function getMe() { return isHost ? { id: uid, role: "teacher", status: "active", name: "المعلم", grades: [10], subject: "arabic" } : null; }
export const activeSid = { get: () => LS("offSid"), set: v => LS("offSid", v) };
export const toDate = v => v && v.toDate ? v.toDate() : v ? new Date(v) : null;

// في هذه النسخة: أي اختبار يُعدّ مفعّلًا لتُحفظ نتيجة الطالب على جهاز المعلم
export async function getDoc(r) {
  const s = await _getDoc(r);
  if (!s.exists() && /^quizzes\//.test(r.path)) return { id: r.id, exists: () => true, data: () => ({ open: true, attempts: 0, title: "المسابقة المباشرة" }) };
  return s;
}

// الطالب: اسمه وجنسه يُكتبان مرة واحدة على جواله
export async function myStudents() {
  let s = null; try { s = JSON.parse(LS("offStu") || "null"); } catch (e) {}
  if (!s || !s.name) s = await askName();
  return [{ id: "s_" + uid, name: s.name, gender: s.gender, grade: 10, section: 0, status: "active", school: "", phone: "" }];
}
export function changeName() { LS("offStu", null); location.reload(); }
function askName() {
  return new Promise(res => {
    const w = document.createElement("div");
    w.setAttribute("style", "position:fixed;inset:0;z-index:9998;background:rgba(7,9,26,.6);display:grid;place-items:center;padding:16px;direction:rtl;font-family:Cairo,Tahoma,sans-serif");
    w.innerHTML = `<form style="background:#fff;color:#1f2a2e;border-radius:22px;padding:22px;max-width:380px;width:100%;text-align:center;box-shadow:0 20px 50px rgba(0,0,0,.3)">
      <img src="/logo.png" alt="MR.MAS" style="height:70px"><h2 style="margin:6px 0 4px;color:#1d6b5a">أهلًا بك في المسابقة</h2>
      <p style="margin:0 0 12px;color:#5c6b70">اكتب اسمك كما سيظهر في لوحة الترتيب</p>
      <input name="n" maxlength="40" required autocomplete="name" placeholder="الاسم الثنائي" style="width:100%;box-sizing:border-box;font:700 18px Tahoma,sans-serif;padding:12px;border:2px solid #d9e2e0;border-radius:14px;text-align:center">
      <div style="display:flex;gap:10px;margin:12px 0"><label style="flex:1;border:2px solid #d9e2e0;border-radius:14px;padding:10px;cursor:pointer;font-weight:700"><input type="radio" name="g" value="m" checked> 🧑‍🎓 طالب</label><label style="flex:1;border:2px solid #d9e2e0;border-radius:14px;padding:10px;cursor:pointer;font-weight:700"><input type="radio" name="g" value="f"> 👩‍🎓 طالبة</label></div>
      <p class="e" style="color:#c4373c;min-height:1.2em;margin:0 0 6px"></p>
      <button style="width:100%;font:800 18px Tahoma,sans-serif;padding:12px;border:0;border-radius:14px;background:#b4601a;color:#fff;cursor:pointer">متابعة</button></form>`;
    document.body.appendChild(w);
    const f = w.querySelector("form"); setTimeout(() => f.n.focus(), 50);
    f.onsubmit = e => { e.preventDefault(); const n = f.n.value.trim().replace(/\s+/g, " "); if (n.length < 2) { f.querySelector(".e").textContent = "اكتب اسمك أولًا"; return; }
      const s = { name: n, gender: f.g.value }; LS("offStu", JSON.stringify(s)); w.remove(); res(s); };
  });
}
