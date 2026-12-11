import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CapatazAIController } from '../ai/chapter2AI';
import { MapinguariAIController, NoiseEvent, ObstacleCircle } from '../ai/mapinguariAI';
import { audioEngine } from '../audio/ambientAudio';
import { CHAPTER3_WORLD_POINTS } from '../data/chapter3Data';
import {
  AnimationStateName,
  Chapter3Progress,
  CharacterId,
  DangerLevel,
  FacialExpression,
  GameSettings,
  ThreatTelemetry,
  WorldPoint,
} from '../types/game';
import { SceneControlBridge, VirtualInputState } from './AmazonScene';
import { CharacterAnimationController } from './characterAnimations';
import { buildSkeletalCharacterRig } from './characterRig';
import {
  buildSabotageCharge,
  buildSealPillar,
  buildSumaumaMotherTree,
  heartGroundHeightAt,
} from './chapter3Models';
import {
  buildArrowMesh,
  buildGiantTree,
  buildMapinguariModel,
  buildMysticBarrier,
  buildPassageGateway,
  buildSmokeCloud,
} from './models';
import { buildNpcHumanoid } from './riverModels';
import { createProceduralTextures } from './textures';

interface ActiveArrow {
  mesh: THREE.Group;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  stuck: boolean;
}

interface HeartSceneProps {
  characterId: CharacterId;
  initialPosition: [number, number, number];
  initialYaw: number;
  chapter3Progress: Chapter3Progress;
  moveSpeed: number;
  settings: GameSettings;
  lanternOn: boolean;
  lanternOil: number;
  arrowCount: number;
  playerHealthRatio?: number;
  playerStaminaRatio?: number;
  playerSanityRatio?: number;
  interactedIds: string[];
  paused: boolean;
  virtualInputRef: React.MutableRefObject<VirtualInputState>;
  bridgeRef: React.MutableRefObject<SceneControlBridge | null>;
  onPlayerMove: (
    pos: [number, number, number],
    yaw: number,
    isMoving: boolean,
    isSprinting: boolean
  ) => void;
  onNearbyPointChange: (point: WorldPoint | null) => void;
  onInteractRequest: (point: WorldPoint) => void;
  onArrowFired: () => void;
  onCapatazStunned: () => void;
  onPlayerDamaged: (damage: number, blocked: boolean, dodged: boolean) => void;
  onThreatUpdate: (telemetry: ThreatTelemetry) => void;
  onAimStateChange: (aiming: boolean) => void;
  onCharacterExpressionChange?: (expr: FacialExpression, animState: AnimationStateName) => void;
}

const _moveVec = new THREE.Vector3();
const _camGoal = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();
const _aimDir = new THREE.Vector3();
const _arrowNext = new THREE.Vector3();
const _dummy = new THREE.Object3D();

export const HeartScene: React.FC<HeartSceneProps> = ({
  characterId,
  initialPosition,
  initialYaw,
  chapter3Progress,
  moveSpeed,
  settings,
  lanternOn,
  lanternOil,
  arrowCount,
  playerHealthRatio = 1,
  playerStaminaRatio = 1,
  playerSanityRatio = 1,
  interactedIds,
  paused,
  virtualInputRef,
  bridgeRef,
  onPlayerMove,
  onNearbyPointChange,
  onInteractRequest,
  onArrowFired,
  onCapatazStunned,
  onPlayerDamaged,
  onThreatUpdate,
  onAimStateChange,
  onCharacterExpressionChange,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const lanternRef = useRef({ on: lanternOn, oil: lanternOil });
  lanternRef.current = { on: lanternOn, oil: lanternOil };
  const arrowCountRef = useRef(arrowCount);
  arrowCountRef.current = arrowCount;
  const interactedRef = useRef<Set<string>>(new Set(interactedIds));
  interactedRef.current = new Set(interactedIds);
  const progressRef = useRef(chapter3Progress);
  progressRef.current = chapter3Progress;

  const vitalsRef = useRef({
    healthRatio: playerHealthRatio,
    staminaRatio: playerStaminaRatio,
    sanityRatio: playerSanityRatio,
  });
  vitalsRef.current = {
    healthRatio: playerHealthRatio,
    staminaRatio: playerStaminaRatio,
    sanityRatio: playerSanityRatio,
  };

  const callbacksRef = useRef({
    onPlayerMove,
    onNearbyPointChange,
    onInteractRequest,
    onArrowFired,
    onCapatazStunned,
    onPlayerDamaged,
    onThreatUpdate,
    onAimStateChange,
    onCharacterExpressionChange,
  });
  callbacksRef.current = {
    onPlayerMove,
    onNearbyPointChange,
    onInteractRequest,
    onArrowFired,
    onCapatazStunned,
    onPlayerDamaged,
    onThreatUpdate,
    onAimStateChange,
    onCharacterExpressionChange,
  };

  const nearbyPointRef = useRef<WorldPoint | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;
    nearbyPointRef.current = null;

    const isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param) ?? '');
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('Não foi possível inicializar o cenário 3D do Coração da Mata.');
      return;
    }

    const initialW = container.clientWidth || window.innerWidth;
    const initialH = container.clientHeight || window.innerHeight;
    renderer.setSize(initialW, initialH);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.setPixelRatio(
      isSoftwareGl
        ? 1
        : settingsRef.current.graphicsQuality === 'low'
        ? 1
        : Math.min(window.devicePixelRatio, 1.75)
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const fogColor = new THREE.Color(0x091612);
    const scene = new THREE.Scene();
    scene.background = fogColor;
    const fog = new THREE.FogExp2(fogColor.getHex(), 0.03 * settingsRef.current.fogDensity);
    scene.fog = fog;

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.38;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(54, initialW / initialH, 0.2, 165);
    const textures = createProceduralTextures(renderer.capabilities.getMaxAnisotropy());

    // Sanctuary Lighting
    const hemiLight = new THREE.HemisphereLight(0x568572, 0x1a150e, 0.78);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xd9dec2, 1.48);
    keyLight.position.set(16, 28, 16);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 80;
    keyLight.shadow.camera.left = -30;
    keyLight.shadow.camera.right = 30;
    keyLight.shadow.camera.top = 30;
    keyLight.shadow.camera.bottom = -30;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x4f9482, 0.55);
    rimLight.position.set(-20, 14, -18);
    scene.add(rimLight);

    // Terrain
    const terrainGeo = new THREE.PlaneGeometry(105, 105, 72, 72);
    terrainGeo.rotateX(-Math.PI / 2);
    const tPos = terrainGeo.attributes.position;
    for (let i = 0; i < tPos.count; i++) {
      const vx = tPos.getX(i);
      const vz = tPos.getZ(i);
      tPos.setY(i, heartGroundHeightAt(vx, vz));
    }
    terrainGeo.computeVertexNormals();
    const terrainMat = new THREE.MeshStandardMaterial({
      map: textures.groundMap,
      bumpMap: textures.groundBump,
      bumpScale: 0.17,
      roughness: 0.88,
    });
    const terrain = new THREE.Mesh(terrainGeo, terrainMat);
    terrain.receiveShadow = true;
    scene.add(terrain);

    // Sacred Mirror Pool at (-8.5, 11.5)
    const poolGeo = new THREE.CircleGeometry(4.2, 24);
    poolGeo.rotateX(-Math.PI / 2);
    const poolMat = new THREE.MeshPhysicalMaterial({
      map: textures.waterMap,
      color: 0x1b423c,
      roughness: 0.1,
      metalness: 0.2,
      clearcoat: 0.9,
      transparent: true,
      opacity: 0.9,
    });
    const mirrorPool = new THREE.Mesh(poolGeo, poolMat);
    mirrorPool.position.set(-8.5, -0.05, 11.5);
    scene.add(mirrorPool);

    // Central Sumaúma-Mãe Tree & Altar at (0, 0)
    const sumauma = buildSumaumaMotherTree(textures);
    sumauma.group.position.set(0, heartGroundHeightAt(0, 0) - 0.15, 0);
    scene.add(sumauma.group);

    const obstacles: ObstacleCircle[] = [{ x: 0, z: 0, r: 2.55 }];

    // 3 Seal Pillars
    const sealDefs: { id: string; x: number; z: number }[] = [
      { id: 'c3_selo_norte', x: 0, z: -15.5 },
      { id: 'c3_selo_sul', x: 2.5, z: 15.8 },
      { id: 'c3_selo_leste', x: 16.5, z: -1.5 },
    ];
    const sealRigs = sealDefs.map((s) => {
      const rig = buildSealPillar();
      rig.group.position.set(s.x, heartGroundHeightAt(s.x, s.z), s.z);
      scene.add(rig.group);
      obstacles.push({ x: s.x, z: s.z, r: 1.0 });
      return { id: s.id, rig };
    });

    // 2 Sabotage Explosive Charges
    const chargeDefs: { id: string; x: number; z: number }[] = [
      { id: 'c3_carga_1', x: -6.8, z: 4.2 },
      { id: 'c3_carga_2', x: 7.5, z: 5.0 },
    ];
    const chargeRigs = chargeDefs.map((c) => {
      const built = buildSabotageCharge();
      built.group.position.set(c.x, heartGroundHeightAt(c.x, c.z), c.z);
      scene.add(built.group);
      return { id: c.id, ...built };
    });

    // Sanctuary Hearth at (-12.5, -6.5)
    const hearthY = heartGroundHeightAt(-12.5, -6.5);
    const fireEmber = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 0.55, 8),
      new THREE.MeshBasicMaterial({ color: 0xffa642 })
    );
    fireEmber.position.set(-12.5, hearthY + 0.25, -6.5);
    scene.add(fireEmber);
    const hearthLight = new THREE.PointLight(0xff9c38, 2.8, 13, 1.6);
    hearthLight.position.set(-12.5, hearthY + 0.85, -6.5);
    scene.add(hearthLight);

    // Physical Passage Gateway Back to Chapter II at (-19.5, 0) (preserved)
    const returnGate = buildPassageGateway(textures, 'stone_arch');
    returnGate.position.set(-19.5, heartGroundHeightAt(-19.5, 0), 0);
    returnGate.rotation.y = Math.PI * 0.5;
    scene.add(returnGate);

    // Hidden Passage Gateway East to Chapter IV (A Cidade da Borracha) at (20.0, 12.0)
    const cityPassageGate = buildPassageGateway(textures, 'wood_trail');
    cityPassageGate.position.set(20.0, heartGroundHeightAt(20.0, 12.0), 12.0);
    cityPassageGate.rotation.y = -Math.PI * 0.35;
    scene.add(cityPassageGate);

    // Maíra NPC inside Sanctuary at (-4.8, -8.8)
    const mairaNpc = buildNpcHumanoid('maira');
    mairaNpc.group.position.set(-4.8, heartGroundHeightAt(-4.8, -8.8), -8.8);
    mairaNpc.group.rotation.y = 0.55;
    scene.add(mairaNpc.group);

    // Capataz Route Crates & Map Table at (13.8, 8.2)
    const routeCamp = new THREE.Group();
    const crateMat = new THREE.MeshStandardMaterial({
      map: textures.barkMap,
      color: 0x6b4b2e,
      roughness: 0.88,
    });
    const rCrate = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.72, 0.85), crateMat);
    rCrate.position.set(0, 0.36, 0);
    rCrate.castShadow = true;
    const rPaper = new THREE.Mesh(
      new THREE.BoxGeometry(0.58, 0.04, 0.42),
      new THREE.MeshStandardMaterial({ color: 0xe6d8ba, roughness: 0.9 })
    );
    rPaper.position.set(0, 0.74, 0);
    routeCamp.add(rCrate, rPaper);
    routeCamp.position.set(13.8, heartGroundHeightAt(13.8, 8.2), 8.2);
    scene.add(routeCamp);

    // Hero Trees around outer sanctuary ring
    const treeCoords: [number, number, number][] = [
      [-14.5, -13.5, 1.25],
      [13.5, -14.5, 1.18],
      [18.5, 11.5, 1.25],
      [-15.5, 14.5, 1.2],
      [9.5, 17.5, 1.15],
      [-10.5, -17.5, 1.15],
    ];
    treeCoords.forEach(([tx, tz, sc], idx) => {
      const tree = buildGiantTree(textures, {
        scale: sc,
        withLatexCup: false,
        seed: 50 + idx,
      });
      tree.position.set(tx, heartGroundHeightAt(tx, tz) - 0.1, tz);
      scene.add(tree);
      obstacles.push({ x: tx, z: tz, r: 1.15 * sc });
    });

    // Perimeter Instanced Canopy & Ferns
    const bgTrunkGeo = new THREE.CylinderGeometry(0.32, 0.56, 11, 7);
    bgTrunkGeo.translate(0, 5.5, 0);
    const bgTrunkMat = new THREE.MeshStandardMaterial({
      map: textures.barkMap,
      roughness: 0.94,
    });
    const bgLeafGeo = new THREE.DodecahedronGeometry(3.0, 1);
    bgLeafGeo.translate(0, 11.0, 0);
    const bgLeafMat = new THREE.MeshStandardMaterial({
      map: textures.foliageMap,
      color: 0x203c27,
      roughness: 0.88,
    });

    const ringCount = isSoftwareGl ? 40 : 68;
    const bgTrunks = new THREE.InstancedMesh(bgTrunkGeo, bgTrunkMat, ringCount);
    const bgLeaves = new THREE.InstancedMesh(bgLeafGeo, bgLeafMat, ringCount);
    for (let i = 0; i < ringCount; i++) {
      const ang = (i / ringCount) * Math.PI * 2;
      const rad = 25 + (i % 4) * 4.2;
      const bx = Math.cos(ang) * rad;
      const bz = Math.sin(ang) * rad;
      const by = heartGroundHeightAt(bx, bz) - 0.15;
      _dummy.position.set(bx, by, bz);
      _dummy.rotation.y = ang;
      _dummy.scale.setScalar(0.9 + (i % 3) * 0.22);
      _dummy.updateMatrix();
      bgTrunks.setMatrixAt(i, _dummy.matrix);
      bgLeaves.setMatrixAt(i, _dummy.matrix);
    }
    bgTrunks.computeBoundingSphere();
    bgLeaves.computeBoundingSphere();
    scene.add(bgTrunks, bgLeaves);

    // Ferns
    const b1 = new THREE.PlaneGeometry(0.45, 0.9);
    b1.translate(0, 0.45, 0);
    b1.rotateX(0.5);
    const fernGeo = mergeGeometries([
      b1,
      b1.clone().rotateY((Math.PI * 2) / 3),
      b1.clone().rotateY((Math.PI * 4) / 3),
    ]);
    const ferns = new THREE.InstancedMesh(
      fernGeo,
      new THREE.MeshStandardMaterial({
        map: textures.foliageMap,
        color: 0x2e5838,
        roughness: 0.84,
        side: THREE.DoubleSide,
      }),
      90
    );
    for (let i = 0; i < 90; i++) {
      const ang = i * 2.39996;
      const r = 4.5 + Math.sqrt(i / 90) * 19;
      const fx = Math.cos(ang) * r;
      const fz = Math.sin(ang) * r;
      _dummy.position.set(fx, heartGroundHeightAt(fx, fz), fz);
      _dummy.rotation.y = ang;
      _dummy.scale.setScalar(0.8 + (i % 4) * 0.18);
      _dummy.updateMatrix();
      ferns.setMatrixAt(i, _dummy.matrix);
    }
    ferns.computeBoundingSphere();
    scene.add(ferns);

    // Marker Rings
    const markerGeo = new THREE.RingGeometry(0.55, 0.72, 24);
    const markerRings = new Map<string, THREE.Mesh>();
    CHAPTER3_WORLD_POINTS.forEach((wp) => {
      const col =
        wp.category === 'passage'
          ? 0x62d6f0
          : wp.category === 'shrine'
          ? 0x62e6b8
          : wp.category === 'mission'
          ? 0xe87b4b
          : 0xd9aa4c;
      const ring = new THREE.Mesh(
        markerGeo,
        new THREE.MeshBasicMaterial({
          color: col,
          transparent: true,
          opacity: 0.7,
          side: THREE.DoubleSide,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(
        wp.position[0],
        heartGroundHeightAt(wp.position[0], wp.position[1]) + 0.06,
        wp.position[1]
      );
      scene.add(ring);
      markerRings.set(wp.id, ring);
    });

    // Threats: 2 Elite Capatazes + Mapinguari Guardian
    const sanctuaryCapOptions = {
      bounds: { minX: -20, maxX: 20, minZ: -20, maxZ: 20 },
      requireEastBank: false,
    };
    const cap1AI = new CapatazAIController(
      'ch3_cap1',
      [
        [-6.5, 7.5],
        [6.0, 9.0],
        [9.5, 2.5],
        [-5.5, 2.0],
      ],
      sanctuaryCapOptions
    );
    const cap2AI = new CapatazAIController(
      'ch3_cap2',
      [
        [14.5, -5.0],
        [8.0, -11.5],
        [2.0, -9.5],
        [11.5, 4.0],
      ],
      sanctuaryCapOptions
    );
    cap1AI.x = -5.5;
    cap1AI.z = 7.5;
    cap2AI.x = 12.0;
    cap2AI.z = -5.5;
    const cap1Rig = buildNpcHumanoid('capataz');
    const cap2Rig = buildNpcHumanoid('capataz');
    scene.add(cap1Rig.group, cap2Rig.group);

    const mapinguariRig = buildMapinguariModel(textures);
    const guardianAI = new MapinguariAIController();
    guardianAI.reset(false);
    guardianAI.x = 11.5;
    guardianAI.z = -15.5;
    mapinguariRig.group.position.set(
      guardianAI.x,
      heartGroundHeightAt(guardianAI.x, guardianAI.z),
      guardianAI.z
    );
    scene.add(mapinguariRig.group);

    // Player Rig
    const playerRig = buildSkeletalCharacterRig(characterId, textures);
    const animController = new CharacterAnimationController(
      playerRig.skeletonRoot,
      characterId === 'taina'
    );
    scene.add(playerRig.group);

    // Ritual Effects
    const smokeCloud = buildSmokeCloud(textures);
    smokeCloud.visible = false;
    scene.add(smokeCloud);

    const barrierMesh = buildMysticBarrier();
    barrierMesh.visible = false;
    scene.add(barrierMesh);

    const visionPulse = new THREE.Mesh(
      new THREE.TorusGeometry(1.4, 0.07, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0x62f2c8, transparent: true, opacity: 0.85 })
    );
    visionPulse.rotation.x = Math.PI / 2;
    visionPulse.visible = false;
    scene.add(visionPulse);

    // Rain / Bioluminescent Spores
    const sporeCount = isSoftwareGl ? 280 : 640;
    const sporePos = new Float32Array(sporeCount * 3);
    for (let i = 0; i < sporeCount; i++) {
      sporePos[i * 3] = (Math.random() - 0.5) * 44;
      sporePos[i * 3 + 1] = Math.random() * 14;
      sporePos[i * 3 + 2] = (Math.random() - 0.5) * 44;
    }
    const sporeGeo = new THREE.BufferGeometry();
    sporeGeo.setAttribute('position', new THREE.BufferAttribute(sporePos, 3));
    const spores = new THREE.Points(
      sporeGeo,
      new THREE.PointsMaterial({
        color: 0x8ef2c8,
        size: 0.09,
        transparent: true,
        opacity: 0.55,
      })
    );
    scene.add(spores);

    // Runtime state
    let px = initialPosition[0];
    let pz = initialPosition[2];
    let py = heartGroundHeightAt(px, pz);
    let playerYaw = initialYaw;
    let camYaw = initialYaw;
    let camPitch = 0.3;
    let jumpVelY = 0;
    let isGrounded = true;
    let dodgeTimer = 0;
    let smokeTimer = 0;
    let barrierTimer = 0;
    let visionTimer = 0;
    let recentNoise: NoiseEvent | null = null;
    let footstepTimer = 0;
    let elapsed = 0;
    let hudSyncTimer = 0;
    const activeArrows: ActiveArrow[] = [];

    const keys = new Set<string>();
    let pointerDragging = false;
    let lastPtrX = 0;
    let lastPtrY = 0;

    const fireArrowFn = (): boolean => {
      if (characterId !== 'taina' || arrowCountRef.current <= 0) return false;
      audioEngine.playBowShot();
      animController.triggerOneShot('bow_shoot');
      _aimDir.set(Math.sin(camYaw), -Math.sin(camPitch) * 0.45 + 0.04, Math.cos(camYaw)).normalize();
      const arrowMesh = buildArrowMesh();
      const startPos = new THREE.Vector3(px, py + 1.38, pz).addScaledVector(_aimDir, 0.7);
      arrowMesh.position.copy(startPos);
      arrowMesh.lookAt(startPos.clone().add(_aimDir));
      scene.add(arrowMesh);
      activeArrows.push({
        mesh: arrowMesh,
        pos: startPos,
        vel: _aimDir.clone().multiplyScalar(28),
        life: 3.5,
        stuck: false,
      });
      callbacksRef.current.onArrowFired();
      return true;
    };

    bridgeRef.current = {
      fireArrow: fireArrowFn,
      triggerDodge: () => {
        if (dodgeTimer > 0) return false;
        dodgeTimer = 0.45;
        audioEngine.playDodge();
        animController.triggerOneShot('dodge');
        return true;
      },
      triggerJump: () => {
        if (!isGrounded) return false;
        jumpVelY = 5.4;
        isGrounded = false;
        animController.triggerOneShot('jump');
        return true;
      },
      triggerSkill: () => animController.triggerOneShot('skill'),
      triggerVictory: () => animController.triggerOneShot('victory'),
      activateSmoke: () => {
        smokeTimer = 8.0;
        smokeCloud.visible = true;
        audioEngine.playRitualSound('smoke');
        animController.triggerOneShot('skill');
      },
      activateBarrier: () => {
        barrierTimer = 6.0;
        barrierMesh.visible = true;
        audioEngine.playRitualSound('barrier');
        animController.triggerOneShot('skill');
      },
      activateVision: () => {
        visionTimer = 9.0;
        audioEngine.playRitualSound('vision');
        animController.triggerOneShot('skill');
      },
      awakenMapinguari: () => {},
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (pausedRef.current) return;
      if (e.repeat) return;
      keys.add(e.code);
      if (e.code === 'KeyE' && nearbyPointRef.current) {
        callbacksRef.current.onInteractRequest(nearbyPointRef.current);
      } else if (e.code === 'Space' && isGrounded) {
        e.preventDefault();
        jumpVelY = 5.4;
        isGrounded = false;
        animController.triggerOneShot('jump');
      } else if (e.code === 'KeyC' && characterId === 'taina') {
        bridgeRef.current?.triggerDodge();
      } else if (e.code === 'KeyF' && characterId === 'taina') {
        fireArrowFn();
      } else if (e.code === 'KeyV' && characterId === 'taina') {
        virtualInputRef.current.aiming = !virtualInputRef.current.aiming;
        callbacksRef.current.onAimStateChange(virtualInputRef.current.aiming);
      } else if (e.code === 'KeyB' && characterId === 'taina') {
        virtualInputRef.current.defending = !virtualInputRef.current.defending;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.code);
    const onWindowBlur = () => {
      keys.clear();
      pointerDragging = false;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (pausedRef.current) return;
      if (e.button === 2 && characterId === 'taina') {
        virtualInputRef.current.aiming = true;
        callbacksRef.current.onAimStateChange(true);
        return;
      }
      if (e.button === 0 && virtualInputRef.current.aiming && characterId === 'taina') {
        fireArrowFn();
        return;
      }
      pointerDragging = true;
      lastPtrX = e.clientX;
      lastPtrY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!pointerDragging || pausedRef.current) return;
      const dx = e.clientX - lastPtrX;
      const dy = e.clientY - lastPtrY;
      lastPtrX = e.clientX;
      lastPtrY = e.clientY;
      const sens = 0.0048 * settingsRef.current.cameraSensitivity;
      camYaw -= dx * sens;
      camPitch = Math.max(-0.2, Math.min(0.85, camPitch + dy * sens * 0.7));
    };
    const onPointerUp = (e: PointerEvent) => {
      pointerDragging = false;
      if (e.button === 2 && characterId === 'taina') {
        virtualInputRef.current.aiming = false;
        callbacksRef.current.onAimStateChange(false);
      }
    };
    const onContextMenu = (e: MouseEvent) => e.preventDefault();

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('Contexto WebGL perdido temporariamente. Recarregue ou retome a fase.');
    };
    const onContextRestored = () => {
      setWebglError(null);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('contextmenu', onContextMenu);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      if (w < 10 || h < 10) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      if (pausedRef.current) renderer.render(scene, camera);
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    let rafId = 0;
    let disposed = false;
    let renderedPausedFrame = false;
    let lastNow = performance.now();

    const afterDraw = (cb: () => void) => {
      if (disposed) return;
      rafId = window.setTimeout(() => {
        if (!disposed) rafId = requestAnimationFrame(cb);
      }, 80);
    };

    const animate = () => {
      if (disposed) return;
      const now = performance.now();
      const delta = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;

      if (pausedRef.current) {
        if (!renderedPausedFrame) {
          renderer.render(scene, camera);
          renderedPausedFrame = true;
        }
        rafId = window.setTimeout(animate, 120);
        return;
      }
      renderedPausedFrame = false;

      elapsed += delta;
      fog.density = 0.028 * settingsRef.current.fogDensity;

      // Update Sumaúma-Mãe, Seal Pillars & Sabotage Charges
      const prog = progressRef.current;
      sumauma.update(elapsed, prog.sealsHarmonized, prog.chapter3Completed);
      sealRigs.forEach(({ id, rig }) => {
        rig.setActivated(prog.completedObjectives.includes(id), elapsed);
      });
      chargeRigs.forEach(({ id, group, spark }) => {
        const disarmed = prog.completedObjectives.includes(id);
        spark.visible = !disarmed;
        if (!disarmed) {
          spark.scale.setScalar(0.85 + Math.sin(elapsed * 14) * 0.25);
        } else {
          group.scale.y = 0.65;
        }
      });

      fireEmber.scale.y = 0.9 + Math.sin(elapsed * 9) * 0.22;
      hearthLight.intensity = 2.4 + Math.sin(elapsed * 11) * 0.35;

      // Player Movement
      let moveX = virtualInputRef.current.moveX;
      let moveY = virtualInputRef.current.moveY;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) moveX -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) moveX += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) moveY += 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) moveY -= 1;

      const inputLen = Math.hypot(moveX, moveY);
      if (inputLen > 1) {
        moveX /= inputLen;
        moveY /= inputLen;
      }

      const isCrouching = keys.has('KeyZ') || Boolean(virtualInputRef.current.crouching);
      const isSprinting =
        (keys.has('ShiftLeft') || keys.has('ShiftRight') || virtualInputRef.current.sprinting) &&
        !isCrouching &&
        vitalsRef.current.staminaRatio > 0.08;
      const isMoving = inputLen > 0.08;

      if (virtualInputRef.current.jumpRequested) {
        virtualInputRef.current.jumpRequested = false;
        bridgeRef.current?.triggerJump();
      }

      if (isMoving || dodgeTimer > 0) {
        const fwdX = Math.sin(camYaw);
        const fwdZ = Math.cos(camYaw);
        const rightX = -fwdZ;
        const rightZ = fwdX;
        _moveVec.set(fwdX * moveY + rightX * moveX, 0, fwdZ * moveY + rightZ * moveX);
        if (_moveVec.lengthSq() > 0.0001) _moveVec.normalize();

        const speedMult = dodgeTimer > 0 ? 1.85 : isCrouching ? 0.56 : isSprinting ? 1.48 : 1.0;
        const spd = moveSpeed * speedMult;
        let nextX = Math.max(-22.5, Math.min(22.5, px + _moveVec.x * spd * delta));
        let nextZ = Math.max(-22.5, Math.min(22.5, pz + _moveVec.z * spd * delta));

        for (let i = 0; i < obstacles.length; i++) {
          const obs = obstacles[i];
          const ox = nextX - obs.x;
          const oz = nextZ - obs.z;
          const od = Math.hypot(ox, oz);
          if (od < obs.r && od > 0.001) {
            nextX = obs.x + (ox / od) * obs.r;
            nextZ = obs.z + (oz / od) * obs.r;
          }
        }
        px = nextX;
        pz = nextZ;

        const targetYaw = Math.atan2(_moveVec.x, _moveVec.z);
        let diff = targetYaw - playerYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        playerYaw += diff * (1 - Math.exp(-10 * delta));

        if (isSprinting) {
          recentNoise = { x: px, z: pz, radius: 11, timestamp: elapsed };
        }
        footstepTimer -= delta;
        if (footstepTimer <= 0 && isGrounded) {
          audioEngine.playFootstep(false);
          footstepTimer = isSprinting ? 0.32 : 0.5;
        }
      }

      const gY = heartGroundHeightAt(px, pz);
      if (!isGrounded) {
        jumpVelY -= 16 * delta;
        py += jumpVelY * delta;
        if (py <= gY) {
          py = gY;
          jumpVelY = 0;
          isGrounded = true;
          animController.triggerOneShot('land');
        }
      } else {
        py = gY;
      }

      dodgeTimer = Math.max(0, dodgeTimer - delta);
      smokeTimer = Math.max(0, smokeTimer - delta);
      barrierTimer = Math.max(0, barrierTimer - delta);
      visionTimer = Math.max(0, visionTimer - delta);

      smokeCloud.visible = smokeTimer > 0;
      if (smokeCloud.visible) {
        smokeCloud.position.set(px, py + 0.9, pz);
        smokeCloud.rotation.y += delta * 0.9;
      }
      barrierMesh.visible = barrierTimer > 0;
      if (barrierMesh.visible) {
        barrierMesh.position.set(px, py + 0.08, pz);
        barrierMesh.rotation.y -= delta * 1.1;
      }

      playerRig.group.position.set(px, py, pz);
      playerRig.group.rotation.y = playerYaw;
      if (playerRig.lanternLight) {
        const lit = lanternRef.current.on && lanternRef.current.oil > 0;
        playerRig.lanternLight.intensity = lit ? 2.4 : 0;
        if (playerRig.lanternFlameMesh) playerRig.lanternFlameMesh.visible = lit;
      }

      const targetAnim: AnimationStateName = !isGrounded
        ? 'jump'
        : virtualInputRef.current.aiming
        ? 'bow_shoot'
        : virtualInputRef.current.defending
        ? 'defend'
        : isCrouching
        ? isMoving
          ? 'stealth'
          : 'crouch'
        : isMoving
        ? isSprinting
          ? 'run'
          : 'walk'
        : 'idle';

      // Threats: Mapinguari + Capatazes (if chapter 3 completed or all seals harmonized, Mapinguari retreats peacefully)
      const guardianPacified = prog.chapter3Completed || prog.sealsHarmonized >= 3;
      const gStep = guardianAI.update({
        delta,
        elapsed,
        playerX: px,
        playerZ: pz,
        playerMoving: isMoving,
        playerSprinting: isSprinting,
        playerCrouching: isCrouching,
        lanternOn: lanternRef.current.on && lanternRef.current.oil > 0,
        smokeActive: smokeTimer > 0,
        barrierActive: barrierTimer > 0,
        barrierCenterX: px,
        barrierCenterZ: pz,
        barrierRadius: 3.4,
        obstacles,
        recentNoise,
        encounterAwakened: !guardianPacified,
      });

      mapinguariRig.group.position.set(
        guardianAI.x,
        heartGroundHeightAt(guardianAI.x, guardianAI.z),
        guardianAI.z
      );
      mapinguariRig.group.rotation.y = guardianAI.yaw;
      mapinguariRig.updateAnimation(guardianAI.state, gStep.moved, elapsed, delta);

      if (gStep.attackLanded && !guardianPacified) {
        const dodged = dodgeTimer > 0;
        const blocked = Boolean(virtualInputRef.current.defending);
        const dmg = dodged ? 0 : blocked ? 6 : 16;
        if (dmg > 0) animController.triggerOneShot('hit');
        callbacksRef.current.onPlayerDamaged(dmg, blocked, dodged);
      }

      // Capatazes (only hostile if charges aren't disarmed yet)
      const chargesRemaining = prog.chargesDisarmed < 2;
      const capInput = {
        delta,
        elapsed,
        playerX: px,
        playerZ: pz,
        playerMoving: isMoving,
        playerSprinting: isSprinting,
        playerCrouching: isCrouching,
        lanternOn: lanternRef.current.on && lanternRef.current.oil > 0,
        smokeActive: smokeTimer > 0,
        inCanoe: false,
        obstacles,
        recentNoise,
      };
      if (chargesRemaining) {
        const c1 = cap1AI.update(capInput);
        const c2 = cap2AI.update(capInput);
        // Allow capatazes to roam full sanctuary instead of East-only clamp
        cap1Rig.group.position.set(cap1AI.x, heartGroundHeightAt(cap1AI.x, cap1AI.z), cap1AI.z);
        cap1Rig.group.rotation.y = cap1AI.yaw;
        cap1Rig.updateAnimation(c1.moved, elapsed);

        cap2Rig.group.position.set(cap2AI.x, heartGroundHeightAt(cap2AI.x, cap2AI.z), cap2AI.z);
        cap2Rig.group.rotation.y = cap2AI.yaw;
        cap2Rig.updateAnimation(c2.moved, elapsed);

        if (c1.attackLanded || c2.attackLanded) {
          const dodged = dodgeTimer > 0;
          const blocked = Boolean(virtualInputRef.current.defending);
          const dmg = dodged ? 0 : blocked ? 4 : 13;
          if (dmg > 0) animController.triggerOneShot('hit');
          callbacksRef.current.onPlayerDamaged(dmg, blocked, dodged);
        }
      } else {
        cap1Rig.group.visible = false;
        cap2Rig.group.visible = false;
      }

      // Arrows
      for (let i = activeArrows.length - 1; i >= 0; i--) {
        const arrow = activeArrows[i];
        arrow.life -= delta;
        if (!arrow.stuck) {
          arrow.vel.y -= 9.5 * delta;
          _arrowNext.copy(arrow.pos).addScaledVector(arrow.vel, delta);
          arrow.mesh.lookAt(_arrowNext);
          arrow.pos.copy(_arrowNext);
          arrow.mesh.position.copy(arrow.pos);

          if (chargesRemaining) {
            [cap1AI, cap2AI].forEach((cap) => {
              const cy = heartGroundHeightAt(cap.x, cap.z) + 1.05;
              if (Math.hypot(arrow.pos.x - cap.x, arrow.pos.y - cy, arrow.pos.z - cap.z) < 0.95) {
                arrow.stuck = true;
                cap.stun(7.5);
                audioEngine.playArrowImpact('flesh');
                callbacksRef.current.onCapatazStunned();
              }
            });
          }

          if (arrow.pos.y <= heartGroundHeightAt(arrow.pos.x, arrow.pos.z)) {
            arrow.stuck = true;
            recentNoise = { x: arrow.pos.x, z: arrow.pos.z, radius: 13, timestamp: elapsed };
            audioEngine.playArrowImpact('wood');
          }
        }
        if (arrow.life <= 0) {
          scene.remove(arrow.mesh);
          activeArrows.splice(i, 1);
        }
      }

      const expr: FacialExpression =
        guardianAI.state === 'perseguindo' || guardianAI.state === 'atacando'
          ? 'medo'
          : vitalsRef.current.healthRatio < 0.35
          ? 'dor'
          : virtualInputRef.current.aiming
          ? 'concentracao'
          : 'coragem';

      animController.transitionTo(targetAnim);
      animController.update(delta);
      playerRig.setExpression(expr, elapsed, delta);
      playerRig.updateLOD(camera);

      // Vision pulse over Mapinguari
      visionPulse.visible = visionTimer > 0;
      if (visionPulse.visible) {
        visionPulse.position.set(
          guardianAI.x,
          heartGroundHeightAt(guardianAI.x, guardianAI.z) + 0.3,
          guardianAI.z
        );
      }

      // Spores float gently upward
      if (settingsRef.current.rainEnabled) {
        spores.visible = true;
        const sAttr = sporeGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < sporeCount; i++) {
          let sy = sAttr.getY(i) + 0.85 * delta;
          if (sy > 14) sy = 0.2;
          sAttr.setY(i, sy);
        }
        sAttr.needsUpdate = true;
      } else {
        spores.visible = false;
      }

      // Nearby WorldPoints
      let nearest: WorldPoint | null = null;
      let nearestDist = Infinity;
      for (const wp of CHAPTER3_WORLD_POINTS) {
        const done = !wp.repeatable && interactedRef.current.has(wp.id);
        const ring = markerRings.get(wp.id);
        if (ring) ring.visible = !done;
        if (done) continue;

        const d = Math.hypot(px - wp.position[0], pz - wp.position[1]);
        if (d <= wp.radius && d < nearestDist) {
          nearestDist = d;
          nearest = wp;
        }
      }
      if (nearest?.id !== nearbyPointRef.current?.id) {
        nearbyPointRef.current = nearest;
        callbacksRef.current.onNearbyPointChange(nearest);
      }

      // Camera
      const camDist = virtualInputRef.current.aiming ? 3.5 : 5.6;
      _camGoal.set(
        px - Math.sin(camYaw) * Math.cos(camPitch) * camDist,
        py + 2.25 + Math.sin(camPitch) * camDist,
        pz - Math.cos(camYaw) * Math.cos(camPitch) * camDist
      );
      _camGoal.y = Math.max(heartGroundHeightAt(_camGoal.x, _camGoal.z) + 0.75, _camGoal.y);
      camera.position.lerp(_camGoal, 1 - Math.exp(-8 * delta));
      _lookTarget.set(px, py + 1.2, pz);
      camera.lookAt(_lookTarget);

      hudSyncTimer += delta;
      if (hudSyncTimer >= 0.14) {
        hudSyncTimer = 0;
        callbacksRef.current.onPlayerMove([px, py, pz], playerYaw, isMoving, isSprinting);
        callbacksRef.current.onCharacterExpressionChange?.(expr, targetAnim);

        let dangerLevel: DangerLevel = 'seguro';
        let sourceLabel = guardianPacified ? 'Santuário em Paz' : 'Coração da Mata';
        if (!guardianPacified && (guardianAI.state === 'perseguindo' || guardianAI.state === 'atacando')) {
          dangerLevel = 'perseguicao';
          sourceLabel = 'Mapinguari Guardião';
        } else if (!guardianPacified && (guardianAI.state === 'detectando' || cap1AI.state === 'perseguindo')) {
          dangerLevel = 'perigo';
          sourceLabel = 'Ameaça Próxima';
        } else if (cap1AI.state === 'alerta' || cap2AI.state === 'alerta') {
          dangerLevel = 'alerta';
          sourceLabel = 'Capatazes em Alerta';
        }

        callbacksRef.current.onThreatUpdate({
          state: guardianAI.state,
          dangerLevel,
          distance: Math.round(gStep.distanceToPlayer),
          showDistance: visionTimer > 0 || dangerLevel === 'perseguicao',
          angleRad: Math.atan2(guardianAI.x - px, guardianAI.z - pz) - camYaw,
          sourceLabel,
        });
      }

      renderer.render(scene, camera);
      if (isSoftwareGl) {
        afterDraw(animate);
      } else {
        rafId = requestAnimationFrame(animate);
      }
    };

    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(rafId);
      ro.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('contextmenu', onContextMenu);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      bridgeRef.current = null;
      scene.traverse((obj) => {
        const m = obj as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        const mat = m.material;
        if (Array.isArray(mat)) mat.forEach((mm) => mm.dispose());
        else if (mat) mat.dispose();
      });
      animController.dispose();
      playerRig.dispose();
      mapinguariRig.mixer.stopAllAction();
      textures.dispose();
      envTarget.dispose();
      terrainGeo.dispose();
      terrainMat.dispose();
      sporeGeo.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [characterId, moveSpeed]);

  if (webglError) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-[#090d0b] text-[#e7e2d4] p-6 text-center">
        <p className="max-w-md text-sm">{webglError}</p>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className="w-full h-full relative touch-none select-none cursor-grab active:cursor-grabbing"
    />
  );
};
