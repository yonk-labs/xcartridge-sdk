// @ts-nocheck
// Copied by tools/sdk/import-maps.mjs. Do not edit: change the original and copy it again.
import { BUILDABLE, DRAWN, LINES, PLAYER_COLOURS, T, WALKABLE, SETTINGS, baseEra, groundHeight, fieldCorners, placedAt } from '../../place-maps/src/town.js'
import * as maps from '../../place-maps/src/interior.js'
import { vehicleAt } from '../../place-maps/src/places.js'

/** The builders' own 3D view, without their page. `view.ts` is what a game uses. */
export function makeEngine({ THREE, GLTFLoader, art, mine }) {
const window = { indoors: { ...maps } }, { indoors } = window;
let shownNow;
// The camera belongs to the game.
class OrbitControls { constructor() { this.target = new THREE.Vector3(); } update() {} addEventListener() {} }
// Building and ground templates. Edit these to restyle a town; names refer to folders in textures/.
// walls: [material, tint] pairs picked per building. roof: 'gable' (pitched) or 'flat'.
// House styles per era. roof: gable | hip | gambrel | mansard | flat | shed | butterfly | vault | dome
// max = tallest the style is drawn; taller buildings pick from styles that allow it. Unset fields come from the era.
const HOUSES = {
  castle: [
    { name: 'stone cottage', max: 2, roof: 'gable', roofs: [['slate', '#a8b0c0'], ['slate', '#c8c8c0']], pitch: 0.9, walls: [['rubble', '#ffffff'], ['stone', '#c8c4bc']] },
    { name: 'townhouse', max: 3, roof: 'gable', roofs: [['tile', '#c87860'], ['slate', '#8890a8']], pitch: 1, beams: true, dormers: true },
    { name: 'thatched hut', max: 1, roof: 'hip', roofs: [['thatch', '#d8c498']], pitch: 0.95 },
  ],
  japan: [
    { name: 'minka farmhouse', max: 1, roof: 'irimoya', pitch: 1.05, roofs: [['thatch', '#c8b088'], ['thatch', '#a89070']], walls: [['plaster', '#f0e4cc'], ['boards', '#b89068']] },
    { name: 'machiya townhouse', max: 3, roof: 'gable', pitch: 0.45, walls: [['boards', '#a87850'], ['boards', '#d0a880'], ['plaster', '#f4efe4']], porch: true },
    { name: 'samurai house', max: 2, roof: 'irimoya', pitch: 0.75, porch: true },
    { name: 'kura storehouse', max: 2, roof: 'gable', pitch: 0.55, walls: [['plaster', '#ffffff']], beams: false },
  ],
  west: [
    { name: 'false front', max: 2, roof: 'gable', pitch: 0.4, falseFront: true, porch: 'wide' },
    { name: 'log cabin', max: 1, roof: 'gable', pitch: 0.7, walls: [['timber', '#d8b090'], ['timber', '#b89878']], roofs: [['boards', '#a89078']], porch: true, shutters: null },
    { name: 'adobe', max: 2, roof: 'flat', walls: [['plaster', '#d89868'], ['plaster', '#e0b080']], trim: ['timber', '#8a6448'], vigas: true, shutters: ['#2f6a70', '#7a3a2c'] },
    { name: 'homestead', max: 2, roof: 'gambrel', pitch: 0.75, walls: [['boards', '#b05848'], ['planks', '#e8dcc0']], porch: true },
  ],
  medieval: [
    { name: 'thatched cottage', max: 1, roof: 'hip', roofs: [['thatch', '#e8d6a8'], ['thatch', '#cbb78c']], pitch: 0.95, walls: [['plaster', '#f1e3c2'], ['plaster', '#f5efe0']] },
    { name: 'timber house', max: 3, roof: 'gable', roofs: [['tile', '#ffffff'], ['thatch', '#d8c498']], pitch: 0.85, beams: true, dormers: true, walls: [['plaster', '#f1e3c2'], ['plaster', '#f5efe0'], ['plaster', '#e8d0b0']] },
    { name: 'stone house', max: 3, roof: 'gable', roofs: [['slate', '#c8c8c0'], ['tile', '#d8a890']], pitch: 0.7, walls: [['stone', '#ffffff'], ['rubble', '#ffffff'], ['ashlar', '#ffffff']], beams: false },
    { name: 'long barn', max: 2, roof: 'gambrel', roofs: [['thatch', '#c0a878'], ['boards', '#c8a080']], pitch: 0.9, walls: [['boards', '#c89870'], ['planks', '#b89068']], beams: false, shutters: null },
  ],
  victorian: [
    { name: 'brick terrace', max: 9, roof: 'gable', pitch: 0.5 },
    { name: 'gothic villa', max: 2, roof: 'gable', pitch: 1.05, roofs: [['slate', '#b9c2d0']], walls: [['redbrick', '#ffffff'], ['ashlar', '#ffffff']], dormers: true, porch: true },
    { name: 'mansard townhouse', max: 4, roof: 'mansard', walls: [['plaster', '#e8ddc4'], ['plaster', '#d4ddd8'], ['redbrick', '#ffffff']], dormers: true },
    { name: 'workers cottage', max: 2, roof: 'hip', pitch: 0.6, roofs: [['slate', '#ffffff'], ['tile', '#d8b0a0']], porch: true },
  ],
  modern: [
    { name: 'suburban', max: 2, roof: 'gable', pitch: 0.6, roofs: [['slate', '#8890a0'], ['tile', '#b07860'], ['slate', '#a09080']], walls: [['planks', '#f4f4ee'], ['planks', '#b8d0e0'], ['planks', '#e8d8a8']], porch: true, chimney: ['brick', '#a86050'], shutters: ['#3a4a5c', '#5a3030'] },
    { name: 'ranch', max: 1, roof: 'hip', pitch: 0.45, roofs: [['slate', '#807068'], ['tile', '#906858']], walls: [['redbrick', '#ffffff'], ['plaster', '#e8d8c0']], porch: true },
    { name: 'craftsman', max: 2, roof: 'gable', pitch: 0.42, roofs: [['slate', '#708070']], walls: [['planks', '#a8b890'], ['planks', '#c89878']], porch: true, dormers: true },
    { name: 'shed modern', max: 3, roof: 'shed', pitch: 0.28, roofs: [['corrugated', '#b0b8c0']], walls: [['plaster', '#f0f0ec'], ['boards', '#d0a880']] },
    { name: 'apartment', max: 99, roof: 'flat' },
  ],
  future: [
    { name: 'dome home', max: 2, roof: 'dome', roofs: [['composite', '#ffffff'], ['copper', '#ffffff'], ['greenwall', '#ffffff']], walls: [['composite', '#ffffff'], ['hex', '#ffffff']], trim: ['graphite', '#ffffff'], glow: ['#5ff0ff', '#c8ff70'] },
    { name: 'vault house', max: 4, roof: 'vault', pitch: 0.7, roofs: [['copper', '#ffffff'], ['graphite', '#c8ccd8']], walls: [['hex', '#ffffff'], ['ceramic', '#ffffff']], trim: ['graphite', '#ffffff'], glow: ['#ffb060'] },
    { name: 'wing house', max: 4, roof: 'butterfly', pitch: 0.4, roofs: [['solar', '#ffffff'], ['composite', '#ffffff']], walls: [['slats', '#ffffff'], ['composite', '#ffffff']], trim: ['graphite', '#ffffff'], glow: ['#ffd27a'] },
    { name: 'solar house', max: 5, roof: 'shed', pitch: 0.4, roofs: [['solar', '#ffffff']], walls: [['greenwall', '#ffffff'], ['slats', '#ffffff']], glow: ['#c8ff70'] },
    { name: 'tower', max: 99, roof: 'flat', walls: [['graphite', '#ffffff'], ['composite', '#ffffff'], ['copper', '#ffffff'], ['ceramic', '#ffffff'], ['greenwall', '#ffffff']], glass: ['#48d0e8', '#e8b870', '#90a0c0', '#70d8a8', '#c090d8'], glow: ['#5ff0ff', '#ff70d0', '#ffb060', '#c8ff70'] },
    { name: 'domed tower', max: 99, min: 5, roof: 'dome', walls: [['composite', '#ffffff'], ['copper', '#ffffff'], ['hex', '#ffffff']], glass: ['#e8b870', '#70d8a8'], glow: ['#ffb060', '#5ff0ff'] },
  ],
};
// Roofs for named buildings; anything not listed uses the era's roof.
const LANDMARK_ROOFS = {
  Keep: 'flat', Chapel: 'gable', Teahouse: 'irimoya', Pagoda: 'irimoya', Forge: 'gable', Castle: 'irimoya',
  Saloon: 'gable', Sheriff: 'gable', 'General Store': 'gable', Blacksmith: 'gambrel',
  Diner: 'shed', Church: 'gable', Garage: 'vault', Market: 'gable', 'City Hall': 'hip',
  Courthouse: 'hip', 'Gas Station': 'flat', Library: 'gable', Bank: 'hip', Barber: 'flat', 'Coffee Shop': 'gable', Grocery: 'vault', 'Video Rental': 'flat', Arcade: 'flat', Mall: 'flat', Cantina: 'dome', Fabricator: 'vault', Depot: 'butterfly', Council: 'dome',
};
const TEMPLATES = {
  castle: {
    walls: [['stone', '#ffffff'], ['plaster', '#e8dcc0'], ['rubble', '#ffffff'], ['ashlar', '#ffffff']],
    landmarkWall: ['stone', '#dcd4c4'],
    roof: 'gable', roofs: [['slate', '#8090b0'], ['slate', '#b8b8b0']], pitch: 0.9,
    shutters: ['#7a2c28', '#2c4466'], trim: ['timber', '#7a5a40'], chimney: ['stone', '#b8b0a0'],
    window: [0.55, 0.7], floor: 1.4,
    ground: { road: ['cobble', '#b8a890'], paved: ['cobble', '#ffffff'], path: ['dirt', '#d0bc98'] },
  },
  japan: {
    walls: [['plaster', '#f4efe4'], ['boards', '#b08058'], ['plaster', '#e8dcc4']],
    landmarkWall: ['plaster', '#f8f4ec'],
    roof: 'irimoya', roofs: [['tile', '#586070'], ['slate', '#788090'], ['tile', '#687078']], pitch: 0.7,
    beams: true, trim: ['timber', '#6a4634'], window: [0.85, 0.68], floor: 1.3, paper: '#f4e8c8',
    ground: { road: ['dirt', '#d8c8a8'], paved: ['paving', '#d8ccb0'], path: ['cobble', '#c8c4b8'] },
  },
  west: {
    walls: [['planks', '#d8b080'], ['planks', '#b87858'], ['boards', '#e0c8a0'], ['planks', '#c8d0c0']],
    landmarkWall: ['planks', '#c89870'],
    roof: 'gable', roofs: [['boards', '#907058'], ['corrugated', '#b89880']], pitch: 0.5,
    trim: ['planks', '#f0e4cc'], shutters: ['#3a5a48', '#7a3a2c'], chimney: ['brick', '#a86050'],
    window: [0.65, 0.75], floor: 1.35,
    ground: { road: ['dirt', '#d8a878'], paved: ['dirt', '#e8c090'], path: ['boards', '#c8a070'] },
  },
  medieval: {
    walls: [['plaster', '#f1e3c2'], ['plaster', '#e8d5b5'], ['plaster', '#f5efe0'], ['stone', '#ffffff']],
    landmarkWall: ['stone', '#ffffff'],
    roof: 'gable', roofs: [['thatch', '#e8d6a8'], ['thatch', '#cbb78c'], ['tile', '#ffffff']], pitch: 0.75,
    beams: true, shutters: ['#6b4226', '#4d5c38', '#7a3328'], trim: ['timber', '#8a6a4a'], chimney: ['stone', '#c9c0b0'],
    window: [0.7, 0.62], floor: 1.35,
    ground: { road: ['dirt', '#d8c4a0'], paved: ['cobble', '#ffffff'], path: ['dirt', '#e8d8b8'] },
  },
  victorian: {
    walls: [['brick', '#d9765c'], ['brick', '#b86a55'], ['redbrick', '#ffffff'], ['plaster', '#dfe3e0']],
    landmarkWall: ['redbrick', '#ffffff'],
    roof: 'gable', roofs: [['slate', '#ffffff'], ['slate', '#b9c2d0'], ['tile', '#d8b0a0']], pitch: 0.55,
    sills: ['stone', '#f2ead8'], shutters: ['#2f4a3c', '#3a3f55', '#5a2e2e'], trim: ['plaster', '#f4efe2'], chimney: ['brick', '#b86a55'],
    window: [0.62, 0.85], floor: 1.4, shopfronts: true,
    ground: { road: ['cobble', '#c8c4c0'], paved: ['paving', '#e8e2d8'], path: ['paving', '#d8d0c4'] },
  },
  modern: {
    walls: [['concrete', '#d8d4cc'], ['redbrick', '#ffffff'], ['plaster', '#e9e4da'], ['plaster', '#b9c8d4'], ['concrete', '#a8a8a8']],
    landmarkWall: ['redbrick', '#f0e0d8'],
    roof: 'flat', roofs: [['concrete', '#8a8a8a'], ['asphalt', '#9a9a9a']],
    trim: ['concrete', '#ececec'], window: [1.15, 0.75], floor: 1.3, shopfronts: true, glassTowers: true,
    ground: { road: ['asphalt', '#8c8e92'], paved: ['concrete', '#d0ccc4'], path: ['concrete', '#c4c0b8'] },
  },
  future: {
    walls: [['composite', '#ffffff'], ['graphite', '#ffffff'], ['ceramic', '#ffffff'], ['hex', '#ffffff'], ['slats', '#ffffff']],
    landmarkWall: ['composite', '#ffffff'],
    roof: 'flat', roofs: [['graphite', '#c0c4d0'], ['solar', '#ffffff'], ['greenwall', '#ffffff'], ['composite', '#d8dce0']],
    trim: ['metal', '#ffffff'], window: [1.5, 0.6], floor: 1.35, glassTowers: true, glow: '#5ff0ff', glass: '#48d0e8',
    ground: { road: ['asphalt', '#56657a'], paved: ['paving', '#b8d0e8'], path: ['concrete', '#c8e4e4'] },
  },
};
// The 1950s: pastel siding, chrome-era shopfronts and porches that wrap the whole front.
HOUSES.fifties = [
  { name: 'bungalow', max: 2, roof: 'gable', pitch: 0.55, porch: 'wide', roofs: [['slate', '#b06858'], ['tile', '#ffffff'], ['slate', '#809088']], walls: [['planks', '#bfe6da'], ['planks', '#f6d6d0'], ['planks', '#f4ecb8']] },
  { name: 'ranch', max: 1, roof: 'hip', pitch: 0.4, porch: 'wide', roofs: [['slate', '#806860']], walls: [['redbrick', '#ffffff'], ['planks', '#cfe0f0']] },
  { name: 'cape cod', max: 2, roof: 'gable', pitch: 0.85, dormers: true, roofs: [['slate', '#788090']], walls: [['planks', '#f8f6ee']] },
  { name: 'walk-up', max: 99, roof: 'flat', walls: [['redbrick', '#ffffff'], ['plaster', '#f2e0c0']] },
];
TEMPLATES.fifties = {
  ...TEMPLATES.modern,
  walls: [['redbrick', '#ffffff'], ['plaster', '#f2e0c0'], ['planks', '#cfe8e0']], landmarkWall: ['plaster', '#f4ead4'],
  trim: ['plaster', '#ffffff'], shutters: ['#2f6b6b', '#b0413a'], shopfronts: true, window: [0.75, 0.65],
};
// The 1990s: beige siding, strip-mall concrete and mirrored glass.
HOUSES.nineties = [
  { name: 'colonial', max: 3, roof: 'gable', pitch: 0.6, roofs: [['slate', '#787480']], walls: [['planks', '#e8dcc0'], ['planks', '#c8ccd0'], ['redbrick', '#e8c0b0']] },
  { name: 'split level', max: 2, roof: 'shed', pitch: 0.3, roofs: [['slate', '#685850']], walls: [['planks', '#d8c4a0'], ['slats', '#ffffff']] },
  { name: 'townhome', max: 3, roof: 'hip', pitch: 0.5, roofs: [['slate', '#806860']], walls: [['plaster', '#d8b8a0'], ['plaster', '#b8c4b0']] },
  { name: 'office block', max: 99, roof: 'flat', walls: [['concrete', '#e0d8c8'], ['ashlar', '#ffffff'], ['plaster', '#c8d0d0']] },
];
TEMPLATES.nineties = {
  ...TEMPLATES.modern,
  walls: [['concrete', '#e0d8c8'], ['plaster', '#d8c4b0'], ['redbrick', '#e8c0b0']], landmarkWall: ['concrete', '#ece4d4'],
  trim: ['plaster', '#d8e0e0'], shopfronts: true, window: [1.05, 0.7], glassTowers: true, glass: ['#5a8a9a', '#8a7a58', '#506878'],
};
// Main Street uses inked materials over 1950s house shapes, with taller shop windows.
const white = m => [m, '#ffffff'];
TEMPLATES.mainstreet = {
  ...TEMPLATES.fifties, floor: 1.65, glassTowers: false,
  landmarkWall: white('c_redbrick'), trim: ['paint', '#ffdfaa'],
  cottage: { max: 1, roof: 'gable', pitch: 0.58, roofs: [white('c_slate'), white('c_shingle')],
    chimney: white('c_redbrick'), trim: ['paint', '#fff2d1'] },
  storefront: {
    drivein: { outdoor: true },
    gas: { max: 1, landmarkWall: ['paint', '#fff2d1'] },
    school: { clearRoof: true, landmarkWall: white('c_redbrick') },
    fair: { outdoor: true },
    cinema: { landmarkWall: white('c_ochre'), trim: ['paint', '#b63225'] },
    portico: { roof: 'hip', pitch: 0.38, landmarkWall: white('c_limestone'), roofs: [white('c_slate')] },
    service: { roof: 'vault', landmarkWall: white('c_bluebrick'), roofs: [white('c_steel')] },
    neon: { landmarkWall: white('c_limestone'), trim: ['paint', '#278880'] },
    deco: { landmarkWall: white('c_ochre') },
    awning: { landmarkWall: white('c_redbrick') },
  },
  roofs: [['c_tar', '#e5baa1'], ['c_tar', '#96b3ad']],
  ground: { road: ['c_asphalt', '#eabda5'], paved: ['c_pave', '#ebd0b3'], path: ['c_pave', '#f6dfbb'] },
};
// Comic: a 1970s city in ink and flat colour. Its textures (c_*) are drawn tiles.
HOUSES.comic = [
  { name: 'tenement', max: 99, roof: 'flat', walls: ['c_redbrick', 'c_ochre', 'c_bluebrick'].map(white) },
  { name: 'brownstone', max: 4, roof: 'flat', walls: [['c_redbrick', '#d8a898'], white('c_limestone')] },
  { name: 'row house', max: 2, roof: 'gable', pitch: 0.7, roofs: ['c_shingle', 'c_steel'].map(white), walls: ['c_ochre', 'c_limestone', 'c_bluebrick'].map(white) },
  { name: 'corner shop', max: 2, roof: 'flat', walls: ['c_limestone', 'c_redbrick'].map(white) },
];
TEMPLATES.comic = {
  ...TEMPLATES.modern,
  walls: ['c_redbrick', 'c_ochre', 'c_bluebrick', 'c_limestone'].map(white), landmarkWall: white('c_redbrick'),
  roof: 'flat', roofs: [white('c_tar'), white('c_steel'), ['c_tar', '#e8d0b8']],
  trim: ['paint', '#f4e8cc'], shutters: ['#c8342c', '#2f6f6a', '#e0a82c'], shopfronts: true, glassTowers: false,
  window: [0.75, 0.7], glass: ['#8fd0e0', '#f6d878'], waterTowers: 0.5,
  ground: { road: white('c_asphalt'), paved: white('c_pave'), path: ['c_pave', '#e8d4b8'] },
};
// Share of buildings that carry an advertising wrap.
const ADS = { fifties: 0.18, nineties: 0.35, comic: 0.25, toon: 0.2, cel: 0.25 };
const AWNINGS = ['#a83c32', '#2f6b4f', '#2d4f86', '#c58a2a', '#6a3f72'];

// Trees, grass, farms and the special landmark buildings. `k` is the mesh builder from view3d.js.

// Leaf clump drawn once on a canvas; alpha cut-out cards of it make the tree crowns.
function leafTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  let s = 7;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 230; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 52, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d;
    const v = 150 + r() * 105 | 0;
    g.fillStyle = `rgb(${v},${v},${v})`;
    g.beginPath();
    g.ellipse(x, y, 9, 4.5, r() * Math.PI, 0, Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// A tree crown: cards scattered through an ellipsoid, lit as if it were one rounded mass.
function crown(k, rand, tint, x, y, z, rx, ry, count, size) {
  for (let i = 0; i < count; i++) {
    const a = rand() * Math.PI * 2, b = Math.acos(2 * rand() - 1), d = 0.35 + rand() * 0.65;
    const n = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)];
    const yaw = rand() * Math.PI, tilt = rand() * 1.2 - 0.6, h = size / 2;
    k.card('leaf', tint[i % tint.length],
      [x + n[0] * rx * d, y + n[1] * ry * d, z + n[2] * rx * d],
      [Math.cos(yaw) * h, 0, Math.sin(yaw) * h],
      [-Math.sin(yaw) * Math.sin(tilt) * h, Math.cos(tilt) * h, Math.cos(yaw) * Math.sin(tilt) * h],
      [n[0], n[1] + 0.7, n[2]]);
  }
}

function cactus(k, geo, rand, x, z, s) {
  const green = '#5c8a4a';
  k.shape('paint', green, geo.barrel, x, 0.75 * s, z, 0.34, 1.5 * s, 0.34);
  k.shape('paint', green, geo.leaves, x, 1.5 * s, z, 0.34, 0.34, 0.34);
  for (const side of [-1, 1]) if (rand() < 0.75) {
    const h = (0.55 + rand() * 0.4) * s;
    k.box('paint', green, x + side * 0.27, h, z, 0.3, 0.18, 0.18);
    k.shape('paint', green, geo.barrel, x + side * 0.42, h + 0.33, z, 0.2, 0.62, 0.2);
    k.shape('paint', green, geo.leaves, x + side * 0.42, h + 0.64, z, 0.2, 0.2, 0.2);
  }
}

function tree(k, geo, era, rand, x, z) {
  const s = 0.8 + rand() * 0.6, kind = rand();
  if (era === 'west') { // cactus, or a bare dead tree
    if (kind < 0.7) return cactus(k, geo, rand, x, z, s);
    k.tube('timber', '#8a7260', [x, 0, z], [x, 1.3 * s, z], 0.13, 0.07);
    for (let i = 0; i < 4; i++)
      k.tube('timber', '#8a7260', [x, (0.6 + i * 0.2) * s, z], [x + (rand() - 0.5) * 1.3, (1.2 + rand() * 0.7) * s, z + (rand() - 0.5) * 1.3], 0.06, 0.02);
    return;
  }
  const bark = '#7a5c46';
  if ((era === 'medieval' || era === 'castle' || era === 'japan') && kind < 0.4) { // pine
    k.tube('timber', bark, [x, 0, z], [x, 2.1 * s, z], 0.14, 0.04);
    for (let tier = 0; tier < 5; tier++) {
      const y = (0.75 + tier * 0.36) * s, reach = (0.85 - tier * 0.14) * s;
      const fronds = k.low ? 4 : 7;
      for (let i = 0; i < fronds; i++) {
        const a = i / fronds * Math.PI * 2 + tier + rand() * 0.4, c = Math.cos(a), sn = Math.sin(a);
        k.card('leaf', tier % 2 ? '#2f6a3c' : '#3a7a46', [x + c * reach * 0.5, y, z + sn * reach * 0.5],
          [c * reach * 0.6, -0.18 * s, sn * reach * 0.6], [-sn * reach * 0.42, 0, c * reach * 0.42], [c, 1.2, sn]);
      }
    }
    crown(k, rand, ['#3a7a46'], x, 2.55 * s, z, 0.18 * s, 0.3 * s, 6, 0.45 * s);
    return;
  }
  const palette = era === 'japan' && kind < 0.72 ? ['#ffc2d8', '#f79cc0', '#ffe0ea'] // cherry blossom
    : era === 'future' ? ['#5ee0b8', '#8af0d8', '#48c0a8']
    : kind < 0.65 ? ['#6f9a3c', '#8ab44a', '#5c8434'] : ['#9aae48', '#7a9a38', '#b0b850'];
  const lean = (rand() - 0.5) * 0.25, top = [x + lean, 1.35 * s, z - lean];
  k.tube('timber', bark, [x, 0, z], top, 0.17 * s, 0.09 * s);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + rand();
    k.tube('timber', bark, [x + lean * 0.7, (0.8 + i * 0.15) * s, z - lean * 0.7], [top[0] + Math.cos(a) * 0.5 * s, 1.65 * s, top[2] + Math.sin(a) * 0.5 * s], 0.07 * s, 0.03 * s);
  }
  crown(k, rand, palette, top[0], 1.85 * s, top[2], 0.8 * s, 0.65 * s, k.low ? 12 : 34, (k.low ? 1.05 : 0.68) * s); // Low: fewer, bigger leaf cards
}

// The plants High quality draws: one stored copy of each, repeated across the map.
function plantShapes(THREE, maps) {
  const make = build => {
    const p = [], c = [], n3 = [], uvs = [], color = new THREE.Color();
    const tri = (points, tints, uv) => {
      // the true face, leaned towards the sky: enough shape for the maps to catch light, never black
      const [a, b, d] = points, e = b.map((v, i) => v - a[i]), f = d.map((v, i) => v - a[i]);
      const face = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
      const size = Math.hypot(...face) || 1, side = face[1] < 0 ? -1 : 1;
      const lean = face.map((v, i) => v / size * side * 0.6 + (i === 1 ? 0.75 : 0)), len = Math.hypot(...lean);
      points.forEach((v, i) => { p.push(...v); uvs.push(...uv[i]); n3.push(...lean.map(q => q / len)); color.set(tints[i]); c.push(color.r, color.g, color.b); });
    };
    let n = 0;
    const rand = () => (Math.sin(++n * 91.7) * 43758.5453 % 1 + 1) % 1; // fixed shapes, no seed needed
    // a bent blade: two segments, darker at the root
    const blade = (x, z, a, h, lean, w, low, mid, tip) => {
      const c0 = Math.cos(a), s0 = Math.sin(a), at = (out, y, half) => [-half, half].map(d => [x + c0 * out - s0 * d, y, z + s0 * out + c0 * d]);
      const [a0, b0] = at(0, 0, w), [a1, b1] = at(lean * 0.35, h * 0.65, w * 0.65), [t] = at(lean, h, 0);
      const la = [0, 0], lb = [0.5, 0], ha = [0.09, 0.65], hb = [0.41, 0.65], end = [0.25, 1]; // left half of the foliage maps
      tri([a0, b0, b1], [low, low, mid], [la, lb, hb]); tri([a0, b1, a1], [low, mid, mid], [la, hb, ha]); tri([a1, b1, t], [mid, mid, tip], [ha, hb, end]);
    };
    // a flower head seen mostly from above: petals around a raised centre
    const head = (x, y, z, r, petals, petal, centre) => {
      const heart = [0.75, 0], one = [0.55, 0.8], point = [0.75, 1], two = [0.95, 0.8]; // right half of the maps
      for (let i = 0; i < petals; i++) {
        const a = i / petals * Math.PI * 2, b = a + Math.PI * 2 / petals;
        const rim = (t, m) => [x + Math.cos(t) * r * m, y + r * 0.55 * m, z + Math.sin(t) * r * m]; // cupped, to show from eye height
        tri([[x, y, z], rim(a, 0.75), rim((a + b) / 2, 1.15)], [centre, petal, petal], [heart, one, point]);
        tri([[x, y, z], rim((a + b) / 2, 1.15), rim(b, 0.75)], [centre, petal, petal], [heart, point, two]);
        tri([[x, y + r * 0.6, z], [x + Math.cos(a) * r * 0.3, y + r * 0.2, z + Math.sin(a) * r * 0.3], [x + Math.cos(b) * r * 0.3, y + r * 0.2, z + Math.sin(b) * r * 0.3]], [centre, centre, centre], [one, point, two]);
      }
    };
    build({ blade, head, rand });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(n3, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    return g;
  };
  // tints are multiplied by each clump's own colour, so blades are drawn in greys here
  const clump = make(({ blade, rand }) => {
    for (let i = 0; i < 9; i++) {
      const a = rand() * Math.PI * 2, r = rand() * 0.09;
      blade(Math.cos(a) * r, Math.sin(a) * r, a + (rand() - 0.5), 0.07 + rand() * 0.11, 0.02 + rand() * 0.07, 0.014 + rand() * 0.008, '#6a6a6a', '#c8c8c8', '#ffffff');
    }
  });
  const flower = (petals, r, petal, centre, stems = 3) => make(({ blade, head, rand }) => {
    for (let i = 0; i < stems; i++) {
      const x = (rand() - 0.5) * 0.14, z = (rand() - 0.5) * 0.14, h = 0.11 + rand() * 0.07;
      blade(x, z, rand() * 6.3, h, 0.01, 0.006, '#3c5c24', '#5c8430', '#6c9838');
      blade(x, z, rand() * 6.3, h * 0.55, 0.05, 0.016, '#3c5c24', '#5c8430', '#78a840'); // leaf
      head(x + 0.008, h, z, r * (0.8 + rand() * 0.4), petals, petal, centre);
    }
  });
  const spike = make(({ blade, head, rand }) => {
    for (let i = 0; i < 4; i++) {
      const x = (rand() - 0.5) * 0.14, z = (rand() - 0.5) * 0.14, h = 0.14 + rand() * 0.08;
      blade(x, z, rand() * 6.3, h, 0.015, 0.006, '#3c5c24', '#5c8430', '#6c9838');
      for (let j = 0; j < 4; j++) head(x + 0.012, h - j * 0.022, z, 0.014 + j * 0.003, 3, j % 2 ? '#7a5cc8' : '#9a7ae0', '#5a3ca0');
    }
  });
  const material = new THREE.MeshStandardMaterial({ ...maps, vertexColors: true, side: THREE.DoubleSide, roughness: 1 });
  // three flips the normal on back faces; keep the skyward one, and build the normal map's frame on it
  material.onBeforeCompile = shader => shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>',
    `#include <normal_fragment_begin>
    normal = normalize(vNormal);
    #ifdef USE_NORMALMAP_TANGENTSPACE
      tbn = getTangentFrame(-vViewPosition, normal, vNormalMapUv);
    #endif`);
  return {
    material,
    geometry: {
      clump, spike, daisy: flower(9, 0.042, '#fbf7ea', '#f0b820'), poppy: flower(5, 0.046, '#d8402c', '#2a1c18'),
      buttercup: flower(5, 0.028, '#f8d424', '#e09818', 5), pink: flower(6, 0.036, '#f08cb8', '#fbe070'),
      glow: flower(6, 0.03, '#70f0ff', '#e8ffff'),
    },
  };
}

// High quality: patchy meadow, with flowers growing in drifts.
function meadow(k, era, rand, x, z) {
  const noise = (a, b) => (Math.sin(x * a + z * b) + Math.sin(z * a * 1.3 - x * b * 0.7) + Math.sin((x + z) * (a + b) * 0.4)) / 3;
  const lush = noise(0.37, 0.21), dry = era === 'west';
  const greens = dry ? ['#c8b068', '#a89458', '#b8a86c'] : era === 'future' ? ['#70d0a8', '#58b89c', '#8ce0bc'] : ['#86b044', '#9cc250', '#6c9a38', '#b0c45c'];
  const clumps = dry ? (rand() < 0.3 ? 2 : 0) : Math.round(7 + lush * 3);
  for (let i = 0; i < clumps; i++) {
    const size = (dry ? 0.9 : 1 + lush * 0.4) * (0.75 + rand() * 0.55);
    k.plant('clump', x + rand(), z + rand(), size, rand() * 6.3, greens[Math.floor(rand() * greens.length)]);
  }
  const drift = noise(0.53, -0.44);
  const kinds = dry ? ['poppy', 'buttercup'] : era === 'future' ? ['glow', 'spike'] : era === 'japan' ? ['pink', 'daisy', 'spike'] : ['daisy', 'buttercup', 'poppy', 'spike', 'pink'];
  const kind = kinds[Math.floor((noise(0.11, 0.09) + 1) * 7) % kinds.length];
  const count = drift > (dry ? 0.6 : 0.18) ? 2 + Math.floor(rand() * 3) : rand() < (dry ? 0.02 : 0.12) ? 1 : 0;
  for (let i = 0; i < count; i++) k.plant(kind, x + rand(), z + rand(), 0.8 + rand() * 0.45, rand() * 6.3, '#ffffff');
}

// Blades, and the odd flower, on a grass tile.
function tufts(k, era, rand, x, z) {
  if (k.bare) return;
  if (k.plants) return meadow(k, era, rand, x, z);
  const dry = era === 'west';
  const count = dry ? (rand() < 0.25 ? 2 : 0) : 5;
  for (let i = 0; i < count; i++) {
    const px = x + rand(), pz = z + rand(), h = 0.08 + rand() * 0.14;
    const base = k.ground ? k.ground(px,pz) : 0;
    const tint = dry ? '#b8a060' : era === 'future' ? '#70d0a8' : ['#6f9a38', '#86ac40', '#5c8830'][i % 3];
    for (let b = 0; b < 3; b++) {
      const a = rand() * Math.PI * 2, c = Math.cos(a) * 0.035, s = Math.sin(a) * 0.035;
      k.tri('paint', tint, [px - c, base, pz - s], [px + c, base, pz + s], [px + s * 2.5, base+h, pz - c * 2.5]);
    }
  }
  if (!dry && !k.ground && rand() < 0.07)
    for (let i = 0; i < 4; i++)
      k.box('paint', ['#f4f0e0', '#f0d040', '#d870a0', '#8090e0'][Math.floor(x * 7 + z * 3) % 4], x + rand(), 0.07, z + rand(), 0.07, 0.06, 0.07);
}

// One fenced field: every field grows one thing.
// `tiles` and `set` are the field as it was sown, `here` says whether a tile is still a field and is to be drawn now.
function field(k, geo, era, rand, tiles, set, here) {
  const crops = {
    medieval: ['wheat', 'cabbage', 'furrows', 'pasture'], castle: ['wheat', 'cabbage', 'pasture', 'furrows'],
    japan: ['paddy', 'paddy', 'cabbage'], west: ['corn', 'pasture', 'wheat'], victorian: ['wheat', 'corn', 'cabbage', 'pasture'],
    modern: ['corn', 'wheat', 'cabbage', 'pasture'], fifties: ['corn', 'wheat', 'pasture'], comic: ['cabbage', 'corn', 'pasture'], nineties: ['corn', 'wheat', 'cabbage'], future: ['hydro'],
  }[era];
  const crop = crops[Math.floor(rand() * crops.length)];
  for (const [x, y] of tiles) {
    rand.back(`${x} ${y}`);
    if (!here(x, y)) continue;
    const X = x + 0.5, Z = y + 0.5;
    const ground = (mat, tint, h) => k.quad(mat, tint, [x, h, y], [x, h, y + 1], [x + 1, h, y + 1], [x + 1, h, y]);
    if (crop === 'paddy') {
      ground('water', '#6a8a70', 0.015);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
        const px = x + 0.18 + i * 0.32, pz = y + 0.18 + j * 0.32;
        for (const d of [-0.05, 0.05]) k.tri('paint', '#8ac048', [px - 0.02, 0, pz], [px + 0.02, 0, pz], [px + d, 0.2, pz + d]);
      }
    } else if (crop === 'pasture') {
      ground('grass', '#d8e8a8', 0.005);
      let n = x * 7919 + y * 1049;
      tufts(k, era, () => (Math.sin(++n) * 43758.5453 % 1 + 1) % 1, x, y);
    } else if (crop === 'hydro') {
      ground('metal', '#a8b8c8', 0.005);
      k.box('metal', '#e0e8f0', X, 0, Z, 0.95, 0.18, 0.55);
      k.box('glow', '#22e0ff', X, 0.16, Z, 0.96, 0.03, 0.57);
      for (let i = 0; i < 3; i++) k.shape('paint', '#50c878', geo.leaves, x + 0.2 + i * 0.3, 0.27, Z, 0.26, 0.24, 0.3);
    } else {
      ground('soil', '#a8805c', 0.005);
      for (const o of [0.17, 0.5, 0.83]) {
        k.box('dirt', '#7a5a40', X, 0, y + o, 1, 0.06, 0.17);
        if (crop === 'furrows') continue;
        for (let i = 0; i < (crop === 'cabbage' ? 3 : crop === 'corn' ? 4 : 7); i++) {
          const n = crop === 'cabbage' ? 3 : crop === 'corn' ? 4 : 7;
          const px = x + (i + 0.3 + rand() * 0.4) / n, pz = y + o + (rand() - 0.5) * 0.08;
          if (crop === 'cabbage') {
            k.shape('paint', rand() < 0.5 ? '#7aa84a' : '#94bc58', geo.leaves, px, 0.12, pz, 0.24, 0.17, 0.24);
          } else if (crop === 'corn') {
            const h = 0.5 + rand() * 0.2;
            k.tri('paint', '#6c9a34', [px - 0.015, 0, pz], [px + 0.015, 0, pz], [px, h, pz]);
            for (const d of [-0.14, 0.14]) k.tri('paint', '#88b040', [px, h * 0.3, pz], [px, h * 0.45, pz], [px + d, h * 0.65, pz + d / 3]);
            k.box('paint', '#e8c850', px, h * 0.55, pz, 0.05, 0.12, 0.05);
          } else {
            const h = 0.24 + rand() * 0.1;
            for (const d of [-0.06, 0, 0.06]) k.tri('paint', '#d8b048', [px - 0.012, 0, pz], [px + 0.012, 0, pz], [px + d, h, pz + (rand() - 0.5) * 0.08]);
            k.box('paint', '#ecca62', px, h - 0.03, pz, 0.035, 0.08, 0.035);
          }
        }
      }
    }
  }
  // Something standing in the field.
  rand.back('standing');
  const inner = tiles.filter(([x, y]) => set(x - 1, y) && set(x + 1, y) && set(x, y - 1) && set(x, y + 1));
  const spot = () => inner[Math.floor(rand() * inner.length)] || tiles[0];
  if (crop === 'pasture') {
    for (let i = 0; i < 4; i++) {
      const [x, y] = spot(), px = x + rand(), pz = y + rand(), turn = rand() < 0.5;
      const sheep = era === 'medieval' || era === 'castle' || era === 'victorian';
      const hide = sheep ? '#eeeae0' : rand() < 0.5 ? '#6a4632' : '#d8d0c0';
      const at = (a, c) => turn ? [px + a, pz + c] : [px + c, pz + a];
      if (!here(x, y)) continue;
      k.shape('paint', hide, geo.leaves, px, 0.42, pz, turn ? 0.75 : 0.42, 0.42, turn ? 0.42 : 0.75);
      const [hx, hz] = at(0.42, 0);
      k.shape('paint', sheep ? '#2c2824' : hide, geo.leaves, hx, 0.52, hz, 0.22, 0.24, 0.22);
      for (const a of [-0.22, 0.22]) for (const c of [-0.11, 0.11]) { const [lx, lz] = at(a, c); k.box('paint', '#3a302a', lx, 0, lz, 0.07, 0.26, 0.07); }
    }
  } else if (crop === 'wheat' || crop === 'corn') {
    const [x, y] = spot(), X = x + 0.5, Z = y + 0.5;
    if (here(x, y)) { // scarecrow
      k.box('timber', '#8a6a48', X, 0, Z, 0.07, 1, 0.07);
      k.box('paint', '#a04838', X, 0.55, Z, 0.7, 0.3, 0.14);
      k.shape('paint', '#d8b878', geo.leaves, X, 1.02, Z, 0.26, 0.28, 0.26);
      k.shape('paint', '#6a4a30', geo.cone, X, 1.22, Z, 0.42, 0.2, 0.42);
    }
    for (let i = 0; i < 3; i++) { // hay bales
      const [hx, hy] = spot();
      if (here(hx, hy)) k.shape('thatch', '#e8c868', geo.wheel, hx + 0.5, 0.28, hy + 0.5, 0.56, 0.56, 0.75);
    }
  } else if (crop === 'furrows' || crop === 'cabbage') {
    if (era === 'west' || era === 'modern' || era === 'fifties') { // wind pump
      const [x, y] = spot(), X = x + 0.5, Z = y + 0.5;
      if (!here(x, y)) return;
      for (const [a, b] of [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]]) k.tube('timber', '#9a8060', [X + a, 0, Z + b], [X, 2.8, Z], 0.05, 0.04);
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        k.tube('metal', '#c8ccd0', [X, 2.85, Z + 0.1], [X + Math.cos(a) * 0.8, 2.85 + Math.sin(a) * 0.8, Z + 0.1], 0.02, 0.1);
      }
    }
  }
}

// Keep, pagoda and Japanese castle: built on top of the landmark's footprint. r = the roof helpers.
function special(k, geo, town, b, r) {
  const { cx, cz, W, D, top, x0, x1, z0, z1 } = r;
  if (b.name === 'Keep') {
    const merlons = (x, z, w, d, y) => {
      for (let u = 0; u <= w; u += 0.8) for (const s of [z - d / 2, z + d / 2]) k.box('stone', '#c8c0b0', x - w / 2 + u, y, s, 0.4, 0.45, 0.22);
      for (let u = 0.8; u < d; u += 0.8) for (const s of [x - w / 2, x + w / 2]) k.box('stone', '#c8c0b0', s, y, z - d / 2 + u, 0.22, 0.45, 0.4);
    };
    merlons(cx, cz, W, D, top);
    const th = top + 1.8;
    for (const x of [x0, x1]) for (const z of [z0, z1]) {
      k.shape('stone', '#d8d0c0', geo.barrel, x, th / 2, z, 2, th, 2);
      k.shape('slate', '#7888a8', geo.cone, x, th + 1.1, z, 2.5, 2.2, 2.5);
      k.box('paint', '#c02828', x, th + 2.2, z, 0.06, 0.9, 0.06);
      k.box('paint', '#c02828', x + 0.3, th + 2.75, z, 0.55, 0.32, 0.04);
    }
    k.box('stone', '#d0c8b8', cx, top, cz, W * 0.45, 2.6, D * 0.45);
    merlons(cx, cz, W * 0.45, D * 0.45, top + 2.6);
    return true;
  }
  if (b.name === 'Pagoda' || b.name === 'Castle') {
    const castle = b.name === 'Castle', tiers = castle ? 3 : 5;
    let w = castle ? W * 0.72 : Math.min(W, D) * 0.56, d = castle ? D * 0.72 : w, y = top + 0.3;
    for (let i = 0; i < tiers; i++) {
      const h = castle ? 1.35 : 0.8;
      k.box('plaster', castle ? '#f4f0e8' : '#c0483c', cx, y, cz, w, h, d);
      for (const s of [-1, 1]) {
        k.box('glass', '#584838', cx, y + h * 0.35, cz + s * d / 2, w * 0.55, h * 0.35, 0.05);
        k.box('glass', '#584838', cx + s * w / 2, y + h * 0.35, cz, 0.05, h * 0.35, d * 0.55);
      }
      r.eaves(cx, cz, y + h - 0.05, w / 2 + 0.75, d / 2 + 0.75, w / 2 * 0.62, d / 2 * 0.62, 0.6);
      y += h + 0.45; w *= 0.8; d *= 0.8;
    }
    if (castle) for (const s of [-1, 1]) k.shape('paint', '#e8c040', geo.cone, cx + s * w * 0.4, y + 0.3, cz, 0.2, 0.7, 0.2);
    else {
      k.box('paint', '#c8a040', cx, y - 0.2, cz, 0.1, 1.8, 0.1);
      for (let i = 0; i < 4; i++) k.shape('paint', '#c8a040', geo.barrel, cx, y + 0.3 + i * 0.28, cz, 0.45 - i * 0.07, 0.07, 0.45 - i * 0.07);
    }
    return true;
  }
  return false;
}

// What makes each civic building recognisable in 3D, and the name signs over landmark doors.
(() => {
  // front.at(u, o): u along the front wall, o out from it.
  function decorate(k, town, b, front, r) {
    const { top, x0, x1, z0, z1, wall, tint, roof, roofTint, spire, pole } = r;
    const era = baseEra(town.era), night = k.night, mid = front.len / 2, door = front.door;
    const put = (mat, col, u, y, w, h, d, o) => {
      const [x, z] = front.at(u, o);
      k.box(mat, col, x, y, z, front.flip ? d : w, h, front.flip ? w : d);
    };
    const flag = (u, colour) => {
      put('paint', '#d8d8d0', u, 0, 0.06, top + 1, 0.06, 0.55);
      put('paint', colour, u + 0.27, top + 0.55, 0.5, 0.34, 0.03, 0.55);
    };

    if (b.civic === 'church') { // a second tower makes it a cathedral
      if (b.name !== 'Church') {
        const th = top + 3.4, x = x1 - 1.1, z = z0 + 1.1;
        k.box(wall, tint, x, 0, z, 2.1, th, 2.1);
        k.shape(roof, roofTint, spire, x, th + 1.8, z, 3, 3.6, 3);
      }
      put('glass', '#c8803a', mid, top * 0.55, 0.9, 0.9, 0.06, 0.16); // rose window
    } else if (b.civic === 'court') { // columned portico with a pediment
      const [mat, col] = era === 'japan' ? ['paint', '#b03428'] : era === 'west' || era === 'medieval' ? ['timber', '#d8c0a0'] : ['stone', '#f0ebe0'];
      const span = Math.min(front.len - 0.6, 4.6), high = Math.max(1.6, Math.min(top, 3));
      put('stone', '#cfc8ba', mid, 0, span + 0.5, 0.12, 0.9, 0.45);
      for (let i = 0; i < 4; i++) {
        const u = mid - span / 2 + (i * span) / 3;
        if (Math.abs(u - door) > 0.45) put(mat, col, u, 0.1, 0.18, high, 0.18, 0.68);
      }
      put(mat, col, mid, high + 0.1, span + 0.4, 0.24, 0.9, 0.45);
      for (let i = 0; i < 4; i++) put(mat, col, mid, high + 0.34 + i * 0.13, (span + 0.4) * (1 - i / 4), 0.13, 0.7, 0.4);
      flag(mid + span / 2 + 0.35, '#2a4a8a');
    } else if (b.civic === 'police') { // blue lamps, blue band and a flag
      for (const s of [-0.62, 0.62]) {
        put('paint', '#202830', door + s, 0.8, 0.14, 0.06, 0.2, 0.14);
        put(night || era === 'future' ? 'glow' : 'paint', '#3a78ff', door + s, 0.86, 0.18, 0.24, 0.18, 0.2);
      }
      put('paint', '#2a4a8a', mid, top - 0.42, front.len + 0.1, 0.26, 0.08, 0.14);
      flag(front.len - 0.5, '#2a4a8a');
    } else if (b.civic === 'fire') { // big red doors and a watch tower
      const red = era === 'future' ? '#e8702a' : '#b02a20';
      for (let u = 0.85; u < front.len - 0.6; u += 1.35) {
        if (Math.abs(u - door) < 1.15) continue;
        put('paint', '#e8e4da', u, 0, 1.18, 1.3, 0.08, 0.16);
        put('planks', red, u, 0, 1.02, 1.2, 0.1, 0.19);
        for (const y of [0.45, 0.85]) put('paint', '#f0ead8', u, y, 1.02, 0.05, 0.04, 0.25);
      }
      const x = x1 - 0.8, z = z1 - 0.8, th = top + 2.2;
      k.box(wall, tint, x, 0, z, 1.3, th, 1.3);
      for (const i of [-0.55, 0.55]) for (const j of [-0.55, 0.55]) k.box('paint', red, x + i, th, z + j, 0.12, 0.8, 0.12);
      k.shape('paint', '#c89838', pole, x, th + 0.4, z, 0.45, 0.45, 0.45); // the bell
      k.shape('paint', red, spire, x, th + 1.15, z, 1.8, 0.8, 1.8);
    }
  }

  const made = new Map();
  let plane;
  function sign(THREE, group, front) {
    const name = front.name;
    if (!made.has(name)) {
      const c = Object.assign(document.createElement('canvas'), { width: 256, height: 56 }), g = c.getContext('2d');
      g.fillStyle = '#2c2018';
      g.fillRect(0, 0, 256, 56);
      g.strokeStyle = '#d8b868';
      g.lineWidth = 4;
      g.strokeRect(4, 4, 248, 48);
      g.fillStyle = '#f4ead2';
      g.font = 'bold 30px system-ui';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(name, 128, 30, 232);
      const map = Object.assign(new THREE.CanvasTexture(c), { colorSpace: THREE.SRGBColorSpace, anisotropy: 4 });
      made.set(name, new THREE.MeshBasicMaterial({ map }));
    }
    const out = front.civic === 'court' ? 0.92 : 0.2; // clear of the portico
    const [x, z] = front.at(front.door, out), [ax, az] = front.at(front.door, out + 1);
    const mesh = new THREE.Mesh(plane ||= new THREE.PlaneGeometry(1.2, 0.26), made.get(name));
    mesh.position.set(x, front.y, z);
    mesh.rotation.y = Math.atan2(ax - x, az - z);
    mesh.userData.shared = true; // reused across rebuilds: don't dispose
    group.add(mesh);
  }

  // Advertising wraps for the 1950s and 1990s. The brands are invented.
  const BRANDS = {
    fifties: [['Sunny Cola', '#c8342c'], ['Starlite Motors', '#1f7a8c'], ['Dairy Crown', '#e8b84a']],
    comic: [['KAPOW Cola', '#c8342c'], ['MIGHTY MART', '#1c5fa8'], ['Atomic Radio', '#2f7a4f']],
    toon: [['Pop Fizz', '#e8447a'], ['Zippy Mart', '#1c9ad6'], ['Green Bean Cafe', '#3aa35a']],
    cel: [['TURBO Cola', '#e0342c'], ['Laser Arcade', '#6a2cc8'], ['Video Planet', '#1c5fc0']],
    nineties: [['ZAP! Soda', '#7a2c8c'], ['MegaByte PCs', '#1c4f9c'], ['Radical Video', '#0f8a7a']],
  };
  const ads = new Map();
  let square;
  function wrap(THREE, group, s) {
    const era = group.userData.era, list = BRANDS[era], [text, colour] = list[s.ad % list.length], key = era + text;
    if (!ads.has(key)) {
      const c = Object.assign(document.createElement('canvas'), { width: 512, height: 288 }), g = c.getContext('2d');
      g.fillStyle = colour;
      g.fillRect(0, 0, 512, 288);
      g.fillStyle = '#ffffff30';
      if (era === 'nineties') for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(i * 70, 0); g.lineTo(i * 70 + 40, 0); g.lineTo(i * 70 - 100, 288); g.lineTo(i * 70 - 140, 288); g.fill(); }
      else { g.beginPath(); g.arc(256, 144, 130, 0, 7); g.fill(); }
      g.strokeStyle = '#f6efdc';
      g.lineWidth = 12;
      g.strokeRect(12, 12, 488, 264);
      g.fillStyle = '#fffaf0';
      g.font = `${era === 'nineties' ? 'italic ' : ''}900 74px system-ui`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(text, 256, 148, 460);
      ads.set(key, new THREE.MeshStandardMaterial({ map: Object.assign(new THREE.CanvasTexture(c), { colorSpace: THREE.SRGBColorSpace, anisotropy: 4 }), roughness: 0.8 }));
    }
    const [x, z] = s.at(s.len / 2 + 0.3, 0.2), [ax, az] = s.at(s.len / 2 + 0.3, 1.2);
    const high = Math.min(s.top - 0.3, s.len * 0.56);
    const mesh = new THREE.Mesh(square ||= new THREE.PlaneGeometry(1, 1), ads.get(key));
    mesh.scale.set(s.len, high, 1);
    mesh.position.set(x, s.top - high / 2 - 0.15, z);
    mesh.rotation.y = Math.atan2(ax - x, az - z);
    mesh.userData.shared = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  window.civic = { decorate, sign, wrap };
})();

const { civic } = window;
// Original enamel signs and window art for Main Street. Each canvas is shared across buildings and rebuilds.
const shopArt = (() => {
  const cream = '#ffe4ac', red = '#b63125', ink = '#351f18', brass = '#e6a648', teal = '#157973';
  // Colour, facade family, emblem and (when different) display.
  const designs = {
    "Rita's Diner": [red, 'awning', 'star', 'sundae'],
    'Bijou Theater': ['#9a2024', 'cinema', 'reel'],
    'WFM Radio': ['#185887', 'neon', 'bolt', 'radio'],
    Pharmacy: [teal, 'neon', 'cross', 'bottles'],
    'General Store': ['#2b7246', 'awning', 'apple', 'produce'],
    Library: ['#184841', 'portico', 'book', 'books'],
    "Sal's Barbershop": ['#9e3031', 'awning', 'pole'],
    'Post Office': ['#214a73', 'deco', 'mail'],
    'Spin City Records': ['#67294b', 'neon', 'record'],
    'Maple Falls Bank': ['#583924', 'portico', 'clock', 'vault'],
    "Pip's Garage": ['#b23f24', 'service', 'wheel'],
    "Hank's Hardware": ['#24516a', 'service', 'hammer'],
    'Starlite Motel': ['#10726d', 'neon', 'star', 'vacancy'],
    Bakery: ['#ae4b32', 'awning', 'pretzel'],
    Florist: ['#49743b', 'awning', 'flower'],
    'Soda Pop': ['#147b82', 'awning', 'star', 'bottles'],
    'Maple Lanes': ['#963c29', 'neon', 'ball'],
    'Daily News': ['#263542', 'deco', 'news'],
    'Clock Shop': ['#6c3529', 'awning', 'clock'],
    "Gus's Gas": ['#ae2e21', 'gas', 'wheel'],
    'Skyview Drive-In': ['#af2427', 'drivein', 'star', 'tickets'],
    'Maple Falls High': ['#183e52', 'school', 'book'],
    'Wonder Wheel': ['#9d202e', 'fair', 'star', 'tickets'],
    'Maple Books': ['#306253', 'awning', 'book', 'books'],
    'Five & Dime': ['#9c3926', 'deco', 'star', 'bottles'],
    'Gem Jewelers': ['#543451', 'deco', 'gem'],
    "Rosa's Trading Post": ['#883929', 'awning', 'apple', 'produce'],
    'Town Arcade': ['#6b345d', 'neon', 'bolt'],
    'Hi-Fi Repair': ['#2d5a71', 'service', 'bolt', 'radio'],
    'Ice Cream': ['#a64e58', 'awning', 'star', 'sundae'],
  };
  const cache = new Map();
  function art(key, width, height, draw) {
    if (cache.has(key)) return cache.get(key);
    const canvas = Object.assign(document.createElement('canvas'), { width, height });
    const g = canvas.getContext('2d');
    g.lineJoin = 'round'; g.lineCap = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle';
    draw(g);
    cache.set(key, canvas);
    return canvas;
  }
  function fill(g, colour, stroke = ink, line = 3) {
    g.fillStyle = colour; g.fill();
    if (line) { g.strokeStyle = stroke; g.lineWidth = line; g.stroke(); }
  }
  function box(g, x, y, w, h, r, ...style) {
    g.beginPath(); g.roundRect(x, y, w, h, r); fill(g, ...style);
  }
  function disc(g, x, y, radius, ...style) {
    g.beginPath(); g.arc(x, y, radius, 0, 7); fill(g, ...style);
  }
  function path(g, points, ...style) {
    g.beginPath();
    for (const [x, y] of points) g.lineTo(x, y);
    g.closePath(); fill(g, ...style);
  }
  function text(g, str, x, y, w, font, colour, stroke = 0) {
    g.font = font;
    if (stroke) { g.lineWidth = stroke; g.strokeStyle = ink; g.strokeText(str, x, y, w); }
    g.fillStyle = colour; g.fillText(str, x, y, w);
  }

  // One centred motif can be used on a fascia, a projecting sign or in a window.
  function motif(g, kind, x, y, scale) {
    g.save(); g.translate(x, y); g.scale(scale, scale);
    const dot = (...args) => disc(g, ...args), rect = (...args) => box(g, ...args);
    switch (kind) {
      case 'book':
        for (const s of [1, -1]) {
          path(g, [[0,30],[s*42,20],[s*42,-22],[0,-14]], brass);
          path(g, [[0,23],[s*15,15],[s*35,13],[s*35,-29],[s*14,-26],[0,-18]], cream);
          for (const h of [-11, 0, 10]) path(g, [[s*7,h],[s*28,h-6]], ink, ink, 2);
        }
        break;
      case 'mail':
        rect(-41,-28,82,56,4,cream); path(g,[[-40,-26],[0,5],[40,-26]],brass);
        dot(0,4,7,red); break;
      case 'clock':
        dot(0,0,39,brass); dot(0,0,33,cream);
        for (let i = 0; i < 12; i++) { rect(-1,-29,2,5,1,ink); g.rotate(Math.PI/6); }
        path(g,[[-15,-10],[0,0],[17,-19]],'transparent',ink,5); dot(0,0,4,red); break;
      case 'record': case 'reel': case 'wheel': case 'ball':
        dot(0,0,39,ink,cream);
        if (kind === 'ball') { for (const [a,b] of [[-13,-13],[0,-21],[4,-6]]) dot(a,b,4,cream); break; }
        if (kind === 'wheel') { dot(0,0,26,cream); dot(0,0,18,teal); }
        if (kind === 'reel') for (let j = 0; j < 5; j++) { dot(0,-23,10,cream); g.rotate(2*Math.PI/5); }
        dot(0,0,kind === 'record' ? 16 : 7,red); dot(0,0,3,cream); break;
      case 'cross':
        path(g,[[-13,-38],[13,-38],[13,-13],[38,-13],[38,13],[13,13],[13,38],[-13,38],[-13,13],[-38,13],[-38,-13],[-13,-13]],cream); break;
      case 'bolt':
        path(g,[[2,-40],[30,-40],[8,-6],[28,-6],[-20,40],[-6,6],[-28,6]],'#ffc435'); break;
      case 'gem':
        path(g,[[-40,-10],[-20,-31],[20,-31],[40,-10],[0,35]],'#55c8c1');
        path(g,[[-40,-10],[40,-10],[0,-30]],cream);
        path(g,[[-15,-10],[0,35],[15,-10]],'#d3fff3'); break;
      case 'pole':
        rect(-17,-34,34,68,4,cream);
        for (let j = 0; j < 4; j++) path(g,[[-16,j*14-20],[16,j*14-32],[16,j*14-23],[-16,j*14-11]],j%2 ? '#20569a' : red,ink,0);
        for (const h of [-39,30]) rect(-21,h,42,9,4,brass); break;
      case 'hammer':
        g.rotate(0.6); rect(-7,-20,14,62,5,brass); rect(-33,-32,66,23,4,cream); break;
      case 'pretzel':
        for (const s of [-1,1]) dot(15*s,0,21,'transparent',ink,16);
        for (const s of [-1,1]) dot(15*s,0,21,'transparent',brass,10);
        path(g,[[-24,23],[0,34],[24,23]],'transparent',brass,10); break;
      case 'flower':
        for (let i = 0; i < 7; i++) { dot(0,-23,13,'#f4887d'); g.rotate(2*Math.PI/7); }
        dot(0,0,15,brass); break;
      case 'apple':
        dot(0,7,29,red); path(g,[[0,-19],[10,-36],[32,-36],[20,-22]],'#98b247'); break;
      case 'news':
        rect(-34,-36,68,72,2,cream); text(g,'NEWS',0,-18,56,'bold 20px serif',ink);
        for (const h of [-2,8,18,28]) rect(-26,h,52,2,0,ink,ink,0); break;
      default:
        path(g,Array.from({length:10},(_,i) => {
          const a = Math.PI*i/5, r = i%2 ? 17 : 40;
          return [Math.sin(a)*r,-Math.cos(a)*r];
        }), '#ffbf33');
    }
    g.restore();
  }

  function board(name) {
    return art('board:' + name, 720, 120, g => {
      const [accent, family, symbol] = designs[name] || ['#235a62','deco','star'];
      const classic = family === 'school' || family === 'portico' || family === 'deco';
      const bright = family === 'neon', pale = ["Rita's Diner", 'Soda Pop', 'Bakery', 'Florist'].includes(name);
      const face = pale ? cream : accent, letters = pale ? accent : cream;
      box(g,0,0,720,120,0,ink,ink,0);
      box(g,6,6,708,108,pale ? 52 : classic ? 0 : 15,face,classic ? brass : letters,5);
      if (classic) box(g,14,14,692,92,0,'transparent',brass,2);
      if (bright) for (const h of [20,100]) box(g,80,h,560,3,1,'#ffb75e',ink,0);
      for (const x of [64,656]) motif(g,symbol,x,60,0.92);
      const font = classic ? 'bold 74px Georgia, serif' : bright || pale ? 'italic 1000 80px system-ui' : '1000 85px system-ui';
      text(g,pale ? name : name.toUpperCase(),360,62,492,font,letters,classic ? 0 : 4);
    });
  }
  function badge(symbol) {
    return art('badge:' + symbol, 192, 192, g => {
      disc(g,96,96,91,brass,ink,8); disc(g,96,96,79,'#193e43',cream,5);
      motif(g,symbol,96,96,1.65);
    });
  }
  function vertical(word) {
    return art('vertical:' + word, 144, 640, g => {
      box(g,5,5,134,630,55,word === 'BIJOU' ? '#76182a' : teal,brass,9);
      box(g,17,17,110,606,40,'transparent',cream,3);
      Array.from(word).forEach((letter,i) => text(g,letter,72,94+113*i,87,'1000 109px system-ui',cream,6));
    });
  }
  function programme() {
    return art('programme', 880, 110, g => {
      box(g,0,0,880,110,0,cream,ink,8);
      text(g,'THE MIDNIGHT SIGNAL',440,36,806,'900 58px system-ui',ink);
      text(g,'★   TONIGHT   •   7 & 9 PM   •   25¢   ★',440,84,790,'900 34px system-ui',red);
    });
  }
  function poster(matinee) {
    return art('poster:' + matinee, 176, 248, g => {
      box(g,2,2,172,244,3,matinee ? '#a33125' : '#143142',brass,8);
      disc(g,88,91,65,matinee ? '#f8c061' : '#4caab1');
      if (matinee) {
        box(g,51,60,74,62,10,'#87b4ae'); box(g,74,41,28,19,5,red);
        for (const x of [70,106]) disc(g,x,84,10,cream);
        box(g,69,102,38,8,3,ink);
      } else {
        for (const r of [32,48]) disc(g,88,73,r,'transparent',cream,3);
        path(g,[[60,158],[88,69],[116,158]],ink); disc(g,88,69,9,red);
        motif(g,'bolt',88,126,0.48);
      }
      text(g,matinee ? 'TIN' : 'MIDNIGHT',88,183,145,'1000 40px system-ui',cream,4);
      text(g,matinee ? 'HEART' : 'SIGNAL',88,219,145,'1000 37px system-ui',cream,4);
    });
  }

  function fairSign(item, col) {
    return art('booth:' + item, 400, 76, g => {
      box(g,1,1,398,74,8,col,brass,5);
      text(g,item.toUpperCase(),200,40,372,'1000 48px system-ui',cream,3);
    });
  }
  // Cutouts keep the display windows backlit at night.
  function display(name) {
    return art('display:' + name, 320, 144, g => {
      if (['Open', 'vacancy', 'tickets'].includes(name)) {
        box(g, 33, 35, 254, 78, 14, ink, brass);
        text(g, name.toUpperCase(), 160, 77, 220, '900 56px system-ui', cream);
      } else if (name === 'hotdogs') {
        for (const x of [81,238]) {
          g.save(); g.translate(x,86); g.rotate(-0.34);
          box(g,-67,-31,134,69,31,'#df853a');
          box(g,-76,-21,152,39,19,red);
          g.beginPath();
          for (let i = 0; i <= 10; i++) g.lineTo(i*12-60, i%2 ? -11 : 7);
          g.strokeStyle = '#ffdf35'; g.lineWidth = 6; g.stroke();
          box(g,-64,14,128,26,13,'#ffc575');
          g.restore();
        }
      } else if (name === 'popcorn') {
        for (const x of [72, 160, 248]) {
          for (let j = 0; j < 9; j++) disc(g, x - 24 + j*6, 65 - 17*Math.sin(j*0.39) + (j%2)*7, 12, '#fff09a', brass, 2);
          path(g, [[x-34,68],[x+34,68],[x+24,144],[x-24,144]], cream);
          for (const s of [-1,0,1]) path(g, [[x+s*22-5,70],[x+s*22+5,70],[x+s*16+4,144],[x+s*16-4,144]], red, ink, 0);
        }
      } else if (name === 'sundae') {
        for (const x of [68, 160, 252]) {
          box(g, x - 38, 126, 76, 10, 5, cream);
          box(g, x - 29, 108, 58, 18, 7, brass);
          box(g, x - 31, 99, 62, 11, 5, red);
          disc(g, x, 86, 21, cream);
          disc(g, x, 64, 8, red);
        }
        box(g, 0, 136, 320, 9, 0, ink);
      } else if (name === 'radio') {
        for (const x of [84, 236]) {
          box(g, x - 38, 37, 76, 36, 12, ink);
          box(g, x - 63, 55, 126, 87, 15, x < 160 ? '#38988f' : red);
          box(g, x - 51, 66, 102, 17, 4, cream);
          for (const y of [95, 106, 117, 128]) box(g, x - 51, y, 60, 3, 1, ink);
          disc(g, x + 33, 111, 15, cream);
        }
      } else if (name === 'books') {
        for (let row = 0; row < 2; row++) {
          const y = 67 + row * 72;
          for (let j = 0; j < 16; j++) {
            const h = 36 + (j * 17 + row * 7) % 26;
            box(g, 3 + j*20, y-h, 17, h, 2, [red, teal, brass, '#63413f', '#5b7695'][(j+row*2)%5]);
            box(g, 6 + j*20, y-h+8, 11, 4, 0, cream, ink, 0);
          }
          box(g, 0, y, 320, 6, 0, '#8a4c2a');
        }
      } else if (name === 'produce') {
        for (let j = 0; j < 3; j++) {
          for (let i = 0; i < 5; i++) disc(g, 20 + 105*j + 16*i, 93 - (i%2)*19, 16, [red, brass, '#86a543'][j]);
          box(g, 4+j*105, 98, 100, 41, 3, '#ae693a');
          box(g, 30+j*105, 104, 48, 24, 3, cream);
        }
      } else if (name === 'bottles') {
        for (let j = 0; j < 6; j++) {
          const x = 32 + j * 51, y = 66 + (j % 3) * 12, colour = [red, brass, '#338e87'][j % 3];
          box(g, x - 9, y - 20, 18, 30, 4, colour);
          box(g, x - 12, y - 23, 24, 9, 2, cream);
          box(g, x - 20, y, 40, 142 - y, 10, colour);
          box(g, x - 20, y + 15, 40, 25, 2, cream);
        }
      } else {
        if (name === 'mail') {
          for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) {
            box(g, 9+i*61, 8+j*45, 57, 41, 4, '#805839', brass);
            box(g, 20+i*61, 15+j*45, 33, 13, 1, cream);
            disc(g, 37+i*61, 37+j*45, 4, ink);
          }
        } else if (name === 'pole') {
          for (const x of [68, 226]) {
            box(g,x-13,96,26,44,3,brass);
            box(g,x-39,133,78,10,3,cream);
            box(g,x-40,44,80,60,16,red);
            box(g,x-48,89,96,23,9,cream);
            box(g,x-24,24,48,24,7,red);
          }
        } else {
          motif(g, name, 160, 74, 1.42);
          for (const x of [55,265]) for (let i = 0; i < 3; i++)
            box(g,x-30,58+14*i,60,5,2,brass,ink,1);
        }
      }
      g.strokeStyle = '#aad5cd';
      for (const x of [8, 23, 253]) {
        g.beginPath(); g.moveTo(x, 56); g.lineTo(x + 49, 7); g.stroke();
      }
    });
  }
  function pump() {
    return art('pump', 120, 144, g => {
      box(g,4,3,112,78,8,cream,ink,6);
      text(g,'29.9¢',60,31,96,'900 36px monospace',ink);
      text(g,'GALLON',60,64,92,'900 17px system-ui',ink);
      disc(g,60,115,23,brass); disc(g,60,115,13,ink);
    });
  }
  function screen(night) {
    return art('screen:' + night, 896, 448, g => {
      const sky = g.createLinearGradient(0,0,0,448);
      sky.addColorStop(0, night ? '#081732' : '#ffefc5');
      sky.addColorStop(1, night ? '#157486' : '#e7bf82');
      box(g,0,0,896,448,0,sky,ink,0);
      if (!night) {
        motif(g,'star',448,107,1.8);
        text(g,'Skyview',448,224,720,'italic 1000 148px Georgia, serif',red);
        text(g,'DOUBLE FEATURE  •  AT DUSK',448,367,760,'900 44px system-ui',ink);
        return;
      }
      for (let i = 1; i < 80; i++) disc(g,i*127%896,i*i*73%448,i%3+1,cream,ink,0);
      disc(g,683,232,140,'#ed963d');
      g.save(); g.translate(683,232); g.rotate(-0.34);
      g.beginPath(); g.ellipse(0,0,226,40,0,0,Math.PI); g.lineWidth = 23; g.strokeStyle = cream; g.stroke();
      g.restore();
      g.save(); g.translate(395,234); g.rotate(-0.44);
      path(g,[[-55,-20],[-295,0],[-55,25]],brass);
      path(g,[[-22,-12],[-107,-72],[-78,-7],[-105,72],[-22,20]],red);
      path(g,[[-76,-24],[15,-35],[108,0],[15,35],[-76,24]],cream);
      disc(g,21,0,21,teal,ink,5); g.restore();
      text(g,'ORBIT  X',251,85,440,'italic 1000 96px system-ui',cream,7);
    });
  }
  return { designs, board, display, badge, programme, poster, vertical, pump, screen, fairSign, cream, red, brass, ink };
})();

// Elm Street houses. The porch faces the generated path, including on side entrances.
const elm = (() => {
  // Clapboard, front door, shutters
  const colors = [
    ['#edb64d', '#1e6346', '#275344'], ['#bd4b3b', '#265580', '#583f35'],
    ['#78a15a', '#b43726', '#295334'], ['#83c2c0', '#903027', '#264666'],
  ];
  function palette(town, b, i) {
    if (b.landmark || (!b.yard && ['city', 'downtown', 'alley'].includes(town.setting))) return;
    return colors[((town.seed | 0) + i) & 3];
  }
  function map(ctx, town, size) {
    town.buildings.forEach((b, i) => {
      const scheme = palette(town, b, i);
      if (!scheme || b.ruined) return;
      for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) {
        if (town.tiles[y][x] !== T.WALL) continue;
        ctx.fillStyle = scheme[0];
        ctx.fillRect(x * size + 1, y * size + 1, size - 2, size - 2);
        ctx.fillStyle = '#50261044';
        for (let j = 1; j <= 3; j++) ctx.fillRect(x * size + 1, (y + j / 4) * size, size - 2, 1);
      }
    });
  }
  function porch(k, geo, front, place, top, rise, scheme, town, yard) {
    const { len, door, at } = front, mid = len / 2;
    const [, accent, shutter] = scheme, white = '#fff2d1';
    const paint = (col, ...args) => place('paint', col, ...args);
    const point = (u, y, out) => { const [x, z] = at(u, out); return [x, y, z]; };
    const pane = (u, y, w, h) => {
      paint(white, u, y, w, h, 0.095);
      place('glass', '#46768a', u, y + 0.055, w - 0.1, h - 0.11, 0.12);
      paint(white, u, y + h / 2, w, 0.035, 0.14);
      paint(white, u, y, 0.035, h, 0.14);
      for (const s of [-1, 1]) paint(shutter, u + s * (w / 2 + 0.095), y, 0.16, h, 0.08);
    };
    for (let y = 0.25; y < top + rise - 0.1; y += 0.16)
      paint('#755037', mid, y, len * Math.min(1, (top + rise - y) / rise), 0.012, 0.04);
    for (const u of [-0.34, len + 0.34])
      k.tube('paint', white, point(u, top - 0.08, 0.28), point(mid, top + rise, 0.28), 0.075, 0.075);
    pane(mid, top + 0.12, 0.56, Math.min(0.62, rise * 0.45));
    paint(white, door, 0, 0.9, 1.28, 0.12);
    paint(accent, door, 0, 0.74, 1.21, 0.16);
    for (const s of [-1, 1]) {
      const u = door + s * 0.14;
      for (const h of [0.72, 0.92]) place('glass', '#6095a3', u, h, 0.23, 0.16, 0.18);
      paint(shutter, u, 0.22, 0.21, 0.35, 0.18);
    }
    paint('#e8b752', door + 0.28, 0.6, 0.06, 0.06, 0.22);
    paint(white, mid, 0, len, 0.15, 0.74);
    paint('#d6c2a7', door, 0, 1.08, 0.08, 0.88);
    paint(white, mid, 1.31, len + 0.15, 0.1, 0.88);
    k.quad('c_slate', '#ffffff', point(0, 1.57, 0), point(len, 1.57, 0),
      point(len, 1.41, 0.87), point(0, 1.41, 0.87));
    for (const s of [-1, 1]) {
      const start = door + s * 0.57, end = s < 0 ? 0.09 : len - 0.09;
      const w = Math.abs(end - start), centre = (start + end) / 2;
      for (const u of [start, end]) paint(white, u, 0.12, 0.105, 1.2, 0.105, 0.6);
      paint(white, centre, 0.55, w, 0.06, 0.1, 0.6);
      const rails = Math.ceil(w / 0.22);
      for (let j = 1; j < rails; j++) paint(white, start + s * w * j / rails, 0.13, 0.044, 0.45, 0.06, 0.62);
      const bays = Math.ceil(w / 2.25);
      for (let j = 0; j < bays; j++) {
        const u = start + s * (j + 0.5) * w / bays;
        pane(u, 0.44, Math.min(0.94, w / bays - 0.38), 0.73);
        if (!yard) continue;
        for (const dx of [-0.19, 0, 0.19]) {
          k.shape('paint', '#386338', geo.leaves, ...point(u + dx, 0.19, 0.83), 0.38, 0.39, 0.35);
          k.shape('paint', dx ? '#ee5436' : '#ffd450', geo.leaves, ...point(u + dx, 0.33, 0.93), 0.09, 0.1, 0.09);
        }
      }
      if (!yard) continue;
      const u = door + s, [x, z] = at(u, 1.58);
      if (s === 1 && town.tiles[Math.floor(z)]?.[Math.floor(x)] === T.FENCE) {
        paint('#865331', u, 0, 0.08, 0.81, 0.08, 1.52);
        paint(accent, u, 0.78, 0.31, 0.21, 0.42, 1.35);
        paint('#cd281e', u + 0.16, 0.89, 0.03, 0.23, 0.03, 1.52);
        paint('#cd281e', u + 0.16, 1.06, 0.03, 0.08, 0.13, 1.52);
      }
    }
  }
  function pickets(k, geo, x, z, dx, dz) {
    for (const t of [0.25, 0.5, 0.75]) {
      const X = x + dx * t, Z = z + dz * t;
      k.box('paint', '#fff2d1', X, 0.03, Z, 0.1 + dx * 0.06, 0.59, 0.1 + dz * 0.06);
      k.shape('paint', '#fff2d1', geo.spire, X, 0.67, Z, 0.1 + dx * 0.06, 0.1, 0.1 + dz * 0.06);
    }
  }
  return { palette, map, porch, pickets };
})();

// Military terrain. An obstacle always occupies one TREE tile in both views.
const militaryTerrain = (() => {
  const styles = {
    desert: {
      ground: 'dirt', tint: ['#e9b77b','#fff6cd'], map: ['#cf9b5e','#dba96a','#e5b775','#edc485','#f1ce94'],
      tents: ['#d2ae78','#ebcf99'], roof: '#c5ad85', road: '#ac764a', horizon: '#ffe2b8',
    },
    jungle: {
      ground: 'grass', tint: ['#548566','#bbe09b'], map: ['#386b44','#40794b','#478451','#528f53','#5b9659'],
      tents: ['#476341','#768750'], roof: '#517457', road: '#96623d', horizon: '#b1ddce',
    },
  };

  // Dry ground has long wind-swept bands, the jungle floor has mottled patches.
  function shade(terrain, seed, x, y) {
    if (terrain === 'desert') return .5 + .32*Math.sin(.74*y + .18*x + Math.sin(x*.29+seed)) + .16*Math.cos(x*.37-y*.21+seed);
    return .5 + .25*Math.sin(.51*x+seed+.2*y) + .24*Math.cos(.37*y-.23*x);
  }
  function obstacle(terrain, seed, x, y) {
    const n = Math.sin(x*43.37+y*29.17+seed)*43758.5, r = n-Math.floor(n);
    if (terrain === 'desert') return r < .6 ? 'rock' : r < .93 ? 'cactus' : 'palm';
    return r < .4 ? 'palm' : 'canopy';
  }

  function mapTile(g, town, x, y, S, tree) {
    const { terrain, seed } = town;
    const colours = styles[terrain].map;
    g.fillStyle = colours[Math.floor(shade(terrain,seed,x,y)*colours.length)];
    g.fillRect(x*S,y*S,S,S);
    if (!tree) return;
    const kind = obstacle(terrain,seed,x,y);
    g.save();
    g.translate((x+.5)*S,(y+.5)*S);
    g.scale(S,S);
    if (kind === 'rock') {
      g.fillStyle = '#945532';
      g.beginPath(); g.moveTo(-.48,.16); g.lineTo(-.26,-.39); g.lineTo(.26,-.44);
      g.lineTo(.48,.15); g.lineTo(.15,.4); g.lineTo(-.27,.38); g.fill();
      g.fillStyle = '#bb7642'; g.fillRect(-.25,-.28,.45,.39);
    } else if (kind === 'cactus') {
      g.fillStyle = '#406336';
      g.fillRect(-.11,-.46,.22,.92);
      for (const s of [-1,1]) {
        g.fillRect(s*.16-.15,.08,.3,.15);
        g.fillRect(s*.29-.08,s*.1-.22,.16,.4-s*.1);
      }
    } else if (kind === 'palm') {
      g.rotate(x+y);
      for (let i=0; i<7; i++) {
        g.fillStyle = i%2 ? '#163e32' : '#21613a';
        g.beginPath(); g.moveTo(0,0); g.lineTo(-.16,.31); g.lineTo(0,.56); g.lineTo(.14,.27); g.fill();
        g.rotate(Math.PI*2/7);
      }
      g.fillStyle = '#a1c551'; g.fillRect(-.085,-.085,.17,.17);
    } else {
      for (const [dx,dy,r,c] of [[0,0,.5,'#173f2e'],[-.09,-.1,.34,'#25613c'],[-.16,-.19,.18,'#397846']]) {
        g.fillStyle = c; g.beginPath(); g.arc(dx,dy,r,0,Math.PI*2); g.fill();
      }
    }
    g.restore();
  }

  // Folded, arching leaves around a common stem. A small rosette fills the understory.
  function fronds(k, rand, x, y, z, size, count) {
    const spin = rand()*Math.PI*2;
    for (let i=0; i<count; i++) {
      const a = spin + i*2.4, dx = Math.cos(a), dz = Math.sin(a);
      const reach = size*(.82+.36*rand()), rise = i%2 ? .52 : .24;
      const point = (u,h,w) => [x+reach*(u*dx-w*dz),y+reach*h,z+reach*(u*dz+w*dx)];
      const root = [x,y,z], mid = point(.46,rise,0), tip = point(1,rise-.54,0);
      for (const side of [-1,1]) {
        const edge = point(.47,rise-.085,side*.18);
        const tint = side < 0 ? (i%2 ? '#65a449' : '#38854b') : (i%2 ? '#378043' : '#1b5c3b');
        k.tri('paint',tint,root,edge,mid);
        k.tri('paint',tint,mid,edge,tip);
      }
    }
  }

  // Weathered sandstone with a sloping cap and a wider, broken base.
  function outcrop(k, geo, rand, X, Z) {
    const h = .85+rand()*.83, tilt = rand()*.36-.18;
    const ring = Array.from({length:7}, (_, i) => {
      const a = (i + rand()*.32)*Math.PI*2/7, r = .44+rand()*.16;
      const x = r*Math.cos(a), z = r*Math.sin(a);
      const point = (width,y) => [X+x*width+tilt*y, y, Z+z*width];
      return [point(1.1,0),point(.89,h*.51),point(.54+rand()*.22,h*(.88+.17*x))];
    });
    ring.forEach(([a,b,c],i) => {
      const [d,e,f] = ring[(i+1)%ring.length];
      k.quad('stone','#e0a373',a,b,e,d);
      k.quad('stone','#f4bf85',b,c,f,e);
      k.tri('stone','#ffd395',c,[X+tilt*h,h,Z],f);
    });
    for (let i=0; i<4; i++) {
      const a = rand()*Math.PI*2, r = .22+rand()*.37;
      k.shape('stone','#e9b07d',geo.leaves,X+.41*Math.cos(a),.1,Z+.41*Math.sin(a),r,r*.82,r*.72);
    }
  }

  function draw(k, geo, town, rand, x, y) {
    const kind = obstacle(town.terrain,town.seed,x,y);
    const X = x+.5, Z = y+.5;
    if (kind === 'cactus') return cactus(k,geo,rand,X,Z,.8+rand()*.6);
    if (kind === 'rock') return outcrop(k,geo,rand,X,Z);
    const palm = kind === 'palm';
    const h = (palm ? 2.7 : 1.55)+rand()*1.85, tx = X+rand()*.46-.23, tz = Z+rand()*.46-.23;
    k.tube('timber','#956843',[X,0,Z],[tx,h,tz],palm ? .135 : .2,.085);
    if (palm) {
      fronds(k,rand,tx,h,tz,1.3+rand()*.48,k.low ? 7 : 11);
    } else {
      crown(k,rand,['#206346','#387c41','#6c9a3b'],tx,h,tz,1.03,.78,k.low ? 10 : 18,k.low ? 1.36 : 1.08);
    }
    if (town.terrain === 'jungle' && !k.low) fronds(k,rand,X,.12,Z,.57,6);
  }
  return { styles, shade, mapTile, draw, fronds, obstacle };
})();

// Ground mesh and grid share the NW, SW, SE, NE winding and diagonal.
function terrainCorners(town,x,y) {
  const [a,b,c,d]=fieldCorners(town,x,y);
  return [[x,a,y],[x,b,y+1],[x+1,c,y+1],[x+1,d,y]];
}

// Shared freight scenery. The map and walk view use the same cargo rectangles.
const industry = (() => {
  const navy='#213543', gold='#f3ae33', white='#fff4d9', red='#c74332';
  const colors=['#c54c32','#1d7892','#d79825','#32836c','#445584'];
  const top = c => colors[(c.color+(c.stacked?2:0))%colors.length];

  function map(g,town,S) {
    const site=town.industrial || town.harbor;
    g.save();
    g.scale(S,S);
    const box = (color,x,y,w,h) => { g.fillStyle=color; g.fillRect(x,y,w,h); };
    const circle = (color,x,y,r) => { g.fillStyle=color; g.beginPath(); g.arc(x,y,r,0,Math.PI*2); g.fill(); };
    for (const c of site.cargo) {
      g.save();
      g.translate(c.x,c.y);
      if (c.h>1) { g.translate(1,0); g.rotate(Math.PI/2); }
      const w=Math.max(c.w,c.h);
      box(navy,0,0,w,1);
      box(c.kind==='container'?top(c):'#bc8548',.09,.09,w-.18,.82);
      if (c.kind==='barrels') circle('#75482e',.5,.5,.34);
      else for (let j=.25;j<w;j+=.34) box('#ffffff55',j,.12,.07,.76);
      if (c.stacked) {
        box('#00000055',.08,.74,w-.16,.18);
        box(white,.12,.12,.16,.16);
        box(white,w-.28,.12,.16,.16);
      }
      g.restore();
    }
    for (const {x,y,w} of site.gantries) {
      box(navy,x,y+.34,w,.32); box(gold,x,y+.4,w,.2);
      for (const u of [x,x+w-1]) {
        box(navy,u,y,1,1); box(gold,u+.1,y+.1,.8,.8);
      }
    }
    for (const {x,y,w} of site.tanks || []) {
      const u=x+w/2,v=y+w/2;
      box(navy,x,y,w,w);
      circle(site.modern?'#c7d6d9':'#b48960',u,v,w*.48);
      circle(site.modern?red:navy,u,v,w*.37);
      circle(white,u,v,w*.31);
      circle(navy,u,v,w*.12);
    }
    for (const {x,y,name} of site.vehicles || []) {
      box(navy,x,y,1,3); box(name==='truck'?white:'#b48554',x+.1,y+.1,.8,1.8);
      box(gold,x+.1,y+2.28,.8,.58);
    }
    g.restore();
  }

  // Paint the ribs and stencilling once per colour instead of building hundreds
  // of separate corrugated walls from thin boxes on large docks.
  const signs = new Map();
  function panel(key,paint) {
    if (!signs.has(key)) {
      const canvas=Object.assign(document.createElement('canvas'),{width:384,height:128});
      paint(canvas.getContext('2d'));
      signs.set(key,canvas);
    }
    return signs.get(key);
  }
  function container(k,x,y,z,w,d,color) {
    const along=w>d, len=Math.max(w,d), depth=Math.min(w,d);
    const point=(a,b,c)=>along?[x+a,y+b,z+c]:[x-c,y+b,z+a];
    const box=(paint,a,b,c,l,h,t)=>k.box('paint',paint,...point(a,b,c),along?l:t,h,along?t:l);
    box(color,0,0,0,len,.94,depth);
    const key='cargo:'+color;
    const image=panel(key,g=>{
      g.fillStyle=color; g.fillRect(0,0,384,128);
      for (let j=6;j<380;j+=16) {
        g.fillStyle='#00000044'; g.fillRect(j,6,6,116);
        g.fillStyle='#ffffff40'; g.fillRect(j+6,6,2,116);
      }
      g.fillStyle=white; g.font='bold 42px monospace';
      g.fillText(['ATLAS','TIDE','NORTH','DELTA','ARGO'][colors.indexOf(color)],22,76);
      g.font='bold 12px monospace'; g.fillText('22G1',323,27);
      g.fillStyle=gold; g.fillRect(329,81,22,16);
    });
    for (const s of [-1,1]) {
      k.panel(key,image,(u,v)=>point(s*(u-.5)*len,.94*v,s*(depth/2+.004)),true);
      box(navy,0,.89,s*depth/2,len,.055,.036);
      box(navy,s*len/2,0,0,.032,.94,depth);
      for (const side of [-1,1]) {
        box(color,s*(len/2+.015),.06,side*depth*.23,.024,.8,depth*.43);
        if (!k.low) box('#c8cbc3',s*(len/2+.032),.08,side*depth*.15,.024,.76,.035);
      }
    }
    if (!k.low) for (let j=.14;j<len;j+=.27)
      box(color,j-len/2,.936,0,.06,.032,depth*.95);
  }

  function gantry(k,{x,y,w}) {
    const z=y+.5, mid=x+w/2;
    for (const u of [x+.5,x+w-.5]) {
      k.box('paint',navy,u,.02,z,.98,.4,.98);
      k.box('paint',gold,u,.4,z,.55,4.7,.66);
      for (let i=0;i<3;i++) k.box('paint',navy,u,.48+i*.31,z,.56,.14,.68);
      k.box('glow',red,u,5.76,z,.16,.22,.16);
    }
    for (const v of [z-.34,z+.34]) {
      for (const h of [4.84,5.61]) k.box('paint',gold,mid,h,v,w+.4,.16,.16);
      for (let i=0;i<w;i++) k.tube('paint',gold,[x+i,4.97+i%2*.7,v],[x+i+1,5.67-i%2*.7,v],.072,.072);
    }
    k.box('paint',navy,mid,4.62,z,1.6,.38,1);
    for (const s of [-1,1]) k.box('paint',navy,mid+s*.61,3.06,z,.045,1.6,.045);
    k.box('paint',gold,mid,2.95,z,2.9,.2,.72);
    k.box('glass','#467180',x+1.5,4,z,1.12,.88,1.2);
    k.box('paint',gold,x+1.5,3.86,z,1.25,.16,1.3);
  }

  // Overhead headers join tanks by row and cross the service lane to the foundry.
  const beside = (site,t) => site.tanks.find(v=>v.y===t.y && v.x===t.x+t.w+1);
  function header(k,t,end) {
    const x=t.x+t.w/2,z=t.y+t.h/2;
    if (end>x) for (const offset of [-.24,.24])
      k.tube('paint',offset<0?gold:'#548996',[x,3.1,z+offset],[end,3.1,z+offset],.16,.16);
  }

  function storage(k,geo,town) {
    const site=town.industrial, modern=site.modern;
    for (const t of site.tanks) {
      const x=t.x+t.w/2,z=t.y+t.h/2,d=t.w-.25,h=modern?4.3:2.4;
      const drum=(mat,c,y,r,height)=>k.shape(mat,c,geo.barrel,x,y,z,r,height,r);
      k.box('concrete','#898b85',x,.01,z,t.w,.32,t.w);
      drum(modern?'paint':'planks',modern?'#dce0dd':'#b78754',.3+h/2,d,h);
      for (const a of [.45,h*.7,h+.24]) drum('paint',modern?red:navy,a,d+.055,.16);
      k.shape('paint',modern?'#afbdc2':'#936b46',geo.dome,x,h+.3,z,d,1.1,d);
      drum('paint',navy,h+.88,.56,.18);
      if (!modern) continue;
      const next=beside(site,t);
      if (next) header(k,t,next.x+d/2);
      if (!k.low) {
        for (const s of [-1,1]) k.box('paint',navy,x+s*.23,.31,z+d/2,.044,h+.54,.06);
        for (let a=.54;a<h+.82;a+=.36) k.box('paint',gold,x,a,z+d/2,.52,.05,.08);
      }
    }
    for (const {name,x,y} of site.vehicles) {
      const u=x+.5,z=y+1.5;
      if (name==='truck') {
        military.truck(k,geo,u,z,'#cf482e','#dbe1dc');
      } else {
        k.box('planks','#be905b',u,.33,z-.35,.94,.46,1.75);
        for (const s of [-1,1]) {
          k.tube('timber',navy,[u+s*.4,.38,z-.3],[u+s*.53,.38,z-.3],.38,.38);
          k.box('timber','#734e34',u+s*.37,.31,z+.9,.075,.085,1.2);
        }
      }
    }
  }

  // Off-map scenery for street level only. The orbit view keeps the exact map edges.
  function backdrop(k,geo,town) {
    const {width:w,height:h,harbor,terrain}=town, land=harbor ? harbor.shore : h;
    const dry=terrain==='desert', ground=dry?'#cd9a61':'#6c914f';
    const modern=!!town.factory || (town.industrial || harbor).modern;
    k.box(dry?'dirt':'grass',ground,w/2,-.53,(land-240)/2,w+480,.5,land+240);
    if (harbor) k.box('water','#195178',w/2,-1,land+145,w+480,.46,290);
    else k.box(dry?'dirt':'grass',ground,w/2,-.53,h+120,w+480,.5,240);
    const road=harbor ? harbor.road+1.5 : (h>>1)+.5;
    const span=town.industrial && town.type==='crossroads'?5:3;
    for (const side of [-1,1]) {
      const edge=side<0?0:w;
      k.box(modern?'asphalt':'dirt','#a5a29b',edge+side*12,-.11,road,24,.1,span);
      k.box('paint',modern?red:'#664935',edge,.52,road,.1,.14,span);
      for (let j=0;j<span;j++)
        k.box('paint',white,edge,.52,road-span/2+j+.25,.11,.15,.45);
      for (const dz of [-1,1]) k.box('paint',navy,edge,0,road+dz*span/2,.19,.86,.19);
    }
    for (let i=0;i<48;i++) {
      const a=i*Math.PI/24, x=w/2+Math.cos(a)*113, z=h/2+Math.sin(a)*113;
      if (harbor && z>land+20) continue;
      k.shape('paint',dry?'#b68862':'#426355',geo.leaves,x,-2,z,55,14+19*Math.sin(i*7)**2,42);
    }
    for (let i=-3;i<10;i++) {
      const x=i*14,z=-25+6*Math.cos(i);
      k.box('paint','#75818a',x,0,z,12,5+i%4,10);
      if (modern) k.tube('paint','#8a6254',[x,0,z],[x,12+i%5,z],1,.54);
    }
    for (const x of [-31,w+31]) for (let z=-5;z<land;z+=12) {
      k.box('paint','#637984',x,0,z,11,5,10);
      k.box('paint','#364654',x,5,z,12,.38,11);
      k.box('paint','#aec7c5',x,3,z,11.1,1,9);
    }
  }

  function markings(k,town) {
    const {industrial,harbor}=town;
    if (industrial) {
      const z=(town.height>>1)+.5;
      for (let x=1;x<town.width;x+=3) k.box('paint',white,x,.017,z,1.6,.01,.085);
      for (const {x,y} of industrial.vehicles) {
        for (const d of [-1,1]) k.box('paint',white,x+.5+d,.025,y+1.5,.08,.01,3.7);
      }
    } else for (const p of harbor.piers) {
      for (const side of [-1,1]) {
        const x=p.x+2+side*.87;
        k.box('paint',gold,x,.022,(harbor.shore+harbor.road+3)/2,.075,.01,harbor.shore-harbor.road-3);
      }
    }
  }

  // What belongs to one building of the complex and goes when it does: its loading bays, the pipes from the tanks, what stands in an open hall.
  function fittings(k,geo,town,roofs) {
    const site=town.industrial, foundry=town.buildings.find(b=>b.kind==='factory');
    for (const b of town.buildings) if (!b.gone && k.part(b.x,b.y)) {
      if (site.modern) for (const x of [b.x+.3,b.x+b.w-.3]) {
        k.box('paint',gold,x,.025,b.y+b.h+.6,.09,.01,1.2);
        k.box('paint',gold,x,.025,b.y+b.h+1.15,.56,.01,.09);
      }
      if (site.modern && roofs && b===foundry && !b.ruined) for (const t of site.tanks) if (!beside(site,t)) header(k,t,b.x+.1);
      if (b.hall) {
        factoryHall.works(k,geo,town,b,roofs);
        if (roofs && b.kind==='factory') stacks(k,geo,b,site.modern,b.hall.ceiling+.12);
      }
    }
  }

  function draw(k,geo,town) {
    if ((town.industrial || town.harbor).modern) markings(k,town);
    const site=town.industrial || town.harbor;
    for (const c of site.cargo) {
      const X=c.x+c.w/2, Z=c.y+c.h/2;
      for (let level=0;level<=(c.stacked?1:0);level++) {
        if (c.kind==='container') {
          container(k,X,.02+level*.96,Z,c.w-.09,c.h-.09,level?top(c):colors[c.color]);
        } else if (c.kind==='barrels') {
          for (const d of [-.22,.22]) {
            k.shape('planks','#b18954',geo.barrel,X+d,.37+level*.7,Z+d,.55,.7,.55);
            for (const h of [.15,.56]) k.shape('paint',navy,geo.barrel,X+d,h+level*.7,Z+d,.58,.07,.58);
          }
        } else {
          k.box('planks','#caa26f',X,.03+level*.84,Z,.89,.84,.89);
          for (const d of [-.29,.29]) k.box('timber','#805937',X+d,.03+level*.84,Z,.065,.84,.92);
        }
      }
    }
    for (const lift of site.gantries) gantry(k,lift);
    if (town.industrial) storage(k,geo,town);
  }

  function stacks(k,geo,b,modern,base) {
    for (const s of [-1,1]) {
      const u=b.x+b.w*(.5+s*.26), v=b.y+1.45, n=s>0?6:8;
      for (let j=0;j<n;j++)
        k.tube(modern?'paint':'brick',modern?(j%2?white:red):'#b46c49',
          [u,base+j,v],[u,base+1+j,v],.79-.04*j,.75-.04*j);
      k.shape('paint',navy,geo.barrel,u,base+n,v,1.19,.26,1.19);
      k.box('glow',red,u+.39,base+.14+n,v,.13,.19,.13);
    }
  }

  // Sawtooth glazing, loading shutters and a pair of banded exhaust stacks.
  function factory(k,geo,town,b,i,bendy) {
    const {x,y:z,w,h}=b, X=x+w/2,Z=z+h/2,front=z+h, height=3.8;
    const modern=(town.industrial || town.harbor).modern;
    const roof=modern?'corrugated':'slate', trim=modern?'#237780':'#74462c';
    if (bendy) k.warp=wonky.warpFor(town,b,i,height, +bendy);
    k.box('brick','#b8765a',X,0,Z,w,height,h);
    k.box('concrete','#9f9c8f',X,0,Z,w+.08,.55,h+.08);
    const bays=Math.max(2,Math.round(w/4)), span=w/bays;
    for (let j=0;j<bays;j++) {
      const a=x+j*span, end=a+span;
      k.quad(roof,'#84979f',[a,height,z-.1],[a,height,front+.1],[end,height+1.3,front+.1],[end,height+1.3,z-.1]);
      k.box('glass','#82adbd',end,height,Z,.07,1.29,h+.1);
      k.box('paint',trim,end,height+1.25,Z,.14,.14,h+.3);
      for (const f of [z,front]) {
        k.tri('brick','#bd8363',[a,height,f],[end,height,f],[end,height+1.3,f]);
        k.box('glass','#7195a1',a+span/2,2.62,f,span-.46,.83,.1);
        k.box('paint',trim,a+span/2,2.96,f,span-.35,.065,.14);
        k.box('concrete','#d3c8ae',a,.01,f,.22,height,.22);
      }
    }
    for (const side of [x,x+w]) for (let j=1;j<h;j+=2) {
      k.box('glass','#527587',side,1.26,z+j,.1,1.57,1.48);
      k.box('paint',navy,side,1.96,z+j,.13,.08,1.53);
      k.box('paint',navy,side,1.22,z+j,.13,1.64,.08);
    }
    k.box('paint',trim,X,.01,front,3.5,2.39,.28);
    k.box(roof,'#c0bba9',X,.01,front+.15,3.12,2.18,.07);
    stacks(k,geo,b,modern,4);
    const key='works:'+b.name;
    const sign=panel(key,g=>{
      g.fillStyle=navy; g.fillRect(0,0,384,128);
      g.fillStyle=gold; g.fillRect(0,106,384,13);
      g.fillStyle=white; g.textAlign='center'; g.font='bold 65px monospace';
      g.fillText(b.name.toUpperCase(),192,77,355);
    });
    k.panel(key,sign,(u,v)=>[X+(u-.5)*3.6,2.42+1.2*v,front+.18],true);
    k.warp=null;
  }
  return {map,draw,fittings,container,colors,factory,backdrop};
})();

// One hall in cutaway, with a full-height envelope in Walk mode.
const factoryHall = (() => {
  const steel='#324554', iron='#192937', gold='#ffb812', white='#fff8d8', teal='#158587', red='#de5426';
  const sides = [-1,1];
  function finishes(town) {
    const era = baseEra(town.era);
    if (era==='future') return ['#57dbea','#8962d4','#e4edf3'];
    if (['medieval','castle','west','victorian','japan'].includes(era)) return ['#327169','#b8612e','#977149'];
    return [teal,red,'#4776ac'];
  }

  // The open edges of the union are the same in plan and perspective.
  function perimeter(f,edge) {
    const surfaces = [...f.walkways,...f.stairs];
    function open(x,y) {
      return !surfaces.some(r=>x>=r.x && x<r.x+r.w && y>=r.y && y<r.y+r.h);
    }
    for (const r of f.walkways) {
      for (let x=r.x;x<r.x+r.w;x++) {
        if (open(x,r.y-1)) edge(x,r.y,1,0);
        if (open(x,r.y+r.h)) edge(x,r.y+r.h,1,0);
      }
      for (let y=r.y;y<r.y+r.h;y++) {
        if (open(r.x-1,y)) edge(r.x,y,0,1);
        if (open(r.x+r.w,y)) edge(r.x+r.w,y,0,1);
      }
    }
  }

  function map(ctx,town,S) {
    const {width:W,height:H,factory:f} = town;
    const rect = (color,...r)=>{ ctx.fillStyle=color; ctx.fillRect(...r); };
    ctx.save();
    ctx.scale(S,S);
    rect(steel,0,0,W,H);
    rect('#949b9d',1,1,W-2,H-2);
    rect('#c8c7bd',f.left,f.front,f.right-f.left+1,f.back-f.front+1);
    rect('#adb3ae',1,f.bay,W-2,f.opening);
    for (const y of [f.bay,f.bay+f.opening]) rect(gold,1,y-.08,W-2,.16);
    for (const row of [f.front,f.back]) rect(iron,f.left,row,f.right-f.left+1,1);
    for (const x of [f.left,f.right]) {
      rect(iron,x,f.front,1,f.bay-f.front);
      rect(iron,x,f.bay+f.opening,1,f.back-f.bay-f.opening);
      for (let i=0;i<6;i++) rect(white,x,f.bay+i,.95,.45);
    }
    symbols(ctx,rect,f,finishes(town));
    ctx.restore();
  }

  function plan(ctx,town,S,b) {
    const {x,y,w,h,hall:f}=b, {bay}=f;
    const rect=(color,...r)=>{ ctx.fillStyle=color; ctx.fillRect(...r); };
    ctx.save();
    ctx.scale(S,S);
    rect(iron,x,y,w,h);
    rect('#c8c7bd',x+1,y+1,w-2,h-2);
    rect('#959f9f',bay.x,y,bay.w,h);
    for (const u of [bay.x,bay.x+bay.w]) rect(gold,u-.08,y,.16,h);
    for (const z of [y,y+h-1]) for (let i=0;i<bay.w;i++)
      rect(white,bay.x+i+.27,z,.46,1);
    symbols(ctx,rect,f,finishes(town));
    ctx.restore();
  }

  function symbols(ctx,rect,f,paints) {
    for (const {kind,x,y,w,h,paint} of f.machines) {
      if (kind==='tank') {
        ctx.fillStyle=paints[paint]; ctx.strokeStyle=iron; ctx.lineWidth=.16;
        ctx.beginPath(); ctx.arc(x+1,y+1,.9,0,7); ctx.fill(); ctx.stroke();
      } else {
        rect(iron,x,y,w,h);
        for (let i=0;i<w;i++) rect(kind==='stock'?'#cb8647':'#849398',x+i+.1,y+.18,.8,h-.36);
        if (kind==='press') rect(paints[paint],x+w/2-.94,y+.08,1.88,h-.16);
      }
    }
    for (const p of f.posts) rect(iron,p.x,p.y,1,1);
    for (const r of f.walkways) rect('rgba(30,66,84,.52)',r.x,r.y,r.w,r.h);
    perimeter(f,(x,y,dx,dy)=>rect(gold,x-.06,y-.06,dx+.12,dy+.12));
    ctx.font='bold 1.4px sans-serif'; ctx.textAlign='center'; ctx.textBaseline='middle';
    for (const {x,y,w,h,up} of f.stairs) {
      rect(steel,x,y,w,h);
      for (let j=0;j<h*2;j++) rect('#99a9b3',x,y+j*.5,w,.12);
      rect(gold,x,y+h/2-1,w,2);
      ctx.fillStyle=iron; ctx.fillText(up<0?'↑':'↓',x+w/2,y+h/2);
    }
  }

  function underside(k,c,x,y,z,w,d,material='paint') {
    k.quad(material,c,[x,y,z],[x+w,y,z],[x+w,y,z+d],[x,y,z+d]);
  }

  function galleries(k,f) {
    const h=f.height;
    for (const p of f.posts) {
      const x=p.x+.5,z=p.y+.5;
      if (p.y===f.bay) k.box('paint',steel,x,h-.44,f.bay+f.opening/2,.38,.16,f.opening);
      k.box('concrete','#aaaaa6',x,0,z,1,.35,1);
      k.box('paint',steel,x,.35,z,.54,h-.55,.54);
      for (let j=0;j<3;j++) k.box('paint',gold,x,.36+j*.23,z,.56,.115,.56);
    }
    for (const r of f.walkways) {
      const {x,y:z,w,h:d}=r;
      k.box('metal','#93a0ab',x+w/2,h-.16,z+d/2,w,.16,d);
      underside(k,steel,x,h-.16,z,w,d);
      const along = d>w;
      for (let i=0;i<Math.max(w,d);i++) {
        const u=x+(along?w/2:i+.5),v=z+(along?i+.5:d/2);
        k.box('paint',steel,u,h-.28,v,along?w:.12,.12,along ? .12 : d);
        k.box('paint',steel,u,h,v,along?w:.025,.007,along ? .025 : d);
      }
    }
    perimeter(f,(x,z,dx,dz)=>{
      const u=x+dx/2,v=z+dz/2;
      k.box('paint',iron,u,h-.28,v,dx||.09,.32,dz||.09);
      k.box('paint',gold,x,h,z,.05,.51,.05);
      for (const y of [.05,.25,.48]) k.box('paint',gold,u,h+y,v,dx||.044,y===.05 ? .065 : .035,dz||.044);
    });
    for (const s of f.stairs) {
      const n=s.h*4, rise=h/n, foot=s.y+(s.up<0?s.h:0);
      const z=i=>foot+s.up*i/4;
      for (let i=0;i<n;i++) {
        k.box('metal','#8795a0',s.x+s.w/2,i*rise,z(i+.5),s.w,rise,.25);
        k.box('paint',gold,s.x+s.w/2,(i+1)*rise-.036,z(i+.08),s.w,.04,.05);
      }
      for (const x of [s.x,s.x+s.w]) {
        for (let i=0;i<=n;i+=4) k.box('paint',gold,x,i*rise,z(i),.055,.51,.055);
        for (const y of [.25,.5]) k.tube('paint',gold,[x,y,foot],[x,h+y,z(n)],.025,.025);
        k.tri('paint',steel,[x,0,foot],[x,h,z(n)],[x,0,z(n)]);
        k.tube('paint',iron,[x,0,foot],[x,h,z(n)],.085,.085);
      }
      k.box('paint',steel,s.x+s.w/2,0,z(n),s.w,h,.05);
    }
  }

  function equipment(k,geo,m,paint,wall) {
    const {x,y:z,w,h:d,kind}=m, u=x+w/2, v=z+d/2;
    if (kind==='stock') {
      for (let i=0;i<w;i++) for (let j=0;j<d;j++) {
        const a=x+i+.5,b=z+j+.5, top=1+((i+j+m.paint)%3)*.37;
        k.box('planks','#e4b06a',a,0,b,.96,top,.96);
        for (const r of sides) k.box('paint',steel,a+r*.28,0,b,.065,top+.01,.97);
      }
    } else if (kind==='tank' && wall===undefined) {
      // Compact vessels fit below the gallery in a smaller production hall.
      k.shape('metal','#c0cdd2',geo.barrel,u,1,v,1.9,2,1.9);
      k.shape('metal','#d3e0e3',geo.dome,u,2,v,1.9,.68,1.9);
      for (const y of [.24,1.66]) k.shape('paint',paint,geo.barrel,u,y,v,1.96,.3,1.96);
      k.shape('paint',iron,geo.barrel,u,2.36,v,.48,.11,.48);
    } else if (kind==='tank') {
      k.shape('metal','#bccbd0',geo.barrel,u,1.62,v,1.92,3.24,1.92);
      k.shape('metal','#ccd9dc',geo.dome,u,3.24,v,1.92,.72,1.92);
      for (const y of [.3,2.7]) k.shape('paint',paint,geo.barrel,u,y,v,1.97,.44,1.97);
      k.tube('paint',paint,[u,3.5,v],[u,5.8,v],.17,.17);
      k.shape('paint',paint,geo.leaves,u,5.8,v,.39,.39,.39);
      k.tube('paint',paint,[u,5.8,v],[wall,5.8,v],.17,.17);
    } else {
      // Roller conveyor, press head, hydraulic ram and operator controls.
      for (const side of sides) {
        k.box('paint',gold,u,.006,v+side*1.24,w+.56,.01,.07);
        k.box('paint',gold,u+side*(w/2+.25),.006,v,.07,.01,2.48);
      }
      k.box('paint',steel,u,0,v,w,.55,d);
      k.box('paint',iron,u,.55,v,w,.12,d);
      for (let i=.16;i<w;i+=.32) k.shape('metal','#c4d0cf',geo.wheel,x+i,.68,v,.28,.28,d-.16);
      for (const side of sides) {
        const b=v+side*.91;
        k.box('paint',paint,u,.52,b,w,.32,.18);
        k.box('paint',paint,u,.8,b,1.6,1.45,.18);
        k.box('paint',iron,u,1.12,b+side*.095,.74,.45,.05);
        k.box('glow','#8af4ec',u-.12,1.24,b+side*.13,.32,.19,.04);
        k.box('glow',red,u+.19,1.25,b+side*.13,.12,.12,.04);
        k.box('planks','#edbc83',u+side*(w/2-.68),.82,v,.72,.53,.85);
      }
      k.box('paint',paint,u,2.25,v,1.9,.47,2);
      k.shape('metal','#cbd8d8',geo.barrel,u,1.94,v,.52,.67,.52);
      k.box('paint',gold,u,1.45,v,1.35,.18,1.4);
      k.box('paint',iron,u,2.72,v,1.1,.17,1.1);
      k.box('glow','#ff6320',u+.73,2.72,v,.14,.22,.14);
    }
  }

  function sign(k,text,point) {
    const canvas=document.createElement('canvas');
    canvas.width=512; canvas.height=128;
    const p=canvas.getContext('2d');
    p.fillStyle=iron; p.fillRect(0,0,512,128);
    p.fillStyle=gold; p.fillRect(0,0,18,128);
    p.fillStyle=white; p.font='900 92px sans-serif'; p.textAlign='center';
    p.fillText(text,260,97,454);
    k.panel('hall:'+text,canvas,point);
  }

  function draw(k,geo,town) {
    const {width:W,height:H,factory:f}=town, paints=finishes(town);
    const {left:L,right:R,front:N,back:S,bay,opening}=f, mid=bay+opening/2;
    k.box('asphalt','#999b9c',W/2,-1,H/2,W,.98,H);
    k.box('concrete','#dacfbd',W/2,-.02,H/2,R-L+1,.02,S-N+1);
    for (const z of [N+.5,S+.5]) k.box('redbrick','#e0bda6',W/2,0,z,R-L+1,2.6,1);
    for (let x=L+1;x<R;x+=4) k.box('paint','#827e72',x,0,H/2,.021,.004,S-N);
    for (let z=N+1;z<S;z+=4) k.box('paint','#827e72',W/2,0,z,R-L,.004,.021);
    for (const z of [bay+.35,bay+opening-.35]) k.box('paint',gold,W/2,.006,z,W-2,.01,.11);
    for (let x=2;x<W-2;x+=2) k.box('paint',white,x,.006,mid,1,.01,.09);
    for (const side of sides) {
      const x=side<0?L+.5:R+.5;
      // Raised roller door with black and yellow jambs and a clear threshold.
      for (const [a,b] of [[N+1,bay],[bay+opening,S]]) k.box('redbrick','#e0bda6',x,0,(a+b)/2,1,2.6,b-a);
      for (const z of [bay-.22,bay+opening+.22]) {
        k.box('paint',iron,x,0,z,1.18,4.85,.44);
        for (let j=0;j<6;j++) k.box('paint',gold,x,.1+j*.33,z,1.2,.16,.46);
      }
      k.box('paint',iron,x,3.68,mid,1.2,1.18,opening);
      for (let j=0;j<6;j++) k.box('metal','#94a3aa',x,3.7+j*.17,mid,1.23,.15,opening);
      k.box('paint',gold,x,3.58,mid,1.32,.13,opening);
      for (const dir of sides) {
        sign(k,side<0?'BAY 01':'BAY 02',(u,v)=>[x+dir*.63,3.88+v*.72,mid-dir*(u-.5)*2.88]);
        for (let j=0;j<10;j++) k.box('paint',white,x+dir*1.2,.01,mid-2.7+j*.6,1,.01,.29);
      }
      const edge=side<0 ? .5 : W-.5;
      k.box('concrete','#8b9190',edge,-.02,H/2,1,.41,H);
      for (let z=1;z<H;z+=2) k.box('paint',steel,edge,.38,z,.1,.8,.1);
      for (const y of [.66,1.12]) k.box('paint',steel,edge,y,H/2,.08,.07,H);
      k.box('concrete','#8b9190',W/2,-.02,side<0 ? .5 : H-.5,W-2,1,1);
    }
    for (const m of f.machines) equipment(k,geo,m,paints[m.paint],m.x<W/2?L+.5:R+.5);
    galleries(k,f);
  }

  // Upper walls and roof disappear in the overhead cutaway.
  function interior(k,town,roof) {
    const {width:W,height:H,factory:f}=town;
    const {left:L,right:R,front:N,back:S,ceiling:C}=f;
    for (const z of [N+.5,S+.5]) {
      k.box('corrugated','#82949a',W/2,2.6,z,R-L+1,C-2.6,1);
      k.box('paint',teal,W/2,2.6,z,R-L+1,.5,1.05);
      for (let x=L+1;x<R-3;x+=4) {
        k.box('paint',iron,x+2,5.28,z,3.9,2.34,1.06);
        for (let i=0;i<4;i++) for (const y of [5.36,6.47])
          k.box('glow','#bfe2ee',x+.6+i*.94,y,z,.86,1.03,1.08);
      }
    }
    for (const x of [L+.5,R+.5]) {
      for (const [a,b] of [[N+1,f.bay],[f.bay+f.opening,S]]) {
        k.box('corrugated','#82949a',x,2.6,(a+b)/2,1,C-2.6,b-a);
        k.box('paint',teal,x,2.6,(a+b)/2,1.05,.5,b-a);
      }
      k.box('corrugated','#82949a',x,4.86,f.bay+f.opening/2,1,C-4.86,f.opening);
      for (let z=N+2;z<S;z+=4) {
        if (z>f.bay-1 && z<f.bay+f.opening+1) continue;
        k.box('paint',steel,x,2.6,z,1.24,C-2.6,.24);
        k.box('glow','#bfe2ee',x,5.4,z+1,1.05,2,1.62);
      }
    }
    if (!roof) return;
    // Travelling bridge crane over the production lines, clear of both decks.
    const craneX = Math.floor(W*.44), hookZ = f.bay-1.5;
    for (const z of [N+1,S]) k.box('paint',steel,W/2,5.6,z,R-L,.3,.55);
    for (const dx of [-.62,.62]) {
      k.box('paint',gold,craneX+dx,5.9,H/2,.36,.63,S-N);
      for (const y of [5.9,6.49]) k.box('paint','#cd6617',craneX+dx,y,H/2,.48,.07,S-N);
    }
    k.box('paint',steel,craneX,5.66,hookZ,2.1,.85,1.6);
    for (const d of sides) {
      k.box('paint',iron,craneX,4.1,hookZ+d*.24,.05,1.56,.05);
      sign(k,'10 TON',(u,v)=>[craneX+d*1.06,5.96+v*.34,hookZ-d*(u-.5)*1.36]);
    }
    k.box('paint',gold,craneX,3.84,hookZ,.48,.36,.76);
    k.tube('paint',iron,[craneX,3.84,hookZ],[craneX,3.54,hookZ],.06,.06);
    for (let i=0;i<5;i++) {
      const point=j=>[craneX,3.43+.15*Math.cos(j*.97),hookZ+.15+.15*Math.sin(j*.97-Math.PI/2)];
      k.tube('paint',iron,point(i),point(i+1),.05,.05);
    }
    trusses(k,L,R,N,S,C);
    for (const s of f.stairs) {
      const u=s.x+1,z=s.y+(s.up<0?-.4:s.h+.4);
      for (const d of sides) k.box('paint',iron,u+d,6.15,z,.05,C-6.15,.05);
      sign(k,'CATWALK',(a,b)=>[u-s.up*(a-.5)*2.5,5.54+b*.62,z]);
    }
  }
  function trusses(k,L,R,N,S,C) {
    underside(k,'#9ba6aa',L,C,N,R-L+1,S-N+1,'corrugated');
    // Repeating steel trusses, roof lights and suspended fixtures.
    const spans=Math.ceil((S-N)/3), step=(S-N)/spans;
    for (let x=L+1;x<R;x+=6) {
      k.box('paint',steel,x,C-1.3,(N+S+1)/2,.24,.24,S-N);
      for (let j=0;j<spans;j++) {
        const z=N+.5+j*step;
        k.tube('paint',steel,[x,C-.12-(j%2),z],[x,C-1.12+(j%2),z+step],.085,.085);
      }
      for (let z=N+4;z<S-2;z+=7) {
        k.box('paint',steel,x,C-2,z,.06,.7,.06);
        k.box('paint',iron,x,C-2.13,z,.56,.15,2.5);
        underside(k,'#fff6c9',x-.22,C-2.14,z-1.16,.44,2.32,'glow');
      }
    }
    for (let z=N+2;z<S;z+=6) {
      k.box('paint',steel,(L+R+1)/2,C-.22,z,R-L,.22,.16);
      if (z+1.85>S) continue;
      for (let x=L+2;x<R-4;x+=6) underside(k,'#c4e4f2',x,C-.04,z+.5,3.9,1.35,'glow');
    }
  }

  // Industrial complex halls use world tile coordinates. Their doors face
  // north and south, connecting the central road to the service alleys.
  function works(k,geo,town,b,roof) {
    const {x,y,w,h,hall:f}=b, {bay,ceiling:C}=f;
    const mid=bay.x+bay.w/2, X=x+w/2, Z=y+h/2;
    const paints=finishes(town), trim=b.kind==='factory'?teal:'#405f8a';
    k.box('concrete','#dacfbd',X,-1,Z,w,1,h);
    for (const u of [bay.x+.15,bay.x+bay.w-.15]) k.box('paint',gold,u,.02,Z,.09,.01,h+1.8);
    for (let z=y+1.5;z<y+h-1;z+=2) k.box('paint',white,mid,.012,z,.08,.01,1);
    for (const m of f.machines) equipment(k,geo,m,paints[m.paint]);
    galleries(k,f);

    function wall(u,v,a,d) {
      k.box('redbrick','#e0bda6',u,0,v,a,roof?2.6:1.1,d);
      if (!roof) return;
      k.box('corrugated','#92a6ab',u,2.6,v,a,C-2.6,d);
      k.box('paint',trim,u,2.6,v,a+.04,.43,d+.04);
    }
    for (const u of [x+.5,x+w-.5]) {
      wall(u,Z,1,h-2);
      if (roof) for (let z=y+2;z<y+h-2;z+=2) {
        k.box('paint',steel,u,4.45,z,1.04,1.77,1.97);
        for (const sign of sides) k.box('glow','#bfe2ee',u,4.54,z+sign*.46,1.06,1.59,.83);
      }
    }
    for (const side of sides) {
      const z=Z+side*(h-1)/2;
      wall((x+bay.x)/2,z,bay.x-x,1);
      wall((bay.x+bay.w+x+w)/2,z,x+w-bay.x-bay.w,1);
      for (let i=0;i<bay.w*2;i++)
        k.box('paint',white,bay.x+.25+i*.5,.022,z+side,.21,.01,.72);
      for (const u of [bay.x-.18,bay.x+bay.w+.18]) {
        k.box('paint',iron,u,0,z,.36,roof?4.55:1.12,1.12);
        for (let i=0;i<(roof?6:3);i++) k.box('paint',gold,u,.1+i*.34,z,.38,.17,1.14);
      }
      if (!roof) continue;
      k.box('corrugated','#92a6ab',mid,4.5,z,bay.w,C-4.5,1);
      k.box('paint',iron,mid,3.36,z,bay.w,1.16,1.12);
      underside(k,steel,bay.x,3.36,z-.56,bay.w,1.12);
      for (let j=0;j<6;j++) k.box('metal','#94a3aa',mid,3.46+j*.17,z,bay.w,.15,1.15);
      k.box('paint',gold,mid,3.32,z,bay.w,.14,1.2);
      sign(k,b.name.toUpperCase(),(u,v)=>[mid+side*(u-.5)*3.6,3.55+v*.9,z+side*.59]);
    }
    if (!roof) return;
    trusses(k,x,x+w-1,y,y+h-1,C);
    k.box('corrugated','#82939a',X,C,Z,w+.24,.17,h+.24);
    for (let u=x+2;u<x+w-2;u+=5) {
      k.box('paint',steel,u,C+.17,Z,1.6,.21,h-3);
      k.box('glass','#98c9d3',u,C+.38,Z,1.44,.09,h-3.24);
    }
    for (const s of f.stairs) {
      for (const d of sides) k.box('paint',iron,s.x+1+d*.82,4.87,s.y-.15,.04,C-4.87,.04);
      sign(k,'CATWALK',(u,v)=>[s.x+1+(u-.5)*1.94,4.4+v*.48,s.y-.15]);
    }
  }
  return {draw,interior,map,plan,works};
})();

// The dock plan and 3D view share the same hull outlines, cargo and berths.
const dockyard = (() => {
  const navy = '#213543', white = '#fff4d9', gold = '#f3ae33', red = '#c74332', wood = '#916240';
  const { colors, container } = industry;
  const hull = [[-.39,0],[.39,0],[.5,.11],[.5,.72],[.38,.87],[0,1],[-.38,.87],[-.5,.72],[-.5,.11]];
  const platform = p => ({ x:p.x-1, y:p.y+p.h-5, w:6, h:5 });
  const beaconPier = (port,p) => port.lighthouse.x === p.x+1;
  // Share vertices between ripples, with darker water out past the piers.
  function sea(k,town) {
    const shore = town.harbor.shore, rows = k.low ? 1 : 3;
    const light = new k.Color('#409ea6'), dark = new k.Color('#195178');
    function vertex(x,j) {
      const z = shore+j/rows;
      const wave = Math.sin(2.7*z+x*.54+town.seed)*.6 + Math.cos(z*5.61-x*.79)*.4;
      const depth = (z-shore)/(town.height-shore);
      const tint = light.clone().lerp(dark,Math.min(1,Math.max(0,depth+.08*wave)));
      return { p:[x,-.45+.026*wave,z], c:'#'+tint.getHexString() };
    }
    const triangle = (a,b,c) => k.tri('water',[a.c,b.c,c.c],a.p,b.p,c.p);
    let prev;
    for (let j=0; j<=(town.height-shore)*rows; j++) {
      const row = Array.from({length:town.width+1},(_,x) => vertex(x,j));
      if (prev) for (let x=0; x<town.width; x++) {
        triangle(prev[x],row[x],row[x+1]);
        triangle(prev[x],row[x+1],prev[x+1]);
      }
      prev=row;
    }
  }

  function map(g,town,S) {
    const p = town.harbor;
    g.save();
    g.scale(S,S);
    const box = (color,x,y,w,h) => { g.fillStyle=color; g.fillRect(x,y,w,h); };
    const circle = (color,x,y,r) => { g.fillStyle=color; g.beginPath(); g.arc(x,y,r,0,Math.PI*2); g.fill(); };
    const sea = g.createLinearGradient(0,p.shore,0,town.height);
    sea.addColorStop(0,'#3e9e9d'); sea.addColorStop(1,'#235a79');
    box(sea,0,p.shore,town.width,town.height-p.shore);
    for (let y=p.shore; y<town.height; y++) for (let x=0; x<town.width; x++) {
      const n = Math.sin(13*x+7*y+town.seed);
      if (n>.55) box('#b8f5f347',x+.16,y+n*.8,n*.72,.065);
    }
    box(navy,0,p.shore-.16,town.width,.16);
    const deck = ({x,y,w,h}) => {
      box('#163e51',x-.12,y,w+.24,h+.18);
      box('#bc9369',x,y,w,h);
      for (let j=0; j<h; j+=.5) box('#997353',x,y+j,w,.06);
      for (let j=1; j<=h; j+=3) for (const a of [x,x+w]) circle(navy,a,y+j-.27,.16);
    };
    p.piers.forEach((pier,i) => {
      deck(pier);
      if (beaconPier(p,pier)) deck(platform(pier));
      const cx = pier.x+2;
      box(navy,cx-.75,pier.y+.32,1.5,1.05);
      g.fillStyle=white; g.font='bold .82px monospace'; g.textAlign='center';
      g.fillText(String(i+1).padStart(2,'0'),cx,pier.y+1.12);
    });
    for (const s of p.ships) {
      g.save(); g.translate(s.x+s.w/2,s.y);
      g.beginPath();
      for (const [u,v] of hull) g.lineTo(u*s.w,v*s.h);
      g.closePath(); g.fillStyle='#bd9366'; g.fill(); g.strokeStyle=navy; g.lineWidth=.23; g.stroke();
      if (s.kind==='sailboat') {
        for (const v of [.28,.62]) {
          box(wood,-s.w*.45,s.h*v-.12,s.w*.9,.24);
          box(white,-s.w*.4,s.h*v+.08,s.w*.8,.64);
          circle(navy,0,s.h*v,.18);
        }
      } else {
        box(white,-s.w*.39,.76,s.w*.78,1.9);
        box(navy,-s.w*.31,2,s.w*.62,.35);
        circle(red,0,1.35,.37);
        if (s.kind==='freighter') for (let j=0; j<3; j++) for (let i=0;i<2;i++)
          box(colors[(s.color+i+j)%5],-1.5+i*1.55,3+j*s.h*.16,1.43,s.h*.15);
        else circle(navy,0,s.h*.62,.63);
      }
      g.restore();
    }
    for (const {x,y} of p.cranes) {
      box(navy,x,y,2,2); box(p.modern ? gold : wood,x+.14,y+.14,1.72,1.72);
      box(navy,x+.75,y-.6,.5,5); box(gold,x+.83,y-.54,.34,4.9);
      circle(navy,x+1,y+4.42,.21);
    }
    const {x,y} = p.lighthouse;
    [navy,white,red,white,gold].forEach((c,i) => circle(c,x+1,y+1,1.1-i*.21));
    g.restore();
  }

  function ship(k,geo,s,port) {
    const X = s.x+s.w/2, {y:z,w,h} = s, sails = s.kind==='sailboat', cargo = s.kind==='freighter';
    const top = cargo ? .82 : .36, paint = colors[s.color];
    const point = ([u,v],height,scale=1) => [X+u*w*scale,height,z+h*(.5+(v-.5)*scale)];
    const pole = (a,b,r=.026,c=navy) => k.tube('paint',c,a,b,r,r);
    for (let i=0; i<hull.length; i++) {
      const a = hull[i], b = hull[(i+1)%hull.length];
      const edge = (mat,c,y0,y1,t0,t1) => k.quad(mat,c,point(a,y0,t0),point(b,y0,t0),point(b,y1,t1),point(a,y1,t1));
      edge('paint',red,-.54,-.18,.85,.94);
      edge(sails ? 'planks' : 'paint',sails ? wood : paint,-.18,top-.1,.94,1);
      edge('paint',sails ? gold : white,top-.1,top,1,1);
      k.tri('planks','#e8c38c',point(a,top),point(b,top),[X,top,z+h/2]);
      pole(point(a,top),point(a,top+.29),.036);
      pole(point(a,top+.29),point(b,top+.29),.035,sails ? wood : white);
    }
    const pier = port.piers[s.pier], side = pier.x < s.x ? -1 : 1;
    for (const v of [.12,.72])
      pole([X+side*w*.5,top,z+h*v],[pier.x+2-side*2,.16,z+h*v+.38],.032,wood);
    if (sails) {
      for (const v of [.3,.63]) {
        const m = z+h*v, height = v<.5 ? 5.5 : 4.25;
        k.tube('timber',wood,[X,top,m],[X,height+.55,m],.11,.06);
        pole([X-w*.55,height,m],[X+w*.55,height,m],.07,wood);
        for (const side of [-1,1]) pole([X,height,m],[X+side*w*.47,top,m+.6]);
        // Billowing square sail, narrowing at the foot.
        const sail = (i,t) => [X+i*w*(.54-.12*t),height-2.45*t,m+.55*Math.sin(t*Math.PI)];
        for (let j=0;j<5;j++) k.quad('paint',j===1 && s.color%2 ? red : white,
          sail(-1,j/5),sail(1,j/5),sail(1,(j+1)/5),sail(-1,(j+1)/5));
        k.tri('paint',red,[X,height+.55,m],[X,height+.16,m],[X+.9,height+.35,m+.1]);
      }
      return;
    }

    const cabin = z+1.85, tall = cargo ? 1.72 : 1.22;
    k.box('paint',white,X,top,cabin,w*.73,tall,2.05);
    k.box('glass','#467180',X,top+tall-.52,cabin,w*.75,.42,2.08);
    for (let i=-1;i<=1;i++) k.box('paint',white,X+i*w*.22,top+tall-.53,cabin,.07,.5,2.13);
    k.box('paint',paint,X,top+tall,cabin,w*.83,.15,2.3);
    k.shape('paint',red,geo.barrel,X-.52,top+tall+.55,cabin-.3,.52,1,.52);
    k.shape('paint',navy,geo.barrel,X-.52,top+tall+1,cabin-.3,.55,.23,.55);
    pole([X+.45,top+tall,cabin],[X+.45,top+tall+1.4,cabin],.055,white);
    k.box('paint',white,X+.45,top+tall+1.05,cabin,.86,.06,.06);
    k.box('glow',gold,X+.45,top+tall+1.4,cabin,.12,.12,.12);
    if (cargo) {
      const length = (h*.78-3)/3;
      for (let i=0;i<3;i++) for (const j of [0,1])
        container(k,X-.77+j*1.54,top,z+3+(i+.5)*length,1.48,length-.08,colors[(s.color+i+j)%5]);
    } else {
      k.shape('paint',navy,geo.barrel,X,top+.18,z+h*.62,1.25,.36,1.25);
      for (let j=0; j<3; j++) for (const side of [-1,1])
        k.shape('paint',navy,geo.leaves,X+side*w*.5,0,z+h*(.22+.2*j),.36,.54,.54);
    }
  }

  // Dockside derrick with counterweight, pulley cable and suspended hook.
  function crane(k,geo,x,z,modern) {
    const mat = modern ? 'paint' : 'timber', paint = modern ? gold : '#c79155';
    const beam = (a,b,r,c=paint) => k.tube(mat,c,a,b,r,r);
    k.box('stone','#bdb19b',x,0,z,2,.38,2);
    for (const a of [-1,1]) for (const b of [-1,1])
      beam([x+a*.77,.36,z+b*.77],[x+a*.38,3,z+b*.38],.12);
    k.box('paint',navy,x,2.95,z,1.78,.25,1.86);
    k.box(mat,paint,x,3.2,z-.66,1.5,1,1.48);
    if (modern) {
      k.box('glass','#386479',x,3.55,z+.29,1.21,.68,.59);
      k.box('paint',paint,x,4.22,z+.29,1.34,.12,.72);
    }
    for (const s of [-1,1]) {
      beam([x+s*.48,3.2,z],[x+s*.09,6.38,z+5.8],.09);
      beam([x+s*.48,3.2,z],[x,6.25,z-.2],.075);
    }
    beam([x,4.26,z],[x,6.38,z+5.8],.09);
    for (let i=1;i<=5;i++) {
      const t=i/6;
      for (const s of [-1,1])
        beam([x+s*(.48-.39*t),3.2+3.18*t,z+5.8*t],[x,4.26+2.12*t,z+5.8*t],.052);
    }
    beam([x,6.25,z-.2],[x,6.38,z+5.8],.035,navy);
    beam([x,6.38,z+5.8],[x,3.82,z+5.8],.036,navy);
    k.box('paint',paint,x,3.52,z+5.8,.27,.34,.25);
    k.shape('paint',navy,geo.barrel,x,3.46,z+5.8,.19,.21,.19);
  }

  function lighthouse(k,geo,x,z,modern) {
    const stripe = modern ? red : '#ac6137';
    for (let i=0;i<5;i++) {
      k.tube(modern ? 'paint' : 'stone',i%2 ? stripe : white,[x,i,z],[x,i+1,z],1.02-i*.085,.935-i*.085);
      if (i%2===0) k.box('glass',navy,x,i+.32,z+.96-i*.085,.23,.43,.12);
    }
    k.shape('paint',navy,geo.barrel,x,5.1,z,1.95,.23,1.95);
    k.shape('glow',k.night ? '#ffbf43' : '#ffea9e',geo.barrel,x,5.74,z,.99,1.12,.99);
    for (let i=0;i<8;i++) {
      const a=i*Math.PI/4;
      k.box('paint',navy,x+.55*Math.cos(a),5.2,z+.55*Math.sin(a),.076,1.1,.076);
    }
    k.shape('paint',stripe,geo.cone,x,6.76,z,1.83,1.04,1.83);
    k.box('metal',navy,x,7.2,z,.08,.65,.08);
  }

  function warehouse(k,town,b,i,bendy) {
    const {x,y:z,w,h} = b, X=x+w/2, Z=z+h/2, front=z+h, top=2.55;
    const modern = (town.harbor || town.industrial).modern, trim = colors[i%5], side = modern ? 'corrugated' : 'planks';
    if (bendy) k.warp = wonky.warpFor(town,b,i,top, +bendy);
    k.box(side,modern ? '#ccc8b4' : '#be9362',X,0,Z,w,top,h);
    for (const s of [-1,1]) {
      const edge = X+s*(w/2+.18);
      k.quad(modern ? 'corrugated' : 'slate',modern ? '#657581' : '#948779',
        [X,top+1,z-.22],[X,top+1,front+.22],[edge,top,front+.22],[edge,top,z-.22]);
      k.tri('paint',trim,[x,top,Z+s*h/2],[x+w,top,Z+s*h/2],[X,top+1,Z+s*h/2]);
      k.box('paint',trim,edge,top-.13,Z,.13,.17,h+.46);
      for (let j=1;j<h;j+=2) k.box('glass','#6c8e97',X+s*w/2,1.54,z+j,.06,.62,1.49);
    }
    const bays = w >= 11 ? 3 : 1;
    for (let j=0;j<bays;j++) {
      const u = x+(j+.5)*w/bays;
      k.box('paint',trim,u,0,front,3.2,2.14,.14);
      k.box(side,modern ? '#97aaa8' : '#866244',u,0,front+.09,2.86,1.98,.09);
      for (let a=0;a<5;a++) k.box('paint',navy,u,a*.38,front+.15,2.86,.032,.04);
    }
    k.box('paint',white,X,2.26,front+.08,w-.34,.13,.13);
    k.warp=null;
  }

  const markers = new Map();
  function number(k,i,x,z) {
    if (!markers.has(i)) {
      const canvas = Object.assign(document.createElement('canvas'),{width:192,height:128});
      const g = canvas.getContext('2d');
      g.fillStyle=navy; g.fillRect(0,0,192,128);
      g.strokeStyle=white; g.lineWidth=5; g.strokeRect(5,5,182,118);
      g.fillStyle=white; g.font='bold 108px monospace'; g.textAlign='center';
      g.fillText(String(i+1).padStart(2,'0'),96,103);
      markers.set(i,canvas);
    }
    k.panel('berth:'+i,markers.get(i),(u,v) => [x+(u-.5)*1.5,.045,z+1.42-v],true);
  }

  function draw(k,geo,town) {
    const p = town.harbor;
    sea(k,town);
    function deck({x,y,w,h}) {
      k.box('timber',wood,x+w/2,-.24,y+h/2,w,.22,h);
      for (let i=0;i<h*2;i++)
        k.box('planks',i%3 ? '#d7b07e' : '#c29a70',x+w/2,-.025,y+i*.5+.25,w,.055,.49);
      for (const u of [x,x+w]) {
        k.box('timber','#795235',u,-.16,y+h/2,.14,.22,h);
        for (let i=1;i<=h;i+=3) {
          const v = y+i-.27;
          k.shape('timber','#826043',geo.barrel,u,-.31,v,.28,1.27,.28);
          k.shape('paint',navy,geo.barrel,u,.27,v,.31,.12,.31);
          k.shape('paint',white,geo.barrel,u,.16,v,.29,.065,.29);
        }
      }
    }
    k.box('stone','#bfbaaa',town.width/2,-.55,p.shore,town.width,.55,.26);
    for (const [i,pier] of p.piers.entries()) {
      number(k,i,pier.x+2,pier.y);
      if (beaconPier(p,pier)) {
        deck({ ...pier, h:pier.h-5 });
        deck(platform(pier));
      } else deck(pier);
    }
    // Quay edge mooring posts and loading lines, clear of the gangways.
    for (let x=1; x<town.width; x+=2) {
      if (town.tiles[p.shore][x] !== T.WATER) continue;
      if (p.modern) k.box('paint',gold,x+.5,.019,p.shore-.28,1.5,.012,.1);
      if (x%4===1) {
        k.shape('paint',navy,geo.barrel,x+.5,.18,p.shore-.16,.23,.38,.23);
        k.shape('paint',gold,geo.barrel,x+.5,.38,p.shore-.16,.35,.1,.35);
      }
    }
    if (p.modern) for (let x=1; x<town.width; x+=3)
      k.box('paint',white,x,.025,p.road+1.5,1.65,.01,.085);
    lighthouse(k,geo,p.lighthouse.x+1,p.lighthouse.y+1,p.modern);
    for (const v of p.ships) ship(k,geo,v,p);
    for (const c of p.cranes) crane(k,geo,c.x+1,c.y+1,p.modern);
  }
  return { draw, map, warehouse };
})();

// Compound details shared by the flat map and the merged 3D scene.
const military = (() => {
  const olive = '#646d43', dark = '#303c33', sand = '#c9b07c', cream = '#fff3d0', gold = '#ffc44a';
  const art = new Map();
  function image(key, w, h, draw) {
    if (!art.has(key)) {
      const canvas = Object.assign(document.createElement('canvas'), { width:w, height:h });
      draw(canvas.getContext('2d'));
      art.set(key, canvas);
    }
    return art.get(key);
  }
  function disc(g, x, y, r, colour) {
    g.fillStyle = colour;
    g.beginPath(); g.arc(x,y,r,0,2*Math.PI); g.fill();
  }
  function pad() {
    return image('pad',512,512,g => {
      g.fillStyle = '#505b59'; g.fillRect(0,0,512,512);
      g.strokeStyle = '#394442'; g.lineWidth = 2;
      for (let i = 0; i < 512; i+=128) {
        g.strokeRect(i,0,128,512); g.strokeRect(0,i,512,128);
      }
      g.strokeStyle = gold; g.lineWidth = 12; g.strokeRect(16,16,480,480);
      g.beginPath(); g.arc(256,256,189,0,2*Math.PI); g.stroke();
      g.fillStyle = cream;
      for (const x of [168,300]) g.fillRect(x,152,44,208);
      g.fillRect(212,234,88,44);
      for (let i = 0; i < 4; i++) {
        g.fillRect(248,36,16,56);
        g.translate(512,0); g.rotate(Math.PI/2);
      }
    });
  }
  function target() {
    return image('target',128,128,g => {
      g.fillStyle = '#433a2d'; g.fillRect(0,0,128,128);
      [cream,'#bf4534',cream,'#bf4534',gold].forEach((c,i) => disc(g,64,64,60-i*12,c));
    });
  }

  function map(g, town, S) {
    const f = town.military, { range, yard, helipad } = f;
    const terrain = militaryTerrain.styles[town.terrain];
    g.save();
    g.scale(S,S);
    const box = (c,x,y,w,h) => { g.fillStyle = c; g.fillRect(x,y,w,h); };
    const label = (p, y, text) => {
      const x = p.x + p.w/2;
      g.font = 'bold .82px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
      const width = Math.min(p.w+.6,g.measureText(text).width+.7);
      box('#22312be8',x-width/2,y-.59,width,1.18);
      g.fillStyle = cream; g.fillText(text,x,y,width-.36);
    };
    town.tiles.forEach((row,y) => row.forEach((t,x) => {
      if (town.setting === 'camp' && t === T.ROAD) box(terrain?.road || '#a98d66',x,y,1,1);
      if (t === T.FENCE) {
        box('#61734f',x,y,1,1);
        const side = row[x-1] !== T.FENCE && row[x+1] !== T.FENCE;
        box('#c3c7b1',x+(side ? .42 : 0),y+(side?0:.42),side ? .16 : 1,side?1:.16);
        box(dark,x+.34,y+.34,.32,.32);
      } else if (t === T.RAMPART) {
        box(dark,x,y,1,1);
        box(f.perimeter === 'palisade' ? '#ae8050' : '#b4b4a7',x+.05,y+.05,.9,.9);
      } else if (t === T.COVER && f.perimeter === 'sandbags') {
        box('#56442b',x,y,1,1);
        for (const d of [.05,.52]) box(sand,x+.05,y+d,.9,.4);
      }
    }));
    const lot = (p,colour) => {
      for (let y = p.y; y < p.y+p.h; y++) for (let x = p.x; x < p.x+p.w; x++)
        if (![T.CRATER,T.RUBBLE].includes(town.tiles[y][x])) box(colour,x,y,1,1);
    };
    lot(range,'#b99c6a');
    for (const [x,y] of f.targets) {
      box('#f6dfa4',x+.45,y,.1,range.h-2);
      g.drawImage(target(),x-.1,y-.1,1.2,1.2);
    }
    box(cream,range.x,range.y+range.h-1,range.w,.12);
    label(range,range.y+range.h-.4,range.name);
    if (helipad) g.drawImage(pad(),helipad.x,helipad.y,helipad.w,helipad.h);
    lot(yard,f.motor && town.setting === 'base' ? '#777d77' : '#b09a70');
    for (const {x,y,name} of f.vehicles) {
      const tank = name === 'tank' || name === 'abrams' || name === 'bradley';
      box(dark,x-.28,y-1,1.56,3);
      box(olive,x-.04,y-.9,1.08,2.8);
      if (tank) {
        disc(g,x+.5,y+.35,.62,'#a5a36e');
        box('#333c2b',x+.38,y+.48,.24,1.88);
      } else {
        box(sand,x+.04,y-.8,.92,1.48);
        box(f.motor ? '#a6c5bc' : '#815c39',x+.03,y+.93,.94,.43);
      }
    }
    for (const [x,y] of f.crates) {
      box('#654525',x,y,1,1); box('#cea86e',x+.12,y+.12,.76,.76);
      box('#674f36',x+.43,y,.14,1);
    }
    label(yard,yard.y+yard.h-.5,yard.name);
    for (const b of town.buildings) if (!b.gone) {
      if (!b.ruined && b.kind === 'tent') {
        box(terrain?.tents[0] || olive,b.x+.1,b.y+.1,b.w/2-.1,b.h-.2);
        box(terrain?.tents[1] || '#a49c61',b.x+b.w/2,b.y+.1,b.w/2-.1,b.h-.2);
        box(sand,b.x+b.w/2-.07,b.y,.14,b.h);
        box(gold,b.door[0],b.door[1],1,1);
      }
      label(b,b.y+b.h/2,b.name);
    }
    for (const s of [-2,2]) {
      const [x,y] = f.gate;
      box(dark,x+s,y,1,1);
      box(gold,x+s+.15,y+.15,.7,.7);
    }
    g.restore();
  }

  function sign(k, name, x,y,z,w,h) {
    const face = image('sign:'+name,512,96,g => {
      g.fillStyle = dark; g.fillRect(0,0,512,96);
      g.strokeStyle = sand; g.lineWidth = 4; g.strokeRect(6,6,500,84);
      g.fillStyle = cream; g.textAlign = 'center'; g.font = '900 60px monospace';
      g.fillText(name.toUpperCase(),256,69,474);
    });
    k.panel('military:'+name, face, (u,v) => [x+(u-.5)*w,y+v*h,z]);
  }

  function building(k, town, b, index, bendy) {
    const {x,y:z,w,h:d,kind,name,floors} = b, X = x+w/2, Z = z+d/2, front = z+d, door = b.door[0]+.5;
    const tent = kind === 'tent', booth = kind === 'gatehouse', motor = town.military.motor;
    const era = baseEra(town.era), future = era === 'future', japan = era === 'japan';
    const top = tent ? 1.24 : floors*1.52, peak = top + (tent ? 1.08 : .78);
    const trim = future ? '#5bdcd6' : japan ? '#a63220' : dark;
    const wall = motor ? (future ? 'composite' : 'concrete') : 'planks';
    const terrain = militaryTerrain.styles[town.terrain];
    const canvas = terrain ? terrain.tents[index%2] : index%2 ? '#888958' : '#b4a271';
    if (bendy) k.warp = wonky.warpFor(town,b,index,top, +bendy);
    k.box(tent ? 'paint' : wall,tent ? canvas : motor ? '#d3d2b8' : '#d8b080',X,0,Z,w,top,d);
    k.box('paint',trim,X,.02,Z,w+.04,.16,d+.04);
    if (tent || (!booth && kind !== 'hq') || !motor) {
      const roof = tent ? 'paint' : japan ? 'tile' : motor ? 'corrugated' : 'slate';
      const colour = tent ? canvas : future ? '#689da2' : motor ? terrain?.roof || '#8b9876' : '#747b81';
      const a = z-.14, c = front+.14;
      for (const side of [-1,1]) {
        const edge = X + side*(w/2+.16);
        k.quad(roof,colour,[X,peak,a],[X,peak,c],[edge,top,c],[edge,top,a]);
        for (const end of [z,front]) k.tri(roof,colour,[X,peak,end],[edge,top,end],[X,top,end]);
        k.box('paint',trim,edge,top-.08,Z,.08,.12,d+.32);
        if (tent) for (let i = 0; i < 3; i++) {
          const p = z+.22+i*(d-.44)/2;
          k.tube('paint',dark,[X,peak+.02,p],[edge,top,p],.025,.025);
          k.tube('paint',cream,[edge,top,p],[edge+side*.28,.02,p],.016,.016);
          k.box('timber',dark,edge+side*.28,0,p,.07,.21,.07);
        }
      }
      k.box('paint',trim,X,peak-.06,Z,.1,.1,d+.32);
    } else {
      k.box('metal','#969e94',X,top,Z,w+.44,.16,d+.44);
      k.box('paint',trim,X,top-.15,Z,w+.48,.16,d+.48);
      if (booth) k.box('glow','#ff4c27',X,top+.16,Z,.2,.22,.2);
      else for (let i=0;i<3;i++) k.box('metal','#979b90',x+1+i,top+.16,z+1,.72,.46,.9);
    }
    for (const side of [-1,1]) {
      for (let i=0; i<floors; i++) {
        const base = i*1.52+.5;
        for (let u=1; u<w; u+=1.5) {
          if (side === 1 && !i && Math.abs(x+u-door)<1.06) continue;
          k.box(tent ? 'paint' : 'glass',tent ? dark : '#67929d',x+u,base,Z+side*d/2,.87,.55,.065);
          k.box('paint',trim,x+u,base+.54,Z+side*(d/2+.02),1,.075,.12);
        }
        for (let v=1; v<d; v+=1.5)
          k.box(tent ? 'paint' : 'glass',tent ? dark : '#67929d',X+side*w/2,base,z+v,.065,.55,booth ? 1.38 : .82);
      }
    }
    k.box('paint',trim,door,0,front,1.07,1.14,.1);
    if (tent) {
      for (const side of [-1,1])
        k.tri('paint',sand,[door,1.16,front+.06],[door+side*.59,1.16,front+.06],[door+side*.59,0,front+.06]);
    } else {
      k.box('boards','#ad9668',door,.03,front+.06,.9,1,.05);
      k.box('paint',gold,door+.32,.48,front+.1,.08,.06,.05);
    }
    if (motor && name === 'Workshop') {
      // Ribbed roller shutters either side of the personnel door.
      for (const bay of [x+1.6, x+w-1.6]) {
        k.box('paint',trim,bay,0,front+.1,2.26,1.42,.12);
        for (let i=0; i<9; i++) k.box('metal','#a4aaa3',bay,i*.14,front+.18,2,.124,.06);
      }
    }
    if (motor && name === 'Infirmary') {
      k.box('paint','#197260',X,top+.02,front+.04,.65,.65,.05);
      for (const width of [.12,.48]) k.box('paint',cream,X,top+.325-width/2,front+.08,.6-width,width,.04);
    }
    if (name === 'Signals') {
      const mast = x+1;
      k.box('metal',dark,mast,top,Z,.1,2.95,.1);
      for (const h of [1.68,2.12,2.56]) k.box('metal',cream,mast,top+h,Z,1.28,.05,.05);
      k.box('glow','#ff4432',mast,top+2.95,Z,.12,.12,.12);
    }
    if (booth && motor) k.box('paint',gold,X,.32,Z,w+.07,.11,d+.07);
    sign(k,name,door,1.14,front+.16,1.84,.34);
    if (kind === 'hq' || name === 'Command') {
      const pole = x+w-.42, high = peak+1.42;
      k.box('metal',cream,pole,top,z+.5,.06,high-top,.06);
      k.box('paint',japan ? '#c43732' : '#ce8026',pole-.8,high-.8,z+.5,1.6,.8,.04);
      k.box('paint',cream,pole-.8,high-.49,z+.5,1.61,.18,.05);
      if (motor) for (const s of [-1,1])
        k.tube('metal',dark,[X,top,Z],[X+s*.35,peak+1.4,Z],.04,.015);
    }
    k.warp = null;
  }

  function fence(k, X, Z, dx, dz) {
    const mesh = image('mesh',128,128,g => {
      g.strokeStyle = '#798177'; g.lineWidth = 2;
      for (let i=-128;i<=128;i+=18) {
        g.beginPath(); g.moveTo(i,0); g.lineTo(i+128,128);
        g.moveTo(i,128); g.lineTo(i+128,0); g.stroke();
      }
    });
    for (const side of [1,-1]) k.panel('chainlink',mesh,(u,v) => {
      const t = side===1 ? u : 1-u;
      return [X+dx*t,.04+v*1.1,Z+dz*t];
    });
    k.box('metal','#9ea59a',X+dx*.5,1.12,Z+dz*.5,dx||.04,.045,dz||.04);
  }
  function barrier(k, geo, town, x,y,t) {
    const f = town.military, X = x+.5, Z = y+.5;
    const horizontal = y===f.y0 || y===f.y1 || (x!==f.x0 && x!==f.x1);
    if (t === T.FENCE && f.perimeter === 'concrete') {
      k.box('metal','#9da094',X,0,Z,.06,1.26,.06);
      if (town.tiles[y][x+1]===t) fence(k,X,Z,1,0);
      if (town.tiles[y+1]?.[x]===t) fence(k,X,Z,0,1);
    } else if (t === T.COVER) {
      for (let i=0; i<4; i++) for (const j of [-.25,.25]) {
        const off = j + (i%2 ? .09 : -.04);
        k.shape('paint',i%2 ? sand : '#ad9462',geo.leaves,X+(horizontal ? off : 0),.09+i*.155,Z+(horizontal ? 0 : off),
          horizontal ? .64 : .51,.23,horizontal ? .51 : .64);
      }
    } else if (t === T.FENCE || f.perimeter === 'palisade') {
      const h = t === T.FENCE ? 1 : 2;
      for (const j of [-.33,0,.33]) {
        const a = X+(horizontal ? j : 0), b = Z+(horizontal ? 0 : j);
        k.shape('timber','#b28655',geo.barrel,a,h/2,b,.34,h,.34);
        k.shape('timber','#d2ad76',geo.cone,a,h+.13,b,.34,.26,.34);
      }
    } else {
      const modern = f.perimeter==='concrete';
      const corner = (x===f.x0 || x===f.x1) && (y===f.y0 || y===f.y1);
      k.box(modern ? 'concrete' : 'stone','#cccac0',X,0,Z,1,1.68,1);
      k.box('paint','#797f77',X,1.68,Z,1.04,.1,1.04);
      if (corner) {
        k.box('paint',dark,X,1.78,Z,1.6,.38,1.6);
        k.box('glass','#6e98aa',X,2.16,Z,1.5,.66,1.5);
        k.shape(modern ? 'corrugated' : 'slate','#888e78',geo.spire,X,3.17,Z,2,.7,2);
      } else if ((x+y)%3===0) k.box(modern ? 'concrete' : 'stone','#a9aaa0',X,0,Z,
        horizontal ? .26 : 1.1,1.86,horizontal ? 1.1 : .26);
    }
  }

  // Rounded cast turret and exposed tracks for mid-century maps.
  function tank(k, geo, x,z) {
    for (const s of [-1,1]) {
      const a = x+s*.56;
      k.box('paint','#26292a',a,.04,z,.34,.47,2.7);
      k.box('paint',olive,a,.5,z,.42,.1,2.8);
      for (let i=-2; i<=2; i++)
        k.shape('paint','#848461',geo.leaves,a+s*.16,.26,z+i*.51,.09,.43,.43);
      for (let i=0; i<3; i++) k.box('metal','#646453',a,.09+i*.15,z+1.36,.34,.04,.04);
    }
    k.box('paint',olive,x,.29,z,1.08,.47,2.55);
    k.shape('paint','#7a8153',geo.dome,x,.74,z-.12,1.3,.93,1.55);
    k.shape('paint',dark,geo.barrel,x-.14,1.18,z-.2,.49,.1,.49);
    k.tube('paint',olive,[x,.96,z+.25],[x,.96,z+2.02],.095,.064);
    k.box('paint',dark,x,.89,z+2.02,.15,.15,.21);
    k.tube('metal',dark,[x+.39,.82,z-.46],[x+.42,1.68,z-.67],.019,.01);
  }

  // Six-wheel supply truck with a canvas tilt, cab and a split windscreen.
  function truck(k, geo, x,z,paint=olive,canvas='#a09567') {
    const box = (c,dx,y,dz,w,h,d) => k.box('paint',c,x+dx,y,z+dz,w,h,d);
    box(dark,0,.24,0,1.05,.22,3.1);
    box(paint,0,.45,-.55,1.1,.4,2);
    box(canvas,0,.84,-.55,1.1,.53,2);
    for (const s of [-1,1]) {
      for (const v of [-1.15,-.55,1.02]) {
        const wheel = (p,r,c) => k.tube('paint',c,[x+s*.43,.28,z+v],[x+s*p,.28,z+v],r,r);
        wheel(.61,.28,'#252829'); wheel(.625,.13,paint);
        k.shape('paint','#252829',geo.leaves,x+s*.59,.28,z+v,.055,.57,.57);
        k.shape('paint',paint,geo.leaves,x+s*.62,.28,z+v,.05,.27,.27);
      }
      for (const v of [-1.45,-.91,-.26,.38]) box(paint,s*.55,.63,v,.04,.74,.045);
      box(cream,s*.37,.56,1.53,.18,.12,.05);
    }
    box(paint,0,.46,1,1.04,.38,1.04);
    k.box('glass','#5e8896',x,.84,z+.82,1,.38,.7);
    box(paint,0,.84,1.175,.05,.38,.04);
    box(paint,0,1.22,.82,1.1,.09,.82);
    box(dark,0,.48,1.52,.44,.28,.06);
  }

  function draw(k,geo,town,parked,bodies) {
    const f = town.military, { range, helipad, gate } = f;
    const X = gate[0]+.5, Z = gate[1]+.5, base = town.setting==='base';
    if (helipad) {
      const { x,y,w,h } = helipad;
      k.panel('helipad',pad(),(u,v) => [x+u*w,.045,y+(1-v)*h],true);
      for (const a of [x+.2,x+w-.2]) for (const b of [y+.2,y+h-.2])
        k.box('glow',gold,a,.05,b,.14,.08,.14);
    }
    for (const [x,y] of f.targets) {
      k.box('timber','#805937',x+.5,0,y+.5,.1,1.1,.1);
      k.panel('bullseye',target(),(u,v) => [x+.1+u*.8,.47+v*.8,y+.58]);
      k.box('paint','#473526',x+.5,.46,y+.51,.83,.83,.12);
      k.box('paint',cream,x+.5,.025,y+range.h/2-.5,.046,.015,range.h-2);
    }
    k.box('paint',gold,range.x+range.w/2,.025,range.y+range.h-1,range.w,.02,.1);
    for (const [x,y] of f.crates) {
      k.box('planks','#caa776',x+.5,0,y+.5,.88,.73,.88);
      for (const dx of [.23,.77]) k.box('paint',dark,x+dx,0,y+.5,.07,.75,.9);
    }
    for (const v of f.vehicles) {
      const x = v.x+.5, z = v.y+.5;
      if (v.name === 'tank') {
        tank(k,geo,x,z);
        bodies.push([x-.76,z-1.4,x+.76,z+1.4]);
      } else if (v.name === 'truck') {
        truck(k,geo,x,z);
        bodies.push([x-.63,z-1.55,x+.63,z+1.55]);
      } else parked.push({ name:v.name,x,z,y:.02,turn:-Math.PI/2 });
      if (base && f.motor) for (const s of [-1,1]) k.box('paint',cream,x+s*1.25,.025,z,.06,.01,4.5);
    }
    // Keep the gate open for the road and the walk camera.
    for (const s of [-1,1]) {
      k.box('timber',dark,X+2*s,0,Z,.3,2.68,.3);
      k.box('glow',gold,X+2*s,2.68,Z,.2,.19,.2);
      if (f.motor) for (let i=0; i<9; i++)
        k.box('paint',i%2 ? cream : '#bb4530',X+1.69*s,i*.25,Z+.4,.11,.25,.11);
    }
    k.box('paint',dark,X,2.02,Z,4.25,.64,.28);
    sign(k,base ? 'Main gate' : f.motor ? 'FOB' : 'Camp',X,2.05,Z+.15,3.6,.58);
  }
  const models = fort => [...new Set(fort.vehicles.map(v => v.name).filter(n => n !== 'truck' && n !== 'tank'))];
  return { map, draw, building, barrier, models, truck };
})();

// Painted surfaces are shared by the map and the 3D ground. Local x runs down the long side.
const sports = (() => {
  const cache = new Map(), white = '#fff8da', margin = 0.32;
  function surface(kind, era) {
    const key = kind + (kind === 'basketball' ? era : '');
    if (cache.has(key)) return cache.get(key);
    const canvas = document.createElement('canvas'), g = canvas.getContext('2d');
    const court = kind === 'basketball';
    canvas.width = 1024; canvas.height = court ? 576 : 1024;
    g.lineWidth = 6; g.strokeStyle = white;
    function line(...points) {
      g.beginPath();
      for (const [x,y] of points) g.lineTo(x,y);
      g.stroke();
    }
    function circle(x,y,r,col,start = 0,end = 2*Math.PI) {
      g.beginPath(); if (col && end < Math.PI*2) g.moveTo(x,y); g.arc(x,y,r,start,end);
      if (col) { g.fillStyle = col; g.fill(); } else g.stroke();
    }
    if (court) {
      const retro = era === 'nineties';
      g.fillStyle = retro ? '#267461' : '#295653'; g.fillRect(0,0,1024,576);
      g.fillStyle = retro ? '#b66547' : '#407ab1'; g.fillRect(48,43,928,490);
      g.strokeRect(48,43,928,490);
      line([512,43],[512,533]);
      circle(512,288,62,retro ? '#267461' : '#193e67'); circle(512,288,62);
      for (let i = 0; i < 2; i++) {
        g.fillStyle = retro ? '#267461' : '#193e67'; g.fillRect(48,207,182,162);
        g.strokeRect(48,207,182,162); circle(230,288,57);
        circle(106,288,213,null,-Math.PI/2,Math.PI/2);
        for (const y of [75,501]) line([48,y],[106,y]);
        for (const y of [196,380]) for (const x of [93,128,163,198]) g.fillRect(x,y,6,8);
        g.translate(1024,576); g.scale(-1,-1);
      }
    } else {
      for (let i = 0; i < 16; i++) {
        g.fillStyle = i%2 ? '#5b9148' : '#67994d';
        g.fillRect(i*64,0,64,1024);
      }
      // Home plate at bottom left, foul lines through first and third.
      g.translate(128,896); g.scale(1,-1);
      circle(0,0,578,'#c18555',0,Math.PI/2);
      g.fillStyle = '#c18555'; g.fillRect(0,0,410,410);
      g.fillStyle = '#639445'; g.fillRect(39,39,314,314);
      circle(196,196,55,'#c18555'); circle(0,0,80,'#c18555');
      line([0,868],[0,0],[868,0]);
      g.fillStyle = white;
      for (const [x,y] of [[392,0],[392,392],[0,392]]) g.fillRect(x-14,y-14,28,28);
      g.fillRect(180,192,32,8); g.fillRect(-12,-12,24,24);
      for (const s of [-1,1]) {
        g.save(); g.rotate(-Math.PI/4);
        g.strokeRect(s*35-12,-26,24,52); g.restore();
      }
    }
    // Fine grain softens the transition to the scanned grass and pavement around the park.
    const image = g.getImageData(0,0,canvas.width,canvas.height);
    let seed = 711;
    for (let i = 0; i < image.data.length; i += 4) {
      seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
      const delta = ((seed >>> 24)-128) * (court ? 0.08 : 0.22);
      for (let j = 0; j < 3; j++) image.data[i+j] += delta;
    }
    g.putImageData(image,0,0);
    cache.set(key, canvas);
    return canvas;
  }

  function draw(k, p, era, bodies) {
    const flip = p.h > p.w, w = Math.max(p.w,p.h) - margin*2, h = Math.min(p.w,p.h) - margin*2;
    const x0 = p.x + margin, z0 = p.y + margin;
    const at = (u,y,v) => flip ? [x0 + h - v, y, z0 + u] : [x0 + u, y, z0 + v];
    const box = (col,x,y,z,a,b,c) => k.box('paint', col, ...at(x,y,z), flip ? c : a, b, flip ? a : c);
    const rod = (col,a,b,r) => k.tube('paint',col,at(...a),at(...b),r,r);
    const block = (u,v,r) => {
      const [x,,z] = at(u,0,v);
      bodies.push([x-r,z-r,x+r,z+r]);
    };
    const art = surface(p.kind, era);
    k.panel('park:' + p.kind + era, art, (s,t) => at(w*s,0.023,h*(1-t)), true);
    const steel = '#526268';
    if (p.kind === 'basketball') {
      const z = h/2;
      for (const side of [1,-1]) {
        const post = side === 1 ? 0.16 : w-0.16, board = post + 0.42*side, hoop = board + 0.16*side;
        block(post,z,0.09);
        box(steel,post,0,z,0.09,1.58,0.09);
        box('#1c3954',post,0,z,0.15,0.75,0.15);
        box(steel,post+0.21*side,1.5,z,0.42,0.085,0.085);
        box(white,board,1.31,z,0.055,0.53,0.86);
        for (const s of [-1,1]) {
          box('#b3371d',board+side*0.03,1.39,z+s*0.15,0.014,0.22,0.022);
          box('#b3371d',board+side*0.03,1.49+s*0.11,z,0.014,0.022,0.32);
        }
        const ring = (i,y,r) => [hoop+r*Math.cos(i*Math.PI/8),y,z+r*Math.sin(i*Math.PI/8)];
        for (let i = 0; i < 16; i++) {
          rod('#ff4b17',ring(i,1.365,0.125),ring(i+1,1.365,0.125),0.014);
          if (i%2 === 0) for (const s of [-1,1]) rod(white,ring(i,1.36,0.12),ring(i+s,1.18,0.08),0.005);
        }
      }
    } else {
      const home = w/8, base = w*392/1024;
      for (const [x,y] of [[0,0],[base,0],[base,base],[0,base]])
        box(white,home+x,0.025,h-home-y,w*0.027,0.035,w*0.027);
      // Three sections of mesh behind home plate, open to the field on both sides.
      const reach = home + 1.05;
      const posts = [[0.16,h-reach],[0.16,h-0.67],[0.67,h-0.16],[reach,h-0.16]];
      for (const [x,z] of posts) { box(steel,x,0,z,0.07,1.85,0.07); block(x,z,0.05); }
      for (let j = 1; j < posts.length; j++) {
        const [x,z] = posts[j-1], [a,b] = posts[j];
        bodies.push([x0+x-0.025,z0+b-0.025,x0+a+0.025,z0+z+0.025]);
        for (let i = 0; i <= 12; i++) {
          rod(steel,[x,0.06+i*0.148,z],[a,0.06+i*0.148,b],i%12 ? 0.006 : 0.026);
          if (i) rod(steel,[x+(a-x)*i/12,0.06,z+(b-z)*i/12],[x+(a-x)*i/12,1.84,z+(b-z)*i/12],0.006);
        }
      }
    }
  }
  function map(ctx,p,era,size) {
    ctx.save(); ctx.translate(p.x*size,p.y*size);
    if (p.h > p.w) { ctx.translate(p.w*size,0); ctx.rotate(Math.PI/2); }
    ctx.drawImage(surface(p.kind,era),margin*size,margin*size,
      (Math.max(p.w,p.h)-2*margin)*size,(Math.min(p.w,p.h)-2*margin)*size);
    ctx.restore();
  }
  return { draw, map };
})();

// Main Street's outdoor attractions share lot coordinates, fencing and illuminated signs.
const outdoorLots = (() => {
  const { cream, red, ink, brass } = shopArt;
  // An outdoor lot. Depth runs back from the street, independent of the lot's storey count.
  function draw(k, geo, front, depth, name, park) {
    const { len, at, flip } = front, mid = len / 2;
    const point = (u, y, d) => { const [x, z] = at(u, -d); return [x, y, z]; };
    const [x, z] = at(mid, 0), [ox, oz] = at(mid, 1), facing = oz - z - (ox - x);
    const panel = (key, art, u, y, w, h, d, back = false) =>
      k.panel(key, art, (s, t) => point(u + (back ? -1 : 1) * facing * (s - 0.5) * w, y + t * h, d));
    const box = (col, u, y, d, w, h, thick, mat = 'paint') => {
      const [x, z] = at(u, -d);
      k.box(mat, col, x, y, z, flip ? thick : w, h, flip ? w : thick);
    };
    const rod = (col, a, b, r) => k.tube('paint', col, point(...a), point(...b), r, r);
    const bulb = (u, y, d) => box('#ffe071', u, y - 0.042, d, 0.084, 0.084, 0.084, 'glow');
    const lot = { k, geo, front, depth, name, point, box, rod, panel, bulb };
    if (shopArt.designs[name][1] === 'drivein') driveIn(lot, park);
    else fairground(lot);
  }

  function fairground({ k, geo, front, depth, name, point, box, rod, panel, bulb }) {
    const { len } = front, mid = len / 2;
    box('#efd1ad', mid, 0, depth / 2, len, 0.055, depth, 'c_pave');

    // Set the paired A-frames outside the moving parts. Leave room for the lowest car.
    const radius = Math.min(2.55, (len - 0.86) / 2), cy = radius + 0.83, centre = depth * 0.56;
    const rim = (j, d, r = radius) => [mid + Math.sin(j * Math.PI/12) * r, cy + Math.cos(j * Math.PI/12) * r, d];
    for (const side of [-1, 1]) {
      const d = centre + side * 0.29;
      for (const s of [-1, 1]) {
        const u = mid + s * radius * 0.68;
        box('#b4a698', u, 0.055, centre + side * 0.66, 0.5, 0.17, 0.42);
        rod(red, [u, 0.19, centre + side * 0.66], [mid, cy, centre + side * 0.47], 0.11);
      }
      for (let j = 0; j < 24; j++) {
        rod(brass, rim(j, d), rim(j + 1, d), 0.049);
        if (j % 2 === 0) {
          rod(red, [mid, cy, d], rim(j, d), 0.037);
          for (const r of [0.44, 0.72]) bulb(...rim(j, d + side * 0.04, r * radius));
        }
        bulb(...rim(j, d + side * 0.055));
      }
      panel('star', shopArt.badge('star'), mid, cy - 0.35, 0.7, 0.7, centre + side * 0.6, side > 0);
    }
    rod(ink, [mid, cy, centre - 0.59], [mid, cy, centre + 0.59], 0.14);
    for (let j = 0; j < 24; j += 2) {
      const [u, y] = rim(j, centre), col = [red, '#208682', '#ee922e'][(j / 2) % 3];
      rod(ink, rim(j, centre - 0.29), rim(j, centre + 0.29), 0.04);
      for (const d of [centre - 0.22, centre + 0.22])
        for (const s of [-1, 1]) rod(ink, [u, y, d], [u + s*0.16, y-0.28, d], 0.022);
      box(col, u, y-0.44, centre, 0.42, 0.22, 0.48);
      box(cream, u, y-0.25, centre, 0.45, 0.05, 0.51);
      k.shape('paint', col, geo.cone, ...point(u, y+0.055, centre), 0.56, 0.19, 0.54);
    }
    box('#996446', mid, 0.055, centre, radius * 1.03, 0.2, 1.55, 'c_planks');

    // A low perimeter rail keeps the ride visible all the way down to its footings.
    function fence(a, b, d, end) {
      const n = Math.ceil(Math.hypot(b - a, end - d) / 0.24);
      for (let j = 0; j <= n; j++)
        box(cream, a + (b - a) * j/n, 0.055, d + (end - d) * j/n, 0.066, 0.48, 0.066);
      for (const y of [0.15, 0.51]) rod(red, [a,y,d], [b,y,end], 0.039);
    }
    fence(0, 0, 0.08, depth);
    fence(len, len, 0.08, depth);
    fence(0, len, depth, depth);
    const gate = front.door, span = Math.min(2.65, len - 1.4);
    fence(0, gate - 0.52, 0.08, 0.08);
    fence(gate + 0.52, len, 0.08, 0.08);
    for (const s of [-1, 1]) {
      box(red, gate + s * 0.52, 0.05, 0.08, 0.105, 1.66, 0.105);
      for (const h of [0.45, 0.57]) box(brass, gate + s * 0.25, h, 0.08, 0.51, 0.045, 0.06);
    }
    box(red, gate, 1.5, 0.08, span, 0.47, 0.15);
    panel(name, shopArt.board(name), gate, 1.53, span, 0.41, -0.005);
    for (let j = 0; j <= 12; j++) bulb(gate + (j/12 - 0.5) * (span - 0.08), 1.98, 0.035);

    // Front booths face the street. The rear pair sits beyond the wheel's footings.
    const long = gate < mid ? 1 : -1;
    const sideX = (s, w) => s < 0 ? w/2 + 0.08 : len - w/2 - 0.08;
    function booth(item, u, d, w, col) {
      const game = item === 'Balloon Darts' || item === 'Bottle Toss';
      box(col, u, 0.06, d, w, 0.39, 0.63);
      box(col, u, 0.45, d+0.27, w, 0.85, 0.08);
      for (let j = 0; j < 9; j++) {
        const x = u + (j-4)*w/9;
        const stripe = j%2 ? cream : col;
        box(stripe, x, 0.07, d-0.32, w/9, 0.37, 0.035);
        box(stripe, x, 1.31, d, w/9, 0.09, 0.84);
        bulb(x, 1.32, d-0.43);
      }
      box(brass, u, 0.44, d-0.26, w+0.06, 0.07, 0.32);
      for (const s of [-1,1]) box(col, u + s*(w/2-0.035), 0.5, d-0.29, 0.06, 0.86, 0.06);
      box(col, u, 1.04, d-0.32, w, 0.25, 0.09);
      panel('booth:' + item, shopArt.fairSign(item,col), u, 1.045, w, 0.24, d-0.37);
      if (game) {
        box('#34233a', u, 0.46, d+0.21, w-0.08, 0.68, 0.04);
        if (item === 'Balloon Darts') {
          for (let j = -2; j <= 2; j++) for (let r = 0; r < 3; r++) {
            const tint = ['#e73721','#4acade','#ffcc35','#ee6393','#6ad760'][(j+2+r*2)%5];
            k.shape('paint', tint, geo.leaves, ...point(u+j*w/5, 0.58+r*0.18, d+0.1), 0.15, 0.18, 0.14);
          }
        } else {
          box(brass, u, 0.51, d+0.03, w, 0.05, 0.24);
          for (let r = 0; r < 3; r++) for (let j = 0; j < 3-r; j++) {
            const x = u + (j-1+r/2)*0.23, y = 0.56 + 0.16*r;
            k.shape('paint', cream, geo.barrel, ...point(x, y+0.06, d), 0.115, 0.12, 0.115);
            k.shape('paint', red, geo.barrel, ...point(x, y+0.14, d), 0.064, 0.05, 0.064);
          }
          for (const dx of [-0.13,0,0.13]) k.shape('paint', '#fff5d5', geo.leaves, ...point(u+dx,0.57,d-0.33),0.12,0.12,0.12);
        }
      } else {
        box('#255655', u, 0.47, d+0.13, w-0.08, 0.62, 0.05, 'glass');
        const display = item === 'Hot Dogs' ? 'hotdogs' : 'popcorn';
        panel('display:' + display, shopArt.display(display), u, 0.49, w-0.12, 0.54, d-0.03);
      }
    }
    const wide = Math.max(gate, len - gate), narrow = len - wide;
    const gameWidth = Math.min(1.65, wide-0.81);
    booth('Balloon Darts', sideX(long,gameWidth), 0.55, gameWidth, '#107078');
    if (narrow >= 1.86) {
      const foodWidth = Math.min(1.48,narrow-0.81);
      booth('Hot Dogs', sideX(-long,foodWidth), 0.55, foodWidth, '#b12b21');
    }
    booth('Bottle Toss', sideX(-long,1.58), depth-0.51, 1.58, '#433889');
    booth(narrow < 1.86 ? 'Hot Dogs' : 'Popcorn', sideX(long,1.5), depth-0.51, 1.5, '#ad3823');

    // A ticket window beside the gate on roomy lots, a sign on the gate on narrow ones.
    if (wide >= 3.28) {
      const u = gate + long*1.05;
      box(red, u, 0.055, 0.55, 0.82, 1.02, 0.71);
      for (let i = -2; i <= 2; i++) box(cream, u + i*0.16, 0.06, 0.55, 0.08, 1.01, 0.74);
      box('#275659', u, 0.52, 0.14, 0.78, 0.52, 0.06, 'glass');
      box(brass, u, 0.48, 0.1, 0.88, 0.08, 0.28);
      panel('display:tickets', shopArt.display('tickets'), u, 0.55, 0.78, 0.46, 0.1);
      const edge = j => point(u+0.49*Math.cos(j*Math.PI/6),1.06,0.55+0.49*Math.sin(j*Math.PI/6));
      for (let j = 0; j < 12; j++)
        k.tri('paint', j%2 ? red : cream, edge(j), edge(j+1), point(u,1.55,0.55));
    } else panel('display:tickets', shopArt.display('tickets'), gate, 0.33, 0.85, 0.39, 0.02);

    for (const s of [-1,1]) {
      const u = s < 0 ? 0.09 : len-0.09;
      const high = j => 1.97 - 0.34*Math.sin(j*Math.PI/12);
      const along = j => 0.55 + (depth-1.06)*j/12;
      for (const j of [0,12]) {
        rod(ink, [u,0.055,along(j)], [u,2.24,along(j)], 0.023);
        k.tri('paint', red, point(u,2.24,along(j)), point(u,2.02,along(j)), point(u-s*0.4,2.13,along(j)));
      }
      for (let j = 0; j < 12; j++) {
        rod(ink, [u,high(j),along(j)], [u,high(j+1),along(j+1)], 0.01);
        bulb(u,high(j),along(j));
        k.tri('paint', [red,brass,'#208682'][j%3], point(u,high(j),along(j)), point(u,high(j+1),along(j+1)),
          point(u,high(j+0.5)-0.21,along(j+0.5)));
      }
    }
  }

  function driveIn({ k, front, depth, name, point, box, rod, panel, bulb }, park) {
    const { len, door } = front, mid = len / 2;
    box('#c1d594', mid, 0, depth / 2, len, 0.055, depth, 'c_grass');

    // The screen faces the entrance. The trusses and back stays stand on the back edge of the field.
    const w = Math.min(7.6, len - 0.7), h = w / 2, bottom = 1.08, screen = depth - 0.46;
    for (const side of [-1, 1]) {
      const u = mid + side * w / 2, v = u + side * 0.24;
      for (const x of [u, v]) rod(ink, [x, 0.05, screen], [x, bottom + h, screen], 0.042);
      const step = (bottom + h) / 6;
      for (let j = 0; j < 6; j++)
        rod(ink, [j%2 ? u : v, j*step, screen], [j%2 ? v : u, (j+1)*step, screen], 0.024);
      rod(ink, [u, 0.05, depth - 0.07], [u, bottom + h, screen], 0.043);
      rod(ink, [u, 0.05, screen], [mid, bottom, screen], 0.036);
    }
    box(ink, mid, bottom - 0.06, screen, w + 0.12, h + 0.12, 0.13);
    panel('sky:' + k.night, shopArt.screen(k.night), mid, bottom, w, h, screen - 0.07);

    // White stall boundaries, wheel stops and a window speaker between cars.
    const spaces = Math.max(2, Math.floor((len - 0.4) / 1.17)), pitch = (len - 0.4) / spaces;
    const rows = Math.max(1, Math.floor((depth - 1.54) / 2.55));
    const length = Math.min(2.24, depth - 1.72);
    for (let row = 0; row < rows; row++) {
      const end = screen - 0.21 - row * 2.55;
      for (let j = 0; j <= spaces; j++) {
        const edge = 0.2 + j * pitch, u = edge + pitch / 2;
        box(cream, edge, 0.056, end - length / 2, 0.048, 0.014, length);
        if (j === spaces) continue;
        box(cream, u, 0.056, end, pitch, 0.014, 0.047);
        box('#cac0a0', u, 0.055, end - 0.085, 0.68, 0.065, 0.11);
        if (j % 2 === 1) {
          box(ink, edge, 0.055, end - 0.69, 0.037, 0.52, 0.037);
          box('#8baca8', edge, 0.54, end - 0.69, 0.16, 0.15, 0.1);
        }
        if ((row + j) % 2 === 0) {
          const [x, , z] = point(u, 0, end - length / 2);
          const [tx, , tz] = point(u, 0, end);
          park(x, z, Math.atan2(z - tz, tx - x));
        }
      }
    }

    // A small box office beside the entrance leaves a clear view down the parking rows.
    const left = door >= mid, booth = left ? 0.78 : len - 0.78;
    box('#e7bf83', booth, 0.055, 0.55, 1.31, 0.97, 0.86);
    box(red, booth, 0.055, 0.55, 1.36, 0.3, 0.89);
    box('#22656f', booth, 0.39, 0.55, 1.34, 0.55, 0.9, 'glass');
    box(brass, booth, 0.33, 0.55, 1.4, 0.07, 1.02);
    for (const s of [-1, 1]) box(red, booth + s*0.64, 0.35, 0.1, 0.06, 0.68, 0.06);
    panel('display:tickets', shopArt.display('tickets'), booth, 0.42, 1, 0.46, 0.09);
    for (let i = -4; i <= 4; i++) {
      const u = booth + i * 0.17;
      box(i%2 ? cream : red, u, 0.98, 0.51, 0.17, 0.12, 1.08);
      bulb(u, 1.04, -0.035);
    }
    const sign = left ? 1.19 : len - 1.19;
    box(red, sign, 1.1, 0.18, 2.32, 0.43, 0.14);
    panel(name, shopArt.board(name), sign, 1.12, 2.32, 0.39, 0.1);
    panel('star', shopArt.badge('star'), booth, 1.5, 0.4, 0.4, 0.13);
    box('#e6c395', door, 0.055, 0.51, 1.18, 0.008, 1, 'c_pave');
    for (let j = -3; j <= 3; j++) box(j%2 ? red : cream, door + j*0.16, 0.48, 0.09, 0.16, 0.07, 0.065);
    for (const s of [-1, 1]) box(red, door + s * 0.56, 0.055, 0.09, 0.08, 0.54, 0.08);
    for (const side of [0.05, len - 0.05]) {
      const posts = Math.ceil(depth / 1.25);
      for (let i = 0; i <= posts; i++)
        box('#835736', side, 0.05, (depth - 0.12)*i/posts + 0.06, 0.09, 0.44, 0.09);
      for (const y of [0.18, 0.37]) box('#b68c56', side, y, depth/2, 0.06, 0.07, depth);
    }
  }

  function isOutdoor(b) {
    const family = shopArt.designs[b.name]?.[1];
    return !!TEMPLATES.mainstreet.storefront[family]?.outdoor;
  }
  function map(ctx, b, size) {
    const [x,y] = b.door, vertical = x === b.x || x === b.x+b.w-1;
    const end = vertical ? x !== b.x : y !== b.y;
    const len = vertical ? b.h : b.w, depth = vertical ? b.w : b.h;
    const gate = vertical ? y-b.y : x-b.x;
    const drive = shopArt.designs[b.name][1] === 'drivein';
    ctx.save();
    ctx.translate(b.x*size,b.y*size);
    ctx.scale(size,size);
    if (vertical) ctx.transform(0,1,1,0,0,0);
    if (end) { ctx.translate(0,depth); ctx.scale(1,-1); }
    ctx.fillStyle = drive ? '#809949' : '#dba774';
    ctx.fillRect(0.05,0.05,len-0.1,depth-0.1);
    ctx.fillStyle = '#60402c';
    for (let j = 0; j < depth; j++) for (let i = 0; i < len; i++) {
      if ((i && j && i < len-1 && j < depth-1) || (!j && i === gate)) continue;
      ctx.fillRect(i+0.05,j+0.05,0.9,0.9);
      ctx.fillStyle = cream;
      ctx.fillRect(i+0.17,j+0.17,0.66,0.66);
      ctx.fillStyle = '#60402c';
    }
    ctx.fillStyle = '#ffc440'; ctx.fillRect(gate,0,1,1);
    if (drive) {
      ctx.fillStyle = ink; ctx.fillRect(0.23,depth-0.75,len-0.46,0.47);
      ctx.fillStyle = cream; ctx.fillRect(0.32,depth-0.68,len-0.64,0.32);
      for (let i = 1; i < len; i++) ctx.fillRect(i-0.03,1,0.06,depth-2);
    } else {
      const r = Math.min(len,depth)*0.35;
      ctx.beginPath(); ctx.arc(len/2,depth/2,r,0,2*Math.PI);
      for (let i = 0; i < 8; i++) {
        ctx.moveTo(len/2,depth/2); ctx.lineTo(len/2+r*Math.cos(i*Math.PI/4),depth/2+r*Math.sin(i*Math.PI/4));
      }
      ctx.strokeStyle = red; ctx.lineWidth = 0.12; ctx.stroke();
    }
    ctx.restore();
  }

  return { draw, map, isOutdoor };
})();

// The flat map and 3D fronts use the same shop names, colours and enamel signs.
const mainStreet = (() => {
  const { designs, board, cream, red, brass, ink } = shopArt;
  const enamel = ['#c72d24', '#31bdb6', '#f1b52f', '#3877b5', '#ed897c', '#358363', '#ffedca', '#713555'];
  function carColor(seed, x, y) {
    const hash = Math.imul(seed ^ Math.imul(x, 73856093) ^ Math.imul(y, 19349663), 2654435761);
    return enamel[(hash >>> 16) % enamel.length];
  }

  // The three period models have red, turquoise and green paint baked into their maps.
  // Use its chroma as a mask so the instance colour leaves glass, tyres and chrome alone.
  const finishes = new WeakMap();
  function carMaterial(source, name) {
    if (finishes.has(source)) return finishes.get(source);
    const material = source.clone();
    const redBody = name === 'conv50';
    material.customProgramCacheKey = () => 'enamel:' + name;
    material.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `
        vec3 texel = diffuseColor.rgb;
        float paint = ${redBody ? 'texel.r - max(texel.g,texel.b)' : 'texel.g - texel.r - max(0.0, texel.b - texel.g)'};
        float lightness = ${redBody ? 'texel.r / 0.72' : name === 'truck50' ? 'texel.g / 0.23' : 'texel.g / 0.49'};
        float mask = smoothstep(0.025, 0.13, paint) * smoothstep(0.30, 0.63, paint / max(0.01, max(texel.r, texel.g)));
        ${name === 'truck50' ? 'mask *= smoothstep(0.0, 0.18, (texel.g - texel.b) / max(0.01, texel.g));' : ''}
        diffuseColor.rgb = mix(texel, vColor.rgb * lightness, mask);
      `);
    };
    finishes.set(source, material);
    return material;
  }
  function mapSign(ctx, b, x, y, size) {
    const width = Math.min(b.w * size - 4, 134);
    if (ctx.measureText(b.name).width <= width * 0.76) {
      ctx.drawImage(board(b.name), x - width / 2, y - 10, width, 20);
      return;
    }
    // Long names need two lines on small lots. Keep the label inside its own walls.
    const words = b.name.split(' '), last = words.pop();
    const lines = words.length ? [words.join(' '), last] : [last];
    ctx.save();
    ctx.fillStyle = designs[b.name]?.[0] || '#235a62';
    ctx.strokeStyle = cream; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.roundRect(x - width / 2, y - 14, width, 28, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = cream;
    lines.forEach((line, i) => ctx.fillText(line, x, y + 1 + 12 * (i - (lines.length - 1) / 2), width - 5));
    ctx.restore();
  }

  // Paint along the outside edge of each landmark wall, leaving the door tile clear.
  function mapShop(ctx, b, size) {
    const [dx, dy] = b.door, horizontal = dy === b.y || dy === b.y + b.h - 1;
    const end = horizontal ? dy !== b.y : dx !== b.x;
    ctx.save();
    ctx.translate((horizontal ? b.x : dx) * size, (horizontal ? dy : b.y) * size);
    if (!horizontal) ctx.transform(0, 1, 1, 0, 0, 0);
    const [accent, family] = designs[b.name];
    const width = size / 3, y = end ? size * 0.55 : 1;
    for (let i = 0; i < (horizontal ? b.w : b.h) * 3; i++) {
      if (Math.floor(i / 3) === (horizontal ? dx - b.x : dy - b.y)) continue;
      ctx.fillStyle = family === 'awning' && i % 2 ? cream : accent;
      ctx.fillRect(i * width, y, width, size * 0.4);
      if (family !== 'awning') {
        ctx.fillStyle = family === 'cinema' ? '#ffdb52' : cream;
        ctx.fillRect(i * width + 1, y + 2, width - 2, family === 'portico' ? size * 0.32 : 2);
      }
    }
    ctx.restore();
  }

  function shopfront(k, front, name, top, place, geo) {
    const { len, door, at } = front, mid = len / 2;
    const [accent, family, symbol, item = symbol] = designs[name];
    const point = (u, y, out) => { const [x, z] = at(u, out); return [x, y, z]; };
    const [x, z] = at(mid, 0), [ox, oz] = at(mid, 1);
    const facing = oz - z - (ox - x); // left to right from the street
    const panel = (key, art, u, y, w, h, out) =>
      k.panel(key, art, (s, t) => point(u + facing * (s - 0.5) * w, y + t * h, out));
    const paint = (col, ...args) => place('paint', col, ...args);
    const band = (col, y, h, depth) => paint(col, mid, y, len, h, depth);
    const glow = (col, u, y, w, h, out) => place('glow', col, u, y, w, h, 0.04, out);
    const sign = (y, depth, w = 4.8, h = 0.52) => panel(name, board(name), mid, y, Math.min(w, len - 0.24), h, depth);
    const longSide = door < mid ? 1 : -1;
    const corner = longSide > 0 ? len - 0.42 : 0.42;

    // A sign perpendicular to the wall reads from both approaches along the sidewalk.
    function blade(key, art, u, y, w, h, out, offset = 0.035) {
      for (const side of [-1, 1]) k.panel(key, art, (s, t) =>
        point(u + side * offset, y + t * h, out + facing * side * (0.5 - s) * w));
    }
    function vertical(word, u) {
      const art = shopArt.vertical(word);
      // Mount on three separate faces so the side lettering never crosses the front.
      paint(ink, u, 1.8, 0.66, 2.44, 0.93);
      panel(word, art, u, 1.98, 0.66, 2.25, 0.93);
      blade(word, art, u, 1.98, 0.64, 2.25, 0.59, 0.35);
    }
    function pilaster(u, height, col) {
      paint(col, u, 0, 0.19, height, 0.31);
      for (const y of [0, height - 0.15]) {
        paint(col, u, y, 0.32, 0.15, 0.38);
        paint(brass, u, y + 0.06, 0.34, 0.035, 0.41);
      }
    }

    // Work outwards from the real entrance. The narrow bay on either side can be under a tile wide.
    paint(accent, door, 0.08, 0.75, 1.03, 0.16);
    place('glass', '#46939a', door, 0.58, 0.6, 0.43, 0.19);
    paint(brass, door + 0.26, 0.38, 0.05, 0.2, 0.22);
    for (const side of [-1, 1]) {
      const a = side < 0 ? 0.14 : door + 0.47, b = side < 0 ? door - 0.47 : len - 0.14;
      const span = b - a, centre = (a + b) / 2;
      if (span < 0.25) continue;
      if (family === 'cinema') {
        paint('#64202a', centre, 0, span, 1.2, 0.15);
        const bays = Math.max(1, Math.floor(span / 1.08)), w = span / bays;
        for (let j = 0; j < bays; j++) {
          const u = a + (j + 0.5) * w;
          if (side === longSide && j === Math.floor(bays / 2) && w > 0.95) {
            paint(red, u, 0, 0.88, 1.17, 0.47);
            place('glass', '#438b8d', u, 0.43, 0.76, 0.64, 0.50);
            paint(brass, u, 0.38, 0.94, 0.08, 0.55);
            panel('tickets', shopArt.display('tickets'), u, 0.65, 0.77, 0.38, 0.5);
          } else {
            const matinee = (j % 2 === 0) === (side > 0);
            panel('poster:' + matinee, shopArt.poster(matinee), u, 0.16, Math.min(0.65, w - 0.06), 0.93, 0.16);
          }
        }
        continue;
      }
      if ((family === 'gas' || name === "Pip's Garage") && side === longSide) {
        paint(ink, centre, 0, span, 1.18, 0.12);
        for (let j = 0; j < 7; j++) paint('#9ab7ad', centre, j * 0.16, span - 0.16, 0.145, 0.16);
        for (let j = 1; j < 5; j++) place('glass', '#397287', a + span * j / 5, 0.74, span * 0.16, 0.23, 0.2);
        continue;
      }
      const bays = Math.ceil(span / 1.65), w = span / bays;
      paint(cream, centre, 0.17, span, 0.98, 0.1);
      for (let i = 0; i < bays; i++) {
        const u = a + w * (i + 0.5);
        place('glass', '#46939a', u, 0.25, w - 0.07, 0.84, 0.13);
        paint(accent, u, 0.24, w, 0.09, 0.18);
        paint(brass, u, 0.87, w, 0.035, 0.15);
        const featured = side === longSide && i === Math.floor(bays / 2);
        const show = family !== 'portico' && bays >= 3 && featured && item !== 'vacancy' ? 'Open' : item;
        if (family === 'portico' && i) pilaster(a + w * i, 1.2, '#f3dca7');
        if (family === 'school') {
          for (const dx of [-0.2, 0.2]) paint(cream, u + w * dx, 0.25, 0.035, 0.84, 0.16);
          paint(cream, u, 0.62, w, 0.045, 0.16);
        } else if (show === 'vault' || (show === 'vacancy' && !featured)) {
          for (const s of [-1, 0, 1]) paint(brass, u + s * w * 0.25, 0.32, 0.035, 0.76, 0.17);
        } else {
          panel('display:' + show, shopArt.display(show), u, 0.33, w - 0.08, 0.54, 0.13);
        }
      }
    }

    const rod = (col, a, b, radius) => k.tube('paint', col, point(...a), point(...b), radius, radius);
    function pennant(u, y, out, col) {
      rod(ink, [u, y, out], [u, y + 0.55, out], 0.02);
      k.tri('paint', col, point(u, y + 0.55, out), point(u, y + 0.32, out), point(u + 0.45, y + 0.44, out));
    }
    if (family === 'school') {
      for (const u of [0.17, len - 0.17, door - 0.56, door + 0.56]) pilaster(u, 1.34, cream);
      for (let i = 0; i < 3; i++) paint('#d7bfa0', door, 0.05 * i, 1.65 - i * 0.1, 0.05, 0.74 - i * 0.16);
      band(cream, 1.21, 0.67, 0.38);
      sign(1.29, 0.39, 4.8, 0.51);
      const y = top + 0.22;
      place('c_redbrick', '#ffffff', mid, top, 1.28, 1.45, 1.28, -1.05);
      for (const h of [y, y + 1.11]) paint(cream, mid, h, 1.41, 0.13, 1.41, -1.11);
      panel('clock', shopArt.badge('clock'), mid, y + 0.15, 0.91, 0.91, 0.24);
      k.shape('c_slate', '#ffffff', geo.spire, ...point(mid, y + 1.63, -0.41), 1.57, 0.78, 1.57);
      pennant(mid, y + 2, -0.41, red);
      return;
    }
    if (family === 'gas') {
      // Streamlined canopy and winged tyre crest, with the pump island clear of the door.
      band(red, 1.24, 0.25, 0.96);
      band(cream, 1.33, 0.08, 1);
      band(cream, 1.49, 0.49, 0.32);
      sign(1.51, 0.34, 3.5, 0.44);
      for (let j = 0; j < 3; j++) paint(red, mid, 1.96 + j * 0.09, 1.42 + j * 0.35, 0.085, 0.31);
      panel('wheel', shopArt.badge('wheel'), mid, 1.89, 0.66, 0.66, 0.35);
      for (const u of [0.12, len - 0.12]) paint(cream, u, 0, 0.08, 1.26, 0.08, 0.8);
      const island = corner - longSide * 0.59;
      paint(red, island, 0, 1.4, 0.09, 0.41, 0.45);
      for (const s of [-1, 1]) {
        const u = island + s * 0.33;
        paint(red, u, 0.08, 0.32, 0.77, 0.28, 0.52);
        paint(brass, u, 0.8, 0.34, 0.05, 0.3, 0.51);
        panel('pump', shopArt.pump(), u, 0.42, 0.28, 0.34, 0.8);
        k.shape('glow', '#ffe7b5', geo.leaves, ...point(u, 0.99, 0.66), 0.26, 0.26, 0.26);
        const hose = [[0.14,0.66],[0.23,0.72],[0.28,0.58],[0.29,0.22],[0.24,0.16],[0.16,0.27]];
        for (let j = 1; j < hose.length; j++) {
          const end = ([x,y]) => [u + s * x, y, 0.65];
          rod(ink, end(hose[j-1]), end(hose[j]), 0.023);
        }
      }
      return;
    }
    if (family === 'cinema') {
      // Deco fins behind a projecting marquee and a vertical neon blade.
      for (let j = -3; j <= 3; j++) {
        const h = 2.4 - Math.abs(j) * 0.4, u = mid + j * 0.46;
        paint(j % 2 ? red : cream, u, 1.7, 0.47, h, 0.26);
        glow('#ffcb53', u, 1.76, 0.075, h - 0.15, 0.26);
      }
      vertical('BIJOU', mid);
      band(ink, 1.14, 0.86, 0.84);
      band(red, 1.18, 0.79, 0.89);
      const lights = Math.ceil(len / 0.21);
      for (let j = 0; j < lights; j++) for (const y of [1.2, 1.88])
        glow('#ffe686', (j + 0.5) * len / lights, y, 0.065, 0.065, 0.9);
      panel('programme', shopArt.programme(), mid, 1.29, Math.min(5, len - 0.3), 0.56, 0.9);
      for (const u of [0.18, len - 0.18]) {
        pilaster(u, 1.17, red);
        glow('#ffd65e', u, 0.2, 0.05, 0.78, 0.31);
      }
      return;
    }
    if (family === 'portico') {
      const stone = '#f3dca7';
      for (const u of [0.22, len - 0.22, door - 0.62, door + 0.62]) pilaster(u, 1.21, stone);
      band(stone, 1.19, 0.6, 0.52);
      band(accent, 1.21, 0.525, 0.57);
      sign(1.23, 0.58, 4.1, 0.48);
      // A shallow triangular pediment with a book seal or clock.
      const peak = 1.85 + Math.min(1.1, len * 0.19);
      for (const u of [0, len]) {
        const a = point(u, 1.78, 0.51), b = point(mid, peak, 0.51);
        k.tri('paint', stone, a, b, point(mid, 1.78, 0.51));
        k.tube('paint', accent, a, b, 0.065, 0.065);
        k.quad('paint', accent, a, b, point(mid, peak, 0), point(u, 1.78, 0));
      }
      for (const side of [-1, 1]) for (let i = 0; i < 3; i++)
        paint(brass, mid + side * 0.82, 1.92 + i * 0.09, 0.87 - i * 0.24, 0.04, 0.07, 0.51);
      panel(symbol, shopArt.badge(symbol), mid, 1.81, 0.64, 0.64, 0.61);
      return;
    }
    if (family === 'awning') {
      const stripes = 2 * Math.round(len / 0.72) + 1, width = len / stripes;
      for (let i = 0; i < stripes; i++) {
        const a = i * width, b = a + width, colour = i % 2 ? cream : accent;
        k.quad('paint', colour, point(a, 1.35, 0.08), point(b, 1.35, 0.08), point(b, 1.16, 0.65), point(a, 1.16, 0.65));
        paint(colour, a + width / 2, 1.04, width, 0.12, 0.04, 0.63);
      }
      band(accent, 1.32, 0.56, 0.24);
      sign(1.34, 0.24);
    } else {
      const neon = family === 'neon', service = family === 'service';
      band(accent, 1.12, 0.69, 0.25);
      for (const h of [1.13, 1.73]) {
        if (neon) glow('#ffcc71', mid, h, len, 0.05, 0.26);
        else paint(cream, mid, h, len, 0.075, service ? 0.55 : 0.35);
      }
      sign(1.22, 0.27, 4.5, 0.49);
      if (family === 'deco') {
        for (const u of [0.2, len - 0.2]) pilaster(u, top + 0.5, cream);
        paint(accent, mid, top, len * 0.63, 0.59, 0.22);
        paint(brass, mid, top + 0.59, len * 0.65, 0.08, 0.26);
      }
    }
    if (name === 'Starlite Motel') vertical('MOTEL', corner);
    else if (name === 'WFM Radio') {
      for (const s of [-1, 1]) {
        k.tube('paint', red, point(mid + s * 0.58, top, -0.42), point(mid, top + 2.4, -0.42), 0.05, 0.03);
        for (let j = 0; j < 4; j++) k.tube('paint', cream,
          point(mid + s * (4-j)*0.145, top + j*0.6, -0.42), point(mid - s * (3-j)*0.145, top + (j+1)*0.6, -0.42), 0.025, 0.025);
      }
      glow('#ff4023', mid, top + 2.4, 0.14, 0.14, -0.42);
    } else if (symbol !== 'star') {
      paint(ink, corner, 2.38, 0.07, 0.07, 0.98);
      paint(ink, corner, 1.87, 0.07, 0.56, 0.12);
      blade(symbol, shopArt.badge(symbol), corner, 1.68, 0.72, 0.72, 0.61);
    }
  }

  function lamp(k, geo, x, z) {
    k.shape('paint', ink, geo.barrel, x, 0.15, z, 0.23, 0.3, 0.23);
    k.box('paint', ink, x, 0, z, 0.085, 1.68, 0.085);
    for (const y of [0.3, 1.63, 2.03]) k.shape('paint', brass, geo.barrel, x, y, z, 0.19, 0.08, 0.19);
    k.shape(k.night ? 'lamp' : 'glow', '#ffe09a', geo.leaves, x, 1.83, z, 0.36, 0.4, 0.36);
  }
  // The street zigzags. Only stripe a straight run with a pavement on both sides.
  function street(k, geo, at, x, y, width) {
    const road = t => t === T.ROAD || t === T.COVER;
    const dir = road(at(x, y + 1)) ? 1 : -1;
    if (!road(at(x, y + dir))) return;
    const curb = y + 0.5 + dir * 0.47;
    k.box('paint', cream, x + 0.5, 0, curb, 1, 0.04, 0.08);
    if (at(x, y - dir) === T.WALL && at(x - 1, y - dir) !== T.WALL && at(x - 1, y - dir) !== T.DOOR)
      lamp(k, geo, x + 0.18, curb - dir * 0.11);
    if (dir < 0 || at(x, y + width + 1) !== T.PLAZA) return;
    for (let i = 1; i <= width; i++) if (!road(at(x, y + i))) return;
    if (x % 12 === 5) {
      for (let i = 0; i < width * 2; i++) k.box('paint', '#e2cba6', x + 0.5, 0, y + 1.25 + i / 2, 0.85, 0.008, 0.22);
    } else if (x % 2 === 0) k.box('paint', '#f5c56a', x + 0.5, 0, y + 1 + width / 2, 0.88, 0.008, 0.055);
  }
  return { mapSign, mapShop, shopfront, lamp, street, carColor, carMaterial };
})();

// Both views use the same corner order as the walk surface, clockwise on the mesh.
const battlefield = (() => {
  const sides = [[-1,0],[0,1],[1,0],[0,-1]];
  const waterLine = -.7, stepsPerTile = 4;

  // Trace half-tile contours across the same triangles used for hills in 3D.
  function contour(g,points) {
    for (let h=.25; h<Math.max(...points.map(p=>p[1])); h+=.5) {
      let first = true;
      points.forEach(([x,a,y],i)=>{
        const [u,b,v]=points[(i+1)%3];
        if ((a<h)===(b<h)) return;
        const t=(h-a)/(b-a);
        g[first?'moveTo':'lineTo'](x+(u-x)*t,y+(v-y)*t);
        first=false;
      });
    }
  }

  function map(g,town,S) {
    const palette = militaryTerrain.styles[town.terrain]?.map || ['#8d995d','#929f62','#97a566','#9baa69','#a1af6f'];
    const box = (c,x,y,w,h) => { g.fillStyle=c; g.fillRect(x,y,w,h); };
    g.save();
    g.scale(S,S);
    g.beginPath();
    town.tiles.forEach((row,y)=>row.forEach((t,x)=>{
      const [a,b,c,d] = terrainCorners(town,x,y);
      const shade = militaryTerrain.shade(town.terrain,town.seed,x,y);
      box(palette[Math.floor(shade*palette.length)],x,y,1,1);
      const relief = (a[1]-c[1])*.45+(a[1]+c[1])*.055;
      if (t===T.GRASS || t===T.CRATER) {
        box(relief>0 ? `rgba(255,236,160,${relief})` : `rgba(43,40,22,${-relief})`,x,y,1,1);
        contour(g,[a,b,c]); contour(g,[a,c,d]);
      } else if (t===T.PATH) {
        const wet=flooded(town,x,y);
        box(wet?'#336579':'#483423',x,y,1,1);
        const along=row[x-1]===T.PATH || row[x+1]===T.PATH;
        const ramp = a[1]!==c[1];
        for (let i=0;i<4;i++) {
          const u=.06+i*.25;
          box(wet?'#68b1bf':ramp?'#e3c384':'#927150',x+(along?u:.17),y+(along?.17:u),along ? .16 : .66,along ? .66 : .16);
        }
        sides.forEach(([dx,dy])=>{
          if (town.tiles[y+dy][x+dx]===T.PATH || (ramp && (along ? dx : dy))) return;
          box('#35271e',x+.5+dx*.48-(dx ? .08 : .5),y+.5+dy*.48-(dy ? .08 : .5),dx ? .16 : 1,dy ? .16 : 1);
        });
      } else if (t===T.WATER || t===T.BRIDGE) {
        box(t===T.WATER?'#43839e':'#ae8053',x,y,1,1);
        if (t===T.BRIDGE) for (let j=0;j<4;j++) box('#61462d',x,y+j*.25,1,.045);
        else box('#74b5c3',x+.17,y+.32+.18*Math.sin(x*7+y*3),.46,.07);
      } else if (t===T.PLAZA) {
        box('#473d2c',x,y,1,1);
        for (let j=0;j<4;j++) box('#d1a16a',x+.1,y+j*.25,.8,.16);
      } else if (t===T.WALL || t===T.COVER) {
        box('#343933',x,y,1,1);
        box('#606358',x+.06,y+.06,.88,.88);
        box('#878978',x+.06,y+.06,.88,.13);
        if (t===T.COVER) {
          const side = row[x-1]===T.FLOOR || row[x+1]===T.FLOOR;
          box('#f6da92',x+(side ? .4 : 0),y+(side?0:.4),side ? .2 : 1,side?1:.2);
        }
      } else if (t===T.RUBBLE) {
        box('#a4906a',x,y,1,1);
        box('#635d4d',x+.2,y+.12,.46,.32);
        box('#786a50',x+.54,y+.6,.35,.28);
      } else box(t===T.DOOR?'#ffda79':'#bdb398',x,y,1,1);
    }));
    g.lineWidth=.07; g.strokeStyle='#53412a99'; g.stroke();
    town.tiles.forEach((row,y)=>row.forEach((t,x)=>{
      if (t!==T.CRATER || row[x-1]===T.CRATER || town.tiles[y-1]?.[x]===T.CRATER) return;
      for (const [r,c] of [[1,'#b89968'],[.85,'#856742'],[.62,'#57432f']]) {
        g.fillStyle=c; g.beginPath(); g.arc(x+1,y+1,r,0,Math.PI*2); g.fill();
      }
    }));
    for (const [x,y] of town.battlefield.sandbags) {
      box('#58472c',x,y,1,1);
      for (const i of [.06,.52]) for (const j of [.06,.52]) box('#d2b681',x+i,y+j,.41,.4);
    }
    for (const {x,y} of town.battlefield.towers) {
      box('#493b2b',x,y,3,3); box('#a67849',x+.15,y+.15,2.7,2.7);
      g.fillStyle='#fff3cb'; g.font='bold .82px system-ui'; g.textAlign='center'; g.textBaseline='middle';
      g.fillText('Tower',x+1.5,y+1.5,2.7);
    }
    g.restore();
  }

  function tower(k,t) {
    const {x,y,height:h,stairs:s}=t, X=x+1.5, Z=y+1.5;
    const wood='#90613e', trim='#4b4335', rail='#cba163';
    // Boarded base, braced on all four faces. The stairs ascend from the rear.
    k.box('planks','#926341',X,0,Z,2.96,h-.16,2.96);
    k.box('boards','#c3925a',X,h-.16,Z,3.12,.16,3.12);
    for (const i of [-1,1]) {
      for (const j of [-1,1]) {
        k.box('timber',trim,X+1.43*i,0,Z+1.43*j,.14,h+1.28,.14);
        k.tube('timber',wood,[X+1.44*i,.13,Z+1.5*j],[X-1.44*i,h-.15,Z+1.5*j],.079,.079);
        k.tube('timber',wood,[X+1.5*i,.13,Z+1.44*j],[X+1.5*i,h-.15,Z-1.44*j],.079,.079);
      }
      for (const v of [.23,.49]) {
        k.box('timber',rail,X+1.44*i,h+v,Z,.08,.07,2.9);
        k.box('timber',rail,X+i,h+v,Z-1.44*s.up,1,.07,.08);
        k.box('timber',rail,X,h+v,Z+1.44*s.up,2.9,.07,.08);
      }
    }
    const end=s.up>0?s.y:s.y+s.h;
    const steps=s.h*stepsPerTile;
    for (let i=0;i<steps;i++) {
      const z=end+s.up*(i+.5)*s.h/steps;
      k.box('timber',wood,X,0,z,1,h*(i+1)/steps-.05,s.h/steps);
      k.box('boards',rail,X,h*(i+1)/steps-.05,z,1,.05,s.h/steps);
    }
    for (const d of [-1,1]) {
      const a=X+d*.48;
      for (let n=0;n<=4;n++) k.box('timber',trim,a,h*n/4,end+s.up*n,.09,.56,.09);
      k.tube('timber',rail,[a,.56,end],[a,h+.56,end+s.up*s.h],.05,.05);
    }
    const corners=[[x-.3,y-.3],[x+3.3,y-.3],[x+3.3,y+3.3],[x-.3,y+3.3]];
    corners.forEach(([u,v],i)=>{
      const [a,b]=corners[(i+1)%4];
      k.tri('corrugated','#64714f',[u,h+1.28,v],[a,h+1.28,b],[X,h+1.91,Z]);
      k.tube('timber',trim,[u,h+1.27,v],[a,h+1.27,b],.061,.061);
    });
    k.tube('metal',trim,[X,h+1.87,Z],[X,h+3.23,Z],.04,.025);
    k.box('paint',s.up<0?'#498dcc':'#bf4b34',X+.39,h+2.66,Z,.78,.51,.035);
  }

  const flooded = (town,x,y) => town.battlefield.wet[y*town.width+x];

  // Float the grid above shallow water and the visible stair treads.
  function gridCorners(town,x,y) {
    const p=terrainCorners(town,x,y), tile=town.tiles[y][x];
    if (flooded(town,x,y))
      for (const v of p) v[1]=Math.max(v[1],waterLine);
    if (tile===T.PLAZA) {
      const rise=Math.abs(p[0][1]-p[1][1])/stepsPerTile;
      for (const v of p) v[1]+=rise;
    }
    return p;
  }

  function water(k,town,x,y,t) {
    const X=x+.5,Z=y+.5;
    k.quad('water','#4888a0',[x,-.2,y],[x,-.2,y+1],[x+1,-.2,y+1],[x+1,-.2,y]);
    for (const [dx,dy] of sides) {
      const other=town.tiles[y+dy]?.[x+dx];
      if (other===T.BRIDGE || other===T.WATER || (x===0 && dx<0 && town.water==='coast')) continue;
      k.box('soil','#897051',X+.5*dx,-.35,Z+.5*dy,dx ? .04 : 1,.35,dy ? .04 : 1);
    }
    if (t===T.BRIDGE) {
      k.box('planks','#b18b5a',X,-.14,Z,1,.16,1);
      for (const d of [-1,1]) if (town.tiles[y][x+d]===T.WATER && placedAt(town,x+d,y)?.kind!=='bridge')
        k.box('timber','#705033',X+d*.44,-.3,Z,.1,.56,.1);
    }
  }

  function trench(k,town,x,y,p) {
    const ramp = p[0][1]!==p[2][1];
    k.quad('boards',ramp?'#ffe0a1':'#b19274',...p);
    // A shallow water table naturally intersects the rising ramp surface.
    if (flooded(town,x,y))
      k.quad('water','#508d99',...p.map(([u,,v])=>[u,waterLine,v]));
    sides.forEach(([dx,dy],i)=>{
      if (town.tiles[y+dy][x+dx]===T.PATH) return;
      const a=p[i], b=p[(i+1)%4];
      if (!a[1] && !b[1]) return; // level end of a ramp
      const top = q=>[q[0],0,q[2]];
      k.quad('planks','#ad9068',a,b,top(b),top(a));
      // A worn soil shoulder makes the lip legible even from ground level.
      const lip = q => {
        const X=q[0]+dx*.28+(x+.5-q[0])*.002, Z=q[2]+dy*.28+(y+.5-q[2])*.002;
        return [X,groundHeight(town,X,Z)+.012,Z];
      };
      k.quad('soil','#997455',top(a),lip(a),lip(b),top(b));
      const X=x+.5+dx*.47, Z=y+.5+dy*.47;
      const base=(a[1]+b[1])/2;
      k.box('timber','#71513a',X,base,Z,.075,.05-base,.075);
      if (a[1]===b[1]) {
        k.box('timber','#897050',X,-.09,Z,dx ? .075 : 1,.09,dy ? .075 : 1);
        // Sandbags on the forward parapet leave all three exits clear.
        if (dy && (y<town.height/2 ? dy>0 : dy<0) && town.tiles[y+2*dy][x]!==T.PATH)
          for (const d of [-.24,.24]) k.shape('soil','#e7ca92',k.puff,X+d,.045,Z+dy*.14,.55,.19,.32);
      }
    });
  }

  // What a blast leaves of a pillbox: stumps of wall, the roof broken over a crater, bent rods. Low, because people walk through it.
  function wreck(k,town,b,rand) {
    const {x,y,w,h,door}=b, X=x+w/2, Z=y+h/2, cement=['#8f8d7e','#a3a191','#77766a'];
    crater(k,town,X,Z,rand);
    for (let j=y;j<y+h;j++) for (let i=x;i<x+w;i++) {
      const ew=i===x || i===x+w-1, ns=j===y || j===y+h-1;
      if (!(ew || ns) || (i===door[0] && j===door[1])) continue;
      const stump=rand()<.2 ? .1 : .22+rand()*(ew && ns ? .75 : .42); // corners hold best
      for (let n=0;n<3;n++) {
        const u=(n-1)/3, high=Math.max(.07,stump-rand()*.3), along=ns;
        k.box('concrete',cement[n],i+.5+(along?u:0),0,j+.5+(along?0:u),along?.34:.62,high,along?.62:.34);
        if (rand()<.3) k.tube('metal','#5b4336',[i+.5+(along?u:0),high,j+.5],[i+.5+(rand()-.5)*.6,high+.2+rand()*.3,j+.5+(rand()-.5)*.6],.022,.016);
      }
    }
    for (let n=0;n<6;n++) { // the roof, in slabs that lie one end up
      const a=rand()*Math.PI, long=.7+rand()*.8, wide=.5+rand()*.5, tilt=.12+rand()*.38, side=n%2?1:-1;
      const cx=X+(n-2.5)*(w-2)/6+(rand()-.5)*.5, cz=Z+side*(h/2-1.3)*rand(), base=.1+rand()*.12;
      const p=(u,v,up)=>[cx+Math.cos(a)*u*long-Math.sin(a)*v*wide, base+(u+1)*long*tilt*.5+up, cz+Math.sin(a)*u*long+Math.cos(a)*v*wide];
      const edge=[[-1,-1],[1,-.8],[.8,1],[-1,.7]];
      for (const up of [0,.2]) k.quad('concrete',up?'#9b9988':'#6d6b60',...edge.map(([u,v])=>p(u,v,up)));
      edge.forEach(([u,v],m)=>{ const [r,s]=edge[(m+1)%4]; k.quad('concrete','#807e70',p(u,v,0),p(r,s,0),p(r,s,.2),p(u,v,.2)); });
      if (n%2) k.quad('soil','#7f7a50',...edge.map(([u,v])=>p(u*.8,v*.75,.215))); // the turf that was on it
      for (const v of [-.5,.1,.6]) { const from=p(.95,v,.1); k.tube('metal','#5b4336',from,[from[0]+Math.cos(a)*.3,from[1]+rand()*.35,from[2]+Math.sin(a)*.3+(rand()-.5)*.2],.022,.016); }
    }
  }

  function pillbox(k,town,b,roofs) {
    const {x,y,w,h,door:[dx,dy]}=b, X=x+w/2, Z=y+h/2;
    const face=dy===y?-1:1, rear=dy+.5+face*.5;
    const cement='#aaa998', iron='#394339';
    // Boxes omit their underside. Close the ceiling, lintel and firing ports explicitly.
    function slab(cx,base,cz,width,height,depth) {
      k.box('concrete',cement,cx,base,cz,width,height,depth);
      const l=cx-width/2, r=cx+width/2, n=cz-depth/2, s=cz+depth/2;
      k.quad('concrete','#79796b',[l,base,n],[r,base,n],[r,base,s],[l,base,s]);
    }
    for (let j=y;j<y+h;j++) for (let i=x;i<x+w;i++) {
      const t=town.tiles[j][i];
      if (t===T.WALL) k.box('concrete',cement,i+.5,0,j+.5,1,1.17,1);
      if (t===T.COVER) {
        k.box('concrete',cement,i+.5,0,j+.5,1,.51,1);
        k.box('metal',iron,i+.5,.51,j+.5,1,.03,1);
        slab(i+.5,.91,j+.5,1,.26,1);
      }
    }
    slab(X,1.02,dy+.5,1,.15,1);
    if (roofs) {
      slab(X,1.17,Z,w+.34,.26,h+.34);
      k.box('soil','#93905e',X,1.43,Z,w-.12,.11,h-.12);
      const mast=[X+2.6,1.54,Z+face*1.7];
      k.tube('metal',iron,mast,[mast[0],3.85,mast[2]],.035,.012);
      for (const s of [-1,1]) {
        k.box('metal',iron,X+2*s,1.54,Z,.64,.14,.64);
        k.box('metal','#666a55',X+2*s,1.68,Z,.75,.06,.75);
      }
    }
    for (const s of [-1,1]) {
      k.box('metal',iron,X+s*.54,0,rear,.09,1.04,.12);
      for (let n=0;n<4;n++) k.box('paint','#eabd55',X+s*.54,.13+n*.22,rear+face*.064,.09,.095,.015);
      // Interior steel ribs and benches are recessed against the solid rear wall.
      k.box('metal',iron,X+s*1.8,0,dy+.5-face*.54,1.13,.28,.08);
      k.box('boards','#996a48',X+s*1.8,.28,dy+.5-face*.58,1.2,.045,.17);
    }
    // Stencilled team marker on the entrance face.
    const sign = document.createElement('canvas');
    sign.width=sign.height=128;
    const g=sign.getContext('2d');
    g.fillStyle=face===1?'#2d5366':'#894133'; g.fillRect(0,0,128,128);
    g.strokeStyle=g.fillStyle='#f6e4b7'; g.lineWidth=5; g.strokeRect(7,7,114,114);
    g.font='900 98px sans-serif'; g.textAlign='center'; g.fillText(b.name.slice(8),64,99,104); // A, A2, A3
    k.panel(b.name,sign,(u,v)=>[X+face*(u*.5-1.54),.44+v*.5,rear+face*.01]);
    for (let i=0;i<5;i++) k.box('metal',iron,X+face*1.42,.52+i*.075,rear,.64,.044,.065);
    k.box('metal',iron,dx+.5,1.035,rear,.57,.13,.17);
    k.box('lamp','#fff0b9',X,1.05,rear+face*.09,.45,.08,.045);
    if (roofs) for (const d of [-1,1]) {
      k.box('metal',iron,X,1.11,Z+d,1.4,.06,.18);
      k.box('lamp','#ffedb3',X,1.08,Z+d,1.25,.05,.1);
      k.quad('lamp','#ffedb3',[X-.62,1.08,Z+d-.05],[X+.62,1.08,Z+d-.05],
        [X+.62,1.08,Z+d+.05],[X-.62,1.08,Z+d+.05]);
    }
  }

  // Follow the depression on each side of the centre, with a broken ring of spoil.
  function crater(k,town,x,y,rand) {
    const point = (a,r,h) => {
      const X=x+Math.cos(a)*r, Z=y+Math.sin(a)*r;
      return [X,groundHeight(town,X,Z)+h,Z];
    };
    const centre = point(0,0,.022);
    const ring = Array.from({length:24},(_,i)=>{
      const a=i*Math.PI/12;
      const rim=point(a,.71+rand()*.13,.07+rand()*.06);
      if (i%2===0) k.shape('soil','#98704b',k.puff,...rim,.19+rand()*.18,.14,.26);
      return [point(a,.46,.024),rim,point(a,.91+rand()*.09,.015)];
    });
    ring.forEach(([a,b,c],i)=>{
      const [d,e,f]=ring[(i+1)%ring.length];
      k.tri('soil','#59422e',centre,d,a);
      k.quad('soil','#916949',a,d,e,b);
      k.quad('soil','#ad8758',b,e,f,c);
    });
  }

  function tile(k,town,x,y,t,rand) {
    const p=terrainCorners(town,x,y);
    if (t===T.PLAZA) return; // tower and stair treads supply this surface
    if (t===T.WATER || t===T.BRIDGE) return water(k,town,x,y,t);
    if (t===T.COVER && town.battlefield.sandbags.some(([a,b])=>x===a && y===b)) {
      k.quad('soil','#927249',...p);
      for (let j=0;j<3;j++) for (const d of [-.25,.25]) for (const s of [-.2,.2])
        k.shape('soil',j%2?'#e4c38c':'#dac694',k.puff,x+.5+d+(j%2)*.07,.09+j*.17,y+.5+s,.63,.24,.51);
      return;
    }
    if (t===T.PATH) return trench(k,town,x,y,p);
    if (t===T.RUBBLE) {
      k.quad('rubble','#b7a794',...p);
      for (let n=0;n<6;n++) k.box('stone','#a49582',x+.14+rand()*.72,0,y+.14+rand()*.72,
        .13+rand()*.19,.08+rand()*.14,.12+rand()*.2);
      return;
    }
    k.quad('concrete','#a5a08e',...p);
    if (t!==T.WALL) return;
    const ruin = town.buildings.find(b=>b.ruined && x>=b.x && y>=b.y && x<b.x+b.w && y<b.y+b.h);
    if (!ruin) return;
    const tower = x===ruin.x+ruin.w-1 && y===ruin.y;
    const high = tower ? 3.7 : .91+rand()*1.85;
    k.box('stone','#b8ab98',x+.5,0,y+.5,1,high,1);
    for (const i of [.25,.75]) for (const j of [.25,.75]) {
      const courses=1+Math.floor(rand()*4);
      for (let n=0;n<courses;n++)
        k.box('brick',n%2?'#b78771':'#c4997b',x+i,high+n*.145,y+j,.485,.145,.485);
    }
    for (const [dx,dy] of sides) {
      if (town.tiles[y+dy][x+dx]===T.WALL) continue;
      for (let i=0;i<4;i++) {
        const d=.56+rand()*.26, along=rand()-.5;
        const X=x+.5+dx*d+dy*along, Z=y+.5+dy*d+dx*along;
        const size=.14+rand()*.23;
        k.shape('rubble','#b1967b',k.puff,X,groundHeight(town,X,Z)+.03,Z,size,size*.74,size);
      }
    }
    if (tower) for (const d of [-1,1])
      k.tube('metal','#573e31',[x+.5+d*.21,high,y+.57],[x+.5+d*.29,high+.85,y+.62],.026,.018);
  }

  // Walk-only perimeter wire and distant ridgelines beyond the playable field.
  function backdrop(k,town,rand) {
    const W=town.width, H=town.height;
    const mat=town.terrain==='desert'?'dirt':'grass';
    for (const [x,z,dx,dz,len] of [[0,0,1,0,W],[W,0,0,1,H],[W,H,-1,0,W],[0,H,0,-1,H]]) {
      if (town.water==='coast' && dz===-1) {
        k.quad('water','#4888a0',[0,-.2,H],[-240,-.2,H+240],[-240,-.2,-240],[0,-.2,0]);
        continue;
      }
      for (let i=0;i<len;i+=3) k.box('timber','#594737',x+dx*i,0,z+dz*i,.09,.86,.09);
      for (const h of [.29,.58,.78]) k.box('metal','#4e4942',x+dx*len/2,h,z+dz*len/2,dx*len+.02,.018,dz*len+.02);
      const edge = (i,d,h)=>[x+dx*(i*len+d*(2*i-1))+dz*d,h,z+dz*(i*len+d*(2*i-1))-dx*d];
      let a=edge(0,0,0), b=edge(0,45,5), c=edge(0,110,14);
      for (let i=1;i<=72;i++) {
        const u=i/72, wave=Math.sin(u*6*Math.PI), p=edge(u,0,0);
        const q=edge(u,45,5+wave*(2+rand())+Math.sin(u*14*Math.PI));
        const r=edge(u,110,14-wave*4+Math.sin(u*16*Math.PI)*(2+rand()*2));
        k.quad(mat,'#aba875',a,p,q,b);
        k.quad('paint',mat==='dirt'?'#c0a88b':'#869088',b,q,r,c);
        // Broken tree silhouettes beyond the wire. Interpolate their roots along the slope.
        if (mat!=='dirt' && rand()<.4) {
          const d=.1+rand()*.46;
          const [X,Y,Z]=p.map((v,n)=>v+(q[n]-v)*d);
          const h=1.4+rand()*3.1;
          k.tube('timber','#594a3e',[X,Y-.12,Z],[X+.25,Y+h,Z],.17,.055);
          for (const s of [-1,1]) k.tube('timber','#594a3e',[X+.14,Y+h*.54,Z],
            [X+s*.69,Y+h*(.74+rand()*.32),Z+s*.44],.09,.025);
        }
        a=p; b=q; c=r;
      }
    }
  }
  return {map,tile,pillbox,wreck,tower,crater,backdrop,gridCorners};
})();

// Woodland and rainforest share the trail network and shelter footprints.
const wilderness = (() => {
  function map(g,town,S) {
    const jungle=town.setting==='jungle';
    const box=(c,x,y,w,h)=>{ g.fillStyle=c; g.fillRect(x,y,w,h); };
    const disc=(c,x,y,r)=>{
      g.fillStyle=c; g.beginPath(); g.arc(x,y,r,0,Math.PI*2); g.fill();
    };
    const grass=jungle ? ['#537e43','#5d8a46','#669749','#729f4d'] : ['#799556','#889f58','#95ac5f','#a2b969'];
    g.save();
    g.scale(S,S);
    town.tiles.forEach((row,y)=>row.forEach((t,x)=>{
      const shade=militaryTerrain.shade(town.terrain,town.seed,x,y);
      box(grass[Math.floor(shade*4)],x,y,1,1);
      const [a,,c]=fieldCorners(town,x,y);
      const light=(a-c)*.35+a*.09;
      if (light) box(light>0 ? `rgba(255,231,135,${light})` : `rgba(15,48,30,${-light})`,x,y,1,1);
    }));
    // Stroke the whole trail before filling it, so bends have a continuous border.
    for (const [r,col] of [[.5,'#86613a'],[.4,'#deb675']]) {
      town.tiles.forEach((row,y)=>row.forEach((t,x)=>{
        if (t!==T.PATH) return;
        if (row[x-1]===T.PATH) box(col,x-.5,y+.5-r,1,r*2);
        if (town.tiles[y-1][x]===T.PATH) box(col,x+.5-r,y-.5,2*r,1);
        disc(col,x+.5,y+.5,r);
      }));
    }
    town.tiles.forEach((row,y)=>row.forEach((t,x)=>{
      if (t===T.TREE) {
        const X=x+.5,Y=y+.5;
        disc('#183a2a99',X+.09,Y+.08,.57);
        if (jungle && militaryTerrain.obstacle('jungle',town.seed,x,y)==='palm') {
          for (let i=0;i<7;i++) {
            const a=i*.898+x+y;
            g.fillStyle=i%2?'#145538':'#2b6c3c';
            g.beginPath(); g.ellipse(X+.27*Math.cos(a),Y+.27*Math.sin(a),.38,.13,a,0,Math.PI*2); g.fill();
          }
          disc('#a4c343',X,Y,.12);
        } else {
          disc(jungle?'#144a31':'#214731',X,Y,.51);
          disc(jungle?'#237940':'#366638',X-.07,Y-.07,.4);
          disc(jungle?'#54a943':'#619046',X-.15,Y-.16,.24);
        }
      } else if (t===T.RAMPART) {
        disc('#38403a',x+.5,y+.5,.62);
        disc('#737b69',x+.5,y+.42,.51);
        disc('#abae91',x+.42,y+.29,.31);
      } else openland.litter(g,town,x,y);
    }));
    for (const b of town.buildings) if (!b.gone && !b.ruined) {
      const cave=b.kind==='cave';
      for (let y=b.y;y<b.y+b.h;y++) for (let x=b.x;x<b.x+b.w;x++) {
        const t=town.tiles[y][x];
        if (t===T.WALL) {
          box(cave?'#313934':'#543526',x,y,1,1);
          box(cave?'#767d70':'#995a31',x+.08,y+.08,.84,.84);
          box(cave?'#a8ab95':'#d19b56',x+.12,y+.1,.74,.15);
        } else box(t===T.DOOR?'#ffe398':cave?'#42483f':'#c29869',x,y,1,1);
      }
    }
    g.restore();
  }

  // A tall trunk leaves the trail legible from below the canopy.
  function tree(k,town,x,y,rand) {
    const jungle=(town.openland ? town.terrain : town.setting)==='jungle', X=x+.5, Z=y+.5, base=groundHeight(town,X,Z);
    const palm=jungle && militaryTerrain.obstacle('jungle',town.seed,x,y)==='palm';
    const pine=!jungle && rand()<.58;
    const h=(pine?4.6:3.2)+rand()*2.1, bark=palm?'#ba966b':'#876246';
    const tx=X+rand()*.4-.2, tz=Z+rand()*.4-.2;
    k.tube('timber',bark,[X,base-.22,Z],[tx,base+h,tz],palm ? .18 : .25,.09);
    if (pine) {
      for (let i=0;i<4;i++) {
        const r=1.1-i*.19, low=base+h*(.32+.17*i);
        const tip=[tx,low+h*.27,tz];
        const point=a=>[tx+Math.sin(a)*r,low+Math.sin(3*a)*.14,tz+Math.cos(a)*r];
        for (let j=0;j<8;j++) {
          const a=j*Math.PI/4+i;
          k.tri('paint',j%2?'#2b633e':'#346e44',point(a),point(a+Math.PI/4),tip);
        }
      }
    } else if (palm) {
      militaryTerrain.fronds(k,rand,tx,base+h,tz,1.7+rand()*.6,k.low?8:12);
    } else {
      const colors=jungle ? ['#216447','#3b8146','#86bb43'] : ['#507e36','#80a345','#659639'];
      crown(k,rand,colors,tx,base+h,tz,1.36,1.06,k.low?11:19,k.low?1.85:1.42);
      for (const s of [-1,1]) {
        k.tube('timber',bark,[tx,base+h-.96,tz],[tx+.86*s,base+h,tz+.42*s],.11,.05);
        if (jungle) k.tube('paint','#406125',[tx+.82*s,base+h,tz+.42*s],
          [tx+.77*s,base+1.6+rand(),tz+.4*s],.027,.019);
      }
    }
    if (jungle || rand()<.36) militaryTerrain.fronds(k,rand,X,base+.18,Z,.49+rand()*.29,k.low?5:8);
  }

  function rock(k,town,x,y,rand) {
    const X=x+.5,Z=y+.5,base=groundHeight(town,X,Z);
    const h=1.05+rand()*1.47;
    const edge=Array.from({length:7},(_,i)=>{
      const a=i*.898+rand()*.1, dx=Math.cos(a), dz=Math.sin(a);
      return [[X+.73*dx,base-.38,Z+.73*dz],[X+.57*dx,base+h*.61,Z+.57*dz],
        [X+(.25+rand()*.24)*dx,base+h+dz*.17,Z+.39*dz]];
    });
    edge.forEach(([a,b,c],i)=>{
      const [d,e,f]=edge[(i+1)%edge.length];
      k.quad('rubble','#888a81',a,b,e,d);
      k.quad('rubble','#b3b0a0',b,c,f,e);
      k.tri('grass','#849b59',c,[X,base+h+.05,Z],f);
    });
  }

  function hut(k,b,jungle,roofs) {
    const {x,y,w,h,door:[dx,dy]}=b, X=x+w/2, Z=y+h/2, face=dy===y?-1:1;
    const front=Z+face*h/2, back=Z-face*h/2, wood='#865233', eave=1.39;
    const wall=jungle?'#f8cd83':'#bd895a';
    const beam=(a,z,width,depth)=>k.box('timber',wood,a,0,z,width,eave,depth);
    k.box('boards','#d1a87c',X,-.1,Z,w,.12,h);
    k.box('planks',wall,X,0,back-face*.5,w,eave,1);
    for (const s of [-1,1]) {
      k.box('planks',wall,X+2*s,0,Z,1,eave,3);
      k.box('planks',wall,X+1.5*s,0,dy+.5,2,eave,1);
      for (const z of [back,front]) beam(X+2.43*s,z,.22,.22);
      beam(X+.57*s,front,.16,.18);
      k.box('timber',wood,X+1.53*s,.32,front,1.8,.1,.09);
      k.box('timber',wood,X+1.53*s,1.02,front,1.8,.1,.09);
      // Shutters, a sill, and a pair of pegged supports for the overhang.
      k.box('timber','#573724',X+1.49*s,.48,front,1.05,.62,.13);
      for (let i=-2;i<=2;i++) k.box('boards',jungle?'#69885e':'#96512d',
        X+1.49*s+i*.18,.52,front+face*.08,.17,.53,.055);
      k.box('timber',wood,X+1.49*s,.46,front,1.16,.07,.31);
      k.tube('timber',wood,[X+s*2.4,.89,front],[X+s*2.4,1.35,front+face*.43],.065,.065);
      k.box('timber',wood,X+1.44*s,0,Z,.13,eave,.16);
      k.box('boards','#b07b49',X+1.39*s,.31,Z-.65*face,.2,.07,1.34);
    }
    k.box('timber',wood,dx+.5,1.06,dy+.5,1,.33,1);
    k.quad('timber',wood,[X-.5,1.06,dy],[X+.5,1.06,dy],[X+.5,1.06,dy+1],[X-.5,1.06,dy+1]);
    k.box('lamp','#ffd895',X,1.12,front+face*.09,.24,.17,.14);
    k.box('timber',wood,X,1.29,front,w+.42,.14,.29);
    // A hanging lantern and a runner mark the open path through the room.
    k.box('paint',jungle?'#365e51':'#913f29',X,.022,Z,1.06,.008,2.85);
    k.box('boards',wood,X,.47,back-face*1.09,2.24,.07,.18);
    for (const d of [-1,1]) {
      k.box('paint','#d3ab6f',X+d*.44,.031,Z,.045,.006,2.8);
      k.box('timber',wood,X+d*.78,.03,back-face*1.07,.11,.44,.11);
    }
    if (!roofs) return;
    k.box('timber',wood,X,1.32,Z,3,.11,.13);
    k.box('metal','#695239',X,1.2,Z,.21,.12,.21);
    k.box('lamp','#ffd48b',X,1.05,Z,.16,.15,.16);
    k.box('metal','#695239',X,1.02,Z,.19,.03,.19);
    const top=jungle?3.15:2.65, ridge=jungle ? .74 : 3;
    const end=(s,d)=>[X+3*s,eave,Z+3*d], peak=d=>[X,top,Z+d*ridge];
    for (const s of [-1,1]) {
      k.quad(jungle?'thatch':'slate',jungle?'#eac17a':'#b67450',end(s,-1),end(s,1),peak(1),peak(-1));
      k.tri(jungle?'thatch':'planks',jungle?'#e1b474':wall,end(-1,s),peak(s),end(1,s));
      for (const d of [-1,1]) k.tube('timber',wood,end(s,d),peak(d),.08,.08);
      k.box('timber',wood,X+3*s,eave-.06,Z,.11,.12,6);
    }
    k.box('timber',wood,X,top-.05,Z,.17,.13,2*ridge+.26);
  }

  function cave(k,town,b,roofs,rand) {
    const {x,y,w,h}=b, X=x+w/2, Z=y+h/2;
    // The lower stone shell stays visible in cutaway. The two passages have
    // separate lintels beneath a continuous, faceted stone canopy.
    k.box('soil','#8c795e',X,-.1,Z,w,.11,h);
    for (let j=y;j<y+h;j++) for (let i=x;i<x+w;i++) {
      const t=town.tiles[j][i];
      if (t===T.WALL) {
        k.box('rubble','#938e81',i+.5,0,j+.5,1,1.4,1);
        k.shape('rubble','#aba692',k.puff,i+.5,.66,j+.5,1.29,1.85,1.28);
        if (!roofs) k.shape('stone','#9e9c89',k.puff,i+.5,1.4,j+.5,1.2,.4+rand()*.6,1.21);
      } else if (t===T.DOOR) {
        k.box('stone','#a19d86',i+.5,1.12,j+.5,1,.28,1);
        k.shape('stone','#bcb498',k.puff,i+.5,1.32,j+.5,1.65,.53,1.43);
      }
    }
    for (const s of [-1,1]) {
      const z=Z+s*3.43;
      for (const d of [-1,1]) {
        k.shape('stone','#a39e8c',k.puff,X+d*2.34,.69,z,2.1,2.6,1.54);
        k.shape('grass','#8f9a55',k.puff,X+d*2.34,1.78,z,1.51,.56,1.12);
      }
      // Mineral seams glint along the side walls, outside the through route.
      for (let i=0;i<6;i++) {
        const a=[X+s*2.39,.02,Z+rand()-.5];
        k.tube('glow',s===1?'#85cec2':'#efbc74',a,[a[0]-s*.15,.18+rand()*.54,a[2]+.1],.065,.001);
      }
    }
    if (!roofs) return;
    const p=(u,v,top)=>{
      const r=Math.hypot(u-w/2,v-h/2), n=Math.sin(u*41+v*17+town.seed);
      return [x+u,top ? Math.max(1.61,4.1-r*.54+n*.43) : 1.4+Math.max(0,3.5-r)*(.23+n*.08),y+v];
    };
    for (let j=0;j<h;j++) for (let i=0;i<w;i++) {
      const a=p(i,j,true), c=p(i+1,j+1,true);
      k.quad(rand()<.38?'grass':'rubble','#b2b294',a,p(i,j+1,true),c,p(i+1,j,true));
      k.quad('stone','#746e68',p(i,j,false),p(i+1,j,false),p(i+1,j+1,false),p(i,j+1,false));
    }
    function rim(i,j,u,v) {
      k.quad('rubble','#9d977f',p(i,j,false),p(i,j,true),p(u,v,true),p(u,v,false));
    }
    for (const i of [0,w]) for (let j=0;j<h;j++) rim(i,j,i,j+1);
    for (const j of [0,h]) for (let i=0;i<w;i++) rim(i,j,i+1,j);
  }

  function draw(k,town,roofs,rng) {
    const jungle=town.setting==='jungle';
    for (const b of town.buildings) if (!b.gone && !b.ruined && k.part(b.x, b.y)) {
      if (b.kind==='hut') hut(k,b,jungle,roofs);
      else cave(k,town,b,roofs,rng(b.x,b.y));
    }
  }

  function backdrop(k,town,rand) {
    const W=town.width, H=town.height;
    for (const [x,z,dx,dz,len] of [[0,0,1,0,W],[W,0,0,1,H],[W,H,-1,0,W],[0,H,0,-1,H]]) {
      const edge=(i,d,h)=>[x+dx*(i*len+d*(2*i-1))+dz*d,h,z+dz*(i*len+d*(2*i-1))-dx*d];
      let a=edge(0,0,0), b=edge(0,9,3), c=edge(0,70,12);
      for (let i=1;i<=len;i++) {
        const t=i/len;
        const p=edge(t,0,0), q=edge(t,9,3+Math.sin(6*t*Math.PI)*1.5);
        const r=edge(t,70,12+Math.sin(4*t*Math.PI)*4+Math.sin(18*t*Math.PI)*2);
        k.quad('grass','#65814b',a,p,q,b);
        k.quad('paint','#5c7864',b,q,r,c);
        const [X,Y,Z]=edge(t,6,q[1]*2/3);
        k.shape('paint','#345537',k.puff,X,Y+1.25,Z,4,5+rand()*5,4);
        a=p; b=q; c=r;
      }
    }
  }
  return {map,draw,tree,rock,backdrop};
})();

// Open land: the look of each landscape, its 2D map, and its trees, rocks, cliffs and water in 3D.
const openland = (() => {
  // ground: five shades for the map. mat and tint: the 3D ground. grass: which plants grow on it (see scenery.js), or none.
  const looks = {
    woodland: { ground: ['#6f8f4a','#7b9b50','#87a657','#93b05f','#9fba68'], mat: 'grass', tint: ['#a8c480','#f4f8c8'], grass: 'medieval',
      cliff: '#8b8172', lip: '#b7ab94', rock: ['#777b74','#a9aba0'], water: '#3f7fa8', shallow: '#86b7bd', bed: '#a08f6c', leaf: ['#274d2f','#3f6f3c','#6a9a4a'], horizon: '#cfe2ea', far: '#6b8a68' },
    jungle: { ground: ['#386b44','#40794b','#478451','#528f53','#5b9659'], mat: 'grass', tint: ['#548566','#bbe09b'], grass: 'modern',
      cliff: '#6f6a58', lip: '#9a9474', rock: ['#5f6a5c','#8d9780'], water: '#2f7f86', shallow: '#78b5a4', bed: '#7c7450', leaf: ['#143e2c','#237040','#5aa943'], horizon: '#b1ddce', far: '#44755a' },
    desert: { ground: ['#cf9b5e','#dba96a','#e5b775','#edc485','#f1ce94'], mat: 'dirt', tint: ['#e9b77b','#fff6cd'], grass: 'west',
      cliff: '#a8623c', lip: '#d08e59', rock: ['#a5653f','#cf8d58'], water: '#3f93a3', shallow: '#9fcfc0', bed: '#d3ac74', leaf: ['#3a5a34','#567d42','#8fa85a'], horizon: '#ffe2b8', far: '#d29a68' },
    alien: { ground: ['#4a3563','#553d70','#61477d','#6d518a','#7a5c97'], mat: 'plaster', tint: ['#4b3180','#8f6cc4'], grass: null,
      cliff: '#2f2a45', lip: '#5b4c80', rock: ['#2c2838','#4b4560'], water: '#08b8b0', shallow: '#4ff0dc', glow: '#0b6f6c', bed: '#33285a', leaf: ['#7a2f7e','#c84f9e','#59f0d0'], horizon: '#f2a3c6', far: '#574a80',
      sky: '#2a1d5e', skyLight: '#b7a0ff', groundLight: '#6a3f78', planet: true },
  };
  const look = town => looks[town.terrain];
  const chance = (town, x, y, n = 0) => { const v = Math.sin(x * 127.1 + y * 311.7 + n * 74.7 + town.seed) * 43758.5453; return v - Math.floor(v); };

  // ---- The 2D map ----
  function map(g, town, S) {
    const L = look(town), { tiles, width: W, height: H, openland: { heights: h } } = town;
    const box = (c, x, y, w = 1, d = 1) => { g.fillStyle = c; g.fillRect(x, y, w, d); };
    const disc = (c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    const wet = t => t === T.WATER || t === T.FORD;
    g.save();
    g.scale(S, S);
    tiles.forEach((row, y) => row.forEach((t, x) => {
      const rise = h[y][x] - h[y + 1][x + 1], high = h[y][x]; // higher ground is lighter
      if (t === T.WATER) box(L.water, x, y);
      else if (t === T.FORD) box(L.shallow, x, y);
      else if (t === T.CLIFF) { // lit from the north-west, with the lip a line of lighter stone
        box(L.cliff, x, y);
        if (rise > 0) box('rgba(255,240,210,.28)', x, y); else box('rgba(0,0,0,.3)', x, y);
        for (let i = 0; i < 3; i++) box(i % 2 ? 'rgba(0,0,0,.18)' : L.lip, x + chance(town, x, y, i) * .7, y + chance(town, x, y, i + 5) * .8, .3, .13);
      } else {
        box(L.ground[Math.min(4, Math.floor(militaryTerrain.shade(town.terrain, town.seed, x, y) * 5))], x, y);
        const light = rise * .4 + high * .075;
        if (light) box(light > 0 ? `rgba(255,244,205,${Math.min(.5, light)})` : `rgba(8,20,24,${Math.min(.5, -light)})`, x, y);
      }
    }));
    // A bright line where land meets water.
    g.strokeStyle = L.lip; g.lineWidth = .14; g.beginPath();
    tiles.forEach((row, y) => row.forEach((t, x) => {
      if (x + 1 < W && wet(t) !== wet(row[x + 1])) { g.moveTo(x + 1, y); g.lineTo(x + 1, y + 1); }
      if (y + 1 < H && wet(t) !== wet(tiles[y + 1][x])) { g.moveTo(x, y + 1); g.lineTo(x + 1, y + 1); }
    }));
    g.stroke();
    tiles.forEach((row, y) => row.forEach((t, x) => {
      const X = x + .5, Y = y + .5;
      if (t === T.TREE) {
        disc('rgba(0,0,0,.28)', X + .1, Y + .1, .53);
        if (town.terrain === 'desert' && chance(town, x, y, 2) < .75) { box(L.leaf[0], X - .12, Y - .44, .24, .88); box(L.leaf[1], X - .4, Y - .1, .8, .2); }
        else { disc(L.leaf[0], X, Y, .52); disc(L.leaf[1], X - .06, Y - .07, .38); disc(L.leaf[2], X - .14, Y - .15, .19); }
      } else if (t === T.RAMPART) {
        disc('rgba(0,0,0,.3)', X + .1, Y + .12, .5);
        g.fillStyle = L.rock[0]; g.beginPath(); for (let i = 0; i < 7; i++) g.lineTo(X + Math.cos(i * .9) * (.4 + .14 * chance(town, x, y, i)), Y + Math.sin(i * .9) * (.4 + .14 * chance(town, x, y, i))); g.fill();
        disc(L.rock[1], X - .1, Y - .12, .24);
      } else litter(g, town, x, y);
    }));
    g.restore();
  }
  // What a blast leaves on the map. Forests use it too, as they do wreck() below.
  function litter(g, town, x, y) {
    const t = town.tiles[y][x], L = look(town);
    if (t === T.RUBBLE) for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? L.rock[0] : L.leaf[0]; g.fillRect(x + .75 * chance(town, x, y, i), y + .75 * chance(town, x, y, i + 9), .24, .16); }
    if (t === T.CRATER) for (const r of [.46, .28]) { g.fillStyle = 'rgba(0,0,0,.33)'; g.beginPath(); g.arc(x + .5, y + .5, r, 0, 7); g.fill(); }
  }

  // ---- 3D ----
  // Everything on the squares of one block, trees and rocks included.
  function block(k, geo, town, x0, y0, size, rng) {
    const L = look(town), { tiles, width: W, height: H, openland: { heights: h } } = town, x1 = Math.min(W, x0 + size), y1 = Math.min(H, y0 + size);
    const mix = (a, b, t) => new k.Color(a).lerp(new k.Color(b), Math.max(0, Math.min(1, t))), hex = c => '#' + c.getHexString();
    // Tints are worked out at the corners, so they run on from square to square.
    const soil = [], sea = [], corner = (list, x, y) => list[(y - y0) * (x1 - x0 + 1) + x - x0];
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const rise = h[y][x] - h[Math.min(y + 1, H)][Math.min(x + 1, W)];
      soil.push(h[y][x] < -.05 ? L.bed : hex(mix(...L.tint, militaryTerrain.shade(town.terrain, town.seed, x, y)).multiplyScalar(1 + .16 * Math.max(-2, Math.min(2, rise)) + .035 * h[y][x])));
      sea.push(hex(mix(L.shallow, L.water, (-.12 - h[y][x]) * 2.4)));
    }
    const sprouts = Math.min(1, 9000 / (W * H)); // a large map is seen from further away
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const placed = town.pads && `${x},${y}` in town.pads, floor = placed && tiles[y][x] !== T.FORD && town.pads[`${x},${y}`] != null; // a building brings its own floor, a wall stands on the ground and a bridge over the water
      const t = tiles[y][x], p = corners(h, x, y), around = list => [corner(list, x, y), corner(list, x, y + 1), corner(list, x + 1, y + 1), corner(list, x + 1, y)], rand = rng(x, y);
      if (t === T.CLIFF) cliff(k, L, p, rand);
      else if (t !== T.WATER && !floor) pave(k, t === T.FORD ? 'dirt' : L.mat, around(soil), p); // nobody sees the bed of deep water
      if (p.some(v => v[1] < -.1)) pave(k, 'water', around(sea), p.map(v => [v[0], -.1, v[2]]));
      if (t === T.FORD) for (let i = 0; i < 2; i++) stone(k, L.rock[1], x + rand(), -.3, y + rand(), .13 + rand() * .13, .26);
      if (t === T.CRATER || t === T.RUBBLE) wreck(k, town, x, y, t, rand);
      if (t === T.TREE) tree(k, geo, L, town, x, y, rand);
      if (t === T.RAMPART) rock(k, geo, L, town, x, y, rand);
      if (t === T.GRASS && !placed && rand() < sprouts) L.grass ? tufts(k, L.grass, rand, x, y) : sprout(k, L, x, y, rand);
      // The cut edge of the map.
      for (const [on, a, b] of [[x === 0, 0, 1], [y === H - 1, 1, 2], [x === W - 1, 2, 3], [y === 0, 3, 0]]) if (on) {
        const low = v => [v[0], -2.2, v[2]], line = v => [v[0], -.1, v[2]];
        k.quad('dirt', L.bed, p[a], low(p[a]), low(p[b]), p[b]);
        if (t === T.WATER || t === T.FORD) k.quad('water', L.water, line(p[a]), p[a], p[b], line(p[b]));
      }
    }
  }

  const at = (h, x, y) => [x, h[y][x], y], corners = (h, x, y) => [at(h, x, y), at(h, x, y + 1), at(h, x + 1, y + 1), at(h, x + 1, y)];
  function pave(k, mat, tints, p) { k.tri(mat, tints.slice(0, 3), p[0], p[1], p[2]); k.tri(mat, [tints[0], tints[2], tints[3]], p[0], p[2], p[3]); }
  // A rough stone of a few faces: r wide, h high, its foot at y.
  function stone(k, tint, x, y, z, r, h, turn = x * 7 + z * 3, mat = 'stone') {
    const ring = (s, up) => Array.from({ length: 5 }, (_, i) => { const a = turn + i * 1.257, w = r * s * (.8 + .4 * Math.abs(Math.sin(turn * 3 + i * 2.1))); return [x + w * Math.cos(a), y + up, z + w * Math.sin(a)]; });
    const a = ring(1.1, 0), b = ring(.8, h * .7), top = [x + r * .12, y + h, z];
    for (let i = 0; i < 5; i++) { const j = (i + 1) % 5; k.quad(mat, tint, a[i], b[i], b[j], a[j]); k.tri(mat, tint, b[i], top, b[j]); }
  }
  // The face of a cliff, broken up by ledges and boulders that lean out of it.
  function cliff(k, L, p, rand) {
    const hi = Math.max(...p.map(v => v[1])), lo = Math.min(...p.map(v => v[1])), tints = p.map(v => v[1] > hi - .25 ? L.lip : L.cliff);
    k.tri('stone', tints.slice(0, 3), p[0], p[1], p[2]); k.tri('stone', [tints[0], tints[2], tints[3]], p[0], p[2], p[3]);
    for (let i = 0; i < (k.low ? 1 : 2); i++) {
      const u = .15 + .7 * rand(), v = .15 + .7 * rand(), [a, b, c, d] = p.map(q => q[1]), y = a * (1 - Math.max(u, v)) + c * Math.min(u, v) + (u > v ? d * (u - v) : b * (v - u)), r = .26 + rand() * .3;
      stone(k, rand() < .5 ? L.cliff : L.lip, p[0][0] + u, y - .34, p[0][2] + v, r, Math.min(hi - y + .4, .4 + rand() * .5));
    }
    if (hi - lo > 1.5) stone(k, L.cliff, p[0][0] + .5, lo - .2, p[0][2] + .5, .52, (hi - lo) * .62, rand() * 6);
  }
  // Drawn at height 0 by code shared with flat maps, moved up to the ground here.
  function lifted(k, up) {
    const to = p => [p[0], p[1] + up, p[2]];
    return { ...k, tri: (m, t, a, b, c) => k.tri(m, t, to(a), to(b), to(c)), quad: (m, t, ...p) => k.quad(m, t, ...p.map(to)), card: (m, t, c, ...r) => k.card(m, t, to(c), ...r),
      tube: (m, t, a, b, ...r) => k.tube(m, t, to(a), to(b), ...r), box: (m, t, x, y, ...r) => k.box(m, t, x, y + up, ...r), shape: (m, t, g, x, y, ...r) => k.shape(m, t, g, x, y + up, ...r) };
  }
  function tree(k, geo, L, town, x, y, rand) {
    if (town.terrain === 'alien') return fungus(k, L, x + .5, groundHeight(town, x + .5, y + .5), y + .5, rand);
    if (town.terrain !== 'desert') return wilderness.tree(k, town, x, y, rand);
    const X = x + .5, Z = y + .5, up = lifted(k, groundHeight(town, X, Z) - .05);
    if (chance(town, x, y, 2) < .75) return cactus(up, geo, rand, X, Z, .9 + rand() * .7);
    const top = [X + rand() * .6 - .3, 2.6 + rand() * 1.4, Z + rand() * .6 - .3];
    up.tube('timber', '#a07a50', [X, 0, Z], top, .15, .08);
    militaryTerrain.fronds(up, rand, ...top, 1.3 + rand() * .5, k.low ? 7 : 11);
  }
  function rock(k, geo, L, town, x, y, rand) {
    const X = x + .5, Z = y + .5, base = groundHeight(town, X, Z);
    if (town.terrain === 'alien') return pillars(k, L, X, base, Z, rand);
    if (town.terrain !== 'desert') return wilderness.rock(k, town, x, y, rand);
    stone(k, L.rock[1], X, base - .3, Z, .66, 1.3 + rand() * 1.1);
    stone(k, L.rock[0], X + .3 * (rand() - .5), base - .2, Z + .5 * (rand() - .5), .5, .7 + rand() * .5, rand() * 6);
  }
  // What a blast leaves behind.
  function wreck(k, town, x, y, t, rand) {
    const L = look(town), dug = t === T.CRATER, dark = new k.Color(L.cliff).multiplyScalar(dug ? .3 : .55), n = k.low ? 6 : 9;
    // Scorched ground: ragged, wider than its square, so that marks side by side run together.
    const spot = (i, r) => { const a = i * 6.2832 / n, X = Math.max(0, Math.min(town.width - .01, x + .5 + r * Math.cos(a))), Z = Math.max(0, Math.min(town.height - .01, y + .5 + r * Math.sin(a))); return [X, groundHeight(town, X, Z) + (r > .5 ? .015 : .03), Z]; };
    const inner = [], outer = [], black = '#' + dark.getHexString(), edge = '#' + dark.lerp(new k.Color(L.bed), .6).getHexString();
    for (let i = 0; i < n; i++) { inner.push(spot(i, .3 + rand() * .12)); outer.push(spot(i, .54 + rand() * .22)); }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      k.tri('dirt', black, inner[i], spot(0, 0), inner[j]);
      k.tri('dirt', [black, edge, edge], inner[i], outer[i], outer[j]); k.tri('dirt', [black, edge, black], inner[i], outer[j], inner[j]);
      if (dug && i % 2) stone(k, L.cliff, outer[i][0], outer[i][1] - .08, outer[i][2], .1 + rand() * .1, .16 + rand() * .1); // thrown up round the rim
    }
    if (!dug) for (let i = 0; i < 6; i++) {
      const X = x + .12 + rand() * .76, Z = y + .12 + rand() * .76, base = groundHeight(town, X, Z);
      if (i % 2) k.tube(town.terrain === 'alien' ? 'paint' : 'timber', L.leaf[0], [X, base + .05, Z], [X + rand() - .5, base + .1 + rand() * .3, Z + rand() - .5], .07, .03);
      else stone(k, L.rock[i % 2], X, base - .06, Z, .08 + rand() * .15, .14 + rand() * .16);
    }
  }
  // ---- Alien plants and stone ----
  const GLOW = ['#5ff5dc', '#ff7ad9', '#a98bff'], CAP = ['#c2439a', '#7d3fc4', '#2a9c9c'];
  // A mushroom: its cap in three rings, and gills underneath that shine.
  function mushroom(k, x, y, z, h, r, kind, lean) {
    const top = [x + lean[0] * h, y + h, z + lean[1] * h], n = k.low ? 6 : 9, ring = (w, up) => Array.from({ length: n }, (_, i) => { const a = i * 6.2832 / n; return [top[0] + r * w * Math.cos(a), top[1] + r * up, top[2] + r * w * Math.sin(a)]; });
    k.tube('paint', '#cdb9ea', [x, y - .15, z], top, .09 + r * .13, .05 + r * .08);
    const rim = ring(1, -.12), mid = ring(.68, .3), stalk = ring(.16, .02), tip = [top[0], top[1] + r * .5, top[2]];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      k.quad('paint', CAP[kind], rim[i], mid[i], mid[j], rim[j]);
      k.tri('paint', CAP[kind], mid[i], tip, mid[j]);
      k.quad('glow', i % 2 ? GLOW[kind] : '#ffffff', stalk[i], rim[i], rim[j], stalk[j]);
    }
    if (!k.low && r > .5) for (let i = 0; i < 4; i++) { const a = i * 1.7 + x, w = .5 * r; stone(k, GLOW[kind], top[0] + w * Math.cos(a), top[1] + r * .34, top[2] + w * Math.sin(a), r * .1, r * .09, a, 'glow'); }
  }
  function fungus(k, L, X, base, Z, rand) {
    const kind = Math.floor(rand() * 3), pick = rand(), lean = () => [rand() * .24 - .12, rand() * .24 - .12];
    if (pick < .66) { // one giant, often with a young one beside it
      mushroom(k, X, base, Z, 1.9 + rand() * 2.3, .75 + rand() * .55, kind, lean());
      if (rand() < .6) mushroom(k, X + .4, base, Z + .35, .5 + rand() * .6, .26, kind, lean());
    } else if (pick < .86) for (let i = 0; i < 4; i++) mushroom(k, X + rand() * .8 - .4, base, Z + rand() * .8 - .4, .5 + rand() * 1.2, .2 + rand() * .22, kind, lean());
    else { // a stalk that curls over, with a lamp at its end
      const a = rand() * 6.28, at = (u, up) => [X + u * Math.cos(a), base + up, Z + u * Math.sin(a)], h = 2.2 + rand() * 1.4, way = [at(0, -.15), at(.05, h * .6), at(.35, h * .95), at(.85, h), at(1.05, h * .8)];
      for (let i = 1; i < way.length; i++) k.tube('paint', '#4f8f86', way[i - 1], way[i], .17 - i * .03, .14 - i * .03);
      stone(k, GLOW[kind], way[4][0], way[4][1] - .3, way[4][2], .19, .36, a, 'glow');
    }
  }
  // Dark six-sided columns, or a spray of crystals. Each side of a crystal has its own shade, since what glows takes none.
  function prism(k, mat, tints, foot, tip, r0, r1, cap) {
    const n = 6, d = [tip[0] - foot[0], tip[2] - foot[2]], ring = (o, r, slant = 0) => Array.from({ length: n }, (_, i) => { const a = i * 1.0472 + foot[0]; return [o[0] + r * Math.cos(a), o[1] + slant * Math.cos(a), o[2] + r * Math.sin(a)]; }), a = ring(foot, r0), b = ring(tip, r1, cap ? 0 : .07);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; k.quad(mat, tints[i % tints.length], a[i], b[i], b[j], a[j]); k.tri(mat, tints[(i + 1) % tints.length], b[i], cap ? [tip[0] + d[0] * .25, tip[1] + cap, tip[2] + d[1] * .25] : tip, b[j]); }
  }
  function pillars(k, L, X, base, Z, rand) {
    if (rand() < .4) {
      const c = rand() < .55 ? ['#39d9c4', '#8dfff0', '#1b9e98'] : ['#e257c0', '#ffa6ec', '#9c2f95'];
      for (let i = 0; i < (k.low ? 3 : 5); i++) { const a = i * 1.257 + rand(), out = i ? .5 + rand() * .4 : .1, h = i ? .6 + rand() * .8 : 1.5 + rand() * 1.1; prism(k, 'glow', c, [X + .18 * Math.cos(a), base - .2, Z + .18 * Math.sin(a)], [X + out * Math.cos(a), base + h, Z + out * Math.sin(a)], .13 + (i ? 0 : .07), .1 + (i ? 0 : .06), .28); }
      return stone(k, L.rock[0], X, base - .2, Z, .5, .42);
    }
    const high = .9 + rand() * 1.4;
    for (let i = 0; i < (k.low ? 4 : 7); i++) { const a = i * 1.0472, w = i ? .42 : 0, x = X + w * Math.cos(a), z = Z + w * Math.sin(a); prism(k, 'stone', [L.rock[0], L.rock[1]], [x, base - .3, z], [x, base + high * (i ? .35 + rand() * .6 : 1.1), z], .25, .24); }
  }
  // Small growth on open ground: mostly dull blades, here and there a few that shine.
  function sprout(k, L, x, y, rand) {
    if (k.bare || rand() > .5) return;
    const glows = rand() < .16, tint = glows ? GLOW[Math.floor(rand() * 3)] : ['#8a5cab', '#6b4690', '#a573bd'][Math.floor(rand() * 3)];
    for (let i = 0; i < 4; i++) {
      const X = x + rand(), Z = y + rand(), base = k.ground(X, Z), a = rand() * 6.28, h = .1 + rand() * .2, c = Math.cos(a) * .035, d = Math.sin(a) * .035;
      k.tri(glows ? 'glow' : 'paint', tint, [X - c, base, Z - d], [X + c, base, Z + d], [X + d * 3, base + h, Z - c * 3]);
    }
  }
  // A ringed planet, painted once. One hangs low behind the map for the view from above, one stands in the sky for Walk.
  let globe;
  function planet(THREE, town, walking) {
    if (!globe) {
      const c = Object.assign(document.createElement('canvas'), { width: 256, height: 128 }), g = c.getContext('2d');
      for (let y = 0; y < 128; y++) { const v = Math.sin(y * .19) * .5 + Math.sin(y * .43 + 1) * .3; g.fillStyle = `hsl(${22 + v * 22},${62 + v * 16}%,${66 + v * 12}%)`; g.fillRect(0, y, 256, 1); }
      const shade = g.createLinearGradient(0, 0, 256, 0); // night falls round one side
      for (const [at, dark] of [[0, .72], [.2, .12], [.36, 0], [.5, .3], [.62, .8], [1, .72]]) shade.addColorStop(at, `rgba(42,24,84,${dark})`);
      g.fillStyle = shade; g.fillRect(0, 0, 256, 128);
      const flat = { fog: false, toneMapped: false }, map = Object.assign(new THREE.CanvasTexture(c), { colorSpace: THREE.SRGBColorSpace });
      globe = { ball: new THREE.SphereGeometry(1, 40, 24), skin: new THREE.MeshBasicMaterial({ ...flat, map }), belt: new THREE.RingGeometry(1.35, 2.05, 64), dust: new THREE.MeshBasicMaterial({ ...flat, color: '#ffd9c4', transparent: true, opacity: .62, side: THREE.DoubleSide }) };
    }
    const f = town.width / 72, [x, y] = town.players[0], away = Math.atan2(town.width / 2 - x, town.height / 2 - y) - .3;
    const all = new THREE.Group();
    all.add(new THREE.Mesh(globe.ball, globe.skin), new THREE.Mesh(globe.belt, globe.dust));
    all.children[1].rotation.set(1.25, .32, 0);
    if (walking) all.position.set(x + 260 * f * Math.sin(away), 125 * f, y + 260 * f * Math.cos(away)); else all.position.set(82 * f, -34 * f, -170 * f);
    all.scale.setScalar((walking ? 40 : 21) * f);
    for (const o of all.children) o.userData.shared = true;
    return all;
  }

  // Low hills all round, seen from the ground. They start at the height of the map's own edge.
  function backdrop(k, town, rand) {
    const L = look(town), W = town.width, H = town.height, h = town.openland.heights;
    for (const [x, z, dx, dz, len] of [[0, 0, 1, 0, W], [W, 0, 0, 1, H], [W, H, -1, 0, W], [0, H, 0, -1, H]]) {
      const point = (i, d, up) => [x + dx * (i * len + d * (2 * i - 1)) + dz * d, up, z + dz * (i * len + d * (2 * i - 1)) - dx * d];
      let last;
      for (let n = 0; n <= len; n++) {
        const i = n / len, edge = h[z + dz * n][x + dx * n], wet = edge < -.05, a = point(i, 0, Math.max(edge, -.1)), b = point(i, 9, wet ? -.1 : 1.5 + Math.sin(6 * i * Math.PI) * .8), c = point(i, 70, 9 + Math.sin(4 * i * Math.PI) * 4 + Math.sin(18 * i * Math.PI) * 2);
        if (last) { k.quad(last.wet && wet ? 'water' : L.mat, last.wet && wet ? L.water : L.tint[0], last.a, a, b, last.b); k.quad('paint', L.far, last.b, b, c, last.c); }
        last = { a, b, c, wet };
      }
    }
  }
  return { look, map, litter, block, wreck, backdrop, planet };
})();

// Buildings a game places with build(): how each kind looks, in 2D and 3D. It knows one building at a time and nothing about the map
// round it, except which neighbours a wall joins.
//
// Every kind is drawn with its front towards +z, on a floor at height 0 that runs from 0, 0 to c.W, c.D. draw() turns and lifts it.
const buildings = (() => {
  const LOOKS = {
    old: { wall: ['brick', '#c99a7e'], wall2: ['ashlar', '#ffffff'], roof: ['slate', '#8f949c'], base: ['stone', '#9b9384'], ground: ['cobble', '#b9ae9a'], beam: ['paint', '#7a5a3e'],
      steel: ['paint', '#7d7468'], tank: ['paint', '#b4714a'], trim: '#4a382b', dark: '#2d2620', glass: '#7f9aa0', light: '#ffb45a', canvas: ['#cbb98d', '#b7a273', '#d8c9a4'], map: '#a9745a' },
    modern: { wall: ['concrete', '#dcd8c6'], wall2: ['corrugated', '#ffffff'], roof: ['paint', '#7e8871'], base: ['concrete', '#8f9086'], ground: ['concrete', '#a7a89d'], beam: ['paint', '#878d84'],
      steel: ['paint', '#a9afa6'], tank: ['paint', '#dcdccf'], trim: '#3f473c', dark: '#262a25', glass: '#6d98a8', light: '#ffd489', canvas: ['#8c8f63', '#7d825a', '#9a986c'], map: '#9aa08c' },
    future: { wall: ['composite', '#e8f0f2'], wall2: ['paint', '#6d7f8d'], roof: ['composite', '#a9bdc6'], base: ['paint', '#4c5963'], ground: ['hex', '#a3b4bc'], beam: ['paint', '#73838f'],
      steel: ['paint', '#a3b1ba'], tank: ['composite', '#dbe6ea'], trim: '#2c3b46', dark: '#18242c', glass: '#5fb8c8', light: '#5bf0e4', canvas: ['#e2ecee', '#cfdde2', '#f0f5f6'], map: '#a9bcc6' },
  };
  // Other colours a variation can have.
  const WALLS = { old: ['#c99a7e', '#e0b48e', '#b98f86', '#d8c7a8', '#c7b19c'], modern: ['#dcd8c6', '#e8d3ab', '#c4d0c0', '#e6e6e2', '#c9b8a4'], future: ['#e8f0f2', '#f4ead8', '#cfe0ea', '#e4dcee', '#d6e8dc'] };
  const STONES = ['#ffffff', '#f3e4c8', '#d3dae6', '#ecd2c4', '#d2dacb'], CASTLE = new Set(['keep', 'tower']);
  const ROOFS = { old: ['#8f949c', '#b5705a', '#9aa68e', '#a68f78'], modern: ['#7e8871', '#8c6656', '#66788a', '#8f8f88', '#a39468'], future: ['#a9bdc6', '#7f9cc0', '#c0b2d0', '#96b8a8'] };
  // How high each kind stands, for its scaffolding and its wreck.
  const HIGH = { barracks: 2.1, tent: 1.5, command: 3.2, motorpool: 2.1, factory: 2.8, refinery: 3, lab: 2.4, power: 2.9, turret: 1, tower: 3.1, keep: 4.6, gate: 1.7 };
  const NAMES = { motorpool: 'motor pool', power: 'power plant', lab: 'science lab', command: 'command post', sandbags: 'sandbags', tower: 'cannon tower', keep: 'castle keep' };

  // Eras drawn in ink have no photographed surfaces, so what they lack becomes flat colour.
  const INKED = {
    c: { brick: 'c_redbrick', stone: 'c_limestone', ashlar: 'c_castle', slate: 'c_shingle', concrete: 'c_pave', asphalt: 'c_asphalt', corrugated: 'c_steel', timber: 'c_oak', planks: 'c_planks', cobble: 'c_cobble', composite: 'c_hull', graphite: 'c_navy', hex: 'c_hexpave', copper: 'c_copper', dirt: 'c_dirt', rubble: 'c_field' },
    t: { brick: 't_redbrick', stone: 't_limestone', ashlar: 't_limestone', slate: 't_shingle', concrete: 't_pave', asphalt: 't_asphalt', corrugated: 't_steel', planks: 't_planks' },
    e: { brick: 'e_redbrick', stone: 'e_limestone', ashlar: 'e_limestone', slate: 'e_shingle', concrete: 'e_pave', asphalt: 'e_asphalt', corrugated: 'e_steel', planks: 'e_planks' },
  };
  const PLAIN = new Set(['paint', 'glass', 'lamp', 'glow', 'fire', 'water', 'smoke']);
  function skin(k, town) {
    const ink = INKED[DRAWN[town.era]];
    if (!ink) return k;
    const as = (m, t) => PLAIN.has(m) ? [m, t] : ink[m] ? [ink[m], '#ffffff'] : ['paint', t];
    return { low: k.low, night: k.night, box: (m, t, ...r) => k.box(...as(m, t), ...r), quad: (m, t, ...r) => k.quad(...as(m, t), ...r), tri: (m, t, ...r) => k.tri(...as(m, t), ...r),
      tube: (m, t, ...r) => k.tube(...as(m, t), ...r), shape: (m, t, ...r) => k.shape(...as(m, t), ...r) };
  }
  const colour = team => team == null ? null : typeof team === 'number' ? PLAYER_COLOURS[team % PLAYER_COLOURS.length] : team;

  // ---- Parts ----
  function shell(c, x0, z0, x1, z1, h, mat = c.L.wall, y = 0) {
    const X = (x0 + x1) / 2, Z = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0;
    c.box(...mat, X, y, Z, w, h, d);
    if (!y) c.box(...c.L.base, X, 0, Z, w + .1, .2, d + .1);
  }
  // A band all the way round in the team's colour.
  const band = (c, x0, z0, x1, z1, y, h = .16) => c.box('paint', c.team, (x0 + x1) / 2, y, (z0 + z1) / 2, x1 - x0 + .07, h, z1 - z0 + .07);
  function flat(c, x0, z0, x1, z1, y, units = 2) {
    const X = (x0 + x1) / 2, Z = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0;
    c.quad(...c.L.roof, [x0, y + .02, z0], [x0, y + .02, z1], [x1, y + .02, z1], [x1, y + .02, z0]);
    for (const s of [-1, 1]) { c.box('paint', c.L.trim, X, y, Z + s * (d / 2), w + .16, .2, .14); c.box('paint', c.L.trim, X + s * (w / 2), y, Z, .14, .2, d + .16); }
    if (!c.old) for (let i = 0; i < units; i++) { // machines on the roof
      const u = x0 + .8 + (w - 1.6) * c.r(20 + i, i / Math.max(1, units - 1)), v = z0 + .7 + (d - 1.4) * c.r(30 + i, .3);
      c.box(...c.L.steel, u, y, v, .7, .34, .55); c.shape('paint', c.L.dark, c.geo.barrel, u, y + .36, v, .4, .05, .4);
    }
  }
  function gable(c, x0, z0, x1, z1, y, rise, mat = c.L.roof, end = c.L.wall) { // the ridge runs from left to right
    const Z = (z0 + z1) / 2, o = .18, drop = rise * o / ((z1 - z0) / 2);
    for (const [z, s] of [[z0, -1], [z1, 1]]) {
      c.quad(...mat, [x0 - o, y + rise, Z], [x1 + o, y + rise, Z], [x1 + o, y - drop, z + s * o], [x0 - o, y - drop, z + s * o]);
      c.box('paint', c.L.trim, (x0 + x1) / 2, y - drop - .05, z + s * o, x1 - x0 + 2 * o, .08, .07);
    }
    for (const x of [x0, x1]) c.tri(...end, [x, y, z0], [x, y, z1], [x, y + rise, Z]);
    c.box('paint', c.L.trim, (x0 + x1) / 2, y + rise - .03, Z, x1 - x0 + 2 * o, .08, .14);
  }
  function vault(c, x0, z0, x1, z1, y, rise, mat, end) { // half a barrel, lying from left to right
    const n = c.low ? 6 : 10, Z = (z0 + z1) / 2, R = (z1 - z0) / 2, at = (x, i) => [x, y + rise * Math.sin(Math.PI * i / n), Z - R * Math.cos(Math.PI * i / n)];
    for (let i = 0; i < n; i++) {
      c.quad(...mat, at(x0, i), at(x0, i + 1), at(x1, i + 1), at(x1, i));
      for (const x of [x0 + .03, x1 - .03]) c.tri(...end, [x, y, Z], at(x, i), at(x, i + 1));
    }
    if (!c.low) for (let x = x0; x <= x1 + .01; x += (x1 - x0) / Math.round((x1 - x0) / 1.2)) for (let i = 0; i < n; i++) c.tube('paint', c.L.trim, at(x, i), at(x, i + 1), .035, .035);
  }
  // The usual roof of the standard building, or any of them on a variation.
  function cover(c, x0, z0, x1, z1, y, usual, units = 2) {
    const kind = ['flat', 'gable', 'vault'][Math.floor(c.r(12, usual === 'flat' ? 0 : .4) * (c.old ? 2 : 3))], end = c.old ? c.L.wall : c.L.wall2, rise = Math.min(1.1, (z1 - z0) * .3);
    if (kind === 'flat') flat(c, x0, z0, x1, z1, y, units); else if (kind === 'gable') gable(c, x0, z0, x1, z1, y, rise, c.L.roof, end); else vault(c, x0, z0, x1, z1, y, rise, c.L.roof, end);
  }
  // Windows along the walls. keep(u, side) false leaves one out, for a door.
  function windows(c, x0, z0, x1, z1, y, { h = .5, w = .62, every = 1.2, sides = 'nsew', keep = () => true } = {}) {
    const row = (from, to, put) => { const n = Math.max(1, Math.floor((to - from - .3) / every)), gap = (to - from) / n; for (let i = 0; i < n; i++) put(from + gap * (i + .5)); };
    const pane = (u, v, a, b) => { c.box('glass', c.L.glass, u, y, v, a, h, b); if (!c.low) c.box('paint', c.L.trim, u, y - .07, v, a + .12 * (a > b), .07, b + .12 * (b > a)); };
    for (const s of sides) {
      if (s === 'n' || s === 's') row(x0, x1, u => keep(u, s) && pane(u, s === 'n' ? z0 : z1, w, .09));
      else row(z0, z1, v => keep(v, s) && pane(s === 'w' ? x0 : x1, v, .09, w));
    }
  }
  function door(c, u, z = c.D, w = .9, h = 1.15) {
    c.box('paint', c.L.trim, u, 0, z, w + .22, h + .12, .12);
    c.box(...(c.old ? ['planks', '#8a6547'] : ['paint', c.team]), u, .02, z + .03, w, h, .1);
    c.box('paint', '#e8c464', u + w * .33, h * .45, z + .09, .07, .07, .04);
    c.box(c.fut ? 'glow' : 'lamp', c.L.light, u, h + .18, z + .06, .34, .07, .08);
  }
  function roller(c, u, z, w = 1.9, h = 1.5) {
    c.box('paint', c.L.trim, u, 0, z, w + .24, h + .14, .12);
    const n = c.low ? 4 : 9;
    for (let i = 0; i < n; i++) c.box(...(c.old ? ['planks', '#93704f'] : c.L.steel), u, i * h / n, z + .04, w, h / n - .03, .1);
    c.box('paint', c.team, u, h + .14, z + .02, w + .24, .13, .14);
  }
  function flag(c, u, v, y, h = 1.7) {
    c.tube(...c.L.steel, [u, y, v], [u, y + h, v], .035, .025);
    c.box('paint', c.team, u + .46, y + h - .55, v, .9, .5, .03);
    if (!c.low) c.box('paint', '#ffffff', u + .46, y + h - .34, v, .91, .08, .035);
  }
  function mast(c, u, v, y, h = 2) {
    for (const [a, b] of [[-1, -1], [1, -1], [0, 1]]) c.tube(...c.L.steel, [u + a * .22, y, v + b * .22], [u, y + h, v], .03, .02);
    for (const f of [.55, .75, .92]) c.box(...c.L.steel, u, y + h * f, v, .8 * (1.2 - f), .04, .04);
    c.box('glow', c.fut ? c.L.light : '#ff4a34', u, y + h, v, .11, .11, .11);
  }
  function dish(c, u, v, y, r = .7) {
    c.tube(...c.L.steel, [u, y, v], [u, y + r * .8, v], .07, .05);
    const n = c.low ? 7 : 12, at = (i, f, up) => { const a = i * Math.PI * 2 / n, x = Math.cos(a) * r * f, z = Math.sin(a) * r * f; return [u + x, y + r * .8 + up + z * -.55, v + z * .83 + up * .55]; };
    for (let i = 0; i < n; i++) { c.quad('paint', '#eef1ec', at(i, .4, .06), at(i + 1, .4, .06), at(i + 1, 1, .3), at(i, 1, .3)); c.tri('paint', '#d9ded8', [u, y + r * .8, v], at(i, .4, .06), at(i + 1, .4, .06)); }
    c.tube(...c.L.steel, at(0, 0, 0), at(0, 0, .75), .025, .015);
  }
  function smoke(c, u, v, y, size = .5, tint = '#8d8882') {
    for (let i = 0; i < (c.low ? 3 : 5); i++) { const s = size * (1 + i * .5); c.shape('smoke', tint, c.geo.leaves, u + i * i * .07 + (c.r(60 + i) - .5) * .3, y + .3 + i * size * .95, v + (c.r(70 + i) - .5) * .3, s, s * .85, s); }
  }
  function chimney(c, u, v, h, r = .3, y = 0) {
    c.tube(...(c.old ? c.L.wall : c.L.steel), [u, y, v], [u, y + h, v], r, r * .74);
    for (const f of [.62, .95]) c.shape('paint', f < .9 ? c.team : c.L.trim, c.geo.barrel, u, y + h * f, v, r * 1.9, .14, r * 1.9);
    c.shape('paint', c.L.dark, c.geo.barrel, u, y + h + .02, v, r * 1.3, .05, r * 1.3);
    smoke(c, u, v, y + h, r * 1.5);
  }
  function tank(c, u, v, r, h, y = 0, mark = true) {
    c.shape(...c.L.tank, c.geo.barrel, u, y + h / 2, v, r * 2, h, r * 2);
    c.shape(...c.L.tank, c.geo.dome, u, y + h, v, r * 2, r * .7, r * 2);
    if (mark) c.shape('paint', c.team, c.geo.barrel, u, y + h * .78, v, r * 2.03, h * .13, r * 2.03);
    c.shape('paint', c.L.trim, c.geo.barrel, u, y + .06, v, r * 2.1, .12, r * 2.1);
    if (c.low) return;
    c.shape('paint', c.L.trim, c.geo.barrel, u, y + h - .02, v, r * 2.06, .06, r * 2.06);
    for (const s of [-.11, .11]) c.tube('paint', c.L.trim, [u + s, y, v + r + .05], [u + s, y + h + .1, v + r + .05], .02, .02);
    for (let i = 1; i < h / .22; i++) c.box('paint', c.L.trim, u, y + i * .22, v + r + .05, .22, .025, .025);
  }
  function pipe(c, r, ...path) {
    for (let i = 1; i < path.length; i++) {
      c.tube(...c.L.steel, path[i - 1], path[i], r, r);
      if (i < path.length - 1) c.shape(...c.L.steel, c.geo.leaves, ...path[i], r * 2.5, r * 2.5, r * 2.5);
    }
  }
  function crates(c, u, v, n = 3) {
    for (let i = 0; i < n; i++) { const s = .42 + c.r(40 + i, .4) * .2; c.box(...(c.old ? ['planks', '#a07c55'] : c.fut ? c.L.wall2 : ['paint', '#7c8158']), u + (i % 2) * .55, i > 1 ? .5 : 0, v + (i >> 1) * .1, s, s * .9, s); }
  }
  function truck(c, u, v) { // two squares wide enough for one, nose to the front
    const paint = c.fut ? '#dfe8ea' : c.old ? '#7a5638' : '#6d7550';
    for (const s of [-1, 1]) for (const w of c.old ? [-.5, .5] : [-.62, 0, .62]) c.shape('paint', '#232627', c.geo.leaves, u + s * .42, .24, v + w, .16, c.old ? .66 : .48, c.old ? .66 : .48);
    c.box('paint', c.L.dark, u, .24, v, .74, .14, 1.75);
    c.box('paint', paint, u, .36, v - .28, .84, .32, 1.15);
    c.box('paint', c.L.canvas[1], u, .68, v - .28, .8, .42, 1.1);
    if (c.old) return;
    c.box('paint', c.team, u, .36, v + .6, .82, .3, .55); c.box('glass', c.L.glass, u, .66, v + .52, .74, .28, .34); c.box('paint', paint, u, .94, v + .5, .8, .06, .42);
  }

  // ---- Parts of a castle ----
  function battlements(c, x0, z0, x1, z1, y) {
    const row = (a, b, put) => { const n = Math.round((b - a) / .72); for (let i = 0; i <= n; i++) put(a + (b - a) * i / n); }, X = (x0 + x1) / 2, Z = (z0 + z1) / 2;
    for (const z of [z0, z1]) { c.box(...c.L.wall, X, y, z, x1 - x0 + .24, .18, .24); row(x0, x1, x => c.box(...c.L.wall, x, y + .18, z, .36, .34, .24)); }
    for (const x of [x0, x1]) { c.box(...c.L.wall, x, y, Z, .24, .18, z1 - z0); row(z0 + .72, z1 - .72, z => c.box(...c.L.wall, x, y + .18, z, .24, .34, .36)); }
  }
  function drum(c, X, Z, R, h, slits = true) { // a round tower up to its battlements, which leave the front, the back and the sides open for guns
    const ring = (mat, r, y, t) => c.shape(...mat, c.geo.barrel, X, y + t / 2, Z, r * 2, t, r * 2);
    ring(c.L.wall, R, 0, h); ring(c.L.base, R + .1, 0, .4); ring(c.L.wall, R + .12, h - .22, .4); ring(['paint', c.team], R + .03, h - .62, .16);
    if (slits) for (const y of [1.1, 2.5, 3.9]) if (y < h - .9) for (const [dx, dz] of ARMS) c.box(c.fut ? 'glow' : 'paint', c.fut ? c.L.light : c.L.dark, X + dx * R * .97, y, Z + dz * R * .97, dx ? .1 : .11, .55, dz ? .1 : .11); // slits
    for (let i = 0; i < 8; i++) { const a = (i + .5) * Math.PI / 4; c.box(...c.L.wall, X + Math.cos(a) * R, h + .18, Z + Math.sin(a) * R, .34, .32, .34); }
  }
  function spire(c, X, Z, R, y) {
    if (c.fut) { c.shape(...c.L.roof, c.geo.dome, X, y, Z, R * 2.2, R * 1.9, R * 2.2); return c.box('glow', c.L.light, X, y + R * .9, Z, .14, .4, .14); }
    c.shape(...c.L.roof, c.geo.cone, X, y + R, Z, R * 2.7, R * 2, R * 2.7); c.tube(...c.L.steel, [X, y + R * 1.8, Z], [X, y + R * 2 + .6, Z], .03, .02);
    c.box('paint', c.team, X + .24, y + R * 2 + .3, Z, .46, .24, .03);
  }
  function cannon(c, X, y, Z, dx, dz, s = 1) { // its barrel points along dx, dz
    const at = (f, up, side = 0) => [X + (dx * f + dz * side) * s, y + up * s, Z + (dz * f + dx * side) * s], block = (mat, f, up, long, high, wide) => c.box(...mat, ...at(f, up), (dx ? long : wide) * s, high * s, (dz ? long : wide) * s);
    if (c.old) {
      block(c.L.beam, -.15, .08, .95, .2, .32);
      for (const f of c.low ? [.1] : [-.4, .15]) for (const i of [-1, 1]) c.shape(...c.L.beam, c.geo.leaves, ...at(f, .17, i * .22), (dx ? .34 : .1) * s, .34 * s, (dz ? .34 : .1) * s);
      c.tube('metal', '#5b5a58', at(-.55, .36), at(.85, .46), .17 * s, .11 * s); c.tube('metal', '#6a6967', at(.76, .454), at(.9, .464), .145 * s, .145 * s); c.tube('metal', '#5b5a58', at(-.55, .36), at(-.68, .35), .17 * s, .03 * s);
      return c.tube('paint', '#141312', at(.9, .464), at(.915, .465), .145 * s, 0);
    }
    c.shape(...c.L.steel, c.geo.barrel, ...at(0, .15), .5 * s, .3 * s, .5 * s); block(c.fut ? c.L.wall : ['paint', '#5c6444'], 0, .26, .6, .36, .6);
    for (const i of [-.13, .13]) { c.tube(...(c.fut ? c.L.wall2 : ['paint', '#747a72']), at(.2, .46, i), at(1.05, .56, i), .06 * s, .045 * s); if (c.fut) c.box('glow', c.L.light, ...at(1.05, .53, i), .1 * s, .1 * s, .1 * s); else c.tube('paint', c.L.dark, at(.95, .55, i), at(1.1, .567, i), .07 * s, .07 * s); }
  }
  function portal(c, u, z, w, h) { // a round arch with a pair of doors in it
    const n = c.low ? 4 : 8, R = w / 2, at = i => [u - Math.cos(Math.PI * i / n) * R, h + Math.sin(Math.PI * i / n) * R, z + .05], wood = c.fut ? ['paint', c.team] : c.old ? ['planks', '#8a6547'] : c.L.steel;
    c.box(...wood, u, .02, z, w, h, .1); c.box('paint', c.L.dark, u, .02, z + .055, .05, h + R * .8, .02);
    for (let i = 0; i < n; i++) { c.tri(...wood, [u, h, z + .05], at(i), at(i + 1)); c.tube(...c.L.base, at(i), at(i + 1), .1, .1); }
    for (const s of [-1, 1]) { c.box(...c.L.base, u + s * (R + .02), 0, z + .02, .2, h, .2); for (const y of [.35, h - .15]) c.box('metal', '#4d4a47', u + s * R * .5, y, z + .05, R * .8, .08, .03); c.box('lamp', c.L.light, u + s * (R + .3), h, z + .08, .12, .2, .12); }
  }

  // ---- The kinds ----
  const KINDS = {
    barracks(c) {
      const { W, D } = c, u = c.door, z0 = .35, z1 = D - .3, x0 = .3, x1 = W - .3;
      const hut = c.style === 'modern' && c.r(13, 0) < .6;
      if (hut) { // a Quonset hut
        c.box(...c.L.base, W / 2, 0, D / 2, W - .4, .22, D - .4);
        vault(c, x0, z0, x1, z1, .22, 2, c.L.wall2, c.L.wall);
        c.box(...c.L.wall2, u, .1, D - .55, 1.7, 1.5, .9); c.box('paint', c.L.trim, u, 1.6, D - .55, 1.9, .1, 1.1);
        for (const s of [-1, 1]) c.box('glass', c.L.glass, W / 2 + s * (W / 2 - .29), .8, D / 2, .06, .5, .9);
        for (let i = 0; i < 4; i++) { const x = 1 + i * (W - 2) / 3; if (Math.abs(x - u) > 1.2) c.box('glass', c.L.glass, x, .85, D - .52, .7, .42, .5); }
      } else {
        const h = 1.45;
        shell(c, x0, z0, x1, z1, h, c.old ? ['planks', '#c39a6c'] : c.L.wall);
        windows(c, x0, z0, x1, z1, .6, { keep: (a, s) => s !== 's' || Math.abs(a - u) > .9 });
        if (c.style === 'modern') gable(c, x0, z0, x1, z1, h, .8);
        else if (c.old) { gable(c, x0, z0, x1, z1, h, 1.15, c.L.roof, ['planks', '#b38b60']); c.box(...c.L.wall, W * (.15 + .7 * c.r(1, .9)), h, D / 2 - .5, .45, 1.5, .45); }
        else { vault(c, x0, z0, x1, z1, h, .75, c.L.roof, c.L.wall2); c.box('glow', c.L.light, W / 2, h - .06, z1 + .02, W - .7, .05, .05); }
      }
      if (!hut) { band(c, x0, z0, x1, z1, 1.2); door(c, u, D - .3); } else { door(c, u, D - .1); c.box('paint', c.team, u, 1.42, D - .08, 1.72, .16, .06); }
      if (c.r(2, 0) > .5) mast(c, W - .9, D / 2, hut ? 2.1 : 1.9, 1.5);
    },
    tent(c) {
      const { W, D } = c, u = c.door, x0 = .25, x1 = W - .25, cloth = ['paint', c.L.canvas[Math.floor(c.r(3, 0) * 3) % 3]], z0 = .3, z1 = D - .35;
      if (c.fut) { // a dome of panels
        c.shape(...c.L.wall, c.geo.dome, W / 2, .1, D / 2 - .1, W - .5, 3, D - .9); c.shape(...c.L.base, c.geo.barrel, W / 2, .07, D / 2 - .1, W - .3, .14, D - .7);
        c.shape('glow', c.L.light, c.geo.barrel, W / 2, .3, D / 2 - .1, W - .49, .05, D - .89); c.shape('paint', c.team, c.geo.barrel, W / 2, 1.46, D / 2 - .1, .9, .16, 1);
        c.box(...c.L.wall2, u, 0, D - .6, 1.2, 1.3, .8); return door(c, u, D - .2, .8, 1.05);
      }
      const h = .85, top = 1.75, X = W / 2;
      for (const s of [-1, 1]) {
        const e = X + s * (W / 2 - .25);
        c.quad(...cloth, [e, 0, z0], [e, 0, z1], [e, h, z1], [e, h, z0]);
        c.quad(...cloth, [e + s * .12, h - .05, z0 - .12], [e + s * .12, h - .05, z1 + .12], [X, top, z1 + .12], [X, top, z0 - .12]);
        for (const z of [z0, z1]) { c.quad(...cloth, [X, 0, z], [e, 0, z], [e, h, z], [X, h, z]); c.tri(...cloth, [X, h, z], [e, h, z], [X, top, z]); }
        if (!c.low) for (let i = 0; i < 3; i++) { const z = z0 + .2 + i * (z1 - z0 - .4) / 2; c.tube('paint', '#d9cfae', [e, h, z], [X + s * (W / 2 - .03), .03, z], .015, .015); c.box(...c.L.beam, X + s * (W / 2 - .04), 0, z, .07, .16, .07); }
      }
      c.box('paint', c.team, X, top - .05, (z0 + z1) / 2, .3, .09, z1 - z0 + .3);
      c.tri('paint', c.L.dark, [u - .42, 0, z1 + .02], [u + .42, 0, z1 + .02], [u, 1.35, z1 + .02]);
      for (const s of [-1, 1]) c.tri(...cloth, [u + s * .42, 0, z1 + .04], [u + s * .7, 0, z1 + .3], [u, 1.36, z1 + .04]); // the flaps
    },
    command(c) {
      const { W, D } = c, u = c.door, x1 = W - .3, h = 1.6, floors = c.r(14, 0) > .5 ? 3 : 2, top = h * floors;
      if (c.fut) {
        const at = (i, s, y) => { const a = (i + .5) * Math.PI / 4, X = W / 2, Z = D / 2; return [X + Math.cos(a) * s * (W / 2 - .1), y, Z + Math.sin(a) * s * (D / 2 - .1)]; };
        const ring = (mat, a, ya, b, yb) => { for (let i = 0; i < 8; i++) c.quad(...mat, at(i, a, ya), at(i + 1, a, ya), at(i + 1, b, yb), at(i, b, yb)); };
        ring(c.L.base, 1, 0, .98, .25); ring(c.L.wall, .97, .25, .72, 1.9); ring(['glass', c.L.glass], .74, 1.9, .86, 2.5); ring(['glow', c.L.light], .75, 1.84, .75, 1.92); ring(c.L.wall2, .9, 2.5, .8, 2.85); ring(c.L.roof, .8, 2.85, 0, 2.95);
        ring(['paint', c.team], .85, 1.15, .82, 1.35);
        c.box(...c.L.wall2, u, 0, D - .7, 1.5, 1.4, 1.1); door(c, u, D - .14);
        mast(c, W / 2 + .7, D / 2 - .5, 2.9, 1.7); return dish(c, W / 2 - .8, D / 2, 2.9, .62);
      }
      shell(c, .3, .3, x1, D - .3, top, c.old ? c.L.wall2 : c.L.wall);
      for (let y = .6; y < top; y += h) windows(c, .3, .3, x1, D - .3, y, { keep: (a, s) => y > 1 || s !== 's' || Math.abs(a - u) > .95 });
      band(c, .3, .3, x1, D - .3, h - .04); flat(c, .3, .3, x1, D - .3, top, 2); door(c, u, D - .3);
      c.box(...c.L.base, u, 1.38, D - .12, 1.7, .1, .7);
      if (c.old) for (let i = 0; i <= 8; i++) for (const z of [.3, D - .3]) c.box(...c.L.wall2, .4 + i * (W - .8) / 8, top + .15, z, .4, .34, .24); // battlements
      else { dish(c, 1.2, 1.2, top, .7); mast(c, W - 1.1, 1.1, top, 1.9); }
      flag(c, c.r(4, 1) > .5 ? W - .7 : .7, D - .7, top + .1, 1.8);
    },
    motorpool(c) {
      const { W, D } = c, z1 = 2.8, h = 1.95;
      shell(c, .2, .2, W - .2, z1, h, c.old ? c.L.wall : c.L.wall2);
      windows(c, .2, .2, W - .2, z1, 1.1, { sides: 'new', h: .4 });
      cover(c, .2, .2, W - .2, z1, h, c.old ? 'gable' : 'flat');
      band(c, .2, .2, W - .2, z1, h - .3);
      roller(c, 1.55, z1); roller(c, W - 1.55, z1); door(c, c.door, z1, .8);
      // Painted bays, two vehicles, a pump and a store of drums.
      for (let i = 0; i <= 4; i++) c.box('paint', '#e6e2cf', 1 + i * 1.5, .035, 6, .06, .01, 2.1);
      truck(c, 1.75, 6); if (c.r(5, 1) > .3) truck(c, W - 1.75, 6); else crates(c, W - 2.1, 6, 4);
      c.box('paint', c.team, W - .5, 0, 3.6, .4, .95, .34); c.box('paint', '#f2efe2', W - .5, .5, 3.79, .26, .22, .03); c.box('paint', c.L.trim, W - .5, .95, 3.6, .5, .07, .44);
      for (let i = 0; i < 4; i++) c.shape(...(c.old ? ['timber', '#8b6544'] : ['paint', i % 2 ? c.team : '#50635a']), c.geo.barrel, .28 + (i % 2) * .42, .32, 3.3 + (i >> 1) * .42, .4, .62, .4);
    },
    factory(c) {
      const { W, D } = c, h = 1.9, z0 = .3, z1 = D - .4, x0 = .3, x1 = W - .3, n = 2 + Math.floor(c.r(15, .5) * 3), step = (x1 - x0) / n;
      shell(c, x0, z0, x1, z1, h, c.old ? c.L.wall : c.L.wall2);
      windows(c, x0, z0, x1, z1, .95, { h: .55, keep: (a, s) => s !== 's' || a < 1.4 });
      for (let i = 0; i < n; i++) { // a saw-tooth roof with glass towards the light
        const a = x0 + i * step, b = a + step, t = h + 1;
        c.quad(...c.L.roof, [a, h, z0], [a, h, z1], [b, t, z1], [b, t, z0]);
        c.quad('glass', c.L.glass, [b, h, z0], [b, h, z1], [b, t, z1], [b, t, z0]);
        for (const z of [z0, z1]) c.tri(...(c.old ? c.L.wall : c.L.wall2), [a, h, z], [b, h, z], [b, t, z]);
        c.box('paint', c.L.trim, b, t - .05, (z0 + z1) / 2, .1, .1, z1 - z0 + .1);
        if (!c.low) for (let v = z0 + .8; v < z1; v += .9) c.box('paint', c.L.trim, b + .02, h, v, .05, 1, .05);
      }
      band(c, x0, z0, x1, z1, h - .22);
      roller(c, 3, z1, 2.2, 1.45); door(c, c.door, z1, .8);
      for (let i = 0; i < 1 + Math.floor(c.r(6, .4) * 3); i++) chimney(c, 1 + i * 1.3, .85, 4.6 - i * .5, .32);
      if (c.fut) c.box('glow', c.L.light, W / 2, .32, z1 + .03, W - .7, .05, .05);
      crates(c, W - 1, D - .28, 2);
    },
    refinery(c) {
      const { W } = c;
      // Three distillation columns with walkways at the back left, a cracking unit beside the lane, tanks at the front.
      for (const [i, [u, high, r]] of [[.75, 3.6, .42], [1.75, 4.6, .5], [2.55, 2.9, .34]].entries()) {
        const h = high * (.75 + .5 * c.r(16 + i, .5));
        c.shape(...c.L.tank, c.geo.barrel, u, h / 2, 1.2, r * 2, h, r * 2); c.shape(...c.L.tank, c.geo.dome, u, h, 1.2, r * 2, r, r * 2);
        for (let y = 1; y < h; y += 1.15) { c.shape(...c.L.steel, c.geo.barrel, u, y, 1.2, r * 2 + .5, .06, r * 2 + .5); if (!c.low) c.shape('paint', c.L.trim, c.geo.barrel, u, y + .3, 1.2, r * 2 + .5, .03, r * 2 + .5); }
        c.shape('paint', c.team, c.geo.barrel, u, h - .35, 1.2, r * 2.04, .22, r * 2.04);
      }
      c.box(...c.L.base, 1.5, 0, 1.5, 2.9, .16, 2.7);
      shell(c, 4.3, .3, 8.7, 1.5, 1.3, c.old ? c.L.wall : c.L.wall2); flat(c, 4.3, .3, 8.7, 1.5, 1.3, 2); band(c, 4.3, .3, 8.7, 1.5, 1);
      for (let i = 0; i < 4; i++) tank(c, 4.85 + i * 1.1, 2.3, .42, 1.2, 0, i % 2 === 0);
      tank(c, 1.5, 5, 1.05, 1.5);
      const ball = c.r(19, 0) > .5; // gas is kept in balls
      for (const u of [5, 8]) if (!ball) tank(c, u, 5, .82, 1.9); else {
        c.shape(...c.L.tank, c.geo.leaves, u, 1.25, 5, 1.8, 1.8, 1.8); c.shape('paint', c.team, c.geo.barrel, u, 1.25, 5, 1.76, .16, 1.76);
        for (let i = 0; i < 6; i++) c.tube(...c.L.beam, [u + Math.cos(i * 1.047) * .78, 0, 5 + Math.sin(i * 1.047) * .78], [u + Math.cos(i * 1.047) * .74, 1.3, 5 + Math.sin(i * 1.047) * .74], .05, .05);
      }
      // Pipes cross the lanes on racks, above head height.
      for (const [i, y] of [1.75, 2, 2.25].entries()) { pipe(c, .07, [2.6, y, 1 + i * .2], [4.6 + i, y, 1 + i * .2], [4.6 + i, 1.3, 1 + i * .2]); pipe(c, .07, [1.2 + i * .3, y, 1.7], [1.2 + i * .3, y, 4.4], [1.2 + i * .3, 1.4, 4.7]); }
      pipe(c, .09, [5, 1.9, 5], [5, 2.5, 5], [8, 2.5, 5], [8, 1.9, 5]); pipe(c, .09, [6.5, 2.5, 5], [6.5, 2.5, 2.3], [6.5, 1.2, 2.3]);
      for (const v of [.9, 1.5]) { for (const u of [2.95, 4.05]) c.tube(...c.L.beam, [u, 0, v], [u, 2.35, v], .06, .06); c.box(...c.L.beam, 3.5, 2.3, v, 1.2, .08, .1); }
      for (const u of [.9, 2.1]) { for (const v of [2.95, 4.05]) c.tube(...c.L.beam, [u, 0, v], [u, 2.35, v], .06, .06); c.box(...c.L.beam, u, 2.3, 3.5, .1, .08, 1.2); }
      // The flare.
      c.tube(...c.L.steel, [W - .4, 0, .5], [W - .4, 5.4, .5], .1, .07); c.shape('fire', '#ffffff', c.geo.cone, W - .4, 5.75, .5, .34, .8, .34);
      smoke(c, W - .4, .5, 6, .35, '#5f5b57');
      // The control hut by the door.
      shell(c, .2, 6.15, 2.8, 6.85, 1.3); flat(c, .2, 6.15, 2.8, 6.85, 1.3, 0); door(c, c.door, 6.85, .7, 1); c.box('glass', c.L.glass, .6, .6, 6.87, .5, .4, .06); c.box('glass', c.L.glass, 2.35, .6, 6.87, .5, .4, .06);
    },
    lab(c) {
      const { W, D } = c, u = c.door, h = 1.55;
      shell(c, .3, 2.4, W - .3, D - .3, h); windows(c, .3, 2.4, W - .3, D - .3, .5, { h: .7, w: .85, keep: (a, s) => s !== 's' || Math.abs(a - u) > .9 });
      flat(c, .3, 2.4, W - .3, D - .3, h, 1); band(c, .3, 2.4, W - .3, D - .3, h - .24); door(c, u, D - .3);
      // The dome: an observatory, a radome or a glass house.
      const X = 2.1, Z = 2, R = 1.75;
      c.shape(...(c.old ? c.L.wall : c.L.wall2), c.geo.barrel, X, .85, Z, R * 2, 1.7, R * 2); c.shape('paint', c.L.trim, c.geo.barrel, X, 1.72, Z, R * 2.08, .12, R * 2.08);
      c.shape(...(c.old ? ['paint', '#7fae98'] : c.fut ? [c.night ? 'paint' : 'glass', c.L.glass] : ['paint', '#f1f2ec']), c.geo.dome, X, 1.78, Z, R * 2, R * 1.9, R * 2);
      if (c.old) { c.box('paint', c.L.dark, X, 2.4, Z + R * .62, .5, .95, .8); c.tube('paint', '#c9974f', [X, 2.7, Z + .5], [X, 3.7, Z + R + .7], .17, .24); }
      else if (c.fut) for (let i = 0; i < 3; i++) c.shape('glow', i ? c.L.light : '#ff7ad9', c.geo.leaves, X + Math.cos(i * 2.1) * .5, 2.4 + i * .25, Z + Math.sin(i * 2.1) * .5, .5, .5, .5);
      else for (const y of [2.1, 2.7]) c.shape('paint', '#cfd4cc', c.geo.barrel, X, y, Z, (y < 2.5 ? 3.46 : 2.98), .04, (y < 2.5 ? 3.46 : 2.98));
      // Gas bottles, and an annexe with a mast or a dish.
      shell(c, 4.1, .4, W - .3, 2.4, 1.2, c.L.wall2); flat(c, 4.1, .4, W - .3, 2.4, 1.2, 0);
      if (c.old) chimney(c, 4.9, 1.2, 1.7, .24, 1.2); else if (c.r(7, 0) > .5) mast(c, 4.9, 1.4, 1.2, 2.2); else dish(c, 4.9, 1.4, 1.2, .8);
      for (let i = 0; i < 3; i++) tank(c, 4.35 + i * .42, D - 3.85 + 1.2, .17, 1, 1.56, false);
    },
    power(c) {
      const { W, D } = c, h = 1.8;
      shell(c, 3.6, 3.1, W - .3, D - .3, h, c.old ? c.L.wall : c.L.wall2); windows(c, 3.6, 3.1, W - .3, D - .3, .8, { h: .6, sides: 'nes', keep: (a, s) => s !== 's' || Math.abs(a - c.door) > .8 });
      cover(c, 3.6, 3.1, W - .3, D - .3, h, c.old ? 'gable' : 'flat');
      band(c, 3.6, 3.1, W - .3, D - .3, h - .26); door(c, c.door, D - .3, .8);
      if (c.old) { // a boiler house with tall stacks and a coal heap
        shell(c, .3, .3, W - .3, 3.1, 2.4); gable(c, .3, .3, W - .3, 3.1, 2.4, .9); windows(c, .3, .3, W - .3, 3.1, 1.2, { h: .8, sides: 'nw' });
        for (const u of [1.2, 2.9]) chimney(c, u, 3.5, 5.6, .42);
        c.shape('paint', '#2a2725', c.geo.cone, 1.8, .45, D - 1, 2.4, .95, 1.5);
      } else if (c.fut) { // a reactor held between rings
        c.shape(...c.L.base, c.geo.barrel, 2.1, .35, 2.3, 3.7, .7, 3.7); c.shape('glow', c.L.light, c.geo.leaves, 2.1, 2.1, 2.3, 1.9, 1.9, 1.9);
        for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, x = Math.cos(a), z = Math.sin(a), at = (r, y) => [2.1 + x * r, y, 2.3 + z * r]; c.tube(...c.L.wall2, at(1.6, .6), at(1.45, 2.2), .14, .1); c.tube(...c.L.wall2, at(1.45, 2.2), at(.5, 3.4), .1, .06); }
        c.shape(...c.L.wall, c.geo.barrel, 2.1, 3.45, 2.3, 1.3, .22, 1.3); c.shape('paint', c.team, c.geo.barrel, 2.1, .72, 2.3, 3.5, .1, 3.5);
        for (const v of [1, 1.9, 2.7]) tank(c, 5.2, v - .1, .36, 1.6, 0, false);
      } else if (c.r(10, 0) > .5) { // oil fired: a boiler block with a row of stacks
        shell(c, .4, .4, 3.4, 3.6, 2.6, c.L.wall2); flat(c, .4, .4, 3.4, 3.6, 2.6, 1); band(c, .4, .4, 3.4, 3.6, 2.2);
        for (let i = 0; i < 3; i++) chimney(c, 4.2 + i * 1.05, 1.3, 5.2, .3);
        tank(c, 1.3, 4.6, .6, .9, 0, false);
      } else { // a cooling tower
        const n = c.low ? 10 : 18, X = 1.95, Z = 2.2, prof = [[0, 1.65], [.9, 1.42], [1.9, 1.2], [2.9, 1.08], [3.7, 1.12], [4.3, 1.24]], at = (i, [y, r]) => [X + Math.cos(i * Math.PI * 2 / n) * r, y, Z + Math.sin(i * Math.PI * 2 / n) * r];
        for (let j = 1; j < prof.length; j++) for (let i = 0; i < n; i++) c.quad(...c.L.wall, at(i, prof[j - 1]), at(i + 1, prof[j - 1]), at(i + 1, prof[j]), at(i, prof[j]));
        for (let i = 0; i < n; i++) c.quad('paint', c.team, at(i, [3.75, 1.14]), at(i + 1, [3.75, 1.14]), at(i + 1, [4.02, 1.2]), at(i, [4.02, 1.2]));
        c.shape('paint', '#3b3f3a', c.geo.barrel, X, 3.6, Z, 2.1, .05, 2.1); smoke(c, X, Z, 4, 1.1, '#e6e6e2');
        for (const v of [.9, 2]) { c.box(...c.L.steel, 5.2, .1, v, 1.3, .9, .7); for (const s of [-.35, 0, .35]) c.tube('paint', '#7c4c36', [5.2 + s, 1, v], [5.2 + s, 1.45, v], .08, .05); } // transformers
        pipe(c, .13, [2.6, .6, 3.4], [2.6, .6, 4.2], [3.7, .6, 4.2]);
      }
      if (!c.old) for (let i = 0; i < 3; i++) c.box(...c.L.base, .8 + i * .9, 0, D - .9, .6, .5 + c.r(8 + i, .3) * .3, .8);
    },
    turret(c) {
      const X = 1, Z = 1;
      c.shape(...(c.old ? c.L.wall2 : c.L.base), c.geo.barrel, X, .4, Z, 1.9, .8, 1.9); c.shape('paint', c.team, c.geo.barrel, X, .56, Z, 1.94, .16, 1.94);
      if (c.old) { // a cannon on a stone drum
        for (let i = 0; i < 7; i++) { const a = Math.PI * (.75 + i * .25); c.box(...c.L.wall2, X + Math.cos(a) * .82, .8, Z + Math.sin(a) * .82, .34, .3, .34); }
        c.box(...c.L.beam, X, .82, Z - .1, .5, .22, .9); for (const s of [-1, 1]) c.shape(...c.L.beam, c.geo.leaves, X + s * .33, 1, Z + .1, .12, .46, .46);
        return c.tube('metal', '#5b5a58', [X, 1.12, Z - .55], [X, 1.3, Z + 1.05], .2, .13);
      }
      c.shape(...c.L.wall2, c.geo.barrel, X, .95, Z, 1.1, .3, 1.1);
      if (c.fut) {
        c.shape(...c.L.wall, c.geo.dome, X, 1.05, Z, 1.3, 1.1, 1.3); c.tube(...c.L.wall2, [X, 1.4, Z], [X, 1.55, Z + 1.2], .15, .11);
        for (const f of [.55, .8, 1.05]) c.shape('glow', c.L.light, c.geo.leaves, X, 1.42 + f * .11, Z + f, .36, .36, .1);
        return;
      }
      c.box('paint', '#6d7550', X, 1.05, Z - .1, .95, .6, 1); c.box('paint', '#5c6444', X, 1.15, Z + .42, .8, .4, .16); c.box('paint', c.team, X, 1.65, Z - .15, .5, .06, .5);
      const one = c.r(18, 0) > .5, w = one ? 1.7 : 1; // one heavy gun or two light ones
      for (const s of one ? [0] : [-.2, .2]) { c.tube('paint', '#747a72', [X + s, 1.35, Z + .4], [X + s, 1.5, Z + 1.3], .075 * w, .055 * w); c.tube('paint', c.L.dark, [X + s, 1.48, Z + 1.18], [X + s, 1.51, Z + 1.36], .09 * w, .09 * w); }
      c.tube(...c.L.steel, [X - .4, 1.6, Z - .4], [X - .46, 2.4, Z - .5], .02, .01);
    },
    tower(c) {
      const X = 1.5, Z = 1.5, h = 3.1;
      drum(c, X, Z, 1.2, h, false); c.shape(...c.L.roof, c.geo.barrel, X, h + .19, Z, 2.1, .02, 2.1);
      for (const [dx, dz] of [[0, 1], [1, 0], [-1, 0]]) { // a gun below in each of three walls
        c.box('paint', c.L.dark, X + dx * 1.17, 1.72, Z + dz * 1.17, dx ? .1 : .42, .4, dz ? .1 : .42);
        c.tube('metal', '#5b5a58', [X + dx, 1.9, Z + dz], [X + dx * 1.45, 1.93, Z + dz * 1.45], .12, .1); c.tube('paint', '#141312', [X + dx * 1.45, 1.93, Z + dz * 1.45], [X + dx * 1.46, 1.93, Z + dz * 1.46], .1, 0);
      }
      if (c.style === 'modern') cannon(c, X, h + .2, Z - .2, 0, 1, 1.45); // one heavy mount
      else for (const [dx, dz] of [[0, 1], [1, 0], [-1, 0]]) cannon(c, X + dx * .74, h + .2, Z + dz * .74, dx, dz, .72);
      if (c.old && c.r(21, 0) > .5) { // under a roof on posts
        for (const a of [1, 3, 5, 7]) c.tube(...c.L.beam, [X + Math.cos(a * Math.PI / 4) * 1.05, h + .4, Z + Math.sin(a * Math.PI / 4) * 1.05], [X + Math.cos(a * Math.PI / 4) * 1.05, h + 1.45, Z + Math.sin(a * Math.PI / 4) * 1.05], .07, .07);
        spire(c, X, Z, 1.05, h + 1.4);
      } else flag(c, X - .1, Z - .75, h + .2, 1.7);
    },
    keep(c) { // a square great tower with a round one on every corner
      const { W, D } = c, u = c.door, a = .9, h = 4.6, R = .8, roofed = !c.old ? c.fut : c.r(22, 0) < .6;
      shell(c, a, a, W - a, D - a, h);
      windows(c, a, a, W - a, D - a, 3.1, { h: .8, w: .34, every: 1.05, keep: (p, s) => Math.abs(p - W / 2) < 1.8 }); windows(c, a, a, W - a, D - a, 1.5, { h: .6, w: .16, every: 1.05, sides: 'new', keep: p => Math.abs(p - W / 2) < 1.8 });
      c.box(...c.L.base, W / 2, 2.6, D / 2, W - 2 * a + .1, .12, D - 2 * a + .1);
      flat(c, a, a, W - a, D - a, h, 0); battlements(c, a, a, W - a, D - a, h);
      for (const X of [R + .1, W - R - .1]) for (const Z of [R + .1, D - R - .1]) {
        const high = h + .5 + .7 * c.r(23 + (X > 2) + 2 * (Z > 2), Z > 2 ? .2 : .9);
        drum(c, X, Z, R, high); c.shape(...c.L.roof, c.geo.barrel, X, high + .19, Z, 1.4, .02, 1.4);
        if (roofed) spire(c, X, Z, R, high + .4); else cannon(c, X, high + .2, Z, 0, Z > 2 ? 1 : -1, .8);
      }
      // The top of the great tower, guns on the roof, a gatehouse and the owner's banners.
      shell(c, 2.4, 1.9, W - 2.4, 4.1, 1.5, c.L.wall, h); windows(c, 2.4, 1.9, W - 2.4, 4.1, h + .6, { h: .5, w: .3, every: .9 }); flat(c, 2.4, 1.9, W - 2.4, 4.1, h + 1.5, 0); battlements(c, 2.4, 1.9, W - 2.4, 4.1, h + 1.5);
      flag(c, W / 2, 3, h + 1.5, 2);
      for (const s of [-1, 1]) cannon(c, W / 2 + s * .72, h + .04, D - a - .55, 0, 1, .95);
      shell(c, u - 1, D - 1.3, u + 1, D - .25, 2.35); battlements(c, u - .95, D - 1.1, u + .95, D - .35, 2.35); portal(c, u, D - .24, 1.15, 1.05);
      for (const s of [-1, 1]) { c.box('paint', c.team, u + s * 1.45, 1.5, D - a + .06, .5, 1.5, .05); c.box('paint', '#f4efe0', u + s * 1.45, 1.95, D - a + .09, .26, .5, .03); c.box(...c.L.beam, u + s * 1.45, 3, D - a + .08, .62, .07, .07); }
    },
    gate(c) {
      const { W } = c, Z = .5, h = 1.7;
      for (const u of [.5, W - .5]) { c.box(...(c.old ? c.L.wall2 : c.fut ? c.L.wall2 : c.L.wall), u, 0, Z, .95, h, .95); c.box('paint', c.team, u, h - .3, Z, .99, .16, .99); c.box('paint', c.L.trim, u, h, Z, 1.06, .12, 1.06); c.box(c.fut ? 'glow' : 'lamp', c.L.light, u, h + .12, Z, .24, .18, .24); }
      if (c.old) { c.box(...c.L.beam, W / 2, h, Z, W - 1, .3, .5); if (!c.low) for (let i = 0; i < 3; i++) c.box(...c.L.wall2, 1.4 + i * .6, h + .3, Z, .34, .26, .4); }
      const leaf = (hinge, s) => { // shut it lies across the road, open it stands along it
        const [a, b] = c.b.open ? [[hinge, Z], [hinge, Z + 1.05]] : [[hinge, Z], [hinge + s * 1, Z]], X = (a[0] + b[0]) / 2, V = (a[1] + b[1]) / 2, along = !c.b.open, L = 1;
        if (c.fut) { if (!c.b.open) for (let y = .2; y < 1.5; y += .3) c.box('glow', c.L.light, X, y, V, L, .07, .05); return; }
        const slab = (m, t, y, hh, thick, long = L) => c.box(m, t, X, y, V, along ? long : thick, hh, along ? thick : long);
        if (c.old) { slab('planks', '#8a6547', .05, 1.4, .1); for (const y of [.35, 1.1]) slab('metal', '#4d4a47', y, .1, .14); }
        else { for (const y of [.12, .72, 1.32]) slab(...c.L.steel, y, .07, .07); for (let i = 0; i < 6; i++) { const f = (i + .5) / 6; c.box(...c.L.steel, a[0] + (b[0] - a[0]) * f, .12, a[1] + (b[1] - a[1]) * f, .04, 1.24, .04); } }
      };
      leaf(1, 1); leaf(W - 1, -1);
    },
  };

  // ---- Walls, fences and sandbags: a post in the middle of the square and an arm to every neighbour they join ----
  const ARMS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  function line(c, town, b) {
    const { x, y, kind } = b, X = x + .5, Z = y + .5, ground = groundHeight(town, X, Z), sink = .7;
    const joined = ARMS.filter(([dx, dy]) => { const n = placedAt(town, x + dx, y + dy); return n && !n.ruined && !WAYS.has(n.kind) && (n.kind === kind || (kind !== 'sandbags' && !(n.kind in LINES)) || (n.kind in LINES && kind !== 'sandbags' && n.kind !== 'sandbags')); });
    const arms = joined.length ? joined : [[1, 0], [-1, 0]], h = 1.55, up = y => ground + y;
    const arm = ([dx, dy], m, t, y, hh, thick, from = 0, to = .5) => { const mid = (from + to) / 2, long = to - from; c.box(m, t, X + dx * mid, up(y), Z + dy * mid, dx ? long : thick, hh, dy ? long : thick); };
    const straight = arms.length === 2 && arms[0][0] === -arms[1][0] && arms[0][1] === -arms[1][1], post = !straight || (x + y) % 3 === 0;
    if (kind === 'wall') {
      const mat = c.old ? c.L.wall2 : c.fut ? c.L.wall2 : c.L.wall;
      if (c.fut) {
        c.box(...mat, X, up(-sink), Z, .34, h + sink + .1, .34); c.box('glow', c.L.light, X, up(h + .1), Z, .2, .08, .2);
        for (const a of arms) { arm(a, ...c.L.base, -sink, sink + .3, .3); arm(a, c.night ? 'paint' : 'glass', c.L.glass, .3, h - .5, .07); arm(a, 'glow', c.L.light, h - .22, .06, .1); arm(a, 'paint', c.team, .3, .08, .32); }
        return;
      }
      if (post) { c.box(...mat, X, up(-sink), Z, .62, h + sink + .16, .62); c.box('paint', c.L.trim, X, up(h + .16), Z, .7, .1, .7); }
      for (const a of arms) {
        arm(a, ...mat, -sink, h + sink, .36); arm(a, ...c.L.base, -sink, sink + .22, .5);
        if (c.old) arm(a, ...mat, h, .3, .4, .14, .4); // battlements
        else if (!c.low) { arm(a, ...c.L.steel, h + .22, .03, .03); arm(a, ...c.L.steel, h + .1, .03, .03, 0, .5); if (post) c.tube(...c.L.steel, [X, up(h), Z], [X, up(h + .45), Z], .03, .03); }
        arm(a, 'paint', c.team, h - .3, .1, .38);
      }
    } else if (kind === 'fence') {
      const m = c.old ? c.L.beam : c.L.steel;
      c.tube(...m, [X, up(-.3), Z], [X, up(1.25), Z], .06, .05); if (post) c.box('paint', c.team, X, up(1.2), Z, .15, .12, .15);
      for (const a of arms) {
        if (c.fut) { for (const y of [.3, .65, 1]) arm(a, 'glow', c.L.light, y, .035, .035); continue; }
        for (const y of c.old ? [.45, .95] : [.12, 1.12]) arm(a, ...m, y, .06, .05);
        for (let i = 0; i < (c.low ? 1 : 3); i++) { const f = .09 + i * .16; c.old ? arm(a, ...m, -.2, 1.35 + (i % 2) * .08, .05, f - .04, f + .04) : c.tube(...m, [X + a[0] * (f - .09), up(.14), Z + a[1] * (f - .09)], [X + a[0] * (f + .16), up(1.14), Z + a[1] * (f + .16)], .012, .012); }
      }
    } else for (const a of arms) { // sandbags
      if (c.fut) { arm(a, ...c.L.wall, -.4, 1, .42, .02, .48); arm(a, 'paint', c.team, .44, .06, .44, .02, .48); continue; }
      for (let j = 0; j < 3; j++) for (const s of [-1, 1]) {
        const f = .13 + (j % 2) * .1 + (s > 0 ? .25 : 0), side = j < 2 ? s * .13 : 0;
        c.shape(...(c.inked ? ['paint', '#d9bd86'] : ['soil', j % 2 ? '#e4c38c' : '#dac694']), c.geo.leaves, X + a[0] * f + a[1] * side, up(.1 + j * .18), Z + a[1] * f + a[0] * side, a[0] ? .5 : .36, .26, a[0] ? .36 : .5);
      }
    }
  }

  // ---- Roads and bridges ----
  const WAYS = new Set(['road', 'bridge']), PAVED = new Set([T.ROAD, T.BRIDGE, T.PLAZA, T.PATH, T.FLOOR]);
  const TRACKS = { old: { top: ['dirt', '#a88c66'], edge: '#7d6547', map: '#a88c66' }, modern: { top: ['asphalt', '#8c8e92'], edge: '#c9c7bd', map: '#74767b' }, future: { top: ['paint', '#3a4753'], edge: '#5bf0e4', map: '#3a4753' } };
  function road(c, town, b) {
    const { x, y } = b, land = town.battlefield || town.wilderness || town.openland, [p, q, r, s] = land ? fieldCorners(town, x, y) : [0, 0, 0, 0], look = TRACKS[b.style];
    const at = (u, v, up = .03) => [x + u, (u > v ? p + (s - p) * u + (r - s) * v : p + (q - p) * v + (r - q) * u) + up, y + v]; // the same two triangles as the ground under it
    const strip = (m, t, u0, v0, u1, v1, up) => c.quad(m, t, at(u0, v0, up), at(u0, v1, up), at(u1, v1, up), at(u1, v0, up));
    const top = b.stage < 1 ? ['dirt', '#94805f'] : look.top;
    c.tri(...top, at(0, 0), at(0, 1), at(1, 1)); c.tri(...top, at(0, 0), at(1, 1), at(1, 0));
    if (b.stage < 1) { for (let i = 0; i < 4; i++) c.box(...c.L.base, ...at(.2 + i * .19, i % 2 ? .3 : .68, 0), .13, .09, .16); return; } // gravel
    const joins = ARMS.map(([dx, dy]) => { const n = placedAt(town, x + dx, y + dy); return PAVED.has(town.tiles[y + dy]?.[x + dx]) || !!(n?.door && n.door[0] === x + dx && n.door[1] === y + dy && n.exit[0] === x && n.exit[1] === y); });
    const [e, w1, so, n] = joins, ew = e && w1, ns = so && n;
    joins.forEach((joined, i) => {
      const [dx, dy] = ARMS[i], w = c.fut ? .05 : .08, side = (o, a, b) => dx ? [o, a, o + w, b] : [a, o, b, o + w]; // a strip along the edge, from a to b
      if (!joined) strip(c.fut ? 'glow' : 'paint', look.edge, ...side(dx + dy > 0 ? 1 - w : 0, 0, 1), .045);
      else if (c.old && !(dx ? ns : ew)) for (const o of [.24, .68]) { const [a, b] = dx + dy > 0 ? [.5, 1] : [0, .5]; strip('paint', '#8b7150', ...(dx ? [a, o, b, o + .08] : [o, a, o + .08, b]), .04); } // ruts
    });
    if (!c.old && (x + y) % 2 && ((ew && !so && !n) || (ns && !e && !w1))) strip(c.fut ? 'glow' : 'paint', c.fut ? look.edge : '#efe8cf', ...(e ? [.15, .47, .85, .53] : [.47, .15, .53, .85]), .045); // the middle of a street one square wide
  }
  // Square by square, as each belongs to a block of its own.
  function bridge(c, town, b, part) {
    const long = b.over.length, across = b.turn % 2, steel = c.L.steel, done = b.stage >= 1, wet = (i, j) => { const t = town.tiles[j]?.[i]; return t === T.WATER || t === T.FORD; };
    for (let n = 0; n < long; n++) {
      const i = b.x + (across ? n : 0), j = b.y + (across ? 0 : n), X = i + .5, Z = j + .5;
      if (!part(i, j)) continue;
      const rail = [-1, 1].map(s => wet(across ? i : i + s, across ? j + s : j)); // none between two bridges side by side
      // along runs from bank to bank, side from rail to rail
      const box = (m, t, along, y, side, l, h, w) => across ? c.box(m, t, X + along, y, Z + side, l, h, w) : c.box(m, t, X + side, y, Z + along, w, h, l);
      for (const s of [-1, 1]) if (n % 2 || long < 3) { if (c.old) box('timber', '#7b6047', 0, -1.4, s * .38, .16, 1.3, .16); else if (s > 0) box('concrete', '#a9aaa2', 0, -1.4, 0, .4, 1.3, .8); }
      if (n >= Math.ceil(b.stage * long)) { for (const s of [-1, 1]) box(...(c.old ? c.L.beam : steel), 0, -.12, s * .36, 1, .12, .1); continue; } // beams, until the deck is on them
      if (c.old) { box('planks', '#c0986a', 0, -.1, 0, 1, .13, 1); for (const s of [-1, 1]) box('timber', '#7b6047', 0, -.24, s * .42, 1, .14, .12); }
      else { box(...(c.fut ? ['composite', '#b9cbd3'] : ['concrete', '#b4b5ae']), 0, -.24, 0, 1, .25, 1); const [l, r] = rail.map(v => v ? .4 : .5); box(...(c.fut ? TRACKS.future : TRACKS.modern).top, 0, .01, (r - l) / 2, 1, .02, l + r); }
      if (!done) continue;
      for (const s of [-1, 1]) {
        if (!rail[s < 0 ? 0 : 1]) continue;
        if (c.old) { box('timber', '#8a6a48', 0, .44, s * .46, 1, .08, .08); for (const o of [-.3, .3]) box('timber', '#8a6a48', o, 0, s * .46, .09, .46, .09); }
        else if (c.fut) { box('glass', c.L.glass, 0, .03, s * .47, 1, .34, .04); box('glow', c.L.light, 0, .37, s * .47, 1, .04, .06); }
        else { box('concrete', '#c4c5bd', 0, .02, s * .45, 1, .12, .1); for (const h of [.28, .46]) box(...steel, 0, h, s * .46, 1, .045, .045); for (const o of [-.33, .33]) box(...steel, o, .1, s * .46, .05, .4, .05); }
        for (const [end, o] of [[0, -.4], [long - 1, .4]]) if (n === end) { box(...(c.old ? ['timber', '#6d5138'] : c.L.base), o, -.24, s * .47, .2, .88, .15); box('paint', c.team, o, .64, s * .47, .24, .1, .17); }
      }
    }
  }

  // ---- While it is being built ----
  function site(c, plan, high, stage) {
    const { W, D } = c, solid = (u, v) => '#DG'.includes(plan[v]?.[u] || ' '), top = high * Math.min(1, stage * 1.4);
    for (let v = 0; v < D; v++) for (let u = 0; u < W; u++) {
      if (!solid(u, v)) continue;
      c.box(...c.L.base, u + .5, 0, v + .5, 1, .16, 1);
      if (stage <= .05) continue;
      for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { // a column on every other corner of the outline
        const x = u + a, z = v + b, inside = solid(x - 1, z - 1) && solid(x, z - 1) && solid(x - 1, z) && solid(x, z);
        if (!inside && (x + z) % 2 === 0 && (a === 0 || !solid(u + 1, v)) && (b === 0 || !solid(u, v + 1))) c.tube(...c.L.beam, [Math.min(W - .12, Math.max(.12, x)), 0, Math.min(D - .12, Math.max(.12, z))], [Math.min(W - .12, Math.max(.12, x)), top + .3, Math.min(D - .12, Math.max(.12, z))], .08, .08);
      }
      for (const [dx, dz] of ARMS) if (!solid(u + dx, v + dz)) {
        const X = u + .5 + dx * .42, Z = v + .5 + dz * .42, wall = high * Math.max(0, stage - .12) * (.75 + .4 * c.r(u * 7 + v * 13 + dx * 3 + dz));
        c.box(...c.L.beam, X, top + .2, Z, dx ? .1 : 1, .1, dz ? .1 : 1);
        if (wall > .1) c.box(...c.L.wall, X, .16, Z, dx ? .14 : 1, Math.min(wall, top), dz ? .14 : 1);
      }
    }
    if (stage <= .05) { // pegs and string
      for (const [a, b] of [[.1, .1], [W - .1, .1], [W - .1, D - .1], [.1, D - .1]]) c.box('timber', '#b08a5e', a, 0, b, .09, .6, .09);
      for (const z of [.1, D - .1]) c.box('paint', '#f4efe0', W / 2, .5, z, W - .2, .02, .02);
      for (const x of [.1, W - .1]) c.box('paint', '#f4efe0', x, .5, D / 2, .02, .02, D - .2);
    } else if (W > 3) { // scaffolding along the front, and a hoist
      for (let u = .4; u < W; u += 1.3) c.tube(...c.L.beam, [u, 0, D - .06], [u, top + .5, D - .06], .035, .035);
      for (let y = .9; y < top + .2; y += .9) c.box('planks', '#c9a676', W / 2, y, D - .2, W - .6, .06, .4);
      const X = W - .5, H = high + 2.2;
      c.tube('paint', '#e8b02c', [X, 0, .5], [X, H, .5], .09, .07); c.tube('paint', '#e8b02c', [X + .3, H - .1, .5], [X - W * .55, H - .1, .5], .07, .05); c.tube('paint', c.L.dark, [X - W * .4, H - .1, .5], [X - W * .4, top + .7, .5], .015, .015);
      c.box('planks', '#b98f5f', X - W * .4, top + .45, .5, .8, .25, .4); c.box('paint', c.team, X, H, .5, .3, .24, .3);
    }
    for (let i = 0; i < 4; i++) c.box(...(i % 2 ? c.L.wall : ['planks', '#c9a676']), .55 + i * .3, .16 + (i > 2 ? .2 : 0), D * .45, .26, .2, .7); // materials
  }

  // ---- What a blast leaves ----
  function scraps(c, town, b) { // of a wall, a fence, sandbags or a road
    const r = n => { const v = Math.sin(b.x * 12.9898 + b.y * 78.233 + n * 37.719) * 43758.5453; return v - Math.floor(v); }, wall = b.kind === 'wall';
    if (b.kind === 'road') { road({ ...c, fut: false, old: false }, town, { ...b, stage: 0 }); for (let i = 0; i < 7; i++) { const X = b.x + .2 + r(i) * .6, Z = b.y + .2 + r(i + 20) * .6; c.box(...(i % 3 ? TRACKS[b.style].top : ['dirt', '#6a5a4a']), X, groundHeight(town, X, Z), Z, .16 + r(i + 40) * .24, .07 + r(i + 50) * .1, .14 + r(i + 60) * .22); } return; }
    for (let i = 0; i < (wall ? 9 : 6); i++) {
      const X = b.x + .15 + r(i) * .7, Z = b.y + .15 + r(i + 20) * .7, g = groundHeight(town, X, Z), s = .14 + r(i + 40) * .2;
      if (wall) c.box(...(i % 3 ? c.old || c.fut ? c.L.wall2 : c.L.wall : c.L.base), X, g - .1, Z, s, .1 + s * (i < 2 ? 2.4 : .9), s * 1.1);
      else if (b.kind === 'fence') c.tube(...(c.old ? c.L.beam : c.L.steel), [X, g + .05, Z], [X + r(i + 60) * .8 - .4, g + .05 + r(i + 80) * .3, Z + r(i + 90) * .8 - .4], .035, .03);
      else c.shape('paint', i % 2 ? '#bfa36c' : '#a58a57', c.geo.leaves, X, g + .05, Z, s * 1.7, .16, s * 1.4);
    }
  }
  function wreck(c, plan, high) {
    const { W, D, r } = c, solid = (u, v) => '#DG'.includes(plan[v]?.[u] || ' '), burnt = '#3a332c';
    for (let v = 0; v < D; v++) for (let u = 0; u < W; u++) {
      const n = u * 11 + v * 17, some = i => r(n + i * 5);
      if (solid(u, v)) for (const [dx, dz] of ARMS) if (!solid(u + dx, v + dz)) for (const t of [-1, 0, 1]) { // stumps of wall along the outline
        const i = t + dx * 3 + dz * 7 + 9, up = some(i) < .25 ? .08 : .15 + some(i + 1) * Math.min(high > 4 ? 2.2 : 1.05, high * .4);
        c.box(...c.L.wall, u + .5 + (dx ? dx * .4 : t / 3), 0, v + .5 + (dz ? dz * .4 : t / 3), dx ? .2 : .34, up, dz ? .2 : .34);
        if (some(i + 2) < .2) c.tube('metal', '#5b4336', [u + .5 + (dx ? dx * .4 : t / 3), up, v + .5 + (dz ? dz * .4 : t / 3)], [u + .5 + dx * .2 + some(i + 3) * .4, up + .4, v + .5 + dz * .2], .025, .015);
      }
      for (let i = 0; i < (c.low ? 2 : 5); i++) c.box(...(i % 2 ? c.L.wall : c.L.base), u + .15 + some(20 + i) * .7, 0, v + .15 + some(30 + i) * .7, .12 + some(40 + i) * .28, .06 + some(50 + i) * .2, .12 + some(60 + i) * .25);
    }
    for (let i = 0; i < W * D / 6; i++) { // pieces of roof, one end up, and girders
      const a = r(200 + i) * Math.PI, X = 1 + r(210 + i) * (W - 2), Z = 1 + r(220 + i) * (D - 2), l = .5 + r(230 + i) * .7, s = .35 + r(240 + i) * .4, rise = .15 + r(250 + i) * .5;
      const at = (p, q, y) => [X + Math.cos(a) * p * l - Math.sin(a) * q * s, .1 + (p + 1) * rise * .5 + y, Z + Math.sin(a) * p * l + Math.cos(a) * q * s], edge = [[-1, -1], [1, -.8], [.8, 1], [-1, .7]];
      for (const y of [0, .1]) c.quad(...(y ? c.L.roof : ['paint', burnt]), ...edge.map(([p, q]) => at(p, q, y)));
      edge.forEach(([p, q], m) => { const [e, f] = edge[(m + 1) % 4]; c.quad('paint', burnt, at(p, q, 0), at(e, f, 0), at(e, f, .1), at(p, q, .1)); });
      c.tube(...c.L.beam, [X - .8, .08, Z + .4], [X + r(260 + i) - .2, .3 + r(270 + i) * .9, Z - .5], .06, .05);
    }
    if (['refinery', 'power', 'lab'].includes(c.b.kind)) for (let i = 0; i < 2; i++) { // a burst tank
      const X = W * (.3 + i * .42), Z = D * (.35 + r(280 + i) * .3), R = .7, n = 10;
      for (let j = 0; j < n; j++) { const p = q => [X + Math.cos(q * Math.PI * 2 / n) * R, 0, Z + Math.sin(q * Math.PI * 2 / n) * R], a = p(j), b = p(j + 1), y = .2 + r(290 + j + i * 20) * .9; c.quad(...c.L.tank, a, b, [b[0], y, b[2]], [a[0], y * .8, a[2]]); }
    }
    if (W * D > 8 && r(300) < .6) { smoke(c, W / 2, D / 2, .5, .8, '#6a6662'); c.box('fire', '#ffffff', W / 2, .05, D / 2, .5, .25, .5); }
  }

  // ---- One building on the map ----
  function draw(k, geo, town, b) {
    const plan = BUILDABLE[b.kind], look = LOOKS[b.style], L = b.style === 'old' && CASTLE.has(b.kind) ? { ...look, wall: look.wall2 } : look, W = plan[0].length, D = plan.length, rand = (n, usual) => { if (usual !== undefined && !b.seed) return usual; const v = Math.sin((b.seed + 1) * 12.9898 + n * 78.233) * 43758.5453; return v - Math.floor(v); };
    const [du, dv] = [Math.max(0, plan[D - 1].indexOf('D')), D], row = plan.findIndex(s => s.includes('D'));
    const pen = skin(k, town), c = { ...pen, geo, b, W, D: dv, L: tinted(L, b), r: rand, team: colour(b.team) || L.trim, style: b.style, old: b.style === 'old', fut: b.style === 'future', inked: !!INKED[DRAWN[town.era]],
      door: (row < 0 ? du : plan[row].indexOf('D')) + .5 };
    if (b.kind === 'bridge') return bridge(c, town, b, k.part);
    if (b.kind in LINES) {
      if (b.ruined) return scraps(c, town, b);
      if (b.kind === 'road') return road(c, town, b);
      const g = groundHeight(town, b.x + .5, b.y + .5), f = Math.max(.12, b.stage);
      if (f < 1) k.warp = Object.assign(p => [p[0], p[1] > g ? g + (p[1] - g) * f : p[1], p[2]], { rigid: true }); // it grows out of the ground
      line(c, town, b);
      return k.warp = null;
    }
    const level = town.pads[`${b.x},${b.y}`], { x, y, w, h } = b, base = (level ?? 0) + .04;
    k.warp = Object.assign(([u, up, v]) => { const [i, j] = [[u, v], [D - v, u], [W - u, D - v], [v, W - u]][b.turn]; return [x + i, base + up, y + j]; }, { rigid: true });
    c.quad(...(b.ruined ? ['dirt', '#6a5a4a'] : c.L.ground), [0, 0, 0], [0, 0, D], [W, 0, D], [W, 0, 0]);
    if (b.ruined) wreck({ ...c, r: n => rand(n + b.x * 3 + b.y * 5) }, plan, HIGH[b.kind]); // no two wrecks alike
    else if (b.stage < 1) site(c, plan, HIGH[b.kind], b.stage);
    else if (c.r(9, 0) > .5 && !plan.some(s => s.includes('.')) && b.kind !== 'gate') KINDS[b.kind](mirrored(c)); // a variation can be the other way round
    else KINDS[b.kind](c);
    k.warp = null;
    if (level == null) return;
    // A kerb from the ground round it to the level of the floor.
    const land = (town.battlefield || town.wilderness || town.openland).heights, at = (i, j) => [i, land[j][i], j], to = p => [p[0], base, p[2]];
    const edge = (p, q) => (Math.abs(p[1] - base) > .01 || Math.abs(q[1] - base) > .01) && pen.quad(...L.base, p, q, to(q), to(p));
    for (let i = x; i < x + w; i++) { edge(at(i, y), at(i + 1, y)); edge(at(i, y + h), at(i + 1, y + h)); }
    for (let j = y; j < y + h; j++) { edge(at(x, j), at(x, j + 1)); edge(at(x + w, j), at(x + w, j + 1)); }
  }
  // A variation has its own shade of wall and roof.
  function tinted(L, { seed, style, kind }) {
    if (!seed) return L;
    const f = n => { const v = Math.sin(seed * 91.7 + n * 47.3) * 43758.5453; return .84 + .2 * (v - Math.floor(v)); }, pick = (list, n) => list[Math.floor((f(n) - .84) / .2 * list.length)];
    const shade = ([m, t], n) => [m, '#' + [1, 3, 5].map((i, j) => Math.min(255, Math.round(parseInt(t.slice(i, i + 2), 16) * f(n) * (.96 + .06 * f(n + j + 5)))).toString(16).padStart(2, '0')).join('')];
    return { ...L, wall: shade([L.wall[0], pick(style === 'old' && CASTLE.has(kind) ? STONES : WALLS[style], 11)], 1), wall2: shade(L.wall2, 2), roof: shade([L.roof[0], pick(ROOFS[style], 12)], 3), tank: shade(L.tank, 4) };
  }
  function mirrored(c) {
    const m = p => [c.W - p[0], p[1], p[2]];
    return { ...c, door: c.W - c.door, box: (a, t, x, ...r) => c.box(a, t, c.W - x, ...r), quad: (a, t, ...p) => c.quad(a, t, ...p.map(m)), tri: (a, t, ...p) => c.tri(a, t, ...p.map(m)),
      tube: (a, t, p, q, ...r) => c.tube(a, t, m(p), m(q), ...r), shape: (a, t, g, x, ...r) => c.shape(a, t, g, c.W - x, ...r) };
  }

  // ---- The 2D map ----
  function map(g, town, S) {
    if (!town.placed) return;
    g.save(); g.scale(S, S); g.textAlign = 'center'; g.textBaseline = 'middle';
    const rect = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    for (const b of town.placed) {
      const { x, y, w, h } = b, L = LOOKS[b.style], team = colour(b.team) || L.trim;
      if (b.kind === 'bridge') {
        const across = b.turn % 2, done = b.stage >= 1;
        rect(done ? { old: '#ae8053', modern: '#b4b5ae', future: '#b9cbd3' }[b.style] : 'rgba(174,128,83,.45)', x, y, w, h);
        for (let n = 0; n < Math.max(w, h) * 3; n++) across ? rect('rgba(0,0,0,.25)', x + n / 3, y, .05, 1) : rect('rgba(0,0,0,.25)', x, y + n / 3, 1, .05);
        for (const o of [0, .88]) across ? rect(L.dark, x, y + o, w, .12) : rect(L.dark, x + o, y, .12, h);
        rect(team, x + w / 2 - .15, y + h / 2 - .15, .3, .3);
        continue;
      }
      if (b.kind === 'road' && !b.ruined) { rect(b.stage < 1 ? '#94805f' : TRACKS[b.style].map, x, y, 1, 1); if (b.style !== 'old' && (x + y) % 2) rect(b.style === 'future' ? '#5bf0e4' : '#efe8cf', x + .42, y + .42, .16, .16); continue; }
      if (b.ruined) { // stumps and rubble on burnt ground
        rect('rgba(50,40,32,.6)', x, y, w, h);
        for (let i = 0; i < w * h * 4; i++) { const v = n => { const s = Math.sin((x + i) * 12.9898 + y * 78.233 + n * 37.7) * 43758.5453; return s - Math.floor(s); }; rect(i % 3 ? L.map : L.dark, x + v(1) * (w - .3), y + v(2) * (h - .25), .3, .22); }
        continue;
      }
      if (b.kind in LINES) {
        if (b.kind === 'fence') { rect('rgba(0,0,0,.12)', x, y, 1, 1); g.strokeStyle = L.trim; g.lineWidth = .1; g.beginPath(); g.moveTo(x + .1, y + .1); g.lineTo(x + .9, y + .9); g.moveTo(x + .9, y + .1); g.lineTo(x + .1, y + .9); g.stroke(); }
        else { rect(L.dark, x, y, 1, 1); rect(b.kind === 'wall' ? L.map : '#d9bd86', x + .1, y + .1, .8, .8); }
        rect(team, x + .38, y + .38, .24, .24);
        continue;
      }
      rect('#b9b7aa', x, y, w, h); // the yard, with the building on it
      for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (!WALKABLE.has(town.tiles[j][i])) {
        rect(b.stage < 1 ? '#8d8672' : L.map, i, j, 1.02, 1.02);
        if (b.stage < 1) { g.strokeStyle = '#e8b02c'; g.lineWidth = .08; g.beginPath(); g.moveTo(i, j + 1); g.lineTo(i + 1, j); g.stroke(); }
        g.fillStyle = L.dark;
        for (const [dx, dy] of ARMS) if (i + dx < x || j + dy < y || i + dx >= x + w || j + dy >= y + h || WALKABLE.has(town.tiles[j + dy][i + dx])) g.fillRect(i + (dx > 0 ? .88 : 0), j + (dy > 0 ? .88 : 0), dx ? .12 : 1, dy ? .12 : 1);
      }
      if (b.door) rect(team, b.door[0] + .2 + (b.exit[0] - b.door[0]) * .3, b.door[1] + .2 + (b.exit[1] - b.door[1]) * .3, .6, .6);
      else rect(team, x + w / 2 - .25, y + h / 2 - .25, .5, .5);
      if (w * h < 9) continue;
      const name = title(b.kind); g.font = 'bold .8px system-ui';
      const wide = g.measureText(name).width + .5;
      rect('#f4ead2', x + w / 2 - wide / 2, y + h / 2 - .55, wide, 1.1); g.fillStyle = '#111'; g.fillText(name, x + w / 2, y + h / 2 + .04);
    }
    g.restore();
  }
  const title = kind => NAMES[kind] || kind;
  // The map without what was placed on it: grass as it was, or the water under a bridge.
  function bare(town) {
    const tiles = town.tiles.map(row => [...row]);
    for (const b of town.placed) for (let j = b.y; j < b.y + b.h; j++) for (let i = b.x; i < b.x + b.w; i++) tiles[j][i] = b.over ? b.over[(j - b.y) * b.w + i - b.x] : T.GRASS;
    return Object.create(town, { tiles: { value: tiles } });
  }
  return { draw, map, title, bare, high: HIGH };
})();

// What fills an alley: the cover you fight from, the rubbish along the walls, and what hangs overhead.
// Sizes are in tiles; your eyes are at 0.72. Era is the base era (no "comic" prefix on the variants).
(() => {
  const urban = era => /fifties|nineties|modern|comic/.test(era);
  const recycles = era => /nineties|modern|comic/.test(era);
  const pick = (r, list) => list[Math.floor(r() * list.length)];

  // Each item is drawn at (x, z) standing against a wall; `out` is +1 or -1, the way it faces into the alley.
  const ITEMS = {
    can(k, geo, x, z, r) { // ribbed metal trash can with a lid
      const lid = r() < 0.2 ? 0.07 : 0;
      k.shape('metal', '#c8ccd0', geo.barrel, x, 0.22, z, 0.3, 0.44, 0.3);
      for (const y of [0.1, 0.34]) k.shape('paint', '#70747a', geo.barrel, x, y, z, 0.315, 0.025, 0.315);
      k.shape('paint', '#8a8e94', geo.barrel, x + lid, 0.46 + lid / 2, z, 0.34, 0.045, 0.34);
      k.box('paint', '#55585e', x + lid, 0.48 + lid / 2, z, 0.1, 0.03, 0.03);
    },
    bags(k, geo, x, z, r) {
      const n = 2 + Math.floor(r() * 3);
      for (let i = 0; i < n; i++) {
        const s = 0.22 + r() * 0.12, bx = x + (r() - 0.5) * 0.5, bz = z + (r() - 0.5) * 0.12, y = i > 1 ? 0.22 : s * 0.38;
        const tint = pick(r, ['#202226', '#2a2c30', '#1c2420']);
        k.shape('paint', tint, geo.leaves, bx, y, bz, s, s * 0.85, s);
        k.shape('paint', tint, geo.cone, bx, y + s * 0.5, bz, 0.08, 0.1, 0.08); // the knot
      }
    },
    boxes(k, geo, x, z, r) { // cardboard, taped shut
      for (let i = 0, y = 0; i < 1 + Math.floor(r() * 3); i++) {
        const w = 0.42 - i * 0.07, h = 0.2 + r() * 0.1, bx = x + (r() - 0.5) * 0.14;
        k.box('paint', pick(r, ['#b08a5a', '#a67c4c', '#c09a68']), bx, y, z, w, h, 0.26);
        k.box('paint', '#d8c8a0', bx, y + h, z, 0.07, 0.008, 0.265);
        y += h;
      }
    },
    recycle(k, geo, x, z, r) { // a pair of wheeled bins with coloured lids
      [['#2a5a8a', '#3a7ac0'], ['#2c6a40', '#3c9a58']].forEach(([body, lid], i) => {
        const bx = x + (i - 0.5) * 0.34;
        k.box('paint', body, bx, 0.05, z, 0.29, 0.5, 0.28);
        k.box('paint', lid, bx, 0.55, z, 0.32, 0.06, 0.31);
        for (const s of [-0.1, 0.1]) k.shape('paint', '#1a1a1c', geo.wheel, bx + s, 0.06, z, 0.11, 0.11, 0.3);
        k.box('paint', '#e8ecf0', bx, 0.3, z, 0.12, 0.12, 0.285);
      });
    },
    pallets(k, geo, x, z, r) {
      for (let i = 0; i < 2 + Math.floor(r() * 4); i++) {
        for (const s of [-0.2, 0, 0.2]) k.box('planks', '#b09468', x + s, i * 0.085, z, 0.09, 0.04, 0.3);
        k.box('planks', '#c8ac80', x, i * 0.085 + 0.04, z, 0.56, 0.028, 0.3);
      }
    },
    barrel(k, geo, x, z, r) {
      for (let i = 0; i < (r() < 0.4 ? 2 : 1); i++) {
        const bx = x + i * 0.34 - 0.1;
        k.shape('planks', pick(r, ['#a87c50', '#8a6038']), geo.barrel, bx, 0.24, z, 0.32, 0.48, 0.32);
        for (const y of [0.09, 0.39]) k.shape('paint', '#38302a', geo.barrel, bx, y, z, 0.34, 0.035, 0.34);
      }
    },
    crates(k, geo, x, z, r) {
      for (let i = 0, y = 0; i < 1 + Math.floor(r() * 2.5); i++) {
        const s = 0.36 - i * 0.08, bx = x + (r() - 0.5) * 0.18;
        k.box('planks', pick(r, ['#c8a470', '#b08c58']), bx, y, z, s, s, Math.min(s, 0.3));
        k.box('timber', '#6a4a30', bx, y + s * 0.42, z, s + 0.02, 0.04, Math.min(s, 0.3) + 0.02);
        y += s;
      }
    },
    sacks(k, geo, x, z, r) {
      for (let i = 0; i < 3; i++) {
        const bx = x + (i - 1) * 0.2 * (i < 2 ? 1 : 0), y = i === 2 ? 0.3 : 0.13;
        k.shape('paint', pick(r, ['#c0a878', '#a89068']), geo.leaves, bx - (i === 1 ? 0 : 0.02), y, z, 0.3, 0.28, 0.24);
        k.shape('paint', '#7a6442', geo.cone, bx, y + 0.16, z, 0.09, 0.09, 0.09);
      }
    },
    wood(k, geo, x, z, r) { // stacked firewood, ends outward
      for (let row = 0; row < 4; row++)
        for (let i = 0; i < 6 - (row % 2); i++)
          k.shape('timber', pick(r, ['#a07848', '#8a6238', '#b89060']), geo.wheel, x - 0.28 + i * 0.11 + (row % 2) * 0.055, 0.055 + row * 0.095, z, 0.11, 0.11, 0.28);
      for (const s of [-0.37, 0.37]) k.box('timber', '#5a4028', x + s, 0, z, 0.05, 0.44, 0.06);
    },
    pod(k, geo, x, z, r) { // future: sealed recycler canisters
      for (const s of [-0.17, 0.17]) {
        k.shape('composite', '#e8f0f4', geo.barrel, x + s, 0.26, z, 0.3, 0.52, 0.3);
        k.shape('glow', pick(r, ['#5ff0ff', '#7dffb0', '#ff5fd2']), geo.barrel, x + s, 0.4, z, 0.31, 0.04, 0.31);
        k.shape('graphite', '#a8b0c0', geo.dome, x + s, 0.52, z, 0.3, 0.2, 0.3);
      }
    },
    cargo(k, geo, x, z, r) {
      for (let i = 0, y = 0; i < 1 + Math.floor(r() * 2.5); i++) {
        k.box('composite', pick(r, ['#c8d0dc', '#e8a860', '#88a8c8']), x, y, z, 0.5, 0.26, 0.3);
        k.box('glow', '#5ff0ff', x, y + 0.11, z, 0.3, 0.025, 0.31);
        y += 0.27;
      }
    },
  };

  const litterFor = era => era === 'future' ? ['pod', 'cargo', 'pod', 'cargo', 'boxes']
    : urban(era) ? ['can', 'can', 'bags', 'bags', 'boxes', 'boxes', 'pallets', ...(recycles(era) ? ['recycle', 'recycle'] : ['crates'])]
    : ['barrel', 'barrel', 'crates', 'sacks', 'wood', 'crates'];

  // The big cover in the middle of the way: it fills its tile, which already blocks movement.
  function cover(k, geo, era, r, x, z) {
    if (urban(era)) {
      const kind = r();
      if (kind < 0.6) { // dumpster
        const tint = pick(r, ['#2e6a48', '#2d5080', '#7a3a2c']);
        k.box('metal', tint, x, 0.1, z, 0.94, 0.5, 0.6);
        for (const s of [-0.24, 0.24]) k.box('paint', '#2a2c30', x + s, 0.6 + (r() < 0.25 ? 0.05 : 0), z, 0.46, 0.05, 0.64);
        for (const s of [-0.32, 0, 0.32]) k.box('paint', tint, x + s, 0.14, z, 0.05, 0.42, 0.64);
        for (const sx of [-0.38, 0.38]) for (const sz of [-0.22, 0.22]) k.shape('paint', '#1a1a1c', geo.wheel, x + sx, 0.06, z + sz, 0.12, 0.12, 0.08);
        ITEMS.bags(k, geo, x + (r() - 0.5) * 0.4, z + (r() < 0.5 ? 0.38 : -0.38), r);
      } else if (kind < 0.8) { ITEMS.pallets(k, geo, x, z - 0.18, r); ITEMS.boxes(k, geo, x, z + 0.2, r); }
      else { ITEMS.can(k, geo, x - 0.22, z, r); ITEMS.can(k, geo, x + 0.18, z + 0.16, r); ITEMS.boxes(k, geo, x + 0.1, z - 0.22, r); }
    } else if (era === 'future') { ITEMS.cargo(k, geo, x, z - 0.17, r); ITEMS.cargo(k, geo, x - 0.12, z + 0.17, r); ITEMS.pod(k, geo, x + 0.2, z + 0.2, r); }
    else {
      const first = pick(r, ['barrel', 'crates', 'wood']);
      ITEMS[first](k, geo, x, z - 0.17, r);
      ITEMS[pick(r, ['barrel', 'crates', 'sacks'])](k, geo, x, z + 0.2, r);
    }
  }

  // Rubbish along every building front, clear of its door; pipes, air units and fire escapes up the walls;
  // washing lines and lanterns across the gap. `roofs` off means no walls stand, so only the floor litter.
  function dress(k, geo, town, era, r, roofs, FH, bendy, outdoors = []) {
    // Outdoor attractions have no upper walls to carry fire escapes or washing lines.
    const fronts = town.buildings.filter(b => !outdoors.includes(b) && !town.open?.has(b)).map(b => ({ b, north: b.door[1] === b.y + b.h - 1, z: b.door[1] === b.y ? b.y : b.y + b.h }));
    for (const { b, north, z } of fronts) {
      r.back(`${b.x} ${b.y}`);
      if (!k.part(b.x, b.y)) continue;
      k.warp = bendy && !b.ruined ? wonky.warpFor(town, b, town.buildings.indexOf(b), b.floors * FH, +bendy) : null; // bend with the wall it hangs on
      if (b.door[1] !== b.y && !north) continue;
      const out = north ? 1 : -1, door = b.door[0] + 0.5, wall = z - out * 0.08; // the drawn wall sits just inside the tile
      const clearOfDoor = (x, half) => Math.abs(x - door) > half + 0.55;
      for (let x = b.x + 0.55; x < b.x + b.w - 0.45; x += 0.75 + r() * 0.8)
        if (clearOfDoor(x, 0.35) && r() < (k.low ? 0.4 : 0.85)) ITEMS[pick(r, litterFor(era))](k, geo, x, wall + out * 0.2, r);
      if (!roofs || b.ruined) continue;
      const top = b.floors * FH;
      if (urban(era) || era === 'future') {
        k.tube(era === 'future' ? 'composite' : 'metal', '#9098a0', [b.x + 0.22, 0, wall + out * 0.07], [b.x + 0.22, top, wall + out * 0.07], 0.045, 0.045);
        for (let f = 1; f < b.floors; f++)
          if (r() < 0.35) {
            const x = b.x + 0.7 + r() * (b.w - 1.4);
            k.box('metal', '#d0d4d8', x, f * FH + 0.12, wall + out * 0.14, 0.36, 0.24, 0.22);
            k.box('paint', '#40444a', x, f * FH + 0.16, wall + out * 0.255, 0.26, 0.16, 0.012);
          }
      }
      if (urban(era) && b.floors >= 2 && b.w >= 5 && r() < 0.75) {
        const cx = door > b.x + b.w / 2 ? b.x + 1.25 : b.x + b.w - 1.25, iron = '#26282c';
        for (let f = 1; f < b.floors; f++) {
          const y = f * FH + 0.02, edge = wall + out * 0.42;
          k.box('paint', iron, cx, y, wall + out * 0.21, 1.7, 0.035, 0.42); // landing
          for (let i = 0; i <= 8; i++) k.box('paint', iron, cx - 0.85 + i * 0.2125, y, edge, 0.022, 0.34, 0.022);
          k.box('paint', iron, cx, y + 0.34, edge, 1.74, 0.03, 0.03);
          for (const s of [-0.85, 0.85]) k.box('paint', iron, cx + s, y + 0.34, wall + out * 0.21, 0.03, 0.03, 0.42);
          // the stair down to the landing below, or the drop ladder on the first floor
          const dir = f % 2 ? 1 : -1, from = [cx - dir * 0.6, y - (f > 1 ? FH : 0.55)], to = [cx + dir * (f > 1 ? 0.6 : -0.6), y];
          for (const lane of [0.17, 0.37]) k.tube('paint', iron, [from[0], from[1], wall + out * lane], [to[0], to[1], wall + out * lane], 0.018, 0.018);
          for (let i = 1; i < 7; i++)
            k.box('paint', iron, from[0] + (to[0] - from[0]) * i / 7, from[1] + (to[1] - from[1]) * i / 7, wall + out * 0.27, 0.07, 0.018, 0.2);
        }
      }
      if (era === 'japan')
        for (let x = b.x + 0.9; x < b.x + b.w - 0.5; x += 1.6)
          if (clearOfDoor(x, 0.15)) {
            k.box('timber', '#5a4030', x, 1.34, wall + out * 0.14, 0.03, 0.03, 0.28);
            k.shape(k.night ? 'lamp' : 'paint', '#d8402c', geo.barrel, x, 1.17, wall + out * 0.26, 0.2, 0.28, 0.2);
            for (const y of [1.02, 1.32]) k.shape('paint', '#1c1614', geo.barrel, x, y, wall + out * 0.26, 0.13, 0.04, 0.13);
          }
    }
    k.warp = null;
    if (!roofs || era === 'future' || era === 'nineties' || era === 'modern') return;
    // Washing strung from one side of the alley to the other.
    for (const n of fronts.filter(f => f.north && !f.b.ruined && f.b.floors >= 2)) {
      r.back(`line ${n.b.x} ${n.b.y}`);
      const x = n.b.x + 1 + r() * (n.b.w - 2);
      const s = fronts.find(f => !f.north && !f.b.ruined && f.b.floors >= 2 && x > f.b.x + 0.5 && x < f.b.x + f.b.w - 0.5 && f.z > n.z && f.z - n.z <= 7);
      if (!s || r() < 0.45 || !k.part(x, n.z)) continue;
      const y = 1.9 + r() * 0.35, sag = 0.22, at = t => [x, y - sag * Math.sin(Math.PI * t), n.z + (s.z - n.z) * t];
      for (let i = 0; i < 8; i++) k.tube('paint', '#d8d0c0', at(i / 8), at((i + 1) / 8), 0.008, 0.008);
      for (let t = 0.14; t < 0.86; t += 0.13 + r() * 0.08) {
        const [, top, z] = at(t), wide = 0.22 + r() * 0.22, drop = 0.24 + r() * 0.3;
        k.box('paint', pick(r, ['#f0ece0', '#c8584c', '#5878a8', '#d8b050', '#7a9a68']), x, top - drop, z + wide / 2, 0.018, drop, wide);
      }
    }
  }

  window.alley = { cover, dress };
})();

const { alley } = window;
// Exaggerated buildings: cartoon bellies, leans, twists and tall crooked roofs. It bends the finished
// geometry, and leaves walls straight up to head height, so walking, doors and the exported map do not change.
(() => {
  // [how the width changes on the way up (t = 0 ground, 1 eaves), strength]
  const SHAPES = [
    t => 1 + 0.34 * Math.sin(Math.PI * t), // pot belly
    t => 1 + 0.42 * t * t,                // top heavy
    t => 1 - 0.26 * Math.sin(Math.PI * t), // pinched waist
    t => 1 - 0.34 * t,                    // tapering
  ];
  // A point-mover for building i, whose eaves are `top` high. The same building always bends the same way.
  function warpFor(town, b, i, top) {
    const rnd = n => { const v = Math.sin((town.seed + 1) * 4.1414 + i * 91.17 + n * 17.93) * 43758.5453; return v - Math.floor(v); };
    const cx = b.x + b.w / 2, cz = b.y + b.h / 2;
    const shape = SHAPES[Math.floor(rnd(1) * SHAPES.length)];
    const side = rnd(2) < 0.5 ? -1 : 1;
    const leanX = side * (0.3 + rnd(3) * 0.45), leanZ = (rnd(4) - 0.5) * 0.45;
    const twist = (rnd(5) - 0.5) * 0.35, stretch = 0.85 + rnd(6) * 0.65, hat = 1.9 + rnd(7) * 1.4, curl = -side * (0.1 + rnd(8) * 0.18);
    const slant = (rnd(9) - 0.5) * 0.7 * Math.min(1, 4 / b.w); // a crooked roofline, up at one end
    // Nothing bends sideways below head height, or you would walk into bulging walls. Low buildings bend less.
    const head = Math.min(1, top * 0.6), much = Math.min(1, (top - head) / 2);
    return ([x, y, z]) => {
      const t = Math.max(0, y - head) / (top - head), u = Math.min(1, t), s = 1 + (shape(u) - 1) * much, a = twist * much * u * u;
      const dx = (x - cx) * s, dz = (z - cz) * s, over = Math.max(0, y - top);
      return [
        cx + dx * Math.cos(a) - dz * Math.sin(a) + leanX * much * t * t + curl * over * over,
        (y <= top ? y * stretch : top * stretch + over * hat) + slant * (x - cx) * u * u, // roofs grow into tall hats
        cz + dx * Math.sin(a) + dz * Math.cos(a) + leanZ * much * t * t,
      ];
    };
  }
  window.wonky = { warpFor(town, b, i, top, much) {
    const full = warpFor(town, b, i, top);
    return p => full(p).map((v, n) => p[n] + (v - p[n]) * much);
  } };
})();

const { wonky } = window;
// A print palette shared by the Canvas map and the WebGL ink pass.
// RGB values are display bytes. Effects move ink boundaries before quantizing.
const noir = (() => {
  const black = [0,0,0], white = [255,255,255], red = [220,20,60];
  const accents = { steel:[106,118,133], neon:[0,216,235], pulp:[232,172,31] };
  function options(name, hex, dots, grain) {
    const accent = name === 'custom' ? [1,3,5].map(i => parseInt(hex.slice(i,i+2),16)) : accents[name];
    return { red, accent, steel:name === 'steel', dots, grain };
  }

  // Give the tile types a predictable value before printing. In particular,
  // doors and cover stay distinct from walls, even in the lightest eras.
  const tiles = ['#aaaaaa','#585858','#ededed','#fff','#101010','#dc143c','#303030',
    '#215579','#dbdbdb','#ddd','#aea157','#272727','#dc143c','#181818','#898989','#343434','#3c3c3c','#4f86a0'];

  // A small repeating screen of diagonal dots with deterministic paper grain.
  function screen(style) {
    const offsets = new Int16Array(64*64);
    for (let i=0; i<offsets.length; i++) {
      const x=i%64, y=i>>6;
      const dot = Math.cos(Math.PI*(x+y)/4) + Math.cos(Math.PI*(x-y)/4);
      const n = Math.sin(i*91.17)*43758.5453;
      offsets[i] = (style.dots ? dot*24 : 0) + (style.grain ? (n-Math.floor(n)-.5)*94 : 0);
    }
    return offsets;
  }
  const luma = (r,g,b) => .299*r + .587*g + .114*b;
  function print(image,style) {
    const {data,width,height} = image, offsets = screen(style);
    const {accent,steel} = style;
    for (let y=0, i=0; y<height; y++) for (let x=0; x<width; x++, i+=4) {
      const r=data[i], g=data[i+1], b=data[i+2];
      const tone = luma(r,g,b);
      const delta = offsets[(y&63)*64+(x&63)];
      let ink;
      if (r>105 && r-g>64 && r-b>42 && g<r*.64) ink=red;
      else if (accent && !steel && ((b-r>38 && b>100) || (r-b>90 && g>130))) ink=accent;
      else if (steel) {
        const level = tone+delta*.73;
        ink = level<78 ? black : level<161 ? accent : white;
      } else ink = tone+delta<128 ? black : white;
      data[i]=ink[0]; data[i+1]=ink[1]; data[i+2]=ink[2];
    }
    return image;
  }
  return { options, print, tiles, luma };
})();

// The drawn looks: draws the finished 3D frame again with ink outlines, flat tone steps and, per look,
// halftone shadows (comic), painted clouds (toon, cel) or film grain (cel).
const LOOKS = {
  mainstreet: { line: 0.87, jumps: 0.24, steps: 8, flatten: 0.25, sat: 1.12, dots: 0, grain: 0.06, clouds: 1, paper: [1.05, 0.98, 0.86] },
  comic: { line: 1, jumps: 0.55, steps: 5, flatten: 0.55, sat: 1.25, dots: 1, grain: 0, clouds: 0, paper: [1, 0.975, 0.92] },
  toon:  { line: 0.45, jumps: 0, steps: 6, flatten: 0.4, sat: 1.4, dots: 0, grain: 0, clouds: 1, paper: [1.02, 1.01, 1] },
  cel:   { line: 0.95, jumps: 0.4, steps: 4, flatten: 0.75, sat: 1.3, dots: 0, grain: 0.045, clouds: 1, paper: [1.03, 0.99, 0.93] },
};
function inkPass(THREE, renderer) {
  const size = new THREE.Vector2();
  const target = new THREE.WebGLRenderTarget(1, 1, { samples: 4, type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(1, 1) });
  const material = new THREE.ShaderMaterial({
    uniforms: { frame: { value: target.texture }, depth: { value: target.depthTexture }, px: { value: new THREE.Vector2() }, screen: { value: 5 },
      line: { value: 1 }, jumps: { value: 0 }, steps: { value: 5 }, flatten: { value: 0 }, sat: { value: 1 }, dots: { value: 0 }, grain: { value: 0 },
      storm: { value: false }, noirMode: { value: 0 }, crimson: { value: new THREE.Vector3() }, accent: { value: new THREE.Vector3() },
      lightBalance: { value: new THREE.Vector3(1,1,1) },
      clouds: { value: 0 }, paper: { value: new THREE.Vector3() }, unproject: { value: new THREE.Matrix4() } },
    vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
      uniform sampler2D frame, depth; uniform vec2 px; uniform float screen; varying vec2 at;
      uniform float line, jumps, steps, flatten, sat, dots, grain, clouds; uniform vec3 paper; uniform mat4 unproject;
      uniform bool storm; uniform int noirMode;
      uniform vec3 crimson, accent, lightBalance;
      // flat painted clouds, fixed to the compass so they stay put as you turn: a few overlapping discs per cell
      float cloud(vec3 dir) {
        vec2 p = vec2(atan(dir.x, dir.z) * 5.0, dir.y * 14.0);
        vec2 cell = floor(p), f = p - cell;
        float seed = fract(sin(dot(mod(cell, vec2(31.0, 97.0)), vec2(12.99, 78.23))) * 43758.5);
        if (seed < 0.55 || dir.y < 0.03) return 0.0;
        f -= vec2(0.5, 0.35);
        float d = min(length(f * vec2(1.0, 1.7)) - 0.24, min(length((f - vec2(0.2, -0.03)) * vec2(1.2, 1.9)) - 0.16, length((f + vec2(0.2, 0.04)) * vec2(1.2, 2.0)) - 0.15));
        return (1.0 - smoothstep(0.0, 0.012, d)) * step(-0.12, f.y); // flat bottoms
      }
      float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
      // Separate strongly red details from warm walls and sunlight. Dots and
      // grain vary the threshold, so the finished frame uses only the inks.
      vec3 printNoir(vec3 rgb, float edge, float depthValue) {
        vec3 c = pow(clamp(rgb * lightBalance, 0.0, 1.0), vec3(1.0 / 2.2));
        float tone = luma(c);
        // Keep the sky as negative space so the fourth ink picks out subjects.
        if (depthValue >= 1.0 && !storm) return vec3(step(0.40, tone));
        float delta = 0.0;
        if (dots > 0.5) {
          vec2 p = gl_FragCoord.xy * (5.236 / screen);
          delta += (cos(p.x+p.y) + cos(p.x-p.y)) * 0.075;
        }
        if (grain > 0.0)
          delta += (fract(sin(dot(gl_FragCoord.xy, vec2(12.99,78.23))) * 43758.5) - 0.5) * 0.24;
        // Keep the bolt white against the darker cloud bank and its glow.
        if (depthValue >= 1.0) {
          float sky = luma(rgb);
          if (sky > 0.86) return vec3(1.0);
          if (noirMode == 2) return sky + delta*0.25 > 0.105 ? accent : vec3(0.0);
          return vec3(step(0.21, min(sky,0.19) + delta*0.65));
        }
        if (edge > 0.55) return vec3(0.0);
        if (c.r > 0.36 && c.g < c.r * 0.59 && c.b < c.r * 0.68) return crimson;
        if (noirMode == 3 && ((c.b-c.r > 0.19 && c.g > 0.3) ||
            (c.r-c.b > 0.38 && c.g > 0.52))) return accent;
        if (noirMode == 2) {
          float v = tone + delta * 0.64;
          return v < 0.31 ? vec3(0.0) : v < 0.61 ? accent : vec3(1.0);
        }
        return vec3(step(0.455, tone + delta));
      }
      void main() {
        vec3 c = texture2D(frame, at).rgb;
        vec2 x = vec2(px.x, 0.0), y = vec2(0.0, px.y);
        float d = texture2D(depth, at).r, l = texture2D(depth, at - x).r, r = texture2D(depth, at + x).r,
          u = texture2D(depth, at + y).r, b = texture2D(depth, at - y).r;
        // depth is straight across any flat face, so only real steps and creases remain
        float near = 1.0 - min(d, min(min(l, r), min(u, b)));
        float ink = smoothstep(0.02, 0.05, (abs(l + r - 2.0 * d) + abs(u + b - 2.0 * d)) / max(near, 1e-5)) * line;
        // a lighter line where the colour jumps: frames, bricks, lettering
        float jump = abs(luma(texture2D(frame, at - x).rgb) - luma(texture2D(frame, at + x).rgb))
          + abs(luma(texture2D(frame, at - y).rgb) - luma(texture2D(frame, at + y).rgb));
        if (noirMode != 0) {
          float edge = max(ink, smoothstep(0.36, 0.88, jump) * 0.68);
          gl_FragColor = vec4(printNoir(c, edge, d), 1.0);
          return;
        }
        ink = max(ink, smoothstep(0.35, 0.7, jump) * jumps);
        c = pow(clamp(c * 1.05 / max(1.0, luma(c)), 0.0, 1.0), vec3(1.0 / 2.45)); // a printed page has no deep shadows
        float tone = luma(c), step_ = floor(tone * steps + 0.5) / steps;
        c *= mix(1.0, step_ / max(tone, 0.001), flatten);
        c = mix(vec3(luma(c)), c, sat);
        if (d < 1.0 && dots > 0.5) { // halftone dots in the shade, on the usual 45 degree screen
          vec2 cell = mat2(0.707, -0.707, 0.707, 0.707) * gl_FragCoord.xy / screen;
          float shade = clamp((0.46 - tone) * 2.2, 0.0, 0.65);
          c *= 1.0 - 0.34 * (1.0 - smoothstep(shade * 0.55, shade * 0.55 + 0.12, length(fract(cell) - 0.5)));
        }
        if (!storm && d >= 1.0 && clouds > 0.5) {
          vec4 far = unproject * vec4(at * 2.0 - 1.0, 1.0, 1.0), near_ = unproject * vec4(at * 2.0 - 1.0, -1.0, 1.0);
          c = mix(c, vec3(1.0), cloud(normalize(far.xyz / far.w - near_.xyz / near_.w)) * clamp(luma(c) * 1.3, 0.0, 0.95)); // dim at night
        }
        c = mix(c * paper, vec3(0.07, 0.05, 0.08), ink);
        c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.99, 78.23))) * 43758.5) - 0.5) * grain;
        gl_FragColor = vec4(c, 1.0);
      }`,
    depthTest: false, depthWrite: false,
  });
  const quad = new THREE.Scene(), eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  quad.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));
  return Object.assign((scene, camera, samples, look = 'comic', style, light) => {
    const u = material.uniforms;
    for (const [k, v] of Object.entries(LOOKS[look])) k === 'paper' ? u.paper.value.set(...v) : u[k].value = v;
    u.storm.value = light === 'storm';
    u.noirMode.value = !style ? 0 : style.steel ? 2 : style.accent ? 3 : 1;
    if (style) {
      u.line.value = 1;
      u.dots.value = Number(style.dots);
      u.grain.value = Number(style.grain);
      u.crimson.value.fromArray(style.red).multiplyScalar(1/255);
      if (style.accent) u.accent.value.fromArray(style.accent).multiplyScalar(1/255);
      // Correct the cast before choosing spot colours, especially at sunset.
      const balance = { night:[7,4.6,2.65], storm:[2.65,2.15,1.5], sunset:[.85,1.18,1.55] };
      u.lightBalance.value.set(...(balance[light] || [1,1,1]));
    }
    u.unproject.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
    if (target.samples !== samples) { target.samples = samples; target.dispose(); } // rebuilt at the next render
    renderer.getDrawingBufferSize(size);
    if (size.x !== target.width || size.y !== target.height) target.setSize(size.x, size.y);
    const ratio = renderer.getPixelRatio();
    material.uniforms.px.value.set(ratio / size.x, ratio / size.y);
    material.uniforms.screen.value = 5 * ratio;
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(quad, eye);
  }, { free: () => target.dispose() });
}

// The storm uses the same screen-space sky as the other lighting presets.
// Build the cloud bank once. Only a lightning strike needs animated frames.
function thunderstorm(world) {
  const { THREE, scene, sun, hemi } = world;
  const width = 1024, height = 512;
  const canvas = () => Object.assign(document.createElement('canvas'), {width,height});
  const texture = c => Object.assign(new THREE.CanvasTexture(c), {colorSpace:THREE.SRGBColorSpace});
  const clouds = canvas(), ctx = clouds.getContext('2d');
  const gradient = ctx.createLinearGradient(0,0,0,height);
  gradient.addColorStop(0,'#101625');
  gradient.addColorStop(.48,'#586c88');
  gradient.addColorStop(1,'#182032');
  ctx.fillStyle = gradient;
  ctx.fillRect(0,0,width,height);
  // Layer smooth noise at different scales, stretched horizontally by wind.
  const noise = canvas(), n = noise.getContext('2d');
  let seed = 27;
  for (let scale=64; scale>=2; scale/=2) {
    const w = width/(2*scale), h = height/scale;
    const pixels = n.createImageData(w,h);
    for (let i=0; i<pixels.data.length; i+=4) {
      seed = (Math.imul(1664525,seed)+1013904223) >>> 0;
      const v = seed>>>24;
      pixels.data.set([v,v,v,255],i);
    }
    n.putImageData(pixels,0,0);
    ctx.globalCompositeOperation = 'overlay';
    ctx.globalAlpha = .46*Math.sqrt(scale/64);
    ctx.drawImage(noise,0,0,w,h,0,0,width,height);
  }
  const dark = texture(clouds), lit = texture(canvas());
  function strike() {
    const g = lit.image.getContext('2d');
    g.drawImage(clouds,0,0);
    const x = (Math.random()<.5 ? .08 : .68)*width + Math.random()*.24*width;
    const glow = g.createRadialGradient(x,72,5,x,72,310);
    glow.addColorStop(0,'#c1dfffcc');
    glow.addColorStop(1,'#7694ff00');
    g.fillStyle = glow;
    g.fillRect(0,0,width,height);
    function fork(u,v,length,drift,weight) {
      const path = new Path2D();
      path.moveTo(u,v);
      for (let i=0; i<length; i++) {
        u += drift + Math.random()*16-8;
        v += 3+Math.random()*6;
        path.lineTo(u,v);
        if (weight>1 && i%8===3) fork(u,v,8+Math.floor(Math.random()*7),Math.random()<.5?-4:4,.65);
      }
      g.lineWidth = weight; g.strokeStyle = '#f8fcff';
      g.shadowColor = '#a6dfff'; g.shadowBlur = 8;
      g.stroke(path);
      g.shadowBlur = 0;
    }
    fork(x,-5,44,Math.random()*3-1.5,1.8);
    lit.needsUpdate = true;
  }

  let timer, frame, calm, active = false;
  function illuminate(amount) {
    scene.background = amount>.22 ? lit : calm[0];
    scene.backgroundIntensity = 1+amount*.55;
    sun.intensity = calm[1] + amount*3.4;
    hemi.intensity = calm[2] + amount*1.25;
    scene.environmentIntensity = calm[3] + amount*.65;
    world.draw();
  }
  function flash() {
    strike();
    let start;
    function fade(now) {
      start ??= now;
      const t = Math.min(1,(now-start)/620);
      illuminate((1-t)**3);
      if (t<1) frame = requestAnimationFrame(fade);
      else timer = setTimeout(flash,5000+Math.random()*8000);
    }
    frame = requestAnimationFrame(fade);
  }
  function setActive(on) {
    if (active === on) return;
    active = on;
    // A flash goes back to the light it found, which a page may have set itself.
    if (on) calm = [scene.background, sun.intensity, hemi.intensity, scene.environmentIntensity];
    if (on) timer = setTimeout(flash,1800);
    else {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      illuminate(0);
    }
  }
  return { dark, setActive };
}

// Vehicle models: height in tiles, paint roughness, height off the ground.
// Walk mode's eye (.72) is a person's, so a tile is about 2.3 m: a 1.5 m sedan is .65 tall.
const PROPS = {
  cart: [.6, .9], farmwagon: [.87, .85], wagonhorse: [1.1, .85], stagecoach: [1.17, .7], carriage: [.95, .6],
  conv50: [.62, .3], coupe50: [.65, .3], truck50: [.78, .45], compact60: [.65, .35], muscle60: [.6, .3], roadster60: [.6, .3],
  sedan: [.65, .4], hatch90: [.7, .4], minivan90: [.78, .4], van: [.9, .45],
  sedan00: [.65, .35], hatch00: [.65, .35], suv00: [.76, .35], pickup00: [.78, .4], coupe00: [.58, .3], semi: [1.55, .45],
  police: [.65, .35], ambulance: [1.1, .4], firetruck: [1.35, .4], humvee: [.85, .8], bradley: [1.25, .8], abrams: [1.05, .75],
  hover: [.6, .3, .14],
};
const VEHICLES = {
  medieval: ['cart', 'farmwagon'], castle: ['cart', 'farmwagon'], japan: ['cart'],
  west: ['wagonhorse', 'stagecoach', 'farmwagon'], victorian: ['carriage', 'stagecoach'],
  fifties: ['conv50', 'coupe50', 'truck50', 'compact60', 'muscle60', 'roadster60'],
  mainstreet: ['conv50', 'coupe50', 'truck50'],
  future: ['hover'],
};
// Modern and 1990s streets share one mix.
VEHICLES.modern = VEHICLES.nineties = ['sedan00', 'hatch00', 'suv00', 'pickup00', 'coupe00', 'van', 'sedan', 'hatch90', 'minivan90', 'sedan00', 'suv00', 'pickup00', 'semi'];
// An emergency vehicle now and then in traffic, station or not (about one in eight).
VEHICLES.modern.push('police', 'ambulance'); // the same list the 1990s use
VEHICLES.fifties.push('police'); // ponytail: modern-shaped, swap in period models when there are some
const SERVICE = { police: ['police'], fire: ['firetruck', 'firetruck', 'ambulance'] };
const MILITARY = ['humvee', 'humvee', 'bradley', 'abrams'];
VEHICLES.comic = ['muscle60', 'compact60', 'roadster60', 'coupe50', 'truck50', 'muscle60', 'compact60', 'police', 'ambulance'];
const MOTORED = /fifties|modern|nineties|comic|future/; // vehicles at every kerb, and war brings armour

// 3D view. Everything is merged into one mesh per material, with world-space UVs so textures
// tile at the same scale on any wall. The camera is created once and never reset.
let world;
// texture name -> tiles covered by one repeat
const SCALE = { brick: 2.6, stone: 2.8, plaster: 3, timber: 2, planks: 2, boards: 2, cobble: 2.4, paving: 2.6, asphalt: 4,
  concrete: 3, grass: 5, dirt: 4, soil: 5, tile: 2, slate: 2, thatch: 2.5, metal: 2.4, corrugated: 2,
  composite: 3, graphite: 3, copper: 2.6, ceramic: 2, hex: 2.4, greenwall: 2.8, slats: 2, solar: 2, redbrick: 2.6, rubble: 3, ashlar: 2.8,
  // drawn comic tiles, loaded only for that era
  c_grass: 5, c_pave: 4, c_asphalt: 5, c_water: 5, c_redbrick: 2.6, c_ochre: 2.6, c_bluebrick: 2.6, c_limestone: 3, c_tar: 4, c_steel: 3, c_shingle: 2.4, c_planks: 2.6,
  c_cobble: 3, c_dirt: 4, c_thatch: 3, c_slate: 2.4, c_plaster: 4, c_castle: 3, c_field: 2.8, c_oak: 2.6,
  c_kawara: 2.4, c_shikkui: 4, c_cedar: 2.6, c_sand: 4,
  c_hull: 3.2, c_navy: 3.2, c_copper: 3.2, c_teal: 3, c_hexpave: 4, c_road: 5, c_solar: 3, c_mint: 4 };
// The toon and cel sets repeat the comic city's tiles under their own prefix.
const REDRAWN = ['grass', 'pave', 'asphalt', 'water', 'redbrick', 'ochre', 'bluebrick', 'limestone', 'tar', 'steel', 'shingle', 'planks'];
for (const p of ['t', 'e']) for (const n of REDRAWN) SCALE[`${p}_${n}`] = SCALE[`c_${n}`];
// In the drawn eras these plain materials are swapped for drawn ones. 'paint' is flat colour and keeps its tint.
const SWAPS = {
  mainstreet: { grass: 'c_grass', concrete: 'c_limestone', brick: 'c_redbrick', redbrick: 'c_redbrick',
    stone: 'c_limestone', ashlar: 'c_limestone', slate: 'c_shingle', tile: 'c_shingle', boards: 'c_planks',
    timber: 'c_oak', plaster: 'paint', planks: 'paint', metal: 'c_steel', dirt: 'c_dirt' },
  comic: { grass: 'c_grass', water: 'c_water', concrete: 'c_pave', boards: 'c_planks' },
  comicmedieval: { grass: 'c_grass', water: 'c_water', boards: 'c_planks', planks: 'c_planks', timber: 'c_oak', plaster: 'c_plaster',
    stone: 'c_castle', ashlar: 'c_castle', rubble: 'c_field', brick: 'c_redbrick', cobble: 'c_cobble', paving: 'c_cobble', dirt: 'c_dirt', thatch: 'c_thatch', slate: 'c_slate', tile: 'c_shingle' },
  comicjapan: { grass: 'c_grass', water: 'c_water', tile: 'c_kawara', slate: 'c_kawara', thatch: 'c_thatch', plaster: 'c_shikkui', boards: 'c_cedar', planks: 'c_planks',
    timber: 'c_oak', stone: 'c_castle', ashlar: 'c_castle', rubble: 'c_field', cobble: 'c_cobble', paving: 'c_cobble', dirt: 'c_sand' },
  comicfuture: { grass: 'c_grass', water: 'c_water', composite: 'c_hull', concrete: 'c_hull', graphite: 'c_navy', copper: 'c_copper', slats: 'c_copper',
    ceramic: 'c_teal', hex: 'c_teal', paving: 'c_hexpave', asphalt: 'c_road', solar: 'c_solar', metal: 'c_mint', boards: 'c_hexpave' },
  toon: { grass: 't_grass', water: 't_water', concrete: 't_pave', paving: 't_pave', asphalt: 't_asphalt', boards: 't_planks', brick: 't_redbrick', redbrick: 't_redbrick',
    stone: 't_limestone', ashlar: 't_limestone', slate: 't_shingle', tile: 't_shingle', corrugated: 't_steel', plaster: 'paint', planks: 'paint', slats: 'paint' },
  // cel is the comic city, so its comic tiles are exchanged one for one
  cel: { grass: 'e_grass', water: 'e_water', concrete: 'e_pave', boards: 'e_planks', ...Object.fromEntries(REDRAWN.map(n => [`c_${n}`, `e_${n}`])) },
};

async function setup(el) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.shadowMap.autoUpdate = false; // the town never moves: shadows are redrawn only on rebuild
  // Draw only when something changed, so a still view costs nothing.
  let queued = false;
  // Grass and flowers thin out with distance: all of them close up, few from far above, where a blade is under a pixel.
  const thin = () => scene.traverse(m => {
    if (!m.userData.full) return;
    const far = Math.max(1, camera.position.distanceTo(m.boundingSphere.center) - m.boundingSphere.radius);
    m.count = Math.round(m.userData.full * Math.max(m.userData.floor, Math.min(1, 12 / far)));
  });
  let ink;
  const paint = () => world.comic || world.noir
    ? (ink ||= inkPass(THREE, renderer))(scene, camera, world.fine ? 4 : 0, world.look, world.noir, world.light)
    : renderer.render(scene, camera);
  paint.free = () => ink?.free(); // the ink's page is as large as the screen, up to 100 MB
  const draw = () => {  };
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  el.append(renderer.domElement);
  const scene = new THREE.Scene();
  scene.onBeforeRender = thin; // inside render, so no path can skip it
  scene.background = new THREE.Color('#a9cbe6');
  scene.fog = new THREE.Fog('#a9cbe6', 130, 330);
  const camera = new THREE.PerspectiveCamera(45, 1, 0.5, 500);
  camera.position.set(36, 45, 90);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(36, 0, 28);
  controls.maxPolarAngle = Math.PI * 0.48;
  controls.update();
  controls.addEventListener('change', draw);
  const sun = new THREE.DirectionalLight('#ffe9c4', 3);
  sun.position.set(80, 55, 55);
  sun.target.position.set(36, 0, 26);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, far: 220 });
  const hemi = new THREE.HemisphereLight('#cfe4ff', '#5a4c38', 1);
  scene.add(sun, sun.target, hemi);

  const loader = new THREE.TextureLoader();
  const materials = new Map(), pictures = {};
  const texture = async (name, file) => {
    const t = await loader.loadAsync(`${art}textures/${name}/${file}.jpg`);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return t;
  };
  const scanned = Object.keys(SCALE).filter(name => !/^[cte]_/.test(name)); // drawn tiles have no normal maps
  for (const name of scanned) materials.set(name, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide })); // dress() brings the pictures
  Object.assign(materials.get('copper'), { metalness: 0.45 });
  Object.assign(materials.get('solar'), { metalness: 0.5 });
  materials.get('metal').color.setScalar(3.2); // the scanned plates are very dark
  const flat = (name, props) => materials.set(name, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, ...props }));
  flat('paint', { roughness: 0.8 });
  flat('glass', { roughness: 0.15, metalness: 0.6, envMapIntensity: 1.4 });
  flat('smoke', { roughness: 1, transparent: true, opacity: 0.28, depthWrite: false });
  flat('fire', { color: '#000000', emissive: '#ff7a18', emissiveIntensity: 2.4 });
  flat('water', { roughness: 0.12, metalness: 0.4, envMapIntensity: 2, normalScale: new THREE.Vector2(0.35, 0.35) });
  flat('lamp', { color: '#000000', emissive: '#ffb45a', emissiveIntensity: 1.7 }); // lit windows at night
  // Unlit, so each strip shows its own colour (an emissive colour would ignore it).
  materials.set('glow', new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false }));
  flat('leaf', { roughness: 1, map: leafTexture(THREE), alphaTest: 0.5, side: THREE.FrontSide });

  const gltf = new GLTFLoader(), models = {}, pending = {};
  let level; // 'high', 'medium' or 'low', set by quality()
  const fetchModel = async path => {
    const { scene: model } = await gltf.loadAsync(path).catch(() => { throw Error(path + ' is missing. For a model from the art, copy it again: xcartridge art <era> <folder>'); });
    let found;
    model.updateMatrixWorld(true);
    model.traverse(o => {
      if (!o.isMesh) return;
      o.material.metalness = 0.1;
      const geometry = o.geometry.applyMatrix4(o.matrixWorld);
      geometry.computeBoundingBox();
      const { min, max } = geometry.boundingBox; // models are 1 long: the scale is also the length in tiles
      found = { geometry, material: o.material, size: max.y, wide: max.z - min.z };
    });
    return found;
  };
  const load = async name => {
    const path = mine[name] ?? `${art}models/${level === 'high' ? '' : 'low/'}${name}.glb`;
    const m = await (pending[path] ||= fetchModel(path).catch(e => { delete pending[path]; throw e; })); // asked for again next time
    m.material.roughness = PROPS[name][1];
    models[name] = { ...m, scale: PROPS[name][0] / m.size };
  };

  // A town uses about a third of the pictures, so fetch only those it is drawn with. A failed one is asked for again next time.
  const picture = (name, file) => pictures[`${name}/${file}`] ||= texture(name, file).catch(e => { delete pictures[`${name}/${file}`]; throw e; });
  const dress = async group => {
    const worn = new Set();
    group.traverse(o => worn.add(o.material));
    await Promise.all([...materials].filter(([name, m]) => worn.has(m) && (name in SCALE || name === 'water')).map(async ([name, m]) => {
      const water = name === 'water', fine = level === 'high' && (water || scanned.includes(name));
      const [map, normal, rough] = await Promise.all([
        water ? null : picture(name, 'color'),
        fine ? picture(water ? 'concrete' : name, 'normal') : null,
        fine && !water && name !== 'grass' ? picture(name, 'rough') : null, // the grass scan glints like wet grass up close
      ]);
      if (map) { map.colorSpace = THREE.SRGBColorSpace; m.map = map; }
      if (level === 'high') { m.normalMap = normal; m.roughnessMap = rough; } // not if Low was picked meanwhile
      m.needsUpdate = true;
    }));
  };

  // High: everything. Medium: colour textures only, light models, softer shadows. Low (phones): no shadows either.
  const apply = async next => {
    if (level === next) return;
    level = next; world.fine = next === 'high';
    const plain = level !== 'high';
    if (plain) for (const m of [...scanned, 'water'].map(name => materials.get(name))) {
      m.normalMap?.dispose(); m.roughnessMap?.dispose(); // frees graphics memory; re-uploaded if High returns
      m.normalMap = m.roughnessMap = null;
    }
    renderer.shadowMap.enabled = sun.castShadow = level !== 'low';
    sun.shadow.mapSize.setScalar(level === 'high' ? 4096 : 2048);
    sun.shadow.map?.dispose(); sun.shadow.map = null; // rebuilt at the new size
    renderer.setPixelRatio(Math.min(devicePixelRatio, { high: 1.5, medium: 1.25, low: 1 }[level]));
    materials.forEach(m => m.needsUpdate = true);
    resize();
  };
  // One change at a time: a slow High must not finish after, and override, the Low picked later.
  let changing = Promise.resolve();
  // The interiors project copies these materials, so by default they come with all their pictures. A town dresses its own.
  const quality = (next, all = true) => changing = changing.catch(() => {}).then(() => apply(next)).then(() => all && dress({ traverse: each => materials.forEach(material => each({ material })) }));

  const resize = () => {
    if (!el.clientWidth) return;
    renderer.setSize(el.clientWidth, el.clientHeight);
    camera.aspect = el.clientWidth / el.clientHeight;
    camera.updateProjectionMatrix();
    draw();
  };
  const watch = new ResizeObserver(resize);
  watch.observe(el);
  resize();
  const world = { unwatch: () => watch.disconnect(), THREE, scene, camera, controls, renderer, sun, hemi, materials, models, load, quality, dress, draw, paint, texture, group: null, comic: false, look: 'comic' };
  // The square under the pointer as [x, y], or null beside the map. Plants, smoke and signs don't count. A building counts where it is seen, not what is behind it.
  world.squareAt = event => {
    const r = renderer.domElement.getBoundingClientRect(), ray = new THREE.Raycaster(), [w, h] = (world.size || '').split('x').map(Number);
    ray.setFromCamera(new THREE.Vector2((event.clientX - r.left) / r.width * 2 - 1, 1 - (event.clientY - r.top) / r.height * 2), camera);
    const [hit] = ray.intersectObjects(world.group?.children.filter(o => o.isMesh && o.visible && !o.userData.full && !o.material.transparent) || [], false);
    if (!hit) return null;
    const [x, y] = ['x', 'z'].map(axis => Math.floor(hit.point[axis] + ray.ray.direction[axis] * 0.1)); // a little further on, inside the wall that was hit
    return x >= 0 && y >= 0 && x < w && y < h ? [x, y] : null;
  };
  world.drawnTiles = town => Promise.all(tilesOf(town).filter(n => !materials.has(n)).map(async name => {
    materials.set(name, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1, envMapIntensity: 0.4 }));
  }));
  return world;
}

// Collects triangles per material. UVs come from world position, projected along the face normal.
// The map is drawn in blocks of 24 by 24 tiles. A block is known by where it is: '0 0', '1 0'.
const BLOCK = 24, blockOf = (x, y) => `${Math.floor(x / BLOCK)} ${Math.floor(y / BLOCK)}`;
function builder(THREE, materials, lit = 0, low = false, plants = null, grass = 'lush', swap = {}) {
  // Whatever is drawn after part(x, y) belongs to the block of that tile, also where it hangs over the edge, so redraw() can replace a
  // block by itself. It says whether the block is wanted. After part() come the things that are only drawn with the whole map.
  let home = null, shelf = null;
  const batches = new Map(), shelfOf = block => batches.get(block) || batches.set(block, new Map()).get(block); // block -> material -> triangles
  const part = (x, y) => {
    home = x === undefined ? null : blockOf(x, y); shelf = home && shelfOf(home);
    return home ? !api.only || api.only.has(home) : !api.only;
  };
  const planted = new Map(); // 'kind block' -> placements
  function plant(kind, x, z, size, turn, tint) {
    const key = `${kind} ${home || 'fixed ' + blockOf(x, z)}`;
    if (!planted.has(key)) planted.set(key, []);
    planted.get(key).push([x, z, size, turn, tint]);
  }
  const colors = new Map();
  const rgb = t => colors.get(t) || colors.set(t, new THREE.Color(t)).get(t);
  // One mesh per material per block, so whatever is off screen is skipped.
  const batch = (mat, [x, , z]) => {
    const here = shelf || shelfOf('fixed ' + blockOf(x, z));
    return here.get(mat) || here.set(mat, { p: [], uv: [], c: [] }).get(mat);
  };
  const thin = new Set(['glass', 'lamp', 'glow', 'fire', 'water', 'smoke']), solid = m => !thin.has(m);
  function tri(mat, tint, a, b, c) {
    if (swap[mat]) [mat, tint] = [swap[mat], swap[mat] === 'paint' ? tint : '#ffffff'];
    // At night a share of the panes light up; both triangles of a pane share their first corner.
    if (mat === 'glass' && lit) {
      const h = Math.sin(a[0] * 12.9898 + a[1] * 78.233 + a[2] * 37.719) * 43758.5453;
      if (h - Math.floor(h) < lit) mat = 'lamp';
    }
    const corners = [a, b, c].map((p, n) => [p, rgb(Array.isArray(tint) ? tint[n] : tint)]);
    api.warp && !api.warp.rigid ? bend(mat, corners) : emit(mat, corners, api.warp); // rigid: it only turns and lifts
  }
  // Cut an edge only where the bend moves its middle off the straight line. It asks about the edge alone, so two triangles
  // that share one cut it the same way and leave no gap.
  function bend(mat, v, depth = 0) {
    const len = i => {
      const p = v[i][0], q = v[(i + 1) % 3][0], long = Math.hypot(...p.map((x, n) => x - q[n])), [a, b, m] = [p, q, p.map((x, n) => (x + q[n]) / 2)].map(api.warp);
      return long > 2.4 ? 9 + long : Math.hypot(...m.map((x, n) => x - (a[n] + b[n]) / 2)) / 0.05;
    };
    const l = [len(0), len(1), len(2)], i = l.indexOf(Math.max(...l));
    if (l[i] <= 1 || depth > 12) return emit(mat, v, api.warp);
    const p = v[i], q = v[(i + 1) % 3], r = v[(i + 2) % 3];
    const mid = [p[0].map((x, n) => (x + q[0][n]) / 2), p[1]];
    bend(mat, [p, mid, r], depth + 1);
    bend(mat, [mid, q, r], depth + 1);
  }
  // Textures and shading follow the unbent shape, so they stay stuck to the surface.
  // This runs for every triangle of the map, so it makes no arrays.
  function emit(mat, v, warp) {
    const a = v[0][0], b = v[1][0], c = v[2][0];
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
    const nx = Math.abs(uy * wz - uz * wy), ny = Math.abs(uz * wx - ux * wz), nz = Math.abs(ux * wy - uy * wx);
    const flat = ny >= nx && ny >= nz, i = !flat && nx > nz ? 2 : 0, j = flat ? 2 : 1;
    const out = batch(mat, warp ? warp(a) : a), s = SCALE[mat] || 2, wall = !flat && solid(mat);
    for (let n = 0; n < 3; n++) {
      const p = v[n][0], color = v[n][1], to = warp ? warp(p) : p;
      const shade = wall ? 0.6 + 0.4 * Math.min(1, Math.max(0, p[1]) / 1.3) : 1; // darker where walls meet the ground
      out.p.push(to[0], to[1], to[2]); out.uv.push(p[i] / s, p[j] / s); out.c.push(color.r * shade, color.g * shade, color.b * shade);
    }
  }
  // A cut-out card with its own lighting normal, visible from both sides.
  function card(mat, tint, c, u, v, n) {
    const out = batch(mat, c), len = Math.hypot(...n), color = rgb(tint);
    out.n ||= [];
    const corner = (i, j) => [0, 1, 2].map(a => c[a] + u[a] * i + v[a] * j);
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1], [1, -1], [-1, -1], [1, 1], [1, 1], [-1, -1], [-1, 1]]) {
      out.p.push(...corner(i, j));
      out.uv.push((i + 1) / 2, (j + 1) / 2);
      out.c.push(color.r, color.g, color.b);
      out.n.push(n[0] / len, n[1] / len, n[2] / len);
    }
  }
  // A whole image across one panel. Subdivide when the facade bends so the lettering follows it.
  function panel(name, canvas, point, litSurface = false) {
    const mat = 'sign:' + name;
    if (!materials.has(mat)) {
      const map = Object.assign(new THREE.CanvasTexture(canvas), { colorSpace: THREE.SRGBColorSpace, anisotropy: 4 });
      materials.set(mat, litSurface ? new THREE.MeshStandardMaterial({ map }) : new THREE.MeshBasicMaterial({ map, alphaTest: 0.5 }));
    }
    const out = batch(mat, point(0.5, 0.5)), cols = api.warp ? 16 : 1;
    for (let i = 0; i < cols; i++) {
      for (const [du, v] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
        const u = (i + du) / cols, p = point(u, v);
        out.p.push(...(api.warp ? api.warp(p) : p));
        out.uv.push(u, v);
        out.c.push(1, 1, 1);
      }
    }
  }
  // A tapered limb from a to b.
  function tube(mat, tint, a, b, r0, r1) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const side = Math.abs(d[1]) > Math.hypot(d[0], d[2]) ? [1, 0, 0] : [0, 1, 0];
    const cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
    const unit = p => { const l = Math.hypot(...p) || 1; return p.map(v => v / l); };
    const u = unit(cross(d, side)), w = unit(cross(d, u));
    const ring = (o, r, i) => o.map((v, n) => v + (u[n] * Math.cos(i) + w[n] * Math.sin(i)) * r);
    const sides = low ? 3 : 6;
    for (let i = 0; i < sides; i++) {
      const p = i * Math.PI * 2 / sides, q = (i + 1) * Math.PI * 2 / sides;
      quad(mat, tint, ring(a, r0, p), ring(a, r0, q), ring(b, r1, q), ring(b, r1, p));
    }
  }
  const quad = (mat, tint, a, b, c, d) => { tri(mat, tint, a, b, c); tri(mat, tint, a, c, d); };
  // centre x, bottom y, centre z, size
  function box(mat, tint, x, y, z, w, h, d) {
    const x0 = x - w / 2, x1 = x + w / 2, y1 = y + h, z0 = z - d / 2, z1 = z + d / 2;
    quad(mat, tint, [x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0]);
    quad(mat, tint, [x0, y, z1], [x1, y, z1], [x1, y1, z1], [x0, y1, z1]);
    quad(mat, tint, [x1, y, z0], [x0, y, z0], [x0, y1, z0], [x1, y1, z0]);
    quad(mat, tint, [x1, y, z1], [x1, y, z0], [x1, y1, z0], [x1, y1, z1]);
    quad(mat, tint, [x0, y, z0], [x0, y, z1], [x0, y1, z1], [x0, y1, z0]);
  }
  // Any three.js geometry, scaled and moved.
  function shape(mat, tint, geometry, x, y, z, sx = 1, sy = 1, sz = 1) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry, p = g.attributes.position;
    for (let i = 0; i < p.count; i += 3)
      tri(mat, tint, ...[i, i + 1, i + 2].map(k => [x + p.getX(k) * sx, y + p.getY(k) * sy, z + p.getZ(k) * sz]));
  }
  function build() {
    const group = new THREE.Group();
    for (const [block, here] of batches) for (const [mat, { p, uv, c, n }] of here) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
      if (n) g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
      else g.computeVertexNormals();
      const mesh = new THREE.Mesh(g, materials.get(mat));
      mesh.castShadow = mat !== 'water' && mat !== 'smoke';
      mesh.receiveShadow = true;
      mesh.userData.block = block;
      group.add(mesh);
    }
    const at = new THREE.Object3D(), color = new THREE.Color();
    for (const [key, list] of planted) {
      const mesh = new THREE.InstancedMesh(plants.geometry[key.split(' ')[0]], plants.material, list.length);
      const order = v => Math.sin(v[0] * 12.9898 + v[1] * 78.233) * 43758.5453 % 1;
      list.sort((a, b) => order(a) - order(b));
      list.forEach(([x, z, size, turn, tint], i) => {
        at.position.set(x, api.ground ? api.ground(x,z) : 0, z); at.rotation.y = turn; at.scale.setScalar(size); at.updateMatrix();
        mesh.setMatrixAt(i, at.matrix);
        mesh.setColorAt(i, color.set(tint));
      });
      mesh.receiveShadow = true; // too small to be worth casting one
      mesh.computeBoundingSphere(); // so off-screen patches are skipped
      mesh.userData.block = key.slice(key.indexOf(' ') + 1);
      mesh.userData.full = list.length;
      mesh.userData.floor = key.startsWith('clump ') ? 0.08 : 0.4; // flowers stay: their colour carries further
      group.add(mesh);
    }
    return group;
  }
  const api = { part, only: null, tri, quad, box, shape, card, panel, tube, build, low, plant, plants, bare: grass === 'off', night: lit > 0, Color: THREE.Color, warp: null };
  return api; // set api.warp to bend whatever is drawn next, api.only to draw just some blocks
}

// One building from its footprint and era template.
function house(k, town, b, i, geo, signs, bendy, park) {
  const era = town.harbor || town.industrial ? TEMPLATES[baseEra(town.era)] : TEMPLATES[town.era] || TEMPLATES[baseEra(town.era)];
  const rnd = n => { const v = Math.sin((town.seed + 1) * 12.9898 + i * 78.233 + n * 37.719) * 43758.5453; return v - Math.floor(v); };
  const pick = (list, n) => list[Math.floor(rnd(n) * list.length)];
  const church = /Temple|Church|Shrine|Chapel|Cathedral|Mission/.test(b.name);
  // Detached houses may be drawn shorter than their data so low styles still appear; city blocks keep their height.
  const built = ['downtown', 'city', 'alley'].includes(town.setting); // full height: fire escapes hang on it
  const fits = HOUSES[baseEra(town.era)].filter(h => (built ? h.max >= b.floors : h.max < 99 || (h.roof !== 'flat') || b.w >= 7 && rnd(30) < 0.4) && b.floors >= (h.min || 0));
  const landmarkRoof = ['medieval', 'victorian'].includes(baseEra(town.era)) ? undefined : LANDMARK_ROOFS[b.name];
  const storefront = era.storefront && b.landmark && !b.civic;
  const shop = era.shopfronts && !era.storefront && !church && !b.civic && (b.landmark || (town.setting === 'downtown' || town.setting === 'city') && rnd(2) < 0.6);
  const cottage = era.cottage && elm.palette(town, b, i);
  const style = cottage ? era.cottage : storefront ? era.storefront[shopArt.designs[b.name][1]]
    : b.landmark ? { roof: landmarkRoof || era.roof, pitch: 0.5 } : pick(fits.length ? fits : HOUSES[baseEra(town.era)].slice(-1), 0);
  const t = { ...era, ...style };
  for (const key of ['glass', 'glow']) // a list means each building picks its own colour
    if (Array.isArray(t[key])) t[key] = t[key][Math.floor(rnd(key === 'glass' ? 61 : 62) * t[key].length)];
  const floors = !built && t.max ? Math.min(b.floors, t.max) : b.floors + (b.name === 'Keep' ? 1 : 0);
  const [wall, clean] = cottage ? ['paint', cottage[0]] : b.landmark ? t.landmarkWall : pick(t.walls, 1);
  const war = town.condition === 'wartorn';
  const tint = war ? '#' + new k.Color(clean).multiplyScalar(0.55 + rnd(60) * 0.2).getHexString() : clean;
  const tower = t.glassTowers && floors >= 6;
  const FH = t.floor, top = floors * FH;
  const x0 = b.x + 0.08, x1 = b.x + b.w - 0.08, z0 = b.y + 0.08, z1 = b.y + b.h - 0.08;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, W = x1 - x0, D = z1 - z0;
  // Each side: place(mat, tint, along, y, width, height, depth, proud) sits a box on that face.
  const [dx, dy] = b.door;
  const sides = [
    { len: W, door: dy === b.y ? dx + 0.5 - x0 : null, at: (u, o) => [x0 + u, z0 - o], flip: false },
    { len: W, door: dy === b.y + b.h - 1 ? dx + 0.5 - x0 : null, at: (u, o) => [x0 + u, z1 + o], flip: false },
    { len: D, door: dx === b.x && dy !== b.y && dy !== b.y + b.h - 1 ? dy + 0.5 - z0 : null, at: (u, o) => [x0 - o, z0 + u], flip: true },
    { len: D, door: dx === b.x + b.w - 1 && dy !== b.y && dy !== b.y + b.h - 1 ? dy + 0.5 - z0 : null, at: (u, o) => [x1 + o, z0 + u], flip: true },
  ];
  const front = sides.find(s => s.door !== null);
  if (t.outdoor) return outdoorLots.draw(k, geo, front, front.flip ? W : D, b.name, park);
  k.warp = bendy ? wonky.warpFor(town, b, i, b.floors * FH, +bendy) : null;
  k.box('stone', '#9a948a', cx, 0, cz, W + 0.12, 0.22, D + 0.12); // plinth
  k.box(wall, tint, cx, 0, cz, W, top, D);

  const shutter = t.shutters && !b.landmark && rnd(3) < 0.65 ? pick(t.shutters, 4) : null;
  const awning = pick(AWNINGS, 5);

  for (const s of sides) {
    const place = (mat, col, u, y, w, h, d, o = 0) => {
      const [x, z] = s.at(u, o + d / 2 - 0.02);
      k.box(mat, col, x, y, z, s.flip ? d : w, h, s.flip ? w : d);
    };
    const bays = Math.max(1, Math.floor((s.len - 0.6) / (t.window[0] + 0.95)));
    const step = s.len / bays;
    const [ww, wh] = t.window;
    for (let f = 0; f < floors; f++) {
      if ((storefront || cottage) && f === 0 && s.door !== null) continue;
      const y = f * FH;
      if (tower) { // curtain wall: a glass band per floor with thin mullions
        place('glass', t.glass || '#7fa8c8', s.len / 2, y + 0.28, s.len - 0.2, FH - 0.42, 0.06);
        for (let u = 0.1; u <= s.len - 0.05; u += 1.2) place(t.trim[0], t.trim[1], u, y + 0.28, 0.07, FH - 0.42, 0.1);
        if (t.glow && f % 2 === 0) place('glow', t.glow, s.len / 2, y + 0.1, s.len, 0.08, 0.08);
        continue;
      }
      for (let n = 0; n < bays; n++) {
        const u = step * (n + 0.5);
        if (f === 0 && s.door !== null && Math.abs(u - s.door) < 0.95) continue;
        if (f === 0 && shop && s.door !== null) { // shopfront and awning on the door side
          const w = Math.min(step - 0.2, 1.7);
          place('glass', '#9cc0d0', u, 0.3, w, 0.85, 0.06);
          place(t.trim[0], t.trim[1], u, 0.2, w + 0.12, 0.1, 0.16);
          place(t.trim[0], t.trim[1], u, 1.15, w + 0.12, 0.09, 0.12);
          for (let q = 0; q < 5; q++) place('paint', q % 2 ? '#f0e8da' : awning, u - w / 2 + (q + 0.5) * w / 5, 1.23, w / 5, 0.09, 0.55);
          continue;
        }
        const wy = y + (FH - wh) / 2 + 0.06, trim = t.sills || t.trim;
        place(t.paper && !k.night ? 'paint' : 'glass', t.paper || '#6f8aa0', u, wy, ww, wh, 0.05);
        for (const sx of [-1, 0, 1]) place(t.trim[0], t.trim[1], u + sx * ww / 2, wy, sx ? 0.08 : 0.04, wh, 0.1);
        place(t.trim[0], t.trim[1], u, wy + wh * 0.52, ww, 0.04, 0.08);
        if (k.low) continue; // no sills, lintels or shutters
        place(trim[0], trim[1], u, wy - 0.08, ww + 0.2, 0.09, 0.17);
        place(trim[0], trim[1], u, wy + wh, ww + 0.18, 0.1, 0.13);
        if (shutter && step > ww * 2 + 0.3) for (const sx of [-1, 1]) place('planks', shutter, u + sx * (ww / 2 + 0.2), wy, 0.28, wh, 0.07);
      }
      if (t.glow && f > 0) place('glow', t.glow, s.len / 2, y - 0.03, s.len, 0.05, 0.05);
    }
    if (t.beams && wall === 'plaster') { // half timbering
      const [m, c] = t.trim;
      for (let f = 0; f <= floors; f++) place(m, c, s.len / 2, Math.max(0, f * FH - 0.12), s.len + 0.06, 0.13, 0.1);
      for (let n = 0; n <= bays; n++) place(m, c, Math.min(s.len - 0.07, Math.max(0.07, n * step)), 0, 0.13, top, 0.1);
      for (let f = 1; f < floors; f++) // braces in the outer bays
        for (let q = 0; q < 8; q++) {
          place(m, c, 0.12 + q * 0.09, f * FH + q * FH / 9, 0.11, 0.2, 0.08);
          place(m, c, s.len - 0.12 - q * 0.09, f * FH + q * FH / 9, 0.11, 0.2, 0.08);
        }
    }
    if (s.door !== null && cottage) {
      elm.porch(k, geo, s, place, top, Math.min(3.2, s.len / 2 * t.pitch), cottage, town, b.yard);
    } else if (s.door !== null) {
      place(t.trim[0], t.trim[1], s.door, 0, 0.92, 1.2, 0.1);
      place('boards', '#c89a70', s.door, 0, 0.7, 1.08, 0.14);
      place('paint', '#d8b04a', s.door + 0.22, 0.52, 0.07, 0.07, 0.18);
      place('stone', '#cfc8ba', s.door, 0, 1.1, 0.1, 0.45);
      if (storefront) mainStreet.shopfront(k, s, b.name, top, place, geo);
    }
    if (!t.beams) place(t.trim[0], t.trim[1], s.len / 2, top - 0.16, s.len + 0.12, 0.16, 0.12); // cornice
  }

  // porch on the door side
  if (t.porch && front && !b.landmark) {
    const u = Math.min(front.len - 1.1, Math.max(1.1, front.door));
    const put = (mat, col, du, y, w, h, d, o) => {
      const [x, z] = front.at(u + du, o);
      k.box(mat, col, x, y, z, front.flip ? d : w, h, front.flip ? w : d);
    };
    const wide = t.porch === 'wide', span = wide ? front.len : 2.1, mid = wide ? front.len / 2 - u : 0;
    put('planks', '#c8a880', mid, 0, span, 0.14, 0.75, 0.37);
    for (let du = 0; du <= 1.001; du += wide ? 1 / Math.ceil(span / 1.8) : 1) put(t.trim[0], t.trim[1], mid - span / 2 + 0.08 + du * (span - 0.16), 0.1, 0.09, 1.15, 0.09, 0.66);
    put(t.roofs[0][0], t.roofs[0][1], mid, 1.25, span + 0.2, 0.1, 0.9, 0.4);
  }

  if (t.falseFront && front) { // tall square facade with a sign, hiding the gable
    const put = (mat, col, y, w, h, d, o) => {
      const [x, z] = front.at(front.len / 2, o);
      k.box(mat, col, x, y, z, front.flip ? d : w, h, front.flip ? w : d);
    };
    const tall = Math.min(2, Math.min(W, D) * 0.3) + 0.3;
    put(wall, tint, top, front.len, tall, 0.16, 0.06);
    put(t.trim[0], t.trim[1], top + tall, front.len + 0.2, 0.14, 0.34, 0.06);
    put('boards', '#f0d8a8', top + tall * 0.3, front.len * 0.65, tall * 0.42, 0.06, 0.18);
  }
  if (t.vigas) // roof beams poking out of adobe walls
    for (const s of sides.slice(0, 2)) for (let u = 0.5; u < s.len - 0.3; u += 0.8) {
      const [x, z] = s.at(u, 0.12);
      k.box('timber', '#8a6448', x, top - 0.3, z, 0.14, 0.14, 0.34);
    }

  const [roof, roofTint] = pick(t.roofs, 6);
  const along = cottage ? front.flip : W >= D, L = (along ? W : D) / 2, S = (along ? D : W) / 2;
  const P = (l, s, y) => along ? [cx + l, y, cz + s] : [cx + s, y, cz + l];
  const rise = Math.min(3.2, S * (t.pitch || 0.6));
  let shape = t.roof;
  if (floors > 4 && !['flat', 'dome'].includes(shape)) shape = 'flat';

  // Roofs that are one cross-section pushed along the ridge. Points are [across, height].
  function ridge(points, half = L, base = top) {
    const end = half + 0.28;
    for (let i = 0; i < points.length - 1; i++) {
      const [s0, h0] = points[i], [s1, h1] = points[i + 1];
      k.quad(roof, roofTint, P(-end, s0, base + h0), P(end, s0, base + h0), P(end, s1, base + h1), P(-end, s1, base + h1));
      const a = Math.max(-S, Math.min(S, s0)), c = Math.max(-S, Math.min(S, s1));
      for (const e of [-half, half]) k.quad(wall, tint, P(e, a, base), P(e, c, base), P(e, c, base + h1 - 0.03), P(e, a, base + h0 - 0.03));
    }
  }
  // Sloped on all four sides up to a smaller rectangle.
  function frustum(y, l0, s0, l1, s1, h) {
    const lo = [[-l0, -s0], [l0, -s0], [l0, s0], [-l0, s0]], hi = [[-l1, -s1], [l1, -s1], [l1, s1], [-l1, s1]];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      k.quad(roof, roofTint, P(...lo[i], y), P(...lo[j], y), P(...hi[j], y + h), P(...hi[i], y + h));
    }
  }
  // Japanese eaves: a flat flared skirt, then a steeper pitch, on any centre.
  function eaves(x, z, y, w0, d0, w1, d1, h) {
    const ring = (w, d, yy) => [[x - w, yy, z - d], [x + w, yy, z - d], [x + w, yy, z + d], [x - w, yy, z + d]];
    const a = ring(w0, d0, y + 0.1), m = ring((w0 + w1) / 2, (d0 + d1) / 2, y + h * 0.3), c = ring(w1, d1, y + h);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      k.quad(roof, roofTint, a[i], a[j], m[j], m[i]);
      k.quad(roof, roofTint, m[i], m[j], c[j], c[i]);
      k.tube('paint', '#2c2c30', a[i], c[i], 0.07, 0.07);
    }
  }
  const E = S + 0.34;
  let peak = top + rise;
  if (shape === 'gable') ridge([[-E, -0.08], [0, rise], [E, -0.08]]);
  else if (shape === 'gambrel') ridge([[-E, -0.08], [-S * 0.68, rise * 0.75], [0, rise * 1.15], [S * 0.68, rise * 0.75], [E, -0.08]]);
  else if (shape === 'shed') ridge([[-E, 0], [E, rise * 1.6]]);
  else if (shape === 'butterfly') ridge([[-E, rise * 1.4], [0, 0.15], [E, rise * 1.4]]);
  else if (shape === 'vault') ridge(Array.from({ length: 11 }, (_, i) => [-Math.cos(i * Math.PI / 10) * (S + 0.15), Math.sin(i * Math.PI / 10) * Math.min(2.6, S * 0.8)]));
  else if (shape === 'irimoya') {
    const upper = Math.max(0.3, L - S * 0.55), y1 = top + rise * 0.55, [w, d] = along ? [L, S] : [S, L];
    const [w1, d1] = along ? [upper, S * 0.55] : [S * 0.55, upper];
    eaves(cx, cz, top - 0.12, w + 0.65, d + 0.65, w1, d1, y1 - top + 0.12);
    ridge([[-S * 0.55, 0], [0, rise * 0.55], [S * 0.55, 0]], upper - 0.28, y1);
    peak = y1 + rise * 0.55;
    k.box('paint', '#2c2c30', cx, peak - 0.05, cz, along ? upper * 2 : 0.2, 0.18, along ? 0.2 : upper * 2);
  } else if (shape === 'hip') {
    frustum(top - 0.08, L + 0.34, E, Math.max(0.1, L - S), 0.02, rise + 0.08);
    k.box(roof, roofTint, cx, top - 0.14, cz, W + 0.6, 0.08, D + 0.6);
  } else if (shape === 'mansard') {
    const in1 = Math.min(0.55, S * 0.35), up = 1.15;
    frustum(top, L + 0.15, S + 0.15, L - in1, S - in1, up);
    frustum(top + up, L - in1 + 0.08, S - in1 + 0.08, Math.max(0.1, L - S), 0.02, 0.6);
    k.box(t.trim[0], t.trim[1], cx, top - 0.06, cz, W + 0.36, 0.14, D + 0.36);
    peak = top + up + 0.6;
  } else {
    k.box(shape === 'dome' ? t.trim[0] : roof, shape === 'dome' ? t.trim[1] : roofTint, cx, top, cz, W, 0.08, D);
    for (const [px, pz, w, d] of [[cx, z0, W + 0.1, 0.16], [cx, z1, W + 0.1, 0.16], [x0, cz, 0.16, D], [x1, cz, 0.16, D]])
      k.box(t.trim[0], t.trim[1], px, top, pz, w, 0.34, d);
    if (shape === 'dome') {
      k.shape(roof, roofTint, geo.dome, cx, top, cz, W * 0.94, Math.min(W, D) * 0.85, D * 0.94);
      if (t.glow) k.shape('glow', t.glow, geo.barrel, cx, top + 0.12, cz, Math.min(W, D) * 0.97, 0.08, Math.min(W, D) * 0.97);
    } else if (!t.clearRoof) {
      for (let n = 0; n < Math.ceil(W * D / 18); n++) // rooftop plant
        k.box('concrete', '#d4d8dc', x0 + 0.8 + rnd(8 + n) * (W - 1.6), top + 0.08, z0 + 0.8 + rnd(20 + n) * (D - 1.6), 0.7, 0.45, 0.9);
      if (t.waterTowers && rnd(41) < t.waterTowers && Math.min(W, D) >= 4) {
        const wx = x0 + 1.2 + rnd(42) * (W - 2.4), wz = z0 + 1.2 + rnd(43) * (D - 2.4);
        for (const [dx, dz] of [[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]]) k.box('paint', '#4a2c24', wx + dx, top, wz + dz, 0.09, 0.75, 0.09);
        k.shape('c_planks', '#e07860', geo.barrel, wx, top + 1.25, wz, 1.15, 1.0, 1.15);
        k.shape('paint', '#7a2c24', geo.cone, wx, top + 2.0, wz, 1.3, 0.55, 1.3);
      }
      if (floors >= 6 && rnd(40) < 0.6) {
        k.box(t.trim[0], t.trim[1], cx, top, cz, W * 0.55, 1.1, D * 0.55);
        k.box('paint', '#666a70', cx, top + 1.1, cz, 0.12, 2.4, 0.12);
        if (t.glow) k.box('glow', '#ff5fd2', cx, top + 3.4, cz, 0.22, 0.22, 0.22);
      }
    }
  }

  if (['gable', 'gambrel', 'hip', 'mansard'].includes(shape)) {
    if (shape === 'gable' || shape === 'gambrel')
      k.box('timber', '#7a5c40', cx, peak * 1 + (shape === 'gambrel' ? rise * 0.15 : 0) - 0.05, cz, along ? L * 2 + 0.56 : 0.14, 0.11, along ? 0.14 : L * 2 + 0.56);
    if (t.chimney) {
      const [cm, ct] = t.chimney;
      for (const side of b.w >= 7 ? [-1, 1] : [rnd(7) < 0.5 ? -1 : 1]) {
        const p = P(side * Math.max(0.2, shape === 'gable' ? L - 0.45 : L - S), S * 0.25, top);
        k.box(cm, ct, p[0], top, p[2], 0.42, peak - top + 0.35, 0.42);
        k.box('paint', '#3a332e', p[0], peak + 0.35, p[2], 0.5, 0.1, 0.5);
      }
    }
    if (t.dormers && L > 1.8) // little windows standing out of the front slope
      for (const l of L > 3 ? [-L * 0.45, L * 0.45] : [0]) {
        const s = S * (shape === 'mansard' ? 0.82 : 0.58), y = top + (shape === 'mansard' ? 0.2 : rise * 0.25);
        const [x, , z] = P(l, s, 0), flat = (w, d) => along ? [w, d] : [d, w];
        const box = (mat, col, yy, w, h, d, o = 0) => { const [sw, sd] = flat(w, d); k.box(mat, col, x + (along ? 0 : o), yy, z + (along ? o : 0), sw, h, sd); };
        box(wall, tint, y, 0.75, 0.7, 0.6);
        box('glass', '#6f8aa0', y + 0.14, 0.5, 0.42, 0.04, 0.32);
        box(t.trim[0], t.trim[1], y + 0.14, 0.05, 0.42, 0.06, 0.33);
        box(roof, roofTint, y + 0.7, 0.95, 0.12, 0.85, 0.05);
      }
  }

  if (war) // shell holes and soot on the walls
    for (const s of sides) for (let n = 0; n < 2; n++) if (rnd(70 + n + s.len) < 0.6) {
      const [x, z] = s.at(0.6 + rnd(80 + n + s.len) * (s.len - 1.2), 0.03), y = 0.3 + rnd(90 + n + s.len) * (top - 1);
      for (const [dx, dy, w, h] of [[0, 0, 0.55, 0.4], [0.2, 0.3, 0.3, 0.3], [-0.22, -0.18, 0.3, 0.25]])
        k.box('paint', '#1c1816', x + (s.flip ? 0 : dx), y + dy, z + (s.flip ? dx : 0), s.flip ? 0.09 : w, h, s.flip ? w : 0.09);
    }
  if (b.landmark && front && !storefront) {
    const bent = (u, o) => { const [x, z] = front.at(u, o); if (!k.warp) return [x, z]; const p = k.warp([x, 1.42, z]); return [p[0], p[2]]; };
    const [sx, sz] = front.at(front.door, 0);
    signs.push({ name: b.name, civic: b.civic, at: bent, door: front.door, y: k.warp ? k.warp([sx, 1.42, sz])[1] : 1.42 });
  }
  if (!k.warp && ADS[town.era] && !b.civic && !church && floors * FH > 1.2 && rnd(70) < ADS[town.era]) { // printed wrap on a blank side
    const side = sides.find(s => s.door === null && s.len > 3);
    if (side) signs.push({ ad: Math.floor(rnd(71) * 6), at: side.at, len: Math.min(side.len - 0.6, 3.6), top });
  }
  if (b.civic && front) civic.decorate(k, town, b, front, { top, x0, x1, z0, z1, wall, tint, roof, roofTint, spire: geo.spire, pole: geo.barrel });
  if (special(k, geo, town, b, { cx, cz, W, D, top, x0, x1, z0, z1, eaves })) return;
  if (church && baseEra(town.era) === 'future') {
    k.shape('metal', '#e8f4ff', geo.cone, cx, top + 3.2, cz, 1.6, 6.4, 1.6);
    for (const [h, r] of [[1.4, 2.4], [2.8, 1.7], [4.2, 1.1]]) k.shape('glow', t.glow, geo.barrel, cx, top + h, cz, r, 0.09, r);
  } else if (church) { // bell tower and spire
    const th = top + 3, x = x0 + 1.1, z = z0 + 1.1;
    k.box(wall, tint, x, 0, z, 2.1, th, 2.1);
    for (const [ox, oz] of [[0, 1.06], [0, -1.06], [1.06, 0], [-1.06, 0]])
      k.box('paint', '#2a2420', x + ox, th - 1, z + oz, ox ? 0.04 : 0.55, 0.75, oz ? 0.04 : 0.55);
    k.shape(roof, roofTint, geo.spire, x, th + 1.6, z, 3.2, 3.2, 3.2);
  }
}

// Cars are side outlines extruded across their width with rounded edges.
// Outline: [x, y] points, or [controlX, controlY, x, y] for a curve. Length runs along x, nose at +x.
// A burnt-out building: the walls come from the map tiles; this adds fallen beams and smoke.
function ruin(k, town, b, i) {
  const r = n => { const v = Math.sin(i * 91.7 + n * 47.3 + town.seed) * 43758.5453; return v - Math.floor(v); };
  for (let n = 0; n < 4; n++) {
    const x = b.x + 1 + r(n) * (b.w - 2), z = b.y + 1 + r(n + 10) * (b.h - 2);
    k.tube('timber', '#2e2420', [x, 0.1, z], [x + (r(n + 20) - 0.5) * 3, 0.4 + r(n + 30) * 1.4, z + (r(n + 40) - 0.5) * 3], 0.12, 0.09);
  }
  if (r(50) < 0.45) smoulder(k, b, r);
}
function smoulder(k, b, r) { // a smoke column drifting downwind
  const x = b.x + b.w / 2, z = b.y + b.h / 2;
  for (let n = 0; n < 9; n++) {
    const s = 0.7 + n * 0.28;
    k.shape('smoke', '#6a6662', k.puff, x + n * n * 0.06 + r(60 + n) * 0.5, 1 + n * 0.85, z + r(70 + n) * 0.5, s, s * 0.85, s);
  }
  k.box('fire', '#ffffff', x, 0.05, z, 0.5, 0.25, 0.5);
}

// What was destroyed comes down: the triangles of the old blocks that the new ones no longer have, in lumps, and vehicles whole.
// A blast throws them outwards, a bulldozer drops them. `cars` are instanced meshes of one vehicle each.
// ponytail: the lumps are moved on the CPU. Put that in a vertex shader if whole streets must fall at once.
function collapse(town, old, fresh, cars, squares) {
  const { THREE, scene, group } = world, stage = new THREE.Group(), lumps = new Map(), pieces = [], G = 13, any = (a, b) => a + Math.random() * (b - a);
  // Where each blast was: the middle of a building, or of the hit squares close by.
  const down = ([x, y]) => { const own = placedAt(town, x, y); return own?.ruined ? own : town.buildings.find(b => (b.ruined || b.gone) && x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h); };
  const spots = [], loose = squares.filter(p => !down(p)), sources = squares.map(([x, y]) => {
    const b = down([x, y]);
    let spot = spots.find(s => b ? s.b === b : !s.b && Math.abs(s.x - x) < 4 && Math.abs(s.z - y) < 4);
    if (!spot) {
      const near = b ? [] : loose.filter(([i, j]) => Math.abs(i - x) < 4 && Math.abs(j - y) < 4), mean = n => near.reduce((sum, p) => sum + p[n], 0) / near.length + 0.5;
      spots.push(spot = { b, x: b ? b.x + b.w / 2 : mean(0), z: b ? b.y + b.h / 2 : mean(1), blast: [T.RUBBLE, T.CRATER, T.WATER, T.FORD].includes(town.tiles[y][x]), /* a bridge goes with charges, always */ wide: b ? Math.min(b.w, b.h) : 1.6 });
    }
    return { x: x + 0.5, z: y + 0.5, spot, tree: town.before?.[`${x},${y}`] === T.TREE };
  });
  const nearest = (x, z) => sources.reduce((best, s) => { const d = (s.x - x) ** 2 + (s.z - z) ** 2; return d < best.d ? { d, s } : best; }, { d: Infinity }).s;
  const felled = sources.some(s => s.tree);
  const lump = (x, y, z, key) => lumps.get(key) || lumps.set(key, { x: 0, y: 0, z: 0, n: 0 }).get(key);
  const print = (words, i) => { let h = 7; for (let n = i; n < i + 9; n++) h = Math.imul(h ^ words[n], 0x5bd1e995) ^ (h >>> 13); return h; };
  const solid = list => list.filter(o => o.geometry && !o.isInstancedMesh && !o.userData.shared && !o.material.transparent), kept = new Set();
  const read = o => { const p = o.geometry.attributes.position.array; return [p, new Int32Array(p.buffer, p.byteOffset, p.length)]; };
  for (const o of solid(fresh)) { const [p, words] = read(o); for (let i = 0; i < p.length; i += 9) kept.add(print(words, i)); }
  for (const o of solid(old)) {
    const [p, words] = read(o), { normal, uv, color } = o.geometry.attributes, out = { rest: [], normal: [], uv: [], color: [], of: [] };
    const cut = (a, b, c) => { // no piece longer than a tile and a half, or a wall falls as one sheet
      const far = (u, v) => (u[0] - v[0]) ** 2 + (u[1] - v[1]) ** 2 + (u[2] - v[2]) ** 2, ab = far(a, b), bc = far(b, c), ca = far(c, a), most = Math.max(ab, bc, ca);
      if (most > 2.2) {
        if (most !== ab) return most === bc ? cut(b, c, a) : cut(c, a, b); // the longest side first
        const m = a.map((v, n) => (v + b[n]) / 2);
        cut(a, m, c); return cut(m, b, c);
      }
      const x = (a[0] + b[0] + c[0]) / 3, y = (a[1] + b[1] + c[1]) / 3, z = (a[2] + b[2] + c[2]) / 3;
      const tree = felled && nearest(x, z), whole = tree && tree.tree; // a tree tips over in one piece, around its foot
      const l = lump(x, y, z, whole ? `tree ${tree.x} ${tree.z}` : `${Math.floor(x / 0.9)} ${Math.floor(y / 0.9)} ${Math.floor(z / 0.9)}`);
      if (whole) Object.assign(l, { x: tree.x, y: groundHeight(town, tree.x, tree.z), z: tree.z, n: 1, tree: true });
      else { l.x += x; l.y += y; l.z += z; l.n++; }
      for (const v of [a, b, c]) { out.rest.push(v[0], v[1], v[2]); out.normal.push(v[3], v[4], v[5]); out.uv.push(v[6], v[7]); out.color.push(v[8], v[9], v[10]); out.of.push(l); }
    };
    for (let i = 0; i < p.length; i += 9) {
      if (kept.has(print(words, i))) continue;
      const x = (p[i] + p[i + 3] + p[i + 6]) / 3, z = (p[i + 2] + p[i + 5] + p[i + 8]) / 3;
      if (Math.max(p[i + 1], p[i + 4], p[i + 7]) < groundHeight(town, Math.min(town.width - 0.01, Math.max(0, x)), Math.min(town.height - 0.01, Math.max(0, z))) + 0.12) continue; // the floor stays down
      cut(...[0, 1, 2].map(n => { const v = i / 3 + n; return [p[v * 3], p[v * 3 + 1], p[v * 3 + 2], normal.getX(v), normal.getY(v), normal.getZ(v), uv.getX(v), uv.getY(v), color.getX(v), color.getY(v), color.getZ(v)]; }));
    }
    if (!out.of.length) continue;
    const geometry = new THREE.BufferGeometry(), at = new Float32Array(out.rest.length);
    geometry.setAttribute('position', new THREE.BufferAttribute(at, 3).setUsage(THREE.DynamicDrawUsage));
    for (const [name, size] of [['normal', 3], ['uv', 2], ['color', 3]]) geometry.setAttribute(name, new THREE.Float32BufferAttribute(out[name], size));
    const mesh = new THREE.Mesh(geometry, o.material);
    mesh.frustumCulled = false;
    pieces.push({ ...out, at, mesh }); stage.add(mesh);
  }
  for (const [n, car] of cars.entries()) {
    const m = new THREE.Matrix4(); car.getMatrixAt(0, m);
    const [x, y, z] = m.elements.slice(12, 15), l = lump(x, y, z, 'car ' + n);
    Object.assign(l, { x, y: y + 0.3, z, n: 1, car }); car.matrixAutoUpdate = false; car.frustumCulled = false; stage.add(car);
  }
  let end = 1.7;
  for (const l of lumps.values()) {
    for (const axis of 'xyz') l[axis] /= l.n;
    const { spot } = nearest(l.x, l.z);
    const dx = l.x - spot.x, dz = l.z - spot.z, away = Math.hypot(dx, dz) || 1, push = spot.blast ? any(1, 3.4) : any(0, 0.7);
    l.v = [dx / away * push + any(-0.5, 0.5), spot.blast ? any(2, 6.5) : 0, dz / away * push + any(-0.5, 0.5)];
    l.wait = spot.blast ? away * 0.025 : l.y * 0.07 + any(0, 0.12); // a bulldozed house goes from the ground up
    const floor = groundHeight(town, Math.min(town.width - 0.01, Math.max(0, l.x)), Math.min(town.height - 0.01, Math.max(0, l.z))) + 0.1;
    l.land = (l.v[1] + Math.sqrt(l.v[1] ** 2 + 2 * G * Math.max(0, l.y - floor))) / G;
    l.axis = new THREE.Vector3(any(-1, 1), any(-0.4, 0.4), any(-1, 1)).normalize(); l.spin = any(1, spot.blast ? 7 : 2.5) * (l.car ? 0.5 : 1);
    if (l.tree) { const a = any(0, 6.3); l.v = [0, 0, 0]; l.land = 1.1; l.axis.set(Math.cos(a), 0, Math.sin(a)); }
    l.matrix = new THREE.Matrix4();
    end = Math.max(end, l.wait + l.land + 0.75);
  }
  // Used again by the next blast: throwing them away would build their shaders anew each time.
  const spare = world.spare ||= [], look = spare.pop() || {
    dust: new THREE.MeshStandardMaterial({ color: '#b3a792', roughness: 1, transparent: true, depthWrite: false }),
    flash: new THREE.MeshBasicMaterial({ color: '#ffc866', transparent: true, toneMapped: false }),
  };
  const dust = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.5, 1), look.dust, Math.min(70, 6 + squares.length));
  const puffs = Array.from({ length: dust.count }, (_, n) => { const s = sources[Math.floor(n * sources.length / dust.count)]; return { x: s.x + any(-0.6, 0.6), z: s.z + any(-0.6, 0.6), size: any(1.1, 2.6), wait: any(0, 0.35), up: any(0.5, 2) }; });
  dust.frustumCulled = false; stage.add(dust);
  const flashes = spots.filter(s => s.blast).map(s => { const f = new THREE.Mesh(dust.geometry, look.flash); f.position.set(s.x, 0.7 + groundHeight(town, s.x, s.z), s.z); f.userData.wide = s.wide; stage.add(f); return f; });
  const ground = puffs.map(p => groundHeight(town, p.x < 0 ? 0 : Math.min(p.x, town.width - 0.01), p.z < 0 ? 0 : Math.min(p.z, town.height - 0.01)));
  const place = new THREE.Vector3(), turn = new THREE.Quaternion(), scale = new THREE.Vector3(), m = new THREE.Matrix4(), began = performance.now();
  const step = () => {
    const now = (performance.now() - began) / 1000;
    if (now > end || world.group !== group) {
      scene.remove(stage);
      for (const o of stage.children) { if (!cars.includes(o)) o.geometry.dispose(); o.dispose?.(); }
      spare.push(look);
      return world.draw();
    }
    for (const l of lumps.values()) {
      const t = Math.min(l.land, Math.max(0, now - l.wait)), left = 1 - Math.min(1, Math.max(0, now - l.wait - l.land - 0.2) / 0.5); // lies a moment, then sinks into the rubble
      place.set(l.x + l.v[0] * t, l.y + l.v[1] * t - (l.tree ? 0 : G * t * t / 2), l.z + l.v[2] * t);
      l.matrix.compose(place, turn.setFromAxisAngle(l.axis, l.tree ? 1.5 * (t / l.land) ** 2 : l.spin * t), scale.setScalar(Math.max(left, 1e-4)));
      if (l.car) l.car.matrix.copy(l.matrix).multiply(m.makeTranslation(-l.x, -l.y, -l.z));
    }
    for (const { rest, of, at, mesh } of pieces) {
      for (let i = 0, v = 0; v < of.length; v++, i += 3) {
        const l = of[v], e = l.matrix.elements, x = rest[i] - l.x, y = rest[i + 1] - l.y, z = rest[i + 2] - l.z;
        at[i] = e[0] * x + e[4] * y + e[8] * z + e[12]; at[i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; at[i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
      }
      mesh.geometry.attributes.position.needsUpdate = true;
    }
    puffs.forEach((p, n) => { const t = Math.max(0, now - p.wait) / end, s = p.size * (0.25 + 1.3 * Math.sqrt(t)); dust.setMatrixAt(n, m.makeScale(s, s * 0.8, s).setPosition(p.x, ground[n] + 0.3 + p.up * t, p.z)); });
    dust.instanceMatrix.needsUpdate = true;
    look.dust.opacity = 0.5 * Math.max(0, 1 - now / end);
    for (const f of flashes) { const t = now / 0.28; f.visible = t < 1; f.scale.setScalar(f.userData.wide * (0.3 + t * 0.9)); look.flash.opacity = 0.9 * (1 - t); }
    world.draw();
    requestAnimationFrame(step);
  };
  scene.add(stage);
  step();
}

// sky top, horizon, sun colour, sun strength, sun height, sky light, ground light, fill, reflections
const LIGHTS = {
  day:    ['#4f8ad0', '#d4e4f0', '#ffe9c4', 3.2, 55, '#cfe4ff', '#5a4c38', 1, 0.6],
  sunset: ['#3c5688', '#f4b07a', '#ff9648', 3.8, 26, '#b4c0ff', '#4a3428', 0.8, 0.5],
  storm:  ['#0e1628', '#515f7c', '#b6caff', 1.05, 64, '#829abd', '#38364a', 1.3, 0.42],
  night:  ['#050a1a', '#1e2c4c', '#90b0ff', 0.9, 48, '#4a5c90', '#16120e', 1.1, 0.35],
};
const skies = new Map();
function sky(THREE, top, horizon) {
  const key = top + horizon;
  if (!skies.has(key)) {
    const c = Object.assign(document.createElement('canvas'), { width: 2, height: 256 }), g = c.getContext('2d');
    const fill = g.createLinearGradient(0, 0, 0, 256);
    fill.addColorStop(0, top);
    fill.addColorStop(0.55, horizon);
    g.fillStyle = fill;
    g.fillRect(0, 0, 2, 256);
    skies.set(key, Object.assign(new THREE.CanvasTexture(c), { colorSpace: THREE.SRGBColorSpace }));
  }
  return skies.get(key);
}

// What glass, water and paintwork reflect: a smooth sky over dull ground. Anything with bright
// spots in it (a studio room) makes windows flash on and off as you walk past.
const reflections = new Map();
function environment(THREE, renderer, top, horizon) {
  const key = top + horizon;
  if (!reflections.has(key)) {
    const c = Object.assign(document.createElement('canvas'), { width: 64, height: 32 }), g = c.getContext('2d');
    const fill = g.createLinearGradient(0, 0, 0, 32);
    fill.addColorStop(0, top);
    fill.addColorStop(0.45, horizon);
    fill.addColorStop(0.55, '#6c6456');
    fill.addColorStop(1, '#2e2a24');
    g.fillStyle = fill;
    g.fillRect(0, 0, 64, 32);
    const t = Object.assign(new THREE.CanvasTexture(c), { colorSpace: THREE.SRGBColorSpace, mapping: THREE.EquirectangularReflectionMapping });
    const pmrem = new THREE.PMREMGenerator(renderer);
    reflections.set(key, pmrem.fromEquirectangular(t).texture);
    pmrem.dispose();
    t.dispose();
  }
  return reflections.get(key);
}

let loading, latest = 0;
const badges = [];
// The number that floats over a player's start.
function badge(THREE, i) {
  if (badges[i]) return badges[i];
  const c = Object.assign(document.createElement('canvas'), { width: 128, height: 128 }), g = c.getContext('2d');
  g.beginPath(); g.arc(64, 64, 58, 0, 7); g.fillStyle = PLAYER_COLOURS[i]; g.fill(); g.lineWidth = 8; g.strokeStyle = '#fff'; g.stroke();
  g.font = '900 68px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 10; g.strokeStyle = '#000'; g.strokeText(i + 1, 64, 68); g.fillStyle = '#fff'; g.fillText(i + 1, 64, 68);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  return badges[i] = new THREE.SpriteMaterial({ map, toneMapped: false, fog: false, alphaTest: 0.5, transparent: true, depthTest: false, depthWrite: false }); // seen through buildings
}
// What is asked about a town all over the drawing.
function facts(town) {
  const { military: fort, harbor: port, industrial: works, factory: hall, battlefield: battle, wilderness: woods, openland: open } = town;
  const land = battle || woods || open, era = baseEra(town.era), war = town.condition === 'wartorn';
  const main = town.era === 'mainstreet' && !fort && !port && !works && !hall && !land;
  const noise = (x, y, n = 0) => { const v = Math.sin(x * 127.1 + y * 311.7 + n * 74.7 + town.seed) * 43758.5453; return v - Math.floor(v); };
  // Repeatable random stream per tile, for scenery.
  const rng = (x, y) => { let n = 0; return () => noise(x + 0.37, y + 0.71, ++n); };
  return { fort, port, works, hall, battle, woods, open, land, era, war, main, noise, rng, terrain: militaryTerrain.styles[town.terrain] };
}

const remembered = new WeakMap(); // town -> see `memory`
// The blocks to draw again when these squares have changed. A tile can look different when one beside it goes, a house when one by its
// porch does, and Main Street has crossings and stripes as long as the road is wide.
function blocksNear(town, squares) {
  const far = town.setting === 'street' ? SETTINGS.street.strip.road + 1 : 2, only = new Set();
  const inside = (v, size) => Math.max(0, Math.min(size - 1, v));
  for (const [x, y] of squares) for (const dx of [-far, far]) for (const dy of [-far, far]) only.add(blockOf(inside(x + dx, town.width), inside(y + dy, town.height)));
  for (const b of town.buildings) if (squares.some(([x, y]) => x >= b.x - far && y >= b.y - far && x < b.x + b.w + far && y < b.y + b.h + far)) only.add(blockOf(b.x, b.y));
  return only;
}

// Draws the map, or with k.only just those blocks of it. `memory` is what was worked out the first time and must not change when
// something is destroyed.
function drawMap(k, town, geo, { roofsOn, bendy, starts, traffic, parked, parkBodies, signs, memory }) {
  const full = town;
  if (town.placed) town = buildings.bare(town); // what a game placed is drawn at the end, on the map without it
  const { THREE } = world, { fort, port, works, hall, battle, woods, open, land, era, war, main, noise, rng, terrain } = facts(town);
  const t = TEMPLATES[town.era] || TEMPLATES[era], at = (x, y) => town.tiles[y]?.[x];
  const grassEra = town.terrain === 'desert' ? 'west' : town.terrain === 'jungle' ? 'modern'
    : (land || fort || port || works) && era === 'west' ? 'medieval' : era;
  const groundTint = terrain ? terrain.tint : grassEra === 'west' ? ['#c89c68', '#f4d8a0']
    : grassEra === 'future' ? ['#80c0a8', '#c0f0d8'] : ['#a8c480', '#f4f8c8'];
  const built = ['downtown', 'city', 'alley'].includes(town.setting); // full height: fire escapes hang on it

  // A stream that is read on and on, over a whole field or alley. back(key) returns to where it stood the first time, so what is
  // destroyed does not change what comes after it.
  const stream = (x, y) => {
    let n = 0;
    const next = () => noise(x + 0.37, y + 0.71, ++n);
    next.back = key => { const id = `${x} ${y} ${key}`; memory.has(id) ? n = memory.get(id) : memory.set(id, n); };
    return next;
  };

  const outdoors = main ? town.buildings.filter(b => !b.gone && outdoorLots.isOutdoor(b)) : [];
  if (k.part()) { // what cannot be destroyed
    if (hall) factoryHall.draw(k,geo,town);
    if (port) dockyard.draw(k,geo,town);
    if (port || works) industry.draw(k,geo,town);
    if (fort) military.draw(k, geo, town, parked, parkBodies);
    for (const p of parked) p.block = 'fixed';
    for (const p of town.parks || []) sports.draw(k, p, town.era, parkBodies);
    if (land && !open) {
      for (const x of [0,town.width]) k.box('dirt','#7a6248',x,-1.5,town.height/2,.01,1.5,town.height);
      for (const z of [0,town.height]) k.box('dirt','#7a6248',town.width/2,-1.5,z,town.width,1.5,.01);
    }
    if (!hall && !open) k.box('dirt', '#7a6248', town.width / 2, -2, town.height / 2, town.width, 1, town.height);
  }
  starts.forEach(([x, y], i) => { // a pad and a post in the player's colour, until something is built there
    if (!k.part(x, y) || (town.placed && placedAt(town, x, y))) return;
    const h = groundHeight(town,x+.5,y+.5);
    k.box('paint', PLAYER_COLOURS[i], x + 0.5, h+0.01, y + 0.5, 0.85, 0.07, 0.85);
    k.box('paint', PLAYER_COLOURS[i], x + 0.5, h+0.05, y + 0.5, 0.08, 2.4, 0.08);
  });
  if (works) industry.fittings(k,geo,town,roofsOn);
  if (woods) wilderness.draw(k,town,roofsOn,rng);
  for (const tower of battle?.towers || []) if (k.part(tower.x, tower.y)) battlefield.tower(k,tower);
  if (battle) for (const b of town.buildings) if (b.kind==='pillbox' && !b.gone && k.part(b.x, b.y)) {
    if (!b.ruined) { battlefield.pillbox(k,town,b,roofsOn); continue; }
    battlefield.wreck(k,town,b,rng(b.x,b.y));
    if (noise(b.x,b.y,50) < 0.5) smoulder(k,b,n => noise(b.x,b.y,n));
  }
  const openHalls = town.buildings.filter(b=>b.hall);
  const eachBlock = draw => { for (let y = 0; y < town.height; y += BLOCK) for (let x = 0; x < town.width; x += BLOCK) if (k.part(x, y)) draw(x, y); };
  if (open) eachBlock((x, y) => openland.block(k, geo, town, x, y, BLOCK, rng));
  else if (!hall) eachBlock((west, north) => town.tiles.slice(north, north + BLOCK).forEach((row, j) => row.slice(west, west + BLOCK).forEach((tile, i) => {
    const x = west + i, y = north + j;
    if (woods) {
      if (tile===T.WALL || tile===T.DOOR || tile===T.FLOOR) return;
      if (tile===T.PATH) return k.quad('dirt','#c59c6a',...terrainCorners(town,x,y));
      if (tile===T.RUBBLE || tile===T.CRATER) openland.wreck(k,town,x,y,tile,rng(x,y));
      if (tile===T.RAMPART) wilderness.rock(k,town,x,y,rng(x,y));
      if (tile===T.TREE) wilderness.tree(k,town,x,y,rng(x,y));
    }
    if (battle && tile!==T.GRASS && tile!==T.CRATER) return battlefield.tile(k,town,x,y,tile,rng(x,y));
    if (port && y >= port.shore) return; // dockyard.draw builds the basin and piers as a unit
    const X = x + 0.5, Z = y + 0.5;
    const top = (mat, tint, h = 0) => k.quad(mat, tint, [x, h, y], [x, h, y + 1], [x + 1, h, y + 1], [x + 1, h, y]);
    const nextTo = id => [at(x + 1, y), at(x - 1, y), at(x, y + 1), at(x, y - 1)].includes(id);
    // Cover sits on the surface it was placed on.
    let surface = tile;
    if (battle && tile===T.CRATER) {
      if (at(x-1,y)!==T.CRATER && at(x,y-1)!==T.CRATER) battlefield.crater(k,town,Math.min(x+1,town.width-1),Math.min(y+1,town.height-1),rng(x,y)); // two tiles wide, so it stays on the map
      surface = T.GRASS;
    }
    if (woods && (tile===T.RUBBLE || tile===T.CRATER)) surface = T.GRASS;
    const L = town.lot, inLot = L && x >= L.x && x < L.x + L.w && y >= L.y && y < L.y + L.h && (tile === T.PLAZA || tile === T.COVER);
    const on = p => x >= p.x && y >= p.y && x < p.x+p.w && y < p.y+p.h;
    if (openHalls.some(on)) return; // the hall supplies its own concrete floor and walls
    const sandbags = fort && tile === T.COVER && !on(fort.range) && !on(fort.yard);
    const wall = works && tile === T.RAMPART && Math.min(x,y,town.width-1-x,town.height-1-y)===2;
    if (wall) surface = T.GRASS;
    else if ((works || port) && (tile === T.COVER || (tile === T.RAMPART && (works || y > port.road)))) surface = T.PLAZA;
    else if (fort && tile === T.COVER) surface = sandbags ? T.GRASS : on(fort.range) ? T.PATH : T.PLAZA;
    else if (inLot) surface = T.PLAZA;
    else if (tile === T.COVER) surface = nextTo(T.ROAD) ? T.ROAD : nextTo(T.PLAZA) ? T.PLAZA : T.GRASS;

    const cutaway = !roofsOn && outdoors.find(b => !b.ruined && x >= b.x && x < b.x+b.w && y >= b.y && y < b.y+b.h);
    if (cutaway) {
      top(shopArt.designs[cutaway.name][1] === 'drivein' ? 'c_grass' : 'c_pave', '#fff0cc', 0.03);
      if (tile === T.WALL) {
        k.box('paint', '#934e2c', X, 0, Z, 0.14, 0.58, 0.14);
        if (x < cutaway.x+cutaway.w-1 && at(x+1,y) === T.WALL) k.box('paint','#ffdfaa',x+1,0.4,Z,1,0.08,0.08);
        if (y < cutaway.y+cutaway.h-1 && at(x,y+1) === T.WALL) k.box('paint','#ffdfaa',X,0.4,y+1,0.08,0.08,1);
      }
      return;
    }
    if (surface === T.WATER) main ? top('c_water', '#7bffcc', -0.45) : top('water', '#3f7fa8', -0.45);
    else if (surface === T.BRIDGE) {
      top('planks', '#c8a878', 0.02);
      k.box('timber', '#9a7a58', X, -0.2, Z, 1, 0.2, 1);
      const [mat, tint] = /fifties|modern|nineties|comic|future/.test(era) ? ['concrete', '#c8ccd0'] : era === 'japan' ? ['paint', '#b03428'] : era === 'castle' ? ['stone', '#c8c0b0'] : ['timber', '#8a6a48'];
      const open = (i, j) => at(i, j) === T.WATER && !(town.placed && placedAt(town, i, j)?.kind === 'bridge'); // no rail where a new bridge goes on
      for (const s of [-1, 1]) {
        if (open(x, y + s)) { k.box(mat, tint, X, 0.4, Z + s * 0.45, 1, 0.08, 0.1); for (const o of [-0.3, 0.3]) k.box(mat, tint, X + o, 0, Z + s * 0.45, 0.1, 0.42, 0.1); }
        if (open(x + s, y)) { k.box(mat, tint, X + s * 0.45, 0.4, Z, 0.1, 0.08, 1); for (const o of [-0.3, 0.3]) k.box(mat, tint, X + s * 0.45, 0, Z + o, 0.1, 0.42, 0.1); }
      }
      if ((x + y) % 3 === 0) k.box('stone', '#8a8478', X, -1, Z, 0.45, 0.85, 0.45);
    } else if (fort && ((town.setting === 'camp' && surface === T.ROAD) ||
        (on(fort.yard) && surface === T.PLAZA && (!fort.motor || town.setting === 'camp')) ||
        (on(fort.range) && surface === T.PATH))) top('dirt', '#dec697', .005);
    else if (surface === T.ROAD) top(...(built && era === 'medieval' ? t.ground.paved : t.ground.road));
    else if (surface === T.PATH) top(...t.ground.path, 0.005);
    else if (inLot) {
      top(...t.ground.road, 0.01);
      if ((y - L.y) % 3 === 1 && y < L.y + L.h - 1 && x > L.x && x < L.x + L.w - 1) // painted stall lines
        for (const at of x === L.x + L.w - 2 ? [x, x + 0.96] : [x]) k.box('paint', '#e8e8e0', at + 0.02, 0.01, Z, 0.04, 0.006, 1.5);
    } else if (surface === T.PLAZA) top(...t.ground.paved, built ? 0.04 : 0.01);
    else if (surface === T.FLOOR || surface === T.WALL || surface === T.DOOR) top('boards', '#e0c8a8', 0.03);
    else if (surface === T.CRATER) {
      top('dirt', '#5a4634', -0.06);
      for (let i = 0; i < 3; i++) k.box('dirt', '#6e5640', x + noise(x, y, i + 20), -0.06, y + noise(x, y, i + 30), 0.2, 0.1, 0.18);
    } else if (surface === T.RUBBLE) {
      top('dirt', '#8a7a68', 0.02);
      for (let i = 0; i < 6; i++) {
        const s = 0.14 + noise(x, y, i + 3) * 0.3;
        k.box(i % 3 ? t.landmarkWall[0] : 'timber', i % 3 ? '#a8a096' : '#4a3a2c',
          x + 0.15 + noise(x, y, i + 40) * 0.7, 0, y + 0.15 + noise(x, y, i + 50) * 0.7, s, s * 0.6, i % 3 ? s : s * 2.2);
      }
    }
    else if (surface === T.FIELD) { // drawn per field, below
    } else {
      // Tint is sampled at the corners so patches blend across tiles.
      const shade = (i, j) => {
        const m = terrain ? militaryTerrain.shade(town.terrain, town.seed, i, j) : 0.5 + 0.25 * (Math.sin((i + town.seed) * 0.31) + Math.sin(j * 0.23 + i * 0.11)) + (noise(i, j, 9) - 0.5) * 0.3;
        const [lo, hi] = groundTint;
        const color = new THREE.Color(lo).lerp(new THREE.Color(hi), Math.max(0, Math.min(1, m)));
        if (land) {
          const h = land.heights[j][i];
          const light = .23*(h-land.heights[Math.min(j+1,town.height)][Math.min(i+1,town.width)]) + h*.09;
          color.multiplyScalar(1+light);
        }
        return '#' + color.getHexString();
      };
      const c = [shade(x, y), shade(x, y + 1), shade(x + 1, y + 1), shade(x + 1, y)];
      const mat = terrain ? terrain.ground : grassEra === 'west' ? 'dirt' : 'grass';
      const p = land ? terrainCorners(town,x,y) : [[x,0,y],[x,0,y+1],[x+1,0,y+1],[x+1,0,y]];
      k.tri(mat, [c[0], c[1], c[2]], p[0],p[1],p[2]);
      k.tri(mat, [c[0], c[2], c[3]], p[0],p[2],p[3]);
      if (surface === T.GRASS && !(town.pads && `${x},${y}` in town.pads) && tile !== T.CRATER && tile !== T.TREE && tile !== T.RAMPART && !town.parks?.some(p => x >= p.x && x < p.x+p.w && y >= p.y && y < p.y+p.h)) tufts(k, grassEra, rng(x, y), x, y);
    }
    if (woods) return;
    // Banks under anything bordering water.
    if (surface !== T.WATER && surface !== T.BRIDGE && nextTo(T.WATER)) k.box('stone', '#8a8478', X, -0.6, Z, 1, 0.59, 1);

    if (fort && (tile === T.FENCE || tile === T.RAMPART || sandbags))
      military.barrier(k, geo, town, x, y, tile);
    else if (tile === T.TREE) {
      if (war && town.terrain !== 'desert' && noise(x, y, 8) < 0.7) { // shattered trunk
        k.tube('timber', '#3a2e28', [X, 0, Z], [X + (noise(x, y, 9) - 0.5) * 0.3, 0.6 + noise(x, y, 10), Z], 0.15, 0.04);
        k.tube('timber', '#3a2e28', [X, 0.4, Z], [X + (noise(x, y, 11) - 0.5) * 1.1, 0.9, Z + (noise(x, y, 12) - 0.5) * 1.1], 0.06, 0.02);
      } else if (terrain) {
        militaryTerrain.draw(k, geo, town, rng(x, y), x, y);
      } else if (main && nextTo(T.WALL)) {
        // A clipped topiary fits beside the porch where a mature tree would grow through it.
        const dx = at(x - 1, y) === T.WALL ? 0.28 : at(x + 1, y) === T.WALL ? -0.28 : 0;
        const dz = at(x, y - 1) === T.WALL ? 0.28 : at(x, y + 1) === T.WALL ? -0.28 : 0;
        k.box('timber', '#754e31', X + dx, 0, Z + dz, 0.09, 0.61, 0.09);
        k.shape('paint', '#476b31', geo.leaves, X + dx, 0.71, Z + dz, 0.53, 0.82, 0.53);
      } else tree(k, geo, grassEra, rng(x, y), X, Z);
    } else if (tile === T.COVER && !fort && !port && !works) {
      const at = (i, j) => town.before?.[`${i},${j}`] ?? town.tiles[j]?.[i]; // the road as it was, or a blast beside it turns the car
      // Park along the street: vehicles point the way the road runs.
      const vehicle = vehicleAt(town, x, y);
      if (vehicle) parked.push({ name: vehicle.name, x: X, z: Z, y: inLot ? 0.012 : surface === T.PLAZA ? 0.045 : 0, turn: vehicle.turn });
      else if (town.setting === 'alley') alley.cover(k, geo, era, rng(x, y), X, Z); else if (noise(x, y, 6) < 0.55) {
        k.shape('planks', '#b08860', geo.barrel, X, 0.38, Z, 0.62, 0.76, 0.62);
        for (const h of [0.14, 0.6]) k.shape('paint', '#3c342c', geo.barrel, X, h, Z, 0.65, 0.06, 0.65);
      } else {
        k.box('planks', '#d8b888', X - 0.08, 0, Z, 0.62, 0.62, 0.62);
        k.box('planks', '#b89468', X + 0.2, 0, Z + 0.22, 0.4, 0.4, 0.4);
      }
    } else if (wall) {
      k.box('concrete','#bdbcb6',X,0,Z,1,1.85,1);
      k.box('paint','#4d5e64',X,1.85,Z,1,.12,1);
    } else if (tile === T.FENCE) {
      const [mat, tint] = era === 'future' ? ['metal', '#d0e0f0'] : /fifties|nineties|modern|comic|victorian/.test(era) ? ['paint', '#e8e4d8'] : ['timber', '#b89878']; // white pickets in later eras
      k.box(mat, tint, X, 0, Z, 0.16, 0.72, 0.16);
      if (main && at(x + 1, y) === T.FENCE) elm.pickets(k, geo, X, Z, 1, 0);
      if (main && at(x, y + 1) === T.FENCE) elm.pickets(k, geo, X, Z, 0, 1);
      for (const h of [0.28, 0.55]) {
        if (at(x + 1, y) === T.FENCE) k.box(mat, tint, x + 1, h, Z, 1, 0.09, 0.07);
        if (at(x, y + 1) === T.FENCE) k.box(mat, tint, X, h, y + 1, 0.07, 0.09, 1);
      }
    } else if (tile === T.RAMPART && surface === T.RAMPART) {
      k.box('stone', '#c8c0b0', X, 0, Z, 1, 2.3, 1);
      if ((x + y) % 2) k.box('stone', '#b0a898', X, 2.3, Z, 0.62, 0.45, 0.62);
      const h = at(x - 1, y) === T.RAMPART || at(x + 1, y) === T.RAMPART, w = at(x, y - 1) === T.RAMPART || at(x, y + 1) === T.RAMPART;
      const gate = [at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)].includes(T.ROAD);
      if ((h && w) || gate) { // corner and gate towers
        k.shape('stone', '#d0c8b8', geo.barrel, X, 1.7, Z, 1.7, 3.4, 1.7);
        k.shape(era === 'japan' ? 'tile' : 'slate', era === 'japan' ? '#586070' : '#8090b0', geo.cone, X, 4.3, Z, 2.2, 1.8, 2.2);
      }
    }

    // Lamps on square and pavement corners.
    if (main && tile === T.PLAZA) {
      if (town.setting === 'street') mainStreet.street(k, geo, at, x, y, SETTINGS.street.strip.road);
      else if (nextTo(T.ROAD) && !nextTo(T.DOOR) && !nextTo(T.WALL) && (x + y) % 6 === 0) mainStreet.lamp(k, geo, X, Z);
    } else if (!fort && !port && !works && tile === T.PLAZA && !['medieval', 'castle', 'west'].includes(era) && at(x - 1, y) !== T.PLAZA && at(x, y - 1) !== T.PLAZA) {
      if (era === 'japan') { // stone lantern
        k.box('stone', '#c8c4b8', X - 0.3, 0, Z - 0.3, 0.18, 0.7, 0.18);
        k.box(k.night ? 'lamp' : 'paint', '#f8d890', X - 0.3, 0.7, Z - 0.3, 0.3, 0.28, 0.3);
        k.shape('stone', '#a8a498', geo.spire, X - 0.3, 1.14, Z - 0.3, 0.62, 0.32, 0.62);
        return;
      }
      k.box('paint', '#2c2e32', X - 0.3, 0, Z - 0.3, 0.09, 2.1, 0.09);
      k.box(era === 'future' ? 'glow' : k.night ? 'lamp' : 'paint', era === 'future' ? '#5ff0ff' : '#f8e0a0', X - 0.3, 2.1, Z - 0.3, 0.24, 0.24, 0.24);
    }

    const wallOfRuin = roofsOn && war && (tile === T.WALL || tile === T.DOOR) && town.buildings.some(b => b.ruined && x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h);
    if (wallOfRuin && tile === T.WALL) { // jagged remains, taller in places
      const [mat] = t.landmarkWall, high = 0.5 + noise(x, y, 6) * noise(x, y, 7) * 3.2;
      k.box(mat, '#a89c90', X, 0, Z, 0.96, high, 0.96);
      for (let i = 0; i < 2; i++) k.box(mat, '#8a8076', x + 0.25 + i * 0.5, high, Z, 0.42, noise(x, y, i + 13) * 0.55, 0.9);
    }
    if (!roofsOn && (tile === T.WALL || tile === T.DOOR)) { // cutaway: one storey of walls
      const [mat, tint] = t.landmarkWall;
      if (tile === T.WALL) k.box(mat, tint, X, 0, Z, 1, 1.1, 1);
      else k.box('boards', '#e0a870', X, 0, Z, at(x - 1, y) === T.WALL ? 0.9 : 0.18, 0.9, at(x - 1, y) === T.WALL ? 0.18 : 0.9);
    }
  })));
  // Group field tiles into whole fields so each grows one crop.
  if (!memory.fields) {
    const done = memory.sown = new Set(), key = (x, y) => y * town.width + x;
    memory.fields = [];
    town.tiles.forEach((row, y) => row.forEach((tile, x) => {
      if (tile !== T.FIELD || done.has(key(x, y))) return;
      const tiles = [[x, y]];
      done.add(key(x, y));
      for (const [a, b] of tiles) for (const [c, r] of [[a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]])
        if (at(c, r) === T.FIELD && !done.has(key(c, r))) { done.add(key(c, r)); tiles.push([c, r]); }
      memory.fields.push(tiles);
    }));
  }
  for (const tiles of memory.fields) field(k, geo, era, stream(...tiles[0]), tiles, (x, y) => memory.sown.has(y * town.width + x), (x, y) => at(x, y) === T.FIELD && k.part(x, y));
  let lot;
  const park = (x, z, turn) => {
    // Reuse the active fleet. Empty streets also leave the drive-in empty.
    const name = traffic[Math.floor(noise(x, z, 5) * traffic.length)];
    if (parked.some(p => traffic.includes(p.name))) parked.push({ name, x, z, y: 0.06, turn, block: blockOf(lot.x, lot.y) });
  };
  if (roofsOn && !land) town.buildings.forEach((b, i) => {
    if (b.hall || b.gone || !k.part(b.x, b.y)) return;
    if (town.open?.has(b)) return;
    if (b.ruined) return ruin(k, town, b, i);
    if (b.kind === 'factory') return industry.factory(k,geo,town,b,i,bendy);
    if (b.kind === 'warehouse') return dockyard.warehouse(k,town,b,i,bendy);
    if (fort) return military.building(k, town, b, i, bendy);
    lot = b;
    house(k, town, b, i, geo, signs, bendy, park);
    for (const sign of signs) sign.block ||= blockOf(b.x, b.y);
    k.warp = null;
  });
  if (town.setting === 'alley') alley.dress(k, geo, town, era, stream(3, 7), roofsOn, t.floor, bendy, [...outdoors, ...town.buildings.filter(b => b.gone)]);
  for (const b of full.placed || []) if (b.kind === 'bridge' || k.part(b.x, b.y)) buildings.draw(k, geo, full, b); // a bridge can cross from one block to the next
}

async function show3d(el, town, roofsOn, light = 'day', level = 'high', grass = 'lush', players = 0, bendy = false, blocks = true) {
  const low = level === 'low';
  const ticket = ++latest;
  world = await (loading ||= setup(el));
  const traffic = (VEHICLES[town.era] || VEHICLES[baseEra(town.era)])
    .filter(n => n !== 'semi' || town.setting !== 'street'); // it reaches into the wall at a bend
  const { fort, port, works, hall, battle, woods, open, land, era, war, main, terrain, rng } = facts(town);
  const fleet = port || works || hall || land ? [] : fort ? military.models(fort)
    : [...traffic, ...town.buildings.flatMap(b => b.parking ? SERVICE[b.civic] : []), ...(town.condition === 'wartorn' && MOTORED.test(baseEra(town.era)) ? MILITARY : [])];
  world.storm?.setActive(false);
  world.look = printOf(town); world.comic = !!world.look;
  if (world.comic) await world.drawnTiles(town);
  await world.quality(level, false);
  await Promise.all(fleet.map(world.load));
  if (ticket !== latest) return; // a newer town was asked for while models loaded
  const { THREE, scene, materials } = world;
  if (grass === 'lush' && !world.plants) {
    const [map, normalMap, roughnessMap] = await Promise.all(['color', 'normal', 'rough'].map(f => world.texture('foliage', f)));
    map.colorSpace = THREE.SRGBColorSpace;
    world.plants ||= plantShapes(THREE, { map, normalMap, roughnessMap });
  }
  const dark = light === 'night' || light === 'storm';
  const swap = (town.terrain === 'alien' ? {} : swapsOf(town)); // another planet keeps its own colours, in ink
  const kit = () => builder(THREE, materials, dark ? (war ? 0.08 : 0.55) : 0, low, grass === 'lush' ? world.plants : null, grass, swap);
  const geo = {
    spire: new THREE.ConeGeometry(Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4),
    cone: new THREE.ConeGeometry(0.5, 1, 9),
    leaves: new THREE.IcosahedronGeometry(0.5, 1),
    barrel: new THREE.CylinderGeometry(0.5, 0.5, 1, low ? 6 : 10),
    wheel: new THREE.CylinderGeometry(0.5, 0.5, 1, low ? 6 : 10).rotateX(Math.PI / 2),
    dome: new THREE.SphereGeometry(0.5, low ? 10 : 18, low ? 4 : 8, 0, Math.PI * 2, 0, Math.PI / 2),
  };
  const starts = town.players.slice(0, players), parkBodies = [], memory = remembered.get(town) || remembered.set(town, new Map()).get(town);
  let parked = [];
  // The whole map, or only some blocks of it. The vehicles are not cut up into blocks, so they all come along.
  const draw = only => {
    const k = Object.assign(kit(), { only, puff: geo.leaves }), signs = [];
    if (land) k.ground = (x,z)=>groundHeight(town,x,z);
    parked = only ? parked.filter(p => !only.has(p.block)) : [];
    drawMap(k, town, geo, { roofsOn, bendy, starts, traffic, parked, parkBodies, signs, memory });
    for (const p of parked) p.block ||= blockOf(p.x, p.z);
    const group = k.build();
    group.userData.era = ADS[town.era] ? town.era : baseEra(town.era); // whose adverts to print
    starts.forEach(([x, y], i) => { // the number floats over its post, and goes with it
      if ((only && !only.has(blockOf(x, y))) || placedAt(town, x, y)) return;
      const sign = new THREE.Sprite(badge(THREE, i));
      sign.position.set(x + 0.5, 3.1 + groundHeight(town, x + 0.5, y + 0.5), y + 0.5);
      sign.scale.setScalar(1.5);
      sign.userData = { shared: true, block: blockOf(x, y) };
      group.add(sign);
    });
    for (const s of signs) {
      (s.ad === undefined ? civic.sign : civic.wrap)(THREE, group, s);
      group.children.at(-1).userData.block = s.block;
    }
    // Walk mode collides with the bodies too: they reach past their own tile.
    town.bodies = parked.map(p => {
      const { scale, wide } = world.models[p.name], along = scale / 2 - 0.08, across = scale * wide / 2 - 0.08;
      const [hx, hz] = Math.abs(Math.cos(p.turn)) > 0.5 ? [along, across] : [across, along];
      return [p.x - hx, p.z - hz, p.x + hx, p.z + hz];
    });
    town.bodies.push(...parkBodies);
    // One instanced mesh per model: the shape is stored once however many are parked.
    for (const name of Object.keys(world.models)) {
      const here = parked.filter(p => p.name === name);
      if (here.length) group.add(vehicles(name, here));
    }
    return group;
  };
  const vehicles = (name, here) => {
    const pose = new THREE.Object3D(), shade = new THREE.Color(war ? '#5a4c44' : '#ffffff');
    const { geometry, material } = world.models[name];
    const enamel = main && !war && traffic.includes(name);
    const mesh = new THREE.InstancedMesh(geometry, enamel ? mainStreet.carMaterial(material, name) : material, here.length);
    const body = new THREE.Color();
    here.forEach((p, i) => {
      pose.position.set(p.x, p.y + (PROPS[name][2] || 0), p.z);
      pose.rotation.y = p.turn;
      pose.scale.setScalar(world.models[name].scale);
      pose.updateMatrix();
      mesh.setMatrixAt(i, pose.matrix);
      mesh.setColorAt(i, enamel ? body.set(mainStreet.carColor(town.seed, Math.floor(p.x), Math.floor(p.z))) : shade);
    });
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.userData.block = 'vehicles';
    return mesh;
  };
  const group = draw(null);
  let backdrop = [];
  if (works || port || hall || land) {
    const background = builder(THREE,materials,0,true,null,grass,swap);
    background.puff = geo.leaves;
    if (open) openland.backdrop(background,town,rng(2,4));
    else if (woods) wilderness.backdrop(background,town,rng(2,4));
    else if (battle) battlefield.backdrop(background,town,rng(2,4));
    else industry.backdrop(background,geo,town);
    if (hall) factoryHall.interior(background,town,roofsOn);
    backdrop = [...background.build().children];
    for (const mesh of backdrop) {
      mesh.castShadow = false;
      group.add(mesh);
    }
    if (open && openland.look(town).planet) {
      group.add(openland.planet(THREE, town, false));
      const above = openland.planet(THREE, town, true);
      above.visible = false; backdrop.push(above); group.add(above);
    }
  }
  await world.dress(group);
  if (ticket !== latest) return; // the old town stays up until the newest one is ready
  if (world.group) {
    world.group.traverse(o => { if (o.isMesh && !o.userData.shared) o.geometry.dispose(); o.dispose?.(); }); // a room, in the interiors project, has groups inside
    scene.remove(world.group);
  }
  Object.assign(world, { group, backdrop });
  // After destroy(): draws only the blocks its squares are in. One call at a time, so an older picture never lands on a newer one.
  // With `falling`, what was destroyed comes down in pieces first seen where it stood. The call does not wait for them.
  let busy = Promise.resolve();
  world.redraw = !blocks ? null : (squares, falling = false) => busy = busy.catch(() => {}).then(async () => {
    if (world.group !== group || !squares.length) return;
    const stood = parked, only = blocksNear(town, squares), fresh = [...draw(only).children], worn = new Set();
    group.traverse(o => worn.add(o.material));
    const added = fresh.filter(o => !worn.has(o.material));
    if (added.length) await world.dress({ traverse: each => added.forEach(each) }); // rubble, say, on a map that had none
    if (world.group !== group) return;
    const old = group.children.filter(o => only.has(o.userData.block) || o.userData.block === 'vehicles');
    if (falling) collapse(town, old, fresh, stood.filter(p => !parked.some(q => q.x === p.x && q.z === p.z)).map(p => vehicles(p.name, [p])), squares);
    for (const o of old) {
      if (!o.isInstancedMesh && !o.userData.shared) o.geometry.dispose(); // plants and vehicles are used again
      o.dispose?.();
      group.remove(o);
    }
    group.add(...fresh);
    world.renderer.shadowMap.needsUpdate = true;
    world.draw();
  });
  if (!world.comic && !world.noir) world.paint.free();
  scene.add(world.group);
  let [top, horizon, sunColor, strength, height, skyLight, groundLight, fill, reflect] = LIGHTS[light] || LIGHTS.day;
  if (terrain && light === 'day') horizon = terrain.horizon;
  materials.get('water').emissive.set(open && openland.look(town).glow || '#000000');
  if (open && light === 'day') { const seen = openland.look(town); horizon = seen.horizon; top = seen.sky || top; skyLight = seen.skyLight || skyLight; groundLight = seen.groundLight || groundLight; }
  if (main && light === 'day') { top = '#207da1'; horizon = '#78ced9'; }
  if (main && light === 'night') { horizon = '#174953'; skyLight = '#64b6bb'; }
  if (war && !dark) { top = '#6e6a68'; horizon = light === 'sunset' ? '#b08468' : '#a8a29a'; strength *= 0.65; }
  world.light = light;
  scene.backgroundIntensity = 1;
  scene.background = light === 'storm' ? (world.storm ||= thunderstorm(world)).dark : sky(THREE, top, horizon);
  scene.fog.color.set(horizon);
  scene.environment = environment(THREE, world.renderer, top, horizon);
  scene.environmentIntensity = reflect;
  world.sun.color.set(sunColor);
  world.sun.intensity = strength;
  world.hemi.color.set(skyLight);
  world.hemi.groundColor.set(groundLight);
  world.hemi.intensity = fill;
  const size = `${town.width}x${town.height}`;
  if (world.size !== size) { // reframe only when the map itself changes size
    world.size = size;
    const f = town.width / 72, { camera, controls, sun } = world;
    const long = !!SETTINGS[town.setting].strip; // a street or alley: look square on at its middle
    const mid = long ? town.height / 2 : 28 * f;
    camera.position.set(36 * f, long ? 46 * f : 45 * f, long ? mid + 34 * f : 90 * f);
    camera.far = 500 * f;
    camera.updateProjectionMatrix();
    controls.target.set(36 * f, 0, mid);
    controls.update();
    sun.target.position.set(36 * f, 0, long ? mid : 26 * f);
    Object.assign(sun.shadow.camera, { left: -55 * f, right: 55 * f, top: 55 * f, bottom: -55 * f, far: 220 * f });
    sun.shadow.camera.updateProjectionMatrix();
    scene.fog.near = 130 * f;
    scene.fog.far = 330 * f;
  }
  const f = town.width / 72;
  world.sun.castShadow = !low; // a room turns it off, and holds the camera closer
  world.controls.maxDistance = Infinity;
  // Lift the light by two squares of the shadow map, or a surface shades itself in stripes. A square covers more ground on a
  // large map and at Medium. Not normalBias: some roofs have normals that point inwards, and it would push those into the dark.
  const { camera: lamp, mapSize } = world.sun.shadow;
  world.sun.shadow.bias = -2 * (lamp.right - lamp.left) / mapSize.x / (lamp.far - lamp.near);
  world.sun.position.set(80 * f, height * f, 55 * f);
  world.renderer.shadowMap.needsUpdate = true;
  world.draw();
}

// How a town is drawn: 'comic', 'cel', 'toon', or undefined for the plain picture. A style goes before the era.
const artOf = town => town.art || { c: 'comic', e: 'cel', t: 'toon' }[DRAWN[town.era]];
// Main Street has an ink of its own.
const printOf = town => artOf(town) === 'comic' && town.era === 'mainstreet' ? 'mainstreet' : artOf(town);
// What the land beyond the last square is made of.
const landOf = town => { const terrain = militaryTerrain.styles[town.terrain], dry = terrain ? terrain.ground === 'dirt' : baseEra(town.era) === 'west' && !town.harbor && !town.industrial && !town.military; return { dry, tint: terrain?.tint }; };
// What stands in for the plain surfaces in a drawn town. An era without a drawn version of its own takes these.
const PRINTED = { ...SWAPS.comicmedieval, ...SWAPS.comic, asphalt: 'c_asphalt', redbrick: 'c_redbrick', soil: 'c_dirt', metal: 'c_steel', corrugated: 'c_steel' };
// Cel and toon have the tiles of a city. What they lack, such as thatch, comes from the comic.
const redrawn = (name, p) => REDRAWN.includes(name.slice(2)) ? p + name.slice(1) : name;
function swapsOf(town) {
  const art = artOf(town), base = baseEra(town.era);
  if (!art || town.terrain === 'alien') return {}; // another planet keeps its colours, in ink: a drawn tile has colours of its own
  if (art === 'toon' && base === 'modern') return SWAPS.toon;
  const own = town.era === 'mainstreet', inked = own ? SWAPS.mainstreet : SWAPS[base === 'comic' ? base : 'comic' + base] || PRINTED;
  if (art === 'comic') return inked;
  // The walls of the comic city and of Main Street name their tiles themselves, so those are exchanged as well.
  return Object.fromEntries([...Object.entries(inked), ...base === 'comic' || own ? REDRAWN.map(n => ['c_' + n, 'c_' + n]) : []].map(([k, n]) => [k, redrawn(n, art[0] === 'c' ? 'e' : 't')]));
}
const NAMED = { comic: () => [HOUSES.comic, TEMPLATES.comic, 'c_planks'], mainstreet: () => [TEMPLATES.mainstreet, 'c_planks', 'c_pave', 'c_grass', 'c_water', 'c_slate', 'c_redbrick'] };
const tilesOf = town => { const swaps = swapsOf(town), named = NAMED[town.era] || NAMED[baseEra(town.era)]; return [...new Set((JSON.stringify([Object.values(swaps), named?.()]).match(/\b[cet]_[a-z]+/g) ?? []).map(n => swaps[n] || n))]; };
// What each era looks like indoors. Materials are the town's own (houses/textures) or the library's (library/library.json).
// Edit these to restyle a place. [material, tint] pairs; style decides the shape of plain furniture.
(() => {
const ERA = {
  medieval: { style: 'rustic', wall: ['plaster', '#e9d9b6'], dado: ['timber', '#a07850'], floor: ['oldplanks', '#d8c4ac'], ceil: ['oldplanks', '#a08c78'], trim: ['timber', '#b08c68'], beams: true,
    wood: ['oldplanks', '#d0b090'], dark: ['darkboards', '#e0c8b0'], metal: ['paint', '#4c4a48'], cloth: ['#8c3028', '#3c5a38', '#b08a3a'], rug: ['#7c2c24', '#c8a050'], stone: ['stone', '#c8c0b0'], wet: ['cobble', '#b8b0a4'], light: '#ffcc98', power: 1.35, fitting: 'candles' },
  castle: { style: 'rustic', wall: ['stone', '#c4beb2'], floor: ['paving', '#c8c0b0'], ceil: ['oldplanks', '#8c7460'], trim: ['stone', '#a49c90'], beams: true,
    wood: ['oldplanks', '#b89478'], dark: ['darkboards', '#e0c8b0'], metal: ['paint', '#50525a'], cloth: ['#8a1c24', '#24386c', '#c0a040'], rug: ['#7a1a20', '#d0a848'], stone: ['ashlar', '#d0c8bc'], wet: ['cobble', '#a8a298'], light: '#ffc08c', power: 1.4, fitting: 'candles' },
  japan: { style: 'asian', wall: ['plaster', '#f2ead8'], dado: null, floor: ['tatami', '#ffffff'], ceil: ['pine', '#c8a888'], trim: ['timber', '#8c6448'], posts: true,
    wood: ['pine', '#b07c5c'], dark: ['darkboards', '#e0c8b0'], metal: ['paint', '#38343a'], cloth: ['#a83430', '#2c4a6c', '#d8c89c'], rug: ['#8a2c2c', '#e0d0a0'], stone: ['stone', '#c0bcb0'], wet: ['paving', '#a8a498'], light: '#ffe2bc', power: 1.4, fitting: 'paper' },
  west: { style: 'rustic', wall: ['pine', '#d8b894'], dado: ['oldplanks', '#b08c70'], floor: ['oldplanks', '#d0b8a0'], ceil: ['pine', '#b09070'], trim: ['timber', '#a07450'],
    wood: ['oldplanks', '#d8a880'], dark: ['darkboards', '#e0c8b0'], metal: ['paint', '#3a3a3c'], cloth: ['#8c3a2c', '#3a5a6a', '#c8a868'], rug: ['#8c3a2c', '#e0c890'], stone: ['rubble', '#c0a890'], wet: ['planks', '#987858'], light: '#ffd8a8', power: 1.35, fitting: 'lantern' },
  victorian: { style: 'classic', wall: ['wallpaper', '#6c8474'], dado: ['parquet', '#b08070'], floor: ['herringbone', '#c89878'], ceil: ['plaster', '#efe6d4'], trim: ['timber', '#9c6448'], paper: '#87a08c',
    wood: ['parquet', '#d0a088'], dark: ['darkboards', '#e0c8b0'], metal: ['paint', '#b08c40'], cloth: ['#6c2430', '#24483c', '#b89048'], rug: ['#6c2430', '#d0b070'], stone: ['ashlar', '#e0d8c8'], wet: ['checker', '#e8e4da', '#3c4448'], light: '#ffe2ba', power: 1.45, fitting: 'gas' },
  modern: { style: 'plain', wall: ['wallpaper', '#f0ece4'], floor: ['oak', '#f0e4d8'], ceil: ['wallpaper', '#f4f2ec'], trim: ['paint', '#e4e0d8'],
    wood: ['oak', '#f0d8c0'], dark: ['paint', '#3c3e44'], metal: ['paint', '#8c9094'], cloth: ['#5c7080', '#c07850', '#8a9a7c'], rug: ['#8090a0', '#d8d4c8'], stone: ['smooth', '#e8e4dc'], wet: ['whitetile', '#ffffff'], light: '#fff2dc', power: 1.55, fitting: 'panel' },
  fifties: { style: 'mid', wall: ['wallpaper', '#b4e0d8'], dado: ['paint', '#f4f0e4'], floor: ['checker', '#f0ece0', '#c23a34'], ceil: ['wallpaper', '#f8f4ea'], trim: ['paint', '#e8ecec'],
    wood: ['oak', '#e0b890'], dark: ['paint', '#3a3c40'], metal: ['paint', '#d4d8dc'], cloth: ['#c8342c', '#3a9a94', '#f0c848'], rug: ['#3a9a94', '#f4ead0'], stone: ['redbrick', '#f0e0d4'], wet: ['checker', '#f4f0e8', '#8cc8c0'], light: '#fff0cc', power: 1.55, fitting: 'globe', enamel: ['#a8dcd4', '#f0c8b8'] },
  seventies: { style: 'mid', wall: ['wallpaper', '#ecd6a4'], dado: ['slats', '#a87450'], floor: ['carpet', '#a8683c'], ceil: ['plaster', '#efe4cc'], trim: ['timber', '#94603c'], paper: '#e0b878',
    wood: ['oak', '#b88058'], dark: ['paint', '#4a3428'], metal: ['paint', '#c0b498'], cloth: ['#c4602c', '#7c8434', '#d8a030'], rug: ['#8c4420', '#e0a83c'], stone: ['redbrick', '#d8b8a0'], wet: ['checker', '#f0e4c4', '#cc9c50'], light: '#ffdfa8', power: 1.5, fitting: 'globe', enamel: ['#8c9044', '#d8a438'] },
  nineties: { style: 'plain', wall: ['wallpaper', '#e4d8c0'], dado: ['paint', '#a8988c'], floor: ['carpet', '#54607c'], ceil: ['panelceiling', '#ffffff'], trim: ['paint', '#c0b4a4'],
    wood: ['oak', '#e0c0a0'], dark: ['paint', '#3c3a40'], metal: ['paint', '#9a9c9e'], cloth: ['#5a3c7c', '#1c7c7c', '#c84c70'], rug: ['#5a3c7c', '#30b0a8'], stone: ['redbrick', '#e8d0c4'], wet: ['checker', '#e8e4d8', '#9aa8a8'], light: '#f4fadc', power: 1.5, fitting: 'panel' },
  future: { style: 'future', wall: ['composite', '#e8eef4'], dado: ['hexplate', '#d8e0e8'], floor: ['graphite', '#c8d0dc'], ceil: ['composite', '#c8d0d8'], trim: ['metal', '#a8b4c0'], strip: '#5ff0ff',
    wood: ['composite', '#f4f6f8'], dark: ['graphite', '#ffffff'], metal: ['metal', '#d0d8e0'], cloth: ['#2c4c6c', '#d07030', '#70c8c0'], rug: ['#1c3850', '#5ff0ff'], stone: ['marble', '#ffffff'], wet: ['hex', '#d8e4ec'], light: '#c8f0ff', power: 1.5, fitting: 'strip' },
};
// Rooms that differ from the rest of the building: a floor, by room type.
const WET = ['kitchen', 'bathroom', 'break room', 'laboratory', 'test chamber', 'specimen store'], PLAIN = ['store room', 'back office'];

const UNDER = { trim: null, beams: false, dado: null, posts: false, paper: null, strip: null };
const DEN = {
  medieval: { wall: ['stone', '#a09a8e'], floor: ['cobble', '#8c867a'], ceil: ['stone', '#6e6a62'] },
  castle: { wall: ['ashlar', '#a8a294'], floor: ['paving', '#8a857a'], ceil: ['stone', '#66625c'] },
  japan: { wall: ['stone', '#a8a69a'], floor: ['paving', '#928e80'], ceil: ['timber', '#5c4030'], posts: true },
  west: { wall: ['rock', '#b8936c'], floor: ['dirt', '#a08058'], ceil: ['rock', '#8c6c4c'], posts: true, props: true },
  victorian: { wall: ['redbrick', '#a08478'], floor: ['cobble', '#847c74'], ceil: ['redbrick', '#705a50'] },
  modern: { wall: ['concrete', '#b4b8b8'], floor: ['concrete', '#8c9090'], ceil: ['concrete', '#8a8c8c'], light: '#f0f4e4', fitting: 'cage' },
  fifties: { wall: ['concrete', '#b8c0a8'], dado: ['paint', '#6c8468'], floor: ['concrete', '#9a9a8c'], ceil: ['concrete', '#90948a'], light: '#ffeeb8', fitting: 'cage' },
  seventies: { wall: ['concrete', '#c0b498'], dado: ['paint', '#a8602c'], floor: ['concrete', '#a0947c'], ceil: ['concrete', '#948a78'], light: '#ffe0a0', fitting: 'cage' },
  nineties: { wall: ['smalltile', '#dce4e4'], dado: ['paint', '#5c7c84'], floor: ['dirtytile', '#c8d0d0'], ceil: ['panelceiling', '#b8c0c0'], light: '#dcfff0', fitting: 'cage' },
  future: { wall: ['graphite', '#c0cad8'], floor: ['metal', '#98a4b0'], ceil: ['graphite', '#8c96a4'], light: '#7fdcff', fitting: 'cage', strip: '#ff6a3c' },
};
const JAIL = {
  medieval: { wall: ['stone', '#b8b0a2'], floor: ['cobble', '#a09888'], ceil: ['planks', '#8a6c50'] },
  castle: { wall: ['ashlar', '#bcb6a8'], floor: ['paving', '#a09a8e'], ceil: ['timber', '#5c4434'] },
  japan: { wall: ['plaster', '#e0d8c4'], floor: ['pine', '#c8a890'], ceil: ['pine', '#b09078'], posts: true },
  west: { wall: ['pine', '#c8a888'], floor: ['oldplanks', '#c0a890'], ceil: ['pine', '#a88c74'] },
  victorian: { wall: ['redbrick', '#c0a498'], dado: ['paint', '#4c5c54'], floor: ['paving', '#9c968c'], ceil: ['plaster', '#d0c8b8'] },
  modern: { wall: ['smooth', '#e0e4e4'], dado: ['paint', '#7c94a4'], floor: ['concrete', '#b4b8b8'], ceil: ['smooth', '#d4d8d8'] },
  fifties: { wall: ['redbrick', '#dcd0bc'], dado: ['paint', '#8ca890'], floor: ['concrete', '#a8a498'], ceil: ['smooth', '#e4e0d0'] },
  seventies: { wall: ['smooth', '#e4d4ac'], dado: ['paint', '#8c8840'], floor: ['concrete', '#ac9f88'], ceil: ['smooth', '#dcd0b8'] },
  nineties: { wall: ['smooth', '#e4dcc8'], dado: ['paint', '#a87850'], floor: ['concrete', '#b0aca0'], ceil: ['smooth', '#d0ccc0'] },
  future: { wall: ['composite', '#c8d4e0'], floor: ['graphite', '#a8b4c4'], ceil: ['graphite', '#98a4b4'], strip: '#ff5a3c' },
};
const DRAIN = {
  old: { wall: ['redbrick', '#8c8074'], floor: ['cobble', '#7c786c'], ceil: ['redbrick', '#64584e'] },
  stone: { wall: ['stone', '#94948a'], floor: ['paving', '#828074'], ceil: ['stone', '#66665e'] },
  mine: { wall: ['rubble', '#a89078'], floor: ['planks', '#8c7050'], ceil: ['rock', '#7c6450'] },
  pipe: { wall: ['concrete', '#a0a498'], floor: ['concrete', '#84887c'], ceil: ['concrete', '#707468'], light: '#f4f0c8', fitting: 'cage' },
  duct: { wall: ['metal', '#8c98a0'], floor: ['corrugated', '#8c969c'], ceil: ['graphite', '#7c8890'], light: '#9ce8d8', fitting: 'cage', strip: '#40e0a0' },
};
const drain = { medieval: 'old', castle: 'stone', japan: 'stone', west: 'mine', victorian: 'old', modern: 'pipe', fifties: 'pipe', seventies: 'pipe', nineties: 'pipe', future: 'duct' };
const CAVE = { wall: ['rock', '#a09888'], floor: ['dirt', '#94826a'], ceil: ['rock', '#6c665c'] };
const CAVES = { west: { wall: ['rock', '#c4946c'], floor: ['dirt', '#b48c60'], ceil: ['rock', '#8c6848'] }, japan: { wall: ['rock', '#94a094'] }, future: { wall: ['rock', '#8490b0'], floor: ['dirt', '#707890'], ceil: ['rock', '#586080'], light: '#70e8ff', fitting: 'cage' } };

// Looks you can put on any place instead of the era's own. `rock` and `ground` are for caves; `liquid` replaces water:
// [material, tint, colour it lights the room with].
const WHITE = '#ffffff';
const SURFACES = {
  lava:      { label: 'Lava', wall: ['embers', WHITE], floor: ['cinder', WHITE], ceil: ['basalt', '#e0d8d4'], rock: 'embers', ground: 'lavacrust', trim: ['lava', WHITE], liquid: ['lava', WHITE, '#ff5c1c'], light: 'lava' },
  stone:     { label: 'Stone', wall: ['stoneblock', WHITE], floor: ['setts', WHITE], ceil: ['stonewall', '#c0bcb4'], rock: 'strata', ground: 'gravel' },
  sandstone: { label: 'Sandstone', wall: ['sandstone', WHITE], floor: ['sandtile', WHITE], ceil: ['drystone', '#d8d0c4'], rock: 'sandstrata', ground: 'sand' },
  canyon:    { label: 'Red canyon', wall: ['redrock', WHITE], floor: ['sand', '#e8c0a0'], ceil: ['redrock', '#d0b8a8'], rock: 'redrock', ground: 'sand' },
  marble:    { label: 'Marble', wall: ['marble', WHITE], floor: ['chessmarble', WHITE], ceil: ['marble', '#e8e8ec'], trim: ['smooth', '#c89a3c'], rock: 'travertine', ground: 'marble' },
  obsidian:  { label: 'Obsidian', wall: ['obsidian', WHITE], floor: ['blackmarble', WHITE], ceil: ['obsidian', WHITE], trim: ['redonyx', WHITE], rock: 'obsidian', ground: 'cinder' },
  jade:      { label: 'Jade', wall: ['jade', WHITE], floor: ['mosaic', WHITE], ceil: ['travertine', WHITE], trim: ['smooth', '#c89a3c'], rock: 'jade', ground: 'travertine' },
  ice:       { label: 'Ice', wall: ['glacier', '#e8f4ff'], floor: ['snow', WHITE], ceil: ['ice', '#e0f0ff'], rock: 'ice', ground: 'snow', liquid: ['water', '#7cb8d0'] },
  overgrown: { label: 'Overgrown', wall: ['mosswall', WHITE], floor: ['mosspaving', WHITE], ceil: ['mossrock', '#d0d0c8'], rock: 'mossrock', ground: 'moss' },
  rusted:    { label: 'Rusted', wall: ['rustplate', WHITE], floor: ['rustgrate', WHITE], ceil: ['steel', '#c0c0c0'], dado: ['chipped', WHITE], rock: 'rust', ground: 'mud', liquid: ['water', '#6c5a28'] },
  derelict:  { label: 'Derelict', wall: ['peeling', WHITE], floor: ['dirtytile', WHITE], ceil: ['smooth', '#c8c8c0'], rock: 'bluerock', ground: 'mud' },
};
// Light sources you can put in any place. `fitting` is the lamp you see, `sky` colours the windows and shadows.
const LAMPS = {
  torch:       { label: 'Torches', light: '#ff9440', power: 1.5, fitting: 'candles' },
  candle:      { label: 'Candles', light: '#ffb860', power: 1, fitting: 'candles', ambient: 0.22 },
  lantern:     { label: 'Oil lanterns', light: '#ffbc68', power: 1.35, fitting: 'lantern' },
  paper:       { label: 'Paper lanterns', light: '#ffc888', power: 1.35, fitting: 'paper' },
  gas:         { label: 'Gas lamps', light: '#ffd48c', power: 1.45, fitting: 'gas' },
  bulb:        { label: 'Light bulbs', light: '#ffe4b4', power: 1.5, fitting: 'globe' },
  fluorescent: { label: 'Fluorescent', light: '#eaf8e6', power: 1.6, fitting: 'panel' },
  worklight:   { label: 'Work lights', light: '#f6f4e0', power: 1.6, fitting: 'cage' },
  daylight:    { label: 'Daylight', light: '#fff2dc', power: 1.7, fitting: 'sky', sky: '#cfe4ff', ambient: 0.65 },
  moonlight:   { label: 'Moonlight', light: '#88a8ff', power: 0.95, fitting: 'sky', sky: '#6c8cf0', ambient: 0.2 },
  neon:        { label: 'Neon', light: '#ff48b4', second: '#30d4ff', power: 1.5, fitting: 'strip', ambient: 0.25 },
  lava:        { label: 'Lava glow', light: '#ff7a38', power: 2.8, fitting: 'bowl', ambient: 0.42 },
  crystal:     { label: 'Crystals', light: '#6cc4ff', power: 1.5, fitting: 'crystal' },
  toxic:       { label: 'Toxic glow', light: '#8cff4c', power: 1.6, fitting: 'bowl', ambient: 0.28 },
  arcane:      { label: 'Arcane fire', light: '#a870ff', power: 1.5, fitting: 'candles', flame: '#b88cff', ambient: 0.25 },
  alarm:       { label: 'Red alert', light: '#ff3420', power: 1.4, fitting: 'cage', ambient: 0.16 },
};

// Factories: brick and iron, then concrete, then sheet steel. steel: frames and catwalks, rail: handrails and warnings, gear: paint on the machines.
const WORKS = {
  victorian: { wall: ['redbrick', '#94847c'], floor: ['setts', '#a8a29a'], ceil: ['planks', '#907860'], loft: ['planks', '#a08868'], steel: ['paint', '#34463e'], rail: ['paint', '#c09a48'], gear: ['#3c5a4c', '#6c3a2c', '#3a4450'], metal: ['paint', '#6c6a64'] },
  fifties: { wall: ['redbrick', '#c4b8ac'], dado: ['paint', '#7c9c86'], floor: ['concrete', '#aca898'], ceil: ['corrugated', '#a8aca4'], steel: ['paint', '#667870'], rail: ['paint', '#e0b030'], gear: ['#5c8c78', '#7c9088', '#a8583c'] },
  seventies: { wall: ['concrete', '#ccbc9c'], dado: ['paint', '#a8602c'], floor: ['concrete', '#a89c88'], ceil: ['corrugated', '#b0a48c'], steel: ['paint', '#6c6250'], rail: ['paint', '#e8a828'], gear: ['#c8842c', '#6c7c4c', '#8c8468'] },
  nineties: { wall: ['corrugated', '#c4c8c0'], dado: ['concrete', '#a8a8a0'], floor: ['concrete', '#989c98'], ceil: ['corrugated', '#a0a4a4'], steel: ['paint', '#546474'], rail: ['paint', '#f0b820'], gear: ['#3c7c80', '#c8c4b4', '#7c5a8c'] },
  modern: { wall: ['corrugated', '#ccd4d8'], dado: ['concrete', '#b4b8b8'], floor: ['concrete', '#a4a8a8'], ceil: ['corrugated', '#a8b0b4'], steel: ['paint', '#4c5c68'], rail: ['paint', '#f4b81c'], gear: ['#2f6c94', '#d4d8d8', '#d0682c'] },
  future: { wall: ['composite', '#c0ccd8'], dado: ['hexplate', '#d0d8e0'], floor: ['metal', '#ccd4dc'], ceil: ['graphite', '#9ca8b4'], steel: ['metal', '#8c9cac'], rail: ['paint', '#ff8a3c'], gear: ['#e8ecf0', '#38586c', '#e07030'], strip: '#5ff0ff' },
};
// den: the rock of open caverns inside a dungeon. height: floor to ceiling. vault: how much lower the ceiling is at the walls. ambient: light with no lamp near. Eye height is 1.44.
function own(kind, era) {
  const base = ERA[era], electric = ['modern', 'fifties', 'seventies', 'nineties'].includes(era);
  if (kind === 'cave') return { ...base, ...UNDER, ...CAVE, ...CAVES[era], ...(electric ? { fitting: 'cage', light: '#fff0d0' } : {}), height: 3.2, vault: 0.8, ambient: 0.3, power: 1.7, rough: true };
  if (kind === 'sewer') return { ...base, ...UNDER, ...DRAIN[drain[era]], height: 3, vault: 0.8, ambient: 0.36, power: 1.8, water: era === 'future' ? '#2c9c84' : '#5c7048' };
  if (kind === 'dungeon') return { ...base, ...UNDER, ...DEN[era], den: { ...CAVE, ...CAVES[era] }, height: 2.9, vault: ['medieval', 'victorian', 'west'].includes(era) ? 0.6 : 0, ambient: 0.3, power: 1.8, water: '#3c5a60' };
  if (kind === 'prison') return { ...base, ...UNDER, ...JAIL[era], height: 2.7, ambient: 0.42, power: 1.2 };
  if (kind === 'factory') return { ...base, ...UNDER, ...WORKS[era], height: 9, ambient: 0.4, power: 1.7, lineColour: '#e8b830' };
  return { ...base, height: 2.7, ambient: 0.5 };
}
// Enamel, walnut and brass above ground, brick and green water below Maple Falls.
function mainStreet(kind, name) {
  const L = own(kind, 'fifties');
  Object.assign(L, { wood: ['oak', '#efad68'], dark: ['paint', '#49302a'], metal: ['paint', '#b7ced1'],
    cloth: ['#c63228', '#198d89', '#edac40'], rug: ['#a62c23', '#f4bf60'], enamel: ['#72beb4', '#ffe4af'], light: '#ffdda1' });
  if (kind === 'sewer') return { ...L, wall: ['redbrick', '#bd8560'], water: '#238687', second: '#60deb6' };
  if (['cave', 'dungeon', 'prison'].includes(kind)) return { ...L, second: '#73d8c6' };
  const cinema = ['Bijou Theater', 'Movie Theater'].includes(name), tools = ["Hank's Hardware", 'Hardware Store', "Pip's Garage"].includes(name);
  const accent = cinema ? '#90202a' : tools ? '#245569' : kind === 'restaurant' ? '#bc3226' : '#207c77';
  const floor = ['shop', 'restaurant'].includes(kind) ? ['checker', '#ffeac1', tools ? '#cb754b' : '#353337'] : ['parquet', '#ffcd8d'];
  return { ...L, wall: ['plaster', '#ffe0a5'], dado: tools ? L.wood : ['paint', cinema ? accent : '#388f88'], trim: ['paint', '#e7a344'],
    floor, ceil: ['plaster', '#fff0cd'], fitting: 'pendant', accent, cinema };
}
function military(name) {
  const medical = name === 'Military Hospital', silo = name === 'Missile Launch Facility', depot = name === 'Military Supply Room';
  const stripe = medical ? '#148a89' : silo ? '#efa632' : depot ? '#e4bb58' : '#50b5c9';
  return { ...own('military', 'modern'), lineColour: stripe, height: silo ? 6.6 : 3.2, fitting: medical ? 'panel' : 'strip',
    wall: medical ? ['smooth', '#eff6ef'] : ['concrete', silo ? '#818991' : depot ? '#cbc7af' : '#79919e'],
    floor: medical ? ['whitetile', '#cee2e1'] : ['concrete', depot ? '#a29f8a' : '#687580'],
    ceil: ['smooth', medical ? '#f9fffd' : '#818a8e'], trim: ['paint', stripe],
    dado: ['paint', medical ? '#93c5be' : silo ? '#323b42' : depot ? '#535f44' : '#243946'],
    wood: ['paint', medical ? '#e5ebeb' : depot ? '#777957' : '#4b5962'], dark: ['paint', '#252e32'],
    cloth: ['#475d62', '#56634d', '#485962'], light: medical ? '#f3ffff' : depot ? '#ffebc5' : '#d2eaff',
    power: silo ? 1.85 : 1.5, ambient: medical ? 0.62 : depot ? 0.48 : 0.38 };
}
function look(kind, era, { surface, light, name } = {}) {
  const L = kind === 'military' ? military(name) : era === 'mainstreet' ? mainStreet(kind, name) : own(kind, era), S = SURFACES[surface], lamps = LAMPS[light || (S && S.light)];
  if (S) Object.assign(L, UNDER, { wall: S.wall, floor: S.floor, ceil: S.ceil, dado: S.dado || null, trim: S.trim || null, stone: S.wall, liquid: S.liquid, plain: true }, L.rough && { wall: [S.rock, WHITE], ceil: [S.rock, '#d0d0d0'], floor: [S.ground, WHITE], dado: null, trim: null }, L.den && { den: { wall: [S.rock, WHITE], ceil: [S.rock, '#d0d0d0'], floor: [S.ground, WHITE] } });
  if (lamps) { Object.assign(L, { second: null, flame: null, sky: null }, lamps); L.power *= L.height > 2.8 ? 1.15 : 1; }
  return L;
}
const roomFloor = (L, type) => L.plain ? null : type === 'auditorium' ? ['carpet', '#af2835'] : type === 'firing range' ? ['concrete', '#a8acac'] : WET.includes(type) ? L.wet : PLAIN.includes(type) && L.floor[0] === 'checker' ? L.stone : null;

const api = { look, roomFloor, SURFACES, LAMPS };
window.looks = api;
})();

const { looks } = window;
// How each piece of furniture is drawn. One square is 1 unit (about 1.2 m); eye height is 1.44.
// q.box(material, tint, x, y, z, w, h, d): x along the front, z towards the front, y up from the floor.
// q.L is the era's look, q.r() a repeatable random number, q.walled whether its back is to a wall, q.geo shared shapes, q.name the building's name.
// q.good(name, x, y, z, { tint, yaw, roll, pitch, size }): something from models/goods.json; q.size(name) is its [width, height, depth]. q.few: low quality.
(() => {
// Models by piece and era: [file, width in squares, height x, depth x].
const MODELS = {
  counter: { fifties: ['counter50', 1.95], nineties: ['counter90', 1.95], modern: ['countermodern', 1.95, 1.2], japan: ['counterfeudal', 1.95, 0.88], victorian: ['countervictorian', 1.95] },
  bar: { fifties: ['bardiner', 1.95, 0.92], medieval: ['bartavern', 1.95], castle: ['bartavern', 1.95], west: ['barsaloon', 1.97], victorian: ['barsaloon', 1.97], modern: ['barcocktail', 1.98, 1.35, 1.5] },
  shelf: { fifties: ['shelf50', 1.6], modern: ['shelfmodern', 1.35], nineties: ['shelfmarket', 1.9, 1.05, 0.8] },
  chair: { fifties: ['chairdiner', 0.42] },
  table: { fifties: ['tablediner', 0.8, 0.85] },
  longtable: { medieval: ['tablewood', 1.9, 0.85], castle: ['tablewood', 1.9, 0.85], west: ['tablewood', 1.9, 0.85] },
  bench: { modern: ['benchmodern', 1.85], nineties: ['benchmodern', 1.85] },
};
const ARMS = ['Weapons Shop', 'Gun Range'], MID = ['fifties', 'seventies'];
function model(piece, era, name, kind) {
  if (piece === 'shelf' && ['library', 'lab'].includes(kind)) return null; // the made ones are for shops
  if (piece === 'counter' && ARMS.includes(name)) return null; // a glass case instead
  if (piece === 'shelf') {
    if (era === 'modern' && ['Grocery', 'Market', 'Gas Station', 'Diner'].includes(name)) return ['shelfmarket', 1.9, 1.05, 0.8];
    if (era === 'nineties' && ['Video Rental', 'Office', 'Prison'].includes(name)) return null;
    if (era === 'modern' && ['Garage', 'Bunker', 'Sewer', ...ARMS, 'Hardware Store'].includes(name)) return null;
    if (era === 'fifties' && name === 'Fallout Shelter') return null;
  }
  return MODELS[piece]?.[era] || null;
}

const tone = (q, list) => list[Math.floor(q.r() * list.length)];
const legs = (q, mat, w, d, h, t = 0.09) => { for (const x of [-1, 1]) for (const z of [-1, 1]) q.box(...mat, x * (w - t) / 2, 0, z * (d - t) / 2, t, h, t); };
const works = q => ({ steel: q.L.steel || q.L.metal, rail: q.L.rail || ['paint', '#e0a020'], gear: ['paint', tone(q, q.L.gear || ['#3c6a5c', '#2f5c80'])] });
const sideways = turns => [1, 2, 3, 0].map(n => turns[n]); // a disc whose axle lies along the front
const warning = (q, x, y, z, w, h) => { for (let i = 0; i < 8; i++) q.box(...(i % 2 ? INK : works(q).rail), x - w / 2 + (i + 0.5) * w / 8, y, z, w / 8, h, 0.01); };
const GOODS = ['#b84c3c', '#d8a848', '#5c8454', '#4c6c94', '#e0d8c4', '#8c5c84', '#c87840', '#3c3c44'];
const INK = ['paint', '#26282c'];
// What stands on shelves: [thing in models/goods.json, tints for its label or cloth].
const AMMO = ['#5c6440', '#a83428', '#d8a830', '#34383c', '#c8b890'], PAINTS = ['#c83c2c', '#e0a828', '#2c6ca8', '#3c8c4c', '#f0ece0', '#d8702c', '#7c4c8c'], LABELS = ['#c83c2c', '#2c6ca8', '#e0a828', '#3c8c4c', '#e4dcc8', '#d8702c'];
const EARTH = ['#8c5a3c', '#5c6c7c', '#7c8c5c', '#c0a070'], LINEN = ['#a84438', '#3c5c84', '#c8a050', '#5c7c4c', '#e0d4b8'], GLASSY = ['#3c6c4c', '#6c4424', '#2c5470', '#8c2c2c'], SACKS = ['#c8b48c', '#b89c70', '#d8c8a4'], LEATHER = ['#5c3a24', '#8c6038', '#34281f'], COOL = ['#e4ecf4', '#38c8e0', '#f09030', '#3c4858'];
const OLD = [['crock', EARTH], ['bottle', GLASSY], ['loaf-round'], ['cheese'], ['honey'], ['mug'], ['sack', SACKS], ['cloth', LINEN], ['pot'], ['oillamp']];
const TINNED = [['packet', LABELS], ['tin', LABELS], ['soda-can'], ['bottle-ketchup'], ['bottle-musterd'], ['bottle-oil'], ['peanut-butter'], ['carton', LABELS], ['jar', ['#a83c2c', '#c87c2c', '#5c7c3c', '#6c3c5c']], ['soda-bottle']];
const SHED = [['paint', PAINTS], ['paint', PAINTS], ['tin', LABELS], ['spray', PAINTS], ['toolbox', ['#c83428', '#2c5c9c', '#e0a828']], ['carton', LABELS], ['drill', ['#e8b020', '#1c7c8c', '#c83c2c']], ['tape', ['#e8b020', '#c83c2c']]];
const VAULT = [['tin', ['#8c8468', '#a84c34', '#5c6c50']], ['jar', ['#a83c2c', '#c87c2c', '#5c7c3c']], ['carton', ['#a88c60', '#5c6440']], ['ammocan', ['#5c6440']], ['canister', ['#d8b040', '#5c7c8c']]];
const WORKS = [['bucket'], ['crock', EARTH], ['helm'], ['pot'], ['boot', LEATHER], ['cloth', LINEN], ['mug']];
const WARES = {
  medieval: OLD, castle: OLD,
  japan: [['teapot', ['#3c3430', '#5c7c6c', '#a8442c', '#2c4458']], ['vase', ['#e8e4d8', '#3c5c84', '#5c7c6c', '#a8442c']], ['crock', EARTH], ['sack', SACKS], ['cloth', LINEN], ['bottle', ['#e8e4d8', '#3c5c4c', '#6c4424']]],
  west: [['tin', ['#a84c34', '#c8a050', '#4c6c5c', '#d8c8a4']], ['bottle', GLASSY], ['jar', ['#a83c2c', '#c87c2c', '#6c3c5c']], ['sack', SACKS], ['boot', LEATHER], ['hat', LEATHER], ['cloth', LINEN], ['oillamp'], ['pan'], ['crock', EARTH]],
  victorian: [['jar', ['#a83c2c', '#c87c2c', '#6c3c5c', '#5c7c3c']], ['bottle', GLASSY], ['tin', ['#7c2c30', '#2c4c3c', '#c8a050', '#2c3c5c']], ['packet', ['#7c2c30', '#2c4c3c', '#c8a050']], ['teapot', ['#e8e4d8', '#3c5c84', '#6c3430']], ['hat', ['#28242a', '#4c3c34']], ['honey'], ['wine-red'], ['loaf']],
  fifties: TINNED, seventies: TINNED, modern: TINNED, nineties: TINNED,
  future: [['canister', COOL], ['packet', COOL], ['carton', COOL], ['spray', COOL], ['jar', ['#38c8e0', '#70e080']]],
  kitchen: [['pot'], ['pan'], ['mug'], ['bottle', GLASSY], ['crock', EARTH], ['jar', ['#a83c2c', '#c87c2c', '#5c7c3c']], ['sack', SACKS]],
  office: [['carton', ['#c8a878', '#8c98a4', '#b8b0a0']], ['packet', ['#4c6c94', '#7c2c30', '#8c98a4']]],
  den: [['crock', EARTH], ['bottle', [...GLASSY, '#a03c9c', '#38b09c']], ['sack', SACKS], ['jar', ['#7c9c3c', '#a03c9c', '#a83c2c']], ['oillamp']],
};
const LABWARE = [['canister', COOL], ['jar', ['#70e080', '#38c8e0', '#f0d040']], ['carton', COOL]], FLUID = ['#3cb878', '#3888d0', '#d84c3c', '#e0a830', '#9c54c8', '#40c4c4'];
const REAGENTS = [['jar', FLUID], ['jar', FLUID], ['bottle', [...GLASSY, '#d8e4e8']], ['bottle', FLUID]];
const BY_NAME = {
  'Hardware Store': SHED, Garage: SHED, Bunker: VAULT, 'Fallout Shelter': VAULT, 'Sealed Laboratory': LABWARE,
  Pharmacy: [['bottle', [...GLASSY, '#d8e4e8']], ['jar', ['#e8e4d8', '#c87c2c', '#4c88a8']], ['packet', LABELS], ['packet', LABELS], ['carton', LABELS], ['spray', PAINTS]],
  'Pawn Shop': [['toolbox', PAINTS], ['drill', PAINTS], ['vase', EARTH], ['teapot', EARTH], ['oillamp'], ['hat', LEATHER], ['boot', LEATHER], ['helmet', PAINTS], ['pan'], ['canister', PAINTS]],
  Smithy: WORKS, Forge: WORKS, Blacksmith: WORKS, Foundry: WORKS, Armory: WORKS,
};
for (const name of ARMS) BY_NAME[name] = [['ammo', AMMO], ['ammo', AMMO], ['ammo', AMMO], ['ammocan', ['#5c6440', '#4c5038', '#8c8060']], ['carton', ['#34383c', '#5c6440']], ['helmet', ['#5c6440', '#34383c', '#8c8060']], ['grenade']];
const wares = q => BY_NAME[q.name] || (q.level.kind === 'lab' ? [...REAGENTS, ...(['rustic', 'asian', 'classic'].includes(q.L.style) ? [['crock', EARTH], ['sack', SACKS]] : LABWARE)] : ['office', 'library'].includes(q.level.kind) ? WARES.office : ['restaurant', 'hotel', 'home'].includes(q.level.kind) && !q.L.strip ? WARES.kitchen : ['dungeon', 'sewer', 'cave'].includes(q.level.kind) && !q.L.strip ? WARES.den : WARES[q.era]);
// A shelf's worth: a few of the same thing side by side, then the next thing. high, deep: the room there is for them. turn: Math.PI faces them the other way.
function row(q, list, y, w, z, high = 0.31, deep = 0.44, turn = 0) {
  const fits = list.filter(([name]) => q.size(name)[1] <= high && q.size(name)[2] <= deep);
  for (let x = -w / 2; fits.length;) {
    const [name, tints] = tone(q, fits), [wide, tall] = q.size(name), step = (wide + 0.018) * (q.few ? 2.2 : 1), tint = tints && tone(q, tints), pile = ['ammo', 'cloth', 'soda-can'].includes(name) && !q.few ? Math.floor(high / tall) : 1;
    if (x + wide > w / 2) break;
    for (let n = 1 + Math.floor(q.r() * 4); n-- && x + wide <= w / 2; x += step) if (q.r() < 0.94) for (let i = Math.ceil(q.r() * pile) || 1; i--;) q.good(name, x + wide / 2, y + i * tall, z, { tint, yaw: turn + (q.r() - 0.5) * 0.16 });
    x += 0.02 + q.r() * 0.04;
  }
}
// Goods for a shelf model that comes with bare boards.
const STOCK = {
  shelf50: q => { for (const y of [0.17, 0.53, 0.83, 1.13, 1.45]) row(q, wares(q), y, 1.46, 0.05, 0.28, 0.36); },
  shelfmarket: q => { for (const [z, ys] of [[0.31, [0.23, 0.53, 0.83, 1.15, 1.46]], [-0.3, [0.23, 0.55, 0.88, 1.22, 1.56]]]) if (z > 0 || !q.walled) for (const y of ys) row(q, wares(q), y, 1.76, z, 0.27, 0.24, z < 0 ? Math.PI : 0); },
};
// Things hung or stood side by side, evenly spread over the width w. Each is [name, options].
function spread(q, list, y, w, z) {
  const wide = list.map(([name, o = {}]) => (o.wide || q.size(name)[0]) * (o.size || 1)), gap = (w - wide.reduce((a, b) => a + b, 0)) / list.length;
  list.reduce((x, [name, o = {}], i) => { q.good(name, x + (gap + wide[i]) / 2, y + (o.up || 0), z, o); return x + gap + wide[i]; }, -w / 2);
}
// Rows of long guns lying along the wall, on hooks, with price tags.
function gunWall(q, guns, y0, rows, z, w = 1.84) {
  for (let i = 0; i < rows; i++) {
    const list = [], y = y0 + i * 0.33;
    for (let left = w, tries = 0; tries < 9; tries++) { const [name, tints] = tone(q, guns), wide = q.size(name)[0]; if (wide > left - 0.03 || (list.length && list[list.length - 1][0] === name)) continue; left -= wide + 0.03; list.push([name, { tint: tints && tone(q, tints) }]); }
    spread(q, list, y, w, z);
    if (!q.few) for (const x of [-0.62, -0.28, 0.28, 0.62]) q.box(...q.L.metal, x, y + 0.07, z - 0.02, 0.02, 0.02, 0.09);
    for (const x of [-0.45, 0.45]) q.box('paint', '#f4f0e4', x, y - 0.045, z, 0.1, 0.05, 0.01);
  }
}
const RIFLES = [['ak'], ['m4'], ['barrett'], ['benelli'], ['carbine'], ['autoshotgun'], ['hunting'], ['pump'], ['uzi'], ['smg']], BLASTERS = ['blaster', 'blaster2', 'blaster3'].map(n => [n, ['#e8eef4', '#303844', '#d87830', '#5c7c94']]);
const LONG = { modern: RIFLES, nineties: [['pump'], ['m4'], ['ak'], ['benelli'], ['uzi']], fifties: [['winchester'], ['shotgun'], ['hunting']], seventies: [['hunting'], ['shotgun'], ['winchester'], ['pump']], west: [['winchester'], ['shotgun']], victorian: [['shotgun'], ['winchester']], future: BLASTERS };
const PISTOLS = ['eagle', 'm1911', 'compact', 'service'], HERALD = ['#8c2430', '#2c4a7c', '#2c5c3c', '#c08c2c', '#3c3440'];
const flat = { pitch: -Math.PI / 2 }; // lying down, its top away from you
const kit = (q, name, size) => [name, { size, tint: tone(q, ['#e8b020', '#1c7c8c', '#c83c2c', '#3c7c3c']) }];
const frame = (q, mat, w, h, d, t = 0.07) => { for (const s of [-1, 1]) q.box(...mat, s * (w - t) / 2, 0, 0, t, h, d); };

// Books standing on a board from one x to another; y is the top of the board, z the middle of the row.
const SPINES = ['#7c2c28', '#2c4a3c', '#33456c', '#a07c3c', '#54382c', '#c8b890'];
function books(q, y, from, to, z, deep) { // deep below zero: they face the other way
  const all = []; let set = 0, high;
  for (let x = from; x < to;) { const t = (0.05 + q.r() * 0.05) * (q.few ? 2.5 : 1); if (set-- < 1) { set = q.r() * 4 | 0; high = 0.2 + q.r() * 0.1; } all.push([x + t / 2, t, q.r() < 0.93 ? high : 0]); x += t; }
  all.forEach(([x, t, h], i) => { if (h) q.slab('paint', tone(q, q.L.strip ? ['#5ff0ff', '#dce8f0', '#7890a8', '#304860'] : SPINES), x, y, z, t, h, deep, !(all[i - 1]?.[2] >= h), !(all[i + 1]?.[2] >= h)); }); // a side shows only above a shorter neighbour
}
function openBook(q, x, y, z) {
  q.box('paint', tone(q, SPINES), x, y, z, 0.33, 0.01, 0.23);
  for (const s of [-1, 1]) { q.box('paint', '#f4eeda', x + s * 0.078, y + 0.01, z, 0.15, 0.02, 0.21); if (!q.few) for (let i = 0; i < 4; i++) q.box('paint', '#8c8474', x + s * 0.078, y + 0.03, z - 0.06 + i * 0.04, 0.11, 0.002, 0.01); }
}
// What stands on a laboratory bench. You sit on the -z side of it.
const flask = (q, x, y, z, s, round) => { const c = tone(q, FLUID), m = q.L.strip ? 'glow' : 'paint'; q.shape(m, c, round && !q.few ? q.geo.ball : q.geo.cone, x, y + s / 2, z, s, s, s); q.box('paint', '#dce8ec', x, y + s * 0.68, z, s * 0.24, s * 0.6, s * 0.24); };
const GEAR = {
  flasks(q, x, y, z) { flask(q, x - 0.13, y, z, 0.17); flask(q, x + 0.06, y, z + 0.09, 0.14, true); if (q.r() < 0.6) flask(q, x + 0.17, y, z - 0.05, 0.12); },
  burner(q, x, y, z) { for (const a of [0.5, 2.6, 4.7]) q.tube(...q.L.metal, [x + Math.cos(a) * 0.12, y, z + Math.sin(a) * 0.12], [x + Math.cos(a) * 0.08, y + 0.2, z + Math.sin(a) * 0.08], 0.01, 0.01); q.box(...q.L.metal, x, y, z, 0.045, 0.1, 0.045); q.shape('glow', q.L.style === 'rustic' ? '#ffb040' : '#60a8ff', q.geo.cone, x, y + 0.14, z, 0.04, 0.1, 0.04); q.shape(...q.L.metal, q.geo.barrel, x, y + 0.205, z, 0.2, 0.012, 0.2); flask(q, x, y + 0.21, z, 0.18, true); },
  tubes(q, x, y, z) { for (const h of [0.02, 0.13]) q.box(...q.L.wood, x, y + h, z, 0.34, 0.015, 0.08); for (const s of [-1, 1]) q.box(...q.L.wood, x + s * 0.165, y, z, 0.015, 0.16, 0.08); for (let i = 0; i < 5; i++) q.box(q.L.strip ? 'glow' : 'paint', tone(q, FLUID), x - 0.12 + i * 0.06, y + 0.02, z, 0.027, 0.18, 0.027); },
  microscope(q, x, y, z) { const m = q.L.style === 'plain' || q.L.strip ? ['paint', '#e8ecec'] : q.L.style === 'mid' ? INK : ['paint', '#c09a40']; q.box(...m, x, y, z, 0.18, 0.03, 0.24); q.box(...m, x, y + 0.03, z + 0.09, 0.06, 0.28, 0.05); q.box(...INK, x, y + 0.13, z - 0.01, 0.15, 0.015, 0.15); q.box(...m, x, y + 0.28, z + 0.04, 0.07, 0.05, 0.14); q.tube(...m, [x, y + 0.17, z + 0.01], [x, y + 0.3, z - 0.02], 0.02, 0.03); q.tube(...INK, [x, y + 0.31, z], [x, y + 0.43, z - 0.08], 0.03, 0.026); },
  notes(q, x, y, z) { openBook(q, x, y, z); q.box('paint', '#e0b040', x + 0.21, y, z, 0.012, 0.012, 0.15); },
  mortar(q, x, y, z) { q.shape(...q.L.stone, q.geo.barrel, x, y + 0.07, z, 0.2, 0.14, 0.2); q.tube('timber', '#8c6440', [x, y + 0.08, z], [x + 0.1, y + 0.26, z + 0.03], 0.02, 0.026); q.good('jar', x + 0.2, y, z - 0.04, { tint: tone(q, FLUID) }); },
  alembic(q, x, y, z) { const c = ['paint', '#b8703c']; q.shape(...q.L.metal, q.geo.barrel, x - 0.08, y + 0.03, z, 0.2, 0.06, 0.2); q.shape(...c, q.geo.ball, x - 0.08, y + 0.17, z, 0.24, 0.24, 0.24); q.shape(...c, q.geo.cone, x - 0.08, y + 0.34, z, 0.16, 0.18, 0.16); q.tube(...c, [x - 0.08, y + 0.39, z], [x + 0.17, y + 0.2, z], 0.022, 0.014); flask(q, x + 0.18, y, z, 0.15, true); },
  screen(q, x, y, z) {
    if (q.L.strip) { q.box(...q.L.dark, x, y, z, 0.3, 0.03, 0.1); q.box('glow', '#1c5c7c', x, y + 0.05, z, 0.46, 0.3, 0.012); for (let i = 0; i < 5; i++) q.box('glow', '#8cf4ff', x - 0.16 + i * 0.08, y + 0.08, z - 0.01, 0.04, 0.05 + q.r() * 0.18, 0.004); return; }
    if (MID.includes(q.era)) { q.box('paint', '#5c7068', x, y, z, 0.36, 0.34, 0.32); q.shape('glow', '#3cc470', q.geo.disc, x, y + 0.21, z - 0.165, 0.19, 0.19, 0.01); for (let i = 0; i < 4; i++) q.shape(...INK, q.geo.disc, x - 0.12 + i * 0.08, y + 0.06, z - 0.165, 0.04, 0.04, 0.02); return; }
    const old = q.era === 'nineties'; q.box('paint', old ? '#d8d0bc' : '#24262a', x, y + (old ? 0 : 0.08), z + (old ? 0.04 : 0.08), 0.44, old ? 0.36 : 0.3, old ? 0.34 : 0.03); q.box('glow', old ? '#4c90a8' : '#a8d4e8', x, y + (old ? 0.06 : 0.1), z + (old ? -0.135 : 0.06), 0.38, 0.25, 0.01); if (!old) q.box(...INK, x, y, z + 0.09, 0.14, 0.1, 0.05);
    q.box('paint', old ? '#d0c8b4' : '#34363a', x, y, z - 0.19, 0.36, 0.02, 0.12);
  },
};
const COPPER = ['paint', '#b8703c'], STEEL = ['paint', '#c4ccd0'];

// Cushions, bedding and cloth: a box with its edges taken off.
const soft = (q, tint, x, y, z, w, h, d) => q.few ? q.box('paint', tint, x, y, z, w, h, d) : q.shape('paint', tint, q.geo.soft, x, y + h / 2, z, w, h, d);
const HIDE = ['#6c3424', '#4c3428', '#7c5030', '#3c2c28'];
// Mattress, quilt and pillows for a bed w wide; y is the top of the frame. The head is at -z.
function made(q, w, c, y) {
  soft(q, '#f4f0e4', 0, y, 0, w, 0.18, 1.76); soft(q, c, 0, y + 0.07, 0.24, w + 0.06, 0.17, 1.34); soft(q, shade(c, 1.22), 0, y + 0.1, -0.36, w + 0.08, 0.17, 0.2); soft(q, tone(q, q.L.cloth), 0, y + 0.12, 0.66, w + 0.09, 0.15, 0.34); // a throw across the foot
  for (const x of w > 1 ? [-0.4, 0.4] : [0]) { soft(q, '#faf8f0', x, y + 0.15, -0.68, 0.64, 0.16, 0.34); if (w > 1) soft(q, shade(c, 1.1), x, y + 0.2, -0.54, 0.42, 0.2, 0.16); }
}
function barred(q, w) { // a bed with a rail of bars at each end
  const { L } = q, x1 = w / 2 + 0.02, bars = q.few ? 1 : Math.round(w / 0.19), iron = ['paint', L.style === 'mid' ? '#e8ece8' : w > 1 && L.style === 'classic' ? '#c09a48' : '#3a3c40'], knob = ['paint', '#c8a040']; made(q, w, tone(q, L.cloth), 0.32); q.box(...iron, 0, 0.26, 0, w + 0.02, 0.05, 1.8);
  for (const [z, h] of [[-0.92, 1.02], [0.92, 0.72]]) {
    for (const x of [-x1, x1]) { q.tube(...iron, [x, 0, z], [x, h, z], 0.026, 0.026); q.shape(...knob, q.geo.ball, x, h + 0.02, z, 0.08, 0.08, 0.08); }
    for (const y of [0.36, h - 0.06]) q.tube(...iron, [-x1, y, z], [x1, y, z], 0.02, 0.02); for (let i = 0; i < bars; i++) { const x = ((i + 0.5) / bars - 0.5) * w; q.tube(...iron, [x, 0.36, z], [x, h - 0.06, z], 0.012, 0.012); }
  }
}
// What clothes come in, by style. A few of one colour hang together, as they do in a shop.
const GARB = { rustic: ['#8c3028', '#3c5a38', '#b08a3a', '#7c6a50', '#d8ccb0', '#4c5a6c'], asian: ['#a83430', '#2c4a6c', '#e8dcc0', '#5c4c6c', '#4c6c5c'], classic: ['#34343c', '#5c483c', '#6c2430', '#24483c', '#e4dcc8', '#6c7480'], mid: ['#c8342c', '#3a9a94', '#f0c848', '#f4f0e4', '#e89cac', '#2c4a7c'], plain: ['#2c3e5c', '#e8e4dc', '#c85c3c', '#5c7c6c', '#44484c', '#d8b060', '#8c9cb4', '#a83c4c'], future: ['#e4ecf4', '#38a8c0', '#3c4858', '#d87830', '#8c9cac'] };
const garb = q => GARB[q.L.style];
function rail(q, m, y, w, z, drop, deep) { // hung sideways, y is the rail
  q.box(...m, 0, y, z, w + 0.08, 0.03, 0.03); const n = Math.round(w / (q.few ? 0.25 : 0.115)), step = w / n; let c, left = 0, h;
  for (let i = 0; i < n; i++) { if (left-- < 1) { c = tone(q, garb(q)); left = 1 + q.r() * 5 | 0; h = drop * (0.72 + q.r() * 0.28); } const tall = h * (0.97 + q.r() * 0.03); q.shape('paint', shade(c, 0.9 + q.r() * 0.2), q.geo.coat, -w / 2 + (i + 0.5) * step, y - tall / 2, z, step * 0.96, tall, deep * (0.92 + q.r() * 0.08)); }
}
function pile(q, x, y, z, s, n) { const c = tone(q, garb(q)), h = 0.05; for (let i = 0; i < n; i++) (i < n - 1 ? (...a) => q.box('paint', ...a) : (...a) => soft(q, ...a))(shade(c, i % 2 ? 0.9 : 1.08), x + (q.r() - 0.5) * 0.015, y + i * h, z, s, h, s); }
function shirt(q, x, y, z) { const c = tone(q, garb(q)); soft(q, c, x, y, z, 0.32, 0.52, 0.09); for (const s of [-1, 1]) q.tube('paint', shade(c, 0.94), [x + s * 0.13, y + 0.46, z], [x + s * 0.2, y + 0.2, z], 0.055, 0.04); q.box('paint', shade(c, 0.6), x, y + 0.47, z, 0.12, 0.055, 0.05); }
const sprig = (q, x, y, z, h) => { for (let i = 0; i < (q.few ? 3 : 7); i++) { const a = i * 2.4, r = i ? 0.55 : 0; q.spike('paint', ['#5c9c44', '#4c8c3c', '#3c7834'][i % 3], [x, y, z], [x + Math.cos(a) * h * r, y + h * (1.1 - r * 0.5), z + Math.sin(a) * h * r], 0.028); } }; // a small pot plant's leaves
const cup = (q, x, y, z) => { const c = tone(q, ['#f4f0e4', ...q.L.cloth]); q.shape('paint', c, q.geo.barrel, x, y + 0.055, z, 0.1, 0.11, 0.1); q.box('paint', c, x + 0.065, y + 0.025, z, 0.04, 0.06, 0.02); };
// A computer of its day, facing whoever sits on the -z side.
function screenOn(q, x, y, z) {
  if (q.L.strip) { q.box('glow', '#5ff0ff', x, y + 0.1, z, 0.7, 0.36, 0.015); q.box('glow', '#1c5c7c', x, y + 0.005, z - 0.3, 0.5, 0.01, 0.16); return; }
  if (MID.includes(q.era)) { q.box('paint', tone(q, ['#4c6c64', '#b8482c', '#d8c8a0']), x, y, z - 0.12, 0.42, 0.15, 0.34); q.box(...INK, x, y + 0.15, z - 0.05, 0.4, 0.05, 0.08); q.box('paint', '#f4f0e0', x, y + 0.15, z - 0.02, 0.28, 0.17, 0.02); return; } // a typewriter
  if (q.era === 'nineties') { q.box('paint', '#d8d0bc', x, y, z + 0.02, 0.46, 0.36, 0.36); q.box('glow', '#4c90a8', x, y + 0.06, z - 0.165, 0.36, 0.24, 0.01); }
  else { q.box(...INK, x, y, z + 0.04, 0.2, 0.02, 0.14); q.box(...INK, x, y, z + 0.05, 0.05, 0.12, 0.03); q.box(...INK, x, y + 0.07, z + 0.02, 0.58, 0.24, 0.03); q.box('glow', '#a8d4e8', x, y + 0.09, z, 0.54, 0.2, 0.008); }
  q.box('paint', q.era === 'nineties' ? '#d0c8b4' : '#34363a', x, y, z - 0.29, 0.42, 0.022, 0.15);
}

// A record in its sleeve, facing s (1: front). plain: only its edge shows.
function sleeve(q, x, y, z, s, plain) {
  const c = tone(q, ['#c4602c', '#7c8434', '#d8a030', '#8c2c2c', '#2c5470', '#e8dcc0', '#3a2c28', '#6c3c5c']); q.box('paint', c, x, y, z, 0.33, 0.33, 0.02); if (plain) return;
  const d = tone(q, ['#f4ead0', '#e0a030', '#c84c2c', '#28242a']), k = q.r(); if (k < 0.5) q.shape('paint', d, q.geo.disc, x, y + 0.17, z + s * 0.012, 0.22, 0.22, 0.006); else for (let i = 0; i < 3; i++) q.box('paint', i % 2 ? c : d, x, y + 0.05 + i * 0.08, z + s * 0.012, 0.33, 0.05, 0.006);
}
// Maple Falls. A single counter section, with enamel and chrome in a diner, stained wood at the hardware store.
function service(q, diner) {
  const { L } = q, tools = q.name === 'Hardware Store', edge = L.cinema ? '#ffbf4f' : tools ? '#774126' : '#c5d6d2';
  q.box(...(tools ? L.wood : ['paint', L.accent]), 0, 0, 0, 2, 0.84, 0.72);
  for (const y of [0.06, 0.73]) q.box('paint', edge, 0, y, 0.37, 2, 0.045, 0.045);
  if (!diner) for (const x of [-0.94, 0.94]) q.box('paint', edge, x, 0.1, 0.37, 0.04, 0.64, 0.04);
  q.box('paint', edge, 0, 0.82, 0, 2, 0.08, 0.88);
  q.box('paint', tools ? '#de9849' : '#fff2d1', 0, 0.90, 0, 2, 0.025, 0.89);
  if (diner) {
    // A malt with whipped cream, a cherry and a straw.
    q.tube('paint', '#f39987', [-0.04, 0.93, 0], [-0.04, 1.17, 0], 0.055, 0.092);
    q.shape('paint', '#ffefd4', q.geo.dome, -0.04, 1.17, 0, 0.19, 0.19, 0.19);
    q.shape('paint', '#cd2722', q.geo.ball, -0.03, 1.26, 0, 0.065, 0.065, 0.065);
    q.tube('paint', '#d4372b', [-0.09, 1.2, 0], [-0.15, 1.37, 0], 0.014, 0.014);
    for (const [x, c] of [[0.58, '#c02a21'], [0.71, '#ffb82e']]) {
      q.shape('paint', c, q.geo.barrel, x, 1.02, -0.04, 0.105, 0.19, 0.105);
      q.shape('paint', c, q.geo.cone, x, 1.17, -0.04, 0.1, 0.12, 0.1);
    }
  } else if (L.cinema) {
    for (const x of [-0.17, 0.11]) {
      q.tube('paint', '#f9eac1', [x, 0.93, 0], [x, 1.16, 0], 0.075, 0.11);
      for (let n = 0; n < 8; n++) {
        const a = Math.cos(n * Math.PI / 4), b = Math.sin(n * Math.PI / 4);
        q.tube('paint', '#c52b22', [x + a * 0.07, 0.93, b * 0.07], [x + a * 0.105, 1.16, b * 0.105], 0.019, 0.028);
        q.shape('paint', n % 2 ? '#ffc442' : '#fff2b6', q.geo.ball, x + a * 0.06, 1.17, b * 0.06, 0.085, 0.09, 0.085);
      }
      q.shape('paint', '#ffe298', q.geo.ball, x, 1.21, 0, 0.13, 0.1, 0.13);
    }
  } else if (q.first) {
    q.box('paint', '#214f47', -0.54, 0.93, 0, 0.47, 0.1, 0.4);
    q.shape('paint', '#448e79', q.geo.soft, -0.54, 1.12, 0.055, 0.43, 0.26, 0.29);
    q.box(...L.dark, -0.54, 1.17, 0.2, 0.28, 0.095, 0.035);
    for (let i = 0; i < 4; i++) q.box('paint', '#fff4bf', -0.63 + i * 0.06, 1.19, 0.222, 0.036, 0.055, 0.01);
  } else if (tools) {
    for (const [x, tint] of [[0.45, '#be3928'], [0.69, '#248788']]) q.good('paint', x, 0.93, 0, { tint });
    q.good('hammer', 0, 0.96, 0, flat);
  } else row(q, wares(q), 0.93, 0.86, 0);
}

// Preview only. Games put their own cast at these same keeper spots.
function keeper(q) {
  const diner = q.level.kind === 'restaurant', face = '#ffba86', ink = '#321d1c', ivory = '#fff3d9';
  const hair = diner ? '#bb5922' : '#44271c', coat = diner ? '#dc4938' : q.L.accent;
  const oval = (c, x, y, z, w, h, d) => q.shape('paint', c, q.geo.oval, x, y, z, w, h, d);
  for (const s of [-1, 1]) {
    q.tube('paint', '#25384a', [s * 0.1, 0.09, 0], [s * 0.09, 0.55, 0], 0.075, 0.09);
    oval(ink, s * 0.1, 0.07, 0.045, 0.18, 0.14, 0.27);
    q.tube('paint', coat, [s * 0.16, 0.91, 0], [s * 0.26, 0.71, 0.09], 0.09, 0.07);
    q.tube('paint', face, [s * 0.26, 0.71, 0.09], [s * 0.24, 0.89, 0.34], 0.065, 0.05);
    oval(face, s * 0.24, 0.9, 0.37, 0.15, 0.13, 0.15);
    oval(face, s * 0.32, 1.29, 0, 0.13, 0.17, 0.1);
  }
  q.tube('paint', coat, [0, 0.45, 0], [0, 0.98, 0], 0.21, 0.18);
  q.box('paint', ivory, 0, 0.47, 0.17, 0.23, 0.44, 0.055);
  for (const s of [-1, 1]) oval('#ad2620', 0.05 * s, 0.96, 0.19, 0.12, 0.09, 0.07);
  oval(hair, 0, 1.42, -0.08, 0.72, 0.73, 0.6);
  oval(face, 0, 1.34, 0.035, 0.68, 0.67, 0.61);
  for (const s of [-1, 1]) {
    oval(ivory, s * 0.127, 1.35, 0.307, 0.156, 0.196, 0.07);
    oval(ink, s * 0.116, 1.34, 0.337, 0.091, 0.145, 0.045);
    oval(ivory, s * 0.116 - 0.014, 1.38, 0.358, 0.03, 0.032, 0.014);
    oval(hair, s * 0.136, 1.485, 0.28, 0.139, 0.032, 0.034);
    oval('#f58265', s * 0.194, 1.232, 0.262, 0.083, 0.041, 0.008);
    q.tube('paint', ink, [0, 1.142, 0.287], [s * 0.097, 1.18, 0.289], 0.015, 0.009);
  }
  oval('#f9a26c', 0, 1.257, 0.346, 0.097, 0.08, 0.077);
  if (diner) {
    for (const [x, y] of [[-0.29, 1.53], [-0.18, 1.62], [0, 1.69], [0.18, 1.655], [0.29, 1.53]]) oval(hair, x, y, 0.14, 0.24, 0.24, 0.29);
    oval(hair, -0.23, 1.71, -0.16, 0.39, 0.37, 0.37);
    q.shape('paint', ivory, q.geo.soft, 0, 1.79, 0.01, 0.52, 0.14, 0.36);
    q.box('paint', coat, 0, 1.785, 0.19, 0.43, 0.028, 0.012);
  } else {
    oval(coat, 0, 1.64, 0, 0.78, 0.32, 0.75);
    oval(coat, 0, 1.555, 0.27, 0.63, 0.066, 0.42);
    oval('#ffd075', 0, 1.67, 0.365, 0.115, 0.115, 0.035);
  }
}

const DRAW = {
  aisleline(q) {
    q.box('paint', q.L.lineColour || '#efbb48', 0, 0.004, 0, 0.105, 0.006, 0.99);
    q.box('paint', q.L.lineColour || '#efbb48', 0, 0.004, -0.25, 0.26, 0.006, 0.055);
  },
  fieldcase(q) {
    const shell = tone(q, ['#6b7546', '#857855', '#474f37']);
    for (let i = 0; i < (q.r() < 0.5 ? 2 : 3); i++) {
      const y = i * 0.37;
      q.shape('paint', shell, q.geo.soft, 0, y + 0.18, 0, 0.91, 0.36, 0.72);
      q.box(...INK, 0, y + 0.25, 0, 0.92, 0.028, 0.73);
      for (const x of [-0.32, 0.32]) q.box(...q.L.metal, x, y + 0.16, 0.37, 0.07, 0.15, 0.03);
      q.panel('stencil', 'US-07', 0, y + 0.075, 0.365, 0.36, 0.12);
    }
  },
  kitrack(q) {
    const rail = ['paint', '#343d36'];
    for (const x of [-0.93, 0.93]) for (const z of [-0.34, 0.34]) q.box(...rail, x, 0, z, 0.069, 1.97, 0.075);
    for (const y of [0.11, 0.66, 1.21, 1.86]) q.box(...rail, 0, y, 0, 1.93, 0.07, 0.73);
    q.box('paint', '#dfa339', 0, 1.87, 0.368, 1.82, 0.049, 0.02);
    for (const x of [-0.59, 0, 0.59]) {
      const c = tone(q, ['#777e4c', '#ae9260', '#555937', '#505b4e']);
      for (const y of [0.18, 0.73]) {
        q.shape('paint', c, q.geo.soft, x, y + 0.2, 0, 0.55, 0.4, 0.62);
        q.box(...rail, x, y + 0.28, 0, 0.55, 0.035, 0.62);
        for (const s of [-1, 1]) {
          q.box('paint', '#e5d7ac', x, y + 0.105, s * 0.313, 0.22, 0.075, 0.012);
          if (!q.few) q.box(...rail, x + s * 0.18, y, 0, 0.04, 0.408, 0.63);
        }
      }
      q.shape('paint', c, q.geo.dome, x, 1.37, 0, 0.51, 0.59, 0.52);
      q.shape(...rail, q.geo.barrel, x, 1.34, 0, 0.54, 0.085, 0.54);
    }
  },
  opsdisplay(q) {
    q.box(...INK, 0, 0, -0.21, 4.94, 2.76, 0.48);
    q.panel('ops', q.name, 0, 0.55, 0.04, 4.72, 2.1);
    for (const x of [-1.85, -0.62, 0.62, 1.85]) {
      q.box(...q.L.metal, x, 0.09, 0.04, 1.15, 0.35, 0.04);
      for (let i = 0; i < 4; i++) q.box(...INK, x, 0.15 + i * 0.059, 0.07, 0.71, 0.028, 0.02);
      q.box('glow', '#78fadb', x - 0.45, 0.3, 0.075, 0.06, 0.04, 0.02);
    }
  },
  maptable(q) {
    q.box(...INK, 0, 0, 0, 2.24, 0.84, 1.2);
    q.box(...q.L.metal, 0, 0.74, 0, 2.93, 0.2, 1.92);
    q.box(...INK, 0, 0.94, 0, 2.9, 0.07, 1.89);
    q.panel('chart', 'sector', 0, 1.016, 0, 2.64, 1.65, true);
    for (const s of [-1, 1]) for (let i = 0; i < 8; i++)
      q.box('glow', i < 2 ? '#ec994d' : '#79fbe1', s * 1.385, 1.01, i * 0.105 - 0.37, 0.05, 0.015, 0.066);
  },
  silo(q) {
    // The tip projects out of a dark circular well, with a service gantry behind it.
    const steel = ['paint', '#56616a'], yellow = ['paint', '#f2ad31'], white = ['paint', '#e9e6db'];
    q.box(...steel, 0, 0, 0, 4.95, 0.16, 4.95);
    for (const [d, y, colour] of [[4.9, 0.17, '#292e34'], [4.55, 0.2, '#eca529'], [4.26, 0.23, '#111822']])
      q.shape('paint', colour, q.geo.barrel, 0, y, 0, d, 0.06, d);
    for (const [y, h, c] of [[0.25, 3.77, white], [0.29, 0.42, steel], [1.04, 0.24, INK], [3.08, 0.24, yellow], [3.86, 0.22, INK]])
      q.shape(...c, q.geo.barrel, 0, y + h / 2, 0, c === white ? 1.66 : 1.7, h, c === white ? 1.66 : 1.7);
    q.tube(...white, [0, 4.08, 0], [0, 4.7, 0], 0.83, 0.66);
    q.tube('paint', '#c6412c', [0, 4.7, 0], [0, 5.98, 0], 0.66, 0.04);
    q.panel('stencil', 'V-07', 0, 2.13, 0.84, 0.52, 0.19);
    for (const s of [-1, 1]) {
      q.box(...steel, s * 1.48, 0.16, -1.55, 0.24, 5.28, 0.24);
      for (const y of [1, 2.5, 4]) q.tube(...steel, [-s * 1.48, y, -1.55], [s * 1.48, y + 1.44, -1.55], 0.062, 0.062);
      q.box('glow', '#ff4018', s * 1.48, 5.45, -1.55, 0.16, 0.18, 0.16);
      for (const i of [-1, 0, 1]) q.box(...yellow, s * 2.39, 0.16, i * 2.38, 0.07, 0.96, 0.07);
      q.box(...yellow, 0, 0.16, s * 2.38, 0.07, 0.96, 0.07);
      for (const y of [0.64, 1.09]) {
        q.box(...yellow, s * 2.39, y, 0, 0.06, 0.065, 4.8);
        q.box(...yellow, 0, y, s * 2.38, 4.8, 0.065, 0.06);
      }
    }
    for (const y of [1, 2.5, 4, 5.31]) q.box(...steel, 0, y, -1.55, 3.24, 0.12, 0.82);
  },
  hospitalbed(q) {
    const enamel = ['paint', '#eef5f3'], teal = ['paint', '#277f85'];
    q.box(...q.L.metal, 0, 0.43, 0, 0.9, 0.12, 1.88);
    q.shape(...enamel, q.geo.soft, 0, 0.66, 0, 0.88, 0.23, 1.84);
    q.shape(...teal, q.geo.soft, 0, 0.77, 0.27, 0.89, 0.09, 1.26);
    q.shape(...enamel, q.geo.soft, 0, 0.84, -0.65, 0.68, 0.15, 0.4);
    for (const s of [-1, 1]) {
      q.box(...enamel, 0, 0.44, s * 0.94, 0.94, 0.55, 0.067);
      q.box(...teal, 0, 0.85, s * 0.98, 0.54, 0.07, 0.018);
      for (const z of [-0.73, 0.73]) {
        q.box(...q.L.metal, s * 0.36, 0.12, z, 0.067, 0.32, 0.067);
        q.shape(...INK, q.geo.wheel, s * 0.36, 0.1, z, 0.19, 0.19, 0.09);
      }
      for (const z of [-0.48, 0.42]) q.box(...enamel, 0.452 * s, 0.53, z, 0.04, 0.44, 0.04);
      q.box(...enamel, s * 0.452, 0.96, -0.03, 0.05, 0.055, 0.96);
    }
  },
  medcart(q) {
    q.box(...INK, 0, 0, 0, 0.58, 0.16, 0.42);
    q.box('paint', '#f1f3ed', 0, 0.16, 0, 0.73, 0.67, 0.56);
    for (let i = 0; i < 3; i++) {
      q.box('paint', '#267d83', 0, 0.22 + i * 0.19, 0.29, 0.63, 0.16, 0.04);
      q.box(...q.L.metal, 0, 0.32 + i * 0.19, 0.326, 0.36, 0.036, 0.045);
    }
    q.box(...INK, 0, 0.83, -0.08, 0.1, 0.23, 0.09);
    q.box(...INK, 0, 0.93, -0.08, 0.68, 0.48, 0.14);
    q.panel('monitor', 'pulse', 0, 0.975, 0, 0.61, 0.38);
  },
  dishes(q) {
    q.box('paint', '#306363', 0, 0.87, -0.469, 1, 1.34, 0.05);
    for (let i = 0; i < 4; i++) {
      const y = 0.9 + i * 0.32;
      q.box('paint', '#fbda93', 0, y, -0.35, 1, 0.045, 0.28);
      if (i === 1) for (const x of [-0.32, 0, 0.32]) {
        for (let n = 0; n < 4; n++) q.shape('paint', '#fff4d8', q.geo.barrel, x, y + 0.07 + n * 0.043, -0.32, 0.265, 0.035, 0.265);
      } else row(q, i === 2 ? [['mug', ['#ffeac6', '#e86845']]] : TINNED, y + 0.045, 0.93, -0.32, 0.26, 0.24);
    }
    q.box('paint', '#ac3323', 0, 2.18, -0.34, 1, 0.08, 0.32);
  },
  velvetrope(q) {
    for (const x of [-0.86, 0.86]) {
      q.shape('paint', '#f6b339', q.geo.barrel, x, 0.04, 0, 0.32, 0.08, 0.32);
      q.shape('paint', '#e6a231', q.geo.barrel, x, 0.44, 0, 0.068, 0.8, 0.068);
      q.shape('paint', '#ffbc45', q.geo.ball, x, 0.88, 0, 0.18, 0.18, 0.18);
    }
    const at = n => [n * 0.215, 0.5 + n * n * 0.016, 0];
    for (let n = -4; n < 4; n++) q.tube('paint', '#a5182a', at(n), at(n + 1), 0.05, 0.05);
  },
  moviescreen(q) {
    q.box(...INK, 0, 0.29, -0.29, 4.42, 2.22, 0.23);
    q.panel('screen', true, 0, 0.36, -0.16, 4.2, 2.1);
    for (const side of [-1, 1]) for (let i = 0; i < 4; i++)
      q.shape('paint', i % 2 ? '#871a2c' : '#c73236', q.geo.barrel, side * (2.13 + 0.1 * i), 1.3, -0.1, 0.16, 2.6, 0.32);
    q.box('paint', '#eba538', 0, 0.18, -0.18, 5, 0.1, 0.49);
    q.box(...INK, 0, 0, -0.17, 5, 0.18, 0.48);
  },
  cinemaseat(q) {
    q.box(...INK, 0, 0, 0, 0.57, 0.36, 0.46);
    q.shape('paint', '#bf2631', q.geo.soft, 0, 0.42, 0.04, 0.75, 0.21, 0.62);
    q.shape('paint', '#9c1422', q.geo.soft, 0, 0.69, -0.31, 0.84, 0.87, 0.18);
    for (const x of [-0.4, 0.4]) q.box(...q.L.dark, x, 0.4, 0, 0.09, 0.2, 0.65);
  },
  // Tables and seats
  table(q) {
    const { L } = q;
    if (L.style === 'rustic') { q.box(...L.wood, 0, 0.56, 0, 0.86, 0.07, 0.86); legs(q, L.dark, 0.78, 0.78, 0.56); q.shape('paint', '#f0e4c0', q.geo.barrel, 0.12, 0.69, 0.1, 0.05, 0.12, 0.05); }
    else { q.shape(...(L.style === 'future' ? L.stone : L.wood), q.geo.barrel, 0, 0.6, 0, 0.88, 0.05, 0.88); q.shape(...L.dark, q.geo.barrel, 0, 0.29, 0, 0.09, 0.58, 0.09); q.shape(...L.dark, q.geo.barrel, 0, 0.02, 0, 0.5, 0.04, 0.5); if (L.strip) q.shape('glow', L.strip, q.geo.barrel, 0, 0.57, 0, 0.9, 0.015, 0.9); }
  },
  longtable(q) { const { L } = q; q.box(...L.wood, 0, 0.56, 0, 1.86, 0.07, 0.8); legs(q, L.dark, 1.7, 0.66, 0.56); },
  lowtable(q) { const { L } = q; q.box(...L.dark, 0, 0.27, 0, 1.6, 0.06, 0.8); legs(q, L.dark, 1.5, 0.7, 0.27, 0.08); q.shape('paint', '#5c7c74', q.geo.barrel, 0.2, 0.38, 0, 0.16, 0.12, 0.16); q.shape('paint', '#e8e0cc', q.geo.barrel, -0.2, 0.36, 0.1, 0.09, 0.07, 0.09); },
  meeting(q) { const { L } = q; q.box(...L.wood, 0, 0.58, 0, 3.6, 0.07, 1.3); for (const x of [-1.3, 0, 1.3]) q.box(...L.dark, x, 0, 0, 0.12, 0.58, 0.8); for (let i = 0; i < 5; i++) q.box('paint', '#f4f0e4', -1.4 + i * 0.7, 0.65, q.r() * 0.6 - 0.3, 0.2, 0.01, 0.28); if (L.strip) q.box('glow', L.strip, 0, 0.6, 0, 3.64, 0.02, 1.34); },
  chair(q) {
    const { L } = q, c = q.level.kind === 'office' ? '#2c3440' : L.cloth[0];
    if (L.style === 'future') { q.shape(...L.stone, q.geo.barrel, 0, 0.36, 0, 0.5, 0.07, 0.5); q.shape(...L.dark, q.geo.barrel, 0, 0.17, 0, 0.08, 0.34, 0.08); q.box(...L.stone, 0, 0.42, -0.2, 0.44, 0.42, 0.06); q.box('glow', L.strip || '#5ff0ff', 0, 0.8, -0.2, 0.44, 0.02, 0.07); return; }
    const padded = L.style !== 'rustic';
    q.box(...(padded ? ['paint', c] : L.wood), 0, 0.33, 0, 0.46, 0.06, 0.46); legs(q, padded ? L.dark : L.wood, 0.44, 0.44, 0.33, 0.05);
    for (const x of [-0.19, 0.19]) q.box(...(padded ? L.dark : L.wood), x, 0.38, -0.2, 0.05, 0.46, 0.05);
    if (padded) q.box('paint', c, 0, 0.52, -0.2, 0.42, 0.3, 0.05); else for (const y of [0.52, 0.7]) q.box(...L.wood, 0, y, -0.2, 0.36, 0.09, 0.04);
  },
  stool(q) {
    const { L } = q;
    if (L.accent) {
      for (const [y, w, h, c] of [[0.035, 0.49, 0.07, '#56626c'], [0.085, 0.36, 0.04, '#e4eeeb'], [0.32, 0.115, 0.48, '#b3cbcf'], [0.55, 0.53, 0.105, '#c3d8d6'], [0.65, 0.51, 0.13, L.cloth[0]]])
        q.shape('paint', c, q.geo.barrel, 0, y, 0, w, h, w);
      q.shape(...L.metal, q.geo.hoop, 0, 0.23, 0, 0.42, 0.42, 0.42);
      return;
    }
    const metal = ['mid', 'plain', 'future'].includes(L.style); q.shape(...(metal ? ['paint', L.cloth[0]] : L.wood), q.geo.barrel, 0, 0.58, 0, 0.4, 0.08, 0.4); if (metal) { q.shape(...L.metal, q.geo.barrel, 0, 0.28, 0, 0.07, 0.56, 0.07); q.shape(...L.metal, q.geo.barrel, 0, 0.02, 0, 0.36, 0.04, 0.36); } else legs(q, L.dark, 0.32, 0.32, 0.55, 0.05); },
  bench(q) { const { L } = q; q.box(...L.wood, 0, 0.34, 0, 1.8, 0.06, 0.36); for (const x of [-0.75, 0.75]) q.box(...L.dark, x, 0, 0, 0.08, 0.34, 0.32); },
  booth(q) { const { L } = q, c = L.cloth[0]; q.box(...L.dark, 0, 0, 0, 1.9, 0.2, 0.6); q.box('paint', c, 0, 0.2, 0.06, 1.88, 0.18, 0.62); q.box('paint', c, 0, 0.38, -0.32, 1.88, 0.62, 0.18); for (const x of [-0.6, 0, 0.6]) q.box('paint', '#f4ece0', x, 0.4, -0.22, 0.05, 0.56, 0.02); q.box(...L.metal, 0, 1, -0.32, 1.92, 0.04, 0.2); },
  sofa(q) { const { L } = q, c = tone(q, L.cloth); q.box('paint', c, 0, 0.08, 0.02, 1.86, 0.28, 0.76); q.box('paint', c, 0, 0.36, -0.29, 1.86, 0.38, 0.2); for (const x of [-0.86, 0.86]) q.box(...(L.style === 'classic' || L.style === 'rustic' ? L.dark : ['paint', c]), x, 0.08, 0.02, 0.16, 0.48, 0.78); for (const x of [-0.39, 0.39]) q.box('paint', shade(c, 1.18), x, 0.36, 0.08, 0.74, 0.09, 0.6); },
  armchair(q) { const { L } = q, c = tone(q, L.cloth); q.box('paint', c, 0, 0.08, 0.02, 0.8, 0.28, 0.74); q.box('paint', c, 0, 0.36, -0.28, 0.8, 0.5, 0.18); for (const x of [-0.36, 0.36]) q.box('paint', c, x, 0.36, 0.04, 0.12, 0.2, 0.68); q.box('paint', shade(c, 1.18), 0, 0.36, 0.08, 0.58, 0.08, 0.56); },
  cushion(q) { q.box('paint', tone(q, q.L.cloth), 0, 0, 0, 0.56, 0.09, 0.56); },

  // Other makes of seat, bed, desk and rack. Each fills the squares of the plain one it stands in for (MAKES in interior.js)
  couch(q) { // deep and soft; buttoned leather in older places
    const { L } = q, old = L.style === 'classic' || L.style === 'rustic', c = tone(q, old ? HIDE : L.cloth), hi = shade(c, 1.16);
    if (L.style === 'mid') for (const x of [-0.82, 0.82]) for (const z of [-0.32, 0.34]) q.tube(...L.wood, [x * 1.05, 0, z * 1.1], [x, 0.16, z], 0.02, 0.035); else for (const x of [-0.84, 0.84]) for (const z of [-0.32, 0.34]) q.box(...L.dark, x, 0, z, 0.1, 0.12, 0.1);
    q.box('paint', shade(c, 0.82), 0, 0.12, 0.02, 1.86, 0.16, 0.8); soft(q, c, 0, 0.26, -0.34, 1.8, old ? 0.44 : 0.52, 0.2); if (L.strip) q.box('glow', L.strip, 0, 0.09, 0.02, 1.8, 0.03, 0.76);
    for (const s of [-1, 1]) { q.box('paint', c, s * 0.86, 0.14, 0.02, 0.18, old ? 0.36 : 0.28, 0.8); if (old && !q.few) q.shape('paint', hi, q.geo.disc, s * 0.87, 0.52, 0.02, 0.24, 0.24, 0.84); else soft(q, c, s * 0.86, 0.4, 0.02, 0.22, 0.17, 0.82); }
    for (const x of [-0.51, 0, 0.51]) { soft(q, hi, x, 0.26, 0.09, 0.51, 0.18, 0.66); if (!old) soft(q, hi, x, 0.42, -0.2, 0.5, 0.36, 0.17); else if (!q.few) for (const y of [0.5, 0.62]) for (const a of [-0.13, 0.13]) q.box('paint', shade(c, 0.6), x + a, y, -0.236, 0.03, 0.03, 0.012); }
    if (old && !q.few) q.tube('paint', hi, [-0.9, 0.7, -0.34], [0.9, 0.7, -0.34], 0.12, 0.12);
    const d = tone(q, L.cloth.filter(v => v !== c)); for (const s of q.r() < 0.6 ? [-1, 1] : [1]) soft(q, d, s * 0.6, 0.44, -0.06, 0.32, 0.28, 0.14);
  },
  recliner(q) { // tipped back, its footrest out
    const { L } = q, c = tone(q, [...L.cloth, ...HIDE.slice(0, 2)]), hi = shade(c, 1.15);
    q.box(...L.dark, 0, 0, -0.04, 0.6, 0.1, 0.6); q.box('paint', shade(c, 0.85), 0, 0.1, -0.02, 0.66, 0.18, 0.7); soft(q, hi, 0, 0.24, 0.02, 0.54, 0.18, 0.62);
    soft(q, c, 0, 0.3, -0.34, 0.7, 0.4, 0.24); soft(q, hi, 0, 0.64, -0.4, 0.68, 0.34, 0.24); soft(q, shade(c, 1.24), 0, 0.84, -0.33, 0.5, 0.17, 0.16);
    for (const s of [-1, 1]) { q.box('paint', c, s * 0.37, 0.1, -0.03, 0.17, 0.32, 0.72); soft(q, hi, s * 0.37, 0.4, -0.03, 0.21, 0.13, 0.76); }
    soft(q, hi, 0, 0.2, 0.46, 0.54, 0.13, 0.24); q.tube(...L.metal, [0.47, 0.24, 0.12], [0.49, 0.4, 0.22], 0.018, 0.024); if (L.strip) q.box('glow', L.strip, 0, 0.1, 0.335, 0.6, 0.02, 0.01);
  },
  wingchair(q) {
    const { L } = q, c = tone(q, L.cloth), hi = shade(c, 1.15), leg = L.style === 'plain' || L.style === 'mid' ? L.wood : L.dark;
    for (const x of [-0.3, 0.3]) for (const z of [-0.28, 0.32]) q.tube(...leg, [x * 1.1, 0, z * 1.1], [x, 0.18, z], 0.02, 0.036);
    q.box('paint', shade(c, 0.85), 0, 0.16, 0.02, 0.72, 0.13, 0.7); soft(q, hi, 0, 0.27, 0.06, 0.54, 0.16, 0.62); soft(q, c, 0, 0.28, -0.33, 0.74, 0.88, 0.18); soft(q, hi, 0, 0.42, -0.23, 0.5, 0.6, 0.1);
    for (const s of [-1, 1]) { q.box('paint', c, s * 0.34, 0.26, 0.02, 0.1, 0.22, 0.62); soft(q, hi, s * 0.35, 0.46, 0.04, 0.17, 0.12, 0.66); soft(q, c, s * 0.36, 0.56, -0.2, 0.1, 0.54, 0.3); }
    soft(q, tone(q, L.cloth.filter(v => v !== c)), 0.02, 0.42, -0.1, 0.34, 0.26, 0.13);
  },
  canopybed(q) { // four posts and tied-back curtains. No roof, or it would hide the bed from above
    const { L } = q, c = tone(q, L.cloth), H = 1.76; made(q, 1.6, c, 0.28); q.box(...L.dark, 0, 0.1, 0, 1.72, 0.22, 1.86); q.box(...L.wood, 0, 0.3, -0.9, 1.6, 0.76, 0.07); q.box(...L.dark, 0, 1.04, -0.9, 1.68, 0.09, 0.1);
    for (const x of [-0.85, 0.85]) for (const z of [-0.9, 0.9]) { q.box(...L.dark, x, 0, z, 0.12, 0.42, 0.12); q.tube(...L.dark, [x, 0.4, z], [x, H, z], 0.045, 0.034); if (!q.few) q.shape(...L.wood, q.geo.ball, x, H + 0.05, z, 0.11, 0.13, 0.11); q.tube('paint', c, [x * 0.97, 0.5, z * 0.95], [x * 0.97, 1, z * 0.95], 0.1, 0.05); q.tube('paint', shade(c, 1.12), [x * 0.97, 1, z * 0.95], [x * 0.97, H - 0.03, z * 0.95], 0.05, 0.1); }
    for (const s of [-1, 1]) { q.box(...L.dark, 0, H - 0.05, s * 0.9, 1.7, 0.06, 0.06); q.box(...L.dark, s * 0.85, H - 0.05, 0, 0.06, 0.06, 1.8); }
  },
  platformbed(q) { // low and wide, with a padded headboard
    const { L } = q, c = tone(q, L.cloth); q.box(...L.dark, 0, 0, 0, 1.6, 0.1, 1.7); q.box(...L.wood, 0, 0.1, 0, 1.94, 0.09, 1.9); if (L.strip) q.box('glow', L.strip, 0, 0.07, 0, 1.8, 0.02, 1.8);
    for (const x of [-0.65, 0, 0.65]) soft(q, shade(c, 0.8), x, 0.16, -0.92, 0.64, 0.74, 0.14); made(q, 1.62, c, 0.18);
  },
  ironbed(q) { barred(q, 0.78); }, brassbed(q) { barred(q, 1.6); },
  nightstand(q) { // and its lamp, which gives light (LIGHTS in view.js)
    const { L } = q, m = L.style === 'future' ? L.stone : L.wood; q.box(...m, 0, 0.08, -0.16, 0.56, 0.4, 0.46); q.box(...L.dark, 0, 0.48, -0.16, 0.62, 0.035, 0.52); for (const x of [-0.23, 0.23]) for (const z of [-0.34, 0.02]) q.box(...L.dark, x, 0, z, 0.05, 0.1, 0.05);
    for (const y of [0.12, 0.3]) { q.box(...L.dark, 0, y, 0.073, 0.48, 0.155, 0.008); q.box(...m, 0, y + 0.01, 0.08, 0.46, 0.135, 0.012); q.box(...L.metal, 0, y + 0.07, 0.095, 0.12, 0.02, 0.02); }
    const x = q.r() < 0.5 ? -0.11 : 0.11; if (L.strip) { q.shape('glow', q.glow, q.geo.ball, x, 0.65, -0.2, 0.24, 0.24, 0.24); } else { q.shape('paint', tone(q, ['#d8d0c0', ...L.cloth]), q.geo.ball, x, 0.6, -0.2, 0.17, 0.2, 0.17); q.box(...L.metal, x, 0.68, -0.2, 0.025, 0.08, 0.025); q.tube('glow', '#ffe6b8', [x, 0.74, -0.2], [x, 0.96, -0.2], 0.16, 0.1); }
    if (q.r() < 0.7) { q.box('paint', tone(q, SPINES), -x * 1.1, 0.515, -0.1, 0.17, 0.035, 0.23); q.box('paint', tone(q, SPINES), -x * 1.05, 0.55, -0.1, 0.15, 0.03, 0.2); } else cup(q, -x, 0.515, -0.08);
  },
  dresser(q) { // drawers under a mirror; a television in a hotel that has them
    const { L } = q, m = L.style === 'future' ? L.stone : L.wood, tv = q.level.kind === 'hotel' && ['modern', 'nineties', 'fifties', 'seventies', 'future'].includes(q.era); q.box(...m, 0, 0.06, -0.12, 1.78, 0.6, 0.6); q.box(...L.dark, 0, 0.66, -0.12, 1.86, 0.045, 0.66); q.box(...L.dark, 0, 0, -0.14, 1.66, 0.08, 0.5);
    for (const x of [-0.44, 0.44]) for (const y of [0.1, 0.285, 0.47]) { q.box(...L.dark, x, y, 0.182, 0.84, 0.17, 0.008); q.box(...m, x, y + 0.008, 0.19, 0.81, 0.15, 0.014); for (const a of [-0.2, 0.2]) q.box(...L.metal, x + a, y + 0.075, 0.205, 0.08, 0.022, 0.022); }
    if (tv && q.era !== 'modern' && q.era !== 'future') { q.box('paint', MID.includes(q.era) ? '#7c4c34' : '#34363a', -0.3, 0.705, -0.16, 0.6, 0.48, 0.44); q.box('glow', '#6c94a8', -0.34, 0.775, 0.063, 0.42, 0.33, 0.01); q.box(...L.metal, -0.06, 0.78, 0.065, 0.06, 0.28, 0.01); }
    else if (tv) { q.box(...INK, -0.2, 0.705, -0.2, 0.3, 0.05, 0.16); q.box(...INK, -0.2, 0.76, -0.22, 1.06, 0.6, 0.04); q.box('glow', '#7cacd0', -0.2, 0.785, -0.195, 1, 0.55, 0.008); }
    else { q.box(...L.dark, 0, 0.7, -0.38, 0.96, 0.72, 0.05); q.box('glass', '#c8dce4', 0, 0.75, -0.352, 0.86, 0.62, 0.008); }
    const y = 0.705; q.tube('paint', tone(q, L.cloth), [0.62, y, -0.16], [0.62, y + 0.2, -0.16], 0.05, 0.08); sprig(q, 0.62, y + 0.19, -0.16, 0.24);
    q.box('paint', tone(q, SPINES), 0.3, y, 0.02, 0.24, 0.09, 0.17); q.good('bottle', -0.76, y, 0, { tint: tone(q, GLASSY), size: 0.7 });
  },
  cubicle(q) { // you sit on the -z side, screened in cloth on the other three
    const { L } = q, cloth = L.strip ? ['paint', '#c8d4e0'] : ['paint', tone(q, ['#7c8ca0', '#8c9488', '#9c8c80'])], h = 1.16, y = 0.61;
    q.box(...cloth, 0, 0.06, 0.45, 1.94, h - 0.08, 0.06); q.box(...L.metal, 0, h - 0.02, 0.45, 1.98, 0.04, 0.08); for (const s of [-1, 1]) { q.box(...cloth, s * 0.96, 0.06, 0.03, 0.06, h - 0.08, 0.82); q.box(...L.metal, s * 0.96, h - 0.02, 0.03, 0.08, 0.04, 0.86); q.box(...L.metal, s * 0.96, 0, -0.4, 0.08, h, 0.05); }
    q.box(...L.wood, 0, 0.56, 0.05, 1.86, 0.05, 0.74); q.box(...L.metal, 0.66, 0, 0.08, 0.42, 0.55, 0.6); for (let i = 0; i < 3; i++) q.box(...INK, 0.66, 0.14 + i * 0.17, -0.225, 0.2, 0.025, 0.02);
    q.box(...L.metal, 0, 0.94, 0.3, 1.84, 0.03, 0.24); books(q, 0.97, -0.86, -0.3, 0.3, -0.18); for (let i = 0; i < 3; i++) q.box('paint', tone(q, ['#c8b898', '#5c7c9c', '#9c5c4c']), 0.1 + i * 0.28, 0.97, 0.3, 0.24, 0.15, 0.2); // a shelf of binders and boxes
    screenOn(q, -0.12, y, 0.14); q.box('paint', '#f4f0e4', -0.62, y, 0, 0.24, 0.04, 0.3); cup(q, 0.42, y, 0.02);
    for (const s of [-1, 1]) for (let i = 0; i < (q.few ? 1 : 4); i++) q.box('paint', tone(q, ['#f8e070', '#f4f0e4', '#f0a0a8', '#a0d0e8']), s * 0.923, 0.66 + q.r() * 0.16, -0.24 + i * 0.13, 0.008, 0.1, 0.1); // notes
  },
  standdesk(q) { // on lifting legs; some have been left up
    const { L } = q, up = q.r() < 0.3, y = up ? 0.88 : 0.6, m = L.strip ? L.stone : L.wood; for (const s of [-1, 1]) { q.box(...L.metal, s * 0.68, 0, 0, 0.1, 0.04, 0.76); q.box(...L.metal, s * 0.68, 0.04, 0, 0.1, y * 0.6, 0.1); q.box('paint', '#e4e6e8', s * 0.68, y * 0.55, 0, 0.07, y * 0.45, 0.07); }
    q.box(...L.metal, 0, y - 0.09, 0, 1.4, 0.05, 0.06); q.box(...m, 0, y - 0.04, 0, 1.84, 0.045, 0.8); q.box(...INK, 0.8, y - 0.06, -0.38, 0.12, 0.02, 0.04);
    q.box(...INK, 0, y, 0.26, 0.2, 0.02, 0.16); q.box(...INK, 0, y, 0.28, 0.04, 0.3, 0.04); for (const s of [-1, 1]) { q.box(...INK, s * 0.31, y + 0.13, 0.22, 0.58, 0.34, 0.03); q.box('glow', L.strip ? '#5ff0ff' : s > 0 ? '#88b8d8' : '#dce8ec', s * 0.31, y + 0.15, 0.2, 0.54, 0.3, 0.008); }
    q.box('paint', '#d8dce0', -0.02, y, -0.14, 0.42, 0.018, 0.14); q.box('paint', '#d8dce0', 0.28, y, -0.13, 0.07, 0.025, 0.1); cup(q, -0.42, y, -0.1); q.box('paint', tone(q, SPINES), 0.64, y, -0.1, 0.2, 0.025, 0.28);
    if (!q.few) { q.shape('paint', '#e8e4dc', q.geo.barrel, -0.74, y + 0.06, 0.1, 0.14, 0.12, 0.14); sprig(q, -0.74, y + 0.11, 0.1, 0.18); }
  },
  execdesk(q) { // panelled to the floor, for whoever runs the place
    const { L } = q, new_ = L.style === 'plain' || L.style === 'future', y = 0.66; q.box(...(new_ ? L.dark : L.wood), 0, 0.59, 0, 1.96, 0.07, 0.9); q.box(...L.dark, 0, 0, 0.3, 1.8, 0.59, 0.08);
    for (const s of [-1, 1]) { q.box(...(new_ ? L.dark : L.wood), s * 0.7, 0, 0, 0.44, 0.59, 0.74); for (const h of [0.08, 0.32]) { q.box(...L.dark, s * 0.7, h, -0.375, 0.36, 0.2, 0.01); q.box(...L.metal, s * 0.7, h + 0.1, -0.39, 0.12, 0.025, 0.02); } }
    for (const x of [-0.6, 0, 0.6]) { q.box(...L.dark, x, 0.08, 0.375, 0.54, 0.44, 0.012); q.box(...L.wood, x, 0.12, 0.385, 0.46, 0.36, 0.016); }
    if (L.strip) q.box('glow', L.strip, 0, 0.565, 0.4, 1.84, 0.02, 0.02); q.box('paint', new_ ? '#24262a' : '#24483c', 0, y, -0.18, 0.72, 0.008, 0.42); q.box('paint', '#f4f0e4', -0.04, y + 0.008, -0.18, 0.26, 0.012, 0.32); q.box(...L.metal, 0, y, 0.3, 0.4, 0.07, 0.03);
    if (new_ || q.era === 'nineties') { q.box('paint', '#c4c8cc', 0.34, y, -0.05, 0.36, 0.02, 0.26); q.box('paint', '#c4c8cc', 0.34, y + 0.02, 0.08, 0.36, 0.25, 0.02); q.box('glow', '#88b8d8', 0.34, y + 0.035, 0.066, 0.33, 0.21, 0.008); }
    else { q.box('paint', '#2c2c30', 0.52, y, 0.06, 0.22, 0.09, 0.2); if (['fifties', 'seventies', 'victorian'].includes(q.era)) q.tube('paint', '#2c2c30', [0.4, y + 0.13, 0.06], [0.64, y + 0.13, 0.06], 0.035, 0.035); }
    q.shape('paint', '#c8a040', q.geo.barrel, -0.64, y + 0.015, 0.06, 0.18, 0.03, 0.14); q.box('paint', '#c8a040', -0.64, y + 0.02, 0.06, 0.025, 0.24, 0.025); if (L.fitting !== 'candles') q.tube('glow', '#58b080', [-0.78, y + 0.27, 0.04], [-0.5, y + 0.27, 0.04], 0.06, 0.06); // a banker's lamp
    books(q, y, -0.9, -0.76, -0.18, -0.2);
  },
  serverrack(q) { // lit up at the front, wired up at the back. In the 1950s, a tape drive
    const { L } = q, w = 0.9, H = 1.84;
    if (MID.includes(q.era)) { q.box('paint', '#c8d0cc', 0, 0, 0, w, 1.74, 0.84); q.box('paint', '#5c7068', 0, 0.86, 0.425, 0.78, 0.8, 0.01); for (const s of [-1, 1]) { q.shape('paint', '#34302c', q.geo.wheel, s * 0.19, 1.4, 0.45, 0.34, 0.34, 0.03); q.shape('paint', '#e8ecec', q.geo.wheel, s * 0.19, 1.4, 0.47, 0.13, 0.13, 0.02); } for (let i = 0; i < 10; i++) q.box('glow', tone(q, ['#ffb84c', '#ff6a3c', '#5cd88c', '#4c4438']), -0.31 + (i % 5) * 0.155, 1.02 + (i / 5 | 0) * 0.09, 0.435, 0.05, 0.04, 0.012); q.box(...L.metal, 0, 0.12, 0.43, 0.74, 0.6, 0.02); q.box('paint', '#34302c', 0, 1.74, 0, w, 0.04, 0.84); return; }
    q.box(...INK, 0, 0, 0, w, H, 0.84); for (const s of [-1, 1]) q.box('paint', '#3c4048', s * 0.42, 0.04, 0.425, 0.05, H - 0.08, 0.05); q.box('paint', '#3c4048', 0, H - 0.05, 0.425, w, 0.05, 0.05);
    for (let y = 0.1; y < H - 0.16;) { // boxes of one, two or three units
      const n = q.few ? 3 : 1 + Math.floor(q.r() * 3), h = Math.min(n * 0.085, H - 0.1 - y), c = tone(q, ['#54585f', '#6c7078', '#40444c', '#8c9098']); q.box('paint', c, 0, y, 0.43, 0.76, h - 0.015, 0.03);
      if (q.r() < 0.85) { const lamp = tone(q, ['#4cf08c', '#4cf08c', '#5cb8ff', '#ffb84c']); if (!q.few) q.box('paint', '#1c1e22', -0.1, y + 0.015, 0.446, 0.42, h - 0.045, 0.006); q.box('glow', lamp, 0.3, y + h * 0.35, 0.448, 0.05, 0.025, 0.008); if (!q.few) for (let i = 0; i < 4; i++) if (q.r() < 0.6) q.box('glow', lamp, 0.15 + i * 0.03, y + h * 0.35, 0.448, 0.014, 0.025, 0.008); }
      y += h;
    }
    q.box('glow', L.strip || '#5cb8ff', 0, H - 0.035, 0.453, 0.6, 0.016, 0.006);
    if (!q.few) for (const [x, c] of [[-0.3, '#2c6ca8'], [-0.22, '#e0a828'], [0.24, '#c83c2c'], [0.31, '#3c8c4c']]) q.tube('paint', c, [x, 0.06, -0.44], [x * 0.9, H - 0.1, -0.44], 0.028, 0.022); q.box('paint', '#3c4048', 0, H, 0, 0.5, 0.05, 0.6);
  },

  // Clothes, as masses on rails and in piles, never one garment at a time
  clothesrack(q) {
    const { L } = q, m = ['rustic', 'asian'].includes(L.style) ? L.wood : L.metal, y = 1.24; for (const s of [-1, 1]) { q.box(...m, s * 0.93, 0, 0, 0.05, y + 0.06, 0.05); q.box(...m, s * 0.93, 0, 0, 0.06, 0.05, 0.62); }
    q.box(...m, 0, 0.12, 0, 1.84, 0.04, 0.04); rail(q, m, y, 1.76, 0, 0.92, 0.46); if (L.strip) q.box('glow', L.strip, 0, y + 0.05, 0, 1.86, 0.02, 0.04);
    if (q.r() < 0.5) for (const s of [-1, 1]) { q.box('paint', tone(q, ['#c83c2c', '#2c6ca8', '#e0a828']), s * 0.93, y + 0.02, 0, 0.03, 0.16, 0.24); }
  },
  roundrack(q) {
    const { L } = q, y = 1.18, n = q.few ? 9 : 18, m = L.style === 'rustic' ? L.dark : L.metal; q.box(...m, 0, 0, 0, 0.05, y + 0.1, 0.05); for (const a of [0, 1.57]) q.tube(...m, [-Math.cos(a) * 0.36, 0.03, -Math.sin(a) * 0.36], [Math.cos(a) * 0.36, 0.03, Math.sin(a) * 0.36], 0.025, 0.025);
    q.shape(...m, q.geo.hoop, 0, y, 0, 0.72, 0.4, 0.72); let c, left = 0, h;
    for (let i = 0; i < n; i++) { if (left-- < 1) { c = tone(q, garb(q)); left = 2 + q.r() * 4 | 0; h = 0.62 + q.r() * 0.2; } const a = i / n * Math.PI * 2, x = Math.cos(a), z = Math.sin(a), t = q.few ? 0.13 : 0.075; q.tube('paint', shade(c, 0.92 + q.r() * 0.16), [x * 0.37, y - h, z * 0.37], [x * 0.35, y - 0.02, z * 0.35], t * 1.25, t * 0.8); }
    q.box('paint', '#f4f0e4', 0, y + 0.08, 0, 0.3, 0.16, 0.02); q.box('paint', tone(q, ['#c83c2c', '#2c6ca8', '#3c8c4c']), 0, y + 0.11, 0, 0.24, 0.07, 0.03);
  },
  foldtable(q) {
    const { L } = q; q.box(...L.wood, 0, 0.5, 0, 0.98, 0.06, 0.98); legs(q, L.dark, 0.9, 0.9, 0.5, 0.07); q.box(...L.wood, 0, 0.16, 0, 0.86, 0.04, 0.86); for (const x of [-0.22, 0.22]) for (const z of [-0.2, 0.2]) pile(q, x, 0.2, z, 0.36, 2);
    for (const x of [-0.31, 0, 0.31]) for (const z of [-0.31, 0, 0.31]) if (x || z) pile(q, x, 0.56, z, 0.27, 2 + q.r() * 4 | 0); q.box(...L.metal, 0, 0.56, 0, 0.03, 0.3, 0.03); q.box('paint', '#f4f0e4', 0, 0.84, 0, 0.26, 0.18, 0.02);
  },
  clotheswall(q) { // a whole bay: two rails, or shirts facing you over shelves of folded things. Stocked on both sides when it stands free
    const { L } = q, w = 1.88, H = 1.9, open = !q.walled, back = L.style === 'plain' ? ['paint', '#dcd8d0'] : L.wood, shelf = L.style === 'plain' ? L.wood : L.dark; frame(q, L.dark, w, H, 0.5, 0.05); q.box(...back, 0, 0, open ? 0 : -0.23, w, H, 0.03); q.box(...L.dark, 0, H, 0, w + 0.04, 0.05, 0.54);
    if (L.strip) for (const z of open ? [0.26, -0.26] : [0.26]) q.box('glow', L.strip, 0, H - 0.03, z, w, 0.02, 0.01);
    for (const z of open ? [0.14, -0.14] : [0.02]) {
      const s = z < 0 ? -1 : 1, deep = open ? 0.24 : 0.4; q.box(...shelf, 0, 0.06, z, w - 0.08, 0.04, deep);
      if (q.r() < 0.5) { rail(q, L.metal, 1.72, w - 0.14, z, 0.74, deep); rail(q, L.metal, 0.86, w - 0.14, z, 0.66, deep); }
      else { for (const y of [0.1, 0.4, 0.7]) { if (y > 0.1) q.box(...shelf, 0, y - 0.03, z, w - 0.08, 0.03, deep); for (let i = 0; i < 5; i++) if (q.r() < 0.9) pile(q, -0.7 + i * 0.35, y, z, open ? 0.23 : 0.29, 2 + q.r() * 3 | 0); } q.box(...shelf, 0, 0.97, z, w - 0.08, 0.03, deep); q.box(...L.metal, 0, 1.72, z, w - 0.08, 0.025, 0.025); for (let i = 0; i < 4; i++) shirt(q, -0.66 + i * 0.44, 1.12, z + s * 0.05); }
    }
  },
  fittingroom(q) { // the curtain is half drawn
    const { L } = q, H = 1.94, c = tone(q, L.cloth); for (const s of [-1, 1]) q.box(...L.wood, s * 0.47, 0, 0, 0.05, H, 0.96); q.box(...L.wood, 0, 0, -0.46, 0.94, H, 0.04); q.box(...L.dark, 0, H, 0.44, 1, 0.1, 0.08); q.box(...L.dark, 0, 0, 0, 0.9, 0.02, 0.9);
    q.box(...L.dark, 0.08, 0.3, -0.435, 0.5, 1.42, 0.02); q.box('glass', '#c8dce4', 0.08, 0.34, -0.42, 0.42, 1.34, 0.01); q.box(...L.wood, 0, 0.36, -0.32, 0.86, 0.05, 0.2); q.tube(...L.metal, [-0.46, H - 0.08, 0.42], [0.46, H - 0.08, 0.42], 0.016, 0.016);
    for (let i = 0; i < 5; i++) { const x = -0.39 + i * 0.115; q.tube('paint', shade(c, i % 2 ? 0.92 : 1.1), [x, 0.1, 0.42], [x, H - 0.09, 0.42], 0.074, 0.062); }
  },

  // Bigger science
  hazdrum(q) {
    const c = q.L.strip ? '#e8eef4' : '#e0b428'; for (const [x, z, h] of [[-0.23, -0.2, 0.74], [0.24, -0.14, 0.74], [-0.02, 0.24, 0.74]]) { q.shape('paint', c, q.geo.barrel, x, h / 2, z, 0.42, h, 0.42); for (const y of q.few ? [0.72] : [0.26, 0.5, 0.72]) q.shape('paint', shade(c, 0.78), q.geo.barrel, x, y, z, 0.445, 0.03, 0.445); q.shape('paint', '#24262a', q.geo.barrel, x, 0.38, z, 0.432, 0.15, 0.432); q.box('paint', '#f4e070', x, 0.32, z + 0.212, 0.15, 0.13, 0.01); q.shape('paint', '#24262a', q.geo.cone, x, 0.385, z + 0.216, 0.1, 0.09, 0.012); }
    if (q.r() < 0.5) q.shape('glow', '#70e850', q.geo.barrel, 0.3, 0.012, 0.32, 0.36, 0.012, 0.26);
  },
  teslacoil(q) {
    const { L } = q, copper = ['paint', '#c07840']; q.box(...L.dark, 0, 0, 0, 0.9, 0.16, 0.9); for (const a of [0.78, 2.36, 3.93, 5.5]) q.tube(...L.metal, [Math.cos(a) * 0.4, 0.16, Math.sin(a) * 0.4], [Math.cos(a) * 0.36, 0.46, Math.sin(a) * 0.36], 0.02, 0.02);
    for (let i = 0; i < 4; i++) q.shape(...copper, q.geo.hoop, 0, 0.22 + i * 0.075, 0, 0.8 - i * 0.06, 0.8, 0.8 - i * 0.06); q.shape('paint', '#a8643c', q.geo.barrel, 0, 0.86, 0, 0.24, 1.4, 0.24); if (!q.few) for (let i = 0; i < 7; i++) q.shape('paint', '#d89050', q.geo.barrel, 0, 0.36 + i * 0.17, 0, 0.255, 0.03, 0.255);
    q.shape(...L.metal, q.geo.ball, 0, 1.64, 0, 0.7, 0.26, 0.7); q.shape(...L.metal, q.geo.hoop, 0, 1.64, 0, 0.78, 1.8, 0.78);
    for (let i = 0; i < (q.few ? 2 : 5); i++) { const a = q.r() * 6.3, x = Math.cos(a), z = Math.sin(a), b = [x * 0.5, 1.5 + q.r() * 0.4, z * 0.5]; q.tube('glow', '#b8e0ff', [x * 0.34, 1.66, z * 0.34], b, 0.035, 0.028); q.spike('glow', '#b8e0ff', b, [x * 0.45 - z * 0.12, b[1] - 0.24, z * 0.45 + x * 0.12], 0.03); } // sparks
  },
  roboarm(q) {
    const c = ['paint', q.L.strip ? '#e8eef4' : '#e8842c'], j = ['paint', '#34383e'], a = [-0.1, 0.52, -0.08], b = [-0.26, 1.24, -0.2], d = [0.18, 1.6, 0.06], e = [0.26, 1.12, 0.3]; q.box(...j, 0, 0, 0, 0.84, 0.08, 0.84); q.shape(...j, q.geo.barrel, -0.1, 0.18, -0.08, 0.54, 0.22, 0.54); q.shape(...c, q.geo.barrel, -0.1, 0.38, -0.08, 0.38, 0.2, 0.38);
    q.tube(...c, a, b, 0.11, 0.085); q.tube(...c, b, d, 0.085, 0.065); q.tube(...c, d, e, 0.06, 0.045); for (const [p, s] of [[a, 0.29], [b, 0.25], [d, 0.2]]) q.shape(...j, q.geo.ball, ...p, s, s, s);
    q.box(...j, e[0], e[1] - 0.07, e[2], 0.2, 0.07, 0.09); for (const s of [-1, 1]) q.box(...q.L.metal, e[0] + s * 0.08, e[1] - 0.24, e[2], 0.03, 0.18, 0.06); q.box('glow', '#5cf08c', e[0], e[1] - 0.02, e[2] + 0.05, 0.05, 0.03, 0.01); if (!q.few) q.tube(...j, [-0.02, 0.5, 0.06], [-0.18, 1.24, -0.06], 0.02, 0.02);
    for (let i = 0; i < 4; i++) q.box('paint', i % 2 ? '#24262a' : '#f0c030', -0.315 + i * 0.21, 0.01, 0.425, 0.21, 0.06, 0.01);
  },
  cryopod(q) { // someone's asleep in there
    const { L } = q, m = L.strip ? L.stone : L.metal; q.box(...L.dark, 0, 0, 0, 1.86, 0.14, 0.8); q.box(...m, 0, 0.14, 0, 1.92, 0.3, 0.86); q.box('glow', '#5ff0ff', 0, 0.3, 0.435, 1.5, 0.03, 0.01); q.shape('glow', '#2c7c9c', q.geo.long, 0.02, 0.44, 0, 1.56, 0.94, 0.74);
    for (const x of [-0.8, 0.82]) { q.shape(...m, q.geo.long, x, 0.44, 0, 0.22, 1.06, 0.84); if (!q.few) q.shape(...L.dark, q.geo.long, x * 0.44, 0.44, 0, 0.05, 0.98, 0.78); } q.shape('glow', '#8cd8e8', q.geo.ball, -0.52, 0.8, 0.16, 0.22, 0.2, 0.2); q.shape('glow', '#5cb0c8', q.geo.ball, 0.02, 0.76, 0.16, 0.7, 0.24, 0.34);
    q.box(...INK, 0.6, 0.18, 0.435, 0.3, 0.09, 0.012); q.box('glow', '#5cf08c', 0.6, 0.2, 0.443, 0.24, 0.05, 0.006); for (const z of [-0.2, 0.2]) q.tube('paint', '#5c6470', [0.94, 0.34, z], [0.96, 0.02, z * 1.4], 0.04, 0.04);
  },
  generator(q) {
    const { L } = q, c = ['paint', L.strip ? '#d8e0e8' : '#e0a828']; q.box(...INK, 0, 0, 0, 1.94, 0.12, 0.76); q.box(...c, -0.32, 0.12, 0, 1.2, 0.72, 0.72); q.box(...INK, -0.32, 0.84, 0, 1.24, 0.05, 0.76); for (let i = 0; i < (q.few ? 3 : 7); i++) q.box(...INK, -0.62, 0.24 + i * (q.few ? 0.18 : 0.075), 0.365, 0.5, 0.035, 0.012);
    q.box('paint', '#34383e', 0.02, 0.36, 0.365, 0.44, 0.38, 0.012); for (let i = 0; i < 3; i++) q.box('glow', ['#5cf08c', '#ffc83c', '#ff5a3c'][i], -0.1 + i * 0.1, 0.62, 0.375, 0.05, 0.05, 0.01); q.shape('paint', '#f4f0e4', q.geo.disc, 0.1, 0.48, 0.375, 0.13, 0.13, 0.012);
    q.box('paint', '#5c6470', 0.6, 0.12, 0, 0.6, 0.42, 0.56); for (const x of [0.42, 0.6, 0.78]) { q.box('paint', '#7c848c', x, 0.54, 0, 0.12, 0.16, 0.44); } q.shape('paint', '#3c4048', q.geo.wheel, 0.6, 0.34, 0.32, 0.36, 0.36, 0.06); q.tube('paint', '#7c6c60', [0.6, 0.66, -0.2], [0.6, 1.24, -0.2], 0.05, 0.05); q.tube('paint', '#7c6c60', [0.6, 1.22, -0.2], [0.76, 1.34, -0.2], 0.05, 0.06);
    for (let i = 0; i < 6; i++) q.box('paint', i % 2 ? '#24262a' : '#f0c030', -0.8 + i * 0.32, 0.02, 0.383, 0.32, 0.07, 0.01);
  },

  // Counters and desks
  counter(q) {
    const { L } = q;
    if (L.accent) return service(q, false);
    if (ARMS.includes(q.name)) { // a lit glass case of handguns, with a till
      q.box('paint', '#34393f', 0, 0, 0, 2, 0.42, 0.7); q.box('paint', '#2c4438', 0, 0.42, 0, 1.96, 0.02, 0.66); q.box(...L.wood, 0, 0.9, 0, 2, 0.05, 0.74); q.box('glow', '#fff4dc', 0, 0.885, 0.3, 1.9, 0.012, 0.03);
      for (const x of [-0.98, 0, 0.98]) for (const z of [-0.33, 0.33]) q.box(...L.metal, x, 0.42, z, 0.03, 0.48, 0.03);
      q.box(...L.metal, 0, 0.66, -0.1, 1.94, 0.015, 0.34);
      spread(q, [1, 2, 3, 4, 5, 6].map(() => [tone(q, PISTOLS), { pitch: -1.1, up: 0.03 }]), 0.44, 1.9, 0.22); spread(q, [1, 2, 3, 4, 5].map(() => [tone(q, [...PISTOLS, 'knife', 'revolver']), { pitch: -1.1, up: 0.03 }]), 0.675, 1.9, -0.02);
      q.box(...INK, 0.6, 0.95, 0, 0.34, 0.08, 0.3); q.box(...INK, 0.6, 1.03, -0.08, 0.3, 0.2, 0.04); q.box('glow', '#8cc8e8', 0.6, 1.06, -0.102, 0.25, 0.14, 0.005); q.good('ammo', -0.5, 0.95, 0.05, { tint: '#a83428' }); q.good('ammo', -0.27, 0.95, 0.02, { tint: '#d8a830', yaw: 0.2 });
      return;
    }
    q.box(...(L.style === 'future' ? L.wood : L.dark), 0, 0, -0.02, 2, 0.82, 0.66); q.box(...(L.style === 'future' ? L.dark : L.wood), 0, 0.82, 0, 2, 0.07, 0.8);
    for (const x of [-0.66, 0, 0.66]) q.box(...L.wood, x, 0.14, 0.32, 0.54, 0.54, 0.03);
    if (L.strip) { q.box('glow', L.strip, 0, 0.72, 0.33, 2, 0.04, 0.02); q.box('glow', L.strip, 0.4, 0.98, 0, 0.44, 0.26, 0.02); }
    else { q.box('paint', '#c8a45c', 0.5, 0.89, 0, 0.3, 0.04, 0.24); q.good(tone(q, ['jar', 'crock', 'mug']), -0.4, 0.89, 0.05, { tint: tone(q, EARTH) }); q.good('sack', -0.68, 0.89, 0, { size: 0.8 }); q.box('paint', '#e8dcc0', 0, 0.89, 0.08, 0.34, 0.03, 0.26); }
  },
  bar(q) {
    const { L } = q;
    if (L.accent) return service(q, true);
    q.box(...(L.style === 'future' ? L.dark : L.wood), 0, 0, 0, 2, 0.86, 0.6); q.box(...(L.style === 'future' ? L.wood : L.dark), 0, 0.86, 0, 2, 0.07, 0.82); q.box(...L.metal, 0, 0.16, 0.42, 1.96, 0.05, 0.05);
    if (L.strip) for (const y of [0.3, 0.6]) q.box('glow', y < 0.5 ? L.strip : '#ff70d0', 0, y, 0.31, 1.9, 0.04, 0.02);
    for (let i = 0; i < 4; i++) { const x = -0.8 + q.r() * 1.6; q.shape('paint', tone(q, ['#4c7c4c', '#8c4c2c', '#c8a050', '#d8e0e0']), q.geo.barrel, x, 1.03, -0.15 + q.r() * 0.2, 0.08, 0.22, 0.08); }
  },
  reception(q) {
    const { L } = q;
    if (L.style === 'future') return DRAW.counter(q);
    q.box(...L.wood, 0, 0, 0.1, 2, 0.8, 0.5); q.box(...L.dark, 0, 0.8, 0.08, 2, 0.07, 0.66); q.box(...L.dark, 0, 0.04, 0.36, 1.9, 0.08, 0.03); q.box(...(L.trim || L.dark), 0, 0.66, 0.36, 1.98, 0.06, 0.03);
    if (q.level.kind === 'military') {
      q.panel('unit', 'NURSES', 0, 0.26, 0.36, 1.45, 0.28);
      return screenOn(q, 0, 0.87, 0.12);
    }
    q.box('paint', '#f0e8d4', -0.4, 0.87, 0.05, 0.36, 0.03, 0.26); q.shape('paint', '#d8b048', q.geo.dome, 0.45, 0.87, 0.18, 0.15, 0.16, 0.15);
  },
  desk(q) {
    const { L, era } = q;
    q.box(...(L.style === 'future' ? L.stone : L.wood), 0, 0.57, 0, 1.8, 0.06, 0.8); for (const x of [-0.68, 0.68]) q.box(...L.dark, x, 0, 0, 0.36, 0.57, 0.68);
    q.box(...L.dark, 0, 0.2, 0.34, 1.1, 0.36, 0.03);
    if (era === 'future') { q.box('glow', '#5ff0ff', 0, 0.78, 0.1, 0.8, 0.42, 0.015); q.box('glow', '#1c5c7c', 0, 0.635, -0.2, 0.56, 0.01, 0.2); return; }
    if (era === 'nineties') { q.box('paint', '#d8d0bc', 0.1, 0.63, 0.12, 0.5, 0.42, 0.44); q.box('paint', '#1c2c3c', 0.1, 0.68, -0.105, 0.4, 0.31, 0.02); q.box('glow', '#4c90a8', 0.1, 0.72, -0.12, 0.33, 0.22, 0.01); q.box('paint', '#d0c8b4', 0.1, 0.63, -0.26, 0.46, 0.03, 0.16); }
    else if (era === 'modern') { q.box('paint', '#24262a', 0.05, 0.75, 0.12, 0.72, 0.42, 0.03); q.box('glow', '#88b8d8', 0.05, 0.77, 0.1, 0.68, 0.37, 0.01); q.box('paint', '#24262a', 0.05, 0.63, 0.14, 0.06, 0.14, 0.05); q.box('paint', '#34363a', 0.05, 0.63, -0.18, 0.46, 0.02, 0.16); }
    else if (MID.includes(era)) { q.box('paint', '#4c6c64', 0.1, 0.63, 0, 0.42, 0.16, 0.36); q.box('paint', '#f4f0e0', 0.1, 0.78, 0.1, 0.3, 0.16, 0.02); }
    else { q.box('paint', '#f0e4c4', 0.1, 0.63, 0, 0.36, 0.02, 0.28); q.shape('paint', '#2c2c34', q.geo.barrel, 0.45, 0.68, 0.12, 0.09, 0.1, 0.09); q.box(...L.cloth.map(c => ['paint', c])[0], -0.35, 0.63, 0.1, 0.22, 0.12, 0.3); }
    q.box('paint', '#f4f0e4', -0.55, 0.63, -0.05, 0.24, 0.05, 0.32);
  },
  workbench(q) {
    const { L } = q, power = ['modern', 'nineties', 'future', 'fifties', 'seventies'].includes(q.era); q.box(...L.wood, 0, 0.62, 0, 1.9, 0.1, 0.8); legs(q, L.dark, 1.8, 0.72, 0.62, 0.12); q.box(...L.wood, 0, 0.18, 0, 1.7, 0.05, 0.66);
    q.box(...L.metal, -0.68, 0.72, 0.1, 0.16, 0.12, 0.26); q.box(...L.metal, -0.68, 0.84, 0.2, 0.18, 0.07, 0.06); q.box(...L.metal, -0.68, 0.84, 0.04, 0.18, 0.07, 0.06); // a vice
    q.good('hammer', -0.3, 0.75, 0.24, { pitch: -Math.PI / 2, yaw: 0.5 }); q.good(power ? 'spanner' : 'tongs', 0.02, 0.74, 0.26, { pitch: -Math.PI / 2, yaw: -0.3, size: 0.9 });
    if (power) { q.good('drill', 0.34, 0.72, 0.1, { tint: L.strip ? '#e8eef4' : tone(q, ['#e8b020', '#1c7c8c', '#c83c2c']), yaw: 0.4 }); q.good('toolbox', 0.68, 0.72, -0.16, { tint: L.strip ? '#5c7c94' : '#c83428' }); } else { q.good('bucket', 0.7, 0.72, -0.12); q.good('saw', 0.4, 0.75, 0.24, { pitch: -Math.PI / 2, yaw: 0.3 }); }
    row(q, power ? SHED : WORKS, 0.23, 1.4, 0, 0.3, 0.4);
  },
  prep(q) { const { L } = q, metal = ['plain', 'mid', 'future'].includes(L.style); q.box(...(metal ? L.metal : L.wood), 0, 0.68, 0, 1.92, 0.07, 0.82); legs(q, metal ? L.metal : L.dark, 1.84, 0.74, 0.68, 0.07); q.box(...(metal ? L.metal : L.wood), 0, 0.22, 0, 1.8, 0.04, 0.7); q.box('boards', '#e0b880', -0.4, 0.75, 0.05, 0.5, 0.03, 0.34); for (let i = 0; i < 3; i++) q.shape('paint', tone(q, ['#c84c34', '#6c9c44', '#e8c050']), q.geo.ball, 0.2 + i * 0.2, 0.82, q.r() * 0.3 - 0.15, 0.13, 0.13, 0.13); q.shape(...L.metal, q.geo.barrel, 0.3, 0.36, 0, 0.36, 0.24, 0.36); },

  // Bedrooms and washing
  bed(q) { sleep(q, 0.86); }, bigbed(q) { sleep(q, 1.66); },
  bunk(q) {
    const { L } = q, c = L.style === 'future' ? '#3c5870' : tone(q, ['#7c7460', '#6c7478', '#8c7c64']);
    q.box(...L.metal, 0, 0.26, 0, 0.82, 0.06, 1.84); for (const x of [-0.37, 0.37]) for (const z of [-0.88, 0.88]) q.box(...(L.style === 'rustic' ? L.dark : L.metal), x, 0, z, 0.06, 0.4, 0.06);
    q.box('paint', c, 0, 0.32, 0.06, 0.78, 0.11, 1.7); q.box('paint', '#d8d4c4', 0, 0.42, -0.7, 0.6, 0.09, 0.28);
  },
  wardrobe(q) { const { L } = q; q.box(...(L.style === 'plain' ? L.wood : L.dark), 0, 0, -0.1, 0.92, 1.8, 0.66); for (const x of [-0.22, 0.22]) { q.box(...L.wood, x, 0.12, 0.24, 0.4, 1.56, 0.03); q.box(...L.metal, x * 0.25, 0.86, 0.27, 0.03, 0.16, 0.03); } q.box(...L.dark, 0, 1.8, -0.1, 1, 0.07, 0.74); },
  toilet(q) { const { L } = q; if (L.style === 'rustic' || L.style === 'asian') { q.shape(...L.wood, q.geo.barrel, 0, 0.2, 0, 0.4, 0.4, 0.4); q.shape(...L.metal, q.geo.barrel, 0, 0.3, 0, 0.42, 0.04, 0.42); return; } const m = q.level.kind === 'prison' ? ['paint', '#a8b0b4'] : ['paint', '#f4f4f0']; q.shape(...m, q.geo.barrel, 0, 0.17, 0.04, 0.36, 0.34, 0.44); q.box(...m, 0, 0.3, -0.3, 0.44, 0.4, 0.2); },
  sink(q) { const { L } = q; q.box(...(L.style === 'future' ? L.stone : L.wood), 0, 0, -0.1, 0.92, 0.66, 0.7); q.box(...(L.style === 'rustic' ? L.stone : ['paint', '#eceee8']), 0, 0.66, -0.1, 0.94, 0.06, 0.74); q.box('paint', '#8ca4ac', 0, 0.721, -0.06, 0.6, 0.004, 0.44); q.tube(...L.metal, [0, 0.7, -0.38], [0, 0.98, -0.34], 0.03, 0.03); q.tube(...L.metal, [0, 0.97, -0.35], [0, 0.93, -0.1], 0.025, 0.025); },
  tub(q) { const m = q.L.style === 'rustic' || q.L.style === 'asian' ? q.L.wood : ['paint', '#f4f4f0']; q.box(...m, 0, 0.06, 0, 0.84, 0.06, 1.8); for (const s of [-1, 1]) { q.box(...m, s * 0.39, 0.06, 0, 0.08, 0.46, 1.8); q.box(...m, 0, 0.06, s * 0.87, 0.84, 0.46, 0.08); } q.box('paint', '#a8d0dc', 0, 0.36, 0, 0.72, 0.01, 1.68); },

  // Kitchens
  stove(q) {
    const { L } = q;
    if (L.style === 'rustic' || L.style === 'classic' || L.style === 'asian') { const brick = L.style === 'asian' ? L.stone : ['paint', '#2c2c2e']; q.box(...brick, 0, 0, -0.08, 0.86, 0.68, 0.72); q.box('fire', '#fff', 0, 0.16, 0.285, 0.42, 0.2, 0.01); q.box(...L.metal, 0, 0.68, -0.08, 0.92, 0.05, 0.78); q.shape(...L.metal, q.geo.barrel, 0.24, 1.7, -0.3, 0.16, 2, 0.16); q.shape('paint', '#5c5c60', q.geo.barrel, -0.16, 0.84, 0, 0.32, 0.22, 0.32); return; }
    const c = L.enamel ? L.enamel[0] : L.style === 'future' ? '#dce4ec' : '#c4c8cc'; q.box('paint', c, 0, 0, -0.08, 0.9, 0.7, 0.74); q.box('paint', '#2c2e32', 0, 0.12, 0.295, 0.66, 0.34, 0.01); q.box('paint', '#e8ecec', 0, 0.52, 0.31, 0.7, 0.03, 0.03); q.box('paint', c, 0, 0.7, -0.4, 0.9, 0.2, 0.08);
    for (const x of [-0.22, 0.22]) for (const z of [-0.25, 0.1]) q.shape(q.L.strip ? 'glow' : 'paint', q.L.strip || '#24262a', q.geo.barrel, x, 0.71, z, 0.26, 0.02, 0.26);
    q.shape('paint', '#b8bcc0', q.geo.barrel, -0.22, 0.82, 0.1, 0.28, 0.2, 0.28);
  },
  fridge(q) {
    const { L } = q;
    if (L.style === 'rustic' || L.style === 'asian' || L.style === 'classic') { q.box(...L.wood, 0, 0, -0.08, 0.9, 1.5, 0.72); for (const y of [0.1, 0.8]) q.box(...L.dark, 0, y, 0.29, 0.76, 0.6, 0.03); q.box(...L.dark, 0, 1.5, -0.08, 0.96, 0.06, 0.78); return; }
    const shop = q.level.kind === 'shop', c = L.enamel ? L.enamel[1] : '#e4e8ea'; q.box('paint', c, 0, 0, -0.08, 0.9, 1.74, 0.74);
    if (shop || L.style === 'future') { q.box('glow', '#d8f0f8', 0, 0.2, 0.29, 0.74, 1.36, 0.01); for (let i = 0; i < 4; i++) { q.box('paint', '#c8ccd0', 0, 0.2 + i * 0.34, 0.33, 0.74, 0.015, 0.08); row(q, L.strip ? WARES.future : [['soda-bottle'], ['soda-can'], ['bottle', GLASSY], ['bottle-oil']], 0.215 + i * 0.34, 0.7, 0.33, 0.3, 0.14); } } else { q.box('paint', '#9ca0a4', 0, 1.1, 0.295, 0.9, 0.02, 0.01); for (const y of [0.7, 1.2]) q.box(...L.metal, 0.34, y, 0.33, 0.04, 0.3, 0.05); }
  },

  // Storage and stock
  shelf(q) {
    const { L, name } = q, w = 1.88, h = 1.8, arms = ARMS.includes(name), steel = arms || ['Hardware Store', 'Garage', 'Bunker', 'Fallout Shelter'].includes(name) && !L.strip, open = !q.walled, sides = open ? [0.13, -0.13] : [0.02]; // open: it stands free, so it is stocked on both sides
    if (steel) { frame(q, L.metal, w, h, 0.5, 0.05); q.box('paint', name === 'Hardware Store' ? '#d86c28' : '#3c4248', 0, 0, open ? 0 : -0.235, w, h, 0.02); } else { q.box(...L.dark, 0, 0, open ? 0 : -0.235, w, h, 0.03); frame(q, L.dark, w, h, 0.5); }
    for (let i = 0; i < 5; i++) {
      const y = 0.08 + i * 0.36; q.box(...(steel ? L.metal : L.wood), 0, y, 0, w, 0.04, 0.5);
      if (L.strip || steel) for (const z of open ? [0.255, -0.255] : [0.255]) L.strip ? q.box('glow', L.strip, 0, y + 0.01, z, w, 0.015, 0.01) : q.box('paint', '#f0ece0', 0, y, z, w, 0.035, 0.008); // price rail
      if (i > 3 && !open) { if (q.r() < 0.6) row(q, wares(q), y + 0.04, w * 0.8, 0.02, 0.24); break; }
      if (i > 3) break;
      if (name === 'Record Store') { for (const z of sides) for (let x = -0.72; x < 0.8; x += 0.36) if (q.r() < 0.94) sleeve(q, x, y + 0.04, z + (z < 0 ? -0.06 : 0.12), z < 0 ? -1 : 1); continue; }
      if (name === 'Video Rental') { for (const z of sides) for (let x = -0.86; x < 0.88; x += 0.09) if (q.r() < 0.92) { q.box('paint', tone(q, GOODS), x, y + 0.04, z, 0.075, 0.26, 0.2); q.box('paint', '#f0ece0', x, y + 0.2, z + (z < 0 ? -0.102 : 0.102), 0.05, 0.05, 0.004); } continue; }
      for (const z of sides) row(q, wares(q), y + 0.04, w - 0.12, z, 0.31, open ? 0.25 : 0.46, z < 0 ? Math.PI : 0);
    }
  },
  bookcase(q) { // out on the floor it holds books on both sides
    const { L } = q, w = 1.88, open = !q.walled, flat = L.style === 'asian' && q.level.kind === 'library'; // flat: sewn books lie in piles
    frame(q, L.dark, w, 1.95, open ? 0.5 : 0.44); q.box(...L.dark, 0, 0, open ? 0 : -0.2, w, 1.95, 0.03); q.box(...L.dark, 0, 1.95, 0, w + 0.08, 0.06, open ? 0.56 : 0.5);
    for (let i = 0; i < 5; i++) {
      const y = 0.08 + i * 0.37; q.box(...L.wood, 0, y, 0, w, 0.04, open ? 0.48 : 0.42);
      for (const z of open ? [0.13, -0.13] : [0.04])
        if (flat) for (let x = -0.74; x < 0.8; x += 0.37) for (let n = 0, t = q.few ? 0.12 : 0.06, high = q.r() * (q.few ? 3 : 5) | 0; n < high; n++) q.slab('paint', tone(q, ['#2c4458', '#e8dcc0', '#8c3430', '#4c6458', '#c8b080']), x + (q.r() - 0.5) * 0.03, y + 0.04 + n * t, z, 0.28, t - 0.007, Math.sign(z) * 0.2, true, true);
        else books(q, y + 0.04, -0.85, 0.82, z, open ? Math.sign(z) * 0.2 : 0.26);
    }
  },
  cabinet(q) { const { L } = q, steel = ['plain', 'mid'].includes(L.style); q.box(...(steel ? L.metal : L.dark), 0, 0, -0.12, 0.8, 1.55, 0.62); for (let i = 0; i < 4; i++) { q.box(...(steel ? ['paint', shade(L.metal[1], 1.12)] : L.wood), 0, 0.07 + i * 0.37, 0.2, 0.7, 0.33, 0.02); q.box(...L.dark, 0, 0.22 + i * 0.37, 0.22, 0.2, 0.04, 0.03); } if (L.strip) q.box('glow', L.strip, 0, 1.55, -0.12, 0.8, 0.02, 0.62); },
  rack(q) {
    const { L, name, era } = q, back = -0.34, face = -0.27, pick = q.r();
    const tools = ['Hardware Store', 'Garage', 'Blacksmith', 'Fabricator'].includes(name), blades = !tools && ['medieval', 'castle', 'japan'].includes(era), modern = ['modern', 'nineties', 'fifties', 'seventies', 'future'].includes(era);
    // The board, with a cabinet or bench under it
    q.box(...(name === 'Hardware Store' ? ['paint', '#e4dcc8'] : modern ? L.strip ? L.dark : name === 'Garage' ? ['paint', '#8c9298'] : L.wood : era === 'japan' ? ['paint', '#38302e'] : L.dark), 0, 0, back, 1.9, 2.02, 0.06); if (era === 'japan') for (const [x, y, w, h] of [[-0.94, 0, 0.05, 2.02], [0.94, 0, 0.05, 2.02], [0, 1.98, 1.93, 0.05]]) q.box(...L.dark, x, y, back + 0.02, w, h, 0.08);
    if (modern && !tools) { for (let y = 0.62; y < 1.95; y += 0.115) q.box('paint', L.strip ? '#1c2430' : '#5c4630', 0, y, back + 0.028, 1.9, 0.012, 0.01); q.box(...L.dark, 0, 1.98, -0.22, 1.94, 0.08, 0.3); q.box('glow', L.strip || '#fff0d0', 0, 1.965, -0.16, 1.8, 0.015, 0.06); }
    q.box(...L.dark, 0, 0, -0.12, 1.9, 0.44, 0.5); q.box(...(modern ? L.metal : L.wood), 0, 0.44, -0.12, 1.94, 0.04, 0.54);
    for (const x of [-0.63, 0, 0.63]) { q.box(...(modern ? ['paint', shade(L.metal[1], 0.8)] : L.wood), x, 0.06, 0.135, 0.58, 0.32, 0.02); q.box(...(modern ? INK : L.metal), x, 0.27, 0.155, 0.18, 0.03, 0.025); }
    if (tools) {
      const hang = (y, list) => spread(q, list, y, 1.8, face);
      if (name === 'Blacksmith') { hang(1.12, [['tool-pickaxe'], ['tool-axe'], ['hammer', { size: 1.3 }], ['tongs'], ['tool-axe'], ['hammer', { size: 1.3 }]]); hang(0.66, [['horseshoe'], ['horseshoe'], ['tongs', { size: 0.8 }], ['horseshoe'], ['horseshoe'], ['horseshoe']]); }
      else if (L.strip) { const c = () => tone(q, ['#e8eef4', '#303844', '#d87830']); hang(1.5, [1.15, 1, 0.9, 0.8, 0.7, 0.6].map(n => ['spanner', { size: n, wide: 0.13 }]).concat([['pliers', { tint: c() }], ['pliers', { tint: c() }]])); hang(1.12, [1, 2, 3, 4].map(() => ['drill', { tint: c() }])); hang(0.76, [1, 2, 3, 4, 5, 6].map(() => ['screwdriver', { tint: c() }]).concat([['tape', { tint: c() }], ['tape', { tint: c() }]])); }
      else if (pick < 0.34) { hang(1.52, [1, 1, 1.15, 1.15].map(n => ['hammer', { size: n }]).concat([['tool-axe', { size: 0.7 }], ['tool-axe', { size: 0.7 }]])); hang(1.12, [1.15, 1.05, 0.95, 0.85, 0.75, 0.65].map(n => ['spanner', { size: n, wide: 0.12 }]).concat([['pliers', { tint: '#c83c2c' }], ['pliers', { tint: '#2c5c9c' }]])); hang(0.78, [1, 2, 3, 4, 5].map(() => kit(q, 'screwdriver')).concat([1, 2, 3].map(() => kit(q, 'tape')))); }
      else if (pick < 0.67) { hang(1.44, [['saw'], ['saw'], ['saw'], kit(q, 'level'), kit(q, 'level'), ['saw']]); hang(1.1, [1, 2, 3, 4].map(() => kit(q, 'drill'))); hang(0.76, [1, 2, 3, 4].map(() => kit(q, 'drill'))); }
      else { hang(1, [['tool-shovel'], ['tool-hoe'], ['tool-pickaxe', { up: 0.2 }], ['tool-shovel'], ['tool-axe', { up: 0.3 }], ['tool-axe', { up: 0.3 }]]); hang(0.77, [1, 2, 3, 4, 5, 6].map(() => kit(q, 'pliers'))); }
      row(q, name === 'Blacksmith' ? WORKS : L.strip ? WARES.future : SHED, 0.48, 1.8, 0.0, 0.24, 0.3);
      return;
    }
    if (blades) {
      const tint = () => tone(q, HERALD), down = { roll: Math.PI };
      if (era === 'japan' && pick < 0.7) { for (let i = 0; i < 4; i++) { const y = 0.72 + i * 0.32; for (const x of [-0.46, 0.46]) q.good('katana', x + 0.43, y, face, { roll: Math.PI / 2, tint: tone(q, ['#2c2c34', '#8c2c2c', '#2c4458', '#5c4c34']) }); for (const x of [-0.7, -0.22, 0.22, 0.7]) q.box(...L.wood, x, y - 0.06, face - 0.01, 0.03, 0.07, 0.09); } }
      else if (pick < 0.35 && era !== 'japan') { spread(q, [['sword', down], ['axe', { up: -1.16 }], ['greatsword', down], ['mace', { up: -1.12 }], ['sword', down], ['greatsword', down], ['axe', { up: -1.16 }]], 1.84, 1.8, face); q.box(...L.wood, 0, 1.5, back + 0.04, 1.9, 0.06, 0.05); }
      else if (pick < 0.6 && era !== 'japan') { spread(q, [['buckler', { tint: tint() }], ['shield', { tint: tint() }], ['buckler', { tint: tint() }]], 1.36, 1.8, face); for (const x of [-0.46, 0.46]) for (const s of [-1, 1]) q.good(q.r() < 0.5 ? 'sword' : 'axe', x - s * 0.3, 0.6, face + 0.03 + s * 0.02, { roll: -s * 0.75, size: 0.9 }); }
      else if (pick < 0.8) { spread(q, [['bow'], ['crossbow', { up: 0.5 }], ['bow'], ['bow'], ['crossbow', { up: 0.5 }]], 0.72, 1.8, face); spread(q, [['dagger', { roll: Math.PI, up: 0.42 }], ['dagger', { roll: Math.PI, up: 0.42 }]], 0.66, 1.1, face + 0.02); }
      else { spread(q, [['spear'], ['spear'], ['axe', { up: 0.6 }], ['spear'], ['axe', { up: 0.6 }], ['spear'], ['spear']], 0.48, 1.8, face); q.box(...L.wood, 0, 1.2, back + 0.05, 1.9, 0.06, 0.07); }
      spread(q, [['helm'], ['dagger', { ...flat, up: 0.03 }], ['helm']], 0.48, 1.7, 0.0);
      return;
    }
    gunWall(q, LONG[era], 0.66, era === 'modern' && !q.few ? 4 : 3, face);
    if (era === 'modern' || era === 'nineties') row(q, BY_NAME['Weapons Shop'], 0.48, 1.8, 0, 0.19, 0.3); else if (L.strip) spread(q, [['sidearm', { tint: '#e8eef4' }], ['sidearm2', { tint: '#d87830' }], ['sidearm', { tint: '#303844' }]], 0.48, 1.7, 0); else spread(q, [1, 2, 3, 4].map(() => ['revolver', { ...flat, up: 0.03 }]), 0.48, 1.7, 0.05);
  },
  crate(q) { const f = q.L.style === 'future' || q.era === 'nineties'; const m = f ? ['graphite', '#c8d0dc'] : ['planks', '#c89c68'], e = f ? ['paint', '#e88c3c'] : ['timber', '#8c6440']; q.box(...m, 0, 0, 0, 0.74, 0.68, 0.74); for (const x of [-0.35, 0.35]) for (const z of [-0.35, 0.35]) q.box(...e, x, 0, z, 0.09, 0.7, 0.09); for (const z of [-0.375, 0.375]) q.box(...e, 0, 0.3, z, 0.7, 0.08, 0.02); },
  cratestack(q) { DRAW.crate(q); const s = q.L.style === 'future' ? ['graphite', '#a8b4c4'] : ['planks', '#b08858']; q.box(...s, 0.05, 0.7, -0.04, 0.64, 0.58, 0.62); q.box(...s, -0.04, 1.28, 0.02, 0.5, 0.44, 0.5); if (q.L.strip) q.box('glow', q.L.strip, 0.05, 0.95, 0.275, 0.4, 0.05, 0.01); },
  barrel(q) { const f = ['modern', 'fifties', 'seventies', 'nineties', 'future'].includes(q.era); const c = f ? ['paint', tone(q, ['#3c6c8c', '#a84c34', '#c8a038', '#4c6c4c'])] : ['planks', '#a87c50']; q.shape(...c, q.geo.barrel, 0, 0.4, 0, 0.6, 0.8, 0.6); for (const y of f ? [0.28, 0.54, 0.79] : [0.14, 0.64]) q.shape('paint', f ? shade(c[1], 0.8) : '#4c443c', q.geo.barrel, 0, y, 0, 0.63, 0.05, 0.63); },
  sacks(q) { const c = '#c0a87c'; for (const [x, y, z, s] of [[-0.18, 0.18, 0.05, 0.48], [0.2, 0.17, -0.06, 0.44], [0.02, 0.45, 0, 0.42]]) q.shape('paint', shade(c, 0.9 + q.r() * 0.2), q.geo.ball, x, y, z, s, s * 0.75, s * 0.9); },
  chest(q) { const { L } = q, m = L.style === 'future' ? L.dark : L.wood; q.box(...m, 0, 0, 0, 0.8, 0.36, 0.5); q.shape(...m, q.geo.long, 0, 0.36, 0, 0.8, 0.44, 0.5); for (const x of [-0.3, 0.3]) { q.box('paint', '#c8a040', x, 0, 0, 0.07, 0.37, 0.53); q.shape('paint', '#c8a040', q.geo.long, x, 0.36, 0, 0.07, 0.47, 0.53); } q.box(L.strip ? 'glow' : 'paint', L.strip || '#e8c050', 0, 0.28, 0.26, 0.13, 0.16, 0.04); },
  display(q) {
    const { L, name, era } = q; q.box(...L.dark, 0, 0, 0, 0.86, 0.5, 0.86); q.box(...L.wood, 0, 0.5, 0, 0.92, 0.05, 0.92);
    if (L.strip) { q.box('glow', L.strip, 0, 0.55, 0, 0.8, 0.02, 0.8); if (q.r() < 0.5) q.good(tone(q, ['blaster', 'blaster2', 'blaster3']), 0, 0.72, 0, { tint: tone(q, COOL), yaw: 0.5 }); else for (const z of [-0.24, 0.1]) row(q, WARES.future, 0.57, 0.76, z, 0.31, 0.3); return; }
    if (q.level.kind === 'library') { q.box('paint', L.cloth[0], 0, 0.55, 0, 0.84, 0.03, 0.84); for (const x of [-0.2, 0.2]) for (const z of [-0.2, 0.16]) openBook(q, x, 0.58, z); for (const s of [-1, 1]) { q.box(...L.metal, s * 0.43, 0.55, 0, 0.03, 0.16, 0.88); q.box(...L.metal, 0, 0.55, s * 0.43, 0.88, 0.16, 0.03); } return; }
    if (ARMS.includes(name)) { // handguns on felt, under a glass edge
      q.box('paint', '#2c4438', 0, 0.55, 0, 0.84, 0.01, 0.84);
      for (const z of [-0.14, 0.12, 0.38]) for (const x of [-0.26, 0, 0.26]) { const what = q.r(); if (what < 0.88) q.good(what < 0.72 ? tone(q, PISTOLS) : 'knife', x, 0.58, z - 0.06, flat); }
      for (const s of [-1, 1]) { q.box(...L.metal, s * 0.43, 0.55, 0, 0.03, 0.14, 0.88); q.box(...L.metal, 0, 0.55, s * 0.43, 0.88, 0.14, 0.03); }
      return;
    }
    if (name === 'Hardware Store') { // a pyramid of paint, or tools on offer
      if (q.r() < 0.6) { const tint = tone(q, PAINTS); for (let n = 3; n > 0; n--) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (n < 3 || i !== 1 || j !== 1) q.good('paint', (i - (n - 1) / 2) * 0.27, 0.55 + (3 - n) * 0.23, (j - (n - 1) / 2) * 0.27, { tint }); }
      else for (const z of [-0.26, 0.05, 0.3]) row(q, SHED.slice(4), 0.55, 0.84, z, 0.4, 0.3);
      return;
    }
    if (['Smithy', 'Armory', 'Blacksmith', 'Forge', 'Foundry'].includes(name)) {
      if (era === 'west') for (const [thing, x, z] of [['revolver', -0.2, 0.3], ['revolver', 0.2, 0.3], ['horseshoe', -0.26, 0], ['horseshoe', 0.02, 0], ['hammer', 0.28, 0.02], ['revolver', -0.2, -0.16], ['horseshoe', 0.18, -0.2]]) q.good(thing, x, 0.58, z, flat);
      else if (era === 'victorian') for (let i = 0; i < 5; i++) q.good(tone(q, ['hammer', 'spanner', 'tongs']), -0.32 + i * 0.16, 0.58, 0.22, flat);
      else { if (era === 'japan') for (const x of [-0.3, 0.3]) q.good('katana', x, 0.58, 0.42, { ...flat, tint: '#8c2c2c' }); else { q.good('sword', -0.3, 0.58, 0.42, flat); q.good('axe', 0.3, 0.58, 0.36, flat); } q.good('helm', 0, 0.55, -0.22); q.good('dagger', 0.02, 0.58, 0.36, flat); }
      return;
    }
    if (name === 'Record Store') { for (const x of [-0.22, 0.22]) for (const z of [-0.3, 0.02, 0.34]) for (let n = 3; n--;) sleeve(q, x, 0.55, z - n * 0.05, 1); return; }
    if (['Market', 'Grocery'].includes(name)) { for (const z of [-0.26, 0.02, 0.3]) row(q, [['loaf-round'], ['loaf'], ['loaf-baguette'], ['cheese'], ['pie'], ['cake'], ['whole-ham']], 0.55, 0.86, z, 0.36, z > 0 ? 0.24 : 0.5); return; }
    const table = name === 'Mall' ? [['cloth', LINEN], ['hat', LINEN], ['boot', LEATHER]] : wares(q);
    for (const z of [-0.28, 0, 0.28]) row(q, table, 0.55, 0.86, z, 0.31, 0.3);
  },
  produce(q) {
    const { L } = q; q.box(...L.dark, 0, 0, 0, 1.86, 0.4, 0.8);
    for (let i = 0; i < 3; i++) {
      const x = -0.6 + i * 0.6, name = tone(q, ['apple', 'orange', 'tomato', 'pear', 'cabbage', 'cauliflower', 'pumpkin']), big = q.size(name)[0] > 0.16, n = big ? 2 : 4, m = big ? 3 : 5;
      q.box(...L.wood, x, 0.4, 0, 0.56, 0.05, 0.76); for (const s of [-1, 1]) { q.box(...L.wood, x + s * 0.27, 0.4, 0, 0.025, 0.17, 0.76); q.box(...L.wood, x, 0.4, s * 0.37, 0.56, 0.17, 0.025); }
      for (let a = 0; a < n; a++) for (let b = 0; b < m; b++) if (!q.few || (a + b) % 2) q.good(name, x + (a - (n - 1) / 2) * (0.5 / n), 0.46 + (b === m >> 1 ? 0.05 : 0) + q.r() * 0.05, (b - (m - 1) / 2) * (0.68 / m), { yaw: q.r() * 6, pitch: (q.r() - 0.5) * 0.4 });
      q.box('paint', '#f4f0e4', x, 0.5, 0.385, 0.16, 0.08, 0.01);
    }
  },
  mannequin(q) {
    const arms = ARMS.includes(q.name), skin = ['paint', '#dccfbe'], c = ['paint', tone(q, arms ? ['#5c6244', '#44484c', '#8c8060'] : q.L.cloth)], legs = ['paint', tone(q, arms ? ['#4c5038', '#34383c'] : ['#3c4458', '#5c4c40', '#2c2c34'])];
    q.shape('paint', '#c8ccd0', q.geo.barrel, 0, 0.02, 0, 0.5, 0.04, 0.5);
    for (const s of [-1, 1]) { q.tube(...legs, [s * 0.09, 0.05, 0], [s * 0.085, 0.76, 0], 0.055, 0.085); q.tube(...c, [s * 0.19, 1.22, 0], [s * 0.25, 0.98, 0.02], 0.055, 0.045); q.tube(...skin, [s * 0.25, 0.98, 0.02], [s * 0.24, 0.74, 0.08], 0.036, 0.028); }
    q.tube(...legs, [0, 0.7, 0], [0, 0.84, 0], 0.15, 0.14); q.tube(...c, [0, 0.8, 0], [0, 1.1, 0], 0.14, 0.18); q.tube(...c, [0, 1.1, 0], [0, 1.27, 0], 0.18, 0.09); q.tube(...skin, [0, 1.25, 0], [0, 1.36, 0], 0.05, 0.045); q.shape(...skin, q.geo.ball, 0, 1.45, 0, 0.18, 0.25, 0.21);
    if (arms) { q.good('vest', 0, 0.8, 0.12, { tint: c[1], size: 0.98 }); q.good('vest', 0, 0.8, -0.12, { tint: c[1], size: 0.98, yaw: Math.PI }); q.good('helmet', 0, 1.46, 0, { tint: c[1], size: 0.86 }); }
    else if (q.r() < 0.6) q.good('hat', 0, 1.53, 0, { tint: tone(q, LINEN), size: 0.85 });
  },
  plant(q) { const { L } = q; q.shape('paint', L.style === 'future' ? '#e4ecf4' : '#a8603c', q.geo.barrel, 0, 0.17, 0, 0.38, 0.34, 0.38); q.box('soil', '#6c5038', 0, 0.33, 0, 0.26, 0.02, 0.26); for (let i = 0; i < 9; i++) { const a = i * 2.4, l = 0.28 + q.r() * 0.16, h = 0.62 + q.r() * 0.42; q.leaf(L.style === 'future' ? '#48c89c' : ['#4c8c3c', '#5c9c44', '#3c7834'][i % 3], [0, 0.32, 0], [Math.cos(a) * l, h, Math.sin(a) * l], 0.11); } },

  // Libraries
  readingtable(q) { // a lamp in the middle, and books left open
    const { L } = q, y = 0.63;
    q.box(...L.wood, 0, 0.56, 0, 1.86, 0.07, 0.8); if (L.strip || L.style === 'plain') for (const x of [-0.8, 0.8]) q.box(...L.dark, x, 0, 0, 0.06, 0.56, 0.66); else legs(q, L.dark, 1.7, 0.66, 0.56);
    if (L.strip) { q.box(...L.dark, 0, y, 0, 0.5, 0.03, 0.12); q.box('glow', '#1c5c7c', 0, y + 0.05, 0, 0.6, 0.34, 0.012); q.box('glow', L.strip, 0, y + 0.41, 0, 0.6, 0.015, 0.02); }
    else if (L.style === 'rustic' || L.style === 'asian') { q.shape('paint', '#b08c40', q.geo.barrel, 0, y + 0.02, 0, 0.18, 0.04, 0.18); q.shape('paint', '#f4ecd0', q.geo.barrel, 0, y + 0.13, 0, 0.06, 0.2, 0.06); q.shape('fire', '#fff', q.geo.cone, 0, y + 0.29, 0, 0.05, 0.12, 0.05); }
    else { q.shape('paint', '#b8943c', q.geo.barrel, 0, y + 0.02, 0, 0.2, 0.04, 0.16); q.box('paint', '#b8943c', 0, y + 0.04, 0, 0.025, 0.28, 0.025); q.shape('paint', L.style === 'plain' ? '#d8dcdc' : '#1f6c48', q.geo.long, 0, y + 0.3, 0, 0.52, 0.2, 0.22); q.box('glow', '#fff0c0', 0, y + 0.285, 0, 0.46, 0.012, 0.16); }
    for (const s of [-1, 1]) for (const z of [-0.22, 0.22]) { const r = q.r(); if (r < 0.45) openBook(q, s * 0.56, y, z); else if (r < 0.7) for (let i = 0; i < 3; i++) q.box('paint', tone(q, SPINES), s * 0.62 + (q.r() - 0.5) * 0.04, y + i * 0.045, z, 0.26, 0.042, 0.19); }
  },
  catalogue(q) { // drawers of cards; later, a screen to search on
    const { L, era } = q;
    if (['nineties', 'modern', 'future'].includes(era)) { q.box(...L.dark, 0, 0, -0.08, 0.5, 0.84, 0.4); q.box(...(L.strip ? L.stone : L.wood), 0, 0.84, 0, 0.84, 0.05, 0.66); q.box('paint', era === 'nineties' ? '#d8d0bc' : '#24262a', 0, 0.94, -0.16, 0.56, 0.42, era === 'nineties' ? 0.36 : 0.04); q.box('glow', L.strip || (era === 'nineties' ? '#3c8c60' : '#88b8d8'), 0, 0.98, era === 'nineties' ? 0.025 : -0.135, 0.48, 0.32, 0.01); q.box('paint', era === 'nineties' ? '#d0c8b4' : '#34363a', 0, 0.89, 0.18, 0.44, 0.025, 0.16); q.box(...L.dark, 0, 0.89, -0.16, 0.16, 0.06, 0.12); return; }
    legs(q, L.dark, 0.88, 0.6, 0.3, 0.07); q.box(...L.wood, 0, 0.3, 0, 0.92, 0.8, 0.62); q.box(...L.dark, 0, 1.1, 0, 0.98, 0.05, 0.68);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = -0.33 + i * 0.22, y = 0.33 + j * 0.19, out = q.r() < 0.06 ? 0.12 : 0; q.box(...L.dark, x, y, 0.31 + out / 2, 0.2, 0.17, 0.02 + out); q.box('paint', '#c8a040', x, y + 0.05, 0.325 + out, 0.06, 0.04, 0.015); q.box('paint', '#f0e8d0', x, y + 0.105, 0.323 + out, 0.09, 0.04, 0.008); }
    openBook(q, -0.1, 1.15, 0.05);
  },
  globe(q) {
    const { L } = q, y = 0.86;
    if (L.strip) { q.shape(...L.dark, q.geo.barrel, 0, 0.2, 0, 0.5, 0.4, 0.5); q.shape('glow', '#2c7ca8', q.geo.sphere, 0, y, 0, 0.6, 0.6, 0.6); for (const s of [0.68, 0.78]) q.shape('glow', L.strip, q.geo.hoop, 0, y, 0, s, 0.3, s); return; }
    for (const a of [0.5, 2.6, 4.7]) q.tube(...L.dark, [Math.cos(a) * 0.32, 0, Math.sin(a) * 0.32], [Math.cos(a) * 0.34, y - 0.02, Math.sin(a) * 0.34], 0.03, 0.022); q.tube(...L.dark, [0, 0.3, 0], [0, 0.56, 0], 0.03, 0.03); for (const a of [0.5, 2.6, 4.7]) q.tube(...L.dark, [0, 0.32, 0], [Math.cos(a) * 0.32, 0.24, Math.sin(a) * 0.32], 0.02, 0.02);
    const sea = L.style === 'plain' || L.style === 'mid' ? '#4c88b8' : '#b8a878', land = L.style === 'plain' || L.style === 'mid' ? '#7c9c54' : '#8c6c40'; q.shape('paint', sea, q.few ? q.geo.ball : q.geo.sphere, 0, y, 0, 0.56, 0.56, 0.56);
    for (const [a, b, s] of [[0.3, 0.4, 0.32], [1.1, -0.4, 0.26], [2.6, 0.5, 0.36], [3.3, -0.1, 0.3], [4.6, 0.3, 0.3], [5.3, -0.6, 0.22]]) q.shape('paint', land, q.geo.ball, Math.cos(a) * Math.cos(b) * 0.15, y + Math.sin(b) * 0.15, Math.sin(a) * Math.cos(b) * 0.15, s, s * 0.9, s);
    q.shape(...L.dark, q.geo.hoop, 0, y, 0, 0.7, 0.7, 0.7); q.shape('paint', '#c8a040', q.geo.ring, 0, y, 0, 0.62, 0.62, 0.62);
  },
  bookcart(q) { const { L } = q, m = ['plain', 'mid', 'future'].includes(L.style) ? L.metal : L.wood; for (const s of [-1, 1]) { q.box(...m, s * 0.4, 0.1, 0, 0.04, 0.86, 0.46); for (const z of [-0.18, 0.18]) q.shape(...INK, q.geo.wheel, s * 0.38, 0.06, z, 0.12, 0.12, 0.05); } for (const y of [0.16, 0.56]) { q.box(...m, 0, y, 0, 0.78, 0.03, 0.46); for (const z of [-0.11, 0.11]) books(q, y + 0.03, -0.36, 0.27, z, Math.sign(z) * 0.19); } },

  // Laboratories
  labbench(q) { // you sit behind it; the rack along its front backs onto the next bench
    const { L } = q, old = ['rustic', 'asian', 'classic'].includes(L.style), y = 0.78;
    if (old) { q.box(...L.wood, 0, 0.7, 0, 1.98, 0.08, 0.88); legs(q, L.dark, 1.86, 0.76, 0.7, 0.1); q.box(...L.wood, 0, 0.18, 0, 1.78, 0.04, 0.6); if (q.r() < 0.4) row(q, wares(q), 0.22, 1.6, 0, 0.3, 0.4); }
    else {
      q.box(...INK, 0, 0, 0.06, 2, 0.08, 0.62); q.box(...(L.strip ? L.stone : ['paint', L.style === 'mid' ? '#a8c8bc' : '#e4e8e8']), 0, 0.08, 0.06, 2, 0.62, 0.7); q.box('paint', L.strip ? '#c8d8e4' : '#2c3034', 0, 0.7, 0, 2, 0.08, 0.9);
      for (const x of [-0.72, -0.24, 0.24, 0.72]) { q.box('paint', L.strip ? '#dce8f0' : L.style === 'mid' ? '#bcd8cc' : '#f4f6f6', x, 0.13, -0.3, 0.44, 0.52, 0.02); q.box(...L.metal, x + 0.14, 0.52, -0.32, 0.1, 0.025, 0.02); } if (L.strip) q.box('glow', L.strip, 0, 0.67, -0.31, 1.94, 0.02, 0.02);
    }
    for (const x of [-0.93, 0.93]) q.box(...(old ? L.dark : L.metal), x, y, 0.32, 0.04, 0.3, 0.18); q.box(...(old ? L.wood : L.metal), 0, 1.08, 0.32, 1.9, 0.025, 0.2); row(q, REAGENTS, 1.105, 1.8, 0.32, 0.3, 0.18);
    const kit = old ? ['flasks', 'burner', 'tubes', 'notes', 'mortar', 'alembic', ...(['west', 'victorian'].includes(q.era) ? ['microscope', 'microscope'] : [])] : ['flasks', 'burner', 'tubes', 'microscope', 'notes', 'screen', 'screen'];
    for (const x of q.few ? [-0.45, 0.45] : [-0.62, 0, 0.62]) { const n = Math.floor(q.r() * kit.length); GEAR[kit.splice(n, 1)[0]](q, x, y, -0.12); }
  },
  fumehood(q) { // a cupboard that draws off fumes; before those, a furnace with a still on it
    const { L } = q, H = L.height;
    if (L.style === 'rustic' || L.style === 'asian') {
      const s = L.stone; q.box(...s, 0, 0, -0.04, 1.9, 0.7, 0.84); q.box(...s, 0, 0.7, -0.38, 1.9, 0.9, 0.16); for (const x of [-0.87, 0.87]) q.box(...s, x, 0.7, -0.12, 0.16, 0.9, 0.6); q.box(...s, 0, 1.6, -0.12, 1.9, 0.3, 0.68); q.box(...s, 0, 1.9, -0.2, 0.8, H - 1.9, 0.5);
      for (const x of [-0.42, 0.42]) { q.box('paint', '#181412', x, 0.14, 0.375, 0.5, 0.36, 0.015); q.box('fire', '#fff', x, 0.15, 0.385, 0.4, 0.16, 0.01); }
      q.shape(...COPPER, q.geo.ball, -0.42, 0.92, 0, 0.5, 0.46, 0.5); q.shape(...COPPER, q.geo.cone, -0.42, 1.24, 0, 0.32, 0.36, 0.32); q.tube(...COPPER, [-0.42, 1.36, 0], [0.12, 1, 0.12], 0.04, 0.025); flask(q, 0.14, 0.7, 0.14, 0.26, true);
      q.shape(...L.metal, q.geo.barrel, 0.52, 0.82, -0.02, 0.34, 0.24, 0.34); q.shape('glow', tone(q, ['#ffb040', '#60e080', '#c070f0']), q.geo.barrel, 0.52, 0.94, -0.02, 0.28, 0.02, 0.28); return;
    }
    const body = L.strip ? L.stone : L.style === 'classic' ? L.wood : ['paint', L.style === 'mid' ? '#a8c8bc' : '#e8ecec'], edge = L.style === 'classic' ? L.dark : L.metal;
    q.box(...body, 0, 0, -0.06, 1.9, 0.72, 0.8); q.box('paint', '#2c3034', 0, 0.72, -0.04, 1.92, 0.05, 0.86); for (const x of [-0.47, 0.47]) { q.box(...edge, x, 0.08, 0.35, 0.88, 0.58, 0.02); q.box(...INK, x * 0.25, 0.32, 0.365, 0.03, 0.16, 0.02); }
    q.box('paint', '#f0f4f0', 0, 0.77, -0.42, 1.8, 1.05, 0.05); for (const x of [-0.92, 0.92]) q.box(...body, x, 0.77, -0.06, 0.07, 1.05, 0.78); q.box(...body, 0, 1.82, -0.06, 1.92, 0.26, 0.8); q.box('glow', L.strip || '#f4fff0', 0, 1.805, -0.1, 1.5, 0.015, 0.2);
    q.box('glass', '#c8e0e8', 0, 1.46, 0.31, 1.76, 0.36, 0.012); q.box(...edge, 0, 1.42, 0.31, 1.78, 0.045, 0.04); q.shape(...L.metal, q.geo.barrel, 0.4, (H + 2.08) / 2, -0.16, 0.34, H - 2.08, 0.34); // the sash, and the pipe out
    q.box('paint', '#e0b030', -0.72, 1.92, 0.345, 0.24, 0.08, 0.01); GEAR.burner(q, -0.5, 0.77, -0.05); GEAR.flasks(q, 0.05, 0.77, -0.08); GEAR.tubes(q, 0.55, 0.77, -0.05);
  },
  skeleton(q) {
    const b = ['paint', '#e8e0c8'], t = (a, c, r0, r1 = r0) => q.tube(...b, a, c, r0, r1), y = 0.12;
    q.shape(...q.L.dark, q.geo.barrel, 0, 0.03, -0.08, 0.6, 0.06, 0.6); q.tube(...q.L.metal, [0, 0.06, -0.1], [0, 1.42, -0.1], 0.016, 0.016);
    for (const s of [-1, 1]) { t([s * 0.1, y, 0], [s * 0.1, y + 0.36, 0.01], 0.024, 0.03); t([s * 0.1, y + 0.37, 0.01], [s * 0.08, y + 0.76, 0], 0.026, 0.034); q.box(...b, s * 0.1, y - 0.03, 0.05, 0.07, 0.035, 0.2); t([s * 0.2, 1.36, 0], [s * 0.25, 1.08, 0.01], 0.024); t([s * 0.25, 1.07, 0.01], [s * 0.26, 0.82, 0.06], 0.018); q.box(...b, s * 0.26, 0.72, 0.07, 0.05, 0.1, 0.025); t([0, 1.38, 0.02], [s * 0.2, 1.37, 0], 0.016); }
    q.box(...b, 0, 0.84, 0, 0.25, 0.1, 0.13); t([0, 0.9, -0.03], [0, 1.46, -0.03], 0.024); for (let i = 0; i < 5; i += q.few ? 2 : 1) q.shape(...b, q.geo.hoop, 0, 1.08 + i * 0.07, 0.01, 0.24 + Math.sin(0.6 + i * 0.5) * 0.08, 0.26, 0.2);
    q.shape(...b, q.geo.ball, 0, 1.58, 0, 0.2, 0.22, 0.23); q.box(...b, 0, 1.45, 0.05, 0.12, 0.06, 0.11); for (const x of [-0.045, 0.045]) q.box(...INK, x, 1.55, 0.095, 0.045, 0.045, 0.02); q.box(...INK, 0, 1.485, 0.106, 0.09, 0.012, 0.005);
  },
  apparatus(q) { // the great machine: a still, a lightning coil, a reactor, or a column of light
    const { L } = q, H = L.height;
    if (L.strip) {
      q.shape(...L.dark, q.geo.barrel, 0, 0.14, 0, 1.8, 0.28, 1.8); q.shape('glow', L.strip, q.geo.barrel, 0, 0.29, 0, 1.3, 0.02, 1.3); q.shape('glow', '#8cf4ff', q.geo.barrel, 0, H / 2, 0, 0.5, H - 0.5, 0.5); q.shape(...L.dark, q.geo.barrel, 0, H - 0.18, 0, 1.4, 0.36, 1.4);
      for (const [y, s] of [[0.75, 1.2], [1.2, 1.5], [1.65, 1.2]]) q.shape(...L.metal, q.geo.hoop, 0, y, 0, s, 1.6, s); for (const a of [0.8, 2.4, 3.9, 5.5]) q.tube(...L.metal, [Math.cos(a) * 0.8, 0.2, Math.sin(a) * 0.8], [Math.cos(a) * 0.6, H - 0.3, Math.sin(a) * 0.6], 0.05, 0.04); return;
    }
    if (L.style === 'rustic' || L.style === 'asian') {
      q.shape(...L.stone, q.geo.barrel, 0, 0.35, 0, 1.4, 0.7, 1.4); q.box('paint', '#181412', 0, 0.1, 0.68, 0.5, 0.4, 0.06); q.box('fire', '#fff', 0, 0.11, 0.715, 0.4, 0.2, 0.01); q.shape(...COPPER, q.geo.sphere, 0, 1.08, 0, 1.2, 1.1, 1.2); for (const y of [0.86, 1.3]) q.shape('paint', '#7c4824', q.geo.hoop, 0, y, 0, 1.12, 0.5, 1.12);
      q.shape(...COPPER, q.geo.cone, 0, 1.86, 0, 0.7, 0.7, 0.7); q.tube(...COPPER, [0, 2.12, 0], [0.62, 1.75, 0.5], 0.07, 0.05); q.tube(...COPPER, [0.62, 1.75, 0.5], [0.74, 0.7, 0.74], 0.05, 0.035); q.shape('planks', '#a87c50', q.geo.barrel, 0.75, 0.3, 0.75, 0.42, 0.6, 0.42); q.shape('glow', '#60e080', q.geo.barrel, 0.75, 0.6, 0.75, 0.34, 0.02, 0.34); return;
    }
    if (L.style === 'classic') {
      q.box(...L.dark, 0, 0, 0, 1.7, 0.12, 1.7); q.box(...L.wood, 0, 0.12, 0, 1.5, 0.24, 1.5); for (let i = 0; i < 4; i++) q.shape(...COPPER, q.geo.hoop, 0, 0.44 + i * 0.07, 0, 1.2, 0.7, 1.2); q.shape(...COPPER, q.geo.barrel, 0, 1.06, 0, 0.34, 1.4, 0.34); for (let i = 0; i < 9; i++) q.shape('paint', '#8c5028', q.geo.barrel, 0, 0.5 + i * 0.14, 0, 0.36, 0.03, 0.36);
      q.shape('paint', '#d0d4d8', q.geo.sphere, 0, 1.86, 0, 0.84, 0.3, 0.84); for (let i = 0; i < 6; i++) { const a = i * 1.05 + q.r(), at = [Math.cos(a) * 0.4, 1.86, Math.sin(a) * 0.4], on = [Math.cos(a + 0.2) * 0.62, 1.94 + q.r() * 0.2, Math.sin(a + 0.2) * 0.62]; q.tube('glow', '#c8dcff', at, on, 0.018, 0.012); q.spike('glow', '#a8c4ff', on, [Math.cos(a - 0.1) * 0.86, 1.6 + q.r() * 0.6, Math.sin(a - 0.1) * 0.86], 0.014); }
      for (const [x, z] of [[-0.6, 0.6], [0.6, 0.6]]) { q.shape(...L.metal, q.geo.barrel, x, 0.52, z, 0.2, 0.32, 0.2); q.shape('paint', '#e8e4d8', q.geo.ball, x, 0.74, z, 0.13, 0.13, 0.13); } return;
    }
    const skin = L.style === 'mid' ? ['paint', '#b8c8c4'] : STEEL;
    q.shape('paint', '#3c4248', q.geo.barrel, 0, 0.06, 0, 1.8, 0.12, 1.8); q.shape('paint', '#e0b030', q.geo.barrel, 0, 0.125, 0, 1.6, 0.01, 1.6); q.shape('paint', '#4c5258', q.geo.barrel, 0, 0.13, 0, 1.45, 0.02, 1.45); for (const a of [0.8, 2.4, 3.9, 5.5]) q.tube(...L.metal, [Math.cos(a) * 0.68, 0.1, Math.sin(a) * 0.68], [Math.cos(a) * 0.46, 0.8, Math.sin(a) * 0.46], 0.06, 0.06);
    q.shape(...skin, q.geo.sphere, 0, 1.2, 0, 1.4, 1.4, 1.4); for (const y of [0.84, 1.56]) q.shape(...L.metal, q.geo.hoop, 0, y, 0, 1.26, 1.6, 1.26); q.shape(...L.metal, q.geo.disc, 0, 1.24, 0.66, 0.56, 0.56, 0.12); q.shape('glow', L.style === 'mid' ? '#70f0a0' : '#70d8ff', q.geo.disc, 0, 1.24, 0.725, 0.4, 0.4, 0.02);
    for (const s of [-1, 1]) { q.tube(...L.metal, [s * 0.6, 1.4, 0], [s * 0.86, 1.6, 0], 0.09, 0.09); q.tube(...L.metal, [s * 0.86, 1.6, 0], [s * 0.86, H, 0], 0.09, 0.09); } q.shape(...L.metal, q.geo.barrel, 0, (H + 1.8) / 2, 0, 0.36, H - 1.8, 0.36);
    q.box('paint', '#34383c', 0.62, 0.1, 0.66, 0.4, 0.62, 0.3); for (let i = 0; i < 4; i++) q.box('glow', ['#ff5a3c', '#ffc83c', '#5cf08c', '#5cc8f0'][i], 0.5 + i * 0.08, 0.56, 0.815, 0.045, 0.045, 0.01);
  },

  // Gun range and hardware
  lane(q) { // a booth: you stand in front of it and fire over the shelf
    const { L } = q; for (const s of [-1, 1]) { q.box('paint', '#59636b', s * 0.475, 0, 0, 0.05, 1.42, 0.9); q.box(...L.metal, s * 0.475, 0, 0.44, 0.06, 1.44, 0.03); }
    q.box('paint', '#3c444c', 0, 0, -0.24, 0.9, 0.7, 0.05); q.box(...L.wood, 0, 0.7, -0.06, 0.9, 0.05, 0.6); q.box('paint', '#e8c030', 0, 0.56, -0.205, 0.24, 0.12, 0.02);
    if (q.r() < 0.6) q.good(tone(q, PISTOLS), -0.14, 0.77, 0.04, flat); if (q.r() < 0.7) q.good('ammo', 0.27, 0.75, -0.1, { tint: tone(q, AMMO), size: 0.9 });
    if (q.r() < 0.35) for (const s of [-1, 1]) q.shape('paint', '#c83c2c', q.geo.barrel, -0.22 + s * 0.07, 0.8, -0.22, 0.09, 0.1, 0.09);
  },
  target(q) {
    for (const s of [-1, 1]) { q.box(...q.L.metal, s * 0.24, 0, 0, 0.04, 1.36, 0.04); q.box(...q.L.metal, s * 0.24, 0, 0, 0.06, 0.04, 0.5); }
    q.box('paint', '#ece4cc', 0, 0.42, 0.03, 0.56, 0.94, 0.015);
    const rings = q.r() < 0.4, disc = (c, y, s, z) => q.shape('paint', c, q.geo.disc, 0, y, z, s, s, 0.006);
    if (rings) ['#26282c', '#ece4cc', '#26282c', '#ece4cc', '#c83428'].forEach((c, i) => disc(c, 0.9, 0.5 - i * 0.1, 0.042 + i * 0.004));
    else { q.box(...INK, 0, 0.46, 0.04, 0.36, 0.52, 0.008); q.box(...INK, 0, 0.96, 0.04, 0.12, 0.08, 0.008); disc('#26282c', 1.12, 0.22, 0.044); disc('#ece4cc', 0.78, 0.16, 0.052); disc('#c83428', 0.78, 0.07, 0.057); }
    for (let i = 0; i < 5; i++) q.box('paint', '#8c8474', (q.r() - 0.5) * 0.4, 0.55 + q.r() * 0.6, 0.064, 0.022, 0.022, 0.004);
  },
  lumber(q) { for (const x of [-0.6, 0.6]) q.box(...q.L.metal, x, 0, 0, 0.08, 0.08, 0.86); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if (i < 3 || q.r() < 0.6) q.box('planks', tone(q, ['#e8c898', '#d8b480', '#f0d4a8']), (q.r() - 0.5) * 0.08, 0.08 + i * 0.1, -0.31 + j * 0.205, 1.8, 0.09, 0.19); },
  ladder(q) { const c = ['paint', '#e0a020']; for (const s of [-1, 1]) for (const f of [-1, 1]) q.tube(...(f > 0 ? c : q.L.metal), [s * 0.26, 0, f * 0.36], [s * 0.17, 1.66, f * 0.05], 0.025, 0.025); for (let i = 1; i < 6; i++) { const y = i * 0.28; q.box(...q.L.metal, 0, y, 0.36 - 0.31 * y / 1.66, 0.52 - 0.18 * y / 1.66, 0.03, 0.09); } q.box(...c, 0, 1.64, 0, 0.4, 0.04, 0.2); },

  // Trades
  anvil(q) { q.shape('timber', '#7c5c40', q.geo.barrel, 0, 0.2, 0, 0.5, 0.4, 0.5); q.box('paint', '#44464c', 0, 0.4, 0, 0.3, 0.1, 0.26); q.box('paint', '#54565c', 0, 0.5, 0, 0.62, 0.14, 0.24); q.shape('paint', '#54565c', q.geo.cone, 0.38, 0.58, 0, 0.2, 0.12, 0.2); },
  forge(q) { const s = q.L.stone; q.box(...s, 0, 0, 0, 1.9, 0.6, 0.86); q.box('paint', '#1c1816', 0, 0.6, 0.04, 1.3, 0.03, 0.6); q.box('fire', '#fff', 0, 0.62, 0.04, 0.9, 0.08, 0.4); q.box(...s, 0, 0.6, -0.34, 1.9, 1.3, 0.18); for (const x of [-0.85, 0.85]) q.box(...s, x, 0.6, 0, 0.2, 0.8, 0.8); q.box(...s, 0, 1.4, -0.04, 1.9, 0.5, 0.78); q.box(...s, 0, 1.9, -0.16, 0.9, q.L.height - 1.9, 0.5); },
  tyres(q) { for (let i = 0; i < 4; i++) q.shape('paint', i % 2 ? '#2a2a2c' : '#343438', q.geo.barrel, (q.r() - 0.5) * 0.06, 0.1 + i * 0.19, 0, 0.7, 0.18, 0.7); q.shape('paint', '#141416', q.geo.barrel, 0, 0.765, 0, 0.36, 0.01, 0.36); },
  machine(q) { const { L } = q; q.box(...(L.style === 'future' ? L.dark : L.metal), 0, 0, -0.06, 0.88, 1.6, 0.76); q.box('paint', '#24282c', 0, 0.9, 0.325, 0.66, 0.5, 0.01); q.box('glow', L.strip || '#7cdc8c', -0.1, 1.05, 0.335, 0.36, 0.26, 0.01); for (let i = 0; i < 3; i++) q.box('glow', ['#ff5a3c', '#ffc83c', '#5cf08c'][i], 0.22, 1 + i * 0.12, 0.335, 0.05, 0.05, 0.01); q.box(...L.dark, 0, 0.1, 0.325, 0.66, 0.6, 0.02); for (let i = 0; i < 5; i++) q.box(...L.metal, 0, 0.16 + i * 0.1, 0.34, 0.56, 0.03, 0.01); },
  barberchair(q) { const c = '#a82c2c'; q.shape('paint', '#c4c8cc', q.geo.barrel, 0, 0.04, 0, 0.6, 0.08, 0.6); q.shape('paint', '#c4c8cc', q.geo.barrel, 0, 0.2, 0, 0.14, 0.32, 0.14); q.box('paint', c, 0, 0.36, 0, 0.54, 0.12, 0.54); q.box('paint', c, 0, 0.48, -0.25, 0.5, 0.56, 0.1); q.box('paint', c, 0, 1.06, -0.25, 0.26, 0.14, 0.09); for (const x of [-0.31, 0.31]) q.box('paint', '#d8dcdc', x, 0.62, 0, 0.08, 0.05, 0.44); q.box('paint', '#c4c8cc', 0, 0.12, 0.4, 0.4, 0.04, 0.16); },
  arcade(q) { const c = tone(q, ['#7c2c8c', '#1c4c9c', '#c83c3c', '#1c7c6c']); q.box('paint', c, 0, 0, -0.1, 0.72, 0.74, 0.66); q.box('paint', shade(c, 0.8), 0, 0.74, 0.02, 0.72, 0.08, 0.6); q.box('paint', '#16161c', 0, 0.8, -0.24, 0.72, 0.72, 0.38); q.box('glow', tone(q, ['#40c8f0', '#f060c0', '#60f080', '#f0c040']), 0, 0.92, -0.04, 0.54, 0.44, 0.01); q.box('paint', c, 0, 1.52, -0.16, 0.72, 0.24, 0.52); q.box('glow', '#fff0a0', 0, 1.57, 0.105, 0.6, 0.13, 0.01); for (const s of [-1, 1]) q.box('paint', c, s * 0.37, 0.74, -0.14, 0.04, 1.02, 0.6); q.shape('paint', '#f04040', q.geo.ball, -0.15, 0.92, 0.18, 0.08, 0.08, 0.08); },
  records(q) { // two rows of bins full of sleeves
    const { L } = q; q.box(...L.dark, 0, 0, 0, 1.8, 0.1, 0.8); q.box(...L.wood, 0, 0.1, 0, 1.94, 0.46, 0.94); q.box(...L.dark, 0, 0.56, 0, 1.94, 0.02, 0.94);
    for (const s of [-1, 1]) { q.box(...L.wood, 0, 0.58, s * 0.45, 1.94, 0.16, 0.04); for (const x of [-0.95, -0.475, 0, 0.475, 0.95]) q.box(...L.wood, x, 0.58, s * 0.23, 0.03, 0.2, 0.42); }
    for (const s of [-1, 1]) for (const x of [-0.71, -0.237, 0.237, 0.71]) for (let n = q.few ? 3 : 6; n--;) if (q.r() < 0.92) sleeve(q, x, 0.58 + q.r() * 0.03, s * (0.39 - n * (q.few ? 0.12 : 0.062)), s, n > 0);
  },
  jukebox(q) { q.box('paint', '#7c3c24', 0, 0, -0.08, 0.86, 1.12, 0.62); q.shape('paint', '#7c3c24', q.geo.disc, 0, 1.12, -0.08, 0.86, 0.86, 0.62); for (const [s, c] of [[0.8, '#ffb040'], [0.66, '#ff5080'], [0.5, '#60d8f0']]) { q.shape('glow', c, q.geo.disc, 0, 1.12, 0.24 + (0.8 - s) * 0.05, s, s, 0.02); for (const x of [-1, 1]) q.box('glow', c, x * s / 2 * 0.93, 0.2, 0.24, 0.05, 0.92, 0.02); } q.box('paint', '#e8dcc0', 0, 0.62, 0.26, 0.4, 0.3, 0.02); q.box('paint', '#d4d8dc', 0, 0.16, 0.25, 0.44, 0.34, 0.02); },
  piano(q) { const m = ['timber', '#6a3c28']; q.box(...m, 0, 0, -0.24, 1.7, 1.1, 0.42); q.box(...m, 0, 0.56, 0.1, 1.7, 0.1, 0.36); q.box('paint', '#f4f0e4', 0, 0.66, 0.16, 1.5, 0.02, 0.18); for (let i = 0; i < 15; i++) if (![2, 6, 9, 13].includes(i)) q.box('paint', '#1c1c20', -0.7 + i * 0.1, 0.68, 0.12, 0.05, 0.02, 0.1); for (const x of [-0.78, 0.78]) q.box(...m, x, 0, 0.2, 0.09, 0.56, 0.09); q.box('paint', '#f0e8d0', 0, 0.86, -0.01, 0.4, 0.26, 0.02); },
  tv(q) { const { L, era } = q; q.box(...L.dark, 0, 0, -0.1, 0.9, 0.42, 0.56); if (era === 'modern' || era === 'future') { q.box('paint', '#1c1e22', 0, 0.48, -0.1, 0.96, 0.56, 0.04); q.box('glow', '#7cacd0', 0, 0.51, -0.075, 0.9, 0.5, 0.01); } else if (MID.includes(era) || era === 'nineties') { q.box(...(MID.includes(era) ? L.wood : ['paint', '#2c2c30']), 0, 0.42, -0.1, 0.74, 0.54, 0.5); q.box('glow', '#90b0b8', -0.06, 0.5, 0.155, 0.48, 0.38, 0.01); } else { q.shape('paint', '#7c5c8c', q.geo.barrel, 0, 0.6, -0.1, 0.2, 0.36, 0.2); q.box(...L.wood, 0.26, 0.42, -0.1, 0.22, 0.16, 0.3); } },
  hologram(q) { q.shape(...q.L.dark, q.geo.barrel, 0, 0.12, 0, 0.8, 0.24, 0.8); q.shape('glow', '#5ff0ff', q.geo.barrel, 0, 0.25, 0, 0.66, 0.02, 0.66); for (let i = 0; i < 4; i++) q.shape('glow', ['#2ca8c8', '#3cc8e0', '#5ff0ff', '#a8f8ff'][i], q.geo.barrel, 0, 0.5 + i * 0.2, 0, 0.44 - Math.abs(i - 1.5) * 0.14, 0.015, 0.44 - Math.abs(i - 1.5) * 0.14); q.shape('glow', '#8cf4ff', q.geo.ball, 0, 0.8, 0, 0.2, 0.2, 0.2); },
  armour(q) { const s = ['paint', '#a4a8b0'], d = ['paint', '#70747c']; q.box(...q.L.dark, 0, 0, 0, 0.6, 0.1, 0.5); for (const x of [-0.11, 0.11]) q.box(...s, x, 0.1, 0, 0.16, 0.66, 0.18); q.box(...s, 0, 0.76, 0, 0.44, 0.54, 0.28); q.box(...d, 0, 0.74, 0, 0.46, 0.07, 0.3); for (const x of [-0.3, 0.3]) { q.shape(...s, q.geo.ball, x, 1.24, 0, 0.24, 0.2, 0.26); q.box(...s, x, 0.72, 0, 0.12, 0.46, 0.14); } q.shape(...s, q.geo.ball, 0, 1.47, 0, 0.26, 0.32, 0.28); q.box('paint', '#1c1c20', 0, 1.47, 0.13, 0.18, 0.03, 0.03); q.shape('paint', q.L.cloth[0], q.geo.cone, 0, 1.7, -0.04, 0.09, 0.24, 0.16); },
  screen(q) { const { L } = q; for (let i = 0; i < 3; i++) { const x = -0.62 + i * 0.62, z = i % 2 ? 0.08 : -0.08; q.box('paint', '#f4ecd4', x, 0.12, z, 0.56, 1.5, 0.02); for (const s of [-0.29, 0.29]) q.box(...L.dark, x + s, 0, z, 0.05, 1.72, 0.05); for (const y of [0.1, 0.62, 1.14, 1.64]) q.box(...L.dark, x, y, z, 0.6, 0.04, 0.04); } },
  hearth(q) {
    const s = q.L.stone; if (q.L.style === 'future') { q.box(...q.L.dark, 0, 0, -0.2, 1.9, 1.5, 0.5); q.box('glow', '#ff9040', 0, 0.4, 0.06, 1.4, 0.16, 0.01); q.box('glow', '#ffc070', 0, 0.46, 0.07, 1.2, 0.05, 0.01); return; }
    for (const x of [-0.75, 0.75]) q.box(...s, x, 0, -0.1, 0.4, 1, 0.74); q.box(...s, 0, 1, -0.1, 1.9, 0.26, 0.74); q.box(...s, 0, 1.26, -0.26, 1.2, q.L.height - 1.26, 0.44); q.box('paint', '#181412', 0, 0, -0.42, 1.1, 1, 0.06); q.box(...q.L.dark, 0, 1.26, 0, 2, 0.08, 0.86);
    for (const [x, r] of [[-0.2, 0.09], [0.14, 0.1], [0, 0.08]]) q.tube('timber', '#4c3426', [x - 0.28, 0.1, -0.1], [x + 0.28, 0.12 + r, -0.2], 0.06, 0.05);
    for (let i = 0; i < 5; i++) q.shape('fire', '#fff', q.geo.cone, -0.26 + i * 0.13, 0.32 + q.r() * 0.08, -0.18 + q.r() * 0.08, 0.2, 0.3 + q.r() * 0.26, 0.16);
  },

  // Underground
  pillar(q) {
    const { L } = q, H = L.height; if (L.props) { q.box('timber', '#8c6440', 0, 0, 0, 0.3, H, 0.3); q.box('timber', '#7a5638', 0, H - 0.3, 0, 1, 0.24, 0.3); return; }
    if (L.style === 'future' || q.era === 'nineties') { q.box(...L.wall, 0, 0, 0, 0.7, H, 0.7); q.box('glow', L.strip || '#7cf0d0', 0, 0.2, 0.355, 0.08, H - 0.6, 0.01); return; }
    q.box(...L.wall, 0, 0, 0, 0.9, 0.24, 0.9); q.shape(...L.wall, q.geo.barrel, 0, H / 2, 0, 0.64, H, 0.64); q.box(...L.wall, 0, H - 0.26, 0, 0.9, 0.26, 0.9);
  },
  statue(q) { const { L } = q, s = [L.stone[0], '#b8b4a8']; if (['west', 'modern', 'fifties', 'seventies', 'nineties', 'future'].includes(q.era)) return DRAW.machine(q); q.box(...s, 0, 0, 0, 0.8, 0.4, 0.8); q.shape(...s, q.geo.cone, 0, 0.95, 0, 0.62, 1.2, 0.5); q.box(...s, 0, 1, 0, 0.5, 0.3, 0.28); q.shape(...s, q.geo.ball, 0, 1.5, 0, 0.26, 0.32, 0.28); if (q.era !== 'japan') { q.box(...s, 0, 0.5, 0.26, 0.08, 0.72, 0.05); q.box(...s, 0, 1.12, 0.26, 0.28, 0.06, 0.05); } },
  coffin(q) {
    const { L } = q, s = [L.stone[0], '#a8a498']; if (['future', 'nineties'].includes(q.era)) { q.box(...L.dark, 0, 0, 0, 0.84, 0.3, 1.86); q.shape('glow', '#3c9cb0', q.geo.ball, 0, 0.36, 0, 0.68, 0.5, 1.6); return; }
    q.box(...s, 0, 0, 0, 0.9, 0.12, 1.9); q.box(...s, 0, 0.12, 0, 0.74, 0.44, 1.72); const slip = q.r() < 0.35 ? 0.08 : 0; q.box(...s, slip, 0.56, slip * 0.6, 0.84, 0.12, 1.82); q.box(...s, slip, 0.68, slip * 0.6 + 0.1, 0.1, 0.03, 1); q.box(...s, slip, 0.68, slip * 0.6 - 0.2, 0.42, 0.03, 0.1);
  },
  altar(q) { const { L } = q, s = [L.stone[0], '#b4aea0']; q.box(...s, 0, 0, 0, 1.9, 0.12, 0.92); q.box(...s, 0, 0.12, 0, 1.5, 0.56, 0.6); q.box(...s, 0, 0.68, 0, 1.76, 0.1, 0.78); q.box('paint', L.cloth[0], 0, 0.785, 0, 0.6, 0.01, 0.8); q.box('paint', L.cloth[0], 0, 0.36, 0.4, 0.6, 0.42, 0.01); for (const x of [-0.6, 0.6]) { q.shape('paint', '#f0e8d0', q.geo.barrel, x, 0.92, 0, 0.09, 0.28, 0.09); q.shape('fire', '#fff', q.geo.cone, x, 1.12, 0, 0.05, 0.12, 0.05); } },
  throne(q) { const { L } = q, m = L.style === 'future' || q.era === 'nineties' ? L.dark : L.stone; q.box(...m, 0, 0, 0, 0.98, 0.16, 0.98); q.box(...m, 0, 0.16, -0.05, 0.8, 0.34, 0.7); q.box('paint', L.cloth[0], 0, 0.5, 0, 0.62, 0.07, 0.56); q.box(...m, 0, 0.16, -0.38, 0.88, 1.6, 0.16); q.box('paint', L.cloth[0], 0, 0.6, -0.295, 0.56, 0.9, 0.02); for (const x of [-0.36, 0.36]) { q.box(...m, x, 0.5, -0.02, 0.14, 0.26, 0.66); q.shape('paint', '#c8a040', q.geo.ball, x, 1.8, -0.38, 0.16, 0.16, 0.16); } if (L.strip) q.box('glow', L.strip, 0, 1.6, -0.29, 0.7, 0.05, 0.02); },
  campfire(q) { if (['modern', 'fifties', 'seventies', 'nineties', 'future'].includes(q.era)) { q.box('paint', '#c8502c', 0, 0, 0, 0.4, 0.34, 0.3); q.box('glow', q.L.light, 0, 0.34, 0, 0.3, 0.2, 0.2); q.box('paint', '#34363a', 0, 0.54, 0, 0.36, 0.05, 0.26); return; } for (let i = 0; i < 9; i++) { const a = i * 0.7; q.shape('rock', '#8c8880', q.geo.ball, Math.cos(a) * 0.36, 0.07, Math.sin(a) * 0.36, 0.2, 0.17, 0.2); } for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; q.tube('timber', '#4c3426', [Math.cos(a) * 0.3, 0.05, Math.sin(a) * 0.3], [0, 0.26, 0], 0.05, 0.04); } for (let i = 0; i < 6; i++) q.shape('fire', '#fff', q.geo.cone, (q.r() - 0.5) * 0.24, 0.28 + q.r() * 0.08, (q.r() - 0.5) * 0.24, 0.17, 0.34 + q.r() * 0.26, 0.17); },
  minecart(q) { for (const z of [-0.3, 0.3]) q.box('paint', '#5c5450', 0, 0.02, z, 2, 0.05, 0.06); for (const x of [-0.75, -0.25, 0.25, 0.75]) q.box('timber', '#6c4c34', x, 0, 0, 0.14, 0.03, 0.86); for (const x of [-0.45, 0.45]) for (const z of [-0.3, 0.3]) q.shape('paint', '#3c3a3a', q.geo.wheel, x, 0.17, z, 0.26, 0.26, 0.07); q.box('paint', '#54504c', 0, 0.22, 0, 1.4, 0.08, 0.66); for (const z of [-0.34, 0.34]) q.box('corrugated', '#8c6c54', 0, 0.28, z, 1.46, 0.44, 0.05); for (const x of [-0.72, 0.72]) q.box('corrugated', '#8c6c54', x, 0.28, 0, 0.05, 0.44, 0.7); for (let i = 0; i < 10; i++) q.shape('rock', i % 3 ? '#8c7c68' : '#e0b040', q.geo.ball, -0.55 + (i % 5) * 0.27, 0.68, i < 5 ? -0.14 : 0.14, 0.32, 0.26, 0.3); },
  console(q) {
    const { L } = q;
    if (q.level.kind === 'military') {
      for (const x of [-0.79, 0.79]) q.box(...L.wood, x, 0, 0, 0.27, 0.68, 0.79);
      q.box(...INK, 0, 0.64, 0, 1.94, 0.08, 0.88);
      for (const side of [-1, 1]) {
        const x = side * 0.45;
        q.box(...L.metal, x, 0.72, -0.26, 0.09, 0.22, 0.09);
        q.box(...INK, x, 0.84, -0.27, 0.87, 0.52, 0.085);
        q.panel(side < 0 ? 'ops' : 'chart', q.name, x, 0.88, -0.22, 0.81, 0.44);
        q.box(...L.metal, x, 0.72, 0.16, 0.56, 0.028, 0.23);
        for (let i = 0; i < 4; i++) q.box(...INK, x, 0.748, 0.09 + 0.05 * i, 0.52, 0.01, 0.036);
        q.box('glow', '#67f0ce', x + 0.36, 0.72, 0.19, 0.045, 0.02, 0.045);
      }
      return;
    }
    q.box(...L.metal, 0, 0, -0.06, 1.88, 0.62, 0.7); q.box('paint', '#34383c', 0, 0.62, 0, 1.88, 0.06, 0.82); q.box(...L.metal, 0, 0.68, -0.32, 1.88, 0.5, 0.2); for (let i = 0; i < 3; i++) q.box('glow', ['#5cd88c', '#ffb84c', '#5cc8f0'][(i + (q.r() * 3 | 0)) % 3], -0.6 + i * 0.6, 0.76, -0.215, 0.44, 0.32, 0.01); for (let i = 0; i < 16; i++) q.box(q.r() < 0.3 ? 'glow' : 'paint', tone(q, ['#f05c3c', '#f0d04c', '#e8e8e0', '#5cc86c']), -0.8 + i * 0.105, 0.68, 0.14 + (i % 2) * 0.12, 0.06, 0.03, 0.06); },
  tank(q) { const { L } = q; q.shape(...L.dark, q.geo.barrel, 0, 0.14, 0, 0.9, 0.28, 0.9); if (['future', 'nineties'].includes(q.era)) { q.shape('glow', q.r() < 0.5 ? '#1c7c74' : '#2c8c5c', q.geo.barrel, 0, 1, 0, 0.66, 1.44, 0.66); q.shape('glow', '#8cf0d0', q.geo.ball, 0, 0.95, 0.2, 0.3, 0.7, 0.3); } else q.shape('paint', '#6c7c70', q.geo.barrel, 0, 1, 0, 0.8, 1.44, 0.8); q.shape(...L.dark, q.geo.barrel, 0, 1.82, 0, 0.9, 0.24, 0.9); for (const a of [0.8, 2.4, 3.9, 5.5]) q.box(...L.metal, Math.cos(a) * 0.4, 0.28, Math.sin(a) * 0.4, 0.06, 1.44, 0.06); },
  valve(q) { q.shape('paint', '#6c6c5c', q.geo.barrel, 0, 0.35, -0.1, 0.34, 0.7, 0.34); q.shape('paint', '#7c7c6c', q.geo.barrel, 0, 0.72, -0.1, 0.44, 0.1, 0.44); q.box('paint', '#5c5c50', 0, 0.45, 0.1, 0.12, 0.12, 0.3); q.shape('paint', '#b83c2c', q.geo.wheel, 0, 0.51, 0.28, 0.5, 0.5, 0.06); q.shape('paint', '#7c2820', q.geo.wheel, 0, 0.51, 0.3, 0.34, 0.34, 0.06); },
  stalagmite(q) { const c = q.L.wall[1], h = 1.7 + q.r() * 0.6; q.shape('rock', c, q.geo.cone, 0, h / 2, 0, 0.8, h, 0.8); q.shape('rock', shade(c, 0.9), q.geo.cone, 0.26, 0.4, 0.18, 0.46, 0.8, 0.46); q.shape('rock', shade(c, 1.08), q.geo.cone, -0.26, 0.28, 0.2, 0.36, 0.56, 0.36); },
  boulder(q) { const c = q.L.wall[1]; q.shape('rock', c, q.geo.ball, 0, 0.3, 0, 0.9, 0.75, 0.82); q.shape('rock', shade(c, 0.88), q.geo.ball, 0.28, 0.14, 0.26, 0.42, 0.34, 0.4); },
  crystal(q) { const c = tone(q, q.era === 'west' ? ['#ffb84c', '#ffd880'] : ['#6cc8f0', '#b07cf0', '#70f0c0']); for (let i = 0; i < 6; i++) { const a = i * 1.05, h = 0.4 + q.r() * 0.55; q.spike('glow', shade(c, 0.45 + q.r() * 0.35), [Math.cos(a) * 0.14, 0, Math.sin(a) * 0.14], [Math.cos(a) * (0.2 + q.r() * 0.2), h, Math.sin(a) * (0.2 + q.r() * 0.2)], 0.1); } q.shape('rock', '#7c7870', q.geo.ball, 0, 0.05, 0, 0.7, 0.22, 0.7); },

  // Lying on the floor
  rug(q) { const [a, b] = q.L.rug; q.box('carpet', a, 0, 0, 0, 2.8, 0.018, 1.8); q.box('carpet', b, 0, 0.004, 0, 2.5, 0.018, 1.5); q.box('carpet', a, 0, 0.008, 0, 2.3, 0.018, 1.3); q.box('carpet', b, 0, 0.012, 0, 0.8, 0.018, 0.5); },
  mat(q) { q.box('carpet', '#5c4c3c', 0, 0, 0, 0.9, 0.02, 0.6); },
  bones(q) { const c = '#d8d0b8'; for (let i = 0; i < 5; i++) { const a = q.r() * 3.1, x = (q.r() - 0.5) * 0.5, z = (q.r() - 0.5) * 0.5; q.tube('paint', c, [x - Math.cos(a) * 0.14, 0.03, z - Math.sin(a) * 0.14], [x + Math.cos(a) * 0.14, 0.04, z + Math.sin(a) * 0.14], 0.022, 0.022); } q.shape('paint', c, q.geo.ball, 0.1, 0.09, -0.1, 0.17, 0.17, 0.2); },
  rubble(q) { for (let i = 0; i < 7; i++) { const s = 0.1 + q.r() * 0.2; q.shape(q.L.wall[0] === 'rock' ? 'rock' : q.L.wall[0], q.L.wall[1], q.geo.ball, (q.r() - 0.5) * 0.7, s * 0.25, (q.r() - 0.5) * 0.7, s, s * 0.8, s); } },
  mushrooms(q) { const c = tone(q, q.era === 'future' ? ['#5cf0d0', '#c070f0'] : ['#c85c3c', '#c8a878', '#5cb8c8']); for (let i = 0; i < 5; i++) { const x = (q.r() - 0.5) * 0.6, z = (q.r() - 0.5) * 0.6, h = 0.08 + q.r() * 0.16; q.shape('paint', '#e8dcc4', q.geo.barrel, x, h / 2, z, 0.05, h, 0.05); q.shape(c === '#c85c3c' || c === '#c8a878' ? 'paint' : 'glow', c, q.geo.dome, x, h, z, 0.18, 0.16, 0.18); } },
  drain(q) { q.box('paint', '#3c4040', 0, 0, 0, 0.6, 0.01, 0.6); for (let i = 0; i < 5; i++) q.box('paint', '#101212', -0.2 + i * 0.1, 0.004, 0, 0.05, 0.01, 0.46); },

  // On the walls: the wall is at z = -0.5
  sconce(q) {
    const { L } = q, z = L.rough ? -0.2 : -0.42, c = q.glow; if (L.rough && !['cage', 'sky'].includes(L.fitting)) { q.tube('timber', '#6c4a30', [0, 0, z], [0, 1.3, z], 0.05, 0.04); }
    if (L.fitting === 'sky' && L.rough) { for (let i = 0; i < 4; i++) q.shape('glow', L.sky, q.geo.ball, (q.r() - 0.5) * 0.9, 2.5, (q.r() - 0.5) * 0.7, 0.5 + q.r() * 0.4, 0.5, 0.4 + q.r() * 0.3); return; } // a break in the rock
    if (L.fitting === 'sky') { q.box('glow', L.sky, 0, 1.55, -0.485, 0.34, 0.75, 0.02); for (const x of [-0.2, 0.2]) q.box(...L.dark, x, 1.5, -0.47, 0.06, 0.85, 0.06); return; }
    if (L.fitting === 'bowl') { q.shape('paint', '#2c2826', q.geo.dome, 0, 1.5, z + 0.1, 0.4, -0.36, 0.4); q.shape('glow', c, q.geo.ball, 0, 1.52, z + 0.1, 0.34, 0.16, 0.34); q.box('paint', '#2c2826', 0, 1.36, z - 0.05, 0.08, 0.1, 0.3); return; }
    if (L.fitting === 'crystal') { for (let i = 0; i < 5; i++) q.spike('glow', shade(c, 0.6 + q.r() * 0.5), [0, 1.45, z - 0.02], [(i - 2) * 0.12, 1.75 + q.r() * 0.2 - Math.abs(i - 2) * 0.1, z + 0.12 + q.r() * 0.1], 0.06); return; }
    if (['cage', 'panel', 'globe', 'strip'].includes(L.fitting)) { q.box(...L.dark, 0, 1.7, z, 0.3, 0.12, 0.14); q.box('glow', c, 0, 1.52, z + 0.02, 0.24, 0.18, 0.12); if (L.rough) q.box(...L.dark, 0, 0, z, 0.06, 1.7, 0.06); return; } // electric
    if (L.fitting === 'paper') { q.box('paint', '#3c2c24', 0, 1.86, z, 0.2, 0.03, 0.2); q.shape('glow', c, q.geo.ball, 0, 1.68, z + 0.06, 0.26, 0.34, 0.26); return; }
    if (L.fitting === 'lantern' || L.fitting === 'gas') { q.box('paint', '#3c3834', 0, 1.8, z - 0.02, 0.18, 0.04, 0.2); q.box('glow', c, 0, 1.58, z, 0.12, 0.2, 0.12); q.box('paint', '#3c3834', 0, 1.53, z, 0.18, 0.05, 0.18); return; }
    q.tube('timber', '#5c4030', [0, 1.28, z], [0, 1.56, z + 0.1], 0.035, 0.05); q.box('paint', '#2c2a28', 0, 1.36, z - 0.03, 0.12, 0.08, 0.12);
    for (let i = 0; i < 3; i++) q.shape(...(L.flame ? ['glow', L.flame] : ['fire', '#fff']), q.geo.cone, (q.r() - 0.5) * 0.06, 1.68 + q.r() * 0.05, z + 0.12, 0.13, 0.26 + q.r() * 0.12, 0.13);
  },
  banner(q) {
    if (['Smithy', 'Armory', 'Guardhouse', 'Watch House', 'Tavern', 'Inn', 'Castle Dungeon'].includes(q.name) && q.r() < 0.5) { // crossed blades behind a shield
      const what = tone(q, ['sword', 'axe']); for (const s of [-1, 1]) q.good(what, -s * 0.27, 1.24, -0.46 + s * 0.015, { roll: -s * 0.72 }); q.good(tone(q, ['shield', 'buckler']), 0, 1.36, -0.4, { tint: tone(q, HERALD), size: 0.85 }); return;
    }
    const c = tone(q, q.L.cloth.slice(0, 2)); q.box(...q.L.dark, 0, 2.2, -0.44, 0.76, 0.05, 0.05); q.box('paint', c, 0, 1.2, -0.46, 0.62, 1, 0.02); q.box('paint', q.L.cloth[2], 0, 1.55, -0.445, 0.24, 0.34, 0.01); for (const x of [-0.27, 0.27]) q.box('paint', q.L.cloth[2], x, 1.2, -0.445, 0.04, 1, 0.01);
  },
  picture(q) {
    if (q.L.cinema) return q.panel('poster', q.r() < 0.5, 0, 1.04, -0.47, 0.9, 1.27);
    const { L, name } = q, r = q.r();
    if (L.style === 'asian') { q.box('paint', '#f0e8d0', 0, 1.05, -0.47, 0.36, 0.95, 0.02); q.box('paint', '#34302c', 0.02, 1.35, -0.455, 0.1, 0.36, 0.01); q.box('paint', '#b03428', 0.08, 1.2, -0.455, 0.07, 0.07, 0.01); return; }
    if (q.level.kind === 'lab' && r < 0.7) { // a table of the elements, or the solar system
      const dark = r > 0.4; q.box('paint', dark ? '#1c2844' : '#f4f0e4', 0, 1.2, -0.48, 0.94, 0.66, 0.012);
      if (dark) { q.shape('paint', '#f0c040', q.geo.disc, -0.36, 1.53, -0.47, 0.16, 0.16, 0.006); for (let i = 0; i < 6; i++) q.shape('paint', ['#b0a090', '#e0b070', '#5c90c8', '#c85c3c', '#d8b088', '#e0d090'][i], q.geo.disc, -0.22 + i * 0.12, 1.53 + Math.sin(i * 2) * 0.12, -0.47, 0.04 + (i % 4) * 0.02, 0.04 + (i % 4) * 0.02, 0.006); }
      else for (let i = 0; i < 10; i++) for (let j = 0; j < 5; j++) if (j > 1 || i < 1 + j || i > 8 - j * 2) q.slab('paint', ['#d86c5c', '#e0a848', '#8cb464', '#5c9cc8', '#a078b8'][(i < 2 ? 0 : i < 5 ? 1 : i < 7 ? 2 : i < 9 ? 3 : 4)], -0.387 + i * 0.086, 1.73 - j * 0.1, -0.472, 0.074, 0.084, 0.004);
      return;
    }
    if (ARMS.includes(name) && r < 0.75) { // kit on a hanger, a rifle on a plaque, or a target
      if (r < 0.3) { q.box(...L.metal, 0, 1.83, -0.44, 0.5, 0.025, 0.06); q.good('vest', 0, 1.34, -0.42, { tint: tone(q, ['#8c8060', '#5c6440', '#34383c']) }); }
      else if (r < 0.55) { q.box(...L.wood, 0, 1.3, -0.47, 0.98, 0.42, 0.03); q.good(tone(q, ['winchester', 'ak', 'shotgun']), 0, 1.42, -0.43, { size: 1.05 }); }
      else { q.box('paint', '#f4f0e4', 0, 1.1, -0.48, 0.56, 0.84, 0.012); q.box(...INK, 0, 1.16, -0.471, 0.34, 0.42, 0.006); q.box(...INK, 0, 1.6, -0.471, 0.16, 0.2, 0.006); q.shape('paint', '#f4f0e4', q.geo.disc, 0, 1.38, -0.466, 0.2, 0.2, 0.006); q.shape('paint', '#c83428', q.geo.disc, 0, 1.38, -0.462, 0.08, 0.08, 0.006); }
      return;
    }
    if (['Hardware Store', 'Garage', 'Blacksmith'].includes(name) && r < 0.7) { q.box(...L.wood, 0, 1.96, -0.46, 0.9, 0.05, 0.05); spread(q, [['tool-shovel', { roll: Math.PI, up: 0.9 }], [tone(q, ['tool-hoe', 'tool-pickaxe']), { up: 0.2 }], ['tool-axe', { up: 0.3 }]], 1.05, 0.9, -0.42); return; }
    if (name === 'Saloon' && r < 0.6) { for (const s of [-1, 1]) q.good('winchester', 0, 1.42, -0.45 + s * 0.02, { roll: s * 0.45, yaw: s < 0 ? Math.PI : 0 }); q.good('hat', 0, 1.5, -0.38, { pitch: 1.2, tint: '#5c3a24' }); return; }
    if (['Grocery', 'Market', 'Gas Station', 'Mall', 'Hardware Store'].includes(name) && L.style !== 'rustic' && r < 0.7) { // a sale poster
      const c = tone(q, ['#c83c2c', '#2c6ca8', '#e0a828', '#3c8c4c']); q.box('paint', '#f4f0e4', 0, 1.15, -0.48, 0.62, 0.86, 0.012); q.box('paint', c, 0, 1.7, -0.471, 0.56, 0.26, 0.006); q.shape('paint', '#fcd840', q.geo.disc, 0, 1.46, -0.468, 0.36, 0.36, 0.008); q.shape('paint', c, q.geo.disc, 0, 1.46, -0.462, 0.24, 0.24, 0.008); for (const [y, w] of [[1.8, 0.4], [1.24, 0.44], [1.19, 0.3]]) q.box('paint', y > 1.7 ? '#f4f0e4' : '#3c3c40', 0, y, -0.464, w, 0.035, 0.004); return;
    }
    const w = 0.5 + r * 0.26, h = 0.4 + q.r() * 0.2, y = 1.45, strip = L.strip, mat = strip ? 'glow' : 'paint'; q.box(...(L.style === 'classic' ? ['paint', '#b08c40'] : L.dark), 0, y - 0.05, -0.475, w + 0.1, h + 0.1, 0.04);
    const [sky, haze, hill, field, sun] = tone(q, strip ? [['#142c4c', '#2c6c8c', '#184058', '#0c2434', '#5ff0ff'], ['#2c1c4c', '#6c3c8c', '#3c2460', '#1c1030', '#ffb060']] : [['#7ca4c4', '#c8d8d8', '#6c8878', '#7c9450', '#f8f0d0'], ['#c87c58', '#e8b880', '#7c5868', '#4c4450', '#f8e0a0'], ['#8ca0ac', '#d0d0c4', '#54707c', '#c0a868', '#f4f4ec']]);
    const at = (x, z, ww, hh, c, up) => q.box(mat, c, x, y + up, z, ww, hh, 0.006); at(0, -0.452, w, h, sky, 0); at(0, -0.449, w, h * 0.3, haze, h * 0.3); at(w * 0.18, -0.446, w * 0.64, h * 0.2, hill, h * 0.28); at(-w * 0.24, -0.446, w * 0.52, h * 0.1, hill, h * 0.28); at(0, -0.443, w, h * 0.3, field, 0); at(-w * 0.2, -0.44, w * 0.12, h * 0.16, strip ? '#e8f4ff' : '#a8503c', h * 0.22); at(w * 0.28, -0.44, w * 0.05, h * 0.3, hill, h * 0.2); q.shape(mat, sun, q.geo.disc, -w * 0.24, y + h * 0.78, -0.446, h * 0.17, h * 0.17, 0.006);
  },
  window(q) { const { L } = q, sky = L.sky || (L.strip ? '#243c6c' : L.style === 'asian' ? '#f8ecc8' : '#c4e0f0'), w = L.style === 'plain' || L.strip ? 0.96 : 0.78; q.box('glow', sky, 0, 1.15, -0.485, w, 0.95, 0.01); if (L.strip) for (let i = 0; i < 5; i++) q.box('glow', '#e8f4ff', (q.r() - 0.5) * w * 0.9, 1.2 + q.r() * 0.8, -0.478, 0.02, 0.02, 0.004); const t = L.trim || L.dark; for (const x of [-w / 2, w / 2]) q.box(...t, x, 1.1, -0.46, 0.07, 1.05, 0.08); q.box(...t, 0, 2.08, -0.46, w + 0.14, 0.08, 0.1); q.box(...t, 0, 1.08, -0.44, w + 0.18, 0.07, 0.14); q.box(...t, 0, 1.12, -0.47, 0.04, 0.98, 0.04); if (L.style !== 'plain') for (const y of L.style === 'asian' ? [1.38, 1.62, 1.86] : [1.6]) q.box(...t, 0, y, -0.47, w, 0.035, 0.04); if (['classic', 'mid', 'rustic'].includes(L.style) && q.r() < 0.7) for (const s of [-1, 1]) q.box('paint', L.cloth[1], s * (w / 2 + 0.02), 1.1, -0.42, 0.18, 1.02, 0.05); },
  mirror(q) { q.box(...q.L.dark, 0, 1.0, -0.47, 0.7, 0.96, 0.03); q.box('glass', '#c8dce4', 0, 1.05, -0.45, 0.6, 0.86, 0.01); },
  neon(q) { const c = tone(q, ['#ff50a0', '#40e0ff', '#ffc040', '#70ff90']), d = tone(q, ['#ff50a0', '#40e0ff', '#ffc040']); if (q.r() < 0.5) { q.shape('glow', c, q.geo.ring, 0, 1.75, -0.45, 0.6, 0.6, 0.6); q.box('glow', d, 0, 1.73, -0.45, 0.32, 0.04, 0.03); } else { for (const y of [1.5, 1.96]) q.box('glow', c, 0, y, -0.45, 0.8, 0.04, 0.03); for (let i = 0; i < 4; i++) q.box('glow', d, -0.27 + i * 0.18, 1.6, -0.45, 0.04, 0.28, 0.03); } },
  pipe(q) { const c = tone(q, ['#7c6c54', '#6c746c', '#8c5c44']); q.shape('paint', c, q.geo.barrel, -0.2, q.L.height / 2, -0.38, 0.17, q.L.height, 0.17); q.shape('paint', shade(c, 0.85), q.geo.barrel, 0.08, q.L.height / 2, -0.42, 0.1, q.L.height, 0.1); for (const y of [0.6, 1.7]) q.box('paint', '#3c3c38', -0.06, y, -0.42, 0.5, 0.06, 0.14); },
  board(q) {
    const { L } = q;
    if (q.level.kind === 'lab') { // worked all over in chalk or pen
      const pen = ['modern', 'nineties'].includes(q.era); q.box(...L.dark, 0, 1.02, -0.47, 0.98, 0.9, 0.03); q.box(L.strip ? 'glow' : 'paint', L.strip ? '#1c4c6c' : pen ? '#f4f6f4' : '#24443a', 0, 1.07, -0.45, 0.9, 0.8, 0.01); q.box(...L.wood, 0, 1.02, -0.42, 0.9, 0.03, 0.08);
      for (let i = 0; i < 6; i++) for (let x = -0.38; x < 0.3;) { const w = 0.03 + q.r() * 0.13; if (q.r() < 0.75) q.box(L.strip ? 'glow' : 'paint', L.strip ? '#8cf4ff' : pen ? tone(q, ['#2c4c8c', '#2c4c8c', '#c83c2c']) : '#e8ece4', x + w / 2, 1.16 + i * 0.11 + (q.r() < 0.3 ? 0.02 : 0), -0.443, w, 0.014, 0.004); x += w + 0.03; }
      return;
    }
    q.box(...L.dark, 0, 1.05, -0.47, 0.96, 0.82, 0.03); q.box(L.strip ? 'glow' : 'paint', L.strip ? '#1c4c6c' : ['modern', 'nineties'].includes(q.era) ? '#f4f6f4' : '#c09c6c', 0, 1.1, -0.45, 0.86, 0.72, 0.01); for (let i = 0; i < 5; i++) q.box('paint', tone(q, ['#f0e8cc', '#e8c86c', '#c8dce4']), -0.3 + q.r() * 0.6, 1.16 + q.r() * 0.44, -0.44, 0.15, 0.18, 0.01);
  },

  // On the ceiling
  lamp(q) {
    const { L } = q, H = L.height, c = q.glow;
    if (L.fitting === 'pendant' && q.flush) {
      q.shape('paint', L.accent, q.geo.barrel, 0, H - 0.045, 0, 0.58, 0.09, 0.58);
      q.shape('glow', c, q.geo.barrel, 0, H - 0.11, 0, 0.47, 0.06, 0.47);
      return;
    }
    if (L.fitting === 'pendant') {
      q.box(...L.dark, 0, H - 0.46, 0, 0.035, 0.46, 0.035);
      q.shape('paint', L.accent, q.geo.dome, 0, H - 0.57, 0, 0.72, 0.45, 0.72);
      q.shape(...L.dark, q.geo.barrel, 0, H - 0.57, 0, 0.74, 0.04, 0.74);
      q.shape('glow', c, q.geo.ball, 0, H - 0.59, 0, 0.68, 0.12, 0.68);
      return;
    }
    if (L.fitting === 'cage') { q.box(...L.dark, 0, H - 0.1, 0, 0.5, 0.1, 0.3); q.box('glow', c, 0, H - 0.24, 0, 0.4, 0.14, 0.2); for (const x of [-0.14, 0, 0.14]) q.box(...L.dark, x, H - 0.26, 0, 0.02, 0.17, 0.23); return; }
    if (L.fitting === 'sky') { q.box(...L.dark, 0, H - 0.05, 0, 1.5, 0.05, 1.1); q.box('glow', shade(L.sky, 1.1), 0, H - 0.06, 0, 1.4, 0.015, 1); for (const x of [-0.35, 0, 0.35]) q.box(...L.dark, x, H - 0.08, 0, 0.04, 0.03, 1); return; }
    if (L.fitting === 'bowl') { for (const a of [0.5, 2.6, 4.7]) q.tube('paint', '#2c2826', [0, H, 0], [Math.cos(a) * 0.28, H - 0.7, Math.sin(a) * 0.28], 0.015, 0.015); q.shape('paint', '#2c2826', q.geo.dome, 0, H - 0.7, 0, 0.62, -0.5, 0.62); q.shape('glow', c, q.geo.ball, 0, H - 0.68, 0, 0.54, 0.2, 0.54); return; }
    if (L.fitting === 'crystal') { for (let i = 0; i < 7; i++) { const a = i * 0.9; q.spike('glow', shade(c, 0.6 + q.r() * 0.5), [Math.cos(a) * 0.1, H, Math.sin(a) * 0.1], [Math.cos(a) * 0.28, H - 0.4 - q.r() * 0.45, Math.sin(a) * 0.28], 0.08); } return; }
    if (L.fitting === 'panel') { q.box('paint', '#e0e0d8', 0, H - 0.05, 0, 1.1, 0.05, 0.6); q.box('glow', mix(c), 0, H - 0.06, 0, 1, 0.015, 0.5); }
    else if (L.fitting === 'strip') { q.box(...L.dark, 0, H - 0.07, 0, 0.3, 0.07, 1.7); q.box('glow', mix(c), 0, H - 0.085, 0, 0.18, 0.02, 1.6); }
    else if (L.fitting === 'globe') { q.box(...L.metal, 0, H - 0.55, 0, 0.03, 0.55, 0.03); q.shape('glow', '#fff4d8', q.geo.ball, 0, H - 0.68, 0, 0.36, 0.36, 0.36); q.shape(...L.metal, q.geo.barrel, 0, H - 0.5, 0, 0.16, 0.05, 0.16); }
    else if (L.fitting === 'paper') { q.box('paint', '#3c2c24', 0, H - 0.4, 0, 0.02, 0.4, 0.02); q.shape('glow', '#ffd8a0', q.geo.ball, 0, H - 0.6, 0, 0.46, 0.42, 0.46); q.shape('paint', '#3c2c24', q.geo.barrel, 0, H - 0.4, 0, 0.2, 0.04, 0.2); }
    else if (L.fitting === 'gas') { q.shape(...L.metal, q.geo.barrel, 0, H - 0.3, 0, 0.04, 0.6, 0.04); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78; q.tube(...L.metal, [0, H - 0.6, 0], [Math.cos(a) * 0.36, H - 0.52, Math.sin(a) * 0.36], 0.022, 0.022); q.shape('glow', '#ffe0a8', q.geo.ball, Math.cos(a) * 0.36, H - 0.42, Math.sin(a) * 0.36, 0.17, 0.19, 0.17); } }
    else if (L.fitting === 'lantern') { q.box('paint', '#3c3834', 0, H - 0.5, 0, 0.02, 0.5, 0.02); q.box('paint', '#3c3834', 0, H - 0.56, 0, 0.26, 0.06, 0.26); q.box('glow', '#ffd088', 0, H - 0.8, 0, 0.17, 0.24, 0.17); q.box('paint', '#3c3834', 0, H - 0.86, 0, 0.26, 0.06, 0.26); }
    else { q.box(...L.metal, 0, H - 0.6, 0, 0.03, 0.6, 0.03); q.shape(...L.dark, q.geo.hoop, 0, H - 0.66, 0, 0.9, 0.9, 0.9); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; q.shape('paint', '#f4ecd0', q.geo.barrel, Math.cos(a) * 0.42, H - 0.56, Math.sin(a) * 0.42, 0.06, 0.16, 0.06); q.shape('glow', L.flame || '#ffc868', q.geo.cone, Math.cos(a) * 0.42, H - 0.43, Math.sin(a) * 0.42, 0.05, 0.1, 0.05); } }
  },

  // Factory machines. Painted bodies take a colour from the look's `gear`; frames are its `steel`, warnings its `rail`.
  press(q) {
    const { steel, rail, gear } = works(q), m = q.L.metal;
    q.box(...gear, 0, 0, 0, 1.8, 0.72, 1.6); warning(q, 0, 0.52, 0.81, 1.8, 0.14);
    q.box(...m, 0, 0.72, 0, 1.24, 0.1, 1.1); q.box(...INK, 0, 0.82, 0, 0.6, 0.08, 0.6);
    for (const x of [-0.74, 0.74]) { q.box(...gear, x, 0.72, -0.1, 0.28, 1.8, 1.1); q.shape(...m, q.geo.barrel, x * 0.72, 1.5, 0.3, 0.1, 1.7, 0.1); }
    q.box(...gear, 0, 2.4, -0.05, 1.8, 0.8, 1.4); q.box(...steel, 0, 3.2, -0.05, 1.5, 0.1, 1.1);
    q.shape(...m, q.geo.barrel, 0, 2.1, 0, 0.36, 0.7, 0.36); q.box(...steel, 0, 1.62, 0, 1.06, 0.18, 0.9);
    q.shape(...steel, q.geo.disc, -0.42, 2.8, 0.7, 0.62, 0.62, 0.1); q.shape(...rail, q.geo.disc, -0.42, 2.8, 0.76, 0.16, 0.16, 0.06);
    q.box(...INK, 0.76, 1.06, 0.5, 0.2, 0.42, 0.14); for (let i = 0; i < 3; i++) q.box('glow', ['#5cf08c', '#ffc83c', '#ff5a3c'][i], 0.76, 1.14 + i * 0.11, 0.575, 0.07, 0.06, 0.01);
  },
  vat(q) { // a ladle of molten metal in its cradle
    const { steel, rail } = works(q), iron = ['paint', '#4c4844'];
    q.box(...steel, 0, 0, 0, 1.84, 0.12, 1.5); for (const x of [-0.86, 0.86]) { q.box(...steel, x, 0.12, 0, 0.14, 2.1, 0.3); q.box(...rail, x, 0.12, 0, 0.16, 0.5, 0.32); }
    q.shape(...iron, q.geo.barrel, 0, 0.62, 0, 1.24, 0.76, 1.24); q.shape(...iron, q.geo.barrel, 0, 1.24, 0, 1.42, 0.6, 1.42);
    for (const y of [0.92, 1.56]) q.shape(...steel, q.geo.barrel, 0, y, 0, 1.52, 0.13, 1.52);
    q.shape('fire', '#ffffff', q.geo.barrel, 0, 1.63, 0, 1.3, 0.03, 1.3); q.box(...iron, 0, 1.46, 0.76, 0.34, 0.14, 0.3); q.box('fire', '#ffffff', 0, 1.6, 0.76, 0.18, 0.02, 0.3);
    for (const x of [-0.76, 0.76]) q.shape(...steel, sideways(q.geo.disc), x, 1.3, 0, 0.24, 0.3, 0.3);
    q.box(...steel, 0, 2.22, 0, 1.86, 0.14, 0.3);
  },
  boiler(q) {
    const { steel, rail, gear } = works(q), tank = sideways(q.geo.disc);
    for (const x of [-0.8, 0.8]) q.box(...steel, x, 0, 0, 0.3, 0.6, 1.3);
    q.shape(...gear, tank, 0, 1.16, 0, 2.3, 1.56, 1.56); for (const x of [-1.15, 1.15]) q.shape(...gear, q.geo.oval, x, 1.16, 0, 0.5, 1.54, 1.54);
    for (const x of [-0.98, -0.3, 0.38, 1.04]) q.shape(...steel, tank, x, 1.16, 0, 0.07, 1.62, 1.62);
    q.box(...INK, 0.72, 0.5, 0.72, 0.62, 0.56, 0.12); q.box('fire', '#ffffff', 0.72, 0.6, 0.785, 0.4, 0.26, 0.01); for (let i = 0; i < 4; i++) q.box(...INK, 0.57 + i * 0.1, 0.58, 0.79, 0.03, 0.3, 0.02);
    q.shape(...steel, q.geo.barrel, -0.7, 2.4, -0.1, 0.4, 1.2, 0.4); q.shape(...INK, q.geo.barrel, -0.7, 3, -0.1, 0.5, 0.1, 0.5);
    for (const [x, d] of [[-0.02, 0.24], [0.28, 0.16]]) { q.shape(...q.L.metal, q.geo.disc, x, 1.5, 0.74, d + 0.05, d + 0.05, 0.08); q.shape('paint', '#f4f0e4', q.geo.disc, x, 1.5, 0.785, d, d, 0.01); q.box(...INK, x + 0.02, 1.5, 0.792, 0.02, d * 0.4, 0.005); }
    q.shape(...rail, q.geo.disc, -0.6, 1.02, 0.84, 0.36, 0.36, 0.05); q.shape(...q.L.metal, q.geo.barrel, 0.5, 2.1, 0, 0.12, 0.5, 0.12); q.shape(...rail, q.geo.barrel, 0.5, 2.36, 0, 0.28, 0.06, 0.28);
  },
  post(q) {
    const { steel, rail } = works(q), top = (q.level.deck?.height || q.L.height) - 0.26;
    q.box(...steel, 0, 0, 0, 0.56, 0.05, 0.56); q.box(...steel, 0, 0, 0, 0.1, top, 0.26); for (const z of [-0.15, 0.15]) q.box(...steel, 0, 0, z, 0.32, top, 0.05); q.box(...steel, 0, top - 0.08, 0, 0.6, 0.08, 0.6);
    for (let i = 0; i < 4; i++) q.box(...(i % 2 ? INK : rail), 0, 0.2 + i * 0.24, 0, 0.36, 0.24, 0.38);
  },
  conveyor(q) {
    const { steel, rail } = works(q), gear = ['paint', (q.L.gear || ['#2f5c80'])[0]]; // the sections of a belt match
    for (const x of [-0.7, 0.7]) for (const z of [-0.36, 0.36]) q.box(...steel, x, 0, z, 0.08, 0.6, 0.08);
    for (const z of [-0.42, 0.42]) q.box(...gear, 0, 0.58, z, 2, 0.16, 0.06); q.box(...INK, 0, 0.64, 0, 2, 0.06, 0.78); q.box(...rail, 0.86, 0.5, 0.46, 0.16, 0.18, 0.04);
    for (let i = 0; i < 6; i++) q.box('paint', '#3c4046', -0.83 + i * 0.333, 0.7, 0, 0.03, 0.008, 0.76);
    for (const x of [-0.5, 0.42]) {
      const r = q.r(), a = x + (q.r() - 0.5) * 0.2; if (r < 0.2) continue;
      if (r < 0.5) { q.box(...(q.era === 'future' ? ['composite', '#e0e6ec'] : q.era === 'victorian' ? ['planks', '#b08860'] : ['paint', '#b89468']), a, 0.7, 0, 0.5, 0.36, 0.44); q.box('paint', '#e4dcc4', a, 1.06, 0, 0.08, 0.005, 0.44); }
      else if (r < 0.75) { q.box(...q.L.metal, a, 0.7, 0, 0.5, 0.16, 0.4); q.shape(...steel, q.geo.barrel, a, 0.94, 0, 0.26, 0.2, 0.26); }
      else for (const z of [-0.2, 0.2]) q.shape(...q.L.metal, sideways(q.geo.disc), a, 0.84, z, 0.56, 0.26, 0.26);
    }
  },
  lathe(q) {
    const { steel, rail, gear } = works(q), m = q.L.metal, along = sideways(q.geo.disc);
    for (const [x, w] of [[-0.62, 0.62], [0.68, 0.46]]) q.box(...gear, x, 0, -0.04, w, 0.68, 0.62); q.box(...steel, 0, 0.62, -0.04, 1.88, 0.18, 0.56); q.box(...gear, 0, 0.3, -0.28, 1.5, 0.34, 0.06);
    q.box(...gear, -0.64, 0.8, -0.06, 0.52, 0.52, 0.52); q.shape(...m, along, -0.32, 1.08, -0.04, 0.14, 0.42, 0.42); q.shape(...m, along, 0.12, 1.08, -0.04, 0.8, 0.14, 0.14);
    q.box(...gear, 0.68, 0.8, -0.04, 0.3, 0.38, 0.32); q.shape(...rail, along, 0.88, 1.06, -0.04, 0.05, 0.26, 0.26); q.box(...steel, 0.14, 0.8, 0.1, 0.32, 0.18, 0.5); q.shape(...m, q.geo.disc, 0.14, 0.72, 0.38, 0.24, 0.24, 0.05);
    q.tube(...steel, [0.1, 0.6, -0.28], [0.1, 1.4, -0.22], 0.02, 0.02); q.box('glow', q.L.light, 0.1, 1.36, -0.16, 0.2, 0.05, 0.14);
  },
  pallet(q) {
    const wood = q.era === 'future' ? ['composite', '#a4b0bc'] : ['planks', '#c09870'], r = q.r();
    for (const z of [-0.38, 0, 0.38]) q.box(...wood, 0, 0, z, 0.92, 0.1, 0.09); for (let i = 0; i < 5; i++) q.box(...wood, -0.38 + i * 0.19, 0.1, 0, 0.14, 0.03, 0.9);
    if (r < 0.3) for (let y = 0; y < 3; y++) for (const x of [-0.21, 0.21]) for (const z of [-0.2, 0.2]) q.shape('paint', tone(q, SACKS), q.geo.soft, x, 0.24 + y * 0.19, z, 0.44, 0.22, 0.42);
    else if (r < 0.6) for (let y = 0; y < 2 + (q.r() * 2 | 0); y++) for (const x of [-0.21, 0.21]) for (const z of [-0.21, 0.21]) q.box('paint', tone(q, ['#b89468', '#ac8858', '#c4a078']), x, 0.13 + y * 0.35, z, 0.4, 0.34, 0.4);
    else if (r < 0.8) for (let y = 0; y < 4; y++) for (let i = 0; i < 4; i++) q.box('metal', y % 2 ? '#a8b0b4' : '#c0c4c4', y % 2 ? 0 : -0.3 + i * 0.2, 0.13 + y * 0.12, y % 2 ? -0.3 + i * 0.2 : 0, y % 2 ? 0.8 : 0.16, 0.11, y % 2 ? 0.16 : 0.8);
    else { const c = tone(q, ['#38648c', '#a8442c', '#4c7450']); for (const x of [-0.21, 0.21]) for (const z of [-0.21, 0.21]) { q.shape('paint', c, q.geo.barrel, x, 0.5, z, 0.4, 0.74, 0.4); q.shape(...INK, q.geo.barrel, x, 0.5, z, 0.415, 0.04, 0.415); } }
  },
  forklift(q) {
    const { steel, rail } = works(q), wheel = sideways(q.geo.disc);
    q.box(...rail, 0, 0.2, -0.34, 0.76, 0.42, 1.06); q.box(...rail, 0, 0.62, -0.72, 0.74, 0.3, 0.34); q.box(...INK, 0, 0.62, -0.34, 0.42, 0.12, 0.4); q.box(...INK, 0, 0.74, -0.5, 0.42, 0.34, 0.08);
    for (const x of [-0.33, 0.33]) { for (const [z, d] of [[-0.62, 0.36], [0.06, 0.44]]) q.shape(...INK, wheel, x * 1.12, d / 2, z, 0.14, d, d); for (const z of [-0.6, 0.14]) q.box(...INK, x, 0.6, z, 0.05, 1.16, 0.05); q.box(...steel, x * 0.7, 0.1, 0.3, 0.08, 1.8, 0.1); q.box(...steel, x * 0.6, 0.08, 0.64, 0.12, 0.04, 0.66); }
    q.box(...INK, 0, 1.74, -0.23, 0.72, 0.05, 0.84); q.box(...steel, 0, 0.3, 0.37, 0.62, 0.3, 0.05); q.shape(...INK, q.geo.hoop, 0, 0.98, -0.02, 0.26, 0.26, 0.26); q.box('glow', '#ff9a2c', 0, 1.79, -0.4, 0.1, 0.08, 0.1);
  },
  highbay(q) {
    const { L } = q, H = L.height, c = q.glow, { steel } = works(q);
    if (L.fitting === 'sky') { q.box('glow', L.sky, 0, H - 0.03, 0, 2.6, 0.01, 1.5); for (let i = 0; i < 4; i++) q.box(...steel, -1.3 + i * 0.866, H - 0.08, 0, 0.06, 0.08, 1.56); return; } // glass in the roof
    q.box(...steel, 0, H - 1.2, 0, 0.03, 1.2, 0.03);
    if (L.fitting === 'strip') { q.box(...L.dark, 0, H - 1.3, 0, 0.36, 0.12, 2.4); q.box('glow', mix(c), 0, H - 1.32, 0, 0.24, 0.02, 2.3); return; }
    q.shape(...L.dark, q.geo.barrel, 0, H - 1.24, 0, 0.26, 0.24, 0.26); q.shape(...steel, q.geo.dome, 0, H - 1.66, 0, 0.92, 0.7, 0.92); q.shape('glow', mix(c), q.geo.barrel, 0, H - 1.66, 0, 0.8, 0.03, 0.8);
  },
  crane(q) { // spans the hall and runs on rails along its walls
    const { steel, rail } = works(q), y = 6.9, x = (q.r() - 0.5) * q.w * 0.5, hook = q.level.deck ? q.level.deck.height + 1.9 : y - 1;
    for (const z of [-0.5, 0.5]) q.box(...rail, 0, y, z, q.w - 0.1, 0.44, 0.16); for (const s of [-1, 1]) q.box(...INK, s * (q.w / 2 - 0.2), y - 0.02, 0, 0.34, 0.36, 1.6);
    q.box(...steel, x, y + 0.44, 0, 1.1, 0.3, 1.24); q.shape(...INK, sideways(q.geo.disc), x, y + 0.36, 0, 0.7, 0.42, 0.42);
    for (const s of [-0.09, 0.09]) q.box(...INK, x + s, hook + 0.4, 0, 0.025, y - hook, 0.025); q.box(...rail, x, hook + 0.14, 0, 0.32, 0.3, 0.2); q.tube(...steel, [x, hook + 0.14, 0], [x, hook - 0.06, 0], 0.04, 0.04); q.tube(...steel, [x, hook - 0.06, 0], [x + 0.13, hook - 0.14, 0], 0.04, 0.04); q.tube(...steel, [x + 0.13, hook - 0.14, 0], [x + 0.18, hook, 0], 0.04, 0.02);
  },
  highwindow(q) {
    const { steel } = works(q); q.box('glow', q.L.sky || (q.L.strip ? '#5878a0' : '#c8dcea'), 0, 4.95, -0.485, 1.9, 1.56, 0.01);
    for (let i = 0; i < 5; i++) q.box(...steel, -0.95 + i * 0.475, 4.95, -0.47, i % 4 ? 0.04 : 0.09, 1.56, 0.05); for (let i = 0; i < 4; i++) q.box(...steel, 0, 4.92 + i * 0.52, -0.47, 1.99, i % 3 ? 0.04 : 0.09, 0.05);
  },
  rollerdoor(q) {
    const { steel, rail } = works(q); q.box('corrugated', (q.L.gear || ['#7c8478'])[0], 0, 0, -0.45, 2.8, 3.1, 0.05); q.box(...steel, 0, 3.05, -0.34, 3.1, 0.4, 0.3);
    for (const x of [-1.47, 1.47]) for (let i = 0; i < 8; i++) q.box(...(i % 2 ? INK : rail), x, i * 0.39, -0.42, 0.14, 0.39, 0.14); q.box(...INK, 0, 0, -0.42, 2.8, 0.1, 0.06); q.box('glow', '#ff9a2c', 1.7, 3.1, -0.4, 0.16, 0.18, 0.14);
  },
  catstairs(q) { // you step on at the front, and come out on the deck at the back
    const { steel, rail } = works(q), H = q.level.deck?.height || 4, long = 5, n = 15, y = z => H * (0.5 - z / long);
    for (let i = 1; i < n; i++) { const z = long * (0.5 - i / n); q.box('steel', '#c0c4c4', 0, y(z) - 0.05, z, 1.84, 0.05, 0.34); q.box(...rail, 0, y(z) - 0.05, z + 0.17, 1.84, 0.055, 0.03); }
    for (const x of [-0.95, 0.95]) {
      for (const [m, up, r] of [[steel, -0.06, 0.1], [rail, 1, 0.035], [rail, 0.54, 0.025]]) q.tube(...m, [x, Math.max(0.04, y(2.46) + up), 2.46], [x, y(-2.5) + up, -2.5], r, r);
      for (const z of [2.44, 1.2, 0, -1.2, -2.44]) q.box(...rail, x, y(z), z, 0.05, 1.02, 0.05);
      for (let z = 1; z > -2.5; z -= 0.35) q.box(...steel, x, 0, z, 0.03, y(z), 0.03); q.box(...steel, x, 0.9, -1.1, 0.04, 0.05, 2.7); // the space underneath is caged off
    }
    for (let i = 0; i < 6; i++) q.box(...steel, -0.8 + i * 0.32, 0, -2.44, 0.03, H - 0.2, 0.03);
    for (const [x, z, s] of [[-0.4, -1.7, 0.8], [0.42, -1.8, 0.66], [-0.3, -0.7, 0.6], [0.45, -0.8, 0.5]]) q.box('planks', '#b48c60', x, 0, z, s, s, s);
  },

  // Stairs: you step on at the front (z = +1); the flight fills the back.
  stairsup(q) { const { L } = q, m = L.rough || q.level.underground ? ['stone', '#b0aa9c'] : L.style === 'future' ? L.metal : L.wood, H = L.height, n = 9; for (let i = 0; i < n; i++) { const h = (i + 1) * H / n * 0.98; q.box(...m, 0, 0, 0.86 - i * 0.2, 0.92, h, 0.2); if (L.strip) q.box('glow', L.strip, 0, h - 0.02, 0.965 - i * 0.2, 0.9, 0.02, 0.01); } for (const x of [-0.47, 0.47]) q.tube(...L.dark, [x, 0.75, 0.9], [x, H * 0.98, -0.5], 0.03, 0.03); q.box('glow', q.level.underground ? '#c8d8e0' : '#fff0cc', 0, H - 0.02, -0.5, 0.86, 0.01, 0.9); },
  stairsdown(q) { const { L } = q, m = q.level.underground ? ['stone', '#a8a294'] : L.wood; for (let i = 0; i < 8; i++) q.box(...m, 0, -0.18 - i * 0.24, 0.88 - i * 0.24, 0.94, 0.17, 0.24); for (const [x, z, w, d] of [[-0.5, 0, 0.04, 2], [0.5, 0, 0.04, 2], [0, -1, 1, 0.04]]) q.box('paint', '#2c2824', x, -2.1, z, w, 2.1, d); q.box('paint', '#080808', 0, -2.1, 0, 1, 0.02, 2); for (const x of [-0.47, 0.47]) q.box(...L.dark, x, 0.62, -0.1, 0.05, 0.05, 1.8); q.box(...L.dark, 0, 0.62, -0.97, 0.98, 0.05, 0.05); for (const [x, z] of [[-0.47, 0.75], [0.47, 0.75], [-0.47, -0.97], [0.47, -0.97], [-0.47, -0.1], [0.47, -0.1]]) q.box(...L.dark, x, 0, z, 0.05, 0.64, 0.05); },
};

const mix = hex => { const n = parseInt(hex.slice(1), 16); return '#' + [16, 8, 0].map(s => Math.round((n >> s & 255) * 0.6 + 102).toString(16).padStart(2, '0')).join(''); }; // paler, as bright glass looks

function sleep(q, w) {
  const { L } = q, c = tone(q, L.cloth), m = L.style === 'future' ? L.stone : L.style === 'mid' || L.style === 'plain' ? L.wood : L.dark;
  if (L.style === 'asian') { q.box('paint', '#f0e8d8', 0, 0, 0, w, 0.14, 1.8); q.box('paint', c, 0, 0.14, 0.24, w + 0.04, 0.07, 1.3); q.box('paint', '#f8f4e8', 0, 0.14, -0.68, w * 0.5, 0.11, 0.26); return; }
  q.box(...m, 0, 0.06, 0, w + 0.06, 0.2, 1.86); q.box(...m, 0, 0, -0.93, w + 0.1, L.style === 'classic' ? 1.05 : 0.8, 0.08); if (L.style !== 'plain' && L.style !== 'future') q.box(...m, 0, 0, 0.93, w + 0.1, 0.5, 0.07);
  q.box('paint', '#f0ece0', 0, 0.26, 0, w, 0.18, 1.78); q.box('paint', c, 0, 0.32, 0.26, w + 0.05, 0.15, 1.28); q.box('paint', shade(c, 1.2), 0, 0.33, -0.36, w + 0.06, 0.15, 0.12);
  for (const x of w > 1 ? [-0.4, 0.4] : [0]) q.box('paint', '#faf8f0', x, 0.44, -0.68, 0.6, 0.11, 0.32);
  if (L.strip) q.box('glow', L.strip, 0, 0.04, 0, w + 0.1, 0.03, 1.9);
}
function shade(hex, m) { const n = parseInt(hex.slice(1), 16); return '#' + [16, 8, 0].map(s => Math.max(0, Math.min(255, Math.round((n >> s & 255) * m))).toString(16).padStart(2, '0')).join(''); }

const api = { DRAW, STOCK, model, shade, keeper };
window.pieces = api;
})();

const { pieces } = window;
// The drawn looks. All have drawn surfaces and one shadow, and differ in how they shade and outline:
//   comic  flat colour, a hard shadow, halftone dots in the shade and black ink lines
//   cel    a 1980s television cartoon: lit paint, shadow paint, even brown-black lines and a little film grain
//   toon   a modern stylised game: soft bright light, blue shade, light on every edge and lines in a darker shade of the colour itself
// view.js loads this the first time a level is drawn. Three steps per frame: the room is drawn as flat colour plus
// a second picture that says which way each pixel faces, then both are turned into the finished page.
// Shadows and dots belong to the room, not to the screen, so nothing slides about while you walk.
const SUN = [-0.5, 0.8, 0.36]; // where the hard shadow comes from: up, left and in front
const UNLIT = ['glow', 'fire', 'lamp'], EVEN = [...UNLIT, 'glass', 'water', 'smoke', 'goods']; // EVEN: the builder does not darken these near the floor
const PLAIN = { glass: '#cfe6ee', fire: '#ffa53c', lamp: '#ffdc8c', smoke: '#d8d8d8' };

const VERTEX = `
  in vec3 litSoft, litLamp, litFrom;
  uniform mat4 shadowFrom;
  uniform vec3 paint;
  out vec3 vPaint, vAt, vSoft, vLamp, vFrom, vFace, vShadow; out vec2 vTile; flat out float vKind;
  #ifdef GOODS
    in vec2 part; in vec3 tint;
  #endif
  #include <clipping_planes_pars_vertex>
  void main() {
    vec4 at = vec4( position, 1.0 ); vec3 face = normal; vPaint = color;
    #ifdef GOODS
      vPaint = mix( color, tint, part.x );
    #endif
    #if defined( GRADED ) && ! defined( TOON ) // the builder darkens walls towards the floor; flat colour has none of that
      vec3 a = abs( normal ); if ( a.y < max( a.x, a.z ) ) vPaint /= 0.6 + 0.4 * min( 1.0, max( 0.0, position.y ) / 1.3 );
    #endif
    vPaint = pow( max( vPaint, 0.0 ), vec3( 1.0 / 2.2 ) );
    vKind = fract( dot( vPaint * paint, vec3( 1.7, 2.9, 4.3 ) ) ); // tells neighbouring colours apart, so painted panels get a line between them
    #ifdef USE_INSTANCING
      at = instanceMatrix * at; face = mat3( instanceMatrix ) * face;
    #endif
    at = modelMatrix * at; vAt = at.xyz; vFace = mat3( modelMatrix ) * face; vTile = uv;
    vSoft = litSoft; vLamp = litLamp; vFrom = litFrom;
    vShadow = ( shadowFrom * vec4( at.xyz + normalize( vFace ) * 0.03, 1.0 ) ).xyz * 0.5 + 0.5;
    vec3 transformed = position;
    #include <project_vertex>
    #include <clipping_planes_vertex>
  }`;
const FRAGMENT = `
  in vec3 vPaint, vAt, vSoft, vLamp, vFrom, vFace, vShadow; in vec2 vTile; flat in float vKind;
  layout( location = 0 ) out vec4 outColour; layout( location = 1 ) out vec4 outFace;
  uniform sampler2D tile, shadow; uniform vec3 paint, sun; uniform float shadowSize, dotSize;
  // How far a dot of the halftone screen covers this pixel. Dots lie on the surface and double in size with distance, to stay a few pixels wide.
  float dots( vec3 n, float amount ) {
    vec2 p = abs( n.y ) > 0.7 ? vAt.xz : abs( n.x ) > abs( n.z ) ? vAt.zy : vAt.xy;
    float f = max( length( dFdx( p ) ), length( dFdy( p ) ) ) + 1e-6, cell = exp2( ceil( log2( f * dotSize ) ) );
    float r = 0.62 * sqrt( clamp( amount, 0.0, 1.0 ) ), soft = 0.8 * f / cell;
    return amount <= 0.01 ? 0.0 : 1.0 - smoothstep( r - soft, r + soft, length( fract( mat2( 0.7071, -0.7071, 0.7071, 0.7071 ) * p / cell ) - 0.5 ) );
  }
  float shadowed() {
    if ( shadowSize < 1.0 || any( lessThan( vShadow, vec3( 0.0 ) ) ) || any( greaterThan( vShadow, vec3( 1.0 ) ) ) ) return 0.0;
    float sum = 0.0; vec2 p = vShadow.xy * shadowSize - 0.5, f = fract( p ), at = ( floor( p ) + 0.5 ) / shadowSize;
    for ( int j = -1; j < 3; j ++ ) for ( int i = -1; i < 3; i ++ ) {
      vec2 w = vec2( i == -1 ? 1.0 - f.x : i == 2 ? f.x : 1.0, j == -1 ? 1.0 - f.y : j == 2 ? f.y : 1.0 );
      sum += w.x * w.y * step( texture( shadow, at + vec2( i, j ) / shadowSize ).r + 0.0004, vShadow.z );
    }
    #ifdef TOON
      return smoothstep( 0.1, 0.9, sum / 9.0 );
    #endif
    float edge = max( fwidth( sum / 9.0 ), 0.04 ); return smoothstep( 0.5 - edge, 0.5 + edge, sum / 9.0 );
  }
  #include <clipping_planes_pars_fragment>
  #define gl_FragColor outColour
  void main() {
    #include <clipping_planes_fragment>
    vec3 n = normalize( vFace ) * ( gl_FrontFacing ? 1.0 : -1.0 ), c = vPaint * paint;
    #ifdef TILED
      #ifdef SIGN
        c = pow( texture( tile, vTile ).rgb, vec3( 1.0 / 2.2 ) );
      #else
        c *= texture( tile, vTile ).rgb;
      #endif
    #endif
    #ifndef UNLIT
      vec3 lamp = vLamp * max( dot( n, normalize( vFrom + vec3( 0.0, 1e-4, 0.0 ) ) ), 0.0 ), light = vSoft + lamp, hue = light / max( max( light.r, light.g ), max( light.b, 1e-3 ) );
      float level = dot( light, vec3( 0.3, 0.59, 0.11 ) ), turned = dot( n, sun );
    #if defined( CEL )
      // Three paints, mixed once each: lit, half lit and dark. A brushed edge between them, no dots.
      float shade = n.y < -0.5 ? 0.0 : max( smoothstep( 0.02, -0.02, turned ), shadowed() );
      c *= mix( vec3( 1.0 ), hue, 0.4 ) * ( n.y > 0.7 ? 1.0 : n.y < -0.5 ? 0.84 : turned > 0.42 ? 1.0 : 0.88 );
      c *= mix( vec3( 0.8, 0.77, 0.88 ), vec3( 1.0 ), smoothstep( 0.27, 0.33, level ) ) * mix( vec3( 0.72, 0.68, 0.84 ), vec3( 1.0 ), smoothstep( 0.1, 0.15, level ) );
      c *= mix( vec3( 1.0 ), vec3( 0.66, 0.62, 0.8 ), shade );
      c = mix( vec3( dot( c, vec3( 0.3, 0.59, 0.11 ) ) ), c, 1.22 ) * 1.22; c = mix( c, 1.0 - 0.2 * exp( ( 0.8 - c ) / 0.2 ), step( 0.8, c ) );
    #elif defined( TOON )
      // Soft light that turns blue in the shade, brighter towards the top, with a glow where a shape turns away from you.
      float shade = n.y < -0.5 ? 0.0 : max( smoothstep( 0.35, -0.25, turned ), shadowed() ), top = n.y > 0.7 ? 1.0 : mix( 0.86, 1.06, clamp( vAt.y / 2.2, 0.0, 1.0 ) );
      vec3 eye = normalize( cameraPosition - vAt );
      c *= mix( vec3( 1.0 ), hue, 0.45 ) * top * mix( vec3( 0.5, 0.5, 0.74 ), vec3( 1.1, 1.06, 1.0 ), smoothstep( 0.0, 0.62, level ) );
      c *= mix( vec3( 1.0 ), vec3( 0.64, 0.68, 0.9 ), shade );
      c += c * 0.45 * pow( 1.0 - clamp( dot( n, eye ), 0.0, 1.0 ), 3.0 ) * step( abs( n.y ), 0.7 );
      c = mix( vec3( dot( c, vec3( 0.3, 0.59, 0.11 ) ) ), c, 1.2 ) * 1.08; c = mix( c, 1.0 - 0.3 * exp( ( 0.7 - c ) / 0.3 ), step( 0.7, c ) ); // the brightest colours roll off, or they would turn neon
    #else
      // Three flat tones of lamp light. Dots carry one tone into the next, as in print.
      float dim = 1.0 - smoothstep( 0.24, 0.46, level ), dark = 1.0 - smoothstep( 0.07, 0.2, level );
      float shade = n.y < -0.5 ? 0.0 : max( smoothstep( 0.03, -0.03, turned ), shadowed() );
      c *= mix( vec3( 1.0 ), hue, 0.28 );
      c *= n.y > 0.7 ? 1.0 : n.y < -0.5 ? 0.86 : turned > 0.42 ? 0.97 : 0.9;
      c *= mix( 1.0, 0.8, dots( n, dim ) ) * mix( 1.0, 0.62, dots( n, dark ) ) * mix( 1.0, 0.86, step( 0.98, dim ) ) * mix( 1.0, 0.7, step( 0.98, dark ) );
      c *= mix( vec3( 1.0 ), vec3( 0.73, 0.745, 0.86 ), shade ) * ( 1.0 - 0.09 * shade * dots( n, 0.3 ) );
      c = mix( vec3( dot( c, vec3( 0.3, 0.59, 0.11 ) ) ), c, 1.16 ) * 1.12; // printer's colours
    #endif
    #endif
    outColour = vec4( c, 1.0 );
    outFace = vec4( n * 0.5 + 0.5, vKind );
    #include <dithering_fragment>
  }`;
const PAGE = `
  in vec2 at; out vec4 outColour;
  uniform sampler2D colour, face, depth; uniform mat4 unproject; uniform mat3 turn; uniform vec2 px; uniform vec3 ink, fogColour, fog; uniform float ratio, flat_, scale; uniform int taps;
  vec3 place( vec2 p ) { vec4 v = unproject * vec4( p * 2.0 - 1.0, texture( depth, p ).r * 2.0 - 1.0, 1.0 ); return v.xyz / v.w; }
  void main() {
    vec4 c = texture( colour, at ), f = texture( face, at ); float d = texture( depth, at ).r;
    vec3 p = place( at ), n = normalize( turn * ( f.xyz * 2.0 - 1.0 ) );
    float away = flat_ > 0.5 ? 1.0 : max( -p.z, 0.05 ), dense = scale / away; // pixels per square here
    float wide = ratio * clamp( 0.6 + dense / 300.0, 0.8, 1.5 ), step_ = 0.012 + 1.4 / dense, line = 0.0;
    float creased = smoothstep( 9.0, 34.0, dense / ratio ), panel = 0.6 * smoothstep( 40.0, 130.0, dense / ratio ), bent = 0.0;
    for ( int i = 0; i < taps; i ++ ) {
      float a = float( i ) * 2.39996 + 0.4, r = wide * ( 0.8 + 0.8 * float( i ) / float( taps ) ), w = 1.0 - 0.45 * float( i ) / float( taps ); // a small spiral
      vec2 o = at + vec2( cos( a ), sin( a ) ) * r * px;
      vec4 g = texture( face, o ); float e = texture( depth, o ).r;
      if ( ( d == 1.0 ) != ( e == 1.0 ) ) { line += w; continue; }
      if ( d == 1.0 ) continue;
      vec3 q = place( o ) - p, m = normalize( turn * ( g.xyz * 2.0 - 1.0 ) );
      float gap = min( abs( dot( q, n ) ), abs( dot( q, m ) ) ); // off the plane of both: a real step, however steeply the floor runs away
      float s = smoothstep( step_, step_ * 2.0, gap );
      #ifdef TOON
        bent += w * ( 1.0 - s ) * smoothstep( 0.9, 0.4, dot( n, m ) ) * ( dot( q, n ) < 0.0 ? 1.0 : -1.0 ); // an edge that sticks out, or a corner that goes in
      #else
      s = max( s, 0.8 * creased * smoothstep( 0.42, 0.2, dot( n, m ) ) );
      float other = abs( f.a - g.a ); s = max( s, panel * step( 0.014, min( other, 1.0 - other ) ) );
      #endif
      line += w * s;
    }
    line = clamp( line / float( taps ) * 3.0, 0.0, 1.0 ) * mix( 0.55, 1.0, smoothstep( 5.0, 30.0, dense / ratio ) );
    float mist = fog.z > 0.0 && d < 1.0 ? floor( smoothstep( fog.x, fog.y, away ) * 5.0 + 0.5 ) / 5.0 : 0.0;
    float a = max( c.a, line );
    #if defined( MAINSTREET )
      float grain = fract( sin( dot( floor( gl_FragCoord.xy / ratio ), vec2( 12.99, 78.23 ) ) ) * 43758.5 ) - 0.5;
      vec3 drawn = mix( c.rgb * vec3( 1.05, 0.98, 0.86 ), ink, line ) + grain * 0.06;
    #elif defined( CEL )
      vec3 drawn = mix( c.rgb * vec3( 1.02, 0.99, 0.94 ), min( ink, c.rgb ), line ) + ( fract( sin( dot( floor( gl_FragCoord.xy / ratio ), vec2( 12.99, 78.23 ) ) ) * 43758.5 ) - 0.5 ) * 0.035;
    #elif defined( TOON )
      bent *= creased / float( taps ) * 2.2;
      vec3 drawn = mix( c.rgb * ( 1.0 + clamp( bent, -0.3, 0.5 ) ) + 0.05 * clamp( bent, 0.0, 1.0 ), c.rgb * c.rgb * vec3( 0.42, 0.36, 0.46 ), line * 0.7 );
    #else
      vec3 drawn = mix( c.rgb * vec3( 1.0, 0.99, 0.965 ), min( ink, c.rgb ), line );
    #endif
    outColour = vec4( mix( drawn, fogColour, mist ) * a, a );
  }`;
// Smooths stair-stepped lines: a pixel on a hard edge is mixed with its neighbours along the edge.
const SMOOTH = `
  in vec2 at; out vec4 outColour; uniform sampler2D page, depth; uniform vec2 px; uniform bool linear;
  float grey( vec2 o ) { return dot( texture( page, at + o * px ).rgb, vec3( 0.3, 0.59, 0.11 ) ); }
  void main() {
    gl_FragDepth = texture( depth, at ).r;
    float a = grey( vec2( -1, -1 ) ), b = grey( vec2( 1, -1 ) ), c = grey( vec2( -1, 1 ) ), e = grey( vec2( 1, 1 ) ), m = grey( vec2( 0 ) );
    float lo = min( m, min( min( a, b ), min( c, e ) ) ), hi = max( m, max( max( a, b ), max( c, e ) ) );
    outColour = texture( page, at ); if ( hi - lo >= 0.09 ) {
    vec2 dir = vec2( ( c + e ) - ( a + b ), ( a + c ) - ( b + e ) ); dir /= min( abs( dir.x ), abs( dir.y ) ) + max( ( a + b + c + e ) * 0.03, 0.008 ); dir = clamp( dir, -6.0, 6.0 ) * px;
    vec4 near = 0.5 * ( texture( page, at - dir / 6.0 ) + texture( page, at + dir / 6.0 ) ), wide = near * 0.5 + 0.25 * ( texture( page, at - dir * 0.5 ) + texture( page, at + dir * 0.5 ) );
    float l = dot( wide.rgb, vec3( 0.3, 0.59, 0.11 ) ); outColour = l < lo || l > hi ? near : wide; }
    if ( linear ) outColour.rgb = pow( max( outColour.rgb, 0.0 ), vec3( 2.2 ) ); // for the press
  }`;

// Noir: prints the finished picture again in black, white, crimson and at most one more ink, as the town's overlay does.
// `balance` is one over the level's average lamp light. It takes the colour of the lamps out, so torches do not turn a wall crimson.
const PRESS = `
  in vec2 at; out vec4 outColour;
  uniform sampler2D page, depth; uniform vec2 px; uniform vec3 balance, crimson, accent; uniform float ratio, range, near, pixel, red; uniform int mode; uniform bool dots, grain;
  vec3 seen( vec2 p ) { return pow( max( texture( page, p ).rgb * balance, 0.0 ), vec3( 1.0 / 2.2 ) ); } // not cut off at 1: a red lamp up close is bright, not dark
  float grey( vec3 c ) { return dot( c, vec3( 0.299, 0.587, 0.114 ) ); }
  void main() {
    gl_FragDepth = texture( depth, at ).r;
    vec2 x = vec2( px.x * ratio, 0.0 ), y = vec2( 0.0, px.y * ratio ), o = clamp( at, x + y, 1.0 - x - y ); // the frame's own edge is not a line
    float d = texture( depth, o ).r, l = texture( depth, o - x ).r, r = texture( depth, o + x ).r, u = texture( depth, o + y ).r, b = texture( depth, o - y ).r;
    // Depth runs straight across a flat face, so what is left is a bend. Over the width of a pixel it is how sharply the surface turns, near or far.
    float away = range > 0.0 ? 1.0 / range : max( 1.0 - min( d, min( min( l, r ), min( u, b ) ) ), 1e-5 ), bend = ( abs( l + r - 2.0 * d ) + abs( u + b - 2.0 * d ) ) / away;
    float dense = range > 0.0 ? 1.0 / pixel : away / ( near * pixel ); // pixels per square here: far off, corners would run together
    float line = max( smoothstep( 9.0, 20.0, bend / pixel ), smoothstep( 10.0, 30.0, dense ) * smoothstep( 0.8, 1.5, bend / pixel ) );
    float around = max( max( grey( seen( at - 3.0 * x ) ), grey( seen( at + 3.0 * x ) ) ), max( grey( seen( at - 3.0 * y ) ), grey( seen( at + 3.0 * y ) ) ) ); // a line in the dark is white
    vec3 c = seen( at );
    float tone = grey( c ), top = max( c.r, max( c.g, c.b ) ), low = min( c.r, min( c.g, c.b ) );
    if ( dots ) { vec2 p = gl_FragCoord.xy * 1.0472 / ratio; tone += ( cos( p.x + p.y ) + cos( p.x - p.y ) ) * 0.075; }
    if ( grain ) tone += ( fract( sin( dot( floor( gl_FragCoord.xy / ratio ), vec2( 12.99, 78.23 ) ) ) * 43758.5 ) - 0.5 ) * 0.24;
    vec3 ink = vec3( step( 0.455, tone ) );
    if ( mode == 2 ) ink = tone < 0.31 ? vec3( 0.0 ) : tone < 0.61 ? accent : vec3( 1.0 );
    if ( mode == 3 && ( ( c.b - c.r > 0.19 && c.g > 0.3 ) || ( c.r - c.b > 0.38 && c.g > 0.52 ) ) ) ink = accent;
    if ( c.r == top && top > 0.34 && top - low > red * top && abs( c.g - c.b ) < 0.2 * ( top - low ) ) ink = crimson; // true red: brown wood and brick have more green than blue
    outColour = vec4( line > 0.55 ? vec3( step( around, 0.3 ) ) : ink, 1.0 ) * step( 0.5, texture( page, at ).a );
  }`;

const EXPOSE = 0.35; // how bright noir prints a realistic level
const INK = { mainstreet: '#2e1d19', comic: '#071422', cel: '#1c0f16', toon: '#000000' };

function comicRooms(world) {
  const { THREE, renderer, scene } = world, books = {}; // each style's own list of tiles and colours
  let style;
  const load = async name => { books[name] ||= await fetch(`${art}${name}/${name}.json`).then(r => { if (!r.ok) throw new Error(`${name}/${name}.json is missing`); return r.json(); }); };
  const loader = new THREE.TextureLoader(), made = new Map(), coming = new Map(), drawn = new Map(), rgb = hex => new THREE.Vector3(...new THREE.Color(hex).convertLinearToSRGB().toArray());
  const sun = new THREE.Vector3(...SUN).normalize(), shared = { shadow: { value: null }, shadowFrom: { value: new THREE.Matrix4() }, shadowSize: { value: 0 }, dotSize: { value: 5 }, sun: { value: sun } };
  const picture = name => {
    if (!drawn.has(name)) {
      let t;
      coming.set(name, new Promise(done => { t = loader.load(`${art}${name}.jpg`, () => done(), undefined, () => done(name)); })); // a name means it failed
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = renderer.capabilities.getMaxAnisotropy();
      drawn.set(name, t);
    }
    return drawn.get(name);
  };
  // A surface by the name the rest of the code uses. The style's list says which drawing and colour stand in for it.
  function material(name, sign) {
    const id = `${style} ${name}`, { tiles, surfaces } = books[style];
    if (made.has(id)) return made.get(id);
    const [tile, colour] = surfaces[name] || [null, PLAIN[name] || '#ffffff'], paint = rgb(colour || '#ffffff');
    if (tile && colour) paint.divide(rgb(tiles[tile][1])); // the drawing's own colour is taken out first
    const m = new THREE.ShaderMaterial({ name, glslVersion: THREE.GLSL3, clipping: true, vertexColors: true, side: THREE.DoubleSide, vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: { ...shared, tile: { value: sign || tile && picture(`${style}/${tile}`) }, paint: { value: paint } } });
    for (const [key, on] of [['SIGN', sign], ['TILED', tile || sign], ['UNLIT', sign || UNLIT.includes(name)], ['GRADED', !sign && !EVEN.includes(name)], ['GOODS', name === 'goods'], [style.toUpperCase(), true]]) if (on) m.defines[key] = '';
    made.set(id, m);
    return m;
  }
  // Waits for every drawing, also those an earlier level asked for. Failed ones are forgotten, so the next level fetches them again.
  async function ready() {
    const lost = (await Promise.all(coming.values())).filter(Boolean);
    for (const name of lost) { for (const [k, m] of made) if (m.uniforms.tile.value === drawn.get(name)) made.delete(k); drawn.delete(name); coming.delete(name); }
    if (lost.length) throw new Error(`${lost[0]}.jpg is missing`);
  }

  const target = (options) => new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false, ...options });
  const room = target({ count: 2, samples: 4, depthBuffer: true, depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType) }), page = target({});
  room.textures[1].minFilter = room.textures[1].magFilter = THREE.NearestFilter;
  const cast = target({ depthBuffer: true, depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType) });
  const px = { value: new THREE.Vector2() }, flat = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, fragmentShader, uniforms, depthTest: false, depthWrite: false, blending: THREE.NoBlending, vertexShader: 'out vec2 at; void main() { at = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }' });
  const paper = { colour: { value: room.textures[0] }, face: { value: room.textures[1] }, depth: { value: room.depthTexture }, unproject: { value: new THREE.Matrix4() }, turn: { value: new THREE.Matrix3() }, px, ink: { value: rgb('#071422') }, fogColour: { value: rgb('#0c0d10') }, fog: { value: new THREE.Vector3() }, ratio: { value: 1 }, flat_: { value: 0 }, scale: { value: 1 }, taps: { value: 12 } }, finishes = Object.fromEntries(Object.keys(INK).map(k => [k, Object.assign(flat(PAGE, { ...paper, ink: { value: rgb(INK[k]) } }), { defines: { [k.toUpperCase()]: '' } })]));
  const smooth = Object.assign(flat(SMOOTH, { page: { value: page.texture }, depth: { value: room.depthTexture }, px, linear: { value: false } }), { depthTest: true, depthFunc: THREE.AlwaysDepth, depthWrite: true }), sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), smooth), desk = new THREE.Scene(), eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), size = new THREE.Vector2();
  sheet.frustumCulled = false; desk.add(sheet);
  const original = renderer.render, straight = original.bind(renderer), blocker = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false }), lamp = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 200);
  const proof = target({ type: THREE.HalfFloatType, depthBuffer: true, depthTexture: new THREE.DepthTexture(1, 1) }), press = Object.assign(flat(PRESS, { page: { value: proof.texture }, depth: { value: proof.depthTexture }, px, balance: { value: new THREE.Vector3(1, 1, 1) }, crimson: { value: new THREE.Vector3() }, accent: { value: new THREE.Vector3() }, ratio: { value: 1 }, range: { value: 0 }, near: { value: 1 }, pixel: { value: 1 }, red: { value: 0.3 }, mode: { value: 1 }, dots: { value: true }, grain: { value: false } }), { depthTest: true, depthFunc: THREE.AlwaysDepth, depthWrite: true });
  let level, around, noir = false;

  // What stands on the floor throws the shadow, not the ceiling. Drawn once from above, or around whoever is walking.
  function shadows(x, z, reach) {
    around = { x, z, reach };
    lamp.left = lamp.bottom = -reach; lamp.right = lamp.top = reach;
    lamp.position.set(x, 0, z).addScaledVector(sun, 90); lamp.lookAt(x, 0, z); lamp.updateProjectionMatrix(); lamp.updateMatrixWorld();
    const hidden = [], hide = o => { if (o.visible) { o.visible = false; hidden.push(o); } }, { background, fog } = scene, was = renderer.getRenderTarget(), cuts = renderer.clippingPlanes; renderer.clippingPlanes = []; // what is cut away still throws its shadow
    for (const g of level.group.children) if (!['base', 'deck'].includes(g.name)) hide(g); else g.children.forEach(o => { if (o.isLOD) hide(o); });
    scene.overrideMaterial = blocker; scene.background = null; shared.shadow.value = null;
    renderer.setRenderTarget(cast); renderer.clear(); straight(scene, lamp); renderer.setRenderTarget(was); renderer.clippingPlanes = cuts;
    scene.overrideMaterial = null; Object.assign(scene, { background, fog }); hidden.forEach(o => { o.visible = true; });
    shared.shadow.value = cast.depthTexture; shared.shadowFrom.value.multiplyMatrices(lamp.projectionMatrix, lamp.matrixWorldInverse);
  }

  function render(camera, out) {
    const u = paper, low = level.quality === 'low', near = camera.isPerspectiveCamera && camera.position.y < 3 + level.deck, whole = Math.max(level.width, level.height) * 0.75 + 2;
    if (shared.shadowSize.value) { // sharp around the walker; the whole level from above
      const [x, z, reach] = near && whole > 18 ? [camera.position.x, camera.position.z, 18] : [level.width / 2, level.height / 2, whole];
      if (!around || around.reach !== reach || Math.hypot(around.x - x, around.z - z) > 5) shadows(x, z, reach);
    }
    renderer.getDrawingBufferSize(size);
    if (room.width !== size.x || room.height !== size.y) { room.setSize(size.x, size.y); page.setSize(size.x, size.y); }
    const ratio = Math.max(1, size.y / 1080); // lines keep their weight on dense screens
    camera.updateMatrixWorld();
    px.value.set(1 / size.x, 1 / size.y); shared.dotSize.value = 4 * ratio;
    u.ratio.value = ratio; u.flat_.value = camera.isOrthographicCamera ? 1 : 0; u.scale.value = camera.projectionMatrix.elements[5] * size.y / 2; u.taps.value = low ? 6 : 12;
    u.unproject.value.copy(camera.projectionMatrixInverse); u.turn.value.setFromMatrix4(camera.matrixWorldInverse); u.fog.value.set(scene.fog.near, scene.fog.far, camera.isPerspectiveCamera ? 1 : 0);
    renderer.setRenderTarget(room); straight(scene, camera);
    sheet.material = finishes[level.style]; renderer.setRenderTarget(page); straight(desk, eye);
    sheet.material = smooth; smooth.uniforms.linear.value = !!out; renderer.setRenderTarget(out); straight(desk, eye); // leaves the room's depth behind, so walls hide the guests
  }
  const inked = () => level && world.group === level.group, shown = test => scene.children.filter(o => o.visible && !o.isLight && test(o));
  const without = (list, draw) => { list.forEach(o => { o.visible = false; }); draw(); list.forEach(o => { o.visible = true; }); };
  // Draws these alone, over the picture that is already there.
  function over(camera, guests) {
    if (!guests.length) return;
    const { background } = scene, { autoClear } = renderer;
    scene.background = null; renderer.autoClear = false; without(shown(o => !guests.includes(o)), () => straight(scene, camera));
    scene.background = background; renderer.autoClear = autoClear;
  }
  function finished(camera, out) {
    if (!inked()) { renderer.setRenderTarget(out); return straight(scene, camera); }
    const guests = shown(o => o !== level.group); // the grid, and what other programs add: not inked, no shadow
    without(guests, () => render(camera, out)); over(camera, guests);
  }
  // Noir prints everything but the grid and the player starts, which have to stay readable.
  function printed(camera) {
    const marks = shown(o => ['grid', 'players'].includes(o.name)), u = press.uniforms, samples = !inked() && world.fine ? 4 : 0; // off on low quality
    renderer.getDrawingBufferSize(size);
    if (proof.width !== size.x || proof.height !== size.y) proof.setSize(size.x, size.y);
    if (proof.samples !== samples) { proof.samples = samples; proof.dispose(); }
    without(marks, () => finished(camera, proof));
    px.value.set(1 / size.x, 1 / size.y); u.ratio.value = Math.max(1, size.y / 1080); u.range.value = camera.isOrthographicCamera ? camera.far - camera.near : 0; u.near.value = camera.near; u.pixel.value = 2 * u.ratio.value / size.y / camera.projectionMatrix.elements[5];
    sheet.material = press; renderer.setRenderTarget(null); straight(desk, eye); over(camera, marks);
  }
  // Every way of drawing the scene goes through here, so other programs' own cameras get the comic too.
  const renderRoom = renderer.render = (what, camera) => what !== scene || renderer.getRenderTarget() ? straight(what, camera) : noir ? printed(camera) : finished(camera, null);

  return {
    material, ready, load, use(name) { style = name; }, // load it first
    scale: name => { const { tiles, surfaces } = books[style]; return surfaces[name]?.[2] || tiles[surfaces[name]?.[0]]?.[0]; }, // squares per repeat
    enter(group, map, quality, style) {
      if (style === 'comic' && map.era === 'mainstreet') style = 'mainstreet';
      level = { style, group, width: map.width, height: map.height, deck: map.deck?.height || 0, quality }; around = null;
      const wide = { high: 4096, medium: 2048, low: 0 }[quality], samples = quality === 'high' ? 4 : 0;
      shared.shadowSize.value = wide; if (!wide) { cast.dispose(); shared.shadow.value = null; } else if (cast.width !== wide) cast.setSize(wide, wide);
      if (room.samples !== samples) { room.samples = samples; room.dispose(); }
    },
    leave() {
      if (!level) return;
      level = null; shared.shadow.value = null;
      for (const t of [room, page, cast]) t.dispose();
    },
    dispose() {
      if (renderer.render === renderRoom) renderer.render = original;
      for (const t of [room, page, cast, proof, blocker, press, smooth, sheet.geometry,
        ...Object.values(finishes), ...made.values(), ...drawn.values()]) t.dispose();
      level = null;
    },
    // `style` comes from the town's noir.options; nothing turns it off. `lamps` is the level's average light and `wall` its walls' average colour.
    // Drawn styles hardly take on the light and have no shine to thin their reds, so they need neither.
    print(style, made) {
      if (noir && !style) proof.dispose();
      noir = !!style; if (!noir) return;
      const { lamps, wall } = made();
      const u = press.uniforms, ink = c => c.map(v => v / 255), pull = inked() ? [0.55, 0.55, 0.55] : lamps.map(v => EXPOSE / Math.max(v, Math.max(...lamps) / 6));
      u.balance.value.fromArray(pull); u.crimson.value.fromArray(ink(style.red)); if (style.accent) u.accent.value.fromArray(ink(style.accent));
      const [r, g, b] = wall.map((v, i) => (v * pull[i]) ** (1 / 2.2)), rosy = r > g && r > b && Math.abs(g - b) < 0.3 * (r - Math.min(g, b)) ? 1 - Math.min(g, b) / r : 0;
      u.red.value = inked() ? 0.42 : Math.max(0.3, rosy + 0.15); // crimson is for details: red brick walls stay black and white
      u.mode.value = style.steel ? 2 : style.accent ? 3 : 1; u.dots.value = !!style.dots; u.grain.value = !!style.grain;
    },
  };
}

// 3D view of an interior, built with the town's own renderer, materials and mesh builder (houses/view3d.js).
// Three groups: `base` (floors, walls up to CUT, furniture), `upper` (the rest, shown when walking) and
// `cap` (dark wall tops, shown from above). Lamp light is worked out once per build and stored per vertex.
(() => {
const CUT = 1.1, DOOR = 1.95, UNLIT = ['glow', 'fire', 'lamp'];
// What gives off light: [height, strength, reach, colour]; without a colour it is the era's lamp colour.
const LIGHTS = {
  opsdisplay: [1.7, 0.65, 5, '#6ce4ff'], maptable: [1.2, 0.4, 4, '#64e8de'], silo: [3.8, 1.2, 6, '#ffc28d'],
  highbay: [7.4, 1.1, 15], highwindow: [5.8, 0.5, 8, '#dce8ff'], vat: [2.1, 0.8, 6.5, '#ff8a3c'], boiler: [0.9, 0.5, 4.5, '#ff9a4c'],
  lamp: [2, 1, 7.5], sconce: [1.7, 0.85, 7], campfire: [0.6, 1.1, 8], hearth: [0.7, 1, 7, '#ff9a4c'], forge: [0.9, 1, 6, '#ff8a3c'], altar: [1.1, 0.7, 5, '#ffc070'],
  window: [1.6, 0.6, 5, '#e4eeff'], neon: [1.7, 0.5, 4.5, '#ff80d0'], jukebox: [1, 0.6, 4.5, '#ff90a0'], arcade: [1.1, 0.35, 3, '#a0b0ff'], hologram: [0.8, 0.7, 5, '#60f0ff'],
  console: [0.9, 0.4, 3.5, '#90e0c0'], nightstand: [0.95, 0.4, 3.5, '#ffdca0'], serverrack: [1.2, 0.2, 3, '#80c0ff'], teslacoil: [1.6, 0.6, 5, '#b0d8ff'], cryopod: [0.8, 0.45, 4, '#70d8f0'], readingtable: [1, 0.35, 3, '#ffe0a8'], fumehood: [1.2, 0.45, 4], apparatus: [1.3, 0.7, 5.5], stairsup: [2, 0.7, 6, '#e8f0ff'], crystal: [0.5, 0.8, 5.5, '#90c8ff'],
};
// Pushed back against the wall behind, by this much, so there is no gap.
const BACK = { shelf: 0.23, bookcase: 0.25, rack: 0.12, bench: 0.28, cabinet: 0.05, counter: 0, clotheswall: 0.23 };

const noise = (x, y, z = 0) => { const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return h - Math.floor(h); };

// Unit shapes, ready turned four ways. Cylinders stand up, `disc` and `wheel` face the front, `long` lies along x.
// `soft` is a box with its edges taken off, for cushions; `coat` one narrowed at the shoulders, for clothes on a rail.
let shapes, stock, goods = {}; // stock: library/library.json. goods: models/goods.json, and goods-low.json as goods.low
function makeShapes(THREE) {
  const cylinder = (...a) => new THREE.CylinderGeometry(0.5, 0.5, 1, ...a), ring = new THREE.TorusGeometry(0.5, 0.045, 5, 18);
  const bevel = () => { // a 3x3x3 grid of faces, with only the middle ones left on the outside
    const g = new THREE.BoxGeometry(1, 1, 1, 3, 3, 3), p = g.attributes.position, near = v => Math.abs(v) < 0.4;
    for (let i = 0; i < p.count; i++) { const v = [p.getX(i), p.getY(i), p.getZ(i)], edges = v.filter(a => !near(a)).length; p.setXYZ(i, ...v.map(a => near(a) ? Math.sign(a) * 0.36 : Math.sign(a) * (edges > 2 ? 0.44 : edges > 1 ? 0.46 : 0.5))); }
    return g;
  };
  const coat = () => { const g = new THREE.BoxGeometry(1, 1, 1, 1, 2, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > 0.4) p.setXYZ(i, p.getX(i) * 0.6, y, p.getZ(i) * 0.4); else if (y > -0.4) p.setY(i, 0.36); } return g; };
  const all = {
    soft: bevel(), coat: coat(), barrel: cylinder(10), ball: new THREE.IcosahedronGeometry(0.5, 1), sphere: new THREE.SphereGeometry(0.5, 40, 24), oval: new THREE.SphereGeometry(0.5, 20, 12), cone: new THREE.ConeGeometry(0.5, 1, 7), dome: new THREE.SphereGeometry(0.5, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2),
    disc: cylinder(18).rotateX(Math.PI / 2), wheel: cylinder(12).rotateX(Math.PI / 2), long: cylinder(8, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), ring, hoop: ring.clone().rotateX(Math.PI / 2),
  };
  return Object.fromEntries(Object.entries(all).map(([k, g]) => [k, [0, 1, 2, 3].map(n => (g.index ? g.toNonIndexed() : g.clone()).rotateY(n * Math.PI / 2))]));
}

// Fictional island chart shared by the operations wall and the horizontal briefing table.
function militaryPanel(design, value) {
  const canvas = document.createElement('canvas'), c = canvas.getContext('2d');
  const [w, h] = { ops: [1024, 448], chart: [640, 400], monitor: [256, 160], stencil: [192, 64], unit: [512, 100] }[design];
  canvas.width = w; canvas.height = h;
  const fill = (colour, x, y, a, b) => { c.fillStyle = colour; c.fillRect(x, y, a, b); };
  const text = (str, x, y, size, colour = '#c5f6fd') => { c.fillStyle = colour; c.font = 'bold ' + size + 'px monospace'; c.fillText(str, x, y); };
  const path = (colour, points, solid = false) => {
    c.beginPath(); for (const [x, y] of points) c.lineTo(x, y);
    if (solid) { c.fillStyle = colour; c.fill(); }
    else { c.strokeStyle = colour; c.lineWidth = 3; c.stroke(); }
  };
  fill('#0b202c', 0, 0, w, h);
  if (design === 'unit' || design === 'stencil') {
    const unit = design === 'unit', med = ['WARD', 'PHARMACY', 'TRIAGE', 'SURGERY', 'NURSES'].includes(value);
    fill(med ? '#026765' : '#252e30', 0, 0, w, h);
    fill(med ? '#b6f9df' : '#efb442', 0, 0, w, unit ? 9 : 4);
    c.textAlign = 'center';
    text(value, w / 2, unit ? 71 : 49, unit ? Math.min(55, 745 / value.length) : 44, '#fff9df');
  } else if (design === 'monitor') {
    text('ECG', 12, 24, 16);
    text('72', 178, 54, 50, '#89ff99');
    text('98', 184, 126, 40);
    for (let i = 0; i < 2; i++) {
      const x = 8 + i * 76;
      path('#75ff92', [[x, 68], [x+16, 68], [x+24, 55], [x+31, 78], [x+38, 23], [x+44, 88], [x+52, 68], [x+76, 68]]);
      path('#62d6ff', [[x, 132], [x+12, 104], [x+22, 99], [x+39, 116], [x+53, 113], [x+76, 132]]);
    }
  } else {
    const wall = design === 'ops';
    if (wall) {
      fill('#16394c', 0, 0, w, 50);
      text(value === 'Command HQ' ? 'JOINT COMMAND   /   SECTOR 07' : 'SILO GROUP   /   SECTOR 07', 20, 34, 25);
      text('●   STANDBY', 828, 34, 23, '#fbc05e');
      c.translate(0, 50);
    }
    for (const [x, y, r] of [[192, 166, 124], [405, 292, 63], [507, 95, 48]]) {
      for (let k = 0; k < 4; k++) {
        const coast = Array.from({ length: 65 }, (_, i) => {
          const a = i * Math.PI / 32, d = r * (1 + 0.18 * Math.sin(5*a) + 0.14 * Math.cos(11*a)) * (1 - k * 0.23);
          return [x + d * Math.cos(a), y + d * Math.sin(a) * 0.78];
        });
        path(['#4d9b9b', '#346d77', '#285864', '#214450'][k], coast, true);
      }
    }
    for (let x = 0; x < 640; x += 32) fill('#82cfd436', x, 0, 1, 400);
    for (let y = 0; y < 400; y += 32) fill('#82cfd436', 0, y, 640, 1);
    const route = [[93, 191], [212, 118], [398, 290], [535, 214]];
    c.setLineDash([10, 7]); path('#ffcc68', route); c.setLineDash([]);
    route.forEach(([x, y], i) => { fill('#ffc454', x - 6, y - 6, 12, 12); text('0' + (i + 1), x + 10, y - 8, 17, '#ffdc8c'); });
    if (wall) {
      fill('#277481', 640, 0, 3, 400);
      text('AIR PICTURE', 670, 35, 18);
      c.strokeStyle = '#378b90'; c.lineWidth = 2;
      for (const r of [36, 72, 108, 144]) { c.beginPath(); c.arc(832, 209, r, 0, 2*Math.PI); c.stroke(); }
      fill('#378b90', 680, 209, 304, 2); fill('#378b90', 831, 57, 2, 304);
      path('#56e6ce', [[832, 209], [933, 108]]);
      for (const [x, y] of [[795, 103], [845, 156], [873, 275], [731, 247]]) fill('#9dfbe1', x, y, 7, 7);
    }
  }
  return canvas;
}

// The drawing tools handed to pieces.js: local coordinates, turned and moved into place.
function painter(B, L, map, p, back = 0, up = 0) { // up: how high the floor it stands on is
  const c = [1, 0, -1, 0][p.turn], s = [0, 1, 0, -1][p.turn], odd = p.turn % 2, cx = p.x + p.w / 2, cz = p.y + p.h / 2;
  const at = ([x, y, z]) => [cx + x * c + (z - back) * s, y + up, cz - x * s + (z - back) * c];
  let n = map.seed * 31 + p.x * 131 + p.y * 977 + 1;
  const q = {
    L, glow: (p.x + p.y) % 2 && L.second || L.light, era: indoors.period(map.era), name: indoors.trade(map.era, map.name), // neon alternates between two colours
    level: map, w: p.w, geo: shapes, walled: back > 0, few: L.quality === 'low',
    // Something from models/goods.json, standing at x, y, z. roll turns it like a clock hand, pitch tips it forwards.
    good(name, x, y, z, { tint = '#c8b48c', yaw = 0, roll = 0, pitch = 0, size = 1 } = {}) { (B.goods ||= []).push({ name, tint, at: at([x, y, z]), yaw: p.turn * Math.PI / 2 + yaw, roll, pitch, size }); },
    size: name => measure(goods.high[name]),
    panel(design, value, x, y, z, w, h, horizontal = false) {
      const key = design + ':' + value, cache = B.panels ||= new Map();
      if (!cache.has(key)) cache.set(key, ['military', 'factory'].includes(map.kind) ? militaryPanel(design, value) : shopArt[design](value));
      B.panel(key, cache.get(key), (u, v) => at([x + (u - 0.5) * w, horizontal ? y : y + v * h, horizontal ? z + (0.5 - v) * h : z]));
    },
    r: () => noise(n++, 3.7),
    box(mat, tint, x, y, z, w, h, d) { const [a, , b] = at([x, y, z]); B.box(mat, tint, a, y + up, b, odd ? d : w, h, odd ? w : d); },
    shape(mat, tint, geometry, x, y, z, w, h, d) { const [a, , b] = at([x, y, z]); B.shape(mat, tint, geometry[p.turn], a, y + up, b, odd ? d : w, h, odd ? w : d); },
    // Only the front and top of a box, and the sides asked for (toward -x, toward +x): for things packed in rows. Negative d faces it the other way.
    slab(mat, tint, x, y, z, w, h, d, low, high) {
      const s = Math.sign(d), a = x - s * w / 2, b = x + s * w / 2, f = z + d / 2, k = z - d / 2, face = (...c) => B.quad(mat, tint, ...c.map(at)), side = (e, k, f) => face([e, y, f], [e, y, k], [e, y + h, k], [e, y + h, f]);
      face([a, y, f], [b, y, f], [b, y + h, f], [a, y + h, f]); face([a, y + h, k], [a, y + h, f], [b, y + h, f], [b, y + h, k]);
      if (low) side(x - w / 2, z + Math.abs(d) / 2, z - Math.abs(d) / 2); if (high) side(x + w / 2, z - Math.abs(d) / 2, z + Math.abs(d) / 2);
    },
    tube(mat, tint, a, b, r0, r1) { B.tube(mat, tint, at(a), at(b), r0, r1); },
    spike(mat, tint, a, b, r) { B.tube(mat, tint, at(a), at(b), r, 0.005); },
    // A flat pointed leaf, bent once.
    leaf(tint, a, b, w) {
      const mid = [(a[0] + b[0]) / 2 * 0.7, (a[1] + b[1]) / 2 + 0.12, (a[2] + b[2]) / 2 * 0.7], len = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, u = [-(b[2] - a[2]) / len * w, 0, (b[0] - a[0]) / len * w];
      const l = at([mid[0] + u[0], mid[1], mid[2] + u[2]]), r = at([mid[0] - u[0], mid[1], mid[2] - u[2]]);
      B.tri('paint', tint, at(a), l, r); B.tri('paint', tint, l, at(b), r);
    },
  };
  return q;
}

// Works out which lamps reach any point. Walls stop light; a closed door lets a little through.
// Fills `out` with ambient light, lamp light, and the direction the lamp light mostly comes from (3 numbers each).
function lighting(THREE, map, L) {
  const { deck } = map, ground = lights(THREE, map, L, map.tiles, map.props); if (!deck) return ground;
  // Above the deck the rooms underneath are gone, and so is their light.
  const above = lights(THREE, map, L, deck.tiles, [...map.props.filter(p => !lofty(map, p.x, p.y)), ...deck.props.map(p => ({ ...p, up: deck.height }))]);
  return (x, y, ...rest) => (y > deck.height - 0.01 ? above : ground)(x, y, ...rest);
}
const lofty = (map, x, y) => ![undefined, T.WALL, T.FENCE, T.BRIDGE].includes(map.deck?.tiles[y]?.[x]); // the mezzanine, not the catwalks
function lights(THREE, map, L, tiles, props) {
  const W = map.width, tile = (x, y) => tiles[y]?.[x] ?? T.WALL, deck = tiles === map.tiles && map.deck, near = Array.from({ length: W * map.height }, () => []);
  const lamp = (x, z, [y, strength, reach, colour], other) => {
    const c = new THREE.Color(colour || (other && L.second) || L.light), k = strength * L.power / Math.max(c.r, c.g, c.b), light = { x, y, z, reach, c: [c.r * k, c.g * k, c.b * k], lum: (c.r + c.g + c.b) * k / 3 };
    for (let ty = Math.floor(z - reach); ty <= z + reach; ty++) for (let tx = Math.floor(x - reach); tx <= x + reach; tx++) {
      if (tile(tx, ty) === T.WALL) continue;
      const dx = tx + 0.5 - x, dz = ty + 0.5 - z, steps = Math.ceil(Math.hypot(dx, dz) * 4);
      let through = 1, was = -1;
      for (let i = 1; i < steps && through; i++) {
        const a = Math.floor(x + dx * i / steps), b = Math.floor(z + dz * i / steps), id = b * W + a, v = tile(a, b);
        if (id !== was && v === T.WALL) through = 0;
        if (id !== was && v === T.DOOR) through *= 0.45;
        was = id;
      }
      if (through) near[ty * W + tx].push([light, through]);
    }
  };
  for (const p of props) {
    let s = LIGHTS[p.piece]; if (!s) continue; if (p.up) s = [s[0] + p.up, ...s.slice(1)];
    const wall = indoors.PIECES[p.piece][2] === 'wall' ? 0.25 : 0, sky = ['window', 'highwindow'].includes(p.piece) && L.sky;
    lamp(p.x + p.w / 2 - Math.sin(p.turn * Math.PI / 2) * wall, p.y + p.h / 2 - Math.cos(p.turn * Math.PI / 2) * wall, sky ? [...s.slice(0, 3), L.sky] : s, (p.x + p.y) % 2);
  }
  for (const e of map.exits) if (e.to === 'out' && tile(e.x, e.y) === T.DOOR) lamp(e.stand.x + 0.5, e.stand.y + 0.5, [2, 0.5, 5, L.sky || '#e8f0ff']);
  if (L.liquid?.[2]) map.tiles.forEach((row, y) => row.forEach((v, x) => { if ((v === T.WATER || v === T.BRIDGE) && x % 2 && y % 2) lamp(x + 0.5, y + 0.5, [0.1, 0.5, 5, L.liquid[2]]); }));
  const base = new THREE.Color(L.sky || L.light).lerp(new THREE.Color('#c8d4f0'), L.sky ? 0.2 : 0.55), amb = [base.r, base.g, base.b].map(v => v * L.ambient);
  return (x, y, z, nx, ny, nz, out, o) => {
    const px = x + nx * 0.3 - 0.5, pz = z + nz * 0.3 - 0.5, ix = Math.floor(px), iz = Math.floor(pz);
    const under = deck && ![undefined, T.WALL, T.FENCE].includes(deck.tiles[Math.floor(z + nz * 0.3)]?.[Math.floor(x + nx * 0.3)]); // in the shadow of the deck
    let sum = 0, r = 0, g = 0, b = 0, fx = 0, fy = 0, fz = 0, lum = 0;
    for (let k = 0; k < 4; k++) {
      const tx = ix + (k & 1), ty = iz + (k >> 1), w = Math.abs(1 - (k & 1) - (px - ix)) * Math.abs(1 - (k >> 1) - (pz - iz));
      if (w < 0.001 || tile(tx, ty) === T.WALL) continue;
      sum += w;
      for (const [l, through] of near[ty * W + tx]) {
        const dx = l.x - x, dy = l.y - y, dz = l.z - z, d2 = dx * dx + dy * dy + dz * dz, fade = 1 - d2 / (l.reach * l.reach);
        if (fade <= 0) continue;
        const v = w * through * fade * fade * (under && l.y > deck.height ? 0.4 : 1), d = Math.sqrt(d2 + 0.05), t = v * l.lum / d;
        r += l.c[0] * v; g += l.c[1] * v; b += l.c[2] * v; lum += v * l.lum; fx += dx * t; fy += dy * t; fz += dz * t;
      }
    }
    // Floors are darker beside walls and under furniture.
    let shade = 1;
    if (ny > 0.9 && y < 0.03) {
      const gx = x - 0.5, gz = z - 0.5, jx = Math.floor(gx), jz = Math.floor(gz);
      for (let k = 0; k < 4; k++) {
        const v = tile(jx + (k & 1), jz + (k >> 1)), w = Math.abs(1 - (k & 1) - (gx - jx)) * Math.abs(1 - (k >> 1) - (gz - jz));
        if (v === T.WALL) shade -= w * 0.55; else if (v === T.COVER || v === T.TREE) shade -= w * 0.3;
      }
    }
    // Lamps on all sides cancel out into soft light; one lamp alone stays directional.
    const len = Math.hypot(fx, fy, fz), one = lum ? len / lum : 0, soft = 0.3 + 0.35 * (1 - one), s = sum ? shade / sum : 0, tame = 1 / (1 + (sum ? lum / sum : 0) * 0.3);
    out[o] = amb[0] * shade + r * soft * s * tame; out[o + 1] = amb[1] * shade + g * soft * s * tame; out[o + 2] = amb[2] * shade + b * soft * s * tame;
    out[o + 3] = r * one * s * tame; out[o + 4] = g * one * s * tame; out[o + 5] = b * one * s * tame;
    out[o + 6] = len ? fx / len : 0; out[o + 7] = len ? fy / len : 1; out[o + 8] = len ? fz / len : 0;
  };
}
// The nine numbers above, as one attribute buffer shared by a mesh's vertices or by an instanced mesh's copies.
function lit(THREE, geometry, data, instanced) {
  const buffer = instanced ? new THREE.InstancedInterleavedBuffer(data, 9) : new THREE.InterleavedBuffer(data, 9);
  ['litSoft', 'litLamp', 'litFrom'].forEach((name, i) => geometry.setAttribute(name, new THREE.InterleavedBufferAttribute(buffer, 3, i * 3)));
}
function bake(THREE, group, light) {
  for (const mesh of group.children) {
    mesh.castShadow = false;
    if (UNLIT.includes(mesh.material.name)) continue;
    const p = mesh.geometry.attributes.position.array, n = mesh.geometry.attributes.normal.array, data = new Float32Array(p.length * 3);
    for (let i = 0; i < p.length; i += 3) light(p[i], p[i + 1], p[i + 2], n[i], n[i + 1], n[i + 2], data, i * 3);
    lit(THREE, mesh.geometry, data);
  }
  return group;
}

// Materials for indoors: the library's surfaces, and copies of the town's own. All of them take their light from the
// stored lamps, through the same shading three.js uses for real lights, so bumps, gloss and metal respond to it.
// Source: https://github.com/mrdoob/three.js/blob/r188/src/renderers/shaders/ShaderChunk/lights_fragment_begin.glsl.js
const surfaces = new Map(), pending = new WeakMap();
let plain = false; // medium and low quality: colour textures only
let comic, coming, inked = false; // comic.js, loaded when first asked for, and whether this level is drawn: comic, cel or toon
let print = null; // the noir style, over any art
async function drawing() { comic ||= comicRooms(world) }
function lampLit(material) {
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'attribute vec3 litSoft, litLamp, litFrom; varying vec3 vSoft, vLamp, vFrom;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vSoft = litSoft; vLamp = litLamp; vFrom = ( viewMatrix * vec4( litFrom, 0.0 ) ).xyz;');
    shader.fragmentShader = 'varying vec3 vSoft, vLamp, vFrom;\n' + shader.fragmentShader
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
        irradiance = vSoft * PI * ( 0.85 + 0.15 * dot( geometryNormal, ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz ) );
        radiance *= vSoft + vLamp * 0.4;
        directLight.color = vLamp * PI; directLight.direction = normalize( vFrom + vec3( 0.0, 0.0, 1e-4 ) ); directLight.visible = true;
        RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );`);
  };
  return material;
}
// The town builder caches canvas signs through this same material interface.
const surface = {
  has: name => surfaces.has(name),
  set: (name, material) => surfaces.set(name, material),
  get: getSurface,
};
function getSurface(name) {
  if (inked) return comic.material(name, name.startsWith('sign:') ? surfaces.get(name).map : null);
  if (name.startsWith('sign:')) return surfaces.get(name);
  const id = plain ? name + ' plain' : name;
  if (surfaces.has(id)) return surfaces.get(id);
  const { THREE, materials, renderer } = world;
  let made;
  if (stock[name]) {
    const options = stock[name][4] || {}, loader = new THREE.TextureLoader(), files = [];
    const texture = (file, colour) => {
      let t;
      files.push(new Promise((done, fail) => { t = loader.load(`${art}library/${name}/${file}.jpg`, done, undefined, () => fail(new Error(`library/${name}/${file}.jpg is missing`))); }));
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = renderer.capabilities.getMaxAnisotropy();
      if (colour) t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    const orm = plain ? null : texture('orm');
    made = plain ? new THREE.MeshStandardMaterial({ map: texture('color', true), roughness: 0.85, vertexColors: true, side: THREE.DoubleSide }) : new THREE.MeshStandardMaterial({ map: texture('color', true), normalMap: texture('normal'), aoMap: orm, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: options.metal ? 1 : 0, vertexColors: true, side: THREE.DoubleSide });
    if (options.glow) Object.assign(made, { emissiveMap: texture('glow', true), emissive: new THREE.Color('#ffffff'), emissiveIntensity: options.glow });
    lampLit(made);
    // Every build using this material waits for the same files, even on a cache hit.
    pending.set(made, Promise.all(files).catch(error => {
      if (surfaces.get(id) === made) surfaces.delete(id);
      for (const t of [made.map, made.normalMap, made.aoMap, made.emissiveMap]) t?.dispose();
      made.dispose();
      throw error;
    }));
  } else {
    if (!materials.has(name)) throw new Error(`no surface called ${name}`);
    const street = materials.get(name);
    made = street.clone();
    const clone = made;
    pending.set(clone, world.dress({ traverse: each => each({ material: street }) }).then(() => { clone.map = street.map; clone.normalMap = street.normalMap; clone.roughnessMap = street.roughnessMap; clone.needsUpdate = true; },
      error => { if (surfaces.get(id) === clone) surfaces.delete(id); clone.dispose(); throw error; }));
    if (made.isMeshStandardMaterial) lampLit(made);
  }
  made.name = name;
  surfaces.set(id, made);
  return made;
}

// Open caverns inside a dungeon: how many squares each of their squares is from rock, or 0 for everywhere else.
function caverns(map) {
  const W = map.width, deep = new Uint8Array(W * map.height), line = [];
  for (const r of map.rooms) if (r.wild) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++)
    if (map.tiles[y][x] !== T.WALL) { deep[y * W + x] = 255; if (indoors.DIRS.some(([i, j]) => map.tiles[y + j][x + i] === T.WALL)) { deep[y * W + x] = 1; line.push(y * W + x); } }
  for (const n of line) for (const m of [n - 1, n + 1, n - W, n + W]) if (deep[m] === 255) { deep[m] = deep[n] + 1; line.push(m); }
  return deep;
}

// Floors, walls and ceilings.
function shell(map, L, base, upper, cap) {
  const W = map.width, H = L.height, at = (x, y) => map.tiles[y]?.[x] ?? T.WALL, solid = (x, y) => at(x, y) === T.WALL;
  const lid = (x, y) => lofty(map, x, y) ? map.deck.height - 0.12 : null; // the rooms below a mezzanine are as high as it is
  const wet = v => v === T.WATER || v === T.BRIDGE, liquid = L.liquid || ['water', L.water || '#3c6470'], hole = new Set(), floors = new Map(), deep = caverns(map), wild = (x, y) => deep[y * W + x] || 0;
  for (const p of map.props) if (p.piece === 'stairsdown') for (let y = p.y; y < p.y + p.h; y++) for (let x = p.x; x < p.x + p.w; x++) hole.add(y * W + x);
  for (const r of map.rooms) { const f = looks.roomFloor(L, r.type); if (f) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) floors.set(y * W + x, f); }

  // Every corner of the grid can be moved, for rough rock and vaulted ceilings. Halfway points follow their corners.
  const corners = new Map();
  const corner = (x, z) => {
    const id = z * (W + 1) + x; if (corners.has(id)) return corners.get(id);
    let walls = 0, dx = 0, dz = 0;
    for (const [i, j] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) if (solid(x + i, z + j)) { walls++; dx += i + 0.5; dz += j + 0.5; }
    const len = Math.hypot(dx, dz) || 1, c = { x, z, dx: dx / len, dz: dz / len, top: L.vault && walls ? H - L.vault * (0.8 + 0.2 * noise(x, z)) : H };
    const inside = Math.min(...[[-1, -1], [0, -1], [-1, 0], [0, 0]].map(([i, j]) => wild(x + i, z + j)));
    c.rough = L.rough || [[-1, -1], [0, -1], [-1, 0], [0, 0]].some(([i, j]) => wild(x + i, z + j)) ? 1 : 0;
    if (inside) c.top = H + 2.6 * Math.min(1, inside / 5) ** 0.7; // the roof rises away from the walls
    if (c.rough) {
      let pool = 0, px = 0, pz = 0; // pools get rounded shores the same way
      if (!walls) for (const [i, j] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) if (wet(at(x + i, z + j))) { pool++; px += i + 0.5; pz += j + 0.5; }
      if (pool && pool < 4) { const k = (pool === 1 ? 0.35 : pool === 3 ? -0.3 : (noise(x, z, 5) - 0.5) * 0.45) / (Math.hypot(px, pz) || 1); c.x += px * k; c.z += pz * k; }
      const push = walls === 1 ? 0.4 : walls === 3 ? -0.18 : (noise(x, z, 1) - 0.4) * 0.2;
      c.x += c.dx * push + (noise(x, z, 2) - 0.5) * 0.18 * (walls ? 1 : 0); c.z += c.dz * push + (noise(x, z, 3) - 0.5) * 0.18 * (walls ? 1 : 0);
      c.top += (noise(x, z, 4) - 0.5) * 0.5;
    }
    corners.set(id, c); return c;
  };
  const spot = (x, z, y) => { // y: a height, or 'top'
    const x0 = Math.floor(x), z0 = Math.floor(z), of = [corner(x0, z0)];
    if (x > x0) of.push(corner(x0 + 1, z0)); if (z > z0) of.push(corner(x0, z0 + 1)); if (of.length === 3) of.push(corner(x0 + 1, z0 + 1));
    const mean = k => of.reduce((s, c) => s + c[k], 0) / of.length, top = mean('top'), h = y === 'top' ? top : Math.min(y, top);
    const rough = mean('rough'), bump = rough && h > 0 ? rough * Math.sin(Math.min(1, h / 1.6) * 2.4) * 0.3 * noise(x, z, Math.round(h * 3)) : 0;
    return [mean('x') + mean('dx') * bump, h, mean('z') + mean('dz') * bump];
  };

  // From the floor up: [bottom, top, surface].
  const bands = [[0, CUT, L.wall]];
  if (L.trim) bands.splice(0, 1, [0, 0.12, L.trim], ...(L.dado ? [[0.12, 0.8, L.dado], [0.8, 0.87, L.trim], [0.87, CUT, L.wall]] : [[0.12, CUT, L.wall]]));
  else if (L.dado) bands.splice(0, 1, [0, 0.95, L.dado], [0.95, CUT, L.wall]);
  else if (L.rough) bands.splice(0, 1, [0, 0.55, L.wall], [0.55, CUT, L.wall]);
  const rise = L.trim && !L.vault ? H - 0.1 : 'top';
  const high = L.strip ? [[CUT, 2.25, L.wall], [2.25, 2.29, ['glow', L.strip]], [2.29, rise, L.wall]] : [[CUT, 1.9, L.wall], [1.9, rise, L.wall]];
  if (H > 7) high.splice(-1, 1, ...[[high.at(-1)[0], 4], [4, 6.5], [6.5, rise]].map(([a, b]) => [a, b, L.wall])); // light is stored at the corners, so tall walls need more of them
  if (rise !== 'top') high.push([rise, 'top', L.trim]);
  const rock = L.den?.wall, rockLow = rock && [[0, 0.55, rock], [0.55, CUT, rock]], rockHigh = rock && [[CUT, 1.9, rock], [1.9, 'top', rock]];

  for (let y = 0; y < map.height; y++) for (let x = 0; x < W; x++) {
    const v = at(x, y), id = y * W + x;
    if (v === T.WALL) {
      let edge = false;
      for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) edge ||= !solid(x + i, y + j);
      if (!edge) continue;
      cap.quad('glow', '#15161a', spot(x, y, CUT), spot(x, y + 1, CUT), spot(x + 1, y + 1, CUT), spot(x + 1, y, CUT));
      for (const [i, j] of indoors.DIRS) {
        if (solid(x + i, y + j)) continue;
        const cx = x + 0.5 + i / 2, cz = y + 0.5 + j / 2, a = [cx - j / 2, cz + i / 2], b = [cx + j / 2, cz - i / 2], m = [cx, cz];
        const cave = wild(x + i, y + j), low = lid(x, y) ? map.deck.height : lid(x + i, y + j);
        for (const [list, B] of [[cave ? rockLow : bands, base], [cave ? rockHigh : high, upper]]) for (let [y0, y1, [mat, tint]] of list) {
          if (low) { if (y0 >= low) continue; y1 = y1 === 'top' ? low : Math.min(y1, low); }
          for (const [p, q, n] of [[a, m, 0], [m, b, 1]]) B.quad(mat, L.paper && n && mat === L.wall[0] && tint === L.wall[1] ? L.paper : tint, spot(...p, y0), spot(...q, y0), spot(...q, y1), spot(...p, y1));
        }
        if (L.posts && (x + y) % 3 === 0) for (const [B, y0, h] of [[base, 0, CUT], [upper, CUT, H - CUT]]) B.box('timber', L.props ? '#8c6440' : L.dark[1], cx + i * 0.05, y0, cz + j * 0.05, i ? 0.1 : 0.15, h, j ? 0.1 : 0.15);
      }
      continue;
    }
    if (!wet(v) && !hole.has(id)) {
      const f = wild(x, y) ? L.den.floor : floors.get(id) || L.floor, check = f[0] === 'checker'; // two tints of plain marble, half a square each
      for (let k = 0; k < 4; k++) {
        const a = x + (k & 1) / 2, b = y + (k >> 1) / 2;
        base.quad(check ? (inked ? 'check' : 'marble') : f[0], check ? f[1 + ((k & 1) + (k >> 1)) % 2] : f[1], spot(a, b, 0), spot(a, b + 0.5, 0), spot(a + 0.5, b + 0.5, 0), spot(a + 0.5, b, 0));
      }
    }
    if (wet(v)) {
      const low = -0.32, down = (px, pz, h) => { const s = spot(px, pz, 0); return [s[0], h, s[2]]; };
      base.quad(liquid[0], liquid[1], down(x, y, low), down(x, y + 1, low), down(x + 1, y + 1, low), down(x + 1, y, low));
      for (const [i, j] of indoors.DIRS) {
        const n = at(x + i, y + j); if (wet(n)) continue;
        const cx = x + 0.5 + i / 2, cz = y + 0.5 + j / 2; // the bank faces the water
        base.quad(...(solid(x + i, y + j) ? (wild(x, y) ? L.den.wall : L.wall) : wild(x, y) ? L.den.floor : L.floor), down(cx - j / 2, cz + i / 2, low - 0.1), down(cx + j / 2, cz - i / 2, low - 0.1), down(cx + j / 2, cz - i / 2, 0), down(cx - j / 2, cz + i / 2, 0));
      }
      if (v === T.BRIDGE) for (let n = 0; n < 4; n++) { const along = wet(at(x + 1, y)) && wet(at(x - 1, y)); base.box(...L.wood, x + (along ? 0.5 : 0.13 + n * 0.25), -0.07, y + (along ? 0.13 + n * 0.25 : 0.5), along ? 1.04 : 0.22, 0.08, along ? 0.22 : 1.04); }
    }
    if (v === T.DOOR && !barred(map, x, y)) {
      const wide = acrossX(map, x, y), jamb = L.trim || L.dark;
      upper.box(...L.wall, x + 0.5, DOOR, y + 0.5, 1, (lid(x, y) ? map.deck.height - 0.02 : H) - DOOR, 1);
      for (const s of [-1, 1]) for (const [B, y0, h] of [[base, 0, CUT], [upper, CUT, DOOR - CUT]]) B.box(...jamb, x + 0.5 + (wide ? s * 0.47 : 0), y0, y + 0.5 + (wide ? 0 : s * 0.47), wide ? 0.06 : 1.04, h, wide ? 1.04 : 0.06);
      if (['military', 'factory'].includes(map.kind)) for (const turn of wide ? [0, 2] : [1, 3]) {
        const [i, j] = indoors.DIRS[turn];
        const room = map.rooms.find(r => x - i >= r.x && x - i < r.x + r.w && y - j >= r.y && y - j < r.y + r.h);
        if (at(x + i, y + j) !== T.WALL) painter(upper, L, map, { x, y, turn, w: 1, h: 1 })
          .panel('unit', room ? room.type.toUpperCase() : 'EXIT', 0, 2.03, 0.514, 1.9, 0.37);
      }
      upper.box(...jamb, x + 0.5, DOOR - 0.06, y + 0.5, wide ? 1 : 1.04, 0.06, wide ? 1.04 : 1);
      continue;
    }
    if (v === T.FENCE || v === T.DOOR) bars(map, L, base, upper, x, y);
    for (let k = 0; k < 4; k++) { // quartered like the walls, so no gaps show where they meet
      const a = x + (k & 1) / 2, b = y + (k >> 1) / 2, top = lid(x, y) || 'top';
      upper.quad(...(wild(x, y) ? L.den.ceil : L.ceil), spot(a, b, top), spot(a + 0.5, b, top), spot(a + 0.5, b + 0.5, top), spot(a, b + 0.5, top));
    }
    if (L.beams && !wild(x, y) && y % 3 === 1) upper.box(...L.dark, x + 0.5, H - 0.2, y + 0.5, 1, 0.2, 0.2);
  }
}

// The second layer: catwalks with their rails (`B`, always shown), and the mezzanine, the walls round it and the roof frame (`upper`).
function decking(map, L, B, upper) {
  const { deck } = map, Y = deck.height, H = L.height, W = map.width, at = (x, y) => deck.tiles[y]?.[x] ?? T.WALL, whole = inked || plain; // drawn styles and simple quality get plates, not slats
  const steps = (x, y, i, j) => deck.stairs.some(s => indoors.DIRS[s.turn][0] === i && indoors.DIRS[s.turn][1] === j && x + i >= s.x && x + i < s.x + s.w && y + j >= s.y && y + j < s.y + s.h);
  const quarters = f => { for (const a of [0, 0.5]) for (const b of [0, 0.5]) f(a, b); }, plate = ['steel', inked ? '#ffffff' : '#c0c4c4'], steel = L.steel || L.dark, rail = L.rail || L.metal;
  deck.tiles.forEach((row, y) => row.forEach((v, x) => {
    if (v === T.WALL || v === T.FENCE) return;
    if (v !== T.BRIDGE) {
      quarters((a, b) => { for (const [h, m] of [[Y, map.surface ? L.floor : L.loft || L.floor], [H, L.ceil]]) upper.quad(...m, [x + a, h, y + b], [x + a, h, y + b + 0.5], [x + a + 0.5, h, y + b + 0.5], [x + a + 0.5, h, y + b]); });
      for (const [i, j] of indoors.DIRS) if (at(x + i, y + j) === T.WALL) for (const [y0, y1] of [[Y, 5.2], [5.2, 6.5], [6.5, H]]) for (const n of [-0.5, 0]) {
        const p = (n, h) => [x + 0.5 + i / 2 - j * n, h, y + 0.5 + j / 2 + i * n];
        upper.quad(...L.wall, p(n, y0), p(n + 0.5, y0), p(n + 0.5, y1), p(n, y1));
      }
    } else if (whole) quarters((a, b) => B.box(...plate, x + a + 0.25, Y - 0.05, y + b + 0.25, 0.5, 0.05, 0.5));
    else { for (let n = 0; n < 7; n++) B.box(...plate, x + 0.5, Y - 0.05, y + (n + 0.5) / 7, 1, 0.05, 0.09); for (const a of [0.02, 0.5]) B.box(...steel, x + a, Y - 0.15, y + 0.5, 0.06, 0.1, 1); }
    for (const [i, j] of indoors.DIRS) {
      const n = at(x + i, y + j), side = (m, out, y0, w, h, d, along = 0) => B.box(...m, x + 0.5 + i * out + Math.abs(j) * along, y0, y + 0.5 + j * out + Math.abs(i) * along, i ? d : w, h, i ? w : d);
      if (n === T.FENCE || (n === T.WALL && v === T.BRIDGE)) side(steel, 0.46, Y - 0.26, 1, 0.26, 0.08);
      if (n !== T.FENCE || steps(x, y, i, j)) continue;
      side(rail, 0.46, Y + 0.98, 1, 0.055, 0.055); side(rail, 0.46, Y + 0.52, 1, 0.04, 0.04); side(steel, 0.47, Y, 1, 0.12, 0.02);
      if ((x + y) % 2) for (const along of [-0.47, 0.47]) side(rail, 0.46, Y, 0.05, 1, 0.05, along);
    }
  }));
  for (let y = 3; y < map.height - 1; y += 4) { // roof trusses
    for (const h of [H - 1, H - 0.14]) upper.box(...steel, W / 2, h, y, W - 2, 0.12, 0.14);
    for (let x = 1; x < W - 2; x += 2) { upper.tube(...steel, [x, H - 0.94, y], [x + 1, H - 0.1, y], 0.04, 0.04); upper.tube(...steel, [x + 1, H - 0.1, y], [Math.min(x + 2, W - 1), H - 0.94, y], 0.04, 0.04); }
  }
  for (const x of [1.14, W - 1.14]) upper.box(...steel, x, 6.66, map.height / 2, 0.28, 0.24, map.height - 2); // what the crane runs on
}

const barred = (map, x, y) => indoors.doorFrame(map, x, y).kind === 'bars';
const acrossX = (map, x, y) => indoors.doorFrame(map, x, y).axis === 'x';
// Prison bars: iron, a timber lattice, or beams of light. Over a door only the part above it.
function bars(map, L, base, upper, x, y) {
  const wide = acrossX(map, x, y), door = map.tiles[y][x] === T.DOOR, H = L.height, wood = map.era === 'japan', beam = map.era === 'future';
  const put = (B, mat, tint, a, y0, w, h, d) => B.box(mat, tint, x + (wide ? a : 0.5), y0, y + (wide ? 0.5 : a), wide ? w : d, h, wide ? d : w);
  const [mat, tint] = wood ? ['timber', '#8a5c40'] : ['paint', '#54585c'], t = wood ? 0.08 : 0.045;
  for (const h of door ? [DOOR, H - 0.08] : [0, 0.95, DOOR, H - 0.08]) put(h > CUT ? upper : base, mat, tint, 0.5, h, 1, 0.07, 0.09);
  for (let n = 0; n < 6; n++) {
    const a = (n + 0.5) / 6, m = beam ? ['glow', '#ff6a4c'] : [mat, tint], w = beam ? 0.025 : t;
    if (!door) { put(base, ...m, a, 0, w, CUT, w); put(upper, ...m, a, CUT, w, DOOR - CUT, w); }
    put(upper, ...m, a, DOOR, w, H - DOOR, w);
  }
}
// One door leaf, hinged at 0 and reaching to x = 0.88.
function leaf(B, L, map, kind) {
  const h = DOOR - 0.08, w = 0.88;
  if (kind === 'secret') return B.box(...L.wall, w / 2, 0, 0, 1, DOOR, 0.3);
  if (kind === 'bars') {
    const wood = map.era === 'japan', beam = map.era === 'future', m = wood ? ['timber', '#7a5038'] : ['paint', '#4c5054'];
    for (const y of [0.03, 0.95, h - 0.07]) B.box(...m, w / 2, y, 0, w, 0.08, 0.07);
    for (let n = 0; n < 6; n++) B.box(...(beam && n % 5 ? ['glow', '#ff6a4c'] : m), 0.04 + n * (w - 0.08) / 5, 0.03, 0, n % 5 ? 0.045 : 0.08, h - 0.03, n % 5 ? 0.045 : 0.07);
    return B.box(...m, w - 0.1, 0.82, 0, 0.16, 0.2, 0.1);
  }
  const iron = ['military', 'factory'].includes(map.kind) || map.kind === 'sewer' || (map.underground && ['modern', 'fifties', 'seventies', 'nineties', 'future'].includes(indoors.period(map.era))), out = kind === 'out';
  const m = iron ? ['paint', '#6c7674'] : L.style === 'asian' ? ['paint', '#f0e6cc'] : L.style === 'future' ? ['composite', '#e4ecf4'] : L.wood, e = iron ? ['paint', '#4c5452'] : L.dark;
  B.box(...m, w / 2, 0.02, 0, w, h, 0.06);
  if (L.style === 'asian' && !iron) { for (const x of [0.03, 0.31, 0.58, w - 0.03]) B.box(...e, x, 0.02, 0, 0.05, h, 0.08); for (const y of [0.02, 0.5, 1, 1.45, h - 0.04]) B.box(...e, w / 2, y, 0, w, 0.05, 0.08); }
  else if (L.style === 'rustic' && !iron) for (const y of [0.3, 1.4]) B.box('paint', '#3c3a38', w / 2 - 0.08, y, 0, w - 0.18, 0.08, 0.09);
  else if (L.strip) B.box('glow', out ? '#7cffb0' : L.strip, w / 2, 1, 0, 0.5, 0.05, 0.075);
  else for (const y of [0.16, 1]) B.box(...e, w / 2, y, 0, 0.6, 0.66, 0.07);
  if (out && ['modern', 'nineties', 'fifties', 'seventies'].includes(indoors.period(map.era))) B.box('glow', '#d8ecf8', w / 2, 1.02, 0, 0.56, 0.62, 0.08);
  B.shape('paint', '#c8a860', shapes.ball[0], w - 0.09, 0.95, 0, 0.09, 0.09, 0.2);
}

let doors = [], shown;
// Doors swing open as you come close, away from you.
function swing(at) {
  const { THREE } = world, pose = new THREE.Object3D(), walking = !!at;
  for (const o of owned?.children || []) if (o.userData.event) o.visible = !o.userData.event.used;
  for (const { meshes, list } of doors) {
    list.forEach((d, i) => {
      const cx = d.x + 0.5, cz = d.y + 0.5, open = !walking || d.shut || d.gate && !d.gate.used ? 0 : at.open ? at.open(d.x, d.y) : at.y > 1 ? 0 : Math.max(0, Math.min(1, (1.75 - Math.hypot(at.x - cx, at.z - cz)) / 0.8));
      const side = !walking ? 1 : d.wide ? (at.z > cz ? 1 : -1) : (at.x > cx ? -1 : 1);
      pose.position.set(d.wide ? d.x + 0.06 : cx, 0, d.wide ? cz : d.y + 0.06);
      pose.rotation.y = (d.wide ? 0 : -Math.PI / 2) + side * open * 1.5;
      pose.scale.y = walking ? 1 : CUT / DOOR; // cut level with the walls when seen from above
      pose.updateMatrix();
      for (const m of meshes) m.setMatrixAt(i, pose.matrix);
    });
    for (const m of meshes) m.instanceMatrix.needsUpdate = true;
  }
}

const json = file => fetch(art + file).then(r => { if (!r.ok) throw new Error(`${file} is missing`); return r.json(); });
async function prepare(el) {
  [world, stock, goods.high, goods.low] = await Promise.all([loading ||= setup(el), stock || json('library/library.json'), goods.high || json('models/goods.json'), goods.low || json('models/goods-low.json')]);
  shapes ||= makeShapes(world.THREE);
}

const measured = new Map();
function measure(g) { // [width, height, depth] in squares
  if (!measured.has(g)) measured.set(g, [0, 1, 2].map(k => { const v = g.v.filter((_, i) => i % 3 === k); return (Math.max(...v) - Math.min(...v)) / 1000; }));
  return measured.get(g);
}
// The same thing seen from across a hall: a box in its main colour, or two for a bottle. Other long thin things keep their shape.
function crude(name) {
  const g = goods.low[name], [w, h, d] = measure(g), bottle = h > Math.max(w, d) * 2.5 && Math.min(w, d) > Math.max(w, d) * 0.6;
  if (!bottle && Math.min(w, h, d) < Math.max(w, h, d) * 0.3 || g.f.reduce((n, f) => n + f.length, 0) < 100) return g;
  const v = [], main = [g.f.reduce((a, b) => b.length > a.length ? b : a)[0]];
  for (const [wide, from, to] of bottle ? [[440, 0, 600], [180, 600, 960]] : [[440, 0, 960]]) {
    const [x, y, z, base, n] = [w * wide, h * to, d * wide, h * from, v.length / 3];
    v.push(-x, base, -z, x, base, -z, x, base, z, -x, base, z, -x, y, -z, x, y, -z, x, y, z, -x, y, z); main.push(...[4, 7, 6, 4, 6, 5, 3, 2, 6, 3, 6, 7, 2, 1, 5, 2, 5, 6, 1, 0, 4, 1, 4, 5, 0, 3, 7, 0, 7, 4].map(k => k + n));
  }
  return { v, f: [main] };
}
// One thing as triangles with flat colours. part.x: takes the copy's own tint, part.y: metal.
const cut = new Map();
function goodShape(THREE, name, set) {
  const id = set + name; if (cut.has(id)) return cut.get(id);
  const { v, f } = set === 'far' ? crude(name) : goods[set][name], n = f.reduce((sum, g) => sum + g.length - 1, 0), at = new Float32Array(n * 3), colour = new Float32Array(n * 3), part = new Float32Array(n * 2), c = new THREE.Color();
  let i = 0;
  for (const [hex, ...corners] of f) {
    c.set(hex === 'T' ? '#ffffff' : hex.replace('*', ''));
    for (const k of corners) { at.set([v[k * 3] / 1000, v[k * 3 + 1] / 1000, v[k * 3 + 2] / 1000], i * 3); colour.set([c.r, c.g, c.b], i * 3); part.set([hex === 'T' ? 1 : 0, hex[0] === '*' ? 1 : 0], i * 2); i++; }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(at, 3)); g.setAttribute('color', new THREE.BufferAttribute(colour, 3)); g.setAttribute('part', new THREE.BufferAttribute(part, 2));
  g.computeVertexNormals();
  cut.set(id, g);
  return g;
}
function goodsMaterial(THREE) {
  if (inked) return comic.material('goods');
  if (surfaces.has('goods')) return surfaces.get('goods');
  const made = lampLit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0, side: THREE.DoubleSide })), lamps = made.onBeforeCompile;
  made.onBeforeCompile = shader => {
    lamps(shader);
    shader.vertexShader = 'attribute vec2 part; attribute vec3 tint; varying float vMetal;\n' + shader.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n vColor.rgb = mix( vColor.rgb, tint, part.x ); vMetal = part.y;');
    shader.fragmentShader = 'varying float vMetal;\n' + shader.fragmentShader.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor = 0.7 * vMetal; roughnessFactor = mix( roughnessFactor, 0.36, vMetal );');
  };
  made.name = 'goods';
  surfaces.set('goods', made);
  return made;
}
// Everything on shelves and walls: one instanced mesh for each thing in each block of squares, so what is behind you
// is skipped. Blocks further off switch to simpler shapes. Phones get bigger blocks: fewer things to draw matters more there.
function lay(THREE, list = [], light, quality) {
  const groups = new Map(), pose = new THREE.Object3D(), c = new THREE.Color(), block = quality === 'low' ? 12 : 6, steps = { high: [['high', 0], ['low', 10], ['far', 20]], medium: [['low', 0], ['far', 20]], low: [['low', 0], ['far', 12]] }[quality], material = goodsMaterial(THREE);
  for (const g of list) { const id = `${g.name} ${Math.floor(g.at[0] / block)} ${Math.floor(g.at[2] / block)}`; groups.has(id) ? groups.get(id).push(g) : groups.set(id, [g]); }
  return [...groups.values()].map(same => {
    const n = same.length, data = new Float32Array(n * 9), tints = new Float32Array(n * 3), middle = [same[0].at[0], same[0].at[2]].map(v => (Math.floor(v / block) + 0.5) * block);
    const place = new THREE.InstancedBufferAttribute(new Float32Array(n * 16), 16), tint = new THREE.InstancedBufferAttribute(tints, 3);
    same.forEach((g, i) => {
      pose.position.set(g.at[0] - middle[0], g.at[1], g.at[2] - middle[1]); pose.rotation.set(g.pitch, g.yaw, g.roll, 'YXZ'); pose.scale.setScalar(g.size); pose.updateMatrix(); pose.matrix.toArray(place.array, i * 16);
      c.set(g.tint); tints.set([c.r, c.g, c.b], i * 3);
      light(g.at[0], g.at[1] + 0.1, g.at[2], 0, 0, 0, data, i * 9);
    });
    const lod = new THREE.LOD(); lod.position.set(middle[0], 0, middle[1]);
    for (const [set, from] of steps) {
      const source = goodShape(THREE, same[0].name, set), geometry = new THREE.BufferGeometry();
      for (const k in source.attributes) geometry.setAttribute(k, source.attributes[k]);
      geometry.setAttribute('tint', tint); lit(THREE, geometry, data, true);
      const mesh = Object.assign(new THREE.InstancedMesh(geometry, material, n), { instanceMatrix: place, name: same[0].name }); mesh.computeBoundingSphere();
      lod.addLevel(mesh, from);
    }
    return lod;
  });
}

// `own` replaces parts of the era's look, and sets `quality`: 'high' (the default), 'medium' (colour textures only and
// simple models) or 'low' (also fewer goods and a shorter view, for phones).
async function show(el, map, own) {
  const turn = ++latest;
  await prepare(el);
  if (turn !== latest) return;
  const art = own?.art || map.art, drawn = indoors.ARTS.indexOf(art) > 0; // anything but realistic
  if (drawn || print) await drawing();
  if (turn !== latest) return;
  if (drawn) await comic.load(art);
  if (turn !== latest) return;
  const { THREE, scene } = world, L = { ...looks.look(map.kind, map.era, map), ...own }, light = lighting(THREE, map, L), quality = ['low', 'medium'].includes(L.quality) ? L.quality : 'high', wanted = new Map(), modelled = new Map();
  const against = p => { const a = p.turn * Math.PI / 2; return map.tiles[Math.floor(p.y + p.h / 2 - Math.cos(a) * 0.8)]?.[Math.floor(p.x + p.w / 2 - Math.sin(a) * 0.8)] === T.WALL; }; // its back to a wall
  if (!drawn && map.era !== 'mainstreet') for (const p of map.props) { const m = pieces.model(p.piece, map.era, map.name, map.kind); if (m) { modelled.set(p, m[0]); wanted.set(m[0], [...(wanted.get(m[0]) || []), { ...p, model: m }]); } }
  L.quality = quality;
  if (drawn) for (const k of ['wall', 'ceil']) if (L[k][0] === 'corrugated') L[k] = ['metal', L[k][1]]; // the drawn corrugated tile is floor plate
  await world.quality(quality, false); // the town's own switch: model folder, sharpness, shared textures
  if (turn !== latest) return;
  for (const name of wanted.keys()) PROPS[name] ||= [1, 0.7];
  await Promise.all([...wanted.keys()].map(world.load));
  if (turn !== latest) return;
  // An indoor square is half a town square, so textures cover twice as many squares.
  const outdoors = { ...SCALE }, group = new THREE.Group(), leaves = [];
  const finish = (B, name) => Object.assign(B.build(), { name });
  plain = quality !== 'high'; inked = drawn; if (drawn) comic.use(art);
  try {
    for (const k in SCALE) SCALE[k] *= 1.7;
    for (const k in stock) SCALE[k] = stock[k][3];
    if (drawn) for (const k of [...Object.keys(outdoors), ...Object.keys(stock)]) SCALE[k] = comic.scale(k) || SCALE[k];
    const [base, upper, cap, deck] = [0, 0, 0, 0].map(() => builder(THREE, surface));
    shell(map, L, base, upper, cap);
    if (map.deck) decking(map, L, deck, upper);
    const deep = caverns(map), rocky = { ...L, rough: true, stone: L.den?.wall || L.stone }; // furniture in a cavern is drawn as it is in a cave
    const low = map.deck && { ...L, height: map.deck.height - 0.12 }, loft = map.deck && { ...L, height: L.height - map.deck.height }; // rooms under the mezzanine, and what stands on it
    const service = { shop: 'counter', restaurant: 'bar', office: 'reception', hotel: 'reception', library: 'reception' }[map.kind];
    const counters = map.era === 'mainstreet' && service ? map.props.filter(p => p.piece === service) : [];
    // Some lobbies have two desks with a passage between. Hang the sign over the first run.
    const left = counters[0];
    let right = left;
    for (const next of counters.slice(1)) {
      if (next.x !== right.x + right.w || next.y !== right.y) break;
      right = next;
    }
    const centre = left && (left.x + right.x + right.w) / 2;
    for (const p of map.props) {
      const bare = modelled.has(p), draw = bare ? pieces.STOCK[modelled.get(p)] : pieces.DRAW[p.piece]; if (!draw) continue;
      const type = indoors.PIECES[p.piece][2], behind = BACK[p.piece] && against(p);
      const q = painter(type === 'wall' || type === 'ceiling' ? upper : base, deep[p.y * map.width + p.x] ? rocky : lofty(map, p.x, p.y) ? low : L, map, p, behind ? BACK[p.piece] * (bare ? 0.8 : 1) : 0);
      q.first = p === left;
      // Low-hanging lamps can cover lettering from the entrance.
      q.flush = p.piece === 'lamp' && left && Math.abs(p.x + 0.5 - centre) < 2.3 && Math.abs(p.y - left.y) < 2;
      draw(q);
    }
    for (const p of map.deck?.props || []) pieces.DRAW[p.piece](painter(upper, loft, map, p, 0, map.deck.height));
    if (map.kind === 'military' && map.name === 'Military Supply Room') {
      const hall = map.rooms.find(r => r.type === 'supply room');
      if (hall) painter(upper, L, map, { x: map.width / 2, y: hall.y, w: 0, h: 0, turn: 0 })
        .panel('unit', 'FIELD SUPPLY', 0, 1.65, 0.02, 3, 0.6);
    }
    if (left) {
      // A hanging enamel sign over the serving counter. Keep the space underneath clear for walking.
      const sign = map.name === 'Movie Theater' ? 'Bijou Theater' : map.name;
      if (Object.hasOwn(shopArt.designs, sign)) {
        const x = centre, z = left.y + 0.5;
        const w = Math.min(3.5, right.x + right.w - left.x), h = w / 6;
        for (const side of [-1, 1]) upper.box(...L.dark, x + side * w * 0.36, 2.43, z, 0.035, L.height - 2.43, 0.035);
        upper.box(...L.dark, x, 2.54 - h, z, w + 0.06, h + 0.04, 0.09);
        const board = painter(upper, L, map, { x, y: z, w: 0, h: 0, turn: 0 });
        board.panel('board', sign, 0, 2.56 - h, 0.05, w, h);
      }
      const keeper = map.spots.find(s => s.type === 'keeper');
      if (L.keepers && keeper) pieces.keeper(painter(base, L, map, { ...keeper, w: 1, h: 1, turn: 0 }));
    }
    group.add(...[[base, 'base'], [upper, 'upper'], ...(map.deck ? [[deck, 'deck']] : [])].map(([B, name]) => { const g = bake(THREE, finish(B, name), light), things = lay(THREE, B.goods, light, quality); if (things.length) g.add(...things); return g; }), finish(cap, 'cap'));

    // Keep each pickup and pressure plate separate so it can disappear without rebuilding.
    for (const event of map.events || []) {
      if (event.used || !['key', 'trap', 'lock'].includes(event.type)) continue;
      const B = builder(THREE, surface), x = event.x + .5, z = event.y + .5;
      if (event.type === 'trap') {
        B.box('paint', '#493736', x, .01, z, .78, .04, .78);
        for (const dx of [-.26, 0, .26]) B.box('glow', '#f95b37', x + dx, .05, z, .06, .01, .53);
      } else if (event.type === 'key') {
        B.shape('glow', '#ffd343', shapes.ring[0], x - .18, .62, z, .27, .27, .27);
        B.box('glow', '#ffd343', x + .13, .59, z, .4, .06, .07);
        for (const dx of [.15, .28]) B.box('glow', '#ffd343', x + dx, .5, z, .05, .1, .07);
      } else {
        const wide = indoors.doorFrame(map, event.x, event.y).axis === 'x';
        B.box('glow', '#ff8536', x, .85, z, wide ? .32 : .13, .22, wide ? .13 : .32);
      }
      const marker = bake(THREE, finish(B, event.type), light);
      marker.userData.event = event;
      group.add(marker);
    }

    // Door leaves, one shape per kind.
    const kinds = {};
    map.tiles.forEach((row, y) => row.forEach((v, x) => {
      if (v !== T.DOOR) return;
      const { kind, axis } = indoors.doorFrame(map, x, y);
      const gate = map.events?.find(e => e.x === x && e.y === y && ['lock', 'secret'].includes(e.type));
      (kinds[gate?.type === 'secret' ? 'secret' : kind] ||= []).push({ x, y, gate, wide: axis === 'x', shut: kind === 'out' });
    }));
    for (const [kind, list] of Object.entries(kinds)) {
      const B = builder(THREE, surface);
      leaf(B, L, map, kind);
      const data = new Float32Array(list.length * 9);
      list.forEach((d, i) => { // lit from its brighter side
        const [i1, j1] = d.wide ? [0, 1] : [1, 0], a = [], b = [];
        light(d.x + 0.5 + i1 * 0.6, 1, d.y + 0.5 + j1 * 0.6, 0, 0, 0, a, 0); light(d.x + 0.5 - i1 * 0.6, 1, d.y + 0.5 - j1 * 0.6, 0, 0, 0, b, 0);
        data.set(a[0] + a[3] > b[0] + b[3] ? a : b, i * 9);
      });
      const meshes = finish(B).children.map(m => {
        lit(THREE, m.geometry, data, true);
        return Object.assign(new THREE.InstancedMesh(m.geometry, m.material, list.length), { frustumCulled: false });
      });
      leaves.push({ meshes, list });
      group.add(...meshes);
    }
  } finally { for (const k in SCALE) if (!(k in outdoors)) delete SCALE[k]; Object.assign(SCALE, outdoors); }

  // The models: one instanced mesh each.
  const pose = new THREE.Object3D();
  for (const [name, list] of wanted) {
    const source = world.models[name], geometry = new THREE.BufferGeometry(), data = new Float32Array(list.length * 9), id = `model ${name} ${plain} ${mine[name] ?? ""}`;
    if (!surfaces.has(id)) surfaces.set(id, lampLit(source.material.clone()));
    geometry.index = source.geometry.index;
    for (const k in source.geometry.attributes) geometry.setAttribute(k, source.geometry.attributes[k]);
    lit(THREE, geometry, data, true);
    const mesh = new THREE.InstancedMesh(geometry, surfaces.get(id), list.length);
    list.forEach((p, i) => {
      const [, w, tall = 1, deep = 1] = p.model, a = p.turn * Math.PI / 2, back = BACK[p.piece] && against(p) ? BACK[p.piece] * 0.8 : 0;
      const x = p.x + p.w / 2 - Math.sin(a) * back, z = p.y + p.h / 2 - Math.cos(a) * back;
      pose.position.set(x, 0, z); pose.rotation.y = a; pose.scale.set(w, w * tall, w * deep); pose.updateMatrix();
      mesh.setMatrixAt(i, pose.matrix);
      light(x + Math.sin(a) * 0.4, 0.8, z + Math.cos(a) * 0.4, 0, 0, 0, data, i * 9);
    });
    group.add(mesh);
  }
  const waiting = new Set();
  group.traverse(o => { if (pending.has(o.material)) waiting.add(pending.get(o.material)); });
  if (drawn) waiting.add(comic.ready());
  const discard = () => group.traverse(o => { if (o.isMesh) o.geometry.dispose(); o.dispose?.(); });
  try { await Promise.all(waiting); }
  catch (error) {
    discard();
    if (turn === latest) throw error;
    return;
  }
  if (turn !== latest) return discard(); // a newer interior was asked for meanwhile

  if (world.group) scene.remove(world.group);
  owned?.traverse(o => { if (o.isMesh) o.geometry.dispose(); o.dispose?.(); });
  owned = group;
  doors = leaves;
  world.group = group;
  scene.add(group);
  world.comic = false; // the town's own comic era has another pass
  if (drawn) comic.enter(group, map, quality, art); else comic?.leave();
  scene.background = new THREE.Color('#0c0d10');
  scene.environment = environment(THREE, world.renderer, '#c8ccd4', '#a8a8a8');
  scene.environmentIntensity = 1.2;
  world.sun.castShadow = false;
  world.sun.intensity = world.hemi.intensity = 0; // all light comes from the lamps

  const size = `${map.width}x${map.height}`;
  if (world.size !== size) { // reframe only when the map changes size, as the town does
    world.size = size;
    const { camera, controls } = world, tilt = 1.02, fit = Math.tan(22.5 * Math.PI / 180);
    const far = Math.max(map.height * Math.sin(tilt) / 2 / fit, map.width / 2 / fit / camera.aspect) * 1.12 + 2;
    controls.target.set(map.width / 2, 0, map.height / 2);
    camera.position.set(map.width / 2, far * Math.sin(tilt), map.height / 2 + far * Math.cos(tilt));
    controls.maxDistance = 200;
    controls.update();
  }
  shown = { map, L, light, print: () => exposure(light, map, L) };
  comic?.print(print, shown.print);
  stage(null);
  if (print && !comic) await noir(print); // asked for while this was being built
}

// The light at chest height over every open square. A geometric mean, so a few bright lamps do not speak for a dark dungeon.
function average(light, map) {
  const sum = [0, 0, 0], one = []; let n = 0;
  map.tiles.forEach((row, y) => row.forEach((v, x) => { if (v === T.WALL) return; light(x + 0.5, 0.9, y + 0.5, 0, 1, 0, one, 0); n++; for (let k = 0; k < 3; k++) sum[k] += Math.log(one[k] + one[k + 3] * 0.6 + 0.001); }));
  return sum.map(v => Math.exp(v / n));
}
// The average colour of a surface, from its picture and tint, in linear light.
function colourOf([name, tint, other]) {
  const { THREE } = world, c = Object.assign(document.createElement('canvas'), { width: 8, height: 8 }).getContext('2d', { willReadFrequently: true }), one = new THREE.Color(), sum = new THREE.Color(0, 0, 0);
  const check = name === 'checker', picture = getSurface(check ? 'marble' : name).map?.image, tints = new THREE.Color(tint); // a checker is marble in two colours
  if (check) tints.lerp(new THREE.Color(other), 0.5);
  c.fillStyle = '#fff'; c.fillRect(0, 0, 8, 8); c.imageSmoothingQuality = 'high'; if (picture) c.drawImage(picture, 0, 0, 8, 8);
  const px = c.getImageData(0, 0, 8, 8).data;
  for (let i = 0; i < px.length; i += 4) sum.add(one.setRGB(px[i] / 255, px[i + 1] / 255, px[i + 2] / 255, THREE.SRGBColorSpace));
  return sum.multiplyScalar(1 / 64).multiply(tints).toArray();
}
// What noir needs to know to print this level: its light, times how pale it is. Dark stone needs more of it than white plaster, but underground stays in the dark.
function exposure(light, map, L) {
  const lamps = average(light, map); if (inked) return { lamps, wall: [1, 1, 1] };
  const wall = colourOf(L.wall), floor = colourOf(L.floor), pale = [0.2126, 0.7152, 0.0722].reduce((n, k, i) => n + k * (wall[i] + floor[i]) / 2, 0);
  return { lamps: lamps.map(v => v * pale ** 0.6 * (map.underground ? 1.45 : 1)), wall };
}
// Prints the picture in black, white and a few inks, as the town's Noir overlay does. `style` comes from the town's
// noir.options; nothing turns it off. Works before or after `show`, and never rebuilds the level.
async function noir(style) {
  print = style || null;
  if (!shown || (!print && !comic)) return;
  await drawing(); if (comic && shown) { comic.print(print, shown.print); world.draw(); }
}

// Overhead cutaway (no `at`), or inside with the ceiling on.
function stage(at) {
  for (const g of world.group.children) if (g.name === 'upper') g.visible = !!at; else if (g.name === 'cap') g.visible = !at;
  world.scene.fog.color.set('#0c0d10');
  world.scene.fog.near = at && shown.map.underground ? 8 : 400; world.scene.fog.far = at && shown.map.underground ? (shown.L.quality === 'low' ? 24 : 34) : 900;
  world.camera.far = at ? world.scene.fog.far + 1 : 2000; world.camera.updateProjectionMatrix(); // nothing past the fog is drawn
  swing(at);
  world.draw();
}

// Save the host's scene once, across any number of interior floor changes.
let host, owned;
function remember() {
  if (host) return;
  const { scene, sun, hemi, camera, controls, renderer, size, group, comic } = world;
  host = { group, size, comic, background: scene.background, environment: scene.environment,
    intensity: scene.environmentIntensity, fog: scene.fog.clone(), sun: sun.intensity, hemi: hemi.intensity,
    cast: sun.castShadow, shadows: renderer.shadowMap.enabled, shadowSize: sun.shadow.mapSize.clone(),
    ratio: renderer.getPixelRatio(), camera: camera.clone(), target: controls.target.clone(),
    enabled: controls.enabled, max: controls.maxDistance };
}

function dispose() {
  latest++;
  print = null;
  indoors.stopWalk?.();
  if (owned) {
    indoors.clearMarkers?.();
    owned.removeFromParent();
    owned.traverse(o => { if (o.isMesh) o.geometry.dispose(); o.dispose?.(); });
  }
  comic?.dispose();
  comic = coming = shown = owned = null;
  doors = [];
  for (const [name, m] of surfaces) {
    if (Object.hasOwn(stock, m.name) || name.startsWith('sign:')) {
      for (const t of new Set([m.map, m.normalMap, m.aoMap, m.emissiveMap])) t?.dispose();
    }
    m.dispose();
  }
  surfaces.clear();
  if (!host) return;
  const { scene, sun, hemi, camera, controls, renderer } = world;
  const h = host;
  host = null;
  world.group = h.group; world.size = h.size; world.comic = h.comic;
  if (h.group) scene.add(h.group);
  scene.background = h.background; scene.environment = h.environment;
  scene.environmentIntensity = h.intensity;
  scene.fog.color.copy(h.fog.color); scene.fog.near = h.fog.near; scene.fog.far = h.fog.far;
  sun.intensity = h.sun; hemi.intensity = h.hemi; sun.castShadow = h.cast;
  renderer.shadowMap.enabled = h.shadows; sun.shadow.mapSize.copy(h.shadowSize);
  renderer.setPixelRatio(h.ratio);
  camera.copy(h.camera, false); controls.target.copy(h.target);
  controls.enabled = h.enabled; controls.maxDistance = h.max;
  controls.update();
  world.draw();
}

shownNow = () => shown;
// The room is let go of, and the street stays. `dispose` would put a street of its own back over it.
Object.assign(window.indoors, { show, stage, swing, noir, dispose, LIGHTS, leave: () => { comic?.leave(); comic?.print(null); shown = owned = null; doors = []; } });
})();

return { setup: async el => world = await (loading ||= setup(el)), show3d, show: indoors.show, stage: indoors.stage, swing: indoors.swing, shown: () => shownNow(), sky, environment, look: looks.look, freeStreet: () => world.paint.free(), freeRoom: indoors.leave,
  noir: ({ name, accent, dots, grain }) => indoors.noir(world.noir = name && noir.options(name, accent, dots, grain)), lightning: on => world.storm?.setActive(on), artOf, tilesOf, ground: town => swapsOf(town)[landOf(town).dry ? 'dirt' : 'grass'], landOf };
}
