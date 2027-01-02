// الصفحات التعريفية: مشاركة الرابط، ورمز QR، واختيار المعلم، وإنجاز الطالب المسجّل – MR.MAS
(() => {
  const $ = s => document.querySelector(s), dlg = $("#iqr"), box = $("#iqc"), title = document.body.dataset.t; let url = document.querySelector("link[rel=canonical]").href;
  $("#yr").textContent = new Date().getFullYear();
  const say = t => $("#imsg").textContent = t;
  const lib = () => window.qrcode ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement("script"); s.src = "/assets/vendor/qrcode-generator.js"; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  const make = () => { const q = window.qrcode(0, "M"); q.addData(url); q.make(); return q; };
  $("#ishare").onclick = () => {
    if (navigator.share) return navigator.share({ title, url }).catch(() => {});
    (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(() => say("تم نسخ الرابط ✓"), () => say("تعذّر النسخ. الرابط: " + url));
  };
  $("#iqrb").onclick = () => lib().then(() => { box.innerHTML = make().createSvgTag({ cellSize: 6, margin: 2, scalable: true }); dlg.showModal(); }, () => say("تعذّر إنشاء الرمز. تحقق من الاتصال وحاول مرة أخرى."));
  $("#iqx").onclick = () => dlg.close();
  dlg.onclick = e => { if (e.target === dlg) dlg.close(); };
  $("#iqs").onclick = () => {
    const q = make(), n = q.getModuleCount(), cs = 12, W = Math.max(n * cs + 80, 480), L = (W - n * cs) / 2, H = n * cs + 250, c = document.createElement("canvas"), x = c.getContext("2d"), im = new Image();
    c.width = W; c.height = H; x.fillStyle = "#fff"; x.fillRect(0, 0, W, H); x.fillStyle = "#0b2a5b";
    for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) x.fillRect(L + k * cs, 150 + r * cs, cs, cs);
    x.direction = "rtl"; x.textAlign = "center"; x.font = "bold 28px Cairo,Tahoma,sans-serif"; x.fillText(title, W / 2, H - 52, W - 30);
    x.direction = "ltr"; x.font = "20px Cairo,Tahoma,sans-serif"; x.fillStyle = "#51607d"; x.fillText(url.replace("https://", ""), W / 2, H - 20, W - 30);
    const done = () => c.toBlob(b => { const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "QR - " + title + ".png"; a.click(); }, "image/png");
    im.onload = () => { const w = im.width * 120 / im.height; x.drawImage(im, (W - w) / 2, 15, w, 120); done(); }; im.onerror = done; im.src = "/logo.png";
  };

  // ===== اختيار المعلم: ‎?t=المعرّف رابط مستقل يمكن مشاركته =====
  const flt = $("#flt"), all = s => [...document.querySelectorAll(s)], base = url;
  const nL = n => n === 1 ? "درس واحد" : n === 2 ? "درسان" : n <= 10 ? n + " دروس" : n + " درسًا";
  // الدرس الأخير في وحدة عددها فردي يأخذ عرض السطر على الحاسوب، فتبقى الحواف متساوية
  const solo = () => all(".rows.two").forEach(u => { const L = [...u.children].filter(x => !x.hidden); [...u.children].forEach(x => x.classList.remove("solo")); if (L.length % 2) L[L.length - 1].classList.add("solo"); });
  const pick = (id, push) => {
    const bs = [...flt.querySelectorAll("button")]; if (!bs.some(b => b.dataset.v === id)) id = "";
    bs.forEach(b => b.setAttribute("aria-pressed", b.dataset.v === id));
    all("[data-by]").forEach(x => x.hidden = !!id && !x.dataset.by.split(" ").includes(id));
    all(".unit").forEach(u => { const n = [...u.querySelectorAll("li")].filter(x => !x.hidden).length; u.hidden = !n; u.querySelector("h2 small").textContent = nL(n); });
    url = base + (id ? "?t=" + encodeURIComponent(id) : ""); $("#iqr p").textContent = url.replace("https://", ""); solo();
    if (push) history.replaceState(null, "", location.pathname + (id ? "?t=" + encodeURIComponent(id) : ""));
  };
  if (flt) { flt.onclick = e => { const b = e.target.closest("button"); if (b) pick(b.dataset.v, true); }; pick(new URLSearchParams(location.search).get("t") || "", false); } else solo();

  // ===== الطالب المسجّل وحده: تُحمَّل بيانات الحساب، ولا يُحمَّل شيء منها عند الزائر =====
  let who = null; try { who = JSON.parse(localStorage.getItem("mrmas.who") || "null"); } catch (e) {}
  // التقييم والتعليقات: تُحمَّل عند الاقتراب منها، والزائر يقرؤها من الموقع مباشرة دون بيانات الحساب
  const tk = $("#talk"), talk = ctx => { if (tk) import("/assets/talk.js").then(m => m.start(tk, ctx)).catch(e => console.warn("talk", e)); };
  const near = f => { if (!tk) return; if (location.hash === "#talk" || !("IntersectionObserver" in window)) return f(); const o = new IntersectionObserver(E => { if (E.some(x => x.isIntersecting)) { o.disconnect(); f(); } }, { rootMargin: "500px" }); o.observe(tk); };
  if (!(who && who.t)) near(() => talk(null));
  else (async () => {
    const [{ initTop }, fb] = await Promise.all([import("/assets/top.js"), import("/assets/fb.js")]), ctx = await initTop({ active: "materials" }), { st } = ctx; near(() => talk(ctx.user ? { ...ctx, fb } : null)); if (!st) return;
    const P = (await fb.getProgress(st.id)) || {}, done = P.done || {}, mats = x => { try { return JSON.parse(x.dataset.m); } catch (e) { return []; } };
    let last = null;
    all("[data-m]").forEach(x => { const M = mats(x), p = fb.progressOf([{ materials: M }], done), a = x.querySelector("a"), cd = x.querySelector(".mtx");
      if (x.dataset.v) { a.href = x.dataset.v; a.removeAttribute("target"); if (a.querySelector("i")) a.querySelector("i").textContent = "←"; } // الفيديو داخل الموقع ليُحتسب
      if (p.done) { const e = document.createElement("em"), full = p.done === p.total; e.textContent = full ? "✓ أنجزته" : `${p.done} من ${p.total}`; if (!full) e.className = "part"; cd ? cd.append(e) : a.insertBefore(e, a.lastElementChild); }
      if (P.last && P.last.url && !done[fb.mkey(P.last.url)] && M.some(m => fb.mkey(m.url) === fb.mkey(P.last.url))) last = P.last; });
    const box = $("#icont"); if (box && last && /^[\w/.-]+\.html(\?g=[\w-]+)?$/.test(last.url)) { const a = document.createElement("a"); a.className = "wkc go"; a.href = "/" + last.url.replace(/^\/+/, ""); a.innerHTML = "<span><small>أكمل من حيث توقفت</small><b></b></span><em>أكمل</em>"; a.querySelector("b").textContent = last.title || ""; box.append(a); }
  })().catch(e => { console.warn("progress", e); near(() => talk(null)); });
})();
