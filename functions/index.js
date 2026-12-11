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
  if (typeof studentId !== "string" || !studentId) throw new HttpsError("invalid-argument", "الطالب غير محدد.");
  if (typeof password !== "string" || password.length < 6 || password.length > 64) throw new HttpsError("invalid-argument", "كلمة السر من 6 إلى 64 حرفًا.");

  const st = await db.doc("students/" + studentId).get();
  if (!st.exists) throw new HttpsError("not-found", "الطالب غير موجود.");
  const s = st.data();

  // الصلاحية: صاحب الموقع أو مدير، أو معلم نشط يدرّس صف الطالب
  const [site, me] = await Promise.all([db.doc("settings/site").get(), db.doc("users/" + uid).get()]);
  const m = me.exists ? me.data() : {};
  const isAdmin = (site.exists && site.data().ownerUid === uid) || m.role === "admin";
  const isTeacher = m.role === "teacher" && m.status === "active" && Array.isArray(m.grades) && m.grades.includes(s.grade);
  if (!isAdmin && !isTeacher) throw new HttpsError("permission-denied", "لا تملك صلاحية تغيير كلمة السر.");
  if (!s.ownerUid) throw new HttpsError("failed-precondition", "لا يوجد حساب مرتبط بهذا الطالب.");

  await getAuth().updateUser(s.ownerUid, { password });
  await db.collection("audit").add({ action: "setPassword", by: uid, target: s.ownerUid, studentId, at: FieldValue.serverTimestamp() });
  return { ok: true };
});
