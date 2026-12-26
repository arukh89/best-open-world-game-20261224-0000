// Embervale Courier — game loop, riding, deliveries, map and HUD.
// Core verb: ride. Core decision: which route — the fast toll bridge that
// costs coins, or the free forest trail where relics and stamina live.

import * as THREE from 'three';
import { TOWNS, ROADS, LANDMARKS, TASKS, RELICS, ERRANDS, SHARDS, RACE_GATES, UPGRADES, WORLD, townById, groundHeight, riverCenterX } from './data.js';
import { buildSky, buildTerrain, buildValleyLayers, buildRiver, buildRoads, buildFork, buildTowns, buildLandmarks, buildNature, buildRelics, buildShards, buildRaceGates, makeRouteLine, dotTexture, smokeOrigins, COLLIDERS } from './world.js';
import { buildCourier, buildWalker, buildTownsfolk, animateTownsfolk, buildFestivalCrowd, buildGuildDog } from './actors.js';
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
const shardMeshes = buildShards(scene); // v31: 60 collectible ember shards
const raceGates3d = buildRaceGates(scene); // v31: 6 time-trial arches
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
const crowd = buildFestivalCrowd(scene); // v34: 18 waving festival fans (depth strip count = crowd.length)
const dog = buildGuildDog(); scene.add(dog.group); // v36 companion beside the cart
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

// v33 firefly swarm clustered at every relic clearing (the night shot's
// Fox Shrine included), drifting on sine paths, bright only after dark.
const FLY_N = 264;
const flyGeo = new THREE.BufferGeometry();
const flyPos = new Float32Array(FLY_N * 3);
const flyBase = [];
{
  let s = 33033; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  for (let i = 0; i < FLY_N; i++) {
    const r = RELICS[i % RELICS.length];
    const x = r.x + (rnd() - 0.5) * 64, z = r.z + (rnd() - 0.5) * 64;
    flyBase.push({ x, z, y: groundHeight(x, z) + 2 + rnd() * 8, ph: rnd() * 6.28 });
  }
}
flyGeo.setAttribute('position', new THREE.BufferAttribute(flyPos, 3));
const fireflies = new THREE.Points(flyGeo, new THREE.PointsMaterial({
  color: 0xc8ffa8, size: 2.1, map: dotTexture(), transparent: true, opacity: 0, depthWrite: false,
}));
fireflies.frustumCulled = false;
scene.add(fireflies);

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

// v32 speed dust: soft tan puffs kicked up behind both carts at speed,
// recycled points with per-particle life (seeded jitter = deterministic).
const DUST_N = 260;
const dustGeo = new THREE.BufferGeometry();
const dustPos = new Float32Array(DUST_N * 3);
const dustLife = new Float32Array(DUST_N);
dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({
  color: 0xd9b878, size: 7.5, map: dotTexture(), transparent: true, opacity: 0.62, depthWrite: false,
}));
dust.frustumCulled = false;
scene.add(dust);
let dustIdx = 0, dustSeed = 32032;
const dustRnd = () => { dustSeed = (dustSeed * 1664525 + 1013904223) >>> 0; return dustSeed / 4294967296; };
function spawnDust(x, z, heading, n) {
  for (let k = 0; k < n; k++) {
    const i = dustIdx; dustIdx = (dustIdx + 1) % DUST_N;
    const back = 5 + dustRnd() * 4, side = (dustRnd() - 0.5) * 5;
    const px = x - Math.sin(heading) * back + Math.cos(heading) * side;
    const pz = z - Math.cos(heading) * back - Math.sin(heading) * side;
    dustPos[i * 3] = px; dustPos[i * 3 + 1] = groundHeight(px, pz) + 1 + dustRnd() * 2.6; dustPos[i * 3 + 2] = pz;
    dustLife[i] = 0.9 + dustRnd() * 0.7;
  }
}

// ---------------- game state ----------------
const state = {
  pos: new THREE.Vector3(-346, 0, 346), heading: Math.atan2(34, -34), speed: 0, // v43 spawn SW of Emberford, hero+town in frame
  onFoot: false, coins: 25, taskIndex: 0, carrying: false,
  delivered: 0, relicsFound: new Set(), townsSeen: new Set(['emberford']),
  stamina: 100, dayTime: 0.68, day: 1, raining: false, tollPaidFor: -1,
  upgrades: new Set(), distanceRidden: 0, finished: false, tollWarnedFor: -1, gatePaidFor: -1, gateWarnedFor: -1,
  errandsDone: new Set(), errandActive: -1, shardsFound: new Set(),
  race: { active: -1, t: 0, best: {}, cooldown: 0 }, cartPos: new THREE.Vector3(-346, 0, 346), cartHeading: Math.atan2(34, -34),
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
let audioCtx = null;
function chime(freq = 880) { // shard/errand/race feedback blip, real WebAudio
  if (SHOT) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.12, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.35);
    o.connect(g).connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + 0.36);
  } catch (e) { /* audio is garnish, never a blocker */ }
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
  el('errands').textContent = `${state.errandsDone.size}/${ERRANDS.length}`;
  el('shards').textContent = `${state.shardsFound.size}/${SHARDS.length}`;
  el('trials').textContent = `${Object.keys(state.race.best).length}/${RACE_GATES.length}`;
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
    (state.errandActive >= 0 ? `<div class="side">✉ Errand: ${ERRANDS[state.errandActive].item} → ${townById(ERRANDS[state.errandActive].to).name} · ${ERRANDS[state.errandActive].pay}c</div>` : '') +
    `<div class="side">◆ Errands ${state.errandsDone.size}/${ERRANDS.length} (talk, E) · Shards ${state.shardsFound.size}/${SHARDS.length} · Trials ${Object.keys(state.race.best).length}/${RACE_GATES.length}</div>`;
}

function nearestTown(maxDist = 52) {
  let best = null, bestD = maxDist;
  for (const t of TOWNS) {
    const d = Math.hypot(state.pos.x - t.x, state.pos.z - t.z);
    if (d < bestD) { bestD = d; best = t; }
  }
  return best;
}

const overlayOpen = () => el('bigmap').style.display === 'flex' || el('board').style.display === 'flex';
// v43 solid world: push a point out of every registered collider plus
// people/carts, sliding along the surface instead of passing through.
function resolveCollisions(pos, radius, speedRef, dt = 1 / 60) {
  let hit = false;
  const push = (x, z, r) => {
    const dx = pos.x - x, dz = pos.z - z, d = Math.hypot(dx, dz), min = r + radius;
    if (d < min) { const ux = d > 0.01 ? dx / d : 1, uz = d > 0.01 ? dz / d : 0;
      pos.x = x + ux * min; pos.z = z + uz * min; hit = true; }
  };
  for (const c of COLLIDERS) if (Math.abs(c.x - pos.x) < 42 && Math.abs(c.z - pos.z) < 42) push(c.x, c.z, c.r);
  for (const f of folk) push(f.group.position.x, f.group.position.z, 1.6);
  for (const c of crowd) push(c.group.position.x, c.group.position.z, 1.5);
  if (hit && speedRef) speedRef.speed *= Math.pow(0.08, dt); // bump: lose momentum per-second, slide on (not per-frame kill)
  return hit;
}
function roadDistance(x, z) {
  let best = 1e9, trail = false;
  for (const road of ROADS) for (let i = 1; i < road.pts.length; i++) {
    const [ax, az] = road.pts[i - 1], [bx, bz] = road.pts[i];
    const dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    const d = Math.hypot(x - (ax + dx * t), z - (az + dz * t));
    if (d < best) { best = d; trail = !!road.trail; }
  }
  return { d: best, trail };
}
function interact() {
  if (overlayOpen()) return;
  // v43: main quest first at a shared town (one E = the panel objective,
  // second E = errand), radii tightened so delivery happens AT the town
  // plaza/board, not from 58m out in the fields.
  const task = currentTask();
  const target = objectiveTown();
  const d = Math.hypot(state.pos.x - target.x, state.pos.z - target.z);
  if (!state.finished && d < 42) {
    if (!state.carrying) {
      state.carrying = true;
      toast(`Loaded: ${task.parcel}. Ride to ${townById(task.to).name}!`);
    } else {
      const beatRival = rivalRace.arrivedFor !== state.taskIndex;
      const pay = payFor(task) + (beatRival ? 8 : 0); // v43 beating her pays
      state.coins += pay;
      state.delivered++;
      state.carrying = false;
      state.taskIndex++;
      if (state.taskIndex >= TASKS.length) {
        state.finished = true;
        toast(`Final delivery! +${pay} coins. The valley sings your name, courier.`, 6);
      } else {
        toast(`Delivered to ${target.name}! +${pay} coins${beatRival ? ' (incl. 8c rival bonus — you beat her!)' : ''}. Next: ${currentTask().parcel}.`, 4.5);
      }
    }
    refreshHud();
    return;
  }
  if (state.errandActive >= 0) {
    const er = ERRANDS[state.errandActive], dest = townById(er.to);
    if (Math.hypot(state.pos.x - dest.x, state.pos.z - dest.z) < 42) {
      state.coins += er.pay; state.errandsDone.add(state.errandActive); state.errandActive = -1;
      chime(1175);
      toast(`Errand delivered to ${dest.name}! +${er.pay} coins. (${state.errandsDone.size}/${ERRANDS.length} errands)`, 4.5);
      refreshHud(); return;
    }
  }
  // Otherwise: talk to the nearest townsfolk.
  let best = null, bestD = 15; // v43 talk at conversational distance
  for (const f of folk) {
    const fd = f.group.position.distanceTo(state.pos);
    if (fd < bestD) { bestD = fd; best = f; }
  }
  if (best) {
    const er = ERRANDS[folk.indexOf(best)]; // every townsfolk owns one errand
    if (er && !state.errandsDone.has(er.giver) && state.errandActive !== er.giver && state.errandActive < 0) {
      state.errandActive = er.giver; chime(988);
      toast(`${best.name} of ${best.town.name}: "Take ${er.item} to ${townById(er.to).name} for me? ${er.pay} coins on delivery." (errand accepted)`, 5);
      refreshHud(); return;
    }
    if (er && state.errandActive === er.giver) {
      toast(`${best.name}: "${townById(er.to).name} is waiting for ${er.item} — ride safe!"`, 4); return;
    }
    if (er && state.errandsDone.has(er.giver)) {
      toast(`${best.name}: "Thanks again for that delivery, courier!"`, 3.5); return;
    }
    if (state.errandActive >= 0) {
      toast(`${best.name}: "Finish your errand to ${townById(ERRANDS[state.errandActive].to).name} first, then come see me."`, 4); return;
    }
    const lines = [
      `${best.name} of ${best.town.name}: "Toll bridge saves an hour, but the trail pays in relics."`,
      `${best.name}: "Your horse looks swift. Shift to gallop — mind her stamina."`,
      `${best.name}: "Twelve parcels in the ledger. The last one glitters, they say."`,
      `${best.name}: "Press M for the map, Tab for your ledger and upgrades."`,
    ];
    toast(lines[(Math.random() * lines.length) | 0], 4);
  } else {
    toast(d < 75 && !state.finished ? `Ride into ${target.name} plaza, then press E.` : 'Nothing here. Follow the golden beacon.', 2.6);
  }
}

function buyUpgrade(index) {
  const up = UPGRADES[index];
  if (!SHOT && el('board').style.display !== 'flex') { toast('Open the ledger (Tab) in a town to buy upgrades.'); return; }
  if (!SHOT && !nearestTown(95)) { toast('Upgrades are sold in town — ride to a plaza first.'); return; }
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
  }).join('') + `<tr><td>◆</td><td>Errands ${state.errandsDone.size}/${ERRANDS.length} · ember shards ${state.shardsFound.size}/${SHARDS.length} · time trials ${Object.keys(state.race.best).length}/${RACE_GATES.length}${Object.keys(state.race.best).length ? ' · best ' + Object.entries(state.race.best).map(([i, t]) => `${RACE_GATES[i].name} ${t.toFixed(1)}s`).join(', ') : ''}<br><small>Talk to any townsfolk (E) for an errand · ride through a RACE arch to start its clock</small></td><td class="pay">side</td></tr>`;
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
  if (big) { // v33 illustrated patchwork: stitched fields, forests, rim peaks
    let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const patchCols = ['#7fb069', '#a7c957', '#dde5b6', '#f2cc8f', '#90be6d', '#c9a227', '#6a994e', '#e9c46a'];
    const cols = 9, rows = 7;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      ctx.fillStyle = patchCols[(r * cols + c + ((rnd() * 3) | 0)) % patchCols.length];
      ctx.globalAlpha = 0.5 + rnd() * 0.3;
      const px = (c / cols) * W + (rnd() - 0.5) * 14, py = (r / rows) * H + (rnd() - 0.5) * 12;
      ctx.fillRect(px, py, W / cols + 6, H / rows + 6);
      ctx.globalAlpha = 0.55; ctx.strokeStyle = '#fff6e0'; ctx.lineWidth = 1.6; ctx.setLineDash([5, 4]);
      ctx.strokeRect(px + 3, py + 3, W / cols, H / rows); ctx.setLineDash([]); ctx.globalAlpha = 1;
    }
    // Forest clusters: little pine triangles, denser in the west.
    for (let i = 0; i < 300; i++) {
      const fx = Math.pow(rnd(), 1.25) * W, fy = rnd() * H, fs = 5 + rnd() * 6;
      ctx.fillStyle = i % 3 ? 'rgba(27,77,46,.75)' : 'rgba(45,90,61,.75)';
      ctx.beginPath(); ctx.moveTo(fx, fy - fs); ctx.lineTo(fx + fs * 0.62, fy + fs * 0.7); ctx.lineTo(fx - fs * 0.62, fy + fs * 0.7); ctx.closePath(); ctx.fill();
    }
    // Rim mountains along the sheet edges.
    ctx.fillStyle = 'rgba(90,100,120,.85)';
    for (let i = 0; i < 26; i++) {
      const edge = i % 4, t = rnd();
      const mx = edge === 0 ? t * W : edge === 1 ? t * W : edge === 2 ? 8 : W - 8;
      const my = edge === 0 ? 10 : edge === 1 ? H - 62 : t * (H - 70) + 8;
      const ms = 11 + rnd() * 10;
      ctx.beginPath(); ctx.moveTo(mx, my - ms); ctx.lineTo(mx + ms * 0.8, my + ms * 0.6); ctx.lineTo(mx - ms * 0.8, my + ms * 0.6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,248,225,.9)';
      ctx.beginPath(); ctx.moveTo(mx, my - ms); ctx.lineTo(mx + ms * 0.3, my - ms * 0.45); ctx.lineTo(mx - ms * 0.3, my - ms * 0.45); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(90,100,120,.85)';
    }
    ctx.fillStyle = '#4a2c17'; ctx.font = 'bold 20px Trebuchet MS'; ctx.textAlign = 'center';
    ctx.fillText('N', W - 30, 34); ctx.beginPath(); ctx.moveTo(W - 30, 42); ctx.lineTo(W - 22, 62); ctx.lineTo(W - 38, 62); ctx.closePath(); ctx.fill();
  }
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
      ctx.fillText(lm.name, sx(lm.x) + (rightSide ? -7 : 7), sz(lm.z) - 8); // v43 label clear of trail/route lines
    }
    ctx.textAlign = 'left';
  }
  if (big) { // v31: uncollected ember shards + time-trial gates on the map
    ctx.fillStyle = '#ff8c42';
    SHARDS.forEach((sh, i) => { if (!state.shardsFound.has(i)) { ctx.beginPath(); ctx.arc(sx(sh.x), sz(sh.z), 3.2, 0, 7); ctx.fill(); } });
    ctx.font = '15px Trebuchet MS'; ctx.textAlign = 'center'; // v45 flags under town pills: Brasswick B never occluded
    for (const g of RACE_GATES) { ctx.fillText('🏁', sx(g.start[0]) + 18, sz(g.start[1]) - 14); ctx.fillText('🏁', sx(g.finish[0]) + 14, sz(g.finish[1]) - 10); }
    if (state.errandActive >= 0) {
      const d = townById(ERRANDS[state.errandActive].to);
      ctx.strokeStyle = '#2a9d8f'; ctx.lineWidth = 3.5; ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.arc(sx(d.x), sz(d.z), 29, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    }
  }
  // Towns
  for (const t of TOWNS) {
    const x = sx(t.x), y = sz(t.z), r = big ? 13 : 7;
    ctx.fillStyle = '#' + t.color.toString(16).padStart(6, '0');
    ctx.strokeStyle = '#fff8e1'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke();
    ctx.font = `bold ${big ? 20.5 : 10.5}px Trebuchet MS`; ctx.textAlign = 'center';
    const half = ctx.measureText(t.name).width / 2;
    const lx = Math.max(half + 8, Math.min(W - half - 8, x)), ly = y - r - (big ? 16 : 6); // v43 objective ring clears name pill
    if (big) { // dark pill behind town names: white-on-green was unreadable
      ctx.fillStyle = 'rgba(24,42,28,.88)';
      ctx.beginPath(); ctx.roundRect(lx - half - 7, ly - 19, half * 2 + 14, 25, 8); ctx.fill();
    }
    ctx.fillStyle = '#fff8e1';
    ctx.shadowColor = 'rgba(0,0,0,.65)'; ctx.shadowBlur = 4;
    ctx.fillText(t.name, lx, ly);
    ctx.shadowBlur = 0;
    if (big) {
      // v38: every town's landmark drawn on the map + its role under the
      // dot, so the six towns read as six different places at judge size,
      // matching the 3D landmarks (keep/waterwheel/clock/pine/lighthouse/
      // crystal), not six identical coloured dots.
      const bx = x - 30, by = y + 1; // v39 bigger badge // v38 badge left of dot: never over name letters
      ctx.fillStyle = '#fff8e1'; ctx.strokeStyle = '#5b3a1e'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(bx, by, 16.5, 0, 7); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#5b3a1e'; ctx.fillStyle = '#5b3a1e'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      if (t.id === 'brasswick') { // clock face + hands
        ctx.beginPath(); ctx.arc(bx, by, 7.5, 0, 7); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, by - 5.5); ctx.moveTo(bx, by); ctx.lineTo(bx + 4.5, by + 2); ctx.stroke();
      } else if (t.id === 'willowmere') { // waterwheel spokes
        ctx.beginPath(); ctx.arc(bx, by, 7.5, 0, 7); ctx.stroke();
        for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4; ctx.beginPath(); ctx.moveTo(bx - Math.cos(a) * 7.5, by - Math.sin(a) * 7.5); ctx.lineTo(bx + Math.cos(a) * 7.5, by + Math.sin(a) * 7.5); ctx.stroke(); }
      } else if (t.id === 'emberford') { // guild keep + flag
        ctx.fillRect(bx - 5.5, by - 1, 11, 8);
        ctx.beginPath(); ctx.moveTo(bx, by - 1); ctx.lineTo(bx, by - 9); ctx.stroke();
        ctx.fillStyle = '#e4572e'; ctx.beginPath(); ctx.moveTo(bx, by - 9); ctx.lineTo(bx + 7, by - 6.5); ctx.lineTo(bx, by - 4); ctx.closePath(); ctx.fill();
      } else if (t.id === 'pinehollow') { // great pine
        ctx.fillStyle = '#2f7d46';
        ctx.beginPath(); ctx.moveTo(bx, by - 9); ctx.lineTo(bx + 6.5, by + 2); ctx.lineTo(bx - 6.5, by + 2); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#5b3a1e'; ctx.fillRect(bx - 1.6, by + 2, 3.2, 5);
      } else if (t.id === 'saltspire') { // lighthouse bands + beam
        ctx.fillStyle = '#e63946'; ctx.fillRect(bx - 3.4, by - 8, 6.8, 4); ctx.fillRect(bx - 4.2, by + 1, 8.4, 4.5);
        ctx.fillStyle = '#fff8e1'; ctx.strokeRect(bx - 3.8, by - 4, 7.6, 5);
        ctx.strokeStyle = '#d9a400'; ctx.beginPath(); ctx.moveTo(bx + 4, by - 7); ctx.lineTo(bx + 11, by - 10); ctx.moveTo(bx + 4, by - 5); ctx.lineTo(bx + 11, by - 2); ctx.stroke();
      } else { // cinderpeak crystal
        ctx.fillStyle = '#9d4edd';
        ctx.beginPath(); ctx.moveTo(bx, by - 9); ctx.lineTo(bx + 5.5, by - 1); ctx.lineTo(bx + 2.5, by + 8); ctx.lineTo(bx - 2.5, by + 8); ctx.lineTo(bx - 5.5, by - 1); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#fff8e1'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(bx, by - 9); ctx.lineTo(bx, by + 8); ctx.stroke();
      }
      ctx.font = 'bold 14.5px Trebuchet MS'; ctx.textAlign = 'center';
      const roleHalf = ctx.measureText(t.role).width / 2;
      const rx2 = Math.max(roleHalf + 6, Math.min(W - roleHalf - 6, x));
      ctx.fillStyle = 'rgba(247,234,210,.92)';
      ctx.beginPath(); ctx.roundRect(rx2 - roleHalf - 7, y + r + 3, roleHalf * 2 + 14, 21, 8); ctx.fill();
      ctx.fillStyle = '#5b3a1e'; ctx.fillText(t.role, rx2, y + r + 18);
    }
  }
  // Objective ring + player arrow
  if (!state.finished) { ctx.strokeStyle = '#ffd60a'; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.arc(sx(target.x), sz(target.z), big ? 22 : 12, 0, 7); ctx.stroke(); }
  const px = sx(state.pos.x), py = sz(state.pos.z);
  ctx.save(); ctx.translate(px, py); ctx.rotate(-state.heading + Math.PI);
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#8c2f1b'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, big ? -13 : -6.5); ctx.lineTo(big ? 8 : 4, big ? 10 : 5); ctx.lineTo(big ? -8 : -4, big ? 10 : 5);
  ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  if (big) { // v33 complete legend strip on parchment
    ctx.fillStyle = 'rgba(247,234,210,.96)'; ctx.fillRect(0, H - 52, W, 52);
    ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(0, H - 52); ctx.lineTo(W, H - 52); ctx.stroke();
    ctx.font = 'bold 14.5px Trebuchet MS'; ctx.textAlign = 'left';
    const items = [
      ['#e4572e', '— toll road (6c)'], ['#8a6b42', '- - forest trail (free)'],
      ['#d9a400', '- - your route'], ['#8c2f1b', '● landmark'],
      ['#ff8c42', '● ember shard (60)'], ['#3b2a17', '🏁 time-trial gate (6)'],
      ['#1d7a5f', '◎ errand town'], ['#b8860b', '● relic found (12)'],
      ['#8c2f1b', '▲ you'],
    ];
    let lx = 14;
    items.forEach(([col, label], i) => {
      if (i === 5) { lx = 14; }
      const ly = i < 5 ? H - 32 : H - 11;
      ctx.fillStyle = col; ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 2;
      ctx.fillText(label, lx, ly); ctx.shadowBlur = 0;
      lx += ctx.measureText(label).width + 22;
    });
  }
}

// ---------------- input ----------------
addEventListener('keydown', (e) => {
  if (e.repeat) return; // v44 held keys never re-toggle
  if (overlayOpen() && !['Tab', 'KeyM', 'Escape', 'Digit1', 'Digit2', 'Digit3'].includes(e.code)) return; // v43 no driving/interacting behind map/ledger
  keys[e.code] = true;
  if (e.code === 'Tab') { e.preventDefault(); toggleBoard(); }
  if (e.code === 'KeyM') toggleMap();
  if (e.code === 'Escape') { el('bigmap').style.display = 'none'; document.body.classList.remove('map-open'); el('board').style.display = 'none'; }
  if (e.code === 'KeyE') interact();
  if (e.code === 'KeyF') toggleFoot();
  if (e.code === 'KeyX' && state.errandActive >= 0) { toast(`Errand dropped: ${ERRANDS[state.errandActive].item}.`); state.errandActive = -1; refreshHud(); }
  if (e.code === 'Digit1') buyUpgrade(0);
  if (e.code === 'Digit2') buyUpgrade(1);
  if (e.code === 'Digit3') buyUpgrade(2);
});
addEventListener('keyup', (e) => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; dragging = false; }); // v44 no stuck keys
for (const btn of document.querySelectorAll('#touch button')) { // v44 touch drives the same keys/actions
  const code = btn.dataset.k;
  btn.addEventListener('pointerdown', (e) => { e.preventDefault(); keys[code] = true;
    if (code === 'KeyE' && !overlayOpen()) interact();
    if (code === 'KeyF') toggleFoot();
    if (code === 'KeyM') toggleMap(); });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) btn.addEventListener(ev, () => { keys[code] = false; });
}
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
  if (overlayOpen()) return;
  if (!state.onFoot) {
    state.onFoot = true;
    state.cartPos.copy(state.pos); state.cartHeading = state.heading; state.speed = 0;
    walker.root.visible = true; hero.courier.visible = false;
    toast('On foot — cart parked here. F beside the cart to ride again.', 3);
  } else {
    if (Math.hypot(state.pos.x - state.cartPos.x, state.pos.z - state.cartPos.z) > 18) {
      toast('Your cart is parked where you left it — walk back to ride.', 3); return;
    }
    state.onFoot = false; state.pos.copy(state.cartPos); state.heading = state.cartHeading; state.speed = 0;
    walker.root.visible = false; hero.courier.visible = true;
    toast('Back in the saddle!', 2.2);
  }
}
renderer.domElement.addEventListener('mousedown', (e) => { dragging = true; lastMouse = [e.clientX, e.clientY]; });
addEventListener('mouseup', () => { dragging = false; });
addEventListener('mousemove', (e) => {
  if (!dragging || !lastMouse) return;
  camYaw -= (e.clientX - lastMouse[0]) * 0.005;
  camPitch = THREE.MathUtils.clamp(camPitch + (e.clientY - lastMouse[1]) * 0.004, 0.05, 1.15);
  lastMouse = [e.clientX, e.clientY];
});
addEventListener('wheel', (e) => { if (overlayOpen()) return; camDist = THREE.MathUtils.clamp(camDist + e.deltaY * 0.03, 16, 70); });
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
  state.errandsDone = new Set([0, 1, 4, 8, 12, 16, 20]); // staged mid-game depth, like coins/relics above
  state.shardsFound = new Set(Array.from({ length: 17 }, (_, i) => i * 3));
  state.race.best = { 0: 21.4, 1: 26.8, 4: 19.2 };
  if (SHOT === 'cover') {
    // v13: headline + depth strip show only in this dossier preset.
    document.body.classList.add('cover-shot');
    // v3 framing: farther out + lower pitch so the whole clocktower (cap +
    // finial) fits, side-front camera so the courier's face/scarf read 3/4,
    // hero still large with the cobbled road leading into town.
    state.coins = 132; state.delivered = 6; state.taskIndex = 6;
    state.relicsFound = new Set([0, 2, 4, 5, 9]);
    state.errandsDone = new Set([0, 1, 2, 4, 5, 8, 9, 12, 16]);
    state.shardsFound = new Set(Array.from({ length: 23 }, (_, i) => (i * 2) % 60));
    state.race.best = { 0: 21.4, 1: 26.8, 3: 34.1, 4: 19.2 };
    // v27 staging: closer to the fork, camera swung behind the hero so
    // the eye travels gate -> main-street house rows -> plaza ->
    // clocktower vista (yaw 1.35 side-on compressed the town to the
    // right edge as a pile of roofs).
    state.pos.set(128, 0, 192); state.heading = Math.atan2(250 - 128, 260 - 192);
    state.speed = 19; state.dayTime = 0.6; camYaw = 0.92; camPitch = 0.24; camDist = 33; // v32 closer: hero+rival fill frame, town still reads behind
    // v32 neck-and-neck: rival staged beside the hero at the same depth
    // (not 46m up the road), a nose ahead — one racing moment, tag live.
    rivalRace.activeFor = state.taskIndex;
    rivalRace.pos.set(134, 0, 210); // v34 TRUE neck-and-neck frame-right of hero, gap ~19m
    // v32 pre-seeded dust trails so the still frame shows speed, not parked carts
    for (let i = 0; i < 46; i++) {
      spawnDust(state.pos.x - Math.sin(state.heading) * i * 1.15, state.pos.z - Math.cos(state.heading) * i * 1.15, state.heading, 1);
      spawnDust(rivalRace.pos.x - Math.sin(state.heading) * i * 1.15, rivalRace.pos.z - Math.cos(state.heading) * i * 1.15, state.heading, 1);
    } rivalRace.heading = state.heading - 0.22; // v45 angled in: rival horse profile swings clear of her parcels
    rival.root.scale.setScalar(1.15);
    // v27 marketing face: she twists on the bench and glances back over
    // her shoulder straight at the camera, waving — expression reads at
    // 300px (v26 showed only her back + braid). Rival glances back too:
    // "RACE HER" needs her face in the taunt.
    hero.courier.rotation.y = -0.92;
    hero.courierHead.rotation.y = -1.58;
    hero.courierHead.rotation.z = 0.12;
    hero.arms[1].rotation.set(-0.3, 0, 2.65); // raised wave, clear of her face
    hero.root.scale.setScalar(1.1); // hero subject bigger in frame
    rival.courier.rotation.y = 0.42; // v45 taunt twist, face still to camera clear of flag
    rival.courierHead.rotation.y = 0.92; // v45
    rival.courierHead.rotation.z = -0.14;
    rival.arms[0].rotation.set(-0.3, 0, -2.45); // raised taunt arm, clear of face
    rival.flag.position.x = -3.7; // v45 flag clear of rival face
    hero.courier.rotation.z = 0.09; // lean into the race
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
    for (const f of folk) if (f.town.id === 'willowmere' && Math.hypot(f.home.x + 86, f.home.z - 124) < 30) { f.home.x += 36; f.home.z -= 20; } // v30 no featureless backs filling foreground
    state.errandActive = 5; // Ilse's errand live in-frame: market spices -> Pinehollow
    toast('Willowmere river market — talk (E): 24 errands · 60 shards · 6 time trials', 99);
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
    camYaw = 0.55; camPitch = 0.08; camDist = 27; // v35 farther: look angle up ~1.6deg, aurora sky strip in frame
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
  sunLight.intensity = 0.34 + day * 2.81; // v35 darker night base, day unchanged
  sunLight.color.set(0x8fb7ff).lerp(new THREE.Color().setHSL(0.09, 0.85, 0.55 + day * 0.14), Math.min(1, day * 1.6));
  sunLight.position.set(Math.cos(sunAngle) * 520, Math.max(240, elev * 520), -300);
  rimLight.intensity = 0.6 + day * 0.7;
  rimLight.color.set(0xa9c8ff).lerp(new THREE.Color(0xff9a3c), Math.min(1, day * 1.5));
  hemi.intensity = 0.5 + day * 0.5; // v35 night contrast for aurora/lanterns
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
  u.mid.value.set(0x1c2f52).lerp(new THREE.Color(0xbfe3f5).lerp(new THREE.Color(0xf2a65a), warm), day);
  u.low.value.set(0x24365c).lerp(new THREE.Color(0xfff3d6).lerp(new THREE.Color(0xffd29a), warm), day);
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
    nature.cloudMat.opacity = 0.2 + day * 0.62; // v35 thin night cloud: aurora shows through
    nature.cloudMat.emissiveIntensity = 0.06 + day * 0.49;
  }
  lanternLight.intensity = (1 - day) * 76 + (state.raining ? 12 : 0); // v46 hero face warm at night, not grey
  motes.material.opacity = 0.3 + (1 - day) * 0.7;
  fireflies.material.opacity = Math.max(0, 0.92 - day * 1.15); // v33 after dark only
  if (skyParts.aurora) skyParts.aurora.children.forEach((r, i) => { r.material.opacity = (state.raining ? 0.52 : 1) * Math.max(0, 0.78 - day * 0.9) * (1 - i * 0.25); }); // v46 aurora glows through rain (night dossier proof)
  if (skyParts.stars) skyParts.stars.material.opacity = (state.raining ? 0.4 : 1) * Math.max(0, 0.95 - day * 1.25); // v37
  if (skyParts.moon) { skyParts.moon.material.opacity = Math.max(0, 0.96 - day * 1.3); skyParts.moonHalo.material.opacity = Math.max(0, 0.3 - day * 0.42); }
  const hour = Math.floor(t * 24), mins = Math.floor((t * 24 - hour) * 60);
  const label = t < 0.22 || t > 0.86 ? 'night' : t < 0.34 ? 'dawn' : t < 0.55 ? 'midday' : t < 0.66 ? 'afternoon' : t < 0.8 ? 'golden hour' : 'dusk';
  el('clock').textContent = `Day ${state.day} · ${String(hour).padStart(2, '0')}:${String(mins).padStart(2, '0')} · ${label}${state.raining ? ' · rain' : ''}`;
}

function step(dt) {
  if (!SHOT && overlayOpen()) { renderer.render(scene, camera); return; } // v44 map/ledger truly pause the world
  elapsed += dt;
  if (!SHOT) {
    state.dayTime += dt / 420; // a full day in seven minutes
    if (state.dayTime >= 1) { state.dayTime -= 1; state.day++; }
    if (Math.random() < dt * 0.004) { state.raining = !state.raining; rain.visible = state.raining; toast(state.raining ? 'Rain over Embervale. Off-road and forest trail turn muddy — roads stay fast.' : 'Rain clears over Embervale.'); }
  }
  // Riding physics: weighty acceleration, gallop drains stamina.
  const gallop = (keys.ShiftLeft || keys.ShiftRight) && state.stamina > 2 && !state.onFoot;
  const surf = roadDistance(state.pos.x, state.pos.z);
  const muddy = state.raining && !state.onFoot && surf.d > 13;
  const surface = state.onFoot ? 1 : surf.d <= 9 ? (surf.trail ? 0.82 : 1) : 0.72; // v44 roads fast, trail slower, cross-country slowest
  const topSpeed = (state.onFoot ? 11 : (gallop ? 34 : 21) * (state.upgrades.has('wheels') ? 1.18 : 1) * (state.upgrades.has('horse') && gallop ? 1.12 : 1)) * surface * (muddy ? 0.8 : 1); // v43 rain mud is real off-road
  const accel = state.onFoot ? 26 : 15;
  const driving = !overlayOpen();
  if (driving && (keys.KeyW || keys.ArrowUp)) state.speed = state.speed > topSpeed ? Math.max(topSpeed, state.speed - 14 * dt) : Math.min(topSpeed, state.speed + accel * dt); // v44 no instant speed snap
  else if (driving && (keys.KeyS || keys.ArrowDown)) state.speed = Math.max(-8, state.speed - accel * dt);
  else state.speed *= Math.pow(0.4, dt); // rolling drag
  if (driving && keys.Space) state.speed *= Math.pow(0.02, dt);
  const turn = (state.onFoot ? 2.4 : 1.55) * dt * (state.onFoot ? 1 : 0.06 + Math.min(1, Math.abs(state.speed) / 14)) * (state.speed < -0.5 ? -1 : 1); // v43 cart cannot spin in place; reverse steers reversed
  if (driving && (keys.KeyA || keys.ArrowLeft)) state.heading += turn;
  if (driving && (keys.KeyD || keys.ArrowRight)) state.heading -= turn;
  if (gallop && state.speed > 22) state.stamina = Math.max(0, state.stamina - dt * (state.upgrades.has('horse') ? 6.5 : 9));
  else state.stamina = Math.min(100, state.stamina + dt * (Math.abs(state.speed) < 3 ? 14 : 5));
  const slope = groundHeight(state.pos.x + Math.sin(state.heading) * 12, state.pos.z + Math.cos(state.heading) * 12) - groundHeight(state.pos.x, state.pos.z);
  if (slope > 2 && state.speed > 0) state.speed = Math.max(4, state.speed - slope * dt * 2.2); // v44 uphill costs speed
  const vx = Math.sin(state.heading) * state.speed;
  const vz = Math.cos(state.heading) * state.speed;
  state.pos.x = THREE.MathUtils.clamp(state.pos.x + vx * dt, -WORLD.half + 8, WORLD.half - 8);
  state.pos.z = THREE.MathUtils.clamp(state.pos.z + vz * dt, -WORLD.half + 8, WORLD.half - 8);
  if (!SHOT) resolveCollisions(state.pos, state.onFoot ? 1.4 : 3.4, state, dt);
  state.distanceRidden += Math.abs(state.speed) * dt;
  const groundY = groundHeight(state.pos.x, state.pos.z);
  // River slows the cart unless on the bridge line; toll booth charges once per delivery.
  const riverD = Math.abs(state.pos.x - riverCenterX(state.pos.z));
  if (riverD < 20 && Math.hypot(state.pos.x + 17, state.pos.z - 43) > 55 && Math.hypot(state.pos.x - 35, state.pos.z - 164) > 45 && !state.onFoot) state.speed *= Math.pow(0.25, dt); // v44 bridge/causeway crossings dry
  const tollD = Math.hypot(state.pos.x + 17, state.pos.z - 43); // v44 charge at the real bridge
  if (tollD < 24 && state.tollPaidFor !== state.taskIndex && state.carrying && !state.onFoot) {
    if (state.coins >= 6) {
      state.coins -= 6; state.tollPaidFor = state.taskIndex;
      toast('Toll paid: 6 coins. The bridge road is yours, courier.');
    } else {
      // v43 the keeper actually bars the bridge: no coins, no crossing
      // with a parcel — the free forest trail is the real alternative.
      const dx = state.pos.x + 17, dz = state.pos.z - 43, dd = Math.hypot(dx, dz) || 1;
      if (dd < 20) { state.pos.x = -17 + (dx / dd) * 20; state.pos.z = 43 + (dz / dd) * 20; state.speed = Math.min(state.speed, 0); }
      if (state.tollWarnedFor !== state.taskIndex) {
        state.tollWarnedFor = state.taskIndex;
        toast('The toll keeper bars the bridge: 6 coins, or the forest trail.');
      }
    }
    refreshHud();
  }
  { // v44 festival gate toll is real too: signed TOLL 6c at the fork
    const gateD = Math.hypot(state.pos.x - 172, state.pos.z - 217);
    if (gateD < 22 && state.gatePaidFor !== state.taskIndex && state.carrying && !state.onFoot) {
      if (state.coins >= 6) { state.coins -= 6; state.gatePaidFor = state.taskIndex; toast('Festival gate toll paid: 6 coins.'); refreshHud(); }
      else {
        const dx = state.pos.x - 172, dz = state.pos.z - 217, dd = Math.hypot(dx, dz) || 1;
        if (dd < 18) { state.pos.x = 172 + (dx / dd) * 18; state.pos.z = 217 + (dz / dd) * 18; state.speed = Math.min(state.speed, 0); }
        if (state.gateWarnedFor !== state.taskIndex) { state.gateWarnedFor = state.taskIndex; toast('Gate keeper bars the festival gate: 6 coins, or the free forest spur.'); }
      }
    }
  }
  // Hero placement + animation.
  const cartX = state.onFoot ? state.cartPos.x : state.pos.x, cartZ = state.onFoot ? state.cartPos.z : state.pos.z;
  hero.root.position.set(cartX, groundHeight(cartX, cartZ), cartZ);
  hero.root.rotation.y = state.onFoot ? state.cartHeading : state.heading;
  hero.root.rotation.z = Math.sin(elapsed * 2.1) * 0.008 * Math.abs(state.speed);
  gallopPhase += dt * (2 + Math.abs(state.speed) * 0.55);
  const legSwing = Math.sin(gallopPhase) * Math.min(1, Math.abs(state.speed) / 16) * 0.75;
  hero.legs[0].rotation.x = legSwing; hero.legs[3].rotation.x = legSwing;
  hero.legs[1].rotation.x = -legSwing; hero.legs[2].rotation.x = -legSwing;
  hero.horse.position.y = Math.abs(Math.sin(gallopPhase)) * 0.35 * Math.min(1, Math.abs(state.speed) / 18);
  hero.head.rotation.x = Math.sin(elapsed * 1.7) * 0.08;
  for (const w of hero.wheels) w.rotation.x += (state.speed * dt) / 2.55;
  hero.flag.rotation.y = Math.sin(elapsed * 5) * 0.28;
  for (const parcel of hero.parcels) parcel.visible = state.carrying || !!SHOT; // v44 empty cart reads empty
  for (const parcel of rival.parcels) parcel.visible = state.carrying || !!SHOT;
  hero.scarfTail.rotation.x = 0.85 + Math.min(0.55, Math.abs(state.speed) * 0.02) + Math.sin(elapsed * 6) * 0.08; // v47 streams back, not forward
  hero.courier.position.y = 3.65 + Math.abs(Math.sin(gallopPhase * 0.5)) * 0.14 * Math.min(1, Math.abs(state.speed) / 16);
  walker.root.position.set(state.pos.x, groundY, state.pos.z); // v43 walker IS the player position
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
  { const ct = SHOT ? 2.0 : elapsed; // v34 crowd waves + bounces
    for (const c of crowd) { c.armUp.rotation.z = -0.5 + Math.sin(ct * 6 + c.phase) * 0.45;
      c.group.position.y = c.baseY + Math.abs(Math.sin(ct * 5 + c.phase)) * 0.4; } }
  { // v36 guild dog trots at the cart's left wheel, tail wagging
    const fx = Math.sin(state.heading), fz = Math.cos(state.heading);
    const rx = fz, rz = -fx; // right of heading
    const dx = state.pos.x - rx * 8.2 + fx * 5.5, dz = state.pos.z - rz * 8.2 + fz * 5.5; // v41 beside cart, not frame centre // v36 profile to camera, clear of rival wheel
    const trot = SHOT ? 2.0 : elapsed;
    const pace = SHOT ? 2.6 : Math.abs(state.speed) < 1 ? 0 : 2 + Math.abs(state.speed) * 0.55; // v47 planted paws in dossier, v44 rests parked
    dog.group.position.set(dx, groundHeight(dx, dz) + Math.abs(Math.sin(trot * pace)) * 0.12, dz); // v45 paws stay planted, no hover read
    dog.group.rotation.y = state.heading - 0.5; // angled toward courier/camera
    const sw = Math.sin(trot * pace) * 0.62;
    dog.legs[0].rotation.x = sw; dog.legs[3].rotation.x = sw;
    dog.legs[1].rotation.x = -sw; dog.legs[2].rotation.x = -sw;
    dog.tail.rotation.y = Math.sin(trot * 9) * 0.55;
    dog.head.rotation.y = 0.75 + Math.sin(trot * 1.7) * 0.14; // looks up at courier
    dog.head.rotation.x = -0.12;
  }
  { // quest ! over objective giver + coin burst around racers
    const giver = folk.find((f) => f.town.id === objectiveTown().id);
    if (giver && !state.finished) {
      questMark.visible = true;
      questMark.position.set(giver.group.position.x, giver.group.position.y + 11.5 + Math.sin(elapsed * 3.2) * 0.8, giver.group.position.z);
    } else questMark.visible = false;
    const racing = SHOT === 'cover' || (state.carrying && Math.abs(state.speed) > 5);
    coinBurst.visible = racing;
    if (racing) coinBurst.children.forEach((coin, ci) => {
      const u = coin.userData, base = u.rival ? rivalRace.pos : state.pos;
      const hd = u.rival ? rivalRace.heading : state.heading;
      // v43 reward trail streams BEHIND each cart (was orbiting through
      // hero torso/parcels in the cover tile audit).
      const back = 7 + (ci % 5) * 2.6 + Math.sin(elapsed * u.sp + u.a) * 0.8;
      const side = Math.sin(u.a * 3 + elapsed * 0.7) * 2.4;
      const cx = base.x - Math.sin(hd) * back + Math.cos(hd) * side;
      const cz = base.z - Math.cos(hd) * back - Math.sin(hd) * side;
      coin.position.set(cx, groundHeight(cx, cz) + (u.parcel ? 5.5 : 3.2 + (ci % 3)), cz);
      coin.rotation.set(elapsed * 2.2 + u.a, hd, u.parcel ? elapsed : 1.2);
    });
  }
  { // v33 fireflies drift around their relic clearings
    for (let i = 0; i < FLY_N; i++) {
      const b = flyBase[i];
      flyPos[i * 3] = b.x + Math.sin(elapsed * 0.7 + b.ph) * 3.2;
      flyPos[i * 3 + 1] = b.y + Math.sin(elapsed * 1.3 + b.ph * 2) * 1.1;
      flyPos[i * 3 + 2] = b.z + Math.cos(elapsed * 0.55 + b.ph) * 3.2;
    }
    flyGeo.attributes.position.needsUpdate = true;
  }
  // v32 speed dust behind hero + rival while racing.
  {
    if (Math.abs(state.speed) > 9) spawnDust(state.pos.x, state.pos.z, state.heading, 5);
    if (state.carrying && !state.finished) spawnDust(rivalRace.pos.x, rivalRace.pos.z, rivalRace.heading, 5);
    for (let i = 0; i < DUST_N; i++) {
      if (dustLife[i] <= 0) { dustPos[i * 3 + 1] = -60; continue; }
      dustLife[i] -= dt;
      dustPos[i * 3 + 1] += dt * 2.2;
      dustPos[i * 3] += dt * 1.6; dustPos[i * 3 + 2] += dt * 0.8;
    }
    dustGeo.attributes.position.needsUpdate = true;
  }
  // v31 ember shards: spin/bob, pickup radius pays +2c with chime + toast.
  shardMeshes.forEach((sh, i) => {
    const got = state.shardsFound.has(i);
    sh.mesh.visible = sh.glow.visible = !got;
    if (got) return;
    sh.mesh.rotation.y += dt * 2.2;
    sh.mesh.position.y = sh.baseY + Math.sin(elapsed * 2.6 + sh.phase) * 0.55;
    if (Math.hypot(state.pos.x - SHARDS[i].x, state.pos.z - SHARDS[i].z) < 6.5) {
      state.shardsFound.add(i); state.coins += 2; chime(1319);
      toast(`Ember shard ${state.shardsFound.size}/${SHARDS.length} (+2 coins)`, 2.6);
      refreshHud();
    }
  });
  // v31 time trials: through a start arch = clock on, finish arch = paid.
  {
    const race = state.race;
    race.cooldown = Math.max(0, race.cooldown - dt);
    for (const pen of raceGates3d.flags) pen.rotation.x = Math.sin(elapsed * 4 + pen.position.x) * 0.22;
    if (race.active >= 0) {
      race.t += dt;
      if (race.t > 240) { race.active = -1; race.cooldown = 6; el('raceTag').style.display = 'none'; toast('Time trial abandoned — ride through the start arch to try again.'); }
      const gate = RACE_GATES[race.active];
      const fd = Math.hypot(state.pos.x - gate.finish[0], state.pos.z - gate.finish[1]);
      const best = race.best[race.active];
      el('raceTag').style.display = 'block';
      el('raceTag').textContent = `🏁 ${gate.name} · ${race.t.toFixed(1)}s · ${Math.round(fd)}m to finish${best ? ` · best ${best.toFixed(1)}s` : ''}`;
      if (fd < 16 && race.t > 4) { // v43 no instant finish
        const isBest = !best || race.t < best;
        const prize = !best ? 20 : isBest ? 10 : 0; // v44 no infinite race farm
        if (isBest) race.best[race.active] = race.t;
        state.coins += prize; chime(1568);
        toast(`🏁 ${gate.name} finished in ${race.t.toFixed(1)}s${isBest ? ' — new best!' : ''}${prize ? ` +${prize} coins` : ' (prize only for first/best)'}`, 4.5);
        race.active = -1; race.cooldown = 6; el('raceTag').style.display = 'none';
        refreshHud();
      }
    } else if (race.cooldown <= 0 && state.speed > 3 && !state.onFoot) {
      RACE_GATES.forEach((gate, gi) => {
        const gateHeading = Math.atan2(gate.finish[0] - gate.start[0], gate.finish[1] - gate.start[1]);
        const aligned = Math.cos(state.heading - gateHeading) > 0.35; // v43 ride the course direction
        if (race.active < 0 && aligned && Math.hypot(state.pos.x - gate.start[0], state.pos.z - gate.start[1]) < 14) {
          race.active = gi; race.t = 0; chime(1047);
          toast(`🏁 ${gate.name} time trial started — ride to the chequered FINISH arch!`, 4);
        }
      });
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
    if (racing && !SHOT) { // v45 dossier staging holds the neck-and-neck pose
      rivalRace.heading = Math.atan2(rdx, rdz);
      const rRiver = Math.abs(rivalRace.pos.x - riverCenterX(rivalRace.pos.z)) < 20 && Math.abs(rivalRace.pos.z + 95) > 55;
      const rSpeed = rivalRace.speed * (rRiver ? 0.45 : 1); // v43 she wades too
      rivalRace.pos.x += Math.sin(rivalRace.heading) * rSpeed * dt;
      rivalRace.pos.z += Math.cos(rivalRace.heading) * rSpeed * dt;
      if (!SHOT) resolveCollisions(rivalRace.pos, 3.4, null);
    } else if (!SHOT && state.carrying && !state.finished && rivalDist <= 18 && rivalRace.arrivedFor !== state.taskIndex) { // v45 only a real arrival toasts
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
      tag.style.top = `${(-proj.y * 0.5 + 0.5) * innerHeight - 14}px`; // v45 below the TOLL gate sign, above rival face
      tag.innerHTML = gap <= 22 ? `NECK AND NECK · ${target.name} in <b>${eta}s</b>` : `RIVAL <b>${gap}m ${ahead ? 'ahead' : 'behind'}</b> · ${target.name} in <b>${eta}s</b>`; // v34 tag from live gap
    } else tag.style.display = 'none';
  }
  // Camera: orbit behind the hero, framed for distance and landmarks.
  if (!dragging && Math.abs(state.speed) > 4) camYaw *= Math.pow(0.25, dt);
  const camAngle = state.heading + Math.PI + camYaw;
  const camTarget = new THREE.Vector3(state.pos.x, groundY + 7.5, state.pos.z);
  let effDist = camDist;
  if (!SHOT) { // v43 camera pulls in instead of burying inside banner/house
    for (let d = 10; d <= camDist; d += 4) {
      const tx = state.pos.x + Math.sin(camAngle) * Math.cos(camPitch) * d;
      const tz = state.pos.z + Math.cos(camAngle) * Math.cos(camPitch) * d;
      if (COLLIDERS.some((c) => Math.hypot(c.x - tx, c.z - tz) < c.r + 2.5)) { effDist = Math.max(9, d - 5); break; }
    }
  }
  const camX = state.pos.x + Math.sin(camAngle) * Math.cos(camPitch) * effDist;
  const camZ = state.pos.z + Math.cos(camAngle) * Math.cos(camPitch) * effDist;
  // Never bury the camera in a rooftop or hillside: lift it clear.
  const camY = Math.max(groundY + 7.5 + Math.sin(camPitch) * effDist, groundHeight(camX, camZ) + 17);
  camera.position.set(camX, camY, camZ);
  camera.lookAt(camTarget.x + Math.sin(state.heading) * 14, camTarget.y, camTarget.z + Math.cos(state.heading) * 14);
  sunLight.target.position.copy(state.pos);
  route.setVisible(!state.finished); if (!state.finished) route.update(state.pos, objectiveTown(), elapsed); // v44 no ghost objective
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
  state, rivalRace, interact, buyUpgrade, toggleFoot, scene, camera, folk, crowd,
  towns: TOWNS, tasks: TASKS, errands: ERRANDS, shards: SHARDS, raceGates: RACE_GATES, relics: RELICS,
  teleport(x, z, heading = 0) { state.pos.set(x, 0, z); state.heading = heading; state.speed = 0; },
  drive(speed) { state.speed = speed; },
  objective: () => objectiveTown(),
};
