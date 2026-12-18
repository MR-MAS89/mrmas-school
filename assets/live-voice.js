// الصوت المباشر في المسابقة: كل مشارك يتصل بجهاز المعلم فقط (نجمة)، وجهاز المعلم يمزج الأصوات المسموح بها ويرسلها للجميع.
// الإشارات عبر Firestore: live/{code}/rtc/{pid}  (pid = رقم الطالب أو u_<uid> للمشرف)
import { db, doc, setDoc, updateDoc, collection, serverTimestamp, getSite } from "./fb.js";
import { onSnapshot } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const SILENT = "data:audio/wav;base64,UklGRkQDAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YSADAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==";
const STUN = [{ urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] }];
// خادم وسيط (TURN) من Metered يُضبط في لوحة التحكم ← الإعدادات. بدونه قد يفشل الصوت على شبكات الجوال.
let ICE_CACHE = null, ICE_AT = 0;
export async function getIce(force) {
  if (!force && ICE_CACHE && Date.now() - ICE_AT < 10 * 6e4) return ICE_CACHE;
  let list = [...STUN], turn = false;
  try {
    const t = ((await getSite()) || {}).turn || {};
    const app = String(t.app || "").trim().replace(/^https?:\/\//, "").replace(/\.metered\.live.*$/, ""), key = String(t.key || "").trim();
    if (app && key) { const r = await fetch(`https://${app}.metered.live/api/v1/turn/credentials?apiKey=${encodeURIComponent(key)}`); if (r.ok) { const a = await r.json(); if (Array.isArray(a) && a.length) { list = [...a, ...STUN]; turn = true; } } }
  } catch (e) {}
  ICE_CACHE = { iceServers: list, turn }; ICE_AT = Date.now(); return ICE_CACHE;
}
// نوع المسار المستخدم: direct مباشر، relay عبر الخادم الوسيط
async function pathOf(pc) {
  try { const st = await pc.getStats(); let pair = null; st.forEach(r => { if (r.type === "transport" && r.selectedCandidatePairId) pair = st.get(r.selectedCandidatePairId); });
    if (!pair) st.forEach(r => { if (r.type === "candidate-pair" && (r.selected || r.nominated) && r.state === "succeeded") pair = r; });
    const loc = pair && st.get(pair.localCandidateId), rem = pair && st.get(pair.remoteCandidateId);
    if (!loc) return ""; return loc.candidateType === "relay" || (rem && rem.candidateType === "relay") ? "relay" : "direct"; } catch (e) { return ""; }
}
// فحص المايك: يعيد مستوى الصوت 0..1 كل لحظة
export async function micTest(onLevel, ms = 6000) {
  const st = await navigator.mediaDevices.getUserMedia({ audio: true }); let c = null, run = true;
  // المايك يُغلق دائمًا في النهاية، حتى لو حدث خطأ أثناء الفحص
  try {
    c = new (window.AudioContext || window.webkitAudioContext)(); await c.resume();
    const an = c.createAnalyser(); an.fftSize = 512; c.createMediaStreamSource(st).connect(an); const buf = new Uint8Array(an.fftSize); let max = 0;
    // 3 نغمات متكررة لاختبار السماعة
    for (let k = 0; k < 3; k++) { const t = c.currentTime + k * .6, o = c.createOscillator(), g = c.createGain(); o.frequency.value = 660; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.2, t + .05); g.gain.exponentialRampToValueAtTime(.0001, t + .45); o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + .5); }
    const loop = () => { if (!run) return; an.getByteTimeDomainData(buf); let p = 0; for (const v of buf) p = Math.max(p, Math.abs(v - 128) / 128); max = Math.max(max, p); onLevel(Math.min(1, p * 2.2)); requestAnimationFrame(loop); }; loop();
    await new Promise(r => setTimeout(r, ms)); return max;
  } finally { run = false; st.getTracks().forEach(t => t.stop()); if (c) c.close().catch(() => {}); }
}
const MIC = { audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false };
// المايك لا يُفتح إلا أثناء الضغط على «تحدث»، ويُغلق تمامًا بعد ثوانٍ من الإفلات (فلا يبقى «قيد الاستخدام» في النظام)
const MIC_IDLE = 5000;
const MIC_ERR = ["NotAllowedError", "NotFoundError", "NotReadableError", "SecurityError"];
async function micDenied() { try { return (await navigator.permissions.query({ name: "microphone" })).state === "denied"; } catch (e) { return false; } }
const gathered = pc => new Promise(r => { if (pc.iceGatheringState === "complete") return r(); const t = setTimeout(r, 3500); pc.addEventListener("icegatheringstatechange", () => { if (pc.iceGatheringState === "complete") { clearTimeout(t); r(); } }); });
// عنصر صوت يُشغَّل داخل ضغطة الزر قبل أي انتظار، ويُمرَّر إلى joinVoice (للجمهور الذي يدخل كضيف أولًا)
export function primeAudio() { const a = new Audio(SILENT); a.autoplay = true; a.playsInline = true; a.setAttribute("playsinline", ""); a.play().catch(() => {}); return a; }
// العدد الافتراضي لمستمعي الجمهور، ويغيّره منشئ المسابقة حسب العدد المتوقع
export const MAX_LISTENERS = 30;
const keepAlive = s => { const a = new Audio(); a.muted = true; a.srcObject = s; a.play().catch(() => {}); return a; };

/* ---------- جهاز المعلم ---------- */
// الأولوية عند امتلاء الاتصالات: المعلم والمشرفون والمدير (sup) ثم المتسابقون ثم الجمهور (viewer).
// cap(): أقصى عدد للاتصالات كلها؛ عند بلوغه يُفصل أحدث مستمع من الجمهور لإفساح مكان لمن هو أولى.
export async function hostVoice(code, { allowed, onChange, maxListeners, cap }) {
  // يُنشأ مسار الصوت فورًا داخل ضغطة الزر (قبل أي انتظار)، وإلا أوقفه المتصفح وصار كل شيء صامتًا
  const ctx = new (window.AudioContext || window.webkitAudioContext)(); const rs = ctx.resume().catch(() => {});
  // عند التشغيل التلقائي (بلا ضغطة) يبقى المتصفح موقفًا للصوت حتى أول لمسة: لا ننتظره، بل نستأنف عند أول تفاعل
  const wake0 = () => { if (ctx.state !== "running") ctx.resume().catch(() => {}); };
  ["touchend", "click", "keydown", "pointerdown"].forEach(ev => document.addEventListener(ev, wake0, { capture: true, passive: true }));
  const ICE = await getIce(); await Promise.race([rs, new Promise(r => setTimeout(r, 400))]);
  const local = ctx.createGain(); local.connect(ctx.destination);
  // المايك يُفتح عند أول ضغطة «تحدث» فقط؛ وإن رُفض يبقى المعلم مستمعًا ويدير الصوت دون أن يتكلم
  let mic = null, msrc = null, idle = 0, want = false, denied = await micDenied();
  const micGain = ctx.createGain(); micGain.gain.value = 0;
  async function openMic() {
    if (mic) return true; if (denied) return false;
    try { mic = await navigator.mediaDevices.getUserMedia(MIC); msrc = ctx.createMediaStreamSource(mic); msrc.connect(micGain); return true; }
    catch (e) { if (MIC_ERR.includes(e.name)) denied = true; return false; }
  }
  function closeMic() { if (want) return; try { msrc && msrc.disconnect(); } catch (e) {} if (mic) mic.getTracks().forEach(t => t.stop()); mic = null; msrc = null; }
  const peers = {};
  function wire() {
    const ids = Object.keys(peers);
    ids.forEach(id => { try { micGain.disconnect(peers[id].dest); } catch (e) {} micGain.connect(peers[id].dest); });
    ids.forEach(a => { const g = peers[a].gain; if (!g) return; try { g.disconnect(); } catch (e) {} g.connect(local); ids.forEach(b => { if (b !== a) g.connect(peers[b].dest); }); });
  }
  function setGains() { Object.entries(peers).forEach(([id, p]) => { if (p.gain) p.gain.gain.value = allowed(id, p.role) ? 1 : 0; }); }
  async function accept(id, d) {
    if (peers[id]) { try { peers[id].pc.close(); } catch (e) {} delete peers[id]; }
    else if (d.role === "viewer" && Object.values(peers).filter(x => x.role === "viewer").length >= (maxListeners ? maxListeners() : MAX_LISTENERS)) return;
    else if (cap && Object.keys(peers).length >= cap()) {
      if (d.role === "viewer") return;
      const v = Object.entries(peers).filter(([, x]) => x.role === "viewer").sort((a, b) => (b[1].at || 0) - (a[1].at || 0))[0]
        || (d.role === "sup" ? Object.entries(peers).filter(([, x]) => x.role === "student").sort((a, b) => (b[1].at || 0) - (a[1].at || 0))[0] : null);
      if (!v) return; try { v[1].pc.close(); } catch (e) {} delete peers[v[0]];
    }
    const pc = new RTCPeerConnection(ICE), dest = ctx.createMediaStreamDestination(), p = { pc, dest, role: d.role, name: d.name, offer: d.offer, gain: null, at: Date.now() };
    peers[id] = p;
    dest.stream.getTracks().forEach(t => pc.addTrack(t, dest.stream));
    pc.ontrack = e => { const s = e.streams[0] || new MediaStream([e.track]); keepAlive(s); p.src = ctx.createMediaStreamSource(s); p.gain = ctx.createGain(); p.src.connect(p.gain); setGains(); wire(); onChange && onChange(); };
    pc.onconnectionstatechange = async () => { p.state = pc.connectionState; if (p.state === "connected") p.path = await pathOf(pc); onChange && onChange(); };
    await pc.setRemoteDescription({ type: "offer", sdp: d.offer });
    await pc.setLocalDescription(await pc.createAnswer()); await gathered(pc);
    await updateDoc(doc(db, "live", code, "rtc", id), { answer: pc.localDescription.sdp });
    wire(); onChange && onChange();
  }
  const un = onSnapshot(collection(db, "live", code, "rtc"), s => s.forEach(x => { const d = x.data(); if (d.offer && (!peers[x.id] || peers[x.id].offer !== d.offer) && !d.answer) accept(x.id, d).catch(e => console.warn("voice", e)); }));
  const wake = () => { if (ctx.state !== "running") ctx.resume().catch(() => {}); };
  ["touchend", "click", "keydown", "pointerdown"].forEach(ev => document.addEventListener(ev, wake, { capture: true, passive: true }));
  return {
    async talk(on) { wake(); want = !!on; clearTimeout(idle);
      if (on) { const ok = await openMic(); if (ok && want) micGain.gain.setTargetAtTime(1, ctx.currentTime, .02); return ok; }
      micGain.gain.setTargetAtTime(0, ctx.currentTime, .02); idle = setTimeout(closeMic, MIC_IDLE); return true; },
    speaker(on) { wake(); local.gain.value = on ? 1 : 0; },
    level() { return ctx.state; }, _peers: peers,
    refresh() { setGains(); },
    peers: () => Object.entries(peers).map(([id, p]) => ({ id, name: p.name, role: p.role, state: p.state || "connecting", path: p.path || "" })),
    turn: ICE.turn, get noMic() { return denied; },
    close() { un(); Object.values(peers).forEach(p => { try { p.pc.close(); } catch (e) {} }); if (mic) mic.getTracks().forEach(t => t.stop()); ctx.close(); }
  };
}

/* ---------- جهاز المشارك (طالب أو مشرف) ---------- */
// onState(state, info): state = connecting | connected | failed | disconnected ، info.path = direct | relay ، info.turn
// listenOnly: استماع فقط بلا مايك (الجمهور). وإن رُفض المايك لطالب أو مشرف يتحول إلى الاستماع فقط بدل التوقف.
export async function joinVoice(code, { pid, uid, name, role, onState, blocked, listenOnly, out: pre }) {
  // عنصر الصوت يُشغَّل فورًا داخل ضغطة الزر حتى يُسمح له بالتشغيل لاحقًا (آيفون وكروم)
  const out = pre || primeAudio();
  const ICE = await getIce();
  // المايك لا يُفتح عند الاتصال، بل عند الضغط على «تحدث» فقط
  let mic = null, track = null, sender = null, idle = 0, talking = false, denied = listenOnly ? true : await micDenied();
  async function openMic() {
    if (track) return true; if (denied) return false;
    try { mic = await navigator.mediaDevices.getUserMedia(MIC); track = mic.getAudioTracks()[0]; track.enabled = false; if (sender) await sender.replaceTrack(track).catch(() => {}); return true; }
    catch (e) { if (MIC_ERR.includes(e.name)) denied = true; return false; }
  }
  function closeMic() { if (talking) return; if (sender) sender.replaceTrack(null).catch(() => {}); if (mic) mic.getTracks().forEach(t => t.stop()); mic = null; track = null; }
  const ref = doc(db, "live", code, "rtc", pid);
  let pc = null, un = null, tries = 0, closed = false;
  async function connect() {
    if (un) un(); if (pc) try { pc.close(); } catch (e) {}
    pc = new RTCPeerConnection(ICE);
    if (listenOnly) { sender = null; pc.addTransceiver("audio", { direction: "recvonly" }); }
    else { sender = pc.addTransceiver("audio", { direction: "sendrecv" }).sender; if (track) sender.replaceTrack(track).catch(() => {}); }
    const me = pc; let done = false;
    pc.ontrack = e => { out.removeAttribute("src"); out.srcObject = e.streams[0] || new MediaStream([e.track]); out.play().catch(() => { blocked && blocked(); }); };
    pc.onconnectionstatechange = async () => {
      if (me !== pc || closed) return; const st = pc.connectionState;
      onState && onState(st, { path: st === "connected" ? await pathOf(pc) : "", turn: ICE.turn });
      if (st === "connected") tries = 0;
      if ((st === "failed" || st === "disconnected") && tries < 3) { tries++; setTimeout(() => { if (me === pc && !closed && pc.connectionState !== "connected") connect(); }, st === "failed" ? 500 : 4000); }
    };
    onState && onState("connecting", { turn: ICE.turn });
    await pc.setLocalDescription(await pc.createOffer()); await gathered(pc);
    await setDoc(ref, { pid, uid, name, role, offer: pc.localDescription.sdp, answer: null, t: serverTimestamp() });
    un = onSnapshot(ref, s => { const d = s.data(); if (d && d.answer && !done && me === pc) { done = true; pc.setRemoteDescription({ type: "answer", sdp: d.answer }).catch(e => console.warn("voice", e)); } });
    // إن لم يردّ جهاز المعلم خلال 15 ثانية (صفحته مغلقة أو انقطع) تُعاد المحاولة
    setTimeout(() => { if (!done && me === pc && !closed && tries < 5) { tries++; connect(); } }, 15000);
  }
  await connect();
  return { get _pc() { return pc; }, get noMic() { return denied; },
    async talk(on) { talking = !!on; clearTimeout(idle);
      if (on) { const ok = await openMic(); if (track) track.enabled = talking; return ok; }
      if (track) track.enabled = false; idle = setTimeout(closeMic, MIC_IDLE); return true; }, retry() { tries = 0; return connect(); }, unmute() { out.play().catch(() => {}); }, speaker(on) { out.muted = !on; if (on) out.play().catch(() => {}); },
    close() { closed = true; if (un) un(); try { pc.close(); } catch (e) {} if (mic) mic.getTracks().forEach(t => t.stop()); out.srcObject = null; } };
}
