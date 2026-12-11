import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createChapter6CampGuards, DefenseWaveController } from '../ai/chapter6AI';
import { audioEngine } from '../audio/ambientAudio';
import { CHAPTER6_WORLD_POINTS } from '../data/chapter6Data';
import {
  AnimationStateName,
  Chapter6Progress,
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
  buildAncientRuins,
  buildAruaCharacter,
  buildEnchantedBeacon,
  buildEnchantedWaterfall,
} from './chapter5Models';
import {
  buildCoracaoSanctuaryShrine,
  buildDefenseBarricade,
  buildFirminoFortCamp,
  buildNaturalStoneBridge,
  buildProtectionSiteShrine,
  buildSabotageSpikes,
  ULTIMO_WATER_Y,
  ultimoBridgeSurfaceAt,
  ultimoGroundHeightAt,
} from './chapter6Models';
import {
  buildArrowMesh,
  buildGiantTree,
  buildMapinguariModel,
  buildMapinguariTracks,
  buildMysticBarrier,
  buildPassageGateway,
  buildSmokeCloud,
  buildTapiriShelter,
} from './models';
import { buildCobraGrandeModel, buildNpcHumanoid } from './riverModels';
import { createProceduralTextures } from './textures';

export interface FinalEnchantBridge extends SceneControlBridge {
  startDefenseWave: (wave: number) => void;
  fortifyBridgeDefense: () => { hits: number; remaining: number; wave: number };
}

interface ActiveArrow {
  mesh: THREE.Group;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  stuck: boolean;
}

interface FinalEnchantSceneProps {
  characterId: CharacterId;
  initialPosition: [number, number, number];
  initialYaw: number;
  chapter6Progress: Chapter6Progress;
  rescuedCharacters: string[];
  helpedVillagers: boolean;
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
  bridgeRef: React.MutableRefObject<FinalEnchantBridge | null>;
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
  onDefenseWaveChange: (wave: number, allCleared: boolean) => void;
  onPlayerDamaged: (damage: number, dodged: boolean, blocked: boolean) => void;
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

export const FinalEnchantScene: React.FC<FinalEnchantSceneProps> = ({
  characterId,
  initialPosition,
  initialYaw,
  chapter6Progress,
  rescuedCharacters,
  helpedVillagers,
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
  onDefenseWaveChange,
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
  const progressRef = useRef(chapter6Progress);
  progressRef.current = chapter6Progress;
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
    onDefenseWaveChange,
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
    onDefenseWaveChange,
    onPlayerDamaged,
    onThreatUpdate,
    onAimStateChange,
    onCharacterExpressionChange,
  };

  const nearbyPointRef = useRef<WorldPoint | null>(null);
  const alliesRef = useRef({
    helpedVillagers,
    rescuedCount: rescuedCharacters.length,
    hasBento: rescuedCharacters.includes('Bento'),
  });
  alliesRef.current = {
    helpedVillagers,
    rescuedCount: rescuedCharacters.length,
    hasBento: rescuedCharacters.includes('Bento'),
  };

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
      setWebglError('Não foi possível inicializar o cenário 3D do Último Encante.');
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

    const threatenedBg = new THREE.Color(0x161212);
    const healedBg = new THREE.Color(0x0b1f19);
    const sacrificeBg = new THREE.Color(0x1b170c);
    const lostBg = new THREE.Color(0x0d0b0d);
    const scene = new THREE.Scene();
    scene.background = threatenedBg.clone();
    const fog = new THREE.FogExp2(0x161212, 0.021 * settingsRef.current.fogDensity);
    scene.fog = fog;

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.38;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(54, initialW / initialH, 0.25, 175);
    const textures = createProceduralTextures(renderer.capabilities.getMaxAnisotropy());

    // Dynamic Lighting
    const hemiLight = new THREE.HemisphereLight(0x88c9be, 0x1b211a, 0.85);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xf0dec0, 1.45);
    sunLight.position.set(-18, 32, 16);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 98;
    const d = 36;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);

    // Terrain Mesh (68 x 64)
    const terrainGeo = new THREE.PlaneGeometry(68, 64, 80, 76);
    terrainGeo.rotateX(-Math.PI / 2);
    const tPos = terrainGeo.attributes.position;
    const tColors = new Float32Array(tPos.count * 3);
    for (let i = 0; i < tPos.count; i++) {
      const vx = tPos.getX(i);
      const vz = tPos.getZ(i);
      const vy = ultimoGroundHeightAt(vx, vz);
      tPos.setY(i, vy);
      if (vy < -0.1) {
        tColors[i * 3] = 0.14;
        tColors[i * 3 + 1] = 0.28;
        tColors[i * 3 + 2] = 0.31;
      } else if (vx > 15 && vz < -7) {
        // Firmino camp earth
        tColors[i * 3] = 0.32;
        tColors[i * 3 + 1] = 0.27;
        tColors[i * 3 + 2] = 0.22;
      } else if (Math.hypot(vx, vz) < 5.5) {
        // Central sanctuary stone & moss
        tColors[i * 3] = 0.24;
        tColors[i * 3 + 1] = 0.38;
        tColors[i * 3 + 2] = 0.32;
      } else {
        tColors[i * 3] = 0.21;
        tColors[i * 3 + 1] = 0.35;
        tColors[i * 3 + 2] = 0.27;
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

    // Luminous Central River & Lagoon Water Plane
    const waterGeo = new THREE.PlaneGeometry(68, 64, 42, 40);
    waterGeo.rotateX(-Math.PI / 2);
    const wPosAttr = waterGeo.attributes.position;
    const waterBaseY = new Float32Array(wPosAttr.count);
    for (let i = 0; i < wPosAttr.count; i++) {
      waterBaseY[i] = ULTIMO_WATER_Y;
    }
    const waterMat = new THREE.MeshPhysicalMaterial({
      map: textures.waterMap,
      color: 0x267980,
      emissive: 0x104045,
      emissiveIntensity: 0.72,
      roughness: 0.14,
      metalness: 0.22,
      clearcoat: 0.9,
      transparent: true,
      opacity: 0.88,
    });
    const waterMesh = new THREE.Mesh(waterGeo, waterMat);
    waterMesh.position.y = ULTIMO_WATER_Y;
    scene.add(waterMesh);

    // Major Architectural & Natural Landmarks
    const bridgeMain = buildNaturalStoneBridge(textures, 9.2, -1.0);
    bridgeMain.position.x = 6.7;
    scene.add(bridgeMain);

    const bridgeSouth = buildNaturalStoneBridge(textures, 8.8, 8.7);
    bridgeSouth.position.x = 6.7;
    scene.add(bridgeSouth);

    const barricade = buildDefenseBarricade(textures);
    barricade.position.set(5.4, 0.82, -1.0);
    scene.add(barricade);

    const waterfall = buildEnchantedWaterfall(textures);
    waterfall.group.position.set(-5.0, 0, 27.0);
    waterfall.group.rotation.y = Math.PI;
    scene.add(waterfall.group);

    const eastRuins = buildAncientRuins(textures);
    eastRuins.position.set(12.5, ultimoGroundHeightAt(12.5, 11.5) - 0.1, 11.5);
    scene.add(eastRuins);

    // Central Coração do Encante Sanctuary (0, 0)
    const coracaoShrine = buildCoracaoSanctuaryShrine(textures);
    coracaoShrine.group.position.set(0, ultimoGroundHeightAt(0, 0) - 0.08, 0);
    scene.add(coracaoShrine.group);

    // 3 Protection Sites
    const siteWest = buildProtectionSiteShrine(textures);
    siteWest.group.position.set(-11.5, ultimoGroundHeightAt(-11.5, -9.5), -9.5);
    const siteNorth = buildProtectionSiteShrine(textures);
    siteNorth.group.position.set(0.5, ultimoGroundHeightAt(0.5, -15.5), -15.5);
    const siteEast = buildProtectionSiteShrine(textures);
    siteEast.group.position.set(12.5, ultimoGroundHeightAt(12.5, 11.5) + 0.36, 11.5);
    scene.add(siteWest.group, siteNorth.group, siteEast.group);

    // Sabotage spikes at (5.0, -21.0)
    const sabotageRig = buildSabotageSpikes(textures);
    sabotageRig.position.set(5.0, ultimoGroundHeightAt(5.0, -21.0), -21.0);
    scene.add(sabotageRig);

    // Northern Echo Grotto Arch framing (0.5, -15.5) -> (5.0, -21.0)
    const grottoStoneMat = new THREE.MeshStandardMaterial({
      map: textures.barkMap,
      color: 0x222c2d,
      roughness: 0.94,
    });
    const grottoPillars: [number, number, number, number][] = [
      [-3.5, 2.2, -16.5, 2.2],
      [4.5, 2.3, -17.0, 2.1],
      [2.5, 2.8, -23.5, 3.0],
      [7.8, 2.5, -22.5, 2.6],
    ];
    grottoPillars.forEach(([gx, gy, gz, r]) => {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), grottoStoneMat);
      rock.position.set(gx, gy, gz);
      rock.scale.set(1.2, 1.4, 1.1);
      rock.castShadow = true;
      rock.receiveShadow = true;
      scene.add(rock);
    });

    // Survivor Refuge Shelter (-16.0, -4.5) & Lookout Fire (-14.5, 9.5)
    const refugeTapiri = buildTapiriShelter(textures);
    refugeTapiri.group.position.set(-16.0, ultimoGroundHeightAt(-16.0, -4.5), -4.5);
    refugeTapiri.group.rotation.y = 0.6;
    scene.add(refugeTapiri.group);

    const lookoutFire = new THREE.PointLight(0xffb454, 2.1, 14, 1.5);
    lookoutFire.position.set(-14.5, ultimoGroundHeightAt(-14.5, 9.5) + 1.0, 9.5);
    scene.add(lookoutFire);

    // Firmino Fortified Camp NE (21.5, -14.5)
    const firminoCamp = buildFirminoFortCamp(textures);
    firminoCamp.position.set(21.5, ultimoGroundHeightAt(21.5, -14.5), -14.5);
    scene.add(firminoCamp);

    // Mapinguari tracks landmark (-18.0, -14.5)
    const tracks = buildMapinguariTracks();
    tracks.position.set(-18.0, ultimoGroundHeightAt(-18.0, -14.5) + 0.04, -14.5);
    scene.add(tracks);

    // West Return Passage Portal (-28.0, 2.0)
    const westGateway = buildPassageGateway(textures, 'stone_arch');
    westGateway.position.set(-28.0, ultimoGroundHeightAt(-28.0, 2.0), 2.0);
    westGateway.rotation.y = Math.PI * 0.5;
    scene.add(westGateway);

    // Beacon on Ponte do Santuário (6.5, -1.0) so Etapa A is unmistakable
    const bridgeDefenseBeacon = buildEnchantedBeacon(0xf2a84b, 2.15);
    bridgeDefenseBeacon.beaconGroup.scale.setScalar(0.88);
    bridgeDefenseBeacon.group.position.set(6.5, 0.94, -1.0);
    scene.add(bridgeDefenseBeacon.group);

    // Interactive Location Glow Rings across Chapter VI
    const markerGeo = new THREE.RingGeometry(0.62, 0.84, 24);
    const markerRings = new Map<string, THREE.Mesh>();
    CHAPTER6_WORLD_POINTS.forEach((wp) => {
      const col =
        wp.category === 'npc'
          ? 0x5ea87b
          : wp.category === 'rescue'
          ? 0xe89b4b
          : wp.category === 'passage'
          ? 0x62d6f0
          : wp.category === 'shrine'
          ? 0x62e6b8
          : 0xf2b94b;
      const ring = new THREE.Mesh(
        markerGeo,
        new THREE.MeshBasicMaterial({
          color: col,
          transparent: true,
          opacity: 0.75,
          side: THREE.DoubleSide,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      const wx = wp.position[0];
      const wz = wp.position[1];
      const brY = ultimoBridgeSurfaceAt(wx, wz);
      const grY = ultimoGroundHeightAt(wx, wz);
      const gy = Math.max(ULTIMO_WATER_Y + 0.14, (brY !== null ? Math.max(brY, grY) : grY) + 0.09);
      ring.position.set(wx, gy, wz);
      scene.add(ring);
      markerRings.set(wp.id, ring);
    });

    // Giant Ancestral Trees + Colliders
    const swayingTrees: THREE.Group[] = [];
    const obstacles: { x: number; z: number; r: number }[] = [];
    const giantTreeSpots: [number, number, number][] = [
      [-26.0, -7.5, 1.25],
      [-25.5, 9.5, 1.2],
      [-22.0, 17.5, 1.15],
      [-14.5, -16.5, 1.3],
      [-12.0, 16.5, 1.1],
      [-6.5, -11.5, 1.25],
      [-2.5, -22.5, 1.15],
      [13.0, -6.5, 1.2],
      [18.5, 7.5, 1.25],
      [25.5, 12.0, 1.2],
      [27.5, -3.5, 1.15],
      [-21.0, -21.0, 1.3],
    ];
    giantTreeSpots.forEach(([tx, tz, sc]) => {
      const t = buildGiantTree(textures, { scale: sc, seed: Math.round(tx * 2 + tz) });
      t.position.set(tx, ultimoGroundHeightAt(tx, tz) - 0.2, tz);
      scene.add(t);
      swayingTrees.push(t);
      obstacles.push({ x: tx, z: tz, r: 1.45 * sc });
    });

    // Allies at Refuge & Sanctuary Council
    const aruaRig = buildAruaCharacter();
    aruaRig.group.position.set(-9.0, ultimoGroundHeightAt(-9.0, 4.2), 4.2);
    aruaRig.group.rotation.y = Math.PI * 0.35;
    scene.add(aruaRig.group);

    const mairaRig = buildNpcHumanoid('maira');
    mairaRig.group.position.set(-10.2, ultimoGroundHeightAt(-10.2, 5.0), 5.0);
    mairaRig.group.rotation.y = Math.PI * 0.28;
    scene.add(mairaRig.group);

    const anselmoRig = buildNpcHumanoid('anselmo');
    anselmoRig.group.position.set(-16.2, ultimoGroundHeightAt(-16.2, -3.5), -3.5);
    anselmoRig.group.rotation.y = 0.5;
    scene.add(anselmoRig.group);

    const ally1 = buildNpcHumanoid('trabalhador');
    ally1.group.position.set(-17.4, ultimoGroundHeightAt(-17.4, -5.2), -5.2);
    ally1.group.rotation.y = 0.9;
    ally1.group.visible = alliesRef.current.helpedVillagers || alliesRef.current.rescuedCount > 0;
    scene.add(ally1.group);

    const ally2 = buildNpcHumanoid('trabalhador');
    ally2.group.position.set(-14.8, ultimoGroundHeightAt(-14.8, -5.6), -5.6);
    ally2.group.rotation.y = -0.7;
    ally2.group.visible = alliesRef.current.hasBento || alliesRef.current.rescuedCount >= 2;
    scene.add(ally2.group);

    const allyWorkerRigs = [ally1, ally2];

    // Captive workers inside Firmino's Camp (24.0, -10.0)
    const captiveRigs = [buildNpcHumanoid('trabalhador'), buildNpcHumanoid('trabalhador')];
    captiveRigs[0].group.position.set(23.6, ultimoGroundHeightAt(23.6, -10.2), -10.2);
    captiveRigs[1].group.position.set(24.7, ultimoGroundHeightAt(24.7, -9.6), -9.6);
    captiveRigs.forEach((r) => scene.add(r.group));

    // Coronel Firmino (initially near Command Tent, moves to (11.5, 2.5) during Etapa B/C)
    const firminoRig = buildNpcHumanoid('firmino');
    firminoRig.group.position.set(22.2, ultimoGroundHeightAt(22.2, -17.5), -17.5);
    firminoRig.group.rotation.y = -Math.PI * 0.65;
    const firminoBeacon = buildEnchantedBeacon(0xff6b4a, 2.45);
    firminoBeacon.beaconGroup.scale.setScalar(0.82);
    firminoRig.group.add(firminoBeacon.group);
    scene.add(firminoRig.group);

    // Camp Guard Patrols (2)
    const campGuardsAI = createChapter6CampGuards();
    const campGuardRigs = campGuardsAI.map((ai) => {
      const rig = buildNpcHumanoid('capataz');
      rig.group.position.set(ai.x, ultimoGroundHeightAt(ai.x, ai.z), ai.z);
      scene.add(rig.group);
      return rig;
    });

    // Defense Wave (Etapa A) Controller + 3 Guard Visual Rigs with crimson danger markers
    const defenseWave = new DefenseWaveController();
    const waveMarkerGeo = new THREE.OctahedronGeometry(0.24, 0);
    const waveMarkerMat = new THREE.MeshStandardMaterial({
      color: 0xff6247,
      emissive: 0xd93822,
      emissiveIntensity: 1.9,
      roughness: 0.25,
    });
    const waveGuardRigs = [
      buildNpcHumanoid('capataz'),
      buildNpcHumanoid('capataz'),
      buildNpcHumanoid('capataz'),
    ];
    waveGuardRigs.forEach((rig) => {
      const marker = new THREE.Mesh(waveMarkerGeo, waveMarkerMat);
      marker.position.y = 2.55;
      rig.group.add(marker);
      rig.group.visible = false;
      scene.add(rig.group);
    });

    // Mapinguari & Cobra Grande Guardians
    const mapinguariRig = buildMapinguariModel(textures);
    mapinguariRig.group.position.set(-17.5, ultimoGroundHeightAt(-17.5, -14.5), -14.5);
    scene.add(mapinguariRig.group);

    const cobraRig = buildCobraGrandeModel();
    cobraRig.group.position.set(-5.0, ULTIMO_WATER_Y, 22.0);
    scene.add(cobraRig.group);

    // Luminous Particles Field
    const sporeCount = 140;
    const sporePos = new Float32Array(sporeCount * 3);
    for (let i = 0; i < sporeCount; i++) {
      sporePos[i * 3] = (Math.random() - 0.5) * 60;
      sporePos[i * 3 + 1] = 0.6 + Math.random() * 4.8;
      sporePos[i * 3 + 2] = (Math.random() - 0.5) * 56;
    }
    const sporeGeo = new THREE.BufferGeometry();
    sporeGeo.setAttribute('position', new THREE.BufferAttribute(sporePos, 3));
    const sporeMat = new THREE.PointsMaterial({
      color: 0x7effcf,
      size: 0.14,
      transparent: true,
      opacity: 0.72,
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
    let footstepTimer = 0;
    let elapsed = 0;
    let telemetryTimer = 0;
    let campDamageCooldown = 0;

    // Auto-restore defense wave if resuming mid-Etapa A
    if (progressRef.current.confrontationStage === 'etapa_a_invasao') {
      defenseWave.startWave(Math.max(1, progressRef.current.defenseWave || 1));
    }

    const fireArrowFromPlayer = (): boolean => {
      if (characterId !== 'taina' || arrowCountRef.current <= 0) return false;
      const arrow = buildArrowMesh();
      camera.getWorldDirection(_aimDir);
      _aimDir.y += 0.07;
      _aimDir.normalize();
      arrow.position.set(px, py + 1.32, pz).addScaledVector(_aimDir, 0.7);
      scene.add(arrow);
      activeArrows.push({
        mesh: arrow,
        pos: arrow.position.clone(),
        vel: _aimDir.clone().multiplyScalar(27),
        life: 3.5,
        stuck: false,
      });
      animController.triggerOneShot('bow_shoot');
      audioEngine.playBowShot();
      callbacksRef.current.onArrowFired();
      return true;
    };

    bridgeRef.current = {
      startDefenseWave: (wave: number) => {
        defenseWave.startWave(wave);
        audioEngine.playGuardWhistle();
      },
      fortifyBridgeDefense: () => {
        if (!defenseWave.active) {
          return { hits: 0, remaining: 0, wave: defenseWave.currentWave };
        }
        const res = defenseWave.repelWaveUnits(6.5, -1.0, 9.5, 2);
        if (res.hits > 0) {
          audioEngine.playArrowImpact('wood');
        }
        return {
          hits: res.hits,
          remaining: res.remaining,
          wave: defenseWave.currentWave,
        };
      },
      fireArrow: fireArrowFromPlayer,
      triggerDodge: () => {
        if (dodgeTimer > 0) return false;
        dodgeTimer = 0.42;
        animController.triggerOneShot('dodge');
        audioEngine.playDodge();
        if (defenseWave.active) {
          defenseWave.repelNearPlayer(px, pz, 3.2);
        }
        return true;
      },
      triggerJump: () => {
        if (!isGrounded) return false;
        jumpVelY = 6.8;
        isGrounded = false;
        animController.triggerOneShot('jump');
        return true;
      },
      triggerSkill: () => {
        animController.triggerOneShot('skill');
      },
      triggerVictory: () => {
        animController.triggerOneShot('victory');
      },
      activateSmoke: () => {
        smokeTimer = 8.0;
        smokeCloud.visible = true;
        smokeCloud.position.set(px, py + 0.5, pz);
        animController.triggerOneShot('skill');
        audioEngine.playRitualSound('smoke');
      },
      activateBarrier: () => {
        barrierTimer = 6.0;
        barrierMesh.visible = true;
        barrierMesh.position.set(px, py + 0.15, pz);
        animController.triggerOneShot('skill');
        audioEngine.playRitualSound('barrier');
        if (defenseWave.active) {
          defenseWave.repelNearPlayer(px, pz, 5.2);
        }
      },
      activateVision: () => {
        animController.triggerOneShot('skill');
        audioEngine.playRitualSound('vision');
      },
      awakenMapinguari: () => {
        audioEngine.playMapinguariGrowl();
      },
    };

    const keys = new Set<string>();
    let pointerLocked = false;
    let isDraggingLook = false;
    let lastMouseX = 0;
    let lastMouseY = 0;

    const onKeyDown = (e: KeyboardEvent) => {
      if (pausedRef.current) return;
      if (e.repeat) return;
      keys.add(e.code);
      if (e.code === 'Space') {
        e.preventDefault();
        bridgeRef.current?.triggerJump();
      } else if (e.code === 'KeyE') {
        if (nearbyPointRef.current) {
          callbacksRef.current.onInteractRequest(nearbyPointRef.current);
        }
      } else if (e.code === 'KeyF' && characterId === 'taina') {
        fireArrowFromPlayer();
      } else if (e.code === 'KeyC' && characterId === 'taina') {
        bridgeRef.current?.triggerDodge();
      } else if (e.code === 'KeyV' && characterId === 'taina') {
        virtualInputRef.current.aiming = true;
        callbacksRef.current.onAimStateChange(true);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.code);
      if (e.code === 'KeyV' && characterId === 'taina') {
        virtualInputRef.current.aiming = false;
        callbacksRef.current.onAimStateChange(false);
      }
    };

    const onWindowBlur = () => {
      keys.clear();
      isDraggingLook = false;
      touchLookId = null;
      virtualInputRef.current.defending = false;
    };

    const onMouseDown = (e: MouseEvent) => {
      if (pausedRef.current) return;
      audioEngine.unlock();
      if (e.button === 2 && characterId === 'taina') {
        virtualInputRef.current.aiming = true;
        callbacksRef.current.onAimStateChange(true);
        return;
      }
      if (e.button === 0) {
        if (pointerLocked && characterId === 'taina' && virtualInputRef.current.aiming) {
          fireArrowFromPlayer();
          return;
        }
        isDraggingLook = true;
        lastMouseX = e.clientX;
        lastMouseY = e.clientY;
        if (!pointerLocked && renderer.domElement.requestPointerLock) {
          try {
            renderer.domElement.requestPointerLock();
          } catch {
            // Optional fallback
          }
        }
      }
    };

    const onMouseUp = (e: MouseEvent) => {
      if (e.button === 2 && characterId === 'taina') {
        virtualInputRef.current.aiming = false;
        callbacksRef.current.onAimStateChange(false);
      }
      isDraggingLook = false;
    };

    const onMouseMove = (e: MouseEvent) => {
      if (pausedRef.current) return;
      const sens = 0.0024 * settingsRef.current.cameraSensitivity;
      if (pointerLocked) {
        camYaw -= e.movementX * sens;
        camPitch = Math.max(-0.22, Math.min(0.85, camPitch + e.movementY * sens));
      } else if (isDraggingLook) {
        const dx = e.clientX - lastMouseX;
        const dy = e.clientY - lastMouseY;
        lastMouseX = e.clientX;
        lastMouseY = e.clientY;
        camYaw -= dx * sens * 1.4;
        camPitch = Math.max(-0.22, Math.min(0.85, camPitch + dy * sens * 1.4));
      }
    };

    const onPointerLockChange = () => {
      pointerLocked = document.pointerLockElement === renderer.domElement;
    };

    const onContextMenu = (e: MouseEvent) => e.preventDefault();

    let touchLookId: number | null = null;
    let touchLastX = 0;
    let touchLastY = 0;
    const onTouchStart = (e: TouchEvent) => {
      if (pausedRef.current) return;
      audioEngine.unlock();
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.clientX > window.innerWidth * 0.35 && touchLookId === null) {
          touchLookId = t.identifier;
          touchLastX = t.clientX;
          touchLastY = t.clientY;
        }
      }
    };
    const onTouchMove = (e: TouchEvent) => {
      if (pausedRef.current || touchLookId === null) return;
      const sens = 0.004 * settingsRef.current.cameraSensitivity;
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.identifier === touchLookId) {
          camYaw -= (t.clientX - touchLastX) * sens;
          camPitch = Math.max(-0.22, Math.min(0.85, camPitch + (t.clientY - touchLastY) * sens));
          touchLastX = t.clientX;
          touchLastY = t.clientY;
        }
      }
    };
    const onTouchEnd = (e: TouchEvent) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === touchLookId) {
          touchLookId = null;
        }
      }
    };

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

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
    window.addEventListener('resize', onResize);
    document.addEventListener('pointerlockchange', onPointerLockChange);
    renderer.domElement.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('mousemove', onMouseMove);
    renderer.domElement.addEventListener('contextmenu', onContextMenu);
    renderer.domElement.addEventListener('touchstart', onTouchStart, { passive: true });
    renderer.domElement.addEventListener('touchmove', onTouchMove, { passive: true });
    renderer.domElement.addEventListener('touchend', onTouchEnd, { passive: true });
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    let rafId = 0;
    let yieldTimeoutId = 0;
    let lastTime = performance.now();
    let disposed = false;
    let renderedPausedFrame = false;

    const tick = () => {
      if (disposed) return;
      if (pausedRef.current) {
        if (!renderedPausedFrame) {
          renderer.render(scene, camera);
          renderedPausedFrame = true;
        }
        yieldTimeoutId = window.setTimeout(tick, 140);
        return;
      }
      renderedPausedFrame = false;
      const now = performance.now();
      const delta = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!pausedRef.current) {
        elapsed += delta;
        dodgeTimer = Math.max(0, dodgeTimer - delta);
        smokeTimer = Math.max(0, smokeTimer - delta);
        barrierTimer = Math.max(0, barrierTimer - delta);
        campDamageCooldown = Math.max(0, campDamageCooldown - delta);

        const p6 = progressRef.current;

        // Dynamic Environmental Healing Computation
        const healingRatio =
          p6.endingReached === 'equilibrio_restaurado'
            ? 1.0
            : Math.min(
                1.0,
                (p6.protectionSitesRestored / 3) * 0.78 + (p6.sabotageStopped ? 0.22 : 0)
              );

        const targetBg =
          p6.endingReached === 'encante_perdido'
            ? lostBg
            : p6.endingReached === 'sacrificio_floresta'
            ? sacrificeBg
            : threatenedBg.clone().lerp(healedBg, healingRatio);

        (scene.background as THREE.Color).lerp(targetBg, 0.05);
        fog.color.copy(scene.background as THREE.Color);
        fog.density =
          (p6.endingReached === 'sacrificio_floresta'
            ? 0.029
            : THREE.MathUtils.lerp(0.023, 0.014, healingRatio)) *
          settingsRef.current.fogDensity;
        hemiLight.intensity =
          p6.endingReached === 'encante_perdido'
            ? 0.55
            : THREE.MathUtils.lerp(0.82, 1.15, healingRatio);
        waterMat.emissiveIntensity =
          p6.endingReached === 'encante_perdido'
            ? 0.25
            : THREE.MathUtils.lerp(0.55, 1.05, healingRatio);
        sporeMat.opacity =
          p6.endingReached === 'encante_perdido'
            ? 0.22
            : THREE.MathUtils.lerp(0.55, 0.88, healingRatio);

        // Input Vector
        let inX = virtualInputRef.current.moveX;
        let inY = virtualInputRef.current.moveY;
        if (keys.has('KeyA') || keys.has('ArrowLeft')) inX -= 1;
        if (keys.has('KeyD') || keys.has('ArrowRight')) inX += 1;
        if (keys.has('KeyW') || keys.has('ArrowUp')) inY += 1;
        if (keys.has('KeyS') || keys.has('ArrowDown')) inY -= 1;

        const len = Math.hypot(inX, inY);
        if (len > 1) {
          inX /= len;
          inY /= len;
        }

        const isCrouching =
          keys.has('KeyZ') || Boolean(virtualInputRef.current.crouching);
        const isDefending =
          (keys.has('KeyB') || virtualInputRef.current.defending) &&
          characterId === 'taina';
        const wantsSprint =
          keys.has('ShiftLeft') ||
          keys.has('ShiftRight') ||
          virtualInputRef.current.sprinting;
        const isSprinting =
          wantsSprint &&
          !isCrouching &&
          !isDefending &&
          vitalsRef.current.staminaRatio > 0.08 &&
          len > 0.1;

        if (virtualInputRef.current.jumpRequested) {
          virtualInputRef.current.jumpRequested = false;
          bridgeRef.current?.triggerJump();
        }

        const speedMult =
          dodgeTimer > 0
            ? 1.95
            : isCrouching
            ? 0.52
            : isSprinting
            ? 1.45
            : isDefending
            ? 0.6
            : 1.0;

        const forwardX = -Math.sin(camYaw);
        const forwardZ = -Math.cos(camYaw);
        const rightX = Math.cos(camYaw);
        const rightZ = -Math.sin(camYaw);

        _moveVec.set(
          forwardX * inY + rightX * inX,
          0,
          forwardZ * inY + rightZ * inX
        );

        const moved = _moveVec.lengthSq() > 0.002;
        if (moved) {
          _moveVec.normalize();
          const step = moveSpeed * speedMult * delta;
          px = Math.max(-32.5, Math.min(32.5, px + _moveVec.x * step));
          pz = Math.max(-30.5, Math.min(30.5, pz + _moveVec.z * step));

          const targetYaw = Math.atan2(_moveVec.x, _moveVec.z);
          let yawDiff = targetYaw - playerYaw;
          while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
          while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
          playerYaw += yawDiff * (1 - Math.exp(-11 * delta));

          for (const obs of obstacles) {
            const dx = px - obs.x;
            const dz = pz - obs.z;
            const dObs = Math.hypot(dx, dz);
            if (dObs < obs.r && dObs > 0.001) {
              px = obs.x + (dx / dObs) * obs.r;
              pz = obs.z + (dz / dObs) * obs.r;
            }
          }

          footstepTimer -= delta;
          if (footstepTimer <= 0 && isGrounded) {
            audioEngine.playFootstep(isSprinting);
            footstepTimer = isSprinting ? 0.3 : 0.46;
          }
        }

        const bridgeY = ultimoBridgeSurfaceAt(px, pz);
        const terrainY = ultimoGroundHeightAt(px, pz);
        const floorY = bridgeY !== null ? Math.max(terrainY, bridgeY) : Math.max(ULTIMO_WATER_Y - 0.15, terrainY);

        if (!isGrounded) {
          jumpVelY -= 18.0 * delta;
          py += jumpVelY * delta;
          if (py <= floorY) {
            py = floorY;
            jumpVelY = 0;
            isGrounded = true;
            animController.triggerOneShot('land');
          }
        } else {
          py += (floorY - py) * Math.min(1, delta * 14);
        }

        playerRig.group.position.set(px, py, pz);
        playerRig.group.rotation.y = playerYaw;
        const lanternLit = lanternRef.current.on && lanternRef.current.oil > 0;
        if (playerRig.lanternLight) {
          playerRig.lanternLight.intensity = lanternLit ? 2.8 : 0.0;
          if (playerRig.lanternFlameMesh) {
            playerRig.lanternFlameMesh.visible = lanternLit;
          }
        }

        let animState: AnimationStateName = 'idle';
        if (dodgeTimer > 0) animState = 'dodge';
        else if (!isGrounded) animState = 'jump';
        else if (virtualInputRef.current.aiming) animState = 'bow_shoot';
        else if (isDefending) animState = 'defend';
        else if (moved && isCrouching) animState = 'stealth';
        else if (isCrouching) animState = 'crouch';
        else if (moved && isSprinting) animState = 'run';
        else if (moved) animState = 'walk';

        let expr: FacialExpression = 'neutro';
        if (vitalsRef.current.healthRatio < 0.35) expr = 'dor';
        else if (p6.confrontationStage === 'etapa_a_invasao') expr = 'determinacao';
        else if (p6.endingReached === 'equilibrio_restaurado') expr = 'alivio';
        else if (virtualInputRef.current.aiming) expr = 'concentracao';

        animController.transitionTo(animState);
        animController.update(delta);
        playerRig.setExpression(expr, elapsed, delta);
        playerRig.updateLOD(camera);
        callbacksRef.current.onCharacterExpressionChange?.(expr, animState);
        callbacksRef.current.onPlayerMove([px, py, pz], playerYaw, moved, isSprinting);

        // Smoke & Mystic Barrier Visuals
        if (smokeTimer > 0) {
          smokeCloud.visible = true;
          smokeCloud.position.set(px, py + 0.65, pz);
          smokeCloud.rotation.y += delta * 1.4;
        } else {
          smokeCloud.visible = false;
        }
        if (barrierTimer > 0) {
          barrierMesh.visible = true;
          barrierMesh.position.set(px, py + 0.15, pz);
          barrierMesh.rotation.y -= delta * 1.8;
        } else {
          barrierMesh.visible = false;
        }

        // Dynamic Sites, Shrine & Sabotage Props
        coracaoShrine.update(
          elapsed,
          healingRatio,
          p6.endingReached,
          p6.confrontationStage === 'etapa_b_floresta_desperta' ||
            p6.confrontationStage === 'etapa_c_decisao'
        );
        siteWest.update(elapsed, interactedRef.current.has('c6_sitio_protecao_oeste'));
        siteNorth.update(elapsed, interactedRef.current.has('c6_sitio_protecao_norte'));
        siteEast.update(elapsed, interactedRef.current.has('c6_sitio_protecao_leste'));
        sabotageRig.visible = !p6.sabotageStopped;

        // Water & Foliage Animation
        for (let i = 0; i < wPosAttr.count; i++) {
          const wx = wPosAttr.getX(i);
          const wz = wPosAttr.getZ(i);
          wPosAttr.setY(
            i,
            waterBaseY[i] + Math.sin(elapsed * 1.9 + wx * 0.45 + wz * 0.35) * 0.04
          );
        }
        wPosAttr.needsUpdate = true;
        waterfall.update(elapsed);

        const windSpeed = 1.0 + (1 - healingRatio) * 0.4;
        for (let i = 0; i < swayingTrees.length; i++) {
          swayingTrees[i].rotation.z = Math.sin(elapsed * windSpeed + i) * 0.015;
        }

        const spAttr = sporeGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < sporeCount; i++) {
          let sy = spAttr.getY(i) + Math.sin(elapsed * 1.5 + i) * 0.008;
          if (sy > 5.5) sy = 0.8;
          spAttr.setY(i, sy);
        }
        spAttr.needsUpdate = true;

        // NPC & Allies Animation (visibility toggled dynamically without remounting WebGL)
        ally1.group.visible =
          alliesRef.current.helpedVillagers || alliesRef.current.rescuedCount > 0;
        ally2.group.visible =
          alliesRef.current.hasBento || alliesRef.current.rescuedCount >= 2;
        aruaRig.updateAnimation(elapsed);
        mairaRig.updateAnimation(false, elapsed);
        anselmoRig.updateAnimation(false, elapsed);
        allyWorkerRigs.forEach((r) => {
          if (r.group.visible) r.updateAnimation(false, elapsed, true);
        });
        captiveRigs.forEach((r) => r.updateAnimation(false, elapsed, p6.workersFreed > 0));

        // Coronel Firmino Positioning
        const firminoAtThreshold =
          p6.confrontationStage === 'etapa_b_floresta_desperta' ||
          p6.confrontationStage === 'etapa_c_decisao';
        const firminoConcluded = p6.endingReached !== null;
        firminoRig.group.visible = !firminoConcluded;
        firminoBeacon.group.visible = firminoAtThreshold && !p6.firminoConfronted && !firminoConcluded;
        if (firminoBeacon.group.visible) {
          firminoBeacon.beaconGroup.rotation.y = elapsed * 1.5;
          firminoBeacon.beaconGroup.position.y = 2.45 + Math.sin(elapsed * 2.8) * 0.14;
        }
        if (firminoAtThreshold) {
          firminoRig.group.position.set(11.5, ultimoGroundHeightAt(11.5, 2.5), 2.5);
          firminoRig.group.rotation.y = Math.atan2(px - 11.5, pz - 2.5);
        } else {
          firminoRig.group.position.set(22.2, ultimoGroundHeightAt(22.2, -17.5), -17.5);
        }
        firminoRig.updateAnimation(false, elapsed);

        // Bridge Defense Beacon & Interactive Ground Marker Rings
        const bridgeDone =
          p6.completedObjectives.includes('c6_defender_ponte') ||
          p6.confrontationStage === 'etapa_b_floresta_desperta' ||
          p6.confrontationStage === 'etapa_c_decisao' ||
          p6.confrontationStage === 'concluido';
        bridgeDefenseBeacon.beaconGroup.visible = !bridgeDone;
        if (!bridgeDone) {
          bridgeDefenseBeacon.beaconGroup.rotation.y = elapsed * 1.6;
          bridgeDefenseBeacon.beaconGroup.position.y = 2.15 + Math.sin(elapsed * 3.0) * 0.14;
          bridgeDefenseBeacon.light.color.setHex(
            p6.confrontationStage === 'etapa_a_invasao' ? 0xff7043 : 0xf2a84b
          );
          bridgeDefenseBeacon.light.intensity =
            p6.confrontationStage === 'etapa_a_invasao' ? 3.2 : 2.3;
        } else {
          bridgeDefenseBeacon.light.color.setHex(0x62e6b8);
          bridgeDefenseBeacon.light.intensity = 1.4;
        }

        for (let i = 0; i < CHAPTER6_WORLD_POINTS.length; i++) {
          const wp = CHAPTER6_WORLD_POINTS[i];
          const ring = markerRings.get(wp.id);
          if (!ring) continue;
          if (wp.id === 'c6_coronel_firmino_final') {
            ring.visible = firminoAtThreshold && !p6.firminoConfronted && !firminoConcluded;
          } else if (wp.id === 'c6_posto_defesa_ponte') {
            ring.visible = !bridgeDone;
          } else {
            ring.visible = wp.repeatable || !interactedRef.current.has(wp.id);
          }
          if (ring.visible) {
            const mat = ring.material as THREE.MeshBasicMaterial;
            const pulse = 0.94 + Math.sin(elapsed * 3.1 + i * 0.7) * 0.08;
            ring.scale.set(pulse, pulse, 1);
            mat.opacity = 0.56 + Math.sin(elapsed * 3.1 + i * 0.7) * 0.22;
          }
        }

        // Guardians: Mapinguari & Cobra Grande Positions
        const awakening =
          p6.confrontationStage === 'etapa_b_floresta_desperta' ||
          p6.confrontationStage === 'etapa_c_decisao' ||
          p6.endingReached === 'equilibrio_restaurado' ||
          p6.endingReached === 'sacrificio_floresta';
        if (awakening) {
          mapinguariRig.group.visible = true;
          mapinguariRig.group.position.set(-4.2, ultimoGroundHeightAt(-4.2, -2.5), -2.5);
          mapinguariRig.group.rotation.y = Math.atan2(4.2, 2.5);
          mapinguariRig.updateAnimation('observando' as never, false, elapsed, delta);

          cobraRig.group.visible = true;
          cobraRig.group.position.set(5.6, ULTIMO_WATER_Y, 4.5);
          cobraRig.group.rotation.y = Math.atan2(-5.6, -4.5);
          cobraRig.updateAnimation('apaziguada', 0.92, elapsed);
        } else {
          mapinguariRig.group.visible = p6.endingReached !== 'encante_perdido';
          mapinguariRig.group.position.set(-17.5, ultimoGroundHeightAt(-17.5, -14.5), -14.5);
          mapinguariRig.group.rotation.y = Math.sin(elapsed * 0.4) * 0.4 + 1.1;
          mapinguariRig.updateAnimation('patrulhando', false, elapsed, delta);

          cobraRig.group.visible = p6.endingReached !== 'encante_perdido';
          const cx = -5.0 + Math.cos(elapsed * 0.35) * 2.2;
          const cz = 22.0 + Math.sin(elapsed * 0.35) * 1.8;
          cobraRig.group.position.set(cx, ULTIMO_WATER_Y, cz);
          cobraRig.group.rotation.y = elapsed * 0.35 + Math.PI * 0.5;
          cobraRig.updateAnimation('observando', 0.62, elapsed);
        }

        // Camp Guards Patrol Update (paused/hidden after ending reached)
        let maxDanger: DangerLevel = 'seguro';
        let closestThreatDist = 35;
        let threatSource = 'O Último Encante';

        if (p6.endingReached === null) {
          campGuardsAI.forEach((ai, idx) => {
            const stepRes = ai.update({
              delta,
              elapsed,
              playerX: px,
              playerZ: pz,
              playerMoving: moved,
              playerSprinting: isSprinting,
              playerCrouching: isCrouching,
              lanternOn: lanternRef.current.on && lanternRef.current.oil > 0,
              smokeActive: smokeTimer > 0,
              inCanoe: false,
              obstacles,
              recentNoise: null,
            });
            const rig = campGuardRigs[idx];
            rig.group.visible = true;
            rig.group.position.set(ai.x, ultimoGroundHeightAt(ai.x, ai.z), ai.z);
            rig.group.rotation.y = ai.yaw;
            rig.updateAnimation(stepRes.moved, elapsed);

            if (stepRes.distanceToPlayer < closestThreatDist) {
              closestThreatDist = stepRes.distanceToPlayer;
            }
            if (ai.state === 'perseguindo') {
              maxDanger = 'perseguicao';
              threatSource = 'Guardas de Firmino';
            } else if (ai.state === 'alerta' && maxDanger === 'seguro') {
              maxDanger = 'alerta';
              threatSource = 'Patrulha em Alerta';
            }
            if (stepRes.attackLanded && campDamageCooldown <= 0) {
              campDamageCooldown = 1.8;
              if (dodgeTimer <= 0 && !isDefending) {
                animController.triggerOneShot('hit');
              }
              callbacksRef.current.onPlayerDamaged(12, dodgeTimer > 0, isDefending);
            }
          });
        } else {
          campGuardRigs.forEach((r) => {
            r.group.visible = false;
          });
        }

        // Defense Wave (Etapa A — Bridge Invasion)
        if (defenseWave.active) {
          const waveRes = defenseWave.update(delta, px, pz, smokeTimer > 0);
          maxDanger = 'perseguicao';
          threatSource = `Invasão na Ponte · Onda ${defenseWave.currentWave}/${defenseWave.totalWaves}`;
          waveGuardRigs.forEach((rig, idx) => {
            const u = defenseWave.units[idx];
            if (u && !u.defeated) {
              rig.group.visible = true;
              const bY = ultimoBridgeSurfaceAt(u.x, u.z);
              const gY = bY !== null ? bY : ultimoGroundHeightAt(u.x, u.z);
              rig.group.position.set(u.x, gY, u.z);
              rig.group.rotation.y = u.yaw;
              rig.updateAnimation(u.stunTimer <= 0, elapsed);
              const dGuard = Math.hypot(u.x - px, u.z - pz);
              if (dGuard < closestThreatDist) closestThreatDist = dGuard;
            } else {
              rig.group.visible = false;
            }
          });

          if (waveRes.damageToPlayer > 0) {
            if (dodgeTimer <= 0 && !isDefending) {
              animController.triggerOneShot('hit');
            }
            callbacksRef.current.onPlayerDamaged(
              waveRes.damageToPlayer,
              dodgeTimer > 0,
              isDefending
            );
          }
          if (waveRes.waveCompleted) {
            if (waveRes.allWavesCleared) {
              callbacksRef.current.onDefenseWaveChange(defenseWave.totalWaves, true);
            } else {
              const nextW = defenseWave.currentWave + 1;
              defenseWave.startWave(nextW);
              callbacksRef.current.onDefenseWaveChange(nextW, false);
            }
          }
        } else {
          waveGuardRigs.forEach((r) => {
            r.group.visible = false;
          });
        }

        // Active Arrows Physics & Hit Detection
        for (let i = activeArrows.length - 1; i >= 0; i--) {
          const arrow = activeArrows[i];
          arrow.life -= delta;
          if (arrow.life <= 0) {
            scene.remove(arrow.mesh);
            activeArrows.splice(i, 1);
            continue;
          }
          if (!arrow.stuck) {
            arrow.vel.y -= 9.5 * delta;
            _arrowNext.copy(arrow.pos).addScaledVector(arrow.vel, delta);
            const gY = ultimoGroundHeightAt(_arrowNext.x, _arrowNext.z);

            let hitSomething = false;
            // Hit Camp Guards
            for (let g = 0; g < campGuardsAI.length; g++) {
              const guard = campGuardsAI[g];
              if (Math.hypot(_arrowNext.x - guard.x, _arrowNext.z - guard.z) < 1.15 && _arrowNext.y < gY + 2.1) {
                guard.stun(5.5);
                audioEngine.playArrowImpact('wood');
                callbacksRef.current.onGuardStunned();
                arrow.stuck = true;
                arrow.life = 0.6;
                hitSomething = true;
                break;
              }
            }
            // Hit Defense Wave Guards
            if (!hitSomething && defenseWave.active) {
              const bArrowY = ultimoBridgeSurfaceAt(_arrowNext.x, _arrowNext.z);
              const maxHitY = (bArrowY !== null ? Math.max(gY, bArrowY) : gY) + 2.3;
              for (let u = 0; u < defenseWave.units.length; u++) {
                const unit = defenseWave.units[u];
                if (
                  !unit.defeated &&
                  Math.hypot(_arrowNext.x - unit.x, _arrowNext.z - unit.z) < 1.35 &&
                  _arrowNext.y < maxHitY
                ) {
                  defenseWave.damageUnit(u, 1);
                  audioEngine.playArrowImpact('wood');
                  callbacksRef.current.onGuardStunned();
                  arrow.stuck = true;
                  arrow.life = 0.5;
                  hitSomething = true;
                  break;
                }
              }
            }

            if (!hitSomething && _arrowNext.y <= gY + 0.05) {
              _arrowNext.y = gY + 0.05;
              arrow.stuck = true;
            }
            arrow.pos.copy(_arrowNext);
            arrow.mesh.position.copy(arrow.pos);
            if (!arrow.stuck && arrow.vel.lengthSq() > 0.01) {
              arrow.mesh.lookAt(arrow.pos.clone().add(arrow.vel));
            }
          }
        }

        // Nearby Interactive WorldPoint Check
        let closestPoint: WorldPoint | null = null;
        let closestPointDist = Infinity;
        for (const wp of CHAPTER6_WORLD_POINTS) {
          if (!wp.repeatable && interactedRef.current.has(wp.id)) continue;
          // Gate confrontation & core decision visibility cleanly
          if (
            wp.id === 'c6_coronel_firmino_final' &&
            p6.confrontationStage !== 'etapa_b_floresta_desperta' &&
            p6.confrontationStage !== 'etapa_c_decisao'
          ) {
            continue;
          }
          const dist = Math.hypot(px - wp.position[0], pz - wp.position[1]);
          if (dist <= wp.radius && dist < closestPointDist) {
            closestPointDist = dist;
            if (wp.id === 'c6_posto_defesa_ponte') {
              const alive = defenseWave.getAliveCount();
              closestPoint = {
                ...wp,
                actionLabel:
                  p6.confrontationStage === 'inactive'
                    ? 'Iniciar Etapa A · Repelir invasão na Ponte (6, -1)'
                    : p6.confrontationStage === 'etapa_a_invasao'
                    ? `Etapa A (Onda ${defenseWave.currentWave}/3 · ${alive} invasor${alive === 1 ? '' : 'es'}) — [E] Reforçar Barricada / [F] Atirar`
                    : 'Ponte defendida · Siga para Firmino (11, 2)',
              };
            } else {
              closestPoint = wp;
            }
          }
        }
        if (
          nearbyPointRef.current?.id !== closestPoint?.id ||
          nearbyPointRef.current?.actionLabel !== closestPoint?.actionLabel
        ) {
          nearbyPointRef.current = closestPoint;
          callbacksRef.current.onNearbyPointChange(closestPoint);
        }

        // Threat Telemetry Push
        telemetryTimer += delta;
        if (telemetryTimer >= 0.25) {
          telemetryTimer = 0;
          callbacksRef.current.onThreatUpdate({
            state: awakening ? 'apaziguada' : 'observando',
            dangerLevel: maxDanger,
            distance: Math.round(closestThreatDist),
            showDistance: maxDanger !== 'seguro',
            angleRad: 0,
            sourceLabel: threatSource,
          });
        }
      }

      // Third-Person Follow Camera
      const camDist = virtualInputRef.current.aiming ? 3.8 : 6.4;
      const targetCamX = px + Math.sin(camYaw) * camDist * Math.cos(camPitch);
      const targetCamZ = pz + Math.cos(camYaw) * camDist * Math.cos(camPitch);
      const targetCamY = Math.max(
        ultimoGroundHeightAt(targetCamX, targetCamZ) + 0.8,
        py + 1.9 + Math.sin(camPitch) * camDist
      );
      _camGoal.set(targetCamX, targetCamY, targetCamZ);
      camera.position.lerp(_camGoal, 1 - Math.exp(-10 * delta));
      _lookTarget.set(px, py + 1.35, pz);
      camera.lookAt(_lookTarget);

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        yieldTimeoutId = window.setTimeout(() => {
          if (!disposed) rafId = window.requestAnimationFrame(tick);
        }, 42);
      } else {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(yieldTimeoutId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      renderer.domElement.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('mousemove', onMouseMove);
      renderer.domElement.removeEventListener('contextmenu', onContextMenu);
      renderer.domElement.removeEventListener('touchstart', onTouchStart);
      renderer.domElement.removeEventListener('touchmove', onTouchMove);
      renderer.domElement.removeEventListener('touchend', onTouchEnd);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      bridgeRef.current = null;
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        const mat = mesh.material;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else if (mat) mat.dispose();
      });
      animController.dispose();
      playerRig.dispose();
      mapinguariRig.mixer.stopAllAction();
      envTarget.dispose();
      textures.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [characterId, moveSpeed, bridgeRef, virtualInputRef]);

  if (webglError) {
    return (
      <div className="w-full h-screen bg-[#0a110e] text-[#e7e2d4] flex items-center justify-center p-6 text-center">
        <p className="max-w-md text-sm">{webglError}</p>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className="w-full h-screen overflow-hidden touch-none select-none cursor-grab active:cursor-grabbing"
    />
  );
};
