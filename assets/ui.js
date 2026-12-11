// عناصر واجهة مشتركة – MR.MAS
import { GRADES, esc, db, doc, updateDoc, setDoc, serverTimestamp } from "./fb.js";

// حقول بيانات الطالب: الاسم، الصف، الشعبة، المدرسة
export function studentFieldsHTML(site, p, v) {
  v = v || {};
  const sec = Math.max(1, Number(site.sections) || 10);
  const schools = site.schools || [];
  const inList = !v.school || schools.includes(v.school);
  return `
  <label for="${p}name">اسم الطالب الرباعي</label>
  <input id="${p}name" required maxlength="70" autocomplete="off" value="${esc(v.name || "")}" placeholder="مثال: أحمد محمد علي حسن">
  ${genderHTML(p, v.gender)}
  <div class="row">
    <div><label for="${p}grade">الصف</label>
      <select id="${p}grade" required ${v.lockGrade ? "disabled" : ""}><option value="">اختر الصف</option>${GRADES.map((g, i) => `<option value="${i + 1}" ${v.grade == i + 1 ? "selected" : ""}>${g}</option>`).join("")}</select></div>
    <div><label for="${p}section">الشعبة</label>
      <select id="${p}section" required><option value="">اختر الشعبة</option>${Array.from({ length: sec }, (_, i) => `<option value="${i + 1}" ${v.section == i + 1 ? "selected" : ""}>${i + 1}</option>`).join("")}</select></div>
  </div>
  <label for="${p}school">المدرسة</label>
  <select id="${p}school" required><option value="">اختر المدرسة</option>${schools.map(s => `<option ${v.school === s ? "selected" : ""}>${esc(s)}</option>`).join("")}<option value="__other" ${!inList ? "selected" : ""}>مدرسة أخرى…</option></select>
  <input id="${p}school2" ${inList ? "hidden" : ""} maxlength="80" placeholder="اكتب اسم المدرسة" style="margin-top:8px" value="${esc(!inList ? v.school : "")}">
  ${idHTML(p, v.idNo)}`;
}

export function bindStudentFields(root, p) {
  const s = root.querySelector("#" + p + "school"), o = root.querySelector("#" + p + "school2");
  s.onchange = () => { o.hidden = s.value !== "__other"; if (!o.hidden) o.focus(); };
  bindGender(root, p);
}
// الجنس: زرّان بأيقونتين خطّيتين
const GI = { m: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.6"/><path d="M4.5 21c.8-3.3 3.8-5.5 7.5-5.5s6.7 2.2 7.5 5.5"/></svg>',
  f: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.6"/><path d="M8.4 8c0 4-1 6-2.4 7.5M15.6 8c0 4 1 6 2.4 7.5"/><path d="M4.5 21c.8-3.3 3.8-5.5 7.5-5.5s6.7 2.2 7.5 5.5"/></svg>' };
export function genderHTML(p, val) {
  return `<label>الجنس <span class="req" aria-hidden="true">*</span></label>
  <div class="gsel" role="radiogroup" aria-label="الجنس" data-gp="${p}">${[["m", "طالب"], ["f", "طالبة"]].map(([k, t]) => `<button type="button" role="radio" data-g="${k}" aria-checked="${val === k}" class="${val === k ? "on" : ""}">${GI[k]}<span>${t}</span></button>`).join("")}</div>
  <input type="hidden" id="${p}gender" value="${esc(val || "")}">`;
}
export function bindGender(root, p) {
  const box = root.querySelector('[data-gp="' + p + '"]'), inp = root.querySelector("#" + p + "gender"); if (!box) return;
  box.querySelectorAll("[data-g]").forEach(b => b.onclick = () => { inp.value = b.dataset.g; box.querySelectorAll("[data-g]").forEach(x => { const on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-checked", on); }); });
}
export function idHTML(p, val) {
  return `<label for="${p}idNo">رقم الهوية <small style="font-weight:400;color:var(--mut)">(اختياري)</small></label>
  <input id="${p}idNo" inputmode="numeric" maxlength="9" dir="ltr" autocomplete="off" placeholder="9 أرقام" value="${esc(val || "")}">
  <p class="hint" style="margin-top:4px">يراه المعلم فقط، ويُستعمل للتوثيق والفرز.</p>`;
}
// التحقق من رقم الهوية: 9 أرقام ورقم تحقق صحيح
export function validId(v) {
  if (!/^\d{9}$/.test(v)) return false;
  let sum = 0; for (let i = 0; i < 9; i++) { let d = +v[i] * (i % 2 ? 2 : 1); if (d > 9) d -= 9; sum += d; }
  return sum % 10 === 0;
}
export function readIdNo(root, p) {
  const el = root.querySelector("#" + p + "idNo"); if (!el) return "";
  const v = el.value.replace(/\D/g, "");
  if (v && !validId(v)) throw new Error("رقم الهوية غير صحيح: تأكد من الأرقام التسعة.");
  return v;
}
export async function saveStudentId(sid, ownerUid, grade, idNo) {
  if (!idNo) return;
  await setDoc(doc(db, "studentIds", sid), { ownerUid, grade: Number(grade), idNo, updatedAt: serverTimestamp() });
}

export function readStudentFields(root, p) {
  const g = k => root.querySelector("#" + p + k);
  const name = g("name").value.trim().replace(/\s+/g, " ");
  const grade = Number(g("grade").value), section = Number(g("section").value);
  let school = g("school").value; if (school === "__other") school = g("school2").value.trim();
  if (name.split(" ").length < 2 || name.length < 5) throw new Error("اكتب اسم الطالب كاملًا (ثنائيًا على الأقل، والأفضل رباعيًا).");
  if (!grade) throw new Error("اختر الصف.");
  if (!section) throw new Error("اختر الشعبة.");
  if (!school) throw new Error("اختر المدرسة أو اكتب اسمها.");
  const gender = (g("gender") || {}).value;
  if (gender !== "m" && gender !== "f") throw new Error("اختر جنس الطالب: طالب أو طالبة.");
  const idNo = readIdNo(root, p);
  return { name, grade, section, school, gender, idNo };
}

export function setMsg(el, text, ok) { el.textContent = text || ""; el.className = "msg " + (ok ? "good" : "err"); }

export const statusAr = { active: "مقبول", pending: "بانتظار الموافقة", blocked: "موقوف" };

// مخاطبة الطالبة بصيغة المؤنث: gtx(stu, "أحسنت", "أحسنتِ")
export const gtx = (s, m, f) => (s && s.gender === "f" ? f : m);

// إكمال بيانات الطلاب المسجّلين قبل إضافة خانة الجنس (مرة واحدة)
export async function completeProfiles(list, uid) {
  const need = (list || []).filter(s => s.ownerUid === uid && s.status !== "blocked" && !s.gender);
  if (!need.length || document.getElementById("cpm")) return;
  let i = 0;
  const box = document.createElement("div"); box.className = "modal"; box.id = "cpm";
  const draw = () => {
    const s = need[i];
    box.innerHTML = `<form class="card" novalidate><h2>أكمل بيانات ${esc(s.name.split(" ")[0])}</h2>
      <p class="hint" style="margin-top:0">أضفنا إلى بيانات الطلاب خانة الجنس، ورقم الهوية اختياريًا. يُطلب هذا مرة واحدة فقط.</p>
      <p style="margin:4px 0"><b>${esc(s.name)}</b></p>
      ${genderHTML("cp_", "")}${idHTML("cp_", "")}
      <div class="row" style="margin-top:14px"><button class="btn gold" type="submit">حفظ</button></div><p class="msg" id="cpmsg" aria-live="polite"></p></form>`;
    bindGender(box, "cp_");
    box.querySelector("form").onsubmit = async e => {
      e.preventDefault(); const m = box.querySelector("#cpmsg"), btn = e.submitter;
      const gender = box.querySelector("#cp_gender").value;
      if (gender !== "m" && gender !== "f") return setMsg(m, "اختر: طالب أو طالبة.");
      let idNo; try { idNo = readIdNo(box, "cp_"); } catch (er) { return setMsg(m, er.message); }
      btn.disabled = true;
      try { await updateDoc(doc(db, "students", s.id), { gender }); s.gender = gender; await saveStudentId(s.id, uid, s.grade, idNo).catch(() => {}); }
      catch (er) { btn.disabled = false; return setMsg(m, "تعذّر الحفظ، حاول مرة أخرى."); }
      i++; if (i < need.length) draw(); else { box.remove(); document.dispatchEvent(new CustomEvent("mas-profile-done")); }
    };
  };
  draw(); document.body.appendChild(box);
}
