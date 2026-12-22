// 레인보우 관광농원 캠핑장 3D — 2026-07-26 정수직 드론 사진(0_사진보내드립니다._260727/DJI_20260726112916_0037_D.jpg, 4096×2304)을 기준 좌표로 쓴다.
// 모든 위치는 그 사진의 픽셀 좌표(px, py)로 적고, P()로 미터 단위 3D 좌표로 바꾼다. 사진 1m ≈ 9px (차 한 대 ≈ 40px).
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { CSS2DRenderer, CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";
import { buildTerrain, bankY, BANK, zAt } from "./terrain.js";
import { buildLife } from "./life.js";
import { buildStream } from "./stream.js";
import { makeStylishTent, buildDecor } from "./decor.js";
import { createMusic } from "./music.js";
import { buildWild } from "./wildlife.js";
import { buildNightCamp } from "./nightcamp.js";

const PPM = 9, OX = 2000, OY = 1250;            // 사진 픽셀 → 미터
const P = (px, py) => [(px - OX) / PPM, (py - OY) / PPM];
const IMG_W = 4096, IMG_H = 2304;

/* ---------------- 데이터 ---------------- */
const ZONES = {
  "홍시": { color: "#e2573f", label: [820, 900], desc: "논과 미니풋살장 옆, 가장 넓게 트인 서쪽 구역입니다. 계곡 쪽 줄(1~8)과 논 쪽 줄(9~14)로 나뉩니다." },
  "사과": { color: "#d9497f", label: [1600, 1000], desc: "관리동(화장실·샤워장·매점)과 가장 가까운 가운데 구역입니다. 위쪽 3·4, 왼쪽 나무줄 옆 6~10, 관리동 옆 1, 길 쪽 11~14. 3번과 관리동 사이에 사과밭이 있습니다(2·5번 없음)." },
  "호두": { color: "#e9a21b", label: [2980, 1010], desc: "둥근 화단을 둘러싼 동쪽 구역입니다. 계곡 쪽 줄 3~10, 오른쪽 끝 11, 화단 옆 13~16, 길 쪽 17·18(12번 없음)." },
};
// [구역, 번호, 타프, px, py]  — 데이터/사이트목록.csv 와 같다
const SITES = [
  ["홍시",1,1,1244,800],["홍시",2,1,1114,800],["홍시",3,1,987,800],["홍시",4,1,864,800],["홍시",5,1,744,800],
  ["홍시",6,0,620,805],["홍시",7,0,495,810],["홍시",8,0,370,815],["홍시",9,0,470,925],["홍시",10,1,690,990],
  ["홍시",11,1,900,1040],["홍시",12,1,1041,1082],["홍시",13,1,1163,1128],["홍시",14,1,1283,1169],
  ["사과",1,1,1830,1290],["사과",3,0,1650,820],["사과",4,0,1560,800],
  ["사과",6,0,1510,980],["사과",7,0,1540,1068],["사과",8,0,1575,1156],["사과",9,0,1612,1244],["사과",10,0,1650,1330],
  ["사과",11,0,1570,1560],["사과",12,0,1570,1700],["사과",13,1,1835,1700],["사과",14,1,1835,1560],
  ["호두",1,0,2570,1020],["호두",2,0,2570,1085],["호두",3,0,2600,870],["호두",4,0,2710,875],["호두",5,1,2820,880],
  ["호두",6,1,2930,880],["호두",7,1,3040,885],["호두",8,0,3150,880],["호두",9,1,3260,875],["호두",10,1,3370,870],
  ["호두",11,0,3320,1010],["호두",13,0,2910,1060],["호두",14,0,2850,1110],["호두",15,0,2790,1160],
  ["호두",16,0,2730,1210],["호두",17,0,2880,1360],["호두",18,0,3020,1250],
].map(([zone, no, tarp, px, py]) => ({ zone, no, tarp: !!tarp, px, py, id: `${zone}${no}` }));

// 건물: 가운데 px,py / 가로·세로(px) / 회전(rad) / 높이(m) / 벽·지붕 색
const BUILDINGS = [
  // 관리동 줄(사진 분석): 북쪽 황토 찜질방 / 가운데 차콜 판벽 화장실·샤워동 / 남쪽 크림 사이딩 사무실·무인매점. 놀이창고는 decor.js에서 따로 짓는다
  ...[["jjim", .0, .23, "#c9733f", "#7d6a5a", 3.4], ["wc", .24, .795, "#2f3236", "#9aa0a6", 3.6], ["shop", .805, 1, "#ece4cf", "#a9aeb3", 3.4]].map(([id, t0, t1, wall, roof, h]) => {
    const A = [1898, 905], B = [2015, 1349], t = (t0 + t1) / 2; return { id, c: [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t], w: 90, d: 459 * (t1 - t0), rot: Math.atan2(117, 444), h, wall, roof, gable: true }; }),
  { id: "white", c: [2039, 816], w: 114, d: 156, rot: 0, h: 3.6, wall: "#2b2d30", roof: "#e9edf0", gable: true, side: "#2b2d30" },
  { id: "sink", c: [2262, 1032], w: 235, d: 64, rot: -.03, h: 3, wall: "#f4efe2", roof: "#b9bdc1", open: true },
  { id: "house", c: [2386, 895], w: 160, d: 175, rot: .02, h: 6.4, wall: "#8a4433", roof: "#e9e7e2", flat: true, rim: "#6b5f6e", solar: true },   // 붉은 벽돌 2층
  { id: "ware", c: [2037, 1586], w: 256, d: 223, rot: 0, h: 5, wall: "#dcd8cf", roof: "#a1a5aa", gable: true },
  { id: "shed2", c: [2110, 1725], w: 109, d: 61, rot: 0, h: 2.8, wall: "#e1ddd3", roof: "#9da1a5", gable: true },
];

// 시설 이름표: [px, py, 이름, 색, 높이, 안내]
const FACILITIES = [
  [1912, 955, "황토·편백 찜질방", "#b86a3c", 5, "주황빛 황토벽에 통나무 기둥 포치, 안은 편백 판재입니다. 저녁 10시까지 운영합니다."],
  [1945, 1080, "화장실", "#2f6fd6", 5, "차콜 판벽 건물. 매너타임(23:00~07:00)에는 야자매트 길로 이동해 주세요."],
  [1978, 1205, "샤워장", "#2f6fd6", 5, "에어컨·드라이기·탈수기가 있습니다. 저녁 10시까지 운영합니다."],
  [2012, 1325, "사무실·무인매점", "#2f4a35", 5, "무인매점은 24시간 열려 있습니다. 문의는 캠지기 문자로 남겨 주세요."],
  [1905, 815, "놀이창고(탁구·미니카·농구게임)", "#7a4fb5", 6, "반쯤 트인 철골 창고에 인조잔디를 깔았습니다. 탁구대, 미니카 트랙, 농구 게임기가 있고 저녁 9시까지 이용합니다."],
  [2262, 1032, "개수대·냉장고·세면대", "#2a8c8c", 4.5, "실내 개수대에 업소용 식기세척기와 사이트별 냉장고 칸이 있습니다. 물로 헹군 뒤 넣고, 일반 세제는 쓰지 마세요. 옆에 야외 세면대와 피크닉 파빌리온이 있습니다."],
  [1215, 984, "미니풋살장", "#3f8f3f", 2.5, "잔디 미니풋살장. 저녁 9시까지 이용할 수 있습니다."],
  [1345, 745, "계곡입구 ①", "#2c7fb8", 3, "홍시·사과 구역에서 물한계곡으로 내려가는 길. 야간에는 계곡 출입을 자제해 주세요."],
  [2200, 770, "계곡입구 ②", "#2c7fb8", 3, "관리동·호두 구역에서 물한계곡으로 내려가는 길. 야간에는 계곡 출입을 자제해 주세요."],
  [2386, 895, "부모님 객실", "#9a3b2c", 6, "안내도 표기 그대로 적었습니다."],
  [2450, 1420, "주차장", "#555", 2, "사이트당 1대 기본, 가족 추가 차량 1대까지 무료입니다."],
  [2128, 1228, "모래놀이터", "#c98a2c", 2, "사무실 앞. 흰 차광막 아래 모래놀이터와 빨간 지붕 벤치그네가 있습니다."],
  [1900, 1452, "분리수거장", "#6b685c", 3.2, "사과 14번 옆. 유리·플라스틱·캔·종이·비닐·일반 쓰레기를 나눠 버리고, 음식물은 초록 통에 따로 버려 주세요."],
  [2245, 1732, "흡연 구역", "#1f5f3a", 2.6, "가운데 출입구 왼쪽 나무 그늘. 캠핑장 안(사이트·텐트 근처)은 금연이니 이곳을 이용해 주세요. 꽁초는 재떨이에 버려 주세요."],
  [2280, 1775, "출입구", "#2b2a26", 2.5, "물한계곡로에서 들어오는 가운데 입구."],
  [2955, 1545, "출입구", "#2b2a26", 2.5, "물한계곡로에서 호두 구역으로 들어오는 입구."],
  [2262, 1150, "그네 나무", "#b86a3c", 14, "개수대·냉장고동 앞 큰 나무입니다. 나무판 줄그네가 있고 나무 아래에 라탄 등이 걸려 있습니다. 밤에 등이 켜지면 사진이 잘 나오는 곳입니다."],
  [1840, 893, "재 버리는 곳·화로대 세척장", "#7a6f64", 2.6, "사과밭과 놀이창고 사이. 다 탄 재는 철제 재통에 버리고, 화로대는 옆 세척장에서 솔로 닦아 주세요. 불씨가 남은 재는 물을 부은 뒤 버려 주세요."],
  [2510, 888, "재 버리는 곳·화로대 세척장", "#7a6f64", 2.6, "부모님 객실과 호두 3번 사이. 다 탄 재는 철제 재통에 버리고, 화로대는 옆 세척장에서 솔로 닦아 주세요. 불씨가 남은 재는 물을 부은 뒤 버려 주세요."],
];
const PLACE_NAMES = [[1500, 575, "물한계곡(초강천)"], [2930, 665, "수중보"], [1775, 900, "사과밭"], [2870, 1160, "호두나무"], [1150, 2000, "물한계곡로"], [520, 1500, "논"], [2900, 380, "과수원·밭"]];

// 지면 그림(사진 픽셀 좌표 다각형)
const GRAVEL = [
  [[240,760],[1400,735],[1420,1250],[1300,1250],[1150,1205],[1000,1160],[700,1050],[450,950],[290,895],[240,840]],
  [[1420,735],[1720,740],[1760,900],[1900,1000],[1905,1440],[1880,1800],[1490,1800],[1490,1440],[1440,1300],[1430,800]],
  [[1900,1000],[2050,960],[2150,1080],[2300,1120],[2560,1100],[2560,1300],[2300,1300],[2300,1820],[2240,1820],[2190,1380],[2050,1350],[1990,1380]],
  [[2520,820],[3420,790],[3500,860],[3430,1000],[3300,1080],[3150,1200],[3000,1370],[2900,1480],[2700,1470],[2600,1330],[2550,1300],[2500,1100]],
  [[1780,700],[2560,700],[2560,830],[2300,800],[1980,740],[1780,760]],
];
const STREAM = [[0,600],[600,585],[1200,575],[1900,580],[2600,595],[3200,630],[3500,560],[3800,430],[4096,250]];
const ROAD = [[-200,2240],[0,2200],[1000,2010],[2050,1905],[2600,1775],[2900,1610],[3300,1330],[3650,1080],[4096,730],[4300,560]];
// 사진 밖으로 이어지는 계곡·도로(둘레 산의 골짜기를 만드는 데 씀)
const STREAM_EXT = [[-12000,720],[-5000,670],[-1500,620],...STREAM,[4600,40],[6000,-520],[12000,-2600]];
const ROAD_EXT = [[-12000,2950],[-5000,2520],[-1500,2290],...ROAD,[5000,150],[6000,-300],[12000,-2300]];
const MATS = [[[1760,1186],[1820,1397]],[[1810,1362],[1890,1358],[1965,1352]],   // 사과 1번 매트에서 사무실·무인매점 쪽으로 갈라지는 매트
  [[1625,1520],[1650,1780]],[[1770,1520],[1800,1790]],[[2560,935],[2900,925],[3400,890]],[[2910,1020],[2670,1240]],[[3070,1200],[2820,1390]],[[1560,872],[1640,858],[1700,848],[1760,852],[1815,875],[1838,890]]];   // 마지막: 사과 4번 앞 → 재 버리는 곳(사과밭 가장자리)

/* ---------------- 장면 ---------------- */
const host = document.getElementById("three");
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
host.appendChild(renderer.domElement);
const labels = new CSS2DRenderer();
labels.domElement.className = "b3-labels";
host.appendChild(labels.domElement);

const scene = new THREE.Scene();
const skyTex = (stops) => { const c = document.createElement("canvas"); c.width = 2; c.height = 256; const g = c.getContext("2d");
  const gr = g.createLinearGradient(0, 0, 0, 256); stops.forEach(([o, col]) => gr.addColorStop(o, col)); g.fillStyle = gr; g.fillRect(0, 0, 2, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const DAY = { bg: skyTex([[0, "#3f86d0"], [.35, "#79afe0"], [.62, "#b5d3ea"], [1, "#e2ecef"]]), fog: "#c6d6df" };
const NIGHT = { bg: skyTex([[0, "#060b1c"], [.6, "#14213d"], [1, "#2a3350"]]), fog: "#141d33" };
scene.background = DAY.bg;
scene.fog = new THREE.FogExp2(DAY.fog, .00042);

const camera = new THREE.PerspectiveCamera(40, 1, 1, 6000);
const controls = new OrbitControls(camera, renderer.domElement);
// 지도처럼: 한 손가락(왼쪽 버튼)으로 끌면 이동, 두 손가락(오른쪽 버튼)으로 돌리고 벌려 확대. 관성으로 부드럽게 멈춘다.
controls.enableDamping = true; controls.dampingFactor = .075;
controls.mouseButtons = { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE };
controls.touches = { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_ROTATE };
controls.zoomToCursor = true;          // 손가락·마우스가 있는 곳을 향해 확대
controls.zoomSpeed = .9; controls.rotateSpeed = .55; controls.panSpeed = 1;
controls.maxPolarAngle = 1.36; controls.minPolarAngle = .12;
controls.minDistance = 12;
controls.maxDistance = 900;
controls.screenSpacePanning = false;
controls.keyPanSpeed = 18; controls.listenToKeyEvents(window);   // 방향키로도 이동
const HOME_WIDE = { pos: new THREE.Vector3(-8, 185, 215), tgt: new THREE.Vector3(-10, 0, -22) };
const HOME_NARROW = { pos: new THREE.Vector3(-230, 430, -22), tgt: new THREE.Vector3(-10, 0, -22) };   // 휴대폰 세로: 서쪽 위에서 내려다봐 긴 캠핑장이 세로로 보이게
const home = () => (host.clientWidth < 640 ? HOME_NARROW : HOME_WIDE);
camera.position.copy(home().pos); controls.target.copy(home().tgt);

const hemi = new THREE.HemisphereLight("#eef5ff", "#8fa36c", 1.25);
scene.add(hemi);
const sun = new THREE.DirectionalLight("#fff0d2", 2.3);
sun.position.set(-220, 170, 60);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
Object.assign(sun.shadow.camera, { left: -240, right: 240, top: 170, bottom: -170, near: 10, far: 600 });
sun.shadow.bias = -0.0008; sun.shadow.normalBias = .4; sun.shadow.radius = 3;
scene.add(sun);

/* ---------------- 지면 ---------------- */
const poly = (g, pts, s) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x * s, y * s) : g.moveTo(x * s, y * s)); g.closePath(); };
const line = (g, pts, s) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x * s, y * s) : g.moveTo(x * s, y * s)); };
// 계절별 땅 색: 봄(물 댄 논·연두), 여름(짙은 초록), 가을(황금 논·마른 풀), 겨울(눈 덮임)
const GROUND = {
  spring: { base: "#a6c97a", far: "#b9d68a", paddy: "#9fbcc6", veg: "#7a5e40", forest: "#6f9a52", field: "#c4d47c", gravel: "#e2d3b4", lawn: "#b9d07c", garden: "#8fbf5a", orchard: "#a8cf74" },
  summer: { base: "#8fb85e", far: "#a1c46e", paddy: "#6fa63c", veg: "#8b6e4e", forest: "#3f6e32", field: "#a9bd5c", gravel: "#e2d3b4", lawn: "#a9b86a", garden: "#5f8f3c", orchard: "#7fa84a" },
  fall:   { base: "#a9b56a", far: "#c2b46a", paddy: "#d4b04f", veg: "#8b6e4e", forest: "#8f7a3e", field: "#c9b25e", gravel: "#e2d3b4", lawn: "#b8b070", garden: "#8a8a4a", orchard: "#a7a35a" },
  winter: { base: "#e9edef", far: "#eef1f2", paddy: "#e3e7e9", veg: "#dde1e3", forest: "#c9d3cf", field: "#e8ebec", gravel: "#f5f5f3", lawn: "#eaeded", garden: "#e4e8e9", orchard: "#edf0f1" },
};
function drawGround(season = "summer") {
  const G = GROUND[season === "halloween" ? "fall" : season] || GROUND.summer;
  const s = .5, c = document.createElement("canvas"); c.width = IMG_W * s; c.height = IMG_H * s;
  const g = c.getContext("2d");
  g.fillStyle = G.base; g.fillRect(0, 0, c.width, c.height);
  // 계곡 건너 과수원·밭
  g.fillStyle = G.far; poly(g, [[0,0],[4096,0],[4096,240],[3800,400],[3500,520],[3200,580],[2600,545],[0,555]], s); g.fill();
  g.strokeStyle = "rgba(70,110,50,.35)"; g.lineWidth = 3;
  for (let y = 40; y < 520; y += 34) { g.beginPath(); g.moveTo(0, y * s); g.lineTo(4096 * s, (y - 60) * s); g.stroke(); }
  g.strokeStyle = "#d8cfb4"; g.lineWidth = 16 * s; line(g, [[0,470],[800,450],[1500,470],[2300,455],[2900,420],[3500,330],[4096,150]], s); g.stroke();
  // 논(서쪽)
  g.fillStyle = G.paddy; poly(g, [[0,880],[300,900],[700,1060],[1000,1200],[1150,1280],[1150,1820],[1000,2010],[0,2200]], s); g.fill();
  g.strokeStyle = "rgba(60,100,30,.25)"; g.lineWidth = 2;
  for (let k = 0; k < 60; k++) { g.beginPath(); g.moveTo(0, (900 + k * 24) * s); g.lineTo(1150 * s, (1250 + k * 24) * s); g.stroke(); }
  g.strokeStyle = "#c9d68f"; g.lineWidth = 10 * s; line(g, [[0,1250],[380,1330],[700,1290],[1000,1420],[1150,1500]], s); g.stroke();
  // 텃밭
  g.fillStyle = G.veg; poly(g, [[1150,1250],[1430,1300],[1480,1800],[1180,1800]], s); g.fill();
  g.strokeStyle = "#3f5f2e"; g.lineWidth = 14 * s;
  for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo((1200 + k * 45) * s, 1310 * s); g.lineTo((1240 + k * 45) * s, 1780 * s); g.stroke(); }
  // 남쪽 숲·길 아래 밭
  g.fillStyle = G.forest; poly(g, [[0,2304],[0,2200],[1000,2010],[2050,1905],[2600,1775],[2900,1610],[3300,1330],[3650,1080],[4096,730],[4096,2304]], s); g.fill();
  g.fillStyle = G.field; poly(g, [[2330,1560],[2640,1520],[2760,1560],[2700,1760],[2330,1800]], s); g.fill();
  // 자갈 구역
  g.fillStyle = G.gravel; GRAVEL.forEach(p => { poly(g, p, s); g.fill(); });
  g.fillStyle = "rgba(255,255,255,.08)"; for (let k = 0; k < 2500; k++) { g.fillRect(Math.random() * c.width, Math.random() * c.height, 2, 2); }
  // 사과밭 풀밭
  g.fillStyle = G.orchard; poly(g, [[1690,800],[1880,805],[1890,1100],[1715,1105]], s); g.fill();
  // 주차장 잔디
  g.fillStyle = G.lawn; poly(g, [[2300,1300],[2600,1300],[2620,1520],[2300,1555]], s); g.fill();
  // 둥근 화단(호두)
  g.fillStyle = G.garden; poly(g, [[2680,1010],[2860,1000],[2800,1150],[2690,1140]], s); g.fill();
  g.fillStyle = "#e88aa0"; for (let k = 0; k < 40; k++) { g.beginPath(); g.arc((2700 + Math.random() * 120) * s, (1020 + Math.random() * 110) * s, 4, 0, 7); g.fill(); }
  // 야자매트 길
  g.strokeStyle = "#cf9452"; g.lineWidth = 12 * s; g.lineCap = "round"; MATS.forEach(m => { line(g, m, s); g.stroke(); });
  // 길(가운데 진입로·호두 경사로)
  g.strokeStyle = "#cfc6b0"; g.lineWidth = 46 * s; line(g, [[2270,1300],[2275,1780],[2300,1900]], s); g.stroke();
  g.lineWidth = 60 * s; line(g, [[3130,1140],[3330,1290]], s); g.stroke(); line(g, [[2900,1480],[2960,1600]], s); g.stroke();
  // 계곡: 돌 많은 둔치 + 물
  g.lineJoin = "round";
  g.strokeStyle = "#b3ab95"; g.lineWidth = 150 * s; line(g, STREAM, s); g.stroke();
  g.strokeStyle = "#5f97b8"; g.lineWidth = 70 * s; line(g, STREAM, s); g.stroke();
  g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 3; g.setLineDash([18, 26]); line(g, STREAM.map(([x, y]) => [x, y - 10]), s); g.stroke(); g.setLineDash([]);
  // 도로
  g.strokeStyle = "#6d7173"; g.lineWidth = 78 * s; line(g, ROAD, s); g.stroke();
  g.strokeStyle = "#f2c14a"; g.lineWidth = 3; g.setLineDash([]); line(g, ROAD, s); g.stroke();
  g.strokeStyle = "rgba(255,255,255,.8)"; g.lineWidth = 2; line(g, ROAD.map(([x, y]) => [x, y - 34]), s); g.stroke(); line(g, ROAD.map(([x, y]) => [x, y + 34]), s); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
let groundTex = drawGround("summer");
const groundTexs = { summer: groundTex };
const photoTex = new THREE.TextureLoader().load("assets/aerial_top.jpg", t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; });
const [gcx, gcz] = P(IMG_W / 2, IMG_H / 2);
const groundMat = new THREE.MeshLambertMaterial({ map: groundTex });
// 땅 사진판: 개울 쪽은 둔치 비탈을 따라 내려간다
const SWB = STREAM_EXT.map(p => P(p[0], p[1])), BY = (x, z) => bankY(SWB, x, z);
const groundGeo = new THREE.PlaneGeometry(IMG_W / PPM, IMG_H / PPM, Math.round(IMG_W / PPM), Math.round(IMG_H / PPM)); groundGeo.rotateX(-Math.PI / 2);
{ const gp = groundGeo.attributes.position; for (let i = 0; i < gp.count; i++) gp.setY(i, BY(gp.getX(i) + gcx, gp.getZ(i) + gcz)); groundGeo.computeVertexNormals(); }
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.position.set(gcx, 0, gcz); ground.receiveShadow = true; scene.add(ground);
// 둘레 산·숲·사진 밖 도로
const terrain = buildTerrain({ scene, P, STREAM_EXT, ROAD_EXT, PPM, IMG_W, IMG_H, mountains: false });   // 사용자 요청으로 둘레 산은 끔(true로 바꾸면 다시 나옴)

/* ---------------- 나무(인스턴스) ---------------- */
let persimmons, treeGroups, appleFruit; const TREE_BASE = [[], [], [], [], [], []];
const trees = [];   // [px, py, 크기, 종류]  종류: 0 둥근 1 기둥형 2 과수
const addRow = (pts, step, size, kind, jitter = 6) => {
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], L = Math.hypot(x1 - x0, y1 - y0);
    for (let d = 0; d < L; d += step) trees.push([x0 + (x1 - x0) * d / L + (Math.random() - .5) * jitter, y0 + (y1 - y0) * d / L + (Math.random() - .5) * jitter, size * (.85 + Math.random() * .3), kind]);
  }
};
const inPoly = (x, y, p) => { let o = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, yi] = p[i], [xj, yj] = p[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) o = !o; } return o; };
const scatter = (p, n, size, kind) => { const xs = p.map(q => q[0]), ys = p.map(q => q[1]); let k = 0, guard = 0;
  while (k < n && guard++ < n * 30) { const x = Math.min(...xs) + Math.random() * (Math.max(...xs) - Math.min(...xs)), y = Math.min(...ys) + Math.random() * (Math.max(...ys) - Math.min(...ys)); if (inPoly(x, y, p)) { trees.push([x, y, size * (.7 + Math.random() * .6), kind]); k++; } } };
addRow(STREAM.slice(0, 6).map(([x, y]) => [x, y + 95]).filter(([x]) => x > 150), 42, 1.25, 0, 18);
addRow([[3200, 720], [3500, 650], [3800, 520]], 45, 1.2, 0, 20);
addRow(STREAM.map(([x, y]) => [x, y - 90]), 70, 1.1, 0, 20);
addRow([[300, 905], [700, 1035], [1000, 1155], [1150, 1215]], 38, 1.05, 0, 8);
addRow([[1415, 760], [1440, 950], [1485, 1150], [1560, 1350], [1615, 1480]], 30, 1.15, 0, 10);   // 사과 6~10 왼쪽 나무줄(항공사진처럼 비스듬함)
addRow([[330, 850], [1250, 850]], 125, .75, 5, 4);   // 홍시 줄 사이 감나무(가을에 주황 감)
addRow([[2232, 1330], [2236, 1780]], 45, .8, 5, 4); addRow([[1450, 1010], [1590, 1380]], 60, .7, 5, 4);
SITES.forEach(s => trees.push([s.px + 41, s.py - 36, .5, 2]));   // 사이트마다 어린 과수(사진: 키 2~4m)
addRow([[2620, 930], [3000, 925]], 48, .45, 2, 4);
addRow([[1610, 1500], [1640, 1790]], 60, .5, 2, 3); addRow([[1765, 1500], [1795, 1790]], 60, .5, 2, 3);
addRow([[1900, 1440], [1880, 1800]], 40, 1, 0, 8);
[[2120,1150,1.7],[2460,1210,1.7],[2420,1060,1.5],[2150,880,1.5],[2250,860,1.6],[2500,990,1.4],[3100,975,1.7],[3070,1065,1.3],[2520,1180,1.2]]
  .forEach(([x, y, s]) => trees.push([x, y, s, 0]));
// 사과밭(사과 3번과 관리동 사이)
for (let y = 830; y <= 1090; y += 38) for (let x = 1695 + Math.max(0, (y - 950) * .1); x <= (y < 880 ? 1812 : 1870); x += 38) trees.push([x + (Math.random() - .5) * 6, y + (Math.random() - .5) * 6, .62, 3]);
// 호두나무(호두 13~16 줄)
[[2955,1050],[2895,1100],[2835,1150],[2775,1200],[2715,1250],[2960,1110],[2830,1215]].forEach(([x, y]) => trees.push([x, y, 1.05, 4]));
[[2950,1020],[3000,1110],[2920,1200],[3020,1300],[3100,1180],[2860,1290],[2780,1260],[3180,1120],[3250,1050],[2650,1180],[2720,1320],[2960,1430]].forEach(([x, y]) => trees.push([x, y, .5, 2]));
scatter([[0,2304],[0,2260],[1000,2080],[2050,1975],[2600,1850],[2900,1690],[3300,1410],[3650,1160],[4096,810],[4096,2304]], 520, 1.5, 0);
scatter([[0,60],[4096,0],[4096,160],[3500,460],[2600,500],[0,500]], 380, .55, 2);
scatter([[300,1260],[1100,1330],[1150,1700],[700,1600],[300,1450]], 40, .8, 0);
// 야자매트 길 위 나무 비우기(사과 4번 → 재 버리는 곳)
{ const L = MATS[MATS.length - 1], dSeg = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - a[0] - u * dx, y - a[1] - u * dy); };
  for (let i = trees.length - 1; i >= 0; i--) if (L.slice(1).some((b, k) => dSeg(trees[i][0], trees[i][1], L[k], b) < 22)) trees.splice(i, 1); }
// 관리동 줄(찜질방이 놀이창고 쪽으로 늘어남) 자리의 나무 비우기
for (let i = trees.length - 1; i >= 0; i--) { const [x, y] = trees[i], u = (y - 905) / 444; if (u > -.05 && u < 1 && Math.abs(x - (1898 + 117 * u)) < 62) trees.splice(i, 1); }
// 시설 자리 비우기: 재 버리는 곳·화로대 세척장 두 곳, 모래놀이터
for (const [cx, cy, r] of [[1840, 893, 30], [2510, 888, 30], [2245, 1732, 18], [2128, 1228, 40], [1900, 1452, 40]]) for (let i = trees.length - 1; i >= 0; i--) if (Math.hypot(trees[i][0] - cx, trees[i][1] - cy) < r) trees.splice(i, 1);
{
  // 줄기: 아래가 굵고 위에서 두 갈래로 갈라지는 가지
  const trunkG = mergeGeometries([new THREE.CylinderGeometry(.2, .36, 2.6, 6).translate(0, 1.3, 0),
    new THREE.CylinderGeometry(.07, .14, 1.5, 5).rotateZ(.55).translate(.42, 2.9, 0), new THREE.CylinderGeometry(.07, .14, 1.4, 5).rotateZ(-.6).rotateY(2).translate(-.25, 2.85, .3)]);
  // 잎뭉치: 덩어리 여러 개를 겹치고, 아래는 어둡게·위는 밝게(햇빛) 칠한다
  const shade = (g, y0, y1) => { g = g.toNonIndexed(); const pos = g.attributes.position, c = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) { const k = Math.min(1, Math.max(0, (pos.getY(i) - y0) / (y1 - y0))), v = .62 + k * .5 + (Math.sin(i * 12.9898) * .5 + .5) * .08; c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = v; }
    g.setAttribute("color", new THREE.BufferAttribute(c, 3)); g.deleteAttribute("uv"); return g; };
  const blob = (r, x, y, z, sy = .85) => new THREE.IcosahedronGeometry(r, 1).scale(1, sy, 1).translate(x, y, z);
  const roundG = shade(mergeGeometries([blob(1.75, 0, 3.7, 0), blob(1.3, 1.1, 3.3, .4), blob(1.25, -1.05, 3.4, -.35), blob(1.2, .2, 3.2, -1.1), blob(1.15, -.3, 3.3, 1.05), blob(1.2, .15, 4.7, .1)]), 2.2, 5.6);
  const colG = shade(mergeGeometries([new THREE.ConeGeometry(1.65, 3.2, 7).translate(0, 3.4, 0), new THREE.ConeGeometry(1.3, 2.8, 7).translate(0, 4.9, 0), new THREE.ConeGeometry(.85, 2.2, 7).translate(0, 6.4, 0)]), 2, 7.4);
  const fruitG = shade(mergeGeometries([blob(1.6, 0, 3.4, 0, .75), blob(1.15, 1.05, 3.2, .3, .7), blob(1.1, -1, 3.25, -.3, .7), blob(1.05, .1, 3.1, -1, .7), blob(1.05, -.2, 3.15, 1, .7)]), 2.4, 4.8);
  const trunk = new THREE.InstancedMesh(trunkG, new THREE.MeshLambertMaterial({ color: "#6a4e37" }), trees.length);
  const crownMat = new THREE.MeshLambertMaterial({ flatShading: true, vertexColors: true });
  const groups = [roundG, colG, fruitG, fruitG, roundG, fruitG].map(g => new THREE.InstancedMesh(g, crownMat, trees.length));
  const counts = [0, 0, 0, 0, 0, 0], m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3(), col = new THREE.Color();
  const pal = [["#4f8a3c", "#5d9a45", "#457d36", "#6aa34e"], ["#3f7537", "#4a8340"], ["#6f9e45", "#7aa84e", "#86b157"], ["#5f9a3e", "#6aa646"], ["#7da94f", "#8bb45a", "#73a048"], ["#4f8f3a", "#5a9a42"]];
  trees.forEach(([px, py, s, kind], i) => {
    const [x, z] = P(px, py); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.random() * 6.28);
    sc.set(s, s * (kind === 1 ? 1.1 : 1), s); p.set(x, BY(x, z), z); m.compose(p, q, sc);
    trunk.setMatrixAt(i, m); TREE_BASE[kind].push(m.clone());
    const inst = groups[kind]; inst.setMatrixAt(counts[kind], m); col.set(pal[kind][Math.floor(Math.random() * pal[kind].length)]); inst.setColorAt(counts[kind], col); counts[kind]++;
  });
  // 사과 열매
  const apples = trees.filter(t => t[3] === 3), fruit = new THREE.InstancedMesh(new THREE.SphereGeometry(.16, 6, 5), new THREE.MeshLambertMaterial({ color: "#d8282a" }), apples.length * 7);
  let nf = 0; apples.forEach(([px, py, s]) => { const [x, z] = P(px, py); for (let k = 0; k < 7; k++) { const a = Math.random() * 6.28, h = 2.7 + Math.random() * 1.4; p.set(x + Math.cos(a) * 1.75 * s, h * s + .6 + BY(x, z), z + Math.sin(a) * 1.75 * s); m.compose(p, q.identity(), sc.set(1, 1, 1)); fruit.setMatrixAt(nf++, m); } });
  scene.add(fruit); appleFruit = fruit;
  // 감(가을·할로윈·첫눈에만)
  const kaki = trees.filter(t => t[3] === 5); persimmons = new THREE.InstancedMesh(new THREE.SphereGeometry(.17, 6, 5), new THREE.MeshLambertMaterial({ color: "#f08a1c" }), kaki.length * 14);
  let nk = 0; kaki.forEach(([px, py, s]) => { const [x, z] = P(px, py); for (let k = 0; k < 14; k++) { const a = Math.random() * 6.28, h = 2.7 + Math.random() * 1.4; p.set(x + Math.cos(a) * 1.75 * s, h * s + .4 + BY(x, z), z + Math.sin(a) * 1.75 * s); m.compose(p, q.identity(), sc.set(1, 1, 1)); persimmons.setMatrixAt(nk++, m); } });
  persimmons.visible = false; scene.add(persimmons); treeGroups = groups;
  groups.forEach((g, k) => { g.count = counts[k]; g.castShadow = true; if (g.instanceColor) g.instanceColor.needsUpdate = true; scene.add(g); });
  trunk.castShadow = true; scene.add(trunk);
}

/* ---------------- 건물 ---------------- */
const nightGlow = [], ROOFS = [];
// 금속 골지붕 무늬(물매 방향 골) — 색은 재질 색이 정하고 무늬는 밝기만 바꾼다
const ribTex = (() => { const c = document.createElement("canvas"); c.width = 8; c.height = 64; const g = c.getContext("2d"); g.fillStyle = "#ffffff"; g.fillRect(0, 0, 8, 64);
  g.fillStyle = "#c9cdd1"; g.fillRect(0, 0, 8, 10); g.fillStyle = "#e6e8ea"; g.fillRect(0, 10, 8, 6); g.fillStyle = "#f4f5f6"; g.fillRect(0, 54, 8, 10);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; })();
function gableRoof(w, d, rise, color, ribs = true) {
  const sh = new THREE.Shape(); sh.moveTo(-w / 2 - .4, 0); sh.lineTo(0, rise); sh.lineTo(w / 2 + .4, 0); sh.lineTo(w / 2 + .4, -.18); sh.lineTo(0, rise - .18); sh.lineTo(-w / 2 - .4, -.18); sh.lineTo(-w / 2 - .4, 0);
  const g = new THREE.ExtrudeGeometry(sh, { depth: d + .8, bevelEnabled: false }); g.translate(0, 0, -(d + .8) / 2);
  const mesh = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color, map: ribs ? ribTex : null })); if (ribs) { mesh.material.map = ribTex.clone(); mesh.material.map.repeat.set(1, 1.8); mesh.material.map.needsUpdate = true; }
  mesh.castShadow = true; mesh.receiveShadow = true;
  const cap = new THREE.Mesh(new THREE.BoxGeometry(.32, .14, d + .85), new THREE.MeshLambertMaterial({ color: "#8d9296" })); cap.position.y = rise + .02; mesh.add(cap);   // 용마루
  return mesh;
}
// 벽 판재 무늬 + 아래쪽 걸레받이
const wallCanvas = (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"); g.fillStyle = "#ffffff"; g.fillRect(0, 0, 128, 128);
  for (let x = 0; x < 128; x += 16) { g.fillStyle = "rgba(0,0,0,.10)"; g.fillRect(x, 0, 1.5, 128); g.fillStyle = "rgba(255,255,255,.5)"; g.fillRect(x + 2, 0, 1, 128); }
  g.fillStyle = "rgba(0,0,0,.28)"; g.fillRect(0, 118, 128, 10); return c; })();
const wallMat = (color, len) => { const t = new THREE.CanvasTexture(wallCanvas); t.wrapS = THREE.RepeatWrapping; t.repeat.set(Math.max(1, len / 2), 1); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshLambertMaterial({ color, map: t }); };
const glassMat = new THREE.MeshLambertMaterial({ color: "#2e3b46" }), frameMat = new THREE.MeshLambertMaterial({ color: "#eceae4" }), doorMat = new THREE.MeshLambertMaterial({ color: "#5a4332" }), slabMat = new THREE.MeshLambertMaterial({ color: "#a7a49c" });
const winGlow = new THREE.MeshBasicMaterial({ color: "#ffd88a", transparent: true, opacity: 0, depthWrite: false }); nightGlow.push(winGlow);
BUILDINGS.forEach(b => {
  const [x, z] = P(...b.c), w = b.w / PPM, d = b.d / PPM, grp = new THREE.Group();
  grp.position.set(x, 0, z); grp.rotation.y = b.rot || 0;
  if (b.open) {   // 개수대: 기둥 + 지붕 + 싱크대
    for (const sx of [-1, 1]) for (const k of [-.5, -.17, .17, .5]) { const post = new THREE.Mesh(new THREE.BoxGeometry(.25, b.h, .25), new THREE.MeshLambertMaterial({ color: "#8a8f94" })); post.position.set(k * w * .96, b.h / 2, sx * d * .45); grp.add(post); }
    const sink = new THREE.Mesh(new THREE.BoxGeometry(w * .8, .9, 1.2), new THREE.MeshLambertMaterial({ color: "#c9ced2" })); sink.position.y = .45; sink.castShadow = true; grp.add(sink);
    const roof = gableRoof(d, w, 1, b.roof); roof.rotation.y = Math.PI / 2; roof.position.y = b.h; grp.add(roof); ROOFS.push(roof);
  } else {
    const top = new THREE.MeshLambertMaterial({ color: b.wall });
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, b.h, d), [wallMat(b.side || b.wall, d), wallMat(b.wall, d), top, top, wallMat(b.wall, w), wallMat(b.wall, w)]);
    body.position.y = b.h / 2; body.castShadow = body.receiveShadow = true; grp.add(body);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(w + 1.2, .16, d + 1.2), slabMat); slab.position.y = .08; slab.receiveShadow = true; grp.add(slab);
    // 긴 벽 양쪽에 창문, 바깥쪽 긴 벽엔 문(밤엔 창에 불빛)
    const along = d >= w, L = along ? d : w, half = (along ? w : d) / 2, n = Math.max(1, Math.floor(L / 3.6));
    for (const side of [1, -1]) for (let k = 0; k < n; k++) {
      const u = (k + .5) / n * L - L / 2, isDoor = side === 1 && (k === Math.floor(n / 2) || (n > 5 && k === 0)), ww = isDoor ? 1.1 : 1.3, hh = isDoor ? 2.2 : 1.0, yy = isDoor ? 1.1 : Math.min(b.h - .9, 1.75);
      const place = o => { if (along) { o.position.set(side * (half + .03), yy, u); o.rotation.y = side * Math.PI / 2; } else { o.position.set(u, yy, side * (half + .03)); o.rotation.y = side > 0 ? 0 : Math.PI; } grp.add(o); return o; };
      place(new THREE.Mesh(new THREE.BoxGeometry(ww + .16, hh + .16, .05), frameMat));
      const pane = place(new THREE.Mesh(new THREE.BoxGeometry(ww, hh, .08), isDoor ? doorMat : glassMat));
      if (!isDoor) { const gl = place(new THREE.Mesh(new THREE.PlaneGeometry(ww, hh), winGlow)); gl.translateZ(.06); }
      if (b.h > 5.5 && !isDoor) { const up = place(new THREE.Mesh(new THREE.BoxGeometry(ww, hh, .08), glassMat)); up.position.y += 2.8; const ug = place(new THREE.Mesh(new THREE.PlaneGeometry(ww, hh), winGlow)); ug.position.y += 2.8; ug.translateZ(.06); }
    }
    if (b.flat) {
      const rim = new THREE.Mesh(new THREE.BoxGeometry(w + .6, .7, d + .6), new THREE.MeshLambertMaterial({ color: b.rim })); rim.position.y = b.h + .1; grp.add(rim);
      const top = new THREE.Mesh(new THREE.BoxGeometry(w - .6, .3, d - .6), new THREE.MeshLambertMaterial({ color: b.roof })); top.position.y = b.h + .4; grp.add(top); ROOFS.push(top);
      if (b.solar) { const pv = new THREE.Mesh(new THREE.BoxGeometry(w * .45, .2, d * .3), new THREE.MeshLambertMaterial({ color: "#1f3a6b" })); pv.position.set(-w * .15, b.h + .75, -d * .2); pv.rotation.x = -.25; grp.add(pv); }
    } else {
      const along = d >= w, roof = gableRoof(along ? w : d, along ? d : w, Math.min(w, d) * .18, b.roof);
      if (!along) roof.rotation.y = Math.PI / 2;
      roof.position.y = b.h; grp.add(roof); ROOFS.push(roof);
    }
  }
  scene.add(grp);
});

// 미니풋살장(잔디 + 골대)
{
  const [x, z] = P(1215, 984), L = 215 / PPM, W = 110 / PPM;
  const c = document.createElement("canvas"); c.width = 430; c.height = 220; const g = c.getContext("2d");
  for (let k = 0; k < 10; k++) { g.fillStyle = k % 2 ? "#4aa04a" : "#56ad52"; g.fillRect(k * 43, 0, 43, 220); }
  g.strokeStyle = "#fff"; g.lineWidth = 4; g.strokeRect(6, 6, 418, 208); g.beginPath(); g.moveTo(215, 6); g.lineTo(215, 214); g.stroke(); g.beginPath(); g.arc(215, 110, 32, 0, 7); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const f = new THREE.Mesh(new THREE.PlaneGeometry(L, W), new THREE.MeshLambertMaterial({ map: t }));
  f.rotation.x = -Math.PI / 2; f.rotation.z = -.29; f.position.set(x, .06, z); f.receiveShadow = true; scene.add(f);
  for (const sx of [-1, 1]) {
    const goal = new THREE.Mesh(new THREE.BoxGeometry(.2, 1.6, 3.2), new THREE.MeshLambertMaterial({ color: "#ffffff" }));
    goal.position.set(x + Math.cos(.29) * sx * L / 2, .8, z + Math.sin(.29) * sx * L / 2); goal.rotation.y = -.29; goal.castShadow = true; scene.add(goal);
  }
}

/* ---------------- 사이트(타프·텐트·이름표) ---------------- */
const el = (cls, html, attrs = {}) => { const e = document.createElement("div"); e.className = cls; e.innerHTML = html; Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v)); return e; };
const tarpMat = new THREE.MeshLambertMaterial({ color: "#e3d6b8", side: THREE.DoubleSide });
const poleMat = new THREE.MeshLambertMaterial({ color: "#1e1f21" });
const tentCols = ["#5c6f86", "#6e7d5c", "#8a6a54", "#4f5b66", "#b7a27a"];
function makeTarp() {   // 약 6×6m 고정 타프(하얀 박공 지붕)
  const w = 5.4, d = 6.2; const g = new THREE.Group();
  // 사진: 검은 철파이프 A자 프레임 + 바닥 사각 틀 + 샌드 캔버스 박공 지붕(약 6×5m, 높이 3m)
  const pipe = (a, b) => { const v = new THREE.Vector3().subVectors(b, a), L = v.length(); const m = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, L, 6), poleMat); m.position.copy(a).add(b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()); m.castShadow = true; g.add(m); };
  const V = (x, y, z) => new THREE.Vector3(x, y, z), top = 3.1;
  for (const sz of [-1, 1]) { pipe(V(-w / 2 - .4, 0, sz * d / 2), V(0, top + .3, sz * d / 2)); pipe(V(w / 2 + .4, 0, sz * d / 2), V(0, top + .3, sz * d / 2)); pipe(V(-w / 2 - .4, .05, sz * d / 2), V(w / 2 + .4, .05, sz * d / 2)); }
  for (const sx of [-1, 1]) pipe(V(sx * (w / 2 + .4), .05, -d / 2), V(sx * (w / 2 + .4), .05, d / 2));
  pipe(V(0, top + .3, -d / 2), V(0, top + .3, d / 2));
  const roof = gableRoof(w - .4, d, 1.1, "#e3d6b8", false); roof.material = tarpMat; roof.children.forEach(c => (c.visible = false)); roof.position.y = top - .9; g.add(roof);
  return g;
}
function makeTent(color) {   // 손님 텐트 느낌(돔)
  const g = new THREE.Group();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.8, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color, flatShading: true }));
  dome.scale.set(1.2, .9, 1); dome.castShadow = true; g.add(dome);
  return g;
}
const siteObjs = new Map();
const postMat = new THREE.MeshLambertMaterial({ color: "#4a3426" }), plateMat = new THREE.MeshLambertMaterial({ color: "#f4f4f0" }), elecMat = new THREE.MeshLambertMaterial({ color: "#c62828" });
const lanterns = [];
const gravelMat = (() => { const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d"); g.fillStyle = "#b4b0a6"; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 2600; k++) { g.fillStyle = ["#d2cec4", "#9c988e", "#c3bfb4", "#8a867c", "#e0dcd2", "#a9a59a"][k % 6]; g.beginPath(); g.ellipse(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 2.6, 1 + Math.random() * 2, Math.random() * 3, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); return new THREE.MeshLambertMaterial({ map: t }); })();
const glowTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(255,220,150,1)"); r.addColorStop(.3, "rgba(255,180,90,.55)"); r.addColorStop(1, "rgba(255,160,60,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const PITCH = new Set(SITES.filter((s, i) => !s.tarp && i % 3 === 1).slice(0, 4).map(s => s.id));   // life.js가 텐트 치는 장면을 놓는 빈 사이트
SITES.forEach((s, i) => {
  const [x, z] = P(s.px, s.py), grp = new THREE.Group(); grp.position.set(x, 0, z); grp.userData.siteId = s.id;
  const zc = ZONES[s.zone].color;
  // 사진: 사이트 바닥은 회색 파쇄석. 구역 색은 가장자리 띠로만 표시
  const gravel = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.7, .08, 28), gravelMat); gravel.position.y = .04; gravel.receiveShadow = true; grp.add(gravel);
  const pad = new THREE.Mesh(new THREE.RingGeometry(3.55, 3.8, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: zc, transparent: true, opacity: .8 }));
  pad.position.y = .09; grp.add(pad);
  if (s.tarp) grp.add(makeTarp());
  let tent = null;
  if (!s.tarp && !PITCH.has(s.id)) { tent = makeStylishTent(i * 7 % 5 + (i > 20 ? 1 : 0)); tent.position.set(.3, 0, -1.2); grp.add(tent); }
  // 사진: 짙은 갈색 나무 말뚝 + 흰 번호판, 옆에 빨간 전기 분전 기둥
  const post = new THREE.Mesh(new THREE.BoxGeometry(.14, .9, .14), postMat); post.position.set(-3.2, .45, 3); grp.add(post);
  const plate = new THREE.Mesh(new THREE.BoxGeometry(.3, .22, .03), plateMat); plate.position.set(-3.2, .78, 3.08); grp.add(plate);
  const elec = new THREE.Mesh(new THREE.BoxGeometry(.28, 1.1, .2), elecMat); elec.position.set(-3.9, .55, 3.2); elec.castShadow = true; grp.add(elec);
  const lamp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  lamp.scale.set(5.5, 5.5, 1); lamp.position.set(-1, 1.8, 1); grp.add(lamp); lanterns.push(lamp.material);
  const tag = el(`site${s.tarp ? " tarp" : ""}`, `${s.no}`, { title: `${s.zone} ${s.no}번`, style: `--c:${zc}`, role: "button", tabindex: "0", "data-site": s.id });
  const o = new CSS2DObject(tag); o.position.set(0, s.tarp ? 4.6 : 3.2, 0); grp.add(o);
  scene.add(grp); siteObjs.set(s.id, { s, grp, tag, pad, tent });
});

// 시설·구역·지명 이름표
const facTags = [];
FACILITIES.forEach(([px, py, name, color, h, info], i) => {
  const [x, z] = P(px, py);
  const tag = el(`fac${h <= 2.5 ? " small" : ""}`, name, { style: `--c:${color}`, role: "button", tabindex: "0", "data-fac": i });
  const o = new CSS2DObject(tag); o.position.set(x, h + 2, z); scene.add(o); facTags.push(tag);
});
Object.entries(ZONES).forEach(([name, zd]) => {
  const [x, z] = P(...zd.label); const n = SITES.filter(s => s.zone === name).length;
  const o = new CSS2DObject(el("zone", `${name} 구역<small>${n}면</small>`)); o.position.set(x, 22, z); scene.add(o);
});
PLACE_NAMES.forEach(([px, py, t]) => { const [x, z] = P(px, py); const o = new CSS2DObject(el("place", t)); o.position.set(x, 1, z); scene.add(o); });

/* ---------------- 사람·새·계곡 물결 ---------------- */
const FIELD = { c: new THREE.Vector3(...[P(1215, 984)[0], 0, P(1215, 984)[1]]), L: 215 / PPM, W: 110 / PPM };
const stream = buildStream({ scene, depth: BANK.D, P, STREAM_EXT, zAt, glowTex });
const decor = buildDecor({ scene, P, BY, SITES, siteObjs, GRAVEL, MATLINES: MATS, FACILITIES, glowTex, BUILDINGS, FIELD });
const life = buildLife({ scene, P, SITES, FACILITIES, STREAM_EXT, glowTex, PPM, field: FIELD, siteObjs, ribbon: terrain.ribbon, zAt });
const wild = buildWild({ scene, P, BY, glowTex });   // 토끼·사슴·고라니, 논의 개구리·메뚜기·잠자리·반딧불이
const nightCamp = buildNightCamp({ scene, SITES, siteObjs, fires: life.fires || [], glowTex, controls });   // 밤: 모닥불 불빛·불티·랜턴·달

/* ---------------- 밤하늘 별 ---------------- */
const stars = (() => { const n = 900, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const th = Math.random() * 6.28, ph = Math.random() * 1.3, r = 900; a[i * 3] = r * Math.sin(ph) * Math.cos(th); a[i * 3 + 1] = r * Math.cos(ph) + 60; a[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(a, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ color: "#ffffff", size: 2.2, sizeAttenuation: false, fog: false, transparent: true, opacity: 0 })); scene.add(p); return p; })();

/* ---------------- 하늘의 뭉게구름 ---------------- */
const clouds = (() => {
  const c = document.createElement("canvas"); c.width = 256; c.height = 128; const g = c.getContext("2d");
  for (let k = 0; k < 22; k++) { const x = 40 + Math.random() * 176, y = 70 - Math.random() * 30 + Math.abs(x - 128) * .15, r = 18 + Math.random() * 26 - Math.abs(x - 128) * .1;
    const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, "rgba(255,255,255,.95)"); gr.addColorStop(.6, "rgba(250,252,255,.7)"); gr.addColorStop(1, "rgba(240,245,250,0)"); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  const sh = g.createLinearGradient(0, 40, 0, 110); sh.addColorStop(0, "rgba(0,0,0,0)"); sh.addColorStop(1, "rgba(120,140,165,.35)"); g.globalCompositeOperation = "source-atop"; g.fillStyle = sh; g.fillRect(0, 0, 256, 128);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const list = []; for (let i = 0; i < 16; i++) { const m = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, opacity: .9 });
    const sp = new THREE.Sprite(m), w = 160 + Math.random() * 200; sp.scale.set(w, w / 2, 1); const a = Math.random() * 6.28, r = 500 + Math.random() * 900;
    sp.position.set(Math.cos(a) * r, 230 + Math.random() * 160, Math.sin(a) * r - 200); scene.add(sp); list.push(sp); }
  return { update(dt) { list.forEach((sp, i) => { sp.position.x += dt * (2 + i % 3); if (sp.position.x > 1500) sp.position.x = -1500; }); },
    setNight(n) { list.forEach(sp => (sp.visible = !n)); }, setSeason(look) { list.forEach(sp => sp.material.color.set(look === "winter" ? "#e4e8ee" : "#ffffff")); } };
})();

/* ---------------- 풀숲·들꽃: 땅 그림에서 초록인 곳에만 ---------------- */
const meadow = (() => {
  const img = groundTexs.summer.image, ctx = img.getContext("2d"), sc = img.width / IMG_W, data = ctx.getImageData(0, 0, img.width, img.height).data;
  const isGreen = (px, py) => { const i = (Math.floor(py * sc) * img.width + Math.floor(px * sc)) * 4, r = data[i], gg = data[i + 1], b = data[i + 2]; return gg > r + 12 && gg > b + 14; };
  const siteNear = (px, py) => SITES.some(st => Math.abs(st.px - px) < 48 && Math.abs(st.py - py) < 48);
  const pts = []; for (let k = 0; k < 26000 && pts.length < 9000; k++) { const px = Math.random() * IMG_W, py = Math.random() * IMG_H; if (isGreen(px, py) && !siteNear(px, py)) pts.push([px, py]); }
  const blade = (a, t) => new THREE.ConeGeometry(.06, .55, 3).translate(0, .27, 0).rotateZ(t).rotateY(a);
  const tuftG = mergeGeometries([blade(0, .15), blade(1.3, -.25), blade(2.5, .3), blade(3.7, -.1), blade(4.9, .2)]);
  const grassMat = new THREE.MeshLambertMaterial({ color: "#ffffff" });
  const grass = new THREE.InstancedMesh(tuftG, grassMat, pts.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sv = new THREE.Vector3(), col = new THREE.Color();
  const GC = ["#5f9a3c", "#6fa845", "#4f8a33", "#7cb24f", "#88b65a"];
  pts.forEach(([px, py], i) => { const [x, z] = P(px, py); q.setFromAxisAngle(v.set(0, 1, 0), Math.random() * 6.28); const s = .7 + Math.random() * .9;
    m.compose(v.set(x, BY(x, z), z), q, sv.set(s, s * (.8 + Math.random() * .6), s)); grass.setMatrixAt(i, m); grass.setColorAt(i, col.set(GC[i % GC.length])); });
  grass.receiveShadow = true; scene.add(grass);
  const fl = pts.filter((_, i) => i % 6 === 0), flowers = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.11, 0), new THREE.MeshBasicMaterial({ color: "#ffffff" }), fl.length);
  const FC = ["#ffffff", "#f6d84a", "#c9a4e8", "#f3a6c0", "#ffffff", "#f6d84a"];
  fl.forEach(([px, py], i) => { const [x, z] = P(px, py); m.compose(v.set(x + .2, BY(x, z) + .5, z + .1), q.identity(), sv.set(1, 1, 1)); flowers.setMatrixAt(i, m); flowers.setColorAt(i, col.set(FC[i % FC.length])); });
  scene.add(flowers);
  const TINT = { spring: "#d6efb0", summer: "#ffffff", fall: "#e6c47a", winter: "#cbbf9f" };
  return { setSeason(look) { grassMat.color.set(TINT[look] || "#ffffff"); flowers.visible = look === "spring" || look === "summer"; } };
})();

/* ---------------- 카메라 이동 ---------------- */
let fly = null, tour = null;
// 멀리 갈수록 조금 더 오래, 가는 동안 살짝 떠올랐다 내려앉는 곡선으로 날아간다
function startFly(p1, g1, dur) {
  const p0 = camera.position.clone(), g0 = controls.target.clone(), far = g0.distanceTo(g1) + p0.distanceTo(p1) * .5;
  fly = { t0: performance.now(), dur: dur || Math.min(1900, 850 + far * 2.2), p0, p1, g0, g1, lift: Math.min(60, far * .12) };
}
function flyTo(tgt, dist = 70, dur) {
  const t = new THREE.Vector3(...tgt);
  const dir = camera.position.clone().sub(controls.target); dir.y = 0; if (dir.length() < 1) dir.set(0, 0, 1); dir.normalize();
  startFly(t.clone().add(dir.multiplyScalar(dist * .8)).add(new THREE.Vector3(0, dist * .75, 0)), t, dur);
}
function flyHome() { const h = home(); startFly(h.pos.clone(), h.tgt.clone()); }

/* ---------------- 정보 카드 ---------------- */
const sheet = document.getElementById("sheet"), body = document.getElementById("sheetBody");
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) / PPM;
const near = (s, idxs) => idxs.map(i => [FACILITIES[i][2], dist([s.px, s.py], FACILITIES[i])]).sort((a, b) => a[1] - b[1])[0];
const walk = m => `${Math.round(m / 5) * 5}m · 걸어서 ${Math.max(1, Math.round(m / 70))}분`;
let picked = null;
// 캠핏 후기 250개를 사이트별로 센 수(2026-04~11, 후기에 사이트 번호가 적힌 것만)
const REVIEWS = {"사과1":6,"사과3":8,"사과4":13,"사과6":10,"사과7":5,"사과8":7,"사과9":5,"사과10":2,"사과11":4,"사과12":4,"사과13":3,"사과14":5,"호두1":9,"호두2":9,"호두3":11,"호두4":11,"호두5":5,"호두6":4,"호두7":3,"호두8":11,"호두9":4,"호두10":3,"호두11":5,"호두13":4,"호두14":3,"호두15":3,"호두16":8,"호두17":3,"호두18":4,"홍시1":13,"홍시2":7,"홍시3":8,"홍시4":4,"홍시5":7,"홍시6":4,"홍시7":4,"홍시8":2,"홍시9":5,"홍시10":3,"홍시11":4,"홍시12":4,"홍시13":8,"홍시14":9};
function openSite(id) {
  const o = siteObjs.get(id); if (!o) return; const { s } = o, zd = ZONES[s.zone];
  if (picked) picked.classList.remove("on"); picked = o.tag; picked.classList.add("on");
  const wc = near(s, [1]), sh = near(s, [2]), sk = near(s, [5]), vy = near(s, [7, 8]), pk = near(s, [10]);
  body.innerHTML = `<h2 style="--c:${zd.color}"><i></i>${s.zone} ${s.no}번 ${s.tarp ? '<span class="tag">⛺ 타프존</span>' : ""}</h2>
    <div class="sub">${zd.desc}</div>
    <ul>
      <li><b>화장실</b>${walk(wc[1])}</li>
      <li><b>샤워장</b>${walk(sh[1])}</li>
      <li><b>개수대</b>${walk(sk[1])}</li>
      <li><b>${vy[0]}</b>${walk(vy[1])}</li>
      ${REVIEWS[s.zone + s.no] ? `<li><b>캠핏 후기</b>${REVIEWS[s.zone + s.no]}개</li>` : ""}
      <li><b>주차장</b>${walk(pk[1])} <span style="color:var(--muted);font-size:12px">(사이트 옆 1대 주차)</span></li>
    </ul>
    <div class="sub" style="margin:10px 0 0">입실 14:00 · 퇴실 12:00 · 매너타임 23:00~07:00 · 거리는 사진에서 잰 직선거리 어림값</div>`;
  sheet.classList.add("open"); stopTour();
  flyTo([o.grp.position.x, 0, o.grp.position.z], 85);
}
function openFac(i) {
  const [px, py, name, color, h, info] = FACILITIES[i]; const [x, z] = P(px, py);
  if (picked) picked.classList.remove("on"); picked = null;
  body.innerHTML = `<h2 style="--c:${color}"><i></i>${name}</h2><div class="sub">${info}</div>`;
  sheet.classList.add("open"); stopTour(); flyTo([x, 0, z], 60);
}
document.getElementById("sheetX").onclick = () => { sheet.classList.remove("open"); if (picked) picked.classList.remove("on"); picked = null; };
labels.domElement.addEventListener("click", e => {
  const t = e.target.closest("[data-site],[data-fac]"); if (!t) return;
  if (t.dataset.site) openSite(t.dataset.site); else openFac(+t.dataset.fac);
});
labels.domElement.addEventListener("keydown", e => { if (e.key === "Enter") e.target.click(); });

/* ---------------- 필터·도구 ---------------- */
document.getElementById("chips").addEventListener("click", e => {
  const b = e.target.closest(".chip"); if (!b) return;
  document.querySelectorAll(".chip").forEach(c => c.setAttribute("aria-pressed", c === b));
  const z = b.dataset.zone;
  siteObjs.forEach(({ s, tag, pad }) => { const on = z === "all" || z === s.zone || (z === "tarp" && s.tarp); tag.classList.toggle("dim", !on); pad.material.opacity = on ? .8 : .1; });
  if (z === "all") flyHome();
  else if (ZONES[z]) { const [x, zz] = P(...ZONES[z].label); flyTo([x, 0, zz], z === "호두" ? 120 : 110); }
  else flyHome();
});
document.getElementById("tHome").onclick = () => { stopTour(); flyHome(); };
const tPhoto = document.getElementById("tPhoto");
tPhoto.onclick = () => { const on = tPhoto.getAttribute("aria-pressed") !== "true"; tPhoto.setAttribute("aria-pressed", on); groundMat.map = on ? photoTex : groundTex; groundMat.needsUpdate = true; };
const tNight = document.getElementById("tNight");
let night = false;
tNight.onclick = () => {
  night = !night; tNight.setAttribute("aria-pressed", night);
  scene.background = night ? NIGHT.bg : DAY.bg; scene.fog.color.set(night ? NIGHT.fog : DAY.fog);
  hemi.intensity = night ? .28 : 1.3; hemi.color.set(night ? "#8fa6d8" : "#f4f8ff");
  sun.intensity = night ? .25 : 2.3; sun.color.set(night ? "#9fb4ff" : "#fff0d2");
  lanterns.forEach(m => m.opacity = night ? .75 : 0); nightGlow.forEach(m => m.opacity = night ? .9 : 0); stars.material.opacity = night ? .9 : 0; life.setNight(night); decor.setNight(night); stream.setNight(night); wild.setNight(night); nightCamp.setNight(night); clouds.setNight(night);
};
/* ---------------- 계절 고르기: 봄·여름·가을·할로윈·겨울 ---------------- */
const baseCols = treeGroups.map(g => { const a = []; for (let i = 0; i < g.count; i++) { const c = new THREE.Color(); if (g.instanceColor) g.getColorAt(i, c); a.push(c); } return a; });
ROOFS.forEach(r => (r.userData.base = r.material.color.clone()));
const AUTUMN = ["#e0a030", "#d2662a", "#e8c040", "#b83a26", "#c98a2c", "#9aa04a"], BLOSSOM = ["#fbe3ec", "#f7c6d9", "#ffffff", "#f4b6cf"];
const C = new THREE.Color(), M4 = new THREE.Matrix4(), PP = new THREE.Vector3(), QQ = new THREE.Quaternion(), SS = new THREE.Vector3();
const hash = i => ((i * 2654435761) >>> 0) / 4294967296;
let season = "summer";
function setSeason(s) {
  season = s; const look = s === "halloween" ? "fall" : s;
  document.querySelectorAll("#seasons button").forEach(b => b.setAttribute("aria-pressed", b.dataset.season === s));
  if (!groundTexs[look]) groundTexs[look] = drawGround(look);
  groundTex = groundTexs[look]; if (tPhoto.getAttribute("aria-pressed") !== "true") { groundMat.map = groundTex; groundMat.needsUpdate = true; }
  treeGroups.forEach((g, k) => {
    const decid = k !== 1, fruit = k === 2 || k === 3 || k === 5;
    for (let i = 0; i < g.count; i++) {
      const h = hash(i + k * 1000); let sc = 1;
      C.copy(baseCols[k][i]);
      if (look === "spring") { C.lerp(new THREE.Color("#a6d46a"), .45); if (fruit || (k === 0 && h < .18)) C.copy(new THREE.Color(BLOSSOM[i % 4])); sc = .92; }
      else if (look === "summer") { C.lerp(new THREE.Color("#2f6a28"), .3); sc = 1.15; }
      else if (look === "fall") { if (decid && h < .75) C.lerp(new THREE.Color(AUTUMN[i % AUTUMN.length]), .55 + h * .4); }
      else if (look === "winter") { if (decid) { C.set("#8d8478").lerp(new THREE.Color("#ffffff"), .35 + h * .2); sc = .55; } else C.lerp(new THREE.Color("#f4f7f8"), .45); }
      g.setColorAt(i, C);
      TREE_BASE[k][i].decompose(PP, QQ, SS); SS.multiplyScalar(sc); M4.compose(PP, QQ, SS); g.setMatrixAt(i, M4);
    }
    if (g.instanceColor) g.instanceColor.needsUpdate = true; g.instanceMatrix.needsUpdate = true;
  });
  appleFruit.visible = look === "summer" || look === "fall";
  persimmons.visible = look === "fall" || look === "winter";
  ROOFS.forEach(r => r.material.color.copy(look === "winter" ? new THREE.Color("#f6f8f9") : r.userData.base));
  tarpMat.color.set(look === "winter" ? "#f4f5f6" : "#e3d6b8");
  scene.fog.color.set(night ? NIGHT.fog : look === "winter" ? "#dfe6ea" : DAY.fog);
  decor.setSeason(s); stream.setSeason(look); music.setSeason(s); wild.setSeason(s); clouds.setSeason(look); meadow.setSeason(look);
}
document.getElementById("seasons").addEventListener("click", e => { const b = e.target.closest("button"); if (b) setSeason(b.dataset.season); });
// 계절 배경 음악: 처음 화면을 누르면 켜지고, 버튼으로 끄고 켠다(선택은 기억)
const music = createMusic(), tMusic = document.getElementById("tMusic");
const syncMusic = () => { tMusic.setAttribute("aria-pressed", music.playing); tMusic.textContent = music.playing ? "🎵 음악 끄기" : "🎵 배경 음악"; };
const pref = v => { try { if (v) localStorage.setItem("rb-music", v); return localStorage.getItem("rb-music"); } catch (e) { return null; } };
tMusic.onclick = () => { if (music.playing) { music.stop(); pref("off"); syncMusic(); } else { pref("on"); music.start().then(syncMusic); } };
addEventListener("pointerdown", function first(e) { removeEventListener("pointerdown", first); if (e.target.closest("#tMusic") || pref() === "off") return; music.start().then(syncMusic); });
const tTour = document.getElementById("tTour");
function stopTour() { tour = null; tTour.setAttribute("aria-pressed", "false"); }
tTour.onclick = () => {
  if (tour) return stopTour();
  tTour.setAttribute("aria-pressed", "true"); sheet.classList.remove("open");
  tour = { t0: performance.now(), ang: Math.atan2(camera.position.x - (-12), camera.position.z - (-18)) };
};
const hintEl = document.getElementById("hint"); let hintOff = false;
const hideHint = () => { if (hintOff) return; hintOff = true; hintEl.classList.add("gone"); };
setTimeout(hideHint, 9000);
renderer.domElement.addEventListener("pointerdown", () => { stopTour(); fly = null; setTimeout(hideHint, 1500); });
renderer.domElement.addEventListener("contextmenu", e => e.preventDefault());
// 두 번 누르면(더블클릭·더블탭) 그 자리로 부드럽게 다가간다
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function zoomAt(cx, cy) {
  const r = renderer.domElement.getBoundingClientRect(); ndc.set((cx - r.left) / r.width * 2 - 1, -(cy - r.top) / r.height * 2 + 1);
  ray.setFromCamera(ndc, camera); const hit = ray.intersectObject(ground, false)[0]; if (!hit) return;
  stopTour(); const d = camera.position.distanceTo(controls.target);
  flyTo([hit.point.x, hit.point.y, hit.point.z], Math.max(22, Math.min(140, d * .5)));
}
let lastTap = { t: 0, x: 0, y: 0 }, downAt = null;
renderer.domElement.addEventListener("pointerdown", e => { downAt = { x: e.clientX, y: e.clientY, t: performance.now() }; });
renderer.domElement.addEventListener("pointerup", e => {
  if (!downAt || Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 10 || performance.now() - downAt.t > 350) { downAt = null; return; }
  const now = performance.now();
  if (now - lastTap.t < 330 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 30) { lastTap.t = 0; zoomAt(e.clientX, e.clientY); }
  else lastTap = { t: now, x: e.clientX, y: e.clientY };
  downAt = null;
});

/* ---------------- 그리기 ---------------- */
function resize() {
  const w = host.clientWidth, h = host.clientHeight;
  renderer.setSize(w, h); labels.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
}
addEventListener("resize", resize); resize();
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;   // 천천히 출발해 천천히 멈춤
const BOUND = { x0: -215, x1: 215, z0: -135, z1: 135 }, clampV = new THREE.Vector3();
let last = performance.now();
renderer.setAnimationLoop(now => {
  const dt = Math.max(0, Math.min(.1, (now - last) / 1000)); last = now; life.update(now / 1000, dt); stream.update(now / 1000, dt); wild.update(now / 1000, dt); nightCamp.update(now / 1000); decor.update(now / 1000, dt); clouds.update(dt);
  if (fly) { const k = Math.min(1, (now - fly.t0) / fly.dur), e = ease(k); camera.position.lerpVectors(fly.p0, fly.p1, e); camera.position.y += Math.sin(Math.PI * e) * fly.lift; controls.target.lerpVectors(fly.g0, fly.g1, e); if (k >= 1) fly = null; }
  if (tour) { const a = tour.ang + (now - tour.t0) / 1000 * .12, R = 230; camera.position.set(-12 + Math.sin(a) * R, 150 + Math.sin(a * 2) * 25, -18 + Math.cos(a) * R); controls.target.set(-12, 0, -18); }
  controls.update();
  // 캠핑장 밖으로 멀리 끌려 나가지 않게 보는 곳을 붙잡아 둔다
  { const T = controls.target; clampV.set(Math.min(BOUND.x1, Math.max(BOUND.x0, T.x)) - T.x, 0, Math.min(BOUND.z1, Math.max(BOUND.z0, T.z)) - T.z);
    if (clampV.x || clampV.z) { T.add(clampV); camera.position.add(clampV); } }
  renderer.render(scene, camera); labels.render(scene, camera);
});
const ld = document.getElementById("loading"); ld.style.opacity = 0; setTimeout(() => ld.remove(), 450);
setSeason("summer");
window.__camp = { scene, camera, controls, terrain, life, decor, renderer };
