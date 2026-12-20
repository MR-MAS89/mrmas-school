// مسابقة بخطة محمّلة – MR.MAS
// تُحسب خطة التحدي كاملة عند إنشائه (ترتيب الأسئلة، دورات العجلة، مواعيد كل سؤال)، فيعرض كل جهاز
// ما يجب أن يظهر الآن حسب ساعة الخادم، ويحسب النتائج من الإجابات المحفوظة؛ فلا يحتاج التحدي إلى جهاز يديره.
import { db, firstName, doc, getDoc, getDocs, collection } from "./fb.js";
import { onSnapshot } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { isRight, rightText, PTS } from "./arud-game.js";
import { now } from "./live-clock.js";

// الأزمنة بالثواني: تمهيد قبل أول سؤال، العجلة (ثانيتان ثم دوران)، العدّ التنازلي، عرض الإجابة
export const PLAN_T = { lead: 5, w: 7, cd: 3, r: 7 };
export const tms = t => (t && t.toMillis ? t.toMillis() : +t || 0);
export const slot = L => L.plan.w + L.plan.cd + L.qTime + L.plan.r;
export const qStart = (L, r) => tms(L.t0) + (L.plan.lead + r * slot(L) + L.plan.w + L.plan.cd) * 1000;
export const qEnd = (L, r) => qStart(L, r) + L.qTime * 1000;
export const planEnd = L => tms(L.t0) + (L.plan.lead + L.rounds * slot(L)) * 1000;
export const isPlan = L => !!(L && L.plan && L.t0 && ["plan", "end"].includes(L.status));
const r2 = x => Math.round(x * 100) / 100;
export const isOff = p => !!(p && p.seen && p.seen.toMillis && now() - p.seen.toMillis() > 45000);

// خطة جديدة عند الإنشاء: ترتيب عشوائي للأسئلة ودورات عجلة عشوائية
export function makePlan(n) {
  const order = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  const sp = order.map(() => { const p = .35 + Math.random() * .5; return { dir: Math.random() < .5 ? -1 : 1, turns: 3 + Math.round(p * 5), jit: Math.round((Math.random() - .5) * 100) / 100 }; });
  return { ...PLAN_T, order, sp };
}

// المتسابقون وفرقهم (توزيع ثابت حسب وقت الدخول، فيتطابق على كل الأجهزة)
export function parts(L, players) {
  const a = players.filter(p => p.game === L.game && !p.kicked && !p.spect);
  if (L.mode === "teams" && (L.teams || []).length) [...a].sort((x, y) => (tms(x.joinedAt) - tms(y.joinedAt)) || (x.sid < y.sid ? -1 : 1)).forEach((p, i) => { p.team = i % L.teams.length; });
  return a;
}

// حساب النتائج بالطريقة نفسها التي يصحّح بها المعلم
export function score(L, players, rd) {
  const pl = parts(L, players), st = {}; pl.forEach(p => st[p.sid] = { score: 0, cs: 0, streak: 0, last: null, team: p.team });
  let done = 0, rv = null;
  for (let k = 0; k < L.rounds; k++) {
    const d = rd[k]; if (!d) break; const q = d.q, pts = (L.pts || PTS)[q.l], t0 = qStart(L, k); let okN = 0, aN = 0;
    pl.forEach(p => {
      const a = d.ans[p.sid], s = st[p.sid], ok = !!a && isRight(q, a.ans); let gain = 0, fire = false, sp = 0;
      if (a) aN++;
      if (p.present) {
        if (ok) { okN++; const dt = (tms(a.at) - t0) / 1000; sp = L.speed ? r2((L.speedV || 1) * Math.max(0, Math.min(1, 1 - dt / L.qTime))) : 0; gain = pts + sp; s.streak++; if (L.streak && s.streak % (L.streakN || 3) === 0) { gain += 1; fire = true; } s.cs = r2(s.cs + pts); }
        else s.streak = 0;
      }
      s.score = r2(s.score + gain); s.last = { round: k, ok, gain: r2(gain), base: ok ? pts : 0, sp, fire, skipped: false, answered: !!a, ans: a ? a.ans : null };
    });
    rv = { round: k, txt: rightText(q), e: q.e, ok: okN, n: aN, total: pl.filter(p => p.present).length, skipped: false };
    done = k + 1;
  }
  const sorted = pl.filter(p => p.present).sort((x, y) => st[y.sid].score - st[x.sid].score); let rk = 0, prev = null;
  sorted.forEach((p, i) => { const s = st[p.sid].score; if (s !== prev) { rk = i + 1; prev = s; } st[p.sid].rank = rk; st[p.sid].of = sorted.length; });
  const board = sorted.slice(0, L.top5 ? 5 : 50).map(p => ({ n: firstName(p.name) + (isOff(p) ? " · 📡 غير متصل" : ""), s: st[p.sid].score, f: p.gender === "f", a: p.av || "" }));
  const teamScores = L.mode === "teams" ? (L.teams || []).map((t, i) => { const m = sorted.filter(p => p.team === i); return { n: t, s: m.length ? Math.round(m.reduce((a, p) => a + st[p.sid].score, 0) / m.length * 10) / 10 : 0, c: m.length }; }) : [];
  return { done, rv, board, teamScores, st };
}

// ما يجب أن يظهر الآن، بصيغة وثيقة المسابقة التي تعرضها الصفحات
export function virt(L, sc, t = now()) {
  const P0 = L.plan, S = slot(L), n = L.rounds, ord = P0.order, e = (t - tms(L.t0)) / 1000 - P0.lead;
  let r = Math.floor(e / S), x = e - r * S, status;
  if (e < 0) { r = 0; x = -1; }
  if (r >= n || L.status === "end") { r = n - 1; status = sc.done >= n ? "end" : "reveal"; x = S; }
  else status = x < 2 ? "wheel" : x < P0.w ? "spin" : x < P0.w + P0.cd ? "count" : x < P0.w + P0.cd + L.qTime ? "question" : "reveal";
  const pick = ord[r], prev = ord.slice(0, r), before = [...Array(n).keys()].filter(i => !prev.includes(i)), fin = ["reveal", "end"].includes(status);
  const sp = P0.sp[r] || {};
  return { ...L, status, round: r, pick, left: fin ? before.filter(i => i !== pick) : before,
    spinK: before.indexOf(pick), spinDir: sp.dir, spinTurns: sp.turns, spinJit: sp.jit, spinDur: (P0.w - 2) * 1000 - 200,
    qAt: qStart(L, r), cdN: P0.cd, startedAt: null, auto: true, paused: false,
    board: sc.board, teamScores: sc.teamScores, rv: sc.rv && sc.rv.round === r ? sc.rv : null, _x: x };
}

// المتحكم: يتابع المتسابقين ويجلب إجابات كل سؤال بعد انتهاء وقته ويُبلغ الصفحة عند كل تغيّر
export function planner(code, onChange, root = "chal") {
  const C = { base: null, players: [], rd: {}, fly: {}, sc: { done: 0, board: [], teamScores: [], rv: null, st: {} }, V: null, key: "", un: null };
  const load = async k => {
    if (C.rd[k] || C.fly[k]) return; C.fly[k] = 1;
    try {
      const [ks, as] = await Promise.all([getDoc(doc(db, root, code, "rk", String(k))), getDocs(collection(db, root, code, "ra", String(k), "a"))]);
      if (ks.exists()) { const ans = {}; as.docs.forEach(d => ans[d.id] = d.data()); C.rd[k] = { q: ks.data().q, ans }; C.sc = score(C.base, C.players, C.rd); }
    } catch (e) {}
    setTimeout(() => { C.fly[k] = 0; }, C.rd[k] ? 0 : 2000);
  };
  C.watch = () => { if (C.un) return; C.un = onSnapshot(collection(db, root, code, "players"), s => { C.players = s.docs.map(d => ({ sid: d.id, id: d.id, ...d.data() })); if (C.base && C.base.t0) C.sc = score(C.base, C.players, C.rd); C.tick(true); }, () => {}); };
  C.setBase = L => { C.base = L; if (L && L.plan) C.watch(); C.tick(true); };
  C.tick = force => {
    const L = C.base; if (!isPlan(L)) { C.V = null; return; }
    const t = now(); for (let k = 0; k < L.rounds; k++) if (t >= qEnd(L, k) + 1200) load(k);
    C.V = virt(L, C.sc, t); const k = `${C.V.status}_${C.V.round}_${C.sc.done}_${C.players.length}`;
    if (force || k !== C.key) { C.key = k; onChange(C.V); }
  };
  C.mine = sid => C.sc.st[sid] || null;
  setInterval(() => C.tick(false), 250);
  return C;
}
