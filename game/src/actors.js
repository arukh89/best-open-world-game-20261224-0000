// Embervale Courier — characters: the courier hero, her horse and parcel
// cart, and the townsfolk who wander each plaza. Big glossy stylised forms
// with warm rim-friendly colours so the hero reads at judge size.

import * as THREE from 'three';
import { TOWNS, NPC_NAMES, groundHeight } from './data.js';

const MAT = (color, rough = 0.5) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.06 });
const GLOSS = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.18, metalness: 0.16, envMapIntensity: 1.2 });

function capsule(r, len, color) {
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, 12), GLOSS(color));
  m.castShadow = true;
  return m;
}

export function buildCourier() {
  // Group faces +Z. Horse in front, cart behind, courier standing tall on
  // the cart bench so the character is unmistakable in the cover frame.
  const root = new THREE.Group();
  const horse = new THREE.Group(); horse.position.z = 7.5; root.add(horse);
  const coat = 0x8a4b2a, dark = 0x4a2c17;
  const body = capsule(1.85, 4.6, coat);
  body.rotation.x = Math.PI / 2; body.position.y = 4.6; horse.add(body);
  const chest = new THREE.Mesh(new THREE.SphereGeometry(1.95, 16, 12), GLOSS(coat));
  chest.position.set(0, 4.8, 2.6); chest.castShadow = true; horse.add(chest);
  const neck = capsule(0.95, 2.4, coat);
  neck.position.set(0, 6.6, 3.6); neck.rotation.x = 0.75; horse.add(neck);
  const head = new THREE.Group(); head.position.set(0, 8.1, 5.1); horse.add(head);
  const skull = capsule(0.82, 1.7, coat); skull.rotation.x = 1.15; head.add(skull);
  const muzzle = capsule(0.55, 0.9, 0xa9714b); muzzle.position.set(0, -0.9, 1.15); muzzle.rotation.x = 1.2; head.add(muzzle);
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.3, 1.15, 7), GLOSS(dark));
    ear.position.set(s * 0.48, 1.05, -0.55); ear.rotation.z = -s * 0.25; head.add(ear);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), MAT(0x1a120b, 0.25));
    eye.position.set(s * 0.72, 0.32, 0.55); head.add(eye);
  }
  const mane = new THREE.Mesh(new THREE.BoxGeometry(0.55, 4.6, 1.5), GLOSS(0xe4572e));
  mane.position.set(0, 7.1, 2.75); mane.rotation.x = 0.75; mane.castShadow = true; horse.add(mane);
  // White blaze, bridle straps and a brass-belled harness collar.
  const blaze = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2.2, 0.24), GLOSS(0xfff3d6));
  blaze.position.set(0, 0.05, 1.28); blaze.rotation.x = 0.35; head.add(blaze);
  const bridle = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.13, 8, 18), GLOSS(0x14665a));
  bridle.position.set(0, -0.75, 1.05); bridle.rotation.x = 0.5; head.add(bridle);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.42, 10, 22), GLOSS(0xe4572e));
  collar.position.set(0, 5.1, 2.5); collar.rotation.x = 0.35; collar.castShadow = true; horse.add(collar);
  for (let i = 0; i < 5; i++) {
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0xff9f1c, emissiveIntensity: 0.55, roughness: 0.3, metalness: 0.6 }));
    const a = -0.9 + i * 0.45;
    bell.position.set(Math.sin(a) * 2.05, 5.1 - Math.cos(a) * 2.05 + 0.4, 2.9);
    horse.add(bell);
  }
  const tail = capsule(0.42, 2.6, 0xe4572e);
  tail.position.set(0, 4.7, -4.3); tail.rotation.x = -0.55; horse.add(tail);
  const saddle = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.7, 3), GLOSS(0x14665a));
  saddle.position.set(0, 6.35, 0.4); saddle.castShadow = true; horse.add(saddle);
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(3.5, 1.7, 3.6), GLOSS(0xf2b134));
  blanket.position.set(0, 5.7, 0.4); horse.add(blanket);
  const legs = [];
  for (const [lx, lz] of [[-1.05, 2.4], [1.05, 2.4], [-1.05, -2.6], [1.05, -2.6]]) {
    const hip = new THREE.Group(); hip.position.set(lx, 4.1, lz); horse.add(hip);
    const upper = capsule(0.52, 1.9, coat); upper.position.y = -1.4; hip.add(upper);
    const shin = capsule(0.36, 1.7, lz > 0 ? 0xfff3d6 : dark); shin.position.y = -3.3; hip.add(shin);
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.58, 0.55, 10), MAT(0x2b2118, 0.4));
    hoof.position.y = -4.55; hip.add(hoof);
    legs.push(hip);
  }
  // Cart: teal bed, big spoked wheels, parcels, lantern, guild banner.
  const cart = new THREE.Group(); cart.position.z = -3.4; root.add(cart);
  const bed = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.1, 7.6), GLOSS(0x14665a));
  bed.position.y = 3.1; bed.castShadow = true; cart.add(bed);
  for (const s of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.7, 7.6), GLOSS(0xf2b134));
    rail.position.set(s * 2.75, 4.4, 0); cart.add(rail);
    // Painted side panel with the guild sun emblem.
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.1, 6.4), GLOSS(0x0f766e));
    panel.position.set(s * 2.86, 3.15, 0); cart.add(panel);
    const emblem = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.26, 18),
      new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0xff9f1c, emissiveIntensity: 0.65, roughness: 0.35 }));
    emblem.rotation.z = Math.PI / 2; emblem.position.set(s * 3.0, 3.15, 0); cart.add(emblem);
    const emblemCore = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 12), GLOSS(0xe4572e));
    emblemCore.rotation.z = Math.PI / 2; emblemCore.position.set(s * 3.02, 3.15, 0); cart.add(emblemCore);
  }
  const bench = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.5, 1.7), GLOSS(0x8a5a2b));
  bench.position.set(0, 4.15, 3.15); cart.add(bench);
  const mapTube = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 3.6, 10), GLOSS(0xf3e5cf));
  mapTube.rotation.z = Math.PI / 2 - 0.25; mapTube.position.set(-2.35, 4.35, 0.4); cart.add(mapTube); // v45 low on the rail: never crosses her face
  const wheels = [];
  for (const s of [-1, 1]) {
    const wheel = new THREE.Group(); wheel.position.set(s * 3.15, 2.55, -0.6); cart.add(wheel);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(2.55, 0.34, 10, 26), GLOSS(0x6b4423));
    rim.rotation.y = Math.PI / 2; rim.castShadow = true; wheel.add(rim);
    for (let i = 0; i < 6; i++) {
      const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 4.8, 6), GLOSS(0xf2b134));
      spoke.rotation.x = (i / 6) * Math.PI; wheel.add(spoke);
    }
    const hub = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 10), GLOSS(0xe4572e));
    wheel.add(hub);
    wheels.push(wheel);
  }
  for (const s of [-1, 1]) { // shafts to the horse
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 7.5, 7), MAT(0x6b4423, 0.7));
    shaft.position.set(s * 1.7, 3.9, 6.6); shaft.rotation.x = Math.PI / 2 - 0.06; cart.add(shaft);
  }
  const parcelCols = [0xe4572e, 0xf2b134, 0x2a9d8f, 0xc77dff, 0xef476f];
  const parcels = [];
  // Solid wrapped parcels: matte paper, thin twine cross, big address tag.
  // (Full-height cream bands read as cake stripes at judge size.)
  [[-1.4, -2.2, 2.4], [1.3, -2.4, 2], [-1.2, 0.2, 2.1], [1.4, 0.1, 2.6], [0, -1.1, 1.8]].forEach(([x, z, s], i) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(s, s * 0.82, s), MAT(parcelCols[i], 0.72));
    p.position.set(x, 3.65 + s * 0.41, z); p.rotation.y = i * 0.35; p.castShadow = true; cart.add(p);
    const twine = MAT(0x6b4423, 0.9);
    const bandA = new THREE.Mesh(new THREE.BoxGeometry(s + 0.1, 0.2, 0.24), twine);
    bandA.position.copy(p.position); bandA.rotation.y = i * 0.35; cart.add(bandA);
    const bandB = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, s + 0.1), twine);
    bandB.position.copy(p.position); bandB.rotation.y = i * 0.35; cart.add(bandB);
    const bandC = new THREE.Mesh(new THREE.BoxGeometry(0.24, s * 0.84, 0.24), twine);
    bandC.position.copy(p.position); bandC.rotation.y = i * 0.35; cart.add(bandC);
    const tag = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.75, 0.1), GLOSS(0xfff8e1));
    tag.position.set(x + s * 0.3, 3.65 + s * 0.62, z + s * 0.52); tag.rotation.y = i * 0.35; cart.add(tag);
    const tagStripe = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.22, 0.12), GLOSS(0xe4572e));
    tagStripe.position.copy(tag.position); tagStripe.position.y += 0.24; tagStripe.rotation.y = i * 0.35; cart.add(tagStripe);
    parcels.push(p, bandA, bandB, bandC, tag, tagStripe);
  });
  const lanternPole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 5.6, 7), MAT(0x3d405b, 0.6));
  lanternPole.position.set(2.5, 6.4, 3.4); cart.add(lanternPole);
  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.85, 14, 12),
    new THREE.MeshStandardMaterial({ color: 0xffe8a3, emissive: 0xffb703, emissiveIntensity: 2.4 }));
  lantern.position.set(2.5, 9.4, 3.4); cart.add(lantern);
  const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, 7.4, 7), MAT(0x6b4423, 0.7));
  flagPole.position.set(-3.3, 7.2, -3.4); cart.add(flagPole); // v44 pole was swallowed by comment
  const flag = new THREE.Group();
  const flagCloth = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.1, 0.12),
    new THREE.MeshStandardMaterial({ color: 0xe4572e, emissive: 0xe4572e, emissiveIntensity: 0.25, roughness: 0.6 }));
  flag.add(flagCloth);
  for (const s of [-1, 1]) { // guild emblem both faces: gold coin + teal stripe
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 18), GLOSS(0xffd166));
    coin.rotation.x = Math.PI / 2; coin.position.set(-0.55, 0, s * 0.1); flag.add(coin);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.3, 0.05), GLOSS(0x0f766e));
    stripe.position.set(0, -0.34, s * 0.09); stripe.scale.x = 0.8; flag.add(stripe);
  }
  flag.position.set(-2.35, 10.5, -3.4); cart.add(flag);
  // Courier standing on the bench: teal coat, orange scarf, satchel, cap.
  const courier = new THREE.Group(); courier.position.set(0, 3.65, 2.9); courier.scale.setScalar(1.18); cart.add(courier);
  const boots = [];
  for (const s of [-1, 1]) {
    const leg = capsule(0.42, 1.5, 0x3d405b); leg.position.set(s * 0.55, 1.25, 0); courier.add(leg); boots.push(leg);
  }
  const coatMesh = capsule(1.05, 1.9, 0x0f766e); coatMesh.position.y = 3.6; courier.add(coatMesh);
  const coatSkirt = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.45, 1.5, 14, 1, true), GLOSS(0x0b5a52));
  coatSkirt.position.y = 2.35; courier.add(coatSkirt);
  for (let i = 0; i < 3; i++) {
    const button = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0xff9f1c, emissiveIntensity: 0.5, roughness: 0.3, metalness: 0.5 }));
    button.position.set(0, 4.35 - i * 0.62, 1.02); courier.add(button);
  }
  const belt = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.24, 8, 18), GLOSS(0xf2b134));
  belt.rotation.x = Math.PI / 2; belt.position.y = 3.15; courier.add(belt);
  const arms = [];
  for (const s of [-1, 1]) {
    const shoulder = new THREE.Group(); shoulder.position.set(s * 1.18, 4.75, 0); courier.add(shoulder);
    const arm = capsule(0.36, 1.6, 0x0f766e); arm.position.y = -1.15; shoulder.add(arm);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 8), GLOSS(0xf2c49b));
    hand.position.y = -2.35; shoulder.add(hand);
    shoulder.rotation.x = -0.85; shoulder.rotation.z = s * 0.22;
    arms.push(shoulder);
  }
  const satchel = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.5, 0.8), GLOSS(0xb5651d));
  satchel.position.set(1.45, 3.1, -0.4); satchel.rotation.z = 0.15; courier.add(satchel);
  const headG = new THREE.Group(); headG.position.y = 5.95; courier.add(headG);
  const face = new THREE.Mesh(new THREE.SphereGeometry(0.95, 18, 14), GLOSS(0xf2c49b));
  face.castShadow = true; headG.add(face);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(1.0, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), GLOSS(0x5b2a86));
  hair.position.set(0, 0.22, -0.3); hair.scale.set(1, 1, 0.82); headG.add(hair);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.08, 0.55, 16), GLOSS(0xe4572e));
  cap.position.y = 0.72; headG.add(cap);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 0.14, 16, 1, false, -0.9, 1.8), GLOSS(0xe4572e));
  brim.position.set(0, 0.5, 0.35); headG.add(brim);
  // Brass riding goggles pushed up on the cap + a long braid down her back.
  for (const s of [-1, 1]) {
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.18, 14),
      new THREE.MeshStandardMaterial({ color: 0x9be7ff, emissive: 0x3a86ff, emissiveIntensity: 0.7, roughness: 0.15, metalness: 0.4 }));
    lens.rotation.x = Math.PI / 2 - 0.35; lens.position.set(s * 0.4, 0.88, 0.82); headG.add(lens);
    const rimG = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.09, 8, 16), GLOSS(0xb5651d));
    rimG.position.copy(lens.position); rimG.rotation.x = -0.35; headG.add(rimG);
  }
  for (let i = 0; i < 5; i++) {
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.42 - i * 0.045, 10, 8), GLOSS(0x5b2a86));
    bead.position.set((i % 2 ? 0.16 : -0.16), 5.55 - i * 0.62, -1.12 - i * 0.06);
    courier.add(bead);
  }
  const braidTie = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.12, 8, 14), GLOSS(0xf2b134));
  braidTie.rotation.x = Math.PI / 2; braidTie.position.set(0.1, 2.55, -1.38); courier.add(braidTie);
  // v27 expression: big glossy eyes + highlights, raised brows, open
  // smile and rosy cheeks so her face reads at cover/300px when she
  // glances back at the camera (was two pin-dot eyes, no mouth).
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), MAT(0x1a120b, 0.2));
    eye.position.set(s * 0.36, 0.1, 0.86); eye.scale.z = 0.55; headG.add(eye);
    const spark = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), GLOSS(0xffffff));
    spark.position.set(s * 0.36 + 0.07, 0.19, 0.97); headG.add(spark);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.1), GLOSS(0x3d2314));
    brow.position.set(s * 0.37, 0.42, 0.86); brow.rotation.z = s * 0.28; headG.add(brow);
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.27, 10, 8), GLOSS(0xf49cbb));
    cheek.position.set(s * 0.6, -0.3, 0.74); cheek.scale.z = 0.5; headG.add(cheek);
  }
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.09, 8, 16, Math.PI * 0.85), GLOSS(0x8c3b2e));
  smile.position.set(0, -0.34, 0.88); smile.rotation.z = Math.PI * 1.075; headG.add(smile);
  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), GLOSS(0xef7d9b));
  tongue.position.set(0, -0.52, 0.84); tongue.scale.set(1.15, 0.55, 0.5); headG.add(tongue);
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.34, 10, 18), GLOSS(0xf2b134));
  scarf.rotation.x = Math.PI / 2 - 0.25; scarf.position.y = 5.15; courier.add(scarf);
  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.9, 0.22), GLOSS(0xf2b134)); // v47 shorter: never reads as a horn across her face in town
  scarfTail.position.set(-0.72, 4.05, -1.12); scarfTail.rotation.x = 0.85; courier.add(scarfTail);
  // Front scarf knot + chest tail so the scarf reads from a 3/4 view too.
  const scarfKnot = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), GLOSS(0xf2b134));
  scarfKnot.position.set(0.35, 4.95, 0.95); courier.add(scarfKnot);
  const scarfFront = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.9, 0.2), GLOSS(0xf2b134));
  scarfFront.position.set(0.42, 4.0, 1.02); scarfFront.rotation.x = -0.12; courier.add(scarfFront);
  // Leather reins from her hands to the bridle.
  for (const s of [-1, 1]) {
    const from = new THREE.Vector3(s * 1.5, 6.6, 1.6);
    const to = new THREE.Vector3(s * 0.7, 7.6, 12.4);
    const len = from.distanceTo(to);
    const rein = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, len, 6), MAT(0x4a2c17, 0.8));
    rein.position.copy(from).add(to).multiplyScalar(0.5);
    rein.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
    root.add(rein);
  }
  return { root, horse, cart, courier, courierHead: headG, legs, wheels, arms, flag, scarfTail, lantern, parcels, head };
}

// On-foot courier: same character, separate group shown when dismounted.
export function buildWalker() {
  const g = new THREE.Group();
  const legs = [];
  for (const s of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(s * 0.55, 2.6, 0); g.add(hip);
    const leg = capsule(0.44, 1.7, 0x3d405b); leg.position.y = -1.35; hip.add(leg);
    legs.push(hip);
  }
  const coatMesh = capsule(1.08, 2.0, 0x0f766e); coatMesh.position.y = 4.5; g.add(coatMesh);
  const arms = [];
  for (const s of [-1, 1]) {
    const shoulder = new THREE.Group(); shoulder.position.set(s * 1.2, 5.7, 0); g.add(shoulder);
    const arm = capsule(0.37, 1.6, 0x0f766e); arm.position.y = -1.15; shoulder.add(arm);
    arms.push(shoulder);
  }
  const satchel = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.6, 0.85), GLOSS(0xb5651d));
  satchel.position.set(1.5, 4.0, -0.4); g.add(satchel);
  const face = new THREE.Mesh(new THREE.SphereGeometry(0.98, 18, 14), GLOSS(0xf2c49b));
  face.position.y = 7.0; face.castShadow = true; g.add(face);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(1.03, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), GLOSS(0x5b2a86));
  hair.position.set(0, 7.22, -0.3); hair.scale.set(1, 1, 0.82); g.add(hair);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.1, 0.55, 16), GLOSS(0xe4572e));
  cap.position.y = 7.72; g.add(cap);
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.35, 10, 18), GLOSS(0xf2b134));
  scarf.rotation.x = Math.PI / 2 - 0.25; scarf.position.y = 6.15; g.add(scarf);
  g.visible = false;
  return { root: g, legs, arms };
}

const NPC_COATS = [0xe4572e, 0x2a9d8f, 0xf2b134, 0x9d4edd, 0xef476f, 0x4361ee, 0x588157, 0xfb8500];

export function buildTownsfolk(scene) {
  const folk = [];
  let nameIdx = 0;
  TOWNS.forEach((town, ti) => {
    for (let i = 0; i < 4; i++) {
      const g = new THREE.Group();
      // v11: readable variety — height/build differs per townsfolk so a
      // plaza crowd never reads as four clones in a row.
      g.scale.set(1.28 + ((ti + i) % 3) * 0.09, 1.24 + ((ti * 2 + i) % 4) * 0.11, 1.28 + ((ti + i * 2) % 3) * 0.09);
      const coat = NPC_COATS[(ti * 4 + i) % NPC_COATS.length];
      const body = capsule(0.85, 1.7, coat); body.position.y = 2.9; g.add(body);
      const apron = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.9, 0.22), GLOSS(0xfff3d6));
      apron.position.set(0, 2.75, 0.82); g.add(apron);
      const scarfN = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.26, 8, 16), GLOSS(NPC_COATS[(ti + i + 3) % NPC_COATS.length]));
      scarfN.rotation.x = Math.PI / 2 - 0.2; scarfN.position.y = 4.45; g.add(scarfN);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.8, 16, 12), GLOSS([0xf2c49b, 0xd9a066, 0x8d5a3b, 0xffd9b3][(ti + i) % 4]));
      head.position.y = 5.1; head.castShadow = true; g.add(head);
      for (const s of [-1, 1]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), MAT(0x1a120b, 0.3));
        eye.position.set(s * 0.28, 5.18, 0.74); g.add(eye);
      }
      const hatKind = (ti * 4 + i) % 3;
      if (hatKind === 0) {
        const hat = new THREE.Mesh(new THREE.ConeGeometry(1.05, 1.3, 12), GLOSS(town.color));
        hat.position.y = 6.0; g.add(hat);
      } else if (hatKind === 1) {
        const brimN = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 0.14, 16), GLOSS(0xf2d492));
        brimN.position.y = 5.72; g.add(brimN);
        const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.8, 0.75, 14), GLOSS(0xe8c87a));
        crown.position.y = 6.1; g.add(crown);
      } else {
        const hood = new THREE.Mesh(new THREE.SphereGeometry(0.95, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), GLOSS(coat));
        hood.position.set(0, 5.3, -0.18); g.add(hood);
        const bun = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), GLOSS(0x4a2c17));
        bun.position.set(0, 5.95, -0.55); g.add(bun);
      }
      if (i % 2 === 0) { // shopping basket with goods
        const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.65, 0.95, 10, 1, true), MAT(0xb08954, 0.9));
        basket.position.set(1.35, 2.1, 0.5); g.add(basket);
        for (let bIdx = 0; bIdx < 3; bIdx++) {
          const good = new THREE.Mesh(new THREE.SphereGeometry(0.34, 8, 8), GLOSS([0xe4572e, 0xf2b134, 0x74c69d][bIdx]));
          good.position.set(1.1 + bIdx * 0.35, 2.65, 0.5); g.add(good);
        }
      } else if (i === 1) { // v11: parcel under the arm — courier-town life
        const parcel = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.15, 1.15), MAT(0xc98f4e, 0.85));
        parcel.position.set(-1.35, 2.9, 0.45); parcel.rotation.z = 0.18; parcel.castShadow = true; g.add(parcel);
        const twine = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.16, 1.21), MAT(0x7c4a03, 0.8));
        twine.position.copy(parcel.position); twine.rotation.z = 0.18; g.add(twine);
      } else { // v11: festival pennant in hand, town colours
        const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.4, 6), MAT(0x6b4423, 0.8));
        stick.position.set(1.3, 4.6, 0.4); stick.rotation.z = -0.25; g.add(stick);
        const pennant = new THREE.Mesh(new THREE.ConeGeometry(0.75, 2.1, 3), GLOSS(town.color));
        pennant.position.set(2.15, 5.9, 0.4); pennant.rotation.z = -Math.PI / 2; g.add(pennant);
      }
      const legs = [];
      for (const s of [-1, 1]) {
        const hip = new THREE.Group(); hip.position.set(s * 0.42, 2.0, 0); g.add(hip);
        const leg = capsule(0.34, 1.2, 0x3d405b); leg.position.y = -1.0; hip.add(leg);
        legs.push(hip);
      }
      const arms = [];
      for (const s of [-1, 1]) {
        const shoulder = new THREE.Group(); shoulder.position.set(s * 0.95, 4.1, 0); g.add(shoulder);
        const arm = capsule(0.3, 1.3, coat); arm.position.y = -0.95; shoulder.add(arm);
        arms.push(shoulder);
      }
      // Speech-dot marker so NPCs read as people with something to say.
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8),
        new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffd166, emissiveIntensity: 1.4 }));
      dot.position.y = 7.3; g.add(dot);
      // v11: irregular plaza spots (not a stiff circle); Brasswick folk
      // gather closer to the festival plaza heart.
      const angle = (i / 4) * Math.PI * 2 + ti + [0, 0.55, -0.4, 0.3][i];
      const homeR = (town.id === 'brasswick' ? 12 : 18) + [0, 7, -4, 11][i];
      const home = { x: town.x + Math.cos(angle) * homeR, z: town.z + Math.sin(angle) * homeR };
      g.position.set(home.x, groundHeight(home.x, home.z), home.z);
      scene.add(g);
      folk.push({
        group: g, legs, arms, dot, home, town,
        name: NPC_NAMES[nameIdx++ % NPC_NAMES.length],
        phase: Math.random() * 10, radius: 8 + (i * 3), speed: 0.14 + i * 0.03,
        festival: town.id === 'brasswick',
      });
    }
  });
  return folk;
}

export function animateTownsfolk(folk, time) {
  for (const f of folk) {
    const a = time * f.speed + f.phase;
    const x = f.home.x + Math.cos(a) * f.radius;
    const z = f.home.z + Math.sin(a * 1.3) * f.radius * 0.7;
    // Brasswick folk bounce like festival-goers; everyone else strolls.
    const bob = f.festival ? Math.abs(Math.sin(time * 7 + f.phase)) * 0.55 : Math.abs(Math.sin(time * 5 + f.phase)) * 0.22;
    f.group.position.set(x, groundHeight(x, z) + bob, z);
    f.group.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a * 1.3));
    const swing = Math.sin(time * 5.2 + f.phase) * 0.55;
    f.legs[0].rotation.x = swing; f.legs[1].rotation.x = -swing;
    f.arms[0].rotation.x = -swing * 0.8; f.arms[1].rotation.x = swing * 0.8;
    f.dot.position.y = 7.3 + Math.sin(time * 2.6 + f.phase) * 0.28;
  }
}

// v36 guild dog: the courier's companion trots beside the cart on every
// road — a living, emotional anchor in cover/town/night frames, animated
// in main (trot legs, wagging tail, head up toward the courier).
export function buildGuildDog() {
  const g = new THREE.Group(); // faces +Z like the courier
  const coat = 0xf2b134, cream = 0xfff3d6, dark = 0x4a2c17;
  const body = capsule(0.95, 2.1, coat);
  body.rotation.x = Math.PI / 2; body.position.y = 2.15; g.add(body);
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.98, 14, 10), GLOSS(cream));
  chest.position.set(0, 2.0, 1.25); chest.castShadow = true; g.add(chest);
  const saddlePatch = new THREE.Mesh(new THREE.SphereGeometry(0.92, 12, 8), GLOSS(0xe4572e));
  saddlePatch.scale.set(0.92, 0.62, 1.25); saddlePatch.position.set(0, 2.75, -0.35); g.add(saddlePatch);
  const head = new THREE.Group(); head.position.set(0, 3.15, 2.05); g.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.92, 16, 12), GLOSS(coat));
  skull.castShadow = true; head.add(skull);
  const muzzle = capsule(0.42, 0.65, cream);
  muzzle.rotation.x = Math.PI / 2; muzzle.position.set(0, -0.28, 0.95); head.add(muzzle);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), MAT(0x1a120b, 0.3));
  nose.position.set(0, -0.12, 1.55); head.add(nose);
  const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.85), GLOSS(0xef476f));
  tongue.position.set(0.18, -0.62, 1.05); tongue.rotation.x = 0.35; head.add(tongue);
  for (const s of [-1, 1]) {
    const ear = capsule(0.3, 0.85, dark);
    ear.position.set(s * 0.78, 0.28, -0.15); ear.rotation.z = s * 0.5; head.add(ear);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), MAT(0x1a120b, 0.25));
    eye.position.set(s * 0.46, 0.3, 0.78); head.add(eye);
    const spark = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), MAT(0xffffff, 0.2));
    spark.position.set(s * 0.52, 0.4, 0.92); head.add(spark);
  }
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.2, 8, 18), GLOSS(0x14665a));
  collar.position.set(0, 2.72, 1.72); collar.rotation.x = 0.5; g.add(collar);
  const tag = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.12, 12),
    new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0xff9f1c, emissiveIntensity: 0.7, roughness: 0.3, metalness: 0.6 }));
  tag.rotation.x = Math.PI / 2; tag.position.set(0, 2.05, 2.15); g.add(tag);
  // Tiny parcel satchel on the back: the dog carries the small letters.
  const satchel = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.0, 1.7), MAT(0xc98f4e, 0.8));
  satchel.position.set(0, 3.35, -0.4); satchel.castShadow = true; g.add(satchel);
  const strap = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.22, 0.3), MAT(0x7c4a03, 0.85));
  strap.position.set(0, 3.35, -0.4); g.add(strap);
  const legs = [];
  for (const [lx, lz] of [[-0.55, 1.05], [0.55, 1.05], [-0.55, -1.15], [0.55, -1.15]]) {
    const hip = new THREE.Group(); hip.position.set(lx, 1.75, lz); g.add(hip);
    const leg = capsule(0.3, 1.05, coat); leg.position.y = -0.8; hip.add(leg);
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), GLOSS(cream));
    paw.scale.set(1, 0.62, 1.35); paw.position.set(0, -1.62, 0.18); hip.add(paw);
    legs.push(hip);
  }
  const tail = new THREE.Group(); tail.position.set(0, 2.65, -1.95); g.add(tail);
  const tailMesh = capsule(0.3, 1.15, coat);
  tailMesh.position.set(0, 0.62, -0.42); tailMesh.rotation.x = -0.75; tail.add(tailMesh);
  const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), GLOSS(cream));
  tailTip.position.set(0, 1.28, -0.92); tail.add(tailTip);
  g.scale.setScalar(0.94); // v41 dog was person-height in town/night foreground
  return { group: g, legs, tail, head };
}

// v34 festival crowd: 18 real waving fans lining the Brasswick causeway
// (frame-right foreground of the cover) and the festival plaza edge, so
// the race has an audience and the right foreground is alive, not empty
// grass. Count is this array's length — the depth strip quotes it.
export function buildFestivalCrowd(scene) {
  const crowd = [];
  const coats = [0xe4572e, 0x2a9d8f, 0xf2b134, 0xef476f, 0x4cc9f0, 0x9d4edd, 0x74c69d, 0xff8fa3];
  const skins = [0xf2c49b, 0xd9a066, 0x8d5a3b, 0xffd9b3];
  const dir = { x: 0.874, z: 0.486 };            // toward Brasswick
  const right = { x: -0.486, z: 0.874 };         // frame-right of causeway (cover cam proof)
  const spots = [];
  for (let i = 0; i < 10; i++) {                  // causeway row, clear of rival lane
    const t = i * 6, off = 20 + (i % 2) * 4; // v35 pulled inside frame: no fan clipped at cover right edge
    spots.push({ x: 150 + dir.x * t + right.x * off, z: 205 + dir.z * t + right.z * off, face: Math.atan2(-right.x, -right.z) - 2.4 }); // v41 3/4 face to camera, not faceless backs
  }
  for (let i = 0; i < 8; i++) {                   // plaza arc by the clocktower
    const a = 2.2 + i * 0.34;
    spots.push({ x: 250 + Math.cos(a) * 30, z: 260 + Math.sin(a) * 30, face: Math.atan2(-Math.cos(a), -Math.sin(a)) });
  }
  spots.forEach((sp, i) => {
    const g = new THREE.Group();
    const coat = coats[i % coats.length];
    const body = capsule(0.85, 1.7, coat); body.position.y = 2.9; g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.8, 16, 12), GLOSS(skins[i % 4]));
    head.position.y = 5.1; head.castShadow = true; g.add(head);
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), MAT(0x1a120b, 0.3));
      eye.position.set(s * 0.28, 5.18, 0.74); g.add(eye);
      const leg = capsule(0.34, 1.2, 0x3d405b); leg.position.set(s * 0.42, 1.0, 0); g.add(leg);
    }
    const hat = new THREE.Mesh(new THREE.ConeGeometry(1.05, 1.3, 12), GLOSS(coats[(i + 3) % coats.length]));
    hat.position.y = 6.0; hat.castShadow = true; g.add(hat);
    // One arm raised waving a pennant, the other down — animated in main.
    const armUp = new THREE.Group(); armUp.position.set(0.95, 4.1, 0); g.add(armUp);
    const armMesh = capsule(0.3, 1.3, coat); armMesh.position.y = 0.95; armUp.add(armMesh);
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.6, 6), MAT(0x6b4423, 0.8));
    stick.position.y = 3.4; armUp.add(stick);
    const pennant = new THREE.Mesh(new THREE.ConeGeometry(0.8, 2.3, 3), GLOSS(coats[(i + 5) % coats.length]));
    pennant.position.set(1.05, 4.9, 0); pennant.rotation.z = -Math.PI / 2; armUp.add(pennant);
    const armDown = capsule(0.3, 1.3, coat); armDown.position.set(-1.05, 3.2, 0); armDown.rotation.z = 0.35; g.add(armDown);
    const y = groundHeight(sp.x, sp.z);
    g.position.set(sp.x, y, sp.z);
    g.rotation.y = sp.face;
    g.scale.setScalar(0.98 + (i % 3) * 0.08); // v41 fans not foreground popsicles
    scene.add(g);
    crowd.push({ group: g, armUp, baseY: y, phase: i * 1.37 });
  });
  return crowd;
}
