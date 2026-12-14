// نسخة بدون إنترنت: لا يوجد دخول ضيوف (المشرفون غير متاحين في هذه النسخة)
export async function signInAnonymously() { throw Object.assign(new Error("offline"), { code: "auth/operation-not-allowed" }); }
export const getAuth = () => ({});
