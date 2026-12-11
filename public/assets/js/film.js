// Фильм «Friday 08:55 → 19:45»: 7 кадров k1–k7 + 6 клипов c1–c6 (скраб по скроллу). Механика — bizim-manav/film.js.
// Нет клипа → ken-burns + crossfade между кадрами (подложить клип в _notes/clips/ и запустить build.py — он попадёт в window.FILM).
const MI = window.MIs || {};
const MIN = (window.FILM_MIN || ['08:55', '09:00', '09:30', '11:00', '13:00', '17:30', '19:45']).map(s => +s.slice(0, 2) * 60 + +s.slice(3));
const ATM = [['#0b0c26', '#1c2350', '#8c8cff'], ['#1a1c2a', '#5c6070', '#f2e2c0'], ['#2a2c38', '#9aa3ae', '#eceef1'], ['#2a2420', '#8a7a68', '#f2e2c0'],
             ['#2a2c38', '#c8ccd4', '#ffffff'], ['#3a2a18', '#d9823f', '#f6d6a0'], ['#0b0c26', '#1c2350', '#d9823f']];
const HOLD = 0.55, NK = 7, UNITS = NK * HOLD + (NK - 1);
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ss = x => { x = clamp(x); return x * x * (3 - 2 * x); };

export function initFilm(sec) {
  const F = window.FILM || { k: [], c: [] };
  const mob = matchMedia('(max-width: 760px)').matches, RM = !!MI.RM;
  const cv = sec.querySelector('.film-cv'), ctx = cv.getContext('2d', { alpha: false });
  const caps = [...sec.querySelectorAll('.cap')], clock = sec.querySelector('[data-clock]'), chn = sec.querySelector('[data-chn]');
  const stage = sec.querySelector('.film-stage'), hands = sec.querySelector('[data-hands]'), hh = hands && hands.querySelector('.hh'), mh = hands && hands.querySelector('.mh');
  const hyd = sec.querySelector('[data-hyd]'), hint = sec.querySelector('.film-hint'), cape = sec.querySelector('.film-cape');
  const imgs = Array.from({ length: NK }, (_, i) => {
    const k = F.k && F.k[i]; if (!k) return null;
    const im = new Image(); im.decoding = 'async'; im.src = mob ? k.m : k.d; im._ok = false;
    im.onload = () => { im._ok = true; dirty = true; }; im.onerror = () => { im._ok = false; };
    return im;
  });
  MI.filmReady = new Promise(res => { const f = imgs[0]; if (!f) return res(); if (f.complete && f.naturalWidth) return res(); f.addEventListener('load', res); f.addEventListener('error', res); setTimeout(res, 3500); });
  const canH264 = !!document.createElement('video').canPlayType('video/mp4; codecs="avc1.640028"');
  const vids = Array.from({ length: NK - 1 }, (_, i) => (F.c && F.c[i]) ? { src: mob ? F.c[i].m : (canH264 || !F.c[i].webm ? F.c[i].mp4 : F.c[i].webm), el: null, ok: false } : null);
  function loadClip(i) {
    const v = vids[i]; if (!v || v.el) return;
    const el = v.el = document.createElement('video');
    el.muted = true; el.playsInline = true; el.preload = 'auto'; el.setAttribute('muted', ''); el.setAttribute('playsinline', '');
    el.addEventListener('loadeddata', () => { v.ok = true; dirty = true; });
    el.addEventListener('seeked', () => { dirty = true; });
    el.addEventListener('error', () => { v.ok = false; v.bad = true; });
    el.src = v.src; el.load();
  }
  let W = 0, H = 0, dpr = 1, p = 0, ps = 0, dirty = true, vis = true, last = performance.now();
  function size() { dpr = Math.min(devicePixelRatio || 1, mob ? 1.5 : 1.75); W = cv.clientWidth; H = cv.clientHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); dirty = true; }
  addEventListener('resize', size); size();
  function cover(src, sw, sh, scale = 1, ox = 0, oy = 0, alpha = 1) {
    if (!sw || !sh) return;
    const cw = cv.width, ch = cv.height, r = Math.max(cw / sw, ch / sh) * scale, dw = sw * r, dh = sh * r;
    ctx.globalAlpha = alpha; ctx.drawImage(src, (cw - dw) / 2 + ox * cw, (ch - dh) / 2 + oy * ch, dw, dh); ctx.globalAlpha = 1;
  }
  function atmos(i, alpha = 1) {   // пока кадр не загрузился: градиент в цветах сцены + силуэт кресла
    const [a, b, c] = ATM[i], cw = cv.width, ch = cv.height;
    ctx.globalAlpha = alpha;
    let gr = ctx.createLinearGradient(0, 0, 0, ch); gr.addColorStop(0, a); gr.addColorStop(0.6, b); gr.addColorStop(1, a);
    ctx.fillStyle = gr; ctx.fillRect(0, 0, cw, ch);
    gr = ctx.createRadialGradient(cw * 0.6, ch * 0.35, 0, cw * 0.6, ch * 0.36, Math.max(cw, ch) * 0.55); gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = alpha * 0.35; ctx.fillStyle = gr; ctx.fillRect(0, 0, cw, ch);
    ctx.globalAlpha = alpha * 0.5; ctx.fillStyle = '#2B2BD9'; const s = ch / 900;
    ctx.fillRect(cw * 0.6 - 60 * s, ch * 0.5, 120 * s, 40 * s); ctx.fillRect(cw * 0.6 - 50 * s, ch * 0.32, 100 * s, 150 * s);
    ctx.fillStyle = '#9AA3AE'; ctx.fillRect(cw * 0.6 - 8 * s, ch * 0.55, 16 * s, 120 * s); ctx.fillRect(cw * 0.6 - 70 * s, ch * 0.68, 140 * s, 10 * s);
    ctx.globalAlpha = 1;
  }
  function frame(i, scale, ox, alpha) { const im = imgs[i]; if (im && im._ok) cover(im, im.naturalWidth, im.naturalHeight, scale, ox, 0, alpha); else atmos(i, alpha); }
  function seg(p) {
    let u = clamp(p) * UNITS;
    for (let i = 0; i < NK; i++) {
      if (u <= HOLD) return { i, t: 0, hold: true, h: u / HOLD };
      u -= HOLD;
      if (i < NK - 1) { if (u <= 1) return { i, t: u, hold: false }; u -= 1; }
    }
    return { i: NK - 1, t: 0, hold: true, h: 1 };
  }
  function draw(p) {
    const s = seg(p);
    ctx.fillStyle = '#0B0C26'; ctx.fillRect(0, 0, cv.width, cv.height);
    if (s.hold) { frame(s.i, 1 + (RM ? 0 : 0.02 * s.h), 0, 1); return s; }          // кадр «дышит»
    const v = vids[s.i];
    if (v && v.ok && v.el && v.el.duration) {
      const target = s.t * (v.el.duration - 0.06);
      if (!v.el.seeking && Math.abs(v.el.currentTime - target) > 1 / 60) { try { v.el.currentTime = target; } catch (e) {} }
      cover(v.el, v.el.videoWidth, v.el.videoHeight, 1 + (RM ? 0 : 0.02 * (1 - s.t)));
      return s;
    }
    const t = s.t, kb = RM ? 0 : 1;
    frame(s.i, 1.02 + 0.09 * ss(t) * kb, -0.015 * t * kb, 1);
    const a = ss((t - 0.22) / 0.6);
    if (a > 0) frame(s.i + 1, 1.06 - 0.04 * ss(t) * kb, 0.012 * (1 - t) * kb, a);
    return s;
  }
  let cur = 0;
  function chapter(i) {
    if (i === cur) return;
    const prev = caps[cur], next = caps[i];
    if (prev) { prev.classList.remove('is-on'); MI.pomp && MI.pomp(prev.querySelector('.ph'), false, true); }
    if (next) { next.classList.add('is-on'); MI.pomp && MI.pomp(next.querySelector('.ph'), true); }
    cur = i;
  }
  const fmt = m => String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(Math.floor(m % 60)).padStart(2, '0');
  function hudUp(p, s) {
    const ci = s.hold ? s.i : (s.t > 0.5 ? s.i + 1 : s.i);
    // часы «проматываются» внутри перехода, на кадре — время главы
    const m = s.hold ? MIN[s.i] : MIN[s.i] + (MIN[s.i + 1] - MIN[s.i]) * ss(s.t);
    const txt = fmt(Math.round(m / 5) * 5 - (s.hold ? 0 : 0)), exact = s.hold ? fmt(MIN[s.i]) : txt;
    if (clock.textContent !== exact) clock.textContent = exact;
    chn.textContent = 'SCENE 0' + (ci + 1) + ' / 07';
    if (hyd) hyd.style.transform = `scaleY(${(0.08 + 0.92 * clamp(p)).toFixed(4)})`;
    chapter(ci);
    // сцена 05: блик зеркала проходит по кадру; сцена 06: стрелки часов догоняют время дня
    stage.style.setProperty('--glint', (s.i === 4 && s.hold ? s.h : (s.i === 3 && !s.hold ? -0.2 : 2)).toFixed(3));
    if (hh) { hh.setAttribute('transform', `rotate(${((m / 60) % 12) * 30} 20 20)`); mh.setAttribute('transform', `rotate(${(m % 60) * 6} 20 20)`); }
    if (hint) hint.style.opacity = p > 0.02 ? 0 : 1;
    // конец фильма: ультрамариновая накидка проезжает слева направо и закрывает кадр
    if (cape) { const c = ss((p - 0.955) / 0.045); cape.style.transform = `translateX(${(-102 + c * 102).toFixed(2)}%)`; }
  }
  new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (vis) vids.forEach((v, i) => v && loadClip(i)); }, { rootMargin: '100% 0px' }).observe(sec);
  function progress() { const r = sec.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - innerHeight)); }
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.max(0, Math.min(0.1, (now - last) / 1000)); last = now;
    if (!vis) return;
    p = progress();
    const k = RM ? 1 : 1 - Math.exp(-9 * dt), np = ps + (p - ps) * k;
    if (Math.abs(np - ps) > 1e-5 || dirty) { ps = Math.abs(p - np) < 1e-4 ? p : np; const s = draw(ps); hudUp(ps, s); dirty = false; }
  }
  requestAnimationFrame(loop);
  MI.film = { seg, get p() { return ps; } };
}
