// قسم «التعليقات والتقييم» في لوحة التحكم: لمدير الموقع كل الدروس، وللمعلم دروس مواده وصفوفه – MR.MAS
import { db, collection, query, where, getDocs, doc, updateDoc, deleteDoc, setDoc, serverTimestamp, getLessons, subsOf, gradeName, esc } from "./fb.js";
import { orderBy, limit } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { ago } from "./talk.js";
import { lessonLink } from "./links.js";
const C = () => collection(db, "comments"), rows = r => r.docs.map(x => { const c = x.data(); return { ...c, id: x.id, at: c.at ? c.at.toMillis() : Date.now() }; });
const classes = me => Object.entries(subsOf(me)).flatMap(([s, g]) => (g || []).map(x => [s, Number(x)]));
const perClass = async (me, ...w) => (await Promise.all(classes(me).map(([s, g]) => getDocs(query(C(), where("subject", "==", s), where("grade", "==", g), ...w, limit(300)))))).flatMap(rows);
// ما ينتظر المراجعة: تعليق طالب لم يُراجع، أو تعليق مُبلَّغ عنه
export async function talkCount({ isAdmin, me }) {
  const L = isAdmin ? rows(await getDocs(query(C(), where("rev", "==", false), limit(200)))) : await perClass(me, where("rev", "==", false)); return L.filter(c => !c.hidden).length;
}
let F = "new";
export async function talkView(v, ctx) {
  const { isAdmin, me, uid } = ctx, box0 = v; v = document.createElement("div"); box0.replaceChildren(v); v.innerHTML = '<p class="loading">جارٍ التحميل…</p>';
  let L, B, S, LS;
  try {
    [L, B, S, LS] = await Promise.all([isAdmin ? getDocs(query(C(), orderBy("at", "desc"), limit(300))).then(rows) : perClass(me), getDocs(collection(db, "talkBans")).then(r => r.docs.map(x => ({ id: x.id, ...x.data() }))), getDocs(collection(db, "lessonStats")).then(r => Object.fromEntries(r.docs.map(x => [x.id, x.data()]))), getLessons()]);
  } catch (e) { v.innerHTML = `<div class="card"><h2>تعذّر تحميل التعليقات</h2><p class="hint">${e.code === "permission-denied" ? "لم تُنشر قواعد قاعدة البيانات الجديدة بعد. انشرها من Firebase ثم حدّث الصفحة." : "تحقق من الاتصال ثم حدّث الصفحة."}</p></div>`; return; }
  L.sort((a, b) => b.at - a.at); const mine = isAdmin ? null : new Set(classes(me).map(x => x.join("|"))), bans = new Set(B.map(b => b.id));
  const sets = { new: ["بانتظار المراجعة", c => !c.rev && !c.hidden], flag: ["المُبلَّغ عنها", c => c.flags > 0 && !c.hidden], all: ["كل التعليقات", c => !c.hidden], hid: ["المحذوفة", c => c.hidden] };
  const tabs = () => `<div class="acts" role="group" aria-label="العرض" style="flex-wrap:wrap;margin-bottom:12px">${Object.entries(sets).map(([k, [t, f]]) => `<button type="button" class="btn sm${F === k ? "" : " ghost"}" data-f="${k}" aria-pressed="${F === k}">${t} (${L.filter(f).length})</button>`).join("")}<button type="button" class="btn sm${F === "rate" ? "" : " ghost"}" data-f="rate" aria-pressed="${F === "rate"}">تقييم الدروس</button><button type="button" class="btn sm${F === "ban" ? "" : " ghost"}" data-f="ban" aria-pressed="${F === "ban"}">الموقوفون (${B.length})</button></div>`;
  const b = (k, t, c = "ghost") => `<button type="button" class="btn sm ${c}" data-a="${k}">${t}</button>`;
  const one = c => `<div class="card" data-c="${esc(c.id)}" style="padding:12px 16px;margin-bottom:10px;box-shadow:none"><div class="acts" style="flex-wrap:wrap;gap:4px 10px"><b>${esc(c.name)}</b>${c.role !== "student" ? '<span class="pill active">معلم</span>' : ""}${c.flags ? `<span class="pill blocked">${c.flags === 1 ? "بلاغ واحد" : c.flags === 2 ? "بلاغان" : c.flags + " بلاغات"}</span>` : ""}${bans.has(c.uid) ? '<span class="pill blocked">موقوف عن التعليق</span>' : ""}<small style="color:var(--mut)">${ago(c.at)} · ${c.parent ? "ردّ في" : "على"} «${esc(c.title)}» – ${esc(gradeName(c.grade))}</small></div>
    <p style="margin:6px 0 10px;overflow-wrap:anywhere">${esc(c.text)}</p><div class="acts" style="flex-wrap:wrap">${c.hidden ? b("back", "استرجاع", "ok") + (isAdmin ? b("kill", "حذف نهائي", "no") : "") : `<a class="btn sm gold" href="${esc(c.link)}#talk" target="_blank" rel="noopener">افتح للردّ ↗</a>${!c.rev || c.flags ? b("ok", "تمّت المراجعة", "ok") : ""}${b("hide", "حذف", "no")}`}${c.role === "student" && !bans.has(c.uid) ? b("ban", "إيقاف الطالب عن التعليق") : ""}</div></div>`;
  const rateRows = () => { const R = LS.filter(l => S[l.id] && S[l.id].c && (!mine || mine.has(l.subject + "|" + Number(l.grade)))).map(l => ({ l, c: S[l.id].c, a: S[l.id].s / S[l.id].c })).sort((x, y) => x.a - y.a);
    return R.length ? `<p class="hint">الأقل تقييمًا أولًا. يرى الطلاب النتيجة بعد 5 تقييمات.</p><table class="tbl cards"><thead><tr><th>الدرس</th><th>الصف</th><th>المتوسط</th><th>عدد التقييمات</th></tr></thead><tbody>${R.map(({ l, c, a }) => `<tr><td data-l="الدرس">${lessonLink(l) ? `<a href="${esc(lessonLink(l))}" target="_blank" rel="noopener">${esc(l.title)}</a>` : esc(l.title)}</td><td data-l="الصف">${esc(l.subject)} – ${esc(gradeName(l.grade))}</td><td data-l="المتوسط"><b>${a.toFixed(1)}</b> من 5</td><td data-l="عدد التقييمات">${c}</td></tr>`).join("")}</tbody></table>` : '<p class="hint">لا تقييمات بعد.</p>'; };
  const banRows = () => B.length ? B.map(x => `<div class="card" data-b="${esc(x.id)}" style="padding:12px 16px;margin-bottom:10px;box-shadow:none"><div class="acts" style="flex-wrap:wrap"><b>${esc(x.name || "طالب")}</b><small style="color:var(--mut)">${x.at ? ago(x.at.toMillis()) : ""}</small>${isAdmin || x.by === uid ? b("unban", "السماح بالتعليق", "ok") : ""}</div></div>`).join("") : '<p class="hint">لا أحد موقوف عن التعليق.</p>';
  const draw = () => { const X = sets[F] && L.filter(sets[F][1]); v.innerHTML = `<h2>التعليقات والتقييم</h2>${tabs()}<p class="msg err" id="tkE" hidden role="alert"></p>${F === "rate" ? rateRows() : F === "ban" ? banRows() : X.length ? X.slice(0, 100).map(one).join("") : `<p class="hint">${F === "new" ? "راجعت كل التعليقات." : F === "flag" ? "لا بلاغات." : "لا شيء هنا."}</p>`}`; };
  draw();
  v.onclick = async e => {
    const f = e.target.closest("[data-f]"); if (f) { F = f.dataset.f; return draw(); }
    const a = e.target.closest("[data-a]"); if (!a) return; const k = a.dataset.a, box = a.closest("[data-c]"), c = box && L.find(x => x.id === box.dataset.c), ref = c && doc(db, "comments", c.id);
    if (k === "kill" && !confirm("حذف نهائي لا يمكن التراجع عنه. هل تتابع؟")) return; if (k === "ban" && !confirm(`إيقاف ${c.name} عن التعليق في كل الدروس؟ يشمل ذلك كل الطلاب على الحساب نفسه.`)) return;
    a.disabled = true;
    try {
      if (k === "ok") { await updateDoc(ref, { rev: true, flags: 0 }); c.rev = true; c.flags = 0; }
      if (k === "hide") { await updateDoc(ref, { hidden: true, rev: true }); c.hidden = c.rev = true; }
      if (k === "back") { await updateDoc(ref, { hidden: false, rev: true, flags: 0 }); c.hidden = false; c.flags = 0; }
      if (k === "kill") { await deleteDoc(ref); L.splice(L.indexOf(c), 1); }
      if (k === "ban") { await setDoc(doc(db, "talkBans", c.uid), { at: serverTimestamp(), by: uid, name: c.name }); bans.add(c.uid); B.push({ id: c.uid, name: c.name, by: uid }); }
      if (k === "unban") { const id = a.closest("[data-b]").dataset.b; await deleteDoc(doc(db, "talkBans", id)); bans.delete(id); B.splice(B.findIndex(x => x.id === id), 1); }
      draw(); ctx.badge();
    } catch (er) { a.disabled = false; const m = v.querySelector("#tkE"); m.hidden = false; m.textContent = "تعذّر الحفظ. حدّث الصفحة وحاول مرة أخرى."; console.warn("talk", er); }
  };
}
