#!/usr/bin/env python3
"""يبني حزمة «المسابقة بدون إنترنت» من ملفات الموقع الحالية.
الناتج: offline/dist/MRMAS-Offline/  و  downloads/mrmas-offline.zip
تشغيل:  python3 offline/build.py
"""
import os, re, shutil, zipfile, pathlib
R = pathlib.Path(__file__).resolve().parent.parent
OUT = R / "offline" / "dist" / "MRMAS-Offline"
SITE = OUT / "site"
FS = "/assets/off/fs.js"; AU = "/assets/off/auth.js"
GS_FS = "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js"
GS_AU = "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js"

def html(src):
    s = (R / src).read_text(encoding="utf-8")
    s = re.sub(r'<link rel="stylesheet" href="https://fonts\.googleapis\.com[^>]*>', '', s)
    s = re.sub(r'<link rel="manifest"[^>]*>', '', s)
    s = re.sub(r'<link rel="apple-touch-icon"[^>]*>', '', s)
    s = re.sub(r'<meta name="apple-mobile-web-app-[^>]*>', '', s)
    s = re.sub(r'<script[^>]*src="/assets/pwa\.js"[^>]*></script>', '', s)
    s = re.sub(r'<script type="module" src="\.\./assets/(gate|quiz|track)\.js"[^>]*></script>', '', s)
    s = s.replace('/assets/vendor/qrcode.min.js', '/assets/qrcode.js')
    # سياسة أمان الموقع تمنع الاتصال بجهاز المعلم على الشبكة المحلية، فتُحذف من النسخة بدون إنترنت
    s = re.sub(r'<meta http-equiv="Content-Security-Policy"[^>]*>', '', s, count=1)
    s = s.replace(GS_FS, FS).replace(GS_AU, AU)
    s = s.replace("حُفظت نتيجتك في حسابك", "حُفظت نتيجتك على جهاز المعلم")
    s = s.replace("<head>", '<head><script>window.MRMAS_OFFLINE=true</script>', 1)
    return s

def js(src):
    s = (R / src).read_text(encoding="utf-8")
    return s.replace(GS_FS, FS).replace(GS_AU, AU)

if OUT.exists(): shutil.rmtree(OUT)
(SITE / "ar10").mkdir(parents=True); (SITE / "assets" / "off").mkdir(parents=True)
for p in ["ar10/arud-live-host.html", "ar10/arud-live.html", "ar10/arud-wheel.html"]:
    (SITE / p).write_text(html(p), encoding="utf-8")
for p in ["assets/arud-game.js", "assets/live-auto.js", "assets/icons.js", "assets/voice-dock.js", "assets/arud-bank.js", "assets/arud-bank-q.js", "assets/live-voice.js", "assets/live-chat.js"]:
    (SITE / p).write_text(js(p), encoding="utf-8")
src = R / "offline" / "src"
for f in src.rglob("*"):
    if f.is_file():
        d = SITE / f.relative_to(src); d.parent.mkdir(parents=True, exist_ok=True); shutil.copy2(f, d)
for p in ["logo.png", "favicon.png"]: shutil.copy2(R / p, SITE / p)
kit = R / "offline" / "kit"
for f in ["server.ps1", "start.bat", "server.py"]: shutil.copy2(kit / f, OUT / f)
(OUT / "أندرويد.txt").write_text((kit / "ANDROID.txt").read_text(encoding="utf-8"), encoding="utf-8-sig")
(OUT / "اقرأني.txt").write_text((kit / "README.txt").read_text(encoding="utf-8"), encoding="utf-8-sig")

# فحص: لا موارد خارجية مطلوبة للتشغيل
bad = []
for f in SITE.rglob("*"):
    if f.suffix in (".html", ".js"):
        t = f.read_text(encoding="utf-8")
        for m in re.finditer(r'(?:src|href)="(https?://[^"]+)"|from "(https?://[^"]+)"', t):
            u = m.group(1) or m.group(2)
            bad.append(f"{f.relative_to(SITE)}: {u}")
if bad: print("⚠ external refs:\n" + "\n".join(bad))

z = R / "downloads" / "mrmas-offline.zip"; z.parent.mkdir(exist_ok=True)
with zipfile.ZipFile(z, "w", zipfile.ZIP_DEFLATED) as zf:
    for f in OUT.rglob("*"):
        if f.is_file(): zf.write(f, "MRMAS-Offline/" + str(f.relative_to(OUT)).replace(os.sep, "/"))
print("built", OUT, "→", z, round(z.stat().st_size / 1024), "KB")
