// Embervale Courier — world data: towns, roads, tasks, landmarks, relics.
// One clear job: every named place and delivery the game can show lives here,
// so the map, the HUD and the 3D world always agree with each other.

export const WORLD = { size: 920, half: 460 };

export const TOWNS = [
  { id: 'emberford', name: 'Emberford', x: -300, z: 300, color: 0xe4572e, roof: 0x8c2f1b, houses: 16, role: 'Courier Guild hall' },
  { id: 'willowmere', name: 'Willowmere', x: -60, z: 120, color: 0x2a9d8f, roof: 0x14532d, houses: 13, role: 'River market' },
  { id: 'brasswick', name: 'Brasswick', x: 250, z: 260, color: 0xf2b134, roof: 0x7c4a03, houses: 15, role: 'Clocktower town' },
  { id: 'pinehollow', name: 'Pinehollow', x: -320, z: -140, color: 0x588157, roof: 0x283618, houses: 12, role: 'Forest lodge' },
  { id: 'saltspire', name: 'Saltspire', x: 90, z: -300, color: 0x4cc9f0, roof: 0x1d3557, houses: 14, role: 'Lighthouse port' },
  { id: 'cinderpeak', name: 'Cinderpeak', x: 330, z: -90, color: 0x9d4edd, roof: 0x3c096c, houses: 13, role: 'Crystal mine' },
];

// Roads are waypoint polylines. `toll:true` is the fast bridge road that costs
// coins; the forest trail beside it is free, slower, and hides relics.
export const ROADS = [
  { name: 'Guild Road', pts: [[-300, 300], [-200, 235], [-60, 120]] },
  { name: 'Market Causeway', pts: [[-60, 120], [90, 190], [250, 260]] },
  { name: 'Toll Bridge Road', toll: true, pts: [[-60, 120], [30, -40], [90, -300]] },
  { name: 'Forest Trail', trail: true, pts: [[-60, 120], [-190, 10], [-320, -140], [-140, -250], [90, -300]] },
  { name: 'Pine Road', pts: [[-300, 300], [-335, 90], [-320, -140]] },
  { name: 'Crystal Road', pts: [[250, 260], [320, 80], [330, -90]] },
  { name: 'Salt Road', pts: [[330, -90], [220, -210], [90, -300]] },
  { name: 'Windmill Lane', pts: [[-60, 120], [-150, 300], [-300, 300]] },
];

export const LANDMARKS = [
  { name: 'Ember Clocktower', x: 278, z: 284, kind: 'clocktower' }, // v27: plaza far-side vista terminus of Brasswick main street
  { name: 'Saltspire Lighthouse', x: 130, z: -345, kind: 'lighthouse' },
  { name: 'Old Windmill', x: -170, z: 285, kind: 'windmill' },
  { name: 'Cinder Crystal', x: 375, z: -150, kind: 'crystal' },
  { name: 'Grandmother Tree', x: -250, z: -60, kind: 'greattree' },
  { name: 'Toll Bridge', x: -17, z: 43, kind: 'bridge' }, // v44 actually over the river crossing
  { name: 'Falls of Aurel', x: -395, z: -300, kind: 'waterfall' },
  { name: 'Guild Keep', x: -284, z: 284, kind: 'keep' },
];

// Twelve chained deliveries. Each names its sender, parcel and pay so the
// task board reads like a real courier ledger, not a quest counter.
export const TASKS = [
  { from: 'emberford', to: 'willowmere', parcel: 'sealed guild letters', pay: 18, sender: 'Guildmaster Rowan' },
  { from: 'willowmere', to: 'brasswick', parcel: 'brass clock gears', pay: 24, sender: 'Market Widow Ilse' },
  { from: 'brasswick', to: 'cinderpeak', parcel: 'a crate of lamp oil', pay: 30, sender: 'Clockkeeper Bram' },
  { from: 'cinderpeak', to: 'saltspire', parcel: 'cut crystal lenses', pay: 34, sender: 'Miner Sella' },
  { from: 'saltspire', to: 'pinehollow', parcel: 'salted fish for the lodge', pay: 36, sender: 'Harbourmaster Fen' },
  { from: 'pinehollow', to: 'emberford', parcel: 'pine resin and honey', pay: 28, sender: 'Lodgekeeper Mara' },
  { from: 'emberford', to: 'brasswick', parcel: 'festival banners', pay: 38, sender: 'Guildmaster Rowan' },
  { from: 'brasswick', to: 'saltspire', parcel: 'a new lighthouse spring', pay: 42, sender: 'Clockkeeper Bram' },
  { from: 'saltspire', to: 'willowmere', parcel: 'pearl buttons, insured', pay: 40, sender: 'Harbourmaster Fen' },
  { from: 'willowmere', to: 'pinehollow', parcel: 'willow bark medicine', pay: 44, sender: 'Healer June' },
  { from: 'pinehollow', to: 'cinderpeak', parcel: 'charcoal for the forges', pay: 48, sender: 'Lodgekeeper Mara' },
  { from: 'cinderpeak', to: 'emberford', parcel: 'the Embervale Crown jewel', pay: 90, sender: 'Miner Sella' },
];

export const RELICS = [
  { name: 'Sunken Bell', x: -120, z: -30 }, { name: 'Fox Shrine', x: -205, z: -228 }, // v27 forest clearing off the trail, clear of Pinehollow roofs
  { name: 'Standing Stones', x: 150, z: 40 }, { name: 'Abandoned Cart', x: 40, z: 320 },
  { name: 'Glowcap Hollow', x: -360, z: 20 }, { name: 'Sky Lantern Post', x: 300, z: 140 },
  { name: 'Mermaid Rock', x: 190, z: -360 }, { name: 'Old Toll Stone', x: -20, z: -170 },
  { name: 'Ember Moth Nest', x: -390, z: 210 }, { name: 'Crystal Spring', x: 390, z: -20 },
  { name: 'Shepherd Cairn', x: 120, z: 380 }, { name: 'Whispering Arch', x: -90, z: -350 },
];

export const NPC_NAMES = [
  'Rowan', 'Ilse', 'Bram', 'Sella', 'Fen', 'Mara', 'June', 'Tomas',
  'Wren', 'Alba', 'Corin', 'Nia', 'Odo', 'Petra', 'Silas', 'Yara',
  'Milo', 'Tessa', 'Harun', 'Lina', 'Bodhi', 'Rhea', 'Cas', 'Mira',
];

export const UPGRADES = [
  { id: 'wheels', name: 'Iron-rimmed wheels', cost: 40, blurb: '+18% cart speed' },
  { id: 'horse', name: 'Swift Ember mare', cost: 70, blurb: '+12% gallop, stamina drains slower' },
  { id: 'satchel', name: 'Guild satchel', cost: 55, blurb: '+25% delivery pay' },
];

// v31 depth systems — every number on the depth strip is a real array here.
// 24 NPC errands: each of the 24 townsfolk (folk order = town by town, four
// each) hands you one parcel for another town when you talk to them (E).
const ERRAND_ITEMS = [
  'a jar of Emberford honey', 'a bundle of guild ribbons', 'a repaired bridle',
  'a basket of river plums', 'a spool of teal thread', 'a tin of market spices',
  'a folded festival bunting', 'a brass lantern wick', 'a sack of clock screws',
  'a polished gear ring', 'a bottle of lamp oil', 'a clockwork songbird',
  'a bundle of pine incense', 'a carved fox whistle', 'a pouch of trail mix',
  'a jar of forest mushrooms', 'a coil of harbour rope', 'a packet of sea salt',
  'a pearl-handled knife', 'a bottle of lighthouse polish', 'a cut crystal shard',
  'a miner\'s lucky pick', 'a vial of violet dye', 'a warm wool scarf',
];
export const ERRANDS = ERRAND_ITEMS.map((item, i) => {
  const fromTown = Math.floor(i / 4);
  const toTown = (fromTown + 1 + (i % 4)) % TOWNS.length; // always another town
  return { giver: i, from: TOWNS[fromTown].id, to: TOWNS[toTown].id, item, pay: 12 + (i % 5) * 3 };
});

// 60 ember shards scattered along every road and trail (deterministic
// placement: road i%8, seeded position along it, offset to the verge).
export const SHARDS = (() => {
  let s = 31031; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const out = [];
  for (let i = 0; i < 60; i++) {
    const road = ROADS[i % ROADS.length];
    const seg = Math.floor(rnd() * (road.pts.length - 1));
    const [ax, az] = road.pts[seg], [bx, bz] = road.pts[seg + 1];
    const t = 0.12 + rnd() * 0.76;
    const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz) || 1;
    const off = (i % 2 ? 1 : -1) * (7 + rnd() * 8);
    out.push({
      x: Math.max(-440, Math.min(440, ax + dx * t + (-dz / len) * off)),
      z: Math.max(-440, Math.min(440, az + dz * t + (dx / len) * off)),
    });
  }
  return out;
})();

// 6 time-trial race gates: ride through a start arch to start the clock,
// through its chequered finish arch to stop it. Best time is kept per gate.
export const RACE_GATES = [
  { name: 'Guild Sprint', start: [-248, 266], finish: [-112, 152], color: 0xe4572e },
  { name: 'Market Dash', start: [26, 166], finish: [188, 232], color: 0x2a9d8f }, // v33 start clear of Willowmere market frame
  { name: 'Toll Sprint', start: [2, 18], finish: [70, -238], color: 0xf2b134 },
  { name: 'Forest Trial', start: [-188, 8], finish: [-142, -248], color: 0x588157 },
  { name: 'Crystal Climb', start: [286, 168], finish: [330, -42], color: 0x9d4edd },
  { name: 'Salt Run', start: [284, -146], finish: [132, -284], color: 0x4cc9f0 },
];

export function townById(id) { return TOWNS.find((t) => t.id === id); }

// Deterministic height field shared by terrain mesh, roads and actors, so
// nothing floats or sinks: gentle valley, rim mountains, river carve.
export function groundHeight(x, z) {
  const d = Math.hypot(x, z) / WORLD.half;
  let h = Math.sin(x * 0.008) * 6 + Math.cos(z * 0.007) * 5 + Math.sin((x + z) * 0.0035) * 7;
  h += Math.max(0, d - 0.72) * 130;                       // rim mountains
  const riverX = -40 + Math.sin(z * 0.006) * 90;          // river spline
  const rd = Math.abs(x - riverX);
  h -= Math.max(0, 1 - rd / 55) * 9;                      // river carve
  for (const t of TOWNS) {                                // flatten town pads
    const td = Math.hypot(x - t.x, z - t.z);
    if (td < 55) h = 2.2; // v44 plaza pad truly flat, disc never buried
    else if (td < 105) h = h * ((td - 55) / 50) + 2.2 * (1 - (td - 55) / 50);
  }
  return h;
}

export function riverCenterX(z) { return -40 + Math.sin(z * 0.006) * 90; }
