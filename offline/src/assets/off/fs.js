// نسخة بدون إنترنت: بديل محلي لقاعدة البيانات (Firestore) يعمل مع خادم اللابتوب.
// كل كتابة تُرسَل للخادم كسجل عمليات مرتّب، وكل جهاز يعيد تطبيق السجل نفسه فيصل إلى الحالة نفسها.
const API = "/api";
const DB = {};                 // path -> data (مخزّنة كما في السجل)
let V = 0, OFF = 0, ready = null, timer = null;
const LIS = new Set();

/* ---------- الوقت: يُوحَّد على ساعة اللابتوب ---------- */
class Timestamp {
  constructor(ms) { this._ms = ms; }
  toMillis() { return this._ms - OFF; }           // بتوقيت هذا الجهاز
  toDate() { return new Date(this.toMillis()); }
  get seconds() { return Math.floor(this.toMillis() / 1000); }
  static now() { return new Timestamp(Date.now() + OFF); }
  static fromMillis(ms) { return new Timestamp(ms + OFF); }
  static fromDate(d) { return new Timestamp(d.getTime() + OFF); }
}
export { Timestamp };
const rev = v => { if (v && typeof v === "object") { if ("__ts" in v) return new Timestamp(v.__ts); if (Array.isArray(v)) return v.map(rev); const o = {}; for (const k in v) o[k] = rev(v[k]); return o; } return v; };
const enc = v => {
  if (v && v.__st) return { __st: 1 };
  if (v instanceof Timestamp) return { __ts: v._ms };
  if (v && typeof v === "object" && !Array.isArray(v) && (v.__au || v.__ar)) return v;
  if (v && typeof v === "object") { if (Array.isArray(v)) return v.map(enc); const o = {}; for (const k in v) if (v[k] !== undefined) o[k] = enc(v[k]); return o; }
  return v;
};
const fixTs = (v, t) => { if (v && typeof v === "object") { if (v.__st) return { __ts: t }; if (Array.isArray(v)) return v.map(x => fixTs(x, t)); const o = {}; for (const k in v) o[k] = fixTs(v[k], t); return o; } return v; };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/* ---------- تطبيق العمليات (حتمي ومتطابق في كل الأجهزة) ---------- */
function applyOp(op, t) {
  const p = op.p, d = op.d ? fixTs(op.d, t) : null;
  if (op.k === "del") { delete DB[p]; return; }
  if (op.k === "set") { DB[p] = op.m && DB[p] ? { ...DB[p], ...plain(d, DB[p]) } : plain(d, {}); return; }
  if (op.k === "upd") { if (!DB[p]) return; DB[p] = { ...DB[p], ...plain(d, DB[p]) }; }
}
function plain(d, cur) {
  const o = {};
  for (const k in d) {
    const x = d[k];
    if (x && x.__au) { const a = Array.isArray(cur[k]) ? [...cur[k]] : []; x.__au.forEach(y => { if (!a.some(z => same(z, y))) a.push(y); }); o[k] = a; }
    else if (x && x.__ar) { o[k] = (Array.isArray(cur[k]) ? cur[k] : []).filter(z => !x.__ar.some(y => same(z, y))); }
    else o[k] = x;
  }
  return o;
}

/* ---------- المزامنة مع الخادم ---------- */
let chain = Promise.resolve();
function sync() { chain = chain.then(doSync, doSync); return chain; }   // مزامنة واحدة في كل مرة (لا تكرار للعمليات)
async function doSync() {
  try {
    const t0 = Date.now(), r = await fetch(`${API}/sync?v=${V}`, { cache: "no-store" }), j = await r.json(), t1 = Date.now();
    if (j.reset) { location.reload(); return; }
    if (t1 - t0 < 1500) OFF = j.now - (t0 + t1) / 2;
    if (j.from === V && j.ops && j.ops.length) { j.ops.forEach(e => (e.o || []).forEach(op => applyOp(op, e.t))); V = j.v; notify(); }
    else if (j.from === V) V = j.v;
    online(true);
  } catch (e) { online(false); }
}
export function startSync() {
  if (!ready) ready = (async () => { for (let i = 0; i < 100; i++) { await sync(); if (lastOk) return; await new Promise(r => setTimeout(r, 800)); } })();
  if (!timer) timer = setInterval(sync, 700);
  return ready;
}
let lastOk = false;
function online(ok) {
  if (ok === lastOk) return; lastOk = ok;
  let b = document.getElementById("offNet");
  if (ok) { if (b) b.remove(); return; }
  if (!document.body) return;
  if (!b) { b = document.createElement("div"); b.id = "offNet"; b.setAttribute("style", "position:fixed;top:0;inset-inline:0;z-index:9999;background:#c4373c;color:#fff;text-align:center;font:700 14px Tahoma,sans-serif;padding:6px"); b.textContent = "⚠️ انقطع الاتصال بجهاز المعلم – تأكد أنك متصل بنفس الشبكة"; document.body.appendChild(b); }
}
async function write(ops) {
  await startSync();
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(`${API}/write`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(ops) });
      if (!r.ok) throw new Error("write " + r.status);
      const j = await r.json(); for (let k = 0; k < 20 && V < j.v; k++) await sync(); return;
    } catch (e) { await new Promise(r => setTimeout(r, 400)); }
  }
  throw Object.assign(new Error("تعذّر الاتصال بجهاز المعلم"), { code: "unavailable" });
}

/* ---------- واجهة شبيهة بـ Firestore ---------- */
export const db = { off: true };
export const getFirestore = () => db;
const rid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
export function doc(a, ...p) {
  if (a && a.coll && !p.length) { const id = rid(); return { path: a.path + "/" + id, id }; }
  if (a && a.coll) { const path = [a.path, ...p].join("/"); return { path, id: p[p.length - 1] }; }
  const path = p.join("/"); return { path, id: p[p.length - 1] };
}
export const collection = (a, ...p) => ({ path: (a && a.coll ? [a.path, ...p] : p).join("/"), coll: true });
export const where = (f, op, v) => ({ w: 1, f, op, v });
export const orderBy = (f, dir) => ({ ob: f, dir: dir || "asc" });
export const limit = n => ({ lim: n });
export const query = (c, ...c2) => ({ path: c.path, coll: true, w: c2.filter(x => x.w), ob: c2.find(x => x.ob), lim: c2.find(x => x.lim) });
export const serverTimestamp = () => ({ __st: 1 });
export const arrayUnion = (...v) => ({ __au: enc(v) });
export const arrayRemove = (...v) => ({ __ar: enc(v) });
export const increment = n => n; // غير مستخدم في المسابقة

const val = x => x instanceof Timestamp ? x._ms : (x && x.__ts) ? x.__ts : x;
function snap(path, d) { return { id: path.split("/").pop(), ref: { path, id: path.split("/").pop() }, exists: () => d !== undefined, data: () => d === undefined ? undefined : rev(d) }; }
function list(q) {
  const pre = q.path + "/";
  let out = Object.keys(DB).filter(k => k.startsWith(pre) && !k.slice(pre.length).includes("/")).filter(k => (q.w || []).every(w => {
    const x = DB[k][w.f];
    if (w.op === "in") return w.v.some(v => same(v, x));
    if (w.op === "array-contains") return Array.isArray(x) && x.some(v => same(v, w.v));
    if (w.op === "!=") return !same(x, w.v);
    if (w.op === ">") return val(x) > w.v; if (w.op === "<") return val(x) < w.v; if (w.op === ">=") return val(x) >= w.v; if (w.op === "<=") return val(x) <= w.v;
    return same(x, w.v);
  })).map(k => snap(k, DB[k]));
  if (q.ob) out.sort((a, b) => { const x = val(DB[a.ref.path][q.ob.ob]), y = val(DB[b.ref.path][q.ob.ob]); return (x > y ? 1 : x < y ? -1 : 0) * (q.ob.dir === "desc" ? -1 : 1); });
  if (q.lim) out = out.slice(0, q.lim.lim);
  return out;
}
export async function getDoc(r) { await startSync(); return snap(r.path, DB[r.path]); }
export async function getDocs(q) { await startSync(); const docs = list(q); return { docs, size: docs.length, empty: !docs.length, forEach: f => docs.forEach(f) }; }
export async function setDoc(r, d, o) { await write([{ k: "set", p: r.path, d: enc(d), m: !!(o && o.merge) }]); }
export async function addDoc(c, d) { const r = doc(c); await setDoc(r, d); return r; }
export async function updateDoc(r, d) { await startSync(); if (!DB[r.path]) throw Object.assign(new Error("not-found"), { code: "not-found" }); await write([{ k: "upd", p: r.path, d: enc(d) }]); }
export async function deleteDoc(r) { await write([{ k: "del", p: r.path }]); }
export function writeBatch() {
  const ops = [];
  return { set(r, d, o) { ops.push({ k: "set", p: r.path, d: enc(d), m: !!(o && o.merge) }); return this; }, update(r, d) { ops.push({ k: "upd", p: r.path, d: enc(d) }); return this; }, delete(r) { ops.push({ k: "del", p: r.path }); return this; },
    async commit() { if (ops.length) await write(ops); } };
}
export function onSnapshot(r, cb, err) {
  let last = null, ids = new Set();
  const f = () => {
    if (r.coll) {
      const docs = list(r), s = JSON.stringify(docs.map(x => [x.id, DB[x.ref.path]]));
      if (s === last) return; last = s;
      const ch = docs.filter(x => !ids.has(x.id)).map(x => ({ type: "added", doc: x })); ids = new Set(docs.map(x => x.id));
      cb({ docs, size: docs.length, empty: !docs.length, forEach: g => docs.forEach(g), docChanges: () => ch });
    } else { const d = DB[r.path], s = JSON.stringify(d === undefined ? null : d); if (s === last) return; last = s; cb(snap(r.path, d)); }
  };
  LIS.add(f); startSync().then(f);
  return () => LIS.delete(f);
}
function notify() { LIS.forEach(f => { try { f(); } catch (e) { console.error(e); } }); }
export function allDocs(prefix) { return Object.keys(DB).filter(k => k.startsWith(prefix)).map(k => ({ path: k, ...rev(DB[k]) })); }
