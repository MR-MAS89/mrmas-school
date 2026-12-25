// الخط الواحد – MR.MAS: خط ذهبي يتحوّل من فكرة إلى أخرى (الصفحة الرئيسية وصفحة الانضمام)
const N = 240, still = matchMedia("(prefers-reduced-motion:reduce)").matches, sm = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
// شكل من دالة f(t) حيث t من 0 إلى 1، أو من نقاط متتابعة موزعة على طول الخط بالتساوي
export const curve = f => Array.from({ length: N + 1 }, (_, i) => f(i / N));
export function poly(P) {
  const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  return curve(t => { const d = t * L.at(-1); let i = 1; while (i < P.length - 1 && L[i] < d) i++; const k = (d - L[i - 1]) / (L[i] - L[i - 1] || 1); return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * k, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * k]; });
}
export function lineMorph(path, shapes) {
  let cur = shapes[0], raf = 0;
  const draw = p => path.setAttribute("d", "M" + p.map(q => q[0].toFixed(1) + " " + q[1].toFixed(1)).join("L"));
  draw(cur);
  if (!still) { const n = path.getTotalLength(); path.animate([{ strokeDasharray: n, strokeDashoffset: n }, { strokeDasharray: n, strokeDashoffset: 0 }], { duration: 1400, easing: "cubic-bezier(.645,.045,.355,1)" }); }
  return i => {
    const a = cur, z = shapes[i], t0 = performance.now(); cancelAnimationFrame(raf);
    if (still) { cur = z; return draw(z); }
    const step = n => { const t = Math.min(1, (n - t0) / 750); cur = a.map((q, k) => { const e = sm(t * 1.5 - k / N * .5); return [q[0] + (z[k][0] - q[0]) * e, q[1] + (z[k][1] - q[1]) * e]; }); draw(cur); if (t < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
  };
}
