// مشاريع المعلمين: دردشة حية وبنود للقرار بين المعلم وإدارة الموقع – MR.MAS
// projects/{المعلم__المرحلة__بصمة المادة}: المشروع الواحد = المادة + المرحلة + المعلم
// projects/{id}/msgs/{m}: رسالة نصية (kind = text) أو بند للقرار (kind = item)
// kind = file: ملف أو رسالة صوتية، والملف نفسه في تخزين Cloudflare (assets/files.js)
// projectBase/{id}: أساس المشروع (الكتاب والخطة والنتاجات…)، يراه مدير الموقع وحده
import { onSnapshot, orderBy, limit, writeBatch } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { db, auth, esc, doc, getDoc, setDoc, updateDoc, collection, query, where, getDocs, serverTimestamp, errAr, toDate, gradeName } from "./fb.js";
import { icon } from "./icons.js";
import { setMsg } from "./ui.js";
import { accSvc } from "./email.js";
import { filesOn, upload, fileUrl, download, removeFile, usage, record, stopRec, canRec, kindOf, sizeAr, timeAr, saved, ACCEPT } from "./files.js";

export const STAGES = { l: "الأساسية الدنيا", m: "الأساسية العليا", h: "الثانوية" };
export const stageOf = g => (g <= 4 ? "l" : g <= 9 ? "m" : "h");
const DEC = { wait: ["ينتظر القرار", "pending"], ok: ["معتمد", "active"], edit: ["طُلب تعديل", "pending"], del: ["طُلب حذفه", "blocked"], ans: ["وصل الرد", "active"], done: ["نُفّذ", "active"] };
const BASE = { book: "كتاب المادة", plan: "تحليل الخطة الفصلية", outcomes: "الأهداف والنتاجات", media: "وسائل العرض والتفاعل", skills: "السكيلز المقترحة" };
const BST = { none: ["لم يبدأ", "nt"], wait: ["ينتظر موافقتك", "pending"], ok: ["جاهز", "active"] };
const REQ = { new: "جديد", work: "قيد التجهيز", review: "عند المعلم للمراجعة", changes: "طلب تعديل", done: "معتمد", rejected: "معتذر عنه" };
const rows = r => r.docs.map(d => ({ id: d.id, ...d.data() }));
const okUrl = u => /^https:\/\/[^\s"'<>]+$/i.test(u) || /^\/[^\/\s"'<>][^\s"'<>]*$/.test(u);
const when = t => { const d = typeof t === "number" ? new Date(t) : toDate(t); if (!d) return "الآن"; const o = { hour: "numeric", minute: "2-digit" }; return d.toLocaleString("ar-EG-u-nu-latn", d.toDateString() === new Date().toDateString() ? o : { day: "numeric", month: "long", ...o }); };
const link = s => esc(s).replace(/https:\/\/[^\s<]+/g, u => `<a href="${u}" target="_blank" rel="noopener">${u}</a>`);
const title = p => `${p.subject} – ${STAGES[p.stage] || ""}`;
const sha = async s => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map(x => x.toString(16).padStart(2, "0")).join("");
export const projectId = async (uid, subject, stage) => `${uid}__${stage}__${await sha(subject)}`;

const CSS = `.pjh{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:12px}.pjh h2{margin:0}.pjh>div{min-width:0}
.pjt{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}.pjt .btn[aria-pressed=true]{background:var(--ink);color:var(--card);border-color:var(--ink)}.pj .btn{min-height:44px}
.pjr{display:flex;align-items:center;gap:10px 18px;flex-wrap:wrap;padding:14px 0;border-top:1px solid var(--line)}.pjr>div{flex:1 1 220px;min-width:0}.pjr b{display:block;overflow-wrap:anywhere}.pjr small{color:var(--mut);font-size:14px}
.pjg{display:grid;grid-template-columns:minmax(0,1fr) 320px;gap:16px;align-items:start}.pjg .card{margin:0}.pjs{display:grid;gap:16px}
.pjc{padding:0!important;display:flex;flex-direction:column;overflow:hidden}.pjm{height:min(60vh,560px);overflow-y:auto;padding:16px;display:flex;flex-direction:column;gap:10px;overscroll-behavior:contain}
.pjm>*{flex:none}.bb{max-width:min(460px,88%);padding:8px 14px;border-radius:var(--r-l);background:var(--ctrack);white-space:pre-wrap;overflow-wrap:anywhere;align-self:flex-start}.bb.me{align-self:flex-end;background:var(--soft)}.bb small{display:block;color:var(--mut);font-size:13px;white-space:normal}
.it{width:min(460px,100%);box-sizing:border-box;border:1px solid var(--line);border-radius:var(--r-l);padding:14px;background:var(--card);align-self:flex-start}.it.me{align-self:flex-end}.it h3{margin:0;font-size:17px;overflow-wrap:anywhere}.it p{margin:8px 0 0;white-space:pre-wrap;overflow-wrap:anywhere}
.it img,.it video{display:block;max-width:100%;border-radius:var(--r-m);margin-top:10px}.it audio{width:100%;margin-top:10px}.it .q{background:var(--soft);border-radius:var(--r-m);padding:8px 12px}.ith{display:flex;justify-content:space-between;align-items:flex-start;gap:8px}
.it .msg{margin:0;min-height:0}.pj .pill.nt{background:var(--ctrack);color:var(--mut)}
.ita{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}.ita .btn{flex:1 1 90px}.it textarea{margin-top:10px}
.pjf{border-top:1px solid var(--line);padding:12px 16px;display:flex;gap:8px;flex-wrap:wrap;align-items:flex-end}.pjf label{flex-basis:100%;margin:0;font-size:14px}.pjf [type=submit]{margin-inline-start:auto}.pjf textarea{flex:1 1 100%;min-width:0;margin:0;resize:vertical}
.pjf [hidden],.pjv[hidden]{display:none}.pjv{border-top:1px solid var(--line);padding:12px 16px;display:flex;gap:8px 12px;flex-wrap:wrap;align-items:center}.pjv audio{flex:1 1 220px;min-width:0;height:44px}.pjv b{font-variant-numeric:tabular-nums}.pjv .dot{width:12px;height:12px;border-radius:50%;background:var(--no);flex:none}.pjv progress{flex:1 1 140px;min-width:0;accent-color:var(--gold)}.pjv span{min-width:0;overflow-wrap:anywhere}
@media(prefers-reduced-motion:no-preference){.pjv .dot{animation:pjrec 1.2s ease-in-out infinite}@keyframes pjrec{50%{opacity:.35}}}
.mf{margin-top:6px;white-space:normal}.mf img,.mf video{display:block;max-width:100%;max-height:320px;border-radius:var(--r-m);margin-top:0}.mf audio{display:block;width:min(320px,100%);margin-top:0}.mfr{display:flex;gap:4px 10px;flex-wrap:wrap;align-items:center;margin-top:6px}.mfr>span{flex:1 1 130px;min-width:0;overflow-wrap:anywhere}.bb .mfr small{display:inline}.bb.f{width:min(360px,88%);box-sizing:border-box}
.rc{list-style:none;margin:10px 0 0;padding:0;display:grid;gap:10px}.rc li{border:1px solid var(--line);border-radius:var(--r-m);padding:10px 12px}.rc li>b{display:block;font-weight:600;overflow-wrap:anywhere}.rc .ita{margin-top:8px}.rc li.on{border-color:var(--no)}
.pjl{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 0;border-top:1px solid var(--line)}.pjl>:first-child{min-width:0;overflow-wrap:anywhere}
@media(max-width:1000px){.pjg{grid-template-columns:minmax(0,1fr)}}`;
function css() { if (!document.getElementById("pjCss")) { const s = document.createElement("style"); s.id = "pjCss"; s.textContent = CSS; document.head.appendChild(s); } }

// متابعة حية تتوقف وحدها عند مغادرة الصفحة أو فتح مشروع آخر
let live = [];
const stop = () => { live.forEach(u => u()); live = []; };
const watch = (box, q, f, bad) => { const u = onSnapshot(q, s => { if (!box.isConnected) return u(); f(s); }, bad); live.push(u); };

/* ===== الكتابة ===== */
const last = (by, text) => ({ lastText: text.replace(/\s+/g, " ").slice(0, 110), lastBy: by, lastAt: serverTimestamp(), ...(by === "t" ? { aUn: true } : { tUn: true, aUn: false }) });
// يُستدعى عند أول طلب من المعلم. لا يعطّل الطلب نفسه إن تعذّر
export async function ensureProject(t, subject, stage, by, text) {
  const id = await projectId(t.uid, subject, stage), ref = doc(db, "projects", id);
  const has = (await getDocs(query(collection(db, "projects"), where("uid", "==", t.uid)))).docs.some(d => d.id === id);
  if (has) { if (text) await updateDoc(ref, last(by, text)); }
  else await setDoc(ref, { uid: t.uid, teacherName: t.name || "", subject, stage, status: "open", createdAt: serverTimestamp(), lastText: (text || "").slice(0, 110), lastBy: by, lastAt: serverTimestamp(), aUn: by === "t", tUn: false });
  return id;
}
const post = async (p, by, m, text) => { const b = writeBatch(db); b.set(doc(collection(db, "projects", p.id, "msgs")), { by, at: serverTimestamp(), ...m }); b.update(doc(db, "projects", p.id), last(by, text)); await b.commit(); };
// بند جديد. type: dec للاعتماد والحذف والتعديل، pick للاختيار، ask لسؤال مفتوح
export const addItem = (p, x) => {
  const o = { type: ["pick", "ask", "rec"].includes(x.type) ? x.type : "dec", title: String(x.title || "").trim(), text: String(x.text || "").trim(), url: String(x.url || "").trim(), lesson: String(x.lesson || "").trim(), opts: (x.opts || []).map(s => String(s).trim()).filter(Boolean), ...(x.f ? { f: x.f } : {}) };
  if (o.title.length < 2) throw new Error("اكتب عنوان البند.");
  if (o.url && !okUrl(o.url)) throw new Error("الرابط يبدأ بـ https:// أو بـ / لصفحة داخل الموقع.");
  if (o.type === "pick" && o.opts.length < 2) throw new Error("اكتب خيارين على الأقل، كل خيار في سطر.");
  if (o.type === "rec" && (!o.opts.length || o.opts.length > 40)) throw new Error("اكتب من جملة إلى 40 جملة، كل جملة في سطر.");
  return post(p, "a", { kind: "item", ...o, status: "wait", ans: "", hist: [], v: 1, ...(o.type === "rec" ? { rec: {} } : {}) }, (o.type === "rec" ? "جمل للتسجيل: " : "بند للقرار: ") + o.title);
};

/* ===== عرض الرسائل ===== */
const mf = f => f && f.key ? (f.gone ? '<p class="hint">حُذف هذا الملف.</p>' : `<div class="mf" data-k="${esc(f.key)}" data-n="${esc(f.name || "ملف")}" data-z="${Number(f.size) || 0}" data-u="${Number(f.dur) || 0}"></div>`) : "";
// يملأ مكان الملف: الصور والصوت تظهر وحدها، والفيديو والمستندات عند الضغط
function mount(el, del) {
  const k = el.dataset.k, n = el.dataset.n, z = +el.dataset.z, d = +el.dataset.u, t = kindOf(k), B = document.createElement("div"), R = document.createElement("div"), err = e => { let p = el.querySelector(".msg"); if (!p) { p = document.createElement("p"); p.className = "msg"; p.setAttribute("role", "alert"); el.append(p); } setMsg(p, e ? e.message : ""); };
  R.className = "mfr"; R.innerHTML = `<span><bdi>${d ? "صوت " + timeAr(d) : esc(n)}</bdi><small> · <bdi>${sizeAr(z)}</bdi></small></span>`; el.append(B, R);
  const btn = (x, f, c = "ghost") => { const b = document.createElement("button"); b.type = "button"; b.className = "btn sm " + c; b.textContent = x; b.onclick = async () => { b.disabled = true; err(null); try { await f(b); } catch (e) { err(e.code ? new Error(errAr(e)) : e); } b.disabled = false; }; R.append(b); return b; };
  const show = async () => { const u = await fileUrl(k); if (t === "img") { B.innerHTML = `<a href="${u}" target="_blank" rel="noopener"><img alt="${esc(n)}"></a>`; B.querySelector("img").src = u; } else { const a = document.createElement(t === "vid" ? "video" : "audio"); a.controls = true; a.playsInline = true; a.src = u; B.replaceChildren(a); return a; } };
  const auto = b => show().then(() => b && b.remove()).catch(e => { err(e); if (!b) { const x = btn("إعادة المحاولة", () => show().then(() => { err(null); x.remove(); })); } });
  if (t === "aud" || t === "img" && z < 6e6) auto(); else if (t !== "doc") { const b = btn(t === "vid" ? "تشغيل" : "عرض", async () => { const a = await show(); b.remove(); if (a) a.play().catch(() => {}); }); saved(k).then(y => y && auto(b)); }
  btn("تنزيل", () => download(k, d ? `${n.replace(/\.\w+$/, "")}.${k.split(".").pop()}` : n)); if (del) btn("حذف", () => del(k), "no");
}
// مراجعة المدير مرتبطة بالتسجيل نفسه (k)، فإذا أعاد المعلم التسجيل عادت الجملة إلى المراجعة
const rv = (m, i) => { const x = (m.rec || {})[i], v = (m.rev || {})[i]; return x && v && v.k === x.key ? v.s : ""; };
const redo = m => (m.opts || []).filter((_, i) => rv(m, i) === "redo").length;
const recHTML = (m, can, adm) => `<ol class="rc">${(m.opts || []).map((s, i) => { const x = (m.rec || {})[i], v = (m.rev || {})[i], st = rv(m, i), id = `${m.id}_${i}`, D = `data-i="${i}"`;
  return `<li data-ln="${m.id}:${i}"><div class="ith"><b>${esc(s)}</b>${st ? `<span class="pill ${st === "ok" ? "active" : "blocked"}">${st === "ok" ? "مقبول" : "مطلوب إعادته"}</span>` : x && adm ? '<span class="pill pending">للمراجعة</span>' : ""}</div>${x ? mf(x) : can ? "" : '<small class="hint">لم تُسجَّل بعد</small>'}
   ${v && v.n && (st || adm) ? `<p class="q">${st ? "الملاحظة: " : "ملاحظتك على التسجيل السابق: "}${esc(v.n)}</p>` : ""}
   ${can && st !== "ok" ? `<div class="ita"><button class="btn sm ${x && !st ? "ghost" : ""}" type="button" data-rs="${m.id}" ${D}>${x ? "إعادة التسجيل" : "سجّل"}</button></div>` : ""}
   ${adm && x ? `<div class="ita">${st !== "ok" ? `<button class="btn sm ok" type="button" data-ra="${m.id}" ${D}>قبول</button>` : ""}${st !== "redo" ? `<button class="btn sm ghost" type="button" data-rq="${m.id}" ${D}>طلب إعادة</button>` : ""}</div>
   <div data-box="${id}" hidden><label for="rv_${id}">ملاحظات للمعلم (اختياري)</label><textarea id="rv_${id}" rows="2" maxlength="500" placeholder="مثال: ارفع صوتك قليلًا، وقف عند الفاصلة"></textarea><div class="ita"><button class="btn sm" type="button" data-rd="${m.id}" ${D}>إرسال طلب الإعادة</button><button class="btn sm ghost" type="button" data-rk="${m.id}" ${D}>قبول مع الملاحظة</button></div></div>` : ""}</li>`; }).join("")}</ol>`;
const media = u => !u || !okUrl(u) ? "" : /\.(png|jpe?g|webp|gif)(\?|$)/i.test(u) ? `<a href="${esc(u)}" target="_blank" rel="noopener"><img src="${esc(u)}" alt="معاينة البند" loading="lazy"></a>` : /\.(mp3|m4a|wav|ogg)(\?|$)/i.test(u) ? `<audio controls preload="none" src="${esc(u)}"></audio>` : /\.(mp4|webm)(\?|$)/i.test(u) ? `<video controls preload="none" src="${esc(u)}"></video>` : `<p><a class="btn sm" href="${esc(u)}" target="_blank" rel="noopener">فتح المعاينة</a></p>`;
function itemHTML(m, admin, open, ed) {
  const st = DEC[m.status] || DEC.wait, mine = admin, rd = m.type === "rec" && m.status === "wait" ? redo(m) : 0, label = rd ? (admin ? "طُلبت إعادة" : "مطلوب إعادة تسجيل") : !admin && m.status === "wait" ? "ينتظر قرارك" : st[0];
  const act = admin ? (open ? `<button class="btn sm ghost" type="button" data-e="${m.id}">${m.status === "edit" ? "تعديل وإعادة إرسال" : "تعديل البند"}</button>${!["wait", "done"].includes(m.status) ? `<button class="btn sm ok" type="button" data-x="${m.id}">نُفّذ</button>` : ""}${m.type === "rec" && m.status !== "done" && (m.opts || []).every((_, i) => (m.rec || {})[i]) && (m.opts || []).filter((_, i) => rv(m, i) !== "ok").length > 1 ? `<button class="btn sm" type="button" data-rl="${m.id}">قبول كل التسجيلات</button>` : ""}` : "")
    : !open || m.status === "done" || m.type === "rec" && m.status === "ok" ? "" : m.status !== "wait" && ed !== m.id ? `<button class="btn sm ghost" type="button" data-w="${m.id}">${m.type === "rec" ? "تغيير التسجيل" : m.type === "dec" ? "تغيير القرار" : "تغيير الرد"}</button>`
    : m.type === "pick" ? (m.opts || []).map((o, i) => `<button class="btn sm ${m.ans === o ? "" : "ghost"}" type="button" data-o="${m.id}" data-i="${i}">${esc(o)}</button>`).join("")
    : m.type === "rec" ? `<button class="btn sm ok" type="button" data-rf="${m.id}">إرسال التسجيلات</button>`
    : m.type === "ask" ? `<button class="btn sm ok" type="button" data-s="${m.id}" data-to="ans">إرسال الرد</button>`
    : `<button class="btn sm ok" type="button" data-d="${m.id}" data-to="ok">اعتمد</button><button class="btn sm ghost" type="button" data-f="${m.id}">عدّل</button><button class="btn sm no" type="button" data-d="${m.id}" data-to="del">احذف</button>`;
  const ask = !admin && open && m.type === "ask" && (m.status === "wait" || ed === m.id);
  return `<article class="it ${mine ? "me" : ""}" data-it="${m.id}"><div class="ith"><h3>${esc(m.title)}</h3><span class="pill ${st[1]}">${label}</span></div>${m.lesson ? `<small class="hint">درس ${esc(m.lesson)}</small>` : ""}
   ${m.text ? `<p>${link(m.text)}</p>` : ""}${media(m.url)}${mf(m.f)}${m.type === "rec" ? recHTML(m, !admin && open && (m.status === "wait" || ed === m.id), admin && open && m.status !== "done") : ""}${m.ans && !ask ? `<p class="q">${m.type === "dec" ? "التعديل المطلوب: " : "الرد: "}${link(m.ans)}</p>` : ""}
   <div data-box="${m.id}" ${ask ? "" : "hidden"}><label for="tx_${m.id}">${m.type === "ask" ? "ردّك" : "ما التعديل المطلوب؟"}</label><textarea id="tx_${m.id}" rows="3" maxlength="1000">${esc(m.ans || "")}</textarea>${m.type === "dec" ? `<button class="btn sm" type="button" data-s="${m.id}" data-to="edit" style="margin-top:8px">إرسال التعديل</button>` : ""}</div>
   ${act ? `<div class="ita">${act}</div>` : ""}<p class="msg" data-m="${m.id}" aria-live="polite"></p></article>`;
}

/* ===== صفحة المشروع ===== */
async function openProject(box, ctx, p, back) {
  stop(); stopRec(); const admin = ctx.isAdmin, by = admin ? "a" : "t"; let msgs = [], ed = "", n = 60, reqs = [], base = {}, seen = "";
  box.innerHTML = `<div class="pj"><div class="pjh"><div>${back ? '<button class="btn sm ghost" type="button" id="pjB">→ كل المشاريع</button>' : ""}<h2>${esc(title(p))}${admin ? " – " + esc(p.teacherName) : ""}</h2></div>
    ${admin ? '<div class="pjt" style="margin:0"><button class="btn sm ghost" type="button" id="pjW">تنبيه بواتساب</button><button class="btn sm ghost" type="button" id="pjS">رسالة جوال</button><button class="btn sm ghost" type="button" id="pjA"></button></div>' : ""}</div><p class="msg" id="pjM" aria-live="polite"></p>
   <div class="pjg"><div class="card pjc"><div class="pjm" id="pjL" role="log" aria-label="الدردشة" tabindex="0"><p class="loading">جارٍ التحميل…</p></div>
    <div class="pjv" id="pjU" hidden></div><div class="pjv" id="pjV" hidden></div><form class="pjf" id="pjF"><label for="pjT">${admin ? "رسالة إلى المعلم" : "رسالة إلى إدارة الموقع"}</label><textarea id="pjT" rows="2" maxlength="2000"></textarea>${admin ? '<button class="btn sm ghost" type="button" id="pjI">+ بند للقرار</button>' : ""}<button class="btn sm ghost" type="button" id="pjP" hidden>إرفاق ملف</button><button class="btn sm ghost" type="button" id="pjC" hidden>تسجيل صوتي</button><input type="file" id="pjQf" multiple accept="${ACCEPT}" hidden aria-label="اختيار الملفات"><button class="btn sm gold" type="submit">إرسال</button></form></div>
    <div class="pjs"><div class="card" id="pjD"></div><div class="card" id="pjR"></div>${admin ? '<div class="card" id="pjE"></div>' : ""}</div></div></div>`;
  const $ = s => box.querySelector(s), L = $("#pjL"), say = (t, ok) => setMsg($("#pjM"), t, ok), bad = e => say(e.code ? errAr(e) : e.message), M = id => msgs.find(m => m.id === id);
  let late = false; const draw = () => { if (line) { late = true; return; } late = false;
    const end = L.scrollHeight - L.scrollTop - L.clientHeight < 80, open = p.status === "open", keep = {}; L.querySelectorAll("textarea").forEach(t => { if (t.closest("[data-box]") && !t.closest("[data-box]").hidden) keep[t.id] = [t.value, document.activeElement === t]; });
    const top = msgs[0] && msgs[0].id, old = new Map(), play = new Set(); L.querySelectorAll(".mf").forEach(e => { const a = e.querySelector("audio,video"); if (a && !a.paused) play.add(a); old.set(e.dataset.k, e); });
    L.innerHTML = (msgs.length >= n ? '<button class="btn sm ghost" type="button" id="pjO" style="align-self:center">عرض الأقدم</button>' : "") + (msgs.length ? msgs.map(m => m.kind === "item" ? itemHTML(m, admin, open, ed) : `<div class="bb ${m.by === by ? "me" : ""} ${m.f ? "f" : ""}" data-fm="${m.id}">${link(m.text || "")}${mf(m.f)}<small>${m.by === by ? "أنت" : admin ? esc(p.teacherName) : "إدارة الموقع"} · ${esc(when(m.at))}</small></div>`).join("") : `<p class="empty">لا رسائل بعد. ${admin ? "اكتب رسالة أو أضف بندًا للقرار." : "اكتب رسالتك، وستصلك هنا بنود الدرس لتقررها."}</p>`);
    for (const id in keep) { const t = document.getElementById(id); if (t) { t.closest("[data-box]").hidden = false; t.value = keep[id][0]; if (keep[id][1]) t.focus(); } }
    // الملف المعروض يبقى مكانه عند وصول رسالة جديدة، ولا ينقطع الصوت
    L.querySelectorAll(".mf").forEach(e => { const o = old.get(e.dataset.k); if (o) return e.replaceWith(o); const h = e.closest("[data-fm]"); mount(e, admin && h ? k => drop(h.dataset.fm, k) : null); }); play.forEach(a => a.isConnected && a.play().catch(() => {}));
    if (end || !seen) L.scrollTop = L.scrollHeight; seen = top || "x";
    const it = msgs.filter(m => m.kind === "item"), w = it.filter(m => m.status === "wait").length;
    $("#pjD").innerHTML = `<h2>بنود القرار</h2>${it.length ? `<p class="hint">${w ? (admin ? "عند المعلم: " : "تنتظر قرارك: ") + w : "لا بنود معلقة."}</p>` + it.map(m => `<div class="pjl"><button type="button" class="btn sm ghost" data-g="${m.id}" style="border:0;padding:0;justify-content:flex-start;text-align:start">${esc(m.title)}</button><span class="pill ${(DEC[m.status] || DEC.wait)[1]}">${(DEC[m.status] || DEC.wait)[0]}</span></div>`).join("") : '<p class="hint">لا توجد بنود بعد.</p>'}`;
    box.querySelectorAll("[data-g]").forEach(b => b.onclick = () => { const a = L.querySelector(`[data-it="${b.dataset.g}"]`); if (a) a.scrollIntoView({ block: "center" }); });
    const O = $("#pjO"); if (O) O.onclick = () => { n += 60; listen(); };
    const on = (k, f) => L.querySelectorAll(`[data-${k}]`).forEach(b => b.onclick = async () => { const m = M(b.dataset[k]), out = L.querySelector(`[data-m="${m.id}"]`); b.disabled = true; try { await f(m, b); } catch (e) { setMsg(out, e.code ? errAr(e) : e.message); } b.disabled = false; });
    const decide = async (m, s, t) => { const b = writeBatch(db); b.update(doc(db, "projects", p.id, "msgs", m.id), { status: s, ans: t, ansAt: serverTimestamp(), hist: [...(m.hist || []), { s, t, v: m.v || 1, at: Date.now() }] }); b.update(doc(db, "projects", p.id), last("t", `${s === "ans" ? "ردّ على" : s === "ok" ? "اعتمد" : s === "del" ? "طلب حذف" : "طلب تعديل"} البند: ${m.title}`)); ed = ""; await b.commit(); };
    on("d", (m, b) => decide(m, b.dataset.to, "")); on("o", (m, b) => decide(m, "ans", m.opts[b.dataset.i]));
    on("s", async (m, b) => { const t = document.getElementById("tx_" + m.id).value.trim(); if (t.length < 2) throw new Error(m.type === "ask" ? "اكتب ردّك أولًا." : "اكتب التعديل المطلوب أولًا."); const x = L.querySelector(`[data-box="${m.id}"]`); x.hidden = true; try { await decide(m, b.dataset.to, t); } catch (e) { x.hidden = false; throw e; } });
    on("f", m => { const x = L.querySelector(`[data-box="${m.id}"]`); x.hidden = false; x.querySelector("textarea").focus(); }); on("w", m => { ed = m.id; draw(); });
    on("rs", (m, b) => recLine(m, +b.dataset.i, b)); on("rf", m => { const n = (m.opts || []).length, c = m.opts.filter((_, i) => (m.rec || {})[i]).length; if (line) throw new Error("أوقف التسجيل أولًا."); if (redo(m)) throw new Error("أعد تسجيل الجمل المطلوب إعادتها أولًا."); if (c < n) throw new Error(`سجّلت ${c} من ${n}. أكمل بقية الجمل ثم أرسل.`); return decide(m, "ans", n === 1 ? "سُجّلت الجملة" : `سُجّلت كل الجمل (${n})`); });
    const review = (m, I, s, n) => { const v = { ...(m.rev || {}) }; I.forEach(i => { v[i] = { s, n, k: m.rec[i].key, at: Date.now() }; }); const x = { ...m, rev: v }, all = m.opts.every((_, i) => rv(x, i) === "ok"), b = writeBatch(db);
      b.update(doc(db, "projects", p.id, "msgs", m.id), { rev: v, status: all ? "ok" : redo(x) ? "wait" : m.status }); b.update(doc(db, "projects", p.id), last("a", all ? `قُبلت كل تسجيلات: ${m.title}` : s === "ok" ? `قُبل تسجيل في: ${m.title}` : `طلب إعادة تسجيل في: ${m.title}`)); return b.commit(); };
    const noted = async (m, b, s) => { const i = +b.dataset.i, T = document.getElementById(`rv_${m.id}_${i}`), x = T.closest("[data-box]"); x.hidden = true; try { await review(m, [i], s, T.value.trim()); } catch (e) { x.hidden = false; throw e; } };
    on("ra", (m, b) => review(m, [+b.dataset.i], "ok", "")); on("rl", m => review(m, m.opts.map((_, i) => i).filter(i => rv(m, i) !== "ok"), "ok", "")); on("rd", (m, b) => noted(m, b, "redo")); on("rk", (m, b) => noted(m, b, "ok"));
    on("rq", (m, b) => { const T = document.getElementById(`rv_${m.id}_${b.dataset.i}`); T.closest("[data-box]").hidden = false; T.focus(); });
    on("x", m => updateDoc(doc(db, "projects", p.id, "msgs", m.id), { status: "done" })); on("e", m => itemForm(m));
  };
  const drop = async (id, k) => { if (!confirm("سيُحذف الملف نهائيًا من الموقع ولا يمكن استرجاعه. هل تحذفه؟")) return; await removeFile(k); await updateDoc(doc(db, "projects", p.id, "msgs", id), { "f.gone": true }); };
  /* الملفات والرسائل الصوتية */
  const U = $("#pjU"), V = $("#pjV"), sendFile = (f, dur) => post(p, by, { kind: "file", text: "", f: dur ? { ...f, dur } : f }, dur ? `رسالة صوتية ${timeAr(dur)}` : "ملف: " + f.name);
  const put = async (file, dur) => { const w = document.createElement("div"); w.className = "pjv"; w.style.cssText = "border:0;padding:0;flex:1 1 100%"; U.append(w); U.hidden = false; const gone = () => { w.remove(); U.hidden = !U.children.length; };
    const go = async () => { const c = new AbortController(); w.innerHTML = `<span>${dur ? "رسالة صوتية" : esc(file.name)}</span><progress max="1" value="0" aria-label="تقدم الرفع"></progress><button type="button" class="btn sm ghost">إلغاء</button>`; w.querySelector("button").onclick = () => c.abort();
      try { const f = await upload(p.id, file, x => { w.querySelector("progress").value = x; }, c.signal); seen = ""; await sendFile(f, dur); gone(); }
      catch (e) { if (e.off) return gone(); w.innerHTML = `<span role="alert">${esc(e.code ? errAr(e) : e.message)}</span>${e.bad ? "" : '<button type="button" class="btn sm" data-r>إعادة المحاولة</button>'}<button type="button" class="btn sm ghost">إزالة</button>`; const a = w.querySelector("[data-r]"); if (a) a.onclick = go; w.querySelector(".ghost").onclick = gone; } };
    await go(); };
  const voice = async () => { say(""); let me; V.hidden = false; V.innerHTML = '<span class="dot" aria-hidden="true"></span><b>0:00</b><span>جارٍ التسجيل، والحد 5 دقائق</span><button type="button" class="btn sm">إيقاف</button><button type="button" class="btn sm ghost">إلغاء</button>'; const T = V.querySelector("b"), [a, b] = V.querySelectorAll("button"); const off = () => { V.hidden = true; V.innerHTML = ""; $("#pjC").disabled = false; }; $("#pjC").disabled = true;
    try { me = await record({ tick: x => { T.textContent = timeAr(x); }, ended: o => { if (!V.isConnected) return; if (!o) return off(); const u = URL.createObjectURL(o.file); V.innerHTML = `<audio controls src="${u}"></audio><button type="button" class="btn sm gold">إرسال</button><button type="button" class="btn sm ghost">إعادة التسجيل</button><button type="button" class="btn sm no">حذف</button>`; const [s, g, d] = V.querySelectorAll("button"); s.onclick = () => { off(); put(o.file, o.dur); }; g.onclick = voice; d.onclick = off; s.focus(); } }); a.onclick = me.stop; b.onclick = me.cancel; a.focus(); }
    catch (e) { off(); bad(e); } };
  // بند التسجيل: كل جملة تُرفع وحدها فور الانتهاء منها، فلا يضيع شيء إن انقطع الاتصال
  let line = null; const recLine = async (m, i, b) => { if (line) return line.stop(); const li = b.closest("li"), out = L.querySelector(`[data-m="${m.id}"]`); setMsg(out, "");
    if (!(await filesOn())) throw new Error("تخزين الملفات غير مفعّل بعد.");
    await new Promise(async (ok, no) => { try { line = await record({ max: 120, tick: x => { b.textContent = `إيقاف ${timeAr(x)}`; }, ended: async o => { line = null; if (late) setTimeout(() => { if (!line) draw(); }, 0); li.classList.remove("on"); if (!o) { b.textContent = "سجّل"; return ok(); } b.disabled = true; b.textContent = "جارٍ الحفظ…";
        try { const f = await upload(p.id, o.file); await updateDoc(doc(db, "projects", p.id, "msgs", m.id), { ["rec." + i]: { ...f, name: `${i + 1}`, dur: o.dur } }); ok(); } catch (e) { b.textContent = "سجّل"; no(e); } } }); li.classList.add("on"); b.textContent = "إيقاف 0:00"; b.disabled = false; } catch (e) { no(e); } }); };
  filesOn().then(y => { if (!y || !L.isConnected) return; $("#pjP").hidden = false; $("#pjC").hidden = !canRec(); });
  $("#pjP").onclick = () => $("#pjQf").click(); $("#pjQf").onchange = e => { const F = [...e.target.files]; e.target.value = ""; (async () => { for (const f of F.slice(0, 10)) await put(f); })(); if (F.length > 10) say("يمكن رفع 10 ملفات في المرة الواحدة. رُفعت أول 10."); }; $("#pjC").onclick = voice;
  const itemForm = m => { const x = m || { type: "dec", lesson: ((reqs.filter(r => !["done", "rejected"].includes(r.status))[0]) || {}).lesson || "" };
    ctx.openModal(m ? "تعديل البند" : "بند للقرار", `${m ? "" : `<label for="i_k">نوع البند</label><select id="i_k"><option value="dec">قرار: اعتمد أو عدّل أو احذف</option><option value="pick">اختيار من عدة خيارات</option><option value="ask">سؤال مفتوح</option><option value="rec">جمل يسجلها المعلم بصوته</option></select>`}
     <label for="i_t">عنوان البند</label><input id="i_t" maxlength="120" value="${esc(x.title || "")}"><label for="i_b">الشرح (اختياري)</label><textarea id="i_b" rows="4" maxlength="3000">${esc(x.text || "")}</textarea>
     <div id="i_w" ${["pick", "rec"].includes(x.type) ? "" : "hidden"}><label for="i_o" id="i_ol">${x.type === "rec" ? "الجمل، كل جملة في سطر" : "الخيارات، كل خيار في سطر"}</label><textarea id="i_o" rows="5" maxlength="6000">${esc((x.opts || []).join("\n"))}</textarea></div>
     <label for="i_u">رابط المعاينة (اختياري)</label><input id="i_u" dir="ltr" maxlength="500" value="${esc(x.url || "")}" placeholder="https://…"><div id="i_fw" hidden><label for="i_f">ملف المعاينة (اختياري)</label><input id="i_f" type="file" accept="${ACCEPT}">${x.f && !x.f.gone ? `<p class="hint">الملف الحالي: ${esc(x.f.name)}. يبقى ما لم تختر غيره.</p>` : ""}</div><label for="i_l">الدرس (اختياري)</label><input id="i_l" maxlength="150" value="${esc(x.lesson || "")}">${m && m.status !== "wait" ? '<p class="hint">بعد الحفظ يعود البند إلى المعلم ليقرر من جديد، ويبقى قراره السابق محفوظًا.</p>' : ""}`, async () => {
      const q = i => document.getElementById(i), d = { type: m ? m.type : q("i_k").value, title: q("i_t").value, text: q("i_b").value, url: q("i_u").value, lesson: q("i_l").value, opts: q("i_o").value.split("\n") };
      const F = q("i_f").files[0]; let f = null; const chk = F ? async () => { const S = document.querySelector("#mf [type=submit]"), t = S.textContent; try { f = await upload(p.id, F, x => { S.textContent = `رفع الملف ${Math.round(x * 100)}%`; }); } finally { S.textContent = t; } } : null;
      if (d.title.trim().length < 2) throw new Error("اكتب عنوان البند."); if (chk) await chk(); if (f) d.f = f;
      if (!m) return addItem(p, d);
      const o = { title: d.title.trim(), text: d.text.trim(), url: d.url.trim(), lesson: d.lesson.trim(), opts: d.opts.map(s => s.trim()).filter(Boolean) };
      if (o.title.length < 2) throw new Error("اكتب عنوان البند."); if (o.url && !okUrl(o.url)) throw new Error("الرابط يبدأ بـ https:// أو بـ / لصفحة داخل الموقع."); if (m.type === "pick" && o.opts.length < 2) throw new Error("اكتب خيارين على الأقل."); if (f) o.f = f;
      if (m.type === "rec") { if (!o.opts.length || o.opts.length > 40) throw new Error("اكتب من جملة إلى 40 جملة، كل جملة في سطر."); const was = m.opts || [], R = m.rec || {}, Q = m.rev || {}; o.rec = {}; o.rev = {}; o.opts.forEach((t, i) => { const j = was.indexOf(t); if (j >= 0 && R[j]) { o.rec[i] = R[j]; if (Q[j]) o.rev[i] = Q[j]; } }); }
      const b = writeBatch(db); b.update(doc(db, "projects", p.id, "msgs", m.id), { ...o, status: "wait", ans: "", v: (m.v || 1) + 1 }); b.update(doc(db, "projects", p.id), last("a", "بند معدّل: " + o.title)); await b.commit(); });
    const k = document.getElementById("i_k"); if (k) k.onchange = () => { document.getElementById("i_w").hidden = !["pick", "rec"].includes(k.value); document.getElementById("i_ol").textContent = k.value === "rec" ? "الجمل، كل جملة في سطر" : "الخيارات، كل خيار في سطر"; }; filesOn().then(y => { const w = document.getElementById("i_fw"); if (w) w.hidden = !y; }); };
  let unM = null; const listen = () => { if (unM) { unM(); live = live.filter(u => u !== unM); } watch(L, query(collection(db, "projects", p.id, "msgs"), orderBy("at", "desc"), limit(n)), s => { msgs = s.docs.map(d => ({ id: d.id, ...d.data({ serverTimestamps: "estimate" }) })).reverse(); draw(); }, bad); unM = live[live.length - 1]; };
  listen();
  const state = () => { const o = p.status === "open"; $("#pjF").hidden = !o; if (!o) say("هذا المشروع مؤرشف. محتواه محفوظ للقراءة.", true); if (admin) $("#pjA").textContent = o ? "أرشفة" : "إعادة فتح"; }; state();
  watch(L, admin ? doc(db, "projects", p.id) : query(collection(db, "projects"), where("uid", "==", ctx.uid)), s => { const d = admin ? s.data() : ((s.docs.find(x => x.id === p.id) || { data: () => null }).data()); if (!d) return; const was = p.status; Object.assign(p, d); if (was !== p.status) { state(); draw(); } const k = admin ? "aUn" : "tUn"; if (d[k] && !document.hidden) updateDoc(doc(db, "projects", p.id), { [k]: false }).then(() => ctx.badge()).catch(() => {}); }, () => {});
  if ($("#pjB")) $("#pjB").onclick = back;
  $("#pjF").onsubmit = async e => { e.preventDefault(); const T = $("#pjT"), t = T.value.trim(), b = e.submitter || $("#pjF [type=submit]"); if (!t) return T.focus(); b.disabled = true; say("");
    T.value = ""; seen = ""; try { await post(p, by, { kind: "text", text: t }, t); } catch (er) { T.value = t; bad(er); } b.disabled = false; T.focus(); };
  if (admin) {
    const hello = () => `السلام عليكم أ. ${(p.teacherName || "").split(" ")[0]}، لديك جديد في مشروع «${title(p)}» على mrmas.school`, tel = async () => { const d = await getDoc(doc(db, "users", p.uid)), t = d.exists() ? d.data().phone || "" : ""; if (!t) throw new Error("لا يوجد رقم جوال في حساب المعلم."); return t; };
    let ph = ""; tel().then(t => { ph = t; }).catch(() => {});
    $("#pjW").onclick = () => ph ? window.open("https://wa.me/970" + ph.slice(1) + "?text=" + encodeURIComponent(hello()), "_blank", "noopener") : say("لا يوجد رقم جوال في حساب المعلم.");
    $("#pjS").onclick = () => { ctx.openModal("رسالة جوال إلى المعلم", `<p>${esc(p.teacherName)} · <bdi dir="ltr">${esc(ph)}</bdi></p><label for="s_t">نص الرسالة</label><textarea id="s_t" rows="4" maxlength="200" aria-describedby="s_n">${esc(hello())}</textarea><p class="hint" id="s_n"></p>`, async () => {
        const t = document.getElementById("s_t").value.trim(); if (t.length < 5) throw new Error("اكتب نص الرسالة."); await accSvc(ctx.site, { action: "teacherSms", idToken: await auth.currentUser.getIdToken(), uid: p.uid, text: t }); say("أُرسلت الرسالة ✓", true); });
      document.querySelector("#mf [type=submit]").textContent = "إرسال من الرصيد"; const T = document.getElementById("s_t"), c = () => { const l = T.value.length; document.getElementById("s_n").textContent = `${l} حرفًا، تُحسب ${l <= 70 ? "رسالة واحدة" : Math.ceil(l / 67) === 2 ? "رسالتين" : Math.ceil(l / 67) + " رسائل"} من رصيدك.`; }; T.oninput = c; c(); };
    $("#pjA").onclick = async () => { try { p.status = p.status === "open" ? "old" : "open"; await updateDoc(doc(db, "projects", p.id), { status: p.status }); say(p.status === "open" ? "أُعيد فتح المشروع ✓" : "", true); state(); draw(); } catch (e) { bad(e); } };
    $("#pjI").onclick = () => itemForm(null);
    const drawE = () => { $("#pjE").innerHTML = `<h2>أساس المشروع</h2><p class="hint">يُجهَّز مع الدرس الأول ويُعتمد بعده. لا يراه المعلم.</p>${Object.entries(BASE).map(([k, t]) => { const x = base[k] || {}, s = BST[x.s] || BST.none; return `<div class="pjl"><button type="button" class="btn sm ghost" data-b="${k}" style="border:0;padding:0;justify-content:flex-start;text-align:start">${t}</button><span class="pill ${s[1]}">${s[0]}</span></div>`; }).join("")}`;
      box.querySelectorAll("[data-b]").forEach(b => b.onclick = () => { const k = b.dataset.b, x = base[k] || {}; ctx.openModal(BASE[k], `<label for="b_s">الحالة</label><select id="b_s">${Object.entries(BST).map(([a, c]) => `<option value="${a}" ${a === x.s ? "selected" : ""}>${c[0]}</option>`).join("")}</select><label for="b_u">الرابط (اختياري)</label><input id="b_u" dir="ltr" maxlength="500" value="${esc(x.u || "")}">${x.u && okUrl(x.u) ? `<p><a href="${esc(x.u)}" target="_blank" rel="noopener">فتح الرابط</a></p>` : ""}<label for="b_n">الخلاصة</label><textarea id="b_n" rows="7" maxlength="8000">${esc(x.n || "")}</textarea>`, async () => {
        const u = document.getElementById("b_u").value.trim(); if (u && !okUrl(u)) throw new Error("الرابط يبدأ بـ https://"); const d = { ...base, [k]: { s: document.getElementById("b_s").value, u, n: document.getElementById("b_n").value.trim() } }; await setDoc(doc(db, "projectBase", p.id), d); base = d; drawE(); }); }); };
    getDoc(doc(db, "projectBase", p.id)).then(d => { base = d.exists() ? d.data() : {}; if (L.isConnected) drawE(); }).catch(bad);
  }
  getDocs(query(collection(db, "lessonReqs"), where("uid", "==", p.uid))).then(r => { if (!L.isConnected) return; reqs = rows(r).filter(x => x.subject === p.subject && stageOf(x.grade) === p.stage).sort((a, b) => (toDate(b.at) || 0) - (toDate(a.at) || 0));
    $("#pjR").innerHTML = `<h2>دروس المشروع</h2>${reqs.length ? reqs.map(x => `<div class="pjl"><span><b>${esc(x.lesson)}</b><br><small class="hint">${esc(gradeName(x.grade))}</small></span><span>${x.url && okUrl(x.url) && (admin || ["review", "changes", "done"].includes(x.status)) ? `<a class="btn sm" href="${esc(x.url)}" target="_blank" rel="noopener">فتح</a> ` : ""}<span class="pill ${x.status === "done" ? "active" : x.status === "rejected" ? "blocked" : "pending"}">${REQ[x.status] || ""}</span></span></div>`).join("") : '<p class="hint">لا دروس بعد.</p>'}`; }).catch(bad);
}

/* ===== القوائم ===== */
let AF = { t: "open", q: "" };
export async function adminProjects(v, ctx) {
  css(); stop(); v.innerHTML = '<p class="loading">جارٍ التحميل…</p>';
  // الطلبات السابقة لنظام المشاريع تظهر مشاريعَ تُفتح عند أول دخول
  const reqs = rows(await getDocs(collection(db, "lessonReqs"))), box = document.createElement("div"); let ps = [];
  v.innerHTML = ""; v.appendChild(box);
  const all = () => { const L = ps.map(p => ({ ...p })), has = new Set(ps.map(p => p.uid + p.stage + p.subject)); reqs.forEach(r => { const s = stageOf(r.grade), k = r.uid + s + r.subject; if (!has.has(k)) { has.add(k); L.push({ uid: r.uid, teacherName: r.teacherName, subject: r.subject, stage: s, status: "open", lastText: "طلب درس: " + r.lesson, lastAt: r.at, fresh: true }); } }); L.forEach(p => { p.ls = reqs.filter(r => r.uid === p.uid && r.subject === p.subject && stageOf(r.grade) === p.stage).map(r => r.lesson); }); return L.sort((a, b) => (toDate(b.lastAt) || 0) - (toDate(a.lastAt) || 0)); };
  const F = { open: p => p.status === "open", me: p => p.status === "open" && p.aUn, him: p => p.status === "open" && p.tUn, old: p => p.status !== "open" }, N = { open: "المفتوحة", me: "جديد عليك", him: "لم يقرأها المعلم", old: "الأرشيف" };
  const list = () => { const A = all(), L = A.filter(F[AF.t]).filter(p => !AF.q || [title(p), p.teacherName, ...p.ls].join(" ").includes(AF.q));
    box.querySelector("#pjN").innerHTML = Object.keys(F).map(k => `<button class="btn sm ghost" type="button" data-t="${k}" aria-pressed="${AF.t === k}">${N[k]} (${A.filter(F[k]).length})</button>`).join("");
    box.querySelector("#pjX").innerHTML = L.length ? L.map((p, i) => `<div class="pjr"><div><b>${esc(title(p))}</b><small>${esc(p.teacherName)}${p.ls.length ? " · الدروس: " + p.ls.length : ""}</small></div><div>${esc(p.lastText || "")}<br><small>${p.lastAt ? esc(when(p.lastAt)) : ""}</small></div>${p.aUn ? '<span class="pill blocked">جديد عليك</span>' : ""}<button class="btn sm" type="button" data-p="${i}">فتح</button></div>`).join("") : `<p class="empty">${A.length ? "لا يوجد مشروع مطابق." : "لا مشاريع بعد. يُفتح المشروع تلقائيًا عند أول طلب من المعلم."}</p>`;
    box.querySelectorAll("[data-t]").forEach(b => b.onclick = () => { AF.t = b.dataset.t; list(); });
    box.querySelectorAll("[data-p]").forEach(b => b.onclick = async () => { const p = L[b.dataset.p]; b.disabled = true; try { if (p.fresh) { p.id = await ensureProject({ uid: p.uid, name: p.teacherName }, p.subject, p.stage, "a", p.lastText); } await openProject(box, ctx, p, home); } catch (e) { b.disabled = false; setMsg(box.querySelector("#pjM"), errAr(e)); } }); };
  const home = () => { stop(); box.innerHTML = `<div class="card pj"><div class="pjh"><h2>مشاريع المعلمين</h2><div><label for="pjQ" style="margin:0 0 4px">بحث</label><input id="pjQ" type="search" value="${esc(AF.q)}" placeholder="المعلم أو المادة أو الدرس"></div></div><div class="pjt" id="pjN"></div><p class="msg" id="pjM" aria-live="polite"></p><div id="pjX"><p class="loading">جارٍ التحميل…</p></div><p class="hint" id="pjZ"></p></div>`;
    filesOn().then(y => y && usage()).then(z => { const Z = box.querySelector("#pjZ"); if (z && Z) Z.textContent = `مساحة الملفات المستخدمة: ${sizeAr(z.used)} من ${Math.round(z.max / 1073741824)} جيجا. يتوقف الرفع قبل تجاوز المساحة المجانية.`; }).catch(() => {});
    box.querySelector("#pjQ").oninput = e => { AF.q = e.target.value.trim(); list(); };
    watch(box.firstChild, collection(db, "projects"), s => { ps = rows(s); list(); ctx.badge(); }, e => setMsg(box.querySelector("#pjM"), errAr(e))); };
  home();
}
export async function teacherProjects(v, ctx) {
  css(); stop(); v.innerHTML = '<p class="loading">جارٍ التحميل…</p>';
  const ps = rows(await getDocs(query(collection(db, "projects"), where("uid", "==", ctx.uid)))).sort((a, b) => (toDate(b.lastAt) || 0) - (toDate(a.lastAt) || 0)), box = document.createElement("div"); v.innerHTML = ""; v.appendChild(box);
  if (ps.length === 1) return openProject(box, ctx, ps[0], null);
  const home = () => { stop(); box.innerHTML = `<div class="card pj"><h2>مشاريعي</h2>${ps.length ? ps.map((p, i) => `<div class="pjr"><div><b>${esc(title(p))}</b><small>${esc(p.lastText || "")}</small></div>${p.tUn ? '<span class="pill blocked">جديد</span>' : ""}<button class="btn sm" type="button" data-p="${i}">فتح</button></div>`).join("") : '<p class="empty">لا مشاريع بعد. اطلب درسك الأول من «طلب تجهيز درس»، ويُفتح مشروعك تلقائيًا.</p>'}</div>`;
    box.querySelectorAll("[data-p]").forEach(b => b.onclick = () => openProject(box, ctx, ps[b.dataset.p], home)); };
  home();
}
export async function projectsCount(ctx) {
  const C = collection(db, "projects"); if (ctx.isAdmin) return (await getDocs(query(C, where("aUn", "==", true)))).docs.filter(d => d.data().status === "open").length;
  return (await getDocs(query(C, where("uid", "==", ctx.uid)))).docs.filter(d => d.data().tUn).length;
}
