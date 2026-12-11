// Milan Kapsalon — site.js: Lenis + motion-kit, заголовки «Pomp», живой статус (Europe/Amsterdam), шторка «Kapmantel» + волоски, курсор, шапка/меню,
// прелоадер (честный счёт), эффекты секций (см. _notes/SECTIONS.md), конфигуратор «Plan your walk-in», фильм/3D, демо (?demo=1) и стоп-кадры (?fp= / ?p=).
// Механика (прелоадер, шторка между страницами, демо) — как у bizim-manav-eindhoven; приёмы секций — свои.
import { MK } from '/assets/vendor/motion-kit.js';
const g = window.gsap, ST = window.ScrollTrigger;
const html = document.documentElement, body = document.body;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MOB = matchMedia('(max-width: 760px)').matches;
const FINE = matchMedia('(pointer:fine)').matches;
const Q = new URLSearchParams(location.search);
const DEMO = Q.has('demo'), FP = Q.get('fp'), PP = Q.get('p');
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const C = window.MI || {};
const MI = window.MIs = window.MIs || {};
Object.assign(MI, { RM, MOB, Q });
if (RM) html.classList.add('rm');
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
if (g) { [ST, window.SplitText, window.ScrambleTextPlugin, window.DrawSVGPlugin].filter(Boolean).forEach(p => g.registerPlugin(p)); }

/* ── время Амстердама, часы, статус ── */
const toM = s => +s.slice(0, 2) * 60 + +s.slice(3);
const fmt = m => String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(Math.floor(m % 60)).padStart(2, '0');
MI.ams = () => {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Amsterdam', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(new Date()).map(x => [x.type, x.value]));
  return { wd: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(p.weekday), m: (+p.hour % 24) * 60 + (+p.minute) };
};
MI.hours = (C.hours || []).map(([a, b]) => [toM(a), toM(b)]);
MI.isOpen = (wd, m) => { const h = MI.hours[wd]; return !!h && m >= h[0] && m < h[1]; };
MI.fmt = fmt;
function statusText() {
  const { wd, m } = MI.ams(), h = MI.hours[wd], S = C.st || {};
  if (!h) return { open: false, s: '' };
  if (m >= h[0] && m < h[1]) return { open: true, s: S.open.replace('{t}', fmt(h[1])) };
  if (m < h[0]) return { open: false, s: S.later.replace('{t}', fmt(h[0])) };
  const n = (wd + 1) % 7; return { open: false, s: S.closed.replace('{d}', S.tomorrow).replace('{t}', fmt(MI.hours[n][0])) };
}
function status() {
  const st = statusText(), { wd, m } = MI.ams();
  const parts = st.s.split(' · '), htm = parts.map((x, i) => i >= 2 ? `<span class="st-x"> · ${x}</span>` : (i ? ' · ' : '') + x).join('');
  $$('[data-status]').forEach(el => { el.classList.toggle('is-open', st.open); const b = $('b', el); if (b && b._h !== htm) { b.innerHTML = htm; b._h = htm; } });
  $$('[data-hours] li, .wk-row').forEach(li => li.classList.toggle('is-today', +li.dataset.day === wd));
  $$('[data-now]').forEach(b => { if (!b._scr) b.textContent = fmt(m); });
  const nl = $('[data-nowline]');
  if (nl && !MI.weekPinned) { nl.style.setProperty('--xn', clamp((m - 480) / 780).toFixed(4)); nl.classList.toggle('is-off', m < 480 || m > 1260); }
}
status(); setInterval(status, 30000);

/* ── «Pomp»: строка поднимается из маски в 3 рывка, курсив доезжает последним, педаль у метки нажимается ── */
function pomp(h, show = true, instant = false) {
  if (!h) return;
  const lis = $$('.li', h), ems = $$('em', h), lab = h.previousElementSibling && h.previousElementSibling.classList.contains('lbl') ? $('.pd-arm', h.previousElementSibling) : null;
  if (RM || !g) { h.classList.toggle('is-in', show); return; }
  if (h._tl) h._tl.kill();
  const tl = h._tl = g.timeline();
  if (show) {
    h.classList.add('is-in'); h._shown = 1;
    tl.set(lis, { yPercent: 105, y: 0 }).set(ems, { opacity: 0, y: '0.35em' })
      .to(lis, { yPercent: 66, duration: 0.18, ease: 'power4.out', stagger: 0.05 })
      .to(lis, { yPercent: 33, duration: 0.18, ease: 'power4.out', stagger: 0.05 }, '+=0.08')
      .to(lis, { yPercent: 0, duration: 0.18, ease: 'power4.out', stagger: 0.05 }, '+=0.08')
      .to(lis, { y: -2, duration: 0.07, ease: 'power1.out' }).to(lis, { y: 0, duration: 0.14, ease: 'power2.in' })
      .to(ems, { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out', stagger: 0.08 }, '-=0.15');
    if (lab) tl.fromTo(lab, { rotate: 0 }, { rotate: 18, duration: 0.09, repeat: 5, yoyo: true, ease: 'power2.inOut', svgOrigin: '3 5' }, 0);
    if (instant) tl.progress(1);
  } else {
    h._shown = 0;
    tl.to(lis, { yPercent: 105, duration: instant ? 0 : 0.6, ease: 'power2.inOut', stagger: instant ? 0 : 0.03 }).to(ems, { opacity: 0, duration: instant ? 0 : 0.3 }, 0)
      .add(() => h.classList.remove('is-in'));
    if (instant) tl.progress(1);
  }
  return tl;
}
MI.pomp = pomp;

/* ── шторка «Kapmantel» + волоски ── */
const CAPE = $('.cape'), CPATH = $('[data-cape-path]');
const WAVY = 'M0 0H40Q70 125 40 250T40 500T40 750T40 1000H0Z', CALM = 'M0 0H40Q46 125 40 250T40 500T40 750T40 1000H0Z';
function hairs() {
  const cv = $('.hairs'); if (!cv || RM) return;
  const x = cv.getContext('2d'), dpr = Math.min(devicePixelRatio || 1, 2); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; cv.style.display = 'block';
  const H = Array.from({ length: 40 }, () => ({ x: Math.random() * innerWidth, y: -20 - Math.random() * innerHeight * 0.6, vy: 120 + Math.random() * 220, vx: (Math.random() - 0.5) * 50,
    a: Math.random() * 6.28, va: (Math.random() - 0.5) * 5, l: 10 + Math.random() * 18, b: (Math.random() - 0.5) * 10, c: Math.random() > 0.35 ? '#14151B' : '#4C5161' }));
  let t0 = performance.now(), last = t0;
  const f = now => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, innerWidth, innerHeight);
    H.forEach(h => { h.vy += 260 * dt; h.y += h.vy * dt; h.x += (h.vx + Math.sin(now / 300 + h.l) * 30) * dt; h.a += h.va * dt;
      x.save(); x.translate(h.x, h.y); x.rotate(h.a); x.strokeStyle = h.c; x.lineWidth = 1.1; x.lineCap = 'round'; x.beginPath(); x.moveTo(-h.l / 2, 0); x.quadraticCurveTo(0, h.b, h.l / 2, 0); x.stroke(); x.restore(); });
    if (now - t0 < 2200) requestAnimationFrame(f); else { x.clearRect(0, 0, innerWidth, innerHeight); cv.style.display = 'none'; }
  };
  requestAnimationFrame(f);
}
function capeIn() {
  let t = null; try { t = sessionStorage.getItem('cape'); sessionStorage.removeItem('cape'); } catch (e) {}
  if (!CAPE || !g) return false;
  if (t && !RM) {
    html.classList.add('cape-on'); $('[data-cape-title]').textContent = t; g.set(CAPE, { x: 0, xPercent: 0, yPercent: 0, rotate: 0 });
    g.timeline({ delay: 0.12, onComplete: () => { html.classList.remove('cape-on'); g.set(CAPE, { x: 0, xPercent: -110, yPercent: 0, rotate: 0 }); } })
      .to(CAPE, { rotate: -1.2, duration: 0.08, yoyo: true, repeat: 3, ease: 'sine.inOut', transformOrigin: '50% 0' })
      .to(CAPE, { yPercent: 112, rotate: 2, duration: 0.6, ease: 'power2.in' }).add(hairs, '-=0.35');
    return true;
  }
  g.set(CAPE, { x: 0, xPercent: -110 }); return false;
}
function isInternal(a) {
  const h = a.getAttribute('href'); if (!h || h.startsWith('#') || a.target || a.hasAttribute('download') || /^(tel|mailto|https?:)/.test(h)) return false;
  let u; try { u = new URL(h, location.href); } catch (e) { return false; }
  return u.origin === location.origin && u.pathname !== location.pathname;
}
function go(href, title) {
  if (RM || !g || !CAPE) { location.href = href; return; }
  $('[data-cape-title]').textContent = title || 'MILAN'; html.classList.add('cape-on');
  try { sessionStorage.setItem('cape', title || 'MILAN'); } catch (e) {}
  let done = false; const nav = () => { if (!done) { done = true; location.href = href; } };
  g.timeline().set(CAPE, { x: 0, xPercent: -110, yPercent: 0, rotate: 0 }).set(CPATH, { attr: { d: WAVY } })
    .to(CAPE, { xPercent: 0, duration: 0.7, ease: 'power3.inOut' }).to(CPATH, { attr: { d: CALM }, duration: 0.7, ease: 'power3.inOut' }, 0)
    .fromTo('.cape-snap', { scale: 1 }, { scale: 0.85, duration: 0.08, yoyo: true, repeat: 1, ease: 'power2.inOut', onComplete: nav });
  setTimeout(nav, 1600);
}
document.addEventListener('click', e => {
  const a = e.target.closest('a'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
  if (!isInternal(a)) return;
  e.preventDefault(); closeMenu(); go(a.href, a.dataset.rt);
});
addEventListener('pageshow', e => { if (e.persisted && CAPE && g) { g.set(CAPE, { x: 0, xPercent: -110, yPercent: 0 }); html.classList.remove('cape-on'); } });

/* ── мобильное меню: накидка сверху ── */
const burger = $('.hd-burger'), mnav = $('#mnav');
function closeMenu() { if (!mnav || !mnav.classList.contains('is-open')) return; mnav.classList.remove('is-open'); burger.setAttribute('aria-expanded', 'false'); html.classList.remove('menu-open'); setTimeout(() => { if (!mnav.classList.contains('is-open')) mnav.hidden = true; }, 600); MI.lenis && MI.lenis.start(); }
if (burger && mnav) {
  burger.addEventListener('click', () => {
    if (mnav.classList.contains('is-open')) return closeMenu();
    mnav.hidden = false; html.classList.add('menu-open'); requestAnimationFrame(() => requestAnimationFrame(() => mnav.classList.add('is-open'))); burger.setAttribute('aria-expanded', 'true'); MI.lenis && MI.lenis.stop();
  });
  addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
}

/* ── курсор: кольцо + точка; Sit. над креслом, Call над телефоном, текущее время над часами ── */
function cursor() {
  if (RM || !g || !FINE) return;
  const P = $('.cur'), R = $('.cur-ring'), Tt = $('.cur-t'); if (!P) return;
  html.classList.add('has-cur'); addEventListener('mousemove', () => g.set(P, { opacity: 1 }), { once: true });
  const x = g.quickTo(P, 'x', { duration: 0.12, ease: 'power3' }), y = g.quickTo(P, 'y', { duration: 0.12, ease: 'power3' });
  const rx = g.quickTo(R, 'x', { duration: 0.35, ease: 'power3' }), ry = g.quickTo(R, 'y', { duration: 0.35, ease: 'power3' });
  let px = 0, py = 0;
  addEventListener('mousemove', e => { x(e.clientX); y(e.clientY); rx(0); ry(0); px = e.clientX; py = e.clientY; }, { passive: true });
  const L = C.cur || {};
  const set = k => { let s = ''; if (k === 'now') s = L.now + ' ' + fmt(MI.ams().m); else if (k && L[k]) s = L[k]; Tt.textContent = s; P.classList.toggle('has-t', !!s); };
  MI.cursorLabel = k => set(k);
  document.addEventListener('mouseover', e => {
    const el = e.target.closest('[data-cursor],a,button,select,label,.k3-cv,.klab');
    if (!el) { P.classList.remove('is-big'); set(null); return; }
    P.classList.add('is-big');
    let k = el.dataset && el.dataset.cursor; if (!k && el.closest('[data-stoel]') && !el.closest('a,button')) k = 'sit'; if (!k && /^tel:/.test(el.getAttribute('href') || '')) k = 'call';
    set(k);
  });
  document.addEventListener('mouseleave', () => g.set(P, { opacity: 0 })); document.addEventListener('mouseenter', () => g.set(P, { opacity: 1 }));
}

/* ── шапка: прячется при скролле вниз, гидравлическая полоска-прогресс ── */
function header() {
  const hd = $('[data-hd]'); if (!hd) return; let last = 0;
  const on = y => {
    const max = document.documentElement.scrollHeight - innerHeight;
    hd.style.setProperty('--p', max > 0 ? Math.min(1, y / max).toFixed(4) : 0);
    hd.classList.toggle('is-solid', y > 40);
    const hide = y > last + 3 && y > 240 && !html.classList.contains('menu-open');
    if (hide) hd.classList.add('is-hidden'); else if (y < last - 3 || y < 240) hd.classList.remove('is-hidden');
    last = y;
  };
  if (MI.lenis) MI.lenis.on('scroll', l => on(l.scroll)); else addEventListener('scroll', () => on(scrollY), { passive: true });
  hd.addEventListener('focusin', () => hd.classList.remove('is-hidden'));
}

/* ── эффекты секций ── */
const scr = (el, text, d = 1) => { if (!el) return; if (RM || !g || !window.ScrambleTextPlugin) { el.textContent = text; return; } el._scr = 1; g.to(el, { duration: d, scrambleText: { text, chars: '0123456789:–', speed: 0.6 }, onComplete: () => el._scr = 0 }); };
function sections() {
  if (!g || !ST) return;
  // заголовки «Pomp» по скроллу
  $$('.ph:not(.ph-manual)').forEach(h => {
    if (RM) { h.classList.add('is-in'); return; }
    g.set($$('.li', h), { yPercent: 105 });
    ST.create({ trigger: h, start: 'top 88%', onEnter: () => pomp(h, true), onLeaveBack: () => pomp(h, false) });
  });
  if (!RM && 'IntersectionObserver' in window) {   // страховка: заголовок в кадре 1.5 с → доигран
    const io = new IntersectionObserver(es => es.forEach(en => { const h = en.target; clearTimeout(h._fb); if (!en.isIntersecting) return;
      h._fb = setTimeout(() => { if (!h._shown) pomp(h, true, true); else if (h._tl && h._tl.progress() < 1) h._tl.progress(1); }, 1500); }), { threshold: 0.3 });
    $$('.ph:not(.ph-manual)').forEach(h => io.observe(h));
  }
  // неделя: пин-сцена — полосы растут по очереди, линия «сейчас» едет от 08:00 до текущего времени, цифры перебираются
  const wk = $('[data-week]'), week = $('.week');
  if (wk && week) {
    const bars = $$('.wk-bar', wk), rows = $$('.wk-row', wk), nl = $('[data-nowline]', wk);
    let fired = false;
    const fire = () => { if (fired) return; fired = true; $$('[data-scr]', wk).forEach((s, i) => setTimeout(() => scr(s, s.dataset.scr, 0.9), i * 70)); $$('[data-now]').forEach(b => scr(b, fmt(MI.ams().m), 1.2)); };
    if (RM) { fire(); }
    else {
      const target = () => clamp((MI.ams().m - 480) / 780);
      const o = { x: 0 };
      const tl = g.timeline({ scrollTrigger: { trigger: week, start: MOB ? 'top 20%' : () => week.offsetHeight > innerHeight ? 'bottom bottom' : 'top top', end: '+=' + (MOB ? 90 : 120) + '%', pin: !MOB, scrub: 0.6, onEnter: fire,
        onUpdate: s => rows.forEach((r, i) => r.classList.toggle('is-lit', s.progress > i / 8 && s.progress < 0.97)) } });
      tl.fromTo(bars, { scaleX: 0 }, { scaleX: 1, ease: 'power2.out', stagger: 0.12, duration: 0.5 }, 0)
        .fromTo(o, { x: 0 }, { x: () => target(), ease: 'power1.inOut', duration: 0.9, onUpdate: () => nl && nl.style.setProperty('--xn', o.x.toFixed(4)) }, 0.1);
      MI.weekPinned = true;
    }
  }
  // ScrambleText для меток [data-scr-on]
  $$('[data-scr-on]').forEach(el => { const t = el.innerHTML; if (/<br>/i.test(t)) { ST.create({ trigger: el, start: 'top 85%', once: true, onEnter: () => { if (RM) return; const parts = t.split(/<br\s*\/?>/i); el.innerHTML = parts.map((p, i) => `<span data-p="${i}">${p}</span>`).join('<br>'); $$('[data-p]', el).forEach((s, i) => g.to(s, { duration: 1 + i * 0.3, scrambleText: { text: parts[i], chars: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', speed: 0.5 } })); } }); }
    else ST.create({ trigger: el, start: 'top 90%', once: true, onEnter: () => scr(el, el.textContent, 0.8) }); });
  // vestdijk: улица и маршрут рисуются, пин 50 падает
  $$('.map').forEach(m => {
    const paths = $$('[data-draw]', m), pin = $('[data-pin]', m);
    if (RM) return;
    if (window.DrawSVGPlugin) g.fromTo(paths, { drawSVG: '0%' }, { drawSVG: '100%', ease: 'none', stagger: 0.15, scrollTrigger: { trigger: m, start: 'top 85%', end: 'center 45%', scrub: true } });
    if (pin) g.from(pin, { y: -160, opacity: 0, duration: 1.1, ease: 'bounce.out', scrollTrigger: { trigger: m, start: 'top 45%' } });
  });
  // футер: буквы MILAN поднимаются, «i»-кресло — Pomp (3 рывка)
  $$('[data-ftmark]').forEach(mk => {
    const lg = $('svg', mk), up = $$('.lg-i, .lg-seat', lg);
    if (RM) return;
    g.from(lg, { yPercent: 40, ease: 'none', scrollTrigger: { trigger: mk, start: 'top bottom', end: 'bottom bottom', scrub: true } });
    ST.create({ trigger: mk, start: 'top 80%', onEnter: () => g.timeline().set(up, { y: 14 }).to(up, { y: 9, duration: 0.18, ease: 'power4.out' }).to(up, { y: 4, duration: 0.18, ease: 'power4.out' }, '+=0.08').to(up, { y: -2, duration: 0.18, ease: 'power4.out' }, '+=0.08').to(up, { y: 0, duration: 0.2 }),
      onLeaveBack: () => g.to(up, { y: 14, duration: 0.6, ease: 'power2.inOut' }) });
  });
  if (RM) return;
  // 3D → талоны: сцена сжимается в карточку со скруглением
  const k3 = $('.stoel3d .k3-stage');
  if (k3) g.fromTo(k3, { scale: 1, borderRadius: 0 }, { scale: 0.8, borderRadius: 34, ease: 'power1.in', scrollTrigger: { trigger: '.stoel3d', start: 'bottom 175%', end: 'bottom 100%', scrub: true } });   // кресло «уезжает» в карточку, вокруг уже свет следующей секции
  // талоны: свой горизонтальный пин — талонный аппарат «печатает» билеты из щели, номер «Now serving», свет едет по секции
  const tix = $('[data-tix]');
  if (tix) {
    const tr = $('.track', tix), tks = $$('.tk', tix), nb = $('[data-tixn]', tix), bar = $('[data-tixbar]', tix), btn = $('.tm-btn', tix); let last = 1;
    const serve = n => { tks.forEach((tk, i) => tk.classList.toggle('is-served', i < n - 1)); if (n === last) return; last = n; g.to(nb, { duration: 0.5, scrambleText: { text: 'Nº 0' + n, chars: '0123456789', speed: 0.8 } }); btn && g.fromTo(btn, { scale: 0.7 }, { scale: 1, duration: 0.4, ease: 'back.out(3)' }); };
    if (!MOB) {
      const hz = g.to(tr, { x: () => -(tr.scrollWidth - innerWidth), ease: 'none', scrollTrigger: { trigger: tix, pin: true, scrub: 1, refreshPriority: 1, end: () => '+=' + Math.max(1, tr.scrollWidth - innerWidth), invalidateOnRefresh: true,
        onUpdate: s => { bar.style.transform = `scaleX(${s.progress.toFixed(3)})`; tix.style.setProperty('--tl', s.progress.toFixed(3)); serve(Math.min(tks.length, 1 + Math.floor(s.progress * tks.length * 1.05))); } } });
      tks.forEach(tk => g.fromTo(tk, { clipPath: 'inset(0% 0% 100% 0%)', y: -90, rotate: -4 }, { clipPath: 'inset(0% 0% 0% 0%)', y: 0, rotate: 0, ease: 'power2.out',
        scrollTrigger: { trigger: tk, containerAnimation: hz, start: 'left 96%', end: 'left 62%', scrub: true } }));
    } else {
      tks.forEach((tk, i) => g.fromTo(tk, { clipPath: 'inset(0% 0% 100% 0%)', y: -60 }, { clipPath: 'inset(0% 0% 0% 0%)', y: 0, duration: 0.9, ease: 'power3.out',
        scrollTrigger: { trigger: tk, start: 'top 88%', onEnter: () => serve(i + 1), onLeaveBack: () => serve(Math.max(1, i)) } }));
    }
  }
  // footer раскрывается эллипсом снизу (как подъём кресла)
  const ft = $('.ft');
  if (ft) g.fromTo(ft, { '--fi': '28%' }, { '--fi': '150%', ease: 'power1.out', scrollTrigger: { trigger: ft, start: 'top bottom', end: 'top 25%', scrub: true } });
  // 3D: заголовок появляется сразу при входе в секцию (до загрузки three.js)
  const k3h = $('.k3-h'); if (k3h) ST.create({ trigger: '.stoel3d', start: 'top 75%', onEnter: () => { if (!k3h._shown) pomp(k3h, true); } });
  // неделя въезжает косым срезом
  const weekC = $('.week');
  if (weekC) g.fromTo(weekC, { '--cut': '14vh' }, { '--cut': '0vh', ease: 'none', scrollTrigger: { trigger: weekC, start: 'top bottom', end: 'top 35%', scrub: true } });
  // tools: свет гаснет → фонарь от курсора
  const torch = $('[data-torch]');
  if (torch) {
    g.fromTo(torch, { '--r': '0vmax', '--dark': 1 }, { '--r': MOB ? '34vmax' : '19vmax', '--dark': 0.86, ease: 'none', scrollTrigger: { trigger: torch, start: 'top 85%', end: 'top 15%', scrub: true } });
    const set = (x, y) => { torch.style.setProperty('--x', x + 'px'); torch.style.setProperty('--y', y + 'px'); };
    const r0 = () => torch.getBoundingClientRect(); set(r0().width * 0.62, r0().height * 0.5);
    if (FINE) torch.addEventListener('pointermove', e => { const r = r0(); set(e.clientX - r.left, e.clientY - r.top); torch._m = performance.now(); });
    g.ticker.add(() => { if (torch._m && performance.now() - torch._m < 2500) return; const r = r0(); if (r.bottom < 0 || r.top > innerHeight) return; const t = performance.now() / 1000; set(r.width * (0.5 + Math.sin(t * 0.5) * 0.28), r.height * (0.5 + Math.sin(t * 0.8) * 0.18)); });
  }
  // волна поднимается в цвет следующей секции
  const wave = $('[data-wave]');
  if (wave) g.fromTo(wave, { attr: { d: 'M0 80V70Q180 70 360 70T720 70T1080 70T1440 70V80Z' } }, { attr: { d: 'M0 80V30Q180 -10 360 30T720 30T1080 30T1440 30V80Z' }, ease: 'none', scrollTrigger: { trigger: '.tools', start: 'bottom 110%', end: 'bottom 70%', scrub: true } });
  // walk-in: гидравлическая шкала растёт
  const gauge = $('[data-gauge]');
  if (gauge) g.fromTo(gauge, { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '.w-steps', start: 'top 70%', end: 'bottom 60%', scrub: true } });
  // 404: пунктир кресла «рисуется»
  const ghost = $('[data-ghost]');
  if (ghost) g.to(ghost, { strokeDashoffset: -120, duration: 6, repeat: -1, ease: 'none' });
}

/* ── конфигуратор «Plan your walk-in» ── */
function planner() {
  const f = $('[data-plan]'); if (!f) return;
  let L = {}; try { L = JSON.parse(f.dataset.t); } catch (e) {}
  const dSel = $('[data-plan-day]', f), tSel = $('[data-plan-time]', f), out = $('[data-plan-out]', f), sub = $('[data-plan-sub]', f), err = $('[data-plan-err]', f), board = $('.plan-board', f);
  const now = MI.ams(), base = new Date(), days = [];
  const lang = C.lang || 'en', DL = C.days || [], DLL = C.days_l || [];
  for (let k = 0; k < 7; k++) { const d = new Date(base.getTime() + k * 864e5), wd = (now.wd + k) % 7;
    const dateS = new Intl.DateTimeFormat(lang === 'nl' ? 'nl-NL' : 'en-GB', { timeZone: 'Europe/Amsterdam', day: 'numeric', month: 'short' }).format(d);
    days.push({ k, wd, date: d, label: (k === 0 ? L.plan_today : k === 1 ? L.plan_tomorrow : DLL[wd]) + ' · ' + dateS }); }
  dSel.innerHTML = days.map(d => `<option value="${d.k}">${d.label}</option>`).join('');
  const times = []; for (let m = 480; m <= 1260; m += 30) times.push(m);
  tSel.innerHTML = times.map(m => `<option value="${m}">${fmt(m)}</option>`).join('');
  const nextHalf = Math.ceil((now.m + 1) / 30) * 30; tSel.value = String(clamp(nextHalf, 480, 1260));
  const nearest = (k, m) => {   // ближайшее открытое время начиная с (день k, минута m)
    for (let s = 0; s < 8; s++) { const wd = (days[k].wd + s) % 7, h = MI.hours[wd];
      const from = s === 0 ? m : 0; if (from < h[0]) return { s, wd, m: h[0] }; if (from < h[1] - 30) return { s, wd, m: from }; }
    return null;
  };
  let ok = false;
  const upd = () => {
    const k = +dSel.value, m = +tSel.value, d = days[k], h = MI.hours[d.wd];
    if (k === 0 && m < now.m - 29) { /* время уже прошло сегодня */ }
    ok = m >= h[0] && m < h[1] && !(k === 0 && m < now.m - 29);
    let msg, s = '';
    if (ok) { msg = L.plan_open; s = L.plan_until.replace('{t}', fmt(h[1])); }
    else { const n = nearest(k, k === 0 ? Math.max(m, now.m) : m); const name = n.s === 0 ? (k === 0 ? L.plan_today : DLL[n.wd]) : (k + n.s === 1 ? L.plan_tomorrow : DL[n.wd]); msg = L.plan_closed.replace('{n}', name + ' ' + fmt(n.m)); }
    board.classList.toggle('is-open', ok); err.textContent = '';
    if (RM || !g) out.textContent = msg; else g.to(out, { duration: 0.7, scrambleText: { text: msg, chars: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', speed: 0.8 } });
    sub.textContent = s;
  };
  dSel.addEventListener('change', upd); tSel.addEventListener('change', upd); upd();
  $('[data-ics]', f).addEventListener('click', () => {
    if (!ok) { err.textContent = L.plan_err; return; }
    const d = days[+dSel.value], m = +tSel.value;
    const ymd = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d.date).replace(/-/g, '');
    const hm = x => String(Math.floor(x / 60)).padStart(2, '0') + String(x % 60).padStart(2, '0') + '00';
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Milan Kapsalon//Walk-in//EN', 'BEGIN:VEVENT', `UID:${stamp}-${ymd}${hm(m)}@milan-kapsalon`, `DTSTAMP:${stamp}`,
      `DTSTART;TZID=Europe/Amsterdam:${ymd}T${hm(m)}`, `DTEND;TZID=Europe/Amsterdam:${ymd}T${hm(m + 30)}`, `SUMMARY:${L.ics_title}`,
      'LOCATION:Vestdijk 50\\, 5611 CE Eindhoven', 'DESCRIPTION:Walk-in · +31 40 879 52 29', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = 'milan-kapsalon-walk-in.ics'; document.body.append(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  });
}

/* ── прелоадер (честный счёт: шрифты 20 % + первый кадр 50 % + 24 ровных кадра 30 %) ── */
function preloader(fromCape) {
  const pre = $('[data-pre]'); if (!pre) return Promise.resolve();
  const n = $('[data-pre-n]'), up = $('.pre-chair .cs-up', pre);
  const fast = RM || DEMO || FP != null || PP != null || !g || fromCape;
  const parts = { fonts: 0, film: 0, draw: 0 };
  document.fonts && document.fonts.ready.then(() => parts.fonts = 1);
  (MI.filmReady || Promise.resolve()).then(() => parts.film = 1);
  let fr = 0, lastT = performance.now(); const cnt = t => { if (t - lastT < 34) fr++; lastT = t; if (fr < 24) requestAnimationFrame(cnt); else parts.draw = 1; }; requestAnimationFrame(cnt);
  const t0 = performance.now(); let shown = 0, skip = false, stroke = 0;
  if (!fast) setTimeout(() => { const s = () => skip = true; addEventListener('wheel', s, { once: true, passive: true }); addEventListener('touchstart', s, { once: true, passive: true }); addEventListener('keydown', s, { once: true }); }, 1000);
  return new Promise(res => {
    const tick = () => {
      const el = performance.now() - t0;
      const target = Math.min(1, parts.fonts * 0.2 + parts.film * 0.5 + parts.draw * 0.3);
      shown += Math.min(1 / 30, (target - shown) * 0.12);
      if (target >= 1 && shown > 0.99) shown = 1;
      if (el > 4500 || skip || fast) shown = 1;
      n.textContent = String(Math.round(shown * 100)).padStart(2, '0');
      const s = shown >= 1 ? 3 : shown >= 0.66 ? 2 : shown >= 0.33 ? 1 : 0;   // гидравлика: 3 рывка вверх
      if (up && s !== stroke && g) { stroke = s; g.to(up, { y: -s * 9, duration: 0.18, ease: 'power4.out' }); }
      if (shown >= 1 && el > (fast ? 0 : 700)) {
        if (!g || RM) { pre.remove(); return res(); }
        const r = $('.pre-chair', pre).getBoundingClientRect();
        pre.style.setProperty('--cx', (r.left + r.width / 2) + 'px'); pre.style.setProperty('--cy', (r.top + r.height * 0.3) + 'px');
        g.timeline({ onComplete: () => pre.remove() }).to(pre, { '--ir': '160vmax', duration: fast ? 0.01 : 1.2, ease: 'power3.inOut' });
        setTimeout(res, fast ? 0 : 380); return;
      }
      requestAnimationFrame(tick);
    };
    tick();
  });
}

/* ── демо и стоп-кадры ── */
const topOf = el => el.getBoundingClientRect().top + scrollY;
function scrollToY(y) { if (MI.lenis) MI.lenis.scrollTo(y, { immediate: true, force: true }); else scrollTo(0, y); }
function stops() {
  const film = $('#film'), k = $('#stoel');
  if (FP != null && film) scrollToY(topOf(film) + (+FP) * (film.offsetHeight - innerHeight));
  if (PP != null && k) scrollToY(topOf(k) + (+PP) * (k.offsetHeight - innerHeight));
}
function demo() {
  const len = +(Q.get('len') || 48), film = $('#film'), k = $('#stoel');
  const H = document.documentElement.scrollHeight - innerHeight;
  const fEnd = film ? topOf(film) + film.offsetHeight - innerHeight : H * 0.4, kEnd = k ? topOf(k) + k.offsetHeight - innerHeight : H * 0.7;
  const ftEl = $('.ft'), yEnd = ftEl ? Math.min(H, topOf(ftEl) - 10) : H;
  const K = [[0, 0], [2, 0], [len * 0.8, kEnd], [len * 0.82, kEnd], [len, yEnd]];
  const ss = x => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
  const t0 = performance.now(); window.__demo = { t: 0, len };
  const f = () => {
    const t = (performance.now() - t0) / 1000; window.__demo.t = t; let y = H;
    for (let i = 0; i < K.length - 1; i++) if (t <= K[i + 1][0]) { const a = K[i], b = K[i + 1]; y = a[1] + (b[1] - a[1]) * ss((t - a[0]) / ((b[0] - a[0]) || 1)); break; }
    scrollToY(y); if (t < len) requestAnimationFrame(f); else window.__demo.done = true;
  };
  f();
}

/* ── старт ── */
async function start() {
  const fromCape = capeIn();
  if (g) { try { MK.init(); } catch (e) { console.warn('MK', e); } MI.lenis = MK.lenis; }
  const pre = $('[data-pre]'); if (pre && MI.lenis) MI.lenis.stop();
  header(); cursor(); planner();
  const film = $('[data-film]');
  if (film) { try { const m = await import('/assets/js/film.js?' + ((C.v || {}).film || '')); m.initFilm(film); } catch (e) { console.warn('film', e); } }
  try { sections(); } catch (e) { console.warn('sections', e); }
  await preloader(fromCape);
  body.classList.remove('is-locked', 'has-pre'); if (MI.lenis) MI.lenis.start();
  const hero = $('.cap.is-on .ph'); if (hero) pomp(hero, true);
  $$('.ihero .ph, .v-hero .ph, .e404 .ph').forEach(h => { if (!h._shown) pomp(h, true); });
  const sEls = $$('[data-stoel]');
  if (sEls.length) {
    const load = () => import('/assets/js/stoel.js?' + ((C.v || {}).stoel || '')).then(m => sEls.forEach(el => m.initStoel(el, el.dataset.stoel))).catch(e => { console.warn('stoel', e); sEls.forEach(el => el.classList.add('no-gl')); });
    if (PP != null || DEMO || !film) await load(); else ('requestIdleCallback' in window ? requestIdleCallback(load, { timeout: 1200 }) : setTimeout(load, 300));
  }
  const press = $('[data-press]'); if (press) press.addEventListener('click', () => dispatchEvent(new Event('mi:press')));
  if (ST) { ST.refresh(); setTimeout(() => ST.refresh(), 700); }
  if (location.hash) { const t = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (t) setTimeout(() => MI.lenis ? MI.lenis.scrollTo(t, { offset: -90, immediate: true }) : t.scrollIntoView(), 150); }
  if (FP != null || PP != null) setTimeout(stops, 300);
  if (DEMO) setTimeout(demo, 400);
  dispatchEvent(new Event('mi:ready'));
}
start();
