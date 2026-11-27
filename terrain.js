// 둘레 산 — 물한계곡을 따라 이어지는 골짜기와 양쪽 능선(삼도봉·민주지산·각호산 쪽 깊은 산).
// 사진(캠핑장) 범위는 평평하게 두고, 그 밖에서 거리에 따라 산이 솟는다. 산에는 숲(인스턴스 나무)을 심는다.
import * as THREE from "three";

/* ---- 잡음 ---- */
let s0 = 99; const rnd0 = () => (s0 = (s0 * 16807) % 2147483647) / 2147483647;
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const sm = t => t * t * (3 - 2 * t);
function vnoise(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1), u = sm(xf), v = sm(yf);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
export const fbm = (x, y, o = 5) => { let s = 0, a = .5, f = 1, n = 0; for (let i = 0; i < o; i++) { s += a * vnoise(x * f, y * f); n += a; a *= .5; f *= 2.03; } return s / n; };
const ridged = (x, y) => { let s = 0, a = .5, f = 1; for (let i = 0; i < 5; i++) { const n = 1 - Math.abs(vnoise(x * f, y * f) * 2 - 1); s += a * n * n; a *= .5; f *= 2.1; } return s; };
const smoothstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// 꺾은선 위 x에서의 z (양 끝은 직선으로 늘림)
export function zAt(pts, x) {
  if (x <= pts[0][0]) { const [a, b] = pts; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); }
  for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]]; if (x <= b[0]) return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); }
  const a = pts[pts.length - 2], b = pts[pts.length - 1]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]);
}

// 개울 둔치: 캠핑장 땅(0)에서 물가 자갈밭까지 BANK.D 만큼 내려간다(계곡입구 계단이 이 비탈을 내려감)
export const BANK = { D: 1.8, r0: 11, r1: 15.5 };
export function bankY(SW, x, z) {
  const d = Math.abs(z - zAt(SW, x));
  if (d >= BANK.r1) return 0; if (d <= BANK.r0) return -BANK.D;
  const u = (d - BANK.r0) / (BANK.r1 - BANK.r0); return -BANK.D * (1 - u * u * (3 - 2 * u));
}

export function buildTerrain({ scene, P, STREAM_EXT, ROAD_EXT, PPM, IMG_W, IMG_H, mountains = true }) {
  const [x0, zTop] = P(0, 0), [x1, zBot] = P(IMG_W, IMG_H);
  const W = STREAM_EXT.map(([px, py]) => P(px, py)), R = ROAD_EXT.map(([px, py]) => P(px, py));
  // 골짜기 북쪽·남쪽 경계
  function bounds(x) {
    const out = x < x0 ? smoothstep(x0, x0 - 160, x) : x > x1 ? smoothstep(x1, x1 + 160, x) : 0;
    const wob = (fbm(x * .006, 3.3, 3) - .5) * 70 * out;
    const zN = zTop + ((zAt(W, x) - 70 + wob) - zTop) * out;
    const zS = zBot + ((zAt(R, x) + 30 + wob) - zBot) * out;
    return [Math.min(zN, zTop + (out ? 0 : 0)), zS];
  }
  function hAt(x, z) {
    const [zN, zS] = bounds(x);
    const d = Math.max(0, zN - z, z - zS);
    const sd = Math.abs(z - zAt(W, x)), dip = sd < BANK.r1 + 2 ? -BANK.D - .3 : sd < BANK.r1 + 15 ? (-BANK.D - .3) * (1 - (sd - BANK.r1 - 2) / 13) : 0;   // 개울 골(땅 사진판보다 늘 아래)
    if (d <= 0 || !mountains) return -.15 + dip;
    const wx = x + 160 * (fbm(x * .0018, z * .0018, 3) - .5), wz = z + 160 * (fbm(x * .0018 + 5, z * .0018 + 5, 3) - .5);
    const n = fbm(x * .004 + 7, z * .004 - 2), r = ridged(wx * .0016 + 11, wz * .0016 + 5);
    const base = 280 * (1 - Math.exp(-d / 240));
    const h = base * (.5 + .65 * n) + 360 * r * smoothstep(30, 420, d) + 420 * smoothstep(500, 1800, d) * fbm(x * .0011 + 3, z * .0011, 3) + 9 * fbm(x * .03, z * .03, 3);
    return h * smoothstep(0, 70, d) - .15;
  }

  /* ---- 땅 모양 ---- */
  const SIZE = 5200, SEG = 400;
  const geo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color();
  const forestA = new THREE.Color("#2a6327"), forestB = new THREE.Color("#4a8a34"), forestC = new THREE.Color("#7a9a3c");
  const rock = new THREE.Color("#7d7a6c"), ridgeC = new THREE.Color("#5f8a45"), fieldA = new THREE.Color("#93b35f"), fieldB = new THREE.Color("#b7b06c"), fieldC = new THREE.Color("#7fa452");
  const hs = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i); hs[i] = hAt(x, z); pos.setY(i, hs[i]); }
  const N = SEG + 1;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), h = hs[i];
    const ix = i % N, iz = Math.floor(i / N);
    const hx = hs[Math.min(N - 1, ix + 1) + iz * N] - hs[Math.max(0, ix - 1) + iz * N], hz = hs[ix + Math.min(N - 1, iz + 1) * N] - hs[ix + Math.max(0, iz - 1) * N];
    const slope = Math.hypot(hx, hz) / (2 * SIZE / SEG);
    if (h < 1.5) {   // 골짜기 논밭 조각
      const q = Math.floor(fbm(x * .02, z * .02, 2) * 6);
      c.copy(q % 3 === 0 ? fieldA : q % 3 === 1 ? fieldC : fieldB).offsetHSL(0, 0, (hash(Math.floor(x / 25), Math.floor(z / 25)) - .5) * .06);
    } else {
      const n = fbm(x * .012, z * .012, 4);
      c.copy(forestA).lerp(forestB, n).lerp(forestC, smoothstep(.55, .8, fbm(x * .004 + 9, z * .004, 3)) * .6);
      c.lerp(ridgeC, smoothstep(250, 520, h) * .5);
      c.lerp(rock, smoothstep(1.2, 2, slope) * .5);
      c.lerp(fieldA, (1 - smoothstep(1.5, 10, h)) * .6);
    }
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const forest = new Float32Array(pos.count); for (let i = 0; i < pos.count; i++) forest[i] = smoothstep(1, 12, hs[i]);
  geo.setAttribute("forest", new THREE.BufferAttribute(forest, 1));
  geo.computeVertexNormals();
  // 위에서 본 숲 지붕 무늬(나무 꼭대기가 빽빽한 모양) — 산(forest=1)에만 곱한다
  const cv = document.createElement("canvas"); cv.width = cv.height = 512; const cg = cv.getContext("2d");
  cg.fillStyle = "#8a8a8a"; cg.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 1400; k++) { const x = rnd0() * 512, y = rnd0() * 512, r = 12 + rnd0() * 22;
    for (const [ox, oy] of [[0, 0], [512, 0], [-512, 0], [0, 512], [0, -512]]) {
      const g = cg.createRadialGradient(x + ox - r * .3, y + oy - r * .3, r * .1, x + ox, y + oy, r); const v = 175 + Math.floor(rnd0() * 80);
      g.addColorStop(0, `rgb(${v},${v},${v})`); g.addColorStop(.75, `rgb(${v - 70},${v - 70},${v - 70})`); g.addColorStop(1, "rgba(60,60,60,0)");
      cg.fillStyle = g; cg.beginPath(); cg.arc(x + ox, y + oy, r, 0, 7); cg.fill(); } }
  const canopy = new THREE.CanvasTexture(cv); canopy.wrapS = canopy.wrapT = THREE.RepeatWrapping; canopy.repeat.set(SIZE / 70, SIZE / 70); canopy.anisotropy = 8;
  const landMat = new THREE.MeshLambertMaterial({ vertexColors: true, map: canopy });
  landMat.onBeforeCompile = sh => {
    sh.vertexShader = "attribute float forest;\nvarying float vForest;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvForest = forest;");
    sh.fragmentShader = "varying float vForest;\n" + sh.fragmentShader.replace("#include <map_fragment>", "vec4 texelColor = texture2D( map, vMapUv ); diffuseColor.rgb *= mix( vec3( 1.0 ), texelColor.rgb * 1.5, vForest );");
  };
  const land = new THREE.Mesh(geo, landMat);
  land.receiveShadow = true; scene.add(land);

  /* ---- 산 숲(나무 수천 그루) ---- */
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const spots = [];
  for (let k = 0; k < (mountains ? 30000 : 0) && spots.length < 9000; k++) {
    const x = (rnd() - .5) * 1900, z = (rnd() - .5) * 1500, h = hAt(x, z);
    if (h < 3 || (h < 8 && rnd() < .6)) continue;
    if (fbm(x * .02 + 3, z * .02, 2) < .32) continue;   // 숲 사이 빈 곳
    spots.push([x, h, z, rnd()]);
  }
  const coneG = new THREE.ConeGeometry(2.6, 9, 6); coneG.translate(0, 5.5, 0);
  const roundG = new THREE.IcosahedronGeometry(3.2, 1); roundG.translate(0, 4.6, 0);
  const mat = new THREE.MeshLambertMaterial({ flatShading: true });
  const cones = new THREE.InstancedMesh(coneG, mat, spots.length), rounds = new THREE.InstancedMesh(roundG, mat, spots.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), cc = new THREE.Color();
  const greens = ["#2c5428", "#355f2e", "#3f6b33", "#4a7838", "#2f4f2a"], autumn = ["#b8762f", "#c9a03a", "#9c4b2a"];
  let nc = 0, nr = 0;
  spots.forEach(([x, h, z, r]) => {
    const conifer = h > 160 ? r < .7 : r < .35, k = .9 + r * .9;
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r * 6.28); s.set(k, k * (conifer ? 1.1 : .9), k); p.set(x, h - .5, z); m.compose(p, q, s);
    cc.set(r > .975 ? autumn[Math.floor(r * 1000) % 3] : greens[Math.floor(r * 997) % greens.length]);
    if (conifer) { cones.setMatrixAt(nc, m); cones.setColorAt(nc++, cc); } else { rounds.setMatrixAt(nr, m); rounds.setColorAt(nr++, cc); }
  });
  cones.count = nc; rounds.count = nr; scene.add(cones, rounds);

  /* ---- 사진 밖으로 이어지는 도로 ---- */
  const ribbon = (pts, w, y, material) => {
    const v = [], idx = [];
    pts.forEach(([x, z], i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1;
      const nx = -dz / L * w / 2, nz = dx / L * w / 2; v.push(x + nx, y, z + nz, x - nx, y, z - nz); if (i) { const o = (i - 1) * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } });
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); g.setIndex(idx); g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, material); mesh.receiveShadow = true; return mesh;
  };
  const roadMat = new THREE.MeshLambertMaterial({ color: "#6d7173", side: THREE.DoubleSide });
  scene.add(ribbon(R.filter(([x]) => x < x0 + 2), 78 / PPM, -.05, roadMat), ribbon(R.filter(([x]) => x > x1 - 2), 78 / PPM, -.05, roadMat));
  return { hAt, ribbon };
}
