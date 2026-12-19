/**
 * Web7 Tech Solutions — Three.js scenes
 *  1. Hero: interactive particle sphere with wireframe core and orbit rings
 *  2. Technology: rotating network globe (nodes + connections)
 *  3. CTA band: flowing particle wave field
 * Each scene pauses when off-screen, caps pixel ratio and renders a single
 * static frame when the user prefers reduced motion.
 */
import * as THREE from 'three';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const VIOLET = new THREE.Color('#8b5cf6');
const CYAN = new THREE.Color('#22d3ee');
const PINK = new THREE.Color('#e879f9');

function supportsWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (e) {
    return false;
  }
}

/** Shared scaffolding: renderer, resize, visibility-aware render loop. */
function createStage(canvas, { fov = 45, z = 6, onResize } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 100);
  camera.position.z = z;

  const stage = { renderer, scene, camera, visible: true, update: null };

  const resize = () => {
    const w = canvas.clientWidth || canvas.parentElement.clientWidth;
    const h = canvas.clientHeight || canvas.parentElement.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (onResize) onResize(w, h, stage);
    if (reduceMotion) renderer.render(scene, camera);
  };
  new ResizeObserver(resize).observe(canvas);
  resize();

  new IntersectionObserver(([entry]) => { stage.visible = entry.isIntersecting; }, { rootMargin: '100px' })
    .observe(canvas);

  const clock = new THREE.Clock();
  stage.start = () => {
    if (reduceMotion) {
      if (stage.update) stage.update(2, 0);
      renderer.render(scene, camera);
      return;
    }
    renderer.setAnimationLoop(() => {
      const dt = Math.min(clock.getDelta(), 0.05);
      if (!stage.visible || document.hidden) return;
      if (stage.update) stage.update(clock.elapsedTime, dt);
      renderer.render(scene, camera);
    });
  };
  return stage;
}

/** Soft round sprite texture for points. */
function dotTexture() {
  const s = 64;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.35, 'rgba(255,255,255,0.8)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, s, s);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* ------------------------------------------------------------------ */
/* 1. HERO                                                             */
/* ------------------------------------------------------------------ */
function heroScene(canvas) {
  const group = new THREE.Group();
  const stage = createStage(canvas, {
    z: 7,
    onResize: (w) => {
      // Sit to the right on wide screens, centred & smaller on mobile
      if (w > 980) { group.position.set(2.4, 0.1, 0); group.scale.setScalar(1); }
      else if (w > 640) { group.position.set(1.4, 0.6, -1); group.scale.setScalar(0.85); }
      else { group.position.set(0.6, 1.4, -2); group.scale.setScalar(0.75); }
    }
  });
  const { scene, camera } = stage;
  scene.add(group);

  // Particle sphere (Fibonacci distribution) with shader-driven breathing
  const COUNT = window.innerWidth < 640 ? 1800 : 3600;
  const pos = new Float32Array(COUNT * 3);
  const col = new Float32Array(COUNT * 3);
  const rnd = new Float32Array(COUNT);
  const golden = Math.PI * (3 - Math.sqrt(5));
  const tmp = new THREE.Color();
  for (let i = 0; i < COUNT; i++) {
    const y = 1 - (i / (COUNT - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const th = golden * i;
    const R = 2.2;
    pos[i * 3] = Math.cos(th) * r * R;
    pos[i * 3 + 1] = y * R;
    pos[i * 3 + 2] = Math.sin(th) * r * R;
    tmp.copy(VIOLET).lerp(CYAN, (y + 1) / 2);
    if (Math.random() < 0.06) tmp.copy(PINK);
    col.set([tmp.r, tmp.g, tmp.b], i * 3);
    rnd[i] = Math.random();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aRnd', new THREE.BufferAttribute(rnd, 1));

  const uniforms = {
    uTime: { value: 0 },
    uMouse: { value: new THREE.Vector3(10, 10, 10) },
    uPixel: { value: stage.renderer.getPixelRatio() },
    uTex: { value: dotTexture() }
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`
      uniform float uTime; uniform float uPixel; uniform vec3 uMouse;
      attribute float aRnd; varying vec3 vColor; varying float vAlpha;
      void main(){
        vec3 p = position;
        float wave = sin(p.y * 2.2 + uTime * 1.2) * 0.08 + sin(p.x * 3.0 + uTime * 0.8 + aRnd * 6.28) * 0.05;
        p += normalize(p) * wave;
        // Push particles away from the pointer
        float d = distance(p, uMouse);
        p += normalize(p - uMouse) * smoothstep(1.4, 0.0, d) * 0.55;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = (2.0 + aRnd * 3.0) * uPixel * (6.0 / -mv.z);
        vColor = color;
        vAlpha = 0.45 + 0.55 * smoothstep(-2.2, 2.2, p.z);
      }`,
    fragmentShader: /* glsl */`
      uniform sampler2D uTex; varying vec3 vColor; varying float vAlpha;
      void main(){
        vec4 t = texture2D(uTex, gl_PointCoord);
        gl_FragColor = vec4(vColor, t.a * vAlpha);
      }`
  });
  const points = new THREE.Points(geo, mat);
  group.add(points);

  // Wireframe core
  const core = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.15, 1),
    new THREE.MeshBasicMaterial({ color: VIOLET, wireframe: true, transparent: true, opacity: 0.35 })
  );
  group.add(core);
  const coreInner = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.7, 0),
    new THREE.MeshBasicMaterial({ color: CYAN, wireframe: true, transparent: true, opacity: 0.5 })
  );
  group.add(coreInner);

  // Orbit rings
  const ringMat = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, side: THREE.DoubleSide });
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(3.0, 0.006, 8, 160), ringMat(CYAN, 0.55));
  ring1.rotation.set(1.2, 0.3, 0);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.004, 8, 160), ringMat(VIOLET, 0.45));
  ring2.rotation.set(1.8, -0.4, 0.4);
  group.add(ring1, ring2);

  // Satellites travelling along the rings
  const satGeo = new THREE.SphereGeometry(0.06, 16, 16);
  const sat1 = new THREE.Mesh(satGeo, new THREE.MeshBasicMaterial({ color: CYAN }));
  const sat2 = new THREE.Mesh(satGeo, new THREE.MeshBasicMaterial({ color: PINK }));
  ring1.add(sat1);
  ring2.add(sat2);

  // Background star dust
  const DUST = 600;
  const dpos = new Float32Array(DUST * 3);
  for (let i = 0; i < DUST; i++) {
    dpos[i * 3] = (Math.random() - 0.5) * 30;
    dpos[i * 3 + 1] = (Math.random() - 0.5) * 18;
    dpos[i * 3 + 2] = -Math.random() * 12 - 2;
  }
  const dgeo = new THREE.BufferGeometry();
  dgeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
  const dust = new THREE.Points(dgeo, new THREE.PointsMaterial({
    size: 0.05, color: 0xa5b4fc, transparent: true, opacity: 0.55, map: uniforms.uTex.value, depthWrite: false
  }));
  scene.add(dust);

  // Pointer tracking (in sphere-local space for the repel effect)
  const target = new THREE.Vector2();
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const hitSphere = new THREE.Sphere(new THREE.Vector3(), 2.3);
  const hit = new THREE.Vector3();
  const hero = canvas.parentElement;
  hero.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    target.set(ndc.x, ndc.y);
    ray.setFromCamera(ndc, camera);
    const inv = points.matrixWorld.clone().invert();
    const localRay = ray.ray.clone().applyMatrix4(inv);
    if (localRay.intersectSphere(hitSphere, hit)) uniforms.uMouse.value.copy(hit);
    else uniforms.uMouse.value.set(10, 10, 10);
  });
  hero.addEventListener('pointerleave', () => { target.set(0, 0); uniforms.uMouse.value.set(10, 10, 10); });

  // Scroll-linked drift
  let scrollP = 0;
  window.addEventListener('scroll', () => {
    scrollP = Math.min(window.scrollY / window.innerHeight, 1.5);
  }, { passive: true });

  stage.update = (t) => {
    uniforms.uTime.value = t;
    points.rotation.y = t * 0.08;
    points.rotation.x = Math.sin(t * 0.2) * 0.1;
    core.rotation.set(t * 0.15, t * 0.2, 0);
    coreInner.rotation.set(-t * 0.3, -t * 0.25, 0);
    ring1.rotation.z = t * 0.25;
    ring2.rotation.z = -t * 0.18;
    sat1.position.set(Math.cos(t * 0.9) * 3.0, Math.sin(t * 0.9) * 3.0, 0);
    sat2.position.set(Math.cos(-t * 0.6) * 3.4, Math.sin(-t * 0.6) * 3.4, 0);
    dust.rotation.y = t * 0.01;

    // Ease group toward pointer + scroll
    group.rotation.y += (target.x * 0.35 - group.rotation.y) * 0.04;
    group.rotation.x += (-target.y * 0.25 - group.rotation.x) * 0.04;
    camera.position.y = -scrollP * 1.2;
    camera.position.z = 7 + scrollP * 1.5;
  };
  stage.start();
}

/* ------------------------------------------------------------------ */
/* 2. TECH NETWORK GLOBE                                               */
/* ------------------------------------------------------------------ */
function techScene(canvas) {
  const stage = createStage(canvas, { z: 6.2, fov: 40 });
  const { scene } = stage;
  const globe = new THREE.Group();
  scene.add(globe);

  const N = 90;
  const R = 1.9;
  const nodes = [];
  for (let i = 0; i < N; i++) {
    const v = new THREE.Vector3().randomDirection().multiplyScalar(R);
    nodes.push(v);
  }

  // Nodes
  const npos = new Float32Array(N * 3);
  const ncol = new Float32Array(N * 3);
  const c = new THREE.Color();
  nodes.forEach((v, i) => {
    npos.set([v.x, v.y, v.z], i * 3);
    c.copy(VIOLET).lerp(CYAN, Math.random());
    ncol.set([c.r, c.g, c.b], i * 3);
  });
  const ngeo = new THREE.BufferGeometry();
  ngeo.setAttribute('position', new THREE.BufferAttribute(npos, 3));
  ngeo.setAttribute('color', new THREE.BufferAttribute(ncol, 3));
  const tex = dotTexture();
  globe.add(new THREE.Points(ngeo, new THREE.PointsMaterial({
    size: 0.16, vertexColors: true, map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
  })));

  // Connections between near neighbours
  const lines = [];
  const lcol = [];
  for (let i = 0; i < N; i++) {
    for (let j = i + 1; j < N; j++) {
      const d = nodes[i].distanceTo(nodes[j]);
      if (d < 0.95) {
        lines.push(nodes[i].x, nodes[i].y, nodes[i].z, nodes[j].x, nodes[j].y, nodes[j].z);
        const a = 1 - d / 0.95;
        lcol.push(0.55 * a, 0.36 * a, 0.96 * a, 0.13 * a, 0.83 * a, 0.93 * a);
      }
    }
  }
  const lgeo = new THREE.BufferGeometry();
  lgeo.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3));
  lgeo.setAttribute('color', new THREE.Float32BufferAttribute(lcol, 3));
  globe.add(new THREE.LineSegments(lgeo, new THREE.LineBasicMaterial({
    vertexColors: true, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false
  })));

  // Faint latitude shell
  globe.add(new THREE.Mesh(
    new THREE.SphereGeometry(R * 0.98, 32, 16),
    new THREE.MeshBasicMaterial({ color: 0x6d28d9, wireframe: true, transparent: true, opacity: 0.07 })
  ));

  // Orbit ring with travelling pulses
  const orbit = new THREE.Group();
  orbit.rotation.set(1.25, 0, 0.35);
  scene.add(orbit);
  orbit.add(new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.005, 8, 200),
    new THREE.MeshBasicMaterial({ color: CYAN, transparent: true, opacity: 0.5 })));
  const pulses = [0, 2.1, 4.2].map((offset, k) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 16),
      new THREE.MeshBasicMaterial({ color: k === 1 ? PINK : CYAN }));
    orbit.add(m);
    return { m, offset };
  });

  // Drag-to-spin
  let dragging = false, lastX = 0, lastY = 0, vx = 0.004, vy = 0;
  canvas.style.touchAction = 'pan-y';
  canvas.style.cursor = 'grab';
  canvas.addEventListener('pointerdown', (e) => { dragging = true; lastX = e.clientX; lastY = e.clientY; canvas.style.cursor = 'grabbing'; });
  window.addEventListener('pointerup', () => { dragging = false; canvas.style.cursor = 'grab'; });
  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    vx = (e.clientX - lastX) * 0.004;
    vy = (e.clientY - lastY) * 0.004;
    lastX = e.clientX; lastY = e.clientY;
  });

  stage.update = (t) => {
    globe.rotation.y += vx;
    globe.rotation.x = THREE.MathUtils.clamp(globe.rotation.x + vy, -0.8, 0.8);
    if (!dragging) {
      vx += (0.004 - vx) * 0.03;
      vy *= 0.92;
    }
    orbit.rotation.z = t * 0.1;
    pulses.forEach(({ m, offset }) => {
      const a = t * 0.7 + offset;
      m.position.set(Math.cos(a) * 2.6, Math.sin(a) * 2.6, 0);
    });
  };
  stage.start();
}

/* ------------------------------------------------------------------ */
/* 3. CTA WAVE FIELD                                                   */
/* ------------------------------------------------------------------ */
function waveScene(canvas) {
  const stage = createStage(canvas, { z: 6, fov: 55 });
  const { scene, camera } = stage;
  camera.position.set(0, 2.2, 6);
  camera.lookAt(0, -0.5, 0);

  const COLS = window.innerWidth < 640 ? 90 : 160;
  const ROWS = 50;
  const total = COLS * ROWS;
  const pos = new Float32Array(total * 3);
  let k = 0;
  for (let i = 0; i < COLS; i++) {
    for (let j = 0; j < ROWS; j++) {
      pos[k++] = (i / (COLS - 1) - 0.5) * 22;
      pos[k++] = 0;
      pos[k++] = (j / (ROWS - 1) - 0.5) * 10 - 1;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const uniforms = {
    uTime: { value: 0 },
    uPixel: { value: stage.renderer.getPixelRatio() },
    uA: { value: VIOLET },
    uB: { value: CYAN }
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`
      uniform float uTime; uniform float uPixel; varying float vH; varying float vZ;
      void main(){
        vec3 p = position;
        p.y = sin(p.x * 0.6 + uTime) * 0.35 + sin(p.z * 0.9 + uTime * 0.8) * 0.3 + sin((p.x + p.z) * 0.35 + uTime * 0.5) * 0.4 - 1.2;
        vH = p.y; vZ = p.z;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = 2.2 * uPixel * (6.0 / -mv.z);
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uA; uniform vec3 uB; varying float vH; varying float vZ;
      void main(){
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        vec3 col = mix(uA, uB, smoothstep(-2.2, -0.2, vH));
        float fade = smoothstep(-6.0, 1.0, vZ);
        gl_FragColor = vec4(col, (1.0 - d * 2.0) * 0.85 * fade);
      }`
  });
  scene.add(new THREE.Points(geo, mat));

  stage.update = (t) => { uniforms.uTime.value = t * 0.9; };
  stage.start();
}

/* ------------------------------------------------------------------ */
function boot() {
  if (!supportsWebGL()) return;
  const map = [
    ['heroCanvas', heroScene],
    ['techCanvas', techScene],
    ['waveCanvas', waveScene]
  ];
  map.forEach(([id, fn]) => {
    const el = document.getElementById(id);
    if (!el) return;
    try { fn(el); } catch (err) { console.warn('[web7] 3D scene skipped:', id, err); }
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
