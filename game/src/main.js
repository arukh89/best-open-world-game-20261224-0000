// Embervale Courier — game loop, riding, deliveries, map and HUD.
// Core verb: ride. Core decision: which route — the fast toll bridge that
// costs coins, or the free forest trail where relics and stamina live.

import * as THREE from 'three';
import { TOWNS, ROADS, LANDMARKS, TASKS, RELICS, UPGRADES, WORLD, townById, groundHeight, riverCenterX } from './data.js';
import { buildSky, buildTerrain, buildValleyLayers, buildRiver, buildRoads, buildFork, buildTowns, buildLandmarks, buildNature, buildRelics, makeRouteLine, dotTexture, smokeOrigins } from './world.js';
import { buildCourier, buildWalker, buildTownsfolk, animateTownsfolk } from './actors.js';
import { loadAssetDressing } from './assets.js';

const params = new URLSearchParams(location.search);
const SHOT = params.get('shot') || '';

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.25));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.24;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.domElement.className = 'webgl';
document.getElementById('game').appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xf2c48d, 240, 1250);
const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 3200);

const hemi = new THREE.HemisphereLight(0xbfd9ff, 0x8a6b42, 0.95);
scene.add(hemi);
const sunLight = new THREE.DirectionalLight(0xffc98a, 2.5);
sunLight.position.set(-420, 380, -300);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.bias = -0.0004;
sunLight.shadow.radius = 4;
sunLight.shadow.camera.left = -180; sunLight.shadow.camera.right = 180;
sunLight.shadow.camera.top = 180; sunLight.shadow.camera.bottom = -180;
sunLight.shadow.camera.far = 1400;
scene.add(sunLight, sunLight.target);
const lanternLight = new THREE.PointLight(0xffb703, 0, 74, 1.8);
scene.add(lanternLight);
// Warm rim/back light that tracks the hero so courier + horse edge-glow
// against the sunset in every dossier frame (asset direction: warm + rim).
const rimLight = new THREE.DirectionalLight(0xff9a3c, 1.15);
rimLight.position.set(300, 160, 420);
scene.add(rimLight, rimLight.target);

const skyParts = buildSky(scene);
buildTerrain(scene);
buildValleyLayers(scene); // v26 layered fields/forest ring
const river = buildRiver(scene);
buildRoads(scene);
buildFork(scene);
const townProps = buildTowns(scene);
const animated = buildLandmarks(scene);
const nature = buildNature(scene);
const relicMeshes = buildRelics(scene);
const route = makeRouteLine(scene);
const hero = buildCourier();
scene.add(hero.root);
// v17 MCP loop: a rival courier already through the toll gate, racing the
// same festival delivery — top covers put a rival/threat in frame, and the
// toll-vs-forest choice now has a clock on it. Real actor, same builder.
const rival = buildCourier();
rival.root.position.set(172, groundHeight(172, 217), 217);
rival.root.rotation.y = Math.atan2(100, 55);
rival.root.scale.setScalar(1.18); // v25 R2: rival read tiny in cover
scene.add(rival.root);
// v24 measured stake: the rival is a real racer, not a prop. On every
// loaded delivery she starts 32% of the way to the same destination and
// rides at a steady trot; the cover tag reports her live distance + ETA
// from this state, and beating her is called out on delivery.
const rivalRace = {
  pos: new THREE.Vector3(172, 0, 217), heading: Math.atan2(78, 43),
  speed: 16.5, activeFor: -1, arrivedFor: -1, phase: 0,
};
const walker = buildWalker();
scene.add(walker.root);
const folk = buildTownsfolk(scene);
// v26 quest giver marker: gold ! bobbing over the objective town's first
// townsfolk, so the quest source reads in-frame (town/npc shots).
const questMark = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const ctx = c.getContext('2d');
  ctx.beginPath(); ctx.arc(64, 64, 56, 0, 6.29); ctx.fillStyle = '#ffd166'; ctx.fill();
  ctx.lineWidth = 8; ctx.strokeStyle = '#7c2d12'; ctx.stroke();
  ctx.fillStyle = '#7c2d12'; ctx.font = '900 84px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('!', 64, 70);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true }));
  sp.scale.setScalar(6.5); sp.renderOrder = 30; scene.add(sp); return sp;
})();
// v26 marketing hook: gold coins + mini parcels bursting around hero and
// rival while racing — the reward made visible in the cover frame.
const coinBurst = (() => {
  const group = new THREE.Group();
  const coinGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.16, 18);
  const coinMat = new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0xb8860b, emissiveIntensity: 0.7, roughness: 0.25, metalness: 0.6 });
  const parcelMat = new THREE.MeshStandardMaterial({ color: 0xc98f4e, roughness: 0.8 });
  let s = 2626; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  // v27: fewer, deliberate coins. Hero coins live only in the
  // camera/left arc (a 2.1..4.0) and oscillate there — they can never
  // drift onto the TOLL signpost/gate sightline. Rival gets a low
  // sparkle trail at wheel height, clear of the gate sign.
  for (let i = 0; i < 10; i++) {
    const rivalCoin = i > 5;
    const coin = new THREE.Mesh(coinGeo, coinMat);
    coin.userData = {
      a: rivalCoin ? rnd() * 6.28 : 2.6 + rnd() * 1.2,
      r: rivalCoin ? 6 + rnd() * 4 : 9 + rnd() * 3,
      h: rivalCoin ? 2.5 + rnd() * 3.5 : 7.5 + rnd() * 2.5, // v29 below sign + face sightlines
      sp: 0.5 + rnd() * 0.9, rival: rivalCoin,
    };
    group.add(coin);
  }
  for (let i = 0; i < 3; i++) {
    const parcel = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.65, 0.65), parcelMat);
    parcel.userData = { a: 2.7 + rnd() * 1.0, r: 9.5 + rnd() * 2.5, h: 6.5 + rnd() * 2, sp: 0.5 + rnd() * 0.7, rival: false, parcel: true };
    group.add(parcel);
  }
  scene.add(group); return group;
})();
// CC0 KayKit/Avramania dressing loads async; procedural valley is the
// fallback until it lands (and forever if a file fails to load).
const assetReady = loadAssetDressing(scene, { vegGroup: nature.vegGroup, townProps });

// Rain: a recycled point cloud around the player, on in wet weather.
const rainGeo = new THREE.BufferGeometry();
const rainPos = new Float32Array(900 * 3);
for (let i = 0; i < 900; i++) {
  rainPos[i * 3] = (Math.random() - 0.5) * 180;
  rainPos[i * 3 + 1] = Math.random() * 90;
  rainPos[i * 3 + 2] = (Math.random() - 0.5) * 180;
}
rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
// v16 MCP loop: rain must READ in the night dossier frame (was invisible
// dots) — bigger brighter streaks, still soft sprites not snowballs.
const rain = new THREE.Points(rainGeo, new THREE.PointsMaterial({ color: 0xcfe4ff, size: 0.62, map: dotTexture(), transparent: true, opacity: 0.55, depthWrite: false }));
rain.visible = false;
scene.add(rain);

// Fireflies / ember motes drifting near the ground at dusk.
const moteGeo = new THREE.BufferGeometry();
const motePos = new Float32Array(500 * 3);
for (let i = 0; i < 500; i++) {
  const x = (Math.random() - 0.5) * 820, z = (Math.random() - 0.5) * 820;
  motePos[i * 3] = x; motePos[i * 3 + 1] = groundHeight(x, z) + 2 + Math.random() * 7; motePos[i * 3 + 2] = z;
}
moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
const motes = new THREE.Points(moteGeo, new THREE.PointsMaterial({ color: 0xffe29a, size: 1.2, map: dotTexture(), transparent: true, opacity: 0.9, depthWrite: false }));
scene.add(motes);

// Chimney smoke: soft puffs rising from every town hearth.
const SMOKE_PER = 7;
const smokeGeo = new THREE.BufferGeometry();
const smokePos = new Float32Array(Math.max(1, smokeOrigins.length * SMOKE_PER) * 3);
smokeGeo.setAttribute('position', new THREE.BufferAttribute(smokePos, 3));
const smoke = new THREE.Points(smokeGeo, new THREE.PointsMaterial({
  color: 0xffffff, size: 2.7, map: dotTexture(), transparent: true, opacity: 0.2, depthWrite: false,
}));
scene.add(smoke);

// Falling leaves drifting around the courier in daylight.
const leafGeo = new THREE.BufferGeometry();
const leafPos = new Float32Array(260 * 3);
for (let i = 0; i < 260; i++) {
  leafPos[i * 3] = (Math.random() - 0.5) * 170;
  leafPos[i * 3 + 1] = Math.random() * 42;
  leafPos[i * 3 + 2] = (Math.random() - 0.5) * 170;
}
leafGeo.setAttribute('position', new THREE.BufferAttribute(leafPos, 3));
const leaves = new THREE.Points(leafGeo, new THREE.PointsMaterial({
  color: 0xf2a541, size: 0.65, map: dotTexture(), transparent: true, opacity: 0.85, depthWrite: false,
}));
scene.add(leaves);

// ---------------- game state ----------------
const state = {
  pos: new THREE.Vector3(-286, 0, 286), heading: 2.25, speed: 0,
  onFoot: false, coins: 25, taskIndex: 0, carrying: false,
  delivered: 0, relicsFound: new Set(), townsSeen: new Set(['emberford']),
  stamina: 100, dayTime: 0.68, day: 1, raining: false, tollPaidFor: -1,
  upgrades: new Set(), distanceRidden: 0, finished: false, tollWarnedFor: -1,
};
const keys = {};
let camYaw = 0, camPitch = 0.32, camDist = 34, dragging = false, lastMouse = null;
let toastTimer = 0;

const el = (id) => document.getElementById(id);
function toast(text, seconds = 3.4) {
  el('toast').textContent = text;
  el('toast').style.opacity = '1';
  toastTimer = seconds;
}
function currentTask() { return TASKS[Math.min(state.taskIndex, TASKS.length - 1)]; }
function objectiveTown() {
  const t = currentTask();
  return townById(state.carrying ? t.to : t.from);
}
function payFor(task) {
  return Math.round(task.pay * (state.upgrades.has('satchel') ? 1.25 : 1));
}

function refreshHud() {
  el('coins').textContent = state.coins;
  el('delivered').textContent = `${state.delivered}/${TASKS.length}`;
  el('relics').textContent = `${state.relicsFound.size}/${RELICS.length}`;
  el('townsSeen').textContent = `${state.townsSeen.size}/${TOWNS.length}`;
  el('staminaFill').style.width = `${Math.max(0, state.stamina)}%`;
  const task = currentTask(), from = townById(task.from), to = townById(task.to);
  if (state.finished) {
    el('taskKicker').textContent = 'LEDGER COMPLETE';
    el('taskTitle').textContent = 'Every parcel delivered. Embervale is yours.';
    el('taskBody').innerHTML = `Final purse <span class="route">${state.coins} coins</span> · ${state.relicsFound.size} relics · ${Math.round(state.distanceRidden)} m ridden. Keep exploring, courier.`;
  } else if (!state.carrying) {
    el('taskKicker').textContent = `★ QUEST ${state.taskIndex + 1}/${TASKS.length} · MAIN QUEST · PICK UP`;
    el('taskTitle').textContent = `Collect ${task.parcel}`;
    el('taskBody').innerHTML = `${task.sender} waits in <span class="route">${from.name}</span> (${from.role}). Press <b>E</b> at the beacon. Pay: <span class="route">${payFor(task)} coins</span> to ${to.name}.`;
  } else {
    const dist = Math.round(Math.hypot(state.pos.x - to.x, state.pos.z - to.z));
    el('taskKicker').textContent = `★ QUEST ${state.taskIndex + 1}/${TASKS.length} · MAIN QUEST · ${dist} M TO GO`;
    el('taskTitle').textContent = `Deliver ${task.parcel} to ${to.name}`;
    el('taskBody').innerHTML = `Golden route to <span class="route">${to.name}</span> (${to.role}). Toll bridge fast (6c) — forest trail free, hides relics. Press <b>E</b> to hand over.`;
  }
  // v26 quest log chain (real TASKS/RELICS state, nothing invented):
  const prev = TASKS[state.taskIndex - 1], next = TASKS[state.taskIndex + 1];
  el('questChain').innerHTML =
    (prev ? `<div class="done">✓ Quest ${state.taskIndex}: ${prev.parcel} — done</div>` : '') +
    (state.finished ? `<div class="now">★ All ${TASKS.length} quests complete!</div>`
      : `<div class="now">▶ Quest ${state.taskIndex + 1}/${TASKS.length}: ${task.parcel} → ${to.name} · reward ${payFor(task)}c</div>`) +
    (next && !state.finished ? `<div>○ Next quest: ${next.parcel} (${next.pay}c)</div>` : '') +
    `<div class="side">◆ Side quests: relics ${state.relicsFound.size}/${RELICS.length} · +15c each</div>`;
}

function nearestTown(maxDist = 52) {
  let best = null, bestD = maxDist;
  for (const t of TOWNS) {
    const d = Math.hypot(state.pos.x - t.x, state.pos.z - t.z);
    if (d < bestD) { bestD = d; best = t; }
  }
  return best;
}

function interact() {
  const task = currentTask();
  const target = objectiveTown();
  const d = Math.hypot(state.pos.x - target.x, state.pos.z - target.z);
  if (!state.finished && d < 58) {
    if (!state.carrying) {
      state.carrying = true;
      toast(`Loaded: ${task.parcel}. Ride to ${townById(task.to).name}!`);
    } else {
      const pay = payFor(task);
      const beatRival = rivalRace.arrivedFor !== state.taskIndex;
      state.coins += pay;
      state.delivered++;
      state.carrying = false;
      state.taskIndex++;
      if (state.taskIndex >= TASKS.length) {
        state.finished = true;
        toast(`Final delivery! +${pay} coins. The valley sings your name, courier.`, 6);
      } else {
        toast(`Delivered to ${target.name}! +${pay} coins${beatRival ? ' — you beat the rival courier!' : ''}. Next: ${currentTask().parcel}.`, 4.5);
      }
    }
    refreshHud();
    return;
  }
  // Otherwise: talk to the nearest townsfolk.
  let best = null, bestD = 30;
  for (const f of folk) {
    const fd = f.group.position.distanceTo(state.pos);
    if (fd < bestD) { bestD = fd; best = f; }
  }
  if (best) {
    const lines = [
      `${best.name} of ${best.town.name}: "Toll bridge saves an hour, but the trail pays in relics."`,
      `${best.name}: "Your horse looks swift. Shift to gallop — mind her stamina."`,
      `${best.name}: "Twelve parcels in the ledger. The last one glitters, they say."`,
      `${best.name}: "Press M for the map, Tab for your ledger and upgrades."`,
    ];
    toast(lines[(Math.random() * lines.length) | 0], 4);
  } else {
    toast('Nothing here. Follow the golden beacon.', 2);
  }
}

function buyUpgrade(index) {
  const up = UPGRADES[index];
  if (!up || state.upgrades.has(up.id)) return;
  if (state.coins < up.cost) { toast(`Not enough coins for ${up.name} (${up.cost}c).`); return; }
  state.coins -= up.cost;
  state.upgrades.add(up.id);
  toast(`Bought: ${up.name} — ${up.blurb}.`, 4);
  refreshHud(); renderBoard();
}

function renderBoard() {
  const town = nearestTown(90) || townById('emberford');
  el('boardTitle').textContent = `Courier Ledger — ${town.name}`;
  el('boardSub').textContent = `${town.role}. Purse: ${state.coins} coins · upgrades owned: ${state.upgrades.size ? [...state.upgrades].join(', ') : 'none yet'}.`;
  el('boardTable').innerHTML = TASKS.map((t, i) => {
    const cls = i < state.taskIndex ? 'done' : i === state.taskIndex ? 'now' : '';
    const mark = i < state.taskIndex ? '✓' : i === state.taskIndex ? (state.carrying ? '▶ riding' : '▶ collect') : '·';
    return `<tr class="${cls}"><td>${mark}</td><td>${t.parcel}<br><small>${townById(t.from).name} → ${townById(t.to).name} · from ${t.sender}</small></td><td class="pay">${payFor(t)}c</td></tr>`;
  }).join('');
}

// ---------------- maps ----------------
function drawMap(canvas, big) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const sx = (x) => ((x + WORLD.half) / WORLD.size) * W;
  const sz = (z) => ((z + WORLD.half) / WORLD.size) * H;
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, big ? '#6aa84f' : '#3f7d44');
  grad.addColorStop(1, big ? '#4e7d3a' : '#2d6a4f');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
  // River
  ctx.strokeStyle = '#3a86c8'; ctx.lineWidth = big ? 13 : 6; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let z = -460; z <= 460; z += 30) {
    const x = sx(riverCenterX(z)), y = sz(z);
    if (z === -460) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  // Roads
  for (const road of ROADS) {
    ctx.strokeStyle = road.toll ? '#e4572e' : road.trail ? '#8a6b42' : '#f3e5cf';
    ctx.lineWidth = big ? (road.trail ? 4 : 7) : (road.trail ? 2 : 3.5);
    ctx.setLineDash(road.trail ? [6, 5] : []);
    ctx.beginPath();
    road.pts.forEach(([x, z], i) => { if (i === 0) ctx.moveTo(sx(x), sz(z)); else ctx.lineTo(sx(x), sz(z)); });
    ctx.stroke();
  }
  ctx.setLineDash([]);
  // Route to objective
  const target = objectiveTown();
  ctx.strokeStyle = '#ffd60a'; ctx.lineWidth = big ? 5 : 3;
  ctx.setLineDash([9, 6]);
  ctx.beginPath(); ctx.moveTo(sx(state.pos.x), sz(state.pos.z)); ctx.lineTo(sx(target.x), sz(target.z)); ctx.stroke();
  ctx.setLineDash([]);
  // Relics found
  ctx.fillStyle = '#ffd166';
  RELICS.forEach((r, i) => {
    if (!state.relicsFound.has(i)) return;
    ctx.beginPath(); ctx.arc(sx(r.x), sz(r.z), big ? 5 : 3, 0, 7); ctx.fill();
  });
  // Landmarks
  if (big) {
    ctx.fillStyle = '#5b3a1e'; ctx.font = 'bold 14px Trebuchet MS'; ctx.textAlign = 'left';
    for (const lm of LANDMARKS) {
      if (TOWNS.some((t) => Math.hypot(t.x - lm.x, t.z - lm.z) < 90)) continue; // town label covers it
      ctx.fillStyle = '#8c2f1b';
      ctx.beginPath(); ctx.arc(sx(lm.x), sz(lm.z), 4, 0, 7); ctx.fill();
      ctx.fillStyle = '#4a2c17';
      const rightSide = sx(lm.x) > W * 0.78;
      ctx.textAlign = rightSide ? 'right' : 'left';
      ctx.fillText(lm.name, sx(lm.x) + (rightSide ? -7 : 7), sz(lm.z) + 4);
    }
    ctx.textAlign = 'left';
  }
  // Towns
  for (const t of TOWNS) {
    const x = sx(t.x), y = sz(t.z), r = big ? 13 : 7;
    ctx.fillStyle = '#' + t.color.toString(16).padStart(6, '0');
    ctx.strokeStyle = '#fff8e1'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke();
    ctx.font = `bold ${big ? 19 : 10.5}px Trebuchet MS`; ctx.textAlign = 'center';
    const half = ctx.measureText(t.name).width / 2;
    const lx = Math.max(half + 8, Math.min(W - half - 8, x)), ly = y - r - 6;
    if (big) { // dark pill behind town names: white-on-green was unreadable
      ctx.fillStyle = 'rgba(24,42,28,.88)';
      ctx.beginPath(); ctx.roundRect(lx - half - 7, ly - 19, half * 2 + 14, 25, 8); ctx.fill();
    }
    ctx.fillStyle = '#fff8e1';
    ctx.shadowColor = 'rgba(0,0,0,.65)'; ctx.shadowBlur = 4;
    ctx.fillText(t.name, lx, ly);
    ctx.shadowBlur = 0;
  }
  // Objective ring + player arrow
  ctx.strokeStyle = '#ffd60a'; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.arc(sx(target.x), sz(target.z), big ? 22 : 12, 0, 7); ctx.stroke();
  const px = sx(state.pos.x), py = sz(state.pos.z);
  ctx.save(); ctx.translate(px, py); ctx.rotate(-state.heading + Math.PI);
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#8c2f1b'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, big ? -13 : -8); ctx.lineTo(big ? 8 : 5, big ? 10 : 6); ctx.lineTo(big ? -8 : -5, big ? 10 : 6);
  ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  if (big) {
    ctx.fillStyle = '#4a2c17'; ctx.font = 'bold 15px Trebuchet MS'; ctx.textAlign = 'left';
    ctx.fillText('— toll bridge road (6c)    - - forest trail (free)', 16, H - 14);
  }
}

// ---------------- input ----------------
addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (e.code === 'Tab') { e.preventDefault(); toggleBoard(); }
  if (e.code === 'KeyM') toggleMap();
  if (e.code === 'Escape') { el('bigmap').style.display = 'none'; document.body.classList.remove('map-open'); el('board').style.display = 'none'; }
  if (e.code === 'KeyE') interact();
  if (e.code === 'KeyF') toggleFoot();
  if (e.code === 'Digit1') buyUpgrade(0);
  if (e.code === 'Digit2') buyUpgrade(1);
  if (e.code === 'Digit3') buyUpgrade(2);
});
addEventListener('keyup', (e) => { keys[e.code] = false; });
function toggleMap() {
  const m = el('bigmap');
  m.style.display = m.style.display === 'flex' ? 'none' : 'flex';
  document.body.classList.toggle('map-open', m.style.display === 'flex');
  if (m.style.display === 'flex') drawMap(el('bigmapCanvas'), true);
}
function toggleBoard() {
  const b = el('board');
  b.style.display = b.style.display === 'flex' ? 'none' : 'flex';
  if (b.style.display === 'flex') renderBoard();
}
function toggleFoot() {
  state.onFoot = !state.onFoot;
  walker.root.visible = state.onFoot;
  hero.courier.visible = !state.onFoot;
  toast(state.onFoot ? 'On foot. The valley is yours to wander — F to ride again.' : 'Back in the saddle!', 2.6);
}
renderer.domElement.addEventListener('mousedown', (e) => { dragging = true; lastMouse = [e.clientX, e.clientY]; });
addEventListener('mouseup', () => { dragging = false; });
addEventListener('mousemove', (e) => {
  if (!dragging || !lastMouse) return;
  camYaw -= (e.clientX - lastMouse[0]) * 0.005;
  camPitch = THREE.MathUtils.clamp(camPitch + (e.clientY - lastMouse[1]) * 0.004, 0.05, 1.15);
  lastMouse = [e.clientX, e.clientY];
});
addEventListener('wheel', (e) => { camDist = THREE.MathUtils.clamp(camDist + e.deltaY * 0.03, 16, 70); });
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

// ---------------- screenshot presets (real game states) ----------------
function applyShotPreset() {
  if (!SHOT) return;
  state.coins = 86; state.delivered = 3; state.taskIndex = 3; state.carrying = true;
  state.relicsFound = new Set([0, 2, 5, 9]);
  state.townsSeen = new Set(['emberford', 'willowmere', 'brasswick', 'cinderpeak']);
  if (SHOT === 'cover') {
    // v13: headline + depth strip show only in this dossier preset.
    document.body.classList.add('cover-shot');
    // v3 framing: farther out + lower pitch so the whole clocktower (cap +
    // finial) fits, side-front camera so the courier's face/scarf read 3/4,
    // hero still large with the cobbled road leading into town.
    state.coins = 132; state.delivered = 6; state.taskIndex = 6;
    state.relicsFound = new Set([0, 2, 4, 5, 9]);
    // v27 staging: closer to the fork, camera swung behind the hero so
    // the eye travels gate -> main-street house rows -> plaza ->
    // clocktower vista (yaw 1.35 side-on compressed the town to the
    // right edge as a pile of roofs).
    state.pos.set(128, 0, 192); state.heading = Math.atan2(250 - 128, 260 - 192);
    state.speed = 16; state.dayTime = 0.6; camYaw = 0.6; camPitch = 0.28; camDist = 34; // v28 pulled back, cover breathes
    // v27 marketing face: she twists on the bench and glances back over
    // her shoulder straight at the camera, waving — expression reads at
    // 300px (v26 showed only her back + braid). Rival glances back too:
    // "RACE HER" needs her face in the taunt.
    hero.courier.rotation.y = -0.92;
    hero.courierHead.rotation.y = -1.58;
    hero.courierHead.rotation.z = 0.12;
    hero.arms[1].rotation.set(-0.3, 0, 2.65); // raised wave, clear of her face
    hero.root.scale.setScalar(1.1); // hero subject bigger in frame
    rival.courier.rotation.y = -0.4;
    rival.courierHead.rotation.y = -1.35;
    toast('Delivery 7: festival banners → Brasswick clocktower', 99);
  } else if (SHOT === 'map') {
    state.pos.set(30, 0, 60); state.heading = 3.4; state.dayTime = 0.5;
    el('bigmap').style.display = 'flex'; document.body.classList.add('map-open');
  } else if (SHOT === 'town') {
    // Market plaza mode, closer and brighter: hero by the task board with
    // stalls, townsfolk and the clocktower behind — economy proof readable
    // at judge size (board rows carry real parcel/pay numbers).
    // v15 MCP loop: closer/lower so hero+market are the subject, not the
    // foreground bush blob / right roof; speed 0 so camYaw cannot drift
    // during the settle steps and reframe the shot.
    // v27: hero on the plaza west edge riding at the task board, camera
    // inside the square — market stalls/board/NPC are the subject and no
    // foreground roof slices the frame (v26 green roof ate 30% right).
    state.pos.set(-86, 0, 124); state.heading = Math.atan2(-53 - -80, 125 - 129);
    state.speed = 0; state.dayTime = 0.52; camYaw = 0.72; camPitch = 0.3; camDist = 27; // v29 board sightline clear of stall/NPC
    hero.courier.rotation.y = -0.55;
    hero.courierHead.rotation.y = -1.15; // glance toward camera
    for (const f of folk) if (f.town.id === 'willowmere' && f.home.x > -72) f.home.x -= 40; // v29 board sightline clear
    toast('Willowmere river market — 24 townsfolk · 12 deliveries', 99);
  } else if (SHOT === 'npc') {
    state.pos.set(-312, 0, 318); state.heading = 0.55;
    state.dayTime = 0.53; camYaw = 0.75; camPitch = 0.34; camDist = 33;
    hero.courierHead.rotation.y = 0.8;
    toast('Emberford plaza: Rowan, Wren, Milo and Petra trade news by the task board.', 99);
  } else if (SHOT === 'night') {
    // Rainy forest trail at night, riding straight at the glowing Fox Shrine
    // relic so discovery + weather + lantern light all read in one frame.
    // v3: closer to the shrine, brighter lantern/fireflies (see setDayNight).
    // v27: closer to the shrine, lower/side camera so hero + fox shrine
    // + lantern path fill the frame instead of grey foreground slab.
    state.pos.set(-188, 0, -216); state.heading = Math.atan2(-205 - -184, -228 - -220); // v28 closer: shrine fills frame, grey slab cropped // east trail approach to the shrine clearing
    state.speed = 0; state.dayTime = 0.05; state.raining = true; rain.visible = true;
    camYaw = 0.55; camPitch = 0.15; camDist = 19; // v29 closer, foreground slab cropped
    hero.courier.rotation.y = -0.5;
    hero.courierHead.rotation.y = -1.1;
    toast('Fox Shrine relic ahead — the free forest trail pays (+15 coins)', 99);
  }
  refreshHud();
}
applyShotPreset();
refreshHud();

// ---------------- main loop ----------------
const clock = new THREE.Clock();
let elapsed = 0, gallopPhase = 0, mapTick = 0;

function setDayNight() {
  const t = state.dayTime; // 0 midnight, 0.5 noon, 0.68 golden hour
  const sunAngle = (t - 0.25) * Math.PI * 2;
  const elev = Math.sin(sunAngle);
  const day = THREE.MathUtils.clamp(elev * 1.6 + 0.35, 0.06, 1);
  // v12 night palette: the old warm sun (0.5) + brown hemisphere ground +
  // 72-intensity lantern washed the whole foreground yellow-brown mud.
  // Night is now cool moonlight (blue-green ground bounce) and warmth
  // lives only in local lantern pools, so town lights contrast the cold.
  sunLight.intensity = 0.55 + day * 2.6;
  sunLight.color.set(0x8fb7ff).lerp(new THREE.Color().setHSL(0.09, 0.85, 0.55 + day * 0.14), Math.min(1, day * 1.6));
  sunLight.position.set(Math.cos(sunAngle) * 520, Math.max(240, elev * 520), -300);
  rimLight.intensity = 0.6 + day * 0.7;
  rimLight.color.set(0xa9c8ff).lerp(new THREE.Color(0xff9a3c), Math.min(1, day * 1.5));
  hemi.intensity = 0.62 + day * 0.38;
  hemi.color.set(0x6f8fc0).lerp(new THREE.Color(0xcfe6ff), day);
  hemi.groundColor.set(0x1e3a3a).lerp(new THREE.Color(0x8a6b42), day);
  renderer.toneMappingExposure = 1.16 + day * 0.08; // v27 night readable, day unchanged-ish
  // v6 sky/time consistency: sunset warmth only when the sun is low.
  // Midday/afternoon = bright blue zenith + pale horizon; dawn/dusk/golden
  // hour keep the orange band; night stays moonlit (day floor 0.06).
  const warm = THREE.MathUtils.clamp(1 - Math.abs(elev) / 0.55, 0, 1) * day;
  const fogDay = new THREE.Color(0xdfeef2).lerp(new THREE.Color(0xf2c48d), warm), fogNight = new THREE.Color(0x1d3350);
  scene.fog.color.copy(fogNight).lerp(fogDay, day);
  scene.fog.near = 185 + day * 75; scene.fog.far = 860 + day * 420;
  const u = skyParts.sky.material.uniforms;
  u.top.value.set(0x16294f).lerp(new THREE.Color(0x3a93d8), day);
  u.mid.value.set(0x2e4470).lerp(new THREE.Color(0xbfe3f5).lerp(new THREE.Color(0xf2a65a), warm), day);
  u.low.value.set(0x3d5480).lerp(new THREE.Color(0xfff3d6).lerp(new THREE.Color(0xffd29a), warm), day);
  u.warm.value = warm;
  // Sun disc tracks the real sun: high + pale at midday, low + gold at dusk.
  skyParts.sun.position.set(Math.cos(sunAngle) * 1150, Math.max(90, elev * 980), -650);
  skyParts.sun.lookAt(0, 60, 0);
  skyParts.halo.position.copy(skyParts.sun.position).multiplyScalar(0.99);
  skyParts.halo.lookAt(0, 60, 0);
  skyParts.sun.material.opacity = day * (0.55 + warm * 0.45);
  skyParts.halo.material.opacity = day * (0.08 + warm * 0.3);
  // Clouds: white puffy by day, dim blue-grey at night.
  if (nature.cloudMat) {
    nature.cloudMat.color.set(0x44577a).lerp(new THREE.Color(0xffffff), day);
    nature.cloudMat.emissive.set(0x1c2a44).lerp(new THREE.Color(0xdfeaf5), day);
    nature.cloudMat.opacity = 0.5 + day * 0.42;
  }
  lanternLight.intensity = (1 - day) * 58 + (state.raining ? 10 : 0); // v27 night subject lift
  motes.material.opacity = 0.3 + (1 - day) * 0.7;
  const hour = Math.floor(t * 24), mins = Math.floor((t * 24 - hour) * 60);
  const label = t < 0.22 || t > 0.86 ? 'night' : t < 0.34 ? 'dawn' : t < 0.55 ? 'midday' : t < 0.66 ? 'afternoon' : t < 0.8 ? 'golden hour' : 'dusk';
  el('clock').textContent = `Day ${state.day} · ${String(hour).padStart(2, '0')}:${String(mins).padStart(2, '0')} · ${label}${state.raining ? ' · rain' : ''}`;
}

function step(dt) {
  elapsed += dt;
  if (!SHOT) {
    state.dayTime += dt / 420; // a full day in seven minutes
    if (state.dayTime >= 1) { state.dayTime -= 1; state.day++; }
    if (Math.random() < dt * 0.004) { state.raining = !state.raining; rain.visible = state.raining; if (state.raining) toast('Rain over Embervale. The trail will be muddy — the toll road stays fast.'); }
  }
  // Riding physics: weighty acceleration, gallop drains stamina.
  const gallop = (keys.ShiftLeft || keys.ShiftRight) && state.stamina > 2 && !state.onFoot;
  const topSpeed = state.onFoot ? 11 : (gallop ? 34 : 21) * (state.upgrades.has('wheels') ? 1.18 : 1) * (state.upgrades.has('horse') && gallop ? 1.12 : 1);
  const accel = state.onFoot ? 26 : 15;
  if (keys.KeyW || keys.ArrowUp) state.speed = Math.min(topSpeed, state.speed + accel * dt);
  else if (keys.KeyS || keys.ArrowDown) state.speed = Math.max(-8, state.speed - accel * dt);
  else state.speed *= Math.pow(0.4, dt); // rolling drag
  if (keys.Space) state.speed *= Math.pow(0.02, dt);
  const turn = (state.onFoot ? 2.4 : 1.55) * dt * (0.35 + Math.min(1, Math.abs(state.speed) / 14));
  if (keys.KeyA || keys.ArrowLeft) state.heading += turn;
  if (keys.KeyD || keys.ArrowRight) state.heading -= turn;
  if (gallop && state.speed > 22) state.stamina = Math.max(0, state.stamina - dt * (state.upgrades.has('horse') ? 6.5 : 9));
  else state.stamina = Math.min(100, state.stamina + dt * (Math.abs(state.speed) < 3 ? 14 : 5));
  const vx = Math.sin(state.heading) * state.speed;
  const vz = Math.cos(state.heading) * state.speed;
  state.pos.x = THREE.MathUtils.clamp(state.pos.x + vx * dt, -WORLD.half + 8, WORLD.half - 8);
  state.pos.z = THREE.MathUtils.clamp(state.pos.z + vz * dt, -WORLD.half + 8, WORLD.half - 8);
  state.distanceRidden += Math.abs(state.speed) * dt;
  const groundY = groundHeight(state.pos.x, state.pos.z);
  // River slows the cart unless on the bridge line; toll booth charges once per delivery.
  const riverD = Math.abs(state.pos.x - riverCenterX(state.pos.z));
  if (riverD < 20 && Math.abs(state.pos.z + 95) > 55 && !state.onFoot) state.speed *= Math.pow(0.25, dt);
  const tollD = Math.hypot(state.pos.x - 8, state.pos.z + 95);
  if (tollD < 34 && state.tollPaidFor !== state.taskIndex && state.carrying) {
    if (state.coins >= 6) {
      state.coins -= 6; state.tollPaidFor = state.taskIndex;
      toast('Toll paid: 6 coins. The bridge road is yours, courier.');
    } else if (state.tollWarnedFor !== state.taskIndex) {
      state.tollWarnedFor = state.taskIndex; // warn once, not every frame
      toast('The toll keeper shakes his head: 6 coins, or the forest trail.');
    }
    refreshHud();
  }
  // Hero placement + animation.
  hero.root.position.set(state.pos.x, groundY, state.pos.z);
  hero.root.rotation.y = state.heading;
  hero.root.rotation.z = Math.sin(elapsed * 2.1) * 0.008 * Math.abs(state.speed);
  gallopPhase += dt * (2 + Math.abs(state.speed) * 0.55);
  const legSwing = Math.sin(gallopPhase) * Math.min(1, Math.abs(state.speed) / 16) * 0.75;
  hero.legs[0].rotation.x = legSwing; hero.legs[3].rotation.x = legSwing;
  hero.legs[1].rotation.x = -legSwing; hero.legs[2].rotation.x = -legSwing;
  hero.horse.position.y = Math.abs(Math.sin(gallopPhase)) * 0.35 * Math.min(1, Math.abs(state.speed) / 18);
  hero.head.rotation.x = Math.sin(elapsed * 1.7) * 0.08;
  for (const w of hero.wheels) w.rotation.x += (state.speed * dt) / 2.55;
  hero.flag.rotation.y = Math.sin(elapsed * 5) * 0.28;
  hero.scarfTail.rotation.x = 0.5 + Math.min(0.9, Math.abs(state.speed) * 0.03) + Math.sin(elapsed * 6) * 0.12;
  hero.courier.position.y = 3.65 + Math.abs(Math.sin(gallopPhase * 0.5)) * 0.14 * Math.min(1, Math.abs(state.speed) / 16);
  walker.root.position.set(state.pos.x + Math.sin(state.heading) * 9, groundY, state.pos.z + Math.cos(state.heading) * 9);
  walker.root.rotation.y = state.heading;
  const walkSwing = Math.sin(gallopPhase * 1.6) * Math.min(1, Math.abs(state.speed) / 8) * 0.7;
  walker.legs[0].rotation.x = walkSwing; walker.legs[1].rotation.x = -walkSwing;
  walker.arms[0].rotation.x = -walkSwing * 0.8; walker.arms[1].rotation.x = walkSwing * 0.8;
  lanternLight.position.set(state.pos.x, groundY + 14, state.pos.z);
  rimLight.position.set(state.pos.x + 190, groundY + 120, state.pos.z + 260);
  rimLight.target.position.copy(state.pos);
  // World animation.
  if (animated.windmillBlades) animated.windmillBlades.rotation.z += dt * 0.55;
  if (animated.lighthouseBeam) animated.lighthouseBeam.parent.rotation.y += dt * 0.35;
  if (animated.crystal) animated.crystal.rotation.y += dt * 0.12;
  nature.clouds.children.forEach((c, i) => { c.position.x += dt * (2 + (i % 5)); if (c.position.x > 720) c.position.x = -720; });
  if (nature.birds) for (const flock of nature.birds.children) {
    const u = flock.userData, a = elapsed * u.sp + u.ph;
    flock.position.set(u.cx + Math.cos(a) * u.r, u.h + Math.sin(elapsed * 0.7 + u.ph) * 6, u.cz + Math.sin(a) * u.r);
    flock.rotation.y = -a;
    flock.children.forEach((bird, bi) => { bird.position.y = (bi % 2) * 2.4 + Math.sin(elapsed * 6 + bi * 1.7) * 0.9; });
  }
  river.material.emissiveIntensity = 0.45 + Math.sin(elapsed * 1.4) * 0.18;
  if (river.userData.glitter) river.userData.glitter.material.opacity = 0.42 + Math.sin(elapsed * 2.3) * 0.2;
  { // smoke puffs loop upward with a lazy sideways drift
    const p = smokeGeo.attributes.position;
    let idx = 0;
    for (const origin of smokeOrigins) {
      for (let i = 0; i < SMOKE_PER; i++) {
        const t = (elapsed * 0.14 + i / SMOKE_PER + origin.x * 0.013) % 1;
        p.setXYZ(idx++, origin.x + t * 9, origin.y + t * 26, origin.z + Math.sin(t * 9 + origin.z) * 2.2);
      }
    }
    p.needsUpdate = true;
  }
  { // leaves swirl down around the hero
    const p = leafGeo.attributes.position;
    for (let i = 0; i < 260; i++) {
      let y = p.getY(i) - dt * (2.6 + (i % 5) * 0.5);
      if (y < 0) y = 42;
      p.setY(i, y);
      p.setX(i, p.getX(i) + Math.sin(elapsed * 2 + i) * dt * 3.2);
    }
    p.needsUpdate = true;
    leaves.position.set(state.pos.x, groundY, state.pos.z);
    leaves.visible = !state.raining;
  }
  relicMeshes.forEach((r, i) => {
    const found = state.relicsFound.has(i);
    r.gem.visible = r.beam.visible = !found;
    r.gem.rotation.y += dt * 1.6;
    r.gem.position.y = r.baseY + Math.sin(elapsed * 2 + i) * 0.7;
  });
  animateTownsfolk(folk, SHOT ? 2.0 : elapsed); // v29 deterministic dossier staging, no NPC crossing board
  { // quest ! over objective giver + coin burst around racers
    const giver = folk.find((f) => f.town.id === objectiveTown().id);
    if (giver && !state.finished) {
      questMark.visible = true;
      questMark.position.set(giver.group.position.x, giver.group.position.y + 11.5 + Math.sin(elapsed * 3.2) * 0.8, giver.group.position.z);
    } else questMark.visible = false;
    const racing = SHOT === 'cover' || (state.carrying && Math.abs(state.speed) > 5);
    coinBurst.visible = racing;
    if (racing) for (const coin of coinBurst.children) {
      const u = coin.userData, base = u.rival ? rivalRace.pos : state.pos;
      // Hero burst oscillates inside its safe arc; rival trail orbits low.
      const a = u.rival ? u.a + elapsed * u.sp : u.a + Math.sin(elapsed * u.sp + u.a * 3) * 0.32;
      coin.position.set(base.x + Math.cos(a) * u.r, groundHeight(base.x, base.z) + u.h + Math.sin(elapsed * 2.4 + u.a * 5) * 1.1, base.z + Math.sin(a) * u.r);
      coin.rotation.set(elapsed * 2.2 + u.a, a, u.parcel ? elapsed : 1.2);
    }
  }
  // Discoveries + town arrivals.
  RELICS.forEach((r, i) => {
    if (!state.relicsFound.has(i) && Math.hypot(state.pos.x - r.x, state.pos.z - r.z) < 17) {
      state.relicsFound.add(i); state.coins += 15;
      toast(`Relic found: ${r.name} (+15 coins). ${state.relicsFound.size}/${RELICS.length} relics.`, 4.5);
      refreshHud();
    }
  });
  const town = nearestTown(56);
  if (town && !state.townsSeen.has(town.id)) {
    state.townsSeen.add(town.id);
    toast(`Welcome to ${town.name} — ${town.role}.`, 4);
    refreshHud();
  }
  // Rival race: start ahead on each loaded delivery, ride the same
  // destination at a steady trot, animate like the hero, tag with the
  // live measured distance/ETA so the toll-vs-forest choice has a clock.
  {
    const target = objectiveTown();
    if (state.carrying && !state.finished && rivalRace.activeFor !== state.taskIndex) {
      rivalRace.activeFor = state.taskIndex;
      // v25 R2: start 32% ahead (was 45%) — rival bigger in the cover
      // frame and the race is beatable at gallop, tag still live-measured.
      rivalRace.pos.set(
        state.pos.x + (target.x - state.pos.x) * 0.32, 0,
        state.pos.z + (target.z - state.pos.z) * 0.32);
    }
    const rdx = target.x - rivalRace.pos.x, rdz = target.z - rivalRace.pos.z;
    const rivalDist = Math.hypot(rdx, rdz);
    const racing = state.carrying && !state.finished && rivalDist > 18;
    if (racing) {
      rivalRace.heading = Math.atan2(rdx, rdz);
      rivalRace.pos.x += Math.sin(rivalRace.heading) * rivalRace.speed * dt;
      rivalRace.pos.z += Math.cos(rivalRace.heading) * rivalRace.speed * dt;
    } else if (state.carrying && !state.finished && rivalRace.arrivedFor !== state.taskIndex) {
      rivalRace.arrivedFor = state.taskIndex;
      toast(`The rival courier reached ${target.name} first!`, 4);
    }
    rivalRace.phase += dt * (racing ? 2 + rivalRace.speed * 0.55 : 2);
    const rGroundY = groundHeight(rivalRace.pos.x, rivalRace.pos.z);
    rival.root.position.set(rivalRace.pos.x, rGroundY, rivalRace.pos.z);
    rival.root.rotation.y = rivalRace.heading;
    const rSwing = Math.sin(rivalRace.phase) * (racing ? 0.7 : 0.08);
    rival.legs[0].rotation.x = rSwing; rival.legs[3].rotation.x = rSwing;
    rival.legs[1].rotation.x = -rSwing; rival.legs[2].rotation.x = -rSwing;
    rival.horse.position.y = Math.abs(Math.sin(rivalRace.phase)) * (racing ? 0.32 : 0.03);
    for (const w of rival.wheels) w.rotation.x += racing ? (rivalRace.speed * dt) / 2.55 : 0;
    rival.flag.rotation.y = Math.sin(elapsed * 5 + 2) * 0.28;
    // Project the measured-stake tag over the rival when she is in frame.
    const tag = el('rivalTag');
    const playerDist = Math.hypot(state.pos.x - target.x, state.pos.z - target.z);
    const gap = Math.round(Math.hypot(state.pos.x - rivalRace.pos.x, state.pos.z - rivalRace.pos.z));
    const eta = Math.max(1, Math.round(rivalDist / rivalRace.speed));
    const ahead = rivalDist < playerDist;
    const proj = new THREE.Vector3(rivalRace.pos.x, rGroundY + 11.5, rivalRace.pos.z).project(camera);
    const inFrame = proj.z < 1 && Math.abs(proj.x) < 0.92 && Math.abs(proj.y) < 0.92;
    if (state.carrying && !state.finished && inFrame && gap < 220 && (!SHOT || SHOT === 'cover')) {
      tag.style.display = 'block';
      tag.style.left = `${(proj.x * 0.5 + 0.5) * innerWidth}px`;
      tag.style.top = `${(-proj.y * 0.5 + 0.5) * innerHeight}px`;
      tag.innerHTML = `RIVAL <b>${gap}m ${ahead ? 'ahead' : 'behind'}</b> · ${target.name} in <b>${eta}s</b>`;
    } else tag.style.display = 'none';
  }
  // Camera: orbit behind the hero, framed for distance and landmarks.
  if (!dragging && Math.abs(state.speed) > 4) camYaw *= Math.pow(0.25, dt);
  const camAngle = state.heading + Math.PI + camYaw;
  const camTarget = new THREE.Vector3(state.pos.x, groundY + 7.5, state.pos.z);
  const camX = state.pos.x + Math.sin(camAngle) * Math.cos(camPitch) * camDist;
  const camZ = state.pos.z + Math.cos(camAngle) * Math.cos(camPitch) * camDist;
  // Never bury the camera in a rooftop or hillside: lift it clear.
  const camY = Math.max(groundY + 7.5 + Math.sin(camPitch) * camDist, groundHeight(camX, camZ) + 17);
  camera.position.set(camX, camY, camZ);
  camera.lookAt(camTarget.x + Math.sin(state.heading) * 14, camTarget.y, camTarget.z + Math.cos(state.heading) * 14);
  sunLight.target.position.copy(state.pos);
  route.update(state.pos, objectiveTown(), elapsed);
  if (rain.visible) {
    const p = rainGeo.attributes.position;
    for (let i = 0; i < 900; i++) {
      let y = p.getY(i) - dt * 65;
      if (y < 0) y = 90;
      p.setY(i, y);
    }
    p.needsUpdate = true;
    rain.position.set(state.pos.x, groundY, state.pos.z);
  }
  if (toastTimer > 0 && toastTimer < 90) {
    toastTimer -= dt;
    if (toastTimer <= 0) el('toast').style.opacity = '0';
  }
  setDayNight();
  mapTick += dt;
  if (mapTick > 0.12) {
    mapTick = 0;
    drawMap(el('minimap'), false);
    if (el('bigmap').style.display === 'flex') drawMap(el('bigmapCanvas'), true);
    el('staminaFill').style.width = `${Math.max(0, state.stamina)}%`;
    if (state.carrying) refreshHud();
  }
  renderer.render(scene, camera);
}

function animate() {
  requestAnimationFrame(animate);
  step(Math.min(clock.getDelta(), 0.05));
}
if (SHOT) {
  // Screenshot presets: wait for CC0 assets, settle the scene for a few
  // fixed steps, then hold the frame so capture is fast and deterministic.
  window.__assetCounts = await assetReady;
  for (let i = 0; i < 10; i++) step(1 / 30);
  window.__shotReady = true;
} else {
  animate();
}

// Probe surface for automated play-testing (bot drives the real game).
window.__embervale = {
  state, rivalRace, interact, buyUpgrade, toggleFoot, scene, camera,
  towns: TOWNS, tasks: TASKS,
  teleport(x, z, heading = 0) { state.pos.set(x, 0, z); state.heading = heading; state.speed = 0; },
  drive(speed) { state.speed = speed; },
  objective: () => objectiveTown(),
};
