import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CapatazAIController, CobraGrandeAIController } from '../ai/chapter2AI';
import { NoiseEvent, ObstacleCircle } from '../ai/mapinguariAI';
import { audioEngine } from '../audio/ambientAudio';
import { CHAPTER2_WORLD_POINTS } from '../data/chapter2Data';
import {
  AnimationStateName,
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
  buildArrowMesh,
  buildGiantTree,
  buildMysticBarrier,
  buildPassageGateway,
  buildSmokeCloud,
} from './models';
import {
  buildAquaticFloraAndFish,
  buildCanoeModel,
  buildCobraGrandeModel,
  buildNpcHumanoid,
  buildRubberCampProps,
  buildStiltHouse,
  buildSubmergedRuins,
  buildWoodenPier,
  RIVER_WATER_Y,
  riverGroundHeightAt,
} from './riverModels';
import { createProceduralTextures } from './textures';

export interface RiverSceneBridge extends SceneControlBridge {
  toggleCanoe: () => boolean;
  pacifyCobra: () => void;
  calmCobra: () => void;
  playFinaleSequence: () => void;
}

interface ActiveArrow {
  mesh: THREE.Group;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  stuck: boolean;
}

interface RiverSceneProps {
  characterId: CharacterId;
  initialPosition: [number, number, number];
  initialYaw: number;
  initialInCanoe: boolean;
  initialCanoePosition: [number, number];
  hasOar: boolean;
  workersFreed: boolean;
  sabotageStopped: boolean;
  cobraPacified: boolean;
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
  bridgeRef: React.MutableRefObject<RiverSceneBridge | null>;
  onPlayerMove: (
    pos: [number, number, number],
    yaw: number,
    isMoving: boolean,
    isSprinting: boolean,
    inCanoe: boolean,
    canoePos: [number, number]
  ) => void;
  onCanoeStateChange: (inCanoe: boolean, canoePos: [number, number]) => void;
  onNearbyPointChange: (point: WorldPoint | null) => void;
  onInteractRequest: (point: WorldPoint) => void;
  onArrowFired: () => void;
  onCapatazStunned: (capatazId: string) => void;
  onPlayerDamaged: (damage: number, source: 'capataz' | 'cobra', dodged: boolean, blocked: boolean) => void;
  onThreatUpdate: (telemetry: ThreatTelemetry) => void;
  onAimStateChange: (aiming: boolean) => void;
  onCobraSighted: () => void;
  onCobraProvoked: () => void;
  onCharacterExpressionChange?: (expr: FacialExpression, animState: AnimationStateName) => void;
}

const _moveVec = new THREE.Vector3();
const _camGoal = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();
const _aimDir = new THREE.Vector3();
const _arrowNext = new THREE.Vector3();
const _dummy = new THREE.Object3D();

export const RiverScene: React.FC<RiverSceneProps> = ({
  characterId,
  initialPosition,
  initialYaw,
  initialInCanoe,
  initialCanoePosition,
  hasOar,
  workersFreed,
  sabotageStopped,
  cobraPacified,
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
  onCanoeStateChange,
  onNearbyPointChange,
  onInteractRequest,
  onArrowFired,
  onCapatazStunned,
  onPlayerDamaged,
  onThreatUpdate,
  onAimStateChange,
  onCobraSighted,
  onCobraProvoked,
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
  const hasOarRef = useRef(hasOar);
  hasOarRef.current = hasOar;
  const workersFreedRef = useRef(workersFreed);
  workersFreedRef.current = workersFreed;
  const sabotageStoppedRef = useRef(sabotageStopped);
  sabotageStoppedRef.current = sabotageStopped;
  const cobraPacifiedRef = useRef(cobraPacified);
  cobraPacifiedRef.current = cobraPacified;
  const interactedRef = useRef<Set<string>>(new Set(interactedIds));
  interactedRef.current = new Set(interactedIds);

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
    onCanoeStateChange,
    onNearbyPointChange,
    onInteractRequest,
    onArrowFired,
    onCapatazStunned,
    onPlayerDamaged,
    onThreatUpdate,
    onAimStateChange,
    onCobraSighted,
    onCobraProvoked,
    onCharacterExpressionChange,
  });
  callbacksRef.current = {
    onPlayerMove,
    onCanoeStateChange,
    onNearbyPointChange,
    onInteractRequest,
    onArrowFired,
    onCapatazStunned,
    onPlayerDamaged,
    onThreatUpdate,
    onAimStateChange,
    onCobraSighted,
    onCobraProvoked,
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
      setWebglError('Não foi possível inicializar o cenário 3D do Rio das Almas.');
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

    const fogColor = new THREE.Color(0x0b1615);
    const scene = new THREE.Scene();
    scene.background = fogColor;
    const fog = new THREE.FogExp2(fogColor.getHex(), 0.03 * settingsRef.current.fogDensity);
    scene.fog = fog;

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.36;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(54, initialW / initialH, 0.2, 175);
    const textures = createProceduralTextures(renderer.capabilities.getMaxAnisotropy());

    // Lighting Rig — Twilight river mist + amber camp/palafita glow
    const hemiLight = new THREE.HemisphereLight(0x557d7b, 0x1a1711, 0.78);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xc4dbd8, 1.5);
    keyLight.position.set(16, 26, 18);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 85;
    keyLight.shadow.camera.left = -34;
    keyLight.shadow.camera.right = 34;
    keyLight.shadow.camera.top = 34;
    keyLight.shadow.camera.bottom = -34;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x4f847c, 0.55);
    rimLight.position.set(-24, 15, -16);
    scene.add(rimLight);

    // Sculpted River Terrain
    const terrainGeo = new THREE.PlaneGeometry(110, 110, 80, 80);
    terrainGeo.rotateX(-Math.PI / 2);
    const tPos = terrainGeo.attributes.position;
    for (let i = 0; i < tPos.count; i++) {
      const vx = tPos.getX(i);
      const vz = tPos.getZ(i);
      tPos.setY(i, riverGroundHeightAt(vx, vz));
    }
    terrainGeo.computeVertexNormals();
    const terrainMat = new THREE.MeshStandardMaterial({
      map: textures.groundMap,
      bumpMap: textures.groundBump,
      bumpScale: 0.16,
      roughness: 0.88,
    });
    const terrain = new THREE.Mesh(terrainGeo, terrainMat);
    terrain.receiveShadow = true;
    scene.add(terrain);

    // Animated Dark Amazon River Surface
    const waterGeo = new THREE.PlaneGeometry(54, 72, 32, 36);
    waterGeo.rotateX(-Math.PI / 2);
    const waterBaseY = new Float32Array(waterGeo.attributes.position.count);
    for (let i = 0; i < waterBaseY.length; i++) {
      waterBaseY[i] = waterGeo.attributes.position.getY(i);
    }
    const waterMat = new THREE.MeshPhysicalMaterial({
      map: textures.waterMap,
      color: 0x162d2a,
      roughness: 0.12,
      metalness: 0.18,
      clearcoat: 0.9,
      clearcoatRoughness: 0.1,
      transparent: true,
      opacity: 0.89,
    });
    const riverWater = new THREE.Mesh(waterGeo, waterMat);
    riverWater.position.set(4.5, RIVER_WATER_Y, 0);
    riverWater.receiveShadow = true;
    scene.add(riverWater);

    // Pier (Trapiche)
    const pier = buildWoodenPier(textures);
    pier.position.set(-6.8, 0, -1.2);
    scene.add(pier);

    // Stilt Houses (Palafitas de São Miguel das Águas)
    const stiltSpecs: { x: number; z: number; yaw: number; damaged: boolean }[] = [
      { x: -16.2, z: -9.8, yaw: 0.55, damaged: false }, // Maíra's house
      { x: -12.0, z: -13.5, yaw: 0.3, damaged: true },
      { x: -14.8, z: 8.6, yaw: -0.45, damaged: true },
    ];
    const obstacles: ObstacleCircle[] = [];
    stiltSpecs.forEach((s) => {
      const house = buildStiltHouse(textures, s.damaged);
      const gy = Math.max(0.05, riverGroundHeightAt(s.x, s.z));
      house.position.set(s.x, gy - 0.15, s.z);
      house.rotation.y = s.yaw;
      scene.add(house);
      obstacles.push({ x: s.x, z: s.z, r: 2.3 });
    });

    // Community Hearth at (-13.5, 2.8)
    const hearthY = riverGroundHeightAt(-13.5, 2.8);
    const fireEmber = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 0.55, 8),
      new THREE.MeshBasicMaterial({ color: 0xff9d3b })
    );
    fireEmber.position.set(-13.5, hearthY + 0.25, 2.8);
    scene.add(fireEmber);
    const hearthLight = new THREE.PointLight(0xff9b38, 2.6, 14, 1.7);
    hearthLight.position.set(-13.5, hearthY + 0.85, 2.8);
    scene.add(hearthLight);

    // Rubber Camp Props (East Bank)
    const { campGroup, dynamiteFuseMesh } = buildRubberCampProps(textures);
    scene.add(campGroup);
    obstacles.push({ x: 21.8, z: 13.2, r: 2.4 });

    // Physical Passage Gateways (West -> Phase 1, East -> Phase 3)
    const westReturnGate = buildPassageGateway(textures, 'wood_trail');
    westReturnGate.position.set(-20.5, riverGroundHeightAt(-20.5, -2.0), -2.0);
    westReturnGate.rotation.y = Math.PI * 0.5;
    scene.add(westReturnGate);

    const eastHeartGate = buildPassageGateway(textures, 'stone_arch');
    eastHeartGate.position.set(25.0, riverGroundHeightAt(25.0, 16.2), 16.2);
    eastHeartGate.rotation.y = -Math.PI * 0.25;
    scene.add(eastHeartGate);

    // Larger wooden riverboat moored at (13.4, 16.5) for Missão 4 — A Fuga pelo Rio
    const escapeBoatGroup = new THREE.Group();
    const ebHullMat = new THREE.MeshStandardMaterial({
      map: textures.barkMap,
      color: 0x624329,
      roughness: 0.84,
    });
    const ebHull = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.7, 4.4), ebHullMat);
    ebHull.position.y = 0.22;
    escapeBoatGroup.add(ebHull);
    const ebProw = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.3, 4), ebHullMat);
    ebProw.rotation.x = -Math.PI / 2;
    ebProw.rotation.y = Math.PI / 4;
    ebProw.scale.set(1, 1, 0.52);
    ebProw.position.set(0, 0.24, -2.7);
    escapeBoatGroup.add(ebProw);
    const ebLantern = new THREE.PointLight(0xffb454, 1.6, 10, 1.8);
    ebLantern.position.set(0, 1.0, -2.2);
    escapeBoatGroup.add(ebLantern);
    escapeBoatGroup.position.set(13.2, RIVER_WATER_Y + 0.05, 16.5);
    escapeBoatGroup.rotation.y = 0.45;
    scene.add(escapeBoatGroup);

    // Submerged Ruins (SE Deep Basin)
    const { group: ruinsGroup, glyphGlows } = buildSubmergedRuins();
    scene.add(ruinsGroup);

    // Aquatic Flora, Dead Fish & Missing Child Cloth
    const aquaticFlora = buildAquaticFloraAndFish();
    scene.add(aquaticFlora);

    // Hero Trees on West & East Banks
    const treeCoords: [number, number, number][] = [
      [-19.5, -1.5, 1.15],
      [-21.5, 11.0, 1.25],
      [-10.5, 16.5, 1.1],
      [-19.0, -16.5, 1.2],
      [16.5, -12.5, 1.15],
      [25.5, -1.5, 1.22],
      [27.5, 9.5, 1.18],
      [16.8, 17.8, 1.15],
    ];
    treeCoords.forEach(([tx, tz, sc], idx) => {
      const tree = buildGiantTree(textures, {
        scale: sc,
        withLatexCup: tx > 14,
        seed: 20 + idx,
      });
      tree.position.set(tx, riverGroundHeightAt(tx, tz) - 0.1, tz);
      scene.add(tree);
      obstacles.push({ x: tx, z: tz, r: 1.05 * sc });
    });

    // Instanced Background Rainforest Perimeter Canopy (zero overdraw waste, dense atmosphere)
    const bgTrunkGeo = new THREE.CylinderGeometry(0.28, 0.5, 9.5, 7);
    bgTrunkGeo.translate(0, 4.75, 0);
    const bgTrunkMat = new THREE.MeshStandardMaterial({
      map: textures.barkMap,
      roughness: 0.94,
    });
    const bgLeafGeo = new THREE.DodecahedronGeometry(2.6, 1);
    bgLeafGeo.translate(0, 9.4, 0);
    const bgLeafMat = new THREE.MeshStandardMaterial({
      map: textures.foliageMap,
      color: 0x263f2b,
      roughness: 0.9,
    });

    const ringCount = isSoftwareGl ? 38 : 64;
    const bgTrunks = new THREE.InstancedMesh(bgTrunkGeo, bgTrunkMat, ringCount);
    const bgLeaves = new THREE.InstancedMesh(bgLeafGeo, bgLeafMat, ringCount);
    let bgIdx = 0;
    for (let i = 0; i < ringCount; i++) {
      const ang = (i / ringCount) * Math.PI * 2;
      const rad = 28 + (i % 4) * 4.5;
      const bx = Math.cos(ang) * rad;
      const bz = Math.sin(ang) * rad;
      // Keep north & south river corridor clear of trunks
      if (bx > -3 && bx < 12) continue;
      const by = riverGroundHeightAt(bx, bz) - 0.15;
      _dummy.position.set(bx, by, bz);
      _dummy.rotation.y = ang;
      _dummy.scale.setScalar(0.85 + (i % 3) * 0.25);
      _dummy.updateMatrix();
      bgTrunks.setMatrixAt(bgIdx, _dummy.matrix);
      bgLeaves.setMatrixAt(bgIdx, _dummy.matrix);
      bgIdx++;
    }
    bgTrunks.count = bgIdx;
    bgLeaves.count = bgIdx;
    bgTrunks.instanceMatrix.needsUpdate = true;
    bgLeaves.instanceMatrix.needsUpdate = true;
    bgTrunks.computeBoundingSphere();
    bgLeaves.computeBoundingSphere();
    scene.add(bgTrunks, bgLeaves);

    // Ground Ferns InstancedMesh
    const blade1 = new THREE.PlaneGeometry(0.45, 0.9);
    blade1.translate(0, 0.45, 0);
    blade1.rotateX(0.5);
    const blade2 = blade1.clone().rotateY((Math.PI * 2) / 3);
    const blade3 = blade1.clone().rotateY((Math.PI * 4) / 3);
    const fernGeo = mergeGeometries([blade1, blade2, blade3]);
    const fernMat = new THREE.MeshStandardMaterial({
      map: textures.foliageMap,
      color: 0x2f5434,
      roughness: 0.85,
      side: THREE.DoubleSide,
    });
    const fernCount = 85;
    const ferns = new THREE.InstancedMesh(fernGeo, fernMat, fernCount);
    let fIdx = 0;
    for (let i = 0; i < fernCount; i++) {
      const fx = ((i * 73) % 48) - 22;
      const fz = ((i * 41) % 42) - 21;
      const fy = riverGroundHeightAt(fx, fz);
      if (fy < 0.18) continue;
      _dummy.position.set(fx, fy, fz);
      _dummy.rotation.y = i * 1.1;
      _dummy.scale.setScalar(0.75 + (i % 4) * 0.2);
      _dummy.updateMatrix();
      ferns.setMatrixAt(fIdx++, _dummy.matrix);
    }
    ferns.count = fIdx;
    ferns.instanceMatrix.needsUpdate = true;
    ferns.computeBoundingSphere();
    scene.add(ferns);

    // Interactive Location Ground Glow Rings
    const markerRingGeo = new THREE.RingGeometry(0.55, 0.72, 24);
    const markerRings = new Map<string, THREE.Mesh>();
    CHAPTER2_WORLD_POINTS.forEach((wp) => {
      const col =
        wp.category === 'npc'
          ? 0x5ea87b
          : wp.category === 'rescue'
          ? 0xe89b4b
          : wp.category === 'passage'
          ? 0x62d6f0
          : wp.category === 'submerged' || wp.category === 'shrine'
          ? 0x5cd6b8
          : 0xd9aa4c;
      const ring = new THREE.Mesh(
        markerRingGeo,
        new THREE.MeshBasicMaterial({
          color: col,
          transparent: true,
          opacity: 0.65,
          side: THREE.DoubleSide,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      const gy = Math.max(RIVER_WATER_Y + 0.05, riverGroundHeightAt(wp.position[0], wp.position[1]) + 0.05);
      ring.position.set(wp.position[0], gy, wp.position[1]);
      scene.add(ring);
      markerRings.set(wp.id, ring);
    });

    // NPC 3D Rigs: Anselmo, Maíra, Coronel Firmino, 2 Workers, 2 Patrolling Capatazes
    const anselmo = buildNpcHumanoid('anselmo');
    anselmo.group.position.set(-8.5, riverGroundHeightAt(-8.5, -1.5), -1.5);
    anselmo.group.rotation.y = Math.PI * 0.45;
    scene.add(anselmo.group);

    const maira = buildNpcHumanoid('maira');
    maira.group.position.set(-15.5, riverGroundHeightAt(-15.5, -8.5), -8.5);
    maira.group.rotation.y = 0.75;
    scene.add(maira.group);

    const firmino = buildNpcHumanoid('firmino');
    firmino.group.position.set(20.5, riverGroundHeightAt(20.5, 14.5), 14.5);
    firmino.group.rotation.y = -Math.PI * 0.65;
    scene.add(firmino.group);

    const worker1 = buildNpcHumanoid('trabalhador');
    worker1.group.position.set(22.7, riverGroundHeightAt(22.7, 6.2), 6.2);
    worker1.group.rotation.y = -0.8;
    scene.add(worker1.group);

    const worker2 = buildNpcHumanoid('trabalhador');
    worker2.group.position.set(21.6, riverGroundHeightAt(21.6, 6.8), 6.8);
    worker2.group.rotation.y = 0.6;
    scene.add(worker2.group);

    const capatazAI1 = new CapatazAIController('capataz_norte', [
      [17.5, 1.5],
      [23.5, 2.8],
      [21.0, 5.2],
      [16.8, 4.5],
    ]);
    const capatazAI2 = new CapatazAIController('capataz_sul', [
      [18.8, 9.2],
      [25.2, 10.2],
      [24.5, 14.2],
      [18.4, 12.6],
    ]);
    const capatazRig1 = buildNpcHumanoid('capataz');
    const capatazRig2 = buildNpcHumanoid('capataz');
    scene.add(capatazRig1.group, capatazRig2.group);

    // Navigable Canoe
    const canoe = buildCanoeModel(textures);
    let canoeX = initialCanoePosition[0];
    let canoeZ = initialCanoePosition[1];
    let canoeYaw = Math.PI * 0.35;
    let inCanoe = initialInCanoe;
    canoe.group.position.set(canoeX, RIVER_WATER_Y, canoeZ);
    canoe.group.rotation.y = canoeYaw;
    scene.add(canoe.group);

    // Cobra Grande + AI
    const cobraRig = buildCobraGrandeModel();
    const cobraAI = new CobraGrandeAIController();
    if (cobraPacified) {
      cobraAI.state = 'apaziguada';
      cobraAI.agitation = 0;
    }
    scene.add(cobraRig.group);

    // Player Character Rig & Animations (preserving full Chapter I character quality!)
    const playerRig = buildSkeletalCharacterRig(characterId, textures);
    const animController = new CharacterAnimationController(
      playerRig.skeletonRoot,
      characterId === 'taina'
    );
    scene.add(playerRig.group);

    // Ritual Effects (Iara Smoke, Mystic Barrier, Tracking Beam)
    const smokeCloud = buildSmokeCloud(textures);
    smokeCloud.visible = false;
    scene.add(smokeCloud);

    const barrierMesh = buildMysticBarrier();
    barrierMesh.visible = false;
    scene.add(barrierMesh);

    const visionBeamGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(),
      new THREE.Vector3(),
    ]);
    const visionBeam = new THREE.Line(
      visionBeamGeo,
      new THREE.LineBasicMaterial({ color: 0x62f2c8, transparent: true, opacity: 0.72 })
    );
    visionBeam.visible = false;
    scene.add(visionBeam);

    // Rain Particle System
    const rainCount = isSoftwareGl ? 320 : 820;
    const rainPositions = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      rainPositions[i * 3] = (Math.random() - 0.5) * 46;
      rainPositions[i * 3 + 1] = Math.random() * 18;
      rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 46;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
    const rainPoints = new THREE.Points(
      rainGeo,
      new THREE.PointsMaterial({
        color: 0x9ab7b5,
        size: 0.08,
        transparent: true,
        opacity: 0.42,
      })
    );
    scene.add(rainPoints);

    // Runtime Gameplay State
    let px = initialPosition[0];
    let pz = initialPosition[2];
    let py = inCanoe ? RIVER_WATER_Y + 0.34 : Math.max(0.05, riverGroundHeightAt(px, pz));
    let playerYaw = initialYaw;
    let camYaw = initialYaw;
    let camPitch = 0.28;
    let jumpVelY = 0;
    let isGrounded = true;
    let dodgeTimer = 0;
    let smokeTimer = 0;
    let barrierTimer = 0;
    let visionTimer = 0;
    let recentNoise: NoiseEvent | null = null;
    let cobraSightedEmitted = false;
    let finaleShadowTimer = 0;
    let footstepTimer = 0;
    let paddleTimer = 0;
    let elapsed = 0;
    let hudSyncTimer = 0;

    const activeArrows: ActiveArrow[] = [];

    // Input Tracking (Desktop + Touch)
    const keys = new Set<string>();
    let pointerDragging = false;
    let lastPtrX = 0;
    let lastPtrY = 0;

    const fireArrowFn = (): boolean => {
      if (characterId !== 'taina' || arrowCountRef.current <= 0 || inCanoe) return false;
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

    const toggleCanoeFn = (): boolean => {
      if (inCanoe) {
        // Disembark to nearest safe bank (West pier or East landing)
        const distWest = Math.hypot(canoeX + 4.8, canoeZ + 1.2);
        const distEast = Math.hypot(canoeX - 13.5, canoeZ + 3.0);
        if (distWest < 6.5 || canoeX < -2.2) {
          inCanoe = false;
          px = -7.2;
          pz = -1.2;
          py = riverGroundHeightAt(px, pz);
          audioEngine.playPaddleSplash();
          callbacksRef.current.onCanoeStateChange(false, [canoeX, canoeZ]);
          return true;
        }
        if (distEast < 7.5 || canoeX > 10.5) {
          inCanoe = false;
          px = 14.8;
          pz = Math.max(-5.5, Math.min(10.5, canoeZ));
          py = riverGroundHeightAt(px, pz);
          audioEngine.playPaddleSplash();
          callbacksRef.current.onCanoeStateChange(false, [canoeX, canoeZ]);
          return true;
        }
        return false;
      } else {
        const distToCanoe = Math.hypot(px - canoeX, pz - canoeZ);
        const distToPier = Math.hypot(px + 5.6, pz + 1.2);
        if ((distToCanoe < 4.8 || distToPier < 4.8) && hasOarRef.current) {
          inCanoe = true;
          px = canoeX;
          pz = canoeZ;
          py = RIVER_WATER_Y + 0.34;
          audioEngine.playPaddleSplash();
          callbacksRef.current.onCanoeStateChange(true, [canoeX, canoeZ]);
          return true;
        }
        return false;
      }
    };

    bridgeRef.current = {
      fireArrow: fireArrowFn,
      triggerDodge: () => {
        if (inCanoe || dodgeTimer > 0) return false;
        dodgeTimer = 0.45;
        audioEngine.playDodge();
        animController.triggerOneShot('dodge');
        return true;
      },
      triggerJump: () => {
        if (inCanoe || !isGrounded) return false;
        jumpVelY = 5.4;
        isGrounded = false;
        animController.triggerOneShot('jump');
        return true;
      },
      triggerSkill: () => animController.triggerOneShot('skill'),
      triggerVictory: () => animController.triggerOneShot('victory'),
      activateSmoke: () => {
        smokeTimer = 8.0;
        smokeCloud.position.set(px, py + 0.85, pz);
        smokeCloud.visible = true;
        audioEngine.playRitualSound('smoke');
        animController.triggerOneShot('skill');
      },
      activateBarrier: () => {
        barrierTimer = 6.0;
        barrierMesh.position.set(px, py + 0.08, pz);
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
      toggleCanoe: toggleCanoeFn,
      pacifyCobra: () => {
        cobraAI.registerCalming(100, true);
        audioEngine.playRescueBell();
      },
      calmCobra: () => {
        cobraAI.registerCalming(55, false);
        audioEngine.playRitualSound('vision');
      },
      playFinaleSequence: () => {
        finaleShadowTimer = 4.5;
        audioEngine.playCobraRumble(0, 8);
        window.setTimeout(() => {
          audioEngine.playMapinguariGrowl(0.45, 16);
        }, 1200);
      },
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (pausedRef.current) return;
      if (e.repeat) return;
      keys.add(e.code);
      if (e.code === 'KeyE') {
        if (inCanoe) {
          if (toggleCanoeFn()) return;
        }
        if (nearbyPointRef.current) {
          if (nearbyPointRef.current.id === 'canoa_trapiche' && hasOarRef.current) {
            toggleCanoeFn();
          } else {
            callbacksRef.current.onInteractRequest(nearbyPointRef.current);
          }
        }
      } else if (e.code === 'Space' && isGrounded && !inCanoe) {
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

    const onKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.code);
    };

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
      if (pausedRef.current) {
        renderer.render(scene, camera);
      }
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
      const rawDelta = (now - lastNow) / 1000;
      lastNow = now;
      const delta = Math.min(0.05, Math.max(0.001, rawDelta));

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

      // Subtle animated water ripples
      const wPos = waterGeo.attributes.position;
      for (let i = 0; i < wPos.count; i++) {
        const wx = wPos.getX(i);
        const wz = wPos.getZ(i);
        wPos.setY(
          i,
          waterBaseY[i] +
            Math.sin(wx * 0.55 + elapsed * 1.9) * 0.04 +
            Math.cos(wz * 0.45 + elapsed * 1.5) * 0.035
        );
      }
      wPos.needsUpdate = true;

      // Dynamite fuse flicker if not yet stopped
      dynamiteFuseMesh.visible = !sabotageStoppedRef.current;
      if (dynamiteFuseMesh.visible) {
        const s = 0.85 + Math.sin(elapsed * 14) * 0.25;
        dynamiteFuseMesh.scale.setScalar(s);
      }
      fireEmber.scale.y = 0.9 + Math.sin(elapsed * 9) * 0.22;
      hearthLight.intensity = 2.3 + Math.sin(elapsed * 11) * 0.35;

      // Movement Input Vector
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

      const isCrouching =
        !inCanoe && (keys.has('KeyZ') || Boolean(virtualInputRef.current.crouching));
      const isSprinting =
        (keys.has('ShiftLeft') || keys.has('ShiftRight') || virtualInputRef.current.sprinting) &&
        !isCrouching &&
        vitalsRef.current.staminaRatio > 0.08;

      const isMoving = inputLen > 0.08;
      let currentSpeed = 0;

      if (virtualInputRef.current.jumpRequested) {
        virtualInputRef.current.jumpRequested = false;
        bridgeRef.current?.triggerJump();
      }

      if (isMoving || dodgeTimer > 0) {
        const fwdX = Math.sin(camYaw);
        const fwdZ = Math.cos(camYaw);
        const rightX = -fwdZ;
        const rightZ = fwdX;

        _moveVec.set(
          fwdX * moveY + rightX * moveX,
          0,
          fwdZ * moveY + rightZ * moveX
        );
        if (_moveVec.lengthSq() > 0.0001) {
          _moveVec.normalize();
        }

        if (inCanoe) {
          currentSpeed = isSprinting ? 6.4 : 4.2;
          const nextCX = Math.max(-4.5, Math.min(13.8, canoeX + _moveVec.x * currentSpeed * delta));
          const nextCZ = Math.max(-21.0, Math.min(20.5, canoeZ + _moveVec.z * currentSpeed * delta));

          // Keep canoe in navigable water or shallow shoreline
          if (riverGroundHeightAt(nextCX, nextCZ) < 0.25) {
            canoeX = nextCX;
            canoeZ = nextCZ;
          }
          px = canoeX;
          pz = canoeZ;
          py = RIVER_WATER_Y + 0.34;
          const targetYaw = Math.atan2(_moveVec.x, _moveVec.z);
          let diff = targetYaw - canoeYaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          canoeYaw += diff * (1 - Math.exp(-5 * delta));
          playerYaw = canoeYaw;

          paddleTimer -= delta;
          if (paddleTimer <= 0) {
            audioEngine.playPaddleSplash();
            paddleTimer = isSprinting ? 0.48 : 0.78;
          }
        } else {
          const speedMult = dodgeTimer > 0 ? 1.85 : isCrouching ? 0.56 : isSprinting ? 1.48 : 1.0;
          currentSpeed = moveSpeed * speedMult;
          let nextX = Math.max(-23.0, Math.min(27.5, px + _moveVec.x * currentSpeed * delta));
          let nextZ = Math.max(-21.5, Math.min(21.5, pz + _moveVec.z * currentSpeed * delta));

          // Resolve static obstacle collisions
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

          // On foot, prevent wading into deep channel (must board canoe!)
          const nextGround = riverGroundHeightAt(nextX, nextZ);
          if (nextGround > -0.45) {
            px = nextX;
            pz = nextZ;
          }

          const targetYaw = Math.atan2(_moveVec.x, _moveVec.z);
          let diff = targetYaw - playerYaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          playerYaw += diff * (1 - Math.exp(-10 * delta));

          if (isSprinting) {
            recentNoise = { x: px, z: pz, radius: 10.5, timestamp: elapsed };
          }
          footstepTimer -= delta;
          if (footstepTimer <= 0 && isGrounded) {
            audioEngine.playFootstep(riverGroundHeightAt(px, pz) < 0.12);
            footstepTimer = isSprinting ? 0.32 : 0.5;
          }
        }
      }

      if (!inCanoe) {
        const groundY = Math.max(-0.42, riverGroundHeightAt(px, pz));
        if (!isGrounded) {
          jumpVelY -= 16 * delta;
          py += jumpVelY * delta;
          if (py <= groundY) {
            py = groundY;
            jumpVelY = 0;
            isGrounded = true;
            animController.triggerOneShot('land');
          }
        } else {
          py = groundY;
        }
      }

      dodgeTimer = Math.max(0, dodgeTimer - delta);
      smokeTimer = Math.max(0, smokeTimer - delta);
      barrierTimer = Math.max(0, barrierTimer - delta);
      visionTimer = Math.max(0, visionTimer - delta);
      finaleShadowTimer = Math.max(0, finaleShadowTimer - delta);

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

      // Update Canoe & Player Rig transforms
      canoe.group.position.set(canoeX, RIVER_WATER_Y, canoeZ);
      canoe.group.rotation.y = canoeYaw;
      canoe.updateRowing(inCanoe ? currentSpeed : 0, elapsed, moveX);

      playerRig.group.position.set(px, inCanoe ? py + 0.08 : py, pz);
      playerRig.group.rotation.y = playerYaw;
      if (playerRig.lanternLight) {
        const lit = lanternRef.current.on && lanternRef.current.oil > 0;
        playerRig.lanternLight.intensity = lit ? 2.4 : 0;
        if (playerRig.lanternFlameMesh) {
          playerRig.lanternFlameMesh.visible = lit;
        }
      }

      const targetAnim: AnimationStateName = !isGrounded
        ? 'jump'
        : inCanoe
        ? 'crouch'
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

      const expr: FacialExpression =
        cobraAI.state === 'atacando' || capatazAI1.state === 'perseguindo' || capatazAI2.state === 'perseguindo'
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

      // Update NPC Animations
      anselmo.updateAnimation(false, elapsed);
      maira.updateAnimation(false, elapsed);
      firmino.updateAnimation(false, elapsed);
      worker1.updateAnimation(false, elapsed, workersFreedRef.current);
      worker2.updateAnimation(false, elapsed, workersFreedRef.current);

      // Update Capatazes AI
      const capInputBase = {
        delta,
        elapsed,
        playerX: px,
        playerZ: pz,
        playerMoving: isMoving,
        playerSprinting: isSprinting,
        playerCrouching: isCrouching,
        lanternOn: lanternRef.current.on && lanternRef.current.oil > 0,
        smokeActive: smokeTimer > 0,
        inCanoe,
        obstacles,
        recentNoise,
      };
      const c1 = capatazAI1.update(capInputBase);
      const c2 = capatazAI2.update(capInputBase);

      capatazRig1.group.position.set(
        capatazAI1.x,
        riverGroundHeightAt(capatazAI1.x, capatazAI1.z),
        capatazAI1.z
      );
      capatazRig1.group.rotation.y = capatazAI1.yaw;
      capatazRig1.updateAnimation(c1.moved, elapsed);

      capatazRig2.group.position.set(
        capatazAI2.x,
        riverGroundHeightAt(capatazAI2.x, capatazAI2.z),
        capatazAI2.z
      );
      capatazRig2.group.rotation.y = capatazAI2.yaw;
      capatazRig2.updateAnimation(c2.moved, elapsed);

      if (c1.spottedPlayer || c2.spottedPlayer) {
        audioEngine.playGuardWhistle(0, Math.min(c1.distanceToPlayer, c2.distanceToPlayer));
      }
      if (c1.attackLanded || c2.attackLanded) {
        const dodged = dodgeTimer > 0;
        const blocked = Boolean(virtualInputRef.current.defending);
        const dmg = dodged ? 0 : blocked ? 4 : 14;
        if (dmg > 0) animController.triggerOneShot('hit');
        callbacksRef.current.onPlayerDamaged(dmg, 'capataz', dodged, blocked);
      }

      // Iara Mystic Barrier stuns pursuing capatazes within range
      if (barrierTimer > 0) {
        [
          { ai: capatazAI1, rig: capatazRig1 },
          { ai: capatazAI2, rig: capatazRig2 },
        ].forEach(({ ai }) => {
          if (Math.hypot(ai.x - px, ai.z - pz) < 3.5 && ai.state !== 'atordoado') {
            ai.stun(6.5);
            callbacksRef.current.onCapatazStunned(ai.id);
          }
        });
      }

      // Update Arrows (Capataz non-lethal stun OR Cobra Grande provocation)
      for (let i = activeArrows.length - 1; i >= 0; i--) {
        const arrow = activeArrows[i];
        arrow.life -= delta;
        if (!arrow.stuck) {
          arrow.vel.y -= 9.5 * delta;
          _arrowNext.copy(arrow.pos).addScaledVector(arrow.vel, delta);
          arrow.mesh.lookAt(_arrowNext);
          arrow.pos.copy(_arrowNext);
          arrow.mesh.position.copy(arrow.pos);

          // Check hit on capatazes
          [capatazAI1, capatazAI2].forEach((cap) => {
            const cy = riverGroundHeightAt(cap.x, cap.z) + 1.05;
            if (Math.hypot(arrow.pos.x - cap.x, arrow.pos.y - cy, arrow.pos.z - cap.z) < 0.95) {
              arrow.stuck = true;
              cap.stun(7.5);
              audioEngine.playArrowImpact('flesh');
              callbacksRef.current.onCapatazStunned(cap.id);
            }
          });

          // Check hit on Cobra Grande
          if (
            !arrow.stuck &&
            Math.hypot(arrow.pos.x - cobraAI.x, arrow.pos.z - cobraAI.z) < 1.8 &&
            arrow.pos.y < 1.8
          ) {
            arrow.stuck = true;
            cobraAI.registerProvocation(35);
            audioEngine.playCobraRumble(0, Math.hypot(px - cobraAI.x, pz - cobraAI.z));
            callbacksRef.current.onCobraProvoked();
          }

          const gAt = riverGroundHeightAt(arrow.pos.x, arrow.pos.z);
          if (arrow.pos.y <= Math.max(RIVER_WATER_Y, gAt)) {
            arrow.stuck = true;
            recentNoise = { x: arrow.pos.x, z: arrow.pos.z, radius: 11, timestamp: elapsed };
            audioEngine.playArrowImpact('wood');
          }
        }
        if (arrow.life <= 0) {
          scene.remove(arrow.mesh);
          activeArrows.splice(i, 1);
        }
      }

      // Update Cobra Grande AI
      const cobraStep = cobraAI.update({
        delta,
        elapsed,
        playerX: px,
        playerZ: pz,
        inCanoe,
        playerSpeed: currentSpeed,
        lanternOn: lanternRef.current.on && lanternRef.current.oil > 0,
        pacified: cobraPacifiedRef.current,
        forcedAwaken: finaleShadowTimer > 0,
      });

      cobraRig.group.position.set(cobraAI.x, RIVER_WATER_Y, cobraAI.z);
      cobraRig.group.rotation.y = cobraAI.yaw;
      cobraRig.updateAnimation(
        cobraAI.state,
        finaleShadowTimer > 0 ? 0.92 : cobraStep.surfaceVisibility,
        elapsed
      );

      if (cobraStep.emerged && !cobraSightedEmitted) {
        cobraSightedEmitted = true;
        audioEngine.playCobraRumble(0, cobraStep.distanceToPlayer);
        callbacksRef.current.onCobraSighted();
      }
      if (cobraStep.attacked) {
        const blocked = Boolean(virtualInputRef.current.defending) || barrierTimer > 0;
        const dmg = blocked ? 6 : 16;
        if (dmg > 0) animController.triggerOneShot('hit');
        callbacksRef.current.onPlayerDamaged(dmg, 'cobra', false, blocked);
      }

      // Vision beam points toward Cobra Grande
      if (visionTimer > 0) {
        visionBeam.visible = true;
        const posAttr = visionBeam.geometry.attributes.position as THREE.BufferAttribute;
        posAttr.setXYZ(0, px, py + 1.15, pz);
        posAttr.setXYZ(1, cobraAI.x, RIVER_WATER_Y + 0.55, cobraAI.z);
        posAttr.needsUpdate = true;
      } else {
        visionBeam.visible = false;
      }

      // Submerged glyph shimmer
      glyphGlows.forEach((g, idx) => {
        g.rotation.z = elapsed * (0.4 + idx * 0.15);
      });

      // Rain animation
      rainPoints.visible = settingsRef.current.rainEnabled;
      if (rainPoints.visible) {
        const rPos = rainGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < rainCount; i++) {
          let ry = rPos.getY(i) - 18 * delta;
          if (ry < 0) ry = 17 + Math.random() * 2;
          rPos.setY(i, ry);
        }
        rPos.needsUpdate = true;
        rainPoints.position.set(px, 0, pz);
      }

      // Nearby Interactive WorldPoint Check
      let nearest: WorldPoint | null = null;
      let nearestDist = Infinity;
      const canDisembarkHere =
        Math.hypot(canoeX + 4.8, canoeZ + 1.2) < 6.5 ||
        canoeX < -2.2 ||
        Math.hypot(canoeX - 13.5, canoeZ + 3.0) < 7.5 ||
        canoeX > 10.5;

      for (const wp of CHAPTER2_WORLD_POINTS) {
        if (!wp.repeatable && interactedRef.current.has(wp.id)) continue;
        if (wp.id === 'canoa_trapiche' && inCanoe && !canDisembarkHere) {
          const ring = markerRings.get(wp.id);
          if (ring) ring.visible = false;
          continue;
        }
        // Canoe point tracks dynamic canoe position!
        const wx = wp.id === 'canoa_trapiche' ? canoeX : wp.position[0];
        const wz = wp.id === 'canoa_trapiche' ? canoeZ : wp.position[1];
        const d = Math.hypot(px - wx, pz - wz);
        const effRadius = wp.id === 'canoa_trapiche' ? 4.4 : wp.radius;
        // When in canoe near another river point (clue/submerged/shrine/water), prioritize that point over canoa_trapiche
        const scoreDist = wp.id === 'canoa_trapiche' && inCanoe ? 99 : d;
        if (d <= effRadius && scoreDist < nearestDist) {
          nearestDist = scoreDist;
          nearest =
            wp.id === 'canoa_trapiche'
              ? {
                  ...wp,
                  actionLabel: inCanoe
                    ? 'Desembarcar na margem'
                    : hasOarRef.current
                    ? 'Embarcar na canoa'
                    : 'Fale com Anselmo para obter o Remo',
                }
              : wp;
        }

        const ring = markerRings.get(wp.id);
        if (ring) {
          ring.visible = wp.repeatable || !interactedRef.current.has(wp.id);
          if (wp.id === 'canoa_trapiche') {
            ring.position.set(canoeX, RIVER_WATER_Y + 0.05, canoeZ);
          }
        }
      }

      if (nearest?.id !== nearbyPointRef.current?.id || nearest?.actionLabel !== nearbyPointRef.current?.actionLabel) {
        nearbyPointRef.current = nearest;
        callbacksRef.current.onNearbyPointChange(nearest);
      }

      // Third-person smooth camera
      const camDist = inCanoe ? 6.8 : virtualInputRef.current.aiming ? 3.5 : 5.4;
      _camGoal.set(
        px - Math.sin(camYaw) * Math.cos(camPitch) * camDist,
        py + 2.2 + Math.sin(camPitch) * camDist,
        pz - Math.cos(camYaw) * Math.cos(camPitch) * camDist
      );
      const minCamY = Math.max(RIVER_WATER_Y + 0.65, riverGroundHeightAt(_camGoal.x, _camGoal.z) + 0.75);
      _camGoal.y = Math.max(minCamY, _camGoal.y);
      camera.position.lerp(_camGoal, 1 - Math.exp(-8 * delta));
      _lookTarget.set(px, py + 1.15, pz);
      camera.lookAt(_lookTarget);

      // Periodic HUD & Threat sync
      hudSyncTimer += delta;
      if (hudSyncTimer >= 0.14) {
        hudSyncTimer = 0;
        callbacksRef.current.onPlayerMove(
          [px, py, pz],
          playerYaw,
          isMoving,
          isSprinting,
          inCanoe,
          [canoeX, canoeZ]
        );
        callbacksRef.current.onCharacterExpressionChange?.(expr, targetAnim);

        const capatazChasing =
          capatazAI1.state === 'perseguindo' || capatazAI2.state === 'perseguindo';
        const capatazAlert =
          capatazAI1.state === 'alerta' || capatazAI2.state === 'alerta';

        let dangerLevel: DangerLevel = 'seguro';
        let sourceLabel = 'Rio das Almas';
        if (capatazChasing || cobraAI.state === 'atacando') {
          dangerLevel = 'perseguicao';
          sourceLabel = cobraAI.state === 'atacando' ? 'Cobra Grande' : 'Capataz em Perseguição';
        } else if (cobraAI.state === 'agitada' || capatazAlert) {
          dangerLevel = 'perigo';
          sourceLabel = cobraAI.state === 'agitada' ? 'Águas Agitadas' : 'Capataz em Alerta';
        } else if (cobraAI.state === 'observando' || cobraAI.state === 'emergindo') {
          dangerLevel = 'alerta';
          sourceLabel = 'Cobra Grande Observando';
        } else if (cobraAI.state === 'apaziguada') {
          dangerLevel = 'seguro';
          sourceLabel = 'Águas Apaziguadas';
        }

        callbacksRef.current.onThreatUpdate({
          state: cobraAI.state,
          dangerLevel,
          distance: Math.round(cobraStep.distanceToPlayer),
          showDistance: visionTimer > 0 || cobraAI.state === 'agitada' || cobraAI.state === 'atacando',
          angleRad: Math.atan2(cobraAI.x - px, cobraAI.z - pz) - camYaw,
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
      textures.dispose();
      envTarget.dispose();
      terrainGeo.dispose();
      terrainMat.dispose();
      waterGeo.dispose();
      waterMat.dispose();
      rainGeo.dispose();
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
