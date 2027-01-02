// التنبيهات داخل الموقع – MR.MAS
// مصدران: (1) سجلات notices التي تنشئها لوحة التحكم عند نشر مادة أو إظهار درس أو جدولة اختبار
//          (2) تنبيهات تُحسب عند الطالب: اختبار مفتوح الآن، وتذكير قبل الإغلاق بـ24 ساعة لمن لم يسلّم
// كل تنبيه يظهر للطالب الذي يخصه فقط: الصف نفسه، والشعبة إن حُدّدت شعب بعينها.
import { db, auth, collection, query, where, getDocs, toDate, quizState, quizFor } from "./fb.js";
import { fetchLive, startFab } from "./live-fab.js";
import "./site-fab.js";

const DAY = 864e5, KEEP = 21 * DAY;
const LS = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const P = {
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 8.5 3 8.5H3S6 15 6 8"/><path d="M10.3 20a1.9 1.9 0 0 0 3.4 0"/>',
  material: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/><path d="M12 7v6M9 10h6"/>',
  shown: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  quiz: '<rect x="3" y="4.5" width="18" height="16.5" rx="2.5"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/><path d="M8.5 15l2.2 2.2 4.8-4.7"/>',
  book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/><path d="M12 6.5v6M9.5 10l2.5 2.5 2.5-2.5"/>',
  reply: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8.5 9h7M8.5 12.2h4.5"/>',
  open: '<circle cx="12" cy="12" r="9.5"/><path d="M10 8.5l5.5 3.5-5.5 3.5z"/>',
  closing: '<circle cx="12" cy="13" r="8.5"/><path d="M12 8.5V13l3 2M9.5 2.5h5"/>',
  live: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>'
};
const svg = (k, c = "") => `<svg class="${c}" viewBox="0 0 24 24" aria-hidden="true">${P[k]}</svg>`;
const href = u => !u ? "" : /^https?:|^\//.test(u) ? u : "/" + u.replace(/^\.\//, "");
const when = d => {
  const s = (Date.now() - d) / 1000;
  if (s < 0) return d.toLocaleString("ar-EG-u-nu-latn", { weekday: "long", hour: "numeric", minute: "2-digit" });
  if (s < 3600) return "منذ " + Math.max(1, Math.round(s / 60)) + " دقيقة";
  if (s < 86400) return "منذ " + Math.round(s / 3600) + " ساعة";
  return d.toLocaleDateString("ar-EG-u-nu-latn", { weekday: "long", day: "numeric", month: "long" });
};
const fmt = d => d.toLocaleString("ar-EG-u-nu-latn", { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" });

// نص التنبيه بحسب نوعه وجنس الطالب
function textOf(n, f) {
  const t = `«${esc(n.title)}»`, q = /^اختبار/.test(n.title || "") ? t : "اختبار " + t;
  switch (n.kind) {
    case "material": return { h: "مادة تعليمية جديدة", b: `${n.text ? esc(n.text) + " – " : ""}درس ${t}` };
    case "book": return { h: "رزمة تعليمية جديدة", b: `${t}${n.text ? " – " + esc(n.text) : ""} في المكتبة` };
    case "shown": return { h: "درس متاح الآن", b: `${n.text ? esc(n.text) + " في " : ""}درس ${t}` };
    case "quiz": return { h: "موعد اختبار", b: `${q}${n.at ? " يُفتح " + fmt(n.at) : ""}` };
    case "reply": return { h: "ردّ جديد على تعليقك", b: `${esc(n.text)} ${n.g === "f" ? "ردّت" : "ردّ"} عليك في درس ${t}` };
    case "open": return { h: "اختبار مفتوح الآن", b: `${q} – ${f ? "ابدئي" : "ابدأ"} الحل` };
    case "live": return { h: n.text ? "تأجيل مسابقة مباشرة" : "مسابقة مباشرة قادمة", b: `${t} ${n.text ? "تأجّلت إلى" : "موعدها"} ${n.at ? fmt(n.at) : ""}` };
    case "liveSoon": return { h: "المسابقة بعد أقل من ساعة", b: `${t} تبدأ ${n.at ? fmt(n.at) : "قريبًا"} – ${f ? "استعدّي" : "استعدّ"}!` };
    case "liveOpen": return { h: "المسابقة مفتوحة الآن", b: `${t} – ${f ? "ادخلي" : "ادخل"} الآن` };
    case "liveCancel": return { h: "أُلغيت مسابقة", b: `أُلغيت ${t}` };
    case "closing": return { h: "تذكير قبل الإغلاق", b: `يُغلق ${q} ${n.at ? fmt(n.at) : "قريبًا"}، ولم ${f ? "تسلّميه" : "تسلّمه"} بعد` };
  }
  return { h: "تنبيه", b: t };
}

async function collect(stu) {
  const uid = auth.currentUser && auth.currentUser.uid, now = Date.now(), out = [];
  const forMe = x => quizFor(x.classes ? { ...x, counted: true } : x, stu);
  const [ns, qz, atts, rp] = await Promise.all([
    getDocs(query(collection(db, "notices"), where("grade", "==", Number(stu.grade)))).then(r => r.docs.map(d => ({ id: d.id, ...d.data() }))).catch(() => []),
    getDocs(query(collection(db, "quizzes"), where("grade", "==", Number(stu.grade)))).then(r => r.docs.map(d => ({ id: d.id, ...d.data() }))).catch(() => []),
    uid ? getDocs(query(collection(db, "attempts"), where("ownerUid", "==", uid))).then(r => r.docs.map(d => d.data()).filter(a => a.studentId === stu.id)).catch(() => []) : [],
    uid ? getDocs(query(collection(db, "comments"), where("toUid", "==", uid), where("hidden", "==", false))).then(r => r.docs.map(d => ({ id: d.id, ...d.data() }))).catch(() => []) : []]);
  rp.forEach(c => { const t = +(toDate(c.at) || 0); if (c.uid !== uid && now - t < KEEP) out.push({ id: "rp_" + c.id, kind: "reply", title: c.title, text: c.name, g: c.g, url: c.link + "#talk", t }); });
  const sent = new Set(atts.filter(a => a.status === "submitted").map(a => a.quizId));
  ns.forEach(n => {
    const t = toDate(n.createdAt) || new Date(0); if (now - t > KEEP || !forMe(n)) return;
    out.push({ id: n.id, kind: n.kind, title: n.title, text: n.text, url: n.url, at: toDate(n.at), t: +t });
  });
  qz.forEach(q => {
    if (q.type === "manual" || q.visible === false || !forMe(q) || sent.has(q.id) || !quizState(q).open) return;
    const a = toDate(q.openAt), c = toDate(q.closeAt), u = q.page || q.url;
    out.push({ id: "qo_" + q.id + "_" + (a ? +a : 0), kind: "open", title: q.title, url: u, t: a ? +a : now - DAY });
    if (c && c - now < DAY) out.push({ id: "qc_" + q.id + "_" + +c, kind: "closing", title: q.title, url: u, at: c, t: +c - DAY });
  });
  LIVE = await fetchLive(stu).catch(() => []);
  // التنبيهات للمسابقات الرسمية فقط؛ التحديات تظهر في الزر العائم وساحة التحديات
  LIVE.filter(L => !L.chal).forEach(L => {
    const u = L.showCode !== false || L.status !== "scheduled" ? "ar10/arud-live.html?c=" + L.id : "ar10/arud-live.html", c = toDate(L.createdAt) || new Date(now);
    if (L.status === "cancelled") return out.push({ id: "lvx_" + L.id, kind: "liveCancel", title: L.title, t: now - 6e4 });
    if (L.status === "scheduled") {
      out.push({ id: "lv_" + L.id + "_" + L.startMs, kind: "live", title: L.title, text: L.movedFrom ? "moved" : "", url: u, at: new Date(L.startMs), t: L.movedFrom ? now - 6e4 : +c });
      if (L.startMs - now < 36e5) out.push({ id: "lvs_" + L.id + "_" + L.startMs, kind: "liveSoon", title: L.title, url: u, at: new Date(L.startMs), t: L.startMs - 36e5 });
    } else if (L.status === "lobby") out.push({ id: "lvo_" + L.id + "_" + (L.game || 1), kind: "liveOpen", title: L.title, url: u, t: now });
  });
  return out.sort((x, y) => y.t - x.t).slice(0, 30);
}
let LIVE = [];

let CUR = null, LIST = [], booted = false;
const seenKey = () => "masNoteSeen_" + (CUR && CUR.id);
const seen = () => { try { return new Set(JSON.parse(LS(seenKey()) || "[]")); } catch (e) { return new Set(); } };
const markSeen = ids => { const s = seen(); ids.forEach(i => s.add(i)); LS(seenKey(), JSON.stringify([...s].slice(-200))); };

function css() {
  if (document.getElementById("mas-nt-css")) return;
  const st = document.createElement("style"); st.id = "mas-nt-css";
  st.textContent = `
.nt-w{position:relative;display:inline-flex}
.nt-w .nt-b{position:relative;display:inline-grid;place-items:center;width:38px;height:38px;padding:0;border-radius:50%;border:1.5px solid rgba(255,255,255,.35);background:none;color:#fff;opacity:1;cursor:pointer;transition:.15s}
.nt-w .nt-b:hover,.nt-w .nt-b[aria-expanded=true]{border-color:#f0b92e;color:#f0b92e}
.nt-b svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
.nt-b.ring svg{animation:ntR 1s ease 2}
@keyframes ntR{0%,100%{transform:rotate(0)}20%{transform:rotate(14deg)}40%{transform:rotate(-12deg)}60%{transform:rotate(7deg)}80%{transform:rotate(-4deg)}}
.nt-n{position:absolute;top:-3px;inset-inline-end:-3px;min-width:19px;height:19px;padding:0 5px;border-radius:10px;background:#e5484d;color:#fff;font:700 11.5px/19px Cairo,sans-serif;text-align:center;box-shadow:0 0 0 2px #0b2a5b}
.nt-w{align-items:center}.nt-p{font-weight:400;--c:#fff;--i:#0b2a5b;--m:#51607d;--l:#e3e8f2;--t:#f3f6fc;--g:#b07e00;position:absolute;top:calc(100% + 10px);inset-inline-end:-6px;width:min(370px,calc(100vw - 20px));max-height:min(480px,72vh);overflow:auto;background:var(--c);color:var(--i);border:1px solid var(--l);border-radius:16px;box-shadow:0 18px 40px rgba(6,20,50,.25);z-index:60;font-family:Cairo,sans-serif;text-align:right}
.nt-p[hidden]{display:none}
.nt-h{display:flex;justify-content:space-between;align-items:center;padding:12px 16px;border-bottom:1px solid var(--l);position:sticky;top:0;background:var(--c)}
.nt-h b{font-size:16px}.nt-w .nt-h button{background:none;border:0;border-radius:0;padding:0;opacity:1;color:var(--g);font:700 13px Cairo,sans-serif;cursor:pointer}
.nt-w .nt-i{display:flex;gap:11px;padding:12px 18px 12px 16px;border:0;border-bottom:1px solid var(--l);border-radius:0;opacity:1;text-decoration:none;color:inherit;position:relative;font-weight:400}
.nt-w .nt-i:hover{color:inherit;border-color:var(--l)}
.nt-i:last-child{border-bottom:0}.nt-i:hover{background:var(--t)}
.nt-i.u{background:var(--t)}.nt-i.u::before{content:"";position:absolute;inset-inline-start:6px;top:50%;width:6px;height:6px;margin-top:-3px;border-radius:50%;background:#e5484d}
.nt-ic{flex:0 0 36px;height:36px;border-radius:11px;display:grid;place-items:center;background:rgba(200,148,15,.14);color:var(--g)}
.nt-ic svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
.nt-ic.k-closing{background:rgba(229,72,77,.13);color:#c4373c}.nt-ic.k-open{background:rgba(29,122,67,.13);color:#1d7a43}
.nt-x{flex:1;min-width:0;font-size:14px;line-height:1.75}.nt-x b{display:block;font-size:14.5px}.nt-x small{color:var(--m);font-size:12.5px}
.nt-e{padding:28px 16px;text-align:center;color:var(--m);font-size:14.5px}
.nt-t{--c:#fff;--i:#0b2a5b;--m:#51607d;--l:#e3e8f2;--g:#b07e00;position:fixed;inset-inline:12px;bottom:18px;margin-inline:auto;max-width:430px;display:flex;gap:12px;align-items:flex-start;background:var(--c);color:var(--i);border:1px solid var(--l);border-inline-start:4px solid #f0b92e;border-radius:16px;padding:13px 14px;box-shadow:0 16px 40px rgba(6,20,50,.28);z-index:80;font-family:Cairo,sans-serif;text-align:right;animation:ntIn .35s ease}
@keyframes ntIn{from{transform:translateY(24px);opacity:0}}
.nt-t .nt-x a{color:var(--g);font-weight:700;text-decoration:none}
.nt-t .nt-c{background:none;border:0;color:var(--m);cursor:pointer;padding:2px;width:28px;height:28px;flex:0 0 28px}
.nt-t .nt-c svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round}
@media (max-width:760px){.nt-t{bottom:84px}.nt-p{position:fixed;top:64px;inset-inline:10px;width:auto}}
@media print{.nt-w,.nt-t{display:none!important}}
:root[data-theme=dark] .nt-p,:root[data-theme=dark] .nt-t{--c:#13203d;--i:#eef2fb;--m:#a9b6d3;--l:#2b3b60;--t:#1a2b52;--g:#f0b92e}
@media (prefers-color-scheme:dark){:root:not([data-theme=light]) .nt-p,:root:not([data-theme=light]) .nt-t{--c:#13203d;--i:#eef2fb;--m:#a9b6d3;--l:#2b3b60;--t:#1a2b52;--g:#f0b92e}}
.nt-ic.k-liveOpen{background:rgba(29,122,67,.13);color:#1d7a43}.nt-ic.k-liveCancel,.nt-ic.k-liveSoon{background:rgba(229,72,77,.13);color:#c4373c}
:root[data-theme=dark] .nt-ic.k-open{color:#7fd69c}:root[data-theme=dark] .nt-ic.k-closing{color:#ff9b93}`;
  document.head.appendChild(st);
}

function itemHTML(n, unread, f) {
  const x = textOf(n, f), u = href(n.url), tag = u ? "a" : "div";
  return `<${tag} class="nt-i${unread ? " u" : ""}" ${u ? `href="${esc(u)}"` : ""} data-nid="${esc(n.id)}"><span class="nt-ic k-${n.kind}">${svg(n.kind in P ? n.kind : /^live/.test(n.kind) ? "live" : "bell")}</span><span class="nt-x"><b>${x.h}</b>${x.b}<br><small>${n.kind === "closing" || n.kind === "open" ? "" : when(new Date(n.t))}</small></span></${tag}>`;
}

function draw() {
  const w = document.querySelector("[data-bell]"); if (!w) return;
  const S = seen(), un = LIST.filter(n => !S.has(n.id)), f = CUR.gender === "f";
  const open = w.querySelector(".nt-p") && !w.querySelector(".nt-p").hidden;
  w.className = "nt-w"; w.hidden = false;
  w.innerHTML = `<button type="button" class="nt-b" aria-haspopup="true" aria-expanded="${open}" aria-label="التنبيهات${un.length ? ` (${un.length} جديدة)` : ""}">${svg("bell")}${un.length ? `<span class="nt-n">${un.length > 9 ? "9+" : un.length}</span>` : ""}</button>
   <div class="nt-p" role="dialog" aria-label="التنبيهات" ${open ? "" : "hidden"}><div class="nt-h"><b>التنبيهات</b>${un.length ? '<button type="button" data-all>تعليم الكل كمقروء</button>' : ""}</div>
   ${LIST.length ? LIST.map(n => itemHTML(n, !S.has(n.id), f)).join("") : `<div class="nt-e">لا تنبيهات حاليًا.<br>${f ? "ستصلكِ" : "ستصلك"} هنا المواد الجديدة ومواعيد الاختبارات.</div>`}</div>`;
  const b = w.querySelector(".nt-b"), p = w.querySelector(".nt-p");
  b.onclick = e => { e.stopPropagation(); document.querySelectorAll(".nt-t").forEach(t => t.remove()); p.hidden = !p.hidden; b.setAttribute("aria-expanded", !p.hidden); };
  p.onclick = e => e.stopPropagation();
  const all = p.querySelector("[data-all]"); if (all) all.onclick = () => { markSeen(LIST.map(n => n.id)); draw(); };
  p.querySelectorAll("[data-nid]").forEach(a => a.addEventListener("click", () => markSeen([a.dataset.nid])));
  if (un.length && !booted) b.classList.add("ring");
}

function toast() {
  if (document.getElementById("cpm")) { document.addEventListener("mas-profile-done", toast, { once: true }); return; }
  const S = seen(), n = LIST.find(x => !S.has(x.id)); if (!n) return;
  const k = "masNoteToast_" + CUR.id; try { if (sessionStorage.getItem(k) === n.id) return; sessionStorage.setItem(k, n.id); } catch (e) {}
  const f = CUR.gender === "f", x = textOf(n, f), u = href(n.url), d = document.createElement("div");
  d.className = "nt-t"; d.setAttribute("role", "status");
  d.innerHTML = `<span class="nt-ic k-${n.kind}">${svg(n.kind in P ? n.kind : /^live/.test(n.kind) ? "live" : "bell")}</span><span class="nt-x"><b>${x.h}</b>${x.b}${u ? `<br><a href="${esc(u)}">افتح ←</a>` : ""}</span><button type="button" class="nt-c" aria-label="إغلاق">${svg("x")}</button>`;
  const close = () => d.remove();
  d.querySelector(".nt-c").onclick = close;
  const a = d.querySelector("a"); if (a) a.onclick = () => markSeen([n.id]);
  document.body.appendChild(d); setTimeout(close, 9000);
}

async function start(stu) {
  if (!stu || stu.status !== "active") return;
  CUR = stu; css();
  try { LIST = await collect(stu); } catch (e) { LIST = []; }
  draw(); if (!booted) toast(); booted = true;
  startFab(stu, LIVE);
}
document.addEventListener("click", () => { const p = document.querySelector("[data-bell] .nt-p"); if (p && !p.hidden) { p.hidden = true; const b = document.querySelector("[data-bell] .nt-b"); if (b) b.setAttribute("aria-expanded", "false"); } });
document.addEventListener("keydown", e => { if (e.key === "Escape") document.dispatchEvent(new Event("click")); });

window.MASNotify = { start };
export { start };
