// Embervale Courier — CC0 asset dressing (KayKit forest + Avramania props).
// Models load async from game/assets/ (offline, same origin); until they
// arrive — or if loading fails — the procedural valley stays as fallback.
// KayKit: https://kaylousberg.itch.io/kaykit-forest (CC0)
// Avramania: https://avramania.itch.io/free-collection (CC0)

import * as THREE from 'three';
import { GLTFLoader } from '../vendor/GLTFLoader.min.js';
import { TOWNS, ROADS, groundHeight, riverCenterX } from './data.js';

function seededRandom(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

// Flatten a loaded model into instanced submeshes normalised to targetH,
// centred on x/z with its base at y=0, then scatter copies at placements
// ({x, z, rot, scale}). One InstancedMesh per submesh keeps draw calls low
// even with hundreds of trees.
function scatter(scene, model, targetH, placements, tint) {
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  const centre = box.getCenter(new THREE.Vector3());
  const norm = new THREE.Matrix4()
    .makeTranslation(-centre.x, -box.min.y, -centre.z)
    .premultiply(new THREE.Matrix4().makeScale(targetH / size.y, targetH / size.y, targetH / size.y));
  const dummy = new THREE.Object3D();
  let placed = 0;
  model.traverse((node) => {
    if (!node.isMesh) return;
    const mat = node.material.clone();
    mat.roughness = Math.min(mat.roughness ?? 0.6, 0.5); // glossy like the valley
    if (tint && mat.color) mat.color.multiply(new THREE.Color(tint));
    const im = new THREE.InstancedMesh(node.geometry, mat, placements.length);
    const local = norm.clone().multiply(node.matrixWorld);
    placements.forEach((p, i) => {
      dummy.position.set(p.x, groundHeight(p.x, p.z) + (p.lift || 0), p.z);
      dummy.rotation.set(p.lean || 0, p.rot || 0, (p.lean || 0) * 0.6);
      const sc = p.scale || 1;
      dummy.scale.set(sc * (p.sx || 1), sc, sc * (p.sz || 1));
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix.clone().multiply(local));
      if (p.tint) im.setColorAt(i, new THREE.Color(p.tint[0], p.tint[1], p.tint[2]));
    });
    im.castShadow = true; im.receiveShadow = true;
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    scene.add(im);
    placed = placements.length;
  });
  return placed;
}

function naturePlacements() {
  const rng = seededRandom(424242);
  const nearTown = (x, z, d) => TOWNS.some((t) => Math.hypot(x - t.x, z - t.z) < d);
  const segDist = (x, z, a, b) => {
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const tt = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(x - (a[0] + dx * tt), z - (a[1] + dz * tt));
  };
  const roadDist = (x, z) => Math.min(...ROADS.flatMap((r) => r.pts.slice(1).map((pt, i) => segDist(x, z, r.pts[i], pt))));
  const nearRoad = (x, z) => roadDist(x, z) < 20;
  // v9 town framing: keep foreground vegetation out of the dossier cameras'
  // faces (cover/town/npc/night preset camera spots) so the market, NPCs
  // and task board — not a bush blob — are the town shot's subject.
  const CAMERA_CLEAR = [[97, 205], [-106, 130], [-340, 310], [-222, -150]];
  const nearCamera = (x, z) => CAMERA_CLEAR.some(([cx, cz]) => Math.hypot(x - cx, z - cz) < 27);
  // v8 forest variation: 7 KayKit tree kinds, per-instance tint (greens,
  // ~12% amber autumn, few gold), squash + lean so no two silhouettes
  // repeat; roadside trees stay sparse/small, deep forest denser/taller.
  const treeTint = () => {
    const r = rng();
    if (r < 0.12) return [1.9 + rng() * 0.7, 0.95 + rng() * 0.35, 0.32 + rng() * 0.2]; // amber
    if (r < 0.17) return [1.7 + rng() * 0.5, 1.35 + rng() * 0.3, 0.4]; // gold
    return [0.78 + rng() * 0.42, 0.88 + rng() * 0.34, 0.78 + rng() * 0.34]; // greens
  };
  const kindWeights = [0.2, 0.14, 0.18, 0.12, 0.14, 0.1, 0.12];
  const pickKind = () => { let r = rng(); for (let i = 0; i < 7; i++) { if ((r -= kindWeights[i]) <= 0) return i; } return 0; };
  const trees = [[], [], [], [], [], [], []], bushes = [[], []], rocks = [];
  let guard = 0;
  while (trees.reduce((a, t) => a + t.length, 0) < 860 && guard++ < 60000) {
    const x = (rng() * 2 - 1) * 440, z = (rng() * 2 - 1) * 440, h = groundHeight(x, z);
    if (h < 0 || h > 34 || nearTown(x, z, 56) || nearCamera(x, z)) continue;
    if (Math.abs(x - riverCenterX(z)) < 25) continue;
    const rd = roadDist(x, z);
    if (rd < 20) continue;
    // Density gradient: thin fringe near roads, thick deep forest.
    const density = rd < 45 ? 0.32 : rd < 90 ? 0.72 : 1;
    if (rng() > density) continue;
    const deep = rd >= 90;
    trees[pickKind()].push({
      x, z, rot: rng() * 6.28,
      scale: (0.75 + rng() * 0.6) * (deep ? 1.08 : rd < 45 ? 0.82 : 1),
      sx: 0.82 + rng() * 0.4, sz: 0.82 + rng() * 0.4,
      lean: (rng() - 0.5) * 0.07, tint: treeTint(),
    });
  }
  guard = 0;
  while (bushes[0].length + bushes[1].length < 560 && guard++ < 30000) {
    const x = (rng() * 2 - 1) * 440, z = (rng() * 2 - 1) * 440, h = groundHeight(x, z);
    if (h < 0.3 || h > 30 || nearRoad(x, z) || nearTown(x, z, 64) || nearCamera(x, z)) continue;
    bushes[rng() < 0.62 ? 0 : 1].push({
      x, z, rot: rng() * 6.28, scale: 0.65 + rng() * 0.7,
      sx: 0.85 + rng() * 0.4, sz: 0.85 + rng() * 0.4, tint: treeTint(),
    });
  }
  guard = 0;
  while (rocks.length < 200 && guard++ < 20000) {
    const x = (rng() * 2 - 1) * 440, z = (rng() * 2 - 1) * 440;
    if (nearRoad(x, z) || nearTown(x, z, 58) || nearCamera(x, z)) continue;
    rocks.push({ x, z, rot: rng() * 6.28, scale: 0.7 + rng() * 1.9 });
  }
  // v27: nothing may grow in Brasswick's main-street corridor or plaza.
  const inBrassStreet = (x, z) => {
    const dx = x - 250, dz = z - 260;
    const t = dx * 0.876 + dz * 0.482, off = dx * -0.482 + dz * 0.876;
    return t > -95 && t < 38 && Math.abs(off) < 26;
  };
  // Plaza-edge KayKit trees so town shots share the forest's glossy style.
  for (const town of TOWNS) {
    for (let i = 0; i < 4; i++) {
      const a = i * 1.7 + town.x * 0.01;
      const x = town.x + Math.cos(a) * 60, z = town.z + Math.sin(a) * 60;
      if (nearCamera(x, z) || inBrassStreet(x, z)) continue; // v15 camera clear, v27 street clear
      trees[(i * 2 + 1) % 7].push({ x, z, rot: a, scale: 0.42 + (i % 2) * 0.08, sx: 0.9 + (i % 3) * 0.12, tint: treeTint() });
    }
    // Amber festival trees: KayKit round trees tinted amber at the exact
    // spots the procedural icosahedron crowns used (hidden with townProps).
    for (let i = 0; i < 5; i++) {
      const a = i * 1.35 + town.z * 0.01;
      const x = town.x + Math.cos(a) * 47, z = town.z + Math.sin(a) * 47;
      if (nearCamera(x, z) || inBrassStreet(x, z)) continue;
      trees[i % 2 ? 0 : 4].push({
        x, z, rot: a * 2.3, scale: 0.68 + (i % 3) * 0.07,
        sx: 1.02, sz: 0.94, tint: [2.15, 1.08, 0.36],
      });
    }
  }
  return { trees, bushes, rocks };
}

function townPlacements() {
  const stalls = [], wells = [], barrels = [], fences = [];
  for (const town of TOWNS) {
    // v27 Brasswick: five market stalls arc the plaza facing the square
    // (gaps for main-street entry SW and clocktower steps NE), bigger
    // than village stalls so the market reads from the cover approach.
    const stallAngles = town.id === 'brasswick'
      ? [-2.05, -1.35, -0.35, 1.55, 2.25]
      : [0, 1, 2].map((i) => i * 2.1 + town.x * 0.01 + 0.55);
    for (const a of stallAngles) {
      const rr = town.id === 'brasswick' ? 30 : 31;
      const x = town.x + Math.cos(a) * rr, z = town.z + Math.sin(a) * rr;
      stalls.push({ x, z, rot: Math.atan2(town.x - x, town.z - z), scale: town.id === 'brasswick' ? 1.15 : 1, lift: 0.3 });
      barrels.push({ x: x + Math.cos(a + 1.2) * 6, z: z + Math.sin(a + 1.2) * 6, rot: a, scale: 1, lift: 0.3 });
      barrels.push({ x: x + Math.cos(a - 1.1) * 6.5, z: z + Math.sin(a - 1.1) * 6.5, rot: a + 2, scale: 0.9, lift: 0.3 });
    }
    // Brasswick well sits plaza-NW, clear of street + tower vista.
    wells.push(town.id === 'brasswick'
      ? { x: town.x - 14, z: town.z + 17, rot: 0.5, scale: 1.1, lift: 0.3 }
      : { x: town.x + 15, z: town.z - 14, rot: town.x * 0.01, scale: 1, lift: 0.3 });
    // v24 asset logic: fence segments join into three real arcs around
    // the plaza (segment width ~3.5 at target height, spaced 3.4 apart)
    // with gaps between arcs for the roads in — not six floating pieces.
    for (const arcStart of [0.35, 2.45, 4.55]) {
      for (let i = 0; i < 15; i++) {
        const a = arcStart + town.x * 0.002 + i * (3.4 / 42);
        const x = town.x + Math.cos(a) * 42, z = town.z + Math.sin(a) * 42;
        // v27: plaza fence must not barricade Brasswick main street.
        if (town.id === 'brasswick') {
          const dx = x - 250, dz = z - 260;
          const t = dx * 0.876 + dz * 0.482, off = dx * -0.482 + dz * 0.876;
          if (t < 6 && Math.abs(off) < 17) continue;
        }
        fences.push({ x, z, rot: -a + Math.PI / 2, scale: 1, lift: 0.2 });
      }
    }
  }
  return { stalls, wells, barrels, fences };
}

// v24 asset logic: a market stall must sell something. Every Avramania
// stall gets goods on its counter (crates, fruit, parcels) and a seller
// standing behind it facing the plaza, so the market function reads in
// the town screenshot instead of empty tables.
function dressStalls(scene, stalls) {
  const MAT = (c, r = 0.75) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
  const fruitCols = [0xe4572e, 0xf2b134, 0x74c69d, 0xef476f, 0xc77dff];
  const coatCols = [0xe4572e, 0x2a9d8f, 0xf2b134, 0x9d4edd, 0x4361ee, 0xfb8500];
  let goods = 0, sellers = 0;
  stalls.forEach((st, si) => {
    const fx = Math.sin(st.rot), fz = Math.cos(st.rot); // toward plaza centre
    const px = fz, pz = -fx; // lateral along the counter
    const gy = groundHeight(st.x, st.z) + 0.3;
    // Counter goods: two crates + fruit piles + a parcel, on the tabletop
    // (stall is 12.5 tall, counter surface ~5.1 up).
    for (const [lat, kind] of [[-3.4, 'crate'], [-0.4, 'fruit'], [2.2, 'fruit'], [4.3, 'parcel']]) {
      const gx = st.x + fx * 0.9 + px * lat, gz = st.z + fz * 0.9 + pz * lat;
      if (kind === 'crate') {
        const crate = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.7, 2.5), MAT(0xb08954, 0.9));
        crate.position.set(gx, gy + 5.9, gz); crate.rotation.y = st.rot; crate.castShadow = true; scene.add(crate);
        for (let i = 0; i < 4; i++) {
          const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), MAT(fruitCols[(si + i) % 5], 0.45));
          fruit.position.set(gx + (i % 2 - 0.5) * 1.2, gy + 7.05, gz + ((i / 2 | 0) - 0.5) * 1.2);
          fruit.castShadow = true; scene.add(fruit);
        }
      } else if (kind === 'fruit') {
        const tray = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.45, 2.2), MAT(0x8a5a2b, 0.85));
        tray.position.set(gx, gy + 5.35, gz); tray.rotation.y = st.rot; scene.add(tray);
        for (let i = 0; i < 6; i++) {
          const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.58, 10, 8), MAT(fruitCols[(si * 2 + i) % 5], 0.4));
          fruit.position.set(gx + px * ((i % 3) - 1) * 0.85 + fx * ((i / 3 | 0) - 0.5) * 0.9,
            gy + 6.05, gz + pz * ((i % 3) - 1) * 0.85 + fz * ((i / 3 | 0) - 0.5) * 0.9);
          fruit.castShadow = true; scene.add(fruit);
        }
      } else {
        const parcel = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.6, 2.1), MAT(0xc98f4e, 0.85));
        parcel.position.set(gx, gy + 5.9, gz); parcel.rotation.y = st.rot + 0.3; parcel.castShadow = true; scene.add(parcel);
        const twine = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.2, 2.16), MAT(0x7c4a03, 0.8));
        twine.position.copy(parcel.position); twine.rotation.y = st.rot + 0.3; scene.add(twine);
      }
      goods++;
    }
    // Seller behind the counter, facing the plaza like the stall front.
    const seller = new THREE.Group();
    const sx = st.x - fx * 4.6, sz = st.z - fz * 4.6;
    seller.position.set(sx, groundHeight(sx, sz) + 0.3, sz);
    seller.rotation.y = st.rot;
    const coat = new THREE.Mesh(new THREE.CapsuleGeometry(0.95, 2.1, 6, 12), MAT(coatCols[si % 6], 0.55));
    coat.position.y = 3.6; coat.castShadow = true; seller.add(coat);
    const apron = new THREE.Mesh(new THREE.BoxGeometry(1.35, 2.3, 0.24), MAT(0xfff3d6, 0.8));
    apron.position.set(0, 3.4, 0.95); seller.add(apron);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.88, 16, 12), MAT([0xf2c49b, 0xd9a066, 0x8d5a3b][si % 3], 0.5));
    head.position.y = 6.15; head.castShadow = true; seller.add(head);
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.45, 0.35, 14), MAT(0xf2d492, 0.8));
    hat.position.y = 6.95; seller.add(hat);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.88, 0.8, 12), MAT(0xe8c87a, 0.8));
    crown.position.y = 7.45; seller.add(crown);
    for (const side of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 1.5, 5, 10), MAT(coatCols[si % 6], 0.55));
      arm.position.set(side * 1.15, 4.3, 0.55); arm.rotation.x = -0.75; arm.castShadow = true; seller.add(arm);
    }
    scene.add(seller);
    sellers++;
  });
  return { goods, sellers };
}

// Load every CC0 model, scatter it, then hide the procedural vegetation /
// town props it replaces. Resolves true on success; on any failure the
// procedural valley simply stays (fallback), never a broken scene.
export async function loadAssetDressing(scene, procedural) {
  const loader = new GLTFLoader();
  const load = (url) => loader.loadAsync(url).then((g) => g.scene);
  try {
    const [tree1, tree1b, tree2, tree2b, tree3, tree3b, tree4, bush, bush2, stall, well, barrel, fence] = await Promise.all([
      load('assets/kaykit/Tree_1_A_Color1.gltf'),
      load('assets/kaykit/Tree_1_B_Color1.gltf'),
      load('assets/kaykit/Tree_2_A_Color1.gltf'),
      load('assets/kaykit/Tree_2_B_Color1.gltf'),
      load('assets/kaykit/Tree_3_A_Color1.gltf'),
      load('assets/kaykit/Tree_3_B_Color1.gltf'),
      load('assets/kaykit/Tree_4_A_Color1.gltf'),
      load('assets/kaykit/Bush_1_A_Color1.gltf'),
      load('assets/kaykit/Bush_2_A_Color1.gltf'),
      load('assets/avramania/mdvl_village_stall_01.glb'),
      load('assets/avramania/mdvl_village_well_01.glb'),
      load('assets/avramania/mdvl_props_barrel_01.glb'),
      load('assets/avramania/mdvl_props_fence_wood_01.glb'),
    ]);
    const nat = naturePlacements();
    const counts = {};
    const treeModels = [tree1, tree1b, tree2, tree2b, tree3, tree3b, tree4];
    const treeHeights = [12.5, 12, 11, 11.5, 14, 13.5, 12.8];
    counts.trees = treeModels.reduce((a, m, i) => a + scatter(scene, m, treeHeights[i], nat.trees[i]), 0);
    counts.bushes = scatter(scene, bush, 2.6, nat.bushes[0]) + scatter(scene, bush2, 2.2, nat.bushes[1]);
    // v22 tile audit: KayKit Rock_1_A reads as stacked grey cubes at zoom;
    // procedural faceted boulders instead, sunk into the ground.
    const rockIM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.6, 0),
      new THREE.MeshStandardMaterial({ color: 0x8a7f72, roughness: 0.95, flatShading: true }), nat.rocks.length);
    const dummy = new THREE.Object3D();
    nat.rocks.forEach((r, i) => { dummy.position.set(r.x, groundHeight(r.x, r.z) + 0.3, r.z); dummy.rotation.set(r.rot, r.rot * 2, 0);
      dummy.scale.set(r.scale, r.scale * 0.72, r.scale); dummy.updateMatrix(); rockIM.setMatrixAt(i, dummy.matrix); });
    rockIM.castShadow = true; scene.add(rockIM); counts.rocks = nat.rocks.length;
    const town = townPlacements();
    counts.stalls = scatter(scene, stall, 12.5, town.stalls);
    counts.wells = scatter(scene, well, 9.5, town.wells);
    counts.barrels = scatter(scene, barrel, 3.6, town.barrels);
    counts.fences = scatter(scene, fence, 4.4, town.fences);
    Object.assign(counts, dressStalls(scene, town.stalls));
    if (procedural?.vegGroup) procedural.vegGroup.visible = false;
    if (procedural?.townProps) procedural.townProps.visible = false;
    return counts;
  } catch {
    return null; // procedural fallback stays visible
  }
}
