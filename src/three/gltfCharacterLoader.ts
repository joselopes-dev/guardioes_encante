import * as THREE from 'three';
import { GLTF, GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { AnimationStateName, CharacterId } from '../types/game';
import { ALL_ANIMATION_STATES } from './characterAnimations';

/**
 * Standardized Bone Convention for Blender / Mixamo GLB/GLTF Character Imports.
 * Matches the internal 23-bone procedural humanoid skeleton so AnimationClips
 * and custom accessories (bow, staff, lantern, quiver) attach identically.
 */
export const STANDARD_HUMANOID_BONES = [
  'Hips',
  'Spine',
  'Chest',
  'Neck',
  'Head',
  'LeftShoulder',
  'LeftUpperArm',
  'LeftForearm',
  'LeftHand',
  'LeftThumb',
  'LeftFingers',
  'RightShoulder',
  'RightUpperArm',
  'RightForearm',
  'RightHand',
  'RightThumb',
  'RightFingers',
  'LeftThigh',
  'LeftShin',
  'LeftFoot',
  'RightThigh',
  'RightShin',
  'RightFoot',
] as const;

export const STANDARD_CREATURE_BONES = [
  'MHips',
  'MSpine',
  'MChest',
  'MNeck',
  'MHead',
  'MLUpperArm',
  'MLForearm',
  'MRUpperArm',
  'MRForearm',
  'MLThigh',
  'MLShin',
  'MLFoot',
  'MRThigh',
  'MRShin',
  'MRFoot',
] as const;

export const STANDARD_MATERIAL_SLOTS = [
  'Skin',
  'Face',
  'ClothPrimary',
  'ClothSecondary',
  'Leather',
  'Hair',
  'Wood',
  'Metal',
  'Eyes',
] as const;

export const HUMANOID_BONE_ALIASES: Record<string, (typeof STANDARD_HUMANOID_BONES)[number]> = {
  hips: 'Hips',
  mixamorighips: 'Hips',
  pelvis: 'Hips',
  spine: 'Spine',
  mixamorigspine: 'Spine',
  chest: 'Chest',
  spine1: 'Chest',
  spine2: 'Chest',
  mixamorigspine2: 'Chest',
  neck: 'Neck',
  mixamorigneck: 'Neck',
  head: 'Head',
  mixamorighead: 'Head',
  leftshoulder: 'LeftShoulder',
  shoulder_l: 'LeftShoulder',
  mixamorigleftshoulder: 'LeftShoulder',
  leftupperarm: 'LeftUpperArm',
  leftarm: 'LeftUpperArm',
  upperarm_l: 'LeftUpperArm',
  mixamorigleftarm: 'LeftUpperArm',
  leftforearm: 'LeftForearm',
  forearm_l: 'LeftForearm',
  mixamorigleftforearm: 'LeftForearm',
  lefthand: 'LeftHand',
  hand_l: 'LeftHand',
  mixamoriglefthand: 'LeftHand',
  leftthumb: 'LeftThumb',
  rightshoulder: 'RightShoulder',
  shoulder_r: 'RightShoulder',
  mixamorigrightshoulder: 'RightShoulder',
  rightupperarm: 'RightUpperArm',
  rightarm: 'RightUpperArm',
  upperarm_r: 'RightUpperArm',
  mixamorigrightarm: 'RightUpperArm',
  rightforearm: 'RightForearm',
  forearm_r: 'RightForearm',
  mixamorigrightforearm: 'RightForearm',
  righthand: 'RightHand',
  hand_r: 'RightHand',
  mixamorigrighthand: 'RightHand',
  rightthumb: 'RightThumb',
  leftthigh: 'LeftThigh',
  leftupleg: 'LeftThigh',
  thigh_l: 'LeftThigh',
  mixamorigleftupleg: 'LeftThigh',
  leftshin: 'LeftShin',
  leftleg: 'LeftShin',
  shin_l: 'LeftShin',
  mixamorigleftleg: 'LeftShin',
  leftfoot: 'LeftFoot',
  foot_l: 'LeftFoot',
  mixamorigleftfoot: 'LeftFoot',
  rightthigh: 'RightThigh',
  rightupleg: 'RightThigh',
  thigh_r: 'RightThigh',
  mixamorigrightupleg: 'RightThigh',
  rightshin: 'RightShin',
  rightleg: 'RightShin',
  shin_r: 'RightShin',
  mixamorigrightleg: 'RightShin',
  rightfoot: 'RightFoot',
  foot_r: 'RightFoot',
  mixamorigrightfoot: 'RightFoot',
};

const ANIMATION_CLIP_ALIASES: Record<string, AnimationStateName> = {
  idle: 'idle',
  parada: 'idle',
  walk: 'walk',
  caminhada: 'walk',
  andar: 'walk',
  run: 'run',
  corrida: 'run',
  correr: 'run',
  crouch: 'crouch',
  agachar: 'crouch',
  stealth: 'stealth',
  furtivo: 'stealth',
  jump: 'jump',
  pular: 'jump',
  salto: 'jump',
  land: 'land',
  aterrissar: 'land',
  dodge: 'dodge',
  esquiva: 'dodge',
  defend: 'defend',
  defesa: 'defend',
  bow_shoot: 'bow_shoot',
  bowshoot: 'bow_shoot',
  tiroarco: 'bow_shoot',
  skill: 'skill',
  ritual: 'skill',
  habilidade: 'skill',
  hit: 'hit',
  dano: 'hit',
  death: 'death',
  morte: 'death',
  victory: 'victory',
  vitoria: 'victory',
};

export interface GLBValidationReport {
  isValidSkinnedRig: boolean;
  skinnedMeshCount: number;
  hasSkeleton: boolean;
  hasSkinWeights: boolean;
  matchedBones: string[];
  missingBones: string[];
  matchedMaterialSlots: string[];
  mappedClips: AnimationStateName[];
  unmappedClips: string[];
}

export interface LoadedGLBCharacterAsset {
  characterId: CharacterId | 'mapinguari';
  root: THREE.Group;
  skinnedMeshes: THREE.SkinnedMesh[];
  skeleton: THREE.Skeleton | null;
  bones: Record<string, THREE.Bone>;
  clips: Partial<Record<AnimationStateName, THREE.AnimationClip>>;
  report: GLBValidationReport;
  dispose: () => void;
}

function normalizeNameKey(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/**
 * Normalizes bone names, animation clip names, pivot grounding, and scale
 * for any Blender/Mixamo GLB/GLTF character asset parsed by GLTFLoader.
 */
export function adaptGLTFToStandardRig(
  gltf: GLTF,
  characterId: CharacterId | 'mapinguari',
  targetHeightMeters = characterId === 'mapinguari' ? 3.4 : 1.74
): LoadedGLBCharacterAsset {
  const root = gltf.scene;
  root.name = `GLBCharacter_${characterId}`;

  const bones: Record<string, THREE.Bone> = {};
  const skinnedMeshes: THREE.SkinnedMesh[] = [];
  const matchedMaterialSet = new Set<string>();
  let primarySkeleton: THREE.Skeleton | null = null;
  let hasSkinWeights = false;

  root.traverse((obj) => {
    if ((obj as THREE.Bone).isBone) {
      const bone = obj as THREE.Bone;
      const normalized = HUMANOID_BONE_ALIASES[normalizeNameKey(bone.name)];
      if (normalized) {
        bone.name = normalized;
      }
      bones[bone.name] = bone;
    }

    if ((obj as THREE.SkinnedMesh).isSkinnedMesh) {
      const sm = obj as THREE.SkinnedMesh;
      sm.castShadow = true;
      sm.receiveShadow = true;
      sm.frustumCulled = false;
      skinnedMeshes.push(sm);

      const skinIdx = sm.geometry.getAttribute('skinIndex');
      const skinWt = sm.geometry.getAttribute('skinWeight');
      if (skinIdx && skinWt && skinIdx.count > 0 && skinWt.count > 0) {
        hasSkinWeights = true;
      }
      if (!primarySkeleton && sm.skeleton) {
        primarySkeleton = sm.skeleton;
      }
    } else if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }

    if ((obj as THREE.Mesh).isMesh) {
      const rawMat = (obj as THREE.Mesh).material;
      const mats: THREE.Material[] = Array.isArray(rawMat) ? rawMat : [rawMat];
      mats.forEach((mat) => {
        if (!mat) return;
        const slot = STANDARD_MATERIAL_SLOTS.find(
          (s) => normalizeNameKey(mat.name).includes(s.toLowerCase())
        );
        if (slot) matchedMaterialSet.add(slot);
        const std = mat as THREE.MeshStandardMaterial;
        if (std.map) {
          std.map.colorSpace = THREE.SRGBColorSpace;
          std.map.needsUpdate = true;
        }
      });
    }
  });

  // Normalize height & ground bottom-center pivot cleanly at y = 0
  root.updateMatrixWorld(true);
  const bbox = new THREE.Box3().setFromObject(root);
  const currentHeight = bbox.max.y - bbox.min.y;
  if (Number.isFinite(currentHeight) && currentHeight > 0.05) {
    const scaleFactor = targetHeightMeters / currentHeight;
    root.scale.multiplyScalar(scaleFactor);
    root.updateMatrixWorld(true);
    const scaledBox = new THREE.Box3().setFromObject(root);
    const cx = (scaledBox.min.x + scaledBox.max.x) * 0.5;
    const cz = (scaledBox.min.z + scaledBox.max.z) * 0.5;
    root.position.set(-cx, -scaledBox.min.y, -cz);
  }

  // Map and retarget animation clips to standardized bone track names
  const clips: Partial<Record<AnimationStateName, THREE.AnimationClip>> = {};
  const mappedClips: AnimationStateName[] = [];
  const unmappedClips: string[] = [];

  for (const clip of gltf.animations) {
    const mappedName = ANIMATION_CLIP_ALIASES[normalizeNameKey(clip.name)];
    if (!mappedName) {
      unmappedClips.push(clip.name);
      continue;
    }
    const cloned = clip.clone();
    cloned.name = mappedName;
    cloned.tracks.forEach((track) => {
      const dotIdx = track.name.indexOf('.');
      if (dotIdx > 0) {
        const rawBone = track.name.slice(0, dotIdx);
        const prop = track.name.slice(dotIdx);
        const stdBone = HUMANOID_BONE_ALIASES[normalizeNameKey(rawBone)];
        if (stdBone) {
          track.name = `${stdBone}${prop}`;
        }
      }
    });
    clips[mappedName] = cloned;
    if (!mappedClips.includes(mappedName)) mappedClips.push(mappedName);
  }

  const expectedBones: readonly string[] =
    characterId === 'mapinguari' ? STANDARD_CREATURE_BONES : STANDARD_HUMANOID_BONES;
  const matchedBones = expectedBones.filter((b) => Boolean(bones[b]));
  const missingBones = expectedBones.filter((b) => !bones[b]);

  const report: GLBValidationReport = {
    isValidSkinnedRig:
      skinnedMeshes.length > 0 && primarySkeleton !== null && hasSkinWeights,
    skinnedMeshCount: skinnedMeshes.length,
    hasSkeleton: primarySkeleton !== null,
    hasSkinWeights,
    matchedBones,
    missingBones,
    matchedMaterialSlots: Array.from(matchedMaterialSet),
    mappedClips,
    unmappedClips,
  };

  return {
    characterId,
    root,
    skinnedMeshes,
    skeleton: primarySkeleton,
    bones,
    clips,
    report,
    dispose: () => {
      root.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mt) => mt.dispose());
          else m.material?.dispose();
        }
      });
    },
  };
}

/**
 * Loads a production Blender GLB/GLTF character asset when a valid URL is configured.
 * Never attempts network fetches unless explicitly passed a real asset URL.
 */
export async function loadStandardGLBCharacter(
  url: string,
  characterId: CharacterId | 'mapinguari',
  targetHeightMeters?: number
): Promise<LoadedGLBCharacterAsset> {
  const loader = new GLTFLoader();
  const gltf = await loader.loadAsync(url);
  return adaptGLTFToStandardRig(gltf, characterId, targetHeightMeters);
}

export function getExpectedAnimationStates(): readonly AnimationStateName[] {
  return ALL_ANIMATION_STATES;
}
