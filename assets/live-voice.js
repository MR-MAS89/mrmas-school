// الصوت المباشر في المسابقة: كل مشارك يتصل بجهاز المعلم فقط (نجمة)، وجهاز المعلم يمزج الأصوات المسموح بها ويرسلها للجميع.
// الإشارات عبر Firestore: live/{code}/rtc/{pid}  (pid = رقم الطالب أو u_<uid> للمشرف)
import { db, doc, setDoc, updateDoc, collection, serverTimestamp } from "./fb.js";
import { onSnapshot } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const ICE = { iceServers: [{ urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] }] };
const MIC = { audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false };
const gathered = pc => new Promise(r => { if (pc.iceGatheringState === "complete") return r(); const t = setTimeout(r, 3500); pc.addEventListener("icegatheringstatechange", () => { if (pc.iceGatheringState === "complete") { clearTimeout(t); r(); } }); });
const keepAlive = s => { const a = new Audio(); a.muted = true; a.srcObject = s; a.play().catch(() => {}); return a; };

/* ---------- جهاز المعلم ---------- */
export async function hostVoice(code, { allowed, onChange }) {
  const ctx = new (window.AudioContext || window.webkitAudioContext)(); await ctx.resume();
  const local = ctx.createGain(); local.connect(ctx.destination);
  const mic = await navigator.mediaDevices.getUserMedia(MIC);
  const micSrc = ctx.createMediaStreamSource(mic), micGain = ctx.createGain(); micGain.gain.value = 0; micSrc.connect(micGain);
  const peers = {};
  function wire() {
    const ids = Object.keys(peers);
    ids.forEach(id => { try { micGain.disconnect(peers[id].dest); } catch (e) {} micGain.connect(peers[id].dest); });
    ids.forEach(a => { const g = peers[a].gain; if (!g) return; try { g.disconnect(); } catch (e) {} g.connect(local); ids.forEach(b => { if (b !== a) g.connect(peers[b].dest); }); });
  }
  function setGains() { Object.entries(peers).forEach(([id, p]) => { if (p.gain) p.gain.gain.value = allowed(id, p.role) ? 1 : 0; }); }
  async function accept(id, d) {
    if (peers[id]) { try { peers[id].pc.close(); } catch (e) {} delete peers[id]; }
    const pc = new RTCPeerConnection(ICE), dest = ctx.createMediaStreamDestination(), p = { pc, dest, role: d.role, name: d.name, offer: d.offer, gain: null };
    peers[id] = p;
    dest.stream.getTracks().forEach(t => pc.addTrack(t, dest.stream));
    pc.ontrack = e => { const s = e.streams[0] || new MediaStream([e.track]); keepAlive(s); p.src = ctx.createMediaStreamSource(s); p.gain = ctx.createGain(); p.src.connect(p.gain); setGains(); wire(); onChange && onChange(); };
    pc.onconnectionstatechange = () => { p.state = pc.connectionState; onChange && onChange(); };
    await pc.setRemoteDescription({ type: "offer", sdp: d.offer });
    await pc.setLocalDescription(await pc.createAnswer()); await gathered(pc);
    await updateDoc(doc(db, "live", code, "rtc", id), { answer: pc.localDescription.sdp });
    wire(); onChange && onChange();
  }
  const un = onSnapshot(collection(db, "live", code, "rtc"), s => s.forEach(x => { const d = x.data(); if (d.offer && (!peers[x.id] || peers[x.id].offer !== d.offer) && !d.answer) accept(x.id, d).catch(e => console.warn("voice", e)); }));
  return {
    talk(on) { micGain.gain.value = on ? 1 : 0; },
    refresh() { setGains(); },
    peers: () => Object.entries(peers).map(([id, p]) => ({ id, name: p.name, role: p.role, state: p.state || "connecting" })),
    close() { un(); Object.values(peers).forEach(p => { try { p.pc.close(); } catch (e) {} }); mic.getTracks().forEach(t => t.stop()); ctx.close(); }
  };
}

/* ---------- جهاز المشارك (طالب أو مشرف) ---------- */
export async function joinVoice(code, { pid, uid, name, role, onState }) {
  const mic = await navigator.mediaDevices.getUserMedia(MIC); const track = mic.getAudioTracks()[0]; track.enabled = false;
  const pc = new RTCPeerConnection(ICE); pc.addTrack(track, mic);
  const out = new Audio(); out.autoplay = true; out.playsInline = true;
  pc.ontrack = e => { out.srcObject = e.streams[0] || new MediaStream([e.track]); out.play().catch(() => {}); };
  pc.onconnectionstatechange = () => onState && onState(pc.connectionState);
  await pc.setLocalDescription(await pc.createOffer()); await gathered(pc);
  const ref = doc(db, "live", code, "rtc", pid); let done = false;
  await setDoc(ref, { pid, uid, name, role, offer: pc.localDescription.sdp, answer: null, t: serverTimestamp() });
  const un = onSnapshot(ref, s => { const d = s.data(); if (d && d.answer && !done) { done = true; pc.setRemoteDescription({ type: "answer", sdp: d.answer }).catch(e => console.warn("voice", e)); } });
  return { talk(on) { track.enabled = !!on; }, close() { un(); try { pc.close(); } catch (e) {} mic.getTracks().forEach(t => t.stop()); out.srcObject = null; } };
}
