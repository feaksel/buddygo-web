import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const $ = (s, r = document) => r.querySelector(s);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sections = [...document.querySelectorAll('.sec')];
const done = () => document.documentElement.classList.add('ready');

/* ---------- DOM: reveals, chapter dots, counters (work without WebGL) ---------- */
sections.forEach(s => s.querySelectorAll('.reveal').forEach((el, i) => el.style.setProperty('--i', i)));
const dots = $('#dots');
sections.forEach(s => {
  const a = document.createElement('a');
  a.href = '#' + s.id; a.title = s.dataset.title; a.setAttribute('aria-label', s.dataset.title);
  dots.append(a);
});
const io = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  e.target.classList.add('in');
}), { threshold: 0.12 });
sections.forEach(s => io.observe(s));
/* ---------- themed service dropdown (listbox pattern) ---------- */
const dd = $('#dd'), ddBtn = $('.dd-btn', dd), ddList = $('.dd-list', dd), opts = [...ddList.children];
let act = 0;
const openDD = open => {
  ddList.hidden = !open; ddBtn.setAttribute('aria-expanded', open);
  if (open) { act = opts.findIndex(o => o.getAttribute('aria-selected') === 'true'); mark(); ddList.focus(); }
};
const mark = () => opts.forEach((o, i) => o.classList.toggle('act', i === act));
const pick = i => {
  opts.forEach((o, k) => o.setAttribute('aria-selected', k === i));
  ddBtn.querySelector('span').textContent = opts[i].firstChild.nextSibling.textContent;
  ddBtn.querySelector('img').src = opts[i].querySelector('img').src;
  openDD(false); ddBtn.focus();
};
ddBtn.addEventListener('click', () => openDD(ddList.hidden));
opts.forEach((o, i) => o.addEventListener('click', () => pick(i)));
ddList.addEventListener('keydown', e => {
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); act = (act + (e.key === 'ArrowDown' ? 1 : opts.length - 1)) % opts.length; mark(); }
  else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(act); }
  else if (e.key === 'Escape' || e.key === 'Tab') { openDD(false); ddBtn.focus(); }
});
document.addEventListener('click', e => { if (!dd.contains(e.target)) openDD(false); });
$('#search').addEventListener('submit', e => {
  e.target.action = 'https://buddygo.co/' + ddList.querySelector('[aria-selected=true]').dataset.v; // service page on the live site
});

/* ---------- WebGL ---------- */
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: $('#gl'), antialias: true, alpha: true }); }
catch { done(); throw new Error('WebGL yok — sayfa düz HTML olarak çalışır'); }
renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 860 ? 1.5 : 2)); // phones: fewer pixels, steadier frames
renderer.toneMapping = THREE.ACESFilmicToneMapping;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
camera.position.set(0, 0, 10);
scene.environmentIntensity = 0.9;
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(-4, 3, 2); scene.add(key);

const mobile = () => innerWidth < 860; // same breakpoint as the CSS stacked layout
const N = innerWidth < 760 ? 6000 : 11000;

/* Sample N points from anything drawable on a 512² canvas — every shape is just a 2D drawing. */
function sample(draw) {
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = g.lineJoin = 'round';
  draw(g);
  const d = g.getImageData(0, 0, S, S).data, hits = [];
  for (let y = 0; y < S; y += 2) for (let x = 0; x < S; x += 2) if (d[(y * S + x) * 4 + 3] > 128) hits.push(x, y);
  const out = new Float32Array(N * 2), k = hits.length / 2;
  for (let i = 0; i < N; i++) {
    const j = (Math.random() * k | 0) * 2;
    out[i * 2] = (hits[j] + Math.random() * 2) / S - 0.5;
    out[i * 2 + 1] = 0.5 - (hits[j + 1] + Math.random() * 2) / S;
  }
  return out;
}
// canvas-unit point -> world (scale, tilt back around X, z jitter / bump)
function pt(u, v, s, rx = 0, z = 0) {
  const x = u * s, y = v * s, c = Math.cos(rx), n = Math.sin(rx);
  return [x, y * c - z * n, y * n + z * c];
}
function place(uv, s, rx = 0, zj = 0.15, bump) {
  const out = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const u = uv[i * 2], v = uv[i * 2 + 1];
    const z = (Math.random() - 0.5) * zj + (bump ? bump(u, v) : 0);
    out.set(pt(u, v, s, rx, z), i * 3);
  }
  return out;
}

/* --- shapes --- */
// pad (256,330,r116) is where the hero photo sits; the four toes are confetti above it
const PAW_S = 8.5, PAD_R = 116 / 512, PAD_Y = 0.5 - 330 / 512;
const paw = g => {
  [[256, 330, 116, 100, 0], [146, 210, 38, 48, -0.5], [212, 152, 40, 50, -0.18], [300, 152, 40, 50, 0.18], [366, 210, 38, 48, 0.5]]
    .forEach(([x, y, a, b, r]) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fill(); });
};
const lonlat = (lo, la) => [(lo - 25.5) * 25.9, 256 - (la - 39) * 33.3];
const TR = [[26.6,41.95],[27.6,41.95],[28,41.65],[29.1,41.25],[30.3,41.2],[31.4,41.3],[32.3,41.75],[33.3,42],[34.9,42.05],[35.3,41.7],[36.3,41.3],[37,41.1],[38.3,40.95],[39.7,41],[40.6,41.2],[41.5,41.55],[42.5,41.45],[43.4,41.1],[43.7,40.7],[43.6,40.1],[44.5,39.75],[44.8,39.6],[44.3,39],[44.5,38.3],[44.3,37.9],[44.8,37.2],[44.2,37.1],[42.4,37.15],[41.2,37.1],[40.2,37.1],[39,36.7],[38,36.85],[37,36.65],[36.7,36.8],[36.4,36.2],[36,35.85],[35.9,36.6],[35,36.6],[34.6,36.8],[34,36.3],[33,36.1],[32.5,36.2],[31.8,36.6],[31,36.85],[30.6,36.8],[30.5,36.3],[29.7,36.2],[29.1,36.6],[28.3,36.75],[27.4,37],[27.25,37.5],[27,38],[26.4,38.3],[26.8,38.8],[26.9,39.4],[26.1,39.5],[26.1,40.1],[26,40.6],[26.3,41],[26.6,41.6]];
const turkey = g => {
  g.beginPath(); TR.forEach(([lo, la], i) => g[i ? 'lineTo' : 'moveTo'](...lonlat(lo, la))); g.fill();
  g.globalCompositeOperation = 'destination-out';
  [[28.2, 40.7, 26, 9], [42.9, 38.6, 13, 8]].forEach(([lo, la, a, b]) => { g.beginPath(); g.ellipse(...lonlat(lo, la), a, b, 0, 0, 7); g.fill(); }); // Marmara, Van
};
const house = g => {
  g.beginPath(); g.moveTo(256, 70); g.lineTo(460, 250); g.lineTo(412, 250); g.lineTo(412, 440); g.lineTo(100, 440); g.lineTo(100, 250); g.lineTo(52, 250); g.closePath(); g.fill();
  g.fillRect(350, 100, 40, 100);
  g.globalCompositeOperation = 'destination-out';
  heartPath(g, 256, 330, 3.2); g.fill();
};
function heartPath(g, cx, cy, k) {
  g.beginPath();
  for (let t = 0; t < 6.3; t += 0.05) {
    const x = 16 * Math.sin(t) ** 3, y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    g.lineTo(cx + x * k, cy - y * k);
  }
}
const phone = g => {
  g.lineWidth = 16; g.beginPath(); g.roundRect(146, 30, 220, 452, 40); g.stroke();
  g.fillRect(226, 58, 60, 8);
  [[110], [210], [310]].forEach(([y]) => { g.beginPath(); g.arc(196, y + 30, 22, 0, 7); g.fill(); g.fillRect(232, y + 14, 100, 12); g.fillRect(232, y + 36, 64, 10); });
  g.beginPath(); g.roundRect(176, 410, 160, 40, 20); g.fill();
};
const ROUTE = [[96, 480], [96, 288], [224, 288], [224, 160], [352, 160], [352, 96], [480, 96]];
const streets = g => {
  g.lineWidth = 5;
  for (let k = 32; k < 512; k += 64) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 512); g.moveTo(0, k); g.lineTo(512, k); g.stroke(); }
  g.globalAlpha = 0.6; g.beginPath(); g.arc(416, 384, 48, 0, 7); g.fill(); // park
};
const shield = g => {
  g.beginPath(); g.moveTo(256, 40); g.bezierCurveTo(330, 90, 400, 96, 440, 96); g.bezierCurveTo(440, 300, 380, 410, 256, 480);
  g.bezierCurveTo(132, 410, 72, 300, 72, 96); g.bezierCurveTo(112, 96, 182, 90, 256, 40); g.fill();
  g.globalCompositeOperation = 'destination-out'; g.lineWidth = 40;
  g.beginPath(); g.moveTo(172, 260); g.lineTo(236, 324); g.lineTo(352, 196); g.stroke();
};
const heart = g => { heartPath(g, 256, 270, 13.5); g.fill(); };
// final chapter: the real BuddyGo wordmark (vector, from the brand blog) drawn into the sampler
const logo = new Image(); logo.src = 'assets/buddygo-wordmark.svg';
await Promise.race([Promise.all([logo.decode().catch(() => {}), document.fonts.load('800 100px Fraunces')]), new Promise(r => setTimeout(r, 2500))]);
const LW = 496, LH = LW * (logo.naturalHeight / logo.naturalWidth || 0.34);
const word = g => g.drawImage(logo, 8, 256 - LH / 2, LW, LH);
const wordUV = sample(word);
const logoRGB = (() => { // colour of the wordmark under each sampled dot
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d', { willReadFrequently: true });
  word(g); const d = g.getImageData(0, 0, 512, 512).data, out = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const x = Math.min(511, (wordUV[i * 2] + 0.5) * 512 | 0), y = Math.min(511, (0.5 - wordUV[i * 2 + 1]) * 512 | 0), o = (y * 512 + x) * 4;
    out.set(d[o + 3] ? [d[o] / 255, d[o + 1] / 255, d[o + 2] / 255] : [0.35, 0.46, 0.97], i * 3);
  }
  return out;
})();

const MAP_S = 7.2, MAP_RX = -0.5, ST_S = 6, ST_RX = -1.05;
const shapes = [
  place(sample(paw), PAW_S),
  place(sample(turkey), MAP_S, MAP_RX, 0.05, u => Math.sin(u * 14) * 0.08),
  place(sample(house), 4.4),
  place(sample(phone), 4.6, 0, 0.1),
  place(sample(streets), ST_S, ST_RX, 0.03),
  place(sample(shield), 4.4),
  place(sample(heart), 4.6),
  place(wordUV, 7.5, 0, 0.1),
];
// where each chapter's shape sits [x, y] (desktop / mobile)
const OFF = [[3.7, 1.1], [2.0, -0.3], [-2.7, 0], [2.7, 0], [-1.6, -0.2], [3.2, 0], [-2.7, 0], [0, 1.9]];
const SC_M = [1, 1.0, 1, 1, 0.95, 1, 1, 0.8]; // per-chapter scale on phones (map & streets are wide)

/* --- particles --- */
const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), size = new Float32Array(N);
const delay = new Float32Array(N), swirl = new Float32Array(N * 3), scatter = new Float32Array(N * 3);
const palette = [new THREE.Color(0x5876f8), new THREE.Color(0x60c3ff), new THREE.Color(0xffc94a)]; // brand, brand-2, accent (same as CSS tokens)
for (let i = 0; i < N; i++) {
  const r = Math.random(), c = palette[r < 0.55 ? 0 : r < 0.85 ? 1 : 2]; // 55% brand · 30% brand-2 · 15% accent
  col.set([c.r, c.g, c.b], i * 3);
  size[i] = 0.5 + Math.random() ** 2 * 1.4;
  delay[i] = Math.random();
  const v = new THREE.Vector3().randomDirection();
  swirl.set([v.x * 1.2, v.y * 1.2, v.z * 1.2], i * 3);
  v.multiplyScalar(5 + Math.random() * 6); scatter.set([v.x, v.y, v.z], i * 3);
}
const geo = new THREE.BufferGeometry();
geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
geo.setAttribute('aLogo', new THREE.BufferAttribute(logoRGB, 3));
const mat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  uniforms: { uAlpha: { value: 1 }, uScale: { value: 1 }, uLogo: { value: 0 }, uTime: { value: 0 }, uPx: { value: 1 }, uMouse: { value: new THREE.Vector2(9, 9) }, uAspect: { value: 1 } },
  vertexShader: /* glsl */`
    attribute vec3 aColor, aLogo; attribute float aSize;
    uniform float uTime, uPx, uAspect, uLogo, uScale; uniform vec2 uMouse;
    varying vec3 vC; varying float vA;
    void main(){
      vec3 p = position + 0.018 * vec3(sin(uTime*1.3 + aSize*40.), cos(uTime*1.1 + aSize*31.), 0.)
        + vec3(0., 0.045 * sin(uTime*1.4 + position.x*1.3), 0.09 * sin(uTime*1.1 + position.x*0.9 + position.y*0.7)); // soft wave
      vec4 mv = modelViewMatrix * vec4(p, 1.);
      vec4 cp = projectionMatrix * mv;
      vec2 d = (cp.xy / cp.w - uMouse) * vec2(uAspect, 1.);
      float l = length(d);
      cp.xy += d / max(l, 1e-3) * vec2(1. / uAspect, 1.) * smoothstep(.22, 0., l) * .07 * cp.w; // cursor pushes dots away
      gl_Position = cp;
      gl_PointSize = aSize * uPx * (24. + 4. * sin(uTime * 2. + aSize * 90.)) / -mv.z * clamp(pow(uScale, .6), .6, 1.3); // smaller shape -> smaller dots
      vC = mix(aColor, aLogo, uLogo); vA = .9;
    }`,
  fragmentShader: /* glsl */`
    varying vec3 vC; varying float vA; uniform float uAlpha;
    void main(){
      float d = length(gl_PointCoord - .5);
      if (d > .5) discard;
      gl_FragColor = vec4(vC, smoothstep(.5, .38, d) * vA * uAlpha); // crisp confetti dot
    }`,
});
const group = new THREE.Group();
group.add(new THREE.Points(geo, mat));
scene.add(group);

/* --- 3D BuddyGo pin: glossy teardrop with an embossed paw --- */
const prof = [new THREE.Vector2(0, -1.4)];
for (let a = -40; a <= 90; a += 5) { const r = a * Math.PI / 180; prof.push(new THREE.Vector2(0.9 * Math.cos(r), 0.3 + 0.9 * Math.sin(r))); }
const pin = new THREE.Group();
pin.add(new THREE.Mesh(new THREE.LatheGeometry(prof, 64),
  new THREE.MeshPhysicalMaterial({ color: 0x5876f8, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08, metalness: 0.1 })));
const pawShapes = [[0, -0.12, 0.25], [-0.27, 0.13, 0.1], [-0.1, 0.28, 0.1], [0.1, 0.28, 0.1], [0.27, 0.13, 0.1]].map(([x, y, r]) => {
  const s = new THREE.Shape(); s.absarc(x, y, r, 0, Math.PI * 2); return s;
});
const pawMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(pawShapes, { depth: 0.12, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02 }),
  new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.3, clearcoat: 1 }));
pawMesh.position.set(0, 0.32, 0.8); pin.add(pawMesh);
const glowTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(31,35,64,.45)'); gr.addColorStop(1, 'rgba(31,35,64,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
})();
const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, depthWrite: false }));
glow.scale.set(2.4, 0.7, 1); glow.position.y = -1.6; pin.add(glow);
pin.scale.setScalar(0.001);
group.add(pin);

/* --- walk route (tube revealed with drawRange) --- */
const routePts = ROUTE.map(([x, y]) => new THREE.Vector3(...pt(x / 512 - 0.5, 0.5 - y / 512, ST_S, ST_RX, 0.06)));
const routeCurve = new THREE.CatmullRomCurve3(routePts, false, 'catmullrom', 0.05);
const routeGeo = new THREE.TubeGeometry(routeCurve, 300, 0.055, 8);
const routeMat = new THREE.MeshBasicMaterial({ color: 0xffb81f, transparent: true, opacity: 0 });
const route = new THREE.Mesh(routeGeo, routeMat); group.add(route);
const routeCount = routeGeo.index.count;

/* --- city labels on the map --- */
const CITIES = [['İstanbul', 29, 41.02, 'istanbul'], ['Ankara', 32.85, 39.93, 'ankara'], ['İzmir', 27.14, 38.42, 'izmir'], ['Antalya', 30.7, 36.9, 'antalya'], ['Bursa', 29.06, 40.19, 'bursa'], ['Adana', 35.32, 37, 'adana'], ['Trabzon', 39.72, 41, 'trabzon'], ['Eskişehir', 30.52, 39.78, 'eskisehir']]
  .map(([n, lo, la, slug]) => {
    const [x, y] = lonlat(lo, la);
    const el = document.createElement('a'); el.href = 'https://buddygo.co/turkiye/' + slug; el.target = '_blank'; el.rel = 'noopener'; el.tabIndex = -1; el.className = 'city' + (/Bursa|Eskişehir|Adana|Antalya/.test(n) ? ' minor' : ''); el.textContent = n; $('#labels').append(el);
    return { el, v: new THREE.Vector3(...pt(x / 512 - 0.5, 0.5 - y / 512, MAP_S, MAP_RX, 0.05)) };
  });

// pin keyframes per chapter (group-local): [x, y, z, scale]
const istanbul = CITIES[0].v;
const routeAt = t => routeCurve.getPointAt(Math.min(Math.max(t, 0), 1));
const pinKey = (i, f) => {
  if (i === 1) return [istanbul.x, istanbul.y + 0.75, istanbul.z, 0.42];
  if (i === 4) { const p = routeAt(f); return [p.x, p.y + 0.6, p.z, 0.34]; }
  return [0, 0, 0, 0.001];
};

/* ---------- scroll + pointer ---------- */
let target = 0, cur = 0, frac4 = 0;
const mouse = new THREE.Vector2(9, 9);
let baseScale = 1;
function readScroll() {
  const y = scrollY + innerHeight * 0.5, tops = sections.map(s => s.offsetTop);
  let i = tops.findLastIndex(t => t <= y); if (i < 0) i = 0;
  const end = tops[i + 1] ?? tops[i] + sections[i].offsetHeight;
  const f = Math.min(Math.max((y - tops[i]) / (end - tops[i]), 0), 1);
  target = i + (i < sections.length - 1 ? f : 0);
  dots.querySelectorAll('a').forEach((a, k) => a.classList.toggle('on', k === Math.round(target - 0.3)));
}
addEventListener('scroll', readScroll, { passive: true });
addEventListener('pointermove', e => {
  mouse.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  mat.uniforms.uMouse.value.copy(mouse);
});
document.addEventListener('pointerleave', () => mat.uniforms.uMouse.value.set(9, 9));
// Desktop: one fixed full-screen canvas.
// Phones: the canvas is placed *inside the page* over the gap the shape lives in, so the browser scrolls it
// together with the cards (no frame of lag = no rubber-banding). JS only re-places it when the shape hops gaps.
const cv = renderer.domElement, labelsEl = $('#labels');
let VH = innerHeight, SCREEN_H = innerHeight, lastW = 0, slotTop = -1, slotH = -1;
function setCanvas(W, H) {
  renderer.setSize(W, H, false); VH = H;
  camera.aspect = W / H; camera.updateProjectionMatrix(); mat.uniforms.uAspect.value = camera.aspect;
}
function placeSlot(top, h) { // phones only; small layout wobbles (reveal animations) are ignored
  if (Math.abs(top - slotTop) < 30 && Math.abs(h - slotH) < 30) return;
  slotTop = top; slotH = h;
  for (const el of [cv, labelsEl]) { el.style.top = top + 'px'; el.style.height = h + 'px'; }
  setCanvas(innerWidth, h);
}
function resize() {
  const W = innerWidth, mob = mobile();
  document.documentElement.classList.toggle('m-stage', mob);
  if (W === lastW && (mob || cv.clientHeight === VH)) return readScroll(); // phone URL bar: nothing to do
  lastW = W; SCREEN_H = innerHeight; slotTop = slotH = -1;
  mat.uniforms.uPx.value = renderer.getPixelRatio() * SCREEN_H / 900;
  baseScale = mob ? Math.min(0.62, W / SCREEN_H * 0.95) : Math.min(1, W / SCREEN_H / 1.6);
  if (!mob) { for (const el of [cv, labelsEl]) el.style.top = el.style.height = ''; setCanvas(W, cv.clientHeight || innerHeight); }
  readScroll();
}
addEventListener('resize', resize); resize();

// hero: put the paw's main pad exactly behind the photo, wherever CSS laid it out
const heroImg = $('.hero-photo img'), HW = Math.tan(Math.PI / 9) * 10; // half view height at z=0 (fov 40, cam z 10)
function heroFit() {
  const r = heroImg.getBoundingClientRect(), top = cv.getBoundingClientRect().top; // relative to the canvas
  const x = ((r.left + r.width / 2) / innerWidth * 2 - 1) * HW * camera.aspect;
  const y = (1 - (r.top - top + r.height / 2) / VH * 2) * HW;
  const s = (r.width / 2 / VH * 2 * HW) * 1.12 / (PAD_R * PAW_S); // 12% ring of dots around the photo
  return [x, y - PAD_Y * PAW_S * s, s];
}

// desktop: centre each chapter's shape in the free space beside its card, scaled to fit (never over the card)
const BOX = shapes.map(a => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (let i = 0; i < a.length; i += 3) { x0 = Math.min(x0, a[i]); x1 = Math.max(x1, a[i]); y0 = Math.min(y0, a[i + 1]); y1 = Math.max(y1, a[i + 1]); }
  return [x1 - x0, y1 - y0]; });
const sideFit = i => {
  const sec = sections[i], el = sec.querySelector('.card,.plain'), r = el.getBoundingClientRect(), wpp = 2 * HW / VH;
  const [a, b] = sec.classList.contains('r') ? [24, r.left - 24] : [r.right + 24, innerWidth - 56];
  const persp = i === 4 ? 0.7 : 1; // tilted street grid: its near edge projects wider than its box
  const s = persp * Math.min(1.15, (b - a) * wpp * 0.88 / BOX[i][0], VH * wpp * 0.66 / BOX[i][1]);
  return [((a + b) / 2 / innerWidth * 2 - 1) * HW * camera.aspect, OFF[i][1], s];
};

const LAST = shapes.length - 1; // final chapter = wordmark

// phones: the shape lives in the empty gap between two content blocks and scrolls with it;
// it morphs as the gap rises, and fades near the screen edges so hopping to the next gap is invisible
const contentSpan = sec => { let t = 1e9, b = -1e9;
  for (const c of sec.children) { if (c.classList.contains('trail')) continue; const r = c.getBoundingClientRect(); if (r.height) { t = Math.min(t, r.top); b = Math.max(b, r.bottom); } }
  return [t, b]; };
function phoneStage() { // which gap (k) the shape is in; top/h in page coordinates, c = gap centre on screen
  const R = sections.map(contentSpan), ph = heroImg.getBoundingClientRect(), sy = scrollY, aim = SCREEN_H * 0.42;
  let best = { k: 0, c: ph.top + ph.height / 2, top: 0, h: ph.bottom + sy + 40 };
  for (let k = 1; k < sections.length; k++) {
    const c = (R[k - 1][1] + R[k][0]) / 2;
    if (Math.abs(c - aim) < Math.abs(best.c - aim)) best = { k, c, top: R[k - 1][1] + sy, h: R[k][0] - R[k - 1][1] };
  }
  best.alpha = clamp(1.7 - Math.abs(best.c - aim) / (SCREEN_H * 0.4)); // full strength across most of the screen, fades only at the edges
  return best;
}

/* ---------- loop ---------- */
const ease = t => t * t * (3 - 2 * t);
const clamp = t => t < 0 ? 0 : t > 1 ? 1 : t;
const lerp = (a, b, t) => a + (b - a) * t;
const km = $('#km'), mins = $('#min');
let intro = reduce ? 1 : 0, last = performance.now();
const v3 = new THREE.Vector3();

function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.05); last = now;
  cur = reduce ? target : lerp(cur, target, 1 - Math.exp(-dt * 4.5));
  intro = Math.min(intro + dt / 2.2, 1);
  let base, m, gx, gy, gs, alpha = 1, hf;
  if (mobile()) {
    const st = phoneStage(); alpha = st.alpha;
    placeSlot(st.top - st.h * 0.35, st.h * 1.7); // canvas overhangs the gap (hidden behind the cards) so flying dots never hit its edge
    if (st.k === 0) { base = 0; m = 0; [gx, gy, gs] = hf = heroFit(); frac4 = 0; }
    else {
      const H = SCREEN_H; base = st.k - 1; m = ease(clamp((H * 0.8 - st.c) / (H * 0.42)));
      const wpp = 2 * HW / VH, fitS = i => SC_M[i] * Math.min(0.8 / 1.7 * 2 * HW / BOX[i][1], innerWidth * 0.86 * wpp / BOX[i][0]); // 80% of the gap
      gx = 0; gy = 0; gs = lerp(fitS(base), fitS(st.k), m); // centred in its own little canvas
      frac4 = st.k === 4 ? clamp((H * 0.62 - st.c) / (H * 0.35)) : st.k > 4 ? 1 : 0;
    }
  } else {
    hf = heroFit();
    base = Math.min(Math.floor(cur), shapes.length - 1);
    const f = cur - base, nx = Math.min(base + 1, LAST);
    m = ease(clamp((f - 0.55) / 0.4));                 // morph only in the last part of a chapter
    const fit = i => (i === 0 ? hf : i === LAST ? [...OFF[LAST], baseScale] : sideFit(i));
    const p0 = fit(base), p1 = fit(nx);
    gx = lerp(p0[0], p1[0], m); gy = lerp(p0[1], p1[1], m); gs = lerp(p0[2], p1[2], m);
    frac4 = base === 4 ? clamp(f / 0.55) : base > 4 ? 1 : 0;
  }
  const A = shapes[base], B = shapes[Math.min(base + 1, shapes.length - 1)];
  const ie = 1 - (1 - intro) ** 3;

  for (let i = 0; i < N; i++) {
    const t = ease(clamp((m - delay[i] * 0.35) / 0.65)), sw = Math.sin(t * Math.PI), j = i * 3;
    for (let k = 0; k < 3; k++) {
      const p = A[j + k] + (B[j + k] - A[j + k]) * t + swirl[j + k] * sw;
      pos[j + k] = ie < 1 ? scatter[j + k] + (p - scatter[j + k]) * ie : p;
    }
  }
  geo.attributes.position.needsUpdate = true;

  group.position.set(gx, gy, 0);
  const free = base === 0 ? m : 1, idle = reduce ? 0 : 1; // free = 0 while glued to the hero photo
  group.scale.setScalar(gs * (1 + free * idle * 0.02 * Math.sin(now / 900)));  // slow breathing
  const tilt = free * idle * Math.sin(now / 3200) * 0.12;  // slow idle sway, independent of scrolling
  group.rotation.y = lerp(group.rotation.y, free * mouse.x * 0.12 * (mouse.x < 2) + tilt, 0.08);
  group.rotation.x = lerp(group.rotation.x, free * (-mouse.y * 0.06 * (mouse.y < 2) + idle * Math.sin(now / 2600) * 0.05), 0.08);
  group.rotation.z = lerp(group.rotation.z, free * idle * Math.sin(now / 4100) * 0.03, 0.08);

  // weights of chapters for map labels / route
  const w = k => (k === base ? 1 - m : k === base + 1 ? m : 0);
  routeGeo.setDrawRange(0, Math.floor(routeCount * frac4 / 3) * 3);
  routeMat.opacity = w(4) * alpha;
  mat.uniforms.uAlpha.value = alpha; mat.uniforms.uScale.value = gs * VH / SCREEN_H; // dot size follows on-screen shape size
  if (km) { km.textContent = (frac4 * 2.4).toFixed(2); mins.textContent = Math.round(frac4 * 38); }

  const k1 = pinKey(base, frac4), k2 = pinKey(Math.min(base + 1, LAST), frac4);
  pin.position.set(lerp(k1[0], k2[0], m), lerp(k1[1], k2[1], m) + Math.sin(now / 600) * 0.08, lerp(k1[2], k2[2], m));
  pin.scale.setScalar(Math.max(lerp(k1[3], k2[3], m) * alpha, 0.001));
  pin.rotation.y = Math.sin(now / 1400) * 0.5 + mouse.x * 0.4 * (mouse.x < 2);

  const wm = w(1);
  CITIES.forEach(({ el, v }, i) => {
    v3.copy(v); group.localToWorld(v3).project(camera);
    const op = clamp(wm * 1.6 - 0.6) * alpha; el.style.opacity = op;
    el.style.pointerEvents = op > 0.6 ? 'auto' : 'none'; el.tabIndex = op > 0.6 ? 0 : -1;
    el.style.transform = `translate(${(v3.x + 1) / 2 * innerWidth}px,${(1 - v3.y) / 2 * VH}px) translate(-50%,-130%)`;
  });

  mat.uniforms.uTime.value = reduce ? 0 : now / 1000;
  camera.position.x = lerp(camera.position.x, free * mouse.x * 0.25 * (mouse.x < 2), 0.05);
  mat.uniforms.uLogo.value = w(LAST);
  camera.lookAt(0, 0, 0);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(t => { last = t; frame(t); done(); });
