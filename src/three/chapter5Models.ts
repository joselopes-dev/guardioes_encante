import * as THREE from 'three';
import { ProceduralTextureSet } from './textures';

export const ENCHANTED_WATER_Y = 0.0;

export function isInCaveZone(x: number, z: number): boolean {
  return z < -6.8 && x > -12.5 && x < 23.5;
}

/**
 * Walkable natural bridge deck height over the outdoor luminous stream.
 */
export function naturalBridgeSurfaceAt(x: number, z: number): number | null {
  // Natural root/stone bridge spanning x in [-5.8, 2.2], z around 5.4..7.6
  if (x >= -5.8 && x <= 2.2 && z >= 4.2 && z <= 7.4) {
    const t = (x + 5.8) / 8.0;
    const arch = Math.sin(t * Math.PI) * 0.48;
    return 0.42 + arch;
  }
  return null;
}

/**
 * Walkable illuminated wooden pier inside the eastern cavern connecting
 * Registros Antigos (16.5, -13.2) directly to the Escape Boat at (19.5, -17.5).
 */
export function caveEscapeDockSurfaceAt(x: number, z: number): number | null {
  // East-west shelf walkway from (15.5, -13.0) to (20.8, -13.0)
  if (x >= 15.5 && x <= 20.8 && z >= -14.2 && z <= -11.9) {
    return 0.56;
  }
  // North-south pier out over water right beside Escape Boat (19.5, -17.5)
  if (x >= 18.2 && x <= 20.8 && z >= -17.8 && z <= -13.0) {
    return 0.48;
  }
  return null;
}

/**
 * Deterministic terrain height for Chapter V (A Terra dos Encantados).
 * Includes:
 * - West/South outdoor luminous rainforest, deep waterfall lagoon (x ~ 4, z ~ 16), creek
 * - Elevated NW plateau (-17.2, -13.5) and SE plateau (15.5, 16.5) with gentle ramps
 * - Subterranean cavern river channel (z ~ -15.5, x in [-11.5, 22]) with cave landings
 */
export function enchantedGroundHeightAt(x: number, z: number): number {
  const micro =
    Math.sin(x * 0.13) * Math.cos(z * 0.11) * 0.12 +
    Math.sin(x * 0.27 - z * 0.21) * 0.04;

  // Outdoor creek meandering around x ~ -1.5 from z = -2 to z = 12
  const creekCenter = -1.6 + Math.sin(z * 0.25) * 1.1;
  const distToCreek = z > -3.5 && z < 15.5 ? Math.abs(x - creekCenter) : 99;
  const creekDip =
    distToCreek < 3.4 ? -1.15 * Math.cos((distToCreek / 3.4) * (Math.PI / 2)) : 0;

  // Deep waterfall lake around (4.0, 17.5)
  const lakeDist = Math.hypot((x - 4.0) * 0.82, z - 17.8);
  const lakeDip =
    lakeDist < 7.2 ? -1.55 * Math.cos((lakeDist / 7.2) * (Math.PI / 2)) : 0;

  // Subterranean underground river channel in cave (z ~ -15.8, x in [-11.5, 22])
  let caveRiverDip = 0;
  if (x > -12.0 && x < 23.0) {
    const riverCenterZ = -15.6 + Math.sin(x * 0.16) * 1.1;
    const dz = Math.abs(z - riverCenterZ);
    if (dz < 4.6) {
      caveRiverDip = -1.45 * Math.cos((dz / 4.6) * (Math.PI / 2));
    }
  }

  // Cave submerged central crystal islet at (7.5, -16.8) -> slightly above water so player can dock
  const isletDist = Math.hypot(x - 7.5, z + 16.8);
  const isletRise =
    isletDist < 2.6 ? 1.52 * Math.cos((isletDist / 2.6) * (Math.PI / 2)) : 0;

  // Cave east records & escape dock shelf (x in [14.5, 21.5], z in [-14.5, -10.5])
  const eastCaveShelfDist = Math.hypot((x - 17.0) * 0.7, z + 12.6);
  const eastCaveShelf =
    eastCaveShelfDist < 3.5
      ? 1.15 * Math.cos((eastCaveShelfDist / 3.5) * (Math.PI / 2))
      : 0;

  // East cave exit trail connecting (20, -12) cleanly around cave rim (x ~ 23.8) toward (24, 4)
  const eastExitDist = Math.hypot((x - 21.8) * 0.45, z + 12.2);
  const eastExitShelf =
    eastExitDist < 1.85 ? 0.74 * Math.cos((eastExitDist / 1.85) * (Math.PI / 2)) : 0;

  // Elevated NW plateau (-17.2, -13.5) + ramp from z = -7
  const nwDist = Math.hypot(x + 17.2, z + 13.5);
  const nwPlateau = nwDist < 4.6 ? 1.55 * Math.cos((nwDist / 4.6) * (Math.PI / 2)) : 0;
  const nwRamp =
    Math.abs(x + 16.5) < 2.4 && z <= -7 && z >= -12.5
      ? ((-7 - z) / 5.5) * 1.15
      : 0;

  // Elevated SE plateau (15.5, 16.5) + ramp from (10.5, 12.0)
  const seDist = Math.hypot(x - 15.5, z - 16.5);
  const sePlateau = seDist < 4.8 ? 1.65 * Math.cos((seDist / 4.8) * (Math.PI / 2)) : 0;
  const seRampT = Math.max(0, Math.min(1, (z - 11.2) / 5.2));
  const seRampLine = Math.abs(x - (10.5 + seRampT * 4.5));
  const seRamp = seRampLine < 2.3 && z >= 11.0 && z <= 16.5 ? seRampT * 1.25 : 0;

  // Waterfall cliff backing at (4.0, 23.0)
  const cliffDist = Math.hypot((x - 4.0) * 0.75, z - 23.8);
  const cliffRise = cliffDist < 5.5 ? (1 - cliffDist / 5.5) * 4.2 : 0;

  const base =
    0.26 +
    Math.min(creekDip, lakeDip, caveRiverDip) +
    isletRise +
    Math.max(eastCaveShelf, eastExitShelf) +
    Math.max(nwPlateau, nwRamp) +
    Math.max(sePlateau, seRamp) +
    cliffRise +
    micro;

  return base;
}

export function buildNaturalRootBridge(tex: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const rootMat = new THREE.MeshStandardMaterial({
    map: tex.barkMap,
    color: 0x4b3b2c,
    roughness: 0.9,
  });
  const mossMat = new THREE.MeshStandardMaterial({
    map: tex.foliageMap,
    color: 0x2a5a44,
    roughness: 0.85,
  });

  // Span x from -5.8 to +2.2 around z = 5.8
  const span = 8.0;
  for (let i = 0; i < 11; i++) {
    const t = i / 10;
    const x = -5.8 + t * span;
    const y = 0.36 + Math.sin(t * Math.PI) * 0.48;
    const plank = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.22, 2.75), rootMat);
    plank.position.set(x, y, 5.8);
    plank.rotation.z = Math.cos(t * Math.PI) * 0.14;
    plank.castShadow = true;
    plank.receiveShadow = true;
    g.add(plank);
  }

  // Intertwined giant roots along sides + luminous moss pods
  [-1.35, 1.35].forEach((zOff) => {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 8.4, 8), rootMat);
    rail.rotation.z = Math.PI / 2;
    rail.position.set(-1.8, 1.05, 5.8 + zOff);
    g.add(rail);

    const mossPad = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), mossMat);
    mossPad.position.set(-1.8, 1.24, 5.8 + zOff);
    g.add(mossPad);
  });

  return g;
}

export function buildCaveEscapePier(tex: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    map: tex.barkMap,
    color: 0x6b4c30,
    roughness: 0.85,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    map: tex.barkMap,
    color: 0x44301e,
    roughness: 0.9,
  });
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xffe49e,
    emissive: 0xffb845,
    emissiveIntensity: 2.1,
  });

  // East-west walkway linking (16.2, -13.0) to (19.5, -13.0)
  const walkDeck = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.16, 2.0), woodMat);
  walkDeck.position.set(17.9, 0.48, -13.0);
  walkDeck.receiveShadow = true;
  g.add(walkDeck);

  // North-south pier extending out over the subterranean river to (19.4, -17.0)
  const pierDeck = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.16, 4.4), woodMat);
  pierDeck.position.set(19.45, 0.4, -15.3);
  pierDeck.receiveShadow = true;
  g.add(pierDeck);

  // Support posts + glowing dock lanterns guiding straight to the escape boat
  const postSpots: [number, number][] = [
    [16.2, -12.2],
    [18.5, -13.8],
    [20.4, -14.8],
    [18.5, -16.8],
    [20.4, -16.8],
  ];
  postSpots.forEach(([px, pz], idx) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.8, 6), trimMat);
    post.position.set(px, 0.65, pz);
    g.add(post);

    if (idx % 2 === 0 || idx >= 3) {
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), lanternMat);
      orb.position.set(px, 1.62, pz);
      g.add(orb);
    }
  });

  const pierLight = new THREE.PointLight(0xffcb66, 2.8, 16, 1.35);
  pierLight.position.set(19.4, 2.1, -16.5);
  g.add(pierLight);

  return g;
}

export interface EnchantedBeaconVisual {
  group: THREE.Group;
  beaconGroup: THREE.Group;
  light: THREE.PointLight;
}

export function buildEnchantedBeacon(colorHex: number, heightOffset = 2.0): EnchantedBeaconVisual {
  const group = new THREE.Group();
  const beaconGroup = new THREE.Group();
  beaconGroup.position.y = heightOffset;

  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 1.85,
    roughness: 0.2,
  });

  const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), mat);
  diamond.position.y = 0.3;
  beaconGroup.add(diamond);

  const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.34, 4), mat);
  arrow.rotation.x = Math.PI;
  arrow.position.y = -0.08;
  beaconGroup.add(arrow);

  group.add(beaconGroup);

  const light = new THREE.PointLight(colorHex, 2.6, 13, 1.4);
  light.position.y = heightOffset * 0.7;
  group.add(light);

  return { group, beaconGroup, light };
}

export function buildAncientRecordsPickup(): {
  group: THREE.Group;
  beaconGroup: THREE.Group;
} {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x3b484a, roughness: 0.85 });
  const scrollMat = new THREE.MeshStandardMaterial({
    color: 0xf7ecd2,
    emissive: 0xffc65c,
    emissiveIntensity: 0.55,
    roughness: 0.45,
  });

  const pedestal = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.72, 0.85), stoneMat);
  pedestal.position.y = 0.36;
  group.add(pedestal);

  const tablet = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.06, 0.4), scrollMat);
  tablet.position.set(-0.08, 0.76, 0);
  tablet.rotation.y = 0.2;
  group.add(tablet);

  const beacon = buildEnchantedBeacon(0xffcf63, 1.55);
  group.add(beacon.group);

  return { group, beaconGroup: beacon.beaconGroup };
}

export interface WaterfallRig {
  group: THREE.Group;
  update: (elapsed: number) => void;
}

export function buildEnchantedWaterfall(tex: ProceduralTextureSet): WaterfallRig {
  const group = new THREE.Group();
  const rockMat = new THREE.MeshStandardMaterial({
    map: tex.barkMap,
    color: 0x2c3638,
    roughness: 0.92,
  });

  // Cliff rocks around (4, 22)
  const cliffOffsets: [number, number, number, number][] = [
    [-2.4, 2.5, 0, 2.4],
    [2.5, 2.6, 0.2, 2.3],
    [0, 3.6, -1.1, 2.9],
    [-4.2, 1.4, 1.0, 1.8],
    [4.4, 1.5, 0.8, 1.9],
  ];
  cliffOffsets.forEach(([x, y, z, r]) => {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), rockMat);
    rock.position.set(x, y, z);
    rock.scale.set(1.1, 1.35, 0.95);
    rock.castShadow = true;
    rock.receiveShadow = true;
    group.add(rock);
  });

  const waterFallMat = new THREE.MeshStandardMaterial({
    color: 0x62e5f5,
    emissive: 0x1b7c8e,
    emissiveIntensity: 0.85,
    transparent: true,
    opacity: 0.78,
    roughness: 0.15,
  });
  const curtain = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.75, 5.4, 10, 1, true, -0.7, 1.4), waterFallMat);
  curtain.position.set(0, 2.35, 1.15);
  group.add(curtain);

  const foamRing = new THREE.Mesh(
    new THREE.RingGeometry(0.8, 2.6, 20),
    new THREE.MeshBasicMaterial({
      color: 0x9cf7ff,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
    })
  );
  foamRing.rotation.x = -Math.PI / 2;
  foamRing.position.set(0, 0.08, 1.9);
  group.add(foamRing);

  const glow = new THREE.PointLight(0x5ae8f5, 2.4, 18, 1.5);
  glow.position.set(0, 1.8, 2.4);
  group.add(glow);

  return {
    group,
    update: (elapsed: number) => {
      const s = 1 + Math.sin(elapsed * 4.2) * 0.08;
      foamRing.scale.set(s, s, 1);
      waterFallMat.emissiveIntensity = 0.75 + Math.sin(elapsed * 3.5) * 0.2;
    },
  };
}

export function buildCavernStructure(tex: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    map: tex.barkMap,
    color: 0x1d252a,
    roughness: 0.94,
  });
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0x58e7f2,
    emissive: 0x2699b0,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });

  // Narrow defile walls flanking (-8.0, -5.2)
  const leftDefile = new THREE.Mesh(new THREE.DodecahedronGeometry(2.6, 1), stoneMat);
  leftDefile.position.set(-11.4, 1.9, -5.2);
  leftDefile.scale.set(1.1, 1.6, 1.4);
  const rightDefile = new THREE.Mesh(new THREE.DodecahedronGeometry(2.6, 1), stoneMat);
  rightDefile.position.set(-4.6, 1.9, -5.2);
  rightDefile.scale.set(1.1, 1.6, 1.4);
  const archTop = new THREE.Mesh(new THREE.BoxGeometry(8.5, 2.0, 2.6), stoneMat);
  archTop.position.set(-8.0, 4.6, -5.4);
  g.add(leftDefile, rightDefile, archTop);

  // Cave dome ceiling ribs spanning x: -12 to +23, z: -8 to -23
  for (let x = -10; x <= 21; x += 6.2) {
    const pillarN = new THREE.Mesh(new THREE.DodecahedronGeometry(2.8, 1), stoneMat);
    pillarN.position.set(x, 2.4, -22.5);
    pillarN.scale.set(1.2, 1.8, 1.2);
    g.add(pillarN);

    const ceiling = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.8, 17.0), stoneMat);
    ceiling.position.set(x, 7.6, -15.2);
    ceiling.rotation.x = 0.04;
    g.add(ceiling);

    // Hanging stalactites + crystal cluster
    const stal = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.6, 6), stoneMat);
    stal.rotation.x = Math.PI;
    stal.position.set(x - 1.2, 5.7, -14.0 + (x % 3));
    g.add(stal);

    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), crystalMat);
    crystal.scale.set(0.65, 1.7, 0.65);
    crystal.position.set(x + 1.4, 5.9, -17.5);
    g.add(crystal);
  }

  // South cave rim wall (with opening at x in [-10.5, -5.5] for Passagem Estreita)
  const wallEast = new THREE.Mesh(new THREE.BoxGeometry(27.0, 6.2, 2.2), stoneMat);
  wallEast.position.set(9.5, 3.0, -7.2);
  g.add(wallEast);

  // Subtle cyan cave lights
  [
    [-6.5, -13.0],
    [4.5, -15.5],
    [15.5, -14.0],
  ].forEach(([lx, lz]) => {
    const pLight = new THREE.PointLight(0x4de4f0, 2.1, 18, 1.5);
    pLight.position.set(lx, 3.8, lz);
    g.add(pLight);
  });

  return g;
}

export function buildAncientRuins(tex: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    map: tex.barkMap,
    color: 0x3b4442,
    roughness: 0.88,
  });
  const runeMat = new THREE.MeshStandardMaterial({
    color: 0x6ce8c2,
    emissive: 0x2aa887,
    emissiveIntensity: 1.25,
    roughness: 0.3,
  });

  // Base stepped platform
  const base1 = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.45, 7.2), stoneMat);
  base1.position.y = 0.22;
  base1.receiveShadow = true;
  g.add(base1);

  const offsets: [number, number, number][] = [
    [-2.5, -2.5, 3.1],
    [2.5, -2.5, 2.3],
    [-2.5, 2.5, 2.6],
    [2.5, 2.5, 1.8],
  ];
  offsets.forEach(([px, pz, h]) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, h, 8), stoneMat);
    col.position.set(px, h * 0.5 + 0.4, pz);
    col.castShadow = true;
    g.add(col);

    const band = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.045, 6, 12), runeMat);
    band.rotation.x = Math.PI / 2;
    band.position.set(px, 1.25, pz);
    g.add(band);
  });

  const lintel = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.52, 0.75), stoneMat);
  lintel.position.set(0, 3.35, -2.5);
  lintel.rotation.z = 0.06;
  g.add(lintel);

  return g;
}

export interface MemoryStoneRig {
  group: THREE.Group;
  crystalMesh: THREE.Mesh;
  update: (elapsed: number, awakened: boolean) => void;
}

export function buildMemoryStoneMonolith(tex: ProceduralTextureSet): MemoryStoneRig {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    map: tex.barkMap,
    color: 0x2f3b3c,
    roughness: 0.86,
  });
  const glyphMat = new THREE.MeshStandardMaterial({
    color: 0x62e6d0,
    emissive: 0x1d8a7a,
    emissiveIntensity: 1.0,
    roughness: 0.25,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.35, 0.45, 7), stoneMat);
  base.position.y = 0.22;
  group.add(base);

  const slab = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.8, 0.58), stoneMat);
  slab.position.y = 1.7;
  slab.castShadow = true;
  group.add(slab);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.06, 8, 20), glyphMat);
  ring.position.set(0, 2.15, 0.34);
  group.add(ring);

  const crystalMesh = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.32, 0),
    glyphMat
  );
  crystalMesh.position.set(0, 3.45, 0);
  group.add(crystalMesh);

  const light = new THREE.PointLight(0x52ebd6, 1.4, 11, 1.6);
  light.position.set(0, 2.4, 0.5);
  group.add(light);

  return {
    group,
    crystalMesh,
    update: (elapsed: number, awakened: boolean) => {
      crystalMesh.position.y = 3.45 + Math.sin(elapsed * 2.4) * 0.14;
      crystalMesh.rotation.y = elapsed * (awakened ? 1.8 : 0.6);
      glyphMat.emissive.setHex(awakened ? 0x62f5c0 : 0x1d8a7a);
      glyphMat.emissiveIntensity = awakened ? 2.4 : 0.95 + Math.sin(elapsed * 2) * 0.25;
      light.intensity = awakened ? 2.8 : 1.1;
      light.color.setHex(awakened ? 0x7effcf : 0x4ad5e0);
    },
  };
}

export interface StoneGuardianRig {
  group: THREE.Group;
  update: (elapsed: number, mode: 'vigilante' | 'alerta' | 'harmonizado') => void;
}

export function buildStoneGuardianModel(tex: ProceduralTextureSet): StoneGuardianRig {
  const group = new THREE.Group();
  const basaltMat = new THREE.MeshStandardMaterial({
    map: tex.barkMap,
    color: 0x35403d,
    roughness: 0.9,
  });
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x68f0d8,
    emissive: 0x26998a,
    emissiveIntensity: 1.5,
  });

  const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85, 0), basaltMat);
  torso.position.y = 1.65;
  torso.scale.set(1.0, 1.25, 0.85);
  torso.castShadow = true;
  group.add(torso);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.72, 0.64), basaltMat);
  head.position.y = 2.65;
  group.add(head);

  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), coreMat);
  core.position.set(0, 1.75, 0.52);
  group.add(core);

  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.35, 0.42), basaltMat);
  leftArm.position.set(-1.15, 1.5, 0);
  const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.35, 0.42), basaltMat);
  rightArm.position.set(1.15, 1.5, 0);
  group.add(leftArm, rightArm);

  const orbitRing = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.05, 6, 18), coreMat);
  orbitRing.rotation.x = Math.PI / 2;
  orbitRing.position.y = 1.2;
  group.add(orbitRing);

  return {
    group,
    update: (elapsed: number, mode) => {
      const hover = Math.sin(elapsed * 2.1) * 0.16;
      torso.position.y = 1.65 + hover;
      head.position.y = 2.65 + hover * 1.15;
      leftArm.position.y = 1.5 + hover + Math.sin(elapsed * 2.5) * 0.12;
      rightArm.position.y = 1.5 + hover - Math.sin(elapsed * 2.5) * 0.12;
      orbitRing.rotation.z = elapsed * (mode === 'alerta' ? 2.4 : 0.7);

      if (mode === 'alerta') {
        coreMat.emissive.setHex(0xe86d42);
        coreMat.emissiveIntensity = 2.4;
      } else if (mode === 'harmonizado') {
        coreMat.emissive.setHex(0xf2c968);
        coreMat.emissiveIntensity = 2.0;
      } else {
        coreMat.emissive.setHex(0x26998a);
        coreMat.emissiveIntensity = 1.3;
      }
    },
  };
}

export interface WaterSpiritRig {
  group: THREE.Group;
  update: (elapsed: number) => void;
}

export function buildWaterSpiritModel(): WaterSpiritRig {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0x8ef5ff,
    emissive: 0x35b8d9,
    emissiveIntensity: 1.9,
    transparent: true,
    opacity: 0.76,
    roughness: 0.15,
  });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 12), mat);
  body.scale.set(0.85, 1.35, 0.85);
  body.position.y = 0.85;
  group.add(body);

  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.04, 6, 18), mat);
  halo.rotation.x = Math.PI / 2;
  halo.position.y = 0.18;
  group.add(halo);

  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.05, 8), mat);
  tail.rotation.x = Math.PI;
  tail.position.y = 0.35;
  group.add(tail);

  const light = new THREE.PointLight(0x63e8ff, 1.7, 10, 1.5);
  light.position.y = 1.0;
  group.add(light);

  return {
    group,
    update: (elapsed: number) => {
      body.position.y = 0.88 + Math.sin(elapsed * 3.1) * 0.2;
      halo.scale.setScalar(0.95 + Math.sin(elapsed * 2.4) * 0.15);
      group.rotation.y = elapsed * 0.9;
    },
  };
}

export interface ForestShadowRig {
  group: THREE.Group;
  setVisibility: (alpha: number, elapsed: number) => void;
}

export function buildForestShadowModel(): ForestShadowRig {
  const group = new THREE.Group();
  const shadowMat = new THREE.MeshStandardMaterial({
    color: 0x0c1112,
    emissive: 0x152b27,
    emissiveIntensity: 0.45,
    transparent: true,
    opacity: 0.82,
    roughness: 0.95,
  });
  const eyeMat = new THREE.MeshBasicMaterial({
    color: 0xa4f5dc,
    transparent: true,
    opacity: 0.85,
  });

  const cloak = new THREE.Mesh(new THREE.ConeGeometry(0.62, 2.35, 8), shadowMat);
  cloak.position.y = 1.18;
  group.add(cloak);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), shadowMat);
  head.position.y = 2.45;
  group.add(head);

  [-0.09, 0.09].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.038, 6, 6), eyeMat);
    eye.position.set(ex, 2.48, 0.24);
    group.add(eye);
  });

  return {
    group,
    setVisibility: (alpha: number, elapsed: number) => {
      const clamped = Math.max(0, Math.min(1, alpha));
      group.visible = clamped > 0.04;
      shadowMat.opacity = 0.82 * clamped;
      eyeMat.opacity = 0.9 * clamped;
      cloak.position.y = 1.18 + Math.sin(elapsed * 2.6) * 0.08;
    },
  };
}

export interface AncientGuardianRig {
  group: THREE.Group;
  update: (elapsed: number, resolved: boolean) => void;
}

export function buildAncientGuardianModel(tex: ProceduralTextureSet): AncientGuardianRig {
  const group = new THREE.Group();
  const barkMat = new THREE.MeshStandardMaterial({
    map: tex.barkMap,
    color: 0x2c3832,
    roughness: 0.92,
  });
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0x69f2e4,
    emissive: 0x259ca6,
    emissiveIntensity: 1.6,
    roughness: 0.2,
  });

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.25, 2.6, 9), barkMat);
  torso.position.y = 1.8;
  torso.castShadow = true;
  group.add(torso);

  const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65, 0), barkMat);
  head.position.y = 3.35;
  group.add(head);

  // Crystal antlers
  [-0.42, 0.42].forEach((side, i) => {
    const antler = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), crystalMat);
    antler.scale.set(0.45, 2.1, 0.45);
    antler.position.set(side, 4.05, 0);
    antler.rotation.z = i === 0 ? 0.35 : -0.35;
    group.add(antler);
  });

  const heartCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.4, 0), crystalMat);
  heartCore.position.set(0, 2.15, 0.82);
  group.add(heartCore);

  const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 2.1, 7), barkMat);
  leftArm.position.set(-1.35, 1.75, 0.2);
  const rightArm = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 2.1, 7), barkMat);
  rightArm.position.set(1.35, 1.75, 0.2);
  group.add(leftArm, rightArm);

  const aura = new THREE.PointLight(0x52ebd6, 2.2, 16, 1.5);
  aura.position.set(0, 2.5, 1.2);
  group.add(aura);

  return {
    group,
    update: (elapsed: number, resolved: boolean) => {
      const sway = Math.sin(elapsed * 1.4) * 0.04;
      torso.rotation.z = sway;
      head.rotation.y = Math.sin(elapsed * 0.8) * 0.14;
      heartCore.rotation.y = elapsed * 1.2;
      if (resolved) {
        crystalMat.emissive.setHex(0x88f7b8);
        crystalMat.emissiveIntensity = 2.1;
        aura.color.setHex(0x88f7b8);
        leftArm.rotation.x = -0.35;
        rightArm.rotation.x = -0.35;
      } else {
        crystalMat.emissive.setHex(0x259ca6);
        crystalMat.emissiveIntensity = 1.4 + Math.sin(elapsed * 2.5) * 0.3;
        leftArm.rotation.x = Math.sin(elapsed * 1.6) * 0.08;
        rightArm.rotation.x = -Math.sin(elapsed * 1.6) * 0.08;
      }
    },
  };
}

export function buildAruaCharacter(): {
  group: THREE.Group;
  updateAnimation: (elapsed: number) => void;
} {
  const group = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: 0x8d5b3e, roughness: 0.72 });
  const tunicMat = new THREE.MeshStandardMaterial({ color: 0x24473e, roughness: 0.85 });
  const cloakMat = new THREE.MeshStandardMaterial({ color: 0x3b3126, roughness: 0.9 });
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0x70f5d8,
    emissive: 0x36b599,
    emissiveIntensity: 1.6,
  });

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 1.15, 10), tunicMat);
  body.position.y = 0.88;
  body.castShadow = true;
  group.add(body);

  const cloak = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.44, 0.9, 10, 1, true), cloakMat);
  cloak.position.y = 0.98;
  group.add(cloak);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 12), skinMat);
  head.position.y = 1.64;
  group.add(head);

  const staff = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.04, 1.85, 7),
    cloakMat
  );
  staff.position.set(0.36, 0.95, 0.16);
  group.add(staff);

  const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), crystalMat);
  tip.position.set(0.36, 1.92, 0.16);
  group.add(tip);

  return {
    group,
    updateAnimation: (elapsed: number) => {
      body.scale.y = 1 + Math.sin(elapsed * 2.1) * 0.015;
      tip.rotation.y = elapsed * 1.5;
    },
  };
}
