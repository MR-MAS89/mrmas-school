// بوابة صفحات الدروس: تمنع الزوار عند إيقاف «السماح للزوار» من لوحة التحكم
import { authReady, getSite, getMe, myStudents, activeSid } from "./fb.js";
import "./site-fab.js";

const [user, site] = await Promise.all([authReady(), getSite()]);
let ok = site.guestAccess !== false;
if (!ok && user) {
  try {
    const me = await getMe(user.uid);
    if (me && (me.role === "admin" || me.role === "teacher")) ok = true;
    else ok = (await myStudents(user.uid)).some(s => s.status === "active" && (!activeSid.get() || s.id === activeSid.get()));
  } catch (e) {}
}
if (!ok) {
  const root = new URL("../", import.meta.url).href;
  const next = encodeURIComponent(location.pathname.replace(/^\//, "") + location.search);
  const d = document.createElement("div");
  d.setAttribute("style", "position:fixed;inset:0;z-index:9999;background:rgba(7,9,26,.92);display:grid;place-items:center;padding:16px;font-family:Cairo,Tahoma,sans-serif;direction:rtl");
  d.innerHTML = `<div style="background:#fff;color:#0b2a5b;border-radius:20px;padding:26px;max-width:380px;width:100%;text-align:center">
    <img src="${root}logo.png" alt="" style="height:70px"><h2 style="margin:8px 0">🔒 هذه المادة للمسجّلين</h2>
    <p style="color:#51607d;margin:0 0 16px">${user ? "لا يوجد طالب مقبول في حسابك بعد." : "سجّل الدخول برقم جوالك لمتابعة الدرس."}</p>
    <a href="${root}${user ? "account.html" : "login.html?next=" + next}" style="display:inline-block;background:#0b2a5b;color:#fff;text-decoration:none;font-weight:700;padding:9px 26px;border-radius:30px">${user ? "إلى حسابي" : "تسجيل الدخول"}</a>
    ${user ? "" : `<a href="${root}login.html#new" style="display:block;margin-top:10px;color:#8a6400;font-weight:700">إنشاء حساب جديد</a>`}</div>`;
  document.body.appendChild(d);
  document.documentElement.style.overflow = "hidden";
}
