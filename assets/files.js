// رفع ملفات مشاريع المعلمين وتنزيلها وحفظها في الجهاز، وتسجيل الصوت – MR.MAS
import { auth } from "./fb.js";
const API = "/api/files/", BOX = "mas-files", MB = 1048576;
export const MAXF = 50 * MB;
const EXT = "jpg jpeg png webp gif mp3 m4a aac wav ogg weba mp4 webm mov pdf doc docx ppt pptx xls xlsx txt zip".split(" ");
export const ACCEPT = EXT.map(x => "." + x).join(",");
export const kindOf = k => { const x = (k || "").split(".").pop().toLowerCase(); return /^(jpe?g|png|webp|gif)$/.test(x) ? "img" : /^(mp3|m4a|aac|wav|ogg|weba)$/.test(x) ? "aud" : /^(mp4|webm|mov)$/.test(x) ? "vid" : "doc"; };
export const sizeAr = n => n >= MB ? (n / MB).toFixed(1).replace(".0", "") + " ميجا" : (n ? Math.max(1, Math.round(n / 1024)) : 0) + " كيلو";
export const timeAr = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const tok = () => auth.currentUser.getIdToken();
const fail = async r => { let m = "تعذّر الاتصال بخدمة الملفات. حاول مرة أخرى."; try { m = (await r.json()).error || m; } catch (e) {} return new Error(m); };

let st = null;
export const filesOn = () => st || (st = fetch(API + "status").then(r => r.ok ? r.json() : {}).then(j => !!j.on).catch(() => { st = null; return false; }));
export const usage = async () => { const r = await fetch(API + "usage", { headers: { Authorization: "Bearer " + await tok() } }); if (!r.ok) throw await fail(r); return r.json(); };

// الصور الكبيرة تُصغَّر قبل الرفع توفيرًا للباقة
async function shrink(f) {
  if (!/^image\/(jpeg|png|webp)$/.test(f.type) || f.size < 2 * MB) return f;
  try { const b = await createImageBitmap(f), k = Math.min(1, 2400 / Math.max(b.width, b.height)), c = document.createElement("canvas"); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height);
    const n = await new Promise(r => c.toBlob(r, "image/jpeg", .86)); return n && n.size < f.size ? new File([n], f.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" }) : f; } catch (e) { return f; }
}
// bad: خطأ في الملف نفسه لا تفيد معه الإعادة. يرفع ملفًا ويعيد { key, name, size }. on(نسبة) للتقدم، وsig لإلغاء الرفع
const bad = m => Object.assign(new Error(m), { bad: true });
export async function upload(pid, file, on = () => {}, sig) {
  const f = await shrink(file), ext = (f.name.split(".").pop() || "").toLowerCase();
  if (!EXT.includes(ext)) throw bad(`لا يمكن رفع «${f.name}». الأنواع المدعومة: صور، صوت، فيديو، PDF، وورد، بوربوينت، إكسل، نص، ZIP.`);
  if (!f.size) throw bad("الملف فارغ."); if (f.size > MAXF) throw bad(`حجم «${f.name}» ${sizeAr(f.size)}، والحد 50 ميجا.`);
  const t = await tok();
  const r = await new Promise((ok, no) => { const x = new XMLHttpRequest(); x.open("POST", `${API}${pid}?ext=${ext}`); x.setRequestHeader("Authorization", "Bearer " + t);
    x.upload.onprogress = e => e.lengthComputable && on(e.loaded / e.total); x.onload = () => { let j = {}; try { j = JSON.parse(x.responseText); } catch (e) {} j.ok ? ok(j) : no(new Error(j.error || "تعذّر رفع الملف. حاول مرة أخرى.")); };
    x.onerror = () => no(new Error("انقطع الاتصال أثناء الرفع. حاول مرة أخرى.")); x.onabort = () => no(Object.assign(new Error("أُلغي الرفع."), { off: true })); if (sig) sig.onabort = () => x.abort(); x.send(f); });
  if (kindOf(r.key) !== "doc") keep(r.key, f).catch(() => {});
  return { key: r.key, name: f.name.slice(0, 120), size: r.size };
}

/* الحفظ في الجهاز: اسم الملف لا يتكرر، فالمحفوظ لا يقدم أبدًا */
const cu = k => `/__files/${auth.currentUser.uid}/${k}`;
const keep = async (k, b) => { if (!window.caches) return; const c = await caches.open(BOX); await c.put(cu(k), new Response(b, { headers: { "Content-Type": b.type || "application/octet-stream" } })); };
const mem = new Map();
export async function saved(k) { if (mem.has(k)) return true; try { return !!(await (await caches.open(BOX)).match(cu(k))); } catch (e) { return false; } }
export function fileUrl(k) {
  if (!mem.has(k)) mem.set(k, (async () => {
    let b = null; try { const h = await (await caches.open(BOX)).match(cu(k)); if (h) b = await h.blob(); } catch (e) {}
    if (!b) { const r = await fetch(API + k, { headers: { Authorization: "Bearer " + await tok() } }); if (!r.ok) throw await fail(r); b = await r.blob(); keep(k, b).catch(() => {}); }
    return URL.createObjectURL(b);
  })().catch(e => { mem.delete(k); throw e instanceof TypeError ? new Error("انقطع الاتصال. حاول مرة أخرى.") : e; }));
  return mem.get(k);
}
export async function download(k, name) { const a = document.createElement("a"); a.href = await fileUrl(k); a.download = name || k.split("/").pop(); document.body.append(a); a.click(); a.remove(); }
export async function removeFile(k) { const r = await fetch(API + k, { method: "DELETE", headers: { Authorization: "Bearer " + await tok() } }); if (!r.ok && r.status !== 404) throw await fail(r); mem.delete(k); try { await (await caches.open(BOX)).delete(cu(k)); } catch (e) {} }

/* ===== التسجيل ===== */
let cur = null;
export const canRec = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
// mp4 أولًا لأنه يعمل على كل الأجهزة، ومنها آيفون
export async function record({ max = 300, tick = () => {}, ended = () => {} } = {}) {
  if (!canRec()) throw new Error("هذا المتصفح لا يدعم التسجيل. ارفع ملفًا صوتيًا بدلًا منه."); if (cur) cur.cancel();
  let s; try { s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 } }); }
  catch (e) { throw new Error(e.name === "NotFoundError" ? "لم نجد ميكروفونًا في هذا الجهاز." : "اسمح للموقع باستخدام الميكروفون من إعدادات المتصفح، ثم حاول مرة أخرى."); }
  const mt = ["audio/mp4;codecs=mp4a.40.2", "audio/mp4", "audio/webm;codecs=opus", "audio/webm", "audio/ogg"].find(t => MediaRecorder.isTypeSupported(t)), r = new MediaRecorder(s, { ...(mt ? { mimeType: mt } : {}), audioBitsPerSecond: 48000 });
  const parts = [], t0 = performance.now(), sec = () => (performance.now() - t0) / 1000; let dead = false;
  const iv = setInterval(() => { tick(sec()); if (sec() >= max) me.stop(); }, 250), end = () => { clearInterval(iv); s.getTracks().forEach(t => t.stop()); if (cur === me) cur = null; };
  r.ondataavailable = e => e.data.size && parts.push(e.data);
  const me = { stop() { if (r.state !== "inactive") r.stop(); }, cancel() { dead = true; me.stop(); } }; let dur = 0;
  r.onstop = () => { dur = sec(); end(); if (dead) return ended(null); const ty = (r.mimeType || mt || "audio/webm").split(";")[0], x = /mp4/.test(ty) ? "m4a" : /ogg/.test(ty) ? "ogg" : "weba"; ended(parts.length && dur > .4 ? { file: new File(parts, "تسجيل." + x, { type: ty }), dur: Math.round(dur) || 1 } : null); };
  cur = me; r.start(1000); return me;
}
export const stopRec = () => { if (cur) cur.cancel(); };
