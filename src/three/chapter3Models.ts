import * as THREE from 'three';
import { ProceduralTextureSet } from './textures';

/**
 * Deterministic terrain height for Chapter III (O Coração da Mata).
 * Central sacred plateau around Sumaúma-Mãe (x=0, z=0), ring depression with
 * glowing mist fissures around r=9..13, and raised outer ancient stone perimeter.
 */
export function heartGroundHeightAt(x: number, z: number): number {
  const dist = Math.hypot(x, z);
  const micro =
    Math.sin(x * 0.12) * Math.cos(z * 0.11) * 0.18 +
    Math.cos(x * 0.23 - z * 0.18) * 0.07;

  // Central dais plateau
  const dais = dist < 4.5 ? 0.48 * Math.cos((dist / 4.5) * (Math.PI / 2)) : 0;

  // Sacred mirror pool depression at (-8.5, 11.5)
  const poolDist = Math.hypot(x + 8.5, z - 11.5);
  const poolDip = poolDist < 4.5 ? -0.65 * Math.cos((poolDist / 4.5) * (Math.PI / 2)) : 0;

  // Gentle outer sanctuary rim
  const rim = dist > 20 ? (dist - 20) * 0.16 : 0;

  return dais + poolDip + rim + micro;
}

export interface SumaumaMotherRig {
  group: THREE.Group;
  heartOrb: THREE.Mesh;
  heartLight: THREE.PointLight;
  update: (elapsed: number, sealsActive: number, completed: boolean) => void;
}

/**
 * Colossal multi-part Sumaúma-Mãe Mother Tree at (0, 0) with buttress roots,
 * carved heart altar, glowing canopy veins, and floating Coração do Encante orb.
 */
export function buildSumaumaMotherTree(textures: ProceduralTextureSet): SumaumaMotherRig {
  const group = new THREE.Group();

  const barkMat = new THREE.MeshStandardMaterial({
    map: textures.barkMap,
    bumpMap: textures.barkBump,
    bumpScale: 0.22,
    color: 0x3b2c1f,
    roughness: 0.92,
  });
  const leafMat = new THREE.MeshStandardMaterial({
    map: textures.foliageMap,
    color: 0x24462c,
    roughness: 0.84,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x39443e,
    roughness: 0.88,
  });

  // Main towering trunk (composite 3 sections)
  const lowerTrunk = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 2.55, 7.5, 12), barkMat);
  lowerTrunk.position.y = 3.75;
  lowerTrunk.castShadow = true;
  lowerTrunk.receiveShadow = true;
  group.add(lowerTrunk);

  const upperTrunk = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.65, 7.5, 10), barkMat);
  upperTrunk.position.y = 11.0;
  upperTrunk.castShadow = true;
  group.add(upperTrunk);

  // 6 Buttress Roots radiating outwards
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2 + 0.25;
    const root = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.8, 3.8), barkMat);
    root.position.set(Math.sin(ang) * 2.35, 1.15, Math.cos(ang) * 2.35);
    root.rotation.y = ang;
    root.rotation.x = 0.42;
    root.castShadow = true;
    root.receiveShadow = true;
    group.add(root);
  }

  // Sweeping Canopy Clusters
  const crownCoords: [number, number, number, number][] = [
    [0, 15.2, 0, 5.4],
    [-3.4, 14.0, 2.2, 3.8],
    [3.5, 14.2, -2.0, 3.9],
    [0.5, 13.8, 3.6, 3.5],
    [-2.5, 14.4, -3.1, 3.6],
  ];
  crownCoords.forEach(([cx, cy, cz, r]) => {
    const canopy = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), leafMat);
    canopy.position.set(cx, cy, cz);
    canopy.scale.set(1.2, 0.72, 1.2);
    group.add(canopy);
  });

  // Carved Stone Altar directly in front of the trunk (+Z side)
  const altarBase = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.75, 0.55, 8), stoneMat);
  altarBase.position.set(0, 0.28, 3.3);
  altarBase.receiveShadow = true;
  group.add(altarBase);

  const altarPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.62, 1.05, 8), stoneMat);
  altarPedestal.position.set(0, 1.0, 3.3);
  altarPedestal.castShadow = true;
  group.add(altarPedestal);

  // Floating Coração do Encante Orb
  const orbMat = new THREE.MeshStandardMaterial({
    color: 0x6ce8be,
    emissive: 0x3ec896,
    emissiveIntensity: 1.5,
    roughness: 0.18,
    metalness: 0.25,
  });
  const heartOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 1), orbMat);
  heartOrb.position.set(0, 2.05, 3.3);
  group.add(heartOrb);

  const heartLight = new THREE.PointLight(0x62e6b8, 3.8, 18, 1.5);
  heartLight.position.set(0, 2.4, 3.5);
  group.add(heartLight);

  const update = (elapsed: number, sealsActive: number, completed: boolean) => {
    heartOrb.rotation.y = elapsed * (completed ? 1.8 : 0.75);
    heartOrb.position.y = 2.05 + Math.sin(elapsed * 2.1) * 0.12;
    const mat = heartOrb.material as THREE.MeshStandardMaterial;
    if (completed) {
      mat.color.setHex(0xffd26e);
      mat.emissive.setHex(0xf2aa3d);
      mat.emissiveIntensity = 2.8;
      heartLight.color.setHex(0xffcf6e);
      heartLight.intensity = 6.5 + Math.sin(elapsed * 4) * 0.8;
    } else {
      const intensity = 1.2 + sealsActive * 0.55;
      mat.emissiveIntensity = intensity;
      heartLight.intensity = 3.2 + sealsActive * 1.1;
    }
  };

  return { group, heartOrb, heartLight, update };
}

export interface SealPillarRig {
  group: THREE.Group;
  ring: THREE.Mesh;
  light: THREE.PointLight;
  setActivated: (active: boolean, elapsed: number) => void;
}

export function buildSealPillar(): SealPillarRig {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x36423d,
    roughness: 0.9,
  });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.2, 0.36, 7), stoneMat);
  base.position.y = 0.18;
  base.receiveShadow = true;
  group.add(base);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.52, 2.6, 6), stoneMat);
  shaft.position.y = 1.55;
  shaft.castShadow = true;
  group.add(shaft);

  const ringMat = new THREE.MeshStandardMaterial({
    color: 0x62736d,
    emissive: 0x1c3a32,
    emissiveIntensity: 0.5,
    roughness: 0.35,
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.055, 8, 20), ringMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 2.25;
  group.add(ring);

  const light = new THREE.PointLight(0x52e0a8, 0.8, 10, 1.6);
  light.position.set(0, 2.35, 0);
  group.add(light);

  const setActivated = (active: boolean, elapsed: number) => {
    const m = ring.material as THREE.MeshStandardMaterial;
    if (active) {
      m.color.setHex(0x88f5c8);
      m.emissive.setHex(0x4be6a6);
      m.emissiveIntensity = 2.2;
      light.intensity = 4.2;
      ring.position.y = 2.3 + Math.sin(elapsed * 2.5) * 0.09;
      ring.rotation.z = elapsed * 1.1;
    } else {
      m.color.setHex(0x62736d);
      m.emissive.setHex(0x28473d);
      m.emissiveIntensity = 0.65;
      light.intensity = 1.1;
    }
  };

  return { group, ring, light, setActivated };
}

export function buildSabotageCharge(): { group: THREE.Group; spark: THREE.Mesh } {
  const group = new THREE.Group();
  const crateMat = new THREE.MeshStandardMaterial({ color: 0x6b2620, roughness: 0.82 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x4d3826, roughness: 0.9 });

  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.68, 0.78), crateMat);
  crate.position.y = 0.34;
  crate.castShadow = true;
  group.add(crate);

  const keg = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.72, 10), woodMat);
  keg.position.set(0.55, 0.36, 0.15);
  keg.castShadow = true;
  group.add(keg);

  const spark = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 8, 8),
    new THREE.MeshStandardMaterial({
      color: 0xff7038,
      emissive: 0xff4514,
      emissiveIntensity: 2.2,
    })
  );
  spark.position.set(0, 0.78, 0);
  group.add(spark);

  return { group, spark };
}
