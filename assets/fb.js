// اتصال الموقع بـ Firebase + أدوات مشتركة – MR.MAS
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, updatePassword, reauthenticateWithCredential, EmailAuthProvider } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, updateDoc, addDoc, deleteDoc, collection, query, where, getDocs, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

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
export const db = getFirestore(app);
export { initializeApp, getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, updatePassword, reauthenticateWithCredential, EmailAuthProvider,
  doc, getDoc, setDoc, updateDoc, addDoc, deleteDoc, collection, query, where, getDocs, serverTimestamp };

export const GRADES = ["الأول","الثاني","الثالث","الرابع","الخامس","السادس","السابع","الثامن","التاسع","العاشر","الحادي عشر","الثاني عشر"];
export const gradeName = g => "الصف " + (GRADES[g - 1] || g);

export const DEFAULT_SITE = {
  guestAccess: true,       // السماح للزوار بتصفح المواد
  autoApprove: true,       // قبول الحسابات تلقائيًا
  smsVerify: false,        // التحقق برسالة (غير متاح حاليًا)
  sections: 10,            // عدد الشعب
  schools: ["مدرسة السرايا الثانوية"],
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

let _site = null;
export async function getSite(force) {
  if (_site && !force) return _site;
  try {
    const s = await getDoc(doc(db, "settings", "site"));
    _site = s.exists() ? { ...DEFAULT_SITE, ...s.data(), _exists: true } : { ...DEFAULT_SITE, _exists: false };
  } catch (e) { _site = { ...DEFAULT_SITE, _exists: false, _error: true }; }
  return _site;
}

export function authReady() {
  return new Promise(res => { const u = onAuthStateChanged(auth, x => { u(); res(x); }); });
}

export async function getMe(uid) {
  const s = await getDoc(doc(db, "users", uid));
  return s.exists() ? { id: s.id, ...s.data() } : null;
}

export async function myStudents(uid) {
  const q = query(collection(db, "students"), where("ownerUid", "==", uid));
  const r = await getDocs(q);
  return r.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (a.name > b.name ? 1 : -1));
}

const KEY = "mrmas.sid";
export const activeSid = { get: () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } },
  set: v => { try { v ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY); } catch (e) {} } };

export function errAr(e) {
  const c = (e && e.code) || "";
  const m = {
    "auth/invalid-credential": "رقم الجوال أو كلمة المرور غير صحيحة.",
    "auth/wrong-password": "كلمة المرور غير صحيحة.",
    "auth/user-not-found": "لا يوجد حساب بهذا الرقم.",
    "auth/email-already-in-use": "هذا الرقم مسجّل من قبل. سجّل الدخول، ثم أضف الطالب من صفحة حسابك.",
    "auth/weak-password": "كلمة المرور قصيرة: 6 أحرف أو أرقام على الأقل.",
    "auth/too-many-requests": "محاولات كثيرة. انتظر قليلًا ثم حاول مجددًا.",
    "auth/network-request-failed": "تعذّر الاتصال بالإنترنت.",
    "auth/requires-recent-login": "سجّل الخروج ثم الدخول من جديد، ثم أعد المحاولة.",
    "permission-denied": "لا تملك صلاحية لهذه العملية."
  };
  return m[c] || ("حدث خطأ: " + (c || (e && e.message) || "غير معروف"));
}

export const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
