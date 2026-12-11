import * as THREE from 'three';
import { CharacterId, FacialExpression } from '../types/game';
import { CharacterTextureSet, createCharacterTextures } from './characterTextures';
import { ProceduralTextureSet } from './textures';

export interface ArticulatedCharacterRig {
  group: THREE.Group;
  lod: THREE.LOD;
  skeletonRoot: THREE.Group;
  skeleton: THREE.Skeleton;
  bones: Record<string, THREE.Bone>;
  skinnedMeshes: THREE.SkinnedMesh[];
  lanternLight: THREE.PointLight | null;
  lanternFlameMesh: THREE.Mesh | null;
  bowMesh: THREE.Group | null;
  drawnArrowMesh: THREE.Group | null;
  staffMesh: THREE.Group | null;
  setExpression: (expr: FacialExpression, elapsed: number, delta: number) => void;
  setWetness: (raining: boolean) => void;
  updateLOD: (camera: THREE.Camera) => void;
  dispose: () => void;
}

interface LoftRing {
  cx: number;
  cy: number;
  cz: number;
  rx: number;
  rz: number;
  /** Up to 4 [boneIndex, weight] pairs; weights are auto-normalized to 1.0 */
  weights: [number, number][];
  /** Optional angular weighting callback for circumferential blending (e.g. skirt over thighs) */
  angleWeights?: (angleRad: number) => [number, number][];
  pleatAmp?: number;
  pleatFreq?: number;
}

/**
 * Builds a continuous watertight lofted BufferGeometry with smooth multi-bone
 * skinIndex & skinWeight attributes in skeletonRoot rest-pose space.
 */
function createSkinnedLoftGeometry(
  rings: LoftRing[],
  radialSegments = 20,
  capEnds = false
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const skinIndices: number[] = [];
  const skinWeights: number[] = [];
  const indices: number[] = [];

  const ringCount = rings.length;
  const stride = radialSegments + 1;

  const pushWeight4 = (raw: [number, number][]) => {
    const sorted = raw
      .filter((w) => w[1] > 0.0001)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);
    const sum = sorted.reduce((acc, w) => acc + w[1], 0) || 1;
    for (let k = 0; k < 4; k++) {
      if (k < sorted.length) {
        skinIndices.push(sorted[k][0]);
        skinWeights.push(sorted[k][1] / sum);
      } else {
        skinIndices.push(0);
        skinWeights.push(0);
      }
    }
  };

  for (let r = 0; r < ringCount; r++) {
    const ring = rings[r];
    const v = ringCount > 1 ? r / (ringCount - 1) : 0;
    for (let s = 0; s <= radialSegments; s++) {
      const u = s / radialSegments;
      const theta = u * Math.PI * 2;
      let pleat = 1;
      if (ring.pleatAmp && ring.pleatFreq) {
        pleat += Math.sin(theta * ring.pleatFreq) * ring.pleatAmp;
      }
      const x = ring.cx + Math.cos(theta) * ring.rx * pleat;
      const z = ring.cz + Math.sin(theta) * ring.rz * pleat;
      const y = ring.cy;
      positions.push(x, y, z);
      uvs.push(u, v);
      const wList = ring.angleWeights ? ring.angleWeights(theta) : ring.weights;
      pushWeight4(wList);
    }
  }

  for (let r = 0; r < ringCount - 1; r++) {
    for (let s = 0; s < radialSegments; s++) {
      const a = r * stride + s;
      const b = a + 1;
      const c = (r + 1) * stride + s;
      const d = c + 1;
      // Counter-clockwise outward winding
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  if (capEnds && ringCount >= 2) {
    // Bottom cap
    const botCenterIdx = positions.length / 3;
    const bot = rings[0];
    positions.push(bot.cx, bot.cy, bot.cz);
    uvs.push(0.5, 0);
    pushWeight4(bot.weights);
    for (let s = 0; s < radialSegments; s++) {
      indices.push(botCenterIdx, s + 1, s);
    }

    // Top cap
    const topCenterIdx = positions.length / 3;
    const top = rings[ringCount - 1];
    const topBase = (ringCount - 1) * stride;
    positions.push(top.cx, top.cy, top.cz);
    uvs.push(0.5, 1);
    pushWeight4(top.weights);
    for (let s = 0; s < radialSegments; s++) {
      indices.push(topCenterIdx, topBase + s, topBase + s + 1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a non-skinned contoured Lathe geometry for rigid sub-parts (head accessories, vials, etc.).
 */
function createContouredLathe(
  profile: [number, number][],
  radialSegments = 16,
  scaleX = 1,
  scaleZ = 1,
  pleatAmp = 0,
  pleatFreq = 0
): THREE.BufferGeometry {
  const pts = profile.map(([r, y]) => new THREE.Vector2(Math.max(0.002, r), y));
  const geo = new THREE.LatheGeometry(pts, radialSegments);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let vx = pos.getX(i) * scaleX;
    let vz = pos.getZ(i) * scaleZ;
    const vy = pos.getY(i);
    if (pleatAmp > 0 && pleatFreq > 0) {
      const ang = Math.atan2(vz, vx);
      const wave = 1 + Math.sin(ang * pleatFreq) * pleatAmp;
      vx *= wave;
      vz *= wave;
    }
    pos.setXYZ(i, vx, vy, vz);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpts an organic human cranium with jaw taper, cheekbones, brow ridge, nose bridge and eye sockets.
 */
function createSculptedHeadGeometry(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.112, 28, 22);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    y *= 1.18;
    z *= 1.05;
    x *= 0.9;

    // Taper lower jaw & chin
    if (y < -0.01) {
      const jawFactor = Math.min(1, (-y - 0.01) / 0.12);
      x *= 1 - jawFactor * 0.38;
      if (z > 0) z *= 1 - jawFactor * 0.12;
    }

    // Cheekbones fullness
    if (y > -0.03 && y < 0.03 && z > 0.04) {
      const cheekBump = Math.exp(-((Math.abs(x) - 0.052) ** 2) / 0.0011) * 0.011;
      z += cheekBump;
    }

    // Eye socket depression so eyeballs & eyelids sit naturally inside orbital ridge
    if (y > 0.002 && y < 0.048 && z > 0.055) {
      const eyeSocket = Math.exp(-((Math.abs(x) - 0.036) ** 2 + (y - 0.022) ** 2) / 0.00072);
      z -= eyeSocket * 0.022;
    }

    // Nose bridge & tip
    if (Math.abs(x) < 0.02 && y > -0.026 && y < 0.03 && z > 0.06) {
      const noseProfile = Math.max(0, 1 - Math.abs(x) / 0.02);
      const verticalShape = Math.sin(((y + 0.026) / 0.056) * Math.PI);
      z += noseProfile * verticalShape * 0.025;
    }

    // Chin forward definition
    if (Math.abs(x) < 0.03 && y < -0.065 && z > 0.02) {
      z += 0.011;
    }

    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Full-coverage sculpted hair cap covering crown, temples, sides behind ears, and nape
 * with a clean frontal hairline cutout so zero bare cranium/nape peeks through.
 */
function createFullHairCapGeometry(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.119, 28, 22);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    y *= 1.2;
    z *= 1.09;
    x *= 0.94;

    // Carve smooth frontal face opening above browline and inward of temples
    if (z > 0.015 && y < 0.088) {
      const sideBlend = Math.min(1, Math.max(0, (Math.abs(x) - 0.046) / 0.048));
      const tuck = 1 - sideBlend;
      if (y < 0.052) {
        z = Math.min(z, 0.014 + sideBlend * 0.042);
        x *= 0.86 + sideBlend * 0.13;
      } else {
        const partDip = Math.exp(-(x * x) / 0.0009) * 0.012;
        if (y < 0.068 - partDip) {
          z -= tuck * 0.032;
        }
      }
    }

    // Extend back hair smoothly down the nape
    if (z < -0.02 && y < 0) {
      y -= 0.028 * Math.min(1, (-z - 0.02) / 0.08);
      z -= 0.012;
    }

    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpted twisted hair braid geometry along a 3D curve.
 */
function createBraidGeometry(curve: THREE.CatmullRomCurve3, baseRadius = 0.021): THREE.BufferGeometry {
  const geo = new THREE.TubeGeometry(curve, 22, baseRadius, 10, false);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const u = uv.getX(i); // along length
    const v = uv.getY(i); // around circumference
    const taper = 1 - u * 0.42;
    const braidPlait = 1 + Math.sin(u * Math.PI * 18 + v * Math.PI * 4) * 0.14;
    const center = curve.getPointAt(Math.min(1, Math.max(0, u)));
    const dx = pos.getX(i) - center.x;
    const dy = pos.getY(i) - center.y;
    const dz = pos.getZ(i) - center.z;
    const scale = taper * braidPlait;
    pos.setXYZ(i, center.x + dx * scale, center.y + dy * scale, center.z + dz * scale);
  }
  geo.computeVertexNormals();
  return geo;
}

function createExtrudedPalm(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.031, 0);
  shape.lineTo(0.031, 0);
  shape.lineTo(0.035, -0.062);
  shape.quadraticCurveTo(0, -0.071, -0.035, -0.062);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.02,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -0.01);
  geo.computeVertexNormals();
  return geo;
}

function createExtrudedFoot(isBoot: boolean): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.04, -0.052);
  shape.quadraticCurveTo(-0.044, 0.04, -0.036, 0.128);
  shape.quadraticCurveTo(0, 0.165, 0.036, 0.128);
  shape.quadraticCurveTo(0.044, 0.04, 0.04, -0.052);
  shape.quadraticCurveTo(0, -0.068, -0.04, -0.052);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: isBoot ? 0.055 : 0.034,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.009,
    bevelSegments: 3,
  });
  geo.rotateX(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

export function buildSkeletalCharacterRig(
  characterId: CharacterId,
  worldTextures: ProceduralTextureSet,
  maxAnisotropy = 4
): ArticulatedCharacterRig {
  const charTex: CharacterTextureSet = createCharacterTextures(characterId, maxAnisotropy);
  const rootGroup = new THREE.Group();
  rootGroup.name = `CharacterRoot_${characterId}`;

  // Ground contact shadow disc at y = 0.02
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.3, 1.3),
    new THREE.MeshBasicMaterial({
      map: worldTextures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.62,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.02;
  rootGroup.add(shadowPlane);

  // Calibrated PBR Materials (matte natural human skin without plastic glare)
  const skinMat = new THREE.MeshStandardMaterial({
    name: 'Skin',
    map: charTex.skinMap,
    bumpMap: charTex.skinBump,
    bumpScale: 0.008,
    roughness: 0.76,
    metalness: 0.0,
  });

  const faceMat = new THREE.MeshStandardMaterial({
    name: 'Face',
    map: charTex.faceMap,
    bumpMap: charTex.skinBump,
    bumpScale: 0.005,
    roughness: 0.74,
    metalness: 0.0,
  });

  const blouseMat = new THREE.MeshStandardMaterial({
    name: 'ClothPrimary',
    map: charTex.blouseMap,
    bumpMap: charTex.clothBump,
    bumpScale: 0.024,
    roughness: 0.85,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const skirtMat = new THREE.MeshStandardMaterial({
    name: 'ClothSecondary',
    map: charTex.skirtMap,
    bumpMap: charTex.clothBump,
    bumpScale: 0.028,
    roughness: 0.88,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const leatherMat = new THREE.MeshStandardMaterial({
    name: 'Leather',
    map: charTex.leatherMap,
    roughness: 0.58,
    metalness: 0.06,
  });

  const hairMat = new THREE.MeshStandardMaterial({
    name: 'Hair',
    map: charTex.hairMap,
    roughness: 0.7,
    metalness: 0.04,
  });

  const woodMat = new THREE.MeshStandardMaterial({
    name: 'Wood',
    map: charTex.woodMap,
    roughness: 0.6,
    metalness: 0.04,
  });

  const brassMat = new THREE.MeshStandardMaterial({
    name: 'Metal',
    color: 0xc29342,
    roughness: 0.32,
    metalness: 0.84,
  });

  const scarfMat = new THREE.MeshStandardMaterial({
    map: charTex.scarfMap,
    bumpMap: charTex.clothBump,
    bumpScale: 0.018,
    roughness: 0.86,
  });

  const beadBandMat = new THREE.MeshStandardMaterial({
    map: charTex.beadBandMap,
    roughness: 0.48,
    metalness: 0.08,
  });

  const sclMat = new THREE.MeshStandardMaterial({
    name: 'Eyes',
    color: 0xf2ece2,
    roughness: 0.22,
  });

  const irisMat = new THREE.MeshStandardMaterial({
    color: characterId === 'iara' ? 0x3b2416 : 0x2a1a10,
    roughness: 0.14,
  });

  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x090706 });

  const lipMat = new THREE.MeshStandardMaterial({
    color: characterId === 'iara' ? 0x7d4537 : 0x723d31,
    roughness: 0.54,
  });

  // ============================================================================
  // 23-BONE SKELETAL HIERARCHY (TRUE WEIGHTED THREE.SkinnedMesh RIG)
  // ============================================================================
  const skeletonRoot = new THREE.Group();
  skeletonRoot.name = 'CharacterSkeletonRoot';

  const boneList: THREE.Bone[] = [];
  const bones: Record<string, THREE.Bone> = {};
  const boneIdx: Record<string, number> = {};

  const makeBone = (name: string, parent: THREE.Object3D, x: number, y: number, z: number) => {
    const b = new THREE.Bone();
    b.name = name;
    b.position.set(x, y, z);
    parent.add(b);
    bones[name] = b;
    boneIdx[name] = boneList.length;
    boneList.push(b);
    return b;
  };

  const hips = makeBone('Hips', skeletonRoot, 0, 0.88, 0); // idx 0, world y=0.88
  const spine = makeBone('Spine', hips, 0, 0.14, 0); // idx 1, world y=1.02
  const chest = makeBone('Chest', spine, 0, 0.21, 0); // idx 2, world y=1.23
  const neck = makeBone('Neck', chest, 0, 0.195, 0.01); // idx 3, world (0, 1.425, 0.01)
  const head = makeBone('Head', neck, 0, 0.105, 0.014); // idx 4, world (0, 1.53, 0.024)

  const lShoulder = makeBone('LeftShoulder', chest, -0.11, 0.17, 0); // world x=-0.11, y=1.40
  const lUpperArm = makeBone('LeftUpperArm', lShoulder, -0.075, -0.02, 0); // world x=-0.185, y=1.38
  const lForearm = makeBone('LeftForearm', lUpperArm, 0, -0.26, 0); // world x=-0.185, y=1.12
  const lHand = makeBone('LeftHand', lForearm, 0, -0.23, 0); // world x=-0.185, y=0.89
  const lThumb = makeBone('LeftThumb', lHand, 0.026, -0.025, 0.02);
  const lFingers = makeBone('LeftFingers', lHand, 0, -0.064, 0.005);

  const rShoulder = makeBone('RightShoulder', chest, 0.11, 0.17, 0); // world x=0.11, y=1.40
  const rUpperArm = makeBone('RightUpperArm', rShoulder, 0.075, -0.02, 0); // world x=0.185, y=1.38
  const rForearm = makeBone('RightForearm', rUpperArm, 0, -0.26, 0); // world x=0.185, y=1.12
  const rHand = makeBone('RightHand', rForearm, 0, -0.23, 0); // world x=0.185, y=0.89
  const rThumb = makeBone('RightThumb', rHand, -0.026, -0.025, 0.02);
  const rFingers = makeBone('RightFingers', rHand, 0, -0.064, 0.005);

  const lThigh = makeBone('LeftThigh', hips, -0.095, -0.02, 0); // world x=-0.095, y=0.86
  const lShin = makeBone('LeftShin', lThigh, 0, -0.39, 0); // world x=-0.095, y=0.47
  const lFoot = makeBone('LeftFoot', lShin, 0, -0.39, 0); // world x=-0.095, y=0.08

  const rThigh = makeBone('RightThigh', hips, 0.095, -0.02, 0); // world x=0.095, y=0.86
  const rShin = makeBone('RightShin', rThigh, 0, -0.39, 0); // world x=0.095, y=0.47
  const rFoot = makeBone('RightFoot', rShin, 0, -0.39, 0); // world x=0.095, y=0.08

  skeletonRoot.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(boneList);
  const skinnedMeshes: THREE.SkinnedMesh[] = [];

  const registerSkinnedMesh = (name: string, geo: THREE.BufferGeometry, mat: THREE.Material) => {
    const mesh = new THREE.SkinnedMesh(geo, mat);
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.bind(skeleton);
    skeletonRoot.add(mesh);
    skinnedMeshes.push(mesh);
    return mesh;
  };

  // ============================================================================
  // 1. CONTINUOUS WEIGHTED SKINNED TORSO (Hips -> Spine -> Chest -> Neck)
  // ============================================================================
  const iHips = boneIdx.Hips;
  const iSpine = boneIdx.Spine;
  const iChest = boneIdx.Chest;
  const iNeck = boneIdx.Neck;
  const iHead = boneIdx.Head;

  const torsoGarmentGeo = createSkinnedLoftGeometry(
    [
      { cx: 0, cy: 0.78, cz: 0, rx: 0.145, rz: 0.112, weights: [[iHips, 1]] },
      { cx: 0, cy: 0.88, cz: 0, rx: 0.155, rz: 0.118, weights: [[iHips, 0.92], [iSpine, 0.08]] },
      { cx: 0, cy: 0.96, cz: 0, rx: 0.132, rz: 0.102, weights: [[iHips, 0.55], [iSpine, 0.45]] },
      { cx: 0, cy: 1.04, cz: 0, rx: 0.138, rz: 0.106, weights: [[iSpine, 0.85], [iHips, 0.15]] },
      { cx: 0, cy: 1.14, cz: 0.004, rx: 0.154, rz: 0.115, weights: [[iSpine, 0.52], [iChest, 0.48]] },
      { cx: 0, cy: 1.24, cz: 0.008, rx: 0.172, rz: 0.122, weights: [[iChest, 0.86], [iSpine, 0.14]] },
      { cx: 0, cy: 1.33, cz: 0.006, rx: 0.168, rz: 0.114, weights: [[iChest, 0.95], [iSpine, 0.05]] },
      ...(characterId === 'iara'
        ? [
            { cx: 0, cy: 1.39, cz: 0.006, rx: 0.138, rz: 0.098, weights: [[iChest, 0.88], [iNeck, 0.12]] } as LoftRing,
            { cx: 0, cy: 1.43, cz: 0.009, rx: 0.068, rz: 0.068, weights: [[iChest, 0.45], [iNeck, 0.55]] } as LoftRing,
          ]
        : [
            { cx: 0, cy: 1.37, cz: 0.005, rx: 0.132, rz: 0.094, weights: [[iChest, 0.92], [iNeck, 0.08]] } as LoftRing,
          ]),
    ],
    22,
    true
  );
  registerSkinnedMesh('SkirtTopGarment_Torso', torsoGarmentGeo, blouseMat);

  // Continuous anatomical Neck + Upper Chest Skin SkinnedMesh (natural human neck length)
  const neckSkinGeo = createSkinnedLoftGeometry(
    [
      { cx: 0, cy: 1.30, cz: 0.004, rx: 0.145, rz: 0.102, weights: [[iChest, 1]] },
      { cx: 0, cy: 1.38, cz: 0.006, rx: 0.126, rz: 0.092, weights: [[iChest, 0.82], [iNeck, 0.18]] },
      { cx: 0, cy: 1.425, cz: 0.01, rx: 0.064, rz: 0.064, weights: [[iChest, 0.35], [iNeck, 0.65]] },
      { cx: 0, cy: 1.475, cz: 0.014, rx: 0.052, rz: 0.054, weights: [[iNeck, 0.72], [iHead, 0.28]] },
      { cx: 0, cy: 1.525, cz: 0.02, rx: 0.056, rz: 0.058, weights: [[iNeck, 0.25], [iHead, 0.75]] },
      { cx: 0, cy: 1.57, cz: 0.024, rx: 0.06, rz: 0.062, weights: [[iHead, 1]] },
    ],
    18,
    false
  );
  registerSkinnedMesh('NeckSkinSkinnedMesh', neckSkinGeo, skinMat);

  // ============================================================================
  // 2. CONTINUOUS SKIRT SKINNED MESH (Dynamic Thigh-Follow Hem Weights!)
  // ============================================================================
  const iLThigh = boneIdx.LeftThigh;
  const iRThigh = boneIdx.RightThigh;

  const skirtHeightBot = characterId === 'iara' ? 0.38 : 0.56;
  const skirtBotR = characterId === 'iara' ? 0.29 : 0.22;

  const makeSkirtAngleWeights = (thighFollow: number) => (theta: number): [number, number][] => {
    const cosT = Math.cos(theta); // -1 = left (-X), +1 = right (+X)
    const lShare = Math.max(0, -cosT) * thighFollow;
    const rShare = Math.max(0, cosT) * thighFollow;
    const hipsShare = Math.max(0.25, 1 - lShare - rShare);
    return [
      [iHips, hipsShare],
      [iLThigh, lShare],
      [iRThigh, rShare],
    ];
  };

  const skirtGeo = createSkinnedLoftGeometry(
    [
      {
        cx: 0,
        cy: skirtHeightBot,
        cz: 0,
        rx: skirtBotR,
        rz: skirtBotR * 0.9,
        pleatAmp: characterId === 'iara' ? 0.052 : 0.032,
        pleatFreq: 10,
        weights: [[iHips, 1]],
        angleWeights: makeSkirtAngleWeights(0.42),
      },
      {
        cx: 0,
        cy: (skirtHeightBot + 0.72) * 0.5,
        cz: 0,
        rx: skirtBotR * 0.86,
        rz: skirtBotR * 0.78,
        pleatAmp: 0.038,
        pleatFreq: 10,
        weights: [[iHips, 1]],
        angleWeights: makeSkirtAngleWeights(0.32),
      },
      {
        cx: 0,
        cy: 0.76,
        cz: 0,
        rx: 0.215,
        rz: 0.172,
        pleatAmp: 0.022,
        pleatFreq: 10,
        weights: [[iHips, 1]],
        angleWeights: makeSkirtAngleWeights(0.24),
      },
      {
        cx: 0,
        cy: 0.87,
        cz: 0,
        rx: 0.176,
        rz: 0.138,
        weights: [[iHips, 0.9], [iSpine, 0.1]],
        angleWeights: makeSkirtAngleWeights(0.14),
      },
      {
        cx: 0,
        cy: 0.95,
        cz: 0,
        rx: 0.146,
        rz: 0.112,
        weights: [[iHips, 0.65], [iSpine, 0.35]],
      },
    ],
    26,
    false
  );
  registerSkinnedMesh('SkirtSkinnedMesh', skirtGeo, skirtMat);

  // ============================================================================
  // 3. CONTINUOUS WEIGHTED ARMS (Chest -> Shoulder -> UpperArm -> Forearm -> Hand)
  // ============================================================================
  const buildSkinnedArm = (side: -1 | 1) => {
    const shIdx = side === -1 ? boneIdx.LeftShoulder : boneIdx.RightShoulder;
    const uaIdx = side === -1 ? boneIdx.LeftUpperArm : boneIdx.RightUpperArm;
    const faIdx = side === -1 ? boneIdx.LeftForearm : boneIdx.RightForearm;
    const hIdx = side === -1 ? boneIdx.LeftHand : boneIdx.RightHand;
    const sx = side;

    if (characterId === 'iara') {
      // Iara's rolled-sleeve linen garment from inside torso smoothly over deltoid & elbow down to mid-forearm!
      const sleeveGeo = createSkinnedLoftGeometry(
        [
          { cx: sx * 0.185, cy: 1.02, cz: 0, rx: 0.047, rz: 0.047, weights: [[faIdx, 0.94], [uaIdx, 0.06]] },
          { cx: sx * 0.185, cy: 1.08, cz: 0, rx: 0.052, rz: 0.051, weights: [[faIdx, 0.74], [uaIdx, 0.26]] },
          { cx: sx * 0.185, cy: 1.12, cz: 0, rx: 0.05, rz: 0.05, weights: [[uaIdx, 0.5], [faIdx, 0.5]] },
          { cx: sx * 0.185, cy: 1.17, cz: 0, rx: 0.052, rz: 0.05, weights: [[uaIdx, 0.78], [faIdx, 0.22]] },
          { cx: sx * 0.182, cy: 1.28, cz: 0, rx: 0.055, rz: 0.053, weights: [[uaIdx, 0.92], [shIdx, 0.08]] },
          { cx: sx * 0.165, cy: 1.365, cz: 0, rx: 0.056, rz: 0.054, weights: [[uaIdx, 0.48], [shIdx, 0.4], [iChest, 0.12]] },
          { cx: sx * 0.108, cy: 1.38, cz: 0.004, rx: 0.052, rz: 0.05, weights: [[iChest, 0.68], [shIdx, 0.32]] },
        ],
        16,
        true
      );
      registerSkinnedMesh(
        side === -1 ? 'LeftSleeveSkinnedMesh' : 'RightSleeveSkinnedMesh',
        sleeveGeo,
        blouseMat
      );

      // Rolled linen sleeve cuff ring on Forearm bone
      const cuff = new THREE.Mesh(
        new THREE.TorusGeometry(0.047, 0.011, 8, 16),
        blouseMat
      );
      cuff.rotation.x = Math.PI / 2;
      cuff.position.y = -0.1;
      (side === -1 ? lForearm : rForearm).add(cuff);

      // Skin lower forearm blending cleanly into wrist & hand
      const armSkinGeo = createSkinnedLoftGeometry(
        [
          { cx: sx * 0.185, cy: 0.87, cz: 0, rx: 0.028, rz: 0.026, weights: [[hIdx, 0.58], [faIdx, 0.42]] },
          { cx: sx * 0.185, cy: 0.91, cz: 0, rx: 0.032, rz: 0.031, weights: [[faIdx, 0.84], [hIdx, 0.16]] },
          { cx: sx * 0.185, cy: 0.98, cz: 0, rx: 0.039, rz: 0.038, weights: [[faIdx, 0.96], [uaIdx, 0.04]] },
          { cx: sx * 0.185, cy: 1.05, cz: 0, rx: 0.042, rz: 0.041, weights: [[faIdx, 0.88], [uaIdx, 0.12]] },
        ],
        14,
        true
      );
      registerSkinnedMesh(
        side === -1 ? 'LeftForearmSkinSkinnedMesh' : 'RightForearmSkinSkinnedMesh',
        armSkinGeo,
        skinMat
      );
    } else {
      // Tainá: continuous bare anatomical shoulder -> deltoid -> bicep -> elbow -> forearm -> wrist!
      const armSkinGeo = createSkinnedLoftGeometry(
        [
          { cx: sx * 0.185, cy: 0.87, cz: 0, rx: 0.027, rz: 0.025, weights: [[hIdx, 0.58], [faIdx, 0.42]] },
          { cx: sx * 0.185, cy: 0.92, cz: 0, rx: 0.032, rz: 0.031, weights: [[faIdx, 0.85], [hIdx, 0.15]] },
          { cx: sx * 0.185, cy: 1.01, cz: 0, rx: 0.04, rz: 0.039, weights: [[faIdx, 0.94], [uaIdx, 0.06]] },
          { cx: sx * 0.185, cy: 1.08, cz: 0, rx: 0.043, rz: 0.043, weights: [[faIdx, 0.72], [uaIdx, 0.28]] },
          { cx: sx * 0.185, cy: 1.12, cz: 0, rx: 0.041, rz: 0.042, weights: [[uaIdx, 0.5], [faIdx, 0.5]] },
          { cx: sx * 0.185, cy: 1.17, cz: 0, rx: 0.044, rz: 0.044, weights: [[uaIdx, 0.76], [faIdx, 0.24]] },
          { cx: sx * 0.182, cy: 1.28, cz: 0, rx: 0.048, rz: 0.047, weights: [[uaIdx, 0.94], [shIdx, 0.06]] },
          { cx: sx * 0.168, cy: 1.365, cz: 0, rx: 0.052, rz: 0.05, weights: [[uaIdx, 0.45], [shIdx, 0.42], [iChest, 0.13]] },
          { cx: sx * 0.108, cy: 1.375, cz: 0.004, rx: 0.05, rz: 0.048, weights: [[iChest, 0.68], [shIdx, 0.32]] },
        ],
        16,
        true
      );
      registerSkinnedMesh(
        side === -1 ? 'LeftArmSkinSkinnedMesh' : 'RightArmSkinSkinnedMesh',
        armSkinGeo,
        skinMat
      );
    }

    // Palm + Thumb + 4 Articulated Fingers attached cleanly to Hand bone
    const handBone = side === -1 ? lHand : rHand;
    const thumbBone = side === -1 ? lThumb : rThumb;
    const fingersBone = side === -1 ? lFingers : rFingers;

    const palm = new THREE.Mesh(createExtrudedPalm(), skinMat);
    palm.castShadow = true;
    handBone.add(palm);

    const thumbMesh = new THREE.Mesh(
      createContouredLathe(
        [
          [0.008, -0.04],
          [0.011, -0.018],
          [0.012, 0.0],
        ],
        8
      ),
      skinMat
    );
    thumbBone.rotation.z = side * -0.45;
    thumbBone.add(thumbMesh);

    for (let f = 0; f < 4; f++) {
      const fLen = f === 1 ? 0.054 : f === 2 ? 0.05 : f === 0 ? 0.046 : 0.04;
      const fx = (-0.021 + f * 0.014) * (side === -1 ? 1 : -1);
      const finger = new THREE.Mesh(
        createContouredLathe(
          [
            [0.006, -fLen],
            [0.008, -fLen * 0.45],
            [0.0088, 0.0],
          ],
          7
        ),
        skinMat
      );
      finger.position.set(fx, 0, 0);
      fingersBone.add(finger);
    }
  };

  buildSkinnedArm(-1);
  buildSkinnedArm(1);

  // ============================================================================
  // 4. CONTINUOUS WEIGHTED LEGS (Hips -> Thigh -> Knee -> Shin -> Ankle -> Foot)
  // ============================================================================
  const buildSkinnedLeg = (side: -1 | 1) => {
    const thIdx = side === -1 ? boneIdx.LeftThigh : boneIdx.RightThigh;
    const shIdx = side === -1 ? boneIdx.LeftShin : boneIdx.RightShin;
    const ftIdx = side === -1 ? boneIdx.LeftFoot : boneIdx.RightFoot;
    const footBone = side === -1 ? lFoot : rFoot;
    const lx = side * 0.085;

    if (characterId === 'iara') {
      // Upper leg tucked cleanly inside skirt (zero hip clipping!)
      const legUpperGeo = createSkinnedLoftGeometry(
        [
          { cx: lx, cy: 0.34, cz: 0, rx: 0.052, rz: 0.054, weights: [[shIdx, 1]] },
          { cx: lx, cy: 0.47, cz: 0.004, rx: 0.058, rz: 0.06, weights: [[thIdx, 0.5], [shIdx, 0.5]] },
          { cx: lx, cy: 0.66, cz: 0, rx: 0.068, rz: 0.072, weights: [[thIdx, 0.92], [iHips, 0.08]] },
          { cx: lx, cy: 0.87, cz: 0, rx: 0.068, rz: 0.072, weights: [[iHips, 0.55], [thIdx, 0.45]] },
        ],
        14,
        true
      );
      registerSkinnedMesh(
        side === -1 ? 'LeftLegUpperSkinnedMesh' : 'RightLegUpperSkinnedMesh',
        legUpperGeo,
        skinMat
      );

      // Leather boots seamlessly skinned across Shin -> Ankle -> Foot (capped!)
      const bootShinGeo = createSkinnedLoftGeometry(
        [
          { cx: lx, cy: 0.05, cz: 0.005, rx: 0.045, rz: 0.048, weights: [[ftIdx, 0.65], [shIdx, 0.35]] },
          { cx: lx, cy: 0.11, cz: 0, rx: 0.046, rz: 0.048, weights: [[shIdx, 0.82], [ftIdx, 0.18]] },
          { cx: lx, cy: 0.24, cz: -0.004, rx: 0.057, rz: 0.06, weights: [[shIdx, 1]] },
          { cx: lx, cy: 0.36, cz: 0, rx: 0.064, rz: 0.066, weights: [[shIdx, 0.92], [thIdx, 0.08]] },
        ],
        14,
        true
      );
      registerSkinnedMesh(
        side === -1 ? 'LeftBootSkinnedMesh' : 'RightBootSkinnedMesh',
        bootShinGeo,
        leatherMat
      );
    } else {
      // Tainá: continuous bare anatomical legs from hip through knee down to ankle & foot
      const bareLegGeo = createSkinnedLoftGeometry(
        [
          { cx: lx, cy: 0.048, cz: 0.004, rx: 0.04, rz: 0.044, weights: [[ftIdx, 0.65], [shIdx, 0.35]] },
          { cx: lx, cy: 0.10, cz: 0, rx: 0.042, rz: 0.044, weights: [[shIdx, 0.84], [ftIdx, 0.16]] },
          { cx: lx, cy: 0.26, cz: -0.005, rx: 0.058, rz: 0.062, weights: [[shIdx, 0.98], [thIdx, 0.02]] },
          { cx: lx, cy: 0.41, cz: 0, rx: 0.056, rz: 0.058, weights: [[shIdx, 0.78], [thIdx, 0.22]] },
          { cx: lx, cy: 0.47, cz: 0.005, rx: 0.057, rz: 0.06, weights: [[thIdx, 0.5], [shIdx, 0.5]] },
          { cx: lx, cy: 0.53, cz: 0, rx: 0.064, rz: 0.066, weights: [[thIdx, 0.78], [shIdx, 0.22]] },
          { cx: lx, cy: 0.69, cz: 0, rx: 0.072, rz: 0.075, weights: [[thIdx, 0.94], [iHips, 0.06]] },
          { cx: lx, cy: 0.87, cz: 0, rx: 0.068, rz: 0.072, weights: [[iHips, 0.55], [thIdx, 0.45]] },
        ],
        16,
        true
      );
      registerSkinnedMesh(
        side === -1 ? 'LeftLegSkinSkinnedMesh' : 'RightLegSkinSkinnedMesh',
        bareLegGeo,
        skinMat
      );
    }

    // Grounded anatomical foot (sole flush at y = 0.000)
    const footMesh = new THREE.Mesh(
      createExtrudedFoot(characterId === 'iara'),
      characterId === 'iara' ? leatherMat : skinMat
    );
    footMesh.position.set(side * -0.008, characterId === 'iara' ? -0.013 : -0.034, 0.015);
    footMesh.castShadow = true;
    footMesh.receiveShadow = true;
    footBone.add(footMesh);

    if (characterId === 'iara') {
      const darkSoleMat = new THREE.MeshStandardMaterial({ color: 0x17110d, roughness: 0.92 });
      const bootSole = new THREE.Mesh(createExtrudedFoot(false), darkSoleMat);
      bootSole.scale.set(1.04, 0.28, 1.03);
      bootSole.position.set(side * -0.008, -0.065, 0.015);
      footBone.add(bootSole);
    } else {
      // Woven leather sandal sole & ankle wrap straps matching Tainá's forest gear
      const sandalSole = new THREE.Mesh(createExtrudedFoot(false), leatherMat);
      sandalSole.scale.set(1.03, 0.38, 1.02);
      sandalSole.position.set(side * -0.008, -0.061, 0.015);
      sandalSole.castShadow = true;
      footBone.add(sandalSole);

      const ankleStrap = new THREE.Mesh(
        new THREE.TorusGeometry(0.044, 0.006, 6, 14),
        leatherMat
      );
      ankleStrap.rotation.x = Math.PI / 2;
      ankleStrap.position.set(side * -0.008, 0.02, 0);
      footBone.add(ankleStrap);
    }
  };

  buildSkinnedLeg(-1);
  buildSkinnedLeg(1);

  // ============================================================================
  // 5. SCULPTED HEAD, FACE, EXPRESSIVE EYES & FULL HAIR COVERAGE
  // ============================================================================
  const cranium = new THREE.Mesh(createSculptedHeadGeometry(), faceMat);
  cranium.position.y = 0.075;
  cranium.castShadow = true;
  cranium.receiveShadow = true;
  head.add(cranium);

  // Ears
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(
      createContouredLathe(
        [
          [0.012, -0.025],
          [0.021, 0],
          [0.013, 0.025],
        ],
        10,
        0.55,
        0.9
      ),
      skinMat
    );
    ear.position.set(side * 0.098, 0.068, -0.004);
    ear.rotation.z = side * -0.16;
    head.add(ear);
  });

  // Expressive Eyes + Eyelids + Eyebrows + Lips (positioned clearly forward in orbital sockets!)
  const makeEye = (xOffset: number) => {
    const eyePivot = new THREE.Group();
    eyePivot.position.set(xOffset, 0.092, 0.098);

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.0155, 16, 12), sclMat);
    sclera.scale.set(1.14, 0.86, 0.8);
    eyePivot.add(sclera);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.0096, 14, 10), irisMat);
    iris.position.z = 0.0092;
    iris.scale.set(1.0, 1.0, 0.56);
    eyePivot.add(iris);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.005, 10, 8), pupilMat);
    pupil.position.z = 0.0124;
    pupil.scale.set(1.0, 1.0, 0.45);
    eyePivot.add(pupil);

    const upperLid = new THREE.Mesh(
      new THREE.SphereGeometry(0.0176, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.54),
      skinMat
    );
    upperLid.scale.set(1.18, 0.88, 0.84);
    upperLid.rotation.x = -0.82;
    eyePivot.add(upperLid);

    const lowerLid = new THREE.Mesh(
      new THREE.SphereGeometry(0.017, 12, 8, 0, Math.PI * 2, Math.PI * 0.56, Math.PI * 0.44),
      skinMat
    );
    lowerLid.scale.set(1.16, 0.84, 0.8);
    lowerLid.rotation.x = 0.35;
    eyePivot.add(lowerLid);

    head.add(eyePivot);
    return { eyePivot, upperLid, lowerLid };
  };

  const leftEye = makeEye(-0.034);
  const rightEye = makeEye(0.034);

  const makeBrow = (xOffset: number) => {
    const brow = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.017, 0, 0),
          new THREE.Vector3(0, 0.0038, 0.003),
          new THREE.Vector3(0.017, -0.002, -0.002),
        ]),
        10,
        0.0034,
        6,
        false
      ),
      hairMat
    );
    brow.position.set(xOffset, 0.115, 0.104);
    head.add(brow);
    return brow;
  };
  const leftBrow = makeBrow(-0.034);
  const rightBrow = makeBrow(0.034);

  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0, 0.026, 0.103);
  const upperLip = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.019, -0.002, -0.004),
        new THREE.Vector3(0, 0.0028, 0.003),
        new THREE.Vector3(0.019, -0.002, -0.004),
      ]),
      10,
      0.004,
      6,
      false
    ),
    lipMat
  );
  const lowerLip = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.017, -0.004, -0.004),
        new THREE.Vector3(0, -0.0075, 0.002),
        new THREE.Vector3(0.017, -0.004, -0.004),
      ]),
      10,
      0.0043,
      6,
      false
    ),
    lipMat
  );
  mouthGroup.add(upperLip, lowerLip);
  head.add(mouthGroup);

  // Full-Coverage Hair Cap (zero pale scalp gaps on crown/sides/nape!)
  const hairCap = new THREE.Mesh(createFullHairCapGeometry(), hairMat);
  hairCap.position.set(0, 0.079, -0.004);
  hairCap.castShadow = true;
  head.add(hairCap);

  // Sculpted Twin Plaited Braids
  [-1, 1].forEach((side) => {
    const braidCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.092, 0.045, -0.022),
      new THREE.Vector3(side * 0.108, -0.04, -0.012),
      new THREE.Vector3(side * 0.098, -0.14, 0.022),
      new THREE.Vector3(side * 0.088, -0.245, 0.052),
    ]);
    const braid = new THREE.Mesh(createBraidGeometry(braidCurve, 0.021), hairMat);
    braid.castShadow = true;
    head.add(braid);

    // Leather/cord hair tie near braid bottom
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.015, 0.0045, 6, 12), leatherMat);
    tie.position.set(side * 0.09, -0.21, 0.04);
    tie.rotation.x = Math.PI / 2;
    head.add(tie);
  });

  // ============================================================================
  // 6. CHARACTER-SPECIFIC PORTRAIT IDENTITY ACCESSORIES & WEAPONS
  // ============================================================================
  let bowMesh: THREE.Group | null = null;
  let drawnArrowMesh: THREE.Group | null = null;
  let staffMesh: THREE.Group | null = null;
  let lanternLight: THREE.PointLight | null = null;
  let lanternFlameMesh: THREE.Mesh | null = null;

  if (characterId === 'iara') {
    // 1. Dried medicinal leaves & twigs woven into hair crown & braids (from portrait_iara)
    const driedLeafMat = new THREE.MeshStandardMaterial({
      color: 0x6f683b,
      roughness: 0.85,
      side: THREE.DoubleSide,
    });
    const herbLeafMat = new THREE.MeshStandardMaterial({
      color: 0x4b6935,
      roughness: 0.78,
      side: THREE.DoubleSide,
    });
    const leafAnchors: [number, number, number, number, number][] = [
      [-0.094, 0.145, -0.01, 0.4, 0.55],
      [0.094, 0.15, -0.01, -0.35, -0.58],
      [-0.1, 0.095, -0.02, 0.25, 0.8],
      [0.102, 0.095, -0.02, -0.25, -0.8],
      [-0.102, -0.06, 0.012, 0.3, 0.45],
      [0.102, -0.07, 0.012, -0.3, -0.45],
    ];
    leafAnchors.forEach(([lx, ly, lz, rx, rz], idx) => {
      const leaf = new THREE.Mesh(
        new THREE.SphereGeometry(0.018, 7, 6),
        idx % 2 === 0 ? driedLeafMat : herbLeafMat
      );
      leaf.scale.set(0.65, 1.85, 0.22);
      leaf.position.set(lx, ly, lz);
      leaf.rotation.set(rx, 0, rz);
      head.add(leaf);
    });

    // 2. Patterned Striped Earthy Scarf knotted around lower neck (from portrait_iara)
    const scarfCollar = new THREE.Mesh(
      new THREE.TorusGeometry(0.068, 0.02, 10, 22),
      scarfMat
    );
    scarfCollar.rotation.x = Math.PI / 2 + 0.14;
    scarfCollar.position.set(0, 0.184, 0.014);
    chest.add(scarfCollar);

    const scarfKnot = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 8), scarfMat);
    scarfKnot.position.set(0, 0.166, 0.082);
    chest.add(scarfKnot);

    [-1, 1].forEach((side) => {
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.072, 0.01), scarfMat);
      tail.position.set(side * 0.016, 0.126, 0.092);
      tail.rotation.z = side * 0.22;
      chest.add(tail);
    });

    // 3. Layered Beaded Necklace + Carved Wooden Cross (from portrait_iara)
    const beadChain = new THREE.Mesh(
      new THREE.TorusGeometry(0.095, 0.0055, 8, 22, Math.PI * 1.15),
      woodMat
    );
    beadChain.rotation.set(Math.PI / 2 + 0.55, 0, -Math.PI * 0.07);
    beadChain.position.set(0, 0.142, 0.056);
    chest.add(beadChain);

    const crossGroup = new THREE.Group();
    crossGroup.position.set(0, 0.052, 0.138);
    const crossVert = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.044, 0.008), woodMat);
    const crossHoriz = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.008, 0.008), woodMat);
    crossHoriz.position.y = 0.008;
    crossGroup.add(crossVert, crossHoriz);
    chest.add(crossGroup);

    // 4. Leather Waist Belt + Cross-Body Strap + Satchel with Corked Vials, Knife & Dried Roots
    const belt = new THREE.Mesh(
      createContouredLathe(
        [
          [0.146, -0.024],
          [0.15, 0.0],
          [0.144, 0.024],
        ],
        20,
        1.08,
        0.86
      ),
      leatherMat
    );
    belt.position.y = 0.06;
    hips.add(belt);

    const strapCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.085, 0.19, -0.075),
      new THREE.Vector3(0.09, 0.2, 0.075),
      new THREE.Vector3(-0.06, 0.04, 0.125),
      new THREE.Vector3(-0.19, -0.18, 0.06),
      new THREE.Vector3(-0.18, -0.18, -0.08),
    ]);
    const crossStrap = new THREE.Mesh(
      new THREE.TubeGeometry(strapCurve, 22, 0.013, 6, false),
      leatherMat
    );
    chest.add(crossStrap);

    const satchelGroup = new THREE.Group();
    satchelGroup.position.set(-0.205, -0.03, 0.04);
    satchelGroup.rotation.z = 0.14;
    const bagBody = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.18, 0.088), leatherMat);
    bagBody.castShadow = true;
    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.025, 0.018), brassMat);
    clasp.position.set(0, 0.02, 0.046);
    satchelGroup.add(bagBody, clasp);

    const vialMat = new THREE.MeshPhysicalMaterial({
      color: 0x62d498,
      roughness: 0.12,
      transmission: 0.35,
      clearcoat: 0.9,
    });
    const corkMat = new THREE.MeshStandardMaterial({ color: 0x9b7449, roughness: 0.85 });
    for (let v = 0; v < 3; v++) {
      const vh = v === 1 ? 0.075 : 0.058;
      const vial = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.014, vh, 8), vialMat);
      vial.position.set(-0.038 + v * 0.036, 0.102, 0.01);
      const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.014, 7), corkMat);
      cork.position.set(-0.038 + v * 0.036, 0.102 + vh * 0.5 + 0.006, 0.01);
      satchelGroup.add(vial, cork);
    }
    // Wooden knife handle peeking from satchel side pocket
    const knifeHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.013, 0.068, 7), woodMat);
    knifeHandle.position.set(0.058, 0.095, 0.02);
    knifeHandle.rotation.z = -0.18;
    satchelGroup.add(knifeHandle);
    hips.add(satchelGroup);

    // 5. Carved Cumaru Benzedeira Staff in LeftHand
    staffMesh = new THREE.Group();
    const staffCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.78, 0.03),
      new THREE.Vector3(0.01, -0.2, 0.04),
      new THREE.Vector3(-0.01, 0.35, 0.05),
      new THREE.Vector3(0.02, 0.72, 0.06),
    ]);
    const staffShaft = new THREE.Mesh(
      new THREE.TubeGeometry(staffCurve, 18, 0.017, 8, false),
      woodMat
    );
    staffShaft.castShadow = true;
    const staffRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.042, 0.0075, 8, 16),
      new THREE.MeshStandardMaterial({
        color: 0x5bd492,
        emissive: 0x267549,
        emissiveIntensity: 0.9,
        roughness: 0.35,
      })
    );
    staffRing.position.set(0.02, 0.76, 0.06);
    staffMesh.add(staffShaft, staffRing);
    staffMesh.rotation.x = 0.25;
    lHand.add(staffMesh);

    // 6. Brass & Glass Kerosene Lantern suspended via wire bail below RightHand (calibrated light — zero white glare!)
    const lanternGroup = new THREE.Group();
    lanternGroup.position.set(0.015, -0.17, 0.035);
    const bailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.045, 0.12, 0),
      new THREE.Vector3(0, 0.175, 0),
      new THREE.Vector3(0.045, 0.12, 0),
    ]);
    const bail = new THREE.Mesh(new THREE.TubeGeometry(bailCurve, 12, 0.0035, 5, false), brassMat);
    const lanternBase = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.054, 0.04, 10), brassMat);
    const lanternGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.036, 0.09, 10),
      new THREE.MeshStandardMaterial({
        color: 0xffc466,
        emissive: 0xff9228,
        emissiveIntensity: 1.85,
        roughness: 0.24,
        transparent: true,
        opacity: 0.92,
      })
    );
    lanternGlass.position.y = 0.065;
    const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.045, 10), brassMat);
    lanternCap.position.y = 0.132;
    lanternGroup.add(bail, lanternBase, lanternGlass, lanternCap);
    rHand.add(lanternGroup);

    lanternFlameMesh = lanternGlass;
    lanternLight = new THREE.PointLight(0xffa042, 3.0, 14, 1.8);
    lanternLight.position.set(0.03, 0.06, 0.08);
    lanternGroup.add(lanternLight);
  } else {
    // TAINÁ: Indigenous Warrior (matching portrait_taina_1795910120720.jpg)
    const featherMatRed = new THREE.MeshStandardMaterial({ color: 0xa63822, roughness: 0.68 });
    const featherMatGold = new THREE.MeshStandardMaterial({ color: 0xc29238, roughness: 0.66 });
    const featherMatDark = new THREE.MeshStandardMaterial({ color: 0x26201c, roughness: 0.72 });

    // 1. Tall central macaw feather + 2 angled side feathers + braid seed beads
    const centralFeather = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.25, 6), featherMatRed);
    centralFeather.scale.set(1.1, 1, 0.28);
    centralFeather.position.set(0.018, 0.245, -0.02);
    centralFeather.rotation.set(-0.18, 0, -0.15);
    head.add(centralFeather);

    [-1, 1].forEach((side) => {
      const sideFeather = new THREE.Mesh(
        new THREE.ConeGeometry(0.017, 0.19, 6),
        side === -1 ? featherMatDark : featherMatGold
      );
      sideFeather.scale.set(1.1, 1, 0.26);
      sideFeather.position.set(side * 0.105, 0.155, -0.025);
      sideFeather.rotation.set(-0.15, 0, side * -0.72);
      head.add(sideFeather);

      // Seed beads in braids
      for (let b = 0; b < 3; b++) {
        const bead = new THREE.Mesh(
          new THREE.SphereGeometry(0.01, 7, 6),
          b % 2 === 0 ? woodMat : featherMatGold
        );
        bead.position.set(side * 0.102, 0.05 - b * 0.085, -0.004 + b * 0.014);
        head.add(bead);
      }
    });

    // 2. Multi-strand Tooth / Fang Necklace (from portrait_taina)
    const fangMat = new THREE.MeshStandardMaterial({ color: 0xddd2bd, roughness: 0.42 });
    const neckStrand = new THREE.Mesh(
      new THREE.TorusGeometry(0.088, 0.008, 8, 20),
      woodMat
    );
    neckStrand.rotation.x = Math.PI / 2 + 0.35;
    neckStrand.position.set(0, 0.16, 0.038);
    chest.add(neckStrand);

    for (let t = -2; t <= 2; t++) {
      const fang = new THREE.Mesh(new THREE.ConeGeometry(0.006, 0.028, 5), fangMat);
      fang.position.set(t * 0.021, 0.118 - Math.abs(t) * 0.004, 0.112 - Math.abs(t) * 0.008);
      fang.rotation.x = Math.PI - 0.25;
      chest.add(fang);
    }

    // 3. Crossed Woven Jute Chest Straps (X across front & back of tunic)
    [-1, 1].forEach((side) => {
      const strapCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.095, 0.18, -0.082),
        new THREE.Vector3(side * 0.088, 0.19, 0.068),
        new THREE.Vector3(0, 0.045, 0.127),
        new THREE.Vector3(side * -0.12, -0.14, 0.098),
      ]);
      const juteStrap = new THREE.Mesh(
        new THREE.TubeGeometry(strapCurve, 18, 0.016, 6, false),
        scarfMat
      );
      chest.add(juteStrap);
    });

    // 4. Colorful Beaded Bicep Armband (RightUpperArm) + Beaded Wrist Bracelets
    const bicepBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.048, 0.036, 14, 1, true),
      beadBandMat
    );
    bicepBand.position.y = -0.12;
    rUpperArm.add(bicepBand);

    [lForearm, rForearm].forEach((fa) => {
      const wristBand = new THREE.Mesh(
        new THREE.CylinderGeometry(0.034, 0.032, 0.028, 12, 1, true),
        beadBandMat
      );
      wristBand.position.y = -0.2;
      fa.add(wristBand);
    });

    // 5. Woven Back Quiver with 5 Feathered Arrows
    const quiver = new THREE.Group();
    quiver.position.set(-0.075, 0.06, -0.138);
    quiver.rotation.z = 0.34;
    const quiverTube = new THREE.Mesh(
      new THREE.CylinderGeometry(0.044, 0.035, 0.44, 10),
      leatherMat
    );
    quiverTube.castShadow = true;
    quiver.add(quiverTube);
    for (let a = 0; a < 5; a++) {
      const arrowShaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0045, 0.0045, 0.56, 6),
        woodMat
      );
      arrowShaft.position.set(-0.018 + a * 0.009, 0.14, (a % 2) * 0.014 - 0.007);
      const fletch = new THREE.Mesh(
        new THREE.BoxGeometry(0.024, 0.058, 0.003),
        a % 2 === 0 ? featherMatRed : featherMatGold
      );
      fletch.position.y = 0.25;
      arrowShaft.add(fletch);
      quiver.add(arrowShaft);
    }
    chest.add(quiver);

    // 6. Carved Paxiúba Recurve Bow with Cord Grip in LeftHand
    bowMesh = new THREE.Group();
    const bowCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.52, -0.12),
      new THREE.Vector3(0, 0.24, 0.05),
      new THREE.Vector3(0, 0.0, 0.09),
      new THREE.Vector3(0, -0.24, 0.05),
      new THREE.Vector3(0, -0.52, -0.12),
    ]);
    const bowWood = new THREE.Mesh(
      new THREE.TubeGeometry(bowCurve, 24, 0.016, 8, false),
      woodMat
    );
    bowWood.castShadow = true;
    const bowGripWrap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, 0.11, 10),
      leatherMat
    );
    bowGripWrap.position.set(0, 0, 0.088);
    const bowString = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0024, 0.0024, 1.04, 5),
      new THREE.MeshBasicMaterial({ color: 0xd8ceb8 })
    );
    bowString.position.set(0, 0, -0.12);
    bowMesh.add(bowWood, bowGripWrap, bowString);
    bowMesh.position.set(0.015, -0.03, 0.04);
    lHand.add(bowMesh);

    // Drawn Arrow in RightHand (visible while aiming/shooting)
    drawnArrowMesh = new THREE.Group();
    const dShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0055, 0.0055, 0.68, 6),
      woodMat
    );
    dShaft.rotation.x = Math.PI / 2;
    dShaft.position.z = 0.34;
    const dTip = new THREE.Mesh(
      new THREE.ConeGeometry(0.015, 0.062, 5),
      new THREE.MeshStandardMaterial({ color: 0x3b2f24, roughness: 0.45 })
    );
    dTip.rotation.x = Math.PI / 2;
    dTip.position.z = 0.69;
    drawnArrowMesh.add(dShaft, dTip);
    drawnArrowMesh.visible = false;
    rHand.add(drawnArrowMesh);

    // 7. Small Hip Resin Ember-Gourd (Cabaça Luminosa) on Left Hip Belt — leaves BOTH hands free for bow!
    const waistLamp = new THREE.Group();
    waistLamp.position.set(-0.165, 0.02, 0.06);
    const gourd = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), woodMat);
    const emberWindow = new THREE.Mesh(
      new THREE.SphereGeometry(0.032, 8, 8),
      new THREE.MeshStandardMaterial({
        color: 0xffb85c,
        emissive: 0xff8828,
        emissiveIntensity: 1.7,
        roughness: 0.3,
      })
    );
    emberWindow.position.set(0, 0, 0.022);
    waistLamp.add(gourd, emberWindow);
    hips.add(waistLamp);

    lanternFlameMesh = emberWindow;
    lanternLight = new THREE.PointLight(0xff9b3c, 2.5, 13, 1.8);
    lanternLight.position.set(-0.08, 0.1, 0.25);
    waistLamp.add(lanternLight);
  }

  // ============================================================================
  // LOD 1 (>18m distance): Lightweight Silhouette preserving portrait colors
  // ============================================================================
  const lod1Group = new THREE.Group();
  lod1Group.name = 'CharacterLOD1';
  const lod1Torso = new THREE.Mesh(
    createContouredLathe(
      [
        [0.24, 0.38],
        [0.18, 0.85],
        [0.18, 1.38],
        [0.1, 1.56],
      ],
      10
    ),
    blouseMat
  );
  const lod1Head = new THREE.Mesh(new THREE.SphereGeometry(0.112, 10, 8), faceMat);
  lod1Head.position.y = 1.65;
  lod1Group.add(lod1Torso, lod1Head);

  const lod = new THREE.LOD();
  lod.addLevel(skeletonRoot, 0);
  lod.addLevel(lod1Group, 18);
  rootGroup.add(lod);

  // Dynamic Facial Expression & Blink Controller (zero GC allocations)
  let nextBlinkAt = 2.4;
  let blinkAmount = 0;

  const setExpression = (expr: FacialExpression, elapsed: number, delta: number) => {
    if (elapsed >= nextBlinkAt) {
      blinkAmount = 1;
      nextBlinkAt = elapsed + 2.4 + ((elapsed * 1.37) % 2.4);
    }
    blinkAmount = Math.max(0, blinkAmount - delta * 9.0);

    let browTilt = 0;
    let browLift = 0;
    let lidOpen = -0.78;
    let mouthScaleY = 1.0;
    let mouthRotX = 0;

    switch (expr) {
      case 'medo':
        browLift = 0.011;
        browTilt = -0.24;
        lidOpen = -1.02;
        mouthScaleY = 1.65;
        break;
      case 'dor':
        browLift = -0.004;
        browTilt = -0.32;
        lidOpen = -0.25;
        mouthScaleY = 1.45;
        mouthRotX = 0.25;
        break;
      case 'cansaco':
        browLift = -0.005;
        browTilt = -0.12;
        lidOpen = -0.46;
        mouthScaleY = 0.9;
        break;
      case 'concentracao':
        browLift = -0.006;
        browTilt = 0.22;
        lidOpen = -0.58;
        mouthScaleY = 0.78;
        break;
      case 'raiva':
        browLift = -0.01;
        browTilt = 0.36;
        lidOpen = -0.52;
        mouthScaleY = 1.15;
        mouthRotX = 0.18;
        break;
      case 'determinacao':
      case 'coragem':
        browLift = 0.002;
        browTilt = 0.18;
        lidOpen = -0.74;
        mouthScaleY = 0.95;
        break;
      case 'alivio':
      case 'vitoria':
        browLift = 0.006;
        browTilt = -0.08;
        lidOpen = -0.82;
        mouthScaleY = 1.15;
        mouthRotX = -0.22;
        break;
      default:
        break;
    }

    const effectiveLid = THREE.MathUtils.lerp(lidOpen, 0.15, blinkAmount);
    leftEye.upperLid.rotation.x = effectiveLid;
    rightEye.upperLid.rotation.x = effectiveLid;

    leftBrow.position.y = 0.115 + browLift;
    rightBrow.position.y = 0.115 + browLift;
    leftBrow.rotation.z = -browTilt;
    rightBrow.rotation.z = browTilt;

    mouthGroup.scale.y = mouthScaleY;
    mouthGroup.rotation.x = mouthRotX;
  };

  const setWetness = (raining: boolean) => {
    skinMat.roughness = raining ? 0.56 : 0.76;
    faceMat.roughness = raining ? 0.54 : 0.74;
    blouseMat.roughness = raining ? 0.68 : 0.85;
    skirtMat.roughness = raining ? 0.7 : 0.88;
    leatherMat.roughness = raining ? 0.38 : 0.58;
  };

  const updateLOD = (camera: THREE.Camera) => {
    lod.update(camera);
  };

  return {
    group: rootGroup,
    lod,
    skeletonRoot,
    skeleton,
    bones,
    skinnedMeshes,
    lanternLight,
    lanternFlameMesh,
    bowMesh,
    drawnArrowMesh,
    staffMesh,
    setExpression,
    setWetness,
    updateLOD,
    dispose: () => {
      charTex.dispose();
    },
  };
}
