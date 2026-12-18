// المسابقات المباشرة المجدولة – MR.MAS
// زر عائم في الصفحة الرئيسية وصفحة الحساب، فيه اسم المسابقة وموعدها وعدّ تنازلي.
// يظهر للطالب المستهدف فقط (الصف والشعبة والجنس)، ويتحول قبل الموعد بـ5 دقائق إلى «ادخل الآن».
import { db, auth, doc, getDoc, setDoc, deleteDoc, collection, query, where, getDocs, serverTimestamp } from "./fb.js";
import { onSnapshot } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const ST = ["scheduled", "lobby", "wheel", "spin", "ready", "question", "reveal", "cancelled"];
const SOON = 5 * 6e4, DAY = 864e5;
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const LS = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } };
export const fdt = ms => new Date(ms).toLocaleString("ar-EG-u-nu-latn", { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" });
const PAGE = "/ar10/arud-live.html";

const forStu = (L, stu) => Number(L.grade) === Number(stu.grade)
  && (!L.section || Number(L.section) === Number(stu.section))
  && (!L.school || L.school === stu.school)
  && (L.gender === "all" || !L.gender || L.gender === stu.gender);
const keep = (L, now) => L.status === "cancelled" ? (L.startMs || 0) > now - 12 * 36e5
  : L.status === "scheduled" ? (L.startMs || 0) > now - DAY && L.startMs < now + 45 * DAY : true;
export const stateOf = (L, now = Date.now()) => L.status === "cancelled" ? "cx" : L.status === "scheduled" ? (L.startMs - now <= SOON ? "now" : "wait") : L.status === "lobby" ? "now" : "run";
const pick = list => list.map(x => ({ ...x }));
const ORDER = { now: 0, run: 1, wait: 2, cx: 3 };
const sortL = a => a.sort((x, y) => ORDER[stateOf(x)] - ORDER[stateOf(y)] || (x.startMs || 0) - (y.startMs || 0));
export const linkOf = L => L.showCode !== false || L.status !== "scheduled" ? `${PAGE}?c=${L.id}` : PAGE;

export async function fetchLive(stu) {
  if (!stu) return [];
  const now = Date.now();
  const r = await getDocs(query(collection(db, "live"), where("status", "in", ST)));
  const out = sortL(r.docs.map(d => ({ id: d.id, ...d.data() })).filter(L => forStu(L, stu) && keep(L, now)));
  await Promise.all(out.filter(L => L.status === "scheduled").map(async L => { try { L.going = (await getDoc(doc(db, "live", L.id, "rsvp", stu.id))).exists(); } catch (e) { L.going = false; } }));
  return out;
}

export async function rsvp(L, stu, on) {
  const r = doc(db, "live", L.id, "rsvp", stu.id);
  if (on) await setDoc(r, { uid: auth.currentUser.uid, sid: stu.id, name: stu.name, at: serverTimestamp() });
  else await deleteDoc(r);
  L.going = on;
}

export function ics(L) {
  const z = ms => new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  const url = location.origin + linkOf(L), t = String(L.title || "مسابقة مباشرة").replace(/[,;\\]/g, " ");
  const body = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//MR.MAS//live//AR", "BEGIN:VEVENT", `UID:live-${L.id}-${L.startMs}@mrmas.school`, `DTSTAMP:${z(Date.now())}`,
    `DTSTART:${z(L.startMs)}`, `DTEND:${z(L.startMs + 30 * 6e4)}`, `SUMMARY:🏆 ${t}`, `DESCRIPTION:${L.showCode !== false ? "رمز الدخول " + L.id + " – " : ""}${url}`, `URL:${url}`,
    "BEGIN:VALARM", "TRIGGER:-PT15M", "ACTION:DISPLAY", `DESCRIPTION:${t} بعد 15 دقيقة`, "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([body], { type: "text/calendar;charset=utf-8" })); a.download = "musabaqa-" + L.id + ".ics";
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

function cdText(ms, short) {
  const r = Math.max(0, ms - Date.now()), d = Math.floor(r / DAY), h = Math.floor(r / 36e5) % 24, m = Math.floor(r / 6e4) % 60, s = Math.floor(r / 1e3) % 60, p = n => String(n).padStart(2, "0");
  if (short) return d ? d + " يوم" : h ? `${h}:${p(m)}` : `${p(m)}:${p(s)}`;
  return (d ? `<span><b>${d}</b><small>يوم</small></span>` : "") + `<span><b>${p(h)}</b><small>ساعة</small></span><span><b>${p(m)}</b><small>دقيقة</small></span><span><b>${p(s)}</b><small>ثانية</small></span>`;
}

/* ---------- بطاقة «مسابقات قادمة» لصفحة الخطة ---------- */
export function planCard(list, stu) {
  const up = (list || []).filter(L => L.status === "scheduled" || L.status === "cancelled"); if (!up.length) return "";
  const f = stu && stu.gender === "f";
  return `<div class="card" id="livePlan"><h2 style="margin:0 0 10px">🏆 مسابقات مباشرة قادمة</h2>${up.map(L => `<div class="lp-i" data-lp="${L.id}">
    <div><b>${esc(L.title)}</b>${L.movedFrom ? ' <span class="pill pending">مؤجّلة</span>' : ""}${L.status === "cancelled" ? ' <span class="pill">أُلغيت</span>' : ""}<br><small>${fdt(L.startMs)}${L.showCode !== false ? " · الرمز " + L.id : ""}</small></div>
    ${L.status === "scheduled" ? `<div class="lp-b"><button type="button" class="btn sm ${L.going ? "" : "gold"}" data-lp-go>${L.going ? "✓ " + (f ? "ستحضرين" : "ستحضر") : "✋ سأحضر"}</button><button type="button" class="btn sm" data-lp-cal>📅 أضف إلى التقويم</button></div>` : ""}</div>`).join("")}</div>`;
}
export function bindPlan(root, list, stu) {
  const box = root.querySelector("#livePlan"); if (!box) return;
  box.onclick = async e => {
    const it = e.target.closest("[data-lp]"); if (!it) return; const L = list.find(x => x.id === it.dataset.lp); if (!L) return;
    if (e.target.closest("[data-lp-cal]")) ics(L);
    if (e.target.closest("[data-lp-go]")) { const b = e.target.closest("button"); b.disabled = true; try { await rsvp(L, stu, !L.going); } catch (er) { alert("تعذّر الحفظ، حاول مرة أخرى."); } box.outerHTML = planCard(list, stu); bindPlan(root, list, stu); }
  };
}

/* ---------- الزر العائم ---------- */
let CUR = null, LIST = [], unS = null, tmr = null;
function css() {
  if (document.getElementById("mas-lf-css")) return;
  const st = document.createElement("style"); st.id = "mas-lf-css";
  st.textContent = `
.lf{--c:#fff;--i:#0b2a5b;--m:#51607d;--l:#e3e8f2;--g:#c8940f;position:fixed;inset-inline-end:14px;bottom:18px;z-index:70;font-family:Cairo,sans-serif;text-align:right;direction:rtl}
.lf .card2{width:min(330px,calc(100vw - 28px));background:var(--c);color:var(--i);border:1px solid var(--l);border-top:4px solid var(--g);border-radius:18px;box-shadow:0 18px 44px rgba(6,20,50,.28);padding:12px 14px 14px;animation:lfIn .4s ease}
@keyframes lfIn{from{transform:translateY(30px) scale(.96);opacity:0}}
.lf .hd{display:flex;align-items:center;gap:8px;font-weight:800;font-size:14px;color:var(--g)}
.lf .hd .x{margin-inline-start:auto;background:none;border:0;color:var(--m);font:700 20px/1 Cairo;cursor:pointer;width:30px;height:30px;border-radius:50%}
.lf .hd .x:hover{background:rgba(0,0,0,.06)}
.lf .tt{font-weight:800;font-size:16.5px;margin:4px 0 0;line-height:1.5}
.lf .wh{font-size:13.5px;color:var(--m)}
.lf .pp{display:inline-block;padding:0 8px;border-radius:9px;background:rgba(229,72,77,.13);color:#c4373c;font-size:12px;font-weight:700}
.lf .cd{display:flex;gap:6px;justify-content:center;margin:10px 0 8px;direction:rtl}
.lf .cd span{flex:1;max-width:66px;text-align:center;padding:6px 2px;border-radius:12px;background:rgba(11,42,91,.06)}
.lf .cd b{display:block;font-size:22px;line-height:1.15;font-variant-numeric:tabular-nums}
.lf .cd small{font-size:11px;color:var(--m);font-weight:700}
.lf .cdx{text-align:center;font-size:13px;color:var(--m);margin:-2px 0 8px}
.lf .acts{display:flex;gap:8px}
.lf .acts>*{flex:1;display:inline-flex;justify-content:center;align-items:center;gap:6px;min-height:42px;border-radius:12px;border:1.5px solid var(--l);background:none;color:var(--i);font:700 14px Cairo;cursor:pointer;text-decoration:none}
.lf .acts .go{background:linear-gradient(135deg,#f0b92e,#c8940f);border:0;color:#2a1c00}
.lf .acts .on{background:rgba(29,122,67,.12);border-color:rgba(29,122,67,.4);color:#1d7a43}
.lf .acts .big{font-size:16px;min-height:48px}
.lf.now .card2{border-top-color:#1d7a43}
.lf.now .go{animation:lfP 1.4s ease-in-out infinite}
@keyframes lfP{0%,100%{box-shadow:0 0 0 0 rgba(240,185,46,.7)}50%{box-shadow:0 0 0 10px rgba(240,185,46,0)}}
.lf .mini{position:relative;width:64px;height:64px;border-radius:50%;border:0;cursor:pointer;background:linear-gradient(135deg,#0b2a5b,#1b4a94);color:#fff;box-shadow:0 10px 26px rgba(6,20,50,.35);display:grid;place-items:center;padding:0;animation:lfIn .35s ease}
.lf .mini i{font-style:normal;font-size:26px;line-height:1;margin-top:-6px}
.lf .mini small{position:absolute;bottom:-8px;inset-inline:0;margin:auto;width:max-content;padding:1px 8px;border-radius:9px;background:#f0b92e;color:#2a1c00;font:800 11.5px/18px Cairo;font-variant-numeric:tabular-nums}
.lf.now .mini{animation:lfP 1.4s ease-in-out infinite;background:linear-gradient(135deg,#1d7a43,#2fa35e)}
.lf .more{display:block;text-align:center;font-size:12.5px;color:var(--m);margin-top:8px}
.lf{bottom:calc(18px + env(safe-area-inset-bottom,0px))}@media (max-width:900px){body:has(.bnav) .lf{bottom:calc(84px + env(safe-area-inset-bottom,0px))}body.has-lf .nt-t{bottom:170px}}
@media print{.lf{display:none!important}}
:root[data-theme=dark] .lf{--c:#13203d;--i:#eef2fb;--m:#a9b6d3;--l:#2b3b60}
:root[data-theme=dark] .lf .cd span{background:rgba(255,255,255,.06)}
@media (prefers-color-scheme:dark){:root:not([data-theme=light]) .lf{--c:#13203d;--i:#eef2fb;--m:#a9b6d3;--l:#2b3b60}:root:not([data-theme=light]) .lf .cd span{background:rgba(255,255,255,.06)}}
@media (prefers-reduced-motion:reduce){.lf *{animation:none!important}}`;
  document.head.appendChild(st);
}
const minKey = L => "masLfMin_" + L.id + "_" + (L.startMs || 0) + "_" + stateOf(L);
const cxKey = L => "masLfCx_" + L.id;

function draw() {
  let w = document.getElementById("masLf");
  const vis = LIST.filter(L => !(L.status === "cancelled" && LS(cxKey(L))));
  const L = vis[0];
  if (!L) { if (w) w.remove(); document.body.classList.remove("has-lf"); return; }
  if (!w) { w = document.createElement("div"); w.id = "masLf"; document.body.appendChild(w); w.addEventListener("click", onClick); }
  document.body.classList.add("has-lf");
  const st = stateOf(L), f = CUR.gender === "f", mini = st !== "cx" && LS(minKey(L)) === "1";
  w.className = "lf " + st; w.dataset.id = L.id; w.setAttribute("role", "region"); w.setAttribute("aria-label", "مسابقة مباشرة");
  if (mini) { w.innerHTML = `<button type="button" class="mini" data-a="open" aria-label="${esc(L.title)} – اضغط لعرض التفاصيل"><i>🏆</i><small>${st === "now" ? "الآن" : st === "run" ? "جارية" : cdText(L.startMs, 1)}</small></button>`; return; }
  const code = L.showCode !== false || st !== "wait" ? `<br>رمز الدخول: <b dir="ltr" style="letter-spacing:2px">${L.id}</b>` : "";
  let mid = "", acts = "";
  if (st === "cx") { mid = `<p class="cdx">أُلغيت هذه المسابقة. ${f ? "سيُعلمكِ" : "سيُعلمك"} المعلم بالموعد الجديد إن وُجد.</p>`; }
  else if (st === "wait") {
    mid = `<div class="cd" data-cd>${cdText(L.startMs)}</div>`;
    acts = `<button type="button" class="${L.going ? "on" : ""}" data-a="go">${L.going ? "✓ " + (f ? "ستحضرين" : "ستحضر") : "✋ سأحضر"}</button><button type="button" data-a="cal">📅 ذكّرني</button>`;
  } else if (st === "now") {
    mid = `<p class="cdx">${L.status === "lobby" ? "غرفة الانتظار مفتوحة الآن" : "تبدأ خلال دقائق"} <span data-cd>${L.status === "scheduled" ? cdText(L.startMs, 1) : ""}</span></p>`;
    acts = `<a class="go big" href="${esc(linkOf(L))}">${f ? "ادخلي" : "ادخل"} الآن ←</a>`;
  } else { mid = `<p class="cdx">المسابقة جارية الآن</p>`; acts = `<a class="go" href="${esc(linkOf(L))}">${f ? "عودي" : "عُد"} إلى المسابقة ←</a>`; }
  w.innerHTML = `<div class="card2"><div class="hd"><span>🏆 مسابقة مباشرة</span><button type="button" class="x" data-a="${st === "cx" ? "dismiss" : "min"}" aria-label="${st === "cx" ? "إغلاق" : "تصغير"}">${st === "cx" ? "×" : "–"}</button></div>
    <div class="tt">${esc(L.title)}</div><div class="wh">${st === "run" ? "" : fdt(L.startMs)} ${L.movedFrom && st !== "cx" ? '<span class="pp">مؤجّلة</span>' : ""}${st === "cx" ? '<span class="pp">أُلغيت</span>' : ""}${st === "cx" ? "" : code}</div>
    ${mid}${acts ? `<div class="acts">${acts}</div>` : ""}${vis.length > 1 ? `<span class="more">و${vis.length - 1} ${vis.length === 2 ? "مسابقة أخرى" : "مسابقات أخرى"} في صفحة «الخطة»</span>` : ""}</div>`;
}
async function onClick(e) {
  const b = e.target.closest("[data-a]"); if (!b) return; const L = LIST.find(x => x.id === this.dataset.id); if (!L) return;
  const a = b.dataset.a;
  if (a === "min") LS(minKey(L), "1");
  else if (a === "open") LS(minKey(L), null);
  else if (a === "dismiss") LS(cxKey(L), "1");
  else if (a === "cal") return ics(L);
  else if (a === "go") { b.disabled = true; try { await rsvp(L, CUR, !L.going); } catch (er) { b.disabled = false; return alert("تعذّر الحفظ، حاول مرة أخرى."); } }
  draw();
}
let lastSt = {};
function tick() {
  if (!LIST.length) return;
  const changed = LIST.some(L => lastSt[L.id] !== stateOf(L)); LIST.forEach(L => lastSt[L.id] = stateOf(L));
  if (changed) { sortL(LIST); draw(); return; }
  const w = document.getElementById("masLf"); if (!w) return; const L = LIST.find(x => x.id === w.dataset.id); if (!L || L.status !== "scheduled") return;
  const c = w.querySelector("[data-cd]"), m = w.querySelector(".mini small");
  if (c) c.innerHTML = c.classList.contains("cd") ? cdText(L.startMs) : cdText(L.startMs, 1);
  if (m && stateOf(L) === "wait") m.textContent = cdText(L.startMs, 1);
}

export async function startFab(stu, first) {
  if (!stu || stu.status !== "active") return;
  if (CUR && CUR.id === stu.id && unS) return;
  CUR = stu; css(); if (unS) unS();
  if (first) { LIST = first.map(x => ({ ...x })); draw(); }
  const going = {}; LIST.forEach(L => going[L.id] = L.going);
  unS = onSnapshot(query(collection(db, "live"), where("status", "in", ST)), async s => {
    const now = Date.now();
    const nx = sortL(s.docs.map(d => ({ id: d.id, ...d.data() })).filter(L => forStu(L, stu) && keep(L, now)));
    LIST.forEach(L => going[L.id] = L.going);
    await Promise.all(nx.filter(L => L.status === "scheduled" && going[L.id] === undefined).map(async L => { try { going[L.id] = (await getDoc(doc(db, "live", L.id, "rsvp", stu.id))).exists(); } catch (e) { going[L.id] = false; } }));
    nx.forEach(L => L.going = !!going[L.id]); LIST = nx; draw();
  }, () => {});
  clearInterval(tmr); tmr = setInterval(tick, 1000);
}
