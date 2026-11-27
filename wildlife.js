// 들짐승과 논 생물 — 주변 들·숲 가장자리의 토끼·사슴·고라니, 홍시 9~14번 앞 논의 개구리·메뚜기,
// 가을 논 위 고추잠자리, 여름밤 반딧불이. 멀리서도 보이게 실제보다 조금 크게 만든다.
import * as THREE from "three";

let seed = 9091;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const M = new Map(); const mat = c => { if (!M.has(c)) M.set(c, new THREE.MeshLambertMaterial({ color: c })); return M.get(c); };
const part = (g, geo, c, x, y, z, parent) => { const m = new THREE.Mesh(geo, typeof c === "string" ? mat(c) : c); m.position.set(x, y, z); m.castShadow = true; (parent || g).add(m); return m; };

// 다각형 안의 무작위 점
function inPoly(poly, x, y) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
function randIn(poly) { const xs = poly.map(p => p[0]), ys = poly.map(p => p[1]); for (let k = 0; k < 200; k++) { const x = Math.min(...xs) + rnd() * (Math.max(...xs) - Math.min(...xs)), y = Math.min(...ys) + rnd() * (Math.max(...ys) - Math.min(...ys)); if (inPoly(poly, x, y)) return [x, y]; } return poly[0]; }

function makeRabbit() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const fur = new THREE.MeshLambertMaterial({ color: "#9b7b5a" });
  const b = part(g, new THREE.SphereGeometry(1, 8, 6), fur, 0, .26, 0, body); b.scale.set(.22, .2, .3);
  const h = part(g, new THREE.SphereGeometry(.15, 8, 6), fur, 0, .42, .26, body);
  for (const x of [-.05, .05]) { const e = part(g, new THREE.BoxGeometry(.05, .26, .025), fur, x, .62, .22, body); e.rotation.x = -.25; }
  part(g, new THREE.SphereGeometry(.07, 6, 5), "#f4f1ea", 0, .3, -.3, body);
  g.scale.setScalar(1.6); g.userData = { fur, body }; return g;
}
function makeDeer(male, color = "#8a5a35") {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const fur = new THREE.MeshLambertMaterial({ color });
  const b = part(g, new THREE.CapsuleGeometry(.28, .8, 4, 8), fur, 0, 1.05, 0, body); b.rotation.x = Math.PI / 2;
  const legs = []; for (const [x, z] of [[-.16, .42], [.16, .42], [-.16, -.42], [.16, -.42]]) { const l = new THREE.Group(); l.position.set(x, .95, z); body.add(l); part(g, new THREE.CylinderGeometry(.045, .035, .95, 5), fur, 0, -.47, 0, l); legs.push(l); }
  const neck = new THREE.Group(); neck.position.set(0, 1.2, .5); body.add(neck);
  const n = part(g, new THREE.CylinderGeometry(.1, .14, .6, 6), fur, 0, .25, .08, neck); n.rotation.x = .5;
  const head = part(g, new THREE.BoxGeometry(.2, .2, .38), fur, 0, .55, .28, neck);
  for (const x of [-.1, .1]) { const e = part(g, new THREE.ConeGeometry(.05, .16, 4), fur, x * 1.3, .68, .2, neck); e.rotation.z = -x * 8; }
  part(g, new THREE.SphereGeometry(.09, 6, 5), "#f4f1ea", 0, 1.15, -.62, body);
  if (male) for (const s of [-1, 1]) { const a = new THREE.Group(); a.position.set(s * .07, .66, .22); neck.add(a); const am = mat("#d8c7a3");
    const m1 = part(g, new THREE.CylinderGeometry(.02, .025, .45, 4), am, 0, .22, 0, a); m1.rotation.z = -s * .35;
    const m2 = part(g, new THREE.CylinderGeometry(.015, .02, .2, 4), am, s * .1, .3, .08, a); m2.rotation.x = .7;
    const m3 = part(g, new THREE.CylinderGeometry(.015, .02, .2, 4), am, s * .14, .42, -.02, a); m3.rotation.z = -s * .9; }
  g.scale.setScalar(1.25); g.userData = { legs, neck, fur, head }; return g;
}
function makeFrog() {
  const g = new THREE.Group(); const skin = mat("#5f9a3a");
  const b = part(g, new THREE.SphereGeometry(1, 7, 5), skin, 0, .07, 0); b.scale.set(.1, .06, .13);
  for (const x of [-.05, .05]) { part(g, new THREE.SphereGeometry(.03, 5, 4), "#e8e6c0", x, .13, .07); part(g, new THREE.SphereGeometry(.015, 4, 3), "#111", x, .145, .09); }
  for (const x of [-.1, .1]) { const l = part(g, new THREE.BoxGeometry(.04, .03, .14), skin, x, .03, -.06); l.rotation.y = x * 3; }
  g.scale.setScalar(2.2); return g;
}
function makeHopper() {
  const g = new THREE.Group(); const c = mat("#7aa83a");
  part(g, new THREE.BoxGeometry(.05, .05, .2), c, 0, .06, 0); part(g, new THREE.BoxGeometry(.06, .055, .06), c, 0, .07, .11);
  for (const x of [-.04, .04]) { const l = part(g, new THREE.BoxGeometry(.015, .12, .015), c, x, .07, -.05); l.rotation.x = -1; }
  g.scale.setScalar(2.4); return g;
}
function makeDragonfly() {
  const g = new THREE.Group(); part(g, new THREE.CylinderGeometry(.012, .008, .2, 4), "#d0321f", 0, 0, 0).rotation.x = Math.PI / 2;
  part(g, new THREE.SphereGeometry(.025, 5, 4), "#8a1f12", 0, 0, .1);
  const wm = new THREE.MeshBasicMaterial({ color: "#e8f1f4", transparent: true, opacity: .55, side: THREE.DoubleSide }), wings = [];
  for (const z of [.05, .01]) for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(.17, .04), wm); w.rotation.x = -Math.PI / 2; const p = new THREE.Group(); p.position.set(0, .01, z); p.add(w); w.position.x = s * .09; g.add(p); wings.push([p, s]); }
  g.scale.setScalar(2.4); g.userData.wings = wings; return g;
}

export function buildWild({ scene, P, BY = () => 0, glowTex }) {
  const W = (px, py) => { const [x, z] = P(px, py); return new THREE.Vector3(x, BY(x, z), z); };
  const animals = [];
  // 홍시 9~14번 앞 논(항공사진)
  const PADDY = [[230, 960], [470, 1000], [700, 1060], [900, 1110], [1130, 1235], [1125, 1440], [900, 1360], [560, 1290], [230, 1240]];

  /* 토끼: 들 가장자리·논둑·과수원 풀밭에서 깡충 뛰고 멈춰 풀을 뜯는다 */
  const rabbits = [];
  for (const [px, py] of [[1700, 260], [1760, 300], [2700, 230], [2650, 300], [3350, 330], [880, 1460], [940, 1500], [300, 1300], [1250, 1350], [600, 420], [3900, 1100], [3150, 1500]]) {
    const r = makeRabbit(), home = W(px, py); r.position.copy(home); r.rotation.y = rnd() * 6.28; scene.add(r);
    rabbits.push({ r, home, tgt: home.clone(), from: home.clone(), t0: -rnd() * 4, mode: "rest", ph: rnd() * 6 });
  }
  /* 사슴·고라니: 숲 가장자리와 건너편 밭에서 풀을 뜯다가 천천히 걷는다 */
  const deers = [];
  for (const [px, py, male, col] of [[2250, 240, true], [2300, 300, false], [2200, 320, false], [3150, 1840, true], [3220, 1880, false], [250, 1720, false, "#a07a52"], [3800, 360, false, "#a07a52"]]) {
    const d = makeDeer(male, col), home = W(px, py); d.position.copy(home); d.rotation.y = rnd() * 6.28; scene.add(d);
    deers.push({ d, home, dir: d.rotation.y, ph: rnd() * 20, spd: .7 + rnd() * .4 });
  }
  /* 논: 개구리·메뚜기·고추잠자리·반딧불이 */
  const frogs = [], hoppers = [], flies = [];
  for (let k = 0; k < 26; k++) { const f = makeFrog(), [px, py] = randIn(PADDY), p = W(px, py); f.position.copy(p).setY(.03); f.rotation.y = rnd() * 6.28; scene.add(f); frogs.push({ f, from: p.clone(), to: p.clone(), t0: -rnd() * 6, home: p.clone() }); }
  for (let k = 0; k < 40; k++) { const h = makeHopper(), [px, py] = randIn(PADDY), p = W(px, py); h.position.copy(p).setY(.25); h.rotation.y = rnd() * 6.28; scene.add(h); hoppers.push({ h, from: p.clone(), to: p.clone(), t0: -rnd() * 4, home: p.clone() }); }
  for (let k = 0; k < 24; k++) { const d = makeDragonfly(), [px, py] = randIn(PADDY), p = W(px, py); scene.add(d); flies.push({ d, c: p, r: 2 + rnd() * 5, ph: rnd() * 6, sp: .4 + rnd() * .5, h: 1.2 + rnd() * 1.5 }); }
  // 반딧불이: 밤이면 캠핑장 곳곳·나무줄·개울가·논 위에 많이. 세 무리로 나눠 번갈아 깜빡인다
  const ffGroups = [], ffSpots = [];
  for (let k = 0; k < 700; k++) { const [px, py] = randIn(PADDY); ffSpots.push([px, py, .4 + rnd() * 1.8]); }   // 논 위에 가장 많이
  { const LOW = [[200, 1430], [700, 1470], [1060, 1580], [1080, 1860], [600, 1820], [200, 1780]]; for (let k = 0; k < 350; k++) { const [px, py] = randIn(LOW); ffSpots.push([px, py, .4 + rnd() * 1.8]); } }   // 아래쪽 논
  for (let k = 0; k < 60; k++) ffSpots.push([200 + rnd() * 3300, 640 + rnd() * 1150, .6 + rnd() * 3.2]);   // 캠핑장 안은 아주 조금
  for (let k = 0; k < 700; k++) { const px = rnd() * 4096; ffSpots.push([px, 560 + (rnd() - .5) * 240 + (px > 3200 ? (3200 - px) * .3 : 0), .3 + rnd() * 2.5]); }   // 개울 따라
  for (let k = 0; k < 30; k++) { const u = rnd(); ffSpots.push([1415 + u * 145 + (rnd() - .5) * 60, 760 + u * 590, 1 + rnd() * 4]); }   // 사과 왼쪽 나무줄
  for (let g = 0; g < 3; g++) {
    const pts = ffSpots.filter((_, i) => i % 3 === g).map(([px, py, h]) => { const v = W(px, py); v.y += h; return v; });
    const pm = new THREE.Points(new THREE.BufferGeometry().setFromPoints(pts), new THREE.PointsMaterial({ map: glowTex, color: g === 1 ? "#eaff7a" : "#c8ff5a", size: 2.4, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    pm.visible = false; scene.add(pm); ffGroups.push({ pm, base: pts.map(p => p.clone()), ph: g * 2.1 });
  }

  let season = "summer", night = false;
  const tmp = new THREE.Vector3();
  function update(t, dt) {
    rabbits.forEach(a => {   // 쉬기(귀 쫑긋·풀 뜯기) ↔ 몇 번 깡충
      const u = t - a.t0;
      if (a.mode === "rest") { a.r.userData.body.rotation.x = Math.sin(t * 2 + a.ph) > .6 ? .35 : 0; if (u > 2.5 + (a.ph % 3)) { a.mode = "hop"; a.t0 = t; a.from.copy(a.r.position); const ang = rnd() * 6.28, dist = 1.5 + rnd() * 3; a.tgt.set(a.home.x + Math.cos(ang) * dist * 2, a.home.y, a.home.z + Math.sin(ang) * dist * 2); a.r.rotation.y = Math.atan2(a.tgt.x - a.from.x, a.tgt.z - a.from.z); } }
      else { const k = Math.min(1, u / 1.6), hops = 3, hp = (k * hops) % 1; a.r.position.lerpVectors(a.from, a.tgt, k); a.r.position.y = a.home.y + Math.sin(hp * Math.PI) * .35; a.r.userData.body.rotation.x = -.3 * Math.sin(hp * Math.PI); if (k >= 1) { a.mode = "rest"; a.t0 = t; } }
    });
    deers.forEach(a => {   // 풀 뜯기(목 숙임) 8초 ↔ 걷기 5초, 집 근처를 맴돈다
      const cyc = (t + a.ph) % 13, walking = cyc > 8, ud = a.d.userData;
      ud.neck.rotation.x = walking ? 0 : 1.1 + Math.sin(t * 1.3 + a.ph) * .1;
      ud.legs.forEach((l, i) => (l.rotation.x = walking ? Math.sin(t * 5 * a.spd + (i === 0 || i === 3 ? 0 : Math.PI)) * .45 : 0));
      if (walking) { const away = tmp.copy(a.d.position).sub(a.home); if (away.length() > 12) a.dir = Math.atan2(-away.x, -away.z) + (rnd() - .5) * .5; else a.dir += (rnd() - .5) * dt * .6;
        a.d.rotation.y += (a.dir - a.d.rotation.y) * Math.min(1, dt * 2); a.d.position.x += Math.sin(a.d.rotation.y) * dt * a.spd; a.d.position.z += Math.cos(a.d.rotation.y) * dt * a.spd; }
    });
    frogs.forEach(a => { const u = t - a.t0;   // 가만히 있다가 폴짝
      if (u > 3 + (a.home.x % 3 + 3) % 3) { a.t0 = t; a.from.copy(a.f.position); const ang = rnd() * 6.28; a.to.set(a.home.x + (rnd() - .5) * 5, 0, a.home.z + (rnd() - .5) * 5); a.f.rotation.y = Math.atan2(a.to.x - a.from.x, a.to.z - a.from.z); }
      const k = Math.min(1, (t - a.t0) / .45); a.f.position.lerpVectors(a.from, a.to, k); a.f.position.y = .03 + Math.sin(k * Math.PI) * .5; a.f.scale.y = 2.2 * (k < 1 ? 1.15 : .9 + Math.sin(t * 9 + a.home.z) * .06); });
    hoppers.forEach(a => { const u = t - a.t0;
      if (u > 1.5 + (a.home.z % 2 + 2) % 2) { a.t0 = t; a.from.copy(a.h.position); a.to.set(a.home.x + (rnd() - .5) * 6, 0, a.home.z + (rnd() - .5) * 6); a.h.rotation.y = Math.atan2(a.to.x - a.from.x, a.to.z - a.from.z); }
      const k = Math.min(1, (t - a.t0) / .5); a.h.position.lerpVectors(a.from, a.to, k); a.h.position.y = .25 + Math.sin(k * Math.PI) * .9; });
    flies.forEach(a => { const ang = t * a.sp + a.ph, hov = Math.sin(t * .7 + a.ph) > .5;   // 빙 돌다 잠깐 멈춰 떠 있음
      if (!hov) a.d.position.set(a.c.x + Math.cos(ang) * a.r, a.h + Math.sin(t * 2 + a.ph) * .2, a.c.z + Math.sin(ang * 1.3) * a.r); a.d.rotation.y = -ang;
      a.d.userData.wings.forEach(([w, s], i) => (w.rotation.z = s * Math.sin(t * 60 + i) * .5)); });
    ffGroups.forEach(G => { if (!G.pm.visible) return; const pos = G.pm.geometry.attributes.position;   // 천천히 떠다니며 깜빡임
      for (let i = 0; i < pos.count; i++) { const b = G.base[i]; pos.setXYZ(i, b.x + Math.sin(t * .45 + i) * 1.3, b.y + Math.sin(t * .7 + i * 1.7) * .5, b.z + Math.cos(t * .38 + i * .6) * 1.3); }
      pos.needsUpdate = true; G.pm.material.opacity = .3 + Math.max(0, Math.sin(t * 2.2 + G.ph)) * .7; });
  }
  function apply() {
    frogs.forEach(a => (a.f.visible = season === "spring" || season === "summer"));
    hoppers.forEach(a => (a.h.visible = season === "summer" || season === "fall"));
    flies.forEach(a => (a.d.visible = season === "fall" && !night));
    ffGroups.forEach(G => (G.pm.visible = night && season === "summer"));   // 반딧불이는 여름밤에만
    rabbits.forEach(a => a.r.userData.fur.color.set(season === "winter" ? "#e9e6e0" : "#9b7b5a"));
  }
  return { update, setSeason(s) { season = s; apply(); }, setNight(on) { night = on; apply(); } };
}
