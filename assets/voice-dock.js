// أزرار الصوت العائمة للمتسابق فوق أيقونة الدردشة – MR.MAS
// فحص الصوت · طلب الحديث · التحدث بالضغط المطول. كل زر يتمدد ليشرح ما يفعله عند ظهوره أول مرة، أو عند الضغط على «؟»
let cssDone = false;
function css() {
  if (cssDone) return; cssDone = true;
  const st = document.createElement("style");
  st.textContent = `
.vdock{position:fixed;z-index:55;inset-inline-start:14px;bottom:calc(86px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;align-items:flex-start;gap:10px}
.vdock.nochat{bottom:calc(16px + env(safe-area-inset-bottom,0px))}
.vdock[hidden],.vdock .vd[hidden]{display:none!important}
.vdock .vd{position:relative;display:flex;align-items:center}
.vdock .rb{width:52px;height:52px;margin-inline-start:3px;border-radius:50%;border:0;display:grid;place-items:center;cursor:pointer;color:#fff;background:var(--pr,#0b2a5b);box-shadow:0 8px 20px rgba(0,0,0,.25);font:inherit;-webkit-tap-highlight-color:transparent}
.vdock .rb .ic{width:26px;height:26px}
.vdock .rb:focus-visible{outline:3px solid var(--ac,#c9a227);outline-offset:3px}
.vdock .hp .rb{width:34px;height:34px;margin-inline-start:12px;font-weight:800;font-size:18px;background:var(--card,#fff);color:var(--tx,#111);border:1.5px solid var(--bd,#ccc);box-shadow:0 4px 12px rgba(0,0,0,.15)}
.vdock .ts .rb{background:#2f6f9f}
.vdock .cn .rb{background:#b45309}.vdock .cn.wait .rb{background:var(--mu,#666);cursor:default}
.vdock .cn.wait .rb .ic{animation:vdSpin 1.4s linear infinite}
@keyframes vdSpin{to{transform:rotate(360deg)}}
.vdock .hd .rb{background:var(--ac,#c9a227);color:#1a1a1a}
.vdock .hd.on .rb{background:#1d7a46;color:#fff}
.vdock .hd.on .rb::after{content:"";position:absolute;top:2px;inset-inline-end:2px;width:12px;height:12px;border-radius:50%;background:#ffd23f;border:2px solid #fff}
.vdock .rb{position:relative}
.vdock .pt .rb{width:60px;height:60px;margin-inline-start:-1px;background:#1d7a46;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
.vdock .pt.live .rb{background:#c62828;animation:vdPulse 1s ease-in-out infinite}
@keyframes vdPulse{0%,100%{box-shadow:0 0 0 0 rgba(198,40,40,.55)}50%{box-shadow:0 0 0 12px rgba(198,40,40,0)}}
.vdock .pl{position:absolute;inset-inline-start:calc(100% + 8px);top:50%;transform:translateY(-50%) scale(.9);transform-origin:right center;opacity:0;pointer-events:none;width:max-content;max-width:min(260px,calc(100vw - 100px));background:var(--card,#fff);color:var(--tx,#111);border:1px solid var(--bd,#ccc);border-radius:14px;padding:7px 12px;font-size:.9rem;font-weight:700;line-height:1.6;box-shadow:0 8px 20px rgba(0,0,0,.18);transition:opacity .18s,transform .18s}
.vdock .vd.x .pl{opacity:1;transform:translateY(-50%) scale(1);pointer-events:auto}
.vdock .pl small{display:block;font-weight:500;color:var(--mu,#666);font-size:.82rem}
.vdock .lv{height:8px;border-radius:5px;background:var(--bd,#ddd);overflow:hidden;margin-top:5px}
.vdock .lv i{display:block;height:100%;width:0;background:#1d7a46;transition:width .08s}
@media (prefers-reduced-motion:reduce){.vdock .pl{transition:none}.vdock .cn.wait .rb .ic{animation:none}.vdock .pt.live .rb{animation:none;outline:4px solid #c62828;outline-offset:2px}}`;
  document.head.appendChild(st);
}

/**
 * opt: { icon, micTest, onHand(): void, talk(on): void, vib(ms) }
 * update({ show, chat, chatOpen, voice, noMic, granted, hand, quiet })
 * quiet: أثناء السؤال لا تتمدد أي رسالة إلا أخطاء الاتصال، والرسائل مختصرة وقصيرة المدة حتى لا تعيق الطالب
 */
export function voiceDock(opt) {
  css();
  const d = document.createElement("div"); d.className = "vdock"; d.hidden = true; d.setAttribute("role", "group"); d.setAttribute("aria-label", "أزرار الصوت");
  d.innerHTML = `
   <div class="vd hp"><button type="button" class="rb" aria-label="شرح أزرار الصوت" aria-expanded="false">؟</button><span class="pl">اضغط مرة أخرى لإخفاء الشرح</span></div>
   <div class="vd cn" hidden><button type="button" class="rb" aria-label="حالة الصوت">${opt.icon("volume")}</button><span class="pl" aria-live="polite"></span></div>
   <div class="vd ts"><button type="button" class="rb" aria-label="فحص المايك والسماعة">${opt.icon("volume")}</button><span class="pl" aria-live="polite"></span></div>
   <div class="vd hd" hidden><button type="button" class="rb" aria-label="أطلب الحديث">${opt.icon("hand")}</button><span class="pl" aria-live="polite"></span></div>
   <div class="vd pt" hidden><button type="button" class="rb" aria-label="اضغط مطولًا للتحدث">${opt.icon("mic")}</button><span class="pl" aria-live="assertive"></span></div>`;
  document.body.appendChild(d);
  const it = k => d.querySelector(".vd." + k), pl = k => it(k).querySelector(".pl"), btn = k => it(k).querySelector(".rb");
  const T = {};
  // يتمدد الزر ليُظهر نصّه، ثم يعود أيقونة بعد مدة (0 = يبقى ممدودًا)
  const open = (k, html, ms = 2200) => { clearTimeout(T[k]); if (html != null) pl(k).innerHTML = html; it(k).classList.add("x"); if (ms) T[k] = setTimeout(() => close(k), ms); };
  const close = k => { clearTimeout(T[k]); if (!help) it(k).classList.remove("x"); };
  const HELP = {
    ts: "فحص الصوت<small>تسمع 3 نغمات، ثم تكلّم ليتحرك الشريط</small>",
    hd: "أطلب الحديث<small>يصل طلبك إلى المعلم، فيسمح لك بالكلام</small>",
    pt: "اضغط مطولًا وتكلّم<small>المايك يعمل ما دمت ضاغطًا، ويُغلق عند الإفلات</small>"
  };
  let S = {}, lastC = "", help = false, testing = false, holding = false, seenHd = false, seenPt = false, lastHand = false;

  // شرح كل الأزرار
  btn("hp").onclick = () => { help = !help; btn("hp").setAttribute("aria-expanded", help); btn("hp").textContent = help ? "✕" : "؟";
    ["hp", "ts", "hd", "pt"].forEach(k => { if (help) { it(k).classList.add("x"); if (k !== "hp" && !testing && !holding) pl(k).innerHTML = HELP[k]; } else { it(k).classList.remove("x"); } });
    if (!help) draw(); };

  // فحص المايك والسماعة
  btn("ts").onclick = async () => {
    if (testing) return; testing = true; btn("ts").disabled = true;
    open("ts", `🔊 استمع إلى 3 نغمات، ثم تكلّم…<div class="lv"><i></i></div>`, 0);
    const bar = pl("ts").querySelector(".lv i");
    try { const mx = await opt.micTest(v => { bar.style.width = (v * 100) + "%"; }); open("ts", mx > .06 ? "✓ المايك والسماعة يعملان" : "⚠️ لم يلتقط المايك صوتًا", 3500); }
    catch (e) { open("ts", e.name === "NotAllowedError" ? "⚠️ اسمح للمايك من رمز القفل بجانب العنوان" : "⚠️ تعذّر فتح المايك", 4500); }
    testing = false; btn("ts").disabled = false;
  };

  // طلب الحديث
  btn("hd").onclick = () => opt.onHand();
  // حالة الاتصال: تفعيل الصوت أو إعادة الاتصال أو السماح بالتشغيل
  btn("cn").onclick = () => { const c = S.conn || {}; if (c.act && c.act !== "wait" && opt.onConn) opt.onConn(c.act); };

  // التحدث بالضغط المطول (لمس أو فأرة أو مسافة/إدخال من لوحة المفاتيح)
  const ptB = btn("pt");
  const down = e => { if (!S.granted || holding) return; if (e && e.pointerId != null) try { ptB.setPointerCapture(e.pointerId); } catch (er) {}
    holding = true; opt.talk(true); opt.vib && opt.vib(25); it("pt").classList.add("live"); ptB.setAttribute("aria-pressed", "true"); close("pt"); };
  const up = () => { if (!holding) return; holding = false; opt.talk(false); it("pt").classList.remove("live"); ptB.setAttribute("aria-pressed", "false"); };
  ptB.addEventListener("pointerdown", e => { e.preventDefault(); down(e); });
  ["pointerup", "pointercancel", "lostpointercapture"].forEach(ev => ptB.addEventListener(ev, up));
  ptB.addEventListener("contextmenu", e => e.preventDefault());
  ptB.addEventListener("keydown", e => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); down(); } });
  ptB.addEventListener("keyup", e => { if (e.key === " " || e.key === "Enter") up(); });
  ptB.addEventListener("blur", up);
  document.addEventListener("visibilitychange", () => { if (document.hidden) up(); });

  function draw() {
    d.hidden = !S.show || S.chatOpen; d.classList.toggle("nochat", !S.chat);
    const hdOn = !!(S.voice && !S.noMic && !S.granted), ptOn = !!(S.voice && !S.noMic && S.granted);
    it("hd").hidden = !hdOn; it("pt").hidden = !ptOn;
    if (!ptOn && holding) up();
    it("hd").classList.toggle("on", !!S.hand); btn("hd").setAttribute("aria-label", S.hand ? "طلبك مُرسل، اضغط للإلغاء" : "أطلب الحديث"); btn("hd").setAttribute("aria-pressed", !!S.hand);
    const c = S.conn || {}, cnOn = !!(c.act || c.brief);
    it("cn").hidden = !cnOn; it("cn").classList.toggle("wait", c.act === "wait");
    btn("cn").innerHTML = opt.icon(c.act === "retry" ? "refresh" : c.act === "wait" ? "refresh" : "volume");
    btn("cn").setAttribute("aria-label", (c.text || "حالة الصوت") + (c.sub ? "، " + c.sub : ""));
    const cKey = c.act + "|" + c.text;
    // رسائل الانتظار والمعلومات قصيرة ولا تظهر أثناء السؤال؛ أما الأخطاء التي تحتاج ضغطة فتبقى ظاهرة بإيجاز
    const err = c.act && c.act !== "wait";
    if (cnOn && cKey !== lastC && (err || !S.quiet)) { lastC = cKey; open("cn", `${c.text || ""}`, err ? 0 : 2200); if (c.brief) setTimeout(() => { if (S.conn === c) { S.conn = {}; draw(); } }, 2500); }
    if (!cnOn) { lastC = ""; close("cn"); }
    if (help) return;
    // اليد المرفوعة تظهر نقطةً صفراء على الزر نفسه، وتأكيد قصير مرة واحدة عند الإرسال
    if (S.hand && !lastHand && !S.quiet) open("hd", "✋ أُرسل طلبك");
    if (!S.hand && lastHand) close("hd");
    lastHand = !!S.hand;
    if (S.quiet) { ["hd", "pt", "ts"].forEach(k => { if (!testing) close(k); }); }
    if (ptOn && !seenPt) { seenPt = true; opt.vib && opt.vib([30, 60, 30]); if (!S.quiet) open("pt", "🎙️ اضغط مطولًا وتكلّم", 2500); }
    if (!ptOn) seenPt = false;
  }
  return { update(s) { S = { ...S, ...s }; draw(); }, el: d };
}
