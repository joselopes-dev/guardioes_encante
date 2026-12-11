import * as THREE from 'three';
import { AnimationStateName } from '../types/game';

const _euler = new THREE.Euler();
const _quat = new THREE.Quaternion();

function qTrack(
  boneName: string,
  times: number[],
  eulers: [number, number, number][]
): THREE.QuaternionKeyframeTrack {
  const values: number[] = [];
  for (let i = 0; i < eulers.length; i++) {
    const [rx, ry, rz] = eulers[i];
    _euler.set(rx, ry, rz, 'XYZ');
    _quat.setFromEuler(_euler);
    values.push(_quat.x, _quat.y, _quat.z, _quat.w);
  }
  return new THREE.QuaternionKeyframeTrack(`${boneName}.quaternion`, times, values);
}

function pTrack(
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

export const ALL_ANIMATION_STATES: AnimationStateName[] = [
  'idle',
  'walk',
  'run',
  'crouch',
  'stealth',
  'jump',
  'land',
  'dodge',
  'defend',
  'bow_shoot',
  'skill',
  'hit',
  'death',
  'victory',
];

const ONE_SHOT_STATES = new Set<AnimationStateName>([
  'jump',
  'land',
  'dodge',
  'bow_shoot',
  'skill',
  'hit',
  'death',
  'victory',
]);

export function createCharacterAnimationClips(
  isTaina: boolean
): Record<AnimationStateName, THREE.AnimationClip> {
  const idle = new THREE.AnimationClip('idle', 2.4, [
    pTrack('Hips', [0, 1.2, 2.4], [[0, 0.88, 0], [0, 0.87, 0], [0, 0.88, 0]]),
    qTrack('Spine', [0, 1.2, 2.4], [[0.03, 0, 0], [0.055, 0.02, 0], [0.03, 0, 0]]),
    qTrack('Chest', [0, 1.2, 2.4], [[0.02, 0, 0], [-0.01, -0.02, 0], [0.02, 0, 0]]),
    qTrack('Head', [0, 1.2, 2.4], [[0.02, -0.05, 0], [-0.02, 0.06, 0], [0.02, -0.05, 0]]),
    qTrack('LeftShoulder', [0, 1.2, 2.4], [[0, 0, 0], [0, 0, 0.025], [0, 0, 0]]),
    qTrack('RightShoulder', [0, 1.2, 2.4], [[0, 0, 0], [0, 0, -0.025], [0, 0, 0]]),
    qTrack('LeftUpperArm', [0, 1.2, 2.4], [[0.04, 0, -0.1], [0.08, 0, -0.12], [0.04, 0, -0.1]]),
    qTrack('LeftForearm', [0, 1.2, 2.4], [[-0.28, 0, 0], [-0.34, 0, 0], [-0.28, 0, 0]]),
    qTrack(
      'RightUpperArm',
      [0, 1.2, 2.4],
      isTaina
        ? [[0.04, 0, 0.1], [0.08, 0, 0.12], [0.04, 0, 0.1]]
        : [[-0.24, 0, 0.14], [-0.29, 0, 0.16], [-0.24, 0, 0.14]]
    ),
    qTrack(
      'RightForearm',
      [0, 1.2, 2.4],
      isTaina
        ? [[-0.3, 0, 0], [-0.36, 0, 0], [-0.3, 0, 0]]
        : [[-0.68, 0, 0], [-0.74, 0, 0], [-0.68, 0, 0]]
    ),
    qTrack('LeftThigh', [0, 2.4], [[-0.03, 0, -0.02], [-0.03, 0, -0.02]]),
    qTrack('RightThigh', [0, 2.4], [[0.02, 0, 0.02], [0.02, 0, 0.02]]),
    qTrack('LeftShin', [0, 2.4], [[0.06, 0, 0], [0.06, 0, 0]]),
    qTrack('RightShin', [0, 2.4], [[0.05, 0, 0], [0.05, 0, 0]]),
  ]);

  const walk = new THREE.AnimationClip('walk', 0.96, [
    pTrack(
      'Hips',
      [0, 0.24, 0.48, 0.72, 0.96],
      [[0, 0.88, 0], [0, 0.85, 0], [0, 0.88, 0], [0, 0.85, 0], [0, 0.88, 0]]
    ),
    qTrack(
      'Hips',
      [0, 0.24, 0.48, 0.72, 0.96],
      [[0.04, 0.06, 0], [0.05, 0, 0.03], [0.04, -0.06, 0], [0.05, 0, -0.03], [0.04, 0.06, 0]]
    ),
    qTrack(
      'Spine',
      [0, 0.48, 0.96],
      [[0.06, -0.06, 0], [0.06, 0.06, 0], [0.06, -0.06, 0]]
    ),
    qTrack(
      'Chest',
      [0, 0.48, 0.96],
      [[0.04, -0.05, 0], [0.04, 0.05, 0], [0.04, -0.05, 0]]
    ),
    qTrack(
      'LeftThigh',
      [0, 0.24, 0.48, 0.72, 0.96],
      [[-0.48, 0, 0], [-0.08, 0, 0], [0.42, 0, 0], [0.1, 0, 0], [-0.48, 0, 0]]
    ),
    qTrack(
      'LeftShin',
      [0, 0.24, 0.48, 0.72, 0.96],
      [[0.18, 0, 0], [0.15, 0, 0], [0.35, 0, 0], [0.78, 0, 0], [0.18, 0, 0]]
    ),
    qTrack(
      'LeftFoot',
      [0, 0.24, 0.48, 0.72, 0.96],
      [[-0.12, 0, 0], [0.0, 0, 0], [0.18, 0, 0], [-0.15, 0, 0], [-0.12, 0, 0]]
    ),
    qTrack(
      'RightThigh',
      [0, 0.24, 0.48, 0.72, 0.96],
      [[0.42, 0, 0], [0.1, 0, 0], [-0.48, 0, 0], [-0.08, 0, 0], [0.42, 0, 0]]
    ),
    qTrack(
      'RightShin',
      [0, 0.24, 0.48, 0.72, 0.96],
      [[0.35, 0, 0], [0.78, 0, 0], [0.18, 0, 0], [0.15, 0, 0], [0.35, 0, 0]]
    ),
    qTrack(
      'RightFoot',
      [0, 0.24, 0.48, 0.72, 0.96],
      [[0.18, 0, 0], [-0.15, 0, 0], [-0.12, 0, 0], [0.0, 0, 0], [0.18, 0, 0]]
    ),
    qTrack(
      'LeftUpperArm',
      [0, 0.48, 0.96],
      [[0.34, 0, -0.08], [-0.36, 0, -0.08], [0.34, 0, -0.08]]
    ),
    qTrack('LeftForearm', [0, 0.48, 0.96], [[-0.36, 0, 0], [-0.52, 0, 0], [-0.36, 0, 0]]),
    qTrack(
      'RightUpperArm',
      [0, 0.48, 0.96],
      [[-0.38, 0, 0.08], [-0.1, 0, 0.08], [-0.38, 0, 0.08]]
    ),
    qTrack('RightForearm', [0, 0.48, 0.96], [[-0.68, 0, 0], [-0.82, 0, 0], [-0.68, 0, 0]]),
  ]);

  const run = new THREE.AnimationClip('run', 0.64, [
    pTrack(
      'Hips',
      [0, 0.16, 0.32, 0.48, 0.64],
      [[0, 0.83, 0], [0, 0.91, 0], [0, 0.83, 0], [0, 0.91, 0], [0, 0.83, 0]]
    ),
    qTrack(
      'Spine',
      [0, 0.32, 0.64],
      [[0.22, -0.1, 0], [0.22, 0.1, 0], [0.22, -0.1, 0]]
    ),
    qTrack('Chest', [0, 0.32, 0.64], [[0.14, -0.08, 0], [0.14, 0.08, 0], [0.14, -0.08, 0]]),
    qTrack('Head', [0, 0.64], [[-0.22, 0, 0], [-0.22, 0, 0]]),
    qTrack(
      'LeftThigh',
      [0, 0.16, 0.32, 0.48, 0.64],
      [[-0.86, 0, 0], [-0.15, 0, 0], [0.68, 0, 0], [0.18, 0, 0], [-0.86, 0, 0]]
    ),
    qTrack(
      'LeftShin',
      [0, 0.16, 0.32, 0.48, 0.64],
      [[0.36, 0, 0], [0.24, 0, 0], [0.65, 0, 0], [1.22, 0, 0], [0.36, 0, 0]]
    ),
    qTrack(
      'RightThigh',
      [0, 0.16, 0.32, 0.48, 0.64],
      [[0.68, 0, 0], [0.18, 0, 0], [-0.86, 0, 0], [-0.15, 0, 0], [0.68, 0, 0]]
    ),
    qTrack(
      'RightShin',
      [0, 0.16, 0.32, 0.48, 0.64],
      [[0.65, 0, 0], [1.22, 0, 0], [0.36, 0, 0], [0.24, 0, 0], [0.65, 0, 0]]
    ),
    qTrack(
      'LeftUpperArm',
      [0, 0.32, 0.64],
      [[0.64, 0, -0.12], [-0.66, 0, -0.12], [0.64, 0, -0.12]]
    ),
    qTrack('LeftForearm', [0, 0.32, 0.64], [[-0.98, 0, 0], [-1.18, 0, 0], [-0.98, 0, 0]]),
    qTrack(
      'RightUpperArm',
      [0, 0.32, 0.64],
      [[-0.64, 0, 0.12], [0.42, 0, 0.12], [-0.64, 0, 0.12]]
    ),
    qTrack('RightForearm', [0, 0.32, 0.64], [[-1.08, 0, 0], [-0.95, 0, 0], [-1.08, 0, 0]]),
  ]);

  const crouch = new THREE.AnimationClip('crouch', 2.0, [
    pTrack('Hips', [0, 1.0, 2.0], [[0, 0.58, 0], [0, 0.56, 0], [0, 0.58, 0]]),
    qTrack('Spine', [0, 1.0, 2.0], [[0.28, 0, 0], [0.31, 0, 0], [0.28, 0, 0]]),
    qTrack('Chest', [0, 2.0], [[0.18, 0, 0], [0.18, 0, 0]]),
    qTrack('Head', [0, 2.0], [[-0.32, 0, 0], [-0.32, 0, 0]]),
    qTrack('LeftThigh', [0, 2.0], [[-1.02, 0, -0.1], [-1.02, 0, -0.1]]),
    qTrack('LeftShin', [0, 2.0], [[1.62, 0, 0], [1.62, 0, 0]]),
    qTrack('LeftFoot', [0, 2.0], [[-0.55, 0, 0], [-0.55, 0, 0]]),
    qTrack('RightThigh', [0, 2.0], [[-0.95, 0, 0.1], [-0.95, 0, 0.1]]),
    qTrack('RightShin', [0, 2.0], [[1.52, 0, 0], [1.52, 0, 0]]),
    qTrack('RightFoot', [0, 2.0], [[-0.52, 0, 0], [-0.52, 0, 0]]),
    qTrack('LeftUpperArm', [0, 2.0], [[-0.35, 0, -0.16], [-0.35, 0, -0.16]]),
    qTrack('LeftForearm', [0, 2.0], [[-0.75, 0, 0], [-0.75, 0, 0]]),
    qTrack('RightUpperArm', [0, 2.0], [[-0.45, 0, 0.16], [-0.45, 0, 0.16]]),
    qTrack('RightForearm', [0, 2.0], [[-0.85, 0, 0], [-0.85, 0, 0]]),
  ]);

  const stealth = new THREE.AnimationClip('stealth', 1.15, [
    pTrack(
      'Hips',
      [0, 0.58, 1.15],
      [[0, 0.62, 0], [0, 0.6, 0], [0, 0.62, 0]]
    ),
    qTrack('Spine', [0, 0.58, 1.15], [[0.32, -0.05, 0], [0.32, 0.05, 0], [0.32, -0.05, 0]]),
    qTrack('Head', [0, 1.15], [[-0.28, 0, 0], [-0.28, 0, 0]]),
    qTrack(
      'LeftThigh',
      [0, 0.58, 1.15],
      [[-1.12, 0, -0.06], [-0.62, 0, -0.06], [-1.12, 0, -0.06]]
    ),
    qTrack('LeftShin', [0, 0.58, 1.15], [[1.45, 0, 0], [1.22, 0, 0], [1.45, 0, 0]]),
    qTrack(
      'RightThigh',
      [0, 0.58, 1.15],
      [[-0.62, 0, 0.06], [-1.12, 0, 0.06], [-0.62, 0, 0.06]]
    ),
    qTrack('RightShin', [0, 0.58, 1.15], [[1.22, 0, 0], [1.45, 0, 0], [1.22, 0, 0]]),
    qTrack('LeftUpperArm', [0, 0.58, 1.15], [[-0.2, 0, -0.22], [-0.4, 0, -0.22], [-0.2, 0, -0.22]]),
    qTrack('LeftForearm', [0, 1.15], [[-0.82, 0, 0], [-0.82, 0, 0]]),
    qTrack('RightUpperArm', [0, 0.58, 1.15], [[-0.45, 0, 0.2], [-0.35, 0, 0.2], [-0.45, 0, 0.2]]),
    qTrack('RightForearm', [0, 1.15], [[-0.9, 0, 0], [-0.9, 0, 0]]),
  ]);

  const jump = new THREE.AnimationClip('jump', 0.6, [
    pTrack('Hips', [0, 0.14, 0.4, 0.6], [[0, 0.72, 0], [0, 0.94, 0], [0, 0.96, 0], [0, 0.92, 0]]),
    qTrack('Spine', [0, 0.25, 0.6], [[0.22, 0, 0], [-0.08, 0, 0], [0.05, 0, 0]]),
    qTrack('LeftThigh', [0, 0.3, 0.6], [[-0.85, 0, 0], [-0.95, 0, -0.08], [-0.45, 0, 0]]),
    qTrack('LeftShin', [0, 0.3, 0.6], [[1.25, 0, 0], [1.38, 0, 0], [0.55, 0, 0]]),
    qTrack('RightThigh', [0, 0.3, 0.6], [[-0.65, 0, 0], [-0.25, 0, 0.08], [-0.35, 0, 0]]),
    qTrack('RightShin', [0, 0.3, 0.6], [[1.05, 0, 0], [0.65, 0, 0], [0.42, 0, 0]]),
    qTrack('LeftUpperArm', [0, 0.28, 0.6], [[0.3, 0, -0.2], [-1.35, 0, -0.45], [-0.8, 0, -0.3]]),
    qTrack('RightUpperArm', [0, 0.28, 0.6], [[0.2, 0, 0.2], [-1.25, 0, 0.45], [-0.7, 0, 0.3]]),
  ]);

  const land = new THREE.AnimationClip('land', 0.42, [
    pTrack('Hips', [0, 0.14, 0.42], [[0, 0.88, 0], [0, 0.64, 0], [0, 0.88, 0]]),
    qTrack('Spine', [0, 0.14, 0.42], [[0.1, 0, 0], [0.34, 0, 0], [0.05, 0, 0]]),
    qTrack('LeftThigh', [0, 0.14, 0.42], [[-0.3, 0, 0], [-0.85, 0, -0.08], [-0.05, 0, 0]]),
    qTrack('LeftShin', [0, 0.14, 0.42], [[0.4, 0, 0], [1.35, 0, 0], [0.08, 0, 0]]),
    qTrack('RightThigh', [0, 0.14, 0.42], [[-0.28, 0, 0], [-0.85, 0, 0.08], [-0.05, 0, 0]]),
    qTrack('RightShin', [0, 0.14, 0.42], [[0.38, 0, 0], [1.35, 0, 0], [0.08, 0, 0]]),
    qTrack('LeftUpperArm', [0, 0.14, 0.42], [[-0.4, 0, -0.3], [0.25, 0, -0.35], [0, 0, -0.08]]),
    qTrack('RightUpperArm', [0, 0.14, 0.42], [[-0.4, 0, 0.3], [0.25, 0, 0.35], [-0.15, 0, 0.08]]),
  ]);

  const dodge = new THREE.AnimationClip('dodge', 0.44, [
    pTrack('Hips', [0, 0.18, 0.44], [[0, 0.86, 0], [0, 0.62, 0], [0, 0.88, 0]]),
    qTrack('Hips', [0, 0.2, 0.44], [[0, 0, 0], [0.18, 0.42, 0.36], [0, 0, 0]]),
    qTrack('Spine', [0, 0.2, 0.44], [[0.1, 0, 0], [0.38, -0.25, -0.25], [0.04, 0, 0]]),
    qTrack('LeftThigh', [0, 0.2, 0.44], [[-0.2, 0, 0], [-0.95, 0, -0.25], [-0.05, 0, 0]]),
    qTrack('LeftShin', [0, 0.2, 0.44], [[0.3, 0, 0], [1.4, 0, 0], [0.08, 0, 0]]),
    qTrack('RightThigh', [0, 0.2, 0.44], [[-0.2, 0, 0], [0.35, 0, 0.35], [0, 0, 0]]),
    qTrack('LeftUpperArm', [0, 0.2, 0.44], [[-0.4, 0, -0.2], [-0.9, 0, -0.65], [0, 0, -0.1]]),
    qTrack('RightUpperArm', [0, 0.2, 0.44], [[-0.3, 0, 0.2], [-0.85, 0, 0.65], [-0.18, 0, 0.1]]),
  ]);

  const defend = new THREE.AnimationClip('defend', 1.2, [
    pTrack('Hips', [0, 0.6, 1.2], [[0, 0.78, 0], [0, 0.77, 0], [0, 0.78, 0]]),
    qTrack('Spine', [0, 1.2], [[0.14, -0.28, 0], [0.14, -0.28, 0]]),
    qTrack('Chest', [0, 1.2], [[0.08, -0.18, 0], [0.08, -0.18, 0]]),
    qTrack('LeftUpperArm', [0, 1.2], [[-1.12, 0.25, 0.42], [-1.12, 0.25, 0.42]]),
    qTrack('LeftForearm', [0, 1.2], [[-0.85, 0, -0.2], [-0.85, 0, -0.2]]),
    qTrack('RightUpperArm', [0, 1.2], [[-0.85, -0.2, -0.35], [-0.85, -0.2, -0.35]]),
    qTrack('RightForearm', [0, 1.2], [[-1.05, 0, 0], [-1.05, 0, 0]]),
    qTrack('LeftThigh', [0, 1.2], [[-0.45, 0, -0.12], [-0.45, 0, -0.12]]),
    qTrack('LeftShin', [0, 1.2], [[0.65, 0, 0], [0.65, 0, 0]]),
    qTrack('RightThigh', [0, 1.2], [[0.25, 0, 0.12], [0.25, 0, 0.12]]),
    qTrack('RightShin', [0, 1.2], [[0.35, 0, 0], [0.35, 0, 0]]),
  ]);

  // Bow Shoot: Left arm extends forward holding Paxiúba bow vertically, Right hand draws bowstring to cheek, then releases!
  const bow_shoot = new THREE.AnimationClip('bow_shoot', 0.55, [
    qTrack('Spine', [0, 0.18, 0.55], [[0.04, -0.42, 0], [0.05, -0.48, 0], [0.04, -0.15, 0]]),
    qTrack('Head', [0, 0.18, 0.55], [[0, 0.4, 0], [0, 0.45, 0], [0, 0.12, 0]]),
    qTrack('LeftShoulder', [0, 0.18, 0.55], [[0, 0.18, 0], [0, 0.22, 0], [0, 0, 0]]),
    qTrack(
      'LeftUpperArm',
      [0, 0.18, 0.55],
      [[-1.48, 0.35, -0.04], [-1.52, 0.42, -0.04], [-1.1, 0.12, -0.08]]
    ),
    qTrack('LeftForearm', [0, 0.18, 0.55], [[-0.08, 0, 0], [-0.06, 0, 0], [-0.22, 0, 0]]),
    qTrack('LeftHand', [0, 0.18, 0.55], [[1.48, 0, 0.16], [1.52, 0, 0.16], [0.35, 0, 0]]),
    qTrack('RightShoulder', [0, 0.18, 0.55], [[0, -0.14, 0.05], [0, -0.18, 0.06], [0, 0, 0]]),
    qTrack(
      'RightUpperArm',
      [0, 0.18, 0.34, 0.55],
      [[-0.32, 0.05, 1.15], [-0.36, 0.08, 1.28], [-0.28, 0, 0.95], [-0.12, 0, 0.12]]
    ),
    qTrack(
      'RightForearm',
      [0, 0.18, 0.34, 0.55],
      [[-0.18, 0, -1.75], [-0.22, 0, -1.98], [-0.15, 0, -1.2], [-0.35, 0, -0.12]]
    ),
    qTrack(
      'RightHand',
      [0, 0.18, 0.34, 0.55],
      [[0.15, 0.25, 0.65], [0.22, 0.32, 0.72], [0.1, 0.15, 0.3], [0, 0, 0]]
    ),
  ]);

  // Skill / Ritual (Iara raises healer staff / hands toward sky & channels energy; Tainá readies tactical stance)
  const skill = new THREE.AnimationClip('skill', 0.85, [
    pTrack('Hips', [0, 0.35, 0.85], [[0, 0.88, 0], [0, 0.83, 0], [0, 0.88, 0]]),
    qTrack('Spine', [0, 0.35, 0.85], [[0.05, 0, 0], [-0.14, 0, 0], [0.04, 0, 0]]),
    qTrack('Head', [0, 0.35, 0.85], [[0, 0, 0], [-0.24, 0, 0], [0, 0, 0]]),
    qTrack(
      'LeftUpperArm',
      [0, 0.35, 0.85],
      [[-0.35, 0, -0.2], [isTaina ? -1.1 : -2.15, 0, -0.35], [-0.15, 0, -0.1]]
    ),
    qTrack('LeftForearm', [0, 0.35, 0.85], [[-0.5, 0, 0], [-0.35, 0, 0], [-0.3, 0, 0]]),
    qTrack(
      'RightUpperArm',
      [0, 0.35, 0.85],
      [[-0.35, 0, 0.2], [-1.45, 0, 0.42], [-0.22, 0, 0.12]]
    ),
    qTrack('RightForearm', [0, 0.35, 0.85], [[-0.7, 0, 0], [-0.5, 0, 0], [-0.65, 0, 0]]),
  ]);

  const hit = new THREE.AnimationClip('hit', 0.46, [
    pTrack('Hips', [0, 0.14, 0.46], [[0, 0.88, 0], [0, 0.78, -0.06], [0, 0.88, 0]]),
    qTrack('Spine', [0, 0.14, 0.46], [[0, 0, 0], [-0.36, 0.22, -0.15], [0.04, 0, 0]]),
    qTrack('Head', [0, 0.14, 0.46], [[0, 0, 0], [-0.35, -0.24, 0.15], [0, 0, 0]]),
    qTrack('LeftUpperArm', [0, 0.14, 0.46], [[0, 0, -0.1], [-0.6, 0, -0.58], [0, 0, -0.1]]),
    qTrack('RightUpperArm', [0, 0.14, 0.46], [[-0.2, 0, 0.1], [-0.55, 0, 0.58], [-0.18, 0, 0.1]]),
  ]);

  const death = new THREE.AnimationClip('death', 1.1, [
    pTrack('Hips', [0, 0.4, 0.8, 1.1], [[0, 0.88, 0], [0, 0.52, -0.1], [0, 0.22, -0.2], [0, 0.14, -0.22]]),
    qTrack('Hips', [0, 0.4, 1.1], [[0, 0, 0], [-0.55, 0.15, 0], [-1.38, 0.2, 0.1]]),
    qTrack('Spine', [0, 0.4, 1.1], [[0.1, 0, 0], [0.35, 0, 0], [0.15, 0, 0]]),
    qTrack('LeftUpperArm', [0, 0.5, 1.1], [[-0.2, 0, -0.2], [-0.8, 0, -0.8], [-0.3, 0, -1.05]]),
    qTrack('RightUpperArm', [0, 0.5, 1.1], [[-0.2, 0, 0.2], [-0.7, 0, 0.7], [-0.25, 0, 0.95]]),
    qTrack('LeftThigh', [0, 0.5, 1.1], [[-0.2, 0, 0], [-0.65, 0, -0.12], [-0.2, 0, -0.18]]),
    qTrack('LeftShin', [0, 0.5, 1.1], [[0.3, 0, 0], [1.1, 0, 0], [0.45, 0, 0]]),
  ]);

  const victory = new THREE.AnimationClip('victory', 1.6, [
    pTrack('Hips', [0, 0.5, 1.6], [[0, 0.88, 0], [0, 0.91, 0], [0, 0.89, 0]]),
    qTrack('Spine', [0, 0.5, 1.6], [[0.03, 0, 0], [-0.12, 0, 0], [-0.06, 0, 0]]),
    qTrack('Head', [0, 0.5, 1.6], [[0, 0, 0], [-0.16, 0.08, 0], [-0.08, 0, 0]]),
    qTrack('LeftUpperArm', [0, 0.5, 1.6], [[-0.2, 0, -0.1], [-2.25, 0, -0.36], [-2.05, 0, -0.3]]),
    qTrack('LeftForearm', [0, 0.5, 1.6], [[-0.4, 0, 0], [-0.28, 0, 0], [-0.32, 0, 0]]),
    qTrack('RightUpperArm', [0, 0.5, 1.6], [[-0.2, 0, 0.1], [-1.35, 0, 0.35], [-1.15, 0, 0.28]]),
  ]);

  return {
    idle,
    walk,
    run,
    crouch,
    stealth,
    jump,
    land,
    dodge,
    defend,
    bow_shoot,
    skill,
    hit,
    death,
    victory,
  };
}

export class CharacterAnimationController {
  public readonly mixer: THREE.AnimationMixer;
  public readonly clips: Record<AnimationStateName, THREE.AnimationClip>;
  public readonly actions: Record<AnimationStateName, THREE.AnimationAction>;
  public currentState: AnimationStateName = 'idle';
  private oneShotTimer = 0;

  constructor(skeletonRoot: THREE.Object3D, isTaina: boolean) {
    this.mixer = new THREE.AnimationMixer(skeletonRoot);
    this.clips = createCharacterAnimationClips(isTaina);
    const actionMap = {} as Record<AnimationStateName, THREE.AnimationAction>;

    for (const name of ALL_ANIMATION_STATES) {
      const action = this.mixer.clipAction(this.clips[name]);
      if (ONE_SHOT_STATES.has(name)) {
        action.setLoop(THREE.LoopOnce, 1);
        action.clampWhenFinished = true;
      } else {
        action.setLoop(THREE.LoopRepeat, Infinity);
      }
      actionMap[name] = action;
    }

    this.actions = actionMap;
    this.actions.idle.play();
  }

  public isOneShotActive(): boolean {
    return this.oneShotTimer > 0 && ONE_SHOT_STATES.has(this.currentState);
  }

  public triggerOneShot(state: AnimationStateName, fadeSec = 0.12): void {
    const nextAction = this.actions[state];
    const prevAction = this.actions[this.currentState];
    if (!nextAction) return;

    nextAction.reset();
    nextAction.setEffectiveTimeScale(1);
    nextAction.setEffectiveWeight(1);
    nextAction.play();

    if (prevAction && prevAction !== nextAction) {
      prevAction.crossFadeTo(nextAction, fadeSec, false);
    }

    this.currentState = state;
    this.oneShotTimer = this.clips[state].duration;
  }

  public transitionTo(state: AnimationStateName, fadeSec = 0.18): void {
    if (
      this.oneShotTimer > 0 &&
      !ONE_SHOT_STATES.has(state) &&
      this.currentState !== 'victory' &&
      this.currentState !== 'land'
    ) {
      return;
    }
    if (this.currentState === state) return;

    this.oneShotTimer = 0;
    const nextAction = this.actions[state];
    const prevAction = this.actions[this.currentState];
    if (!nextAction) return;

    nextAction.reset();
    nextAction.setEffectiveTimeScale(1);
    nextAction.setEffectiveWeight(1);
    nextAction.play();

    if (prevAction) {
      prevAction.crossFadeTo(nextAction, fadeSec, true);
    }
    this.currentState = state;
  }

  public update(delta: number): void {
    if (this.oneShotTimer > 0) {
      this.oneShotTimer = Math.max(0, this.oneShotTimer - delta);
    }
    this.mixer.update(delta);
  }

  public dispose(): void {
    this.mixer.stopAllAction();
  }
}
