// عناصر واجهة مشتركة – MR.MAS
import { GRADES, esc } from "./fb.js";

// حقول بيانات الطالب: الاسم، الصف، الشعبة، المدرسة
export function studentFieldsHTML(site, p, v) {
  v = v || {};
  const sec = Math.max(1, Number(site.sections) || 10);
  const schools = site.schools || [];
  const inList = !v.school || schools.includes(v.school);
  return `
  <label for="${p}name">اسم الطالب الرباعي</label>
  <input id="${p}name" required maxlength="70" autocomplete="off" value="${esc(v.name || "")}" placeholder="مثال: أحمد محمد علي حسن">
  <div class="row">
    <div><label for="${p}grade">الصف</label>
      <select id="${p}grade" required ${v.lockGrade ? "disabled" : ""}><option value="">اختر الصف</option>${GRADES.map((g, i) => `<option value="${i + 1}" ${v.grade == i + 1 ? "selected" : ""}>${g}</option>`).join("")}</select></div>
    <div><label for="${p}section">الشعبة</label>
      <select id="${p}section" required><option value="">اختر الشعبة</option>${Array.from({ length: sec }, (_, i) => `<option value="${i + 1}" ${v.section == i + 1 ? "selected" : ""}>${i + 1}</option>`).join("")}</select></div>
  </div>
  <label for="${p}school">المدرسة</label>
  <select id="${p}school" required><option value="">اختر المدرسة</option>${schools.map(s => `<option ${v.school === s ? "selected" : ""}>${esc(s)}</option>`).join("")}<option value="__other" ${!inList ? "selected" : ""}>مدرسة أخرى…</option></select>
  <input id="${p}school2" ${inList ? "hidden" : ""} maxlength="80" placeholder="اكتب اسم المدرسة" style="margin-top:8px" value="${esc(!inList ? v.school : "")}">`;
}

export function bindStudentFields(root, p) {
  const s = root.querySelector("#" + p + "school"), o = root.querySelector("#" + p + "school2");
  s.onchange = () => { o.hidden = s.value !== "__other"; if (!o.hidden) o.focus(); };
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
  return { name, grade, section, school };
}

export function setMsg(el, text, ok) { el.textContent = text || ""; el.className = "msg " + (ok ? "good" : "err"); }

export const statusAr = { active: "مقبول", pending: "بانتظار الموافقة", blocked: "موقوف" };
