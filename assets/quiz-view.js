// عرض أسئلة الاختبارات – MR.MAS. النموذج: ar10/ism-ala-quiz.html
// الصفحة تعرّف: const QUIZ = { title, levels, advice, top, note, letter, pace } ثم const Q = [ … ]، ولا إجابات فيها.
// التصحيح والحفظ في assets/quiz.js. الإجابات المرسلة: mc نص، ck أرقام الكلمات، mt نصوص بترتيب الصفوف، fb نصوص الفراغات.
(function () {
  "use strict";
  var $ = function (s) { return document.querySelector(s); }, C = QUIZ, N = Q.length;
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); };
  var mix = function (a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  var ids = function (a) { return a.map(function (_, i) { return i; }); };
  var cur = 0, A, H, F, O, T, B, sel = 0, ask = false, view = "q", open = false, name = "", sec = "", started = false, done = false, warn = "";
  var M = function () { return window.MRMAS || {}; };
  var sys = function () { return ["student", "guest", "preview"].indexOf(M().mode) > -1; };
  // مخاطبة الطالبة بالمؤنث: t(مذكر، مؤنث). نصوص الأسئلة لا تتغير
  var fem = function () { return !!(M().student && M().student.g === "f"); };
  var t = function (m, f) { return fem() ? f : m; };
  var rep = function (q) { return q.p.length < q.m.length; };
  var words = function (q) { return q.w.split(" "); };

  /* ---------- حفظ الإجابات على الجهاز أثناء الحل ---------- */
  var QID = (document.querySelector("script[data-quiz]") || { dataset: {} }).dataset.quiz || "quiz", KEY = "";
  function keyName() { var s = M().student; return M().mode === "preview" ? "" : "mrmas-qd:" + QID + ":" + (M().mode === "student" ? (s && s.att) || "" : "guest"); }
  function save() { if (!KEY) return; try { localStorage.setItem(KEY, JSON.stringify({ n: N, at: Date.now(), A: A, H: H, F: F, O: O, T: T, cur: cur, name: name, sec: sec })); } catch (e) {} }
  function load() { if (!KEY) return null; try { var d = JSON.parse(localStorage.getItem(KEY)); return d && d.n === N && Date.now() - d.at < 7 * 864e5 && d.A.length === N ? d : null; } catch (e) { return null; } }
  function wipe() { if (KEY) try { localStorage.removeItem(KEY); } catch (e) {} }

  /* ---------- البدء ---------- */
  function fresh() {
    O = Q.map(function (q) { return mix(ids(q.t === "mc" ? q.o : q.t === "mt" ? q.m : q.t === "fb" ? q.b : [])); });
    A = Q.map(function (q) { return q.t === "mc" ? null : q.t === "ck" ? [] : q.t === "mt" ? q.m.map(function () { return null; }) : q.s.split("_").slice(1).map(function () { return null; }); });
    H = Q.map(function () { return false; }); F = Q.map(function () { return false; }); T = Q.map(function () { return 0; }); cur = 0;
  }
  function begin(d) {
    if (d) { A = d.A; H = d.H; F = d.F; O = d.O; T = d.T || Q.map(function () { return 0; }); cur = Math.min(d.cur || 0, N - 1); } else fresh();
    B = T.slice();
    $("#s0").hidden = true; $("#ld").hidden = true; $("#s1").hidden = false; view = "q"; enter(); save();
  }
  function go() {
    if (sys() && M().student) { name = M().student.name; sec = M().student.section || ""; }
    else { name = $("#nm").value.trim(); sec = $("#sc").value.trim(); if (!name || !sec) { $("#err").hidden = false; (name ? $("#sc") : $("#nm")).focus(); return; } }
    KEY = keyName(); if (/:$/.test(KEY)) KEY = "";
    var d = load(), any = d && d.A.some(function (a) { return a && (!Array.isArray(a) || a.some(function (x) { return x !== null; })); });
    if (!any) return begin();
    if (M().mode === "student") return begin(d);
    // جهاز قد يستعمله أكثر من طالب: يُسأل قبل استعادة حل سابق دون حساب
    $("#s0").hidden = true; $("#ld").hidden = true; $("#s1").hidden = false;
    $("#s1").innerHTML = '<h1>على هذا الجهاز حلّ لم يكتمل</h1><p class="sub">هل تكمله من حيث توقف؟</p><div class="ctr"><button class="btn g" id="rs">متابعة الحل السابق</button><button class="btn l" id="nw">البدء من جديد</button></div>';
    $("#rs").onclick = function () { begin(d); }; $("#nw").onclick = function () { wipe(); begin(); };
  }
  function onMode(m) { if (started) return; if (["student", "guest", "preview"].indexOf(m) > -1) { started = true; go(); } else if (m === "free") first(); }
  function first() { started = true; $("#ld").hidden = true; $("#s0").hidden = false; }
  addEventListener("mrmas:mode", function (e) { onMode(e.detail); });
  setTimeout(function () { if (window.MRMAS && M().mode !== "loading") onMode(M().mode); }, 0);
  setTimeout(function () { if (!started) first(); }, 8000);
  window.mrmasCollect = function () { return fin(true); };
  $("#st").onclick = go;

  /* ---------- حالة السؤال: 0 بلا إجابة، 1 ناقص، 2 مكتمل ---------- */
  function state(i) { var a = A[i], q = Q[i], n; if (q.t === "mc") return a === null ? 0 : 2; if (q.t === "ck") return a.length ? 2 : 0; n = a.filter(function (x) { return x !== null; }).length; return !n ? 0 : n === a.length ? 2 : 1; }
  function missing() { return ids(Q).filter(function (i) { return state(i) < 2; }); }

  /* ---------- شريط الوقت: ينبّه ولا يؤثر في الدرجة ----------
     QUIZ.pace = { mc, ck, fb, mt: ثواني كل لون، stop: "answer" أو "next"، resume: يتابع عند العودة، last: رسالة اللون الأخير، times: الزمن في النتيجة } */
  var PC = C.pace, clock = 0, tick = 0;
  function paceHTML() { return PC ? '<div class="pc" aria-hidden="true"><i id="pci"></i></div><p class="pt" id="pct"></p>' : '<div class="bar"><i style="width:' + (cur + 1) / N * 100 + '%"></i></div>'; }
  function paintPace() {
    var el = $("#pci"); if (!el) return;
    var u = PC[Q[cur].t] || 20, b = B[cur], k = Math.min(3, Math.floor(b / u)), hue = Math.round(150 * (1 - Math.min(1, b / (3 * u)))), tx = ["وقت مناسب", "ما زال الوقت كافيًا", "اقتربت نهاية الوقت المقترح", PC.last && state(cur) < 2 && !F[cur] ? t("طال الوقت. علّم السؤال وعد إليه لاحقًا.", "طال الوقت. علّمي السؤال وعودي إليه لاحقًا.") : "وقت أطول من المقترح"][k];
    el.style.width = Math.min(100, b / (4 * u) * 100) + "%"; el.style.setProperty("--h", hue);
    var p = $("#pct"); if (p.textContent !== tx) { p.textContent = tx; p.classList.toggle("lt", k === 3); }
  }
  setInterval(function () {
    var now = Date.now(), d = Math.min(1, (now - clock) / 1000); clock = now;
    if (!PC || !A || done || view !== "q" || document.hidden || !$("#pci")) return;
    if (PC.stop === "answer" && state(cur) === 2) return paintPace();
    T[cur] += d; B[cur] += d; paintPace(); if (++tick % 20 === 0) save();
  }, 250);
  function secs(v) { v = Math.round(v); var m = Math.floor(v / 60), x = v % 60; return (m ? m + " د" + (x ? " و" : "") : "") + (x || !m ? x + " ث" : ""); }

  /* ---------- رسم السؤال ---------- */
  function how(q) {
    if (q.t === "mc") return t("اختر إجابة واحدة.", "اختاري إجابة واحدة.");
    if (q.t === "ck") return t("المس الكلمة المطلوبة في الجملة.", "المسي الكلمة المطلوبة في الجملة.");
    if (q.t === "fb") return t("المس الكلمة لتنتقل إلى الفراغ. ولإزالتها المس الفراغ.", "المسي الكلمة لتنتقل إلى الفراغ. ولإزالتها المسي الفراغ.");
    return t("المس الكلمة، ثم المس ما يناسبها من الأسفل.", "المسي الكلمة، ثم المسي ما يناسبها من الأسفل.") + (rep(q) ? " وقد يتكرر الاختيار." : "");
  }
  function btn(cls, act, k, html, on, lab) { return '<button type="button" class="' + cls + (on ? " on" : "") + '" data-a="' + act + '" data-k="' + k + '"' + (on === undefined ? "" : ' aria-pressed="' + !!on + '"') + (lab ? ' aria-label="' + esc(lab) + '"' : "") + ">" + html + "</button>"; }
  function body(q, a, o) {
    if (q.t === "mc") return o.map(function (k) { return btn("o", "mc", k, "<span>" + q.o[k] + "</span>", a === q.o[k]); }).join("");
    if (q.t === "ck") return '<div class="sent">' + words(q).map(function (w, k) { return btn("w", "ck", k, w, a.indexOf(k) > -1); }).join("") + (q.z || "") + "</div>";
    if (q.t === "fb") {
      var nx = a.indexOf(null), P = q.s.split("_");
      return '<div class="sent">' + P.map(function (s, k) { return s + (k < P.length - 1 ? '<button type="button" class="bl' + (a[k] ? " f" : k === nx ? " cu" : "") + '" data-a="un" data-k="' + k + '" aria-label="الفراغ ' + (k + 1) + (a[k] ? "، فيه " + a[k] : "، خالٍ") + '">' + (a[k] || "&nbsp;") + "</button>" : ""); }).join("") + '</div><div class="bk">' + o.filter(function (k) { return a.indexOf(q.b[k]) < 0; }).map(function (k) { return btn("chip", "fb", k, q.b[k]); }).join("") + "</div>";
    }
    return o.map(function (k) { var v = a[k]; return '<button type="button" class="mrow' + (v ? " f" : "") + (k === sel ? " cu" : "") + '" data-a="row" data-k="' + k + '" aria-pressed="' + (k === sel) + '"><b>' + q.m[k][0] + "</b><span>" + (v || (k === sel ? t("اختر من الأسفل", "اختاري من الأسفل") : "…")) + "</span></button>"; }).join("") +
      '<div class="bk">' + q.p.map(function (p, k) { return btn("chip" + (!rep(q) && a.indexOf(p) > -1 && a[sel] !== p ? " us" : ""), "mt", k, p, a[sel] === p); }).join("") + "</div>";
  }
  function mapHTML() {
    return '<div class="map" role="group" aria-label="كل الأسئلة">' + ids(Q).map(function (i) { var s = state(i); return '<button type="button" class="s' + s + (i === cur && view === "q" ? " cu" : "") + (F[i] ? " fl" : "") + '" data-a="to" data-k="' + i + '" aria-label="السؤال ' + (i + 1) + "، " + ["بلا إجابة", "إجابة ناقصة", "مجاب"][s] + (F[i] ? "، معلَّم للمراجعة" : "") + '">' + (i + 1) + "</button>"; }).join("") +
      '</div><p class="lg"><span><i class="a"></i>مجاب</span><span><i class="b"></i>إجابة ناقصة</span><span><i></i>بلا إجابة</span><span><i class="c"></i>معلَّم للمراجعة</span></p>';
  }
  function draw() {
    var el = document.activeElement, fk = el && el.dataset && el.dataset.a ? '[data-a="' + el.dataset.a + '"][data-k="' + el.dataset.k + '"]' : "";
    view === "q" ? drawQ() : drawEnd();
    if (fk && $("#s1 " + fk)) $("#s1 " + fk).focus({ preventScroll: true });
  }
  function drawQ() {
    var q = Q[cur], h = '<div class="hd"><b>السؤال ' + (cur + 1) + " من " + N + '</b><button type="button" class="sm" data-a="map" data-k="0" aria-expanded="' + open + '">كل الأسئلة</button></div>' + paceHTML();
    if (open) h += '<div class="pan">' + mapHTML() + "</div>";
    h += '<p class="ins">' + (q.k ? "<b>" + q.k + "</b> – " : "") + how(q) + '</p><p class="q" id="qt" tabindex="-1">' + q.q + "</p>" + body(q, A[cur], O[cur]);
    if (H[cur]) h += '<div class="hint"><b>تلميح:</b> ' + q.h + "</div>";
    else if (ask) h += '<div class="hint" role="alert">يُخصم ربع علامة. ' + t("أتريد فتح التلميح؟", "أتريدين فتح التلميح؟") + '<div class="ctr"><button type="button" class="sm" data-a="hy" data-k="0">افتح التلميح</button><button type="button" class="sm" data-a="hn" data-k="0">إلغاء</button></div></div>'.replace("افتح التلميح", t("افتح التلميح", "افتحي التلميح"));
    h += '<div class="tl">' + (q.h && !H[cur] && !ask ? '<button type="button" class="sm" data-a="hint" data-k="0">تلميح</button>' : "") + '<button type="button" class="sm" data-a="flag" data-k="0" aria-pressed="' + F[cur] + '">' + (F[cur] ? "✓ معلَّم للمراجعة" : "أعود إليه لاحقًا") + "</button></div>";
    h += '<div class="nav"><button type="button" class="btn l" data-a="pv" data-k="0" aria-disabled="' + !cur + '">السابق</button><button type="button" class="btn" data-a="nx" data-k="0">' + (cur === N - 1 ? "مراجعة وتسليم" : "التالي") + "</button></div>";
    $("#s1").innerHTML = h; if (PC) paintPace();
  }
  function drawEnd() {
    var m = missing(), f = ids(Q).filter(function (i) { return F[i]; });
    $("#s1").innerHTML = '<h1 id="qt" tabindex="-1">قبل التسليم</h1><p class="sub">' + (m.length ? "المجاب " + (N - m.length) + " من " + N + ". " + t("أكمل الأسئلة الناقصة لتتمكن من التسليم.", "أكملي الأسئلة الناقصة لتتمكني من التسليم.") : t("أجبت", "أجبتِ") + " عن الأسئلة كلها." + (f.length ? " وبقي " + (f.length === 1 ? "سؤال معلَّم" : f.length === 2 ? "سؤالان معلَّمان" : f.length <= 10 ? f.length + " أسئلة معلَّمة" : f.length + " سؤالًا معلَّمًا") + " للمراجعة." : "")) + '</p><div class="pan">' + mapHTML() + '</div><p class="ins">' + t("المس رقم السؤال لتعود إليه.", "المسي رقم السؤال لتعودي إليه.") + '</p><p class="no" role="alert">' + warn + '</p><div class="nav"><button type="button" class="btn l" data-a="bk" data-k="0">العودة</button><button type="button" class="btn g" data-a="sub" data-k="0">' + t("سلّم الآن", "سلّمي الآن") + "</button></div>";
  }
  function enter() { if (PC && !PC.resume && view === "q") B[cur] = 0; ask = false; open = false; warn = ""; if (view === "q" && Q[cur].t === "mt") { var n = O[cur].filter(function (k) { return A[cur][k] === null; })[0]; sel = n === undefined ? O[cur][0] : n; } draw(); scrollTo(0, 0); var e = $("#qt"); if (e) e.focus({ preventScroll: true }); }
  $("#s1").addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-a]"); if (!b || done) return;
    var k = +b.dataset.k, q = Q[cur], a = A[cur], x = b.dataset.a, mv = true;
    if (x === "mc") A[cur] = q.o[k];
    else if (x === "ck") A[cur] = a.indexOf(k) > -1 ? a.filter(function (i) { return i !== k; }) : q.one ? [k] : a.concat(k);
    else if (x === "fb") { var n = a.indexOf(null); if (n < 0) return; a[n] = q.b[k]; }
    else if (x === "un") a[k] = null;
    else if (x === "row") sel = k;
    else if (x === "mt") {
      if (a[sel] === q.p[k]) a[sel] = null;
      else { if (!rep(q)) a.forEach(function (v, i) { if (v === q.p[k]) a[i] = null; }); a[sel] = q.p[k]; var w = O[cur], s = w.indexOf(sel), r = w.slice(s + 1).concat(w.slice(0, s)).filter(function (i) { return a[i] === null; })[0]; if (r !== undefined) sel = r; }
    }
    else if (x === "map") open = !open;
    else if (x === "hint") ask = true; else if (x === "hn") ask = false; else if (x === "hy") { H[cur] = true; ask = false; }
    else if (x === "flag") F[cur] = !F[cur];
    else if (x === "sub") { var m = missing(); if (m.length) { warn = "لم تكتمل " + (m.length === 1 ? "إجابة السؤال " : "إجابات الأسئلة ") + m.map(function (i) { return i + 1; }).join("، ") + "."; draw(); } else fin(false); return; }
    else {
      mv = false;
      if (x === "pv") { if (!cur) return; cur--; } else if (x === "nx") { if (cur === N - 1) view = "end"; else cur++; } else if (x === "to") { cur = k; view = "q"; } else if (x === "bk") view = "q";
    }
    save(); mv ? draw() : enter();
  });

  /* ---------- التسليم والنتيجة ---------- */
  function show(q, v) {
    if (q.t === "mc") return v === null || v === undefined ? "بلا إجابة" : v;
    if (q.t === "ck") return v && v.length ? v.map(function (i) { return words(q)[i]; }).join("، ") : "بلا إجابة";
    if (q.t === "fb") return v.map(function (x) { return x || "…"; }).join(" ، ");
    return q.m.map(function (m, i) { return m[0] + ": " + (v[i] || "…"); }).join("<br>");
  }
  function r2(v) { return +v.toFixed(2); }
  async function fin(timer) {
    if (done) return null;
    if (!M().grade) { if (!timer) { warn = "تعذّر تحميل التصحيح. إجاباتك محفوظة على هذا الجهاز. تأكد من الإنترنت ثم حدّث الصفحة.".replace("تأكد", t("تأكد", "تأكدي")).replace("حدّث", t("حدّث", "حدّثي")); view = "end"; draw(); } return null; }
    done = true;
    var G = await M().grade(A, H), S = G.s, raw = G.raw, tot = S.reduce(function (s, v) { return s + v; }, 0), p = Math.round(tot / N * 100), nh = H.filter(Boolean).length;
    wipe();
    var g = M().label ? M().label(tot / N) : "", kept = M().mode === "student", rv = !!G.keys && !(sys() && M().reveal === "score");
    var ax = C.levels.map(function (n, x) { var ix = ids(Q).filter(function (i) { return Q[i].x === x; }); return { n: n, v: ix.reduce(function (s, i) { return s + S[i]; }, 0), c: ix.length, bad: ix.filter(function (i) { return S[i] < .999; }) }; });
    var w = ax.reduce(function (a, b) { return b.v / b.c < a.v / a.c ? b : a; }), wr = w.v / w.c, wi = ax.indexOf(w);
    var txt = name + (sec ? " – " + sec : "") + "\nنتيجة " + C.title + ": " + r2(tot) + " من " + N + " (" + p + "%) – " + g + "\nالتلميحات المستخدمة: " + nh + "\n" + ax.map(function (a) { return a.n + ": " + r2(a.v) + " من " + a.c; }).join("\n");
    var h = '<img class="logo" alt="شعار MR.MAS" src="/logo.png"><h1>' + esc(name) + '</h1><p class="sub">' + esc(sec) + '</p><div class="score">' + r2(tot) + " <small>من " + N + '</small></div><p class="sub">' + p + "% – " + esc(g) + (nh ? "<br>التلميحات: " + nh + "، وخصمها " + r2(raw.reduce(function (s, v, i) { return s + v - S[i]; }, 0)) + " من العلامة" : "") + (PC && PC.times ? "<br>زمن الإجابة: " + secs(T.reduce(function (a, b) { return a + b; }, 0)) : "") + "</p>";
    if (C.top) h += '<div class="note" style="text-align:center">' + C.top + "</div>";
    h += "<h2>أداؤك في كل مستوى</h2>".replace("أداؤك", t("أداؤك", "أداؤكِ")) + ax.map(function (a) { return '<div class="ax">' + a.n + ": " + r2(a.v) + " من " + a.c + '<div class="bar"><i style="width:' + a.v / a.c * 100 + '%"></i></div></div>'; }).join("");
    h += '<div class="note"><h2>الخطوة التالية</h2>' + (wr >= .9 ? "<p>" + t(C.note[0], C.note[1]) + "</p>" : "<p><b>المستوى الأحوج إلى المراجعة: " + w.n + "</b> (" + Math.round(wr * 100) + "%)، والأسئلة: " + w.bad.map(function (i) { return i + 1; }).join("، ") + ".</p><p>" + t(C.advice[wi][0], C.advice[wi][1]) + "</p>") + "</div>";
    h += '<div class="ctr">' + (kept ? "" : '<button type="button" class="btn g" id="cp">نسخ النتيجة</button>') + '<a class="btn l" href="' + location.pathname.replace("-quiz", "") + '">العودة إلى الدرس</a></div><textarea id="ta" hidden readonly aria-label="نص النتيجة"></textarea>';
    h += rv ? "<h2>مراجعة الإجابات</h2>" + Q.map(function (q, i) {
      var s = S[i], ok = raw[i] >= .999, e = (G.ex || [])[i];
      return '<div class="rv' + (ok ? " k" : "") + '"><p class="t">' + (i + 1) + ". " + q.q + (q.t === "fb" ? "<br>" + q.s.replace(/_/g, "…") : q.t === "ck" ? "<br>" + q.w + (q.z || "") : "") + '</p><p class="mk ' + (ok ? "ok" : raw[i] > 0 ? "" : "no") + '">' + (ok ? "✔ إجابة صحيحة" : raw[i] > 0 ? "◐ صحيحة جزئيًا" : "✘ إجابة غير صحيحة") + " – العلامة " + r2(s) + " من 1" + (H[i] && raw[i] > 0 ? "، بعد خصم التلميح" : "") + (PC && PC.times ? " – الزمن " + secs(T[i]) : "") + "</p>" +
        (ok ? '<p class="y">' + t("إجابتك", "إجابتكِ") + ":<br>" + show(q, A[i]) + "</p>" : '<p class="y">' + t("إجابتك", "إجابتكِ") + ":<br>" + show(q, A[i]) + '</p><p class="r">الإجابة الصحيحة:<br>' + show(q, G.keys[i]) + "</p>") + (e ? '<p class="e"><b>السبب:</b> ' + e + "</p>" : "") + "</div>";
    }).join("") : '<p class="sub" style="margin-top:20px">' + (M().noKeys || "ستظهر الإجابات الصحيحة بعد أن يتيحها المعلم.") + "</p>";
    var who = M().student && M().student.g;
    if (C.letter) h += '<div class="note"><h2>رسالة من ' + t("معلمك", "معلمكِ") + "</h2>" + (function (L) { return Array.isArray(L) ? L[p >= 85 ? 0 : p >= 60 ? 1 : 2] : L; })(who === "f" ? C.letter.f : who === "m" ? C.letter.m : C.letter.all) + "</div>";
    $("#s1").hidden = true; var r = $("#s2"); r.hidden = false; r.innerHTML = h; scrollTo(0, 0);
    if ($("#cp")) $("#cp").onclick = function () { var ta = $("#ta"); ta.hidden = false; ta.value = txt; ta.select(); try { navigator.clipboard.writeText(txt); } catch (e) {} };
    var res = { score: r2(tot), max: N, answers: {} }; S.forEach(function (v, i) { res.answers["q" + (i + 1)] = { ok: v >= .999, s: r2(v), h: H[i] }; });
    if (!timer && M().finish) M().finish(res);
    return res;
  }
})();
