// الرزم التعليمية والكتب: عرضها في صفحات المواد وصفحة المكتبة – MR.MAS
import { db, esc, collection, getDocs, doc, updateDoc, addDoc, serverTimestamp, increment, toDate, GRADES } from "./fb.js";

export const BOOK_KINDS = { gaza: "رزمة غزة", official: "كتاب رسمي" };
const NEW_DAYS = 14;

// اسم المادة في الموقع: يحدده المدير يدويًا، وإلا يُستنتج من اسم مادة الوزارة
export function bookSubject(b) {
  if (b.siteSubject) return b.siteSubject;
  const s = String(b.subject || "");
  if (/لغتنا الجميلة|اللغة العربية|^عربي/.test(s)) return "اللغة العربية";
  if (/انجليز|إنجليز/.test(s)) return "اللغة الإنجليزية";
  if (/رياضيات/.test(s)) return "الرياضيات";
  return s;
}

export async function getBooks(filter) {
  const r = await getDocs(collection(db, "books"));
  return r.docs.map(d => ({ id: d.id, ...d.data() }))
    .filter(b => b.hidden !== true && (!filter || ((!filter.grade || b.grade == filter.grade) && (!filter.subject || bookSubject(b) === filter.subject))))
    .sort(bookCmp);
}
// ترتيب الفروع كما في موقع الوزارة، وأي فرع آخر بعدها أبجديًا
const TRACK_ORDER = ["", "علمي", "العلوم الإنسانية", "ريادة الأعمال", "صناعي", "صناعي – الرسم الصناعي", "صناعي – علم الصناعة", "شرعي", "زراعي", "اقتصاد منزلي"];
const trI = t => { const i = TRACK_ORDER.indexOf(t || ""); return i < 0 ? 99 : i; };
export function bookCmp(a, b) {
  return a.grade - b.grade || trI(a.track) - trI(b.track) || String(a.track || "").localeCompare(String(b.track || ""), "ar") || (a.term || 9) - (b.term || 9) || (a.pack || 0) - (b.pack || 0)
    || (a.order || 0) - (b.order || 0) || String(a.subject).localeCompare(String(b.subject), "ar");
}

// روابط العرض والتحميل (Google Drive أو رابط مباشر)
export const driveId = u => { const m = String(u || "").match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:[^#]*&)?id=)([\w-]{10,})/); return m ? m[1] : ""; };
export function bookLinks(b) {
  const id = driveId(b.url);
  return id ? { view: `https://drive.google.com/file/d/${id}/view`, dl: `https://drive.google.com/uc?export=download&id=${id}`, drive: true }
    : { view: b.url, dl: b.url, drive: false };
}
export const fmtSize = mb => { mb = Number(mb) || 0; if (!mb) return ""; return mb < 1 ? Math.max(1, Math.round(mb * 1024)) + " ك.ب" : (mb < 10 ? mb.toFixed(1) : Math.round(mb)) + " م.ب"; };
export const isNewBook = b => { if (b.seed) return false; const t = toDate(b.createdAt); return !!t && Date.now() - t < NEW_DAYS * 864e5; };
export const termName = b => (b.term ? (b.term == 2 ? "الفصل الثاني" : "الفصل الأول") : "");
export const packName = b => (b.pack ? "الرزمة " + (["", "الأولى", "الثانية", "الثالثة", "الرابعة", "الخامسة", "السادسة"][b.pack] || b.pack) : "");
export const bookTitle = b => b.title || b.subject;

const CSS = `
.bkw{margin:0 0 18px;background:var(--card);border:1.5px solid var(--line);border-radius:16px;overflow:hidden}
.bkw>summary{list-style:none;cursor:pointer;display:flex;align-items:center;gap:12px;padding:12px 16px;font-weight:800}
.bkw>summary::-webkit-details-marker{display:none}
.bkw>summary:focus-visible{outline:3px solid var(--gold);outline-offset:-3px}
.bkw[open]{border-color:var(--gold)}
.bkw .bki{width:38px;height:38px;flex:none;border-radius:12px;display:grid;place-items:center;background:var(--soft);color:var(--goldt)}
.bkw .bkt{flex:1;display:flex;flex-direction:column;line-height:1.5}.bkw .bkt small{font-weight:600;color:var(--mut)}
.bkw .chev{width:10px;height:10px;border-right:2.5px solid var(--mut);border-bottom:2.5px solid var(--mut);transform:rotate(45deg);transition:transform .2s;margin:0 4px 4px}
.bkw[open] .chev{transform:rotate(-135deg);margin:4px 4px 0}
.bkb{padding:0 14px 14px}
.bkg{margin-top:10px}.bkg>h4{margin:6px 2px 8px;font-size:14px;color:var(--mut);font-weight:800}
.bkl{display:grid;gap:8px}
.bk{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:var(--bg)}
.bk .bkn{flex:1;min-width:180px;display:flex;flex-direction:column;gap:3px;line-height:1.5}
.bk .bkn b{font-size:15.5px}
.bk .bkm{display:flex;gap:6px;flex-wrap:wrap;align-items:center;font-size:12.5px;color:var(--mut);font-weight:600}
.bkp{display:inline-block;border-radius:999px;padding:0 9px;font-size:12px;font-weight:800;line-height:1.7}
.bkp.gz{background:var(--okb);color:var(--ok)}.bkp.of{background:var(--tint);color:var(--ink)}
.bkp.tr{background:var(--soft);color:var(--goldt)}.bkp.nw{background:var(--nob);color:var(--no)}
.bk .bka{display:flex;gap:6px;align-items:center}
.bk .bka a{display:inline-flex;align-items:center;gap:5px;min-height:40px;padding:4px 14px;border-radius:999px;font:inherit;font-weight:800;font-size:14px;text-decoration:none;border:1.5px solid var(--line);color:var(--ink);background:var(--card)}
.bk .bka a.dl{background:var(--ink);border-color:var(--ink);color:var(--bg)}
.bk .bka a:hover{border-color:var(--gold)}
.bk .bka a:focus-visible,.bk .bkr:focus-visible{outline:3px solid var(--gold);outline-offset:2px}
.bk .bkr{background:none;border:0;color:var(--mut);font:inherit;font-size:12.5px;text-decoration:underline;cursor:pointer;padding:6px 4px;min-height:32px}
.bk .bkr[disabled]{text-decoration:none;cursor:default;color:var(--ok)}
.bkn small.lnk{font-size:13px;color:var(--mut)}
@media (max-width:520px){.bk .bka{width:100%}.bk .bka a{flex:1;justify-content:center}}`;
export function ensureBookCss() {
  if (document.getElementById("bkcss")) return;
  const s = document.createElement("style"); s.id = "bkcss"; s.textContent = CSS; document.head.appendChild(s);
}

const IC = {
  book: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/><path d="M9 8h7"/></svg>',
  eye: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  dl: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 19h16"/></svg>'
};

// سطر رزمة واحدة
export function bookItem(b, o = {}) {
  const L = bookLinks(b), sz = fmtSize(b.size), nm = bookTitle(b);
  const meta = [`<span class="bkp ${b.kind === "official" ? "of" : "gz"}">${BOOK_KINDS[b.kind] || BOOK_KINDS.gaza}</span>`,
    o.showTrack !== false && b.track ? `<span class="bkp tr">${esc(b.track)}</span>` : "",
    o.showGrade ? `<span>الصف ${esc(GRADES[b.grade - 1] || b.grade)}</span>` : "",
    termName(b) ? `<span>${termName(b)}</span>` : "", packName(b) ? `<span>${packName(b)}</span>` : "",
    sz ? `<span>${sz}</span>` : "", isNewBook(b) ? '<span class="bkp nw">جديد</span>' : ""].filter(Boolean).join("");
  return `<div class="bk" data-bk="${esc(b.id)}"><div class="bkn"><b>${esc(nm)}</b><span class="bkm">${meta}</span>${b.note ? `<small class="lnk">${esc(b.note)}</small>` : ""}</div>
    <div class="bka"><a href="${esc(L.view)}" target="_blank" rel="noopener" data-cnt aria-label="عرض ${esc(nm)}">${IC.eye}عرض</a><a class="dl" href="${esc(L.dl)}" ${L.drive ? "" : "download"} target="_blank" rel="noopener" data-cnt aria-label="تحميل ${esc(nm)}${sz ? "، الحجم " + sz : ""}">${IC.dl}تحميل</a></div>
    <button class="bkr" type="button" data-rep>الرابط لا يعمل؟</button></div>`;
}

// تجميع الرزم: حسب الفرع ثم الفصل الدراسي
export function bookGroups(list, o = {}) {
  const tracks = [...new Set(list.map(b => b.track || ""))].sort((x, y) => trI(x) - trI(y) || x.localeCompare(y, "ar"));
  const multi = tracks.length > 1 || (tracks[0] || "") !== "";
  return tracks.map(t => {
    const L = list.filter(b => (b.track || "") === t), terms = [...new Set(L.map(b => b.term || 0))];
    const body = terms.length > 1 ? terms.map(tm => `<div class="bkg"><h4>${tm ? (tm == 2 ? "الفصل الثاني" : "الفصل الأول") : "للفصلين"}</h4><div class="bkl">${L.filter(b => (b.term || 0) == tm).map(b => bookItem(b, { ...o, showTrack: false })).join("")}</div></div>`).join("")
      : `<div class="bkl">${L.map(b => bookItem(b, { ...o, showTrack: false })).join("")}</div>`;
    return multi ? `<div class="bkg"><h4>${t ? "الفرع: " + esc(t) : "عام"}</h4>${body}</div>` : `<div class="bkg">${body}</div>`;
  }).join("");
}

// المطوية فوق دروس المادة
export function booksDrawer(list, sub) {
  if (!list.length) return "";
  const nNew = list.filter(isNewBook).length;
  return `<details class="bkw"><summary><span class="bki">${IC.book}</span><span class="bkt">الرزم التعليمية<small>${list.length} ${list.length === 1 ? "ملف" : list.length === 2 ? "ملفان" : list.length <= 10 ? "ملفات" : "ملفًا"} PDF${sub ? " – " + esc(sub) : ""}${nNew ? " · " + nNew + " جديد" : ""}</small></span>${nNew ? '<span class="bkp nw">جديد</span>' : ""}<span class="chev" aria-hidden="true"></span></summary>
   <div class="bkb">${bookGroups(list)}</div></details>`;
}

// عدّاد التحميل وزر الإبلاغ عن رابط معطّل
export function bindBooks(root, list) {
  const B = id => list.find(b => b.id === id);
  root.querySelectorAll(".bk[data-bk]").forEach(el => {
    const b = B(el.dataset.bk); if (!b) return;
    el.querySelectorAll("[data-cnt]").forEach(a => a.addEventListener("click", () => {
      updateDoc(doc(db, "books", b.id), { dl: increment(1) }).catch(() => {});
    }));
    const r = el.querySelector("[data-rep]");
    if (r) r.onclick = async () => {
      const note = prompt(`ما المشكلة في «${bookTitle(b)}»؟ (اختياري)\nمثال: الرابط لا يفتح، الملف ناقص، ملف مادة أخرى…`, "");
      if (note === null) return;
      r.disabled = true; r.textContent = "جارٍ الإرسال…";
      try {
        await addDoc(collection(db, "bookReports"), { book: b.id, title: `${bookTitle(b)} – الصف ${GRADES[b.grade - 1] || b.grade}${b.track ? " – " + b.track : ""}`, note: String(note).trim().slice(0, 300), at: serverTimestamp() });
        r.textContent = "✓ وصل البلاغ، شكرًا لك";
      } catch (e) { r.disabled = false; r.textContent = "تعذّر الإرسال، حاول مرة أخرى"; }
    };
  });
}
