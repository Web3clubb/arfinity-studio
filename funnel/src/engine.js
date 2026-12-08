// The Arfinity "content engine": an infinity loop of live content frames
// (vertical shorts, YouTube long-form, Meta ads) flowing on a glowing rail.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { CARD_VERT, CARD_FRAG, RAIL_VERT, RAIL_FRAG, DUST_VERT, DUST_FRAG, GRADE_SHADER } from './shaders.js';

const TAU = Math.PI * 2;
const COLORS = {
  orange: new THREE.Color('#ff5a1f'),
  amber: new THREE.Color('#ffb347'),
  teal: new THREE.Color('#19c3b1'),
  bone: new THREE.Color('#f1ece2'),
};

// ── Path: a 3D lemniscate (infinity), arc-length parameterised ───────────────
const A = 7.6, B = 8.6, C = 1.6;
function lem(t, out) {
  const s = Math.sin(t), c = Math.cos(t), d = 1 + s * s;
  return out.set((A * c) / d, (B * s * c) / d, C * s);
}
const LUT_N = 1024;
const lutPos = new Float32Array((LUT_N + 1) * 3);
const lutTan = new Float32Array((LUT_N + 1) * 3);
let PATH_LEN = 0;
(() => {
  const S = 6000;
  const pts = new Float32Array((S + 1) * 3);
  const cum = new Float32Array(S + 1);
  const v = new THREE.Vector3(), pv = new THREE.Vector3();
  for (let i = 0; i <= S; i++) {
    lem((i / S) * TAU, v);
    pts.set([v.x, v.y, v.z], i * 3);
    if (i > 0) cum[i] = cum[i - 1] + v.distanceTo(pv);
    pv.copy(v);
  }
  PATH_LEN = cum[S];
  let j = 0;
  for (let k = 0; k <= LUT_N; k++) {
    const target = (k / LUT_N) * PATH_LEN;
    while (j < S - 1 && cum[j + 1] < target) j++;
    const f = (target - cum[j]) / Math.max(1e-6, cum[j + 1] - cum[j]);
    for (let a = 0; a < 3; a++) lutPos[k * 3 + a] = pts[j * 3 + a] + (pts[(j + 1) * 3 + a] - pts[j * 3 + a]) * f;
  }
  for (let k = 0; k <= LUT_N; k++) {
    const kp = (k + 1) % LUT_N, km = (k - 1 + LUT_N) % LUT_N;
    const tx = lutPos[kp * 3] - lutPos[km * 3], ty = lutPos[kp * 3 + 1] - lutPos[km * 3 + 1], tz = lutPos[kp * 3 + 2] - lutPos[km * 3 + 2];
    const l = Math.hypot(tx, ty, tz) || 1;
    lutTan.set([tx / l, ty / l, tz / l], k * 3);
  }
})();
function sample(u, pos, tan) {
  u -= Math.floor(u);
  const f = u * LUT_N, i = f | 0, r = f - i, j = i + 1;
  pos.set(
    lutPos[i * 3] + (lutPos[j * 3] - lutPos[i * 3]) * r,
    lutPos[i * 3 + 1] + (lutPos[j * 3 + 1] - lutPos[i * 3 + 1]) * r,
    lutPos[i * 3 + 2] + (lutPos[j * 3 + 2] - lutPos[i * 3 + 2]) * r,
  );
  if (tan) {
    tan.set(
      lutTan[i * 3] + (lutTan[j * 3] - lutTan[i * 3]) * r,
      lutTan[i * 3 + 1] + (lutTan[j * 3 + 1] - lutTan[i * 3 + 1]) * r,
      lutTan[i * 3 + 2] + (lutTan[j * 3 + 2] - lutTan[i * 3 + 2]) * r,
    ).normalize();
  }
}
class LemCurve extends THREE.Curve {
  getPoint(t, target = new THREE.Vector3()) { sample(t, target); return target; }
}

// ── Card slots along the loop: V W A V W A … ────────────────────────────────
const KINDS = [
  { w: 0.9, h: 1.6 },   // 0 vertical short (9:16)
  { w: 1.9, h: 1.07 },  // 1 YouTube long-form (16:9)
  { w: 1.3, h: 1.625 }, // 2 Meta ad (4:5)
];
const PER_KIND = 9;
const GAP = 0.22;
const slots = [];
{
  let s = 0;
  for (let k = 0; k < PER_KIND; k++) {
    for (let kind = 0; kind < 3; kind++) {
      const K = KINDS[kind];
      slots.push({ kind, k, w: K.w, h: K.h, s0: s + K.w / 2 });
      s += K.w + GAP;
    }
  }
  slots.forEach((sl, i) => {
    sl.base = sl.s0 / s;
    sl.rank = ((i * 0.6180339887) % 1) * slots.length;
    sl.seed = ((Math.sin(i * 91.17) * 43758.5453) % 1 + 1) % 1;
    sl.zOff = (sl.seed - 0.5) * 0.6;
  });
  var FIT = PATH_LEN / s; // eslint-disable-line no-var
}

export function createEngine(canvas) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, powerPreference: 'high-performance' });
  } catch (e) {
    return null;
  }
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.setClearColor('#060607', 1);

  const isMobile = matchMedia('(max-width: 820px)').matches || /Mobi|Android/i.test(navigator.userAgent);
  let pr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 1.75);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#060607');
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);
  camera.position.set(0, 0, 28);

  const world = new THREE.Group();
  scene.add(world);

  // Tweenable state (driven by GSAP from intro / funnel).
  const p = {
    draw: 0, density: 0, speed: 0, twist: 0.25,
    camX: 0, camY: 0, camZ: 28, lookX: 0, lookY: 0, lookZ: 0,
    offX: 0, offY: 0, rotY: 0, rotX: 0,
    focusV: 1, focusW: 1, focusA: 1,
    bloom: 0.9, aberr: 0, vig: 1, glow: 0,
    shake: 0, dust: 0.45, warp: 0, head: 0, portrait: 0,
  };

  // ── cards ──
  const cardMats = [];
  const meshes = KINDS.map((K, kind) => {
    const mat = new THREE.ShaderMaterial({
      vertexShader: CARD_VERT,
      fragmentShader: CARD_FRAG,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 }, uKind: { value: kind }, uAspect: { value: K.w / K.h },
        uFocus: { value: 1 }, uGlow: { value: 0 },
        uOrange: { value: COLORS.orange }, uAmber: { value: COLORS.amber },
        uTeal: { value: COLORS.teal }, uBone: { value: COLORS.bone },
      },
    });
    cardMats.push(mat);
    const geo = new THREE.PlaneGeometry(1, 1);
    const seeds = new Float32Array(PER_KIND);
    slots.filter((s) => s.kind === kind).forEach((s, i) => (seeds[i] = s.seed));
    geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 1));
    const mesh = new THREE.InstancedMesh(geo, mat, PER_KIND);
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    world.add(mesh);
    return mesh;
  });

  // ── rail ──
  const railMat = new THREE.ShaderMaterial({
    vertexShader: RAIL_VERT,
    fragmentShader: RAIL_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uDraw: { value: 0 }, uPulse: { value: 0 }, uPortrait: { value: 0 }, uColor: { value: COLORS.orange.clone().multiplyScalar(1.6) } },
  });
  const rail = new THREE.Mesh(new THREE.TubeGeometry(new LemCurve(), 700, 0.035, 6, true), railMat);
  rail.frustumCulled = false;
  world.add(rail);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(1, 20, 20),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 2.2, 0.6), toneMapped: false }),
  );
  world.add(head);

  // ── dust ──
  const DUST = isMobile ? 900 : 1600;
  const dpos = new Float32Array(DUST * 3), dseed = new Float32Array(DUST);
  for (let i = 0; i < DUST; i++) {
    dpos[i * 3] = (Math.random() - 0.5) * 80;
    dpos[i * 3 + 1] = (Math.random() - 0.5) * 50;
    dpos[i * 3 + 2] = (Math.random() - 0.5) * 68;
    dseed[i] = Math.random();
  }
  const dgeo = new THREE.BufferGeometry();
  dgeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
  dgeo.setAttribute('aSeed', new THREE.BufferAttribute(dseed, 1));
  const dustMat = new THREE.ShaderMaterial({
    vertexShader: DUST_VERT,
    fragmentShader: DUST_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uPR: { value: pr }, uTravel: { value: 0 }, uAlpha: { value: 0.5 }, uWarm: { value: COLORS.orange }, uCool: { value: COLORS.teal } },
  });
  const dust = new THREE.Points(dgeo, dustMat);
  dust.frustumCulled = false;
  scene.add(dust);

  // ── post ──
  const rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.9, 0.55, 0.62);
  composer.addPass(bloom);
  const grade = new ShaderPass(GRADE_SHADER);
  composer.addPass(grade);
  composer.addPass(new OutputPass());

  // ── sizing ──
  let W = 1, H = 1;
  let portrait = false;
  function resize() {
    W = window.innerWidth; H = window.innerHeight;
    renderer.setPixelRatio(pr);
    renderer.setSize(W, H, false);
    composer.setPixelRatio(pr);
    composer.setSize(W, H);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    dustMat.uniforms.uPR.value = pr;
    portrait = W / H < 0.9;
  }
  resize();
  p.portrait = portrait ? 1 : 0;
  window.addEventListener('resize', resize);

  // ── pointer parallax ──
  const ptr = { x: 0, y: 0, sx: 0, sy: 0 };
  window.addEventListener('pointermove', (e) => {
    ptr.x = (e.clientX / W) * 2 - 1;
    ptr.y = (e.clientY / H) * 2 - 1;
  }, { passive: true });

  // ── frame update ──
  const pos = new THREE.Vector3(), tan = new THREE.Vector3(), alt = new THREE.Vector3();
  const quat = new THREE.Quaternion(), euler = new THREE.Euler(), scl = new THREE.Vector3(), mtx = new THREE.Matrix4();
  let time = 0, loop = 0, travel = 0, boost = 0;
  const counters = [0, 0, 0];
  const easeBack = (x) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };

  function swapPortrait(v, w) {
    if (w <= 0) return;
    alt.set(v.y, v.x, v.z);
    v.lerp(alt, w);
  }

  function update(dt) {
    time += dt;
    boost *= Math.exp(-dt * 3.2);
    const pw = p.portrait;
    const speed = p.speed + boost * 0.12;
    loop += dt * speed;
    travel += dt * (2 + p.warp * 60 + boost * 18);

    const active = p.density * slots.length;
    counters[0] = counters[1] = counters[2] = 0;
    for (let i = 0; i < slots.length; i++) {
      const sl = slots[i];
      const u = sl.base + loop;
      sample(u, pos, tan);
      swapPortrait(pos, pw);
      swapPortrait(tan, pw);
      tan.normalize();
      pos.z += sl.zOff;
      const vis = Math.min(1, Math.max(0, (active - sl.rank) / 1.4));
      const sc = vis <= 0 ? 0 : easeBack(vis) * FIT * 1.02;
      const yaw = p.twist * (tan.z * 1.5 + 0.38 * Math.sin(u * TAU * 2 + time * 0.5 + sl.seed * 6));
      const roll = -0.55 * (tan.x * tan.y) / (tan.x * tan.x + tan.y * tan.y + 1e-4);
      euler.set(0, yaw, roll, 'ZYX');
      quat.setFromEuler(euler);
      scl.set(Math.max(sc, 1e-4) * sl.w, Math.max(sc, 1e-4) * sl.h, 1);
      mtx.compose(pos, quat, scl);
      meshes[sl.kind].setMatrixAt(counters[sl.kind]++, mtx);
    }
    meshes.forEach((m) => (m.instanceMatrix.needsUpdate = true));

    const focus = [p.focusV, p.focusW, p.focusA];
    cardMats.forEach((m, k) => {
      m.uniforms.uTime.value = time;
      m.uniforms.uFocus.value = focus[k];
      m.uniforms.uGlow.value = p.glow + boost * 0.8;
    });

    railMat.uniforms.uTime.value = time;
    railMat.uniforms.uDraw.value = p.draw;
    railMat.uniforms.uPulse.value = boost * 0.6;
    railMat.uniforms.uPortrait.value = pw;

    sample(Math.min(p.draw, 0.9999), pos);
    swapPortrait(pos, pw);
    head.position.copy(pos);
    const hs = 0.1 * p.head * (1 + 0.25 * Math.sin(time * 9));
    head.scale.setScalar(Math.max(hs, 1e-4));
    head.visible = p.head > 0.01;

    dustMat.uniforms.uTime.value = time;
    dustMat.uniforms.uTravel.value = travel;
    dustMat.uniforms.uAlpha.value = p.dust;
    dust.rotation.y = time * 0.01;

    world.position.set(p.offX * (1 - pw), p.offY * pw, 0);
    world.rotation.set(p.rotX, p.rotY, 0);

    ptr.sx += (ptr.x - ptr.sx) * Math.min(1, dt * 2.5);
    ptr.sy += (ptr.y - ptr.sy) * Math.min(1, dt * 2.5);
    const zoom = 1 + 0.75 * pw;
    const sh = p.shake;
    camera.position.set(
      p.camX * (1 - 0.7 * pw) + ptr.sx * 0.9 + (Math.random() - 0.5) * sh * 0.2,
      p.camY - ptr.sy * 0.6 + (Math.random() - 0.5) * sh * 0.2,
      p.camZ * zoom,
    );
    camera.lookAt(p.lookX * (1 - 0.7 * pw), p.lookY, p.lookZ);

    bloom.strength = p.bloom + boost * 0.7;
    grade.uniforms.uTime.value = time;
    grade.uniforms.uAberr.value = p.aberr + boost * 0.8;
    grade.uniforms.uVig.value = p.vig;
  }

  // ── adaptive quality ──
  let ema = 1 / 60, warm = 0, lastAdjust = 0;
  function adapt(dt) {
    warm += dt;
    ema = ema * 0.94 + dt * 0.06;
    if (warm < 2.5 || warm - lastAdjust < 2) return;
    if (ema > 1 / 30) {
      lastAdjust = warm;
      if (pr > 0.8) { pr = Math.max(0.75, pr - 0.25); resize(); }
      else if (bloom.enabled) bloom.enabled = false;
    }
  }

  let raf = 0, last = 0, running = false;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 1 / 60);
    last = now;
    update(dt);
    composer.render(dt);
    adapt(dt);
  }

  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    document.documentElement.classList.add('no-gl');
  });
  canvas.addEventListener('webglcontextrestored', () => document.documentElement.classList.remove('no-gl'));

  return {
    p,
    get portrait() { return portrait; },
    start() {
      if (running) return;
      running = true;
      last = 0;
      raf = requestAnimationFrame(frame);
    },
    stop() { running = false; cancelAnimationFrame(raf); },
    // Compile shaders + render a frame so the intro starts without a hitch.
    warmup() {
      update(1 / 60);
      renderer.compile(scene, camera);
      composer.render(1 / 60);
    },
    pulse(k = 1) { boost = Math.min(2.2, boost + k); },
    _debug: { renderer, bloom, FIT, PATH_LEN },
  };
}
