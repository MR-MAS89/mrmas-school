// يفصل الإجابات عن صفحة اختبار – MR.MAS
// التشغيل: node tools/split-quiz.mjs ar10/hal1-quiz.html <ملف المفتاح خارج المستودع>
// تبقى الأسئلة في الصفحة بخيارات مخلوطة، ويُكتب المفتاح في ملف يستورده مدير الموقع من نافذة الاختبار. لا تضف ملف المفتاح إلى المستودع.
import { readFileSync, writeFileSync } from "node:fs";
import { randomInt } from "node:crypto";
import vm from "node:vm";
const [page, out] = process.argv.slice(2);
if (!page || !out) throw new Error("node tools/split-quiz.mjs <page> <key-file>");
let html = readFileSync(page, "utf8");
const head = html.includes("const Q=[") ? "const Q=[" : "var Q=[";
const a = html.indexOf(head), b = html.indexOf("\n];", a) + 3;
if (a < 0 || b < 3) throw new Error("لم أجد الأسئلة");
const Q = vm.runInNewContext(html.slice(a, b).replace(/^\w+ Q=/, "Q=") + ";Q", { Q: null });
const mix = l => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = randomInt(i + 1); [l[i], l[j]] = [l[j], l[i]]; } return l; };
const other = l => { let m; do m = mix(l); while (l.length > 1 && m.join() === l.join()); return m; };
const key = [], pub = Q.map(q => {
  const p = { ...q };
  // الشكل القديم (arud، hal): الإجابة رقم الخيار أو نص التقطيع، ومعها شرح يذهب إلى المفتاح
  if (!q.t || q.t === "b") {
    if (q.t === "b") key.push({ t: "od", a: q.a, e: q.e });
    else { key.push({ t: "mc", a: q.o[q.a], e: q.e }); if (!q.fx && !q.tf) p.o = mix(q.o); }
    delete p.a; delete p.e; return p;
  }
  if (q.t === "mc") { key.push({ t: "mc", a: q.o[0] }); p.o = mix(q.o); }
  else if (q.t === "tf") { key.push({ t: "tf", a: q.a }); delete p.a; }
  else if (q.t === "ck") { key.push({ t: "ck", a: q.a }); delete p.a; }
  else if (q.t === "mt") { key.push({ t: "mt", a: q.m.map(m => m[1]) }); p.m = q.m.map((m, j) => [m[0], j]); p.p = mix(q.p); }
  else if (q.t === "fb") { key.push({ t: "fb", a: q.a }); p.b = mix(q.b); delete p.a; }
  else if (q.t === "od") { key.push({ t: "od", a: q.w.join(" ") }); p.w = other(q.w); }
  else throw new Error("نوع سؤال غير معروف: " + q.t);
  if (q.e) { key[key.length - 1].e = q.e; delete p.e; } // سبب الصواب يذهب إلى المفتاح
  return p;
});
html = html.slice(0, a) + head + "\n" + pub.map(q => JSON.stringify(q)).join(",\n") + "\n];" + html.slice(b);
writeFileSync(page, html);
const id = (html.match(/data-quiz="([\w-]+)"/) || [])[1];
writeFileSync(out, JSON.stringify({ quiz: id, v: 1, k: key }));
console.log(`${id}: ${key.length} سؤالًا، أنواعها: ${[...new Set(key.map(k => k.t))].join(" ")}`);
