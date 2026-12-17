// قسم «لوحة الشرف» في لوحة التحكم – MR.MAS
// المعلم: يكرّم طلابه · مدير المدرسة: طلاب مدرسته ومعلميها · المشرف التربوي: مدارس مادته · مدير الموقع: الجميع، ويختار ما يظهر في لوحة الموقع
import { db, doc, updateDoc, deleteDoc, collection, query, where, getDocs, esc, gradeName, GRADES, errAr, toDate } from "./fb.js";
import { writeBatch } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { termKey, termLabel, recentTerms, loadHonors, withNames, shownName, addHonor, honorCss } from "./honor.js";

let cssDone = false;
function css() {
  if (cssDone) return; cssDone = true; honorCss();
  const st = document.createElement("style");
  st.textContent = `
.hna .seg{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}
.hna .seg button{min-height:40px;padding:0 16px;border-radius:30px;border:1.5px solid var(--line);background:var(--card);color:var(--ink);font:inherit;font-weight:700;cursor:pointer}
.hna .seg button[aria-pressed="true"]{background:var(--soft);border-color:var(--ink)}
.hna textarea{width:100%;min-height:70px;resize:vertical}
.hna .cnt{font-size:12px;color:var(--mut);text-align:left}
.hna .chk{display:flex!important;gap:8px;align-items:center;justify-content:flex-start;width:max-content;max-width:100%;margin:8px 0;font-weight:600}
.hna .chk input{width:20px!important;height:20px!important;min-height:0;margin:0;flex:none}
.hna #hT{width:auto;min-width:220px}
.hna .row{display:flex;gap:12px;align-items:flex-start;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--line)}
.hna .row:last-child{border-bottom:0}
.hna .row .tx{min-width:0;flex:1;line-height:1.7}
.hna .row .mt{font-size:13px;color:var(--mut)}
.hna .row .bt{display:flex;gap:6px;flex-wrap:wrap;flex:none}
.hna .row .btn{min-height:38px}
.hna .toast{position:fixed;bottom:18px;inset-inline:0;margin:auto;width:max-content;max-width:92vw;z-index:80;background:var(--ink);color:var(--card);border-radius:30px;padding:8px 10px 8px 18px;display:flex;gap:12px;align-items:center;box-shadow:0 10px 24px rgba(0,0,0,.25)}
.hna .toast button{min-height:36px;border:0;border-radius:20px;padding:0 14px;font:inherit;font-weight:800;background:var(--gold);color:#1a1a1a;cursor:pointer}`;
  document.head.appendChild(st);
}

/**
 * ctx: { me, user, isAdmin, isTeacher, isPrincipal, isSupervisor, getStudents: async () => [] }
 */
export async function mountHonorAdmin(v, ctx) {
  css();
  const { me, user, isAdmin, isPrincipal, isSupervisor } = ctx;
  const mySch = me.schools || [];
  const inScope = sch => isAdmin || !mySch.length || mySch.includes(sch);
  const canTeacher = isAdmin || isPrincipal || isSupervisor;
  const typed = isSupervisor && !isAdmin; // المشرف لا يرى سجلات الطلاب: يكتب الاسم
  const F = { kind: "student", sch: "", g: "", q: "", term: termKey(), onlySite: false };
  v.innerHTML = '<p class="loading">جارٍ التحميل…</p>';
  let students = [], teachers = [];
  try { students = typed ? [] : (await ctx.getStudents()).filter(s => s.status === "active"); } catch (e) {}
  if (canTeacher) try { teachers = (await getDocs(query(collection(db, "users"), where("role", "==", "teacher")))).docs.map(d => ({ id: d.id, ...d.data() })).filter(t => t.status !== "blocked" && (isAdmin || !mySch.length || !(t.schools || []).length || (t.schools || []).some(s => mySch.includes(s)))); } catch (e) {}
  const allSchools = [...new Set([...students.map(s => s.school), ...mySch, ...teachers.flatMap(t => t.schools || [])])].filter(s => s && inScope(s)).sort();
  if (!F.sch) F.sch = allSchools[0] || "";
  const grades = isAdmin || isPrincipal || isSupervisor ? GRADES.map((_, i) => i + 1) : (me.grades || []);

  v.innerHTML = `<div class="hna">
   <div class="card"><h2 style="margin-top:0">🏅 إضافة إلى لوحة الشرف</h2>
    ${canTeacher ? `<div class="seg" role="group" aria-label="نوع التكريم"><button type="button" data-k="student">طالب</button><button type="button" data-k="teacher">معلم</button></div>` : ""}
    <div class="filters">
     <div><label for="hSch">المدرسة</label><select id="hSch">${allSchools.map(s => `<option ${s === F.sch ? "selected" : ""}>${esc(s)}</option>`).join("")}</select></div>
     <div id="hGw"><label for="hG">الصف</label><select id="hG"><option value="">${typed ? "اختر الصف" : "كل الصفوف"}</option>${grades.map(g => `<option value="${g}">${esc(gradeName(g))}</option>`).join("")}</select></div>
     ${typed ? `<div id="hNw"><label for="hName">اسم الطالب (ثنائي على الأقل)</label><input id="hName" maxlength="60"></div>` : `<div id="hQw"><label for="hQ">بحث بالاسم</label><input id="hQ"></div>`}
    </div>
    <div id="hPw"><label for="hP" id="hPl">الطالب</label><select id="hP"></select></div>
    <label for="hAch" style="margin-top:10px">الإنجاز</label><textarea id="hAch" maxlength="140" placeholder="مثال: المركز الأول في مسابقة العروض"></textarea><div class="cnt" id="hCnt">0 / 140</div>
    ${isAdmin ? `<label class="chk"><input type="checkbox" id="hSite"> أضفه إلى لوحة الموقع العامة أيضًا</label>` : ""}
    <button class="btn gold" id="hAdd" type="button">إضافة إلى لوحة الشرف</button>
    <p class="msg" id="hMsg" role="status"></p>
   </div>
   <div class="card"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center"><h2 style="margin:0">المكرَّمون</h2>
     <span style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><select id="hT" aria-label="الفصل الدراسي">${recentTerms().map((k, i) => `<option value="${k}">${termLabel(k)}${i ? " (أرشيف)" : ""}</option>`).join("")}</select>
     ${isAdmin ? `<label class="chk" style="margin:0"><input type="checkbox" id="hOnly"> لوحة الموقع فقط</label>` : ""}<a class="btn sm ghost" href="../honor.html" target="_blank" rel="noopener">عرض اللوحة ↗</a></span></div>
    <div id="hList"><p class="loading">جارٍ التحميل…</p></div></div>
  </div>`;
  const $ = s => v.querySelector(s), msg = (t, ok) => { const m = $("#hMsg"); m.textContent = t || ""; m.className = "msg" + (t ? (ok ? " ok" : " err") : ""); };

  function people() {
    if (F.kind === "teacher") return teachers.filter(t => !(t.schools || []).length || (t.schools || []).includes(F.sch)).map(t => ({ id: t.id, name: t.name || "", lab: t.name || "" }));
    const q = F.q.trim();
    return students.filter(s => s.school === F.sch && (!F.g || s.grade == F.g) && (!q || s.name.includes(q))).map(s => ({ id: s.id, name: s.name, grade: s.grade, lab: `${s.name} – ${gradeName(s.grade)}` }));
  }
  function form() {
    v.querySelectorAll("[data-k]").forEach(b => b.setAttribute("aria-pressed", b.dataset.k === F.kind));
    const tea = F.kind === "teacher";
    $("#hGw").hidden = tea; if ($("#hQw")) $("#hQw").hidden = tea; if ($("#hNw")) $("#hNw").hidden = tea;
    $("#hPw").hidden = typed && !tea; $("#hPl").textContent = tea ? "المعلم" : "الطالب";
    const p = people();
    $("#hP").innerHTML = p.length ? `<option value="">اختر ${tea ? "المعلم" : "الطالب"}</option>` + p.map(x => `<option value="${x.id}">${esc(x.lab)}</option>`).join("") : `<option value="">${tea ? "لا معلمين في هذه المدرسة" : "لا طلاب يطابقون الاختيار"}</option>`;
  }
  v.querySelectorAll("[data-k]").forEach(b => b.onclick = () => { F.kind = b.dataset.k; form(); });
  $("#hSch").onchange = e => { F.sch = e.target.value; form(); };
  $("#hG").onchange = e => { F.g = e.target.value; form(); };
  if ($("#hQ")) $("#hQ").oninput = e => { F.q = e.target.value; form(); };
  $("#hAch").oninput = e => $("#hCnt").textContent = `${e.target.value.length} / 140`;
  $("#hAdd").onclick = async () => {
    const ach = $("#hAch").value.trim(); let h;
    if (F.kind === "teacher") { const t = teachers.find(x => x.id === $("#hP").value); if (!t) return msg("اختر المعلم."); h = { kind: "teacher", name: t.name, tuid: t.id, school: F.sch }; }
    else if (typed) { const n = $("#hName").value.trim().replace(/\s+/g, " "); if (n.split(" ").length < 2) return msg("اكتب اسم الطالب ثنائيًا على الأقل."); if (!F.g) return msg("اختر الصف."); h = { kind: "student", name: n, school: F.sch, grade: Number(F.g) }; }
    else { const s = students.find(x => x.id === $("#hP").value); if (!s) return msg("اختر الطالب."); h = { kind: "student", name: s.name, sid: s.id, school: s.school, grade: s.grade }; }
    if (ach.length < 3) return msg("اكتب الإنجاز (3 أحرف على الأقل).");
    h.ach = ach; h.site = !!($("#hSite") && $("#hSite").checked);
    $("#hAdd").disabled = true; msg("جارٍ الإضافة…", true);
    try { await addHonor(h); msg(`✓ أُضيف «${h.name.split(" ")[0]}» إلى لوحة الشرف، وستظهر بطاقة التهنئة ${h.kind === "teacher" ? "لطلاب المدرسة" : "لطلاب الصف"}.`, true); $("#hAch").value = ""; $("#hCnt").textContent = "0 / 140"; if ($("#hName")) $("#hName").value = ""; list(); }
    catch (e) { msg(e.code === "permission-denied" ? "لا تملك صلاحية تكريم هذا الاسم." : errAr(e)); }
    $("#hAdd").disabled = false;
  };

  const canDel = h => isAdmin || h.by === user.uid || (isPrincipal && mySch.includes(h.school));
  let rows = [];
  async function list() {
    const box = $("#hList"); box.innerHTML = '<p class="loading">جارٍ التحميل…</p>';
    try {
      const r = await getDocs(query(collection(db, "honors"), where("term", "==", F.term)));
      rows = r.docs.map(d => ({ id: d.id, ...d.data() })).filter(h => inScope(h.school) && (isAdmin || isPrincipal || isSupervisor || h.kind === "teacher" || grades.includes(h.grade)) && (!F.onlySite || h.site))
        .sort((a, b) => (toDate(b.at) || 0) - (toDate(a.at) || 0));
      await withNames(rows);
    } catch (e) { box.innerHTML = `<p class="msg err">${esc(errAr(e))}</p>`; return; }
    box.innerHTML = rows.length ? rows.map(h => `<div class="row"><div class="tx"><b>${h.kind === "teacher" ? "🎖️" : "🏅"} ${esc(shownName(h))}</b> — ${esc(h.ach)}
      <div class="mt">${esc(h.school)}${h.kind === "student" ? " · " + esc(gradeName(h.grade)) : " · معلم"}${h.auto ? " · من مسابقة مباشرة" : ""}${h.site ? " · ⭐ في لوحة الموقع" : ""}</div></div>
      <div class="bt">${isAdmin ? `<button class="btn sm ${h.site ? "gold" : "ghost"}" data-site="${h.id}" aria-pressed="${!!h.site}">${h.site ? "⭐ في لوحة الموقع" : "☆ إلى لوحة الموقع"}</button>` : ""}
      ${canDel(h) ? `<button class="btn sm no" data-del="${h.id}" aria-label="حذف ${esc(shownName(h))} من لوحة الشرف">حذف</button>` : ""}</div></div>`).join("")
      : `<p style="color:var(--mut);text-align:center">لا أسماء ${F.onlySite ? "في لوحة الموقع" : "على لوحة الشرف"} في هذا الفصل بعد.</p>`;
  }
  $("#hT").onchange = e => { F.term = e.target.value; list(); };
  if ($("#hOnly")) $("#hOnly").onchange = e => { F.onlySite = e.target.checked; list(); };
  $("#hList").onclick = async e => {
    const s = e.target.closest("[data-site]");
    if (s) { const h = rows.find(x => x.id === s.dataset.site); s.disabled = true; try { await updateDoc(doc(db, "honors", h.id), { site: !h.site }); h.site = !h.site; } catch (er) { alert(errAr(er)); } list(); return; }
    const d = e.target.closest("[data-del]"); if (!d) return;
    const h = rows.find(x => x.id === d.dataset.del); d.disabled = true;
    try { const b = writeBatch(db); b.delete(doc(db, "honors", h.id)); b.delete(doc(db, "honorNames", h.id)); await b.commit(); }
    catch (er) { d.disabled = false; return alert(errAr(er)); }
    rows = rows.filter(x => x !== h); list();
    undoToast(`حُذف ${shownName(h)} من لوحة الشرف`, async () => {
      // التراجع يعيد التكريم بالبيانات نفسها (يُحفظ بتاريخ اليوم)
      await addHonor({ kind: h.kind, name: h.name2 || h.first, school: h.school, grade: h.grade, sid: h.sid, tuid: h.tuid, ach: h.ach, auto: h.auto, site: h.site && isAdmin, src: h.src });
      list();
    });
  };
  function undoToast(t, undo) {
    v.querySelectorAll(".toast").forEach(x => x.remove());
    const d = document.createElement("div"); d.className = "toast"; d.setAttribute("role", "status");
    d.innerHTML = `<span>${esc(t)}</span><button type="button">تراجع</button>`; v.querySelector(".hna").appendChild(d);
    const tm = setTimeout(() => d.remove(), 7000);
    d.querySelector("button").onclick = async () => { clearTimeout(tm); d.remove(); try { await undo(); } catch (e) { alert(errAr(e)); } };
  }
  form(); list();
}
