// 꾸밈 — 요즘 캠핑장 텐트(벨텐트·터널·티피·헥사타프+A형·투톤 돔), 계곡 쪽 나무 울타리, 태양광 가로등, 덤불·꽃, 자작나무,
// 입구 아치, 모래놀이터, 해먹, 밤 전구줄. 그리고 사람들(설거지·매점·자전거·캐치볼·산책 가족·놀이터·해먹).
import * as THREE from "three";
import { makePerson, walkPose, sitPose, rest, facing } from "./life.js";

let seed = 777;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = a => a[Math.floor(rnd() * a.length)];
const MC = new Map();
const mat = (c, side) => { const k = c + (side ? "d" : ""); if (!MC.has(k)) MC.set(k, new THREE.MeshLambertMaterial({ color: c, side: side ? THREE.DoubleSide : THREE.FrontSide })); return MC.get(k); };
const shadow = g => { g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g; };
const guy = (pairs, color = "#e8e4da") => { const pts = []; pairs.forEach(([a, b]) => pts.push(new THREE.Vector3(...a), new THREE.Vector3(...b))); return new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color })); };

/* ---------------- 텐트(입구는 +z 쪽) ---------------- */
const CANVAS = ["#efe6d2", "#e4d8bd", "#d8c9a8"], OLIVE = ["#7a7d5a", "#6b6f4e", "#8a8466"], CHAR = ["#3d4046", "#4a4e55"], TERRA = ["#c2785a", "#b46a4f"], SAND = ["#cdbf9f", "#bfae8a"];
// 텐트 천: 바느질 솔기·천 결·아래로 갈수록 살짝 어두운 흙때(색은 재질 색이 정함)
const fabricTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d"); g.fillStyle = "#ffffff"; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 3000; k++) { g.fillStyle = `rgba(0,0,0,${Math.random() * .05})`; g.fillRect(Math.random() * 256, Math.random() * 256, 2, 1); }
  for (let x = 0; x < 256; x += 32) { g.fillStyle = "rgba(0,0,0,.16)"; g.fillRect(x, 0, 2, 256); g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(x + 2, 0, 1, 256); }
  const gr = g.createLinearGradient(0, 200, 0, 256); gr.addColorStop(0, "rgba(70,55,35,0)"); gr.addColorStop(1, "rgba(70,55,35,.35)"); g.fillStyle = gr; g.fillRect(0, 200, 256, 56);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
const FB = new Map();
const fab = (c, side = 1) => { const k = c + side; if (!FB.has(k)) FB.set(k, new THREE.MeshLambertMaterial({ color: c, map: fabricTex, side: side ? THREE.DoubleSide : THREE.FrontSide })); return FB.get(k); };
function bell() {   // 벨텐트(글램핑 캔버스)
  const g = new THREE.Group(), c = pick(CANVAS), trim = pick(["#b46a4f", "#6b6f4e", "#3d4046"]);
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, .8, 28, 1, true), fab(c)); wall.position.y = .4; g.add(wall);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.48, 2.3, 28, 1, true), fab(c)); roof.position.y = .8 + 1.15; g.add(roof);
  const band = new THREE.Mesh(new THREE.TorusGeometry(2.45, .05, 4, 28), mat(trim)); band.rotation.x = Math.PI / 2; band.position.y = .8; g.add(band);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(.22, .35, 10), mat(trim)); cap.position.y = 3.2; g.add(cap);
  const door = new THREE.Mesh(new THREE.PlaneGeometry(1, .78), mat("#2c2a26")); door.position.set(0, .4, 2.41); g.add(door);
  const flap = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, 1.05, 8), fab(c)); flap.rotation.z = Math.PI / 2; flap.position.set(0, .82, 2.45); g.add(flap);
  const L = []; for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + .2; L.push([[Math.cos(a) * 2.45, .82, Math.sin(a) * 2.45], [Math.cos(a) * 3.6, 0, Math.sin(a) * 3.6]]); }
  g.add(guy(L)); return shadow(g);
}
function tunnel() {   // 터널형(거실형) 텐트
  const g = new THREE.Group(), c = pick([...SAND, ...OLIVE]), acc = pick(["#2f3134", "#c2785a", "#e9e0cc"]);
  const geo = new THREE.CylinderGeometry(1.3, 1.3, 4.6, 20, 1, true, 0, Math.PI); geo.rotateZ(Math.PI / 2); geo.rotateY(Math.PI / 2);
  const body = new THREE.Mesh(geo, fab(c)); body.scale.y = .95; g.add(body);
  for (const z of [-2.3, -.8, .8, 2.3]) { const arc = new THREE.Mesh(new THREE.TorusGeometry(1.32, .045, 5, 20, Math.PI), mat(acc)); arc.position.z = z; arc.scale.y = .95; g.add(arc); }
  const capG = new THREE.CircleGeometry(1.3, 20, 0, Math.PI);
  const back = new THREE.Mesh(capG, fab(c)); back.position.z = -2.3; back.scale.y = .95; g.add(back);
  const front = new THREE.Mesh(capG, fab(c)); front.position.z = 2.3; front.scale.y = .95; g.add(front);
  const door = new THREE.Mesh(new THREE.CircleGeometry(.85, 16, 0, Math.PI), mat("#2c2a26")); door.position.z = 2.31; g.add(door);
  g.add(guy([[[0, 1.25, 2.3], [0, 0, 3.6]], [[0, 1.25, -2.3], [0, 0, -3.6]], [[1.1, .7, 2.3], [2, 0, 3.3]], [[-1.1, .7, 2.3], [-2, 0, 3.3]]]));
  g.rotation.y = rnd() < .5 ? 0 : .25; return shadow(g);
}
function teepee() {   // 티피(인디언) 텐트
  const g = new THREE.Group(), c = pick(CANVAS), b = pick(TERRA.concat(OLIVE));
  const cone = new THREE.Mesh(new THREE.ConeGeometry(2.05, 3.7, 10, 1, true), fab(c)); cone.position.y = 1.85; g.add(cone);
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 2.06, .7, 10, 1, true), fab(b)); skirt.position.y = .35; g.add(skirt);
  for (let k = 0; k < 4; k++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, 1, 5), mat("#8a6a48")); p.position.y = 3.85; p.rotation.set(Math.cos(k * 1.6) * .35, 0, Math.sin(k * 1.6) * .35); g.add(p); }
  const sh = new THREE.Shape(); sh.moveTo(-.5, 0); sh.lineTo(.5, 0); sh.lineTo(0, 1.4); sh.lineTo(-.5, 0);
  const door = new THREE.Mesh(new THREE.ShapeGeometry(sh), mat("#2c2a26")); door.position.set(0, .01, 2.03); door.rotation.x = -.5; g.add(door);
  return shadow(g);
}
function ridgeHexa() {   // A형 텐트 + 헥사타프(거실)
  const g = new THREE.Group(), c = pick([...OLIVE, ...SAND, ...CHAR]), t = pick(["#e9e0cc", "#cdbf9f", "#7a7d5a", "#3d4046"]);
  const sh = new THREE.Shape(); sh.moveTo(-1.2, 0); sh.lineTo(0, 1.6); sh.lineTo(1.2, 0); sh.lineTo(-1.2, 0);
  const tent = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 2.8, bevelEnabled: false }), fab(c)); tent.position.z = -1.4; g.add(tent);
  const ds = new THREE.Shape(); ds.moveTo(-.55, 0); ds.lineTo(0, 1.05); ds.lineTo(.55, 0); ds.lineTo(-.55, 0);
  const door = new THREE.Mesh(new THREE.ShapeGeometry(ds), mat("#2c2a26")); door.position.z = 1.41; g.add(door);
  // 헥사타프: 얕은 육각뿔 천 + 기둥 2개 + 스트링
  const tarp = new THREE.Group(); tarp.position.set(.6, 0, 3.4); g.add(tarp);
  const cloth = new THREE.Mesh(new THREE.ConeGeometry(3, .55, 6, 1, true), fab(t, 1)); cloth.scale.set(1.15, 1, .85); cloth.position.y = 2.35; tarp.add(cloth);
  for (const sx of [-1, 1]) { const pole = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 2.65, 6), mat("#2f3134")); pole.position.set(sx * 3.45, 1.32, 0); tarp.add(pole); }
  tarp.add(guy([[[3.45, 2.6, 0], [4.9, 0, .9]], [[3.45, 2.6, 0], [4.9, 0, -.9]], [[-3.45, 2.6, 0], [-4.9, 0, .9]], [[-3.45, 2.6, 0], [-4.9, 0, -.9]], [[0, 2.1, 2.5], [0, 0, 3.6]], [[0, 2.1, -2.5], [0, 0, -3.6]]]));
  g.userData.hexa = tarp; return shadow(g);
}
function dome() {   // 투톤 돔 + 앞 전실
  const g = new THREE.Group(), c = pick([...CHAR, ...OLIVE, "#e9e0cc"]), a = pick(["#e08a3c", "#d9d2c0", "#6b6f4e", "#c2785a"]);
  const d = new THREE.Mesh(new THREE.SphereGeometry(1.7, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), fab(c)); d.scale.set(1.2, .85, 1); g.add(d);
  const v = new THREE.Mesh(new THREE.SphereGeometry(1.15, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), fab(a)); v.scale.set(1, .7, .8); v.position.z = 1.5; g.add(v);
  for (const r of [.6, -.6]) { const pole = new THREE.Mesh(new THREE.TorusGeometry(1.75, .03, 4, 24, Math.PI), mat("#222")); pole.scale.set(1.2, .85, 1); pole.rotation.y = r + Math.PI / 2; g.add(pole); }
  const door = new THREE.Mesh(new THREE.CircleGeometry(.55, 14, 0, Math.PI), mat("#2c2a26")); door.position.set(0, 0, 2.42); g.add(door);
  return shadow(g);
}
const KINDS = [bell, tunnel, ridgeHexa, teepee, dome];
export function makeStylishTent(i) { const t = KINDS[i % KINDS.length](); t.userData.kind = KINDS[i % KINDS.length].name; return t; }

/* ================================================================
   환경 꾸밈 + 사람 — 캠핏 후기 250개·사진 약 740장 분석을 반영
   (와이어 울타리, 에디슨 전구줄, 주황 가로등, 야자매트 솔라등, 그네 나무 광장(라탄 등·나무판 그네·벤치),
    노란 오두막, 놀이창고(탁구·미니카 트랙·농구게임), 황토 찜질방 포치, 개수대 냉장고·식기세척기·야외 세면대,
    피크닉 파빌리온(무지개 의자), 모래놀이터(흰 차광막·바위·벤치그네), 분리수거장, 입구 간판(검은 나무판·바위·옹기·핑크뮬리),
    계곡입구 돌계단·로프 난간·구명환, 계절(여름·가을·할로윈·첫눈))
   ================================================================ */
let bushMesh, bushBase;
export function buildDecor({ scene, P, BY = () => 0, SITES, siteObjs, GRAVEL, MATLINES, FACILITIES, glowTex, BUILDINGS, FIELD }) {
  const W = (px, py, y = 0) => { const [x, z] = P(px, py); return new THREE.Vector3(x, y, z); };
  const sitesW = SITES.map(s => W(s.px, s.py));
  const nearSite = (v, r) => sitesW.some(s => s.distanceTo(v) < r);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
  const nightFns = [], seasonFns = [];
  const box = (w, h, d, c, x, y, z, parent) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c)); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; (parent || scene).add(m); return m; };
  const cyl = (r1, r2, h, c, x, y, z, parent, seg = 8) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat(c)); m.position.set(x, y, z); m.castShadow = true; (parent || scene).add(m); return m; };
  const groupAt = (px, py, rot = 0) => { const g = new THREE.Group(); g.position.copy(W(px, py)); g.rotation.y = rot; scene.add(g); return g; };
  const glowPts = (pts, color, size) => { const g = new THREE.BufferGeometry().setFromPoints(pts); const m = new THREE.PointsMaterial({ map: glowTex, color, size, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); const o = new THREE.Points(g, m); o.visible = false; scene.add(o); nightFns.push(on => (o.visible = on)); return o; };
  const textTex = (w, h, draw) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };

  /* ---- 계곡 쪽 울타리: 스테인리스 기둥 + 와이어 3줄 ---- */
  { const lines = [[[250, 748], [1400, 738]], [[1440, 728], [1720, 732]], [[2520, 808], [3420, 782]]], posts = [], wires = [];
    lines.forEach(([a, b]) => { const A = W(...a), B = W(...b), n = Math.ceil(A.distanceTo(B) / 3);
      for (let k = 0; k <= n; k++) posts.push(A.clone().lerp(B, k / n));
      for (const y of [.4, .75, 1.1]) wires.push(A.clone().setY(y), B.clone().setY(y)); });
    const pm = new THREE.InstancedMesh(new THREE.CylinderGeometry(.04, .04, 1.25, 6).translate(0, .62, 0), mat("#b9bec3"), posts.length);
    posts.forEach((p, i) => { m4.makeTranslation(p.x, 0, p.z); pm.setMatrixAt(i, m4); }); scene.add(pm);
    scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(wires), new THREE.LineBasicMaterial({ color: "#9aa0a6" }))); }

  /* ---- 에디슨 전구줄(기둥 사이로 늘어짐) ---- */
  const bulbPts = [], bulbPoles = [];
  // 사용자 확인: 라인 전등은 이 세 줄뿐 — ① 출입구 간판→주차장 오른쪽 가장자리 ② 호두 13~18번 오른쪽 ③ 계곡입구 ①→사과 10번(왼쪽 나무줄)
  const LINE_LIGHTS = [
    [[2815, 1540], [2720, 1500], [2655, 1465], [2640, 1380], [2632, 1300]],   // 간판 → 주차장(잔디밭) 오른쪽 가장자리
    [[2975, 1030], [3040, 1120], [3085, 1225]],
    [[1350, 770], [1380, 860], [1395, 950], [1440, 1150], [1475, 1245], [1513, 1345]],   // 나무줄(1415,760→1560,1350)의 왼쪽 바깥
  ];
  LINE_LIGHTS.flatMap(line => line.slice(1).map((b, i) => [line[i], b])).forEach(([a, b]) => {
    const A = W(...a, 3.1), B = W(...b, 3.1), n = Math.max(1, Math.round(A.distanceTo(B) / 12));
    for (let k = 0; k <= n; k++) bulbPoles.push(A.clone().lerp(B, k / n));
    for (let k = 0; k < n; k++) { const p0 = A.clone().lerp(B, k / n), p1 = A.clone().lerp(B, (k + 1) / n), L = p0.distanceTo(p1);
      for (let j = 0; j < L; j += 1.1) { const u = j / L, p = p0.clone().lerp(p1, u); p.y -= Math.sin(u * Math.PI) * .8; bulbPts.push(p); } } });
  // 고정 타프·헥사타프 아래 전구줄
  SITES.forEach(s => { const o = siteObjs.get(s.id), base = o.grp.position, spans = [];
    if (s.tarp) spans.push([new THREE.Vector3(-2.9, 2.6, 2.4), new THREE.Vector3(2.9, 2.6, 2.4)]);
    if (o.tent && o.tent.userData.hexa) { const off = o.tent.position.clone().add(o.tent.userData.hexa.position); spans.push([new THREE.Vector3(-3.4, 2.5, 0).add(off), new THREE.Vector3(3.4, 2.5, 0).add(off)]); }
    spans.forEach(([a, b]) => { for (let k = 0; k <= 10; k++) { const u = k / 10, p = a.clone().lerp(b, u); p.y -= Math.sin(u * Math.PI) * .45; bulbPts.push(p.add(base)); } }); });
  { const pm = new THREE.InstancedMesh(new THREE.CylinderGeometry(.05, .06, 3.2, 6).translate(0, 1.6, 0), mat("#3a3430"), bulbPoles.length);
    bulbPoles.forEach((p, i) => { m4.makeTranslation(p.x, 0, p.z); pm.setMatrixAt(i, m4); }); scene.add(pm);
    const bm = new THREE.MeshBasicMaterial({ color: "#6b5a40" }), bi = new THREE.InstancedMesh(new THREE.SphereGeometry(.09, 6, 5), bm, bulbPts.length);
    bulbPts.forEach((p, i) => { m4.makeTranslation(p.x, p.y, p.z); bi.setMatrixAt(i, m4); }); scene.add(bi);
    const wire = []; for (let i = 0; i < bulbPts.length - 1; i++) if (bulbPts[i].distanceTo(bulbPts[i + 1]) < 1.6) wire.push(bulbPts[i], bulbPts[i + 1]);
    scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(wire), new THREE.LineBasicMaterial({ color: "#2b2622" })));
    glowPts(bulbPts, "#ffd690", 2.6); glowPts(bulbPts, "#ffb35a", 5.5).material.opacity = .35; nightFns.push(on => bm.color.set(on ? "#fff0c0" : "#6b5a40")); }   // 라인등: 밝은 알갱이 + 은은한 번짐

  /* ---- 주황 가로등(나트륨빛) + 야자매트 솔라등 ---- */
  { const lamps = [[2240, 1360], [2240, 1560], [2240, 1760], [1500, 770], [1300, 1010], [880, 875], [560, 870], [2420, 1110], [3200, 1040], [2700, 900], [1840, 1450], [1640, 1460]].map(p => W(...p));
    const lm = new THREE.InstancedMesh(new THREE.CylinderGeometry(.06, .08, 4.5, 6).translate(0, 2.25, 0), mat("#4a4d52"), lamps.length);
    const hm = new THREE.InstancedMesh(new THREE.BoxGeometry(.7, .16, .3).translate(.3, 4.5, 0), mat("#3a3d42"), lamps.length);
    lamps.forEach((p, i) => { m4.makeTranslation(p.x, 0, p.z); lm.setMatrixAt(i, m4); hm.setMatrixAt(i, m4); }); scene.add(lm, hm);
    glowPts(lamps.map(p => p.clone().add(new THREE.Vector3(.55, 4.3, 0))), "#ff9a3a", 9);
    const sol = []; MATLINES.forEach(line => { for (let i = 0; i < line.length - 1; i++) { const A = W(...line[i]), B = W(...line[i + 1]), n = Math.round(A.distanceTo(B) / 3.5); for (let k = 0; k <= n; k++) { const p = A.clone().lerp(B, k / n); sol.push(p.clone().add(new THREE.Vector3(.9, 0, 0)), p.clone().add(new THREE.Vector3(-.9, 0, 0))); } } });
    const sm = new THREE.InstancedMesh(new THREE.CylinderGeometry(.06, .06, .35, 6).translate(0, .17, 0), mat("#3f5a3a"), sol.length);
    sol.forEach((p, i) => { m4.makeTranslation(p.x, 0, p.z); sm.setMatrixAt(i, m4); }); scene.add(sm);
    glowPts(sol.map(p => p.clone().setY(.4)), "#e9ffd8", .9); }

  /* ---- 덤불·꽃(백일홍·맨드라미·코스모스)·핑크뮬리 ---- */
  { const bush = []; GRAVEL.forEach(poly => { for (let i = 0; i < poly.length; i++) { const A = W(...poly[i]), B = W(...poly[(i + 1) % poly.length]), n = Math.floor(A.distanceTo(B) / 4);
      for (let k = 0; k < n; k++) { if (rnd() < .5) continue; const v = A.clone().lerp(B, (k + rnd()) / n); v.x += (rnd() - .5) * 2; v.z += (rnd() - .5) * 2; if (!nearSite(v, 7)) bush.push(v); } } });
    const bm = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial({ flatShading: true }), bush.length);
    bush.forEach((p, i) => { const s = .5 + rnd() * .6; q.setFromAxisAngle(up, rnd() * 6); m4.compose(p.clone().setY(s * .35), q, sc.set(s * 1.2, s * .75, s)); bm.setMatrixAt(i, m4); bm.setColorAt(i, col.set(pick(["#4f8a3c", "#5f9a45", "#3f7537", "#6a9e48"]))); });
    bm.castShadow = true; scene.add(bm); bushMesh = bm; bushBase = bush.map((_, i) => { const c = new THREE.Color(); bm.getColorAt(i, c); return c; });
    const beds = [[1945, 1000, "#d6336c"], [2150, 1075, "#e84a4a"], [2380, 1080, "#f2a2c8"], [2700, 1015, "#d6336c"], [2850, 1010, "#ffffff"], [2030, 1340, "#e84a4a"], [3180, 1150, "#f2a2c8"], [2440, 1300, "#d6336c"], [1350, 770, "#f7c6d9"]];
    const pet = []; beds.forEach(([px, py, hue]) => { const c = W(px, py); for (let k = 0; k < 26; k++) pet.push([c.x + (rnd() - .5) * 3.6, c.z + (rnd() - .5) * 2.2, rnd() < .75 ? hue : pick(["#ffffff", "#f7a8c4", "#c2185b"])]); });
    const fm = new THREE.InstancedMesh(new THREE.SphereGeometry(.14, 6, 5), new THREE.MeshLambertMaterial(), pet.length), st = new THREE.InstancedMesh(new THREE.ConeGeometry(.12, .5, 4).translate(0, .25, 0), mat("#5f9a45"), pet.length);
    pet.forEach(([x, z, c], i) => { m4.makeTranslation(x, .5 + rnd() * .2, z); fm.setMatrixAt(i, m4); fm.setColorAt(i, col.set(c)); m4.makeTranslation(x, 0, z); st.setMatrixAt(i, m4); }); scene.add(fm, st);
    // 화단 테두리 둥근 돌
    const rocksB = []; beds.forEach(([px, py]) => { const c = W(px, py); for (let k = 0; k < 14; k++) { const a = k / 14 * 6.28; rocksB.push([c.x + Math.cos(a) * 2.3, c.z + Math.sin(a) * 1.5]); } });
    const rb = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(.28, 0), mat("#a8a294"), rocksB.length); rocksB.forEach(([x, z], i) => { m4.makeTranslation(x, .12, z); rb.setMatrixAt(i, m4); }); scene.add(rb);
    // 핑크뮬리(입구 둘레)
    const muhly = []; [[2818, 1540], [2878, 1522], [2836, 1590]].forEach(([px, py]) => { const c = W(px, py); for (let k = 0; k < 9; k++) muhly.push(c.clone().add(new THREE.Vector3((rnd() - .5) * 4, 0, (rnd() - .5) * 2.5))); });
    const mm = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.6, 1), new THREE.MeshLambertMaterial({ color: "#e6a3c6", transparent: true, opacity: .85 }), muhly.length);
    muhly.forEach((p, i) => { m4.compose(p.clone().setY(.45), q.identity(), sc.set(1.1, .8, 1.1)); mm.setMatrixAt(i, m4); }); scene.add(mm); }

  /* ---- 봄꽃(유채·철쭉·들꽃)·가을 낙엽 ---- */
  const springFlowers = new THREE.Group(), fallLeaves = new THREE.Group(); scene.add(springFlowers, fallLeaves);
  { const pts = []; const areas = [[[0, 900], [1100, 1260], [1150, 1500], [0, 1350]], [[2330, 1560], [2700, 1540], [2700, 1760], [2330, 1790]], [[0, 470], [4096, 330], [4096, 420], [0, 560]], [[1690, 805], [1880, 810], [1890, 1095], [1715, 1100]]];
    areas.forEach(poly => { const xs = poly.map(p => p[0]), ys = poly.map(p => p[1]); for (let k = 0; k < 900; k++) { const px = Math.min(...xs) + rnd() * (Math.max(...xs) - Math.min(...xs)), py = Math.min(...ys) + rnd() * (Math.max(...ys) - Math.min(...ys)); pts.push(W(px, py)); } });
    const fm = new THREE.InstancedMesh(new THREE.SphereGeometry(.16, 5, 4), new THREE.MeshLambertMaterial(), pts.length);
    pts.forEach((p, i) => { m4.makeTranslation(p.x, .25, p.z); fm.setMatrixAt(i, m4); fm.setColorAt(i, col.set(rnd() < .55 ? "#f5d532" : pick(["#ffffff", "#f7a8c4", "#b39ddb", "#f48fb1"]))); }); springFlowers.add(fm);
    const lv = []; GRAVEL.forEach(poly => { const xs = poly.map(p => p[0]), ys = poly.map(p => p[1]); for (let k = 0; k < 500; k++) lv.push(W(Math.min(...xs) + rnd() * (Math.max(...xs) - Math.min(...xs)), Math.min(...ys) + rnd() * (Math.max(...ys) - Math.min(...ys)))); });
    const lm = new THREE.InstancedMesh(new THREE.CircleGeometry(.18, 5).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), lv.length);
    lv.forEach((p, i) => { q.setFromAxisAngle(up, rnd() * 6); m4.compose(p.clone().setY(.07), q, sc.set(1 + rnd(), 1, .6 + rnd() * .5)); lm.setMatrixAt(i, m4); lm.setColorAt(i, col.set(pick(["#d9822b", "#c0392b", "#e8b43a", "#a0522d", "#e67e22"]))); }); fallLeaves.add(lm);
    springFlowers.visible = fallLeaves.visible = false; }

  /* ---- 옹기(장독) ---- */
  const jarG = new THREE.LatheGeometry([[0, 0], [.22, .02], [.34, .25], [.36, .45], [.28, .7], [.16, .78], [.17, .82], [0, .82]].map(([x, y]) => new THREE.Vector2(x, y)), 14);
  const jarM = new THREE.MeshPhongMaterial({ color: "#4a2e1f", shininess: 70, specular: "#8a6a50" });
  const jar = (x, z, s = 1, parent) => { const j = new THREE.Mesh(jarG, jarM); j.position.set(x, 0, z); j.scale.setScalar(s); j.castShadow = true; (parent || scene).add(j); const lid = new THREE.Mesh(new THREE.SphereGeometry(.2, 10, 4, 0, 6.3, 0, 1.2), jarM); lid.position.y = .8; j.add(lid); return j; };
  const pine = (parent, x, z, s = 1) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); (parent || scene).add(g);
    const t = cyl(.12, .2, 1.6, "#6b4a33", 0, .8, 0, g, 6); t.rotation.z = .2;
    for (let k = 0; k < 4; k++) { const c = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6), new THREE.MeshLambertMaterial({ color: pick(["#2f5a2c", "#3a6633"]), flatShading: true })); c.scale.set(1.3, .45, 1); c.position.set((rnd() - .5) * 1.4, 1.6 + k * .35, (rnd() - .5) * 1); c.castShadow = true; g.add(c); } return g; };
  const bench = (parent, x, z, ry, color = "#7a3b2b") => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; (parent || scene).add(g);
    for (const k of [0, 1, 2]) box(1.6, .05, .12, color, 0, .45, -.16 + k * .14, g); box(1.6, .35, .05, color, 0, .7, -.24, g); for (const sx of [-.7, .7]) box(.05, .45, .45, "#2b2b2b", sx, .22, 0, g); return g; };

  /* ---- 그네 나무 광장(개수대·냉장고동 앞) — 큰 느티나무, 나무 아래 라탄 등, 나무판 줄그네, 벤치 ---- */
  const plaza = W(2262, 1150);
  const lanternMats = [], snowRoofs = []; let plazaTree;
  let swingSeat, swingKid, swing;
  { const g = new THREE.Group(); g.position.copy(plaza); scene.add(g);
    const dirt = new THREE.Mesh(new THREE.CircleGeometry(13, 40), mat("#b99e78")); dirt.rotation.x = -Math.PI / 2; dirt.position.y = .04; dirt.receiveShadow = true; g.add(dirt);
    const T = new THREE.Group(); T.scale.setScalar(1.5); g.add(T);   // 나무를 1.5배로 키움
    cyl(.45, .7, 4.5, "#5e4a3a", 0, 2.25, 0, T, 10);
    for (const [a, l] of [[.6, 5], [2.4, 4.5], [4.1, 5.5], [5.3, 4.8]]) { const br = cyl(.18, .3, l, "#5e4a3a", Math.cos(a) * l * .35, 4.6, Math.sin(a) * l * .35, T, 6); br.rotation.set(Math.sin(a) * .9, 0, -Math.cos(a) * .9); }
    for (let k = 0; k < 12; k++) { const a = k / 12 * 6.28, r = 2.5 + rnd() * 4, c = new THREE.Mesh(new THREE.IcosahedronGeometry(2.6 + rnd() * 1.2, 1), new THREE.MeshLambertMaterial({ color: pick(["#4f8a3c", "#5d9a45", "#467f37"]), flatShading: true }));
      c.position.set(Math.cos(a) * r, 7.2 + rnd() * 1.5, Math.sin(a) * r); c.scale.y = .7; c.castShadow = true; T.add(c); g.userData.crowns = (g.userData.crowns || []).concat(c); }
    // 나무 아래 라탄 바구니 등 36개(가지에서 줄로 내려옴)
    const lanternG = new THREE.SphereGeometry(.42, 12, 7, 0, 6.3, 0, 2.1);
    const lpts = [], cords = [];
    for (let k = 0; k < 36; k++) { const a = k / 36 * 6.28 + rnd() * .3, r = 2.2 + rnd() * 8, y = 3.3 + rnd() * 2.4; const lm = new THREE.MeshLambertMaterial({ color: "#d9b98a", side: THREE.DoubleSide }); lanternMats.push(lm);
      const x = Math.cos(a) * r, z = Math.sin(a) * r, l = new THREE.Mesh(lanternG, lm); l.rotation.x = Math.PI; l.position.set(x, y, z); g.add(l);
      cords.push(new THREE.Vector3(x, y, z), new THREE.Vector3(x, 8.4, z)); lpts.push(new THREE.Vector3(x, y - .15, z).add(plaza)); }
    g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(cords), new THREE.LineBasicMaterial({ color: "#3a3430" })));
    glowPts(lpts, "#ffb25a", 3.6);
    nightFns.push(on => lanternMats.forEach(m => { m.emissive = new THREE.Color(on ? "#ff9a3a" : "#000000"); }));
    // 나무판 줄그네(큰 가지에 긴 줄)
    const L = 6.6; swing = new THREE.Group(); swing.position.set(4, L + .45, 1.8); g.add(swing);
    for (const sx of [-.35, .35]) { const rope = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, L, 4), mat("#c9b48a")); rope.position.set(sx, -L / 2, 0); swing.add(rope); }
    swingSeat = box(.9, .06, .3, "#8a6a48", 0, -L, 0, swing);
    swingKid = makePerson(true); swingKid.root.position.set(0, -L - .37, 0); swing.add(swingKid.root);
    bench(g, -1.8, 1.6, .6, "#6b4a33"); bench(g, 1.2, -2.4, 2.4, "#6b4a33");
    plazaTree = g; }
  // 노란 오두막 2채(흰 창틀·회색 지붕)
  const cabin = (px, py, rot) => { const g = groupAt(px, py, rot);
    box(5.5, 2.6, 3.8, "#e5b53a", 0, 1.3, 0, g); const r = new THREE.Mesh(new THREE.BoxGeometry(6.2, .2, 4.6), new THREE.MeshLambertMaterial({ color: "#8d9196" })); r.position.y = 2.75; r.rotation.z = .08; r.castShadow = true; g.add(r); snowRoofs.push(r);
    for (const x of [-1.5, 1.5]) { box(1, .9, .05, "#ffffff", x, 1.6, 1.92, g); box(.85, .75, .06, "#3a4652", x, 1.6, 1.93, g); }
    box(.9, 1.9, .06, "#ffffff", 0, .95, 1.92, g); return g; };
  cabin(2405, 1185, .1);   // 그네 나무 옆 노란 오두막(사무실 앞 한 채는 사용자 요청으로 지우고 그 자리를 모래놀이터로)

  /* ---- 놀이창고(탁구·미니카 트랙·농구게임) — 반개방 철골, 하늘색 지붕, 인조잔디 ---- */
  { const g = groupAt(1905, 815, 0), Wd = 154 / 9, D = 117 / 9;
    const turf = new THREE.Mesh(new THREE.BoxGeometry(Wd, .08, D), mat("#5fa84a")); turf.position.y = .04; g.add(turf);
    for (const sx of [-1, 0, 1]) for (const sz of [-1, 1]) cyl(.1, .1, 3.6, "#55595e", sx * Wd / 2 * .98, 1.8, sz * D / 2 * .96, g, 6);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(Wd + .8, .12, D + .8), new THREE.MeshLambertMaterial({ color: "#86c6e6" })); roof.position.y = 3.65; roof.rotation.z = .04; roof.castShadow = true; g.add(roof); snowRoofs.push(roof);
    box(Wd, 3.5, .1, "#1f2124", 0, 1.75, -D / 2, g);                                   // 검은 뒷벽(계곡 쪽)
    for (const sx of [-1, 1]) { const cur = box(.06, 2.2, D * .6, "#2f6fd6", sx * Wd / 2, 2.4, -D * .18, g); cur.material = new THREE.MeshLambertMaterial({ color: "#2f6fd6", transparent: true, opacity: .85 }); }
    const ptable = (x, z) => { const t = box(2.74, .08, 1.52, "#2f6fd6", x, .76, z, g); for (const [a, b] of [[-1.1, -.6], [1.1, -.6], [-1.1, .6], [1.1, .6]]) box(.06, .74, .06, "#333", x + a, .37, z + b, g);
      box(.04, .15, 1.6, "#ffffff", x, .87, z, g); };
    ptable(-4.5, -2.5); ptable(-4.5, 2);
    for (const x of [4.6, 6.2]) { box(1.1, 1.1, 2.4, "#1b1b1d", x, .55, -4, g); box(1.1, 2.4, .1, "#1b1b1d", x, 1.6, -5.2, g); cyl(.22, .22, .02, "#e08a3c", x, 2.1, -4.95, g, 10).rotation.x = Math.PI / 2; for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(.12, 8, 6), mat("#f08c2e")); b.position.set(x - .3 + k * .2, 1.15, -3.2); g.add(b); } }
    // 미니카 트랙: 회색 카펫 단 위 S자 다차선
    const tt = textTex(512, 256, x => { x.fillStyle = "#8f9398"; x.fillRect(0, 0, 512, 256); x.lineCap = "round";
      const path = () => { x.beginPath(); x.moveTo(60, 200); x.bezierCurveTo(60, 40, 220, 40, 256, 128); x.bezierCurveTo(292, 216, 452, 216, 452, 56); };
      x.strokeStyle = "#e9e4d4"; x.lineWidth = 46; path(); x.stroke(); x.strokeStyle = "#c9c4b4"; x.lineWidth = 2; path(); x.stroke();
      x.setLineDash([10, 10]); x.lineWidth = 50; x.strokeStyle = "#d33"; x.globalAlpha = .5; x.beginPath(); x.arc(256, 128, 40, 0, 1); x.stroke(); x.globalAlpha = 1; x.setLineDash([]); });
    const plat = new THREE.Mesh(new THREE.BoxGeometry(6, .6, 3), [mat("#7b7f84"), mat("#7b7f84"), new THREE.MeshLambertMaterial({ map: tt }), mat("#7b7f84"), mat("#7b7f84"), mat("#7b7f84")]); plat.position.set(2.5, .3, 3.4); plat.castShadow = true; g.add(plat);
    g.userData.ptable = [-4.5, -2.5]; scene.userData.playShed = g; }

  /* ---- 관리동 쪽: 황토 찜질방 포치·화장실 캐노피·안내도판·소화전함 ---- */
  const byId = id => BUILDINGS.find(b => b.id === id);
  { const b = byId("jjim"); if (b) { const g = groupAt(...b.c, b.rot), w = b.w / 9, d = b.d / 9;
      box(3, .4, d * .9, "#8e3a2a", w / 2 + 1.5, .2, 0, g);
      for (const z of [-d * .4, 0, d * .4]) cyl(.17, .2, 3, "#9a5a35", w / 2 + 2.8, 1.7, z, g, 8);
      box(.25, .25, d * .95, "#9a5a35", w / 2 + 2.8, 3.25, 0, g); const r = box(3.4, .12, d, "#8d8f93", w / 2 + 1.6, 3.5, 0, g); r.rotation.z = -.12;
      for (let k = 0; k < 7; k++) { const st = new THREE.Mesh(new THREE.SphereGeometry(.18, 6, 5), mat("#a67a52")); st.position.set(w / 2 + .03, .8 + (k % 3) * .7, -d * .4 + k * d * .13); g.add(st); } } }
  { const b = byId("wc"); if (b) { const g = groupAt(...b.c, b.rot), w = b.w / 9, d = b.d / 9;
      for (let k = 0; k < 8; k++) box(.04, 3.2, .04, "#1a1b1d", w / 2 + .03, 1.6, -d / 2 + k * d / 7, g);   // 세로 판재 줄눈
      for (const z of [-d * .45, -d * .15, d * .15, d * .45]) cyl(.07, .07, 3.4, "#4a4d52", w / 2 + 3, 1.7, z, g, 6);
      const c = box(3.4, .1, d, "#9aa0a6", w / 2 + 1.6, 3.5, 0, g); c.rotation.z = -.08;
      const map = new THREE.Group(); map.position.set(w / 2 + 3.6, 0, -d * .3); g.add(map);
      for (const x of [-.55, .55]) box(.1, 2, .1, "#7a5a3c", x, 1, 0, map); box(1.3, .9, .08, "#e9e4d8", 0, 1.6, 0, map); const rf = box(1.5, .1, .4, "#7a5a3c", 0, 2.15, 0, map);
      box(.4, .8, .3, "#c62828", w / 2 + 3.6, .4, -d * .3 + 1.2, g); } }

  /* ---- 개수대동: 차콜 컨테이너 + 유리문 냉장고 3대·식기세척기 / 동쪽은 피크닉 파빌리온·야외 세면대 ---- */
  { const b = byId("sink"); if (b) { const g = groupAt(...b.c, b.rot), w = b.w / 9, d = b.d / 9;
      box(w * .45, 2.7, .12, "#26282b", -w * .27, 1.35, -d / 2 + .1, g);
      for (let k = 0; k < 3; k++) { box(.8, 2, .7, "#f2f2f2", -w * .45 + k * 1, 1, -d / 2 + .55, g); box(.6, 1.6, .02, "#4a6070", -w * .45 + k * 1, 1.1, -d / 2 + .91, g); }
      box(.8, 1.5, .75, "#c9ced3", -w * .1, .75, -d / 2 + .55, g);
      const tex = textTex(256, 64, x => { x.fillStyle = "#26282b"; x.fillRect(0, 0, 256, 64); x.fillStyle = "#fff"; x.font = "700 34px sans-serif"; x.textAlign = "center"; x.fillText("RAINBOW", 128, 44); });
      const wall = new THREE.Mesh(new THREE.BoxGeometry(4, 2.4, .12), [mat("#26282b"), mat("#26282b"), mat("#26282b"), mat("#26282b"), new THREE.MeshLambertMaterial({ map: tex }), mat("#26282b")]); wall.position.set(w * .38, 1.2, -d / 2 + .1); g.add(wall);
      for (let k = 0; k < 3; k++) { box(1, .08, .5, "#b88a5a", w * .38 - 1.2 + k * 1.2, .85, -d / 2 + .45, g); const bowl = cyl(.2, .14, .14, "#ffffff", w * .38 - 1.2 + k * 1.2, .95, -d / 2 + .45, g, 12); const mir = cyl(.28, .28, .03, "#cfd8dc", w * .38 - 1.2 + k * 1.2, 1.7, -d / 2 + .18, g, 16); mir.rotation.x = Math.PI / 2; }
      const rainbow = ["#e2573f", "#f08c2e", "#f2c14a", "#3f8f6b", "#2f6fd6", "#7a4fb5"];
      for (let k = 0; k < 4; k++) { const x = w * .05 + k * 2.6; box(1.8, .06, .8, "#1b1b1d", x, .75, .6, g); box(1.8, .05, .3, "#1b1b1d", x, .45, 1.25, g); box(1.8, .05, .3, "#1b1b1d", x, .45, -.05, g);
        const ch = new THREE.Mesh(new THREE.TorusGeometry(.32, .05, 6, 14), mat(rainbow[k % 6])); ch.position.set(x + .9, .55, 1.9); ch.rotation.x = 1.2; g.add(ch); } } }

  /* ---- 본관(붉은 벽돌 2층): 검은 물탱크·바깥 철계단 ---- */
  { const b = byId("house"); if (b) { const g = groupAt(...b.c, b.rot), w = b.w / 9, d = b.d / 9;
      cyl(.9, .9, 1.8, "#1b1b1d", w * .2, b.h + 1.3, -d * .2, g, 14);
      for (let k = 0; k < 9; k++) box(1, .1, .35, "#4a4d52", w / 2 + .6, .3 + k * .45, -d * .3 + k * .35, g); box(.05, 4, 3.4, "#4a4d52", w / 2 + 1.1, 2.2, -d * .3 + 1.5, g).material = new THREE.MeshLambertMaterial({ color: "#4a4d52", transparent: true, opacity: .4 });
      for (let k = 0; k < 4; k++) box(1.2, .9, .05, "#dfe6ea", -w * .3 + k * 2.4, 2.6, d / 2 + .03, g); } }

  /* ---- 모래놀이터(흰 삼각 차광막·바위·빨간 지붕 벤치그네) ---- */
  const sand = W(2128, 1228);   // 사무실 앞(오두막 자리)
  { const g = new THREE.Group(); g.position.copy(sand); scene.add(g);
    box(4.6, .3, 4.6, "#bdbab2", 0, .15, 0, g); box(4.2, .32, 4.2, "#e6d3a0", 0, .17, 0, g);
    for (const [x, z, h] of [[-2.6, -2.6, 2.8], [2.6, -2.2, 2.4], [0, 2.8, 2.6]]) cyl(.05, .05, h, "#888", x, h / 2, z, g, 6);
    const sail = new THREE.BufferGeometry(); sail.setAttribute("position", new THREE.Float32BufferAttribute([-2.6, 2.8, -2.6, 2.6, 2.4, -2.2, 0, 2.6, 2.8], 3)); sail.computeVertexNormals();
    g.add(new THREE.Mesh(sail, new THREE.MeshLambertMaterial({ color: "#f2f0ea", side: THREE.DoubleSide, transparent: true, opacity: .92 })));
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.1, 1), mat("#a39d8f")); rock.scale.set(1.3, .8, 1); rock.position.set(-3.4, .5, 1); rock.castShadow = true; g.add(rock);
    const bs = new THREE.Group(); bs.position.set(3.8, 0, 2.5); g.add(bs);
    for (const x of [-1, 1]) for (const z of [-.5, .5]) box(.08, 2.2, .08, "#5e3b2a", x, 1.1, z, bs);
    const rf = box(2.4, .1, 1.4, "#c0392b", 0, 2.25, 0, bs); box(1.7, .08, .5, "#7a3b2b", 0, .5, 0, bs); box(1.7, .5, .06, "#7a3b2b", 0, .8, -.25, bs);
    bench(g, 0, -3.4, 0); }
  /* ---- 흡연 구역(가운데 출입구 왼쪽 나무 그늘): 자갈 바닥, 스테인리스 재떨이 기둥, 흰 플라스틱 의자, 안내판 ---- */
  { const g = groupAt(2245, 1732, 0);
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, .08, 16), mat("#b3ad9f")); pad.position.y = .04; pad.receiveShadow = true; g.add(pad);
    cyl(.18, .18, .9, "#c9ced2", 0, .45, 0, g, 12); cyl(.22, .22, .08, "#8d969e", 0, .92, 0, g, 12);   // 재떨이 기둥
    for (const [x, z, r] of [[-1.3, .6, 2.2], [1.2, .8, -2.4], [-.4, -1.4, .3]]) { const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = r; g.add(c);
      box(.5, .06, .5, "#f2f2ee", 0, .45, 0, c); box(.5, .5, .06, "#f2f2ee", 0, .72, -.24, c); for (const lx of [-.22, .22]) for (const lz of [-.22, .22]) cyl(.025, .025, .45, "#f2f2ee", lx, .22, lz, c, 5); }
    const tex = textTex(256, 128, q => { q.fillStyle = "#1f5f3a"; q.fillRect(0, 0, 256, 128); q.fillStyle = "#ffffff"; q.font = "700 46px 'IBM Plex Sans KR', sans-serif"; q.textAlign = "center"; q.fillText("흡연 구역", 128, 64); q.font = "500 22px 'IBM Plex Sans KR', sans-serif"; q.fillText("꽁초는 재떨이에", 128, 104); });
    cyl(.05, .05, 2, "#555", 1.9, 1, -1.2, g, 5);
    const sg = new THREE.Mesh(new THREE.BoxGeometry(1, .5, .04), [mat("#1f5f3a"), mat("#1f5f3a"), mat("#1f5f3a"), mat("#1f5f3a"), new THREE.MeshLambertMaterial({ map: tex }), mat("#1f5f3a")]); sg.position.set(1.9, 1.9, -1.18); g.add(sg);
    const sm = makePerson(); sm.root.position.set(.7, 0, .5); facing(sm, -1, -.3); g.add(sm.root); sm.armR.rotation.x = -1.6; sm.armR.rotation.z = .4; }

  /* ---- 분리수거장(사과 14번 쪽): 콘크리트 바닥 + 철골 지붕 + 색깔별 수거함·안내판 (장독대 자리, 사용자 확인) ---- */
  { const g = new THREE.Group(); g.position.copy(W(1900, 1452)); scene.add(g);
    box(6.4, .15, 3.4, "#b9b5ab", 0, .07, 0, g);
    for (const x of [-3, 3]) for (const z of [-1.5, 1.5]) cyl(.07, .07, 2.6, "#55595e", x, 1.3, z, g, 6);
    const rf = box(6.8, .1, 3.8, "#7f8a94", 0, 2.65, 0, g); rf.rotation.x = .08;
    box(6.3, 1.6, .06, "#9aa2a8", 0, .95, -1.6, g);   // 뒤 가림판
    [["#2f8f4f", "유리"], ["#2f6fd6", "플라스틱"], ["#f2c14a", "캔·고철"], ["#8a6a3a", "종이"], ["#d24d3a", "비닐"], ["#6b685c", "일반"]].forEach(([c, t], k) => {
      const x = -2.6 + k * 1.04; box(.9, 1, .8, c, x, .65, -.9, g); box(.95, .08, .85, "#33363a", x, 1.18, -.9, g);
      const tex = textTex(128, 64, q => { q.fillStyle = "#ffffff"; q.fillRect(0, 0, 128, 64); q.fillStyle = "#222"; q.font = "700 26px 'IBM Plex Sans KR', sans-serif"; q.textAlign = "center"; q.fillText(t, 64, 42); });
      const lab = new THREE.Mesh(new THREE.PlaneGeometry(.75, .36), new THREE.MeshBasicMaterial({ map: tex })); lab.position.set(x, .75, -.49); g.add(lab); });
    box(1.1, .9, .9, "#4a7d3a", 2.4, .5, .9, g);   // 음식물 통
    for (let k = 0; k < 3; k++) box(.6, .45, .5, "#c8b28a", -2.3 + k * .7, .3, .9, g);   // 납작하게 접은 상자 더미
  }

  /* ---- 입구 간판: 검게 그을린 나무판 + 큰 바위 + 옹기·바람개비 ---- */
  { const g = groupAt(2848, 1552, .6 + Math.PI / 2);   // 오른쪽(호두 쪽) 출입구의 왼쪽(도로에서 들어올 때), 왼쪽으로 90도 돌림
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.6, 1), mat("#b3ada0")); rock.scale.set(2.2, .7, 1.2); rock.position.y = .7; rock.castShadow = true; g.add(rock);
    const tex = textTex(512, 320, x => { x.fillStyle = "#2b2622"; x.fillRect(0, 0, 512, 320); for (let k = 0; k < 7; k++) { x.fillStyle = k % 2 ? "#332c27" : "#251f1b"; x.fillRect(k * 73, 0, 70, 320); }
      x.fillStyle = "#e9ecef"; x.font = "700 88px Georgia, serif"; x.textAlign = "center"; x.fillText("RAINBOW", 256, 150); x.fillStyle = "#f2d43a"; x.font = "700 40px 'IBM Plex Sans KR', sans-serif"; x.fillText("레인보우관광농원캠핑장", 256, 238); });
    const sign = new THREE.Mesh(new THREE.BoxGeometry(5, 3.2, .25), [mat("#2b2622"), mat("#2b2622"), mat("#2b2622"), mat("#2b2622"), new THREE.MeshLambertMaterial({ map: tex }), mat("#2b2622")]); sign.position.y = 2.6; sign.castShadow = true; g.add(sign);
    jar(-3.6, .6, 1.1, g); jar(-3, 1.3, .8, g); jar(3.4, .8, 1, g);
    const wind = new THREE.Group(); wind.position.set(4.3, 0, .3); g.add(wind); cyl(.04, .04, 2.6, "#777", 0, 1.3, 0, wind, 5);
    const head = new THREE.Group(); head.position.y = 2.6; wind.add(head); for (let k = 0; k < 12; k++) { const p = new THREE.Mesh(new THREE.BoxGeometry(.12, .6, .02), mat("#f2c14a")); p.position.set(Math.cos(k / 12 * 6.28) * .45, Math.sin(k / 12 * 6.28) * .45, 0); p.rotation.z = k / 12 * 6.28 - Math.PI / 2; head.add(p); }
    cyl(.22, .22, .06, "#6b3f1f", 0, 0, .02, head, 12).rotation.x = Math.PI / 2; scene.userData.pinwheel = head; }

  /* ---- 미니풋살장: 야자매트 테두리·주황 안전봉 ---- */
  { const fu = new THREE.Vector3(Math.cos(.29), 0, Math.sin(.29)), fv = new THREE.Vector3(-Math.sin(.29), 0, Math.cos(.29));
    for (const [a, b, L, ry] of [[0, FIELD.W / 2 + .5, FIELD.L + 2, -.29], [0, -FIELD.W / 2 - .5, FIELD.L + 2, -.29], [FIELD.L / 2 + .5, 0, FIELD.W + 2, -.29 + Math.PI / 2], [-FIELD.L / 2 - .5, 0, FIELD.W + 2, -.29 + Math.PI / 2]]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(L, .04, 1), mat("#c98a4a")); m.position.copy(FIELD.c).addScaledVector(fu, a).addScaledVector(fv, b).setY(.05); m.rotation.y = ry; scene.add(m); }
    for (let k = 0; k < 8; k++) { const sx = (k % 4) / 3 - .5, sz = k < 4 ? 1 : -1; const c = cyl(.06, .08, .8, "#f0782e", 0, .4, 0, scene, 6); c.position.copy(FIELD.c).addScaledVector(fu, sx * FIELD.L).addScaledVector(fv, sz * (FIELD.W / 2 + 1.1)).setY(.4); } }

  /* ---- 계곡입구: 둔치를 내려가는 돌계단(양쪽 돌 옹벽·쇠기둥 로프 난간) + 위쪽 디딤돌 길 + 빨간 구명환 ---- */
  [[1345, 745], [2200, 770]].forEach(([px, py]) => { const g = groupAt(px, py, 0), o = g.position;
    const yAt = s => BY(o.x, o.z - s);                       // 입구에서 개울 쪽(북쪽)으로 s m 간 곳의 땅 높이
    let sTop = 0; while (yAt(sTop) > -.03 && sTop < 40) sTop += .1;
    let sBot = sTop; while (yAt(sBot) > -1.77 && sBot < 60) sBot += .1;
    sTop -= .4; sBot += .5;
    const n = 11, D = -yAt(sBot), run = (sBot - sTop) / n, stoneC = ["#a39d8f", "#b3ada0", "#968f82", "#aaa395"];
    for (let s = .8; s < sTop - .3; s += 1.1) { const st = box(1.3 + rnd() * .3, .12, .8, pick(stoneC), (rnd() - .5) * .3, .03, -s, g); st.rotation.y = (rnd() - .5) * .5; }   // 디딤돌 길
    const rail = [[], []];
    for (let k = 0; k < n; k++) {
      const top = -D * (k + 1) / n + .02, z = -(sTop + run * (k + .5));
      const st = box(2.4, 1.2, run + .06, pick(stoneC), 0, top - .6, z, g);
      box(2.5, .07, .12, "#8a8478", 0, top + .01, z + run / 2 - .04, g);   // 디딤 모서리
      for (const sx of [-1.55, 1.55]) {
        const wallTop = Math.max(top + .35, yAt(-z) + .1);
        box(.5, wallTop - top + 1.2, run + .06, "#8d8779", sx, (wallTop + top - 1.2) / 2, z, g);   // 옆 돌 옹벽
        if (k % 3 === 0 || k === n - 1) { cyl(.04, .04, 1, "#555", sx, wallTop + .5, z, g, 5); rail[sx < 0 ? 0 : 1].push(new THREE.Vector3(sx, wallTop + .95, z)); }
      } }
    const ropePts = []; rail.forEach(r => { for (let i = 0; i < r.length - 1; i++) ropePts.push(r[i], r[i + 1]); });
    g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(ropePts), new THREE.LineBasicMaterial({ color: "#c9b48a" })));
    box(3.2, .14, 1.6, "#b8b19f", 0, -D + .03, -(sBot + .7), g);   // 아래 자갈밭 디딤 단
    cyl(.05, .05, 1.6, "#555", 2.4, .8, .2, g, 5); const ring = new THREE.Mesh(new THREE.TorusGeometry(.32, .09, 8, 16), mat("#d32f2f")); ring.position.set(2.4, 1.2, .25); g.add(ring);
    for (let k = 0; k < 4; k++) { const st = new THREE.Mesh(new THREE.BoxGeometry(.66, .1, .06), mat("#ffffff")); st.position.set(2.4, 1.2, .3); st.rotation.z = k * Math.PI / 4; g.add(st); }
    bench(g, -3, .6, 0, "#3a3d42"); });

  /* ---- 재 버리는 곳 + 화로대 세척장: 콘크리트 바닥, 뚜껑 달린 철제 재통 2개, 스테인리스 개수대·수도·솔, 안내판 ---- */
  [[1840, 893, Math.PI / 2], [2510, 888, -Math.PI / 2]].forEach(([px, py, r]) => { const g = groupAt(px, py, r);
    box(4.4, .12, 2.6, "#b9b5ab", 0, .06, 0, g);
    for (const x of [-1.5, -.6]) { cyl(.38, .34, .8, "#5d5f61", x, .52, -.5, g, 12); cyl(.41, .41, .05, "#3c3e40", x, .95, -.5, g, 12); cyl(.04, .04, .14, "#222", x, 1.02, -.5, g, 5); }
    box(.8, .35, .6, "#e15a2a", -1.05, .3, .55, g);   // 불씨 끄는 물통(빨강)
    box(1.9, .85, .8, "#cfd5da", 1.1, .43, -.45, g); box(1.75, .06, .66, "#8d969e", 1.1, .87, -.45, g);   // 스테인리스 개수대
    box(.06, .9, .06, "#9aa2a8", 1.1, 1.3, -.82, g); box(.06, .06, .35, "#9aa2a8", 1.1, 1.72, -.68, g);   // 수도꼭지
    box(1.2, .08, .7, "#3a3d42", 1.1, .95, .45, g);   // 화로대 거치 철망
    for (let k = 0; k < 3; k++) box(.08, .6, .03, "#3a3d42", .65 + k * .45, 1.0, .82, g);
    cyl(.06, .06, .5, "#c48a3a", 2.25, .4, .4, g, 5);   // 솔
    const tex = textTex(256, 160, x => { x.fillStyle = "#f5f1e6"; x.fillRect(0, 0, 256, 160); x.fillStyle = "#2b2622"; x.font = "700 34px 'IBM Plex Sans KR', sans-serif"; x.textAlign = "center"; x.fillText("재 버리는 곳", 128, 62); x.fillStyle = "#c0392b"; x.font = "700 26px 'IBM Plex Sans KR', sans-serif"; x.fillText("화로대 세척장", 128, 112); });
    cyl(.05, .05, 1.6, "#555", -2.1, .8, -.9, g, 5);
    const sg = new THREE.Mesh(new THREE.BoxGeometry(1.1, .7, .04), [mat("#ddd"), mat("#ddd"), mat("#ddd"), mat("#ddd"), new THREE.MeshLambertMaterial({ map: tex }), mat("#ddd")]); sg.position.set(-2.1, 1.7, -.86); g.add(sg); });

  /* ---- 사과 11·12번 왼쪽 텃밭: 이랑마다 배추·파·상추 ---- */
  { const rows = [0, 1, 2, 3, 4, 5].map(k => [W(1200 + k * 45, 1320), W(1240 + k * 45, 1770)]), kinds = ["cabbage", "cabbage", "onion", "onion", "lettuce", "lettuce"];
    const spots = { cabbage: [], onion: [], lettuce: [] };
    rows.forEach(([A, B], k) => { const L = A.distanceTo(B), step = kinds[k] === "onion" ? .35 : .6; for (let d = .5; d < L - .5; d += step) for (const side of [-.35, .35]) { const p = A.clone().lerp(B, d / L); p.x += side + (rnd() - .5) * .08; spots[kinds[k]].push(p); } });
    const inst = (geo, color, pts, perPt = 1, jit = null) => { const m = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color, flatShading: true }), pts.length * perPt); m.castShadow = true; m.userData.base = []; let i = 0;
      pts.forEach(p => { for (let j = 0; j < perPt; j++) { const o = jit ? jit(j) : [0, 0, 0, 1]; q.setFromAxisAngle(up, rnd() * 6.28); sc.setScalar(o[3] * (.85 + rnd() * .3)); m4.compose(new THREE.Vector3(p.x + o[0], o[1], p.z + o[2]), q, sc); m.setMatrixAt(i, m4); m.userData.base.push(m4.clone()); i++; } }); scene.add(m); return m; };
    const cabOuter = inst(new THREE.IcosahedronGeometry(1, 0).scale(.34, .14, .34).translate(0, .12, 0), "#4f8f35", spots.cabbage);
    const cabHead = inst(new THREE.SphereGeometry(1, 7, 6).scale(.2, .27, .2).translate(0, .3, 0), "#cfe39a", spots.cabbage);
    const onion = inst(new THREE.CylinderGeometry(.018, .025, .7, 4).translate(0, .35, 0), "#4e9a3a", spots.onion, 4, j => [(j % 2 - .5) * .07, 0, (j > 1 ? .5 : -.5) * .07, 1]);
    const lettuce = inst(new THREE.IcosahedronGeometry(1, 0).scale(.24, .13, .24).translate(0, .1, 0), "#ffffff", spots.lettuce);
    spots.lettuce.forEach((p, i) => lettuce.setColorAt(i, col.set(i % 3 === 0 ? "#8a3f4f" : rnd() < .5 ? "#6fae46" : "#86bf55")));
    const veg = [cabOuter, cabHead, onion, lettuce];
    seasonFns.push(s => {   // 봄엔 어린 모종, 가을엔 김장 배추로 크게, 겨울엔 파만 남음
      const k = { spring: .55, summer: .85, fall: 1.25, winter: 1 }[s] || 1;
      veg.forEach(m => { const f = m === onion ? (s === "spring" ? .7 : 1) : k; m.visible = s !== "winter" || m === onion;
        m.userData.base.forEach((b, i) => { b.decompose(vp, vq, vs); vs.multiplyScalar(f); m4.compose(vp, vq, vs); m.setMatrixAt(i, m4); }); m.instanceMatrix.needsUpdate = true; });
      cabHead.material.color.set(s === "fall" ? "#e2edb8" : "#cfe39a"); });
    // 밭일하는 할머니(쪼그려 앉아 상추를 땀)
    const gm = makePerson(false, { shirt: "#c76b8e", pants: "#5c4a6b" }), gp = spots.lettuce[Math.floor(spots.lettuce.length * .4)];
    gm.root.position.set(gp.x + .7, 0, gp.z); facing(gm, -1, 0); scene.add(gm.root);
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(.36, .36, .04, 12), mat("#f2f0ea")); hat.position.y = .14; gm.head.add(hat);
    gm.body.position.y = -.45; gm.legL.rotation.x = gm.legR.rotation.x = .2; if (gm.kneeL) gm.kneeL.rotation.x = gm.kneeR.rotation.x = 1.55; gm.torso.rotation.x = .4; gm.armR.rotation.x = -1.2;
    const basket = new THREE.Mesh(new THREE.CylinderGeometry(.28, .22, .25, 10), mat("#a8834f")); basket.position.set(gp.x + 1.3, .13, gp.z + .5); scene.add(basket); }
  const vp = new THREE.Vector3(), vq = new THREE.Quaternion(), vs = new THREE.Vector3();

  /* ---------------- 사람 ---------------- */
  const acts = [];
  const place = (p, v, dir) => { p.root.position.copy(v); if (dir) facing(p, dir[0], dir[1]); scene.add(p.root); return p; };
  const car = () => { const g = new THREE.Group(), c = pick(["#f4f4f2", "#1f1f22", "#f4f4f2", "#1f1f22", "#ffffff", "#8d9298", "#2f4a35", "#9a2f2a"]);
    box(1.85, .75, 4.5, c, 0, .62, 0, g); box(1.7, .62, 2.6, c, 0, 1.3, -.3, g); box(1.72, .4, 2.3, "#26313b", 0, 1.34, -.25, g);
    for (const x of [-.85, .85]) for (const z of [-1.4, 1.4]) cyl(.34, .34, .22, "#1b1b1b", x, .34, z, g, 10).rotation.z = Math.PI / 2; return g; };
  /* ---- 주차장(잔디밭): 두 줄로 세운 차량 + 막 들어오는 사람 ---- */
  { const spots = [[2400, 1340, 0], [2500, 1325, 0], [2535, 1325, 0], [2440, 1340, 0], [2575, 1330, 0], [2360, 1345, 0], [2400, 1460, Math.PI], [2440, 1462, Math.PI], [2520, 1465, Math.PI], [2560, 1466, Math.PI], [2600, 1420, Math.PI / 2]];
    spots.forEach(([px, py, r]) => { const c = car(); c.position.copy(W(px, py)); c.rotation.y = r + (rnd() - .5) * .08; scene.add(c); });
    const fam = W(2480, 1395); for (let k = 0; k < 3; k++) { const p = place(makePerson(k > 0), fam.clone().add(new THREE.Vector3(k * .9, 0, k * .4)), [1, -.3]); acts.push({ k: "chat", p, ph: rnd() * 6 }); } }

  { const b = byId("sink"); const c = W(...b.c); for (const dx of [-8, -6.5, -5]) { const p = place(makePerson(), c.clone().add(new THREE.Vector3(dx, 0, -1.5)), [0, -1]); acts.push({ k: "wash", p, ph: rnd() * 6 }); } }
  { const b = byId("shop"); const c = W(...b.c); for (let k = 0; k < 3; k++) { const p = place(makePerson(k === 2), c.clone().add(new THREE.Vector3(6.5 + k * .9, 0, k * .8)), [-1, 0]); acts.push({ k: "chat", p, ph: rnd() * 6 }); } }
  // 놀이창고: 탁구 치는 사람, 미니카 하는 아이, 농구게임
  { const g = scene.userData.playShed, pp = []; for (const [x, z, f] of [[-6.2, -2.5, 1], [-2.8, -2.5, -1]]) { const p = makePerson(x > -4); p.root.position.set(x, 0, z); facing(p, f, 0); g.add(p.root); pp.push(p); }
    acts.push({ k: "pong", pp, ball: (() => { const b = new THREE.Mesh(new THREE.SphereGeometry(.05, 6, 5), mat("#ffffff")); g.add(b); return b; })() });
    for (let k = 0; k < 3; k++) { const p = makePerson(true); p.root.position.set(1 + k * 1.4, 0, 5.4); facing(p, 0, -1); g.add(p.root); acts.push({ k: "car", p, ph: rnd() * 6 }); }
    const bk = makePerson(true); bk.root.position.set(4.6, 0, -2.4); facing(bk, 0, -1); g.add(bk.root); acts.push({ k: "hoop", p: bk, ph: 0 }); }
  // 캐치볼·산책 가족
  [[[700, 900], [860, 905]], [[2950, 980], [3080, 1000]]].forEach(([a, b]) => {
    const A = W(...a), B = W(...b), p1 = place(makePerson(rnd() < .5), A), p2 = place(makePerson(), B);
    facing(p1, B.x - A.x, B.z - A.z); facing(p2, A.x - B.x, A.z - B.z);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(.12, 8, 6), mat("#ffffff")); scene.add(ball); acts.push({ k: "catch", p1, p2, A, B, ball, u: rnd() * 2 }); });
  [[[1500, 790], [1700, 1250], [2250, 1400], [2280, 1760]], [[600, 860], [1300, 870], [1400, 1150], [1000, 1150]], [[2560, 1000], [3300, 900], [3050, 1250], [2700, 1300]], [[1850, 1450], [2250, 1300], [2600, 1150], [2200, 1100]]].forEach(r => {
    const pts = r.map(p => W(...p)); const fam = [makePerson(), makePerson(), makePerson(true)].map(p => (scene.add(p.root), p)); acts.push({ k: "stroll", fam, pts, u: rnd() * pts.length, sp: 1.1 }); });
  // 모래놀이 아이들, 그네 광장 벤치
  for (let k = 0; k < 3; k++) { const p = place(makePerson(true), sand.clone().add(new THREE.Vector3((rnd() - .5) * 2.6, .32, (rnd() - .5) * 2.6)), [rnd() - .5, rnd() - .5]); acts.push({ k: "dig", p, ph: rnd() * 6 }); }
  { const p = place(makePerson(), plaza.clone().add(new THREE.Vector3(-1.8, 0, 1.6)), [1, 0]); acts.push({ k: "sitBench", p, ph: 1 }); const p2 = place(makePerson(), plaza.clone().add(new THREE.Vector3(2.4, 0, 3.6)), [0, -1]); acts.push({ k: "chat", p: p2, ph: 2 }); }

  /* ---------------- 계절: 할로윈·첫눈 ---------------- */
  const halloween = new THREE.Group(); halloween.visible = false; scene.add(halloween);
  const pumpkin = (x, y, z, s, parent = halloween) => { const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
    for (let k = 0; k < 6; k++) { const lobe = new THREE.Mesh(new THREE.SphereGeometry(.32, 10, 8), mat("#ef7d1a")); lobe.scale.set(.6, .85, 1); lobe.position.set(Math.cos(k / 6 * 6.28) * .14, .28, Math.sin(k / 6 * 6.28) * .14); lobe.rotation.y = -k / 6 * 6.28; g.add(lobe); }
    cyl(.04, .05, .14, "#3f6b2a", 0, .58, 0, g, 5); return g; };
  SITES.forEach((s, i) => { if (i % 3) return; const b = siteObjs.get(s.id).grp.position; pumpkin(b.x - 1, 0, b.z + 3.6, 1); pumpkin(b.x - .3, 0, b.z + 3.9, .7); });
  pumpkin(plaza.x + 4, 0, plaza.z - 3, 5);   // 공기주입 대형 호박
  for (let k = 0; k < 5; k++) pumpkin(plaza.x - 1.6 + k * .5, .5, plaza.z + 1.2, .5);
  { const ghostG = new THREE.ConeGeometry(.35, 1, 10, 1, true), gm = new THREE.MeshLambertMaterial({ color: "#f6f6f6", side: THREE.DoubleSide });
    for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28; const gh = new THREE.Mesh(ghostG, gm); gh.position.set(plaza.x + Math.cos(a) * 4.5, 4.4, plaza.z + Math.sin(a) * 4.5); halloween.add(gh); const hd = new THREE.Mesh(new THREE.SphereGeometry(.3, 10, 8), gm); hd.position.copy(gh.position).add(new THREE.Vector3(0, .55, 0)); halloween.add(hd); }
    for (let i = 0; i < bulbPts.length; i += 5) { const gh = new THREE.Mesh(ghostG, gm); gh.scale.setScalar(.45); gh.position.copy(bulbPts[i]).add(new THREE.Vector3(0, -.35, 0)); halloween.add(gh); } }
  const snow = new THREE.Group(); snow.visible = false; scene.add(snow);
  { const cover = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshLambertMaterial({ color: "#ffffff", transparent: true, opacity: .55, depthWrite: false })); cover.rotation.x = -Math.PI / 2; cover.position.y = .03; snow.add(cover);
    const man = new THREE.Group(); man.position.copy(plaza).add(new THREE.Vector3(-4, 0, 4)); snow.add(man);
    for (const [r, y] of [[.7, .6], [.5, 1.5], [.35, 2.15]]) { const b = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), mat("#fbfbfb")); b.position.y = y; b.castShadow = true; man.add(b); }
    const nose = new THREE.Mesh(new THREE.ConeGeometry(.06, .3, 6), mat("#f08c2e")); nose.rotation.x = Math.PI / 2; nose.position.set(0, 2.15, .4); man.add(nose);
    const n = 5000, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = (rnd() - .5) * 520; a[i * 3 + 1] = rnd() * 120; a[i * 3 + 2] = -20 + (rnd() - .5) * 320; }
    const fg = new THREE.BufferGeometry(); fg.setAttribute("position", new THREE.BufferAttribute(a, 3));
    const flakes = new THREE.Points(fg, new THREE.PointsMaterial({ color: "#ffffff", size: .5, transparent: true, opacity: .9 })); snow.add(flakes); snow.userData.flakes = flakes; }
  let season = "summer";
  const crownBase = new Map();
  function setSeason(s) { season = s; const look = s === "halloween" ? "fall" : s;
    seasonFns.forEach(f => f(look));
    halloween.visible = s === "halloween"; snow.visible = look === "winter"; springFlowers.visible = look === "spring"; fallLeaves.visible = look === "fall";
    lanternMats.forEach(m => m.color.set(s === "halloween" ? "#e2573f" : "#d9b98a"));
    // 그네 나무: 봄 연두 / 여름 짙은 초록 / 가을 노랑·주황 / 겨울 앙상한 가지에 눈
    (plazaTree.userData.crowns || []).forEach((c, i) => { if (!crownBase.has(c)) crownBase.set(c, c.material.color.clone());
      const b = crownBase.get(c); c.visible = true; c.scale.set(1, .7, 1);
      if (look === "spring") c.material.color.copy(b).lerp(new THREE.Color("#a6d46a"), .5);
      else if (look === "summer") { c.material.color.copy(b).lerp(new THREE.Color("#2f6a28"), .3); c.scale.set(1.12, .8, 1.12); }
      else if (look === "fall") c.material.color.set(["#e0a030", "#d2662a", "#e8c040"][i % 3]);
      else { c.material.color.set("#efefef"); c.scale.set(.45, .3, .45); } });
    // 덤불: 봄엔 철쭉(분홍·자홍), 가을엔 단풍, 겨울엔 눈 덮임
    const c = new THREE.Color(); bushBase.forEach((b, i) => { c.copy(b);
      if (look === "spring" && i % 3 === 0) c.set(i % 2 ? "#e2577e" : "#f48fb1"); else if (look === "fall" && i % 2) c.set(["#c0392b", "#d2662a", "#b5833a"][i % 3]); else if (look === "winter") c.lerp(new THREE.Color("#ffffff"), .7); else if (look === "summer") c.lerp(new THREE.Color("#2f6a28"), .25);
      bushMesh.setColorAt(i, c); }); bushMesh.instanceColor.needsUpdate = true;
    snowRoofs.forEach(r => { if (!r.userData.base) r.userData.base = r.material.color.clone(); r.material.color.copy(look === "winter" ? new THREE.Color("#f6f8f9") : r.userData.base); }); }

  const along = (pts, u) => { const n = pts.length, i = ((Math.floor(u) % n) + n) % n, f = u - Math.floor(u); const a = pts[i], b = pts[(i + 1) % n]; return [a.clone().lerp(b, f), b.clone().sub(a)]; };
  function update(t, dt) {
    swing.rotation.x = Math.sin(t * 1.6) * .45; sitPose(swingKid, t, 0); swingKid.armL.rotation.x = swingKid.armR.rotation.x = -2.8; swingKid.legL.rotation.x = swingKid.legR.rotation.x = -1.4 + Math.sin(t * 1.6) * .5;
    if (scene.userData.pinwheel) scene.userData.pinwheel.rotation.z = t * 3;
    acts.forEach(a => {
      if (a.k === "wash") { rest(a.p); a.p.armL.rotation.x = -1 + Math.sin(t * 6 + a.ph) * .25; a.p.armR.rotation.x = -1 - Math.sin(t * 6 + a.ph) * .25; a.p.torso.rotation.x = .2; }
      else if (a.k === "chat") { rest(a.p); a.p.head.rotation.y = Math.sin(t * .7 + a.ph) * .5; a.p.armR.rotation.x = Math.sin(t * 2 + a.ph) > .6 ? -1 : -.1; }
      else if (a.k === "sitBench") sitPose(a.p, t, a.ph);
      else if (a.k === "pong") { const u = (t * 1.3) % 2, k = u % 1, x = u < 1 ? -5.6 + k * 2.2 : -3.4 - k * 2.2; a.ball.position.set(x, .95 + Math.sin(k * Math.PI) * .35, -2.5); a.pp.forEach((p, i) => { rest(p); p.armR.rotation.x = -1 + Math.sin(t * 8.2 + i * 3) * .6; }); }
      else if (a.k === "car") { rest(a.p); a.p.torso.rotation.x = .3; a.p.armL.rotation.x = a.p.armR.rotation.x = -1.2 + Math.sin(t * 3 + a.ph) * .2; a.p.head.rotation.y = Math.sin(t * 2 + a.ph) * .6; }
      else if (a.k === "hoop") { rest(a.p); const v = Math.max(0, Math.sin(t * 2.5)); a.p.armL.rotation.x = a.p.armR.rotation.x = -1.2 - v * 1.6; }
      else if (a.k === "catch") { a.u = (a.u + dt * .6) % 2; const k = a.u % 1, from = a.u < 1 ? a.A : a.B, to = a.u < 1 ? a.B : a.A;
        a.ball.position.lerpVectors(from, to, k); a.ball.position.y = 1.7 + Math.sin(k * Math.PI) * 3; const th = a.u < 1 ? a.p1 : a.p2, ca = a.u < 1 ? a.p2 : a.p1; rest(th); rest(ca);
        th.armR.rotation.x = k < .15 ? -2.6 + k * 10 : -.2; ca.armL.rotation.x = ca.armR.rotation.x = k > .7 ? -1.6 : -.4; }
      else if (a.k === "stroll") { const n = a.pts.length, i = ((Math.floor(a.u) % n) + n) % n, L = a.pts[i].distanceTo(a.pts[(i + 1) % n]); a.u = (a.u + a.sp * dt / L) % n;
        const [pos, d] = along(a.pts, a.u); d.y = 0; d.normalize(); const side = new THREE.Vector3(-d.z, 0, d.x);
        a.fam.forEach((p, j) => { p.root.position.copy(pos).addScaledVector(side, (j - 1) * .9).addScaledVector(d, j === 2 ? .8 + Math.sin(t * 2) * .5 : 0); facing(p, d.x, d.z); walkPose(p, t * (j === 2 ? 9 : 5) + j, j === 2 ? .8 : .45); }); }
      else if (a.k === "dig") { sitPose(a.p, t, a.ph); a.p.armR.rotation.x = -.6 + Math.sin(t * 4 + a.ph) * .5; }
    });
    if (snow.visible) { const f = snow.userData.flakes.geometry.attributes.position; for (let i = 0; i < f.count; i++) { let y = f.getY(i) - dt * 3; if (y < 0) y += 120; f.setY(i, y); f.setX(i, f.getX(i) + Math.sin(t + i) * dt * .3); } f.needsUpdate = true; }
  }
  function setNight(on) { nightFns.forEach(f => f(on)); }
  return { update, setNight, setSeason, count: acts.length, acts };
}
