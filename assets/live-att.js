// الحضور في المسابقة المباشرة: رموز الأدوار وألوانها، وقائمة الحضور مرتبة حسب الأهمية، وعدّ الزوار – MR.MAS
// L.att = { uid: { n: الاسم, r: الدور, d: الوصف } } يكتبه جهاز المعلم · live/{code}/aud/{uid} نبض الزوار
import { db, doc, setDoc, collection, serverTimestamp } from "./fb.js";
import { icon } from "./icons.js";
import { onSnapshot } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// t: المعلم منشئ المسابقة · p: مدير المدرسة · s: مشرف · u: متسابق · v: زائر
export const ROLES = {
  t: { ic: "teacher", w: "المعلم", o: 0 },
  p: { ic: "school", w: "المدير", o: 1 },
  s: { ic: "shield", w: "مشرف", o: 2 },
  u: { ic: "user", w: "متسابق", o: 3 },
  v: { ic: "eye", w: "زائر", o: 4 }
};
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

let cssDone = false;
export function attCss() {
  if (cssDone) return; cssDone = true;
  const st = document.createElement("style");
  st.textContent = `
:root{--rl-t:#8a6400;--rl-p:#b0277f;--rl-s:#0e7c99;--rl-u:var(--tx);--rl-v:var(--mu)}
:root[data-theme=dark]{--rl-t:#f0b92e;--rl-p:#ff7ae0;--rl-s:#2ee6ff}
@media (prefers-color-scheme:dark){:root:not([data-theme=light]){--rl-t:#f0b92e;--rl-p:#ff7ae0;--rl-s:#2ee6ff}}
.rl-t{color:var(--rl-t)!important}.rl-p{color:var(--rl-p)!important}.rl-s{color:var(--rl-s)!important}.rl-u{color:var(--rl-u)!important}.rl-v{color:var(--rl-v)!important}
.rn{display:inline-flex;align-items:center;gap:4px;font-weight:800}.rn .ic{flex:none}
.att{display:flex;flex-direction:column;gap:6px;text-align:start}
.att .ar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;line-height:1.4}
.att .nm{font-weight:700;color:var(--tx)}
.att .bd{display:inline-flex;align-items:center;gap:4px;font-size:.78rem;font-weight:800;padding:1px 9px;border-radius:99px;border:1.5px solid currentColor;background:var(--card)}
.att .ds{flex-basis:100%;font-size:.82rem;color:var(--mu);margin-top:-4px}
.att .sm{font-size:.88rem;color:var(--mu)}
.lcd{margin:10px auto 4px;text-align:center}.lcd .lt{font-weight:800;color:var(--mu);font-size:.95rem}
.lcd .lx{display:flex;gap:8px;justify-content:center;direction:ltr;margin-top:4px}
.lcd .lx>div{min-width:64px;padding:6px 4px;border-radius:14px;background:var(--pr2);border:1.5px solid var(--bd)}
.lcd .lx b{display:block;font-size:1.9rem;line-height:1.1;color:var(--pr);font-variant-numeric:tabular-nums}.lcd .lx small{font-weight:700;color:var(--mu);font-size:.8rem}
.lcd.now b{color:var(--ok)}`;
  document.head.appendChild(st);
}

// اسم ملوّن بأيقونة دوره (للدردشة)
export function roleName(name, r) { const R = ROLES[r] || ROLES.u; return `<span class="rn rl-${ROLES[r] ? r : "u"}">${icon(R.ic, "", 15)}${esc(name)}</span>`; }

// دور كاتب الرسالة: من دوره في الدردشة، ومن خريطة الحضور للمشرفين (مدير/مشرف)
export function msgRole(L, m) {
  if (m.role === "host") return "t";
  if (m.role === "sup") { const a = (L.att || {})[m.uid]; return a && ROLES[a.r] ? a.r : "s"; }
  if (m.role === "viewer") return "v";
  return "u";
}

/**
 * قائمة الحضور: المعلم ← المدير ← المشرفون ← (عدد المتسابقين) ← الزوار
 * opt: { players: عدد المتسابقين الحاضرين, here: معرّفات المتصلين الآن (من نبض الزوار والمشرفين) }
 */
export function attHTML(L, opt = {}) {
  attCss();
  const rows = [], A = L.att || {}, sups = L.sups || [];
  const here = opt.here ? new Set(opt.here) : null, own = L.owner || L.hostUid;
  // صاحب المسابقة أولًا؛ وإن سلّم الإدارة لمشرف يظهر المشرف «يدير المسابقة الآن»
  rows.push({ n: L.hostName || "المعلم", r: "t", d: L.hostDesc || "منشئ المسابقة" });
  if (L.hostUid && L.hostUid !== own && A[L.hostUid]) rows.push({ n: A[L.hostUid].n, r: ROLES[A[L.hostUid].r] ? A[L.hostUid].r : "s", d: "يدير المسابقة الآن" });
  sups.filter(u => u !== L.hostUid && u !== own && (!here || here.has(u))).forEach(u => { const a = A[u]; if (a) rows.push({ n: a.n, r: ROLES[a.r] ? a.r : "s", d: a.d || "" }); });
  const aud = here ? [...here].filter(u => !sups.includes(u) && u !== L.hostUid && u !== own).length : 0;
  rows.sort((a, b) => ROLES[a.r].o - ROLES[b.r].o);
  const badge = r => `<span class="bd rl-${r}">${icon(ROLES[r].ic, "", 13)}${ROLES[r].w}</span>`;
  let h = rows.map(x => `<div class="ar"><span class="nm">${esc(x.n)}</span>${badge(x.r)}${x.d ? `<span class="ds">${esc(x.d)}</span>` : ""}</div>`).join("");
  if (opt.players != null) h += `<div class="ar"><span class="nm">${opt.players}</span>${badge("u")}</div>`;
  if (aud) h += `<div class="ar"><span class="nm">${aud}</span>${badge("v")}<span class="sm">يتابعون الآن</span></div>`;
  return `<div class="att">${h}</div>`;
}

// نبض الزائر والمشرف كل 45 ثانية (دون اسم)، ومعرّفات المتصلين خلال آخر دقيقتين
export function audBeat(code, uid) {
  const beat = () => { if (!document.hidden) setDoc(doc(db, "live", code, "aud", uid), { at: serverTimestamp() }).catch(() => {}); };
  beat(); const t = setInterval(beat, 45000);
  document.addEventListener("visibilitychange", beat);
  return () => { clearInterval(t); document.removeEventListener("visibilitychange", beat); };
}
export function audHere(code, cb) {
  let docs = [];
  const calc = () => cb(docs.filter(d => d.at && d.at.toMillis && Date.now() - d.at.toMillis() < 120000).map(d => d.id));
  const un = onSnapshot(collection(db, "live", code, "aud"), s => { docs = s.docs.map(d => ({ id: d.id, ...d.data() })); calc(); }, () => {});
  const t = setInterval(calc, 30000);
  return () => { un(); clearInterval(t); };
}

// عدّاد غرفة الانتظار: إلى بدء التشغيل التلقائي، أو إلى الموعد الذي حدده المعلم، أو إلى موعد المسابقة المجدولة
export function lobbyTarget(L) {
  if (!L || L.status !== "lobby") return null;
  if (L.auto && L.autoAt) return { at: L.autoAt, lb: "تبدأ المسابقة تلقائيًا بعد", end: "تبدأ المسابقة الآن…" };
  if (L.goAt) return { at: L.goAt, lb: "موعد البدء بعد", end: "حان موعد البدء" };
  if (L.startMs && L.startMs > Date.now() - 6e4) return { at: L.startMs, lb: "موعد المسابقة بعد", end: "حان موعد المسابقة" };
  return null;
}
export function lobbyCd(box, L, endText) {
  if (!box) return; attCss(); const t = lobbyTarget(L);
  if (!t) { if (box.innerHTML) box.innerHTML = ""; return; }
  const r = Math.max(0, Math.ceil((t.at - Date.now()) / 1000)), m = Math.floor(r / 60), x = r % 60;
  box.innerHTML = r > 0 ? `<div class="lcd" role="timer" aria-live="off"><div class="lt">⏳ ${t.lb}</div><div class="lx"><div><b>${String(m).padStart(2, "0")}</b><small>دقيقة</small></div><div><b>${String(x).padStart(2, "0")}</b><small>ثانية</small></div></div></div>`
    : `<div class="lcd now"><div class="lt" style="color:var(--ok)">⏰ ${(endText && L.goAt && !L.auto) ? endText : t.end}</div></div>`;
}
