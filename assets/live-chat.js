// الدردشة الكتابية والتفاعلات السريعة في المسابقة المباشرة – MR.MAS
// live/{code}/chat/{id}  رسائل  ·  live/{code}/react/{id}  تفاعلات  ·  live/{code}/rate/{uid}  حدّ السرعة
import { db, auth, doc, collection, serverTimestamp, updateDoc, setDoc, getSite } from "./fb.js";
import { signInAnonymously } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { icon } from "./icons.js";
import { attCss, roleName, msgRole } from "./live-att.js";
import { onSnapshot, query, orderBy, limit, writeBatch, deleteDoc, arrayUnion, arrayRemove } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

export const REACTS = ["👏", "🔥", "😂", "❤️", "😮", "👍"];
const GAP = 3000, MAXLEN = 200;
// التفاعل السريع: 5 نقرات في الثانية لكل شخص، و30 رمزًا على الشاشة كحد أقصى، وتُرسل النقرات دفعة واحدة كل 3 ثوانٍ
const RX_RATE = 5, RX_MAX = 30, RX_FLUSH = 3000, RX_N = 15;
const RM = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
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
.rxbar[hidden]{display:none!important}
.rxbar{display:flex;gap:4px;align-items:center;justify-content:center;flex-wrap:wrap;margin-top:10px;padding:4px 8px;border:1px solid var(--bd);border-radius:18px;background:var(--card);position:relative}
.rxbar .lb{font-size:.8rem;font-weight:700;color:var(--mu);margin-inline-end:4px}
.rxbar button{min-width:44px;min-height:44px;font-size:1.35rem;line-height:1;border:0;background:transparent;border-radius:12px;cursor:pointer;transition:transform .1s}
.rxbar button:hover{background:var(--bg)}.rxbar button:active{transform:scale(.88)}
.rxbar button.bump{animation:rxNo .25s}
@keyframes rxNo{25%{transform:translateX(-3px)}75%{transform:translateX(3px)}}
.rxbar .rxpk{flex-basis:100%;display:flex;justify-content:center;position:relative}
.rxbar .rxpk[hidden]{display:none}
.rxbar .rxpk>button{min-width:0;min-height:44px;max-width:100%;font:inherit;font-size:.9rem;font-weight:800;border:1.5px solid var(--bd);border-radius:99px;padding:0 14px;color:var(--tx);background:var(--card);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rxbar .rxpk>button[aria-expanded="true"]{border-color:var(--pr);color:var(--pr)}
.rxlist{position:absolute;bottom:calc(100% + 8px);inset-inline:0;margin-inline:auto;width:min(320px,calc(100vw - 24px));max-height:50vh;overflow-y:auto;background:var(--card);border:1.5px solid var(--bd);border-radius:16px;box-shadow:0 14px 34px rgba(0,0,0,.25);padding:6px;display:flex;flex-direction:column;gap:4px;z-index:58}
.rxlist[hidden]{display:none}
.rxlist button{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;min-height:46px;font:inherit;font-size:1rem;font-weight:700;border:0;border-radius:12px;background:transparent;color:var(--tx);padding:0 12px;cursor:pointer;text-align:start}
.rxlist button:hover{background:var(--bg)}.rxlist button[aria-pressed="true"]{background:var(--pr2);color:var(--pr)}
.rxlist .nm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.rxlist i{font-style:normal;font-size:.85rem;color:var(--mu);flex:none}
.rxlist .rk{flex:none;min-width:22px;color:var(--mu);font-size:.85rem}
/* التعليقات المتلاشية: تظهر في زاوية الشاشة حين يكون مربع الدردشة مغلقًا */
.chtoasts{position:fixed;z-index:52;inset-inline-start:12px;bottom:calc(150px + env(safe-area-inset-bottom,0px));width:min(340px,calc(100vw - 24px));display:flex;flex-direction:column;gap:6px;pointer-events:none}
.chtoast{background:var(--card);border:1px solid var(--bd);border-radius:14px;padding:6px 10px;box-shadow:0 8px 20px rgba(0,0,0,.18);font-size:.95rem;line-height:1.5;overflow-wrap:anywhere;animation:tIn .3s ease}
.chtoast.out{animation:tOut .9s ease forwards}
.chtoast .rn{font-size:.85rem;margin-inline-end:4px}
@keyframes tIn{from{opacity:0;transform:translateY(10px)}}
@keyframes tOut{to{opacity:0;transform:translateY(-24px)}}
body.proj .chtoasts{width:min(560px,40vw);bottom:24px}body.proj .chtoast{font-size:1.5rem;padding:10px 16px}
.chx.folded>*:not(.hd){display:none!important}
.chx .hd .fold{border:1.5px solid var(--bd);background:var(--card);color:var(--tx);border-radius:99px;font:inherit;font-size:.82rem;font-weight:700;padding:3px 12px;min-height:32px;cursor:pointer}
@media (prefers-reduced-motion:reduce){.chtoast{animation:none}.chtoast.out{animation:none;opacity:0;transition:opacity .6s}}
.rxbar .rm{position:absolute;bottom:calc(100% + 6px);inset-inline:0;text-align:center;font-size:.8rem;color:var(--mu);pointer-events:none}
.rxbar.fl{position:fixed;z-index:54;margin:0;bottom:calc(16px + env(safe-area-inset-bottom,0px));inset-inline-start:84px;inset-inline-end:10px;max-width:400px;box-shadow:0 10px 24px rgba(0,0,0,.18)}
.rxbar.fl .lb{display:none}
.rxbar.fl > button{min-width:40px}
.chx .mx .ic{vertical-align:-3px}.chfab .ic{width:26px;height:26px}
.chx form{display:flex;gap:6px}.chx form input{flex:1;min-width:0;font:inherit;padding:9px 12px;border:1.5px solid var(--bd);border-radius:12px;background:var(--card);color:var(--tx)}
.chx form button{font:inherit;font-weight:800;border:0;border-radius:12px;padding:0 16px;background:var(--pr);color:#fff;cursor:pointer}
.chx form button:disabled{opacity:.5}
.chx .note{font-size:.85rem;color:var(--mu);text-align:center;margin:0}
/* الرموز تطفو في شريط ضيّق عند حافة الشاشة فقط، ولا تمرّ فوق السؤال أو الخيارات */
.rxfly{position:fixed;bottom:calc(140px + env(safe-area-inset-bottom,0px));z-index:53;font-size:1.7rem;line-height:1;pointer-events:none;opacity:0;animation:rxUp 2.6s ease-out forwards}
@keyframes rxUp{0%{transform:translate(0,0) scale(.6);opacity:0}12%{opacity:.9;transform:translate(0,-24px) scale(1.1)}100%{transform:translate(var(--dx,0),-48vh) scale(.95);opacity:0}}
@keyframes rxFade{0%,100%{opacity:0}30%,70%{opacity:.85}}
body.proj .rxfly{font-size:2.8rem}
.chfab{position:fixed;bottom:calc(16px + env(safe-area-inset-bottom,0px));inset-inline-start:14px;z-index:55;width:58px;height:58px;border-radius:50%;border:0;background:var(--pr);color:#fff;font-size:1.6rem;box-shadow:0 10px 24px rgba(0,0,0,.25);cursor:pointer}
.chfab i{position:absolute;top:-4px;inset-inline-end:-4px;min-width:22px;height:22px;border-radius:11px;background:var(--no);color:#fff;font:800 12px/22px Cairo,sans-serif;font-style:normal;padding:0 5px}
.chsheet[hidden]{display:none!important}
.chsheet{position:fixed;inset-inline:10px;bottom:calc(84px + env(safe-area-inset-bottom,0px));z-index:56;max-width:440px;margin-inline-end:auto;background:var(--card);border:1px solid var(--bd);border-radius:20px;box-shadow:0 18px 44px rgba(0,0,0,.28);padding:12px}
@media (prefers-reduced-motion:reduce){.chx .m{animation:none}.rxfly{animation:rxFade 1.6s ease forwards}.rxbar button.bump{animation:none}}`;
  document.head.appendChild(st);
}

let flying = 0, RXOFF = false;
function fly(e) {
  if (RXOFF || document.hidden || flying >= (RM ? 6 : RX_MAX)) return;
  flying++;
  const d = document.createElement("div"); d.className = "rxfly"; d.textContent = e; d.setAttribute("aria-hidden", "true");
  d.style.insetInlineEnd = (4 + Math.random() * 32) + "px"; d.style.setProperty("--dx", (Math.random() * 24 - 12) + "px");
  if (!RM) d.style.animationDuration = (2.2 + Math.random() * .8).toFixed(2) + "s";
  document.body.appendChild(d); setTimeout(() => { d.remove(); flying--; }, 3100);
}
// دفعة رموز موزّعة على مدة قصيرة (تفاعلات الآخرين، ولقطة الحماس بعد الإجابة الصحيحة)
function burst(list, k, span) { for (let i = 0; i < k; i++) setTimeout(() => fly(list[i % list.length]), Math.round(i * span / k)); }

/**
 * يركّب واجهة الدردشة داخل box.
 * opt: { code, role: host|sup|student|viewer, uid, sid, name, av, getL: () => live, AV: (p) => html, onUnread(n) }
 */
export function mountChat(box, opt) {
  const RT = opt.root || "live"; // التحديات في مجموعة chal مستقلة عن المسابقات
  css(); attCss();
  const { code, role } = opt, canMod = role === "host" || role === "sup", canWrite = role !== "viewer";
  const L = () => opt.getL() || {};
  box.classList.add("chx");
  box.innerHTML = `<div class="hd"><b>💬 الدردشة</b><span class="st"></span>${opt.foldable ? `<button type="button" class="fold" aria-expanded="true">طيّ</button>` : ""}</div>
    ${role === "host" ? `<div class="ctl"><button type="button" data-c="chat">الدردشة مفتوحة</button><button type="button" data-c="chatQ">قفل أثناء السؤال</button></div>` : ""}
    <div class="ls" aria-live="polite"><p class="empty">لا رسائل بعد</p></div>
    ${canWrite ? `<form><input maxlength="${MAXLEN}" placeholder="اكتب رسالة…" aria-label="رسالة"><button>إرسال</button></form><p class="note"></p>` : `<p class="note">الجمهور يقرأ الدردشة فقط</p>`}`;
  const ls = box.querySelector(".ls"), st = box.querySelector(".st"), note = box.querySelector(".note"), inp = box.querySelector("form input"), sendB = box.querySelector("form button");
  let last = 0, unread = 0, first = true, msgs = [], visible = true;
  const say = t => { if (note) note.textContent = t || ""; if (rm) { rm.textContent = t || ""; clearTimeout(rmT); if (t) rmT = setTimeout(() => rm.textContent = "", 2500); } };
  // أزرار التفاعل في شريط مستقل عن مربع الدردشة حتى لا تُربك الكتابة (عائم عند الطالب، وتحت الدردشة عند المعلم)
  // يتفاعل الجميع، ومنهم الجمهور غير المسجّل (بدخول ضيف تلقائي عند أول نقرة)
  let bar = null, rm = null, rmT = 0, rxTo = null, UID = opt.uid || "";
  let taps = [], pend = {}, pendN = 0, flushT = 0, lastRx = 0, tgt = "", rxSig = "";
  let CHEER = { g: 0, c: {} }, cDirty = false, cT = 0;
  if (canWrite || role === "viewer") {
    bar = document.createElement("div"); bar.className = "rxbar" + (opt.rxFloat ? " fl" : ""); bar.setAttribute("role", "group"); bar.setAttribute("aria-label", "تفاعل سريع");
    bar.innerHTML = `<div class="rxpk" hidden><button type="button" class="rxpb" aria-expanded="false" aria-haspopup="true"></button><div class="rxlist" role="group" aria-label="لمن تشجيعك؟" hidden></div></div><span class="lb">تفاعل سريع</span>${REACTS.map(e => `<button type="button" data-r="${e}" aria-label="تفاعل ${e}">${e}</button>`).join("")}<span class="rm" aria-live="polite"></span>`;
    rm = bar.querySelector(".rm"); rxTo = bar.querySelector(".rxpk");
    if (opt.rxFloat) document.body.appendChild(bar); else box.after(bar);
    bar.onclick = e => {
      const pb = e.target.closest(".rxpb"); if (pb) { const l = bar.querySelector(".rxlist"), o = l.hidden; l.hidden = !o; pb.setAttribute("aria-expanded", String(o)); return; }
      const c = e.target.closest("[data-t]"); if (c) { tgt = c.dataset.t; rxSig = ""; bar.querySelector(".rxlist").hidden = true; bar.querySelector(".rxpb").setAttribute("aria-expanded", "false"); drawRx(); return; }
      const r = e.target.closest("[data-r]"); if (!r || RXOFF) return;
      const now = Date.now(); taps = taps.filter(t => now - t < 1000);
      if (taps.length >= RX_RATE) { r.classList.remove("bump"); void r.offsetWidth; r.classList.add("bump"); return; }
      taps.push(now); fly(r.dataset.r);
      pend[r.dataset.r] = (pend[r.dataset.r] || 0) + 1; pendN++;
      if (!flushT) flushT = setTimeout(flush, Math.max(1200, RX_FLUSH - (now - lastRx)));
    };
  }
  async function me() {
    if (UID) return UID;
    try { const u = auth.currentUser || (await signInAnonymously(auth)).user; UID = u.uid; return UID; }
    catch (e) { say(e.code === "auth/operation-not-allowed" || e.code === "auth/admin-restricted-operation" ? "تفاعل الجمهور غير مفعّل بعد في إعدادات الموقع" : "تعذّر التفاعل، تحقق من الاتصال"); return ""; }
  }
  async function flush() {
    flushT = 0; if (!pendN) return;
    const e = Object.keys(pend).sort((a, b) => pend[b] - pend[a])[0], n = Math.min(pendN, RX_N), t = tgt;
    pend = {}; pendN = 0; lastRx = Date.now();
    const uid = await me(); if (!uid) return;
    const b = writeBatch(db);
    b.set(doc(db, RT, code, "rrate", uid), { at: serverTimestamp() });
    b.set(doc(collection(db, RT, code, "react")), { uid, e, n, ...(t ? { t } : {}), at: serverTimestamp() });
    try { await b.commit(); lastRx = Date.now(); } catch (er) { say(er.code === "permission-denied" ? "التفاعل غير متاح الآن" : "تعذّر إرسال التفاعل، تحقق من الاتصال"); }
  }
  // لمن التشجيع: الفرق في وضع الفرق، وإلا المتسابقون الظاهرون في الترتيب؛ مع مؤشر حماس لكل واحد
  const num = n => n >= 1000 ? (n / 1000).toFixed(1).replace(/\.0$/, "") + "k" : String(n);
  // لمن التشجيع: زر واحد يفتح قائمة مرتبة حسب مؤشر الحماس (الفرق في وضع الفرق)، وعددها يحدده المعلم
  function drawRx() {
    if (!rxTo) return; const l = L(), cc = CHEER.g === (l.game || 1) ? CHEER.c : {};
    let names = (l.mode === "teams" ? (l.teams || []) : (l.board || []).map(p => p.n)).filter(Boolean);
    names = names.map((n, i) => ({ n, c: cc[n] || 0, i })).sort((a, b) => b.c - a.c || a.i - b.i);
    if (l.mode !== "teams") names = names.slice(0, Math.max(1, l.cheerN || 5));
    if (tgt && !names.some(x => x.n === tgt)) tgt = "";
    const sig = tgt + "|" + names.map(x => x.n + ":" + x.c).join(",");
    if (sig === rxSig) return; rxSig = sig;
    rxTo.hidden = !names.length; if (!names.length) return;
    const pb = rxTo.querySelector(".rxpb"), ls = rxTo.querySelector(".rxlist");
    pb.innerHTML = `📣 ${tgt ? "تشجّع: " + esc(tgt) : "لمن تشجّع؟ الجميع"} ▾`;
    ls.innerHTML = `<button type="button" data-t="" aria-pressed="${!tgt}"><span class="nm">👏 الجميع</span></button>` + names.map((x, k) => `<button type="button" data-t="${esc(x.n)}" aria-pressed="${tgt === x.n}"><span class="rk">${k + 1}</span><span class="nm" style="flex:1">${esc(x.n)}</span>${x.c ? `<i>🔥 ${num(x.c)}</i>` : ""}</button>`).join("");
  }
  function tally(d) {
    if (!d.t) return; const g = L().game || 1;
    if (CHEER.g !== g) CHEER = { g, c: {} };
    CHEER.c[d.t] = (CHEER.c[d.t] || 0) + Math.min(d.n || 1, RX_N); cDirty = true; drawRx(); opt.onCheer && opt.onCheer(CHEER);
    if (!cT) cT = setTimeout(saveCheer, 4000);
  }
  async function saveCheer() { cT = 0; if (!cDirty) return; cDirty = false; await setDoc(doc(db, RT, code, "cheer", "main"), { g: CHEER.g, c: CHEER.c }).catch(() => {}); }
  // الحد العام من لوحة التحكم: كتابة الطلاب والتفاعلات
  let G = {}; getSite().then(s => { G = s || {}; if (bar && G.commReact === false && role !== "host") { bar.remove(); bar = null; } state(); }).catch(() => {});

  let revK = null;
  function state() {
    const l = L(), muted = (l.muted || []).includes(opt.sid);
    // المتسابق لا يرى الرموز ولا الشريط وهو يجيب؛ تعود بين الأسئلة وبعد كشف الإجابة
    const off = role === "student" && l.status === "question";
    if (off !== RXOFF) { RXOFF = off; if (off) document.querySelectorAll(".rxfly").forEach(x => x.remove()); }
    if (bar) { bar.hidden = off || ["end", "closed"].includes(l.status); drawRx(); }
    // لقطة حماس قصيرة عند كشف إجابة صحيحة (محلية، بلا أي كتابة في قاعدة البيانات)
    const rk = l.status === "reveal" ? l.game + "_" + l.round : "";
    if (revK === null) revK = rk;
    else if (rk && rk !== revK) { revK = rk; if (l.rv && l.rv.ok > 0) burst(["🎉", "👏", "🔥", "⭐"], 14, 1600); }
    else if (!rk) revK = "";
    const lockQ = l.chatQ && l.status === "question";
    const cOff = (l.chat || "open") !== "open";
    st.textContent = cOff ? "مغلقة" : lockQ ? "مقفلة أثناء السؤال" : "";
    box.querySelectorAll("[data-c]").forEach(b => { const k = b.dataset.c, on = k === "chat" ? !cOff : !!l.chatQ; b.classList.toggle("on", on); if (k === "chat") b.textContent = on ? "الدردشة مفتوحة" : "الدردشة مغلقة"; });
    if (!inp) return;
    const gOff = role === "student" && G.commChat === false;
    const blocked = role === "student" && (cOff || lockQ || muted || gOff);
    inp.disabled = sendB.disabled = blocked;
    inp.placeholder = gOff ? "الكتابة غير متاحة للطلاب في المسابقات" : role === "student" && muted ? "أوقف المعلم كتابتك مؤقتًا" : blocked ? (cOff ? "الدردشة مغلقة" : "الدردشة مقفلة أثناء السؤال") : "اكتب رسالة…";
  }
  function draw() {
    const l = L(), mutedL = l.muted || [];
    ls.innerHTML = msgs.length ? msgs.map(m => `<div class="m ${m.role}${m.uid === opt.uid ? " me" : ""}">${opt.AV ? opt.AV({ n: m.name, a: m.av }) : ""}
      <div class="bb"><div class="nm">${roleName(m.name, msgRole(l, m))}</div><div class="tx">${esc(m.text)}</div></div>
      ${canMod ? `<span class="mx"><button type="button" data-del="${m.id}" title="حذف الرسالة" aria-label="حذف الرسالة">${icon("trash", "", 18)}</button>${m.role === "student" && m.sid ? `<button type="button" data-mute="${esc(m.sid)}" title="${mutedL.includes(m.sid) ? "السماح له بالكتابة" : "منعه من الكتابة"}" aria-label="${mutedL.includes(m.sid) ? "السماح بالكتابة" : "منع من الكتابة"}">${icon(mutedL.includes(m.sid) ? "volume" : "mute", "", 18)}</button>` : ""}</span>` : ""}</div>`).join("") : '<p class="empty">لا رسائل بعد</p>';
    ls.scrollTop = ls.scrollHeight;
  }
  // التعليقات المتلاشية: آخر 4 رسائل في زاوية الشاشة، كل واحدة 6 ثوانٍ، حين يكون مربع الدردشة مغلقًا
  let tbox = null;
  const toastOk = () => { const l = L(), t = l.toast || {}, proj = document.body.classList.contains("proj");
    if (l.chatOn === false) return false;
    if (proj) return t.p !== false;
    if (role === "host" || role === "sup") return t.h !== false;
    if (role === "student") return t.s !== false && l.status !== "question";
    return t.v !== false; };
  function toast(m) {
    if (!toastOk() || document.hidden) return;
    if (!tbox) { tbox = document.createElement("div"); tbox.className = "chtoasts"; tbox.setAttribute("aria-hidden", "true"); document.body.appendChild(tbox); }
    const t = document.createElement("div"); t.className = "chtoast"; t.innerHTML = `${roleName(m.name, msgRole(L(), m))} ${esc(m.text)}`;
    tbox.appendChild(t); while (tbox.children.length > 4) tbox.firstElementChild.remove();
    setTimeout(() => { t.classList.add("out"); setTimeout(() => t.remove(), 950); }, 6000);
  }
  const shown = () => visible && !box.classList.contains("folded") && box.offsetParent !== null;
  const un1 = onSnapshot(query(collection(db, RT, code, "chat"), orderBy("at", "desc"), limit(60)), s => {
    const added = s.docChanges().filter(c => c.type === "added").length;
    if (!first && !shown()) s.docChanges().filter(c => c.type === "added" && c.doc.data().uid !== opt.uid).forEach(c => toast(c.doc.data()));
    msgs = s.docs.map(d => ({ id: d.id, ...d.data() })).reverse(); draw();
    if (!first && added && !visible) { unread += added; opt.onUnread && opt.onUnread(unread); }
    first = false;
  }, () => {});
  let rFirst = true;
  const un2 = onSnapshot(query(collection(db, RT, code, "react"), orderBy("at", "desc"), limit(40)), s => {
    if (!rFirst) s.docChanges().forEach(c => { if (c.type !== "added") return; const d = c.doc.data();
      if (role === "host") tally(d);
      if (d.uid && d.uid === UID) return; // رموزي ظهرت عندي لحظة النقر
      burst([d.e], Math.min(d.n || 1, 6), 1500); });
    rFirst = false;
  }, () => {});
  const un3 = onSnapshot(doc(db, RT, code, "cheer", "main"), s => {
    if (!s.exists() || (role === "host" && cDirty)) return; const d = s.data(); CHEER = { g: d.g || 0, c: d.c || {} }; rxSig = ""; drawRx(); opt.onCheer && opt.onCheer(CHEER);
  }, () => {});

  async function write(kind, data) {
    const now = Date.now(); if (now - last < GAP) { say(`انتظر ${Math.ceil((GAP - (now - last)) / 1000)} ثوانٍ قبل الإرسال مرة أخرى`); return false; }
    const b = writeBatch(db), r = doc(collection(db, RT, code, kind));
    b.set(doc(db, RT, code, "rate", opt.uid), { at: serverTimestamp() });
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
  const FK = "mrmasChatFold";
  const fold = on => { box.classList.toggle("folded", on); const b = box.querySelector(".fold"); if (b) { b.textContent = on ? "إظهار" : "طيّ"; b.setAttribute("aria-expanded", String(!on)); } try { localStorage.setItem(FK, on ? "1" : ""); } catch (e) {} };
  if (opt.foldable) { let f = false; try { f = !!localStorage.getItem(FK); } catch (e) {} fold(f); }
  box.onclick = async e => {
    if (e.target.closest(".fold")) { fold(!box.classList.contains("folded")); return; }
    const c = e.target.closest("[data-c]"); if (c && role === "host") { const l = L(); const v = c.dataset.c === "chat" ? { chat: (l.chat || "open") === "open" ? "off" : "open" } : { chatQ: !l.chatQ }; await updateDoc(doc(db, RT, code), v).catch(() => {}); return; }
    const d = e.target.closest("[data-del]"); if (d) { await deleteDoc(doc(db, RT, code, "chat", d.dataset.del)).catch(() => {}); return; }
    const m = e.target.closest("[data-mute]"); if (m) { const sid = m.dataset.mute, on = !(L().muted || []).includes(sid); await updateDoc(doc(db, RT, code), { muted: on ? arrayUnion(sid) : arrayRemove(sid) }).catch(() => {}); }
  };
  state();
  return {
    refresh() { state(); draw(); },
    setVisible(v) { visible = v; if (v) { unread = 0; opt.onUnread && opt.onUnread(0); ls.scrollTop = ls.scrollHeight; } },
    close() { un1(); un2(); un3(); clearTimeout(flushT); if (cT) { clearTimeout(cT); saveCheer(); } if (bar) bar.remove(); }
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
