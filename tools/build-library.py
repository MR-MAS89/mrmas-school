#!/usr/bin/env python3
"""يبني صفحات الرزم الثابتة (لمحركات البحث) من assets/books-seed.js:
   rizam/grade-N.html لكل صف، وقسم ثابت في library.html، ويحدّث sitemap.xml.
تشغيل:  python3 tools/build-library.py   (أعد تشغيله بعد تحديث ملف الرزم)"""
import json, re, html, pathlib, datetime
R = pathlib.Path(__file__).resolve().parent.parent
SITE = "https://mrmas.school"
TODAY = datetime.date.today()
MONTHS = ["كانون الثاني","شباط","آذار","نيسان","أيار","حزيران","تموز","آب","أيلول","تشرين الأول","تشرين الثاني","كانون الأول"]
UPD = f"{MONTHS[TODAY.month-1]} {TODAY.year}"
GR = ["الأول","الثاني","الثالث","الرابع","الخامس","السادس","السابع","الثامن","التاسع","العاشر","الحادي عشر","الثاني عشر"]
GNAME = lambda g: "الثاني عشر (التوجيهي)" if g == 12 else GR[g-1]
TRACK_ORDER = ["", "علمي", "العلوم الإنسانية", "ريادة الأعمال", "صناعي", "صناعي – الرسم الصناعي", "صناعي – علم الصناعة", "شرعي", "زراعي", "اقتصاد منزلي"]
e = lambda s: html.escape(str(s), quote=True)
src = (R/"assets/books-seed.js").read_text(encoding="utf-8")
books = [b for b in json.loads(src[src.index("["):src.rindex("]")+1]) if not b.get("hidden")]
tri = lambda t: TRACK_ORDER.index(t or "") if (t or "") in TRACK_ORDER else 99
books.sort(key=lambda b: (b["grade"], tri(b.get("track")), b.get("track") or "", b.get("term") or 9, b.get("order") or 0, b["subject"]))
def links(u):
    m = re.search(r"drive\.google\.com/(?:file/d/|open\?id=|uc\?(?:[^#]*&)?id=)([\w-]{10,})", u or "")
    return (f"https://drive.google.com/file/d/{m[1]}/view", f"https://drive.google.com/uc?export=download&id={m[1]}") if m else (u, u)
def size(mb):
    mb = float(mb or 0)
    return "" if not mb else (f"{max(1, round(mb*1024))} ك.ب" if mb < 1 else (f"{mb:.1f}" if mb < 10 else str(round(mb))) + " م.ب")
def count(n): return "ملف واحد" if n == 1 else "ملفان" if n == 2 else f"{n} ملفات" if n <= 10 else f"{n} ملفًا"
bcss = re.search(r"const CSS = `(.*?)`;", (R/"assets/books.js").read_text(encoding="utf-8"), re.S)[1]
CSP = re.search(r'<meta http-equiv="Content-Security-Policy"[^>]*>', (R/"library.html").read_text(encoding="utf-8"))[0]
FAQ = [("كيف أحمّل الرزمة التعليمية؟", "اضغط زر «تحميل» بجانب المادة، فيبدأ تحميل ملف PDF مباشرة دون تسجيل دخول. وزر «عرض» يفتح الملف للقراءة في المتصفح."),
       ("هل تحميل الرزم مجاني؟", "نعم، كل الرزم متاحة للعرض والتحميل مجانًا."),
       ("ما مصدر هذه الرزم؟", "الرزم صادرة عن وزارة التربية والتعليم العالي لطلاب قطاع غزة، والروابط تفتح ملفاتها الرسمية مباشرة."),
       ("ماذا أفعل إن لم يعمل رابط؟", "افتح الرزمة من مكتبة الرزم على الموقع واضغط «الرابط لا يعمل؟» بجانبها، فيصلنا البلاغ ونصلحه.")]
def faq_html(): return '<section class="sfaq"><h2>أسئلة شائعة</h2>' + "".join(f"<details><summary>{e(q)}</summary><p>{e(a)}</p></details>" for q, a in FAQ) + "</section>"
def faq_ld(): return {"@context":"https://schema.org","@type":"FAQPage","mainEntity":[{"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a}} for q, a in FAQ]}
LD = lambda o: '<script type="application/ld+json">' + json.dumps(o, ensure_ascii=False, separators=(",", ":")) + "</script>"
SCSS = """.lw{max-width:980px;margin:0 auto;padding:16px 14px 56px}.lh{text-align:center;margin:6px 0 16px}.lh h1{margin:0;font-size:clamp(21px,4.6vw,29px);line-height:1.6}.lh p{margin:4px 0 0;color:var(--mut)}
.upd{color:var(--mut);font-size:13px;font-weight:700;text-align:center;margin:0 0 14px}.crumb{font-size:14px;margin:0 0 10px;color:var(--mut)}.crumb a{color:inherit}
.gl{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin:0 0 14px;padding:0;list-style:none}
.gl a{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:56px;padding:6px;border-radius:var(--r-m,12px);border:1.5px solid var(--line);background:var(--card);color:var(--ink);font-weight:800;text-decoration:none;text-align:center;line-height:1.5}
.gl a small{color:var(--mut);font-weight:600}.gl a:hover,.gl a:focus-visible{border-color:var(--gold);outline:none}
.sfaq{margin-top:26px}.sfaq h2,.sall h2{font-size:20px;margin:0 0 10px}.sfaq details{border:1.5px solid var(--line);border-radius:12px;background:var(--card);padding:10px 14px;margin:0 0 8px}
.sfaq summary{cursor:pointer;font-weight:800}.sfaq p{margin:6px 0 0;color:var(--ink)}.sall{margin-top:26px}
.go{display:inline-block;margin:6px 0 16px;font-weight:800}"""
def item(b):
    v, d = links(b["url"]); s = size(b.get("size")); n = b.get("title") or b["subject"]
    meta = "".join(x for x in [f'<span class="bkp tr">{e(b["track"])}</span>' if b.get("track") else "",
        f'<span>{"الفصل الثاني" if b.get("term") == 2 else "الفصل الأول"}</span>' if b.get("term") else "", f"<span>{s}</span>" if s else ""])
    return (f'<div class="bk"><div class="bkn"><b>{e(n)}</b><span class="bkm"><span class="bkp gz">رزمة غزة</span>{meta}</span></div>'
            f'<div class="bka"><a href="{e(v)}" target="_blank" rel="noopener" aria-label="عرض {e(n)}">عرض</a>'
            f'<a class="dl" href="{e(d)}" target="_blank" rel="noopener" aria-label="تحميل {e(n)}{"، الحجم " + s if s else ""}">تحميل</a></div></div>')
grades = sorted({b["grade"] for b in books})
for g in grades:
    L = [b for b in books if b["grade"] == g]; gn = GNAME(g); subs = list(dict.fromkeys(b["subject"] for b in L))
    url = f"{SITE}/rizam/grade-{g}.html"
    title = f"تحميل رزم الصف {gn} – غزة برابط مباشر PDF"
    desc = f"رزم الصف {gn} التعليمية لطلاب غزة: {('، '.join(subs[:8]))}{' وغيرها' if len(subs) > 8 else ''}. عرض وتحميل مجاني برابط مباشر PDF، محدّثة {UPD}."
    tracks = list(dict.fromkeys(b.get("track") or "" for b in L))
    body = "".join((f'<h2 class="trh">{"الفرع: " + e(t) if t else "المواد"}</h2>' if len(tracks) > 1 or t else "") +
                   '<div class="bkl">' + "".join(item(b) for b in L if (b.get("track") or "") == t) + "</div>" for t in tracks)
    others = "".join(f'<li><a href="/rizam/grade-{x}.html">الصف {e(GNAME(x))}</a></li>' for x in grades if x != g)
    ld = [{"@context":"https://schema.org","@type":"CollectionPage","name":title,"description":desc,"url":url,"inLanguage":"ar","dateModified":TODAY.isoformat(),
           "isPartOf":{"@type":"WebSite","name":"MR.MAS","url":SITE+"/"},
           "mainEntity":{"@type":"ItemList","numberOfItems":len(L),"itemListElement":[{"@type":"ListItem","position":i+1,"item":{"@type":"DigitalDocument","name":f'{b.get("title") or b["subject"]} – الصف {gn}' + (f' – {b["track"]}' if b.get("track") else ""),"url":links(b["url"])[1],"encodingFormat":"application/pdf","inLanguage":"ar","isAccessibleForFree":True,"educationalLevel":f"الصف {gn}"}} for i, b in enumerate(L)]}},
          {"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"الرئيسية","item":SITE+"/"},{"@type":"ListItem","position":2,"name":"مكتبة الرزم التعليمية","item":SITE+"/library.html"},{"@type":"ListItem","position":3,"name":f"رزم الصف {gn}","item":url}]}, faq_ld()]
    page = f"""<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">{CSP}<meta name="referrer" content="strict-origin-when-cross-origin"><script>try{{var t=localStorage.getItem("masTheme");if(t)document.documentElement.dataset.theme=t}}catch(e){{}}</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{e(title)} | MR.MAS</title>
<meta name="description" content="{e(desc)}">
<link rel="canonical" href="{url}">
<meta property="og:type" content="website"><meta property="og:site_name" content="MR.MAS"><meta property="og:url" content="{url}"><meta property="og:title" content="{e(title)}"><meta property="og:description" content="{e(desc)}"><meta property="og:image" content="{SITE}/og-mas.jpg"><meta property="og:locale" content="ar_AR"><meta name="twitter:card" content="summary_large_image">
<link rel="manifest" href="/manifest.webmanifest"><link rel="icon" type="image/png" href="/favicon.png"><meta name="theme-color" content="#07091a">
<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/tokens.css"><link rel="stylesheet" href="/assets/app.css">
<style>{bcss}
{SCSS}
.trh{{font-size:17px;margin:18px 2px 8px;color:var(--goldt)}}</style>
{"".join(LD(o) for o in ld)}
</head>
<body>
<header class="bar"><div class="in"><a href="/"><img src="/logo.png" alt="MR.MAS – الصفحة الرئيسية"></a><nav><a href="/library.html">→ مكتبة الرزم</a></nav></div></header>
<main class="lw" id="main">
 <p class="crumb"><a href="/">الرئيسية</a> ← <a href="/library.html">مكتبة الرزم التعليمية</a> ← رزم الصف {e(gn)}</p>
 <div class="lh"><h1>رزم الصف {e(gn)} التعليمية – غزة</h1><p>عرض وتحميل مجاني برابط مباشر PDF · {count(len(L))}</p></div>
 <p class="upd">آخر تحديث: {UPD}</p>
 {body}
 <p class="center"><a class="go" href="/library.html?g={g}">ابحث وتصفّح الرزم في المكتبة التفاعلية ←</a></p>
 <section class="sall"><h2>رزم الصفوف الأخرى</h2><ul class="gl">{others}</ul></section>
 {faq_html()}
 <p class="src">المصدر: وزارة التربية والتعليم العالي – <a href="https://www.moe.edu.ps/gaza/subjects" target="_blank" rel="noopener">صفحة الرزم التعليمية</a></p>
</main>
</body>
</html>
"""
    (R/"rizam").mkdir(exist_ok=True); (R/f"rizam/grade-{g}.html").write_text(page, encoding="utf-8")
# library.html: قسم ثابت بين علامتين
lib = (R/"library.html").read_text(encoding="utf-8")
grid = "".join(f'<li><a href="/rizam/grade-{g}.html">الصف {e(GNAME(g))}<small>{count(sum(b["grade"] == g for b in books))}</small></a></li>' for g in grades)
block = (f'<!--static-lib--><p class="upd">آخر تحديث: {UPD}</p><section class="sall"><h2>تحميل الرزم حسب الصف</h2><ul class="gl">{grid}</ul></section>{faq_html()}'
         f'<style>{SCSS}</style>' + LD(faq_ld()) +
         LD({"@context":"https://schema.org","@type":"ItemList","name":"رزم غزة التعليمية حسب الصف","itemListElement":[{"@type":"ListItem","position":i+1,"url":f"{SITE}/rizam/grade-{g}.html","name":f"رزم الصف {GNAME(g)}"} for i, g in enumerate(grades)]}) + "<!--/static-lib-->")
if "<!--static-lib-->" in lib: lib = re.sub(r"<!--static-lib-->.*?<!--/static-lib-->", lambda m: block, lib, flags=re.S)
else: lib = lib.replace(' <p class="src">المصدر:', " " + block + '\n <p class="src">المصدر:', 1)
(R/"library.html").write_text(lib, encoding="utf-8")
# sitemap
sm = (R/"sitemap.xml").read_text(encoding="utf-8")
sm = re.sub(r"  <url><loc>https://mrmas.school/rizam/[^\n]*\n", "", sm)
sm = re.sub(r"<url><loc>https://mrmas.school/library.html</loc>(<lastmod>[^<]*</lastmod>)?</url>", f"<url><loc>{SITE}/library.html</loc><lastmod>{TODAY.isoformat()}</lastmod></url>", sm)
sm = sm.replace("</urlset>", "".join(f"  <url><loc>{SITE}/rizam/grade-{g}.html</loc><lastmod>{TODAY.isoformat()}</lastmod></url>\n" for g in grades) + "</urlset>")
(R/"sitemap.xml").write_text(sm, encoding="utf-8")
print(len(grades), "صفًا،", len(books), "رزمة")
