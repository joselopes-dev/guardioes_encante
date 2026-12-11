import * as THREE from 'three';
import { EndingId } from '../types/game';
import { ProceduralTextureSet } from './textures';

export const ULTIMO_WATER_Y = 0.0;

/**
 * Walkable natural bridges over the luminous central river in O Último Encante.
 */
export function ultimoBridgeSurfaceAt(x: number, z: number): number | null {
  // Primary Sanctuary Bridge (Etapa A choke point at z ~ -1.0)
  if (x >= 2.2 && x <= 11.2 && z >= -2.7 && z <= 0.7) {
    const t = (x - 2.2) / 9.0;
    return 0.48 + Math.sin(t * Math.PI) * 0.46;
  }
  // South Root-Stone Crossing toward East Ruins
  if (x >= 2.4 && x <= 11.0 && z >= 7.2 && z <= 10.2) {
    const t = (x - 2.4) / 8.6;
    return 0.42 + Math.sin(t * Math.PI) * 0.36;
  }
  return null;
}

/**
 * Deterministic terrain height for Chapter VI (O Último Encante).
 * Bounds: [-34..+34] in X and Z.
 */
export function ultimoGroundHeightAt(x: number, z: number): number {
  const micro =
    Math.sin(x * 0.11) * Math.cos(z * 0.09) * 0.11 +
    Math.sin(x * 0.24 - z * 0.19) * 0.04;

  // Central Sanctuary Island (0, 0)
  const centerDist = Math.hypot(x, z);
  const sanctuaryMound =
    centerDist < 6.0 ? 0.42 * Math.cos((centerDist / 6.0) * (Math.PI / 2)) : 0;

  // Luminous Central River meandering around x ~ 6.6 from z = -12.5 to z = 20
  let riverDip = 0;
  if (z > -13.0 && z < 21.0) {
    const riverCenterX = 6.6 + Math.sin(z * 0.16) * 0.95;
    const dx = Math.abs(x - riverCenterX);
    if (dx < 3.4) {
      riverDip = -1.25 * Math.cos((dx / 3.4) * (Math.PI / 2));
    }
  }

  // Southern Deep Lagoon for Cobra Grande centered around (-5.0, 22.5)
  // Shore sits around z ~ 17.2 so c6_lago_cobra_grande (-5.0, 17.5) is shallow bank.
  const lagoonDist = Math.hypot((x + 5.0) * 0.8, z - 22.8);
  const lagoonDip =
    lagoonDist < 6.2 ? -1.45 * Math.cos((lagoonDist / 6.2) * (Math.PI / 2)) : 0;

  // Waterfall cliff backing south of lagoon (-5.0, 29.0)
  const cliffDist = Math.hypot((x + 5.0) * 0.72, z - 29.2);
  const cliffRise = cliffDist < 5.5 ? (1 - cliffDist / 5.5) * 4.4 : 0;

  // Ancestral Lookout Knoll (-14.5, 9.5)
  const lookoutDist = Math.hypot(x + 14.5, z - 9.5);
  const lookoutRise =
    lookoutDist < 4.5 ? 0.65 * Math.cos((lookoutDist / 4.5) * (Math.PI / 2)) : 0;

  // Firmino Fortified Camp Plateau (x ~ 21, z ~ -14.5)
  const campDist = Math.hypot((x - 21.5) * 0.75, (z + 14.5) * 0.82);
  const campRise = campDist < 6.5 ? 0.48 * Math.cos((campDist / 6.5) * (Math.PI / 2)) : 0;

  // Outer valley rim elevation
  const radial = Math.hypot(x, z);
  const rimRise = radial > 28.5 ? (radial - 28.5) * 0.14 : 0;

  return (
    0.32 +
    Math.min(riverDip, lagoonDip) +
    sanctuaryMound +
    lookoutRise +
    campRise +
    cliffRise +
    rimRise +
    micro
  );
}

export function buildNaturalStoneBridge(
  tex: ProceduralTextureSet,
  span = 9.0,
  zCenter = -1.0
): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    map: tex.barkMap,
    color: 0x3b4540,
    roughness: 0.9,
  });
  const mossMat = new THREE.MeshStandardMaterial({
    map: tex.foliageMap,
    color: 0x2d5e43,
    roughness: 0.85,
  });
  const rootMat = new THREE.MeshStandardMaterial({
    map: tex.barkMap,
    color: 0x4c3b2c,
    roughness: 0.92,
  });

  const steps = 12;
  for (let i = 0; i < steps; i++) {
    const t = i / (steps - 1);
    const x = -span * 0.5 + t * span;
    const y = 0.4 + Math.sin(t * Math.PI) * 0.46;
    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(span / steps + 0.14, 0.26, 3.3),
      i % 3 === 0 ? stoneMat : rootMat
    );
    slab.position.set(x, y, zCenter);
    slab.rotation.z = Math.cos(t * Math.PI) * 0.12;
    slab.castShadow = true;
    slab.receiveShadow = true;
    g.add(slab);
  }

  [-1.6, 1.6].forEach((zOff) => {
    const rail = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.18, span + 0.4, 8),
      rootMat
    );
    rail.rotation.z = Math.PI / 2;
    rail.position.set(0, 1.05, zCenter + zOff);
    g.add(rail);

    const moss = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), mossMat);
    moss.position.set(0, 1.22, zCenter + zOff);
    g.add(moss);
  });

  return g;
}

export interface CoracaoSanctuaryRig {
  group: THREE.Group;
  update: (
    elapsed: number,
    healingRatio: number,
    endingId: EndingId | null,
    awakeningActive: boolean
  ) => void;
}

export function buildCoracaoSanctuaryShrine(tex: ProceduralTextureSet): CoracaoSanctuaryRig {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    map: tex.barkMap,
    color: 0x2e3b38,
    roughness: 0.88,
  });
  const rootMat = new THREE.MeshStandardMaterial({
    map: tex.barkMap,
    color: 0x453528,
    roughness: 0.9,
  });
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x70f5d8,
    emissive: 0x269d85,
    emissiveIntensity: 1.8,
    roughness: 0.18,
  });
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xc89b4b,
    emissive: 0x8f6621,
    emissiveIntensity: 1.2,
    roughness: 0.3,
  });

  const dais1 = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 4.2, 0.45, 12), stoneMat);
  dais1.position.y = 0.22;
  dais1.receiveShadow = true;
  group.add(dais1);

  const dais2 = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.6, 0.42, 10), stoneMat);
  dais2.position.y = 0.62;
  dais2.receiveShadow = true;
  group.add(dais2);

  // 4 curving ancestral root arches framing the central heart
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2 + Math.PI / 4;
    const arch = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.45, 4.6, 8), rootMat);
    arch.position.set(Math.cos(angle) * 2.5, 2.45, Math.sin(angle) * 2.5);
    arch.rotation.z = Math.cos(angle) * 0.42;
    arch.rotation.x = -Math.sin(angle) * 0.42;
    arch.castShadow = true;
    group.add(arch);
  }

  const coreCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 1), coreMat);
  coreCrystal.position.y = 2.65;
  group.add(coreCrystal);

  const ringOuter = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.07, 8, 28), ringMat);
  ringOuter.position.y = 2.65;
  group.add(ringOuter);

  const ringInner = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.05, 8, 24), coreMat);
  ringInner.position.y = 2.65;
  group.add(ringInner);

  const heartLight = new THREE.PointLight(0x62e6b8, 3.2, 26, 1.4);
  heartLight.position.set(0, 3.2, 0);
  group.add(heartLight);

  return {
    group,
    update: (elapsed, healingRatio, endingId, awakeningActive) => {
      const pulse = 1 + Math.sin(elapsed * (awakeningActive ? 4.2 : 2.1)) * 0.08;
      coreCrystal.scale.setScalar(pulse);
      coreCrystal.rotation.y = elapsed * (awakeningActive ? 1.6 : 0.75);
      coreCrystal.position.y = 2.65 + Math.sin(elapsed * 1.8) * 0.14;

      ringOuter.rotation.x = elapsed * 0.55;
      ringOuter.rotation.y = elapsed * 0.7;
      ringInner.rotation.z = -elapsed * 0.9;
      ringInner.rotation.x = Math.PI / 3 + Math.sin(elapsed * 0.5) * 0.25;

      if (endingId === 'encante_perdido') {
        coreMat.color.setHex(0x8c706b);
        coreMat.emissive.setHex(0x522a24);
        coreMat.emissiveIntensity = 0.55;
        heartLight.color.setHex(0xb86b58);
        heartLight.intensity = 1.2;
      } else if (endingId === 'sacrificio_floresta') {
        coreMat.color.setHex(0xf2cb77);
        coreMat.emissive.setHex(0xc89b4b);
        coreMat.emissiveIntensity = 2.2;
        heartLight.color.setHex(0xf2cb77);
        heartLight.intensity = 3.6;
      } else if (endingId === 'equilibrio_restaurado' || healingRatio >= 0.99) {
        coreMat.color.setHex(0x88ffcf);
        coreMat.emissive.setHex(0x4de8aa);
        coreMat.emissiveIntensity = 2.5;
        heartLight.color.setHex(0x7effcf);
        heartLight.intensity = 4.2;
      } else {
        // Partially threatened initially, brightens with each restored site
        const r = Math.round(THREE.MathUtils.lerp(0xc4, 0x62, healingRatio));
        const g = Math.round(THREE.MathUtils.lerp(0x5e, 0xe6, healingRatio));
        const b = Math.round(THREE.MathUtils.lerp(0x4a, 0xb8, healingRatio));
        const hex = (r << 16) | (g << 8) | b;
        coreMat.emissive.setHex(hex);
        coreMat.emissiveIntensity = 1.3 + healingRatio * 1.1 + (awakeningActive ? 0.5 : 0);
        heartLight.color.setHex(hex);
        heartLight.intensity = 2.2 + healingRatio * 1.6;
      }
    },
  };
}

export interface ProtectionSiteRig {
  group: THREE.Group;
  update: (elapsed: number, restored: boolean) => void;
}

export function buildProtectionSiteShrine(tex: ProceduralTextureSet): ProtectionSiteRig {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    map: tex.barkMap,
    color: 0x333c39,
    roughness: 0.9,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x382825,
    metalness: 0.6,
    roughness: 0.65,
  });
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0xd96e52,
    emissive: 0x8f3422,
    emissiveIntensity: 1.2,
    roughness: 0.25,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.5, 0.45, 7), stoneMat);
  base.position.y = 0.22;
  group.add(base);

  const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.5, 0.72), stoneMat);
  pillar.position.y = 1.45;
  pillar.castShadow = true;
  group.add(pillar);

  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), crystalMat);
  crystal.position.y = 3.1;
  group.add(crystal);

  // Corruption iron spikes placed by Firmino's men — hidden once restored
  const corruptionGroup = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + 0.35;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.14, 1.35, 6), ironMat);
    spike.position.set(Math.cos(a) * 1.05, 0.7, Math.sin(a) * 1.05);
    spike.rotation.z = -Math.cos(a) * 0.35;
    spike.rotation.x = Math.sin(a) * 0.35;
    corruptionGroup.add(spike);
  }
  group.add(corruptionGroup);

  const glow = new THREE.PointLight(0xd96e52, 1.4, 12, 1.5);
  glow.position.set(0, 2.5, 0.4);
  group.add(glow);

  return {
    group,
    update: (elapsed, restored) => {
      corruptionGroup.visible = !restored;
      crystal.rotation.y = elapsed * (restored ? 1.5 : 0.4);
      crystal.position.y = 3.1 + Math.sin(elapsed * 2.2) * 0.12;
      if (restored) {
        crystalMat.color.setHex(0x7cf5c2);
        crystalMat.emissive.setHex(0x36c78c);
        crystalMat.emissiveIntensity = 2.2;
        glow.color.setHex(0x7cf5c2);
        glow.intensity = 2.6;
      } else {
        crystalMat.color.setHex(0xd96e52);
        crystalMat.emissive.setHex(0x8f3422);
        crystalMat.emissiveIntensity = 1.0 + Math.sin(elapsed * 3.1) * 0.3;
        glow.color.setHex(0xd96e52);
        glow.intensity = 1.35;
      }
    },
  };
}

export function buildFirminoFortCamp(tex: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    map: tex.barkMap,
    color: 0x5c432d,
    roughness: 0.9,
  });
  const canvasMat = new THREE.MeshStandardMaterial({
    color: 0x9b8d72,
    roughness: 0.88,
  });
  const crateMat = new THREE.MeshStandardMaterial({
    map: tex.barkMap,
    color: 0x7a5c3a,
    roughness: 0.85,
  });

  // Command Tent at local (2, 0, -4)
  const tentBody = new THREE.Mesh(new THREE.ConeGeometry(2.6, 2.9, 4), canvasMat);
  tentBody.rotation.y = Math.PI / 4;
  tentBody.position.set(2.0, 1.45, -4.0);
  tentBody.castShadow = true;
  tentBody.receiveShadow = true;
  g.add(tentBody);

  // Wooden crates + gunpowder barrels
  const crateCoords: [number, number, number][] = [
    [-2.5, 0.45, -1.5],
    [-1.4, 0.45, -2.0],
    [-2.0, 1.25, -1.7],
    [3.8, 0.45, -1.0],
  ];
  crateCoords.forEach(([cx, cy, cz]) => {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.9, 0.95), crateMat);
    box.position.set(cx, cy, cz);
    box.castShadow = true;
    g.add(box);
  });

  // Palisade logs framing east & north side
  for (let i = -5; i <= 5; i++) {
    const logN = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 2.3, 7), woodMat);
    logN.position.set(i * 0.95, 1.15, -6.5);
    logN.castShadow = true;
    g.add(logN);
  }

  // Camp watchtower lantern
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.2, 7), woodMat);
  pole.position.set(-0.5, 1.6, 0.5);
  g.add(pole);

  const lantern = new THREE.PointLight(0xffb454, 2.4, 18, 1.5);
  lantern.position.set(-0.5, 3.1, 0.5);
  g.add(lantern);

  return g;
}

export function buildDefenseBarricade(tex: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({
    map: tex.barkMap,
    color: 0x6b4f34,
    roughness: 0.9,
  });

  [-1.1, 0, 1.1].forEach((zOff) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.45, 7), woodMat);
    post.position.set(0, 0.72, zOff);
    post.rotation.z = -0.35;
    post.castShadow = true;
    g.add(post);
  });

  const cross = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 2.8), woodMat);
  cross.position.set(0.1, 0.75, 0);
  cross.castShadow = true;
  g.add(cross);

  return g;
}

export function buildSabotageSpikes(tex: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x3b2d2a,
    metalness: 0.65,
    roughness: 0.6,
  });
  const kegMat = new THREE.MeshStandardMaterial({
    map: tex.barkMap,
    color: 0x703428,
    roughness: 0.82,
  });

  [-0.7, 0.7].forEach((xOff) => {
    const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 1.9, 7), ironMat);
    stake.position.set(xOff, 0.9, 0);
    stake.castShadow = true;
    g.add(stake);
  });

  const keg = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.82, 10), kegMat);
  keg.position.set(0, 0.42, 0.55);
  keg.castShadow = true;
  g.add(keg);

  return g;
}
