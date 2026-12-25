/* خريطة رحلة أحمد التفاعلية: تُركَّب داخل أي صفحة درس.
   mountAhmadMap(عنصر, {base: مجلد الصور, snd: دالة تشغيل الصوت}) */
window.mountAhmadMap = (host, {base = 'assets/ahmad/', snd = () => {}} = {}) => {
const root = host.attachShadow({mode: 'open'});
base = new URL(base, document.baseURI).href;
root.innerHTML = `<style>:host{display:block;container:trip/inline-size;font:500 17px/1.7 Cairo,Tahoma,"Segoe UI",sans-serif;direction:rtl;margin:12px 0}
*{box-sizing:border-box;min-width:0}[hidden]{display:none!important}p{margin:0}:focus-visible{outline:3px solid #f0b92e;outline-offset:2px}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}
#game{position:relative;border-radius:16px;overflow:hidden;background:#0b2a5b;color:#0b2a5b}
#map{position:relative;overflow:hidden;background:#a69a6c;user-select:none;-webkit-user-select:none}
#map.draw{cursor:crosshair}#map.walk{cursor:pointer}
#map img{position:absolute;left:0;top:0;max-width:none;transition:opacity .5s;pointer-events:none}
#ov{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.lb{position:absolute;left:0;top:0;white-space:nowrap;font-weight:800;font-size:15px;line-height:1.55;color:#0b2a5b;background:#fff;border-radius:8px;padding:0 9px;pointer-events:none}
.lb.o{background:#b84a00;color:#fff}.lb.b{background:#1557c0;color:#fff;font-size:17px}.lb.goal{background:#ffd257}
.lb::after{content:"";position:absolute;left:50%;top:100%;margin-left:-5px;border:5px solid transparent;border-top-color:inherit}.lb.pl::after{border-top-color:#fff}.lb.goal::after{border-top-color:#ffd257}.lb.o::after,.lb.b::after{display:none}
#ah{position:absolute;left:0;top:0;width:var(--z);height:var(--z);padding:0;border:0;background:url(${base}ahmad.webp) 0 0/900% 400%;filter:drop-shadow(0 0 1.5px #fff) drop-shadow(0 0 1.5px #fff);pointer-events:none;cursor:grab;--z:138px;-webkit-tap-highlight-color:transparent}
#ah:active{cursor:grabbing}#ah i{position:absolute;left:calc(43.2% - 33px);top:14%;width:66px;height:70%;border-radius:22px;pointer-events:auto;touch-action:pan-y}#map.draw #ah i{cursor:crosshair}
@media(pointer:coarse){#map.walk #ah i,#map.free #ah i,#map.draw #ah i{background:#ffffff1f;box-shadow:0 0 0 3px #fff}#map.draw #st{background:#ffffff33;box-shadow:0 0 0 3px #fff}#game.held #ah i,#game.held.dr #st{background:#ffd25766;box-shadow:0 0 0 3px #ffd257}}
#game.held #map::after{content:"";position:absolute;inset:0;box-shadow:inset 0 0 0 5px #ffd257;pointer-events:none}
#st{position:absolute;left:0;top:0;width:56px;height:56px;border:0;padding:0;border-radius:50%;background:none;pointer-events:none;touch-action:pan-y}#map.draw #st{pointer-events:auto}
.hud{display:flex;gap:10px;pointer-events:none}
.hud .c{font:700 16px/1.4 Cairo,Tahoma,sans-serif;text-align:start;border:3px solid transparent;border-radius:14px;background:#fff;padding:6px 16px 8px;width:190px;min-height:98px;box-shadow:0 2px 10px #0005}
.hud .c strong{display:block;font-size:30px;font-weight:800;line-height:1.3}.hud .c small{display:block;font-size:15px;min-height:1.4em}.hud .c svg{width:40px;height:12px;vertical-align:middle;margin-inline-end:8px}
#cd{color:#a84300}#cr{color:#1557c0}#hand{position:absolute;left:0;top:0;width:58px;height:58px;pointer-events:none;filter:drop-shadow(0 2px 3px #0008)}
.lb.me{background:#ffd257;font-size:16px}.lb.me::after{border-top-color:#ffd257}.lb.tip{background:#0b2a5b;color:#fff}.lb.tip::after{border-top-color:#0b2a5b}
#ask{position:absolute;inset:0;background:#06183aa6;display:grid;place-content:center;justify-items:center;gap:14px;padding:14px;text-align:center}
#ask p{background:#fff;color:#0b2a5b;border-radius:14px;padding:10px 18px;font-size:20px;font-weight:800;line-height:1.6;max-width:520px}
#ask div{display:grid;grid-template-columns:1fr 1fr;gap:12px;width:min(440px,100%)}#ask button{font:800 23px/1.4 Cairo,Tahoma,sans-serif;min-height:84px;border:3px solid #fff;border-radius:16px;color:#fff;cursor:pointer}
#pa{background:#b84a00}#pb{background:#1557c0}#ask button:disabled{opacity:.4;cursor:default}#ask button.ok{background:#1d7a43}#ask p.no{background:#97201a;color:#fff}
#nx{animation:pk 1.5s infinite}@keyframes pk{50%{box-shadow:0 0 0 7px #ffd25766}}
#tools{display:flex;gap:8px;align-items:center}#tools button{font:700 15px/1.4 Cairo,Tahoma,sans-serif;min-height:44px;border:0;border-radius:12px;background:#fff;color:#0b2a5b;padding:4px 14px;cursor:pointer}
#cmp{width:46px;height:46px;flex:none}
#say{background:#0b2a5b;color:#fff;padding:12px 18px;display:flex;align-items:center;gap:8px 18px;flex-wrap:wrap}
#say p{flex:1 1 260px;font-size:19px;font-weight:700;line-height:1.6}#say.ok{background:#14602f}#say.no{background:#97201a}
#nx{font:800 18px/1.4 Cairo,Tahoma,sans-serif;min-height:48px;border:0;border-radius:12px;background:#f0b92e;color:#1a1a1a;padding:6px 26px;cursor:pointer}
#pg{display:flex;gap:6px}#pg i{width:12px;height:12px;border-radius:50%;background:#ffffff4d}#pg i.on{background:#f0b92e}
.pulse{animation:pu 1.3s infinite;transform-box:fill-box;transform-origin:center}@keyframes pu{0%{transform:scale(.6);opacity:1}100%{transform:scale(1.9);opacity:0}}
@container trip (min-width:850px){#game{display:grid;grid-template-columns:minmax(0,1fr) 330px;grid-template-rows:auto 1fr auto;height:var(--gh,min(76vh,56cqw));min-height:470px}#map{grid-column:2;grid-row:1/-1;height:100%}#game{grid-template-columns:330px minmax(0,1fr)}.hud,#say,#tools{grid-column:1}.hud{grid-row:1}#say{grid-row:2;align-self:start}#tools{grid-row:3}.hud{padding:14px 14px 6px}.hud .c small{min-height:2.8em}.hud .c{flex:1;width:auto;padding:6px 12px 8px;box-shadow:none}.hud .c strong{font-size:27px}#say{flex-direction:column;align-items:stretch;align-content:start;flex-wrap:nowrap;margin:8px 14px;border-radius:14px;padding:14px 16px;gap:14px}#say p{flex:none;font-size:20px}#say.ok,#say.no{align-self:start}#tools{padding:6px 14px 14px;flex-wrap:wrap}#cmp{margin-inline-start:auto}}
@container trip (max-width:849.9px){#game{display:flex;flex-direction:column}#map{height:clamp(300px,96cqw,min(56vh,470px));order:2}.hud{order:1;padding:8px;gap:8px}.hud .c{flex:1;width:auto;min-height:86px;padding:3px 12px 5px;box-shadow:none}.hud .c strong{font-size:25px}#say{order:3;padding:12px 14px;min-height:112px}#say p{font-size:17px}#tools{order:4;padding:0 14px 12px}#fs{display:none}#ah{--z:112px}.lb{font-size:13px;padding:0 7px}.lb.b{font-size:15px}#ask p{font-size:17px;padding:8px 14px}#ask button{font-size:20px;min-height:72px}#hand{width:50px;height:50px}#cmp{margin-inline-start:auto}}
#game:fullscreen{border-radius:0}
@container trip (min-width:600px) and (max-width:849.9px){#game{display:grid;grid-template-columns:minmax(0,1fr) 330px}#say{grid-area:1/1;min-height:112px;padding:10px 16px;gap:6px 14px;align-content:center}#say p{line-height:1.5}#nx{min-height:44px}.hud{grid-area:1/2}#map{grid-area:2/1/3/3;height:min(64cqw,58vh);min-height:330px}#tools{grid-area:3/1/4/3;padding:10px 14px}}#game:fullscreen{height:100vh}
</style><div id="game">
<div id="map" role="group" aria-label="خريطة حيّ أحمد: المنزل، ومتجر الحاسوب شرقه، ومتجر الحلويات شمال متجر الحاسوب، والمكتبة غرب متجر الحلويات"><img id="im" src="${base}tilt.webp" alt="" draggable="false"><svg id="ov" aria-hidden="true"></svg><button id="st" aria-label="نقطة البداية عند المنزل"></button><button id="ah" role="slider" aria-label="أحمد على الطريق" aria-valuemin="0" aria-valuemax="5" aria-valuenow="0"><i></i></button><svg id="hand" viewBox="0 0 58 58" aria-hidden="true" hidden><path d="M20 8a5 5 0 0 1 10 0v17l3-1a4.5 4.5 0 0 1 6 2 4.500 4.500 0 0 1 6 2.500 4.300 4.300 0 0 1 6 4V42c0 8-6 14-14 14h-5c-5 0-8-2-11-6L9.500 36.500a4.600 4.600 0 0 1 7-6L20 34z" fill="#fff" stroke="#0b2a5b" stroke-width="3" stroke-linejoin="round"/></svg>
<div id="ask" hidden><p id="aq" aria-live="polite"></p><div><button id="pa">المسافة</button><button id="pb">الإزاحة</button></div></div></div>
<div class="hud" id="hud"><div class="c" id="cd"><svg aria-hidden="true"><path d="M0 6h40" stroke="currentColor" stroke-width="4" stroke-dasharray="8 5"/></svg>المسافة<strong id="d">صفر</strong><small></small></div><div class="c" id="cr"><svg aria-hidden="true"><path d="M40 6H8" stroke="currentColor" stroke-width="4"/><path d="M0 6l11-6v12z" fill="currentColor"/></svg>الإزاحة<strong id="r">صفر</strong><small id="rd"></small></div></div>
<div id="tools"><button id="vw">انظر من الأعلى</button><button id="fs" hidden>ملء الشاشة</button><button id="rs">من جديد</button><svg id="cmp" viewBox="0 0 46 46" role="img" aria-label="الشمال إلى الأعلى"><circle cx="23" cy="23" r="23" fill="#fff"/><path d="M23 4l6 13H17z" fill="#b3261e"/><text x="23" y="33" text-anchor="middle" font-size="12.5" font-weight="800" font-family="Cairo,Tahoma" fill="#0b2a5b">شمال</text></svg></div>
<div id="say"><p id="tx" aria-live="polite"></p><button id="nx" hidden></button><div id="pg" aria-hidden="true"><i></i><i></i><i></i><i></i></div></div>
</div>`;
const $ = i => root.getElementById(i), RM = matchMedia('(prefers-reduced-motion: reduce)').matches, NS = 'http://www.w3.org/2000/svg';
const ar = n => String(n).replace('.', '٫').replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]), f2 = n => ar(+n.toFixed(2)), km = n => n < .005 ? 'صفر' : f2(n) + ' كم';
const dir = (x, y) => { const e = Math.abs(x) > .02, n = Math.abs(y) > .02, E = x > 0 ? 'الشرق' : 'الغرب', N = y > 0 ? 'الشمال' : 'الجنوب'; if (!e && !n) return ''; if (!n) return 'باتجاه ' + E; if (!e) return 'باتجاه ' + N; return Math.abs(Math.abs(x) - Math.abs(y)) < .03 ? `باتجاه ${N} ${x > 0 ? 'الشرقي' : 'الغربي'}` : `بين ${E} و${N}`; };

/* المنظران: مواقع زوايا المربع (٢ كم × ٢ كم) داخل الصورة، ومواقع أسماء الأماكن */
const IW = 1800, IH = 1200, V = {
  tilt: {src: base + 'tilt.webp', q: [[.26007, .76066], [.71375, .76066], [.67833, .28254], [.29983, .28254]], pl: [[.247, .79], [.828, .665], [.684, .1], [.494, .1]], alt: 'انظر من الأعلى'},
  top: {src: base + 'top.webp', q: [[.30072, .77718], [.67754, .77718], [.67753, .21196], [.30073, .21196]], pl: [[.298, .885], [.756, .735], [.683, .04], [.487, .04]], alt: 'المنظر المائل'}};
let view = 'tilt', W = 1, H = 1, k = 1, ox = 0, oy = 0, h = null, hi = null;
/* إسقاط أرض الخريطة: من (شرق، شمال) بالكيلومتر إلى الشاشة وبالعكس */
const homog = q => { const [a, b, c, d] = q, s = 2, dx1 = b[0] - c[0], dx2 = d[0] - c[0], dx3 = a[0] - b[0] + c[0] - d[0], dy1 = b[1] - c[1], dy2 = d[1] - c[1], dy3 = a[1] - b[1] + c[1] - d[1], D = dx1 * dy2 - dx2 * dy1, g = (dx3 * dy2 - dx2 * dy3) / D, e = (dx1 * dy3 - dx3 * dy1) / D; return [(b[0] - a[0] + g * b[0]) / s, (d[0] - a[0] + e * d[0]) / s, a[0], (b[1] - a[1] + g * b[1]) / s, (d[1] - a[1] + e * d[1]) / s, a[1], g / s, e / s, 1]; };
const inv = m => { const [a, b, c, d, e, f, g, i, j] = m; return [e * j - f * i, c * i - b * j, b * f - c * e, f * g - d * j, a * j - c * g, c * d - a * f, d * i - e * g, b * g - a * i, a * e - b * d]; };
const ap = (m, x, y) => { const w = m[6] * x + m[7] * y + m[8]; return [(m[0] * x + m[1] * y + m[2]) / w, (m[3] * x + m[4] * y + m[5]) / w]; };
const scr = (x, y) => { const p = ap(h, x, y); return [ox + p[0] * IW * k, oy + p[1] * IH * k]; }, gnd = (px, py) => ap(hi, (px - ox) / IW / k, (py - oy) / IH / k);

/* الطريق */
const P = [[0, 0], [2, 0], [2, 2], [1, 2]], C = [0, 2, 4, 5];
const pos = s => { let i = 1; while (i < 3 && C[i] < s - 1e-9) i++; const t = (s - C[i - 1]) / (C[i] - C[i - 1]), a = P[i - 1], b = P[i]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, i]; };
const near = (x, y) => { let best = 9, s = 0; for (let i = 1; i < 4; i++) { const a = P[i - 1], b = P[i], L = C[i] - C[i - 1], ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, t = Math.max(0, Math.min(L, (x - a[0]) * ux + (y - a[1]) * uy)), d = Math.hypot(x - a[0] - ux * t, y - a[1] - uy * t); if (d < best) { best = d; s = C[i - 1] + t; } } return [s, best]; };

/* الحالة */
let step = 0, mode = '', s = 0, tgt = 0, dist = 0, goal = 0, known = true, arr = null, ghost = null, line = null, tapA = null, miss = 0, face = 0, wk = 0, raf = 0, last = 0, hint = false, done = 0, pid = null;
const lab = (t, c) => { const e = document.createElement('span'); e.className = 'lb ' + c; e.textContent = t; e.setAttribute('aria-hidden', 'true'); $('map').insertBefore(e, $('st')); return e; };
const PL = ['المنزل', 'متجر الحاسوب', 'متجر الحلويات', 'المكتبة'].map(t => lab(t, 'pl')), LG = ['٢ كم', '٢ كم', '١ كم'].map(t => lab(t, 'o')), LA = lab('', 'b'), LM = lab('اسحبني', 'me'), T1 = lab('ابدأ من هنا', 'tip'), T2 = lab('وانتهِ هنا', 'tip');
const LGP = [[1, -.17], [2.2, 1], [1.5, 1.83]];
const put = (e, x, y, dy = -50) => { const w = e.offsetWidth / 2 + 4; e.style.transform = `translate(${Math.max(w, Math.min(W - w, x))}px,${Math.max(18, y)}px) translate(-50%,${dy}%)`; };
const svgArrow = (x1, y1, x2, y2, c, w, op = 1, da = '') => { const L = Math.hypot(x2 - x1, y2 - y1); if (L < 6) return ''; const a = (x2 - x1) / L, b = (y2 - y1) / L, q = Math.min(w * 3.4, L * .6), bx = x2 - a * q, by = y2 - b * q, hw = w * 1.65; const g = (cc, e) => `<path d="M${x1} ${y1}L${bx} ${by}" stroke="${cc}" stroke-width="${w + e}" ${da ? `stroke-dasharray="${da}"` : 'stroke-linecap="round"'}/><path d="M${x2} ${y2}L${bx - b * hw} ${by + a * hw}L${bx + b * hw} ${by - a * hw}z" fill="${cc}" stroke="${cc}" stroke-width="${e}" stroke-linejoin="round"/>`; return `<g opacity="${op}">${g('#fff', 5)}${g(c, 0)}</g>`; };
const quad = (a, b, hw) => { const p = pos(a), q = pos(b); if (p[2] !== q[2]) return ''; const i = p[2], L = C[i] - C[i - 1], ux = (P[i][0] - P[i - 1][0]) / L, uy = (P[i][1] - P[i - 1][1]) / L; return 'M' + [[p, 1], [q, 1], [q, -1], [p, -1]].map(([z, sg]) => scr(z[0] - uy * hw * sg, z[1] + ux * hw * sg).map(n => n.toFixed(1)).join(' ')).join('L') + 'z'; };
let far = 0; // أبعد نقطة وصلها على الطريق
const draw = () => {
  const [x, y] = pos(s), [ax, ay] = scr(x, y), [hx, hy] = scr(0, 0), big = W > 700, w = big ? 9 : 6.5; let g = '', t = '';
  for (let a = 0; a < far - .004; a += .1) for (const c of [Math.min(a + .062, far)]) t += quad(a + 1e-4, c, big ? .034 : .042);
  g += `<path d="${t}" fill="#ff7a1a" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/>`;
  if (mode === 'walk' && goal !== s) { const [gx, gy] = scr(...pos(goal)); g += `<ellipse cx="${gx}" cy="${gy}" rx="30" ry="23" fill="#ffd25799" stroke="#fff" stroke-width="3"/><ellipse class="pulse" cx="${gx}" cy="${gy}" rx="30" ry="23" fill="none" stroke="#ffd257" stroke-width="5"/>`; }
  if (mode === 'draw' && (hint || line)) [[hx, hy], [ax, ay]].forEach(([px, py], i) => { const on = line && Math.hypot(line[i * 2] - px, line[i * 2 + 1] - py) < 1; g += `<circle ${on ? '' : 'class="pulse"'} cx="${px}" cy="${py}" r="${on ? 20 : 24}" fill="${on ? '#3fd07a88' : 'none'}" stroke="${on ? '#3fd07a' : '#ffd257'}" stroke-width="6"/>`; });
  const path2 = guide(); if (hint && path2) g += `<path d="M${path2.map(p => p.map(n => n.toFixed(1)).join(' ')).join('L')}" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="3 13" stroke-linecap="round"/>`;
  if (ghost) g += svgArrow(hx, hy, ...scr(...ghost), '#1557c0', w * .8, .45, '10 8');
  if (arr) g += svgArrow(hx, hy, ...scr(arr[0], arr[1]), '#1557c0', w);
  if (line) g += svgArrow(...line, '#1557c0', w * .85, .9);
  g += `<circle cx="${hx}" cy="${hy}" r="${big ? 11 : 9}" fill="#0b2a5b" stroke="#fff" stroke-width="3"/>`;
  if (tapA) g += `<circle cx="${tapA[0]}" cy="${tapA[1]}" r="9" fill="#1557c0" stroke="#fff" stroke-width="3"/>`;
  $('ov').innerHTML = g;
  const z = $('ah').offsetWidth, fr = wk ? 1 + Math.floor(wk * 9) % 8 : 0; $('ah').style.transform = `translate(${ax - z * .432}px,${ay - z * .753}px)`; $('ah').style.backgroundPosition = `${fr * 12.5}% ${face * 100 / 3}%`;
  $('st').style.transform = `translate(${hx - 28}px,${hy - 28}px)`;
  V[view].pl.forEach((p, i) => { put(PL[i], ox + p[0] * IW * k, oy + p[1] * IH * k); PL[i].classList.toggle('goal', mode === 'walk' && C[i] === goal); });
  LG.forEach((e, i) => { e.hidden = done <= i || step > 2; put(e, ...scr(...LGP[i])); });
  LA.hidden = !(arr && known); if (arr) { const L = Math.hypot(arr[0], arr[1]); LA.hidden ||= L < .25; LA.textContent = km(L); const [mx, my] = scr(arr[0] / 2, arr[1] / 2), n = arr[1] < .02 ? [0, -30] : [-46, -16]; put(LA, mx + n[0], my + n[1]); }
  LM.hidden = mode !== 'walk' || wk > 0 || tgt !== s; put(LM, ax, ay - z * .7, -100);
  T1.hidden = T2.hidden = !(mode === 'draw' && hint && !line); put(T1, hx, hy - 26, -100); put(T2, ax, ay - z * .7, -100);
  $('d').textContent = km(dist); $('r').textContent = known ? km(arr ? Math.hypot(arr[0], arr[1]) : 0) : '؟'; $('rd').textContent = known ? (arr ? dir(arr[0], arr[1]) || (dist > .1 ? 'عاد إلى نقطة البداية' : '') : '') : '';
  $('ah').setAttribute('aria-valuenow', s.toFixed(2)); $('ah').setAttribute('aria-valuetext', 'المسافة ' + km(dist));
};
/* المسار الذي تتحرك عليه اليد المرشدة */
const guide = () => { if (mode === 'draw') return [scr(0, 0), scr(...pos(s))]; if (mode !== 'walk' || goal === s) return null; const o = [], n = 24; for (let i = 0; i <= n; i++) o.push(scr(...pos(s + (goal - s) * i / n))); return o; };
let ha = null, idle = 0;
const showHint = () => { hint = true; draw(); const p = guide(), e = $('hand'); if (!p) return; ha?.cancel(); e.removeAttribute('hidden'); const f = p.map(q => `translate(${q[0] - 22}px,${q[1] - 4}px)`), n = f.length;
  if (RM) { e.style.transform = f[0]; return; }
  ha = e.animate([{transform: f[0] + ' scale(1.25)', opacity: 0, offset: 0}, {transform: f[0], opacity: 1, offset: .12}, ...f.map((t, i) => ({transform: t, opacity: 1, offset: .18 + .62 * i / (n - 1)})), {transform: f[n - 1] + ' scale(1.25)', opacity: 0, offset: .95}, {transform: f[n - 1], opacity: 0, offset: 1}], {duration: mode === 'draw' ? 2300 : 3000, iterations: Infinity}); };
const hideHint = () => { hint = false; ha?.cancel(); ha = null; $('hand').setAttribute('hidden', ''); clearTimeout(idle); };
const later = ms => { clearTimeout(idle); idle = setTimeout(() => { if ((mode === 'walk' || mode === 'draw') && pid === null && tgt === s) showHint(); }, ms); };
const size = () => { const m = $('map'); W = m.clientWidth; H = m.clientHeight; k = Math.max(W / IW, H / IH); ox = Math.min(0, Math.max(W - IW * k, W / 2 - .525 * IW * k)); oy = (H - IH * k) / 2; Object.assign($('im').style, {width: IW * k + 'px', height: IH * k + 'px', transform: `translate(${ox}px,${oy}px)`}); h = homog(V[view].q); hi = inv(h); draw(); if (hint) showHint(); };

/* المشي: أحمد يلحق بالإصبع على الطريق بسرعة محدودة */
const tick = now => {
  raf = 0; const dt = Math.min(.05, last ? (now - last) / 1000 : .016); last = now; const df = tgt - s;
  if (Math.abs(df) > 1e-6) {
    const v = Math.min(Math.abs(df), 1.05 * dt), a = pos(s), n = s + Math.sign(df) * v; s = Math.abs(tgt - n) < 1e-6 ? tgt : n; dist += v; far = Math.max(far, s); { const q = Math.floor(wk * 2.6); wk += dt; if (Math.floor(wk * 2.6) !== q) snd('step'); }
    const b = pos(s), dx = b[0] - a[0], dy = b[1] - a[1]; face = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 2) : dy > 0 ? 1 : 3;
    if (step > 2) arr = [b[0], b[1]]; draw(); kick();
  } else { wk = 0; last = 0; draw(); if (mode === 'walk' && s === goal) arrive(); else if (mode === 'walk') later(4000); }
};
const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
const aim = (x, y, fx, fy) => { let [t, d] = near(...gnd(x, y)); if (d > .75) return; if (Math.abs(t - goal) < .2) t = goal; if (fx !== undefined && mode === 'walk' && Math.abs(goal - s) < 1) { const g = scr(...pos(goal)); if (Math.hypot(fx - g[0], fy - g[1]) < 34) t = goal; } if (step < 3) t = Math.max(tgt, Math.min(goal, t)); if (Math.abs(t - tgt) < .02 && t !== goal) return; tgt = t; kick(); };

/* الخطوات */
const say = (t, c = '') => { $('tx').textContent = t; $('say').className = c; };
const btn = (t, f) => { $('nx').hidden = !t; $('nx').textContent = t || ''; $('nx').onclick = f; };
const set = m => { hideHint(); mode = m; $('map').className = m === 'draw' ? 'draw' : m === 'walk' || m === 'free' ? 'walk' : ''; $('ask').hidden = m !== 'pick'; $('st').tabIndex = m === 'draw' ? 0 : -1; };
const ST = [
  {go: 'اسحب أحمد إلى الدائرة الصفراء عند متجر الحاسوب.', end: 'سار في خط مستقيم وباتجاه واحد، فالمسافة ٢ كم والإزاحة ٢ كم شرقًا.'},
  {ask: 'سيمشي أحمد الآن ٢ كم شمالًا. أيهما سيكون أكبر؟', ans: 'pa', bad: 'تخيّل خيطًا مشدودًا من المنزل إلى متجر الحلويات. هل يكون أطول من المشي على الضلعين؟', go: 'تأكد من توقعك: اسحب أحمد إلى متجر الحلويات.', end: 'المسافة ٤ كم، والسهم أقصر منها لأنه لا ينعطف مع الشارع.'},
  {ask: 'سيرجع أحمد ١ كم غربًا إلى المكتبة. أيهما سينقص؟', ans: 'pb', bad: 'هل يمكن أن ينقص طول طريق مشيته؟ كل خطوة تُضاف إلى المسافة.', go: 'تأكد من توقعك: اسحب أحمد إلى المكتبة.', end: 'زادت المسافة إلى ٥ كم، لكنه اقترب من المنزل فقصُر السهم.'}];
const begin = i => { step = i; miss = 0; line = tapA = null; [...$('pg').children].forEach((e, j) => e.classList.toggle('on', j <= i)); btn();
  if (i === 3) { ghost = null; goal = 0; known = true; set('walk'); say('أعد أحمد إلى المنزل، وراقب ماذا يحدث للسهم.'); draw(); later(4000); return; }
  goal = C[i + 1]; if (ST[i].ask) { set('pick'); say('توقّع أولًا: اختر من الخريطة.'); $('aq').textContent = ST[i].ask; $('aq').className = ''; for (const b of [$('pa'), $('pb')]) { b.className = ''; b.disabled = false; } } else walk(); draw(); };
const walk = () => { ghost = arr; arr = null; known = false; if (step === 0) { ghost = null; known = true; } set('walk'); say(ST[step].go); draw(); step ? later(4000) : showHint(); };
const arrive = () => {
  if (step === 3) { set('free'); snd('home'); arr = [0, 0]; say(`عاد إلى نقطة البداية: المسافة ${km(dist)}، والإزاحة صفر. عدّاد المسافة لا يرجع أبدًا، أما الإزاحة فتعتمد على البداية والنهاية فقط.`, 'ok'); btn('من جديد', reset); draw(); return; }
  known = false; pid = null; set('draw'); say(step ? 'ارسم سهم الإزاحة بإصبعك.' : 'ارسم سهم الإزاحة: اسحب إصبعك من المنزل إلى أحمد.'); draw(); step ? later(7000) : showHint(); };
for (const id of ['pa', 'pb']) $(id).onclick = () => { if (mode !== 'pick') return; if (id === ST[step].ans) { $(id).className = 'ok'; snd('ok'); setTimeout(() => mode === 'pick' && walk(), RM ? 0 : 550); } else { snd('no'); $(id).disabled = true; $('aq').textContent = ST[step].bad; $('aq').className = 'no'; } };
const near2 = () => Math.max(50, W * .06);
const onAhmad = p => { const A = scr(...pos(s)), R = near2(); return Math.hypot(p[0] - A[0], p[1] - A[1]) < R || Math.abs(p[0] - A[0]) < R * .8 && p[1] < A[1] && A[1] - p[1] < $('ah').offsetWidth * .65; };
const snap = p => { const S0 = scr(0, 0); return onAhmad(p) ? scr(...pos(s)) : Math.hypot(p[0] - S0[0], p[1] - S0[1]) < near2() ? S0 : p; };
const judge = (a, b) => { // نقطتان على الشاشة
  const A = scr(...pos(s)), S0 = scr(0, 0), R = near2(), at = (p, q, body) => Math.hypot(p[0] - q[0], p[1] - q[1]) < R || body && Math.abs(p[0] - q[0]) < R * .7 && p[1] < q[1] && q[1] - p[1] < $('ah').offsetWidth * .62;
  const sOK = at(a, S0), eOK = at(b, A, 1); line = null; tapA = null;
  if (sOK && eOK) { const [x, y] = pos(s); snd('ok'); set('done'); const from = ghost || [0, 0], t0 = performance.now(), T = RM ? 1 : 900; done = step + 1;
    const an = n => { const e = Math.min(1, Math.max(0, (n - t0) / T)), q = 1 - (1 - e) ** 3; arr = [from[0] + (x - from[0]) * q, from[1] + (y - from[1]) * q]; known = e >= 1; draw(); if (e < 1) requestAnimationFrame(an); else { say(ST[step].end, 'ok'); btn(step < 2 ? 'المحطة التالية' : 'طريق العودة', () => begin(step + 1)); } }; requestAnimationFrame(an); return; }
  miss++; snd('no'); later(1600); say(at(a, A, 1) && at(b, S0) ? 'السهم معكوس. يبدأ سهم الإزاحة من نقطة البداية، ورأسه عند أحمد.' : !sOK ? 'من أين بدأ أحمد رحلته؟ ابدأ السهم من النقطة الكحلية عند المنزل.' : 'أين يقف أحمد الآن؟ اجعل رأس السهم عنده.', 'no'); draw(); };
const reset = () => { cancelAnimationFrame(raf); raf = 0; wk = 0; last = 0; pid = null; s = tgt = dist = far = done = 0; arr = ghost = null; known = true; face = 0; begin(0); };

/* التمييز بين تمرير الصفحة والتفاعل: اللمس خارج الإطار الأبيض يمرّر الصفحة دائمًا،
   وداخله يبدأ التفاعل إذا تحرك الإصبع مع اتجاه الطريق (أو السهم) أو أفقيًا */
let held = false; const intent = (el, dirs) => { let a = null, no = false;
  el.addEventListener('touchstart', e => { held = false; no = e.touches.length > 1; a = [e.touches[0].clientX, e.touches[0].clientY]; }, {passive: true});
  el.addEventListener('touchmove', e => { if (no || !a) return; if (!held) { const x = e.touches[0].clientX - a[0], y = e.touches[0].clientY - a[1], l = Math.hypot(x, y); if (l < 3) return;
    if (Math.abs(x) > Math.abs(y) || dirs().some(d => (x * d[0] + y * d[1]) / l / (Math.hypot(d[0], d[1]) || 1) > .5)) { held = true; if (hint) { hideHint(); draw(); } $('game').classList.add('held'); $('game').classList.toggle('dr', mode === 'draw'); try { navigator.vibrate?.(12); } catch (_) {} } else { no = true; return; } } if (e.cancelable) e.preventDefault(); }, {passive: false});
  for (const n of ['touchend', 'touchcancel']) el.addEventListener(n, () => { $('game').classList.remove('held', 'dr'); a = null; }); };
const to = (a, b) => { const p = scr(...a), q = scr(...b); return [q[0] - p[0], q[1] - p[1]]; };
intent($('ah'), () => { const P0 = pos(s); if (mode === 'draw') return [to(P0, [0, 0])]; const o = [], f = pos(Math.min(5, s + .05)), k0 = pos(Math.max(0, s - .05)); if (s < 5 && !(step < 3 && s >= goal)) { o.push(to(pos(s + 1e-6), f)); const g = Math.min(step < 3 ? goal : 5, s + .4); if (g - s > .1) o.push(to(pos(g - .05), pos(g))); } if (step > 2 && s > 0) o.push(to(P0, k0)); return o; });
intent($('st'), () => [to([0, 0], pos(s))]);
/* اللمس والفأرة على الخريطة نفسها */
let p0 = null; const pt = e => { const r = $('map').getBoundingClientRect(), z = r.width / W || 1; return [(e.clientX - r.left) / z, (e.clientY - r.top) / z]; };
$('map').addEventListener('pointerdown', e => { if (e.button || pid !== null || e.target.closest('#ask')) return; const p = pt(e), tch = e.pointerType === 'touch', onA = !!e.target.closest('#ah'), onS = !!e.target.closest('#st'); if (tch && !onA && !(onS && mode === 'draw')) return; if (!tch && hint) hideHint(), draw();
  if (mode === 'draw') { pid = e.pointerId; p0 = p; $('map').setPointerCapture(pid); e.preventDefault(); }
  else if ((mode === 'walk' || mode === 'free') && (onA || !tch && onAhmad(p))) { pid = e.pointerId; p0 = p; const f = scr(...pos(s)); p0.off = [f[0] - p[0], f[1] - p[1]]; $('map').setPointerCapture(pid); } });
$('map').addEventListener('pointermove', e => { if (e.pointerId !== pid || e.pointerType === 'touch' && !held) return; const p = pt(e); if (mode === 'draw') { line = [...(tapA || snap(p0)), ...snap(p)]; draw(); } else if (mode === 'walk' || mode === 'free') aim(p[0] + p0.off[0], p[1] + p0.off[1], p[0], p[1]); });
const up = e => { if (e.pointerId !== pid) return; pid = null; const p = pt(e); if (mode === 'walk' && tgt === s) later(3000); if (mode !== 'draw' || e.type === 'pointercancel') { line = null; draw(); return; }
  if (Math.hypot(p[0] - p0[0], p[1] - p0[1]) > 22) judge(p0, p); else if (tapA) judge(tapA, p); else { tapA = snap(p); line = null; draw(); later(5000); } };
$('map').addEventListener('pointerup', up); $('map').addEventListener('pointercancel', up);
$('map').addEventListener('click', e => { if ((mode === 'walk' || mode === 'free') && !e.target.closest('#ah')) aim(...pt(e)); });
/* لوحة المفاتيح */
$('ah').onkeydown = e => { const d = {ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1]}[e.key];
  if (mode === 'draw' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); const p = scr(...pos(s)); if (tapA) judge(tapA, p); else { tapA = p; draw(); } return; }
  if (!d || mode !== 'walk' && mode !== 'free') return; e.preventDefault(); for (const g of [1, -1]) { if (step < 3 && g < 0) continue; const n = Math.max(0, Math.min(step < 3 ? goal : 5, s + g * .05)), a = pos(s), b = pos(n); if ((b[0] - a[0]) * d[0] + (b[1] - a[1]) * d[1] > .02) { tgt = Math.max(0, Math.min(step < 3 ? goal : 5, s + g * .25)); if (Math.abs(tgt - goal) < .06) tgt = goal; for (const c of C) if ((c - s) * g > .001 && (tgt - c) * g > 0) tgt = c; kick(); return; } } };
$('st').onclick = e => { if (mode === 'draw' && !e.detail) { const p = scr(0, 0); if (tapA) judge(tapA, p); else { tapA = p; draw(); } } };
/* الأدوات */
$('rs').onclick = () => reset();
$('vw').onclick = () => { view = view === 'tilt' ? 'top' : 'tilt'; const n = new Image(); $('vw').disabled = true; n.onload = n.onerror = () => { $('im').src = V[view].src; $('vw').textContent = V[view].alt; $('vw').disabled = false; line = tapA = null; size(); }; n.src = V[view].src; };
if (document.fullscreenEnabled) { $('fs').hidden = false; $('fs').onclick = () => root.fullscreenElement ? document.exitFullscreen() : $('game').requestFullscreen().catch(() => $('fs').hidden = true); document.addEventListener('fullscreenchange', () => $('fs').textContent = root.fullscreenElement ? 'إنهاء ملء الشاشة' : 'ملء الشاشة'); }
size(); begin(0); root.addEventListener('keydown', () => hint && (hideHint(), draw())); const ro = new ResizeObserver(size); ro.observe($("map")); document.fonts?.ready.then(() => draw());
return {scr, pos, get s() { return s; }, get mode() { return mode; }, el: i => $(i)};
};
