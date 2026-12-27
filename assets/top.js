// الرأس المشترك: حالة الدخول والإشعارات والقائمة السفلية للطالب – MR.MAS
// الصفحة الرئيسية وصفحة المواد وصفحة المعلم. يعيد { user, me, site, st, staff }
import { start as notifyStart } from "./notify.js";
import { completeProfiles, genderIcon } from "./ui.js";
import { authReady, getSite, getMe, myStudents, activeSid, who, countVisit } from "./fb.js";
import { bnavHTML, gearHTML, bindGear } from "./bnav.js";
export async function initTop({ active = "" } = {}) {
  const acct = document.getElementById("acct"), tx = t => { const e = acct.querySelector("span"); if (e.textContent !== t) e.textContent = t; }, icon0 = acct.querySelector("svg").outerHTML;
  const ico = g => { if ((acct.dataset.g || "") === (g || "")) return; acct.dataset.g = g || ""; acct.querySelector("svg").outerHTML = g ? genderIcon(g) : icon0; acct.classList.toggle("hasg", !!g); };
  // الشريط السفلي الموحّد للطالب المسجّل على الجوال، وزر الإعدادات أعلى الشاشة
  let bar = null, gear = null; const student = on => {
    if (!on) { if (bar) { bar.remove(); gear.remove(); bar = gear = null; } return; } if (bar) return;
    bar = document.createElement("nav"); bar.className = "bnav ub"; bar.setAttribute("aria-label", "تنقّل الطالب"); bar.innerHTML = bnavHTML(active, false); document.body.appendChild(bar);
    acct.insertAdjacentHTML("afterend", gearHTML()); gear = acct.nextElementSibling;
    bindGear({ onLogout: async () => { const f = await import("./fb.js"); await f.signOut(f.auth); activeSid.set(null); who.set(null); location.reload(); } }); };
  // من آخر زيارة، قبل انتظار التحقق
  const was = who.get(); if (was && was.t) { acct.href = was.staff ? "/admin/" : "/account.html"; tx(was.t); if (was.st) { ico(was.g); student(true); } }
  const [user, site] = await Promise.all([authReady(), getSite(false, true)]);
  // رابط «المعلمون» ورابط الانضمام: يخفيهما مدير الموقع من الإعدادات
  document.querySelectorAll("[data-teach]").forEach(a => a.hidden = site.teachHome === false);
  document.querySelectorAll("[data-join]").forEach(a => a.hidden = site.joinOn === false);
  let me = null, st = null, staff = false;
  if (user) {
    const kids = was && was.staff ? null : myStudents(user.uid, true).catch(() => []);
    try { me = await getMe(user.uid, true); } catch (e) {}
    staff = !!(me && ["admin", "teacher", "principal", "supervisor"].includes(me.role));
    if (staff) { acct.href = "/admin/"; tx("لوحة التحكم"); }
    else {
      acct.href = "/account.html";
      try { const list = await (kids || myStudents(user.uid, true)), on = list.filter(s => s.status === "active"); st = on.find(s => s.id === activeSid.get()) || (on.length === 1 ? on[0] : null); completeProfiles(list, user.uid); } catch (e) {}
      if (st) notifyStart(st);
      tx(st ? st.name.split(" ")[0] : "حسابي");
      ico(st && st.gender);
    }
    if (me) who.set({ t: acct.querySelector("span").textContent, staff, st: !!st, g: (st && st.gender) || "" });
  } else if (was) { acct.href = "/login.html"; tx("تسجيل الدخول"); ico(""); }
  student(!!st);
  if (!staff) countVisit();
  return { user, me, site, st, staff };
}
