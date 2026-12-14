// STARWELL lift scene. Bundled with esbuild into assets/js/lift.min.js (see README).
// The camera rides inside a glass lift car. The atrium (world group) moves past it;
// at each stop the doors slide open onto a landing doorway that holds that floor's photo.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, InstancedMesh, Object3D, Color,
  PlaneGeometry, BoxGeometry, CylinderGeometry, TorusGeometry, BufferGeometry, Float32BufferAttribute,
  MeshBasicMaterial, MeshStandardMaterial, MeshPhysicalMaterial, PointsMaterial, Points,
  HemisphereLight, PointLight, CanvasTexture, TextureLoader, SRGBColorSpace, ACESFilmicToneMapping,
  DoubleSide, Fog, PMREMGenerator, MathUtils,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const FLOOR_H = 3.6;            // metres between floors
const TOP_LEVEL = 18;           // R
const HOLE = 2.25;              // half-size of the atrium well around the car
const NEON = 0xfff1c1;
const INDIGO = 0x14123a;
const DEEP = 0x0c0b26;

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (v, a, b) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// Scroll progress (0..1) to lift state. Exported so the page and the tests share one model.
export function liftState(p, stops) {
  const n = stops.length;
  const x = Math.min(Math.max(p, 0) * n, n - 1e-6);
  const i = Math.floor(x);
  const u = x - i;
  const last = i === n - 1;
  const travelEnd = i === 0 ? 0.28 : 0.3;
  const from = i === 0 ? stops[0].level : stops[i - 1].level;
  const to = stops[i].level;
  const level = u < travelEnd ? from + (to - from) * easeInOut(u / travelEnd) : to;
  const opening = smooth(u, travelEnd, travelEnd + 0.12);
  const doors = last ? opening : opening * (1 - smooth(u, 0.88, 0.98));
  const push = last ? smooth(u, 0.5, 0.8) * 0.55 : smooth(u, 0.44, 0.66) * (1 - smooth(u, 0.74, 0.88));
  return { i, u, level, doors, push, moving: u < travelEnd && from !== to };
}

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const hex = (n) => '#' + n.toString(16).padStart(6, '0');

export function createLift(canvas, { stops, displayFont = 'Poiret One', small = false }) {
  const renderer = new WebGLRenderer({ canvas, antialias: !small, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new Scene();
  scene.background = new Color(DEEP);
  scene.fog = new Fog(DEEP, 9, 46);
  const pmrem = new PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.45;

  const camera = new PerspectiveCamera(55, 1, 0.05, 120);
  const disposables = [envRT, pmrem];
  const track = (o) => { disposables.push(o); return o; };

  scene.add(new HemisphereLight(0x9c97ea, DEEP, 0.55));

  // ---------- materials ----------
  const neonMat = track(new MeshBasicMaterial({ color: NEON, toneMapped: false }));
  const metalMat = track(new MeshStandardMaterial({ color: 0xe8ddbd, metalness: 1, roughness: 0.28 }));
  const lacquerMat = track(new MeshStandardMaterial({ color: INDIGO, metalness: 0.2, roughness: 0.35 }));
  const slabMat = track(new MeshStandardMaterial({ color: 0x1d1a4c, metalness: 0, roughness: 0.85 }));
  const glassMat = track(new MeshPhysicalMaterial({
    color: 0xb9b4ff, transparent: true, opacity: 0.1, roughness: 0.04, metalness: 0,
    clearcoat: 1, clearcoatRoughness: 0.05, side: DoubleSide, depthWrite: false,
  }));

  // ---------- the car (does not move; the building moves past it) ----------
  const car = new Group();
  scene.add(car);

  const floorTex = track(canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#0f0d2e'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,241,193,0.55)'; g.lineWidth = 3;
    const cx = w / 2, cy = h / 2;
    for (let r = 90; r < 520; r += 70) { g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke(); }
    g.fillStyle = 'rgba(255,241,193,0.85)';
    g.beginPath();
    for (let k = 0; k < 16; k++) {           // eight-point star inlay: the "star" of the well
      const a = (k / 16) * Math.PI * 2 - Math.PI / 2;
      const r = k % 2 === 0 ? 190 : 62;
      g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    g.closePath(); g.fill();
    g.strokeRect(24, 24, w - 48, h - 48);
  }));
  const carFloor = new Mesh(track(new PlaneGeometry(3, 3)), track(new MeshStandardMaterial({ map: floorTex, roughness: 0.18, metalness: 0.1 })));
  carFloor.rotation.x = -Math.PI / 2;
  car.add(carFloor);

  const ceiling = new Mesh(track(new PlaneGeometry(3, 3)), lacquerMat);
  ceiling.rotation.x = Math.PI / 2; ceiling.position.y = 2.9;
  car.add(ceiling);
  const ring = new Mesh(track(new TorusGeometry(0.85, 0.022, 10, 96)), neonMat);
  ring.rotation.x = Math.PI / 2; ring.position.y = 2.87;
  car.add(ring);
  const carLight = new PointLight(NEON, 7, 7, 1.6);
  carLight.position.set(0, 2.5, 0);
  car.add(carLight);

  const postGeo = track(new BoxGeometry(0.06, 2.9, 0.06));
  for (const [x, z] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5], [-0.75, 1.5], [0.75, 1.5]]) {
    const post = new Mesh(postGeo, metalMat);
    post.position.set(x, 1.45, z);
    car.add(post);
  }
  const sideGeo = track(new PlaneGeometry(3, 2.9));
  for (const x of [-1.5, 1.5]) {
    const glass = new Mesh(sideGeo, glassMat);
    glass.rotation.y = Math.PI / 2; glass.position.set(x, 1.45, 0);
    car.add(glass);
    const rail = new Mesh(track(new CylinderGeometry(0.022, 0.022, 2.7, 12)), metalMat);
    rail.rotation.x = Math.PI / 2; rail.position.set(x * 0.95, 0.95, 0);
    car.add(rail);
  }
  const back = new Mesh(sideGeo, glassMat);
  back.position.set(0, 1.45, -1.5);
  car.add(back);

  // front wall beside the doors and the header
  const panelTex = track(canvasTex(256, 1024, (g, w, h) => {
    g.fillStyle = hex(INDIGO); g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,241,193,0.5)'; g.lineWidth = 3;
    for (const x of [40, 64, 88]) { g.beginPath(); g.moveTo(x, 60); g.lineTo(x, h - 60); g.stroke(); }
    g.beginPath(); g.arc(150, 180, 70, Math.PI, 0); g.stroke();
  }));
  const panelMat = track(new MeshStandardMaterial({ map: panelTex, roughness: 0.4, metalness: 0.15 }));
  for (const s of [-1, 1]) {
    const p = new Mesh(track(new PlaneGeometry(0.75, 2.9)), panelMat);
    p.rotation.y = Math.PI; p.position.set(s * 1.125, 1.45, 1.5);
    if (s > 0) p.scale.x = -1;
    car.add(p);
  }
  const header = new Mesh(track(new PlaneGeometry(1.5, 0.45)), lacquerMat);
  header.rotation.y = Math.PI; header.position.set(0, 2.675, 1.49);
  car.add(header);

  // the doors: smoked glass etched with one sunburst split down the seam
  const doorTex = track(canvasTex(1024, 1660, (g, w, h) => {
    g.fillStyle = 'rgba(20,18,58,0.55)'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,241,193,0.7)'; g.lineWidth = 3;
    const cx = w / 2, cy = h * 0.62;
    for (let k = 0; k <= 18; k++) {
      const a = Math.PI + (k / 18) * Math.PI;
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * 470, cy + Math.sin(a) * 470); g.stroke();
    }
    for (const r of [140, 300, 470]) { g.beginPath(); g.arc(cx, cy, r, Math.PI, 0); g.stroke(); }
    g.strokeRect(30, 30, w - 60, h - 60);
    g.beginPath(); g.moveTo(30, cy); g.lineTo(w - 30, cy); g.stroke();
  }));
  const doorGeo = track(new PlaneGeometry(0.75, 2.45));
  const doors = [];
  for (const s of [-1, 1]) {
    const t = doorTex.clone(); track(t);
    t.repeat.set(0.5, 1); t.offset.set(s < 0 ? 0.5 : 0, 0); t.needsUpdate = true;
    const m = new Mesh(doorGeo, track(new MeshStandardMaterial({ map: t, transparent: true, roughness: 0.1, metalness: 0.1, depthWrite: false })));
    m.rotation.y = Math.PI; m.position.set(s * 0.375, 1.225, 1.46);
    m.userData.side = s;
    doors.push(m); car.add(m);
  }

  // floor indicator dial over the doors (the page's signature)
  const labelStops = [['G', 0], ['M', 1], ['08', 8], ['15', 15], ['R', 18]];
  const angleFor = (level) => (0.5 - level / TOP_LEVEL) * MathUtils.degToRad(150);
  const dialTex = track(canvasTex(1024, 420, (g, w, h) => {
    g.fillStyle = '#0b0a24'; g.fillRect(0, 0, w, h);
    const cx = w / 2, cy = h - 40;
    g.strokeStyle = 'rgba(255,241,193,0.6)'; g.lineWidth = 3;
    g.beginPath(); g.arc(cx, cy, 330, Math.PI, 0); g.stroke();
    g.beginPath(); g.arc(cx, cy, 250, Math.PI, 0); g.stroke();
    for (let lv = 0; lv <= TOP_LEVEL; lv++) {
      const a = angleFor(lv);
      const dx = -Math.sin(a), dy = -Math.cos(a);
      g.beginPath(); g.moveTo(cx + dx * 250, cy + dy * 250); g.lineTo(cx + dx * 275, cy + dy * 275); g.stroke();
    }
    g.fillStyle = '#fff1c1'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `64px "${displayFont}", Georgia, serif`;
    for (const [label, lv] of labelStops) {
      const a = angleFor(lv);
      g.fillText(label, cx - Math.sin(a) * 300, cy - Math.cos(a) * 300 + 6);
    }
  }));
  const dial = new Mesh(track(new PlaneGeometry(1.1, 0.45)), track(new MeshBasicMaterial({ map: dialTex, toneMapped: false })));
  dial.rotation.y = Math.PI; dial.position.set(0, 2.675, 1.48);
  car.add(dial);
  const needlePivot = new Group();
  needlePivot.position.set(0, -0.225 + 0.043, 0.004);  // dial-local, at the arc centre
  dial.add(needlePivot);
  const needle = new Mesh(track(new BoxGeometry(0.012, 0.33, 0.004)), neonMat);
  needle.position.y = 0.165;
  needlePivot.add(needle);

  // ---------- the building (moves) ----------
  const world = new Group();
  scene.add(world);
  const top = TOP_LEVEL * FLOOR_H;

  // galleries: one slab ring per floor, neon on the slab edge and on the railing
  const OUT = 7.5;
  const slabGeoLong = track(new BoxGeometry(OUT * 2, 0.3, OUT - HOLE));
  const slabGeoShort = track(new BoxGeometry(OUT - HOLE, 0.3, HOLE * 2));
  const neonLong = track(new BoxGeometry(HOLE * 2, 0.025, 0.025));
  for (let lv = 0; lv <= TOP_LEVEL; lv++) {
    const y = lv * FLOOR_H;
    for (const s of [-1, 1]) {
      const a = new Mesh(slabGeoLong, slabMat); a.position.set(0, y - 0.15, s * (HOLE + (OUT - HOLE) / 2)); world.add(a);
      const b = new Mesh(slabGeoShort, slabMat); b.position.set(s * (HOLE + (OUT - HOLE) / 2), y - 0.15, 0); world.add(b);
    }
    for (const yy of [y - 0.3, y + 1.05]) {
      for (const s of [-1, 1]) {
        const n1 = new Mesh(neonLong, neonMat); n1.position.set(0, yy, s * HOLE); world.add(n1);
        const n2 = new Mesh(neonLong, neonMat); n2.rotation.y = Math.PI / 2; n2.position.set(s * HOLE, yy, 0); world.add(n2);
      }
    }
  }

  // outer walls of the well with room doors on every gallery
  const wallMat = track(new MeshStandardMaterial({ color: 0x17154a, roughness: 0.95 }));
  const wallGeo = track(new PlaneGeometry(OUT * 2, top + 8));
  for (let k = 0; k < 4; k++) {
    const w = new Mesh(wallGeo, wallMat);
    const a = (k * Math.PI) / 2;
    w.position.set(Math.sin(a) * OUT, top / 2 - 2, Math.cos(a) * OUT);
    w.rotation.y = a + Math.PI;
    world.add(w);
  }
  const doorsPerWall = 5;
  const roomDoors = new InstancedMesh(track(new PlaneGeometry(0.95, 2.15)), track(new MeshBasicMaterial({ toneMapped: false })), (TOP_LEVEL + 1) * 4 * doorsPerWall);
  const tmp = new Object3D();
  const warm = new Color(0xffe2a0), cream = new Color(NEON), dim = new Color(0x2a2766);
  let idx = 0, seed = 7;
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let lv = 0; lv <= TOP_LEVEL; lv++) {
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2;
      for (let d = 0; d < doorsPerWall; d++) {
        const along = (d - (doorsPerWall - 1) / 2) * 2.6;
        tmp.position.set(Math.sin(a) * (OUT - 0.02) + Math.cos(a) * along, lv * FLOOR_H + 1.08, Math.cos(a) * (OUT - 0.02) - Math.sin(a) * along);
        tmp.rotation.set(0, a + Math.PI, 0);
        tmp.updateMatrix();
        roomDoors.setMatrixAt(idx, tmp.matrix);
        const r = rand();
        roomDoors.setColorAt(idx, r > 0.72 ? warm : r > 0.5 ? cream.clone().multiplyScalar(0.55) : dim);
        idx++;
      }
    }
  }
  world.add(roomDoors);

  // lift rails behind the car, with brackets every 1.2 m so the climb reads
  for (const x of [-1.2, 1.2]) {
    const rail = new Mesh(track(new BoxGeometry(0.08, top + 6, 0.08)), metalMat);
    rail.position.set(x, top / 2, -1.8);
    world.add(rail);
  }
  const bracketCount = Math.ceil((top + 4) / 1.2) * 2;
  const brackets = new InstancedMesh(track(new BoxGeometry(0.3, 0.05, 0.22)), metalMat, bracketCount);
  for (let b = 0; b < bracketCount; b++) {
    tmp.position.set(b % 2 ? 1.2 : -1.2, Math.floor(b / 2) * 1.2 - 1, -1.9);
    tmp.rotation.set(0, 0, 0); tmp.updateMatrix();
    brackets.setMatrixAt(b, tmp.matrix);
  }
  world.add(brackets);

  // floor numbers on the slab edge, read through the door glass as you pass
  for (let lv = 0; lv <= TOP_LEVEL; lv++) {
    const label = lv === 0 ? 'G' : lv === 1 ? 'M' : lv === TOP_LEVEL ? 'R' : String(lv).padStart(2, '0');
    const t = track(canvasTex(256, 128, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      g.fillStyle = '#fff1c1'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `96px "${displayFont}", Georgia, serif`;
      g.fillText(label, w / 2, h / 2 + 6);
    }));
    const m = new Mesh(track(new PlaneGeometry(0.6, 0.3)), track(new MeshBasicMaterial({ map: t, transparent: true, toneMapped: false })));
    m.rotation.y = Math.PI; m.position.set(1.85, lv * FLOOR_H + 2.85, HOLE - 0.01);
    world.add(m);
  }

  // stars above the well
  const starGeo = track(new BufferGeometry());
  const sp = [];
  for (let s = 0; s < 900; s++) sp.push((rand() - 0.5) * 60, top + 6 + rand() * 30, (rand() - 0.5) * 60);
  starGeo.setAttribute('position', new Float32BufferAttribute(sp, 3));
  world.add(new Points(starGeo, track(new PointsMaterial({ color: NEON, size: 0.09, sizeAttenuation: true, toneMapped: false }))));

  // landings: a wall with a neon-framed doorway at each stop, the floor's photo behind it
  const loader = new TextureLoader();
  loader.setCrossOrigin('anonymous');
  const PHOTO_W = 5.6, PHOTO_H = 3.9;
  const landingLevels = new Set();
  const photos = stops.map((stop) => {
    const y = stop.level * FLOOR_H;
    if (!landingLevels.has(stop.level)) {
      landingLevels.add(stop.level);
      const wallM = lacquerMat;
      const zW = HOLE + 0.1;
      const left = new Mesh(track(new BoxGeometry(5, 3.4, 0.2)), wallM); left.position.set(-1.3 - 2.5, y + 1.7, zW); world.add(left);
      const right = new Mesh(track(new BoxGeometry(5, 3.4, 0.2)), wallM); right.position.set(1.3 + 2.5, y + 1.7, zW); world.add(right);
      const lintel = new Mesh(track(new BoxGeometry(2.6, 0.6, 0.2)), wallM); lintel.position.set(0, y + 3.1, zW); world.add(lintel);
      const fr = 0.03;
      const fTop = new Mesh(track(new BoxGeometry(2.6 + fr * 2, fr, fr)), neonMat); fTop.position.set(0, y + 2.8, zW - 0.11); world.add(fTop);
      for (const s of [-1, 1]) {
        const side = new Mesh(track(new BoxGeometry(fr, 2.8, fr)), neonMat); side.position.set(s * 1.3, y + 1.4, zW - 0.11); world.add(side);
      }
    }
    const mat = track(new MeshBasicMaterial({ color: 0x111111, toneMapped: false }));
    const plane = new Mesh(track(new PlaneGeometry(PHOTO_W, PHOTO_H)), mat);
    plane.rotation.y = Math.PI;
    plane.position.set(0, y + 1.35, HOLE + 1.05);
    plane.visible = false;
    world.add(plane);
    loader.load(stop.photo, (tex) => {
      tex.colorSpace = SRGBColorSpace;
      const ai = tex.image.width / tex.image.height, ap = PHOTO_W / PHOTO_H;
      if (ai > ap) { tex.repeat.set(ap / ai, 1); tex.offset.set((1 - ap / ai) / 2, 0); }
      else { tex.repeat.set(1, ai / ap); tex.offset.set(0, (1 - ai / ap) / 2); }
      mat.map = tex; mat.color.set(0xffffff); mat.needsUpdate = true;
      track(tex);
      dirty = true;
    }, undefined, () => { mat.color.set(0x2a2766); dirty = true; });
    return { plane, mat, level: stop.level };
  });

  // ---------- state, pointer, render loop ----------
  let target = 0, shown = 0, dirty = true, running = false, visible = true, raf = 0;
  const look = { x: 0, y: 0, tx: 0, ty: 0 };
  const onPointer = (e) => {
    look.tx = (e.clientX / innerWidth - 0.5) * 2;
    look.ty = (e.clientY / innerHeight - 0.5) * 2;
  };
  addEventListener('pointermove', onPointer, { passive: true });

  function resize() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = camera.aspect < 0.8 ? 70 : 55;
    camera.updateProjectionMatrix();
    dirty = true;
  }

  function apply(p) {
    const s = liftState(p, stops);
    world.position.y = -s.level * FLOOR_H;
    for (const d of doors) d.position.x = d.userData.side * (0.375 + s.doors * 0.73);
    needlePivot.rotation.z = angleFor(s.level);
    photos.forEach((ph, k) => {
      // two stops share the ground floor; show the one this chapter belongs to
      const sameLevelOwner = stops.reduce((best, st, j) => (st.level === ph.level && Math.abs(j - s.i) < Math.abs(best - s.i) ? j : best), k);
      ph.plane.visible = sameLevelOwner === k && Math.abs(s.level - ph.level) < 4;
      const lit = 0.4 + 0.6 * (k === s.i ? s.doors : 0);
      if (ph.mat.map) ph.mat.color.setScalar(lit);
    });
    const z = -0.85 + s.push * 2.75;
    camera.position.set(look.x * 0.18, 1.6 + (s.moving ? Math.sin(p * 900) * 0.004 : 0), z);
    camera.lookAt(look.x * 0.9, 1.5 - look.y * 0.45, z + 4);
    carLight.intensity = 6 + s.doors * 2;
  }

  function frame() {
    raf = 0;
    if (!visible) { running = false; return; }
    const dp = target - shown;
    shown += dp * 0.14;
    look.x += (look.tx - look.x) * 0.06;
    look.y += (look.ty - look.y) * 0.06;
    const settling = Math.abs(dp) > 1e-4 || Math.abs(look.tx - look.x) > 1e-3 || Math.abs(look.ty - look.y) > 1e-3;
    if (settling || dirty) { apply(shown); renderer.render(scene, camera); dirty = false; }
    raf = requestAnimationFrame(frame);
  }
  function start() { if (!running) { running = true; raf = requestAnimationFrame(frame); } }

  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) start(); });
  io.observe(canvas);
  addEventListener('resize', resize);
  resize();
  apply(0);
  renderer.render(scene, camera);
  start();

  return {
    setProgress(p) { target = clamp01(p); start(); },
    dispose() {
      cancelAnimationFrame(raf); io.disconnect();
      removeEventListener('pointermove', onPointer); removeEventListener('resize', resize);
      disposables.forEach((d) => d.dispose && d.dispose());
      renderer.dispose();
    },
  };
}
