// تحديات الطلاب – MR.MAS: سجل المسابقات التي يمكن أن يُنشأ منها تحدٍّ، والأنواع والنطاقات المشتركة بين الصفحات
export const CHAL_COMPS = [
  { id: "ar10-arud-live", title: "المقاطع الصوتية", full: "المسابقة المباشرة – المقاطع الصوتية", subject: "اللغة العربية", subjectName: "اللغة العربية", grade: 10, play: "/ar10/arud-chal.html" }
];
// max: أقصى عدد للمتسابقين؛ min: أقل عدد للبدء
export const CHAL_TYPES = {
  duel: { t: "مبارزة 1 ضد 1", ic: "⚔️", sv: "swords", max: 2, min: 2, mode: "solo" },
  group: { t: "مجموعة (حتى 10)", ic: "👥", sv: "users", max: 10, min: 2, mode: "solo" },
  teams: { t: "فرق (فريقان)", ic: "🛡️", sv: "shield", max: 20, min: 4, mode: "teams" }
};
// النطاق: من يستطيع الانضمام. يحدد المعلم أوسع نطاق مسموح، ويختار الطالب ضمنه
export const SCOPES = { sec: "شعبتي فقط", grade: "مدرستي فقط", all: "كل المدارس" };
export const SCOPE_ORDER = ["sec", "grade", "all"];
export const CHAL_LIMITS = { rounds: [3, 5, 7], waitMax: 10, aheadDays: 7 };
export const compOf = id => CHAL_COMPS.find(c => c.id === id);
