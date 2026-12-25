/**
 * خدمة تغيير كلمة سر المشترك – MR.MAS (Google Apps Script، مجانية، بلا خطة Blaze)
 *
 * الإعداد مرة واحدة:
 * 1) Firebase Console ← إعدادات المشروع ⚙ ← Service accounts ← Generate new private key (ملف JSON).
 * 2) script.google.com ← مشروع جديد ← الصق هذا الملف كاملًا مكان Code.gs.
 * 3) إعدادات المشروع ⚙ ← Script properties ← أضف خاصية اسمها SA_JSON، وقيمتها محتوى ملف JSON كاملًا.
 * 4) Deploy ← New deployment ← النوع Web app ← Execute as: Me ← Who has access: Anyone ← Deploy، ثم انسخ رابط Web app.
 * 5) لوحة التحكم ← الإعدادات ← «خدمة تغيير كلمة السر» ← الصق الرابط ← حفظ.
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
    setPassword_(req);
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err.message || err) });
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

// ---------- أدوات ----------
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
  const v = x => "stringValue" in x ? x.stringValue : "integerValue" in x ? Number(x.integerValue) : "doubleValue" in x ? x.doubleValue : "booleanValue" in x ? x.booleanValue
    : "arrayValue" in x ? (x.arrayValue.values || []).map(v) : "mapValue" in x ? plain_(x.mapValue.fields || {}) : null;
  const o = {}; Object.keys(f).forEach(k => o[k] = v(f[k])); return o;
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
