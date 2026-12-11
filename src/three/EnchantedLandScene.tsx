import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { audioEngine } from '../audio/ambientAudio';
import { CHAPTER5_WORLD_POINTS } from '../data/chapter5Data';
import {
  AnimationStateName,
  Chapter5Progress,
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
  buildAncientGuardianModel,
  buildAncientRecordsPickup,
  buildAncientRuins,
  buildAruaCharacter,
  buildCaveEscapePier,
  buildCavernStructure,
  buildEnchantedBeacon,
  buildEnchantedWaterfall,
  buildForestShadowModel,
  buildMemoryStoneMonolith,
  buildNaturalRootBridge,
  buildStoneGuardianModel,
  buildWaterSpiritModel,
  caveEscapeDockSurfaceAt,
  ENCHANTED_WATER_Y,
  enchantedGroundHeightAt,
  isInCaveZone,
  naturalBridgeSurfaceAt,
} from './chapter5Models';
import {
  buildArrowMesh,
  buildGiantTree,
  buildMysticBarrier,
  buildPassageGateway,
  buildSmokeCloud,
} from './models';
import { buildCanoeModel, buildNpcHumanoid, buildWoodenPier } from './riverModels';
import { createProceduralTextures } from './textures';

export interface EnchantedSceneBridge extends SceneControlBridge {
  toggleSubBoat: () => boolean;
}

interface ActiveArrow {
  mesh: THREE.Group;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  stuck: boolean;
}

interface EnchantedLandSceneProps {
  characterId: CharacterId;
  initialPosition: [number, number, number];
  initialYaw: number;
  chapter5Progress: Chapter5Progress;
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
  bridgeRef: React.MutableRefObject<EnchantedSceneBridge | null>;
  onPlayerMove: (
    pos: [number, number, number],
    yaw: number,
    isMoving: boolean,
    isSprinting: boolean,
    inSubBoat: boolean,
    subBoatPos: [number, number]
  ) => void;
  onSubBoatStateChange: (inSubBoat: boolean, subBoatPos: [number, number]) => void;
  onNearbyPointChange: (point: WorldPoint | null) => void;
  onInteractRequest: (point: WorldPoint) => void;
  onArrowFired: () => void;
  onStoneGuardianPulse: (damage: number, dodged: boolean, blocked: boolean) => void;
  onShadowObserved: (shadowId: string) => void;
  onMemoryCrystalHit?: (stoneId: string) => void;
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
const _viewDir = new THREE.Vector3();
const _toShadow = new THREE.Vector3();

export const EnchantedLandScene: React.FC<EnchantedLandSceneProps> = ({
  characterId,
  initialPosition,
  initialYaw,
  chapter5Progress,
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
  onSubBoatStateChange,
  onNearbyPointChange,
  onInteractRequest,
  onArrowFired,
  onStoneGuardianPulse,
  onShadowObserved,
  onMemoryCrystalHit,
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
  const progressRef = useRef(chapter5Progress);
  progressRef.current = chapter5Progress;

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
    onSubBoatStateChange,
    onNearbyPointChange,
    onInteractRequest,
    onArrowFired,
    onStoneGuardianPulse,
    onShadowObserved,
    onMemoryCrystalHit,
    onThreatUpdate,
    onAimStateChange,
    onCharacterExpressionChange,
  });
  callbacksRef.current = {
    onPlayerMove,
    onSubBoatStateChange,
    onNearbyPointChange,
    onInteractRequest,
    onArrowFired,
    onStoneGuardianPulse,
    onShadowObserved,
    onMemoryCrystalHit,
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
      setWebglError('Não foi possível inicializar o cenário 3D da Terra dos Encantados.');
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

    const outdoorBg = new THREE.Color(0x0b1a1c);
    const caveBg = new THREE.Color(0x050b10);
    const scene = new THREE.Scene();
    scene.background = outdoorBg.clone();
    const fog = new THREE.FogExp2(0x0b1a1c, 0.024 * settingsRef.current.fogDensity);
    scene.fog = fog;

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.36;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(54, initialW / initialH, 0.25, 160);
    const textures = createProceduralTextures(renderer.capabilities.getMaxAnisotropy());

    // Dynamic Lighting
    const hemiLight = new THREE.HemisphereLight(0x6ad6d8, 0x16241b, 0.88);
    scene.add(hemiLight);

    const moonLight = new THREE.DirectionalLight(0xaef2ea, 1.45);
    moonLight.position.set(-16, 28, 18);
    moonLight.castShadow = !isSoftwareGl;
    moonLight.shadow.mapSize.width = 1024;
    moonLight.shadow.mapSize.height = 1024;
    moonLight.shadow.camera.near = 2;
    moonLight.shadow.camera.far = 90;
    const d = 32;
    moonLight.shadow.camera.left = -d;
    moonLight.shadow.camera.right = d;
    moonLight.shadow.camera.top = d;
    moonLight.shadow.camera.bottom = -d;
    moonLight.shadow.bias = -0.0005;
    scene.add(moonLight);

    // Terrain Mesh (62 x 58)
    const terrainGeo = new THREE.PlaneGeometry(62, 58, 76, 72);
    terrainGeo.rotateX(-Math.PI / 2);
    const tPos = terrainGeo.attributes.position;
    const tColors = new Float32Array(tPos.count * 3);
    for (let i = 0; i < tPos.count; i++) {
      const vx = tPos.getX(i);
      const vz = tPos.getZ(i);
      const vy = enchantedGroundHeightAt(vx, vz);
      tPos.setY(i, vy);
      if (vy < -0.15) {
        tColors[i * 3] = 0.14;
        tColors[i * 3 + 1] = 0.29;
        tColors[i * 3 + 2] = 0.34;
      } else if (isInCaveZone(vx, vz)) {
        tColors[i * 3] = 0.24;
        tColors[i * 3 + 1] = 0.29;
        tColors[i * 3 + 2] = 0.33;
      } else if (vy > 1.2) {
        tColors[i * 3] = 0.34;
        tColors[i * 3 + 1] = 0.39;
        tColors[i * 3 + 2] = 0.36;
      } else {
        tColors[i * 3] = 0.19;
        tColors[i * 3 + 1] = 0.35;
        tColors[i * 3 + 2] = 0.29;
      }
    }
    terrainGeo.setAttribute('color', new THREE.BufferAttribute(tColors, 3));
    terrainGeo.computeVertexNormals();
    const terrainMesh = new THREE.Mesh(
      terrainGeo,
      new THREE.MeshStandardMaterial({
        map: textures.groundMap,
        vertexColors: true,
        roughness: 0.9,
      })
    );
    terrainMesh.receiveShadow = true;
    scene.add(terrainMesh);

    // Glowing Enchanted Water Plane
    const waterGeo = new THREE.PlaneGeometry(62, 58, 44, 40);
    waterGeo.rotateX(-Math.PI / 2);
    const wPosAttr = waterGeo.attributes.position;
    const waterBaseY = new Float32Array(wPosAttr.count);
    for (let i = 0; i < wPosAttr.count; i++) {
      waterBaseY[i] = ENCHANTED_WATER_Y;
    }
    const waterMat = new THREE.MeshPhysicalMaterial({
      map: textures.waterMap,
      color: 0x268291,
      emissive: 0x0b3a47,
      emissiveIntensity: 0.65,
      roughness: 0.12,
      metalness: 0.22,
      clearcoat: 0.9,
      transparent: true,
      opacity: 0.88,
    });
    const waterMesh = new THREE.Mesh(waterGeo, waterMat);
    waterMesh.position.y = ENCHANTED_WATER_Y;
    scene.add(waterMesh);

    // Major Architectural & Natural Features
    const rootBridge = buildNaturalRootBridge(textures);
    scene.add(rootBridge);

    const waterfall = buildEnchantedWaterfall(textures);
    waterfall.group.position.set(4.0, 0, 22.0);
    waterfall.group.rotation.y = Math.PI;
    scene.add(waterfall.group);

    const cavern = buildCavernStructure(textures);
    scene.add(cavern);

    const ancientRuins = buildAncientRuins(textures);
    ancientRuins.position.set(9.5, enchantedGroundHeightAt(9.5, 1.5) - 0.1, 1.5);
    scene.add(ancientRuins);

    // West Boat Landing Pier (-22, 12)
    const landingPier = buildWoodenPier(textures);
    landingPier.position.set(-22.2, 0.12, 12.0);
    landingPier.rotation.y = Math.PI * 0.2;
    scene.add(landingPier);

    // Swaying Ancient Rainforest Giant Trees (outside cave)
    const swayingTrees: THREE.Group[] = [];
    const obstacles: { x: number; z: number; r: number }[] = [];
    const giantTreeSpots: [number, number, number][] = [
      [-23.5, 4.0, 1.15],
      [-21.0, -5.5, 1.25],
      [-18.0, 18.0, 1.1],
      [-12.5, 15.5, 1.05],
      [-11.0, -1.0, 1.0],
      [-2.5, 18.5, 1.15],
      [11.5, 11.0, 1.1],
      [21.0, 15.0, 1.2],
      [22.5, -2.5, 1.15],
      [-24.5, -15.5, 1.25],
    ];
    giantTreeSpots.forEach(([tx, tz, sc]) => {
      const t = buildGiantTree(textures, { scale: sc, seed: Math.round(tx + tz) });
      t.position.set(tx, enchantedGroundHeightAt(tx, tz) - 0.2, tz);
      scene.add(t);
      swayingTrees.push(t);
      obstacles.push({ x: tx, z: tz, r: 1.45 * sc });
    });

    // Instanced Bioluminescent Mushrooms / Flora Clusters
    const floraGeo = new THREE.SphereGeometry(0.24, 8, 8);
    const floraMat = new THREE.MeshStandardMaterial({
      color: 0x62f5d8,
      emissive: 0x26b599,
      emissiveIntensity: 1.75,
      roughness: 0.3,
    });
    const floraSpots: [number, number][] = [
      [-20.5, 10.5],
      [-16.2, 8.2],
      [-13.5, 4.0],
      [-6.0, 8.2],
      [2.5, 12.8],
      [7.8, 3.2],
      [13.5, 14.5],
      [17.5, 6.2],
      [-16.5, -11.5],
      [-8.5, -6.5],
      [-4.2, -11.5],
      [7.5, -16.2],
      [15.5, -12.5],
      [19.5, -16.0],
    ];
    const floraMesh = new THREE.InstancedMesh(floraGeo, floraMat, floraSpots.length * 2);
    floraSpots.forEach(([fx, fz], idx) => {
      for (let k = 0; k < 2; k++) {
        const px = fx + (k === 0 ? -0.35 : 0.42);
        const pz = fz + (k === 0 ? 0.25 : -0.3);
        const py = Math.max(0.1, enchantedGroundHeightAt(px, pz)) + 0.18;
        _dummy.position.set(px, py, pz);
        _dummy.scale.setScalar(0.75 + k * 0.4);
        _dummy.updateMatrix();
        floraMesh.setMatrixAt(idx * 2 + k, _dummy.matrix);
      }
    });
    floraMesh.instanceMatrix.needsUpdate = true;
    scene.add(floraMesh);

    // 3 Memory Stones Monoliths
    const stone1 = buildMemoryStoneMonolith(textures);
    stone1.group.position.set(4.0, enchantedGroundHeightAt(4.0, 14.5), 14.5);
    const stone2 = buildMemoryStoneMonolith(textures);
    stone2.group.position.set(9.5, enchantedGroundHeightAt(9.5, 1.5) + 0.35, 1.5);
    const stone3 = buildMemoryStoneMonolith(textures);
    stone3.group.position.set(15.5, enchantedGroundHeightAt(15.5, 16.5), 16.5);
    scene.add(stone1.group, stone2.group, stone3.group);

    // NPCs: Aruã (-9.5, 3.5) & Maíra (-4.0, 9.5)
    const aruaRig = buildAruaCharacter();
    aruaRig.group.position.set(-9.5, enchantedGroundHeightAt(-9.5, 3.5), 3.5);
    aruaRig.group.rotation.y = -Math.PI * 0.4;
    scene.add(aruaRig.group);

    const mairaRig = buildNpcHumanoid('maira');
    mairaRig.group.position.set(-4.0, enchantedGroundHeightAt(-4.0, 9.5), 9.5);
    mairaRig.group.rotation.y = -Math.PI * 0.65;
    scene.add(mairaRig.group);

    // Subterranean Small Boat moored inside cave (-6.5, -13.5)
    let inSubBoat = progressRef.current.inSubBoat;
    let subBoatX = progressRef.current.subBoatPosition[0] || -6.5;
    let subBoatZ = progressRef.current.subBoatPosition[1] || -13.5;
    let subBoatYaw = Math.PI * 0.5;
    const subBoat = buildCanoeModel(textures);
    subBoat.group.scale.setScalar(0.92);
    subBoat.group.position.set(subBoatX, ENCHANTED_WATER_Y, subBoatZ);
    subBoat.group.rotation.y = subBoatYaw;
    scene.add(subBoat.group);

    // Subterranean Escape Boat at eastern cave outlet (19.5, -17.5) & Walkable Illuminated Cave Pier
    const caveEscapePier = buildCaveEscapePier(textures);
    scene.add(caveEscapePier);

    const recordsPickup = buildAncientRecordsPickup();
    recordsPickup.group.position.set(
      16.5,
      caveEscapeDockSurfaceAt(16.5, -13.2) ?? enchantedGroundHeightAt(16.5, -13.2),
      -13.2
    );
    scene.add(recordsPickup.group);

    const escapeBoat = buildCanoeModel(textures);
    escapeBoat.group.scale.setScalar(1.22);
    escapeBoat.group.position.set(19.5, ENCHANTED_WATER_Y + 0.05, -17.5);
    escapeBoat.group.rotation.y = Math.PI * 0.5;
    const escapeBoatBeacon = buildEnchantedBeacon(0x62f2c8, 1.95);
    escapeBoatBeacon.beaconGroup.scale.setScalar(0.78);
    escapeBoat.group.add(escapeBoatBeacon.group);
    scene.add(escapeBoat.group);

    // Physical Passage Gateways: West Return to Ch4 (-25.0, 13.5) & East Último Encante (23.8, 4.0)
    const westGateway = buildPassageGateway(textures, 'wood_trail');
    westGateway.position.set(-25.0, enchantedGroundHeightAt(-25.0, 13.5), 13.5);
    westGateway.rotation.y = Math.PI * 0.5;
    scene.add(westGateway);

    const eastGateway = buildPassageGateway(textures, 'stone_arch');
    eastGateway.position.set(23.8, enchantedGroundHeightAt(23.8, 4.0), 4.0);
    eastGateway.rotation.y = -Math.PI * 0.5;
    const eastGatewayBeacon = buildEnchantedBeacon(0x62d6f0, 3.85);
    eastGatewayBeacon.beaconGroup.scale.setScalar(0.75);
    eastGateway.add(eastGatewayBeacon.group);
    scene.add(eastGateway);

    // Interactive Location Glow Rings
    const markerGeo = new THREE.RingGeometry(0.62, 0.82, 24);
    const markerRings = new Map<string, THREE.Mesh>();
    CHAPTER5_WORLD_POINTS.forEach((wp) => {
      const col =
        wp.category === 'npc'
          ? 0x5ea87b
          : wp.category === 'canoe'
          ? 0x62f2c8
          : wp.category === 'passage'
          ? 0x62d6f0
          : wp.category === 'shrine'
          ? 0x6ce8ff
          : 0xffcf63;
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
      const wx = wp.position[0];
      const wz = wp.position[1];
      const gy =
        naturalBridgeSurfaceAt(wx, wz) ??
        caveEscapeDockSurfaceAt(wx, wz) ??
        Math.max(ENCHANTED_WATER_Y + 0.14, enchantedGroundHeightAt(wx, wz) + 0.09);
      ring.position.set(wx, gy, wz);
      scene.add(ring);
      markerRings.set(wp.id, ring);
    });

    // 4 Supernatural Entities:
    // 1) Guardiões das Pedras (2)
    const stoneGuard1 = buildStoneGuardianModel(textures);
    stoneGuard1.group.position.set(5.4, enchantedGroundHeightAt(5.4, 13.0), 13.0);
    const stoneGuard2 = buildStoneGuardianModel(textures);
    stoneGuard2.group.position.set(11.4, enchantedGroundHeightAt(11.4, 2.2), 2.2);
    scene.add(stoneGuard1.group, stoneGuard2.group);

    // 2) Espíritos das Águas (2)
    const waterSpirit1 = buildWaterSpiritModel();
    waterSpirit1.group.position.set(4.0, 0.25, 16.5);
    const waterSpirit2 = buildWaterSpiritModel();
    waterSpirit2.group.position.set(2.0, 0.25, -15.5);
    scene.add(waterSpirit1.group, waterSpirit2.group);

    // 3) Sombras da Floresta (2)
    const shadow1 = buildForestShadowModel();
    shadow1.group.position.set(-14.5, enchantedGroundHeightAt(-14.5, 2.5), 2.5);
    const shadow2 = buildForestShadowModel();
    shadow2.group.position.set(1.5, enchantedGroundHeightAt(1.5, -1.5), -1.5);
    scene.add(shadow1.group, shadow2.group);
    const shadowObservedSet = new Set<string>();
    let shadow1Alpha = 1;
    let shadow2Alpha = 1;

    // 4) O Guardião Antigo (18.5, 4.0)
    const ancientGuardian = buildAncientGuardianModel(textures);
    const guardianInitZ = progressRef.current.ancientGuardianResolved ? 1.7 : 4.0;
    ancientGuardian.group.position.set(18.5, enchantedGroundHeightAt(18.5, guardianInitZ), guardianInitZ);
    ancientGuardian.group.rotation.y = progressRef.current.ancientGuardianResolved ? 0 : -Math.PI * 0.5;
    scene.add(ancientGuardian.group);

    // Bioluminescent Spores Particle Field
    const sporeCount = 120;
    const sporePos = new Float32Array(sporeCount * 3);
    for (let i = 0; i < sporeCount; i++) {
      sporePos[i * 3] = (Math.random() - 0.5) * 52;
      sporePos[i * 3 + 1] = 0.6 + Math.random() * 4.5;
      sporePos[i * 3 + 2] = (Math.random() - 0.5) * 46;
    }
    const sporeGeo = new THREE.BufferGeometry();
    sporeGeo.setAttribute('position', new THREE.BufferAttribute(sporePos, 3));
    const sporeMat = new THREE.PointsMaterial({
      color: 0x7effe6,
      size: 0.13,
      transparent: true,
      opacity: 0.78,
    });
    const spores = new THREE.Points(sporeGeo, sporeMat);
    scene.add(spores);

    // Player Character Rig
    const playerRig = buildSkeletalCharacterRig(characterId, textures);
    const animController = new CharacterAnimationController(
      playerRig.skeletonRoot,
      characterId === 'taina'
    );
    scene.add(playerRig.group);

    const smokeCloud = buildSmokeCloud(textures);
    smokeCloud.visible = false;
    scene.add(smokeCloud);

    const barrierMesh = buildMysticBarrier();
    barrierMesh.visible = false;
    scene.add(barrierMesh);

    const activeArrows: ActiveArrow[] = [];
    let px = initialPosition[0];
    let py = initialPosition[1];
    let pz = initialPosition[2];
    let playerYaw = initialYaw;
    let camYaw = initialYaw + Math.PI;
    let camPitch = 0.25;
    let jumpVelY = 0;
    let isGrounded = true;
    let dodgeTimer = 0;
    let smokeTimer = 0;
    let barrierTimer = 0;
    let visionTimer = 0;
    let footstepTimer = 0;
    let paddleTimer = 0;
    let guardianPulseCooldown = 0;
    let spiritTouchCooldown = 0;
    let elapsed = 0;
    let telemetryTimer = 0;

    const tryToggleSubBoat = (): boolean => {
      if (inSubBoat) {
        // Disembark if near cave pier (-6.5, -11.8), central islet (7.5, -16.8), or east shelf (16.5, -13.2)
        const nearPier = Math.hypot(subBoatX + 6.5, subBoatZ + 11.8) < 4.5;
        const nearIslet = Math.hypot(subBoatX - 7.5, subBoatZ + 16.8) < 4.0;
        const nearEast = Math.hypot(subBoatX - 16.8, subBoatZ + 13.0) < 4.8;
        if (nearPier) {
          inSubBoat = false;
          px = -6.5;
          pz = -11.2;
        } else if (nearIslet) {
          inSubBoat = false;
          px = 7.5;
          pz = -16.5;
        } else if (nearEast) {
          inSubBoat = false;
          px = 16.5;
          pz = -12.8;
        } else {
          return false;
        }
        py = enchantedGroundHeightAt(px, pz);
        callbacksRef.current.onSubBoatStateChange(false, [subBoatX, subBoatZ]);
        audioEngine.playPaddleSplash();
        return true;
      } else {
        if (Math.hypot(px - subBoatX, pz - subBoatZ) < 4.5) {
          inSubBoat = true;
          px = subBoatX;
          pz = subBoatZ;
          py = ENCHANTED_WATER_Y + 0.34;
          callbacksRef.current.onSubBoatStateChange(true, [subBoatX, subBoatZ]);
          audioEngine.playPaddleSplash();
          return true;
        }
        return false;
      }
    };

    const fireArrowFromPlayer = (): boolean => {
      if (characterId !== 'taina' || arrowCountRef.current <= 0) return false;
      const arrow = buildArrowMesh();
      camera.getWorldDirection(_aimDir);
      _aimDir.y += 0.08;
      _aimDir.normalize();
      arrow.position.set(px, py + 1.32, pz).addScaledVector(_aimDir, 0.7);
      scene.add(arrow);
      activeArrows.push({
        mesh: arrow,
        pos: arrow.position.clone(),
        vel: _aimDir.clone().multiplyScalar(25),
        life: 3.5,
        stuck: false,
      });
      animController.triggerOneShot('bow_shoot');
      audioEngine.playBowShot();
      callbacksRef.current.onArrowFired();
      return true;
    };

    bridgeRef.current = {
      toggleSubBoat: tryToggleSubBoat,
      fireArrow: fireArrowFromPlayer,
      triggerDodge: () => {
        if (inSubBoat || dodgeTimer > 0) return false;
        dodgeTimer = 0.36;
        animController.triggerOneShot('dodge');
        audioEngine.playDodge();
        return true;
      },
      triggerJump: () => {
        if (inSubBoat || !isGrounded) return false;
        jumpVelY = 6.5;
        isGrounded = false;
        animController.triggerOneShot('jump');
        return true;
      },
      triggerSkill: () => {
        animController.triggerOneShot('skill');
        audioEngine.playRitualSound('vision');
      },
      activateSmoke: () => {
        smokeTimer = 8.0;
        animController.triggerOneShot('skill');
        audioEngine.playRitualSound('smoke');
      },
      activateBarrier: () => {
        barrierTimer = 6.5;
        animController.triggerOneShot('skill');
        audioEngine.playRitualSound('barrier');
      },
      activateVision: () => {
        visionTimer = 10.0;
        animController.triggerOneShot('skill');
        audioEngine.playRitualSound('vision');
      },
      triggerVictory: () => {
        animController.triggerOneShot('victory');
      },
      awakenMapinguari: () => {
        // Not used in Ch5
      },
    };

    // Input handlers
    const keys = new Set<string>();
    let pointerDragging = false;
    let lastPtrX = 0;
    let lastPtrY = 0;

    const onKeyDown = (e: KeyboardEvent) => {
      if (pausedRef.current) return;
      if (e.repeat) return;
      keys.add(e.code);
      if (e.code === 'Space' && isGrounded && !inSubBoat) {
        e.preventDefault();
        jumpVelY = 6.5;
        isGrounded = false;
        animController.triggerOneShot('jump');
      } else if (e.code === 'KeyE') {
        if (inSubBoat) {
          if (nearbyPointRef.current && nearbyPointRef.current.id !== 'c5_barco_subterraneo') {
            callbacksRef.current.onInteractRequest(nearbyPointRef.current);
            return;
          }
          tryToggleSubBoat();
        } else if (nearbyPointRef.current) {
          if (nearbyPointRef.current.id === 'c5_barco_subterraneo') {
            tryToggleSubBoat();
          } else {
            callbacksRef.current.onInteractRequest(nearbyPointRef.current);
          }
        }
      } else if (e.code === 'KeyF' && characterId === 'taina') {
        fireArrowFromPlayer();
      } else if (e.code === 'KeyV' && characterId === 'taina') {
        const nextAim = !virtualInputRef.current.aiming;
        virtualInputRef.current.aiming = nextAim;
        callbacksRef.current.onAimStateChange(nextAim);
      } else if (e.code === 'KeyC' && characterId === 'taina') {
        bridgeRef.current?.triggerDodge();
      } else if (e.code === 'KeyB' && characterId === 'taina') {
        virtualInputRef.current.defending = true;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.code);
      if (e.code === 'KeyB' && characterId === 'taina') {
        virtualInputRef.current.defending = false;
      }
    };

    const onWindowBlur = () => {
      keys.clear();
      pointerDragging = false;
      virtualInputRef.current.defending = false;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (pausedRef.current) return;
      if (e.button === 2 && characterId === 'taina') {
        virtualInputRef.current.aiming = true;
        callbacksRef.current.onAimStateChange(true);
      } else if (e.button === 0 && virtualInputRef.current.aiming && characterId === 'taina') {
        fireArrowFromPlayer();
      } else {
        pointerDragging = true;
        lastPtrX = e.clientX;
        lastPtrY = e.clientY;
      }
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

      // Cave vs Outdoor Atmosphere Transition
      const inCave = isInCaveZone(px, pz);
      (scene.background as THREE.Color).lerp(inCave ? caveBg : outdoorBg, delta * 2.5);
      fog.color.copy(scene.background as THREE.Color);
      fog.density = (inCave ? 0.036 : 0.022) * settingsRef.current.fogDensity;
      moonLight.intensity = THREE.MathUtils.lerp(moonLight.intensity, inCave ? 0.25 : 1.45, delta * 2.5);
      hemiLight.intensity = THREE.MathUtils.lerp(hemiLight.intensity, inCave ? 0.42 : 0.9, delta * 2.5);

      // Gentle Windless Sway of Ancient Trees & Waterfall Animation
      for (let i = 0; i < swayingTrees.length; i++) {
        swayingTrees[i].rotation.z = Math.sin(elapsed * 0.7 + i * 1.1) * 0.018;
      }
      waterfall.update(elapsed);

      // Animate Glowing Water Ripples
      const wPos = waterGeo.attributes.position;
      for (let i = 0; i < wPos.count; i++) {
        const wx = wPos.getX(i);
        const wz = wPos.getZ(i);
        wPos.setY(
          i,
          waterBaseY[i] +
            Math.sin(wx * 0.5 + elapsed * 1.8) * 0.035 +
            Math.cos(wz * 0.45 + elapsed * 1.5) * 0.03
        );
      }
      wPos.needsUpdate = true;

      // Animate Spores
      const spAttr = sporeGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < sporeCount; i++) {
        const baseY = spAttr.getY(i);
        spAttr.setY(i, baseY + Math.sin(elapsed * 1.2 + i) * 0.005);
      }
      spAttr.needsUpdate = true;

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

      const isCrouching =
        !inSubBoat && (keys.has('KeyZ') || Boolean(virtualInputRef.current.crouching));
      const isSprinting =
        (keys.has('ShiftLeft') || keys.has('ShiftRight') || virtualInputRef.current.sprinting) &&
        !isCrouching &&
        vitalsRef.current.staminaRatio > 0.08;
      const isMoving = inputLen > 0.08;
      let currentSpeed = 0;

      if (virtualInputRef.current.jumpRequested && isGrounded && !inSubBoat) {
        virtualInputRef.current.jumpRequested = false;
        jumpVelY = 6.5;
        isGrounded = false;
        animController.triggerOneShot('jump');
      }

      if (isMoving || dodgeTimer > 0) {
        const fwdX = Math.sin(camYaw);
        const fwdZ = Math.cos(camYaw);
        const rightX = -fwdZ;
        const rightZ = fwdX;
        _moveVec.set(fwdX * moveY + rightX * moveX, 0, fwdZ * moveY + rightZ * moveX);
        if (_moveVec.lengthSq() > 0.0001) _moveVec.normalize();

        if (inSubBoat) {
          currentSpeed = isSprinting ? 6.2 : 4.1;
          const nextX = Math.max(-10.8, Math.min(21.0, subBoatX + _moveVec.x * currentSpeed * delta));
          const nextZ = Math.max(-19.5, Math.min(-10.8, subBoatZ + _moveVec.z * currentSpeed * delta));
          if (
            enchantedGroundHeightAt(nextX, nextZ) < 0.25 &&
            caveEscapeDockSurfaceAt(nextX, nextZ) === null
          ) {
            subBoatX = nextX;
            subBoatZ = nextZ;
          }
          px = subBoatX;
          pz = subBoatZ;
          py = ENCHANTED_WATER_Y + 0.32;
          const targetYaw = Math.atan2(_moveVec.x, _moveVec.z);
          let diff = targetYaw - subBoatYaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          subBoatYaw += diff * (1 - Math.exp(-5 * delta));
          playerYaw = subBoatYaw;

          paddleTimer -= delta;
          if (paddleTimer <= 0) {
            audioEngine.playPaddleSplash();
            paddleTimer = isSprinting ? 0.5 : 0.8;
          }
        } else {
          const mult = dodgeTimer > 0 ? 1.85 : isCrouching ? 0.58 : isSprinting ? 1.45 : 1.0;
          currentSpeed = moveSpeed * mult;
          let nextX = Math.max(-27.0, Math.min(26.5, px + _moveVec.x * currentSpeed * delta));
          let nextZ = Math.max(-22.0, Math.min(22.0, pz + _moveVec.z * currentSpeed * delta));

          for (let i = 0; i < obstacles.length; i++) {
            const o = obstacles[i];
            const ox = nextX - o.x;
            const oz = nextZ - o.z;
            const od = Math.hypot(ox, oz);
            if (od < o.r && od > 0.001) {
              nextX = o.x + (ox / od) * o.r;
              nextZ = o.z + (oz / od) * o.r;
            }
          }

          // Block East cave wall except narrow Passagem Estreita (x in [-10.2, -5.8])
          if (
            nextX > -4.5 &&
            nextX < 23.0 &&
            Math.abs(nextZ + 7.2) < 1.25 &&
            Math.abs(pz + 7.2) >= 1.2
          ) {
            nextZ = pz > -7.2 ? -5.8 : -8.6;
          }

          const bridgeY = naturalBridgeSurfaceAt(nextX, nextZ);
          const dockY = caveEscapeDockSurfaceAt(nextX, nextZ);
          const gY = enchantedGroundHeightAt(nextX, nextZ);
          if (bridgeY !== null || dockY !== null || gY > -0.35) {
            px = nextX;
            pz = nextZ;
          }

          const targetYaw = Math.atan2(_moveVec.x, _moveVec.z);
          let diff = targetYaw - playerYaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          playerYaw += diff * (1 - Math.exp(-10 * delta));

          footstepTimer -= delta;
          if (footstepTimer <= 0 && isGrounded) {
            audioEngine.playFootstep(gY < 0.05 && bridgeY === null && dockY === null);
            footstepTimer = isSprinting ? 0.34 : 0.52;
          }
        }
      }

      if (!inSubBoat) {
        const bridgeY = naturalBridgeSurfaceAt(px, pz);
        const dockY = caveEscapeDockSurfaceAt(px, pz);
        const groundY = bridgeY ?? dockY ?? Math.max(-0.32, enchantedGroundHeightAt(px, pz));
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
      guardianPulseCooldown = Math.max(0, guardianPulseCooldown - delta);
      spiritTouchCooldown = Math.max(0, spiritTouchCooldown - delta);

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

      // Subterranean Boat & Player Rig Transforms
      subBoat.group.position.set(subBoatX, ENCHANTED_WATER_Y, subBoatZ);
      subBoat.group.rotation.y = subBoatYaw;
      subBoat.updateRowing(inSubBoat ? currentSpeed : 0, elapsed, moveX);

      playerRig.group.position.set(px, inSubBoat ? py + 0.06 : py, pz);
      playerRig.group.rotation.y = playerYaw;
      const lit = lanternRef.current.on && lanternRef.current.oil > 0;
      if (playerRig.lanternLight) {
        playerRig.lanternLight.intensity = lit ? (inCave ? 3.2 : 2.5) : 0;
        if (playerRig.lanternFlameMesh) {
          playerRig.lanternFlameMesh.visible = lit;
        }
      }

      // Update Memory Stones & Guardians
      const m1Done = interactedRef.current.has('c5_pedra_memoria_1');
      const m2Done = interactedRef.current.has('c5_pedra_memoria_2');
      const m3Done = interactedRef.current.has('c5_pedra_memoria_3');
      stone1.update(elapsed, m1Done);
      stone2.update(elapsed, m2Done);
      stone3.update(elapsed, m3Done);

      const dG1 = Math.hypot(px - 5.4, pz - 13.0);
      const dG2 = Math.hypot(px - 11.4, pz - 2.2);
      const g1Mode = m1Done
        ? 'harmonizado'
        : dG1 < 4.5 && isSprinting && !lit && smokeTimer <= 0
        ? 'alerta'
        : 'vigilante';
      const g2Mode = m2Done
        ? 'harmonizado'
        : dG2 < 4.5 && isSprinting && !lit && smokeTimer <= 0
        ? 'alerta'
        : 'vigilante';
      stoneGuard1.update(elapsed, g1Mode);
      stoneGuard2.update(elapsed, g2Mode);

      if ((g1Mode === 'alerta' || g2Mode === 'alerta') && guardianPulseCooldown <= 0) {
        guardianPulseCooldown = 3.2;
        const dodged = dodgeTimer > 0;
        const blocked = Boolean(virtualInputRef.current.defending) || barrierTimer > 0;
        const dmg = dodged ? 0 : blocked ? 3 : 9;
        if (dmg > 0) animController.triggerOneShot('hit');
        callbacksRef.current.onStoneGuardianPulse(dmg, dodged, blocked);
      }

      // 2) Espíritos das Águas gliding in Lagoon & Subterranean River
      const ws1x = 4.0 + Math.cos(elapsed * 0.75) * 2.8;
      const ws1z = 17.5 + Math.sin(elapsed * 0.75) * 2.1;
      waterSpirit1.group.position.set(ws1x, 0.28, ws1z);
      waterSpirit1.update(elapsed);

      const ws2x = 3.5 + Math.sin(elapsed * 0.52) * 8.5;
      const ws2z = -15.6 + Math.cos(elapsed * 0.9) * 1.4;
      waterSpirit2.group.position.set(ws2x, 0.28, ws2z);
      waterSpirit2.update(elapsed);

      const dWs2 = Math.hypot(px - ws2x, pz - ws2z);
      if (dWs2 < 1.9 && spiritTouchCooldown <= 0 && !lit && smokeTimer <= 0) {
        spiritTouchCooldown = 4.0;
        callbacksRef.current.onStoneGuardianPulse(6, false, barrierTimer > 0);
      }

      // 3) Sombras da Floresta vanish when directly observed + illuminated
      camera.getWorldDirection(_viewDir);
      _viewDir.y = 0;
      _viewDir.normalize();

      const updateShadow = (
        id: string,
        rig: ReturnType<typeof buildForestShadowModel>,
        alphaVal: number
      ): number => {
        _toShadow.set(rig.group.position.x - px, 0, rig.group.position.z - pz);
        const dist = _toShadow.length();
        let nextAlpha = alphaVal;
        if (dist < 14.5 && dist > 0.2) {
          _toShadow.divideScalar(dist);
          const facing = _viewDir.dot(_toShadow);
          if (facing > 0.62 && (lit || visionTimer > 0)) {
            nextAlpha = Math.max(0, alphaVal - delta * 1.4);
            if (nextAlpha <= 0.12 && !shadowObservedSet.has(id)) {
              shadowObservedSet.add(id);
              callbacksRef.current.onShadowObserved(id);
            }
          } else {
            nextAlpha = Math.min(1, alphaVal + delta * 0.35);
          }
        } else if (dist >= 16) {
          nextAlpha = Math.min(1, alphaVal + delta * 0.35);
        }
        rig.setVisibility(nextAlpha, elapsed);
        return nextAlpha;
      };
      shadow1Alpha = updateShadow('sombra_oeste', shadow1, shadow1Alpha);
      shadow2Alpha = updateShadow('sombra_centro', shadow2, shadow2Alpha);

      // 4) Guardião Antigo (steps aside reverently once harmonized so corridor to 24, 4 clears)
      const guardianTargetZ = progressRef.current.ancientGuardianResolved ? 1.7 : 4.0;
      const guardianTargetYaw = progressRef.current.ancientGuardianResolved ? 0 : -Math.PI * 0.5;
      ancientGuardian.group.position.z = THREE.MathUtils.lerp(
        ancientGuardian.group.position.z,
        guardianTargetZ,
        delta * 3.0
      );
      ancientGuardian.group.position.y = enchantedGroundHeightAt(
        18.5,
        ancientGuardian.group.position.z
      );
      ancientGuardian.group.rotation.y = THREE.MathUtils.lerp(
        ancientGuardian.group.rotation.y,
        guardianTargetYaw,
        delta * 3.0
      );
      ancientGuardian.update(elapsed, progressRef.current.ancientGuardianResolved);

      // Update Mission Beacons & Interactive Ground Rings
      const recordsDone =
        interactedRef.current.has('c5_registros_antigos') || progressRef.current.ancientRecordsFound;
      recordsPickup.beaconGroup.visible = !recordsDone;
      if (!recordsDone) {
        recordsPickup.beaconGroup.rotation.y = elapsed * 1.6;
        recordsPickup.beaconGroup.position.y = 1.55 + Math.sin(elapsed * 2.8) * 0.16;
      }

      const escapeDone =
        progressRef.current.subterraneanEscapeCompleted ||
        progressRef.current.completedObjectives.includes('c5_fuga_rio_subterraneo');
      escapeBoatBeacon.beaconGroup.visible = !escapeDone;
      escapeBoatBeacon.beaconGroup.rotation.y = elapsed * 1.4;
      escapeBoatBeacon.beaconGroup.position.y = 1.95 + Math.sin(elapsed * 2.6) * 0.14;
      escapeBoatBeacon.light.intensity = escapeDone ? 1.1 : 2.8 + Math.sin(elapsed * 3.0) * 0.4;

      const passageOpen =
        progressRef.current.chapter6PassageUnlocked ||
        progressRef.current.subterraneanEscapeCompleted ||
        progressRef.current.completedObjectives.includes('c5_rota_ultimo_encante');
      eastGatewayBeacon.beaconGroup.rotation.y = -elapsed * 1.3;
      eastGatewayBeacon.beaconGroup.position.y = 3.85 + Math.sin(elapsed * 2.4) * 0.12;
      eastGatewayBeacon.light.color.setHex(passageOpen ? 0x7ef7b2 : 0x62d6f0);
      eastGatewayBeacon.light.intensity = passageOpen ? 3.2 : 1.6;

      for (let i = 0; i < CHAPTER5_WORLD_POINTS.length; i++) {
        const wp = CHAPTER5_WORLD_POINTS[i];
        const ring = markerRings.get(wp.id);
        if (!ring) continue;
        if (wp.id === 'c5_barco_subterraneo') {
          ring.position.set(subBoatX, ENCHANTED_WATER_Y + 0.14, subBoatZ);
          ring.visible = !inSubBoat;
        } else {
          const done = !wp.repeatable && interactedRef.current.has(wp.id);
          ring.visible = !done;
        }
        if (ring.visible) {
          const mat = ring.material as THREE.MeshBasicMaterial;
          if (wp.id === 'passagem_ultimo_encante' && passageOpen) {
            mat.color.setHex(0x7ef7b2);
          }
          const pulse = 0.94 + Math.sin(elapsed * 3.1 + i * 0.7) * 0.08;
          ring.scale.set(pulse, pulse, 1);
          mat.opacity = 0.56 + Math.sin(elapsed * 3.1 + i * 0.7) * 0.22;
        }
      }

      // Update NPCs
      aruaRig.updateAnimation(elapsed);
      mairaRig.updateAnimation(false, elapsed);

      // Update Arrows (Tainá can ring Memory Stone crystals cleanly without killing)
      for (let i = activeArrows.length - 1; i >= 0; i--) {
        const arrow = activeArrows[i];
        arrow.life -= delta;
        if (!arrow.stuck) {
          arrow.vel.y -= 9.5 * delta;
          _arrowNext.copy(arrow.pos).addScaledVector(arrow.vel, delta);
          arrow.mesh.lookAt(_arrowNext);
          arrow.pos.copy(_arrowNext);
          arrow.mesh.position.copy(arrow.pos);

          const targets: { id: string; x: number; z: number }[] = [
            { id: 'c5_pedra_memoria_1', x: 4.0, z: 14.5 },
            { id: 'c5_pedra_memoria_2', x: 9.5, z: 1.5 },
            { id: 'c5_pedra_memoria_3', x: 15.5, z: 16.5 },
          ];
          targets.forEach((t) => {
            if (!arrow.stuck && Math.hypot(arrow.pos.x - t.x, arrow.pos.z - t.z) < 1.35) {
              arrow.stuck = true;
              audioEngine.playRitualSound('vision');
              callbacksRef.current.onMemoryCrystalHit?.(t.id);
            }
          });

          const gAt = enchantedGroundHeightAt(arrow.pos.x, arrow.pos.z);
          if (arrow.pos.y <= Math.max(ENCHANTED_WATER_Y, gAt)) {
            arrow.stuck = true;
            audioEngine.playArrowImpact('wood');
          }
        }
        if (arrow.life <= 0) {
          scene.remove(arrow.mesh);
          activeArrows.splice(i, 1);
        }
      }

      // Character Animation & Expression
      const targetAnim: AnimationStateName = !isGrounded
        ? 'jump'
        : inSubBoat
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
        g1Mode === 'alerta' || g2Mode === 'alerta'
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

      // Camera Chase
      const distBack = virtualInputRef.current.aiming ? 2.5 : 4.5;
      _camGoal.set(
        px - Math.sin(camYaw) * distBack * Math.cos(camPitch * 0.4),
        py + 1.9 + Math.sin(camPitch) * 2.2,
        pz - Math.cos(camYaw) * distBack * Math.cos(camPitch * 0.4)
      );
      const camGround = enchantedGroundHeightAt(_camGoal.x, _camGoal.z);
      _camGoal.y = Math.max(camGround + 0.8, Math.min(inCave ? 5.8 : 9.5, _camGoal.y));
      camera.position.lerp(_camGoal, 1 - Math.exp(-9 * delta));
      _lookTarget.set(px, py + 1.25, pz);
      camera.lookAt(_lookTarget);

      // Nearby WorldPoint Detection (with dynamic subterranean boat tracking)
      let bestPoint: WorldPoint | null = null;
      let bestDist = Infinity;
      const canDisembarkSubBoat =
        Math.hypot(subBoatX + 6.5, subBoatZ + 11.8) < 4.5 ||
        Math.hypot(subBoatX - 7.5, subBoatZ + 16.8) < 4.0 ||
        Math.hypot(subBoatX - 16.8, subBoatZ + 13.0) < 4.8;

      for (let i = 0; i < CHAPTER5_WORLD_POINTS.length; i++) {
        const wp = CHAPTER5_WORLD_POINTS[i];
        if (!wp.repeatable && interactedRef.current.has(wp.id)) continue;
        if (wp.id === 'c5_barco_subterraneo' && inSubBoat && !canDisembarkSubBoat) {
          continue;
        }
        const wx = wp.id === 'c5_barco_subterraneo' ? subBoatX : wp.position[0];
        const wz = wp.id === 'c5_barco_subterraneo' ? subBoatZ : wp.position[1];
        const effRadius = wp.id === 'c5_barco_subterraneo' ? 4.5 : wp.radius;
        const dPt = Math.hypot(px - wx, pz - wz);
        const scoreDist = wp.id === 'c5_barco_subterraneo' && inSubBoat ? 99 : dPt;
        if (dPt <= effRadius && scoreDist < bestDist) {
          bestDist = scoreDist;
          bestPoint =
            wp.id === 'c5_barco_subterraneo'
              ? {
                  ...wp,
                  position: [subBoatX, subBoatZ],
                  actionLabel: inSubBoat ? 'Desembarcar na margem' : 'Embarcar no barco subterrâneo',
                }
              : wp;
        }
      }
      if (bestPoint?.id !== nearbyPointRef.current?.id || bestPoint?.actionLabel !== nearbyPointRef.current?.actionLabel) {
        nearbyPointRef.current = bestPoint;
        callbacksRef.current.onNearbyPointChange(bestPoint);
      }

      // Telemetry Push
      telemetryTimer += delta;
      if (telemetryTimer >= 0.14) {
        telemetryTimer = 0;
        const nearestDist = Math.min(
          dG1,
          dG2,
          Math.hypot(px - 18.5, pz - 4.0)
        );
        const dangerLevel: DangerLevel =
          g1Mode === 'alerta' || g2Mode === 'alerta'
            ? 'perigo'
            : inCave && !lit
            ? 'alerta'
            : 'seguro';

        callbacksRef.current.onPlayerMove(
          [px, py, pz],
          playerYaw,
          isMoving,
          isSprinting,
          inSubBoat,
          [subBoatX, subBoatZ]
        );
        callbacksRef.current.onThreatUpdate({
          state: progressRef.current.ancientGuardianResolved ? 'apaziguada' : 'observando',
          dangerLevel,
          distance: Math.round(nearestDist),
          showDistance: visionTimer > 0 || nearestDist < 12,
          angleRad: 0,
          sourceLabel: inCave
            ? 'Caverna · Rio Subterrâneo'
            : progressRef.current.ancientGuardianResolved
            ? 'Terra dos Encantados (Harmonia)'
            : 'Terra dos Encantados',
        });
        callbacksRef.current.onCharacterExpressionChange?.(expr, targetAnim);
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
      waterGeo.dispose();
      waterMat.dispose();
      floraGeo.dispose();
      floraMat.dispose();
      sporeGeo.dispose();
      sporeMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [characterId, moveSpeed]);

  if (webglError) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-[#090d0b] text-[#e7e2d4] p-6">
        <p className="text-sm">{webglError}</p>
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
