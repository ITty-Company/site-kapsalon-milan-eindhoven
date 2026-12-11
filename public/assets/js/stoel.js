// «De Stoel» — процедурное гидравлическое барберное кресло, Three.js r170 (единицы — метры, всё из кода, без внешних моделей).
// 9 частей: 0 Voet (основание + кольцо-неделя из 7 сегментов), 1 Pomp (колонна + гармошка), 2 Pedaal, 3 Zitting, 4 Rugleuning,
// 5 Hoofdsteun, 6 Armleuningen, 7 Voetsteun (перфорация InstancedMesh + гравировка MILAN), 8 Kapmantel (ткань с волной).
// mode 'scroll' (главная): поза = чистая функция прогресса секции (?p=0.5 — стоп-кадр; скролл назад восстанавливает всё).
// mode 'seat' | 'ring' | 'pedal' (внутренние страницы): одна часть крупно, короткий скраб/цикл. Mobile: лёгкий режим (без теней/bloom, DPR ≤ 1.25).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const MI = window.MIs || {};
const CFG = window.MI || {};
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ss = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const span = (p, a, b) => ss((p - a) / (b - a));
const V = (x, y, z) => new THREE.Vector3(x, y, z);
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const toM = s => +s.slice(0, 2) * 60 + +s.slice(3);

/* ── canvas-текстуры ── */
function tex(w, h, paint, rep, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); paint(x, w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); }
  t.userData.paint = () => { x.clearRect(0, 0, w, h); paint(x, w, h); t.needsUpdate = true; };
  return t;
}
const speck = (x, w, h, n, a, col) => { for (let i = 0; i < n; i++) { x.fillStyle = col(); x.globalAlpha = a * (.3 + rnd() * .7); const r = 1 + rnd() * 3.2; x.beginPath(); x.ellipse(rnd() * w, rnd() * h, r, r * (.5 + rnd() * .5), rnd() * 3, 0, 7); x.fill(); } x.globalAlpha = 1; };
const stitchBump = () => tex(256, 256, (x, w, h) => {   // каналы обивки + строчка по краю (bumpMap)
  x.fillStyle = '#808080'; x.fillRect(0, 0, w, h);
  for (let k = 1; k < 4; k++) { const X = k * w / 4; const g = x.createLinearGradient(X - 10, 0, X + 10, 0); g.addColorStop(0, '#808080'); g.addColorStop(.5, '#3a3a3a'); g.addColorStop(1, '#808080'); x.fillStyle = g; x.fillRect(X - 10, 0, 20, h); }
  x.strokeStyle = '#b4b4b4'; x.lineWidth = 2; x.setLineDash([6, 5]);
  for (let k = 1; k < 4; k++) { [-14, 14].forEach(o => { x.beginPath(); x.moveTo(k * w / 4 + o, 0); x.lineTo(k * w / 4 + o, h); x.stroke(); }); }
  x.strokeRect(10, 10, w - 20, h - 20); x.setLineDash([]);
  speck(x, w, h, 900, .12, () => rnd() > .5 ? '#9a9a9a' : '#6a6a6a');
}, null, false);
const capeTex = () => tex(256, 256, (x, w, h) => {
  x.fillStyle = '#232747'; x.fillRect(0, 0, w, h);
  x.strokeStyle = 'rgba(140,140,255,.3)'; x.lineWidth = 1.6; for (let k = 0; k < w; k += 16) { x.beginPath(); x.moveTo(k, 0); x.lineTo(k, h); x.stroke(); }
  x.fillStyle = '#ECEEF1'; x.fillRect(0, h - 10, w, 6);
}, [5, 1]);
const engraveTex = () => tex(512, 96, (x, w, h) => {
  x.clearRect(0, 0, w, h); x.fillStyle = 'rgba(20,21,27,.85)'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '800 64px "Mona Sans", Arial, sans-serif'; if ('letterSpacing' in x) x.letterSpacing = '18px'; x.fillText('MILAN', w / 2 + 9, h / 2 + 3);
});
const terrazzo = (dark) => tex(512, 512, (x, w, h) => {
  x.fillStyle = dark ? '#121430' : '#e3e6ea'; x.fillRect(0, 0, w, h);
  const sp = (n, a, r) => { for (let i = 0; i < n; i++) { x.fillStyle = (dark ? ['#262a52', '#6b7180', '#08091c', '#3a3f6a'] : ['#9AA3AE', '#c4c9d0', '#4C5161', '#ffffff'])[(rnd() * 4) | 0]; x.globalAlpha = a * (.4 + rnd() * .6); const q = r * (.4 + rnd()); x.beginPath(); x.ellipse(rnd() * w, rnd() * h, q, q * (.5 + rnd() * .5), rnd() * 3, 0, 7); x.fill(); } x.globalAlpha = 1; };
  sp(5000, dark ? .5 : .45, 1.4); sp(260, dark ? .55 : .5, 3.2);
}, [14, 14]);

/* ── геометрия ── */
const lathe = (pts, seg = 48) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
const phys = o => new THREE.MeshPhysicalMaterial(o), std = o => new THREE.MeshStandardMaterial(o);
function mesh(geo, mat, cast = true) { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; return m; }
function rrect(w, h, r) { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; }
function tube(pts, r, mat, seg = 40, closed = false) { return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed, 'catmullrom', .2), seg, r, 10, closed), mat); }
const dmy = new THREE.Object3D();
const add = (g, m) => (g.add(m), m);

function buildChair(Q) {
  const bump = stitchBump(), eng = engraveTex(), capeT = capeTex();
  document.fonts && document.fonts.ready.then(() => eng.userData.paint());
  const M = {
    chrome: phys({ color: '#eef1f6', metalness: 1, roughness: .13, clearcoat: .3 }),
    satin: phys({ color: '#c9ced6', metalness: 1, roughness: .32 }),
    vinyl: phys({ color: '#1f1fc4', roughness: .36, clearcoat: .7, clearcoatRoughness: .22, bumpMap: bump, bumpScale: 1.6, sheen: 0 }),
    vinylSide: phys({ color: '#1818a0', roughness: .4, clearcoat: .6, clearcoatRoughness: .25 }),
    piping: phys({ color: '#ECEEF1', roughness: .45, clearcoat: .4 }),
    rubber: std({ color: '#14151B', roughness: .78 }),
    hole: std({ color: '#0b0c26', roughness: .9 }),
    engrave: new THREE.MeshBasicMaterial({ map: eng, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
    collar: phys({ color: '#2B2BD9', roughness: .5 }),
    cape: phys({ map: capeT, roughness: .6, sheen: .15, sheenColor: '#4a4ad0', sheenRoughness: .6, side: THREE.DoubleSide }),
    seg: std({ color: '#9AA3AE', metalness: .7, roughness: .3, emissive: '#000000' }),
    today: std({ color: '#D9823F', metalness: .3, roughness: .35, emissive: '#D9823F', emissiveIntensity: .9 }),
  };
  const parts = [], hi = Q.hi;
  const P = (fn, pivot) => { const g = new THREE.Group(); g.userData.pivot = pivot.clone(); fn(g); parts.push(g); return g; };

  // 0 — Voet: хромированное круглое основание + кольцо-неделя (7 сегментов, длина = часы дня)
  P(g => {
    g.add(mesh(lathe([[0, 0], [.3, 0], [.318, .008], [.322, .02], [.31, .034], [.2, .044], [.09, .056], [.066, .072], [0, .074]], hi ? 72 : 40), M.chrome));
    add(g, mesh(new THREE.TorusGeometry(.316, .006, 8, hi ? 72 : 40), M.rubber, false)).rotation.x = Math.PI / 2;
    const hours = (CFG.hours || []).map(([a, b]) => (toM(b) - toM(a)) / 60), segs = [];
    for (let i = 0; i < 7; i++) {
      const a0 = -Math.PI / 2 + i * Math.PI * 2 / 7 + .035, a1 = a0 + Math.PI * 2 / 7 - .07, s = new THREE.Shape(), r0 = .36, r1 = .42;
      s.absarc(0, 0, r1, a0, a1, false); s.absarc(0, 0, r0, a1, a0, true);
      const geo = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false, curveSegments: 18 }); geo.rotateX(-Math.PI / 2);
      const m = mesh(geo, M.seg.clone()); m.userData.h = hours[i] || 8; m.scale.y = .012; segs.push(m); g.add(m);
    }
    g.userData.segs = segs;
  }, V(0, 0, 0));
  // 1 — Pomp: хромированная колонна, резиновая гармошка, муфта
  P(g => {
    add(g, mesh(new THREE.CylinderGeometry(.044, .044, .36, hi ? 36 : 20), M.chrome)).position.y = .25;
    const pts = []; for (let k = 0; k <= 12; k++) pts.push([k % 2 ? .074 : .062, .075 + k * .011]); pts.unshift([0, .075]); pts.push([0, .207]);
    g.add(mesh(lathe(pts, hi ? 36 : 20), M.rubber));
    const col = mesh(new THREE.TorusGeometry(.056, .012, 10, hi ? 36 : 20), M.satin); col.rotation.x = Math.PI / 2; col.position.y = .215; g.add(col);
    add(g, mesh(new THREE.CylinderGeometry(.11, .07, .03, hi ? 36 : 20), M.chrome)).position.y = .43;
  }, V(0, 0, 0));
  // 2 — Pedaal: рычаг (Extrude) с рифлением, ось у колонны
  P(g => {
    const s = rrect(.27, .045, .02), lev = new THREE.ExtrudeGeometry(s, { depth: .032, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 2, curveSegments: 8 });
    lev.translate(.135, 0, -.016); const m = mesh(lev, M.chrome); g.add(m);
    for (let k = 0; k < 6; k++) { const r = mesh(new THREE.BoxGeometry(.012, .008, .05), M.rubber); r.position.set(.17 + k * .017, .027, 0); g.add(r); }
    const hub = mesh(new THREE.CylinderGeometry(.022, .022, .06, 18), M.satin); hub.rotation.x = Math.PI / 2; g.add(hub);
    g.rotation.set(0, -.5, -.16);
  }, V(.06, .11, .04));
  // 3 — Zitting: винил ультрамарин со строчкой + хром-чаша
  P(g => {
    const cush = mesh(new RoundedBoxGeometry(.52, .11, .5, hi ? 5 : 3, .045), [M.vinylSide, M.vinylSide, M.vinyl, M.vinylSide, M.vinylSide, M.vinylSide]); g.add(cush);
    add(g, mesh(new RoundedBoxGeometry(.46, .028, .44, 2, .01), M.chrome)).position.y = -.07;
    const pip = tube([V(-.25, .052, -.24), V(.25, .052, -.24), V(.255, .052, .24), V(-.255, .052, .24)], .006, M.piping, 64, true); g.add(pip);
  }, V(0, .52, .02));
  // 4 — Rugleuning: спинка (каналы), кант, хром-рамка сзади
  P(g => {
    const back = mesh(new RoundedBoxGeometry(.5, .56, .09, hi ? 5 : 3, .04), [M.vinylSide, M.vinylSide, M.vinylSide, M.vinylSide, M.vinyl, M.vinylSide]); g.add(back);
    g.add(tube([V(-.24, -.27, .047), V(.24, -.27, .047), V(.24, .27, .047), V(-.24, .27, .047)], .006, M.piping, 64, true));
    [-.17, .17].forEach(x => { const b = mesh(new THREE.CylinderGeometry(.013, .013, .62, 14), M.chrome); b.position.set(x, -.06, -.06); g.add(b); });
    g.rotation.x = -.12;
  }, V(0, .87, -.23));
  // 5 — Hoofdsteun: подушка на хром-штангах
  P(g => {
    g.add(mesh(new RoundedBoxGeometry(.3, .12, .085, hi ? 4 : 2, .035), [M.vinylSide, M.vinylSide, M.vinylSide, M.vinylSide, M.vinyl, M.vinylSide]));
    [-.07, .07].forEach(x => { const r = mesh(new THREE.CylinderGeometry(.009, .009, .14, 12), M.chrome); r.position.set(x, -.11, -.03); g.add(r); });
  }, V(0, 1.24, -.285));
  // 6 — Armleuningen ×2: хром-трубка + винил-накладка
  P(g => {
    g.userData.sides = [-1, 1].map(s => {
      const sg = new THREE.Group(); g.add(sg);
      sg.add(tube([V(.3 * s, -.2, -.16), V(.31 * s, -.03, -.17), V(.31 * s, .0, -.05), V(.31 * s, .0, .14), V(.305 * s, -.04, .22), V(.3 * s, -.2, .2)], .014, M.chrome, 60));
      const pad = mesh(new RoundedBoxGeometry(.075, .042, .38, 3, .018), M.vinyl); pad.position.set(.31 * s, .028, .03); sg.add(pad);
      return sg;
    });
  }, V(0, .66, 0));
  // 7 — Voetsteun: хром-пластина с перфорацией + гравировка MILAN
  P(g => {
    const s = new THREE.Shape(); s.moveTo(-.2, 0); s.lineTo(.2, 0); s.lineTo(.17, .16); s.lineTo(-.17, .16); s.lineTo(-.2, 0);
    const pl = new THREE.ExtrudeGeometry(s, { depth: .012, bevelEnabled: true, bevelSize: .004, bevelThickness: .003, bevelSegments: 2 }); pl.rotateX(-Math.PI / 2); pl.translate(0, 0, .08);
    g.add(mesh(pl, M.chrome));
    const holes = new THREE.InstancedMesh(new THREE.CylinderGeometry(.007, .007, .004, 10), M.hole, 24); let k = 0;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) { dmy.position.set(-.13 + c * .037 + (r % 2) * .018 - .009, .0165, .02 - r * .032 - .02); dmy.updateMatrix(); holes.setMatrixAt(k++, dmy.matrix); }
    g.add(holes);
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(.2, .036), M.engrave); lab.rotation.x = -Math.PI / 2; lab.position.set(0, .0175, .055); g.add(lab);
    [-.12, .12].forEach(x => g.add(tube([V(x, .01, -.06), V(x * .9, .12, -.16), V(x * .8, .26, -.26)], .009, M.chrome, 24)));
    g.rotation.x = .18;
  }, V(0, .2, .36));
  // 8 — Kapmantel: ткань-накидка по спинке и сиденью, свисает спереди (вершинная волна каждый кадр)
  P(g => {
    const SW = hi ? 40 : 20, SH = hi ? 56 : 28, geo = new THREE.PlaneGeometry(.66, 1, hi ? 40 : 20, SH);
    const path = new THREE.CatmullRomCurve3([V(0, .6, -.205), V(0, .36, -.19), V(0, .13, -.17), V(0, .08, -.11), V(0, .074, .04), V(0, .07, .2), V(0, .01, .29), V(0, -.13, .315), V(0, -.25, .325)]);
    const m = mesh(geo, M.cape); g.add(m);
    const col = mesh(new THREE.TorusGeometry(.085, .018, 10, 28, Math.PI), M.collar); col.position.set(0, .6, -.2); col.rotation.set(Math.PI / 2 + .25, 0, 0); g.add(col);
    const snap = mesh(new THREE.CylinderGeometry(.012, .012, .006, 16), M.chrome); snap.rotation.x = Math.PI / 2 - .3; snap.position.set(0, .61, -.115); g.add(snap);
    g.userData = Object.assign(g.userData, { geo, path, SW, SH, base: geo.attributes.position.array.slice(), t: 0 });
  }, V(0, .52, .02));
  return { parts, M };
}

/* ── сцена ── */
export function initStoel(root, mode = 'scroll') {
  const cv = root.querySelector('.k3-cv'); if (!cv) return;
  const mob = matchMedia('(max-width: 760px)').matches || matchMedia('(pointer:coarse)').matches, RM = !!MI.RM, SCROLL = mode === 'scroll';
  const LIGHT = mode === 'seat';
  const Q = { hi: !mob, dpr: Math.min(devicePixelRatio || 1, mob ? 1.25 : 1.75) };
  let R;
  try { R = new THREE.WebGLRenderer({ canvas: cv, antialias: !mob, powerPreference: 'high-performance', alpha: false }); if (!R.capabilities.isWebGL2) throw 0; }
  catch (e) { root.classList.add('no-gl'); return; }
  R.setPixelRatio(Q.dpr); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = LIGHT ? 1.05 : 1.3; R.outputColorSpace = THREE.SRGBColorSpace;
  R.shadowMap.enabled = Q.hi; R.shadowMap.type = THREE.PCFSoftShadowMap;
  const BG = LIGHT ? '#ECEEF1' : '#0B0C26';
  const S = new THREE.Scene(); S.background = new THREE.Color(BG); S.fog = new THREE.Fog(BG, LIGHT ? 4 : 6, LIGHT ? 11 : 15);
  const pm = new THREE.PMREMGenerator(R); S.environment = pm.fromScene(new RoomEnvironment(), .04).texture; S.environmentIntensity = LIGHT ? .8 : .55;
  const C = new THREE.PerspectiveCamera(32, 1, .03, 60);
  S.add(new THREE.HemisphereLight(LIGHT ? '#ffffff' : '#d8dcff', LIGHT ? '#9AA3AE' : '#262a52', LIGHT ? 1.0 : 1.15));
  const fill = new THREE.DirectionalLight('#ffffff', LIGHT ? .5 : 1.3); fill.position.set(.4, 1.6, 4); S.add(fill);
  const key = new THREE.DirectionalLight('#fff3e2', LIGHT ? 2.4 : 3.6); key.position.set(2.2, 4.4, 2.8); key.castShadow = Q.hi; key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -2.2, right: 2.2, top: 3.8, bottom: -1, near: .5, far: 12 }); key.shadow.bias = -.0004; key.shadow.normalBias = .02; S.add(key);
  const rim = new THREE.DirectionalLight('#8C8CFF', LIGHT ? .5 : 1.6); rim.position.set(-3, 2.4, -2.6); S.add(rim);
  const warm = new THREE.PointLight('#D9823F', 0, 2.2, 1.6); warm.position.set(0, .25, 0); S.add(warm);
  const floor = mesh(new THREE.PlaneGeometry(30, 30), std({ map: terrazzo(!LIGHT), roughness: .62, metalness: 0 }), false); floor.rotation.x = -Math.PI / 2; S.add(floor);
  const blob = mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.MeshBasicMaterial({ map: tex(128, 128, (x, w, h) => { const g = x.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, 'rgba(0,0,0,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }), transparent: true, depthWrite: false }), false);
  blob.rotation.x = -Math.PI / 2; blob.position.y = .002; S.add(blob);

  const world = new THREE.Group(); S.add(world);
  const { parts, M } = buildChair(Q); parts.forEach(p => { p.position.copy(p.userData.pivot); world.add(p); });
  // материалы — копии на часть, чтобы приглушать нефокусные
  parts.forEach(part => { const seen = new Map(), mats = [];
    part.traverse(o => { if (!o.material || o.material === M.engrave) return; const one = m => { if (!seen.has(m)) { const c = m.clone(); seen.set(m, c); mats.push({ m: c, c: c.color.clone() }); } return seen.get(m); };
      o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material); });
    part.userData.mats = mats; part.userData.dim = 0; part.userData.f = 0; });
  const segs = parts[0].userData.segs, cape = parts[8].userData;
  const capeMats = []; parts[8].traverse(o => { if (o.material && !capeMats.includes(o.material)) { o.material.transparent = true; o.material.depthWrite = o.material.map ? false : true; capeMats.push(o.material); } });
  capeMats.sort((a, b) => (b.map ? 1 : 0) - (a.map ? 1 : 0));
  const todayWd = MI.ams ? MI.ams().wd : (new Date().getDay() + 6) % 7;
  segs.forEach((m, i) => { if (i === todayWd) m.material = M.today; });

  // разлёт (смещения от пивота) — накидка улетает первой
  const EXP = [V(0, 0, 0), V(0, .24, 0), V(.62, .1, .2), V(0, .66, .1), V(0, .98, -.25), V(0, 1.22, -.3), V(0, .66, .0), V(0, .26, .6), V(-.95, .95, .35)];
  const ANCH = [V(.3, .04, .1), V(.05, .3, .04), V(.27, .02, 0), V(.22, .06, .15), V(.2, .2, .05), V(.12, .05, .04), V(.31, .03, .15), V(.15, .02, .1), V(.2, .1, .2)];
  const ARM_SPREAD = .26;
  const STEP = [0, 0, 0, 1, 2, 2, 2, 1, 3];      // шаг сборки для каждой части
  const explodeAt = (p, i) => { if (!SCROLL) return 0; const d = i === 8 ? -.04 : (8 - i) * .006; const out = span(p, .25 + d, .34 + d); const back = span(p, .68 + STEP[i] * .04, .715 + STEP[i] * .04); return out * (1 - back); };
  const weekAt = p => SCROLL ? span(p, .54, .585) * (1 - span(p, .655, .69)) : (mode === 'ring' ? 1 : 0);
  const focusAt = p => (!SCROLL || p < .37 || p > .535) ? -1 : clamp(Math.floor((p - .37) / .0183), 0, 8);
  const strokes = p => { if (!SCROLL) return 0; let s = 0; [.885, .915, .945].forEach(a => s += span(p, a, a + .012)); return s / 3; };
  const chairRot = p => SCROLL ? Math.PI * 2 * ss(clamp(p / .17)) * .999 - .62 * span(p, .17, .23) + .62 * span(p, .83, .89) : 0;

  let W = 1, H = 1;
  const port = () => W / H < .8, wide = () => { const a = W / H; return a < .6 ? 1.38 : a < .8 ? 1.25 : a < 1.2 ? 1.15 : a < 1.5 ? 1.05 : 1; };
  function camKeys() {
    const k = wide(), P = port(), lx = P ? 0 : -.42, ly = P ? .25 : 0;
    return [
      { p: 0, pos: V(.45, 1.12, 2.6 * k), look: V(lx, .64 + ly, 0) }, { p: .16, pos: V(.45, 1.12, 2.6 * k), look: V(lx, .64 + ly, 0) },
      { p: .23, pos: V(1.3, 1.3, 2.05 * k), look: V(lx * .5, .7 + ly, 0) },
      { p: .34, pos: V(.5, 1.85, 5.5 * k), look: V(P ? 0 : -.05, 1.2 + ly, 0) }, { p: .53, pos: V(-1.0, 1.95, 5.3 * k), look: V(P ? 0 : -.05, 1.2 + ly, 0) },
      { p: .585, pos: V(P ? 0 : -.55, 1.95 * (P ? 1.3 : 1), 1.25), look: V(P ? 0 : -.55, 0, P ? .1 : 0) }, { p: .66, pos: V(P ? 0 : -.5, 1.85 * (P ? 1.3 : 1), 1.4), look: V(P ? 0 : -.5, 0, P ? .1 : 0) },
      { p: .7, pos: V(1.3, 1.45, 2.8 * k), look: V(lx * .4, .72 + ly, 0) }, { p: .84, pos: V(.9, 1.3, 2.7 * k), look: V(lx * .6, .72 + ly, 0) },
      { p: .9, pos: V(0, 1.15, 2.7 * k), look: V(lx, .74 + ly, 0) }, { p: 1, pos: V(-.05, 1.18, 2.6 * k), look: V(lx, .8 + ly, 0) }];
  }
  let KEYS = [];
  function camAt(p) {
    let a = KEYS[0], b = KEYS[KEYS.length - 1];
    for (let i = 0; i < KEYS.length - 1; i++) if (p >= KEYS[i].p && p <= KEYS[i + 1].p) { a = KEYS[i]; b = KEYS[i + 1]; break; }
    const t = ss((p - a.p) / ((b.p - a.p) || 1));
    return { pos: a.pos.clone().lerp(b.pos, t), look: a.look.clone().lerp(b.look, t) };
  }

  // postFX: bloom + grade (виньетка, зерно, холодно-тёплая цветокоррекция)
  let comp = null, grade = null, bloom = null;
  if (Q.hi) try {
    comp = new EffectComposer(R); comp.addPass(new RenderPass(S, C));
    bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), LIGHT ? .12 : .16, .45, LIGHT ? .95 : .92); comp.addPass(bloom);
    comp.addPass(new OutputPass());
    grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uVig: { value: LIGHT ? .14 : .42 } },
      vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform sampler2D tDiffuse;uniform float uTime,uVig;uniform vec2 uRes;varying vec2 vUv;
        float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
        void main(){vec4 c=texture2D(tDiffuse,vUv);vec2 q=vUv-.5;q.x*=uRes.x/uRes.y;float d=length(q);
          c.rgb*=mix(1.-uVig,1.,smoothstep(.95,.2,d));
          float l=dot(c.rgb,vec3(.299,.587,.114));c.rgb=mix(c.rgb,c.rgb*vec3(.94,.97,1.08),(1.-l)*.5);c.rgb=mix(c.rgb,c.rgb*vec3(1.05,1.,.94),l*.25);
          c.rgb+=(h(vUv*uRes+uTime)-.5)*.035;gl_FragColor=c;}` });
    comp.addPass(grade);
  } catch (e) { comp = null; }

  function size() { W = cv.clientWidth || 1; H = cv.clientHeight || 1; R.setSize(W, H, false); C.aspect = W / H; C.updateProjectionMatrix(); if (comp) { comp.setSize(W, H); comp.setPixelRatio(Q.dpr); } if (grade) grade.uniforms.uRes.value.set(W, H); KEYS = camKeys(); }
  addEventListener('resize', size); size();

  // DOM (главная)
  const labs = SCROLL ? [...root.querySelectorAll('.klab')] : [];
  const svg = root.querySelector('.k3-lines'), lines = [];
  if (svg) labs.forEach(() => { const l = document.createElementNS('http://www.w3.org/2000/svg', 'line'), c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c.setAttribute('r', 3.5); svg.append(l, c); lines.push([l, c]); });
  const head = root.querySelector('.k3-head'), weekBox = root.querySelector('.k3-week'), panel = root.querySelector('.k3-panel'), end = root.querySelector('.k3-end');
  const kpN = root.querySelector('[data-kp-n]'), kpT = root.querySelector('[data-kp-t]'), kpD = root.querySelector('[data-kp-d]'), degEl = root.querySelector('[data-deg]'), todayEl = root.querySelector('[data-k3-today]');
  let STEPS = []; try { STEPS = JSON.parse(root.dataset.steps || '[]'); } catch (e) {}
  const stepL = root.dataset.stepL || 'STEP', todayL = root.dataset.todayL || 'Today';
  if (todayEl && CFG.hours) { const h = CFG.hours[todayWd]; todayEl.textContent = `${todayL} · ${(CFG.days_l || [])[todayWd] || ''} · ${h[0]}–${h[1]}`; }
  const sec = root.closest('section') || root;
  const sTop = () => sec.getBoundingClientRect().top + scrollY;
  const goPart = i => { const p = .37 + (i + .5) * .0183, y = sTop() + p * (sec.offsetHeight - innerHeight); MI.lenis ? MI.lenis.scrollTo(y, { duration: 1.4 }) : scrollTo({ top: y, behavior: 'smooth' }); };
  let hoverDom = -1;
  labs.forEach((b, i) => { b.addEventListener('click', () => goPart(i)); b.addEventListener('mouseenter', () => hoverDom = i); b.addEventListener('mouseleave', () => hoverDom = -1); });

  // пружины и курсор (аддитивно поверх позы)
  const spr = parts.map(() => ({ x: 0, v: 0 })), tilt = { x: 0, y: 0, vx: 0, vy: 0 };
  const mouse = new THREE.Vector2(9, 9), ray = new THREE.Raycaster(); let hover = -1, mx = .5, my = .5;
  const pointerEl = SCROLL ? root : cv;
  pointerEl.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width; my = (e.clientY - r.top) / r.height; mouse.set(mx * 2 - 1, -(my * 2 - 1)); });
  pointerEl.addEventListener('pointerleave', () => { mouse.set(9, 9); hover = -1; });
  const boxes = parts.map(() => new THREE.Box3());
  function pick() {
    if (mouse.x > 5) return -1; ray.setFromCamera(mouse, C); let best = -1, bd = 1e9; const hit = new THREE.Vector3();
    parts.forEach((l, i) => { if (!l.visible) return; boxes[i].setFromObject(l).expandByScalar(.005); if (ray.ray.intersectBox(boxes[i], hit)) { const d = hit.distanceTo(C.position) + (i === 0 || i === 8 ? .4 : 0); if (d < bd) { bd = d; best = i; } } });
    return best;
  }
  cv.addEventListener('click', () => { if (SCROLL && hover >= 0) goPart(hover); else if (!SCROLL) press(); });

  // педаль (contact): нажатие → кресло вверх в 3 рывка, потом мягкий спуск
  let pressT = -10;
  function press() { if (mode !== 'pedal' && mode !== 'seat') return; pressT = clock; }
  addEventListener('mi:press', press);
  const pressAt = t => { const d = t - pressT; if (d < 0 || d > 4.2) return { lift: 0, pd: 0 }; let s = 0, pd = 0;
    [0, .32, .64].forEach(a => { s += ss((d - a) / .16); const q = d - a; if (q > 0 && q < .28) pd = Math.max(pd, Math.sin(q / .28 * Math.PI)); });
    const down = ss((d - 2.6) / 1.2); return { lift: (s / 3) * (1 - down), pd }; };

  const P0 = MI.Q && MI.Q.get('p'); const frozen = P0 != null && SCROLL;
  function progress() { const r = sec.getBoundingClientRect(); return clamp(-r.top / Math.max(1, sec.offsetHeight - (SCROLL ? innerHeight : 0))); }
  let lastR = 0, ps = frozen ? +P0 : progress(), vis = true, last = performance.now(), clock = 0, lastF = -9, slowT = 0, fastT = 0;
  new IntersectionObserver(([e]) => vis = e.isIntersecting, { rootMargin: '15% 0px' }).observe(root);
  const tmp = new THREE.Vector3();
  let fAmt = 0;

  function clothUpdate(fly, dt) {
    const { geo, path, SW, SH, base } = cape, a = geo.attributes.position, amp = .003 + fly * .05, t = clock;
    const pt = new THREE.Vector3(), tg = new THREE.Vector3(), nrm = new THREE.Vector3();
    for (let j = 0; j <= SH; j++) {
      const v = j / SH; path.getPointAt(v, pt); path.getTangentAt(v, tg); nrm.set(0, tg.z, -tg.y).normalize();   // нормаль к пути в плоскости YZ
      for (let i = 0; i <= SW; i++) {
        const u = i / SW - .5, k = j * (SW + 1) + i, au = Math.abs(u), side = Math.max(0, au - .2) * (1 - fly), seatZone = clamp((v - .3) / .12) * (1 - clamp((v - .78) / .1));
        const sag = -side * side * 4.2 * seatZone - side * .25 * clamp((v - .78) / .1), pleat = Math.sin(u * Math.PI * 9) * .011 * clamp(v * 1.5) * (1 - fly * .5);
        const w = .012 + Math.sin(u * 9 + v * 7 + t * (2 + fly * 6)) * amp * (.3 + v) + Math.sin(u * 23 - t * 3.1) * amp * .3;
        const ww = w + pleat, flare = 1 + clamp((v - .3) / .5) * .1;
        a.setXYZ(k, u * .52 * flare * (au > .2 ? 1 - side * .9 * seatZone : 1), pt.y + nrm.y * ww + sag, pt.z + nrm.z * ww);
      }
    }
    a.needsUpdate = true; if (Q.hi) geo.computeVertexNormals();
  }

  function pose(p, dt) {
    const f = focusAt(p), kf = frozen || RM ? 1 : 1 - Math.exp(-6 * dt), wk = weekAt(p), st = strokes(p);
    fAmt += ((f >= 0 ? 1 : 0) - fAmt) * kf;
    const pr = !SCROLL ? pressAt(clock) : { lift: 0, pd: 0 };
    const lift = SCROLL ? st * .13 + (1 - span(p, .87, .885)) * 0 : (mode === 'pedal' || mode === 'seat' ? pr.lift * .13 : 0);
    parts.forEach((L, i) => {
      const e = explodeAt(p, i);
      L.userData.f += ((i === f ? 1 : 0) - L.userData.f) * kf;
      tmp.copy(L.userData.pivot).addScaledVector(EXP[i], e);
      if (i === 8 && port()) { tmp.x += Math.abs(EXP[8].x) * 1.12 * e; tmp.y += .2 * e; }   // портрет: накидка не вылетает за левый край кадра
      if (SCROLL && i > 0) tmp.y += wk * .35;                // в фазе «неделя» всё, кроме основания, уходит вверх за камеру
      if (i >= 3) tmp.y += lift;                                         // гидравлика: всё над колонной поднимается
      const ks = SCROLL && i > 0 ? Math.max(.001, 1 - span(p, .528, .56) * (1 - span(p, .655, .69))) : 1; L.scale.setScalar(ks); L.visible = ks > .01;
      if (i === 1) L.scale.y = ks * (1 + lift * 1.6);
      tmp.y += spr[i].x + L.userData.f * .04;
      L.position.copy(tmp);
      L.rotation.y = (i === 2 ? -.5 : 0) + e * (i === 8 ? 1.4 : i % 2 ? .3 : -.3) + L.userData.f * Math.sin(clock * .7) * .12;
      if (i === 8) { L.rotation.z = e * .5; L.rotation.x = -e * .4; }
      if (i === 2) L.rotation.z = -.16 - (SCROLL ? [.885, .915, .945].reduce((s, a) => s + Math.sin(clamp((p - a) / .02) * Math.PI) * .25, 0) : pr.pd * .3);
      if (i === 6) L.userData.sides.forEach((sg, k) => sg.position.x = (k ? 1 : -1) * ARM_SPREAD * e);
      const dim = fAmt * (1 - L.userData.f) * .62;
      if (Math.abs(dim - L.userData.dim) > .002) { L.userData.dim = dim; L.userData.mats.forEach(q => q.m.color.copy(q.c).multiplyScalar(1 - dim)); }
    });
    // кольцо-неделя: сегменты растут на высоту часов дня, сегодня горит Cognac
    segs.forEach((m, i) => { const today = i === todayWd; m.scale.y = .012 + (m.userData.h / 12) * (.16 * wk + .01) + (today ? .02 * wk : 0); });
    M.today.emissiveIntensity = .35 + wk * .55 + (SCROLL ? 0 : Math.sin(clock * 2) * .2);
    warm.intensity = wk * 1.2 + (mode === 'ring' ? .8 : 0);
    // накидка
    const fly = SCROLL ? explodeAt(p, 8) : 0;
    const capeA = SCROLL ? span(p, .2, .245) * (p > .8 ? .4 + .6 * fly : 1) : 0;
    parts[8].visible = capeA > .01 && parts[8].scale.x > .01; capeMats.forEach(m => { m.opacity = capeA * (m === capeMats[0] ? .62 : 1); });
    clothUpdate(fly, dt);
    // вращение кресла
    world.rotation.y = chairRot(p) + (SCROLL ? 0 : mode === 'ring' ? clock * .12 : (mode === 'seat' ? -.5 + p * 1.2 : -.35 + Math.sin(clock * .25) * .15));
    if (bloom) bloom.strength = (LIGHT ? .1 : .13) + wk * .06;
    // камера
    if (SCROLL) { const c = camAt(p); C.position.copy(c.pos); C.lookAt(c.look); }
    else {
      const P = port();
      if (mode === 'seat') { C.position.set(1.05, 1.18, 1.55 * (P ? 1.5 : 1)); C.lookAt(0, .58, 0); }
      else if (mode === 'ring') { C.position.set(.0, 2.35 * (P ? 1.3 : 1), 1.45); C.lookAt(0, .12, 0); }
      else { C.position.set(1.15, .62, 1.2 * (P ? 1.55 : 1)); C.lookAt(.12, .42, 0); }
    }
    return { f, wk, st };
  }

  const H3 = [root.querySelector('.k3-h'), root.querySelector('.k3-wh'), root.querySelector('.k3-eh')], hOn = [null, null, null];
  const ph = (k, on) => { if (hOn[k] === on || !H3[k]) return; hOn[k] = on; MI.pomp ? MI.pomp(H3[k], on, !on || frozen) : H3[k].classList.toggle('is-in', on); };
  function dom(p, s) {
    if (!SCROLL) return;
    const r = sec.getBoundingClientRect(), inView = r.top < innerHeight * .95 && r.bottom > innerHeight * .4;
    ph(0, inView && p < .17); ph(1, s.wk > .6); ph(2, p > .9);
    if (degEl) degEl.textContent = Math.round(clamp(p / .17) * 360) + '°';
    if (head) { const o = 1 - span(p, .12, .19); head.style.opacity = o.toFixed(3); head.style.visibility = o < .01 ? 'hidden' : 'visible'; }
    if (weekBox) weekBox.classList.toggle('is-on', s.wk > .6);
    if (end) end.classList.toggle('is-on', p > .9);
    // панель: фокус части → неделя → шаги сборки
    let key = -9, n = '', t = '', d = '';
    if (s.f >= 0) { key = s.f; n = '0' + (s.f + 1) + ' / 09'; t = labs[s.f] ? labs[s.f].querySelector('b').textContent : ''; d = labs[s.f] ? labs[s.f].querySelectorAll('span')[1].textContent : ''; }
    else if (p > .68 && p < .845 && STEPS.length) { const k = clamp(Math.floor((p - .68) / .04), 0, 3); key = 20 + k; n = `${stepL} 0${k + 1} / 04`; t = STEPS[k][0]; d = STEPS[k][1]; }
    if (panel) panel.classList.toggle('is-on', key !== -9);
    if (key !== lastF && key !== -9) { lastF = key; kpN.textContent = n; kpT.textContent = t; kpD.textContent = d; if (window.gsap && !RM) window.gsap.fromTo(panel, { y: 8 }, { y: 0, duration: .35, ease: 'back.out(2)' }); }
    if (!labs.length || getComputedStyle(labs[0].parentElement).display === 'none') return;
    const show = span(p, .3, .36) * (1 - span(p, .528, .545));
    const pts = parts.map((L, i) => { tmp.copy(ANCH[i]); L.localToWorld(tmp); tmp.project(C); const x = (tmp.x * .5 + .5) * W; return { i, x, y: (-tmp.y * .5 + .5) * H, left: false }; });
    [...pts].sort((a, b) => a.y - b.y).forEach((q, r) => q.left = r % 2 === 1);
    ['L', 'R'].forEach(sd => {
      const col = pts.filter(q => (sd === 'L') === q.left).sort((a, b) => a.y - b.y); let minY = 96;
      col.forEach(q => { q.ly = Math.max(minY, Math.min(H - 150, q.y - 26)); minY = q.ly + 64; });
      for (let k = col.length - 1, maxY = H - 150; k >= 0; k--) { col[k].ly = Math.min(col[k].ly, maxY); maxY = col[k].ly - 64; }
    });
    pts.forEach(q => {
      const el = labs[q.i], lw = 214, lx = q.left ? Math.max(18, Math.min(W * .07, q.x - lw - 120)) : Math.min(W - lw - 18, Math.max(W * .93 - lw, q.x + 120));
      const o = show > .5 ? 1 : 0;
      el.style.transform = `translate(${lx.toFixed(1)}px,${q.ly.toFixed(1)}px)`; el.style.opacity = o.toFixed(3); el.style.pointerEvents = o > .3 ? 'auto' : 'none';
      el.classList.toggle('is-l', q.left); el.classList.toggle('is-focus', s.f === q.i || hoverDom === q.i || hover === q.i);
      const [ln, c] = lines[q.i], ax = q.left ? lx + lw : lx, ay = q.ly + 24;
      ln.setAttribute('x1', ax); ln.setAttribute('y1', ay); ln.setAttribute('x2', q.x); ln.setAttribute('y2', q.y); ln.style.opacity = (o * .85).toFixed(3);
      c.setAttribute('cx', q.x); c.setAttribute('cy', q.y); c.style.opacity = o.toFixed(3);
    });
  }

  let autoT = 1.2;
  function frame(now) {
    requestAnimationFrame(frame);
    const moving = !SCROLL || Math.abs((frozen ? +P0 : progress()) - ps) > 1e-4 || hover >= 0 || hoverDom >= 0 || spr.some(q => Math.abs(q.v) > 1e-3);
    if (!moving && now - lastR < 32) return;   // в покое — 30 fps (ткань всё равно дышит)
    lastR = now;
    const dtr = (now - last) / 1000, dt = Math.max(0, Math.min(.05, dtr)); last = now;
    if (!vis || document.hidden) return;
    // адаптивный DPR: медленно > 1 с → −0.12, быстро 4 с → +0.06
    if (dtr > 1 / 28 && dtr < .5) { slowT += dtr; fastT = 0; if (slowT > 1 && Q.dpr > .85) { Q.dpr = Math.max(.85, Q.dpr - .12); R.setPixelRatio(Q.dpr); size(); slowT = 0; } }
    else if (dtr <= 1 / 50) { fastT += dtr; slowT = 0; if (fastT > 4 && Q.dpr < Math.min(devicePixelRatio || 1, mob ? 1.25 : 1.75)) { Q.dpr = Math.min(Q.dpr + .06, mob ? 1.25 : 1.75); R.setPixelRatio(Q.dpr); size(); fastT = 0; } }
    if (!frozen && !RM) clock += dt;
    if (mode === 'pedal' && !RM) { autoT -= dt; if (autoT <= 0) { press(); autoT = 5.5; } }
    const target = frozen ? +P0 : progress();
    ps += (target - ps) * (frozen || RM ? 1 : 1 - Math.exp(-5 * dt));
    hover = RM ? -1 : pick();
    parts.forEach((_, i) => { const s = spr[i], goal = (i === hover || i === hoverDom) && i ? .06 : 0; s.v += ((goal - s.x) * 190 - s.v * 19) * dt; s.x += s.v * dt; });
    const tx = mouse.x > 5 ? 0 : (my - .5) * .05, ty = mouse.x > 5 ? 0 : (mx - .5) * .1;
    tilt.vx += ((tx - tilt.x) * 38 - tilt.vx * 8.5) * dt; tilt.x += tilt.vx * dt; tilt.vy += ((ty - tilt.y) * 38 - tilt.vy * 8.5) * dt; tilt.y += tilt.vy * dt;
    const st = pose(ps, dt);
    world.rotation.x = RM ? 0 : tilt.x; world.rotation.y += RM ? 0 : tilt.y;
    dom(ps, st);
    if (grade) grade.uniforms.uTime.value = frozen ? 1 : clock;
    if (comp) comp.render(); else R.render(S, C);
    if (!root._drawn) { root._drawn = 1; root.classList.add('gl-drawn'); }
  }
  requestAnimationFrame(frame);
  root.classList.add('gl-ok');
  MI.stoel = MI.stoel || []; MI.stoel.push({ mode, get p() { return ps; }, dbg: () => ({ cam: C.position.toArray().map(v => +v.toFixed(2)), parts: parts.map(l => l.position.toArray().map(v => +v.toFixed(3))) }) });
}
