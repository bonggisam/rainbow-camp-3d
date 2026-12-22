// 캠핑장의 생활 — 계곡 물결, 캠핑하는 가족, 모닥불, 텐트 치는 사람, 걷는 사람, 뛰노는 아이들, 계곡 물놀이, 새.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

let seed = 20260727;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = a => a[Math.floor(rnd() * a.length)];
const MATS = new Map();
const mat = c => { if (!MATS.has(c)) MATS.set(c, new THREE.MeshLambertMaterial({ color: c })); return MATS.get(c); };

/* ---------------- 사람 ---------------- */
// 둥근 팔다리(캡슐)·허리·목·신발·반팔/반바지·머리 모양·눈까지 — 관절 위치는 예전과 같아 동작 코드는 그대로 쓴다
// 매끈한 몸통(허리 잘록·가슴·둥근 어깨·목), 몸에 붙은 팔, 머리 비율을 키운 얼굴(눈·눈썹·코·귀), 머리 모양 여러 가지
const lathe = (pts, seg = 16) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
const torsoG = lathe([[.001, -.31], [.15, -.30], [.158, -.2], [.15, -.08], [.148, 0], [.168, .1], [.186, .2], [.19, .26], [.17, .315], [.11, .35], [.062, .37], [.055, .44], [.001, .44]]).scale(1, 1, .64);
const torsoFG = lathe([[.001, -.31], [.15, -.30], [.155, -.2], [.142, -.08], [.138, 0], [.158, .1], [.17, .2], [.168, .26], [.15, .315], [.1, .35], [.055, .37], [.05, .44], [.001, .44]]).scale(1, 1, .66);
const hipG = lathe([[.001, .05], [.152, .05], [.158, -.04], [.14, -.1], [.001, -.1]]).scale(1, 1, .7);
const thighG = new THREE.CapsuleGeometry(.078, .32, 4, 10).translate(0, -.22, 0);
const shinG = new THREE.CapsuleGeometry(.062, .34, 4, 10).translate(0, -.6, 0);
const shoeG = new THREE.CapsuleGeometry(.06, .16, 3, 8).rotateX(Math.PI / 2).scale(1.1, .8, 1).translate(0, -.83, .05);
const sleeveG = new THREE.CapsuleGeometry(.058, .2, 3, 10).translate(0, -.13, 0);
const foreG = new THREE.CapsuleGeometry(.045, .3, 3, 10).translate(0, -.41, 0);
const longSleeveG = new THREE.CapsuleGeometry(.052, .46, 3, 10).translate(0, -.28, 0);
const handG = new THREE.CapsuleGeometry(.04, .05, 3, 8).scale(1, 1, .7).translate(0, -.62, 0);
const headG = new THREE.SphereGeometry(.155, 18, 14).scale(.92, 1.05, .98);
const earG = new THREE.SphereGeometry(.03, 6, 5).scale(.6, 1, 1);
const noseG = new THREE.SphereGeometry(.022, 6, 5).scale(1, 1, 1.2);
const eyeG = new THREE.SphereGeometry(.019, 8, 6).scale(1, 1.2, .6);
const browG = new THREE.BoxGeometry(.05, .01, .01);
const mouthG = new THREE.BoxGeometry(.045, .008, .01);
// 짧은 머리: 정수리·뒤통수를 덮고 이마 위에서 끝난다
const shortHairG = new THREE.SphereGeometry(.163, 16, 10, 0, Math.PI * 2, 0, Math.PI * .5).scale(.94, 1, 1).rotateX(-.62).translate(0, .02, -.01);
const backHairG = new THREE.SphereGeometry(.158, 14, 8, Math.PI * .15, Math.PI * .7, Math.PI * .35, Math.PI * .35).scale(.96, 1, 1).rotateY(Math.PI).translate(0, .01, -.005);
const longHairG = new THREE.CapsuleGeometry(.13, .18, 4, 12).scale(1.08, 1, .5).translate(0, -.13, -.075);
const bobG = new THREE.SphereGeometry(.172, 16, 10, 0, Math.PI * 2, 0, Math.PI * .62).scale(.98, 1, 1).rotateX(-.28).translate(0, .01, -.02);
const tailG = new THREE.CapsuleGeometry(.045, .14, 3, 8).rotateX(.35).translate(0, -.04, -.19);
const bunG = new THREE.SphereGeometry(.07, 10, 8).translate(0, .12, -.1);
const capG = new THREE.SphereGeometry(.168, 14, 8, 0, Math.PI * 2, 0, Math.PI * .45).translate(0, .03, 0);
const brimG = new THREE.CylinderGeometry(.1, .1, .015, 12, 1, false, -Math.PI / 2, Math.PI).scale(1, 1, 1.3).translate(0, .055, .14);
const SHIRT = ["#e2573f", "#2f6fd6", "#f2c14a", "#ffffff", "#3f8f6b", "#d9497f", "#7a4fb5", "#f08c2e", "#5c6f86", "#c7d9e8", "#1f2a44", "#e9e0cc", "#8a9a6a"];
const PANTS = ["#2b3a55", "#3b3b3b", "#6b5a45", "#46506b", "#c9b48a", "#2f4a35", "#5a6a7a"];
const SKIN = ["#f1c9a5", "#e8b893", "#d9a57f", "#f4d2b4"];
const HAIR = ["#1d1a17", "#2d241d", "#3b2b20", "#14110f", "#5a4636"];
const SHOES = ["#f2f2ee", "#2a2a2a", "#6b5a45", "#c62828", "#2f6fd6"];
// 부위마다 여러 조각을 색칠한 채 한 덩어리로 합쳐(그리기 횟수 절약) 같은 옷차림은 다시 쓴다
const SKIN_MAT = new THREE.MeshLambertMaterial({ vertexColors: true }), GCACHE = new Map(), _c = new THREE.Color();
const T = (g, f) => { g = g.clone(); f && f(g); return g; };
function painted(key, parts) {
  if (GCACHE.has(key)) return GCACHE.get(key);
  const gs = parts.map(([g, col]) => { const n = g.index ? g.toNonIndexed() : g.clone(); _c.set(col); const a = new Float32Array(n.attributes.position.count * 3);
    for (let i = 0; i < a.length; i += 3) { a[i] = _c.r; a[i + 1] = _c.g; a[i + 2] = _c.b; } n.setAttribute("color", new THREE.BufferAttribute(a, 3)); n.deleteAttribute("uv"); return n; });
  const m = mergeGeometries(gs); GCACHE.set(key, m); return m;
}
const piece = (parent, key, parts) => { const o = new THREE.Mesh(painted(key, parts), SKIN_MAT); o.castShadow = true; parent.add(o); return o; };
export function makePerson(kid = false, opts = {}) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const female = opts.female ?? rnd() < .5;
  const shirt = opts.shirt || pick(SHIRT), pants = opts.pants || (kid && rnd() < .5 ? pick(SHIRT) : pick(PANTS)), skin = pick(SKIN);
  const shorts = rnd() < .4, shortSleeve = rnd() < .55, shoe = pick(SHOES), hairCol = pick(HAIR);
  // 무릎 관절: 허벅지 + (무릎 아래 정강이·신발)
  const shinParts = [[T(shinG, g => g.translate(0, .42, 0)), shorts ? skin : pants], [T(shoeG, g => g.translate(0, .42, 0)), shoe]];
  const legX = female ? .085 : .095;
  const knees = [];
  const leg = x => { const g = new THREE.Group(); g.position.set(x, .86, 0); piece(g, `U${pants}`, [[thighG, pants]]);
    const k = new THREE.Group(); k.position.y = -.42; g.add(k); piece(k, `K${shorts ? skin : pants}${shoe}`, shinParts); knees.push(k); body.add(g); return g; };
  const legL = leg(-legX), legR = leg(legX);
  piece(body, `H${pants}`, [[hipG, pants]]).position.y = .9;
  const torso = piece(body, `T${shirt}${female ? "f" : ""}${skin}`, [[female ? torsoFG : torsoG, shirt], [T(lathe([[.001, .36], [.056, .36], [.052, .45], [.001, .46]]), g => g.scale(1, 1, 1)), skin]]); torso.position.y = 1.16;
  const armParts = shortSleeve ? [[sleeveG, shirt], [foreG, skin], [handG, skin]] : [[longSleeveG, shirt], [handG, skin]];
  const shX = female ? .215 : .235;
  const arm = (x, sd) => { const g = new THREE.Group(); g.position.set(x, 1.4, 0); const m = piece(g, `A${shirt}${shortSleeve ? "s" : "l"}${skin}`, armParts); m.rotation.z = sd * .07; body.add(g); return g; };
  const armL = arm(-shX, -1), armR = arm(shX, 1);
  const head = new THREE.Group(); head.position.y = 1.66; body.add(head);
  const capCol = !kid && !female && rnd() < .3 ? pick(["#2f4a35", "#e9e4d8", "#1f2a44", "#c9553f"]) : null;
  const dark = "#1c1712", lip = "#b0675a";
  const headParts = [[headG, skin], [T(earG, g => g.translate(-.142, .0, 0)), skin], [T(earG, g => g.translate(.142, 0, 0)), skin],
    [T(noseG, g => g.translate(0, -.02, .15)), skin],
    [T(eyeG, g => g.translate(-.052, .018, .138)), dark], [T(eyeG, g => g.translate(.052, .018, .138)), dark],
    [T(browG, g => g.rotateZ(.12).translate(-.055, .058, .14)), hairCol], [T(browG, g => g.rotateZ(-.12).translate(.055, .058, .14)), hairCol],
    [T(mouthG, g => g.translate(0, -.068, .135)), lip]];
  let hs;
  if (female) { const r = rnd(); hs = r < .4 ? "long" : r < .7 ? "tail" : r < .85 ? "bob" : "bun"; } else hs = rnd() < .85 ? "short" : "bob";
  if (hs === "short" || hs === "tail" || hs === "bun" || hs === "long") headParts.push([shortHairG, hairCol], [backHairG, hairCol]);
  if (hs === "long") headParts.push([longHairG, hairCol]);
  if (hs === "tail") headParts.push([tailG, hairCol]);
  if (hs === "bun") headParts.push([bunG, hairCol]);
  if (hs === "bob") headParts.push([bobG, hairCol]);
  if (capCol) headParts.push([capG, capCol], [brimG, capCol]);
  piece(head, `D${skin}${hairCol}${hs}${capCol}`, headParts);
  if (kid) { root.scale.setScalar(.8); head.scale.setScalar(1.25); } else root.scale.setScalar(1.3);   // 멀리서도 보이게 실제보다 조금 크게
  return { root, body, legL, legR, kneeL: knees[0], kneeR: knees[1], armL, armR, torso, head, kid };
}
export const rest = p => { if (p.kneeL) { p.kneeL.rotation.x = p.kneeR.rotation.x = 0; } p.legL.rotation.set(0, 0, 0); p.legR.rotation.set(0, 0, 0); p.armL.rotation.set(0, 0, 0); p.armR.rotation.set(0, 0, 0); p.torso.rotation.set(0, 0, 0); p.body.position.y = 0; };
export function walkPose(p, ph, amp = .55) {
  const s = Math.sin(ph); p.legL.rotation.x = s * amp; p.legR.rotation.x = -s * amp;
  if (p.kneeL) { p.kneeL.rotation.x = Math.max(0, s) * amp * 1.4 + .05; p.kneeR.rotation.x = Math.max(0, -s) * amp * 1.4 + .05; } p.armL.rotation.x = -s * amp * .8; p.armR.rotation.x = s * amp * .8;
  p.armL.rotation.z = p.armR.rotation.z = 0; p.body.position.y = Math.abs(Math.cos(ph)) * .05 * (amp / .55);
}
export function sitPose(p, t, k) {
  p.legL.rotation.x = p.legR.rotation.x = -1.45; p.body.position.y = -.4; if (p.kneeL) p.kneeL.rotation.x = p.kneeR.rotation.x = 1.45;   // 무릎을 굽혀 정강이를 아래로
  p.armL.rotation.x = -.5; p.armR.rotation.x = -.5 - Math.max(0, Math.sin(t * .7 + k * 3)) * 1.1;   // 가끔 컵을 들어 마심
  p.head.rotation.y = Math.sin(t * .4 + k) * .4;
}
export function facing(p, dx, dz) { p.root.rotation.y = Math.atan2(dx, dz); }

/* ---------------- 소품 ---------------- */
function chair(color) {
  const g = new THREE.Group();
  const seat = new THREE.Mesh(new THREE.BoxGeometry(.55, .08, .5), mat(color)); seat.position.y = .45; g.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(.55, .6, .06), mat(color)); back.position.set(0, .75, -.25); back.rotation.x = -.15; g.add(back);
  const legs = new THREE.Mesh(new THREE.BoxGeometry(.5, .45, .45), mat("#333")); legs.scale.set(1, 1, 1); legs.position.y = .22; legs.material = mat("#3a3a3a"); legs.scale.set(.06, 1, 1); g.add(legs);
  const legs2 = legs.clone(); legs.position.x = -.24; legs2.position.x = .24; g.add(legs2);
  g.traverse(o => o.isMesh && (o.castShadow = true)); g.scale.setScalar(1.3); return g;
}
function table() {
  const g = new THREE.Group();
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.2, .06, .7), mat("#b88a5a")); top.position.y = .7; top.castShadow = true; g.add(top);
  for (const x of [-.5, .5]) { const l = new THREE.Mesh(new THREE.BoxGeometry(.05, .7, .6), mat("#555")); l.position.set(x, .35, 0); g.add(l); }
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(.14, .12, .16, 10), mat("#9aa3aa")); pot.position.set(.2, .81, 0); g.add(pot);
  const cooler = new THREE.Mesh(new THREE.BoxGeometry(.6, .4, .4), mat(pick(["#2f6fd6", "#e2573f", "#3f8f6b"]))); cooler.position.set(-.9, .2, .1); cooler.castShadow = true; g.add(cooler);
  return g;
}
const CARS = ["#f4f4f2", "#1f1f22", "#f4f4f2", "#1f1f22", "#ffffff", "#2a2a2d", "#8d9298", "#2f4a35"];   // 사진: 흰·검정 SUV가 대부분
function car() {
  const g = new THREE.Group(), c = pick(CARS);
  const b = new THREE.Mesh(new THREE.BoxGeometry(1.85, .75, 4.5), mat(c)); b.position.y = .62; b.castShadow = true; g.add(b);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.7, .62, 2.6), mat(c)); cab.position.set(0, 1.3, -.3); cab.castShadow = true; g.add(cab);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(1.72, .4, 2.3), mat("#26313b")); glass.position.set(0, 1.34, -.25); g.add(glass);
  for (const x of [-.85, .85]) for (const z of [-1.4, 1.4]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.34, .34, .22, 10), mat("#1b1b1b")); w.rotation.z = Math.PI / 2; w.position.set(x, .34, z); g.add(w); }
  return g;
}
const flameMat = new THREE.MeshBasicMaterial({ color: "#ff9a2e" }), flameMat2 = new THREE.MeshBasicMaterial({ color: "#ffd25a" });
const smokeTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(235,235,235,.55)"); r.addColorStop(1, "rgba(235,235,235,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
function campfire(glowTex) {
  const g = new THREE.Group();
  // 사진: 캠퍼가 가져온 사각 스테인리스 화로대를 파쇄석 위에 바로 둔다
  const st = new THREE.MeshPhongMaterial({ color: "#b9bec3", shininess: 80 });
  const pan = new THREE.Mesh(new THREE.CylinderGeometry(.5, .32, .3, 4, 1, true), st); pan.rotation.y = Math.PI / 4; pan.position.y = .45; pan.material.side = THREE.DoubleSide; g.add(pan);
  for (const [x, z] of [[-.3, -.3], [.3, -.3], [-.3, .3], [.3, .3]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, .35, 4), st); l.position.set(x, .17, z); g.add(l); }
  for (const r of [0, 1.2, 2.4]) { const log = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .6, 5), mat("#6e4a2c")); log.rotation.set(Math.PI / 2, 0, r); log.position.y = .38; g.add(log); }
  const f1 = new THREE.Mesh(new THREE.ConeGeometry(.22, .6, 6), flameMat); f1.position.y = .65; g.add(f1);
  const f2 = new THREE.Mesh(new THREE.ConeGeometry(.12, .4, 6), flameMat2); f2.position.y = .6; g.add(f2);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, opacity: .35, depthWrite: false, blending: THREE.AdditiveBlending })); glow.scale.set(4, 4, 1); glow.position.y = .7; g.add(glow);
  const smoke = [0, 1, 2].map(k => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, transparent: true, depthWrite: false })); s.userData.k = k / 3; g.add(s); return s; });
  return { g, f1, f2, glow, smoke };
}

/* ---------------- 본체 ---------------- */
export function buildLife({ scene, P, SITES, FACILITIES, STREAM_EXT, glowTex, PPM, field, siteObjs, ribbon, zAt }) {
  const actors = [], fires = [], pitches = [];
  const W = p => new THREE.Vector3(P(p[0], p[1])[0], 0, P(p[0], p[1])[1]);
  const fac = i => W(FACILITIES[i]);

  /* 캠핑하는 가족들 */
  const carX = s => (s.zone === "사과" && s.no >= 6 && s.no <= 10 ? 5.6 : -5.4);   // 사과 6~10은 왼쪽이 나무줄이라 차를 오른쪽에
  const tentCols = ["#5c6f86", "#6e7d5c", "#8a6a54", "#4f5b66", "#b7a27a", "#d4c6a5"];
  SITES.forEach((s, i) => {
    const o = siteObjs.get(s.id), base = o.grp;
    if (!s.tarp && i % 3 === 1 && pitches.length < 4) {   // 빈 사이트: 텐트를 치는 중
      const tent = new THREE.Mesh(new THREE.SphereGeometry(1.8, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: pick(tentCols), flatShading: true }));
      tent.scale.set(1.25, .05, 1); tent.castShadow = true; base.add(tent);
      const bag = new THREE.Mesh(new THREE.CylinderGeometry(.25, .25, 1, 8), mat("#3f4a3a")); bag.rotation.z = Math.PI / 2; bag.position.set(-2.6, .25, 2.2); base.add(bag);
      const crew = [makePerson(), makePerson()];
      crew[0].root.position.set(2.5, 0, 0); facing(crew[0], -1, 0); crew[1].root.position.set(-2.4, 0, .6); facing(crew[1], 1, 0);
      crew.forEach(p => base.add(p.root));
      const kid = makePerson(true); kid.root.position.set(0, 0, 3.2); base.add(kid.root);
      pitches.push({ tent, crew, kid, t0: rnd() * 10 });
      const c = car(); c.position.set(carX(s), 0, -.4); base.add(c);
      return;
    }
    if (rnd() > .9 && !s.tarp) return;   // 빈 사이트
    const c = car(); c.position.set(carX(s), 0, -.4); c.rotation.y = rnd() < .5 ? 0 : Math.PI; base.add(c);
    const fire = campfire(glowTex); fire.g.position.set(1.4, 0, 3.4); base.add(fire.g); fires.push(fire);
    const tb = table(); tb.scale.setScalar(1.3); tb.position.set(-1.6, 0, 1.6); base.add(tb);
    const n = 2 + Math.floor(rnd() * 3), chCol = pick(["#1f1f22", "#1f1f22", "#b3261e", "#d8ccb0", "#6b6f4e"]);   // 사진: 검정·빨강 릴렉스체어, 베이지
    for (let k = 0; k < n; k++) {
      const a = Math.PI * (.15 + k / n * 1.4) + rnd() * .2, R = 1.6;
      const cx = 1.4 + Math.cos(a) * R, cz = 3.4 - Math.sin(a) * R;
      const ch = chair(chCol); ch.position.set(cx, 0, cz); ch.rotation.y = Math.atan2(1.4 - cx, 3.4 - cz); base.add(ch);
      const kid = k >= 2 && rnd() < .7, p = makePerson(kid); p.root.position.set(cx, kid ? .2 : 0, cz); p.root.rotation.y = ch.rotation.y; base.add(p.root);
      actors.push({ type: "sit", p, k: rnd() * 10 });
    }
    if (rnd() < .55) { const cook = makePerson(); cook.root.position.set(-1.6, 0, 2.75); facing(cook, 0, -1); base.add(cook.root); actors.push({ type: "cook", p: cook, k: rnd() * 6 }); }   // 테이블에서 요리
  });

  /* 걷는 사람: 사이트 ↔ 화장실·샤워장·개수대·매점·계곡입구 */
  const dests = [1, 1, 2, 5, 5, 3, 7, 8, 10];
  for (let k = 0; k < 18; k++) {
    const s = pick(SITES), from = siteObjs.get(s.id).grp.position.clone().add(new THREE.Vector3(2, 0, 4));
    const d = fac(pick(dests)).add(new THREE.Vector3((rnd() - .5) * 6, 0, (rnd() - .5) * 6));
    const kid = rnd() < .25, p = makePerson(kid); scene.add(p.root);
    const u = rnd();
    p.root.position.lerpVectors(from, d, u);
    actors.push({ type: "walk", p, route: [from, d], leg: rnd() < .5 ? 0 : 1, wait: 0, speed: kid ? 2.2 : 1.3 + rnd() * .3, ph: rnd() * 6 });
  }

  /* 미니풋살장: 공 차는 아이들 */
  const ball = new THREE.Mesh(new THREE.SphereGeometry(.16, 10, 8), mat("#ffffff")); ball.castShadow = true; scene.add(ball);
  const fu = new THREE.Vector3(Math.cos(.29), 0, Math.sin(.29)), fv = new THREE.Vector3(-Math.sin(.29), 0, Math.cos(.29));
  const fieldPt = () => field.c.clone().addScaledVector(fu, (rnd() - .5) * (field.L - 3)).addScaledVector(fv, (rnd() - .5) * (field.W - 3));
  const soccer = { ball, pos: fieldPt(), tgt: fieldPt(), kids: [] };
  ball.position.copy(soccer.pos);
  const teams = ["#e2573f", "#2f6fd6"];
  for (let k = 0; k < 8; k++) { const p = makePerson(true, { shirt: teams[k % 2] }); p.root.position.copy(fieldPt()); scene.add(p.root); soccer.kids.push({ p, off: new THREE.Vector3((rnd() - .5) * 6, 0, (rnd() - .5) * 6), speed: 2.4 + rnd() * 1.4, ph: rnd() * 6 }); }
  const dad = makePerson(); dad.root.position.copy(field.c).addScaledVector(fv, field.W / 2 + 1.5); facing(dad, -fv.x, -fv.z); scene.add(dad.root); actors.push({ type: "watch", p: dad, k: 1 });

  /* 둥근 화단 둘레: 잡기 놀이 하는 아이들 */
  const garden = W([2770, 1075]);
  for (let k = 0; k < 5; k++) { const p = makePerson(true); scene.add(p.root); actors.push({ type: "circle", p, c: garden, R: 11 + (k % 2) * 1.5, a: k * .55, w: .32 + k * .015, ph: rnd() * 6 }); }

  /* 새: 하늘을 도는 무리 + 계곡 위를 나는 흰 새(백로) */
  const birdBody = new THREE.ConeGeometry(.12, .7, 5); birdBody.rotateX(Math.PI / 2);
  const wingG = new THREE.BufferGeometry(); wingG.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, .15, 0, 0, -.2, .75, 0, -.05], 3)); wingG.computeVertexNormals();
  const makeBird = (color, size) => {
    const m = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
    const g = new THREE.Group(); g.add(new THREE.Mesh(birdBody, m));
    const wl = new THREE.Mesh(wingG, m), wr = new THREE.Mesh(wingG, m); wr.scale.x = -1; g.add(wl, wr); g.scale.setScalar(size); scene.add(g); return { g, wl, wr };
  };
  const flocks = [];
  for (let f = 0; f < 3; f++) {
    const fl = { c: new THREE.Vector3(-60 + f * 70, 55 + f * 15, -30 + f * 10), R: 110 + f * 50, w: (.05 + f * .015) * (f % 2 ? -1 : 1), a: f * 2, birds: [] };
    for (let k = 0; k < 7; k++) fl.birds.push({ b: makeBird("#2b2a26", 2.2), off: new THREE.Vector3(((k + 1) >> 1) * 2.5 * (k % 2 ? 1 : -1), Math.sin(k) * 1.5, -((k + 1) >> 1) * 2.8), ph: rnd() * 6 });
    flocks.push(fl);
  }
  const SW = STREAM_EXT.map(p => P(p[0], p[1]));
  const herons = [0, 1].map(k => ({ b: makeBird("#f4f4f0", 3.2), u: k * .5, speed: .012 + k * .004 }));

  /* ---------------- 움직임 ---------------- */
  const tmp = new THREE.Vector3();
  function update(t, dt) {
    fires.forEach((f, i) => {
      const s = .85 + Math.sin(t * 13 + i) * .12 + Math.sin(t * 7.3 + i * 2) * .08; f.f1.scale.set(s, 1.1 * s + .1, s); f.f2.scale.set(1, s * 1.2, 1);
      f.smoke.forEach(sm => { const u = (t * .18 + sm.userData.k + i * .13) % 1; sm.position.set(Math.sin(u * 6 + i) * .3, .9 + u * 4, 0); sm.scale.setScalar(.6 + u * 2.2); sm.material.opacity = (1 - u) * .45; });
    });
    actors.forEach(a => {
      const p = a.p;
      if (a.type === "sit") sitPose(p, t, a.k);
      else if (a.type === "cook") { rest(p); p.armL.rotation.x = -.9; p.armR.rotation.x = -1 + Math.sin(t * 5 + a.k) * .35; p.head.rotation.x = .35; }
      else if (a.type === "watch") { rest(p); p.armR.rotation.x = -.3 + Math.max(0, Math.sin(t * 1.3)) * -2.4; p.head.rotation.y = Math.sin(t * .8) * .6; }
      else if (a.type === "walk") {
        if (a.wait > 0) { a.wait -= dt; rest(p); return; }
        const to = a.route[a.leg ? 0 : 1]; tmp.subVectors(to, p.root.position); tmp.y = 0; const L = tmp.length();
        if (L < .4) { a.leg ^= 1; a.wait = 2 + rnd() * 6; return; }
        tmp.normalize(); p.root.position.addScaledVector(tmp, Math.min(L, a.speed * dt)); facing(p, tmp.x, tmp.z);
        a.ph += dt * a.speed * 4.2; walkPose(p, a.ph, p.kid ? .8 : .55);
      } else if (a.type === "circle") {
        a.a += a.w * dt; const x = a.c.x + Math.cos(a.a) * a.R, z = a.c.z + Math.sin(a.a) * a.R;
        facing(p, -Math.sin(a.a) * Math.sign(a.w), Math.cos(a.a) * Math.sign(a.w)); p.root.position.set(x, 0, z); a.ph += dt * 11; walkPose(p, a.ph, .9);
      }
    });
    // 축구: 아이들이 공을 쫓고, 가장 가까운 아이가 닿으면 공을 찬다
    { const S = soccer; tmp.subVectors(S.tgt, S.pos); const L = tmp.length();
      if (L > .3) S.pos.addScaledVector(tmp.normalize(), Math.min(L, 7 * dt)); S.ball.position.set(S.pos.x, .16 + Math.abs(Math.sin(t * 6)) * (L > .3 ? .25 : 0), S.pos.z); S.ball.rotation.x += dt * 5;
      S.kids.forEach((k, i) => {
        const goal = S.pos.clone().add(i % 3 === 0 ? new THREE.Vector3() : k.off); tmp.subVectors(goal, k.p.root.position); tmp.y = 0; const d = tmp.length();
        if (d > .6) { tmp.normalize(); k.p.root.position.addScaledVector(tmp, Math.min(d, k.speed * dt)); facing(k.p, tmp.x, tmp.z); k.ph += dt * 12; walkPose(k.p, k.ph, .9); } else rest(k.p);
        if (i % 3 === 0 && d < .8 && L < .5) S.tgt = fieldPt();
      }); }
    pitches.forEach(pt => {
      const u = ((t + pt.t0) % 14) / 14, rise = u < .55 ? .05 : Math.min(1, .05 + (u - .55) / .2);
      pt.tent.scale.y = rise;
      pt.crew.forEach((p, k) => { if (rise < 1) { p.body.position.y = -.45; p.legL.rotation.x = p.legR.rotation.x = .2; if (p.kneeL) p.kneeL.rotation.x = p.kneeR.rotation.x = 1.55; p.torso.rotation.x = .35; p.armR.rotation.x = -1.4 + Math.sin(t * 9 + k * 2) * .6; p.armL.rotation.x = -.8; } else { rest(p); p.armL.rotation.z = -.3; p.armR.rotation.z = .3; } });
      pt.kid.root.position.x = Math.sin(t * .9 + pt.t0) * 2.5; pt.kid.ph = (pt.kid.ph || 0) + dt * 10; walkPose(pt.kid, pt.kid.ph, .8); facing(pt.kid, Math.cos(t * .9 + pt.t0), 0);
    });
    flocks.forEach(fl => {
      fl.a += fl.w * dt; const cx = fl.c.x + Math.cos(fl.a) * fl.R, cz = fl.c.z + Math.sin(fl.a) * fl.R * .7, cy = fl.c.y + Math.sin(fl.a * 3) * 6;
      const dir = Math.atan2(-Math.sin(fl.a) * Math.sign(fl.w), Math.cos(fl.a) * .7 * Math.sign(fl.w));
      fl.birds.forEach(b => { const o = b.off.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), dir); b.b.g.position.set(cx + o.x, cy + o.y + Math.sin(t * 1.3 + b.ph) * .8, cz + o.z); b.b.g.rotation.y = dir;
        const f = Math.sin(t * 9 + b.ph) * .7; b.b.wl.rotation.z = f; b.b.wr.rotation.z = -f; });
    });
    herons.forEach(h => {
      h.u = (h.u + h.speed * dt) % 1; const x = -260 + h.u * 520, z = zAt(SW, x), x2 = x + 1, z2 = zAt(SW, x2);
      h.b.g.position.set(x, 9 + Math.sin(t * .7 + h.speed * 100) * 2, z); h.b.g.rotation.y = Math.atan2(x2 - x, z2 - z);
      const f = Math.sin(t * 3.2 + h.u * 40) * .5; h.b.wl.rotation.z = f; h.b.wr.rotation.z = -f;
    });
  }
  function setNight(on) { fires.forEach(f => { f.glow.material.opacity = on ? .95 : .35; f.glow.scale.setScalar(on ? 7 : 4); }); flocks.forEach(fl => fl.birds.forEach(b => (b.b.g.visible = !on))); herons.forEach(h => (h.b.g.visible = !on)); }
  return { update, setNight, fires, count: actors.length + soccer.kids.length + pitches.length * 3 };
}
