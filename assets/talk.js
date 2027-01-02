// تقييم الدرس والتعليقات والردود في الصفحة التعريفية – MR.MAS
// lessonRates/{الدرس_الطالب} تقييم الطالب (خاص به) · lessonStats/{الدرس} المجموع والعدد · comments/{id} تعليق أو رد
// talkRate/{uid} مهلة الإرسال · talkFlags/{التعليق_uid} بلاغ · talkBans/{uid} موقوف عن التعليق
import { icon } from "./icons.js";
import { cleanText, noPhone } from "./words.js";
export const MAX = 300, GAP = 20, MIN = 5;
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const FS = "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
const nC = n => n === 1 ? "تعليق واحد" : n === 2 ? "تعليقان" : n <= 10 ? n + " تعليقات" : n + " تعليقًا", nV = n => n === 1 ? "تقييم واحد" : n === 2 ? "تقييمان" : n <= 10 ? n + " تقييمات" : n + " تقييمًا";
export const ago = t => { const s = (Date.now() - t) / 1000, g = (n, a, b, c) => n === 1 ? a : n === 2 ? b : n <= 10 ? `${n} ${c[0]}` : `${n} ${c[1]}`;
  return s < 60 ? "الآن" : s < 3600 ? "منذ " + g(Math.floor(s / 60), "دقيقة", "دقيقتين", ["دقائق", "دقيقة"]) : s < 86400 ? "منذ " + g(Math.floor(s / 3600), "ساعة", "ساعتين", ["ساعات", "ساعة"]) : s < 7 * 86400 ? "منذ " + g(Math.floor(s / 86400), "يوم", "يومين", ["أيام", "يومًا"]) : new Date(t).toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "long", year: "numeric" }); };
const LS = k => { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } };

export async function start(root, ctx) {
  const D = root.dataset, lid = D.lid, on = D.on === "1", fb = ctx && ctx.fb, F = fb ? await import(FS) : null, teachers = D.t.split(" ").filter(Boolean);
  const me = ctx && ctx.me, uid = ctx && ctx.user && ctx.user.uid, st = ctx && ctx.st, admin = !!(ctx && ctx.staff && (me.role === "admin" || ctx.site && ctx.site.ownerUid === uid));
  const teach = !!(ctx && ctx.staff && (teachers.includes(uid) || (me.role === "teacher" && fb.teaches(me, D.sub, D.g)))), mod = admin || (ctx && ctx.staff && me.role === "teacher" && fb.teaches(me, D.sub, D.g));
  const f = st && st.gender === "f", role = teach ? "teacher" : admin ? "admin" : st ? "student" : "";
  const C = fb && F.collection(fb.db, "comments"), d = (...p) => F.doc(fb.db, ...p);
  let L = [], S = { c: 0, s: 0 }, mine = 0, banned = false, shown = 10, openR = "", failed = false; const wide = new Set();

  async function load() {
    try {
      if (!fb) { const r = await fetch("/api/talk/" + encodeURIComponent(lid)); if (!r.ok) throw 0; const o = await r.json(); L = o.L; S = { c: o.c, s: o.s }; return; }
      const [q, s, r, b] = await Promise.all([F.getDocs(F.query(C, F.where("lid", "==", lid), F.where("hidden", "==", false), F.limit(300))), F.getDoc(d("lessonStats", lid)),
        st ? F.getDoc(d("lessonRates", lid + "_" + st.id)).catch(() => null) : null, role === "student" ? F.getDoc(d("talkBans", uid)).catch(() => null) : null]);
      L = q.docs.map(x => { const c = x.data(); return { ...c, id: x.id, at: c.at ? c.at.toMillis() : Date.now() }; });
      if (s.exists()) S = s.data(); mine = r && r.exists() ? r.data().n : 0; banned = !!(b && b.exists());
    } catch (e) { failed = true; console.warn("talk", e); }
  }
  await load();

  // ===== التقييم =====
  const star = i => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.2 6.1L12 17l-5.5 2.9 1.2-6.1L3.2 9.6l6.1-.8z"/></svg>`;
  const avg = () => S.c ? (Math.round(S.s / S.c * 10) / 10).toFixed(1).replace(".0", "") : "";
  function rateHTML() {
    const see = S.c >= MIN || ((admin || teach) && S.c > 0), line = see ? `<b class="tkv">${avg()}</b> من 5 · ${nV(S.c)}` : S.c || !fb ? `تظهر النتيجة بعد ${MIN} تقييمات` : "لا تقييمات بعد";
    return `<h2>${st ? (f ? "قيّمي الدرس" : "قيّم الدرس") : "تقييم الدرس"}</h2><div class="tkr"><div class="tkrt"><b>${st ? (mine ? (f ? "شكرًا، سُجّل تقييمكِ" : "شكرًا، سُجّل تقييمك") : "كيف كان الدرس؟") : "رأي الطلاب في الدرس"}</b><small>${line}</small></div>
     ${st ? `<div class="tks" role="radiogroup" aria-label="تقييم الدرس من خمس نجوم">${[1, 2, 3, 4, 5].map(i => `<button type="button" role="radio" aria-checked="${mine === i}" tabindex="${(mine || 1) === i ? 0 : -1}" class="${i <= mine ? "f" : ""}" data-n="${i}" aria-label="${["نجمة واحدة", "نجمتان", "ثلاث نجوم", "أربع نجوم", "خمس نجوم"][i - 1]}">${star()}</button>`).join("")}</div>` : see ? `<div class="tks ro" aria-hidden="true">${[1, 2, 3, 4, 5].map(i => `<span class="${i <= Math.round(S.s / S.c) ? "f" : ""}">${star()}</span>`).join("")}</div>` : ""}</div><p class="tkm" id="tkrm" role="status"></p>`;
  }
  async function rate(n) {
    if (n === mine) return; const was = mine, old = { ...S }; mine = n; S = { ...S, c: S.c + (was ? 0 : 1), s: S.s + n - was }; draw("rate");
    try {
      const b = F.writeBatch(fb.db), id = lid + "_" + st.id, at = F.serverTimestamp();
      was ? b.update(d("lessonRates", id), { n, at }) : b.set(d("lessonRates", id), { lid, sid: st.id, uid, n, at });
      b.set(d("lessonStats", lid), { c: F.increment(was ? 0 : 1), s: F.increment(n - was), by: id, at }, { merge: true });
      await b.commit();
    } catch (e) { mine = was; S = old; draw("rate"); say("tkrm", why(e), true); }
  }

  // ===== التعليقات =====
  const why = e => e && e.code === "permission-denied" ? "تعذّر الحفظ. انتظر قليلًا ثم حاول مرة أخرى." : "تعذّر الاتصال. تحقق من الإنترنت وحاول مرة أخرى.";
  const say = (id, t, bad) => { const x = root.querySelector("#" + id); if (x) { x.textContent = t; x.classList.toggle("bad", !!bad); } };
  const BADGE = { teacher: "معلم الدرس", admin: "مدير الموقع" };
  const face = c => c.role !== "student" ? `<span class="tka">${icon("teacher", "", 24)}${c.uid ? `<img src="/api/tphoto/${esc(c.uid)}" alt="" loading="lazy" data-ph>` : ""}</span>` : `<span class="tka e">${c.av ? esc(c.av) : icon("user", "", 24)}</span>`;
  const item = (c, rep, n) => `<article class="tkc${rep ? " r" : ""}${c.role !== "student" ? " t" : ""}${c.pin ? " p" : ""}" data-c="${esc(c.id)}">${face(c)}<div class="tkb"><header><b>${esc(c.name)}</b>${BADGE[c.role] ? `<em>${BADGE[c.role]}</em>` : ""}${c.pin ? `<em class="pn">${rep ? "أفضل إجابة" : "مثبّت"}</em>` : ""}<time>${ago(c.at)}</time></header>
    <p>${c.to ? `<span class="tkto">${esc(c.to)}</span> ` : ""}${esc(c.text)}</p>${act(c, n)}</div></article>`;
  const can = () => !!role && on && !banned;
  function act(c, n) {
    if (!role) return ""; const own = c.uid === uid, b = (k, t) => `<button type="button" data-a="${k}">${t}</button>`;
    return `<div class="tkx">${can() ? b("reply", f ? "ردّي" : "ردّ") : ""}${mod ? b("pin", c.pin ? "إلغاء التثبيت" : c.parent ? "أفضل إجابة" : "تثبيت") + b("hide", "حذف") + (c.role === "student" && !own ? b("ban", "إيقاف الطالب") : "") : own && !n ? b("del", "حذف") : !own ? b("flag", "إبلاغ") : ""}</div>`;
  }
  const form = (id, ph, btn) => `<form class="tkf" data-f="${id}"><label class="tksr" for="tk_${id || "new"}">${ph}</label><textarea id="tk_${id || "new"}" rows="2" maxlength="${MAX}" placeholder="${ph}" aria-describedby="tkm_${id || "new"}"></textarea><button class="ibtn pr" type="submit">${btn}</button><p class="tkm" id="tkm_${id || "new"}" role="status"></p></form>`;
  function listHTML() {
    const roots = L.filter(c => !c.parent).sort((a, b) => b.pin - a.pin || b.at - a.at), kids = id => L.filter(c => c.parent === id).sort((a, b) => b.pin - a.pin || a.at - b.at), vis = roots.reduce((n, r) => n + 1 + kids(r.id).length, 0);
    const top = !on ? '<p class="tkn">التعليقات مغلقة على هذا الدرس.</p>' : banned ? '<p class="tkn">أوقف المعلم التعليق من هذا الحساب.</p>' : role ? form("", role === "student" ? (f ? "اكتبي سؤالكِ أو تعليقكِ" : "اكتب سؤالك أو تعليقك") : "اكتب تعليقًا للطلاب", f ? "أرسلي" : "أرسل")
      : uid ? '<p class="tkn">التعليق متاح للطالب المقبول. اختر الطالب من <a href="/account.html">حسابي</a>.</p>' : `<p class="tkn"><a class="ibtn" href="/login.html?next=${encodeURIComponent(location.pathname.slice(1))}">سجّل الدخول لتشارك</a></p>`;
    return `<h2>أسئلة وتعليقات${vis ? `<small>${nC(vis)}</small>` : ""}</h2>${top}<div class="tkl">${failed ? '<p class="tkn">تعذّر تحميل التعليقات. <button type="button" class="tkmore" data-again>إعادة المحاولة</button></p>' : roots.length ? roots.slice(0, shown).map(r => { const K = kids(r.id), all = wide.has(r.id) || K.length <= 3, V = all ? K : K.slice(0, 2);
      return `<div class="tkg">${item(r, false, K.length)}${V.map(k => item(k, true, 0)).join("")}${all ? "" : `<button type="button" class="tkmore r" data-w="${esc(r.id)}">عرض كل الردود (${K.length})</button>`}${openR && (openR === r.id || K.some(k => k.id === openR)) ? `<div class="tkrf">${form(openR, `ردّ على ${esc((L.find(x => x.id === openR) || r).name)}`, f ? "أرسلي الردّ" : "أرسل الردّ")}</div>` : ""}</div>`; }).join("") + (roots.length > shown ? '<button type="button" class="tkmore" data-more>عرض تعليقات أقدم</button>' : "") : `<p class="tkn">${role === "student" ? (f ? "لا تعليقات بعد. كوني أول من يسأل." : "لا تعليقات بعد. كن أول من يسأل.") : "لا تعليقات بعد."}</p>`}</div>`;
  }
  root.innerHTML = '<div id="tkR"></div><div id="tkL"></div>';
  const draw = w => { if (w !== "list") root.querySelector("#tkR").innerHTML = failed ? "" : rateHTML(); if (w === "rate") return;
    const keep = (root.querySelector("#tk_new") || {}).value || ""; root.querySelector("#tkL").innerHTML = listHTML(); const t = root.querySelector("#tk_new"); if (t) t.value = keep;
    root.querySelectorAll("img[data-ph]").forEach(i => i.onerror = () => i.remove()); };
  draw();

  async function send(fm) {
    const id = fm.dataset.f, ta = fm.querySelector("textarea"), mid = "tkm_" + (id || "new"), text = noPhone(cleanText(ta.value, MAX)).slice(0, MAX), to = id && L.find(c => c.id === id), bt = fm.querySelector("button");
    if (!text) { say(mid, "اكتب شيئًا أولًا.", true); return ta.focus(); }
    const left = GAP - Math.floor((Date.now() - Number(LS("mrmasTalkAt") || 0)) / 1000); if (left > 0) return say(mid, `انتظر ${left} ثانية قبل تعليق جديد.`, true);
    bt.disabled = true; say(mid, "جارٍ الإرسال…");
    const ref = F.doc(C), at = F.serverTimestamp(), sh = n => { const a = String(n || "").replace(/^(أ\.|الأستاذة?|المعلمة?)\s*/, "").trim().split(/\s+/); return "أ. " + (a.length > 2 ? a[0] + " " + a[a.length - 1] : a.join(" ")); };
    const c = { lid, subject: D.sub, grade: Number(D.g), title: D.title, link: location.pathname, uid, name: role === "student" ? fb.firstName(st.name) : sh(me.name), av: role === "student" ? LS("masAv_" + st.id).slice(0, 8) : "", g: role === "student" ? st.gender || "" : "", role, text,
      parent: to ? to.parent || to.id : "", toId: to ? to.id : "", to: to && to.parent ? to.name : "", toUid: to ? to.uid : "", hidden: false, pin: false, flags: 0, rev: role !== "student" };
    try {
      const b = F.writeBatch(fb.db); b.set(d("talkRate", uid), { at, sid: role === "student" ? st.id : "" }); b.set(ref, { ...c, at });
      if (to && mod && to.role === "student" && !to.rev) b.update(d("comments", to.id), { rev: true });
      await b.commit(); try { localStorage.setItem("mrmasTalkAt", Date.now()); } catch (e) {}
      if (to) to.rev = to.rev || mod; L.push({ ...c, id: ref.id, at: Date.now() }); openR = ""; if (c.parent) wide.add(c.parent); if (!id) ta.value = ""; draw("list"); say("tkm_new", text === ta.value.trim() || !/محذوف\]|★/.test(text) ? "أُرسل ✓" : "أُرسل، وحُجب ما لا يُسمح بنشره.");
      const n = root.querySelector(`[data-c="${ref.id}"]`); if (n) n.scrollIntoView({ block: "nearest" });
    } catch (e) { bt.disabled = false; say(mid, why(e), true); }
  }
  // الحذف والإبلاغ والإيقاف: ضغطة ثم تأكيد على الزر نفسه
  const sure = (b, t) => { if (b.dataset.ok) return true; const o = b.textContent; b.dataset.ok = 1; b.textContent = t; b.classList.add("ask"); setTimeout(() => { if (b.isConnected) { delete b.dataset.ok; b.textContent = o; b.classList.remove("ask"); } }, 4000); return false; };
  const note = (c, t) => { const x = root.querySelector(`[data-c="${c.id}"] .tkx`); if (x) x.innerHTML = `<span role="status">${t}</span>`; };
  async function doAct(k, c, b) {
    if (k === "reply") { openR = openR === c.id ? "" : c.id; if (c.parent) wide.add(c.parent); draw("list"); const t = root.querySelector(`#tk_${CSS.escape(openR)}`); if (openR && t) t.focus(); return; }
    if (k === "flag" && !sure(b, "تأكيد الإبلاغ؟")) return; if (k === "hide" && !sure(b, "تأكيد الحذف؟")) return; if (k === "del" && !sure(b, "تأكيد الحذف؟")) return; if (k === "ban" && !sure(b, "إيقافه عن التعليق؟")) return;
    b.disabled = true; const ref = d("comments", c.id);
    try {
      if (k === "pin") { await F.updateDoc(ref, { pin: !c.pin, rev: true }); c.pin = !c.pin; draw("list"); }
      if (k === "hide") { await F.updateDoc(ref, { hidden: true, rev: true }); L = L.filter(x => x.id !== c.id); draw("list"); say("tkm_new", "حُذف التعليق. يمكن استرجاعه من لوحة التحكم."); }
      if (k === "del") { await F.deleteDoc(ref); L = L.filter(x => x.id !== c.id); draw("list"); say("tkm_new", "حُذف تعليقك."); }
      if (k === "ban") { await F.setDoc(d("talkBans", c.uid), { at: F.serverTimestamp(), by: uid, name: c.name }); note(c, "أُوقف عن التعليق. يمكن إعادته من لوحة التحكم."); }
      if (k === "flag") { const w = F.writeBatch(fb.db); w.set(d("talkFlags", c.id + "_" + uid), { cid: c.id, uid, at: F.serverTimestamp() }); w.update(ref, { flags: F.increment(1), rev: false }); await w.commit(); note(c, "وصل بلاغك إلى المعلم، شكرًا لك."); }
    } catch (e) { b.disabled = false; note(c, k === "flag" && e.code === "permission-denied" ? "سبق أن أبلغت عن هذا التعليق." : why(e)); }
  }
  root.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.n) return rate(+b.dataset.n); if (b.dataset.w) { wide.add(b.dataset.w); return draw("list"); } if ("more" in b.dataset) { shown += 10; return draw("list"); } if ("again" in b.dataset) { failed = false; return load().then(() => draw()); }
    if (b.dataset.a) { const c = L.find(x => x.id === b.closest("[data-c]").dataset.c); if (c) doAct(b.dataset.a, c, b); }
  });
  root.addEventListener("submit", e => { e.preventDefault(); send(e.target); });
  root.addEventListener("keydown", e => { const b = e.target.closest(".tks button"); if (!b || !/^Arrow/.test(e.key)) return; e.preventDefault(); const n = Math.min(5, Math.max(1, +b.dataset.n + (/Left|Up/.test(e.key) ? 1 : -1))), x = root.querySelector(`.tks [data-n="${n}"]`); root.querySelectorAll(".tks button").forEach(y => y.tabIndex = y === x ? 0 : -1); x.focus(); });
  if (location.hash === "#talk") root.scrollIntoView();
}
