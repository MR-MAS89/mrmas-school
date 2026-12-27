/**
 * خدمة الحسابات: كلمة السر وتأكيد البريد الإلكتروني – MR.MAS (Google Apps Script، مجانية، بلا خطة Blaze)
 *
 * الإعداد مرة واحدة:
 * 1) Firebase Console ← إعدادات المشروع ⚙ ← Service accounts ← Generate new private key (ملف JSON).
 * 2) script.google.com ← مشروع جديد ← الصق هذا الملف كاملًا مكان Code.gs.
 * 3) إعدادات المشروع ⚙ ← Script properties ← أضف خاصية اسمها SA_JSON، وقيمتها محتوى ملف JSON كاملًا.
 * 4) Deploy ← New deployment ← النوع Web app ← Execute as: Me ← Who has access: Anyone ← Deploy، ثم انسخ رابط Web app.
 * 5) لوحة التحكم ← الإعدادات ← «خدمة تغيير كلمة السر» ← الصق الرابط ← حفظ.
 *
 * رسائل الجوال (TweetSMS): في Script properties أضف خاصيتين:
 *   SMS_KEY: مفتاح الـ API من لوحة TweetSMS (لا تقيّده بعنوان IP، لأن عنوان خدمة Google يتغيّر).
 *   SMS_SENDER: اسم المرسل المعتمد كما هو مكتوب في حسابك.
 *   ثم انشر نسخة جديدة، وافتح لوحة التحكم ← الإعدادات ← الدخول والحسابات ← «فحص خدمة الرسائل».
 *
 * الحماية: الخدمة تتحقق من دخول المستخدم (رمز Firebase)، ثم من أنه مدير نشط أو معلم نشط يدرّس صف الطالب في مدرسته.
 * المعلم لا يغيّر إلا حسابات الطلاب وأولياء الأمور. حسابات المعلمين والإدارة يغيّرها مالك الموقع وحده.
 * بعد أي تعديل هنا: Deploy ← Manage deployments ← ✏️ ← Version: New version ← Deploy (يبقى الرابط نفسه).
 * لا تنشر ملف JSON في أي مكان آخر.
 */
const PROJECT = "mrmas-school";
const API_KEY = "AIzaSyCQ8WOWlO5MUNhOR9Kuqp1jbsqrEoH9iY0";

function doPost(e) {
  try {
    const req = JSON.parse(e.postData.contents || "{}");
    const acts = { emailSend: emailSend_, emailVerify: emailVerify_, login: emailLogin_, resetSend: resetSend_, resetDo: resetDo_, grade: grade_, gradeFree: gradeFree_, phoneSend: phoneSend_, register: register_, smsTest: smsTest_, teacherSms: teacherSms_ };
    const act = Object.prototype.hasOwnProperty.call(acts, req.action) ? acts[req.action] : null;
    if (req.action && !act) throw new Error("طلب غير معروف.");
    // التصحيح بلا قفل: صف كامل قد يسلّم في اللحظة نفسها، ويمنع التكرار شرط وقت التعديل
    if (act === grade_ || act === gradeFree_) return json_(Object.assign({ ok: true }, act(req)));
    // إرسال رسالة الجوال قد يستغرق ثواني، فيأخذ القفل لحجز الرمز فقط
    if (act === phoneSend_ || act === smsTest_ || act === teacherSms_) return json_(Object.assign({ ok: true }, act(req)));
    // قفل واحد: لا تتزامن محاولتان فتتجاوزا حد المحاولات
    const lock = LockService.getScriptLock(); lock.waitLock(20000);
    try { return json_(Object.assign({ ok: true }, (act || setPassword_)(req))); } finally { lock.releaseLock(); }
  } catch (err) {
    return json_({ ok: false, error: String(err.message || err), code: err.code || "" });
  }
}
function doGet() { return json_({ ok: true, service: "mrmas-password" }); }

function setPassword_(req) {
  const idToken = req.idToken, studentId = req.studentId, password = req.password;
  if (!idToken) throw new Error("سجّل الدخول أولًا.");
  if (typeof studentId !== "string" || !/^[\w-]{1,128}$/.test(studentId)) throw new Error("الطالب غير محدد.");
  if (typeof password !== "string" || password.length < 8 || password.length > 64) throw new Error("كلمة السر من 8 إلى 64 حرفًا.");

  // 1) هوية المنفّذ من رمز الدخول
  const look = fetchJson_("https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=" + API_KEY, { idToken: idToken });
  const caller = look.users && look.users[0] && look.users[0].localId;
  if (!caller) throw new Error("انتهت الجلسة، سجّل الدخول من جديد.");

  const token = accessToken_();
  const st = getDoc_("students/" + studentId, token);
  if (!st) throw new Error("الطالب غير موجود.");
  const site = getDoc_("settings/site", token) || {};
  const me = getDoc_("users/" + caller, token) || {};

  // 2) الصلاحية
  const isOwner = !!site.ownerUid && site.ownerUid === caller;
  const isAdmin = isOwner || (me.role === "admin" && me.status === "active");
  const schools = me.schools || [];
  const isTeacher = me.role === "teacher" && me.status === "active" && (me.grades || []).indexOf(st.grade) > -1
    && (!schools.length || schools.indexOf(st.school) > -1);
  if (!isAdmin && !isTeacher) throw new Error("لا تملك صلاحية تغيير كلمة السر.");
  if (!st.ownerUid) throw new Error("لا يوجد حساب مرتبط بهذا الطالب.");
  // حساب فيه طالب قد يكون حساب معلم أو مدير سجّل أبناءه: لا يغيّره إلا المالك
  const target = getDoc_("users/" + st.ownerUid, token);
  const staff = st.ownerUid === site.ownerUid || !target || target.role !== "family";
  if (staff && !isOwner) throw new Error("هذا حساب معلم أو إدارة. لا يغيّر كلمة سره إلا مالك الموقع.");

  // 3) تغيير كلمة السر وتسجيل العملية
  fetchJson_("https://identitytoolkit.googleapis.com/v1/projects/" + PROJECT + "/accounts:update", { localId: st.ownerUid, password: password }, token);
  fetchJson_("https://firestore.googleapis.com/v1/projects/" + PROJECT + "/databases/(default)/documents/audit",
    { fields: { action: { stringValue: "setPassword" }, by: { stringValue: caller }, target: { stringValue: st.ownerUid }, studentId: { stringValue: studentId }, at: { timestampValue: new Date().toISOString() } } }, token);
  return {};
}

// ---------- البريد الإلكتروني ----------
// userEmail/{uid}: البريد المؤكد، يقرؤه صاحبه والمالك. emailIdx/{بصمة البريد}: صاحب البريد. emailCodes/{uid}: بصمة الرمز.
// المجموعتان الأخيرتان مغلقتان في القواعد، ولا تكتب الثلاث إلا هذه الخدمة.
const CODE_MIN = 15, MAX_TRIES = 5, MAX_PER_DAY = 5, RESERVE = 10;
function fail_(msg, code) { const e = new Error(msg); e.code = code || ""; throw e; }
function normEmail_(v) {
  const e = String(v || "").trim().toLowerCase();
  if (e.length > 120 || !/^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(e) || /@phone\.mrmas\.school$/.test(e)) fail_("اكتب بريدًا إلكترونيًا صحيحًا، مثل name@gmail.com.");
  return e;
}
function sha_(s) { return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8).map(b => ("0" + (b & 255).toString(16)).slice(-2)).join(""); }
function caller_(idToken) {
  if (!idToken) fail_("سجّل الدخول أولًا.");
  const u = (fetchJson_("https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=" + API_KEY, { idToken: idToken }).users || [])[0];
  if (!u || !/@phone\.mrmas\.school$/.test(u.email || "")) fail_("انتهت الجلسة، سجّل الدخول من جديد.");
  return u;
}
function checkPw_(authEmail, password) {
  const r = UrlFetchApp.fetch("https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=" + API_KEY, { method: "post", contentType: "application/json", payload: JSON.stringify({ email: authEmail, password: String(password || ""), returnSecureToken: false }), muteHttpExceptions: true });
  if (r.getResponseCode() < 300) return true;
  if (/TOO_MANY_ATTEMPTS/.test(r.getContentText())) fail_("محاولات كثيرة. انتظر قليلًا ثم حاول مجددًا.");
  return false;
}
// يرسل رمزًا من 6 أرقام، ويحفظ بصمته فقط. kind: v للتأكيد، r لاستعادة كلمة المرور
function sendCode_(uid, email, kind, token) {
  const now = Date.now(), day = new Date(now).toISOString().slice(0, 10), old = getDoc_("emailCodes/" + uid, token) || {};
  const n = old.day === day ? Number(old.n) || 0 : 0;
  if (old.sentAt && now - old.sentAt < 60000) fail_("أُرسل رمز قبل قليل. انتظر دقيقة ثم اطلب رمزًا جديدًا.", "wait");
  if (n >= MAX_PER_DAY) fail_("بلغت الحد اليومي للرموز. حاول غدًا.", "limit");
  if (MailApp.getRemainingDailyQuota() <= (kind === "v" ? RESERVE : 0)) fail_("بلغ الموقع حد رسائله اليوم. حاول غدًا.", "quota");
  const code = String(parseInt(sha_(Utilities.getUuid() + Utilities.getUuid()).slice(0, 12), 16) % 1000000).padStart(6, "0");
  put_("emailCodes/" + uid, { email: email, kind: kind, hash: sha_(uid + ":" + kind + ":" + code), exp: now + CODE_MIN * 60000, tries: 0, sentAt: now, day: day, n: n + 1 }, token);
  const what = kind === "v" ? "لتأكيد بريدك الإلكتروني" : "لتغيير كلمة المرور";
  const warn = kind === "v" ? "إن لم تطلب هذا الرمز فتجاهل الرسالة." : "إن لم تطلب تغيير كلمة المرور فتجاهل الرسالة، ولا تعطِ الرمز لأحد.";
  MailApp.sendEmail({ to: email, name: "MR.MAS", subject: code + " رمز موقع MR.MAS",
    body: "رمزك " + what + " في موقع mrmas.school:\n\n" + code + "\n\nصالح مدة " + CODE_MIN + " دقيقة.\n" + warn,
    htmlBody: '<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;font-size:16px;line-height:1.9;color:#0b2a5b;max-width:480px">'
      + "<p>رمزك " + what + " في موقع mrmas.school:</p>"
      + '<p style="font-size:32px;font-weight:bold;letter-spacing:6px;text-align:center;background:#f3f6fb;border-radius:12px;padding:12px" dir="ltr">' + code + "</p>"
      + "<p>صالح مدة " + CODE_MIN + " دقيقة.</p><p style=\"color:#5a6b85\">" + warn + "</p></div>" });
}
function useCode_(uid, kind, code, token) {
  const c = getDoc_("emailCodes/" + uid, token), bad = () => fail_("الرمز غير صحيح أو انتهت مدته. اطلب رمزًا جديدًا.", "code");
  if (!c || c.kind !== kind || !c.hash || Date.now() > c.exp || c.tries >= MAX_TRIES) bad();
  put_("emailCodes/" + uid, { tries: c.tries + 1 }, token);
  if (sha_(uid + ":" + kind + ":" + String(code || "").replace(/\D/g, "")) !== c.hash) { if (c.tries + 1 >= MAX_TRIES) bad(); fail_("الرمز غير صحيح. بقيت لك " + ["", "محاولة واحدة", "محاولتان", "3 محاولات", "4 محاولات"][MAX_TRIES - c.tries - 1] + ".", "code"); }
  put_("emailCodes/" + uid, { hash: "" }, token);
  return c.email;
}
function emailSend_(req) {
  const u = caller_(req.idToken), email = normEmail_(req.email), token = accessToken_();
  const me = getDoc_("users/" + u.localId, token);
  if (!me || me.status === "blocked") fail_("لا يمكن تنفيذ الطلب لهذا الحساب.");
  const cur = getDoc_("userEmail/" + u.localId, token), idx = getDoc_("emailIdx/" + sha_(email), token);
  if (cur && cur.email === email) fail_("هذا هو بريدك المؤكد الآن.");
  if (idx && idx.uid !== u.localId) fail_("هذا البريد مستعمل في حساب آخر. اكتب بريدًا غيره.");
  // تغيير بريد مؤكد يحتاج كلمة المرور، حتى لا يغيّره من وجد الجهاز مفتوحًا
  if (cur && !checkPw_(u.email, req.password)) fail_("كلمة المرور غير صحيحة.", "pw");
  sendCode_(u.localId, email, "v", token);
}
function emailVerify_(req) {
  const u = caller_(req.idToken), token = accessToken_(), uid = u.localId, email = useCode_(uid, "v", req.code, token);
  const cur = getDoc_("userEmail/" + uid, token), idx = getDoc_("emailIdx/" + sha_(email), token);
  if (idx && idx.uid !== uid) fail_("هذا البريد مستعمل في حساب آخر. اكتب بريدًا غيره.");
  put_("emailIdx/" + sha_(email), { uid: uid }, token);
  put_("userEmail/" + uid, { email: email, at: Date.now() }, token);
  put_("users/" + uid, { emailOk: true }, token);
  if (cur && cur.email && cur.email !== email) {
    UrlFetchApp.fetch(DOCS + "emailIdx/" + sha_(cur.email), { method: "delete", headers: { Authorization: "Bearer " + token }, muteHttpExceptions: true });
    try { MailApp.sendEmail({ to: cur.email, name: "MR.MAS", subject: "تغيّر بريد حسابك في MR.MAS", body: "تغيّر البريد المرتبط بحسابك في موقع mrmas.school. إن لم تفعل ذلك فتواصل مع إدارة الموقع فورًا." }); } catch (e) {}
  }
  log_("emailVerify", uid, uid, token);
  return { email: email };
}
function byEmail_(email, token) {
  const idx = getDoc_("emailIdx/" + sha_(email), token); if (!idx) return null;
  const u = (fetchJson_("https://identitytoolkit.googleapis.com/v1/projects/" + PROJECT + "/accounts:lookup", { localId: [idx.uid] }, token).users || [])[0];
  return u && u.email ? { uid: idx.uid, authEmail: u.email } : null;
}
// الدخول بالبريد: يعيد رقم الجوال بعد التحقق من كلمة المرور فقط، ثم يدخل به المتصفح كالمعتاد
function emailLogin_(req) {
  const email = normEmail_(req.email), cache = CacheService.getScriptCache(), k = "lf:" + sha_(email), n = Number(cache.get(k)) || 0;
  if (n >= 10) fail_("محاولات كثيرة. انتظر ربع ساعة ثم حاول مجددًا.");
  const a = byEmail_(email, accessToken_());
  if (!a || !checkPw_(a.authEmail, req.password)) { cache.put(k, String(n + 1), 900); fail_("البريد أو كلمة المرور غير صحيحة.", "auth"); }
  return { phone: a.authEmail.split("@")[0] };
}
// الرد واحد سواء كان البريد مسجلًا أم لا، حتى لا يُعرف من له حساب
function resetSend_(req) {
  const email = normEmail_(req.email), token = accessToken_(), a = byEmail_(email, token);
  if (a) try { sendCode_(a.uid, email, "r", token); } catch (e) { if (e.code === "quota") throw e; }
}
function resetDo_(req) {
  const email = normEmail_(req.email), pw = req.password, token = accessToken_(), a = byEmail_(email, token);
  if (typeof pw !== "string" || pw.length < 8 || pw.length > 64) fail_("كلمة المرور من 8 إلى 64 حرفًا.");
  if (!a) fail_("الرمز غير صحيح أو انتهت مدته. اطلب رمزًا جديدًا.", "code");
  const me = getDoc_("users/" + a.uid, token) || {};
  if (me.role && me.role !== "family" && pw.length < 10) fail_("كلمة مرور المعلمين والإدارة 10 أحرف أو أرقام على الأقل.");
  useCode_(a.uid, "r", req.code, token);
  fetchJson_("https://identitytoolkit.googleapis.com/v1/projects/" + PROJECT + "/accounts:update", { localId: a.uid, password: pw }, token);
  log_("resetByEmail", a.uid, a.uid, token);
  return { phone: a.authEmail.split("@")[0] };
}
// ---------- تأكيد رقم الجوال (TweetSMS) ----------
// smsCodes/{رقم الجوال}: بصمة الرمز. smsCount/{اليوم}: عدد الرسائل. smsState/last: آخر عطل. كلها مغلقة في القواعد.
const SMS_PER_NUM = 4, SMS_DAILY = 100, SMS_DOWN_MIN = 30;
function smsApi_(route, body) {
  const key = PropertiesService.getScriptProperties().getProperty("SMS_KEY"); if (!key) return { code: "no-key" };
  try {
    const r = UrlFetchApp.fetch("https://tweetsms.ps/api.php/office/" + route, { method: "post", contentType: "application/json", payload: JSON.stringify(Object.assign({ api_key: key }, body)), muteHttpExceptions: true });
    const j = JSON.parse(r.getContentText()); j.code = Number(j.code); return j;
  } catch (e) { return { code: "net" }; }
}
function normPhone_(v) { const p = String(v || ""); if (!/^05\d{8}$/.test(p)) fail_("اكتب رقم جوال صحيحًا من 10 أرقام يبدأ بـ 05.", "phone"); return p; }
function today_() { return Utilities.formatDate(new Date(), "Asia/Hebron", "yyyy-MM-dd"); }
// حالة الرقم: new بلا حساب، orphan حساب دخول فارغ لم يُؤكد، adopt حساب قديم له طلاب بلا سجل، taken مسجّل
function phoneAcc_(phone, site, token) {
  const u = (fetchJson_("https://identitytoolkit.googleapis.com/v1/projects/" + PROJECT + "/accounts:lookup", { email: [phone + "@phone.mrmas.school"] }, token).users || [])[0];
  if (!u) return { state: "new" };
  if (u.localId === site.ownerUid || getDoc_("users/" + u.localId, token)) return { state: "taken" };
  const q = fetchJson_(DOCS.slice(0, -1) + ":runQuery", { structuredQuery: { from: [{ collectionId: "students" }], where: { fieldFilter: { field: { fieldPath: "ownerUid" }, op: "EQUAL", value: { stringValue: u.localId } } }, limit: 1 } }, token);
  return { state: q.some(x => x.document) ? "adopt" : "orphan", uid: u.localId };
}
function phoneReady_(phone, token) {
  const site = getDoc_("settings/site", token) || {};
  if (site.smsVerify !== true) fail_("تأكيد الجوال غير مفعّل. حدّث الصفحة ثم حاول مجددًا.", "off");
  const acc = phoneAcc_(phone, site, token);
  if (acc.state === "taken") fail_("هذا الرقم مسجّل من قبل. سجّل الدخول، ثم أضف الطالب من صفحة حسابك.", "taken");
  return { site: site, acc: acc };
}
function phoneSend_(req) {
  const phone = normPhone_(req.phone), token = accessToken_(), id = "smsCodes/" + phone, now = Date.now(), day = today_(); let code;
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const site = phoneReady_(phone, token).site, old = getDoc_(id, token) || {}, n = old.day === day ? Number(old.n) || 0 : 0;
    if (old.sentAt && now - old.sentAt < 60000) fail_("أُرسل رمز قبل قليل. انتظر دقيقة ثم اطلب رمزًا جديدًا.", "wait");
    if (n >= SMS_PER_NUM) fail_("بلغ هذا الرقم الحد اليومي للرموز. حاول غدًا أو تواصل معنا.", "limit");
    const used = Number((getDoc_("smsCount/" + day, token) || {}).n) || 0;
    if (used >= (Number(site.smsDaily) || SMS_DAILY)) return smsDown_(id, "limit", token);
    code = String(parseInt(sha_(Utilities.getUuid() + Utilities.getUuid()).slice(0, 12), 16) % 1000000).padStart(6, "0");
    put_(id, { hash: sha_(phone + ":p:" + code), exp: now + CODE_MIN * 60000, tries: 0, sentAt: now, day: day, n: n + 1, down: 0 }, token);
    put_("smsCount/" + day, { n: used + 1 }, token);
  } finally { lock.releaseLock(); }
  const msg = { sender: PropertiesService.getScriptProperties().getProperty("SMS_SENDER") || "", message: code + " رمز تأكيد رقمك في mrmas.school", to: phone };
  let r = smsApi_("sendsms", msg);
  if (r.code === -126) { Utilities.sleep(2500); r = smsApi_("sendsms", msg); } // رسالة أخرى قيد الإرسال
  if (r.code === 999) return {};
  if (r.code === -120) fail_("تعذّر الإرسال إلى هذا الرقم. تأكد منه ثم حاول مجددًا.", "phone");
  return smsDown_(id, String(r.code), token);
}
function smsDown_(id, why, token) {
  put_(id, { down: Date.now(), hash: "" }, token); put_("smsState/last", { why: why, at: Date.now() }, token);
  return { down: true };
}
// ينشئ حساب العائلة بعد صحة الرمز. وبلا رمز لا يُقبل إلا إن سجّلت الخدمة نفسها تعطل الإرسال، ويبقى الجوال غير مؤكد
function register_(req) {
  const phone = normPhone_(req.phone), pw = req.password, token = accessToken_(), id = "smsCodes/" + phone;
  if (typeof pw !== "string" || pw.length < 8 || pw.length > 64) fail_("كلمة المرور من 8 إلى 64 حرفًا.");
  const acc = phoneReady_(phone, token).acc, c = getDoc_(id, token) || {}, bad = () => fail_("الرمز غير صحيح أو انتهت مدته. اطلب رمزًا جديدًا.", "code");
  const down = !req.code && c.down && Date.now() - c.down < SMS_DOWN_MIN * 60000;
  if (!down) {
    if (!c.hash || Date.now() > c.exp || c.tries >= MAX_TRIES) bad();
    put_(id, { tries: c.tries + 1 }, token);
    if (sha_(phone + ":p:" + String(req.code || "").replace(/\D/g, "")) !== c.hash) { if (c.tries + 1 >= MAX_TRIES) bad(); fail_("الرمز غير صحيح. بقيت لك " + ["", "محاولة واحدة", "محاولتان", "3 محاولات", "4 محاولات"][MAX_TRIES - c.tries - 1] + ".", "code"); }
  } else if (acc.state === "adopt") fail_("تعذّر تأكيد الرقم الآن. حاول لاحقًا.", "down"); // لا يُسلَّم حساب فيه طلاب دون رمز
  const P = "https://identitytoolkit.googleapis.com/v1/projects/" + PROJECT + "/accounts"; let uid = acc.uid;
  if (acc.state === "adopt") fetchJson_(P + ":update", { localId: uid, password: pw }, token);
  else {
    // حساب دخول فارغ فُتح بالرقم دون تأكيد: يُحذف حتى لا يبقى من فتحه داخلًا في حساب صاحب الرقم
    if (acc.state === "orphan") fetchJson_(P + ":delete", { localId: uid }, token);
    uid = fetchJson_(P, { email: phone + "@phone.mrmas.school", password: pw }, token).localId;
  }
  put_("users/" + uid, { phone: phone, role: "family", status: "active", createdAt: new Date(), phoneOk: !down }, token);
  put_(id, { hash: "", down: 0 }, token);
  log_(down ? "registerNoSms" : "registerSms", uid, uid, token);
  return { phoneOk: !down };
}
// رسالة يدوية من مدير الموقع إلى معلم، من الرصيد نفسه وضمن الحد اليومي
function teacherSms_(req) {
  const u = caller_(req.idToken), token = accessToken_(), site = getDoc_("settings/site", token) || {}, me = getDoc_("users/" + u.localId, token) || {}, text = String(req.text || "").trim();
  if (site.ownerUid !== u.localId && !(me.role === "admin" && me.status === "active")) fail_("إرسال الرسائل لإدارة الموقع فقط.");
  if (!/^[\w-]{1,128}$/.test(String(req.uid || ""))) fail_("المعلم غير محدد.");
  if (text.length < 5 || text.length > 200) fail_("نص الرسالة من 5 أحرف إلى 200 حرف.");
  const t = getDoc_("users/" + req.uid, token);
  if (!t || ["teacher", "admin"].indexOf(t.role) < 0) fail_("هذه الرسائل للمعلمين فقط.");
  const phone = normPhone_(t.phone), day = today_(), parts = text.length <= 70 ? 1 : Math.ceil(text.length / 67), lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const used = Number((getDoc_("smsCount/" + day, token) || {}).n) || 0;
    if (used + parts > (Number(site.smsDaily) || SMS_DAILY)) fail_("بلغ الموقع حد رسائله اليوم. حاول غدًا أو ارفع الحد من الإعدادات.", "limit");
    put_("smsCount/" + day, { n: used + parts }, token);
  } finally { lock.releaseLock(); }
  const r = smsApi_("sendsms", { sender: PropertiesService.getScriptProperties().getProperty("SMS_SENDER") || "", message: text, to: phone });
  if (r.code !== 999) fail_(r.code === -124 ? "رصيد الرسائل لا يكفي." : "تعذّر إرسال الرسالة (" + r.code + ").");
  log_("teacherSms", u.localId, req.uid, token);
  return { balance: Number(r.remained_balance) || 0 };
}
// فحص الربط من لوحة التحكم: للمالك والمدير فقط، ولا يرسل رسالة
function smsTest_(req) {
  const u = caller_(req.idToken), token = accessToken_(), site = getDoc_("settings/site", token) || {}, me = getDoc_("users/" + u.localId, token) || {};
  if (site.ownerUid !== u.localId && !(me.role === "admin" && me.status === "active")) fail_("هذا الفحص لإدارة الموقع فقط.");
  const sender = PropertiesService.getScriptProperties().getProperty("SMS_SENDER"), b = smsApi_("chk_balance", {});
  if (b.code === "no-key") fail_("أضف SMS_KEY في خصائص خدمة الحسابات أولًا.");
  if (!sender) fail_("أضف SMS_SENDER في خصائص خدمة الحسابات أولًا.");
  if (b.code !== 999) fail_(b.code === -110 ? "مفتاح TweetSMS غير صحيح." : "تعذّر الاتصال بخدمة TweetSMS (" + b.code + ").");
  const s = smsApi_("senderstatus", { sendertext: sender });
  if (s.code !== 999) fail_("اسم المرسل «" + sender + "» غير مفعّل في TweetSMS (" + s.code + ").");
  const last = getDoc_("smsState/last", token) || {};
  return { balance: Number(b.balance) || 0, sender: sender, used: Number((getDoc_("smsCount/" + today_(), token) || {}).n) || 0, lastWhy: last.why || "", lastAt: last.at || 0 };
}
// ---------- تصحيح الاختبارات ----------
// quizKeys/{id}: مفتاح الإجابات. attempts: المحاولة. لا يكتب الدرجة هنا إلا الخدمة حين يكون gradeBy = site
function gradeOne_(k, a) { // النسخة نفسها في assets/quiz.js
  if (k.t === "mc" || k.t === "tf" || k.t === "od") return a === k.a ? 1 : 0;
  if (!Array.isArray(a)) return 0;
  if (k.t === "ck") { const s = a.filter((x, i) => a.indexOf(x) === i), h = s.filter(x => k.a.indexOf(x) > -1).length; return Math.max(0, (h - (s.length - h)) / k.a.length); }
  return k.a.filter((x, j) => a[j] === x).length / k.a.length;
}
function grade_(req) {
  const u = caller_(req.idToken), m = /^([a-z0-9-]{3,60})__[\w-]{1,128}__\d{1,3}$/.exec(String(req.attempt || ""));
  if (!m) fail_("المحاولة غير معروفة.", "off");
  const token = accessToken_(), H = { Authorization: "Bearer " + token };
  const r = UrlFetchApp.fetchAll(["attempts/" + req.attempt, "quizzes/" + m[1], "quizKeys/" + m[1], "users/" + u.localId].map(p => ({ url: DOCS + p, headers: H, muteHttpExceptions: true })));
  if (r.some(x => x.getResponseCode() >= 300 && x.getResponseCode() !== 404)) fail_("تعذّر قراءة البيانات. حاول مرة أخرى.");
  const raw = r.map(x => (x.getResponseCode() === 404 ? null : JSON.parse(x.getContentText()))), d = raw.map(x => (x ? plain_(x.fields || {}) : null));
  const at = d[0], quiz = d[1], me = d[3];
  if (!at || at.ownerUid !== u.localId || at.quizId !== m[1] || (me && me.status === "blocked")) fail_("لا تملك هذه المحاولة.", "off");
  if (!quiz || quiz.gradeBy !== "site" || !d[2]) fail_("هذا الاختبار لا يصححه الموقع. حدّث الصفحة وأعد المحاولة.", "off");
  if (at.status !== "started") fail_("سُلّمت هذه المحاولة من قبل. تجد نتيجتها في حسابك.", "done");
  const now = Date.now(), t0 = Date.parse(at.startedAt), timer = Number(quiz.timer) || 0;
  if (timer > 0 && now > t0 + timer * 60000 + 300000) fail_("انتهى وقت الاختبار قبل وصول إجاباتك. أخبر معلمك.", "late");
  const k = JSON.parse(d[2].key).k, ans = Array.isArray(req.ans) ? req.ans : [], hints = Array.isArray(req.hints) ? req.hints : [], r2 = v => Math.round(v * 100) / 100;
  const pts = k.map((q, i) => gradeOne_(q, ans[i])), s = pts.map((v, i) => (hints[i] === true ? Math.max(0, v - 0.25) : v)), score = r2(s.reduce((a, b) => a + b, 0)), answers = {};
  s.forEach((v, i) => answers["q" + (i + 1)] = { ok: v >= 0.999, s: r2(v), h: hints[i] === true });
  const f = { status: "submitted", score: score, max: k.length, answers: answers, submittedAt: new Date(now), durationSec: Math.round((now - t0) / 1000), by: "site" };
  const w = UrlFetchApp.fetch(DOCS + "attempts/" + req.attempt + "?" + Object.keys(f).map(x => "updateMask.fieldPaths=" + x).join("&") + "&currentDocument.updateTime=" + encodeURIComponent(raw[0].updateTime),
    { method: "patch", contentType: "application/json", payload: JSON.stringify({ fields: enc_(f).mapValue.fields }), headers: H, muteHttpExceptions: true });
  if (w.getResponseCode() >= 300) fail_("تعذّر حفظ النتيجة. حاول مرة أخرى.");
  return { raw: pts, s: s, score: score, max: k.length, keys: quiz.reveal === "score" ? null : k.map(q => q.a), ex: quiz.reveal === "score" ? null : k.map(q => q.e || "") };
}
// تصحيح تدريب دون حساب ودون حفظ: للاختبارات التدريبية المفتوحة فقط، ولا يعيد الإجابات الصحيحة
function gradeFree_(req) {
  const id = String(req.quiz || ""); if (!/^[a-z0-9-]{3,60}$/.test(id)) fail_("الاختبار غير معروف.", "off");
  const cache = CacheService.getScriptCache(), now = Date.now();
  // حد عام في الدقيقة، حتى لا يستهلك أحد حصة الخدمة اليومية المخصصة للطلاب
  const mk = "fr" + Math.floor(now / 60000), n = Number(cache.get(mk)) || 0; if (n >= 120) fail_("الخدمة مشغولة الآن. حاول بعد دقيقة."); cache.put(mk, String(n + 1), 120);
  let c = cache.get("fq_" + id);
  if (!c) {
    const H = { Authorization: "Bearer " + accessToken_() }, r = UrlFetchApp.fetchAll(["quizzes/" + id, "quizKeys/" + id].map(p => ({ url: DOCS + p, headers: H, muteHttpExceptions: true })));
    if (r.some(x => x.getResponseCode() >= 300 && x.getResponseCode() !== 404)) fail_("تعذّر قراءة البيانات. حاول مرة أخرى.");
    const d = r.map(x => (x.getResponseCode() === 404 ? null : plain_(JSON.parse(x.getContentText()).fields || {})));
    c = JSON.stringify(d[0] && d[1] ? { s: d[0].gradeBy === "site", c: !!d[0].counted, o: d[0].open === true, a: d[0].openAt || null, b: d[0].closeAt || null, k: JSON.parse(d[1].key).k } : { s: false });
    if (c.length < 90000) cache.put("fq_" + id, c, 300);
  }
  const q = JSON.parse(c);
  if (!q.s || q.c) fail_("هذا الاختبار ليس متاحًا للتدريب دون حساب. حدّث الصفحة.", "off");
  if (!q.o || (q.a && now < Date.parse(q.a)) || (q.b && now > Date.parse(q.b) + 300000)) fail_("الاختبار مغلق حاليًا.", "off");
  const ans = Array.isArray(req.ans) ? req.ans : [], hints = Array.isArray(req.hints) ? req.hints : [];
  const pts = q.k.map((x, i) => gradeOne_(x, ans[i])), s = pts.map((v, i) => (hints[i] === true ? Math.max(0, v - 0.25) : v));
  return { raw: pts, s: s, score: Math.round(s.reduce((a, b) => a + b, 0) * 100) / 100, max: q.k.length, keys: null, ex: null };
}
function enc_(v) {
  if (v instanceof Date) return { timestampValue: v.toISOString() };
  if (typeof v === "number") return Math.floor(v) === v ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === "boolean") return { booleanValue: v };
  if (typeof v === "object") { const f = {}; Object.keys(v).forEach(k => f[k] = enc_(v[k])); return { mapValue: { fields: f } }; }
  return { stringValue: String(v) };
}

// شغّلها مرة واحدة من المحرر بعد التحديث لمنح إذن إرسال البريد
function authorizeOnce() { return MailApp.getRemainingDailyQuota(); }

// ---------- أدوات ----------
const DOCS = "https://firestore.googleapis.com/v1/projects/" + PROJECT + "/databases/(default)/documents/";
function put_(path, o, token) {
  const f = {}; Object.keys(o).forEach(k => f[k] = o[k] instanceof Date ? { timestampValue: o[k].toISOString() } : typeof o[k] === "number" ? { integerValue: String(o[k]) } : typeof o[k] === "boolean" ? { booleanValue: o[k] } : { stringValue: o[k] });
  const res = UrlFetchApp.fetch(DOCS + path + "?" + Object.keys(o).map(k => "updateMask.fieldPaths=" + k).join("&"), { method: "patch", contentType: "application/json", payload: JSON.stringify({ fields: f }), headers: { Authorization: "Bearer " + token }, muteHttpExceptions: true });
  if (res.getResponseCode() >= 300) throw new Error("تعذّر حفظ البيانات. حاول مرة أخرى.");
}
function log_(action, by, target, token) {
  fetchJson_(DOCS + "audit", { fields: { action: { stringValue: action }, by: { stringValue: by }, target: { stringValue: target }, at: { timestampValue: new Date().toISOString() } } }, token);
}
function accessToken_() {
  const cache = CacheService.getScriptCache(), hit = cache.get("tok");
  if (hit) return hit;
  const sa = JSON.parse(PropertiesService.getScriptProperties().getProperty("SA_JSON"));
  const now = Math.floor(Date.now() / 1000);
  const b64 = o => Utilities.base64EncodeWebSafe(JSON.stringify(o)).replace(/=+$/, "");
  const head = b64({ alg: "RS256", typ: "JWT" });
  const claim = b64({ iss: sa.client_email, scope: "https://www.googleapis.com/auth/identitytoolkit https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/firebase", aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 });
  const sig = Utilities.base64EncodeWebSafe(Utilities.computeRsaSha256Signature(head + "." + claim, sa.private_key)).replace(/=+$/, "");
  const res = UrlFetchApp.fetch("https://oauth2.googleapis.com/token", { method: "post", payload: { grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: head + "." + claim + "." + sig }, muteHttpExceptions: true });
  const t = JSON.parse(res.getContentText());
  if (!t.access_token) throw new Error("إعداد الخدمة غير مكتمل (مفتاح الحساب).");
  cache.put("tok", t.access_token, 3000);
  return t.access_token;
}
function fetchJson_(url, body, token) {
  const opt = { method: "post", contentType: "application/json", payload: JSON.stringify(body), muteHttpExceptions: true };
  if (token) opt.headers = { Authorization: "Bearer " + token };
  const res = UrlFetchApp.fetch(url, opt), j = JSON.parse(res.getContentText() || "{}");
  if (res.getResponseCode() >= 300) throw new Error(j.error && j.error.message === "INVALID_ID_TOKEN" ? "انتهت الجلسة، سجّل الدخول من جديد." : "تعذّر التنفيذ: " + ((j.error && j.error.message) || res.getResponseCode()));
  return j;
}
function getDoc_(path, token) {
  const res = UrlFetchApp.fetch("https://firestore.googleapis.com/v1/projects/" + PROJECT + "/databases/(default)/documents/" + path, { headers: { Authorization: "Bearer " + token }, muteHttpExceptions: true });
  if (res.getResponseCode() === 404) return null;
  if (res.getResponseCode() >= 300) throw new Error("تعذّر قراءة البيانات.");
  return plain_(JSON.parse(res.getContentText()).fields || {});
}
function plain_(f) {
  const v = x => "stringValue" in x ? x.stringValue : "integerValue" in x ? Number(x.integerValue) : "doubleValue" in x ? x.doubleValue : "booleanValue" in x ? x.booleanValue : "timestampValue" in x ? x.timestampValue
    : "arrayValue" in x ? (x.arrayValue.values || []).map(v) : "mapValue" in x ? plain_(x.mapValue.fields || {}) : null;
  const o = {}; Object.keys(f).forEach(k => o[k] = v(f[k])); return o;
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
