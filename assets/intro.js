// أزرار الصفحات التعريفية: مشاركة الرابط ورمز QR – MR.MAS
(() => {
  const $ = s => document.querySelector(s), dlg = $("#iqr"), box = $("#iqc"), title = document.body.dataset.t, url = document.querySelector("link[rel=canonical]").href;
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
})();
