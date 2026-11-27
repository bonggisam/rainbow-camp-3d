// 초강천(물한계곡) — 폭이 들쭉날쭉한 물길, 얕은 여울, 바위·갈대, 수중보와 보 위 웅덩이,
// 수영하는 사람, 족대로 물고기 잡는 사람, 뜰채 든 아이, 낚시꾼, 보에서 미끄럼 타는 아이, 물장구.
import * as THREE from "three";
import { makePerson, sitPose, rest, facing, walkPose } from "./life.js";

let seed = 4242;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = a => a[Math.floor(rnd() * a.length)];
const M = new Map(); const mat = c => { if (!M.has(c)) M.set(c, new THREE.MeshLambertMaterial({ color: c })); return M.get(c); };

export function buildStream({ scene: world, depth = 0, P, STREAM_EXT, zAt, glowTex }) {
  const scene = new THREE.Group(); scene.position.y = -depth; world.add(scene);   // 둔치 아래로 내려간 개울
  const SW = STREAM_EXT.map(p => P(p[0], p[1]));
  const zc = x => zAt(SW, x);
  const WX = P(2930, 0)[0];                 // 수중보 위치(호두 6번 앞, 하류). 물은 서쪽(상류)에서 동쪽으로 흐른다
  const POOL = WX - 13;                     // 보 위(상류, 서쪽) 웅덩이 가운데
  const width = x => 7.4 + 1.6 * Math.sin(x * .05) + 1.1 * Math.sin(x * .13 + 1) + 8 * Math.exp(-(((x - POOL) / 13) ** 2)) + 3 * Math.exp(-(((x - WX - 6) / 5) ** 2));
  const dirAt = x => { const d = new THREE.Vector2(2, zc(x + 1) - zc(x - 1)).normalize(); return d; };   // 물길 방향(동쪽)
  const at = (x, off) => { const d = dirAt(x); return new THREE.Vector3(x - d.y * off, 0, zc(x) + d.x * off); };   // 물길 가운데에서 옆으로 off(+는 남쪽 둑)

  // 폭이 바뀌는 물길 띠
  function band(wf, y, material, x0 = -1300, x1 = 1300, step = 2.5) {
    const v = [], uv = [], idx = []; let n = 0, acc = 0, prev = null;
    for (let x = x0; x <= x1; x += step) {
      const c = new THREE.Vector3(x, y, zc(x)), d = dirAt(x), w = wf(x) / 2;
      if (prev) acc += c.distanceTo(prev); prev = c;
      v.push(x - d.y * w, y, c.z + d.x * w, x + d.y * w, y, c.z - d.x * w); uv.push(acc / 14, 0, acc / 14, wf(x) / 14);
      if (n) { const o = (n - 1) * 2; idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); } n++;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, material); m.receiveShadow = true; scene.add(m); return m;
  }
  // 물결 무늬
  const wc = document.createElement("canvas"); wc.width = 256; wc.height = 256; const wg = wc.getContext("2d");
  wg.fillStyle = "#3f86a8"; wg.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 40; k++) { wg.fillStyle = `rgba(30,90,120,${.15 + rnd() * .2})`; wg.beginPath(); wg.ellipse(rnd() * 256, rnd() * 256, 20 + rnd() * 40, 6 + rnd() * 10, 0, 0, 7); wg.fill(); }
  for (let k = 0; k < 220; k++) { wg.strokeStyle = `rgba(255,255,255,${.1 + rnd() * .35})`; wg.lineWidth = .8 + rnd() * 1.6; const x = rnd() * 256, y = rnd() * 256; wg.beginPath(); wg.moveTo(x, y); wg.quadraticCurveTo(x + 8, y - 2, x + 16 + rnd() * 18, y + (rnd() - .5) * 3); wg.stroke(); }
  const wTex = new THREE.CanvasTexture(wc); wTex.wrapS = wTex.wrapT = THREE.RepeatWrapping; wTex.colorSpace = THREE.SRGBColorSpace;
  // 둔치 자갈 → 얕은 여울(밝은 청록, 바닥 돌이 비침) → 물
  const pc = document.createElement("canvas"); pc.width = pc.height = 256; const pg = pc.getContext("2d");
  pg.fillStyle = "#b9b29e"; pg.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 900; k++) { pg.fillStyle = pick(["#d6cfbd", "#9d968a", "#c8c1ad", "#8a857a", "#e2dccb"]); pg.beginPath(); pg.ellipse(rnd() * 256, rnd() * 256, 2 + rnd() * 5, 2 + rnd() * 4, rnd() * 3, 0, 7); pg.fill(); }
  const pebble = new THREE.CanvasTexture(pc); pebble.wrapS = pebble.wrapT = THREE.RepeatWrapping; pebble.colorSpace = THREE.SRGBColorSpace;
  band(x => width(x) + 11, .06, new THREE.MeshLambertMaterial({ map: pebble }));
  band(x => width(x) + 3.5, .1, new THREE.MeshLambertMaterial({ map: pebble, color: "#8fc4c4" }));
  const water = band(width, .14, new THREE.MeshPhongMaterial({ map: wTex, color: "#d7eef5", transparent: true, opacity: .82, shininess: 110, specular: "#ffffff" }));
  // 보 위 깊은 웅덩이(짙은 물빛)
  const deep = band(x => Math.max(0, width(x) - 5) * Math.exp(-(((x - POOL) / 16) ** 2)), .15, new THREE.MeshBasicMaterial({ color: "#1f5f80", transparent: true, opacity: .35 }), POOL - 40, WX, 1);

  /* 수중보: 물길을 가로지르는 콘크리트 턱 + 넘쳐흐르는 물 + 거품 */
  const d0 = dirAt(WX), ang = Math.atan2(-d0.x, -d0.y);   // 보의 긴 쪽이 물길과 직각
  const weir = new THREE.Group(); weir.position.set(WX, 0, zc(WX)); weir.rotation.y = Math.atan2(d0.y, d0.x) * -1; scene.add(weir);
  const WL = width(WX) + 6;
  // 사진: 콘크리트가 아니라 둥근 호박돌을 쌓은 돌보(돌무더기) — 그 위로 물이 넘쳐 여울이 된다
  const bG = new THREE.DodecahedronGeometry(1, 1);
  for (let row = 0; row < 3; row++) for (let k = -WL / 2 + .3; k < WL / 2; k += .75 + rnd() * .35) {
    const b = new THREE.Mesh(bG, mat(pick(["#9d968a", "#b3ada0", "#8a8478", "#a7a091"]))); const s = .45 + rnd() * .35 - row * .08;
    b.scale.set(s, s * .7, s); b.position.set(-.6 + row * .9, .05 - row * .18, k); b.rotation.set(rnd(), rnd() * 3, 0); b.castShadow = true; weir.add(b); }
  const fc = document.createElement("canvas"); fc.width = 64; fc.height = 256; const fg = fc.getContext("2d");
  fg.fillStyle = "rgba(255,255,255,.55)"; fg.fillRect(0, 0, 64, 256);
  for (let k = 0; k < 120; k++) { fg.fillStyle = `rgba(255,255,255,${.3 + rnd() * .7})`; fg.fillRect(rnd() * 64, rnd() * 256, 2 + rnd() * 6, 8 + rnd() * 30); }
  const fallTex = new THREE.CanvasTexture(fc); fallTex.wrapS = fallTex.wrapT = THREE.RepeatWrapping; fallTex.repeat.set(WL / 2, 1);
  const fall = new THREE.Mesh(new THREE.PlaneGeometry(WL - 1, 1.2), new THREE.MeshBasicMaterial({ map: fallTex, transparent: true, opacity: .9, side: THREE.DoubleSide, depthWrite: false }));
  fall.rotation.set(0, Math.PI / 2, 0); fall.rotateX(-.55); fall.position.set(1.1, -.05, 0); weir.add(fall);
  const foamTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d");
    for (let k = 0; k < 260; k++) { g.fillStyle = `rgba(255,255,255,${.2 + rnd() * .6})`; g.beginPath(); g.arc(rnd() * 128, rnd() * 128, 1 + rnd() * 5, 0, 7); g.fill(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
  const foam = new THREE.Mesh(new THREE.PlaneGeometry(6, WL - 1), new THREE.MeshBasicMaterial({ map: foamTex, transparent: true, opacity: .85, depthWrite: false }));
  foam.rotation.x = -Math.PI / 2; foam.position.set(4.5, .17, 0); foamTex.repeat.set(2, 4); weir.add(foam);
  // 다른 여울(흰 물살) 몇 곳
  const riffles = [-150, -95, -30, 120, 175].map(x => { const r = new THREE.Mesh(new THREE.PlaneGeometry(5, width(x) * .8), new THREE.MeshBasicMaterial({ map: foamTex, transparent: true, opacity: .45, depthWrite: false }));
    r.rotation.x = -Math.PI / 2; r.rotation.z = Math.atan2(dirAt(x).y, dirAt(x).x); r.position.set(x, .16, zc(x)); scene.add(r); return r; });

  /* 바위·갈대 */
  const rockG = new THREE.DodecahedronGeometry(1, 1); const rp = rockG.attributes.position;
  for (let i = 0; i < rp.count; i++) rp.setXYZ(i, rp.getX(i) * (1 + (rnd() - .5) * .3), rp.getY(i) * (1 + (rnd() - .5) * .3), rp.getZ(i) * (1 + (rnd() - .5) * .3));
  rockG.computeVertexNormals();
  const rockCols = ["#a7a293", "#8f8b7e", "#bdb8a8", "#7c786c", "#9a9283"];
  for (let k = 0; k < 340; k++) {
    const x = -320 + rnd() * 660; if (Math.abs(x - POOL) < 14) continue;
    const w = width(x), side = (rnd() - .5) * (w + 10), big = rnd() < .12, s = big ? 1.4 + rnd() * 1.4 : .3 + rnd() * .8;
    const r = new THREE.Mesh(rockG, mat(pick(rockCols))); const q = at(x, side);
    r.scale.set(s * (1 + rnd() * .5), s * (.45 + rnd() * .35), s); r.rotation.set(rnd() * .4, rnd() * 3, 0); r.position.set(q.x, .05, q.z); r.castShadow = true; scene.add(r);
  }
  const reedG = new THREE.ConeGeometry(.07, 1.5, 4); reedG.translate(0, .75, 0);
  const reeds = new THREE.InstancedMesh(reedG, new THREE.MeshLambertMaterial({ color: "#7f9c4a" }), 1400);
  const mm = new THREE.Matrix4(), qq = new THREE.Quaternion(), ss = new THREE.Vector3(), pp = new THREE.Vector3(); let nr = 0;
  for (let k = 0; k < 200; k++) {
    const x = -320 + rnd() * 660, sgn = rnd() < .5 ? -1 : 1, base = at(x, sgn * (width(x) / 2 + 3 + rnd() * 4));
    for (let j = 0; j < 7 && nr < 1400; j++) { qq.setFromEuler(new THREE.Euler((rnd() - .5) * .4, 0, (rnd() - .5) * .4)); ss.setScalar(.7 + rnd() * .7); pp.set(base.x + (rnd() - .5) * 1.2, 0, base.z + (rnd() - .5) * 1.2); mm.compose(pp, qq, ss); reeds.setMatrixAt(nr++, mm); }
  }
  reeds.count = nr; scene.add(reeds);

  /* 맞은편 둑 돌쌓기 석축(사진: 회갈색 자연석 + 덩굴) */
  { const stones = []; for (let x = -300; x < 320; x += 1.1) { if (rnd() < .08) continue; const base = at(x, -(width(x) / 2 + 5.5)); for (let r = 0; r < 3; r++) stones.push([base.x + (rnd() - .5) * .3, .3 + r * .55, base.z + r * -.25]); }
    const sm = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(.55, 0), new THREE.MeshLambertMaterial({ flatShading: true }), stones.length); const c = new THREE.Color();
    stones.forEach(([x, y, z], i) => { mm.compose(pp.set(x, y, z), qq.setFromEuler(new THREE.Euler(rnd(), rnd(), rnd())), ss.set(1 + rnd() * .4, .6, .9)); sm.setMatrixAt(i, mm); sm.setColorAt(i, c.set(rnd() < .2 ? "#5f7f3e" : pick(rockCols))); });
    sm.castShadow = true; scene.add(sm); }

  /* 사람들 */
  const people = [];
  const splashTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d");
    for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(255,255,255,${.4 + rnd() * .6})`; g.beginPath(); g.arc(32 + (rnd() - .5) * 44, 32 + (rnd() - .5) * 44, 1 + rnd() * 3, 0, 7); g.fill(); } return new THREE.CanvasTexture(c); })();
  const splash = (parent, y = .4) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: splashTex, transparent: true, depthWrite: false })); s.position.y = y; parent.add(s); return s; };
  const summerOnly = [], allPeople = [];
  const add = (p, x, off, y) => { const q = at(x, off); p.root.position.set(q.x, y, q.z); scene.add(p.root); allPeople.push(p.root); return p; };

  // 1) 보 위 웅덩이: 자유형으로 헤엄치는 사람(오가며)
  for (let k = 0; k < 4; k++) {
    const p = makePerson(k > 1); const off = (k - 1.5) * 2.4; add(p, POOL - 6, off, .02);
    people.push({ kind: "swim", p, off, x0: POOL - 9, x1: POOL + 10, u: rnd(), dir: k % 2 ? 1 : -1, sp: .07 + rnd() * .04, s: splash(p.root, .2) });
  }
  // 2) 튜브 타고 떠 있는 아이·물장구치는 아이
  for (let k = 0; k < 6; k++) {
    const kid = k < 5, p = makePerson(kid), off = (rnd() - .5) * (width(POOL) - 4), x = POOL + (rnd() - .5) * 18;
    add(p, x, off, kid ? -.35 : -.65); p.root.rotation.y = rnd() * 6.28;
    if (k % 2 === 0) { const ring = new THREE.Mesh(new THREE.TorusGeometry(.42, .15, 8, 16), mat(pick(["#ff6f61", "#ffd23f", "#4fc3f7", "#f48fb1"]))); ring.rotation.x = Math.PI / 2; ring.position.y = .95; p.root.add(ring); }
    people.push({ kind: "splash", p, base: p.root.position.y, ph: rnd() * 6, s: splash(p.root, .5) });
  }
  // 3) 수중보에서 미끄럼 타는 아이·보 위에 앉은 아이
  for (let k = 0; k < 5; k++) {
    const p = makePerson(true), off = (k - 2) * 2.2;
    if (k % 2) { add(p, WX - .2, off, .3); facing(p, d0.x, d0.y); people.push({ kind: "sitWeir", p, k }); }
    else { add(p, WX, off, .3); facing(p, d0.x, d0.y); people.push({ kind: "slide", p, off, u: k * .3, s: splash(p.root, .3) }); }
  }
  // 4) 족대로 물고기 잡기: 한 사람은 족대를 대고, 한 사람은 위에서 발로 몰아온다
  const netMat = new THREE.MeshLambertMaterial({ color: "#3b4a3a", transparent: true, opacity: .55, side: THREE.DoubleSide });
  for (const x of [WX - 40, -120, -175]) {
    const holder = makePerson(); add(holder, x, -1, -.5); facing(holder, -1, 0);
    const net = new THREE.Group(); net.position.set(0, .2, .9);
    for (const sx of [-1, 1]) { const pole = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, 1.8, 5), mat("#c8a36a")); pole.rotation.z = sx * .75; pole.rotation.x = .5; pole.position.set(sx * .45, .25, 0); net.add(pole); }
    const mesh = new THREE.Mesh(new THREE.ConeGeometry(.75, 1, 3, 1, true), netMat); mesh.rotation.x = -Math.PI / 2 + .3; mesh.position.set(0, -.1, .45); net.add(mesh);
    holder.root.add(net);
    people.push({ kind: "hold", p: holder });
    const driver = makePerson(); add(driver, x - 7, -1, -.5); people.push({ kind: "drive", p: driver, x0: x - 2.5, x1: x - 9, u: rnd(), s: splash(driver.root, .3) });
    // 둑에 양동이와 구경하는 아이
    const kid = makePerson(true); const bank = at(x + 2, -(width(x) / 2 + 2.5)); kid.root.position.set(bank.x, 0, bank.z); scene.add(kid.root); facing(kid, 0, 1);
    const bucket = new THREE.Mesh(new THREE.CylinderGeometry(.22, .18, .35, 10), mat(pick(["#2f6fd6", "#f2c14a", "#e2573f"]))); bucket.position.set(bank.x + .7, .18, bank.z); scene.add(bucket);
    people.push({ kind: "watchKid", p: kid });
  }
  // 5) 뜰채 든 아이들(얕은 여울)
  for (let k = 0; k < 5; k++) {
    const x = -60 + k * 9 + (rnd() - .5) * 4, p = makePerson(true); add(p, x, (rnd() - .5) * 3, -.15);
    const net = new THREE.Group(); net.position.set(.25, 1, .3);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, 1.3, 5), mat("#e9e4d8")); pole.rotation.x = 1.1; pole.position.set(0, -.25, .45); net.add(pole);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.2, .02, 5, 12), mat(pick(["#ff6f61", "#4fc3f7", "#7fdc6a"]))); ring.position.set(0, -.55, 1.05); ring.rotation.x = Math.PI / 2; net.add(ring);
    p.root.add(net); p.root.rotation.y = rnd() * 6.28;
    people.push({ kind: "dip", p, net, ph: rnd() * 6, s: splash(p.root, .1) });
  }
  // 6) 바위 위 낚시꾼
  for (const x of [-210, 150]) {
    const q = at(x, width(x) / 2 + 1.5);
    const rock = new THREE.Mesh(rockG, mat("#9a9283")); rock.scale.set(1.6, .7, 1.4); rock.position.set(q.x, .1, q.z); scene.add(rock);
    const p = makePerson(); p.root.position.set(q.x, .6, q.z); facing(p, d0.y, -d0.x); scene.add(p.root);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(.015, .03, 3.4, 5), mat("#333")); rod.position.set(.3, 1.5, 1.4); rod.rotation.x = 1.0; p.root.add(rod);
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(.3, 2.5, 2.8), new THREE.Vector3(.3, -.4, 4.5)]), new THREE.LineBasicMaterial({ color: "#eeeeee" })); p.root.add(line);
    people.push({ kind: "fish", p, rod, k: rnd() * 6 });
  }

  // 7) 물고기: 물속 그림자처럼 보이는 피라미·꺽지 떼(물살을 거슬러 상류로) + 가끔 물 위로 튀어 오르는 놈
  const fishBodyG = new THREE.SphereGeometry(1, 8, 6).scale(.32, .09, .1), fishTailG = new THREE.ConeGeometry(.09, .16, 4).rotateZ(Math.PI / 2).translate(.38, 0, 0);
  const NF = 90, fishMat = new THREE.MeshBasicMaterial({ color: "#2e4248" });   // 물 위에서 보이는 짙은 물고기 그림자
  const fBody = new THREE.InstancedMesh(fishBodyG, fishMat, NF), fTail = new THREE.InstancedMesh(fishTailG, fishMat, NF); scene.add(fBody, fTail);
  const fishes = []; for (let k = 0; k < NF; k++) { const sch = Math.floor(k / 9), cx = -230 + sch * 48 + rnd() * 20; fishes.push({ cx, off: (rnd() - .5) * 5, ph: rnd() * 6, sp: .6 + rnd() * .7, r: 3 + rnd() * 5, sc: 1.1 + rnd() * .7 }); }
  const jumpMat = new THREE.MeshLambertMaterial({ color: "#c9d3d6", emissive: "#3a4448" });
  const jumpers = [-150, -20, 95, 205].map((x, i) => { const g = new THREE.Group(); g.add(new THREE.Mesh(fishBodyG, jumpMat), new THREE.Mesh(fishTailG, jumpMat)); g.scale.setScalar(1.3); scene.add(g); return { g, x, ph: i * 1.7, s: splash(scene, .2) }; });
  // 8) 반두질: 두 사람이 그물을 맞잡고 물을 훑는다 + 잡은 물고기를 들어 보이는 아이
  { const x0 = 45, a = makePerson(), b = makePerson(); add(a, x0, -2.2, -.45); add(b, x0, 2.2, -.45);
    const net = new THREE.Mesh(new THREE.PlaneGeometry(4.4, .9, 8, 2), netMat); scene.add(net);
    people.push({ kind: "seine", p: a, b, net, x0 });
    const kid = makePerson(true), q = at(x0 + 5, width(x0 + 5) / 2 + 2); kid.root.position.set(q.x, 0, q.z); scene.add(kid.root); allPeople.push(kid.root); facing(kid, 0, 1);
    const f = new THREE.Group(); f.add(new THREE.Mesh(fishBodyG, jumpMat), new THREE.Mesh(fishTailG, jumpMat)); f.rotation.z = Math.PI / 2; f.position.set(0, -.15, .1); kid.armR.add(f);
    const bk = new THREE.Mesh(new THREE.CylinderGeometry(.24, .2, .38, 10), mat("#2f6fd6")); bk.position.set(q.x + .8, .19, q.z); scene.add(bk);
    people.push({ kind: "showFish", p: kid }); }
  // 9) 다슬기 잡는 사람들: 챙 모자, 허리 숙여 수경(상자 안경)으로 바닥을 들여다보고 망태에 담는다. 밤에는 머리등
  const headLamps = [];
  for (const [x, side] of [[-250, 1], [-185, -1], [-95, 1], [-30, -1], [120, 1], [175, -1], [240, 1]]) {
    const p = makePerson(), off = side * (width(x) / 2 - 1.3); add(p, x, off, -.3);
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, .04, 12), mat(pick(["#e9dcb5", "#f2f0ea", "#c9a86a"]))); hat.position.y = .13; p.head.add(hat);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(.18, .2, .2, 10), hat.material); crown.position.y = .22; p.head.add(crown);
    p.torso.position.set(0, 1.05, .2); p.head.position.set(0, 1.22, .52); p.armL.position.set(-.27, 1.2, .42); p.armR.position.set(.27, 1.2, .42);   // 허리를 숙인 자세
    const scope = new THREE.Mesh(new THREE.BoxGeometry(.32, .32, .45), mat("#3a6f8f")); scope.position.set(0, -.5, .35); p.armL.add(scope);
    const bag = new THREE.Mesh(new THREE.SphereGeometry(.22, 8, 6), new THREE.MeshLambertMaterial({ color: "#2e5d3a", transparent: true, opacity: .8 })); bag.scale.y = 1.3; bag.position.set(.35, .9, -.1); p.root.add(bag);
    const lamp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: "#fff2c0", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); lamp.scale.setScalar(1.6); lamp.position.set(0, .15, .25); lamp.visible = false; p.head.add(lamp); headLamps.push(lamp);
    people.push({ kind: "snail", p, x, off, ph: rnd() * 6, dir: rnd() < .5 ? 1 : -1 });
  }
  // 둑 위 다슬기 바구니
  for (const x of [-185, 120]) { const q = at(x, -(width(x) / 2 + 2)); const bs = new THREE.Mesh(new THREE.CylinderGeometry(.3, .24, .3, 10), mat("#8a6a3a")); bs.position.set(q.x, .15, q.z); scene.add(bs);
    const sn = new THREE.Mesh(new THREE.SphereGeometry(.26, 8, 4, 0, 6.3, 0, 1.2), mat("#3b3a30")); sn.position.set(q.x, .3, q.z); scene.add(sn); }

  people.forEach(a => { if (["swim", "splash", "slide", "sitWeir"].includes(a.kind)) summerOnly.push(a.p.root); });
  let curSeason = "summer";
  function setNight(on) { headLamps.forEach(l => (l.visible = on && curSeason !== "winter")); }
  function setSeason(s) {
    curSeason = s; fBody.count = fTail.count = s === "winter" ? 30 : NF; jumpers.forEach(j => (j.g.visible = s === "summer" || s === "spring"));
    allPeople.forEach(r => (r.visible = s !== "winter")); summerOnly.forEach(r => (r.visible = s === "summer"));
    water.material.color.set(s === "winter" ? "#eef5f8" : s === "spring" ? "#e2f2f5" : "#d7eef5"); water.material.opacity = s === "winter" ? .7 : .82;
    reeds.material.color.set(s === "winter" ? "#c9c0a8" : s === "fall" ? "#b9a35a" : s === "spring" ? "#9cc25a" : "#6f9a3a");
  }
  const tmp = new THREE.Vector3(), fm = new THREE.Matrix4(), fq = new THREE.Quaternion(), fs = new THREE.Vector3(), fp = new THREE.Vector3(), yAx = new THREE.Vector3(0, 1, 0);
  function update(t, dt) {
    wTex.offset.x = -t * .22; pebble.offset.x = 0; fallTex.offset.y = t * 1.6; foamTex.offset.x = -t * .35;
    foam.material.opacity = .7 + Math.sin(t * 5) * .12; riffles.forEach((r, i) => (r.material.opacity = .35 + Math.sin(t * 3 + i) * .12));
    fishes.forEach((f, i) => {   // 제자리 근처에서 상류(서쪽)로 천천히 오가며 꼬리를 흔든다
      const u = Math.sin(t * .15 * f.sp + f.ph), x = f.cx + u * f.r, q = at(x, f.off + Math.sin(t * .4 + f.ph) * .8), head = Math.cos(t * .15 * f.sp + f.ph) > 0 ? Math.PI : 0;
      fq.setFromAxisAngle(yAx, head + Math.sin(t * 6 + i) * .15 - Math.atan2(zc(x + 1) - zc(x), 1)); fs.setScalar(f.sc); fp.set(q.x, .155, q.z);
      fm.compose(fp, fq, fs); fBody.setMatrixAt(i, fm); fTail.setMatrixAt(i, fm); });
    fBody.instanceMatrix.needsUpdate = fTail.instanceMatrix.needsUpdate = true;
    jumpers.forEach(j => { const u = ((t * .25 + j.ph) % 4); const q = at(j.x, 0);
      if (u < .6) { const k = u / .6; j.g.position.set(q.x - 1.5 + k * 3, .1 + Math.sin(k * Math.PI) * .9, q.z); j.g.rotation.z = (k - .5) * -2.2; j.g.scale.setScalar(1.3); j.s.material.opacity = k > .85 ? 1 : 0; j.s.position.set(q.x + 1.5, .3, q.z); }
      else { j.g.scale.setScalar(.001); j.s.material.opacity = u < .8 ? .6 : 0; } });
    people.forEach(a => {
      const p = a.p;
      if (a.kind === "swim") {
        a.u += a.dir * a.sp * dt; if (a.u > 1 || a.u < 0) { a.dir *= -1; a.u = Math.min(1, Math.max(0, a.u)); }
        const x = a.x0 + (a.x1 - a.x0) * a.u, q = at(x, a.off); p.root.position.set(q.x, .02 + Math.sin(t * 3) * .03, q.z); facing(p, a.dir, (zc(x + a.dir) - zc(x)));
        p.body.rotation.x = Math.PI / 2 - .1; p.body.position.y = 0;
        p.armL.rotation.x = -(t * 4.2) % (Math.PI * 2); p.armR.rotation.x = -(t * 4.2 + Math.PI) % (Math.PI * 2);
        p.legL.rotation.x = Math.sin(t * 11) * .3; p.legR.rotation.x = -Math.sin(t * 11) * .3;
        a.s.material.opacity = .5 + Math.sin(t * 8) * .3; a.s.scale.setScalar(1.2);
      } else if (a.kind === "splash") {
        p.root.position.y = a.base + Math.sin(t * 2 + a.ph) * .07;
        p.armL.rotation.z = -2.2 - Math.sin(t * 7 + a.ph) * .7; p.armR.rotation.z = 2.2 + Math.sin(t * 7 + a.ph + 1) * .7; p.root.rotation.y += dt * .3;
        const v = Math.max(0, Math.sin(t * 7 + a.ph)); a.s.material.opacity = v; a.s.scale.setScalar(.6 + v * 1.4);
      } else if (a.kind === "sitWeir") {
        sitPose(p, t, a.k); p.legL.rotation.x = -1.1 + Math.sin(t * 3 + a.k) * .4; p.legR.rotation.x = -1.1 - Math.sin(t * 3 + a.k) * .4;   // 다리를 흔듦
      } else if (a.kind === "slide") {
        a.u = (a.u + dt * .22) % 1; const u = a.u;
        if (u < .45) { const q = at(WX + u / .45 * 4.5, a.off); p.root.position.set(q.x, .3 - u / .45 * .75, q.z); sitPose(p, t, 1); p.armL.rotation.z = -1.2; p.armR.rotation.z = 1.2; a.s.material.opacity = u > .35 ? 1 : 0; a.s.scale.setScalar(2); }
        else if (u < .75) { const q = at(WX + 4.5, a.off); p.root.position.set(q.x, -.45, q.z); rest(p); p.armL.rotation.z = -2.6; p.armR.rotation.z = 2.6; a.s.material.opacity = .4; }   // 첨벙!
        else { const k = (u - .75) / .25, q = at(WX + 4.5 - k * 4.5, a.off); p.root.position.set(q.x, -.45 + k * .75, q.z); a.s.material.opacity = 0; walkPose(p, t * 9, .6); }   // 다시 보 위로
      } else if (a.kind === "hold") {
        p.body.position.y = -.1; p.torso.rotation.x = .55; p.armL.rotation.x = p.armR.rotation.x = -1.2; p.head.rotation.x = .3;
      } else if (a.kind === "drive") {
        a.u = (a.u + dt * .12) % 2; const k = a.u < 1 ? a.u : 2 - a.u, x = a.x1 - (a.x1 - a.x0) * k, q = at(x, -1);
        p.root.position.set(q.x, -.5, q.z); facing(p, a.u < 1 ? 1 : -1, 0); walkPose(p, t * 7, .7);
        p.legL.rotation.x *= 1.3; a.s.material.opacity = .4 + Math.abs(Math.sin(t * 7)) * .5; a.s.scale.setScalar(1.6);
      } else if (a.kind === "dip") {
        const v = Math.sin(t * 1.6 + a.ph); a.net.rotation.x = .2 + v * .45; p.torso.rotation.x = .25 + Math.max(0, v) * .3; p.armR.rotation.x = -.9 - v * .3;
        a.s.material.opacity = v > .7 ? .8 : 0; a.s.position.set(.3, .1, 1.2);
      } else if (a.kind === "watchKid") { rest(p); p.armR.rotation.x = -.5 + Math.sin(t * 2) * .3; p.head.rotation.x = .3; }
      else if (a.kind === "seine") {   // 반두: 둘이서 하류로 천천히 몰았다가 들어 올림
        const u = (t * .05) % 1, x = a.x0 + u * 14, lift = u > .85 ? (u - .85) / .15 : 0;
        for (const [pp, off] of [[p, -2.2], [a.b, 2.2]]) { const q = at(x, off); pp.root.position.set(q.x, -.45, q.z); facing(pp, -1, 0); pp.torso.rotation.x = .5 - lift * .4; pp.armL.rotation.x = pp.armR.rotation.x = -1.1 - lift * .8; }
        const c = at(x - .9, 0); a.net.position.set(c.x, -.05 + lift * .8, c.z); a.net.rotation.set(-.3 - lift * .6, Math.PI / 2 - Math.atan2(zc(x + 1) - zc(x), 1), 0, "YXZ");
      } else if (a.kind === "showFish") { rest(p); p.armR.rotation.x = -2.4 + Math.sin(t * 3) * .2; p.armR.rotation.z = .3; }
      else if (a.kind === "snail") {   // 허리 숙여 천천히 걸으며 바닥을 들여다봄
        const x = a.x + Math.sin(t * .05 + a.ph) * 4, q = at(x, a.off); p.root.position.set(q.x, -.3, q.z); facing(p, a.dir, 0);
        p.torso.rotation.x = 1.0; p.head.rotation.x = .4; p.armL.rotation.x = -1.3 + Math.sin(t * .7 + a.ph) * .1; p.armR.rotation.x = -.9 + Math.max(0, Math.sin(t * 1.3 + a.ph)) * -.6;
        p.legL.rotation.x = Math.sin(t * 1.2 + a.ph) * .15; p.legR.rotation.x = -p.legL.rotation.x;
      }
      else if (a.kind === "fish") {
        sitPose(p, t, a.k); p.armL.rotation.x = p.armR.rotation.x = -1.1; a.rod.rotation.x = 1.0 + Math.max(0, Math.sin(t * .5 + a.k)) ** 8 * -.5;   // 가끔 낚싯대를 챔
      }
    });
  }
  return { update, setSeason, setNight };
}
