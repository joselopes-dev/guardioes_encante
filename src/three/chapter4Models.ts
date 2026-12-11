import * as THREE from 'three';
import { ProceduralTextureSet } from './textures';

export const CITY_WATER_Y = -0.25;

/**
 * Deterministic heightmap for Chapter IV — A Cidade da Borracha.
 * Flat compacted dirt streets on x < 15.5, gradual waterfront bank down to river on x >= 15.5.
 */
export function cityGroundHeightAt(x: number, z: number): number {
  const micro = Math.sin(x * 0.14) * Math.cos(z * 0.12) * 0.06;
  if (x > 15.5) {
    const t = Math.min(1, (x - 15.5) / 6.5);
    return 0.45 - t * 1.95 + micro * 0.4;
  }
  // Gentle rise near Coronel Firmino's northern HQ plateau
  const northRise = z < -11 ? Math.min(0.65, (-11 - z) * 0.08) : 0;
  return 0.45 + northRise + micro;
}

export function buildWoodenTownBuilding(
  tex: ProceduralTextureSet,
  kind: 'comercio' | 'armazem' | 'sede'
): THREE.Group {
  const g = new THREE.Group();

  const wallColor =
    kind === 'sede' ? 0xd9cfb8 : kind === 'armazem' ? 0x694e35 : 0x8f6b47;
  const trimColor = kind === 'sede' ? 0x4f3522 : 0x493524;
  const roofColor = kind === 'sede' ? 0x6e3124 : 0x564636;

  const wallMat = new THREE.MeshStandardMaterial({
    map: tex.barkMap,
    color: wallColor,
    roughness: 0.86,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    map: tex.barkMap,
    color: trimColor,
    roughness: 0.9,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    map: tex.thatchMap,
    color: roofColor,
    roughness: 0.9,
  });
  const windowMat = new THREE.MeshStandardMaterial({
    color: 0xffd782,
    emissive: 0xffa63a,
    emissiveIntensity: 1.1,
    roughness: 0.3,
  });

  const w = kind === 'armazem' ? 7.2 : kind === 'sede' ? 6.8 : 4.8;
  const d = kind === 'armazem' ? 5.2 : kind === 'sede' ? 4.8 : 4.0;
  const h = kind === 'sede' ? 4.2 : kind === 'armazem' ? 3.5 : 2.9;

  // Raised timber foundation
  const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.42, d + 1.1), trimMat);
  base.position.set(0, 0.21, 0.35);
  base.receiveShadow = true;
  g.add(base);

  // Main body
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  body.position.set(0, 0.42 + h / 2, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Pitched Gable Roof
  const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, 1.85, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
  roof.position.set(0, 0.42 + h + 0.9, 0);
  roof.castShadow = true;
  g.add(roof);

  // Porch pillars & awning
  const porchZ = d / 2 + 0.48;
  [-w * 0.4, 0, w * 0.4].forEach((px) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.4, 6), trimMat);
    col.position.set(px, 1.6, porchZ);
    g.add(col);
  });

  // Lit wooden windows
  [-w * 0.28, w * 0.28].forEach((wx) => {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.72, 0.08), windowMat);
    win.position.set(wx, 1.9, d / 2 + 0.04);
    g.add(win);
  });

  // Signboard / lantern
  const lantern = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 8, 8),
    new THREE.MeshStandardMaterial({
      color: 0xffdf96,
      emissive: 0xffa838,
      emissiveIntensity: 1.8,
    })
  );
  lantern.position.set(0, 2.55, porchZ + 0.1);
  g.add(lantern);

  return g;
}

export interface WalkableArmazemModel {
  group: THREE.Group;
  roofGroup: THREE.Group;
  interiorLight: THREE.PointLight;
}

/**
 * Walkable open-doorway Armazém Central so the player can enter freely,
 * see the wooden dispatch table clearly, and retrieve Firmino's plans.
 */
export function buildWalkableArmazem(tex: ProceduralTextureSet): WalkableArmazemModel {
  const group = new THREE.Group();
  const roofGroup = new THREE.Group();

  const wallMat = new THREE.MeshStandardMaterial({
    map: tex.barkMap,
    color: 0x6b4e34,
    roughness: 0.86,
  });
  const plankFloorMat = new THREE.MeshStandardMaterial({
    map: tex.barkMap,
    color: 0x7c5b3b,
    roughness: 0.9,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    map: tex.barkMap,
    color: 0x453120,
    roughness: 0.9,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    map: tex.thatchMap,
    color: 0x564636,
    roughness: 0.9,
  });
  const windowMat = new THREE.MeshStandardMaterial({
    color: 0xffd782,
    emissive: 0xffa63a,
    emissiveIntensity: 1.15,
    roughness: 0.3,
  });
  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x26231f,
    roughness: 0.78,
  });

  const w = 7.2;
  const d = 5.2;
  const h = 3.5;
  const floorY = 0.16;

  // Timber foundation & walkable wooden floor deck
  const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, floorY, d + 0.9), trimMat);
  base.position.set(0, floorY / 2, 0.2);
  base.receiveShadow = true;
  group.add(base);

  const floorDeck = new THREE.Mesh(new THREE.BoxGeometry(w - 0.12, 0.04, d + 0.6), plankFloorMat);
  floorDeck.position.set(0, floorY + 0.01, 0.15);
  floorDeck.receiveShadow = true;
  group.add(floorDeck);

  // Smooth entry ramp at the open front doorway (+Z)
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 1.05), plankFloorMat);
  ramp.position.set(0, floorY * 0.42, d / 2 + 0.72);
  ramp.rotation.x = 0.15;
  ramp.receiveShadow = true;
  group.add(ramp);

  // Back wall (-Z)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.22), wallMat);
  backWall.position.set(0, floorY + h / 2, -d / 2 + 0.11);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  group.add(backWall);

  // Left and Right walls
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.22, h, d), wallMat);
  leftWall.position.set(-w / 2 + 0.11, floorY + h / 2, 0);
  leftWall.castShadow = true;
  leftWall.receiveShadow = true;
  group.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.22, h, d), wallMat);
  rightWall.position.set(w / 2 - 0.11, floorY + h / 2, 0);
  rightWall.castShadow = true;
  rightWall.receiveShadow = true;
  group.add(rightWall);

  // Front wall split around wide 3.0m open central doorway (x in -1.5..+1.5)
  const sidePanelW = (w - 3.0) / 2;
  const frontLeft = new THREE.Mesh(new THREE.BoxGeometry(sidePanelW, h, 0.22), wallMat);
  frontLeft.position.set(-w / 2 + sidePanelW / 2, floorY + h / 2, d / 2 - 0.11);
  frontLeft.castShadow = true;
  frontLeft.receiveShadow = true;
  group.add(frontLeft);

  const frontRight = new THREE.Mesh(new THREE.BoxGeometry(sidePanelW, h, 0.22), wallMat);
  frontRight.position.set(w / 2 - sidePanelW / 2, floorY + h / 2, d / 2 - 0.11);
  frontRight.castShadow = true;
  frontRight.receiveShadow = true;
  group.add(frontRight);

  // Doorway header & timber jambs
  const doorHeader = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.95, 0.26), trimMat);
  doorHeader.position.set(0, floorY + h - 0.48, d / 2 - 0.11);
  doorHeader.castShadow = true;
  group.add(doorHeader);

  [-1.54, 1.54].forEach((jx) => {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.6, 0.28), trimMat);
    jamb.position.set(jx, floorY + 1.3, d / 2 - 0.1);
    group.add(jamb);
  });

  // Front porch pillars flanking entrance (leaving doorway open)
  [-w * 0.42, -1.78, 1.78, w * 0.42].forEach((px) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.55, 6), trimMat);
    col.position.set(px, floorY + 1.28, d / 2 + 0.46);
    group.add(col);
  });

  // Lit windows on left/right front panels
  [-2.55, 2.55].forEach((wx) => {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.72, 0.08), windowMat);
    win.position.set(wx, floorY + 1.75, d / 2 + 0.04);
    group.add(win);
  });

  // Porch & doorway lanterns
  [-1.65, 1.65].forEach((lx) => {
    const lMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 8, 8),
      new THREE.MeshStandardMaterial({
        color: 0xffdf96,
        emissive: 0xffb347,
        emissiveIntensity: 2.0,
      })
    );
    lMesh.position.set(lx, floorY + 2.45, d / 2 + 0.48);
    group.add(lMesh);
  });

  // Roof placed in separate group so camera reveals interior clearly when player enters
  const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, 1.85, 4), roofMat);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
  roof.position.set(0, floorY + h + 0.9, 0);
  roof.castShadow = true;
  roofGroup.add(roof);
  group.add(roofGroup);

  // Side cargo crates & rubber bales neatly tucked along interior side walls
  const leftCrate = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.85, 0.95), trimMat);
  leftCrate.position.set(-2.55, floorY + 0.425, -1.2);
  leftCrate.castShadow = true;
  group.add(leftCrate);

  const leftBale = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), rubberMat);
  leftBale.position.set(-2.55, floorY + 1.18, -1.2);
  group.add(leftBale);

  const rightCrate = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, 1.0), trimMat);
  rightCrate.position.set(2.55, floorY + 0.45, -1.25);
  rightCrate.castShadow = true;
  group.add(rightCrate);

  // Clearly visible central wooden dispatch table ("Mesa de Despacho") facing the open door
  const tableGroup = new THREE.Group();
  tableGroup.position.set(0, floorY, -0.45);
  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.1, 1.05), plankFloorMat);
  tableTop.position.set(0, 0.82, 0);
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  tableGroup.add(tableTop);

  [
    [-0.76, -0.42],
    [0.76, -0.42],
    [-0.76, 0.42],
    [0.76, 0.42],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.8, 0.1), trimMat);
    leg.position.set(lx, 0.4, lz);
    leg.castShadow = true;
    tableGroup.add(leg);
  });
  group.add(tableGroup);

  // Warm interior light illuminating the table and doorway
  const interiorLight = new THREE.PointLight(0xffcb78, 3.0, 11, 1.4);
  interiorLight.position.set(0, floorY + 2.45, -0.2);
  group.add(interiorLight);

  return { group, roofGroup, interiorLight };
}

export interface FirminoPlansPickupVisual {
  group: THREE.Group;
  beaconGroup: THREE.Group;
  auraRing: THREE.Mesh;
  glowLight: THREE.PointLight;
}

/**
 * Visible 3D document stack + rolled expedition map + golden glow & overhead mission beacon
 * placed directly atop the Armazém table.
 */
export function buildFirminoPlansPickup(): FirminoPlansPickupVisual {
  const group = new THREE.Group();

  const paperMat = new THREE.MeshStandardMaterial({
    color: 0xf7ecd2,
    emissive: 0xffc65c,
    emissiveIntensity: 0.48,
    roughness: 0.5,
  });
  const sheet2Mat = new THREE.MeshStandardMaterial({
    color: 0xeed9b0,
    emissive: 0xd99b38,
    emissiveIntensity: 0.35,
    roughness: 0.55,
  });
  const sealMat = new THREE.MeshStandardMaterial({
    color: 0xb8382c,
    emissive: 0x8f2218,
    emissiveIntensity: 0.45,
    roughness: 0.4,
  });

  // Base stack of documents
  const sheet1 = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.03, 0.42), paperMat);
  sheet1.position.set(-0.08, 0.015, 0.02);
  sheet1.rotation.y = 0.16;
  group.add(sheet1);

  const sheet2 = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.028, 0.38), sheet2Mat);
  sheet2.position.set(0.05, 0.042, -0.02);
  sheet2.rotation.y = -0.22;
  group.add(sheet2);

  // Rolled expedition map scroll
  const scroll = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.54, 12), paperMat);
  scroll.rotation.z = Math.PI / 2;
  scroll.rotation.y = 0.32;
  scroll.position.set(0.02, 0.095, 0.14);
  group.add(scroll);

  // Red wax seal & ribbon on scroll
  const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 12), sealMat);
  ribbon.rotation.z = Math.PI / 2;
  ribbon.rotation.y = 0.32;
  ribbon.position.set(0.02, 0.095, 0.14);
  group.add(ribbon);

  const waxSeal = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 12), sealMat);
  waxSeal.position.set(0.14, 0.065, -0.05);
  group.add(waxSeal);

  // Pulsing golden aura ring right around the documents on the table
  const auraRing = new THREE.Mesh(
    new THREE.RingGeometry(0.42, 0.58, 28),
    new THREE.MeshBasicMaterial({
      color: 0xffd56b,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
    })
  );
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.set(0, 0.012, 0);
  group.add(auraRing);

  // Floating overhead Mission Indicator pointing down at the documents
  const beaconGroup = new THREE.Group();
  beaconGroup.position.set(0, 0.92, 0);

  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xffe07a,
    emissive: 0xffb833,
    emissiveIntensity: 1.65,
    roughness: 0.25,
  });

  const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), beaconMat);
  diamond.position.y = 0.24;
  beaconGroup.add(diamond);

  const downArrow = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.28, 4), beaconMat);
  downArrow.rotation.x = Math.PI;
  downArrow.position.y = -0.06;
  beaconGroup.add(downArrow);

  group.add(beaconGroup);

  const glowLight = new THREE.PointLight(0xffcf63, 2.4, 6.5, 1.5);
  glowLight.position.set(0, 0.55, 0.1);
  group.add(glowLight);

  return { group, beaconGroup, auraRing, glowLight };
}

export function buildRubberYardProps(tex: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x26231f,
    roughness: 0.78,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    map: tex.barkMap,
    color: 0x62442a,
    roughness: 0.9,
  });

  // Stacked rubber bales ("peles de borracha") & crates
  for (let i = 0; i < 6; i++) {
    const rx = (i % 3) * 1.1 - 1.1;
    const rz = Math.floor(i / 3) * 1.2 - 0.6;
    const bale = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), rubberMat);
    bale.scale.set(1.1, 0.75, 1.0);
    bale.position.set(rx, 0.34, rz);
    bale.castShadow = true;
    g.add(bale);
  }

  const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 1.9, 8), woodMat);
  stake.position.set(1.6, 0.95, 0.4);
  stake.castShadow = true;
  g.add(stake);

  const crate = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.75, 0.85), woodMat);
  crate.position.set(-1.7, 0.38, 1.1);
  crate.castShadow = true;
  g.add(crate);

  return g;
}

export function buildPortTransportBoat(tex: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({
    map: tex.barkMap,
    color: 0x523926,
    roughness: 0.8,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xc29349,
    roughness: 0.7,
  });

  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.85, 5.8), hullMat);
  hull.position.y = 0.25;
  hull.castShadow = true;
  g.add(hull);

  const prow = new THREE.Mesh(new THREE.ConeGeometry(1.2, 1.6, 4), hullMat);
  prow.rotation.x = Math.PI / 2;
  prow.rotation.y = Math.PI / 4;
  prow.scale.set(1, 1, 0.55);
  prow.position.set(0, 0.28, 3.6);
  g.add(prow);

  const cabinRoof = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.12, 2.4), trimMat);
  cabinRoof.position.set(0, 1.85, -0.5);
  g.add(cabinRoof);

  [
    [-0.82, -1.6],
    [0.82, -1.6],
    [-0.82, 0.6],
    [0.82, 0.6],
  ].forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.35, 6), trimMat);
    post.position.set(px, 1.2, pz);
    g.add(post);
  });

  const lantern = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 8, 8),
    new THREE.MeshStandardMaterial({
      color: 0xffd786,
      emissive: 0xffaa38,
      emissiveIntensity: 2.0,
    })
  );
  lantern.position.set(0, 2.05, 0.65);
  g.add(lantern);

  const bowLight = new THREE.PointLight(0xffb554, 2.5, 13, 1.6);
  bowLight.position.set(0, 2.2, 0.8);
  g.add(bowLight);

  return g;
}
