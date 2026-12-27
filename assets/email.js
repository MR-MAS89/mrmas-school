// تأكيد البريد الإلكتروني والدخول به واستعادة كلمة المرور – MR.MAS
// كل العمليات تنفذها خدمة الحسابات (tools/password-service.gs)، وهنا الواجهة فقط
import { esc, toDate, db, doc, getDoc } from "./fb.js";
import { icon } from "./icons.js";

export const EMAIL_DAYS = 30;
export const isEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || "").trim());
export async function accSvc(site, body) {
  if (!site.pwService) throw new Error("هذه الخدمة غير متاحة الآن. تواصل مع إدارة الموقع.");
  let r; try { r = await fetch(site.pwService, { method: "POST", body: JSON.stringify(body) }).then(x => x.json()); }
  catch (e) { throw new Error("تعذّر الاتصال بالخدمة. تأكد من الإنترنت ثم حاول مجددًا."); }
  if (!r.ok) { const e = new Error(r.error || "تعذّر التنفيذ. حاول مرة أخرى."); e.code = "svc/" + (r.code || ""); throw e; }
  return r;
}
export const myEmail = uid => getDoc(doc(db, "userEmail", uid)).then(d => (d.exists() ? d.data().email : "")).catch(() => "");

const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
const today = () => new Date().toLocaleDateString("en-CA");
// متى يصبح التأكيد إلزاميًا: الحسابات الجديدة فورًا، والمسجلون قبل التفعيل بعد المهلة
export function emailState(me, site, uid) {
  // حين يُفعَّل تأكيد الجوال يصبح البريد اختياريًا، ويبقى متاحًا في إعدادات الحساب
  if (!site.emailOn || site.smsVerify || !site.pwService || !me || me.emailOk || me.emailSkip) return { need: false };
  const from = Number(site.emailFrom) || Date.now(), end = from + EMAIL_DAYS * 864e5, made = toDate(me.createdAt);
  const must = uid !== site.ownerUid && (Date.now() > end || (made && +made > from));
  return { need: true, must, left: Math.max(1, Math.ceil((end - Date.now()) / 864e5)) };
}
const daysAr = n => n === 1 ? "يوم واحد" : n === 2 ? "يومان" : n <= 10 ? n + " أيام" : n + " يومًا";

export function css() {
  if (document.getElementById("emCss")) return;
  const s = document.createElement("style"); s.id = "emCss";
  s.textContent = `.emd{width:min(440px,calc(100vw - 32px));max-height:calc(100dvh - 32px);overflow:auto;border:0;border-radius:18px;padding:24px;background:var(--card);color:var(--ink);box-shadow:0 20px 60px rgba(0,0,0,.35);font-size:17px;line-height:1.9}
.emd::backdrop{background:rgba(7,9,26,.6)}.emd h2::before{display:none}.emd h2{margin:0 0 4px;font-size:22px;display:flex;align-items:center;gap:10px}.emd h2 .ic{color:#c8940f;flex:none}.emd p{margin:0 0 8px}
.emd input{font-size:17px}.emd .code{font-size:26px;letter-spacing:8px;text-align:center}.emd .ac{display:flex;gap:8px;flex-wrap:wrap;margin-top:16px}.emd .ac .btn{min-height:44px;white-space:nowrap;padding-inline:18px}.emd .ac .btn:first-child{flex:1 0 auto}`;
  document.head.appendChild(s);
}
// نافذة من خطوتين: البريد ثم الرمز. تعيد البريد المؤكد، أو "" عند التأجيل
export function emailDialog({ user, site, must, left, change, out }) {
  css();
  return new Promise(done => {
    const d = document.createElement("dialog"); d.className = "emd"; d.setAttribute("aria-labelledby", "emH"); document.body.appendChild(d);
    let fin = false; const end = v => { fin = true; d.close(); d.remove(); done(v); }; let email = "", pw = "";
    d.addEventListener("cancel", e => { if (must) e.preventDefault(); else { e.preventDefault(); end(""); } });
    // بعض المتصفحات تغلق النافذة عند الضغط مرتين على Esc، فنعيد فتح الإلزامية
    d.addEventListener("close", () => { if (!fin) must ? d.showModal() : end(""); });
    const msg = (t, ok) => { const m = d.querySelector(".msg"); m.textContent = t || ""; m.className = "msg " + (ok ? "good" : "err"); };
    const send = async () => accSvc(site, { action: "emailSend", idToken: await user.getIdToken(), email, ...(change ? { password: pw } : {}) });
    const run = async (btn, wait, f) => { btn.disabled = true; msg(wait, true); try { await f(); } catch (e) {
      msg(e.message); btn.disabled = false;
      // بلغ الموقع حد رسائله: لا نمنع صاحب الحساب بسببه، ويُطلب منه غدًا
      if (must && e.code === "svc/quota" && !d.querySelector("[data-q]")) { const b = document.createElement("button"); b.type = "button"; b.className = "btn ghost"; b.dataset.q = 1; b.textContent = "المتابعة اليوم دون تأكيد"; b.onclick = () => { store("masEmailQ", today()); end(""); }; d.querySelector(".ac").appendChild(b); } } };
    const step1 = () => {
      d.innerHTML = `<form novalidate><h2 id="emH">${icon("mail", "", 26) || ""}${change ? "تغيير البريد الإلكتروني" : "أكّد بريدك الإلكتروني"}</h2>
       <p>${change ? "نرسل رمزًا إلى البريد الجديد، ثم يحل محل القديم." : "تدخل به بدل رقم الجوال إن أردت، وتستعيد به كلمة المرور إن نسيتها."}</p>
       ${change ? "" : must ? '<p class="hint">تأكيد البريد مطلوب لفتح الحساب. بياناتك ونتائجك محفوظة كما هي.</p>' : left ? `<p class="hint">يصبح التأكيد مطلوبًا بعد ${daysAr(left)}.</p>` : ""}
       <label for="emE">البريد الإلكتروني</label><input id="emE" type="email" dir="ltr" inputmode="email" autocomplete="email" placeholder="name@gmail.com" value="${esc(email)}">
       ${change ? '<label for="emP">كلمة مرور حسابك</label><input id="emP" type="password" autocomplete="current-password">' : ""}
       <p class="msg" aria-live="polite"></p>
       <div class="ac"><button class="btn" type="submit">أرسل الرمز</button>${must ? (out ? '<button class="btn ghost" type="button" data-out>تسجيل الخروج</button>' : "") : `<button class="btn ghost" type="button" data-no>${change ? "إلغاء" : "لاحقًا"}</button>`}</div>
       ${must ? '<p class="hint" style="margin-top:12px">ليس لديك بريد؟ <a target="_blank" rel="noopener" href="https://wa.me/972592775355?text=' + encodeURIComponent("السلام عليكم، ليس لدي بريد إلكتروني، وأرجو إعفاء حسابي في موقع mrmas.school. رقم جوالي: ") + '">تواصل معنا عبر واتساب</a></p>' : ""}</form>`;
      d.querySelector("form").onsubmit = e => { e.preventDefault(); email = d.querySelector("#emE").value.trim().toLowerCase(); pw = change ? d.querySelector("#emP").value : "";
        if (!isEmail(email)) return msg("اكتب بريدًا إلكترونيًا صحيحًا، مثل name@gmail.com."); if (change && !pw) return msg("اكتب كلمة مرور حسابك.");
        run(e.submitter || d.querySelector("[type=submit]"), "جارٍ إرسال الرمز…", async () => { await send(); step2(); }); };
      const no = d.querySelector("[data-no]"), o = d.querySelector("[data-out]"); if (no) no.onclick = () => end(""); if (o) o.onclick = out;
      d.querySelector("#emE").focus();
    };
    const step2 = () => {
      d.innerHTML = `<form novalidate><h2 id="emH">${icon("key", "", 26)}اكتب الرمز</h2><p>أرسلنا رمزًا من 6 أرقام إلى <b dir="ltr">${esc(email)}</b>. إن لم تجده فابحث في الرسائل غير المرغوب فيها.</p>
       <label for="emC">الرمز</label><input id="emC" class="code" dir="ltr" inputmode="numeric" autocomplete="one-time-code" maxlength="6">
       <p class="msg" aria-live="polite"></p><div class="ac"><button class="btn" type="submit">تأكيد البريد</button><button class="btn ghost" type="button" data-b>تعديل البريد</button><button class="btn ghost" type="button" data-r disabled>إرسال رمز جديد</button></div></form>`;
      const r = d.querySelector("[data-r]"); setTimeout(() => { r.disabled = false; }, 60000);
      r.onclick = () => run(r, "جارٍ إرسال الرمز…", async () => { await send(); step2(); msg("أُرسل رمز جديد.", true); });
      d.querySelector("[data-b]").onclick = step1;
      d.querySelector("form").onsubmit = e => { e.preventDefault(); const code = digits(d.querySelector("#emC").value); if (code.length !== 6) return msg("الرمز 6 أرقام.");
        run(d.querySelector("[type=submit]"), "جارٍ التأكيد…", async () => { const x = await accSvc(site, { action: "emailVerify", idToken: await user.getIdToken(), code }); end(x.email || email); }); };
      d.querySelector("#emC").focus();
    };
    step1(); d.showModal();
  });
}
export const digits = v => String(v || "").replace(/[٠-٩]/g, c => "٠١٢٣٤٥٦٧٨٩".indexOf(c)).replace(/\D/g, "");
// يُستدعى عند فتح الحساب أو اللوحة: يمنع المتابعة إن صار التأكيد إلزاميًا، ويذكّر مرة في اليوم قبل ذلك
export async function emailGate(user, me, site, out) {
  const s = emailState(me, site, user.uid); if (!s.need) return;
  if (s.must) { if (store("masEmailQ") === today()) return; if (await emailDialog({ user, site, must: true, out })) me.emailOk = true; return; }
  const k = "masEmailL_" + user.uid; if (store(k) === today()) return;
  store(k, today()); emailDialog({ user, site, left: user.uid === site.ownerUid ? 0 : s.left }).then(v => { if (v) me.emailOk = true; });
}
