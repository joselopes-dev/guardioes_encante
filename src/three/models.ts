import * as THREE from 'three';
import { EnvironmentalTarget, MapinguariState } from '../types/game';
import { ProceduralTextureSet } from './textures';

/**
 * Deterministic terrain height function so every tree, prop, and actor
 * sits flush on the ground (`groundHeightAt(x, z)`) with zero floating.
 */
export function groundHeightAt(x: number, z: number): number {
  const gentleUndulation =
    Math.sin(x * 0.08) * Math.cos(z * 0.07) * 0.35 +
    Math.sin(x * 0.21 + z * 0.16) * 0.12;

  const creekCenterX = 18.5 + Math.sin(z * 0.09) * 2.4;
  const distToCreek = Math.abs(x - creekCenterX);
  const creekDip =
    distToCreek < 5.5
      ? -1.15 * Math.cos((distToCreek / 5.5) * (Math.PI / 2))
      : 0;

  const radialDist = Math.hypot(x, z);
  const rimRise = radialDist > 26 ? (radialDist - 26) * 0.14 : 0;

  return gentleUndulation + creekDip + rimRise;
}

export interface MapinguariRig {
  group: THREE.Group;
  skeletonRoot: THREE.Group;
  skeleton: THREE.Skeleton;
  bones: Record<string, THREE.Bone>;
  skinnedMeshes: THREE.SkinnedMesh[];
  mixer: THREE.AnimationMixer;
  eyeLight: THREE.PointLight;
  eyeMesh: THREE.Mesh;
  updateAnimation: (state: MapinguariState, moved: boolean, elapsed: number, delta: number) => void;
}

interface BeastLoftRing {
  cx: number;
  cy: number;
  cz: number;
  rx: number;
  rz: number;
  weights: [number, number][];
  furSpikeAmp?: number;
}

function createBeastSkinnedLoft(
  rings: BeastLoftRing[],
  radialSegments = 18,
  capEnds = true
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const skinIndices: number[] = [];
  const skinWeights: number[] = [];
  const indices: number[] = [];
  const stride = radialSegments + 1;

  const pushW = (raw: [number, number][]) => {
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

  for (let r = 0; r < rings.length; r++) {
    const ring = rings[r];
    const v = rings.length > 1 ? r / (rings.length - 1) : 0;
    for (let s = 0; s <= radialSegments; s++) {
      const u = s / radialSegments;
      const theta = u * Math.PI * 2;
      const furNoise =
        ring.furSpikeAmp && ring.furSpikeAmp > 0
          ? 1 + Math.sin(theta * 9 + r * 1.7) * ring.furSpikeAmp
          : 1;
      positions.push(
        ring.cx + Math.cos(theta) * ring.rx * furNoise,
        ring.cy,
        ring.cz + Math.sin(theta) * ring.rz * furNoise
      );
      uvs.push(u, v);
      pushW(ring.weights);
    }
  }

  for (let r = 0; r < rings.length - 1; r++) {
    for (let s = 0; s < radialSegments; s++) {
      const a = r * stride + s;
      const b = a + 1;
      const c = (r + 1) * stride + s;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  if (capEnds && rings.length >= 2) {
    const botIdx = positions.length / 3;
    const bot = rings[0];
    positions.push(bot.cx, bot.cy, bot.cz);
    uvs.push(0.5, 0);
    pushW(bot.weights);
    for (let s = 0; s < radialSegments; s++) {
      indices.push(botIdx, s + 1, s);
    }

    const topIdx = positions.length / 3;
    const top = rings[rings.length - 1];
    const topBase = (rings.length - 1) * stride;
    positions.push(top.cx, top.cy, top.cz);
    uvs.push(0.5, 1);
    pushW(top.weights);
    for (let s = 0; s < radialSegments; s++) {
      indices.push(topIdx, topBase + s, topBase + s + 1);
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

const _mEuler = new THREE.Euler();
const _mQuat = new THREE.Quaternion();

function beastQTrack(
  boneName: string,
  times: number[],
  eulers: [number, number, number][]
): THREE.QuaternionKeyframeTrack {
  const values: number[] = [];
  for (let i = 0; i < eulers.length; i++) {
    _mEuler.set(eulers[i][0], eulers[i][1], eulers[i][2], 'XYZ');
    _mQuat.setFromEuler(_mEuler);
    values.push(_mQuat.x, _mQuat.y, _mQuat.z, _mQuat.w);
  }
  return new THREE.QuaternionKeyframeTrack(`${boneName}.quaternion`, times, values);
}

function beastPTrack(
  boneName: string,
  times: number[],
  positions: [number, number, number][]
): THREE.VectorKeyframeTrack {
  const values: number[] = [];
  for (let i = 0; i < positions.length; i++) {
    values.push(positions[i][0], positions[i][1], positions[i][2]);
  }
  return new THREE.VectorKeyframeTrack(`${boneName}.position`, times, values);
}

/**
 * Towering 3.4m weighted THREE.SkinnedMesh skeletal Mapinguari rig (bottom-center pivot).
 * Built with continuous weighted torso, shoulder-to-claw arms, plantigrade legs,
 * abdominal maw with curved fangs, shaggy dorsal/shoulder fur tufts, cyclopean gaze,
 * and THREE.AnimationMixer clip blending.
 */
export function buildMapinguariModel(textures: ProceduralTextureSet): MapinguariRig {
  const group = new THREE.Group();
  group.name = 'MapinguariRoot';

  const furDarkMat = new THREE.MeshStandardMaterial({
    color: 0x1e1510,
    bumpMap: textures.barkBump,
    bumpScale: 0.28,
    roughness: 0.94,
    metalness: 0.02,
  });

  const hideMat = new THREE.MeshStandardMaterial({
    color: 0x2c1f17,
    bumpMap: textures.barkBump,
    bumpScale: 0.16,
    roughness: 0.84,
    metalness: 0.05,
  });

  const clawMat = new THREE.MeshStandardMaterial({
    color: 0x9b907d,
    roughness: 0.34,
    metalness: 0.14,
  });

  const bellyMawMat = new THREE.MeshStandardMaterial({
    color: 0x521917,
    roughness: 0.5,
    metalness: 0.08,
  });

  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0xff6b2c,
    emissive: 0xff4518,
    emissiveIntensity: 3.2,
    roughness: 0.18,
  });

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.6, 3.6),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.78,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  group.add(shadow);

  // 15-Bone Creature Skeleton
  const skeletonRoot = new THREE.Group();
  skeletonRoot.name = 'MapinguariSkeletonRoot';
  group.add(skeletonRoot);

  const boneList: THREE.Bone[] = [];
  const bones: Record<string, THREE.Bone> = {};
  const bIdx: Record<string, number> = {};

  const makeBone = (name: string, parent: THREE.Object3D, x: number, y: number, z: number) => {
    const b = new THREE.Bone();
    b.name = name;
    b.position.set(x, y, z);
    parent.add(b);
    bones[name] = b;
    bIdx[name] = boneList.length;
    boneList.push(b);
    return b;
  };

  const mHips = makeBone('MHips', skeletonRoot, 0, 1.38, 0); // world (0, 1.38, 0)
  const mSpine = makeBone('MSpine', mHips, 0, 0.34, 0.04); // world (0, 1.72, 0.04)
  const mChest = makeBone('MChest', mSpine, 0, 0.52, 0.06); // world (0, 2.24, 0.10)
  const mNeck = makeBone('MNeck', mChest, 0, 0.56, 0.28); // world (0, 2.80, 0.38)
  const mHead = makeBone('MHead', mNeck, 0, 0.28, 0.24); // world (0, 3.08, 0.62)

  const mLUpperArm = makeBone('MLUpperArm', mChest, -1.04, 0.38, 0.08); // world (-1.04, 2.62, 0.18)
  const mLForearm = makeBone('MLForearm', mLUpperArm, 0, -0.88, 0); // world (-1.04, 1.74, 0.18)
  const mRUpperArm = makeBone('MRUpperArm', mChest, 1.04, 0.38, 0.08); // world (1.04, 2.62, 0.18)
  const mRForearm = makeBone('MRForearm', mRUpperArm, 0, -0.88, 0); // world (1.04, 1.74, 0.18)

  const mLThigh = makeBone('MLThigh', mHips, -0.54, -0.05, 0); // world (-0.54, 1.33, 0)
  const mLShin = makeBone('MLShin', mLThigh, 0, -0.7, 0); // world (-0.54, 0.63, 0)
  const mLFoot = makeBone('MLFoot', mLShin, 0, -0.62, 0.05); // world (-0.54, 0.01, 0.05)

  const mRThigh = makeBone('MRThigh', mHips, 0.54, -0.05, 0); // world (0.54, 1.33, 0)
  const mRShin = makeBone('MRShin', mRThigh, 0, -0.7, 0); // world (0.54, 0.63, 0)
  const mRFoot = makeBone('MRFoot', mRShin, 0, -0.62, 0.05); // world (0.54, 0.01, 0.05)

  skeletonRoot.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(boneList);
  const skinnedMeshes: THREE.SkinnedMesh[] = [];

  const registerBeastSkinned = (name: string, geo: THREE.BufferGeometry, mat: THREE.Material) => {
    const sm = new THREE.SkinnedMesh(geo, mat);
    sm.name = name;
    sm.castShadow = true;
    sm.receiveShadow = true;
    sm.frustumCulled = false;
    sm.bind(skeleton);
    skeletonRoot.add(sm);
    skinnedMeshes.push(sm);
    return sm;
  };

  // 1. Continuous Massive Torso + Neck SkinnedMesh (MHips -> MSpine -> MChest -> MNeck -> MHead)
  const beastTorsoGeo = createBeastSkinnedLoft(
    [
      { cx: 0, cy: 1.12, cz: 0, rx: 0.72, rz: 0.56, weights: [[bIdx.MHips, 1]], furSpikeAmp: 0.08 },
      { cx: 0, cy: 1.44, cz: 0.02, rx: 0.88, rz: 0.68, weights: [[bIdx.MHips, 0.74], [bIdx.MSpine, 0.26]], furSpikeAmp: 0.09 },
      { cx: 0, cy: 1.72, cz: 0.05, rx: 0.98, rz: 0.76, weights: [[bIdx.MSpine, 0.82], [bIdx.MHips, 0.18]], furSpikeAmp: 0.1 },
      { cx: 0, cy: 2.02, cz: 0.08, rx: 1.14, rz: 0.88, weights: [[bIdx.MSpine, 0.48], [bIdx.MChest, 0.52]], furSpikeAmp: 0.1 },
      { cx: 0, cy: 2.34, cz: 0.12, rx: 1.26, rz: 0.96, weights: [[bIdx.MChest, 0.88], [bIdx.MSpine, 0.12]], furSpikeAmp: 0.11 },
      { cx: 0, cy: 2.66, cz: 0.22, rx: 1.06, rz: 0.84, weights: [[bIdx.MChest, 0.76], [bIdx.MNeck, 0.24]], furSpikeAmp: 0.1 },
      { cx: 0, cy: 2.86, cz: 0.4, rx: 0.52, rz: 0.48, weights: [[bIdx.MNeck, 0.75], [bIdx.MHead, 0.25]], furSpikeAmp: 0.08 },
      { cx: 0, cy: 3.06, cz: 0.56, rx: 0.44, rz: 0.44, weights: [[bIdx.MHead, 1]] },
    ],
    22,
    true
  );
  registerBeastSkinned('MapinguariTorsoSkinnedMesh', beastTorsoGeo, furDarkMat);

  // 2. Continuous Weighted Clawed Arms (MChest -> UpperArm -> Forearm)
  const buildBeastSkinnedArm = (side: -1 | 1, forearmBone: THREE.Bone) => {
    const uaIdx = side === -1 ? bIdx.MLUpperArm : bIdx.MRUpperArm;
    const faIdx = side === -1 ? bIdx.MLForearm : bIdx.MRForearm;
    const sx = side;

    const armGeo = createBeastSkinnedLoft(
      [
        { cx: sx * 1.04, cy: 0.92, cz: 0.18, rx: 0.22, rz: 0.22, weights: [[faIdx, 1]], furSpikeAmp: 0.06 },
        { cx: sx * 1.04, cy: 1.32, cz: 0.18, rx: 0.27, rz: 0.26, weights: [[faIdx, 0.92], [uaIdx, 0.08]], furSpikeAmp: 0.08 },
        { cx: sx * 1.04, cy: 1.74, cz: 0.18, rx: 0.26, rz: 0.26, weights: [[uaIdx, 0.5], [faIdx, 0.5]], furSpikeAmp: 0.08 },
        { cx: sx * 1.04, cy: 2.18, cz: 0.18, rx: 0.34, rz: 0.32, weights: [[uaIdx, 0.88], [faIdx, 0.12]], furSpikeAmp: 0.09 },
        { cx: sx * 1.02, cy: 2.58, cz: 0.18, rx: 0.38, rz: 0.36, weights: [[uaIdx, 0.54], [bIdx.MChest, 0.46]], furSpikeAmp: 0.1 },
        { cx: sx * 0.68, cy: 2.52, cz: 0.12, rx: 0.36, rz: 0.34, weights: [[bIdx.MChest, 0.85], [uaIdx, 0.15]], furSpikeAmp: 0.08 },
      ],
      16,
      true
    );
    registerBeastSkinned(
      side === -1 ? 'MapinguariLeftArmSkinnedMesh' : 'MapinguariRightArmSkinnedMesh',
      armGeo,
      furDarkMat
    );

    for (let c = -1; c <= 1; c++) {
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.42, 7), clawMat);
      claw.position.set(c * 0.12, -0.95, 0.18);
      claw.rotation.x = Math.PI * 0.76;
      forearmBone.add(claw);
    }
  };
  buildBeastSkinnedArm(-1, mLForearm);
  buildBeastSkinnedArm(1, mRForearm);

  // 3. Continuous Weighted Plantigrade Legs (blending smoothly into MHips pelvis with zero notch!)
  const buildBeastSkinnedLeg = (side: -1 | 1, footBone: THREE.Bone) => {
    const thIdx = side === -1 ? bIdx.MLThigh : bIdx.MRThigh;
    const shIdx = side === -1 ? bIdx.MLShin : bIdx.MRShin;
    const ftIdx = side === -1 ? bIdx.MLFoot : bIdx.MRFoot;
    const lx = side * 0.5;

    const legGeo = createBeastSkinnedLoft(
      [
        { cx: lx, cy: 0.04, cz: 0.05, rx: 0.24, rz: 0.26, weights: [[ftIdx, 0.68], [shIdx, 0.32]] },
        { cx: lx, cy: 0.34, cz: 0.01, rx: 0.28, rz: 0.29, weights: [[shIdx, 0.9], [ftIdx, 0.1]], furSpikeAmp: 0.06 },
        { cx: lx, cy: 0.63, cz: 0, rx: 0.28, rz: 0.29, weights: [[thIdx, 0.5], [shIdx, 0.5]], furSpikeAmp: 0.07 },
        { cx: lx, cy: 0.98, cz: 0, rx: 0.37, rz: 0.36, weights: [[thIdx, 0.88], [bIdx.MHips, 0.12]], furSpikeAmp: 0.08 },
        { cx: lx * 0.88, cy: 1.32, cz: 0, rx: 0.4, rz: 0.38, weights: [[bIdx.MHips, 0.58], [thIdx, 0.42]], furSpikeAmp: 0.08 },
        { cx: lx * 0.62, cy: 1.54, cz: 0.02, rx: 0.36, rz: 0.34, weights: [[bIdx.MHips, 0.88], [thIdx, 0.12]] },
      ],
      16,
      true
    );
    registerBeastSkinned(
      side === -1 ? 'MapinguariLeftLegSkinnedMesh' : 'MapinguariRightLegSkinnedMesh',
      legGeo,
      furDarkMat
    );

    const footPad = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.64), hideMat);
    footPad.position.set(0, 0.05, 0.14);
    footPad.castShadow = true;
    footBone.add(footPad);

    for (let c = -1; c <= 1; c++) {
      const toeClaw = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.24, 6), clawMat);
      toeClaw.rotation.x = Math.PI / 2;
      toeClaw.position.set(c * 0.14, 0.03, 0.5);
      footBone.add(toeClaw);
    }
  };
  buildBeastSkinnedLeg(-1, mLFoot);
  buildBeastSkinnedLeg(1, mRFoot);

  // Abdominal Maw Cavity & Fangs attached to MSpine
  const mawRim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.1, 12, 24), hideMat);
  mawRim.position.set(0, 0.18, 0.78);
  mSpine.add(mawRim);

  const bellyMaw = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 12), bellyMawMat);
  bellyMaw.scale.set(1, 1.25, 0.45);
  bellyMaw.position.set(0, 0.18, 0.72);
  mSpine.add(bellyMaw);

  for (let t = 0; t < 8; t++) {
    const ang = (t / 8) * Math.PI * 2;
    const fang = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.22, 6), clawMat);
    fang.position.set(Math.cos(ang) * 0.31, 0.18 + Math.sin(ang) * 0.36, 0.82);
    fang.lookAt(0, 0.18, 0.86);
    fang.rotateX(Math.PI / 2);
    mSpine.add(fang);
  }

  // Organic Shaggy Mossy Pelt Masses along Dorsal Spine & Shoulders (no pointy low-poly cones)
  for (let s = 0; s < 5; s++) {
    const peltLobe = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34 - s * 0.025, 1), furDarkMat);
    peltLobe.scale.set(1.15, 0.85, 0.72);
    peltLobe.position.set(0, 0.56 - s * 0.28, -0.78 - s * 0.03);
    peltLobe.rotation.x = -0.35;
    mChest.add(peltLobe);
  }
  [-1, 1].forEach((side) => {
    for (let f = 0; f < 3; f++) {
      const shoulderMane = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26, 1), furDarkMat);
      shoulderMane.scale.set(1.15, 0.82, 0.9);
      shoulderMane.position.set(side * (0.72 + f * 0.15), 0.54 - f * 0.14, 0.02 - f * 0.08);
      mChest.add(shoulderMane);
    }
  });

  // Sculpted Cyclopean Skull & Glowing Eye (smooth high-subdivision organic form)
  const skullGeo = new THREE.IcosahedronGeometry(0.54, 3);
  const sPos = skullGeo.attributes.position;
  for (let i = 0; i < sPos.count; i++) {
    let x = sPos.getX(i) * 0.94;
    let y = sPos.getY(i) * 1.04;
    let z = sPos.getZ(i) * 1.14;
    if (y > 0.14 && z > 0.14) z += 0.11; // heavy overhanging brow ridge
    sPos.setXYZ(i, x, y, z);
  }
  skullGeo.computeVertexNormals();

  const skull = new THREE.Mesh(skullGeo, furDarkMat);
  skull.castShadow = true;
  mHead.add(skull);

  const eyeMesh = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 12), eyeMat);
  eyeMesh.position.set(0, 0.07, 0.54);
  mHead.add(eyeMesh);

  const eyeLight = new THREE.PointLight(0xff4e1f, 2.0, 5.5, 2.0);
  eyeLight.position.set(0, 0.08, 0.85);
  mHead.add(eyeLight);

  // AnimationMixer + Clips for Mapinguari
  const mixer = new THREE.AnimationMixer(skeletonRoot);
  const clips = {
    sleep: new THREE.AnimationClip('m_sleep', 2.4, [
      beastPTrack('MHips', [0, 1.2, 2.4], [[0, 0.78, 0], [0, 0.74, 0], [0, 0.78, 0]]),
      beastQTrack('MSpine', [0, 1.2, 2.4], [[0.55, 0, 0], [0.6, 0, 0], [0.55, 0, 0]]),
      beastQTrack('MLUpperArm', [0, 2.4], [[-0.5, 0, -0.2], [-0.5, 0, -0.2]]),
      beastQTrack('MRUpperArm', [0, 2.4], [[-0.5, 0, 0.2], [-0.5, 0, 0.2]]),
    ]),
    walk: new THREE.AnimationClip('m_walk', 1.2, [
      beastPTrack('MHips', [0, 0.3, 0.6, 0.9, 1.2], [[0, 1.38, 0], [0, 1.32, 0], [0, 1.38, 0], [0, 1.32, 0], [0, 1.38, 0]]),
      beastQTrack('MSpine', [0, 0.6, 1.2], [[0.14, -0.08, 0], [0.14, 0.08, 0], [0.14, -0.08, 0]]),
      beastQTrack('MLThigh', [0, 0.6, 1.2], [[-0.42, 0, 0], [0.38, 0, 0], [-0.42, 0, 0]]),
      beastQTrack('MLShin', [0, 0.6, 1.2], [[0.2, 0, 0], [0.55, 0, 0], [0.2, 0, 0]]),
      beastQTrack('MRThigh', [0, 0.6, 1.2], [[0.38, 0, 0], [-0.42, 0, 0], [0.38, 0, 0]]),
      beastQTrack('MRShin', [0, 0.6, 1.2], [[0.55, 0, 0], [0.2, 0, 0], [0.55, 0, 0]]),
      beastQTrack('MLUpperArm', [0, 0.6, 1.2], [[0.28, 0, -0.15], [-0.48, 0, -0.15], [0.28, 0, -0.15]]),
      beastQTrack('MLForearm', [0, 0.6, 1.2], [[-0.45, 0, 0], [-0.65, 0, 0], [-0.45, 0, 0]]),
      beastQTrack('MRUpperArm', [0, 0.6, 1.2], [[-0.48, 0, 0.15], [0.28, 0, 0.15], [-0.48, 0, 0.15]]),
      beastQTrack('MRForearm', [0, 0.6, 1.2], [[-0.65, 0, 0], [-0.45, 0, 0], [-0.65, 0, 0]]),
    ]),
    chase: new THREE.AnimationClip('m_chase', 0.72, [
      beastPTrack('MHips', [0, 0.18, 0.36, 0.54, 0.72], [[0, 1.34, 0], [0, 1.44, 0], [0, 1.34, 0], [0, 1.44, 0], [0, 1.34, 0]]),
      beastQTrack('MSpine', [0, 0.36, 0.72], [[0.28, -0.14, 0], [0.28, 0.14, 0], [0.28, -0.14, 0]]),
      beastQTrack('MLThigh', [0, 0.36, 0.72], [[-0.72, 0, 0], [0.64, 0, 0], [-0.72, 0, 0]]),
      beastQTrack('MRThigh', [0, 0.36, 0.72], [[0.64, 0, 0], [-0.72, 0, 0], [0.64, 0, 0]]),
      beastQTrack('MLUpperArm', [0, 0.36, 0.72], [[0.45, 0, -0.22], [-0.88, 0, -0.22], [0.45, 0, -0.22]]),
      beastQTrack('MLForearm', [0, 0.72], [[-0.68, 0, 0], [-0.68, 0, 0]]),
      beastQTrack('MRUpperArm', [0, 0.36, 0.72], [[-0.88, 0, 0.22], [0.45, 0, 0.22], [-0.88, 0, 0.22]]),
      beastQTrack('MRForearm', [0, 0.72], [[-0.68, 0, 0], [-0.68, 0, 0]]),
    ]),
    attack: new THREE.AnimationClip('m_attack', 0.85, [
      beastPTrack('MHips', [0, 0.3, 0.55, 0.85], [[0, 1.38, 0], [0, 1.52, 0], [0, 1.32, 0.22], [0, 1.38, 0]]),
      beastQTrack('MSpine', [0, 0.3, 0.55, 0.85], [[0.1, 0, 0], [-0.28, 0, 0], [0.48, 0, 0], [0.15, 0, 0]]),
      beastQTrack('MLUpperArm', [0, 0.3, 0.55, 0.85], [[-0.3, 0, -0.2], [-2.15, 0, -0.45], [-0.55, 0, 0.25], [-0.3, 0, -0.2]]),
      beastQTrack('MRUpperArm', [0, 0.3, 0.55, 0.85], [[-0.3, 0, 0.2], [-2.15, 0, 0.45], [-0.55, 0, -0.25], [-0.3, 0, 0.2]]),
    ]),
    stun: new THREE.AnimationClip('m_stun', 1.1, [
      beastPTrack('MHips', [0, 0.55, 1.1], [[0, 1.24, 0], [0, 1.2, 0], [0, 1.24, 0]]),
      beastQTrack('MSpine', [0, 0.28, 0.82, 1.1], [[-0.18, 0, 0], [-0.28, -0.22, -0.15], [-0.28, 0.22, 0.15], [-0.18, 0, 0]]),
      beastQTrack('MHead', [0, 0.28, 0.82, 1.1], [[0.1, 0, 0], [0.25, -0.4, 0], [0.25, 0.4, 0], [0.1, 0, 0]]),
      beastQTrack('MLUpperArm', [0, 0.55, 1.1], [[-0.9, 0, -0.4], [-1.1, 0, -0.3], [-0.9, 0, -0.4]]),
      beastQTrack('MRUpperArm', [0, 0.55, 1.1], [[-0.9, 0, 0.4], [-1.1, 0, 0.3], [-0.9, 0, 0.4]]),
    ]),
  };

  const actions = {
    sleep: mixer.clipAction(clips.sleep),
    walk: mixer.clipAction(clips.walk),
    chase: mixer.clipAction(clips.chase),
    attack: mixer.clipAction(clips.attack),
    stun: mixer.clipAction(clips.stun),
  };

  let activeKey: keyof typeof actions = 'sleep';
  actions.sleep.play();

  const updateAnimation = (
    state: MapinguariState,
    moved: boolean,
    elapsed: number,
    delta: number
  ) => {
    let nextKey: keyof typeof actions = 'walk';
    if (state === 'dormindo') {
      nextKey = 'sleep';
      eyeLight.intensity = 0.4;
    } else if (state === 'atordoada') {
      nextKey = 'stun';
      eyeLight.intensity = 1.4;
    } else if (state === 'atacando') {
      nextKey = 'attack';
      eyeLight.intensity = 6.2;
    } else if (state === 'perseguindo') {
      nextKey = 'chase';
      eyeLight.intensity = 5.4;
    } else {
      nextKey = 'walk';
      actions.walk.timeScale = moved ? 1.0 : 0.32;
      eyeLight.intensity = state === 'detectando' ? 4.4 : 3.0;
    }

    if (nextKey !== activeKey) {
      const prev = actions[activeKey];
      const next = actions[nextKey];
      next.reset();
      next.play();
      prev.crossFadeTo(next, 0.22, true);
      activeKey = nextKey;
    }

    const breath = 1 + Math.sin(elapsed * 2.1) * 0.04;
    mChest.scale.set(breath, 1 + Math.cos(elapsed * 2.1) * 0.025, breath);

    mixer.update(delta);
  };

  return {
    group,
    skeletonRoot,
    skeleton,
    bones,
    skinnedMeshes,
    mixer,
    eyeLight,
    eyeMesh,
    updateAnimation,
  };
}

export function buildArrowMesh(): THREE.Group {
  const arrow = new THREE.Group();
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.015, 0.85, 6),
    new THREE.MeshStandardMaterial({ color: 0x8f6b3e, roughness: 0.7 })
  );
  shaft.rotation.x = Math.PI / 2;
  arrow.add(shaft);

  const tip = new THREE.Mesh(
    new THREE.ConeGeometry(0.036, 0.14, 5),
    new THREE.MeshStandardMaterial({ color: 0x423529, roughness: 0.45 })
  );
  tip.rotation.x = Math.PI / 2;
  tip.position.z = 0.46;
  arrow.add(tip);

  const fletch = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.01, 0.16),
    new THREE.MeshStandardMaterial({ color: 0xb84a2f, roughness: 0.8 })
  );
  fletch.position.z = -0.35;
  arrow.add(fletch);

  return arrow;
}

export function buildEnvironmentalTargetMesh(target: EnvironmentalTarget): THREE.Group {
  const group = new THREE.Group();
  if (target.kind === 'hive') {
    const hive = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 10, 8),
      new THREE.MeshStandardMaterial({
        color: 0x7a5c32,
        roughness: 0.9,
      })
    );
    hive.scale.set(0.95, 1.3, 0.95);
    hive.castShadow = true;
    group.add(hive);
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.38, 0.05, 6, 14),
      new THREE.MeshStandardMaterial({ color: 0xd9a13b, emissive: 0x4f3206 })
    );
    band.rotation.x = Math.PI / 2;
    group.add(band);
  } else if (target.kind === 'resin_pot') {
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.24, 0.52, 10),
      new THREE.MeshStandardMaterial({
        color: 0x6e3a25,
        roughness: 0.78,
      })
    );
    const glow = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 8, 8),
      new THREE.MeshStandardMaterial({
        color: 0xff9b33,
        emissive: 0xff6a1a,
        emissiveIntensity: 1.6,
      })
    );
    glow.position.y = 0.22;
    group.add(pot, glow);
  } else {
    const tin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.16, 0.34, 10),
      new THREE.MeshStandardMaterial({
        color: 0xb5bcc2,
        roughness: 0.26,
        metalness: 0.85,
      })
    );
    group.add(tin);
  }
  return group;
}

export function buildSmokeCloud(textures: ProceduralTextureSet): THREE.Group {
  const cloud = new THREE.Group();
  for (let i = 0; i < 8; i++) {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: textures.mistSprite,
        color: 0x94c9a8,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      })
    );
    const angle = (i / 8) * Math.PI * 2;
    sprite.position.set(Math.cos(angle) * 1.4, 0.9 + (i % 3) * 0.45, Math.sin(angle) * 1.4);
    sprite.scale.set(4.2, 3.0, 1);
    cloud.add(sprite);
  }
  return cloud;
}

export function buildMysticBarrier(): THREE.Group {
  const barrier = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(3.4, 0.08, 10, 42),
    new THREE.MeshStandardMaterial({
      color: 0x64dfa0,
      emissive: 0x3ec47d,
      emissiveIntensity: 2.2,
      transparent: true,
      opacity: 0.85,
    })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.2;
  barrier.add(ring);

  const dome = new THREE.Mesh(
    new THREE.CylinderGeometry(3.4, 3.4, 2.6, 28, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0x58d493,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  dome.position.y = 1.3;
  barrier.add(dome);

  const light = new THREE.PointLight(0x52e098, 5.5, 11, 1.5);
  light.position.y = 1.4;
  barrier.add(light);

  return barrier;
}

/**
 * Builds a composite giant Amazonian Kapok / Seringueira tree with buttress roots.
 */
export function buildGiantTree(
  textures: ProceduralTextureSet,
  options: { scale?: number; withLatexCup?: boolean; seed?: number } = {}
): THREE.Group {
  const { scale = 1, withLatexCup = false, seed = 1 } = options;
  const tree = new THREE.Group();

  const barkMat = new THREE.MeshStandardMaterial({
    map: textures.barkMap,
    bumpMap: textures.barkBump,
    bumpScale: 0.14,
    roughness: 0.92,
    metalness: 0.02,
  });

  const canopyMat = new THREE.MeshStandardMaterial({
    map: textures.foliageMap,
    color: 0x2a4b2d,
    roughness: 0.85,
    metalness: 0.02,
  });

  const vineMat = new THREE.MeshStandardMaterial({
    color: 0x2f3b22,
    roughness: 0.88,
  });

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.92, 11.5, 12),
    barkMat
  );
  trunk.position.y = 5.75;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  tree.add(trunk);

  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2 + (seed % 3) * 0.4;
    const rootShape = new THREE.BoxGeometry(0.28, 2.8, 1.65);
    const root = new THREE.Mesh(rootShape, barkMat);
    root.position.set(Math.cos(angle) * 0.88, 1.15, Math.sin(angle) * 0.88);
    root.rotation.y = -angle + Math.PI / 2;
    root.rotation.x = 0.28;
    root.castShadow = true;
    root.receiveShadow = true;
    tree.add(root);
  }

  const crownOffsets: [number, number, number, number][] = [
    [0, 12.2, 0, 3.8],
    [2.1, 11.0, 1.4, 2.7],
    [-2.2, 10.6, -1.2, 2.9],
    [1.2, 11.4, -2.0, 2.4],
  ];
  crownOffsets.forEach(([cx, cy, cz, radius]) => {
    const crown = new THREE.Mesh(
      new THREE.DodecahedronGeometry(radius, 1),
      canopyMat
    );
    crown.position.set(cx, cy, cz);
    crown.scale.set(1.15, 0.72, 1.15);
    crown.castShadow = true;
    tree.add(crown);
  });

  for (let v = 0; v < 3; v++) {
    const angle = v * 2.1 + seed;
    const vine = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.02, 5.2, 5),
      vineMat
    );
    vine.position.set(Math.cos(angle) * 1.9, 7.6, Math.sin(angle) * 1.9);
    tree.add(vine);
  }

  if (withLatexCup) {
    const cupMat = new THREE.MeshStandardMaterial({
      color: 0x8f9496,
      roughness: 0.38,
      metalness: 0.78,
    });
    const latexMat = new THREE.MeshStandardMaterial({
      color: 0xe6dec3,
      roughness: 0.3,
      metalness: 0.05,
    });
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.11, 0.22, 10),
      cupMat
    );
    cup.position.set(0.84, 1.32, 0);
    tree.add(cup);

    const latexPool = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.04, 10),
      latexMat
    );
    latexPool.position.set(0.84, 1.4, 0);
    tree.add(latexPool);
  }

  tree.scale.setScalar(scale);
  return tree;
}

export function buildTapiriShelter(textures: ProceduralTextureSet): {
  group: THREE.Group;
  fireLight: THREE.PointLight;
} {
  const group = new THREE.Group();

  const woodMat = new THREE.MeshStandardMaterial({
    map: textures.barkMap,
    color: 0x5d432a,
    roughness: 0.88,
  });
  const thatchMat = new THREE.MeshStandardMaterial({
    map: textures.thatchMap,
    roughness: 0.94,
    side: THREE.DoubleSide,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x3b3d38,
    roughness: 0.92,
  });

  const postPositions: [number, number][] = [
    [-1.6, -1.3],
    [1.6, -1.3],
    [-1.6, 1.3],
    [1.6, 1.3],
  ];
  postPositions.forEach(([px, pz]) => {
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.11, 2.6, 8),
      woodMat
    );
    post.position.set(px, 1.3, pz);
    post.castShadow = true;
    post.receiveShadow = true;
    group.add(post);
  });

  const ridge = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 3.8, 8),
    woodMat
  );
  ridge.rotation.z = Math.PI / 2;
  ridge.position.set(0, 3.15, 0);
  group.add(ridge);

  const panelGeo = new THREE.BoxGeometry(3.9, 0.12, 2.25);
  const roofLeft = new THREE.Mesh(panelGeo, thatchMat);
  roofLeft.position.set(0, 2.7, -0.92);
  roofLeft.rotation.x = 0.56;
  roofLeft.castShadow = true;
  roofLeft.receiveShadow = true;

  const roofRight = new THREE.Mesh(panelGeo, thatchMat);
  roofRight.position.set(0, 2.7, 0.92);
  roofRight.rotation.x = -0.56;
  roofRight.castShadow = true;
  roofRight.receiveShadow = true;
  group.add(roofLeft, roofRight);

  const tableTop = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 0.08, 0.7),
    woodMat
  );
  tableTop.position.set(-0.6, 0.86, -0.45);
  tableTop.castShadow = true;
  group.add(tableTop);

  for (let s = 0; s < 8; s++) {
    const angle = (s / 8) * Math.PI * 2;
    const stone = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.16, 0),
      stoneMat
    );
    stone.position.set(
      1.85 + Math.cos(angle) * 0.52,
      0.1,
      0.85 + Math.sin(angle) * 0.52
    );
    group.add(stone);
  }

  const emberCore = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.24, 0),
    new THREE.MeshStandardMaterial({
      color: 0xff6b22,
      emissive: 0xff5a18,
      emissiveIntensity: 2.5,
      roughness: 0.6,
    })
  );
  emberCore.position.set(1.85, 0.12, 0.85);
  group.add(emberCore);

  const fireLight = new THREE.PointLight(0xff8c3a, 7.5, 18, 1.5);
  fireLight.position.set(1.85, 0.85, 0.85);
  group.add(fireLight);

  return { group, fireLight };
}

export function buildAncestralMarker(): THREE.Group {
  const shrine = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x3b443b,
    roughness: 0.9,
    metalness: 0.05,
  });
  const runeMat = new THREE.MeshStandardMaterial({
    color: 0x6fd098,
    emissive: 0x3fa870,
    emissiveIntensity: 1.4,
    roughness: 0.4,
  });

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(1.1, 1.35, 0.35, 7),
    stoneMat
  );
  base.position.y = 0.175;
  base.receiveShadow = true;
  shrine.add(base);

  const monolith = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.48, 2.35, 6),
    stoneMat
  );
  monolith.position.y = 1.4;
  monolith.castShadow = true;
  shrine.add(monolith);

  const runeRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.045, 8, 18),
    runeMat
  );
  runeRing.rotation.x = Math.PI / 2;
  runeRing.position.y = 1.65;
  shrine.add(runeRing);

  const shrineLight = new THREE.PointLight(0x52c788, 3.8, 10, 1.8);
  shrineLight.position.set(0, 1.8, 0);
  shrine.add(shrineLight);

  return shrine;
}

export function buildMapinguariTracks(): THREE.Group {
  const group = new THREE.Group();
  const mudTrackMat = new THREE.MeshStandardMaterial({
    color: 0x16110b,
    roughness: 0.45,
    metalness: 0.05,
  });

  const pad = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.62, 0.08, 10),
    mudTrackMat
  );
  pad.position.y = 0.03;
  group.add(pad);

  for (let c = -1; c <= 1; c++) {
    const claw = new THREE.Mesh(
      new THREE.ConeGeometry(0.11, 0.42, 6),
      mudTrackMat
    );
    claw.rotation.x = Math.PI / 2;
    claw.position.set(c * 0.25, 0.05, 0.62);
    group.add(claw);
  }

  return group;
}

export function buildPassageGateway(
  textures: ProceduralTextureSet,
  variant: 'wood_trail' | 'stone_arch' = 'wood_trail'
): THREE.Group {
  const g = new THREE.Group();
  const isStone = variant === 'stone_arch';

  const frameMat = isStone
    ? new THREE.MeshStandardMaterial({
        color: 0x3a4640,
        roughness: 0.88,
        metalness: 0.08,
      })
    : new THREE.MeshStandardMaterial({
        map: textures.barkMap,
        color: 0x73553a,
        roughness: 0.88,
      });

  const stepMat = new THREE.MeshStandardMaterial({
    color: isStone ? 0x2c3631 : 0x5c422c,
    roughness: 0.92,
  });

  const glowColor = isStone ? 0x56e0b8 : 0x62d6f0;
  const runeMat = new THREE.MeshStandardMaterial({
    color: glowColor,
    emissive: glowColor,
    emissiveIntensity: 1.8,
    roughness: 0.25,
  });

  // Threshold walkway / stone step
  const step = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, 1.4), stepMat);
  step.position.y = 0.08;
  step.receiveShadow = true;
  g.add(step);

  // Two vertical pillars
  [-1.05, 1.05].forEach((px) => {
    const post = new THREE.Mesh(
      isStone
        ? new THREE.CylinderGeometry(0.24, 0.34, 2.75, 7)
        : new THREE.CylinderGeometry(0.14, 0.17, 2.75, 8),
      frameMat
    );
    post.position.set(px, 1.38, 0);
    post.castShadow = true;
    g.add(post);
  });

  // Crossbeam / Lintel
  const lintel = new THREE.Mesh(
    isStone ? new THREE.BoxGeometry(2.8, 0.42, 0.65) : new THREE.BoxGeometry(2.6, 0.22, 0.28),
    frameMat
  );
  lintel.position.set(0, 2.72, 0);
  lintel.castShadow = true;
  g.add(lintel);

  // Hanging lantern / glowing rune core
  const cord = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.02, 0.36, 6),
    new THREE.MeshStandardMaterial({ color: 0x26211c, roughness: 0.9 })
  );
  cord.position.set(0, 2.42, 0);
  g.add(cord);

  const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), runeMat);
  orb.position.set(0, 2.18, 0);
  g.add(orb);

  // Directional guide arrow plaque on crossbeam
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.24, 0.08),
    new THREE.MeshStandardMaterial({ color: 0xb58938, roughness: 0.55, metalness: 0.25 })
  );
  sign.position.set(0, 2.74, isStone ? 0.36 : 0.18);
  g.add(sign);

  const light = new THREE.PointLight(glowColor, 3.2, 12, 1.6);
  light.position.set(0, 2.25, 0.4);
  g.add(light);

  return g;
}

