// طلبات انضمام المعلمين – MR.MAS
// joinReqs/{رقم الجوال}: يرسله الزائر من join.html، ولا يقرؤه أو يعدّله إلا مدير الموقع
import { db, esc, doc, updateDoc, deleteDoc, collection, query, where, getDocs, GRADES, errAr, toDate } from "./fb.js";
import { setMsg } from "./ui.js";
const ST = { new: "الجديدة", accepted: "المقبولة", declined: "المعتذَر عنها" };
export const waLink = (phone, text) => `https://wa.me/970${String(phone).slice(1)}${text ? "?text=" + encodeURIComponent(text) : ""}`;
export const joinCount = async () => (await getDocs(query(collection(db, "joinReqs"), where("status", "==", "new")))).size;
export const joinDone = phone => updateDoc(doc(db, "joinReqs", phone), { status: "accepted" });
// box: مكان العرض. o.accept(الطلب) يفتح نموذج إضافة المعلم، و o.changed() يحدّث عدد الطلبات
export async function joinAdmin(box, o) {
  box.className = "card"; box.style.marginBottom = "16px";
  box.innerHTML = '<h2>طلبات الانضمام</h2><p class="hint">جارٍ التحميل…</p>';
  let L; try { L = (await getDocs(collection(db, "joinReqs"))).docs.map(d => ({ id: d.id, ...d.data() })); }
  catch (e) { box.innerHTML = `<h2>طلبات الانضمام</h2><p class="msg err">${esc(errAr(e))}</p><p class="hint">إن كنت قد حدّثت الموقع للتو، فانشر قواعد الحماية الجديدة في Firebase ثم أعد فتح الصفحة.</p>`; return; }
  L.sort((a, b) => (toDate(b.at) || 0) - (toDate(a.at) || 0));
  let f = "new";
  const draw = () => {
    const N = k => L.filter(r => r.status === k).length, S = L.filter(r => r.status === f);
    box.innerHTML = `<div class="rqh"><h2>طلبات الانضمام</h2><div class="acts">${Object.entries(ST).map(([k, t]) => `<button class="btn sm ${k === f ? "" : "ghost"}" type="button" data-f="${k}" aria-pressed="${k === f}">${t} (${N(k)})</button>`).join("")}</div></div>
     <p class="hint">يصل الطلب من <a href="../join.html" target="_blank" rel="noopener">صفحة الانضمام</a>. تحقّق من هوية المعلم قبل القبول، لأن حسابه يطّلع على بيانات طلاب صفوفه.</p>
     ${S.length ? S.map(r => `<article class="jrq"><div><b>${esc(r.name)}</b><small>${[r.subject, (r.grades || []).map(g => GRADES[g - 1]).join("، "), r.school, `الخبرة: ${Number(r.years) || 0} سنة`].filter(Boolean).map(esc).join(" · ")}</small>${r.why ? `<p>${esc(r.why)}</p>` : ""}<small><bdi dir="ltr">${esc(r.phone)}</bdi>${toDate(r.at) ? " · " + toDate(r.at).toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "long" }) : ""}</small></div>
       <div class="acts"><a class="btn sm ghost" href="${waLink(r.phone)}" target="_blank" rel="noopener">مراسلة واتساب</a>${f === "accepted" ? "" : `<button class="btn sm ok" type="button" data-ok="${esc(r.id)}">قبول</button>`}${f === "new" ? `<button class="btn sm ghost" type="button" data-no="${esc(r.id)}">اعتذار</button>` : `<button class="btn sm no" type="button" data-rm="${esc(r.id)}">حذف</button>`}</div></article>`).join("") : `<p class="hint">${f === "new" ? "لا طلبات جديدة." : "لا طلبات هنا."}</p>`}<p class="msg" id="jqm" aria-live="polite"></p>`;
    const act = (k, fn) => box.querySelectorAll(`[data-${k}]`).forEach(b => b.onclick = async () => { b.disabled = true; try { await fn(L.find(r => r.id === b.dataset[k])); } catch (e) { setMsg(box.querySelector("#jqm"), errAr(e)); } b.disabled = false; });
    box.querySelectorAll("[data-f]").forEach(b => b.onclick = () => { f = b.dataset.f; draw(); box.querySelector(`[data-f="${f}"]`).focus(); });
    act("ok", r => o.accept(r));
    act("no", async r => { await updateDoc(doc(db, "joinReqs", r.id), { status: "declined" }); r.status = "declined"; draw(); setMsg(box.querySelector("#jqm"), "نُقل الطلب إلى «المعتذَر عنها». لم تُرسل أي رسالة إلى المعلم، ويمكنك قبوله لاحقًا.", true); o.changed(); });
    act("rm", async r => { if (!confirm(`حذف طلب ${r.name} نهائيًا؟ لا يمكن التراجع. لا يتأثر حساب المعلم إن كان قد أُنشئ.`)) return; await deleteDoc(doc(db, "joinReqs", r.id)); L = L.filter(x => x !== r); draw(); });
  };
  draw();
}
