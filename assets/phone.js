// تأكيد رقم الجوال برسالة عند إنشاء الحساب – MR.MAS
// الإرسال والتحقق وإنشاء الحساب في خدمة الحسابات (tools/password-service.gs)، وهنا الواجهة فقط
import { esc } from "./fb.js";
import { icon } from "./icons.js";
import { accSvc, css, digits } from "./email.js";

// تعيد { phoneOk } بعد إنشاء الحساب، أو null إن رجع المستخدم لتعديل الرقم
export async function phoneRegister(site, phone, password) {
  const send = () => accSvc(site, { action: "phoneSend", phone }), make = code => accSvc(site, { action: "register", phone, password, ...(code ? { code } : {}) });
  let sent; try { sent = await send(); } catch (e) { if (e.code !== "svc/wait") throw e; sent = {}; } // الرمز السابق ما زال صالحًا
  if (sent.down) return make();
  css();
  return new Promise(done => {
    const d = document.createElement("dialog"); d.className = "emd"; d.setAttribute("aria-labelledby", "phH");
    d.innerHTML = `<form novalidate><h2 id="phH">${icon("key", "", 26)}أكّد رقم جوالك</h2><p>أرسلنا رسالة فيها رمز من 6 أرقام إلى <b dir="ltr">${esc(phone)}</b>.</p>
     <label for="phC">الرمز</label><input id="phC" class="code" dir="ltr" inputmode="numeric" autocomplete="one-time-code" maxlength="6">
     <p class="msg" aria-live="polite"></p><div class="ac"><button class="btn" type="submit">تأكيد الرقم</button><button class="btn ghost" type="button" data-b>تعديل الرقم</button><button class="btn ghost" type="button" data-r disabled>إرسال رمز جديد</button></div></form>`;
    document.body.appendChild(d);
    const $ = s => d.querySelector(s), r = $("[data-r]"), ok = $("[type=submit]"), msg = (t, good) => { const m = $(".msg"); m.textContent = t; m.className = "msg " + (good ? "good" : "err"); };
    const end = v => { clearTimeout(t); d.close(); d.remove(); done(v); };
    let t, busy = false; const wait = () => { r.disabled = true; clearTimeout(t); t = setTimeout(() => { r.disabled = false; }, 60000); }; wait();
    const run = async (text, f) => { if (busy) return; busy = ok.disabled = true; msg(text, true); try { await f(); } catch (e) { msg(e.message); } busy = ok.disabled = false; };
    d.addEventListener("cancel", e => { e.preventDefault(); if (!busy) end(null); });
    $("[data-b]").onclick = () => { if (!busy) end(null); };
    r.onclick = () => run("جارٍ إرسال الرمز…", async () => { const x = await send(); if (x.down) return end(await make()); wait(); $("#phC").value = ""; msg("أُرسل رمز جديد.", true); });
    $("form").onsubmit = e => { e.preventDefault(); const code = digits($("#phC").value); if (code.length !== 6) return msg("الرمز 6 أرقام."); run("جارٍ إنشاء الحساب…", async () => end(await make(code))); };
    d.showModal(); $("#phC").focus();
  });
}
