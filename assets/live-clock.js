// ساعة موحّدة وحالة الاتصال في المسابقة المباشرة – MR.MAS
// يضبط كل جهاز ساعته على ساعة الخادم (live/{code}/clk/{uid})، فيظهر السؤال في اللحظة نفسها على كل الأجهزة
import { db, doc, setDoc, getDoc, serverTimestamp } from "./fb.js";

// q: g اتصال قوي · y اتصال متوسط · r اتصال ضعيف · "" لم يُقس بعد (وصف للاتصال لا للطالب)
export const NET = { off: 0, rtt: 0, q: "", n: 0 };
export const NETQ = { g: ["🟢", "اتصال قوي"], y: ["🟡", "اتصال متوسط"], r: ["🔴", "اتصال ضعيف"] };
export const qOf = rtt => rtt < 450 ? "g" : rtt < 1200 ? "y" : "r";
const subs = new Set();
export function onNet(f) { subs.add(f); f(NET); return () => subs.delete(f); }
export const now = () => Date.now() + NET.off;

let T = null, S = [];
const med = a => { const b = [...a].sort((x, y) => x - y); return b[Math.floor(b.length / 2)]; };
// قياسات سريعة في البداية (كل 4 ثوانٍ) ثم كل 20 ثانية
export function clockStart(code, uid, root = "live") {
  if (T || !code || !uid) return; let k = 0;
  const one = async () => {
    const r = doc(db, root, code, "clk", uid), t0 = Date.now();
    try {
      await setDoc(r, { at: serverTimestamp() }); const t1 = Date.now();
      const d = await getDoc(r), at = d.exists() && d.data().at && d.data().at.toMillis ? d.data().at.toMillis() : 0;
      if (at) { S.push({ rtt: t1 - t0, off: at - (t0 + t1) / 2 }); S = S.slice(-5); }
    } catch (e) { S.push({ rtt: 5000, off: NET.off }); S = S.slice(-5); }
    if (S.length) {
      const best = S.reduce((a, b) => (b.rtt < a.rtt ? b : a)); NET.off = Math.round(best.off);
      NET.rtt = Math.round(med(S.map(x => x.rtt))); NET.q = qOf(NET.rtt); NET.n++;
      subs.forEach(f => { try { f(NET); } catch (e) {} });
    }
    T = setTimeout(one, ++k < 4 ? 4000 : 20000);
  };
  one();
}

/**
 * عدّ تنازلي متزامن ينتهي عند qAt (وقت الخادم)، ثم done() عند qAt نفسه.
 * n: أقصى عدد ثوانٍ يُعرض؛ قبل ذلك يبقى «استعدوا!». onCd() عند بدء الأرقام.
 */
export function syncCount(box, qAt, n, countdown, { onCd, done } = {}) {
  const r = qAt - now(); let cd = null, t1 = 0, t2 = 0;
  if (r <= 150) { if (box) box.innerHTML = ""; done && done(); return { stop() {} }; }
  const k = Math.max(0, Math.min(n || 0, Math.floor(r / 1000)));
  if (k > 0) t1 = setTimeout(() => { onCd && onCd(); cd = countdown(box, k, () => {}); }, r - k * 1000);
  t2 = setTimeout(() => { done && done(); }, r);
  return { stop() { clearTimeout(t1); clearTimeout(t2); cd && cd.stop(); } };
}

// الثواني المتبقية من السؤال حسب الموعد الموحّد
export const qLeft = L => L.qAt ? Math.max(0, Math.round((L.qAt + L.qTime * 1000 - now()) / 1000)) : null;
