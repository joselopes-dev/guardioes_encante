import * as THREE from 'three';
import { CobraGrandeState } from '../types/game';
import { ProceduralTextureSet } from './textures';

export const RIVER_WATER_Y = 0.0;

/**
 * Deterministic Chapter II riverbed + banks terrain height function.
 * West bank (x < -5.5): São Miguel das Águas village & palafitas.
 * Center channel (-4.5 .. 12.5): Rio das Almas, Igarapé dos Esquecidos (NE), Submerged Ruins (SE).
 * East bank (x > 13.5): Coronel Firmino's rubber camp & trail.
 */
export function riverGroundHeightAt(x: number, z: number): number {
  const micro =
    Math.sin(x * 0.11) * Math.cos(z * 0.09) * 0.14 +
    Math.sin(x * 0.25 + z * 0.2) * 0.05;

  // River main channel centerline meanders gently along z
  const riverCenter = 2.5 + Math.sin(z * 0.07) * 2.2;
  const distToRiver = Math.abs(x - riverCenter);

  // Northeast Igarapé fork (z < -8, x around 5..14)
  const igarapeCenter = 9.5 + (-z - 8) * 0.25;
  const inIgarapeZ = z < -7;
  const distToIgarape = inIgarapeZ ? Math.abs(x - igarapeCenter) : 99;

  // Southeast deep submerged basin (z > 10, x around 4..10)
  const basinDist = Math.hypot(x - 6.8, z - 16.5);
  const basinDip = basinDist < 7.5 ? -0.95 * Math.cos((basinDist / 7.5) * (Math.PI / 2)) : 0;

  // Main channel depression
  let channelDip = 0;
  if (distToRiver < 10.5) {
    channelDip = -1.75 * Math.cos((distToRiver / 10.5) * (Math.PI / 2));
  }
  let igarapeDip = 0;
  if (distToIgarape < 4.5 && z < -6.5) {
    igarapeDip = -1.25 * Math.cos((distToIgarape / 4.5) * (Math.PI / 2));
  }

  // Natural elevation on West Village & East Rubber Camp
  const westRise = x < -6.5 ? Math.min(1.45, (-6.5 - x) * 0.12) : 0;
  const eastRise = x > 13.5 ? Math.min(1.55, (x - 13.5) * 0.14) : 0;

  return Math.min(channelDip, igarapeDip) + basinDip + westRise + eastRise + micro;
}

export function buildWoodenPier(tex: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();

  const woodMat = new THREE.MeshStandardMaterial({
    map: tex.barkMap,
    roughness: 0.9,
    color: 0x76583c,
  });
  const plankMat = new THREE.MeshStandardMaterial({
    map: tex.barkMap,
    roughness: 0.86,
    color: 0x8d6c4b,
  });

  // Main deck extending out over water from x = -9.5 to x = -4.0 at y = 0.58
  const deck = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.14, 2.3), plankMat);
  deck.position.set(0, 0.58, 0);
  deck.castShadow = true;
  deck.receiveShadow = true;
  g.add(deck);

  // Plank cross-slats for visual richness
  for (let i = -2.5; i <= 2.5; i += 0.48) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.04, 2.34), plankMat);
    slat.position.set(i, 0.66, 0);
    slat.receiveShadow = true;
    g.add(slat);
  }

  // Deep pilings reaching down to riverbed
  const postCoords: [number, number][] = [
    [-2.4, -0.95],
    [-2.4, 0.95],
    [0, -0.95],
    [0, 0.95],
    [2.45, -0.95],
    [2.45, 0.95],
  ];
  postCoords.forEach(([px, pz], idx) => {
    const height = idx >= 4 ? 2.8 : 2.5;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, height, 8), woodMat);
    post.position.set(px, 0.65 - height * 0.38, pz);
    post.castShadow = true;
    g.add(post);
  });

  // Lantern post on the pier head
  const lampPost = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.5, 7), woodMat);
  lampPost.position.set(2.45, 1.4, -0.95);
  g.add(lampPost);

  const lanternGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.07, 0.22, 8),
    new THREE.MeshStandardMaterial({
      color: 0xffd07a,
      emissive: 0xffa638,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    })
  );
  lanternGlass.position.set(2.45, 2.02, -0.95);
  g.add(lanternGlass);

  return g;
}

export function buildStiltHouse(
  tex: ProceduralTextureSet,
  damaged = false
): THREE.Group {
  const g = new THREE.Group();

  const logMat = new THREE.MeshStandardMaterial({
    map: tex.barkMap,
    roughness: 0.92,
    color: 0x62472f,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    map: tex.barkMap,
    roughness: 0.88,
    color: 0x856444,
  });
  const thatchMat = new THREE.MeshStandardMaterial({
    map: tex.thatchMap,
    roughness: 0.95,
    color: 0x87744c,
  });

  const deckY = 1.25;

  // Stilts extending well below ground/mud
  const corners: [number, number][] = [
    [-2.0, -1.7],
    [2.0, -1.7],
    [-2.0, 1.7],
    [2.0, 1.7],
    [0, -1.7],
    [0, 1.7],
  ];
  corners.forEach(([cx, cz]) => {
    const stilt = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 3.0, 8), logMat);
    stilt.position.set(cx, deckY - 1.35, cz);
    stilt.castShadow = true;
    g.add(stilt);
  });

  // Diagonal timber brace
  const brace = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.2, 0.1), logMat);
  brace.position.set(-1.1, deckY - 0.7, 1.7);
  brace.rotation.z = 0.65;
  g.add(brace);

  // Raised wooden platform deck + front porch
  const floor = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.16, 4.1), wallMat);
  floor.position.set(0, deckY, 0.2);
  floor.castShadow = true;
  floor.receiveShadow = true;
  g.add(floor);

  // Cabin walls
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(4.1, 2.1, 0.14), wallMat);
  backWall.position.set(0, deckY + 1.12, -1.6);
  backWall.castShadow = true;
  g.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.1, 3.0), wallMat);
  leftWall.position.set(-1.98, deckY + 1.12, -0.1);
  leftWall.castShadow = true;
  g.add(leftWall);

  const rightWall = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, damaged ? 1.45 : 2.1, 3.0),
    wallMat
  );
  rightWall.position.set(1.98, deckY + (damaged ? 0.8 : 1.12), -0.1);
  rightWall.castShadow = true;
  g.add(rightWall);

  // Pitched palm-thatch roof (slightly tilted if flood-damaged)
  const roofL = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.16, 4.5), thatchMat);
  roofL.position.set(-1.15, deckY + 2.65, 0.15);
  roofL.rotation.z = 0.46;
  roofL.castShadow = true;
  g.add(roofL);

  const roofR = new THREE.Mesh(
    new THREE.BoxGeometry(damaged ? 2.1 : 2.75, 0.16, 4.5),
    thatchMat
  );
  roofR.position.set(damaged ? 1.05 : 1.15, deckY + (damaged ? 2.52 : 2.65), 0.15);
  roofR.rotation.z = damaged ? -0.58 : -0.46;
  roofR.castShadow = true;
  g.add(roofR);

  // Porch railing
  const rail = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.08, 0.08), logMat);
  rail.position.set(-0.4, deckY + 0.82, 2.12);
  g.add(rail);

  return g;
}

export interface CanoeModelRig {
  group: THREE.Group;
  paddleGroup: THREE.Group;
  bowLight: THREE.PointLight;
  updateRowing: (speed: number, elapsed: number, turnRate: number) => void;
}

export function buildCanoeModel(tex: ProceduralTextureSet): CanoeModelRig {
  const group = new THREE.Group();

  const hullMat = new THREE.MeshStandardMaterial({
    map: tex.barkMap,
    roughness: 0.72,
    color: 0x5c3c24,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    map: tex.barkMap,
    roughness: 0.8,
    color: 0x8a6441,
  });

  // Tapered dugout hull built via lathe-like scaled cylinder segments + prow/stern cones
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.56, 3.2, 12, 1, false), hullMat);
  body.rotation.x = Math.PI / 2;
  body.scale.set(1.05, 1, 0.55);
  body.position.y = 0.12;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Inner dark deck floor
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(0.86, 0.06, 2.9),
    new THREE.MeshStandardMaterial({ color: 0x322014, roughness: 0.9 })
  );
  floor.position.set(0, 0.18, 0);
  group.add(floor);

  // Prow (+Z) and Stern (-Z) tapered noses
  const prow = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.35, 10), hullMat);
  prow.rotation.x = Math.PI / 2;
  prow.scale.set(0.95, 1, 0.54);
  prow.position.set(0, 0.2, 2.18);
  prow.castShadow = true;
  group.add(prow);

  const stern = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.25, 10), hullMat);
  stern.rotation.x = -Math.PI / 2;
  stern.scale.set(0.95, 1, 0.54);
  stern.position.set(0, 0.19, -2.1);
  stern.castShadow = true;
  group.add(stern);

  // Wooden benches
  [-0.75, 0.55].forEach((bz) => {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.06, 0.34), trimMat);
    bench.position.set(0, 0.32, bz);
    group.add(bench);
  });

  // Bow lantern
  const hook = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.48, 6), trimMat);
  hook.position.set(0, 0.45, 2.05);
  group.add(hook);

  const flame = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 8, 8),
    new THREE.MeshStandardMaterial({
      color: 0xffd584,
      emissive: 0xff9f32,
      emissiveIntensity: 1.8,
    })
  );
  flame.position.set(0, 0.65, 2.05);
  group.add(flame);

  const bowLight = new THREE.PointLight(0xffb454, 1.6, 11, 1.8);
  bowLight.position.set(0, 0.72, 2.1);
  group.add(bowLight);

  // Animated Itaúba Paddle
  const paddleGroup = new THREE.Group();
  paddleGroup.position.set(0.66, 0.44, -0.15);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 1.45, 7), trimMat);
  shaft.rotation.z = 0.38;
  paddleGroup.add(shaft);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.52, 0.03), hullMat);
  blade.position.set(0.26, -0.68, 0);
  blade.rotation.z = 0.38;
  paddleGroup.add(blade);
  group.add(paddleGroup);

  const updateRowing = (speed: number, elapsed: number, turnRate: number) => {
    // Gentle hull bob & roll
    group.position.y = RIVER_WATER_Y + Math.sin(elapsed * 2.1) * 0.035;
    group.rotation.z = Math.sin(elapsed * 1.5) * 0.025 - turnRate * 0.08;
    group.rotation.x = Math.cos(elapsed * 1.9) * 0.018 - Math.min(0.05, speed * 0.008);

    if (speed > 0.25) {
      const stroke = Math.sin(elapsed * 6.0);
      paddleGroup.rotation.x = stroke * 0.62;
      paddleGroup.rotation.z = Math.cos(elapsed * 6.0) * 0.18;
    } else {
      paddleGroup.rotation.x *= 0.9;
      paddleGroup.rotation.z *= 0.9;
    }
  };

  return { group, paddleGroup, bowLight, updateRowing };
}

export function buildRubberCampProps(tex: ProceduralTextureSet): {
  campGroup: THREE.Group;
  dynamiteFuseMesh: THREE.Mesh;
} {
  const campGroup = new THREE.Group();

  const canvasMat = new THREE.MeshStandardMaterial({
    map: tex.thatchMap,
    color: 0xa6987c,
    roughness: 0.92,
    side: THREE.DoubleSide,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    map: tex.barkMap,
    color: 0x5c422c,
    roughness: 0.88,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x3b4042,
    metalness: 0.72,
    roughness: 0.42,
  });

  // Main foreman tent at (21.5, 13.0) local offsets
  const tent = new THREE.Mesh(new THREE.ConeGeometry(2.6, 2.35, 4), canvasMat);
  tent.rotation.y = Math.PI / 4;
  tent.position.set(21.8, riverGroundHeightAt(21.8, 13.2) + 1.18, 13.2);
  tent.castShadow = true;
  tent.receiveShadow = true;
  campGroup.add(tent);

  // Worker holding post near (22.2, 6.4)
  const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 2.0, 8), woodMat);
  stake.position.set(22.2, riverGroundHeightAt(22.2, 6.4) + 1.0, 6.4);
  stake.castShadow = true;
  campGroup.add(stake);

  // Rubber casks / barrels
  [
    [18.2, 9.5],
    [19.1, 10.1],
    [24.6, 11.4],
  ].forEach(([bx, bz]) => {
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.95, 12), woodMat);
    barrel.position.set(bx, riverGroundHeightAt(bx, bz) + 0.47, bz);
    barrel.castShadow = true;
    campGroup.add(barrel);

    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.025, 6, 16), metalMat);
    hoop.rotation.x = Math.PI / 2;
    hoop.position.set(bx, riverGroundHeightAt(bx, bz) + 0.75, bz);
    campGroup.add(hoop);
  });

  // Document table & sabotage explosive crate near (24.0, 12.8)
  const tableY = riverGroundHeightAt(24.0, 12.8);
  const table = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.78, 0.9), woodMat);
  table.position.set(24.0, tableY + 0.39, 12.8);
  table.castShadow = true;
  campGroup.add(table);

  const paper = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.04, 0.4),
    new THREE.MeshStandardMaterial({ color: 0xe3d6b8, roughness: 0.9 })
  );
  paper.position.set(23.85, tableY + 0.8, 12.8);
  campGroup.add(paper);

  const dynCrate = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 0.55, 0.65),
    new THREE.MeshStandardMaterial({ color: 0x732722, roughness: 0.8 })
  );
  dynCrate.position.set(24.9, riverGroundHeightAt(24.9, 13.5) + 0.27, 13.5);
  dynCrate.castShadow = true;
  campGroup.add(dynCrate);

  const dynamiteFuseMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 8, 8),
    new THREE.MeshStandardMaterial({
      color: 0xff6a3a,
      emissive: 0xff4514,
      emissiveIntensity: 2.0,
    })
  );
  dynamiteFuseMesh.position.set(24.9, riverGroundHeightAt(24.9, 13.5) + 0.62, 13.5);
  campGroup.add(dynamiteFuseMesh);

  return { campGroup, dynamiteFuseMesh };
}

export function buildSubmergedRuins(): {
  group: THREE.Group;
  glyphGlows: THREE.Mesh[];
} {
  const group = new THREE.Group();
  const glyphGlows: THREE.Mesh[] = [];

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x3b4843,
    roughness: 0.92,
  });

  const positions: [number, number, number][] = [
    [6.2, 17.2, 1.85],
    [8.2, 16.4, 1.45],
    [5.4, 18.6, 1.55],
  ];

  positions.forEach(([sx, sz, h], idx) => {
    const gy = riverGroundHeightAt(sx, sz);
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.48, h, 6),
      stoneMat
    );
    pillar.position.set(sx, gy + h * 0.45, sz);
    pillar.rotation.set((idx - 1) * 0.14, idx * 0.8, (idx - 1) * 0.12);
    pillar.castShadow = true;
    group.add(pillar);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.38, 0.04, 6, 16),
      new THREE.MeshStandardMaterial({
        color: 0x62d9b8,
        emissive: 0x3fb896,
        emissiveIntensity: 1.2,
      })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(sx, RIVER_WATER_Y - 0.18, sz);
    group.add(ring);
    glyphGlows.push(ring);
  });

  return { group, glyphGlows };
}

export function buildAquaticFloraAndFish(): THREE.Group {
  const group = new THREE.Group();

  const padMat = new THREE.MeshStandardMaterial({
    color: 0x355c39,
    roughness: 0.78,
  });
  const padLocations: [number, number, number][] = [
    [-3.2, 5.2, 0.65],
    [-2.4, 6.4, 0.48],
    [8.6, -15.5, 0.72],
    [10.2, -17.2, 0.58],
    [9.4, -19.2, 0.68],
    [1.8, -11.5, 0.55],
    [5.2, 14.5, 0.62],
  ];

  padLocations.forEach(([lx, lz, radius]) => {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 0.94, 0.05, 14), padMat);
    pad.position.set(lx, RIVER_WATER_Y + 0.02, lz);
    pad.receiveShadow = true;
    group.add(pad);
  });

  // Dead fish along muddy bank near (-7.2, 10.6) for Mission 1 environmental storytelling
  const fishMat = new THREE.MeshStandardMaterial({
    color: 0x9aa49e,
    roughness: 0.55,
  });
  [
    [-6.6, 10.2, 0.4],
    [-7.1, 10.9, -0.7],
    [-6.3, 11.4, 1.1],
    [-7.8, 9.8, 0.2],
  ].forEach(([fx, fz, rot]) => {
    const fish = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.34, 6), fishMat);
    fish.rotation.z = Math.PI / 2;
    fish.rotation.y = rot;
    fish.position.set(fx, Math.max(RIVER_WATER_Y + 0.02, riverGroundHeightAt(fx, fz) + 0.05), fz);
    group.add(fish);
  });

  // Child's woven cloth near (-7.2, 10.6)
  const cloth = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.04, 0.34),
    new THREE.MeshStandardMaterial({ color: 0xb84c3c, roughness: 0.92 })
  );
  cloth.position.set(-7.2, Math.max(0.06, riverGroundHeightAt(-7.2, 10.6) + 0.05), 10.6);
  cloth.rotation.y = 0.45;
  group.add(cloth);

  return group;
}

export type NpcRole = 'anselmo' | 'maira' | 'firmino' | 'capataz' | 'trabalhador';

export interface NpcRig {
  group: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  headGroup: THREE.Group;
  updateAnimation: (moving: boolean, elapsed: number, freed?: boolean) => void;
}

function makeNpcFaceTexture(skinHex: string, beard = false, markings = false): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = skinHex;
  ctx.fillRect(0, 0, 256, 256);

  // Face features centered at u=0.25 => x=64 (SphereGeometry +Z forward)
  const cx = 64;
  ctx.fillStyle = '#1b1613';
  ctx.beginPath();
  ctx.ellipse(cx - 10, 118, 3.6, 2.4, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + 10, 118, 3.6, 2.4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eyebrows
  ctx.strokeStyle = '#1d1610';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(cx - 16, 110);
  ctx.lineTo(cx - 5, 109);
  ctx.moveTo(cx + 5, 109);
  ctx.lineTo(cx + 16, 110);
  ctx.stroke();

  // Mouth
  ctx.strokeStyle = '#5c2d23';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 7, 146);
  ctx.lineTo(cx + 7, 146);
  ctx.stroke();

  if (beard) {
    ctx.fillStyle = 'rgba(42, 34, 28, 0.72)';
    ctx.fillRect(cx - 18, 138, 36, 26);
  }
  if (markings) {
    ctx.strokeStyle = 'rgba(26, 24, 22, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 22, 128);
    ctx.lineTo(cx - 13, 131);
    ctx.moveTo(cx + 13, 131);
    ctx.lineTo(cx + 22, 128);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildNpcHumanoid(role: NpcRole): NpcRig {
  const group = new THREE.Group();

  const palette: Record<
    NpcRole,
    { skin: string; shirt: number; pants: number; hat?: number; beard?: boolean; markings?: boolean }
  > = {
    anselmo: { skin: '#9d6a47', shirt: 0xc2b294, pants: 0x3b332b, hat: 0xa6895b, beard: true },
    maira: { skin: '#945d3b', shirt: 0x7d3a2c, pants: 0x453528, markings: true },
    firmino: { skin: '#c99c7c', shirt: 0xd9d2c3, pants: 0x3e3a35, hat: 0xebe3d0, beard: true },
    capataz: { skin: '#a37151', shirt: 0x5c5342, pants: 0x2f2b25, hat: 0x4a3d2d },
    trabalhador: { skin: '#8d5d3e', shirt: 0x877b68, pants: 0x38342e },
  };
  const cfg = palette[role];

  const skinMat = new THREE.MeshStandardMaterial({ color: cfg.skin, roughness: 0.72 });
  const faceMat = new THREE.MeshStandardMaterial({
    map: makeNpcFaceTexture(cfg.skin, cfg.beard, cfg.markings),
    roughness: 0.68,
  });
  const shirtMat = new THREE.MeshStandardMaterial({ color: cfg.shirt, roughness: 0.86 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: cfg.pants, roughness: 0.88 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x2b2017, roughness: 0.78 });

  // Torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.56, 12), shirtMat);
  torso.position.y = 1.14;
  torso.scale.set(1.18, 1, 0.78);
  torso.castShadow = true;
  group.add(torso);

  // Pelvis
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.2, 10), pantsMat);
  pelvis.position.y = 0.82;
  pelvis.scale.set(1.12, 1, 0.8);
  group.add(pelvis);

  // Legs (feet bottom at y = 0.0)
  const makeLeg = (xOff: number) => {
    const legG = new THREE.Group();
    legG.position.set(xOff, 0.78, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.062, 0.42, 10), pantsMat);
    thigh.position.y = -0.21;
    thigh.castShadow = true;
    legG.add(thigh);
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.048, 0.36, 10), pantsMat);
    shin.position.y = -0.56;
    legG.add(shin);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.07, 0.2), bootMat);
    foot.position.set(0, -0.745, 0.04);
    legG.add(foot);
    return legG;
  };
  const leftLeg = makeLeg(-0.1);
  const rightLeg = makeLeg(0.1);
  group.add(leftLeg, rightLeg);

  // Arms
  const makeArm = (xOff: number) => {
    const armG = new THREE.Group();
    armG.position.set(xOff, 1.36, 0);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.048, 0.32, 8), shirtMat);
    upper.position.y = -0.15;
    upper.castShadow = true;
    armG.add(upper);
    const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.038, 0.28, 8), skinMat);
    fore.position.y = -0.42;
    armG.add(fore);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), skinMat);
    hand.position.y = -0.57;
    armG.add(hand);
    return armG;
  };
  const leftArm = makeArm(-0.23);
  const rightArm = makeArm(0.23);
  group.add(leftArm, rightArm);

  // Head
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.56, 0);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.14, 8), skinMat);
  neck.position.y = -0.1;
  headGroup.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 14), faceMat);
  head.scale.set(0.92, 1.08, 0.96);
  head.castShadow = true;
  headGroup.add(head);

  if (cfg.hat !== undefined) {
    const hatMat = new THREE.MeshStandardMaterial({ color: cfg.hat, roughness: 0.85 });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.29, 0.03, 14), hatMat);
    brim.position.y = 0.09;
    headGroup.add(brim);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.13, 12), hatMat);
    crown.position.y = 0.16;
    headGroup.add(crown);
  } else {
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.142, 12, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
      new THREE.MeshStandardMaterial({ color: 0x1a1512, roughness: 0.88 })
    );
    hair.position.set(0, 0.02, -0.02);
    headGroup.add(hair);
  }
  group.add(headGroup);

  // Role-specific props
  if (role === 'maira') {
    const staff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.02, 1.45, 7),
      new THREE.MeshStandardMaterial({ color: 0x4f3620, roughness: 0.85 })
    );
    staff.position.set(0, -0.35, 0.18);
    staff.rotation.x = 0.16;
    rightArm.add(staff);
  } else if (role === 'capataz') {
    const club = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.55, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x626b70, metalness: 0.65, roughness: 0.4 })
    );
    club.position.set(0, -0.58, 0.14);
    club.rotation.x = Math.PI * 0.35;
    rightArm.add(club);
  }

  const updateAnimation = (moving: boolean, elapsed: number, freed = false) => {
    if (role === 'trabalhador' && !freed) {
      // Bound kneeling posture using local offsets so group.position.y stays grounded on terrain
      const crouchDrop = -0.34;
      torso.position.y = 1.14 + crouchDrop;
      pelvis.position.y = 0.82 + crouchDrop;
      headGroup.position.y = 1.56 + crouchDrop;
      leftArm.position.y = 1.36 + crouchDrop;
      rightArm.position.y = 1.36 + crouchDrop;
      leftLeg.position.y = 0.78 + crouchDrop;
      rightLeg.position.y = 0.78 + crouchDrop;
      leftLeg.rotation.x = 1.15;
      rightLeg.rotation.x = 1.15;
      leftArm.rotation.x = 0.45;
      rightArm.rotation.x = 0.45;
      leftArm.rotation.z = 0.25;
      rightArm.rotation.z = -0.25;
      headGroup.rotation.y = Math.sin(elapsed * 1.1) * 0.18;
      return;
    }

    if (role === 'trabalhador') {
      torso.position.y = 1.14;
      pelvis.position.y = 0.82;
      headGroup.position.y = 1.56;
      leftArm.position.y = 1.36;
      rightArm.position.y = 1.36;
      leftLeg.position.y = 0.78;
      rightLeg.position.y = 0.78;
      leftArm.rotation.z = 0;
      rightArm.rotation.z = 0;
    }

    if (moving) {
      const swing = Math.sin(elapsed * 6.4);
      leftLeg.rotation.x = swing * 0.48;
      rightLeg.rotation.x = -swing * 0.48;
      leftArm.rotation.x = -swing * 0.36;
      rightArm.rotation.x = swing * 0.36;
      torso.position.y = 1.14 + Math.abs(swing) * 0.025;
    } else {
      leftLeg.rotation.x *= 0.85;
      rightLeg.rotation.x *= 0.85;
      leftArm.rotation.x = Math.sin(elapsed * 1.4) * 0.05;
      rightArm.rotation.x = -Math.sin(elapsed * 1.4) * 0.05;
      headGroup.rotation.y = Math.sin(elapsed * 0.85) * 0.16;
    }
  };

  return { group, leftArm, rightArm, leftLeg, rightLeg, headGroup, updateAnimation };
}

export interface CobraGrandeRig {
  group: THREE.Group;
  segments: THREE.Mesh[];
  headGroup: THREE.Group;
  wakeRings: THREE.Mesh[];
  eyeLight: THREE.PointLight;
  updateAnimation: (
    state: CobraGrandeState,
    surfaceVisibility: number,
    elapsed: number
  ) => void;
}

export function buildCobraGrandeModel(): CobraGrandeRig {
  const group = new THREE.Group();
  const segments: THREE.Mesh[] = [];
  const wakeRings: THREE.Mesh[] = [];

  const scaleMat = new THREE.MeshStandardMaterial({
    color: 0x1c382e,
    roughness: 0.35,
    metalness: 0.18,
  });
  const bellyMat = new THREE.MeshStandardMaterial({
    color: 0x628067,
    roughness: 0.45,
  });

  // Head with crested brow & glowing amber-jade eyes
  const headGroup = new THREE.Group();
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.58, 14, 12), scaleMat);
  skull.scale.set(0.95, 0.72, 1.55);
  skull.castShadow = true;
  headGroup.add(skull);

  const crest = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.85, 6), bellyMat);
  crest.rotation.x = -Math.PI * 0.42;
  crest.position.set(0, 0.32, -0.35);
  headGroup.add(crest);

  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0xaef7c2,
    emissive: 0x58e697,
    emissiveIntensity: 2.2,
  });
  [-0.28, 0.28].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), eyeMat);
    eye.position.set(ex, 0.16, 0.48);
    headGroup.add(eye);
  });

  const eyeLight = new THREE.PointLight(0x52e09d, 2.2, 15, 1.6);
  eyeLight.position.set(0, 0.45, 0.65);
  headGroup.add(eyeLight);

  group.add(headGroup);

  // 14 tapered undulating body segments trailing behind the head
  for (let i = 0; i < 14; i++) {
    const t = i / 13;
    const radius = 0.48 * (1 - t * 0.72);
    const seg = new THREE.Mesh(new THREE.SphereGeometry(radius, 12, 10), scaleMat);
    seg.scale.set(1, 0.85, 1.45);
    seg.position.set(0, -0.1, -(i + 1) * 0.72);
    seg.castShadow = true;
    group.add(seg);
    segments.push(seg);
  }

  // Concentric water ripple wake rings
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.9 + i * 0.75, 1.05 + i * 0.75, 24),
      new THREE.MeshBasicMaterial({
        color: 0x8cc9ba,
        transparent: true,
        opacity: 0.38 - i * 0.09,
        side: THREE.DoubleSide,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = RIVER_WATER_Y + 0.04;
    group.add(ring);
    wakeRings.push(ring);
  }

  const updateAnimation = (
    state: CobraGrandeState,
    surfaceVisibility: number,
    elapsed: number
  ) => {
    const isAngry = state === 'agitada' || state === 'atacando';
    const speed = isAngry ? 4.8 : state === 'apaziguada' ? 1.6 : 2.6;
    const baseLift = -0.65 + surfaceVisibility * 1.15;

    headGroup.position.y = baseLift + Math.sin(elapsed * speed) * (isAngry ? 0.35 : 0.16);
    headGroup.rotation.x =
      state === 'atacando' ? -0.32 : Math.sin(elapsed * speed * 0.8) * 0.12;

    eyeLight.color.setHex(isAngry ? 0xff7043 : state === 'apaziguada' ? 0x62f2c8 : 0x7ae8a2);
    eyeLight.intensity = isAngry ? 3.2 : 1.9;

    segments.forEach((seg, idx) => {
      const phase = elapsed * speed - (idx + 1) * 0.55;
      seg.position.x = Math.sin(phase) * (0.45 + idx * 0.05);
      // Coiled arch above and below the dark river surface
      const arch = Math.sin(phase * 0.75) * (0.35 + surfaceVisibility * 0.55);
      seg.position.y = baseLift * 0.55 + arch - 0.18;
      seg.position.z = -(idx + 1) * 0.68;
    });

    wakeRings.forEach((ring, idx) => {
      const s = 1 + ((elapsed * 0.65 + idx * 0.33) % 1) * 1.4;
      ring.scale.set(s, s, 1);
      ring.position.y = RIVER_WATER_Y - group.position.y + 0.04;
    });
  };

  return { group, segments, headGroup, wakeRings, eyeLight, updateAnimation };
}
