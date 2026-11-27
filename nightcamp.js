// 밤 캠핑 분위기 — 화로대 불빛이 땅을 물들이는 웅덩이, 튀어 오르는 불티, 가까운 모닥불의 진짜 불빛(PointLight),
// 사이트마다 랜턴 걸이(폴대에 매단 랜턴)·테이블 랜턴·텐트 안 불빛·팩 랜턴(LED 말뚝등), 하늘의 달.
import * as THREE from "three";

let seed = 777;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const M = new Map(); const mat = c => { if (!M.has(c)) M.set(c, new THREE.MeshLambertMaterial({ color: c })); return M.get(c); };

const radial = (stops, size = 128) => { const c = document.createElement("canvas"); c.width = c.height = size; const g = c.getContext("2d");
  const r = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2); stops.forEach(([o, col]) => r.addColorStop(o, col)); g.fillStyle = r; g.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };

export function buildNightCamp({ scene, SITES, siteObjs, fires, glowTex, controls }) {
  const night = [];      // 밤에만 보이는 것
  const flick = [];      // 깜빡이는 불빛 재질
  const v = new THREE.Vector3();
  scene.updateMatrixWorld(true);

  /* ---- 1) 모닥불(화로대): 땅에 번지는 주황 불빛 웅덩이 + 불티 ---- */
  const poolTex = radial([[0, "rgba(255,170,80,.95)"], [.25, "rgba(255,130,50,.55)"], [.6, "rgba(200,80,30,.18)"], [1, "rgba(0,0,0,0)"]]);
  const poolGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const firePos = fires.map(f => f.g.getWorldPosition(new THREE.Vector3()));
  firePos.forEach((p, i) => {
    const m = new THREE.Mesh(poolGeo, new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .9 }));
    m.position.set(p.x, p.y + .07, p.z); m.scale.setScalar(9); m.renderOrder = 2; scene.add(m); night.push(m); flick.push({ m, base: .9, s: 9, ph: i * 1.7 });
  });
  const SPK = 14, sparkPos = new Float32Array(firePos.length * SPK * 3);
  const sparks = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: glowTex, color: "#ffb347", size: .45, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  sparks.geometry.setAttribute("position", new THREE.BufferAttribute(sparkPos, 3)); sparks.frustumCulled = false; scene.add(sparks); night.push(sparks);

  // 카메라가 보는 곳 근처 모닥불 몇 개에만 진짜 불빛(텐트·사람·의자를 주황으로 비춤)
  const fireLights = [0, 1, 2, 3].map(() => { const l = new THREE.PointLight("#ff9a4a", 0, 16, 1.6); scene.add(l); return l; });

  /* ---- 2) 사이트마다 랜턴 ---- */
  const lanternGlass = new THREE.MeshBasicMaterial({ color: "#5a4a30" }), lanternOn = "#ffe2a0";
  const glassMats = [];
  const lanternTex = radial([[0, "rgba(255,236,190,1)"], [.2, "rgba(255,200,120,.7)"], [1, "rgba(0,0,0,0)"]], 64);
  const sprite = (tex, color, s, op) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending })); sp.scale.setScalar(s); return sp; };
  const smallPool = (grp, x, z, s, op) => { const m = new THREE.Mesh(poolGeo, new THREE.MeshBasicMaterial({ map: poolTex, color: "#ffe0b0", transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending })); m.position.set(x, .06, z); m.scale.setScalar(s); grp.add(m); night.push(m); };
  const occupied = new Set();
  fires.forEach(f => { let o = f.g.parent; while (o && !o.userData.siteId) o = o.parent; if (o) occupied.add(o.userData.siteId); });
  const stakePts = [];
  SITES.forEach((s, i) => {
    const o = siteObjs.get(s.id); if (!o || !occupied.has(s.id)) return; const g = o.grp;
    // 낮에도 보이는 살림살이: 아이스박스·물통·폴딩 박스
    const cool = new THREE.Group(); cool.position.set(-.4, 0, 2.5); cool.rotation.y = rnd() * .6; g.add(cool);
    const cc = ["#2f6fd6", "#e9e4d8", "#c62828", "#3f5a3a", "#d8ccb0"][i % 5];
    const cb = new THREE.Mesh(new THREE.BoxGeometry(.7, .42, .42), mat(cc)); cb.position.y = .21; cb.castShadow = true; cool.add(cb);
    const cl = new THREE.Mesh(new THREE.BoxGeometry(.72, .07, .44), mat("#f4f4f0")); cl.position.y = .45; cool.add(cl);
    if (i % 2) { const jug = new THREE.Mesh(new THREE.CylinderGeometry(.16, .16, .4, 10), mat("#2f8fd6")); jug.position.set(-1.0, .2, 2.7); jug.castShadow = true; g.add(jug); }
    else { const bx = new THREE.Mesh(new THREE.BoxGeometry(.55, .35, .4), mat(["#4a5a3a", "#c9b48a", "#2b2b2b"][i % 3])); bx.position.set(-1.0, .18, 2.8); bx.castShadow = true; g.add(bx); }
    // 랜턴 걸이: 검은 폴대 + 고리 + 매달린 랜턴(유리 안 불빛)
    const st = new THREE.Group(); st.position.set(3.4, 0, 1.3); g.add(st);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.03, .035, 2.2, 6), mat("#222")); pole.position.y = 1.1; st.add(pole);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(.4, .03, .03), mat("#222")); arm.position.set(-.18, 2.15, 0); st.add(arm);
    const lb = new THREE.Group(); lb.position.set(-.36, 1.85, 0); st.add(lb);
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .2, 8), lanternGlass.clone()); lb.add(glass); glassMats.push(glass.material);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(.06, .11, .07, 8), mat(i % 3 ? "#2b2b2b" : "#7a5a3a")); cap.position.y = .13; lb.add(cap);
    const bot = new THREE.Mesh(new THREE.CylinderGeometry(.11, .11, .05, 8), cap.material); bot.position.y = -.12; lb.add(bot);
    const gl = sprite(lanternTex, "#ffd890", 2.6, .95); gl.position.copy(lb.position); st.add(gl); night.push(gl);
    smallPool(g, 3.0, 1.3, 5, .5);
    // 테이블 랜턴
    const tl = new THREE.Mesh(new THREE.CylinderGeometry(.06, .07, .16, 8), lanternGlass.clone()); tl.position.set(-2.05, 1.0, 1.6); g.add(tl); glassMats.push(tl.material);
    const tg = sprite(lanternTex, "#ffcf80", 1.8, .9); tg.position.set(-2.05, 1.05, 1.6); g.add(tg); night.push(tg);
    smallPool(g, -1.8, 1.6, 3.6, .35);
    // 텐트 안 불빛(천 너머로 은은하게)
    if (o.tent) { const tgw = sprite(lanternTex, "#ffd9a0", 6.5, .55); tgw.position.set(o.tent.position.x, 1.2, o.tent.position.z); g.add(tgw); night.push(tgw); }
    // 팩 랜턴: 사이트 둘레 LED 말뚝등
    const nStake = 6; for (let k = 0; k < nStake; k++) { const a = k / nStake * 6.28 + i; g.localToWorld(v.set(Math.cos(a) * 3.9, .12, Math.sin(a) * 3.9)); stakePts.push(v.clone()); }
  });
  { const sp = new THREE.Points(new THREE.BufferGeometry().setFromPoints(stakePts), new THREE.PointsMaterial({ map: glowTex, color: "#fff4dc", size: .9, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(sp); night.push(sp); }

  /* ---- 3) 달 ---- */
  const moonTex = radial([[0, "rgba(255,252,235,1)"], [.42, "rgba(250,245,225,1)"], [.47, "rgba(200,215,255,.35)"], [1, "rgba(0,0,0,0)"]], 128);
  const moon = sprite(moonTex, "#ffffff", 160, 1); moon.material.blending = THREE.NormalBlending; moon.material.fog = false; moon.position.set(900, 700, -2200); scene.add(moon); night.push(moon);

  let on = false, lastPick = -1;
  night.forEach(o => (o.visible = false));
  function setNight(n) { on = n; night.forEach(o => (o.visible = n)); glassMats.forEach(m => m.color.set(n ? lanternOn : "#5a4a30")); if (!n) fireLights.forEach(l => (l.intensity = 0)); }
  function update(t) {
    if (!on) return;
    flick.forEach(f => { const k = 1 + Math.sin(t * 9 + f.ph) * .06 + Math.sin(t * 23 + f.ph * 2) * .04; f.m.material.opacity = f.base * k; f.m.scale.setScalar(f.s * k); });
    // 불티: 위로 흩날리며 사라짐
    for (let i = 0; i < firePos.length; i++) { const p = firePos[i]; for (let j = 0; j < SPK; j++) { const u = (t * .55 + j / SPK + i * .37) % 1, a = j * 2.4 + i, r = .1 + u * .5, q = (i * SPK + j) * 3;
      sparkPos[q] = p.x + Math.cos(a + u * 3) * r; sparkPos[q + 1] = p.y + .7 + u * u * 3.2; sparkPos[q + 2] = p.z + Math.sin(a + u * 3) * r; } }
    sparks.geometry.attributes.position.needsUpdate = true; sparks.material.opacity = .85;
    // 0.5초마다 화면 가운데에 가까운 모닥불을 골라 진짜 불빛을 옮긴다
    if (t - lastPick > .5) { lastPick = t; const c = controls.target; const near = firePos.map((p, i) => [p.distanceToSquared(c), i]).sort((a, b) => a[0] - b[0]).slice(0, fireLights.length);
      near.forEach(([, i], k) => fireLights[k].position.set(firePos[i].x, firePos[i].y + 1.1, firePos[i].z)); }
    fireLights.forEach((l, k) => (l.intensity = 14 * (1 + Math.sin(t * 11 + k * 1.3) * .12 + Math.sin(t * 27 + k) * .06)));
  }
  return { setNight, update };
}
