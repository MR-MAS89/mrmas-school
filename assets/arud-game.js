// أدوات مشتركة للمسابقة المباشرة (المعلم والطالب): الأصوات، القصاصات، العجلة، عرض السؤال
export const LV = ["سهل", "متوسط", "متقدم"], PTS = [1, 2, 3], COL = ["#2e8b57", "#c98a12", "#c0392b"];
export const $ = s => document.querySelector(s);
export const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const sy = s => esc(s).replace(/_/g, '<span class="u">_</span>');
export const shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const fmt = n => String(Math.round(n * 100) / 100);
export const ptsAr = n => n === 1 ? "نقطة" : n === 2 ? "نقطتان" : n + " نقاط";

export const CSS = `
:root{--bg:#f6f8fc;--card:#fff;--tx:#0b2a5b;--mu:#51607d;--pr:#0b2a5b;--prx:#fff;--pr2:#e9eef8;--ac:#8a6400;--acx:#fff;--bd:#d6dcea;--cy:#2ee6ff;--mg:#ff3fd8;
--e:#1d7a43;--eb:#e2f4e8;--m:#8a6400;--mb:#fff3cf;--h:#b3261e;--hb:#fbe7e5;--ok:#1d7a43;--no:#b3261e;
--sh:0 1px 0 rgba(11,42,91,.04),0 12px 28px -16px rgba(11,42,91,.3);--hf:'El Messiri','Cairo',Tahoma,sans-serif;
padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}
:root[data-theme=dark]{--bg:#0b1428;--card:#13203d;--tx:#eef2fb;--mu:#a9b6d3;--pr:#f0b92e;--prx:#07091a;--pr2:#1a2b52;--ac:#2ee6ff;--acx:#07091a;--bd:#2b3b60;--eb:#12341f;--mb:#3a2c11;--hb:#3a1715;--e:#7fd69c;--m:#f0b92e;--h:#ff9b93;--ok:#7fd69c;--no:#ff9b93;--sh:0 1px 0 rgba(255,255,255,.03),0 12px 28px -14px rgba(0,0,0,.6)}
@media (prefers-color-scheme:dark){:root:not([data-theme=light]){--bg:#0b1428;--card:#13203d;--tx:#eef2fb;--mu:#a9b6d3;--pr:#f0b92e;--prx:#07091a;--pr2:#1a2b52;--ac:#2ee6ff;--acx:#07091a;--bd:#2b3b60;--eb:#12341f;--mb:#3a2c11;--hb:#3a1715;--e:#7fd69c;--m:#f0b92e;--h:#ff9b93;--ok:#7fd69c;--no:#ff9b93;--sh:0 1px 0 rgba(255,255,255,.03),0 12px 28px -14px rgba(0,0,0,.6)}}
*{box-sizing:border-box;min-width:0}
html,body{margin:0;background:var(--bg);color:var(--tx);font-family:'Cairo',Tahoma,sans-serif;line-height:1.7}
main{max-width:1150px;margin:0 auto;padding:12px 14px 40px}
.card{background:var(--card);border:1px solid var(--bd);border-radius:22px;padding:18px;margin-bottom:12px;box-shadow:var(--sh)}
.hide{display:none!important}
.btn{font:inherit;font-weight:700;border:0;border-radius:14px;transition:transform .12s,filter .15s;padding:10px 22px;background:var(--pr);color:var(--prx);cursor:pointer;font-size:1.05rem;touch-action:manipulation;min-height:44px}
.btn.sec{background:var(--pr2);color:var(--pr)}.btn.ac{background:var(--ac)}.btn.no{background:var(--no)}
.btn:not(:disabled):active{transform:scale(.97)}.btn:not(:disabled):hover{filter:brightness(1.06)}
.btn:disabled{opacity:.45;cursor:not-allowed}
.logo{width:clamp(100px,20vw,160px);height:auto;display:block}
:root[data-theme=dark] img.logo{filter:drop-shadow(0 0 2px rgba(255,255,255,.85)) drop-shadow(0 0 14px rgba(255,255,255,.45))}
@media (prefers-color-scheme:dark){:root:not([data-theme=light]) img.logo{filter:drop-shadow(0 0 2px rgba(255,255,255,.85)) drop-shadow(0 0 14px rgba(255,255,255,.45))}}
h1{margin:0;font-family:var(--hf);font-weight:700;font-size:clamp(1.5rem,4vw,2.3rem);color:var(--pr);line-height:1.35}
h2{margin:0 0 8px;font-family:var(--hf);font-weight:700;font-size:1.3rem;color:var(--pr)}
.mu{color:var(--mu)}.err{color:var(--no);font-weight:700;min-height:1.4em}
.center{text-align:center}.row{display:flex;gap:10px;flex-wrap:wrap;align-items:center}.row.c{justify-content:center}
input,select{font:inherit;font-size:16px;padding:8px 12px;border-radius:10px;border:2px solid var(--bd);background:var(--card);color:var(--tx);min-height:44px}
.tag{font-size:.95rem;font-weight:700;padding:2px 14px;border-radius:99px;display:inline-block}
.l0{background:var(--eb);color:var(--e)}.l1{background:var(--mb);color:var(--m)}.l2{background:var(--hb);color:var(--h)}
.wheel{position:relative;width:min(88vw,500px);aspect-ratio:1;margin:0 auto}
.wheel canvas{width:100%;height:100%;display:block}
.pin{position:absolute;top:-6px;left:50%;transform:translateX(-50%);border-left:18px solid transparent;border-right:18px solid transparent;border-top:34px solid var(--ac);z-index:2}
.hub{position:absolute;inset:0;margin:auto;width:25%;height:25%;border-radius:50%;background:var(--ac);border:6px solid #fff;box-shadow:0 0 0 4px var(--ac),0 6px 18px rgba(0,0,0,.35);display:flex;flex-direction:column;align-items:center;justify-content:center;font:inherit;font-weight:800;color:var(--acx);font-size:clamp(.9rem,2.8vw,1.3rem);cursor:pointer;padding:0;animation:pulse 1.6s ease-in-out infinite}
.hub svg{width:34%;height:auto}.hub.busy,.hub[disabled]{animation:none;opacity:.85;cursor:default}
@keyframes pulse{0%,100%{box-shadow:0 0 0 4px var(--ac),0 0 0 4px rgba(180,96,26,.5),0 6px 18px rgba(0,0,0,.35)}50%{box-shadow:0 0 0 4px var(--ac),0 0 0 18px rgba(180,96,26,0),0 6px 18px rgba(0,0,0,.35)}}
.qt{font-size:clamp(1.2rem,3.4vw,1.8rem);font-weight:700;margin:8px 0 12px}
.wd{font-size:clamp(1.8rem,6vw,3rem);font-weight:800;text-align:center;color:var(--pr);margin:4px 0 12px}
.opts{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px}
.opt{font:inherit;font-size:1.15rem;font-weight:600;text-align:center;background:var(--card);color:var(--tx);border:3px solid var(--bd);border-radius:14px;padding:12px;cursor:pointer;min-height:56px}
.opt.sel{border-color:var(--pr);background:var(--pr2)}.opt.right{border-color:var(--ok);background:var(--eb)}.opt.wrong{border-color:var(--no);background:var(--hb)}
.seq{min-height:70px;display:flex;gap:8px;flex-wrap:wrap;justify-content:center;align-items:center;border:3px dashed var(--bd);border-radius:14px;padding:8px;margin-bottom:10px}
.bx{min-width:50px;height:50px;border-radius:12px;background:var(--pr2);color:var(--pr);font-weight:800;font-size:1.6rem;display:inline-flex;align-items:center;justify-content:center;padding:0 8px}
.u{display:inline-block;transform:translateY(-.25em)}
.kb{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}.kb .btn{font-size:1.25rem;min-width:100px}
.chips{min-height:76px;display:flex;gap:10px;flex-wrap:wrap;justify-content:center;align-items:center;border:3px dashed var(--bd);border-radius:14px;padding:10px}
.chip{font-size:1.7rem;font-weight:800;background:var(--mb);color:var(--tx);border:3px solid var(--m);border-radius:14px;padding:4px 16px;cursor:grab;user-select:none;touch-action:none}
.chip.ghost{opacity:.35}
.tm{position:relative;width:64px;height:64px;flex:none}.tm svg{width:100%;height:100%;transform:rotate(-90deg)}
.tm circle{fill:none;stroke-width:7}.tm .bg{stroke:var(--bd)}.tm .fg{stroke:var(--pr);stroke-linecap:round;transition:stroke-dashoffset 1s linear,stroke .3s}
.tm span{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:1.4rem}
.tm.mid .fg{stroke:var(--m)}.tm.mid span{color:var(--m)}.tm.low .fg{stroke:var(--no)}.tm.low span{color:var(--no)}
.msg{border-radius:14px;padding:12px 16px;margin-top:12px;font-size:1.1rem}
.msg.ok{background:var(--eb);border:2px solid var(--ok)}.msg.no{background:var(--hb);border:2px solid var(--no)}.msg.st{background:var(--mb);border:2px solid var(--m)}
.big{font-size:clamp(2.4rem,9vw,4.5rem);font-weight:800;color:var(--pr);line-height:1.1}
.shake{animation:shake .5s}@keyframes shake{0%,100%{transform:translateX(0)}20%,60%{transform:translateX(-12px)}40%,80%{transform:translateX(12px)}}
.pop{animation:pop .9s ease}@keyframes pop{0%{transform:scale(1)}35%{transform:scale(1.6)}100%{transform:scale(1)}}
#fx{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:50}
.cup{width:clamp(70px,14vw,110px);animation:cup 1.2s cubic-bezier(.2,1.6,.4,1) .6s both}
@keyframes cup{from{transform:scale(0) rotate(-30deg);opacity:0}to{transform:scale(1) rotate(0);opacity:1}}
.pod{display:flex;justify-content:center;align-items:flex-end;gap:10px;margin:16px 0 6px}
.pl{flex:1 1 0;max-width:200px;display:flex;flex-direction:column;align-items:center;gap:6px}
.pl .nm{font-weight:800;font-size:1.1rem;text-align:center;line-height:1.3}.pl .sc{font-weight:700;color:var(--mu)}
.pl .st{width:100%;border-radius:12px 12px 0 0;display:flex;justify-content:center;padding-top:8px;font-size:2rem;font-weight:800;color:#fff;animation:rise .9s ease both;transform-origin:bottom}
.p1 .st{background:#d4a017;height:150px}.p2 .st{background:#8a96a0;height:105px;animation-delay:.3s}.p3 .st{background:#b06b2e;height:75px;animation-delay:.5s}
@keyframes rise{from{transform:scaleY(0)}to{transform:scaleY(1)}}
.lb{display:flex;flex-direction:column;gap:6px}.lb>div{display:flex;align-items:center;gap:10px;border:2px solid var(--bd);border-radius:14px;padding:6px 12px;font-weight:700;background:var(--card)}
.lb>div:first-child{border-color:var(--ac);background:var(--mb)}.lb .rk{min-width:1.6em;text-align:center;color:var(--mu);font-weight:800}.lb .nm{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.lb .sc{font-variant-numeric:tabular-nums}
.lb>div:nth-child(1) .rk{color:#c99a06}.lb>div:nth-child(2) .rk{color:#8a96a0}.lb>div:nth-child(3) .rk{color:#b06b2e}
.av{--s:34px;width:var(--s);height:var(--s);flex:none;border-radius:50%;display:inline-grid;place-items:center;font-size:calc(var(--s)*.58);line-height:1;background:var(--avb,var(--pr2));box-shadow:inset 0 0 0 2px var(--avc,transparent)}
.av.l{--s:52px}.av.xl{--s:72px}
.tm-t{font-weight:800}.tc0{--tc:#2563a8;--tcb:#e3eefb}.tc1{--tc:#c2417a;--tcb:#fbe6ef}.tc2{--tc:#0f8a6c;--tcb:#ddf4ec}.tc3{--tc:#b4601a;--tcb:#fbeedd}
:root[data-theme=dark] .tc0,:root[data-theme=dark] .tc1,:root[data-theme=dark] .tc2,:root[data-theme=dark] .tc3{--tcb:color-mix(in srgb,var(--tc) 22%,#182124)}
@media (prefers-color-scheme:dark){:root:not([data-theme=light]) :is(.tc0,.tc1,.tc2,.tc3){--tcb:color-mix(in srgb,var(--tc) 22%,#182124)}}
.tpill{display:inline-block;padding:1px 12px;border-radius:99px;background:var(--tcb);color:var(--tc);font-weight:800}
.lb>div.tc0,.lb>div.tc1,.lb>div.tc2,.lb>div.tc3{border-color:var(--tc);background:var(--tcb)}
.cdn{display:inline-block;font-family:var(--hf);font-size:clamp(5rem,22vw,10rem);font-weight:700;line-height:1.1;color:var(--ac);animation:cdP .9s ease-out}.cdn.go{color:var(--ok);font-size:clamp(3rem,13vw,6rem)}
@keyframes cdP{0%{transform:scale(1.8);opacity:0}25%{transform:scale(1);opacity:1}100%{transform:scale(.92);opacity:.85}}
.cg{margin:16px auto 4px;max-width:620px;text-align:center;padding:16px 14px;border-radius:20px;border:2px dashed var(--ac);background:var(--mb)}
.cg-t{font-family:var(--hf);font-weight:700;font-size:clamp(1.25rem,3.6vw,1.7rem);color:var(--pr);line-height:1.4}.cg-d{color:var(--mu);font-size:.92rem;margin-top:2px}
.cg-msg{font-size:1.2rem;font-weight:800;color:var(--ac);margin:12px 0 8px}.cg-msg b{color:var(--tx)}
.cg-l{display:flex;flex-direction:column;gap:8px;text-align:right}.cg-r{display:flex;align-items:center;gap:10px;flex-wrap:wrap;background:var(--card);border:1px solid var(--bd);border-radius:14px;padding:8px 12px}
.cg-m{font-size:1.7rem;line-height:1}.cg-n{display:flex;align-items:center;gap:6px;flex-wrap:wrap;flex:1;font-size:1.08rem}.cg-and{color:var(--mu);margin:0 2px}.cg-p{display:inline-flex;align-items:center;gap:6px;white-space:nowrap}.cg-k{color:var(--mu);font-weight:700;font-size:.9rem}
.cg-n{min-width:0}.cg-n b{overflow-wrap:anywhere}
@media (max-width:600px){.cg-r{display:grid;grid-template-columns:auto minmax(0,1fr);column-gap:10px;row-gap:3px;align-items:center}.cg-m{grid-row:1 / span 2}.cg-n{grid-column:2}.cg-k{grid-column:2;font-size:.85rem}.cg-p{white-space:normal}
body.proj .cg-n{font-size:1.15rem}body.proj .cg-t{font-size:1.4rem}body.proj .cg-msg{font-size:1.2rem}}
.cg-b{margin:12px 0 0;font-weight:700;color:var(--pr);line-height:1.7}
@media (min-width:601px){body.proj .cg{max-width:900px}body.proj .cg-t{font-size:2.2rem}body.proj .cg-msg{font-size:1.7rem}body.proj .cg-n{font-size:1.5rem}}
@keyframes popIn{0%{transform:scale(.4);opacity:0}70%{transform:scale(1.08)}100%{transform:scale(1);opacity:1}}.pop-in{animation:popIn .45s cubic-bezier(.2,1.4,.4,1)}
.sndb{width:44px;height:44px;min-height:0;padding:0;border:0;border-radius:50%;display:inline-grid;place-items:center;background:var(--pr2);color:var(--pr);cursor:pointer;flex:none;transition:background .2s,color .2s,transform .12s}.sndb:active{transform:scale(.92)}.sndb:focus-visible{outline:3px solid var(--ac);outline-offset:2px}.sndb svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;overflow:visible}.sndb .w,.sndb .x{transition:opacity .2s}.sndb .x{opacity:0}.sndb.off{background:var(--hb);color:var(--no)}.sndb.off .w{opacity:0}.sndb.off .x{opacity:1}.sndb:not(.off) .w2{animation:sndW 1.8s ease-in-out infinite}@keyframes sndW{0%,100%{opacity:1}50%{opacity:.25}}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}
`;
// صورة الطالب الرمزية: الرمز الذي اختاره في حسابه، أو أيقونة طالب/طالبة
const AVB = ["#e3eefb", "#fbe6ef", "#ddf4ec", "#fbeedd", "#ece8fb", "#fdf3d6"];
export function AV(p, cls = "") {
  p = p || {}; const k = [...String(p.n || p.name || "")].reduce((a, c) => a + c.charCodeAt(0), 0) % AVB.length;
  const ic = p.a || p.av || (p.f || p.gender === "f" ? "👩‍🎓" : "🧑‍🎓");
  return `<span class="av ${cls}" style="--avb:${AVB[k]}" aria-hidden="true">${esc(ic)}</span>`;
}
// صف في لوحة الترتيب
export const lbRow = (p, i, team) => `<div class="${team != null ? "tc" + team : ""}"><span class="rk">${i + 1}</span>${team != null ? "" : AV(p)}<span class="nm">${esc(p.n)}</span><span class="sc">${fmt(p.s)}</span></div>`;
export const teamRows = (L, ts) => [...ts].sort((a, b) => b.s - a.s).map((t, i) => lbRow(t, i, Math.max(0, (L.teams || []).indexOf(t.n))));
export const vib = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };
// زر الصوت: أيقونة مكبّر صوت تتحول إلى صامت
export const SND_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.8 9.3h3.3l4.6-3.9a.6.6 0 0 1 1 .5v12.2a.6.6 0 0 1-1 .5l-4.6-3.9H3.8a.8.8 0 0 1-.8-.8V10.1a.8.8 0 0 1 .8-.8z" fill="currentColor" fill-opacity=".16"/><path class="w" d="M16 9.3a3.8 3.8 0 0 1 0 5.4"/><path class="w w2" d="M18.6 6.8a7.4 7.4 0 0 1 0 10.4"/><path class="x" d="M16.3 9.6l4.8 4.8M21.1 9.6l-4.8 4.8"/></svg>';
export function sndBtn(b, get, set, what) {
  const T = what ? [`${what} يعمل – اضغط للإيقاف`, `${what} متوقف – اضغط للتشغيل`, `إيقاف ${what}`, `تشغيل ${what}`] : ["المؤثرات الصوتية تعمل – اضغط للإيقاف", "المؤثرات الصوتية متوقفة – اضغط للتشغيل", "إيقاف المؤثرات الصوتية", "تشغيل المؤثرات الصوتية"];
  const draw = () => { const on = get(); b.classList.toggle("off", !on); b.setAttribute("aria-pressed", String(on)); b.setAttribute("aria-label", on ? T[0] : T[1]); b.title = on ? T[2] : T[3]; };
  b.className = "sndb"; b.innerHTML = SND_SVG; b.onclick = () => { set(!get()); draw(); }; draw();
}
export function addCss() { const s = document.createElement("style"); s.textContent = CSS; document.head.appendChild(s); }

/* ---------- الأصوات ---------- */
let AC = null, OUT = null, SIL = null, NEED = false;
export const snd = { on: true };
// ملف صوت صامت قصير: تشغيله بلمسة يجعل آيفون يُخرج الأصوات حتى مع زر «الصامت»
const SILENT = "data:audio/wav;base64,UklGRkQDAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YSADAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==";
function ac() {
  if (!AC) { AC = new (window.AudioContext || window.webkitAudioContext)(); const c = AC.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 4; OUT = AC.createGain(); OUT.connect(c); c.connect(AC.destination);
    AC.onstatechange = () => { if (AC.state === "running") hideNeed(); }; }
  if (AC.state !== "running") { AC.resume().catch(() => {}); if (snd.on) showNeed(); }
  return AC;
}
// يُستدعى مع كل لمسة/ضغطة: يعيد تشغيل الصوت إن أوقفه المتصفح (قفل الشاشة، تبديل التطبيق، سياسة التشغيل التلقائي)
export function unlockAudio() {
  try {
    try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) {}
    if (!SIL) { SIL = new Audio(SILENT); SIL.loop = true; SIL.setAttribute("playsinline", ""); }
    SIL.play().catch(() => {});
    ac(); if (AC.state !== "running") AC.resume().then(hideNeed).catch(() => {});
    // نغمة صامتة تفتح مسار الصوت فعليًا على بعض الأجهزة
    const o = AC.createOscillator(), g = AC.createGain(); g.gain.value = 0.0001; o.connect(g); g.connect(AC.destination); o.start(); o.stop(AC.currentTime + .03);
  } catch (e) {}
}
["touchend", "click", "keydown"].forEach(ev => document.addEventListener(ev, () => { if (!AC || AC.state !== "running" || (SIL && SIL.paused)) unlockAudio(); }, { capture: true, passive: true }));
document.addEventListener("visibilitychange", () => { if (!document.hidden && AC && AC.state !== "running") { AC.resume().catch(() => {}); if (snd.on) showNeed(); } });
function showNeed() {
  if (NEED || !document.body) return; NEED = true;
  setTimeout(() => { if (!AC || AC.state === "running" || document.getElementById("sndNeed")) return;
    const b = document.createElement("button"); b.id = "sndNeed"; b.type = "button"; b.textContent = "🔇 الأصوات متوقفة – اضغط هنا لتفعيلها";
    b.setAttribute("style", "position:fixed;top:calc(12px + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);z-index:9998;font:700 15px Cairo,Tahoma,sans-serif;padding:10px 18px;border:0;border-radius:99px;background:#b4601a;color:#fff;box-shadow:0 8px 22px rgba(0,0,0,.25);cursor:pointer");
    b.onclick = () => { unlockAudio(); setTimeout(() => { if (AC && AC.state === "running") { hideNeed(); tone(880, .2, "triangle", .25); } }, 120); };
    document.body.appendChild(b); }, 400);
}
function hideNeed() { NEED = false; const b = document.getElementById("sndNeed"); if (b) b.remove(); }
export function tone(f, d, ty, v, f2) {
  if (!snd.on) return;
  try { ac(); const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime; o.type = ty || "sine"; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v || .15, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g); g.connect(OUT); o.start(t); o.stop(t + d + .02); } catch (e) {}
}
const kick = v => tone(160, .22, "sine", v || .8, 42);
const wood = (f, v) => { tone(f, .07, "triangle", v || .45); tone(f * 2.6, .04, "sine", (v || .45) * .35); };
function noise(d, v) { if (!snd.on) return; try { ac(); const n = Math.floor(AC.sampleRate * d), b = AC.createBuffer(1, n, AC.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / n); const s = AC.createBufferSource(), h = AC.createBiquadFilter(), g = AC.createGain(); h.type = "highpass"; h.frequency.value = 1800; g.gain.value = v || .25; s.buffer = b; s.connect(h); h.connect(g); g.connect(OUT); s.start(); } catch (e) {} }
const seq = (n, gap, ty, v) => n.forEach((f, i) => setTimeout(() => tone(f[0], f[1], ty, v), i * gap));
export const good = () => seq([[523, .14], [659, .14], [784, .14], [1047, .4]], 110, "triangle", .2);
export const bad = () => seq([[392, .3], [370, .3], [349, .3], [294, .7]], 280, "sawtooth", .07);
export const fanfare = () => { seq([[523, .18], [523, .18], [523, .18], [659, .5], [587, .18], [659, .18], [784, .9]], 170, "triangle", .2); setTimeout(() => seq([[262, 1.2], [330, 1.2], [392, 1.4]], 0, "sine", .08), 1050); };
// تصفيق جمهور وصفير احتفال (مولَّد بالكامل بلا ملفات صوت)
export function applause(dur = 4.5, vol = .55) {
  if (!snd.on) return; try {
    ac(); const t0 = AC.currentTime + .05, sr = AC.sampleRate, n = Math.floor(sr * .06), buf = AC.createBuffer(1, n, sr), x = buf.getChannelData(0);
    for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 4);
    const bus = AC.createGain(); bus.gain.setValueAtTime(.0001, t0); bus.gain.exponentialRampToValueAtTime(vol, t0 + .7); bus.gain.setValueAtTime(vol, t0 + dur - 1.6); bus.gain.exponentialRampToValueAtTime(.0001, t0 + dur); bus.connect(OUT);
    const N = Math.floor(dur * 40);
    for (let k = 0; k < N; k++) {
      const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = buf; s.playbackRate.value = .7 + Math.random() * .8;
      f.type = "bandpass"; f.frequency.value = 800 + Math.random() * 2000; f.Q.value = .7 + Math.random(); g.gain.value = .35 + Math.random() * .65;
      s.connect(f); f.connect(g);
      if (AC.createStereoPanner) { const p = AC.createStereoPanner(); p.pan.value = Math.random() * 1.6 - .8; g.connect(p); p.connect(bus); } else g.connect(bus);
      s.start(t0 + Math.random() * (dur - .3));
    }
    [0.5, 1.4, 2.3].forEach(d => { if (Math.random() < .85) { const o = AC.createOscillator(), g = AC.createGain(), t = t0 + d + Math.random() * .4; o.type = "sine";
      o.frequency.setValueAtTime(1500, t); o.frequency.exponentialRampToValueAtTime(2600, t + .18); o.frequency.exponentialRampToValueAtTime(2200, t + .45);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.07, t + .05); g.gain.exponentialRampToValueAtTime(.0001, t + .5); o.connect(g); g.connect(OUT); o.start(t); o.stop(t + .55); } });
  } catch (e) {}
}
// إعلان النتيجة: لحن الفوز + تصفيق
export const celebrate = (big = true) => { if (big) fanfare(); setTimeout(() => applause(big ? 5 : 3.5, big ? .55 : .4), big ? 250 : 0); };
export const ding = () => tone(880, .25, "triangle", .25);
export const tick = () => tone(900, .04, "square", .04);
const RISE = [392, 440, 494, 523, 587, 659, 698, 784, 880, 988];
// صوت العداد حسب الثواني المتبقية من المدة الكلية (المراحل الثلاث بالثلث الأخير)
export function tickSnd(tl, total, alive) {
  const a = Math.round(total * 2 / 3), b = Math.round(total / 3);
  if (tl > a) wood(tl % 2 ? 1050 : 780, .5);
  else if (tl > b) { kick(.85); setTimeout(() => { if (alive()) kick(.6); }, 170); wood(tl % 2 ? 1050 : 780, .3); }
  else if (tl > 0) {
    const k = Math.max(0, Math.min(9, Math.round((b - tl) / Math.max(1, b) * 9))); kick(.9); noise(.08, .22);
    setTimeout(() => { if (alive()) { kick(.7); noise(.06, .18); } }, 500);
    tone(RISE[k], .35, "triangle", .32); tone(RISE[k] * 1.5, .35, "triangle", .12);
    if (tl <= 3) setTimeout(() => { if (alive()) tone(RISE[k] * 2, .25, "triangle", .2); }, 250);
  }
}

/* ---------- القصاصات ---------- */
let fx, fc, parts = [], fxOn = false;
export function confetti(x, y, n, spread) {
  if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (!fx) { fx = document.createElement("canvas"); fx.id = "fx"; document.body.appendChild(fx); fc = fx.getContext("2d"); }
  const C = ["#0b2a5b", "#c8940f", "#2ee6ff", "#ff3fd8", "#f0b92e", "#3a7bd5", "#1d7a43"];
  for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (Math.random() - .5) * (spread || 2.4), v = 8 + Math.random() * 10; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: Math.random() * 6.28, vr: (Math.random() - .5) * .3, w: 7 + Math.random() * 7, h: 4 + Math.random() * 6, c: C[i % C.length], life: 150 + Math.random() * 60 }); }
  if (!fxOn) { fxOn = true; requestAnimationFrame(step); }
}
function step() {
  fx.width = innerWidth; fx.height = innerHeight; fc.clearRect(0, 0, fx.width, fx.height);
  parts = parts.filter(p => p.life > 0 && p.y < fx.height + 40);
  parts.forEach(p => { p.vy += .28; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.life--; fc.save(); fc.translate(p.x, p.y); fc.rotate(p.r); fc.fillStyle = p.c; fc.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); fc.restore(); });
  if (parts.length) requestAnimationFrame(step); else { fxOn = false; fc.clearRect(0, 0, fx.width, fx.height); }
}
export const party = () => { confetti(innerWidth / 2, innerHeight * .35, 110, 3); confetti(innerWidth * .12, innerHeight, 60, 1.1); confetti(innerWidth * .88, innerHeight, 60, 1.1); };
export const CUP = '<svg class="cup" viewBox="0 0 64 64" aria-label="كأس الفوز"><path d="M18 8h28v14a14 14 0 0 1-28 0z" fill="#f2c230" stroke="#a8780a" stroke-width="2"/><path d="M18 12H9a8 8 0 0 0 9 12M46 12h9a8 8 0 0 1-9 12" fill="none" stroke="#a8780a" stroke-width="3"/><rect x="29" y="35" width="6" height="10" fill="#d4a017"/><rect x="20" y="45" width="24" height="5" rx="2" fill="#a8780a"/><rect x="16" y="50" width="32" height="7" rx="2" fill="#7a5506"/><path d="M27 15l2.2 4.4 4.8.7-3.5 3.4.8 4.8-4.3-2.3-4.3 2.3.8-4.8-3.5-3.4 4.8-.7z" fill="#fff6c9"/></svg>';
export const HUB = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 1 0 9 9" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><path d="M21 4v5h-5" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M10 8.5v7l5.5-3.5z" fill="#fff"/></svg>';

/* ---------- العجلة ---------- */
// items: [{n:رقم, l:مستوى}]
export function wheel(cv) {
  const cx = cv.getContext("2d"); let rot = 0, items = [];
  function draw() {
    const W = cv.width, R = W / 2 - 14, n = items.length; cx.clearRect(0, 0, W, W); cx.save(); cx.translate(W / 2, W / 2);
    cx.beginPath(); cx.arc(0, 0, R + 10, 0, Math.PI * 2); cx.fillStyle = "#b4601a"; cx.fill();
    if (n) { const seg = Math.PI * 2 / n;
      items.forEach((it, i) => { const a0 = rot + i * seg - Math.PI / 2; cx.beginPath(); cx.moveTo(0, 0); cx.arc(0, 0, R, a0, a0 + seg); cx.closePath(); cx.fillStyle = COL[it.l]; cx.globalAlpha = i % 2 ? .86 : 1; cx.fill(); cx.globalAlpha = 1; cx.strokeStyle = "#fff"; cx.lineWidth = 4; cx.stroke();
        const md = a0 + seg / 2; cx.textAlign = "center"; cx.textBaseline = "middle"; cx.fillStyle = "#fff"; cx.font = "800 " + Math.min(78, Math.max(46, 560 / n)) + "px Cairo, Tahoma, sans-serif"; cx.fillText(String(it.n), Math.cos(md) * R * .74, Math.sin(md) * R * .74); }); }
    cx.restore();
  }
  let busy = false, drag = null;
  const W = {
    set(list) { items = list; draw(); }, draw,
    get busy() { return busy; },
    // opt: { dir: 1 مع عقارب الساعة | -1 عكسها, turns: عدد اللفات }
    spin(k, dur, done, opt) {
      opt = opt || {}; const dir = opt.dir > 0 ? 1 : -1, turns = opt.turns || 5;
      const n = items.length, seg = Math.PI * 2 / n, T = Math.PI * 2, target = -(k * seg + seg / 2) + (opt.jit != null ? opt.jit : (Math.random() - .5)) * seg * .5;
      const start = rot, d = dir < 0 ? ((start - target) % T + T) % T : ((target - start) % T + T) % T, end = start + dir * (d + turns * T), t0 = performance.now(); let last = -1;
      busy = true; drag = null;
      const f = t => { const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 4); rot = start + (end - start) * e; draw();
        const s = Math.floor(((-rot % T) + T) % T / seg); if (s !== last) { last = s; tick(); }
        if (p < 1) requestAnimationFrame(f); else { rot = end; busy = false; done && done(); } };
      requestAnimationFrame(f);
    },
    // تدوير العجلة بالسحب: تتبع الإصبع، وعند الإفلات بقوة كافية تُستدعى onFlick({ dir, power })
    draggable(onFlick, canStart) {
      cv.style.touchAction = "none"; cv.style.cursor = "grab";
      const ang = e => { const r = cv.getBoundingClientRect(); return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)); };
      cv.addEventListener("pointerdown", e => {
        if (busy || !items.length || (canStart && !canStart())) return;
        cv.setPointerCapture(e.pointerId); cv.style.cursor = "grabbing"; unlockAudio();
        drag = { a: ang(e), hist: [{ t: performance.now(), r: rot }], last: -1 };
      });
      cv.addEventListener("pointermove", e => {
        if (!drag || busy) return; const a = ang(e); let da = a - drag.a; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI;
        drag.a = a; rot += da; draw(); const now = performance.now(); drag.hist.push({ t: now, r: rot }); if (drag.hist.length > 8) drag.hist.shift();
        const n = items.length, seg = Math.PI * 2 / n, sg = Math.floor(((-rot % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) / seg); if (sg !== drag.last) { if (drag.last >= 0) tick(); drag.last = sg; }
      });
      const up = () => {
        if (!drag) return; cv.style.cursor = "grab"; const h = drag.hist, now = performance.now(); drag = null;
        const old = h.find(x => now - x.t < 140) || h[0], v = (rot - old.r) / Math.max(16, now - old.t); // راديان لكل ملّي ثانية
        if (Math.abs(v) > .0045) onFlick({ dir: v > 0 ? 1 : -1, power: Math.min(1, Math.abs(v) / .03) });
        else onFlick(null);
      };
      cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
    }
  };
  return W;
}

/* ---------- العدّاد ---------- */
export const TIMER_HTML = '<div class="tm" id="tm" aria-label="الوقت المتبقي"><svg viewBox="0 0 64 64"><circle class="bg" cx="32" cy="32" r="27"/><circle class="fg" id="tmc" cx="32" cy="32" r="27" stroke-dasharray="169.6" stroke-dashoffset="0"/></svg><span id="tms"></span></div>';
export function timer(total, onEnd, withSound = true) {
  let tl = total, h = null;
  const draw = () => { const s = $("#tms"), c = $("#tmc"), m = $("#tm"); if (!s) return; s.textContent = tl; c.style.strokeDashoffset = (169.6 * (1 - tl / total)).toFixed(1); m.classList.toggle("mid", tl <= total * 2 / 3 && tl > total / 3); m.classList.toggle("low", tl <= total / 3); };
  const alive = () => !!h;
  const t = { stop() { if (h) { clearInterval(h); h = null; } }, get left() { return tl; },
    start(from) { t.stop(); tl = Math.max(0, Math.min(total, from == null ? total : from)); draw(); h = setInterval(() => { tl--; draw(); if (tl <= 0) { t.stop(); onEnd && onEnd(); } else if (withSound) tickSnd(tl, total, alive); }, 1000); if (withSound && tl > 0) tickSnd(tl, total, alive); } };
  return t;
}

/* ---------- عرض السؤال وجمع الإجابة ---------- */
// q من بنك الطلاب (بلا إجابات). يعيد كائنًا: get() لقراءة الإجابة، lock()
export function renderQ(box, q, onChange) {
  let ans = null, dragOff = false, h = "";
  if (q.t === "mc") { const ord = shuf(q.o.map((_, k) => k)); h = '<div class="opts">' + ord.map(k => `<button class="opt" data-i="${k}">${q.sym ? '<b style="font-size:1.6rem">' + sy(q.o[k]) + "</b>" : esc(q.o[k])}</button>`).join("") + "</div>"; }
  else if (q.t === "tf") h = '<div class="opts"><button class="opt" data-i="0">صح</button><button class="opt" data-i="1">خطأ</button></div>';
  else if (q.t === "tap") { ans = []; h = `<div class="wd">${esc(q.w)}</div><div class="seq" id="sq"></div><div class="kb"><button class="btn sec" data-k="ب">ب قصير</button><button class="btn sec" data-k="_"><span class="u">_</span> طويل</button><button class="btn sec" data-k="x">مسح الأخير</button></div>`; }
  else if (q.t === "ord") { const p = shuf(q.p); h = `<div class="wd" style="font-size:1.3rem;color:var(--mu)">الكلمة: <span style="color:var(--pr)">${esc(q.w)}</span></div><p class="center mu" style="margin:4px 0">اسحب المقاطع حتى تصبح بالترتيب الصحيح (يبدأ الترتيب من اليمين)</p><div class="chips" id="chips">${p.map(x => `<span class="chip" data-v="${esc(x)}">${esc(x)}</span>`).join("")}</div>`; ans = p; }
  box.innerHTML = h;
  box.onclick = e => {
    if (dragOff) return; const o = e.target.closest(".opt"), k = e.target.closest("[data-k]");
    if (o) { ans = +o.dataset.i; box.querySelectorAll(".opt").forEach(x => x.classList.toggle("sel", x === o)); onChange && onChange(); }
    else if (k) { if (k.dataset.k === "x") ans.pop(); else if (ans.length < (q.max || 8)) ans.push(k.dataset.k); box.querySelector("#sq").innerHTML = ans.map(x => `<span class="bx">${sy(x)}</span>`).join(""); tone(700, .05, "sine", .06); onChange && onChange(); }
  };
  if (q.t === "ord") {
    const b = box.querySelector("#chips"); let el = null;
    b.addEventListener("pointerdown", e => { const c = e.target.closest(".chip"); if (!c || dragOff) return; el = c; c.classList.add("ghost"); c.setPointerCapture(e.pointerId); e.preventDefault(); });
    b.addEventListener("pointermove", e => { if (!el) return; let o = document.elementFromPoint(e.clientX, e.clientY); o = o && o.closest(".chip"); if (!o || o === el || o.parentNode !== b) return; const r = o.getBoundingClientRect(); b.insertBefore(el, e.clientX > r.left + r.width / 2 ? o : o.nextSibling); tone(600, .04, "sine", .05); });
    const up = () => { if (el) { el.classList.remove("ghost"); el = null; ans = [...b.children].map(c => c.dataset.v); onChange && onChange(); } };
    b.addEventListener("pointerup", up); b.addEventListener("pointercancel", up);
  }
  return {
    get() { if (q.t === "ord") return [...box.querySelector("#chips").children].map(c => c.dataset.v); if (q.t === "tap") return ans.join(" "); return ans; },
    empty() { return q.t === "tap" ? !ans.length : q.t === "ord" ? false : ans === null; },
    lock() { dragOff = true; box.querySelectorAll("button").forEach(b => b.disabled = true); }
  };
}
// تصحيح إجابة (يستخدمه المعلم ببنك الإجابات)
export function isRight(q, a) {
  if (a == null) return false;
  if (q.t === "ord") return Array.isArray(a) && a.join("|") === q.a.join("|");
  if (q.t === "tap") return a === q.a;
  return a === q.a;
}
// بطاقة الختام: اسم المسابقة ومباركة الفائزين (المراكز الثلاثة الأولى مع مراعاة التعادل)
export function congratsHTML(L) {
  const M = ["🥇", "🥈", "🥉"], RK = ["المركز الأول", "المركز الثاني", "المركز الثالث"];
  const d = new Date(), date = d.toLocaleDateString("ar-EG-u-nu-latn", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  let list = [];
  if (L.mode === "teams") list = [...(L.teamScores || [])].sort((a, b) => b.s - a.s).map(t => ({ n: t.n, s: t.s, team: (L.teams || []).indexOf(t.n) }));
  else list = (L.board || []).map(p => ({ n: p.n, s: p.s, f: p.f, a: p.a }));
  const groups = []; list.forEach(p => { const g = groups[groups.length - 1]; if (g && g.s === p.s) g.m.push(p); else if (groups.length < 3) groups.push({ s: p.s, m: [p] }); });
  const rows = groups.filter(g => g.s > 0).map((g, i) => `<div class="cg-r"><span class="cg-m">${M[i]}</span><span class="cg-n">${g.m.map(p => L.mode === "teams" ? `<span class="tpill tc${Math.max(0, p.team)}">${esc(p.n)}</span>` : `<span class="cg-p">${AV(p)}<b>${esc(p.n)}</b></span>`).join('<span class="cg-and">و</span>')}</span><span class="cg-k">${RK[i]}${g.m.length > 1 ? " (تعادل)" : ""} · ${fmt(g.s)} نقطة</span></div>`).join("");
  const w = groups[0] ? groups[0].m : [], allF = w.length && w.every(p => p.f), one = w.length === 1;
  const msg = L.mode === "teams" ? (one ? `ألف مبروك لـ<b>${esc(w[0].n)}</b> الفوز ${L.chal ? "بالتحدي" : "بالمسابقة"}! 🎉` : "ألف مبروك للفرق الفائزة! 🎉")
    : one ? `ألف مبروك ${allF ? "للطالبة" : "للطالب"} <b>${esc(w[0].n)}</b> الفوز بالمركز الأول! 🎉` : "ألف مبروك للفائزين! 🎉";
  return `<div class="cg"><div class="cg-t">🏆 ${esc(L.title || "المسابقة المباشرة")}</div><div class="cg-d">${date}${L.section ? " · شعبة العاشر " + L.section : ""}</div>
    ${rows ? `<p class="cg-msg">${msg}</p><div class="cg-l">${rows}</div>` : ""}
    <p class="cg-b">بارك الله فيكم جميعًا، وشكرًا لكل من شارك ونافس بروح طيبة. إلى مزيد من التفوق والنجاح 🌟</p></div>`;
}
// عدّ تنازلي كبير قبل السؤال (3، 2، 1، انطلق!) مع صوت لكل رقم
export function countdown(el, n, done) {
  let k = n, h = null;
  const show = (t, go) => { el.innerHTML = `<span class="cdn${go ? " go" : ""}">${t}</span>`; };
  const step = () => {
    if (k > 0) { show(k, false); tone(k <= 3 ? 660 : 520, .16, "triangle", .3); kick(.5); k--; h = setTimeout(step, 1000); }
    else { show("انطلق!", true); tone(988, .12, "triangle", .3); setTimeout(() => tone(1319, .35, "triangle", .3), 110); h = setTimeout(() => done && done(), 700); }
  };
  step();
  return { stop() { clearTimeout(h); } };
}
export function rightText(q) {
  if (q.t === "mc") return q.sym ? sy(q.o[q.a]) : esc(q.o[q.a]);
  if (q.t === "tf") return q.a ? "خطأ" : "صح";
  if (q.t === "tap") return sy(q.a);
  return q.a.map(esc).join(" | ");
}
// اختيار أسئلة المسابقة: n سؤالًا بتوزيع 40% سهل، 40% متوسط، 20% متقدم، مع تفضيل ما لم يُلعب
// mix: نسب المستويات [سهل، متوسط، متقدم]؛ الافتراضي نحو 40% و40% و20%
export const MIXES = { bal: [.4, .4, .2], easy: [.6, .3, .1], hard: [.2, .4, .4], eq: [1 / 3, 1 / 3, 1 / 3] };
export function pickQs(bank, n, seenKey, mix) {
  let seen = []; try { seen = JSON.parse(localStorage.getItem(seenKey) || "[]"); } catch (e) {}
  const out = [], have = [0, 1, 2].map(l => bank.filter(q => q.l === l).length);
  let cnt;
  if (!mix || mix === "bal") { const nh = Math.max(1, Math.round(n * .2)), ne = Math.ceil((n - nh) / 2); cnt = [ne, n - nh - ne, nh]; }
  else { const r = MIXES[mix] || MIXES.bal; cnt = r.map(x => Math.floor(n * x)); let k = 0; while (cnt.reduce((a, b) => a + b, 0) < n) { const i = [1, 0, 2][k++ % 3]; if (cnt[i] < have[i]) cnt[i]++; } }
  // لا يُطلب من مستوى أكثر مما في البنك؛ ينتقل الفائض إلى أقرب مستوى
  [0, 1, 2].forEach(l => { while (cnt[l] > have[l]) { cnt[l]--; const j = [1, 0, 2].find(i => cnt[i] < have[i]); if (j != null) cnt[j]++; } });
  [0, 1, 2].forEach(l => {
    const all = bank.filter(q => q.l === l); let fresh = shuf(all.filter(q => !seen.includes(q.id)));
    if (fresh.length < cnt[l]) { const ids = all.map(q => q.id); seen = seen.filter(id => !ids.includes(id)); fresh = fresh.concat(shuf(all.filter(q => !fresh.includes(q)))); }
    fresh.slice(0, cnt[l]).forEach(q => { out.push(q.id); seen.push(q.id); });
  });
  try { localStorage.setItem(seenKey, JSON.stringify(seen)); } catch (e) {}
  return out;
}
