import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CapatazAIController } from '../ai/chapter2AI';
import { NoiseEvent, ObstacleCircle } from '../ai/mapinguariAI';
import { audioEngine } from '../audio/ambientAudio';
import { CHAPTER4_WORLD_POINTS } from '../data/chapter4Data';
import {
  AnimationStateName,
  Chapter4Progress,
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
  buildFirminoPlansPickup,
  buildPortTransportBoat,
  buildRubberYardProps,
  buildWalkableArmazem,
  buildWoodenTownBuilding,
  CITY_WATER_Y,
  cityGroundHeightAt,
} from './chapter4Models';
import {
  buildArrowMesh,
  buildGiantTree,
  buildMysticBarrier,
  buildPassageGateway,
  buildSmokeCloud,
} from './models';
import { buildNpcHumanoid, buildWoodenPier } from './riverModels';
import { createProceduralTextures } from './textures';

interface ActiveArrow {
  mesh: THREE.Group;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  stuck: boolean;
}

interface RubberCitySceneProps {
  characterId: CharacterId;
  initialPosition: [number, number, number];
  initialYaw: number;
  chapter4Progress: Chapter4Progress;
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
  onGuardStunned: () => void;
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

export const RubberCityScene: React.FC<RubberCitySceneProps> = ({
  characterId,
  initialPosition,
  initialYaw,
  chapter4Progress,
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
  onGuardStunned,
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
  const progressRef = useRef(chapter4Progress);
  progressRef.current = chapter4Progress;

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
    onGuardStunned,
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
    onGuardStunned,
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
      setWebglError('Não foi possível inicializar o cenário 3D da Cidade da Borracha.');
      return;
    }

    const initialW = container.clientWidth || window.innerWidth;
    const initialH = container.clientHeight || window.innerHeight;
    renderer.setSize(initialW, initialH);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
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

    const fogColor = new THREE.Color(0x141a18);
    const scene = new THREE.Scene();
    scene.background = fogColor;
    const fog = new THREE.FogExp2(fogColor.getHex(), 0.022 * settingsRef.current.fogDensity);
    scene.fog = fog;

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.4;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(54, initialW / initialH, 0.2, 175);
    const textures = createProceduralTextures(renderer.capabilities.getMaxAnisotropy());

    // Port Dusk Lighting
    const hemiLight = new THREE.HemisphereLight(0x7d8a87, 0x261f16, 0.86);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffe1b8, 1.55);
    keyLight.position.set(16, 28, 16);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 85;
    keyLight.shadow.camera.left = -32;
    keyLight.shadow.camera.right = 32;
    keyLight.shadow.camera.top = 32;
    keyLight.shadow.camera.bottom = -32;
    scene.add(keyLight);

    // Terrain & Dirt Roads
    const terrainGeo = new THREE.PlaneGeometry(115, 115, 72, 72);
    terrainGeo.rotateX(-Math.PI / 2);
    const tPos = terrainGeo.attributes.position;
    for (let i = 0; i < tPos.count; i++) {
      const vx = tPos.getX(i);
      const vz = tPos.getZ(i);
      tPos.setY(i, cityGroundHeightAt(vx, vz));
    }
    terrainGeo.computeVertexNormals();
    const terrainMat = new THREE.MeshStandardMaterial({
      map: textures.groundMap,
      bumpMap: textures.groundBump,
      bumpScale: 0.14,
      color: 0x73624c,
      roughness: 0.92,
    });
    const terrain = new THREE.Mesh(terrainGeo, terrainMat);
    terrain.receiveShadow = true;
    scene.add(terrain);

    // Compacted Dirt Streets (Main East-West Avenue + North-South Wharf Street)
    const roadMat = new THREE.MeshStandardMaterial({
      color: 0x5c4732,
      roughness: 0.96,
    });
    const roadEW = new THREE.Mesh(new THREE.BoxGeometry(38, 0.05, 4.4), roadMat);
    roadEW.position.set(-2.5, 0.48, 0);
    roadEW.receiveShadow = true;
    const roadNS = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.05, 30), roadMat);
    roadNS.position.set(-2.5, 0.48, -1.5);
    roadNS.receiveShadow = true;
    scene.add(roadEW, roadNS);

    // River Port Water on East Side (x > 16)
    const waterGeo = new THREE.PlaneGeometry(45, 105, 16, 24);
    waterGeo.rotateX(-Math.PI / 2);
    const waterMat = new THREE.MeshPhysicalMaterial({
      map: textures.waterMap,
      color: 0x1a3330,
      roughness: 0.14,
      metalness: 0.16,
      clearcoat: 0.85,
      transparent: true,
      opacity: 0.9,
    });
    const portWater = new THREE.Mesh(waterGeo, waterMat);
    portWater.position.set(34, CITY_WATER_Y, 0);
    scene.add(portWater);

    // Town Buildings
    const obstacles: ObstacleCircle[] = [];

    // 1. Coronel Firmino HQ (North Center)
    const sede = buildWoodenTownBuilding(textures, 'sede');
    sede.position.set(-2.5, cityGroundHeightAt(-2.5, -18.5), -18.5);
    scene.add(sede);
    obstacles.push({ x: -2.5, z: -18.5, r: 3.4 });

    // 2. Central Rubber Warehouse (Armazém) — Walkable open doorway + visible interior desk & glowing plans
    const armazemBaseY = cityGroundHeightAt(6.5, -12.5);
    const armazem = buildWalkableArmazem(textures);
    armazem.group.position.set(6.5, armazemBaseY, -12.5);
    scene.add(armazem.group);
    // Wall perimeter circles leaving the 3m central doorway (x: 5..8, z: -10) and interior walkway open
    obstacles.push(
      { x: 3.0, z: -14.2, r: 0.95 },
      { x: 3.0, z: -12.5, r: 0.95 },
      { x: 3.0, z: -10.8, r: 0.95 },
      { x: 10.0, z: -14.2, r: 0.95 },
      { x: 10.0, z: -12.5, r: 0.95 },
      { x: 10.0, z: -10.8, r: 0.95 },
      { x: 4.4, z: -15.1, r: 0.95 },
      { x: 6.5, z: -15.1, r: 0.95 },
      { x: 8.6, z: -15.1, r: 0.95 },
      { x: 4.1, z: -10.2, r: 0.65 },
      { x: 8.9, z: -10.2, r: 0.65 },
      // Central wooden table obstacle inside Armazém
      { x: 6.5, z: -12.95, r: 0.92 }
    );

    const plansPickup = buildFirminoPlansPickup();
    plansPickup.group.position.set(6.5, armazemBaseY + 0.16 + 0.87, -12.95);
    scene.add(plansPickup.group);

    // 3. Dona Rosa's Commercial House & Market Row
    const comercio1 = buildWoodenTownBuilding(textures, 'comercio');
    comercio1.position.set(-13.5, cityGroundHeightAt(-13.5, -8.2), -8.2);
    scene.add(comercio1);
    obstacles.push({ x: -13.5, z: -8.2, r: 2.7 });

    const comercio2 = buildWoodenTownBuilding(textures, 'comercio');
    comercio2.position.set(-13.8, cityGroundHeightAt(-13.8, 5.2), 5.2);
    comercio2.rotation.y = Math.PI;
    scene.add(comercio2);
    obstacles.push({ x: -13.8, z: 5.2, r: 2.7 });

    // 4. Rubber Storage Yard Props (SW)
    const rubberYard = buildRubberYardProps(textures);
    rubberYard.position.set(-14.2, cityGroundHeightAt(-14.2, 11.2), 11.2);
    scene.add(rubberYard);
    obstacles.push({ x: -14.2, z: 11.2, r: 1.5 });

    // 5. Wooden Piers (Trapiches) & Docked Transport Boats at East River Port
    const pierSpecs: [number, number][] = [
      [18.2, 4.5],
      [18.2, 13.8],
      [18.2, -5.0],
    ];
    pierSpecs.forEach(([px, pz]) => {
      const pier = buildWoodenPier(textures);
      pier.position.set(px, 0, pz);
      scene.add(pier);
    });

    const escapeBoat = buildPortTransportBoat(textures);
    escapeBoat.position.set(22.2, CITY_WATER_Y + 0.04, 13.8);
    scene.add(escapeBoat);

    const cargoBoat = buildPortTransportBoat(textures);
    cargoBoat.position.set(22.0, CITY_WATER_Y + 0.04, -5.0);
    cargoBoat.rotation.y = Math.PI;
    scene.add(cargoBoat);

    // Return Passage Gateway West back to Chapter III (O Coração da Mata) at (-22.0, 0)
    const returnGate = buildPassageGateway(textures, 'wood_trail');
    returnGate.position.set(-22.0, cityGroundHeightAt(-22.0, 0), 0);
    returnGate.rotation.y = Math.PI * 0.5;
    scene.add(returnGate);

    // Town Well & Shelter Lantern at (-15.8, -12.0)
    const wellLight = new THREE.PointLight(0xffb554, 2.2, 12, 1.7);
    wellLight.position.set(-15.8, cityGroundHeightAt(-15.8, -12.0) + 1.4, -12.0);
    scene.add(wellLight);

    // Perimeter Rainforest Trees Framing Town
    const bgTrunkGeo = new THREE.CylinderGeometry(0.28, 0.5, 10, 6);
    bgTrunkGeo.translate(0, 5, 0);
    const bgLeafGeo = new THREE.DodecahedronGeometry(2.8, 1);
    bgLeafGeo.translate(0, 10, 0);
    const treeCount = isSoftwareGl ? 32 : 52;
    const bgTrunks = new THREE.InstancedMesh(
      bgTrunkGeo,
      new THREE.MeshStandardMaterial({ map: textures.barkMap, roughness: 0.92 }),
      treeCount
    );
    const bgLeaves = new THREE.InstancedMesh(
      bgLeafGeo,
      new THREE.MeshStandardMaterial({ map: textures.foliageMap, color: 0x243f2a, roughness: 0.88 }),
      treeCount
    );
    let bIdx = 0;
    for (let i = 0; i < treeCount; i++) {
      const ang = (i / treeCount) * Math.PI * 2;
      const bx = Math.cos(ang) * 28;
      const bz = Math.sin(ang) * 26;
      if (bx > 14) continue; // open waterfront on east
      const by = cityGroundHeightAt(bx, bz) - 0.1;
      _dummy.position.set(bx, by, bz);
      _dummy.rotation.y = ang;
      _dummy.scale.setScalar(0.9 + (i % 3) * 0.2);
      _dummy.updateMatrix();
      bgTrunks.setMatrixAt(bIdx, _dummy.matrix);
      bgLeaves.setMatrixAt(bIdx, _dummy.matrix);
      bIdx++;
    }
    bgTrunks.count = bIdx;
    bgLeaves.count = bIdx;
    bgTrunks.instanceMatrix.needsUpdate = true;
    bgLeaves.instanceMatrix.needsUpdate = true;
    bgTrunks.computeBoundingSphere();
    bgLeaves.computeBoundingSphere();
    scene.add(bgTrunks, bgLeaves);

    // Couple hero trees in town square
    [
      [-8.5, -13.5, 0.95],
      [10.2, 8.5, 1.0],
    ].forEach(([tx, tz, sc], idx) => {
      const t = buildGiantTree(textures, { scale: sc, withLatexCup: true, seed: 70 + idx });
      t.position.set(tx, cityGroundHeightAt(tx, tz) - 0.1, tz);
      scene.add(t);
      obstacles.push({ x: tx, z: tz, r: 1.0 * sc });
    });

    // Interactive Location Glow Rings
    const markerGeo = new THREE.RingGeometry(0.55, 0.72, 24);
    const markerRings = new Map<string, THREE.Mesh>();
    CHAPTER4_WORLD_POINTS.forEach((wp) => {
      const col =
        wp.category === 'npc'
          ? 0x5ea87b
          : wp.category === 'rescue'
          ? 0xe89b4b
          : wp.category === 'canoe'
          ? 0x62e6b8
          : wp.category === 'passage'
          ? 0x62d6f0
          : 0xd9aa4c;
      const ring = new THREE.Mesh(
        markerGeo,
        new THREE.MeshBasicMaterial({
          color: col,
          transparent: true,
          opacity: 0.72,
          side: THREE.DoubleSide,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      const gy =
        wp.id === 'c4_armazem_docs'
          ? armazemBaseY + 0.21
          : Math.max(CITY_WATER_Y + 0.18, cityGroundHeightAt(wp.position[0], wp.position[1]) + 0.08);
      ring.position.set(wp.position[0], gy, wp.position[1]);
      scene.add(ring);
      markerRings.set(wp.id, ring);
    });

    // NPCs: Dona Rosa, Bento, Coronel Firmino, Town Workers + 3 Armed Guard Patrols
    const donaRosa = buildNpcHumanoid('maira');
    donaRosa.group.position.set(-12.5, cityGroundHeightAt(-12.5, -5.8), -5.8);
    donaRosa.group.rotation.y = 0.4;
    scene.add(donaRosa.group);

    const bento = buildNpcHumanoid('anselmo');
    bento.group.position.set(12.8, cityGroundHeightAt(12.8, 12.2), 12.2);
    bento.group.rotation.y = -Math.PI * 0.5;
    scene.add(bento.group);

    const firmino = buildNpcHumanoid('firmino');
    firmino.group.position.set(-2.5, cityGroundHeightAt(-2.5, -15.5), -15.5);
    scene.add(firmino.group);

    const workerA = buildNpcHumanoid('trabalhador');
    workerA.group.position.set(-13.4, cityGroundHeightAt(-13.4, 11.8), 11.8);
    const workerB = buildNpcHumanoid('trabalhador');
    workerB.group.position.set(-14.8, cityGroundHeightAt(-14.8, 10.6), 10.6);
    const workerPort = buildNpcHumanoid('trabalhador');
    workerPort.group.position.set(16.0, cityGroundHeightAt(16.0, 2.5), 2.5);
    scene.add(workerA.group, workerB.group, workerPort.group);

    const cityBounds = { bounds: { minX: -20, maxX: 16, minZ: -17, maxZ: 17 }, requireEastBank: false };
    const guard1AI = new CapatazAIController(
      'c4_guard_armazem',
      [
        [1.5, -9.5],
        [10.5, -9.5],
        [10.5, -4.5],
        [1.5, -4.5],
      ],
      cityBounds
    );
    guard1AI.x = 5.0;
    guard1AI.z = -7.0;

    const guard2AI = new CapatazAIController(
      'c4_guard_patio',
      [
        [-10.5, 8.0],
        [-10.5, 14.0],
        [-16.5, 14.0],
        [-16.5, 8.0],
      ],
      cityBounds
    );
    guard2AI.x = -10.5;
    guard2AI.z = 10.5;

    const guard3AI = new CapatazAIController(
      'c4_guard_porto',
      [
        [11.0, -2.0],
        [15.0, 4.0],
        [11.0, 7.5],
        [9.0, 1.0],
      ],
      cityBounds
    );
    guard3AI.x = 12.0;
    guard3AI.z = 2.0;

    const guard1Rig = buildNpcHumanoid('capataz');
    const guard2Rig = buildNpcHumanoid('capataz');
    const guard3Rig = buildNpcHumanoid('capataz');
    scene.add(guard1Rig.group, guard2Rig.group, guard3Rig.group);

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

    // Runtime state
    let px = initialPosition[0];
    let pz = initialPosition[2];
    let py = cityGroundHeightAt(px, pz);
    let playerYaw = initialYaw;
    let camYaw = initialYaw;
    let camPitch = 0.3;
    let jumpVelY = 0;
    let isGrounded = true;
    let dodgeTimer = 0;
    let smokeTimer = 0;
    let barrierTimer = 0;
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
        audioEngine.playRitualSound('vision');
        animController.triggerOneShot('skill');
      },
      awakenMapinguari: () => {},
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (pausedRef.current) return;
      if (e.repeat) return;
      keys.add(e.code);
      if (e.code === 'Space') {
        e.preventDefault();
        bridgeRef.current?.triggerJump();
      } else if (e.code === 'KeyE' && nearbyPointRef.current) {
        callbacksRef.current.onInteractRequest(nearbyPointRef.current);
      } else if (e.code === 'KeyF' && characterId === 'taina') {
        fireArrowFn();
      } else if (e.code === 'KeyC' && characterId === 'taina') {
        bridgeRef.current?.triggerDodge();
      } else if (e.code === 'KeyV' && characterId === 'taina') {
        virtualInputRef.current.aiming = !virtualInputRef.current.aiming;
        callbacksRef.current.onAimStateChange(virtualInputRef.current.aiming);
      } else if (e.code === 'KeyB' && characterId === 'taina') {
        virtualInputRef.current.defending = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.code);
      if (e.code === 'KeyB') virtualInputRef.current.defending = false;
    };
    const onWindowBlur = () => {
      keys.clear();
      pointerDragging = false;
      virtualInputRef.current.defending = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);

    const onPointerDown = (e: PointerEvent) => {
      if (pausedRef.current) return;
      if (e.button === 2 && characterId === 'taina') {
        virtualInputRef.current.aiming = true;
        callbacksRef.current.onAimStateChange(true);
      } else if (e.button === 0 && virtualInputRef.current.aiming) {
        fireArrowFn();
      }
      pointerDragging = true;
      lastPtrX = e.clientX;
      lastPtrY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!pointerDragging || pausedRef.current) return;
      const sens = 0.0052 * settingsRef.current.cameraSensitivity;
      camYaw -= (e.clientX - lastPtrX) * sens;
      camPitch = Math.max(-0.22, Math.min(0.85, camPitch + (e.clientY - lastPtrY) * sens));
      lastPtrX = e.clientX;
      lastPtrY = e.clientY;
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

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('contextmenu', onContextMenu);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    let lastTick = performance.now();
    let rafId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      if (disposed) return;
      rafId = window.setTimeout(() => {
        if (!disposed) rafId = requestAnimationFrame(cb);
      }, 80) as unknown as number;
    };

    let renderedPausedFrame = false;
    const animate = () => {
      if (disposed) return;
      const now = performance.now();
      const delta = Math.min(0.05, Math.max(0.001, (now - lastTick) / 1000));
      lastTick = now;

      if (pausedRef.current) {
        if (!renderedPausedFrame) {
          renderer.render(scene, camera);
          renderedPausedFrame = true;
        }
        rafId = window.setTimeout(animate, 120) as unknown as number;
        return;
      }
      renderedPausedFrame = false;

      elapsed += delta;
      fog.density = 0.024 * settingsRef.current.fogDensity;
      textures.waterMap.offset.y -= delta * 0.05;
      escapeBoat.position.y = CITY_WATER_Y + 0.04 + Math.sin(elapsed * 2.0) * 0.04;
      cargoBoat.position.y = CITY_WATER_Y + 0.04 + Math.cos(elapsed * 1.7) * 0.035;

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

        const speedMult = dodgeTimer > 0 ? 1.85 : isCrouching ? 0.58 : isSprinting ? 1.48 : 1.0;
        const spd = moveSpeed * speedMult;
        let nextX = Math.max(-24.0, Math.min(22.5, px + _moveVec.x * spd * delta));
        let nextZ = Math.max(-21.0, Math.min(20.0, pz + _moveVec.z * spd * delta));

        // Keep player on land or on piers when east of x > 16
        if (nextX > 16.5) {
          const onPier =
            Math.abs(nextZ - 4.5) < 1.5 ||
            Math.abs(nextZ - 13.8) < 1.8 ||
            Math.abs(nextZ + 5.0) < 1.5;
          if (!onPier) {
            nextX = 16.5;
          }
        }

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
          audioEngine.playFootstep(px > 16.2);
          footstepTimer = isSprinting ? 0.32 : 0.5;
        }
      }

      const onPierDeck =
        px > 15.0 &&
        (Math.abs(pz - 4.5) < 1.5 || Math.abs(pz - 13.8) < 1.8 || Math.abs(pz + 5.0) < 1.5);
      const insideArmazemFloor = px > 3.1 && px < 9.9 && pz > -15.0 && pz < -9.75;
      const onArmazemRamp = px > 4.9 && px < 8.1 && pz >= -9.75 && pz < -8.9;
      const terrainY = cityGroundHeightAt(px, pz);
      const gY = onPierDeck
        ? 0.68
        : insideArmazemFloor
        ? Math.max(terrainY, armazemBaseY + 0.19)
        : onArmazemRamp
        ? Math.max(terrainY, armazemBaseY + 0.19 * Math.max(0, (-8.9 - pz) / 0.85))
        : terrainY;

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

      // NPC Idle Sway
      donaRosa.updateAnimation(false, elapsed);
      bento.updateAnimation(false, elapsed + 1.2);
      firmino.updateAnimation(false, elapsed + 0.7);

      // Guards AI Patrol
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
      const guards: [CapatazAIController, ReturnType<typeof buildNpcHumanoid>][] = [
        [guard1AI, guard1Rig],
        [guard2AI, guard2Rig],
        [guard3AI, guard3Rig],
      ];
      guards.forEach(([ai, rig]) => {
        const step = ai.update(capInput);
        rig.group.position.set(ai.x, cityGroundHeightAt(ai.x, ai.z), ai.z);
        rig.group.rotation.y = ai.yaw;
        rig.updateAnimation(step.moved, elapsed);

        if (barrierTimer > 0 && Math.hypot(ai.x - px, ai.z - pz) < 3.4) {
          ai.stun(4.5);
        }

        if (step.attackLanded) {
          const dodged = dodgeTimer > 0;
          const blocked = Boolean(virtualInputRef.current.defending);
          const dmg = dodged ? 0 : blocked ? 4 : 13;
          if (dmg > 0) animController.triggerOneShot('hit');
          callbacksRef.current.onPlayerDamaged(dmg, blocked, dodged);
        }
      });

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

          guards.forEach(([ai]) => {
            const cy = cityGroundHeightAt(ai.x, ai.z) + 1.05;
            if (Math.hypot(arrow.pos.x - ai.x, arrow.pos.y - cy, arrow.pos.z - ai.z) < 0.95) {
              arrow.stuck = true;
              ai.stun(7.5);
              audioEngine.playArrowImpact('flesh');
              callbacksRef.current.onGuardStunned();
            }
          });

          if (arrow.pos.y <= cityGroundHeightAt(arrow.pos.x, arrow.pos.z)) {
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
        guard1AI.state === 'perseguindo' || guard2AI.state === 'perseguindo' || guard3AI.state === 'perseguindo'
          ? 'medo'
          : vitalsRef.current.healthRatio < 0.35
          ? 'dor'
          : virtualInputRef.current.aiming
          ? 'concentracao'
          : 'determinacao';

      animController.transitionTo(targetAnim);
      animController.update(delta);
      playerRig.setExpression(expr, elapsed, delta);
      playerRig.updateLOD(camera);

      // Hide freed yard workers after rescue
      if (progressRef.current.workersFreed > 0) {
        workerA.group.visible = false;
        workerB.group.visible = false;
      }

      // Cut away Armazém roof cleanly when approaching/entering doorway so desk & plans remain visible
      armazem.roofGroup.visible = !(px > 2.0 && px < 11.0 && pz > -16.2 && pz < -8.2);

      // Animate & show/hide Planos de Firmino 3D pickup + overhead mission beacon
      const armazemDocsCollected =
        progressRef.current.warehouseDocsFound &&
        progressRef.current.completedObjectives.includes('c4_warehouse_docs');
      plansPickup.group.visible = !armazemDocsCollected;
      if (!armazemDocsCollected) {
        plansPickup.beaconGroup.position.y = 0.92 + Math.sin(elapsed * 3.2) * 0.14;
        plansPickup.beaconGroup.rotation.y = elapsed * 1.8;
        plansPickup.auraRing.scale.setScalar(1 + Math.sin(elapsed * 4.0) * 0.14);
      }

      // Nearby WorldPoints
      let nearest: WorldPoint | null = null;
      let nearestDist = Infinity;
      for (const wp of CHAPTER4_WORLD_POINTS) {
        const done =
          wp.id === 'c4_armazem_docs'
            ? armazemDocsCollected
            : !wp.repeatable && interactedRef.current.has(wp.id);
        const ring = markerRings.get(wp.id);
        if (ring) {
          ring.visible = !done;
          if (!done && wp.id === 'c4_armazem_docs') {
            ring.scale.setScalar(1 + Math.sin(elapsed * 3.8) * 0.12);
          }
        }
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
      _camGoal.y = Math.max(cityGroundHeightAt(_camGoal.x, _camGoal.z) + 0.75, _camGoal.y);
      camera.position.lerp(_camGoal, 1 - Math.exp(-8 * delta));
      _lookTarget.set(px, py + 1.2, pz);
      camera.lookAt(_lookTarget);

      hudSyncTimer += delta;
      if (hudSyncTimer >= 0.14) {
        hudSyncTimer = 0;
        callbacksRef.current.onPlayerMove([px, py, pz], playerYaw, isMoving, isSprinting);
        callbacksRef.current.onCharacterExpressionChange?.(expr, targetAnim);

        let dangerLevel: DangerLevel = 'seguro';
        let sourceLabel = 'Cidade da Borracha';
        const states = [guard1AI.state, guard2AI.state, guard3AI.state];
        if (states.includes('perseguindo')) {
          dangerLevel = 'perseguicao';
          sourceLabel = 'Guardas em Perseguição';
        } else if (states.includes('alerta')) {
          dangerLevel = 'alerta';
          sourceLabel = 'Guarda em Alerta';
        }

        const minGuardDist = Math.min(
          Math.hypot(guard1AI.x - px, guard1AI.z - pz),
          Math.hypot(guard2AI.x - px, guard2AI.z - pz),
          Math.hypot(guard3AI.x - px, guard3AI.z - pz)
        );

        callbacksRef.current.onThreatUpdate({
          state: dangerLevel === 'perseguicao' ? 'perseguindo' : 'patrulhando',
          dangerLevel,
          distance: Math.round(minGuardDist),
          showDistance: dangerLevel !== 'seguro',
          angleRad: 0,
          sourceLabel,
        });
      }

      renderer.render(scene, camera);
      if (isSoftwareGl) afterDraw(animate);
      else rafId = requestAnimationFrame(animate);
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
      textures.dispose();
      envTarget.dispose();
      terrainGeo.dispose();
      terrainMat.dispose();
      waterGeo.dispose();
      waterMat.dispose();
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
