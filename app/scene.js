// Scène 3D temps réel (canvas 2D, projection perspective manuelle) : orbites concentriques, un nœud par métier,
// un satellite par script, paquets de données du cœur vers les nœuds. Cible 60 i/s.
const TAU = Math.PI * 2;
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const rgba = (h, a) => { const [r, g, b] = hex(h); return `rgba(${r},${g},${b},${a})`; };
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

/* pictogrammes simples, dessinés en vectoriel autour de (0,0) */
const GLYPHES = {
  audit(c, s) { c.beginPath(); c.moveTo(0, -s); c.lineTo(s * 0.85, -s * 0.5); c.lineTo(s * 0.7, s * 0.35); c.quadraticCurveTo(0, s * 1.05, 0, s * 1.05); c.quadraticCurveTo(0, s * 1.05, -s * 0.7, s * 0.35); c.lineTo(-s * 0.85, -s * 0.5); c.closePath(); c.stroke(); c.beginPath(); c.moveTo(-s * 0.3, 0); c.lineTo(-s * 0.05, s * 0.28); c.lineTo(s * 0.38, -s * 0.25); c.stroke(); },
  creation(c, s) { c.save(); c.rotate(-Math.PI / 4); c.strokeRect(-s * 0.22, -s * 0.9, s * 0.44, s * 1.3); c.beginPath(); c.moveTo(-s * 0.22, s * 0.4); c.lineTo(0, s * 0.95); c.lineTo(s * 0.22, s * 0.4); c.stroke(); c.restore(); },
  'mots-cles'(c, s) { c.beginPath(); c.arc(-s * 0.1, -s * 0.1, s * 0.62, 0, TAU); c.stroke(); c.beginPath(); c.moveTo(s * 0.35, s * 0.35); c.lineTo(s * 0.92, s * 0.92); c.stroke(); },
  budget(c, s) { c.beginPath(); c.arc(0, 0, s * 0.9, 0, TAU); c.stroke(); c.font = `700 ${s * 1.15}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('€', 0, s * 0.06); },
  mesure(c, s) { [[-0.6, 0.2], [-0.1, 0.65], [0.4, 1.1]].forEach(([x, h]) => { c.beginPath(); c.roundRect(s * x - s * 0.17, s * 0.8 - s * h * 1.15, s * 0.34, s * h * 1.15, s * 0.08); c.fill(); }); },
  social(c, s) { c.beginPath(); c.moveTo(-s * 0.8, -s * 0.25); c.lineTo(s * 0.2, -s * 0.25); c.lineTo(s * 0.85, -s * 0.8); c.lineTo(s * 0.85, s * 0.8); c.lineTo(s * 0.2, s * 0.25); c.lineTo(-s * 0.8, s * 0.25); c.closePath(); c.stroke(); },
  ventes(c, s) { c.beginPath(); c.arc(-s * 0.35, 0, s * 0.6, 0, TAU); c.stroke(); c.beginPath(); c.arc(s * 0.35, 0, s * 0.6, 0, TAU); c.stroke(); },
  contenu(c, s) { c.beginPath(); c.moveTo(-s * 0.9, s * 0.6); c.lineTo(-s * 0.3, 0); c.lineTo(s * 0.1, s * 0.35); c.lineTo(s * 0.85, -s * 0.5); c.stroke(); c.beginPath(); c.moveTo(s * 0.4, -s * 0.55); c.lineTo(s * 0.9, -s * 0.55); c.lineTo(s * 0.9, -s * 0.05); c.stroke(); },
  automation(c, s) { c.beginPath(); c.arc(0, 0, s * 0.45, 0, TAU); c.stroke(); for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; c.beginPath(); c.moveTo(Math.cos(a) * s * 0.62, Math.sin(a) * s * 0.62); c.lineTo(Math.cos(a) * s * 0.92, Math.sin(a) * s * 0.92); c.stroke(); } },
};

export function createScene(canvas, opts) {
  const ctx = canvas.getContext('2d');
  const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, dpr = 1, zoom = 1, cyC = 0, cats = [], t = 0, last = 0, raf = 0, vis = true;
  let running = false, progress = 0, parallaxX = 0, parallaxY = 0, tx = 0, ty = 0, etat = 'attente';
  const packets = [], pulses = [], flux = [];
  const R1 = 300, R2 = 165, TILT = 0.98, FOC = 900, CAM = 420;
  const theme = () => (opts.sombre() ? { sombre: true, bg0: '#0a3a2f', bg1: '#06251d', ring: 'rgba(255,255,255,.55)', ring2: 'rgba(255,255,255,.35)', txt: '#fff', mu: 'rgba(255,255,255,.7)', pend: 'rgba(255,255,255,.38)', card: '#0b2f27', grid: 'rgba(255,255,255,.07)' } : { sombre: false, bg0: '#f6f8fc', bg1: '#e6ecf6', ring: 'rgba(120,130,150,.45)', ring2: 'rgba(120,130,150,.35)', txt: '#1f1f1f', mu: '#5f6368', pend: 'rgba(120,130,150,.5)', card: '#ffffff', grid: 'rgba(90,110,150,.09)' });

  function dimensionner() {
    const r = canvas.getBoundingClientRect(); dpr = Math.min(2, window.devicePixelRatio || 1);
    W = Math.max(320, r.width); H = Math.max(260, r.height);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    const haut = Math.max(200, H - (H < 560 ? 210 : 200)); cyC = 96 + haut / 2 + (H < 560 ? 4 : 0); zoom = Math.min(W / (R1 * 2 * 1.62), haut / (2 * R1 * Math.sin(TILT) * 1.12));
  }
  const ro = new ResizeObserver(dimensionner); ro.observe(canvas);

  const yaw0 = () => t * 0.11 + parallaxX * 0.35;
  function P(x, y, z) {
    const ya = yaw0(), tl = TILT + parallaxY * 0.12;
    const x1 = x * Math.cos(ya) + z * Math.sin(ya), z1 = -x * Math.sin(ya) + z * Math.cos(ya);
    const y2 = y * Math.cos(tl) - z1 * Math.sin(tl), z2 = y * Math.sin(tl) + z1 * Math.cos(tl);
    const s = FOC / (FOC + CAM + z2) * 1.28;
    return { x: W / 2 + x1 * s * zoom, y: cyC + y2 * s * zoom, s: s * zoom, z: z2 };
  }
  const profondeur = (z) => Math.max(0.35, Math.min(1, 0.72 - z / 900));

  /* ---------- API ---------- */
  function setCats(liste) {
    cats = liste.map((c, i) => ({ ...c, i, ang: (i / liste.length) * TAU - Math.PI / 2, nb: c.scripts.length, etat: c.scripts.map(() => 0), pulse: 0 }));
    flux.length = 0;
    for (let k = 0; k < 90; k++) flux.push({ a: Math.random() * TAU, v: 0.08 + Math.random() * 0.12, c: Math.floor(Math.random() * Math.max(1, cats.length)), r: Math.random() < 0.7 ? R1 : R2, o: Math.random() * 20 - 10 });
  }
  const posNoeud = (c, bob = true) => ({ x: Math.cos(c.ang) * R1, y: bob ? Math.sin(t * 1.1 + c.i * 1.7) * 7 : 0, z: Math.sin(c.ang) * R1 });
  function demarrer(cid, k) { const c = cats.find((x) => x.id === cid); if (!c) return; c.etat[k] = 1; packets.push({ c, k, t0: t, dur: reduit ? 0.2 : 0.48, tr: [] }); }
  function terminer(cid, k, ok = true) { const c = cats.find((x) => x.id === cid); if (!c) return; c.etat[k] = ok ? 2 : 3; c.pulse = t; pulses.push({ c, t0: t }); }
  function reinit() { cats.forEach((c) => c.etat.fill(0)); packets.length = 0; pulses.length = 0; progress = 0; }
  const api = { setCats, demarrer, terminer, reinit, setRunning(v) { running = v; }, setProgress(p) { progress = p; }, setEtat(e) { etat = e; }, destroy() { cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener('visibilitychange', onVis); } };

  /* ---------- dessin ---------- */
  function halo(x, y, r, col, a) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
  function orbite(R, col, dash, lw, th) {
    ctx.save(); ctx.lineWidth = lw; ctx.setLineDash(dash || []); const N = 140; let prev = null;
    for (let i = 0; i <= N; i++) { const a = (i / N) * TAU, p = P(Math.cos(a) * R, 0, Math.sin(a) * R); if (prev) { ctx.strokeStyle = col; ctx.globalAlpha = profondeur((p.z + prev.z) / 2) * (th.sombre ? 1 : 1.05); ctx.beginPath(); ctx.moveTo(prev.x, prev.y); ctx.lineTo(p.x, p.y); ctx.stroke(); } prev = p; }
    ctx.restore();
  }
  function fond(th) {
    const g = ctx.createRadialGradient(W / 2, H * 0.5, 0, W / 2, H * 0.5, Math.max(W, H) * 0.7); g.addColorStop(0, th.bg0); g.addColorStop(1, th.bg1); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // disque de repère au sol (grille polaire en perspective)
    ctx.save(); ctx.strokeStyle = th.grid; ctx.lineWidth = 1;
    for (let r = 60; r <= R1 + 120; r += 60) { ctx.beginPath(); for (let i = 0; i <= 90; i++) { const a = (i / 90) * TAU, p = P(Math.cos(a) * r, 40, Math.sin(a) * r); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); } ctx.stroke(); }
    for (let k = 0; k < 24; k++) { const a = (k / 24) * TAU, p0 = P(Math.cos(a) * 40, 40, Math.sin(a) * 40), p1 = P(Math.cos(a) * (R1 + 120), 40, Math.sin(a) * (R1 + 120)); ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke(); }
    ctx.restore();
  }
  function pastille(c, p, th, bas) {
    const rn = 34 * p.s, l1 = c.nom, l2 = c.etat.includes(1) || c.etat.some((e) => e >= 2) ? `${c.etat.filter((e) => e >= 2).length}/${c.nb} terminés` : `${c.nb} scripts`;
    ctx.font = `600 ${Math.max(11, 13 * Math.min(1.15, p.s * 1.05))}px "Google Sans",Inter,system-ui,sans-serif`; const w1 = ctx.measureText(l1).width;
    ctx.font = `${Math.max(10, 11.5 * Math.min(1.15, p.s * 1.05))}px "Google Sans Mono",ui-monospace,monospace`; const w2 = ctx.measureText(l2).width;
    const pw = Math.max(w1, w2) + 30 + rn * 0.6, ph = Math.max(38, rn * 1.15), dx = p.x - W / 2 >= 0 ? 1 : -1;
    let x0 = dx > 0 ? p.x : p.x - pw; x0 = Math.max(8, Math.min(W - pw - 8, x0)); const y0 = p.y - ph / 2;
    ctx.save(); ctx.globalAlpha = bas ? 0.55 : 1;
    ctx.fillStyle = th.sombre ? rgba(c.col, 0.2) : rgba(c.col, 0.12); ctx.strokeStyle = rgba(c.col, th.sombre ? 0.9 : 0.75); ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.roundRect(x0, y0, pw, ph, ph / 2); ctx.fill(); ctx.stroke();
    const tx0 = dx > 0 ? x0 + rn + 12 : x0 + 16;
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.font = `600 ${Math.max(11, 13 * Math.min(1.15, p.s * 1.05))}px "Google Sans",Inter,system-ui,sans-serif`; ctx.fillStyle = th.sombre ? '#fff' : rgba(c.col, 1); ctx.filter = 'none'; ctx.fillText(l1, tx0, y0 + ph * 0.46);
    ctx.font = `${Math.max(10, 11.5 * Math.min(1.15, p.s * 1.05))}px "Google Sans Mono",ui-monospace,monospace`; ctx.fillStyle = th.mu; ctx.fillText(l2, tx0, y0 + ph * 0.76);
    ctx.restore();
  }
  function noeud(c, p, th) {
    const r = 34 * p.s, actif = c.etat.includes(1), fini = c.etat.every((e) => e >= 2), pr = Math.max(0, 1 - (t - c.pulse) / 0.9);
    halo(p.x, p.y, r * (2.1 + pr * 1.4), c.col, (actif ? 0.42 : fini ? 0.3 : 0.14) + pr * 0.3);
    ctx.save(); ctx.shadowColor = th.sombre ? 'rgba(0,0,0,.5)' : 'rgba(60,64,67,.25)'; ctx.shadowBlur = 18 * p.s; ctx.shadowOffsetY = 6 * p.s;
    ctx.fillStyle = th.card; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.fill(); ctx.restore();
    ctx.lineWidth = Math.max(3, 6 * p.s); ctx.strokeStyle = c.col; ctx.beginPath(); ctx.arc(p.x, p.y, r - ctx.lineWidth / 2, 0, TAU); ctx.stroke();
    // anneau de progression du métier
    const done = c.etat.filter((e) => e >= 2).length / Math.max(1, c.nb);
    if (done > 0 && done < 1) { ctx.lineWidth = Math.max(2, 3 * p.s); ctx.strokeStyle = th.sombre ? '#fff' : '#1f1f1f'; ctx.beginPath(); ctx.arc(p.x, p.y, r + 5 * p.s, -Math.PI / 2, -Math.PI / 2 + done * TAU); ctx.stroke(); }
    ctx.save(); ctx.translate(p.x, p.y); ctx.strokeStyle = c.col; ctx.fillStyle = c.col; ctx.lineWidth = Math.max(1.6, 2.6 * p.s); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; (GLYPHES[c.id] || GLYPHES.audit)(ctx, 15 * p.s); ctx.restore();
  }
  function satellites(c, pn, th) {
    const out = [];
    for (let k = 0; k < c.nb; k++) {
      const ph = (k / c.nb) * TAU + t * (0.55 + (k % 3) * 0.08), rho = 62 + (k % 3) * 9, n = posNoeud(c);
      const p = P(n.x + Math.cos(ph) * rho, n.y + Math.sin(ph) * rho * 0.5, n.z + Math.sin(ph) * rho * 0.85);
      out.push({ p, k, e: c.etat[k] });
    }
    return out;
  }
  function dessinerSat(c, s, th) {
    const { p, e } = s, r = (e === 1 ? 5.5 : 3.6) * p.s;
    if (e === 2 || e === 1) halo(p.x, p.y, r * (e === 1 ? 7 : 4.5), e === 1 ? '#ffffff' : c.col, e === 1 ? 0.8 : 0.5);
    ctx.fillStyle = e === 0 ? th.pend : e === 3 ? '#d93025' : e === 1 ? '#ffffff' : c.col; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.fill();
    if (e === 1) { ctx.strokeStyle = c.col; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(p.x, p.y, r + 3 + Math.sin(t * 14) * 1.5, 0, TAU); ctx.stroke(); }
  }
  function cœur(th) {
    const p = P(0, -10, 0), r = 46 * p.s, rot = t * (running ? 2.4 : 0.5);
    halo(p.x, p.y, r * 3.4, '#4285f4', running ? 0.38 : 0.16); halo(p.x, p.y, r * 2.2, '#fbbc04', running ? 0.2 : 0.06);
    ctx.save(); ctx.fillStyle = th.card; ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 24 * p.s; ctx.shadowOffsetY = 8 * p.s; ctx.beginPath(); ctx.arc(p.x, p.y, r * 1.12, 0, TAU); ctx.fill(); ctx.restore();
    const cols = ['#4285f4', '#ea4335', '#fbbc04', '#34a853'];
    ctx.lineWidth = r * 0.34; ctx.lineCap = 'round';
    cols.forEach((col, i) => { const a0 = rot + (i / 4) * TAU + 0.18, a1 = rot + ((i + 1) / 4) * TAU - 0.18; ctx.strokeStyle = col; ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.66, a0, a1); ctx.stroke(); });
    if (progress > 0) { ctx.lineWidth = Math.max(2, 3.2 * p.s); ctx.strokeStyle = th.sombre ? '#fff' : '#1f1f1f'; ctx.beginPath(); ctx.arc(p.x, p.y, r * 1.12 + 7 * p.s, -Math.PI / 2, -Math.PI / 2 + progress * TAU); ctx.stroke(); }
    ctx.fillStyle = th.txt; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.font = `500 ${Math.max(13, 17 * p.s)}px "Google Sans",Inter,system-ui,sans-serif`; ctx.fillText('AdsAuto_runner', p.x, p.y + r * 1.12 + 26 * p.s);
    ctx.font = `${Math.max(10, 11.5 * p.s)}px "Google Sans Mono",ui-monospace,monospace`; ctx.fillStyle = th.mu; ctx.fillText(etat === 'termine' ? 'pipeline terminé' : etat === 'marche' ? 'pipeline en cours' : 'prêt', p.x, p.y + r * 1.12 + 44 * p.s);
  }

  function boucle(ts) {
    raf = requestAnimationFrame(boucle); if (!vis || !W) return;
    const dt = Math.min(0.05, (ts - (last || ts)) / 1000); last = ts; t += reduit ? dt * 0.2 : dt;
    parallaxX += (tx - parallaxX) * 0.06; parallaxY += (ty - parallaxY) * 0.06;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); const th = theme(); ctx.clearRect(0, 0, W, H); fond(th);
    orbite(R1, th.ring, [], 1.6, th); orbite(R2, th.ring2, th.sombre ? [6, 7] : [], 1.4, th);
    // flux ambiants sur les orbites
    const acc = running ? 3.2 : 1;
    ctx.globalCompositeOperation = th.sombre ? 'lighter' : 'source-over';
    flux.forEach((f) => { f.a += f.v * dt * acc * (f.r === R2 ? -1.3 : 1); const c = cats[f.c % Math.max(1, cats.length)]; if (!c) return; const p = P(Math.cos(f.a) * f.r, f.o * 0.25, Math.sin(f.a) * f.r); halo(p.x, p.y, 7 * p.s, c.col, 0.55 * profondeur(p.z)); });
    ctx.globalCompositeOperation = 'source-over';
    // éléments triés par profondeur
    const items = [];
    cats.forEach((c) => { const n = posNoeud(c), p = P(n.x, n.y, n.z); items.push({ z: p.z, f: () => { satellites(c, p, th).sort((a, b) => b.p.z - a.p.z).forEach((s) => dessinerSat(c, s, th)); pastille(c, p, th, p.z > 160); noeud(c, p, th); } }); });
    const pc = P(0, -10, 0); items.push({ z: pc.z, f: () => cœur(th) });
    items.sort((a, b) => b.z - a.z).forEach((i) => i.f());
    // paquets cœur -> nœud
    ctx.globalCompositeOperation = 'lighter';
    for (let i = packets.length - 1; i >= 0; i--) {
      const pk = packets[i], u = Math.min(1, (t - pk.t0) / pk.dur), e = ease(u), n = posNoeud(pk.c, false), m = { x: n.x * 0.5, y: -150, z: n.z * 0.5 };
      const x = (1 - e) * (1 - e) * 0 + 2 * (1 - e) * e * m.x + e * e * n.x, y = (1 - e) * (1 - e) * -10 + 2 * (1 - e) * e * m.y + e * e * n.y, z = 2 * (1 - e) * e * m.z + e * e * n.z;
      const p = P(x, y, z); pk.tr.push(p); if (pk.tr.length > 16) pk.tr.shift();
      for (let j = 1; j < pk.tr.length; j++) { ctx.strokeStyle = rgba(pk.c.col, (j / pk.tr.length) * 0.9); ctx.lineWidth = (j / pk.tr.length) * 4 * p.s; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(pk.tr[j - 1].x, pk.tr[j - 1].y); ctx.lineTo(pk.tr[j].x, pk.tr[j].y); ctx.stroke(); }
      halo(p.x, p.y, 16 * p.s, pk.c.col, 0.9); halo(p.x, p.y, 6 * p.s, '#ffffff', 0.95);
      if (u >= 1) packets.splice(i, 1);
    }
    // ondes à la fin d'un script
    for (let i = pulses.length - 1; i >= 0; i--) { const pl = pulses[i], u = (t - pl.t0) / 0.8; if (u >= 1) { pulses.splice(i, 1); continue; } const n = posNoeud(pl.c), p = P(n.x, n.y, n.z); ctx.strokeStyle = rgba(pl.c.col, (1 - u) * 0.8); ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(p.x, p.y, 34 * p.s * (1 + u * 1.6), 0, TAU); ctx.stroke(); }
    ctx.globalCompositeOperation = 'source-over';
  }
  const onVis = () => { vis = !document.hidden; last = 0; };
  document.addEventListener('visibilitychange', onVis);
  canvas.addEventListener('pointermove', (e) => { const r = canvas.getBoundingClientRect(); tx = ((e.clientX - r.left) / r.width - 0.5) * 2; ty = ((e.clientY - r.top) / r.height - 0.5) * 2; });
  canvas.addEventListener('pointerleave', () => { tx = 0; ty = 0; });
  dimensionner(); raf = requestAnimationFrame(boucle);
  return api;
}
