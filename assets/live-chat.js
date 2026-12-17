// الدردشة الكتابية والتفاعلات السريعة في المسابقة المباشرة – MR.MAS
// live/{code}/chat/{id}  رسائل  ·  live/{code}/react/{id}  تفاعلات  ·  live/{code}/rate/{uid}  حدّ السرعة
import { db, doc, collection, serverTimestamp, updateDoc, getSite } from "./fb.js";
import { icon } from "./icons.js";
import { onSnapshot, query, orderBy, limit, writeBatch, deleteDoc, arrayUnion, arrayRemove } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

export const REACTS = ["👏", "🔥", "😂", "❤️", "😮", "👍"];
const GAP = 3000, MAXLEN = 200;
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
// فلتر كلمات غير لائقة (يُستبدل بنجوم) + منع الروابط
const BAD = ["كلب", "حمار", "غبي", "تافه", "حقير", "زفت", "خرا", "قذر", "وسخ", "منيوك", "شرموط", "شرموطه", "عرص", "كس", "طيز", "زب", "يلعن", "خول", "fuck", "shit", "bitch", "stupid", "idiot"];
const norm = t => t.replace(/[ًٌٍَُِّْـ]/g, "").replace(/[إأآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").toLowerCase();
const root = w => { let x = norm(w).replace(/[^؀-ۿa-z]/g, ""); for (const p of ["يا", "وال", "بال", "فال", "ال", "و"]) if (x.startsWith(p) && BAD.includes(x.slice(p.length))) return x.slice(p.length); return x; };
export function clean(t) {
  let s = String(t || "").replace(/\s+/g, " ").trim().slice(0, MAXLEN);
  s = s.replace(/(https?:\/\/|www\.)\S+/gi, "[رابط محذوف]");
  return s.split(" ").map(w => BAD.includes(root(w)) ? "★★★" : w).join(" ");
}

let cssDone = false;
function css() {
  if (cssDone) return; cssDone = true;
  const st = document.createElement("style");
  st.textContent = `
.chx{display:flex;flex-direction:column;gap:8px}
.chx .hd{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.chx .hd b{font-size:1.05rem}.chx .hd .st{margin-inline-start:auto;font-size:.85rem;color:var(--mu)}
.chx .ctl{display:flex;gap:6px;flex-wrap:wrap}.chx .ctl button{font:inherit;font-size:.82rem;font-weight:700;border:1.5px solid var(--bd);background:var(--card);color:var(--tx);border-radius:99px;padding:3px 10px;cursor:pointer}
.chx .ctl button.on{background:var(--pr2);border-color:var(--pr);color:var(--pr)}
.chx .ls{max-height:320px;min-height:120px;overflow-y:auto;display:flex;flex-direction:column;gap:6px;padding:4px;border-radius:14px;background:var(--bg)}
.chx .m{display:flex;gap:8px;align-items:flex-start;animation:chIn .25s ease}
@keyframes chIn{from{opacity:0;transform:translateY(6px)}}
.chx .m .av{--s:28px;margin-top:2px}
.chx .m .bb{background:var(--card);border:1px solid var(--bd);border-radius:14px;border-start-start-radius:4px;padding:5px 10px;max-width:100%;overflow-wrap:anywhere}
.chx .m .nm{font-size:.8rem;font-weight:800;color:var(--pr)}.chx .m.host .nm{color:var(--ac)}.chx .m.sup .nm{color:#7c5cc4}
.chx .m .tx{font-size:.98rem;line-height:1.55}
.chx .m.me .bb{background:var(--pr2)}
.chx .m .mx{display:flex;gap:2px;margin-inline-start:auto;opacity:.55}.chx .m:hover .mx{opacity:1}
.chx .m .mx button{border:0;background:none;cursor:pointer;font-size:.95rem;padding:2px 4px;border-radius:6px}
.chx .m .mx button:hover{background:var(--bd)}
.chx .empty{color:var(--mu);text-align:center;margin:auto;font-size:.92rem}
.rxbar{display:flex;gap:4px;align-items:center;justify-content:center;flex-wrap:wrap;margin-top:10px;padding:4px 8px;border:1px solid var(--bd);border-radius:18px;background:var(--card);position:relative}
.rxbar .lb{font-size:.8rem;font-weight:700;color:var(--mu);margin-inline-end:4px}
.rxbar button{min-width:44px;min-height:44px;font-size:1.35rem;line-height:1;border:0;background:transparent;border-radius:12px;cursor:pointer;transition:transform .1s}
.rxbar button:hover{background:var(--bg)}.rxbar button:active{transform:scale(.88)}
.rxbar .rm{position:absolute;bottom:calc(100% + 6px);inset-inline:0;text-align:center;font-size:.8rem;color:var(--mu);pointer-events:none}
.rxbar.fl{position:fixed;z-index:54;margin:0;bottom:calc(16px + env(safe-area-inset-bottom,0px));inset-inline-start:84px;inset-inline-end:10px;max-width:400px;flex-wrap:nowrap;box-shadow:0 10px 24px rgba(0,0,0,.18)}
.rxbar.fl .lb{display:none}
.chx .mx .ic{vertical-align:-3px}.chfab .ic{width:26px;height:26px}
.chx form{display:flex;gap:6px}.chx form input{flex:1;min-width:0;font:inherit;padding:9px 12px;border:1.5px solid var(--bd);border-radius:12px;background:var(--card);color:var(--tx)}
.chx form button{font:inherit;font-weight:800;border:0;border-radius:12px;padding:0 16px;background:var(--pr);color:#fff;cursor:pointer}
.chx form button:disabled{opacity:.5}
.chx .note{font-size:.85rem;color:var(--mu);text-align:center;margin:0}
.rxfly{position:fixed;bottom:80px;z-index:60;font-size:2.2rem;pointer-events:none;animation:rxUp 2.6s ease-out forwards}
@keyframes rxUp{0%{transform:translateY(0) scale(.6);opacity:0}12%{opacity:1;transform:translateY(-30px) scale(1.15)}100%{transform:translateY(-62vh) scale(1);opacity:0}}
body.proj .rxfly{font-size:3.6rem}
.chfab{position:fixed;bottom:calc(16px + env(safe-area-inset-bottom,0px));inset-inline-start:14px;z-index:55;width:58px;height:58px;border-radius:50%;border:0;background:var(--pr);color:#fff;font-size:1.6rem;box-shadow:0 10px 24px rgba(0,0,0,.25);cursor:pointer}
.chfab i{position:absolute;top:-4px;inset-inline-end:-4px;min-width:22px;height:22px;border-radius:11px;background:var(--no);color:#fff;font:800 12px/22px Cairo,sans-serif;font-style:normal;padding:0 5px}
.chsheet[hidden]{display:none!important}
.chsheet{position:fixed;inset-inline:10px;bottom:calc(84px + env(safe-area-inset-bottom,0px));z-index:56;max-width:440px;margin-inline-end:auto;background:var(--card);border:1px solid var(--bd);border-radius:20px;box-shadow:0 18px 44px rgba(0,0,0,.28);padding:12px}
@media (prefers-reduced-motion:reduce){.chx .m,.rxfly{animation:none}}`;
  document.head.appendChild(st);
}

function fly(e) {
  const d = document.createElement("div"); d.className = "rxfly"; d.textContent = e;
  d.style.insetInlineStart = (8 + Math.random() * 70) + "vw"; document.body.appendChild(d); setTimeout(() => d.remove(), 2700);
}

/**
 * يركّب واجهة الدردشة داخل box.
 * opt: { code, role: host|sup|student|viewer, uid, sid, name, av, getL: () => live, AV: (p) => html, onUnread(n) }
 */
export function mountChat(box, opt) {
  css();
  const { code, role } = opt, canMod = role === "host" || role === "sup", canWrite = role !== "viewer";
  const L = () => opt.getL() || {};
  box.classList.add("chx");
  box.innerHTML = `<div class="hd"><b>💬 الدردشة</b><span class="st"></span></div>
    ${role === "host" ? `<div class="ctl"><button type="button" data-c="chat">الدردشة مفتوحة</button><button type="button" data-c="chatQ">قفل أثناء السؤال</button></div>` : ""}
    <div class="ls" aria-live="polite"><p class="empty">لا رسائل بعد</p></div>
    ${canWrite ? `<form><input maxlength="${MAXLEN}" placeholder="اكتب رسالة…" aria-label="رسالة"><button>إرسال</button></form><p class="note"></p>` : `<p class="note">الجمهور يقرأ الدردشة فقط</p>`}`;
  const ls = box.querySelector(".ls"), st = box.querySelector(".st"), note = box.querySelector(".note"), inp = box.querySelector("form input"), sendB = box.querySelector("form button");
  let last = 0, unread = 0, first = true, msgs = [], visible = true;
  const say = t => { if (note) note.textContent = t || ""; if (rm) { rm.textContent = t || ""; clearTimeout(rmT); if (t) rmT = setTimeout(() => rm.textContent = "", 2500); } };
  // أزرار التفاعل في شريط مستقل عن مربع الدردشة حتى لا تُربك الكتابة (عائم عند الطالب، وتحت الدردشة عند المعلم)
  let bar = null, rm = null, rmT = 0;
  if (canWrite) {
    bar = document.createElement("div"); bar.className = "rxbar" + (opt.rxFloat ? " fl" : ""); bar.setAttribute("role", "group"); bar.setAttribute("aria-label", "تفاعل سريع");
    bar.innerHTML = `<span class="lb">تفاعل سريع</span>${REACTS.map(e => `<button type="button" data-r="${e}" aria-label="تفاعل ${e}">${e}</button>`).join("")}<span class="rm" aria-live="polite"></span>`;
    rm = bar.querySelector(".rm");
    if (opt.rxFloat) document.body.appendChild(bar); else box.after(bar);
    bar.onclick = async e => { const r = e.target.closest("[data-r]"); if (r) { const ok = await write("react", { e: r.dataset.r }); if (ok) fly(r.dataset.r); } };
  }
  // الحد العام من لوحة التحكم: كتابة الطلاب والتفاعلات
  let G = {}; getSite().then(s => { G = s || {}; if (bar && G.commReact === false && role !== "host") { bar.remove(); bar = null; } state(); }).catch(() => {});

  function state() {
    const l = L(), muted = (l.muted || []).includes(opt.sid);
    const lockQ = l.chatQ && l.status === "question";
    const off = (l.chat || "open") !== "open";
    st.textContent = off ? "مغلقة" : lockQ ? "مقفلة أثناء السؤال" : "";
    box.querySelectorAll("[data-c]").forEach(b => { const k = b.dataset.c, on = k === "chat" ? !off : !!l.chatQ; b.classList.toggle("on", on); if (k === "chat") b.textContent = on ? "الدردشة مفتوحة" : "الدردشة مغلقة"; });
    if (!inp) return;
    const gOff = role === "student" && G.commChat === false;
    const blocked = role === "student" && (off || lockQ || muted || gOff);
    inp.disabled = sendB.disabled = blocked;
    inp.placeholder = gOff ? "الكتابة غير متاحة للطلاب في المسابقات" : role === "student" && muted ? "أوقف المعلم كتابتك مؤقتًا" : blocked ? (off ? "الدردشة مغلقة" : "الدردشة مقفلة أثناء السؤال") : "اكتب رسالة…";
  }
  function draw() {
    const l = L(), mutedL = l.muted || [];
    ls.innerHTML = msgs.length ? msgs.map(m => `<div class="m ${m.role}${m.uid === opt.uid ? " me" : ""}">${opt.AV ? opt.AV({ n: m.name, a: m.av }) : ""}
      <div class="bb"><div class="nm">${esc(m.name)}${m.role === "host" ? " · المعلم" : m.role === "sup" ? " · مشرف" : ""}</div><div class="tx">${esc(m.text)}</div></div>
      ${canMod ? `<span class="mx"><button type="button" data-del="${m.id}" title="حذف الرسالة" aria-label="حذف الرسالة">${icon("trash", "", 18)}</button>${m.role === "student" && m.sid ? `<button type="button" data-mute="${esc(m.sid)}" title="${mutedL.includes(m.sid) ? "السماح له بالكتابة" : "منعه من الكتابة"}" aria-label="${mutedL.includes(m.sid) ? "السماح بالكتابة" : "منع من الكتابة"}">${icon(mutedL.includes(m.sid) ? "volume" : "mute", "", 18)}</button>` : ""}</span>` : ""}</div>`).join("") : '<p class="empty">لا رسائل بعد</p>';
    ls.scrollTop = ls.scrollHeight;
  }
  const un1 = onSnapshot(query(collection(db, "live", code, "chat"), orderBy("at", "desc"), limit(60)), s => {
    const added = s.docChanges().filter(c => c.type === "added").length;
    msgs = s.docs.map(d => ({ id: d.id, ...d.data() })).reverse(); draw();
    if (!first && added && !visible) { unread += added; opt.onUnread && opt.onUnread(unread); }
    first = false;
  }, () => {});
  let rFirst = true;
  const un2 = onSnapshot(query(collection(db, "live", code, "react"), orderBy("at", "desc"), limit(20)), s => {
    if (!rFirst) s.docChanges().forEach(c => { if (c.type === "added") fly(c.doc.data().e); }); rFirst = false;
  }, () => {});

  async function write(kind, data) {
    const now = Date.now(); if (now - last < GAP) { say(`انتظر ${Math.ceil((GAP - (now - last)) / 1000)} ثوانٍ قبل الإرسال مرة أخرى`); return false; }
    const b = writeBatch(db), r = doc(collection(db, "live", code, kind));
    b.set(doc(db, "live", code, "rate", opt.uid), { at: serverTimestamp() });
    b.set(r, { ...data, uid: opt.uid, at: serverTimestamp() });
    try { await b.commit(); last = Date.now(); say(""); return true; }
    catch (e) { say(e.code === "permission-denied" ? (role === "student" ? "لا يمكنك الإرسال الآن" : "تعذّر الإرسال") : "تعذّر الإرسال، تحقق من الاتصال"); return false; }
  }
  if (inp) box.querySelector("form").onsubmit = async e => {
    e.preventDefault(); const t = clean(inp.value); if (!t) return;
    sendB.disabled = true;
    const ok = await write("chat", { name: opt.name, role, text: t, ...(opt.sid ? { sid: opt.sid } : {}), ...(opt.av ? { av: opt.av } : {}) });
    if (ok) inp.value = ""; sendB.disabled = false; state();
  };
  box.onclick = async e => {
    const c = e.target.closest("[data-c]"); if (c && role === "host") { const l = L(); const v = c.dataset.c === "chat" ? { chat: (l.chat || "open") === "open" ? "off" : "open" } : { chatQ: !l.chatQ }; await updateDoc(doc(db, "live", code), v).catch(() => {}); return; }
    const d = e.target.closest("[data-del]"); if (d) { await deleteDoc(doc(db, "live", code, "chat", d.dataset.del)).catch(() => {}); return; }
    const m = e.target.closest("[data-mute]"); if (m) { const sid = m.dataset.mute, on = !(L().muted || []).includes(sid); await updateDoc(doc(db, "live", code), { muted: on ? arrayUnion(sid) : arrayRemove(sid) }).catch(() => {}); }
  };
  state();
  return {
    refresh() { state(); draw(); },
    setVisible(v) { visible = v; if (v) { unread = 0; opt.onUnread && opt.onUnread(0); ls.scrollTop = ls.scrollHeight; } },
    close() { un1(); un2(); if (bar) bar.remove(); }
  };
}

// زر عائم يفتح الدردشة في نافذة صغيرة (لشاشة الطالب والجمهور)
export function chatFab(opt) {
  css();
  const fab = document.createElement("button"); fab.type = "button"; fab.className = "chfab"; fab.setAttribute("aria-label", "الدردشة"); fab.innerHTML = icon("chat", "", 26);
  const sh = document.createElement("div"); sh.className = "chsheet"; sh.hidden = true; sh.setAttribute("role", "dialog"); sh.setAttribute("aria-label", "الدردشة");
  document.body.append(fab, sh);
  const C = mountChat(sh, { ...opt, rxFloat: true, onUnread: n => { fab.innerHTML = icon("chat", "", 26) + (n ? `<i>${n > 9 ? "9+" : n}</i>` : ""); } });
  C.setVisible(false);
  fab.onclick = () => { sh.hidden = !sh.hidden; C.setVisible(!sh.hidden); fab.innerHTML = icon(sh.hidden ? "chat" : "x", "", 26); fab.setAttribute("aria-label", sh.hidden ? "الدردشة" : "إغلاق الدردشة"); if (!sh.hidden) { const i = sh.querySelector("input"); if (i && !matchMedia("(pointer:coarse)").matches) i.focus(); } };
  return { ...C, el: fab, sheet: sh, remove() { C.close(); fab.remove(); sh.remove(); } };
}
