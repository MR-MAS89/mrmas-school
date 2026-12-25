// الرأس المشترك: حالة الدخول والإشعارات والقائمة السفلية للطالب – MR.MAS
// الصفحة الرئيسية وصفحة المواد وصفحة المعلم. يعيد { user, me, site, st, staff }
import { start as notifyStart } from "./notify.js";
import { completeProfiles, genderIcon } from "./ui.js";
import { authReady, getSite, getMe, myStudents, activeSid, countVisit } from "./fb.js";
export async function initTop({ active = "" } = {}) {
  const [user, site] = await Promise.all([authReady(), getSite()]), acct = document.getElementById("acct"), tx = t => { acct.querySelector("span").textContent = t; };
  // رابط «المعلمون» ورابط الانضمام: يخفيهما مدير الموقع من الإعدادات
  document.querySelectorAll("[data-teach]").forEach(a => a.hidden = site.teachHome === false);
  document.querySelectorAll("[data-join]").forEach(a => a.hidden = site.joinOn === false);
  let me = null, st = null, staff = false;
  if (user) {
    try { me = await getMe(user.uid); } catch (e) {}
    staff = !!(me && ["admin", "teacher", "principal", "supervisor"].includes(me.role));
    if (staff) { acct.href = "/admin/"; tx("لوحة التحكم"); }
    else {
      acct.href = "/account.html";
      try { const list = await myStudents(user.uid), on = list.filter(s => s.status === "active"); st = on.find(s => s.id === activeSid.get()) || (on.length === 1 ? on[0] : null); completeProfiles(list, user.uid); } catch (e) {}
      if (st) notifyStart(st);
      tx(st ? st.name.split(" ")[0] : "حسابي");
      if (st && st.gender) { const sv = acct.querySelector("svg"); if (sv) sv.outerHTML = genderIcon(st.gender); acct.classList.add("hasg"); }
    }
  }
  if (!staff) countVisit();
  if (st) { // الشريط السفلي الموحّد للطالب المسجّل على الجوال، وزر الإعدادات أعلى الشاشة
    const { bnavHTML, gearHTML, bindGear } = await import("./bnav.js");
    const nav = document.createElement("nav"); nav.className = "bnav ub"; nav.setAttribute("aria-label", "تنقّل الطالب");
    nav.innerHTML = bnavHTML(active, false); document.body.appendChild(nav);
    acct.insertAdjacentHTML("afterend", gearHTML());
    bindGear({ onLogout: async () => { const f = await import("./fb.js"); await f.signOut(f.auth); activeSid.set(null); location.reload(); } });
  }
  return { user, me, site, st, staff };
}
