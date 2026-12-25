// دوال MR.MAS السحابية
// setUserPassword: يغيّر المدير أو معلم الصف كلمة سر حساب طالب (حساب العائلة صاحب الطالب).
const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");

initializeApp();
const db = getFirestore();

exports.setUserPassword = onCall({ region: "europe-west1", maxInstances: 2 }, async (req) => {
  const uid = req.auth && req.auth.uid;
  if (!uid) throw new HttpsError("unauthenticated", "سجّل الدخول أولًا.");
  const { studentId, password } = req.data || {};
  if (typeof studentId !== "string" || !/^[\w-]{1,128}$/.test(studentId)) throw new HttpsError("invalid-argument", "الطالب غير محدد.");
  if (typeof password !== "string" || password.length < 8 || password.length > 64) throw new HttpsError("invalid-argument", "كلمة السر من 8 إلى 64 حرفًا.");

  const st = await db.doc("students/" + studentId).get();
  if (!st.exists) throw new HttpsError("not-found", "الطالب غير موجود.");
  const s = st.data();

  // الصلاحية: صاحب الموقع أو مدير، أو معلم نشط يدرّس صف الطالب
  const [site, me] = await Promise.all([db.doc("settings/site").get(), db.doc("users/" + uid).get()]);
  const m = me.exists ? me.data() : {};
  const ownerUid = site.exists ? site.data().ownerUid : null, isOwner = !!ownerUid && ownerUid === uid;
  const isAdmin = isOwner || (m.role === "admin" && m.status === "active");
  const schools = Array.isArray(m.schools) ? m.schools : [];
  const isTeacher = m.role === "teacher" && m.status === "active" && Array.isArray(m.grades) && m.grades.includes(s.grade)
    && (!schools.length || schools.includes(s.school));
  if (!isAdmin && !isTeacher) throw new HttpsError("permission-denied", "لا تملك صلاحية تغيير كلمة السر.");
  if (!s.ownerUid) throw new HttpsError("failed-precondition", "لا يوجد حساب مرتبط بهذا الطالب.");
  // حساب فيه طالب قد يكون حساب معلم أو مدير سجّل أبناءه: لا يغيّره إلا المالك
  const t = await db.doc("users/" + s.ownerUid).get();
  if ((s.ownerUid === ownerUid || !t.exists || t.data().role !== "family") && !isOwner) throw new HttpsError("permission-denied", "هذا حساب معلم أو إدارة. لا يغيّر كلمة سره إلا مالك الموقع.");

  await getAuth().updateUser(s.ownerUid, { password });
  await db.collection("audit").add({ action: "setPassword", by: uid, target: s.ownerUid, studentId, at: FieldValue.serverTimestamp() });
  return { ok: true };
});
