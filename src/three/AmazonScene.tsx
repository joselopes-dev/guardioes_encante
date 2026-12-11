import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MapinguariAIController, NoiseEvent, ObstacleCircle } from '../ai/mapinguariAI';
import { audioEngine } from '../audio/ambientAudio';
import { ENVIRONMENTAL_TARGETS, WORLD_POINTS } from '../data/gameData';
import {
  AnimationStateName,
  CharacterId,
  DangerLevel,
  EncounterPhase,
  FacialExpression,
  GameSettings,
  ThreatTelemetry,
  WorldPoint,
} from '../types/game';
import { CharacterAnimationController } from './characterAnimations';
import { buildSkeletalCharacterRig } from './characterRig';
import {
  buildAncestralMarker,
  buildArrowMesh,
  buildEnvironmentalTargetMesh,
  buildGiantTree,
  buildMapinguariModel,
  buildMapinguariTracks,
  buildMysticBarrier,
  buildPassageGateway,
  buildSmokeCloud,
  buildTapiriShelter,
  groundHeightAt,
} from './models';
import { buildCanoeModel } from './riverModels';
import { createProceduralTextures } from './textures';

export interface VirtualInputState {
  moveX: number;
  moveY: number;
  sprinting: boolean;
  aiming: boolean;
  defending: boolean;
  crouching?: boolean;
  jumpRequested?: boolean;
}

export interface SceneControlBridge {
  fireArrow: () => boolean;
  triggerDodge: () => boolean;
  triggerJump: () => boolean;
  triggerSkill: () => void;
  triggerVictory: () => void;
  activateSmoke: () => void;
  activateBarrier: () => void;
  activateVision: () => void;
  awakenMapinguari: (forceChase?: boolean) => void;
}

interface ActiveArrow {
  mesh: THREE.Group;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  stuck: boolean;
}

interface AmazonSceneProps {
  characterId: CharacterId;
  initialPosition: [number, number, number];
  initialYaw: number;
  moveSpeed: number;
  settings: GameSettings;
  lanternOn: boolean;
  lanternOil: number;
  arrowCount: number;
  playerHealthRatio?: number;
  playerStaminaRatio?: number;
  playerSanityRatio?: number;
  interactedIds: string[];
  encounterPhase: EncounterPhase;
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
  onEnvironmentalHit: (targetId: string, kind: 'hive' | 'resin_pot' | 'tin_cup', stunned: boolean) => void;
  onPlayerDamaged: (damage: number, blocked: boolean, dodged: boolean) => void;
  onThreatUpdate: (telemetry: ThreatTelemetry) => void;
  onAimStateChange: (aiming: boolean) => void;
  onCharacterExpressionChange?: (expr: FacialExpression, animState: AnimationStateName) => void;
  onSceneReady?: () => void;
}

// Pre-allocated math helpers at module scope (zero GC inside animation loop)
const _moveVec = new THREE.Vector3();
const _camGoal = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();
const _aimDir = new THREE.Vector3();
const _arrowNext = new THREE.Vector3();
const _dummy = new THREE.Object3D();
const _tintColor = new THREE.Color();

export const AmazonScene: React.FC<AmazonSceneProps> = ({
  characterId,
  initialPosition,
  initialYaw,
  moveSpeed,
  settings,
  lanternOn,
  lanternOil,
  arrowCount,
  playerHealthRatio = 1,
  playerStaminaRatio = 1,
  playerSanityRatio = 1,
  interactedIds,
  encounterPhase,
  paused,
  virtualInputRef,
  bridgeRef,
  onPlayerMove,
  onNearbyPointChange,
  onInteractRequest,
  onArrowFired,
  onEnvironmentalHit,
  onPlayerDamaged,
  onThreatUpdate,
  onAimStateChange,
  onCharacterExpressionChange,
  onSceneReady,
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

  const interactedRef = useRef<Set<string>>(new Set(interactedIds));
  interactedRef.current = new Set(interactedIds);

  const encounterRef = useRef<EncounterPhase>(encounterPhase);
  encounterRef.current = encounterPhase;

  const callbacksRef = useRef({
    onPlayerMove,
    onNearbyPointChange,
    onInteractRequest,
    onArrowFired,
    onEnvironmentalHit,
    onPlayerDamaged,
    onThreatUpdate,
    onAimStateChange,
    onCharacterExpressionChange,
    onSceneReady,
  });
  callbacksRef.current = {
    onPlayerMove,
    onNearbyPointChange,
    onInteractRequest,
    onArrowFired,
    onEnvironmentalHit,
    onPlayerDamaged,
    onThreatUpdate,
    onAimStateChange,
    onCharacterExpressionChange,
    onSceneReady,
  };

  const nearbyPointRef = useRef<WorldPoint | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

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
      setWebglError('Não foi possível inicializar o contexto gráfico 3D neste dispositivo.');
      return;
    }

    const initialW = container.clientWidth || window.innerWidth;
    const initialH = container.clientHeight || window.innerHeight;
    renderer.setSize(initialW, initialH);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    const getTargetPixelRatio = () => {
      if (isSoftwareGl) return 1;
      const q = settingsRef.current.graphicsQuality;
      if (q === 'low') return 1;
      if (q === 'medium') return Math.min(window.devicePixelRatio, 1.5);
      return Math.min(window.devicePixelRatio, 2);
    };

    renderer.setPixelRatio(getTargetPixelRatio());
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('O contexto gráfico 3D foi suspenso pelo navegador.');
    };
    const handleContextRestored = () => setWebglError(null);
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const fogColor = new THREE.Color(0x0c1712);
    const scene = new THREE.Scene();
    scene.background = fogColor;
    const baseFogDensity = 0.036;
    const fog = new THREE.FogExp2(
      fogColor.getHex(),
      baseFogDensity * settingsRef.current.fogDensity
    );
    scene.fog = fog;

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.35;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(54, initialW / initialH, 0.2, 160);
    const textures = createProceduralTextures(renderer.capabilities.getMaxAnisotropy());

    // Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0x527366, 0x1a150e, 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xc8d9c8, 1.55);
    keyLight.position.set(18, 28, 14);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 75;
    keyLight.shadow.camera.left = -28;
    keyLight.shadow.camera.right = 28;
    keyLight.shadow.camera.top = 28;
    keyLight.shadow.camera.bottom = -28;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x4f7c66, 0.55);
    rimLight.position.set(-22, 14, -18);
    scene.add(rimLight);

    // Terrain
    const terrainGeo = new THREE.PlaneGeometry(110, 110, 72, 72);
    terrainGeo.rotateX(-Math.PI / 2);
    const posAttr = terrainGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const vx = posAttr.getX(i);
      const vz = posAttr.getZ(i);
      posAttr.setY(i, groundHeightAt(vx, vz));
    }
    terrainGeo.computeVertexNormals();

    const terrainMat = new THREE.MeshStandardMaterial({
      map: textures.groundMap,
      bumpMap: textures.groundBump,
      bumpScale: 0.18,
      roughness: 0.88,
      metalness: 0.04,
    });
    const terrain = new THREE.Mesh(terrainGeo, terrainMat);
    terrain.receiveShadow = true;
    scene.add(terrain);

    // Creek Water
    const waterGeo = new THREE.PlaneGeometry(14, 100, 8, 24);
    waterGeo.rotateX(-Math.PI / 2);
    const waterMat = new THREE.MeshPhysicalMaterial({
      map: textures.waterMap,
      color: 0x26382d,
      roughness: 0.14,
      metalness: 0.15,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
      transparent: true,
      opacity: 0.88,
    });
    const creekWater = new THREE.Mesh(waterGeo, waterMat);
    creekWater.position.set(18.8, -0.45, 0);
    creekWater.receiveShadow = true;
    scene.add(creekWater);

    // Tapiri Shelter
    const tapiri = buildTapiriShelter(textures);
    const tapiriX = -5.5;
    const tapiriZ = -4.5;
    tapiri.group.position.set(tapiriX, groundHeightAt(tapiriX, tapiriZ), tapiriZ);
    tapiri.group.rotation.y = 0.42;
    scene.add(tapiri.group);

    // Hero Trees & Obstacles
    const heroTreeSpecs: { x: number; z: number; scale: number; latex: boolean; seed: number }[] = [
      { x: 8.5, z: -7.2, scale: 1.05, latex: true, seed: 1 },
      { x: -10.5, z: -9.0, scale: 1.25, latex: true, seed: 2 },
      { x: 5.5, z: 7.8, scale: 1.15, latex: false, seed: 3 },
      { x: -12.0, z: 5.8, scale: 0.95, latex: false, seed: 4 },
      { x: -1.5, z: -14.2, scale: 1.32, latex: false, seed: 5 },
      { x: 9.5, z: -13.8, scale: 1.18, latex: true, seed: 6 },
      { x: -16.5, z: -3.5, scale: 1.22, latex: false, seed: 7 },
      { x: 2.0, z: 14.5, scale: 1.12, latex: false, seed: 8 },
    ];

    const obstacles: ObstacleCircle[] = [
      { x: tapiriX - 0.5, z: tapiriZ - 0.3, r: 2.15 },
    ];

    heroTreeSpecs.forEach((spec) => {
      const tree = buildGiantTree(textures, {
        scale: spec.scale,
        withLatexCup: spec.latex,
        seed: spec.seed,
      });
      tree.position.set(spec.x, groundHeightAt(spec.x, spec.z) - 0.1, spec.z);
      scene.add(tree);
      obstacles.push({ x: spec.x, z: spec.z, r: 1.1 * spec.scale });
    });

    // Ancestral Shrine
    const shrine = buildAncestralMarker();
    shrine.position.set(14.5, groundHeightAt(14.5, -12.5), -12.5);
    scene.add(shrine);

    // Physical Passage Gateway to Chapter II (Rio das Almas)
    const passageGate = buildPassageGateway(textures, 'wood_trail');
    passageGate.position.set(15.6, groundHeightAt(15.6, 9.6), 9.6);
    passageGate.rotation.y = -Math.PI * 0.45;
    scene.add(passageGate);

    // Moored Escape Canoe near Cais do Igarapé for Missão 3 — A Última Travessia
    const escapeCanoe = buildCanoeModel(textures);
    escapeCanoe.group.position.set(15.0, -0.32, 7.2);
    escapeCanoe.group.rotation.y = Math.PI * 0.72;
    scene.add(escapeCanoe.group);

    // Mapinguari Tracks & Splintered Trunk
    const tracks = buildMapinguariTracks();
    tracks.position.set(2.8, groundHeightAt(2.8, -14.8), -14.8);
    tracks.rotation.y = 0.65;
    scene.add(tracks);

    const fallenTrunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.58, 4.6, 10),
      new THREE.MeshStandardMaterial({
        map: textures.barkMap,
        bumpMap: textures.barkBump,
        bumpScale: 0.15,
        roughness: 0.94,
      })
    );
    fallenTrunk.position.set(-14.2, groundHeightAt(-14.2, -11.5) + 0.42, -11.5);
    fallenTrunk.rotation.z = Math.PI / 2 - 0.15;
    fallenTrunk.rotation.y = 0.4;
    fallenTrunk.castShadow = true;
    scene.add(fallenTrunk);

    // Herb Cluster
    const herbCluster = new THREE.Group();
    const herbMat = new THREE.MeshStandardMaterial({
      color: 0x4ca667,
      emissive: 0x1b4228,
      emissiveIntensity: 0.45,
      roughness: 0.7,
    });
    for (let h = 0; h < 6; h++) {
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.65, 5), herbMat);
      const a = (h / 6) * Math.PI * 2;
      leaf.position.set(Math.cos(a) * 0.35, 0.25, Math.sin(a) * 0.35);
      leaf.rotation.z = Math.cos(a) * 0.45;
      leaf.rotation.x = Math.sin(a) * 0.45;
      herbCluster.add(leaf);
    }
    herbCluster.position.set(-12.0, groundHeightAt(-12.0, 5.8), 5.8);
    scene.add(herbCluster);

    // Tactical Environmental Targets (Hive, Resin Pot, Tin Cup)
    const targetStates = ENVIRONMENTAL_TARGETS.map((t) => {
      const mesh = buildEnvironmentalTargetMesh(t);
      mesh.position.set(
        t.position[0],
        groundHeightAt(t.position[0], t.position[2]) + t.position[1],
        t.position[2]
      );
      scene.add(mesh);
      return {
        def: t,
        mesh,
        worldPos: mesh.position.clone(),
        cooldown: 0,
      };
    });

    // Instanced Perimeter Trees, Ferns & Boulders
    const ringTreeCount = 72;
    const trunkGeo = new THREE.CylinderGeometry(0.42, 0.72, 13.5, 8);
    const trunkInstMat = new THREE.MeshStandardMaterial({
      map: textures.barkMap,
      roughness: 0.92,
    });
    const perimeterTrunks = new THREE.InstancedMesh(trunkGeo, trunkInstMat, ringTreeCount);
    perimeterTrunks.castShadow = !isSoftwareGl;
    perimeterTrunks.receiveShadow = true;

    const canopyGeo = new THREE.DodecahedronGeometry(3.4, 1);
    const canopyInstMat = new THREE.MeshStandardMaterial({
      map: textures.foliageMap,
      roughness: 0.86,
    });
    const perimeterCanopies = new THREE.InstancedMesh(canopyGeo, canopyInstMat, ringTreeCount);

    for (let i = 0; i < ringTreeCount; i++) {
      const angle = (i / ringTreeCount) * Math.PI * 2 + (i % 3) * 0.08;
      const radius = 25 + (i % 5) * 4.5 + Math.sin(i * 1.7) * 2.0;
      const tx = Math.cos(angle) * radius;
      const tz = Math.sin(angle) * radius;
      const ty = groundHeightAt(tx, tz);
      const s = 0.85 + ((i * 37) % 100) * 0.003;

      _dummy.position.set(tx, ty + 6.5 * s, tz);
      _dummy.rotation.set(0, (i * 1.1) % Math.PI, 0);
      _dummy.scale.set(s, s, s);
      _dummy.updateMatrix();
      perimeterTrunks.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(tx, ty + 13.0 * s, tz);
      _dummy.scale.set(s * 1.3, s * 0.85, s * 1.3);
      _dummy.updateMatrix();
      perimeterCanopies.setMatrixAt(i, _dummy.matrix);

      _tintColor.setHSL(0.35 + ((i % 7) - 3) * 0.012, 0.34, 0.22 + (i % 4) * 0.02);
      perimeterCanopies.setColorAt(i, _tintColor);
    }
    perimeterTrunks.computeBoundingSphere();
    perimeterCanopies.computeBoundingSphere();
    if (perimeterCanopies.instanceColor) perimeterCanopies.instanceColor.needsUpdate = true;
    scene.add(perimeterTrunks, perimeterCanopies);

    const fernCount = 160;
    const frondParts: THREE.BufferGeometry[] = [];
    for (let f = 0; f < 5; f++) {
      const ang = (f / 5) * Math.PI * 2;
      const blade = new THREE.PlaneGeometry(0.42, 1.05, 1, 4);
      const bPos = blade.attributes.position;
      for (let vi = 0; vi < bPos.count; vi++) {
        const py = Math.max(0, bPos.getY(vi) + 0.525);
        const arch = Math.pow(py / 1.05, 1.6) * 0.55;
        bPos.setZ(vi, arch);
        bPos.setY(vi, py * 0.72);
        bPos.setX(vi, bPos.getX(vi) * (1 - (py / 1.15) * 0.65));
      }
      blade.rotateX(0.55);
      blade.rotateY(ang);
      blade.computeVertexNormals();
      frondParts.push(blade);
    }
    const fernGeo = mergeGeometries(frondParts, false);
    frondParts.forEach((g) => g.dispose());
    const fernMat = new THREE.MeshStandardMaterial({
      map: textures.foliageMap,
      roughness: 0.78,
      side: THREE.DoubleSide,
    });
    const fernInst = new THREE.InstancedMesh(fernGeo, fernMat, fernCount);
    for (let i = 0; i < fernCount; i++) {
      const a = i * 2.39996;
      const r = 4.2 + Math.sqrt(i / fernCount) * 24.5;
      const fx = Math.cos(a) * r;
      const fz = Math.sin(a) * r;
      if (fx > 14.5 && fx < 23.0) {
        _dummy.scale.setScalar(0.001);
      } else {
        const fy = groundHeightAt(fx, fz);
        const s = 0.72 + ((i * 19) % 100) * 0.0055;
        _dummy.position.set(fx, fy - 0.02, fz);
        _dummy.rotation.set(0.06 * Math.sin(i), a, 0.06 * Math.cos(i));
        _dummy.scale.set(s, s, s);
      }
      _dummy.updateMatrix();
      fernInst.setMatrixAt(i, _dummy.matrix);
      _tintColor.setHSL(0.34 + (i % 5) * 0.015, 0.42, 0.24 + (i % 3) * 0.03);
      fernInst.setColorAt(i, _tintColor);
    }
    fernInst.computeBoundingSphere();
    if (fernInst.instanceColor) fernInst.instanceColor.needsUpdate = true;
    scene.add(fernInst);

    const rockCount = 32;
    const rockGeo = new THREE.DodecahedronGeometry(0.75, 0);
    const rockMat = new THREE.MeshStandardMaterial({
      color: 0x343a33,
      roughness: 0.94,
    });
    const rockInst = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
    for (let i = 0; i < rockCount; i++) {
      const a = i * 1.9 + 0.4;
      const r = 7 + (i % 7) * 3.1;
      const rx = Math.cos(a) * r;
      const rz = Math.sin(a) * r;
      const s = 0.65 + (i % 4) * 0.25;
      _dummy.position.set(rx, groundHeightAt(rx, rz) + 0.2 * s, rz);
      _dummy.rotation.set(i * 0.5, i * 0.8, 0);
      _dummy.scale.set(s * 1.2, s * 0.75, s);
      _dummy.updateMatrix();
      rockInst.setMatrixAt(i, _dummy.matrix);
    }
    rockInst.computeBoundingSphere();
    scene.add(rockInst);

    // World Point Beacons
    const pointBeacons = new Map<string, THREE.Mesh>();
    const beaconGeo = new THREE.TorusGeometry(0.45, 0.04, 8, 24);
    WORLD_POINTS.forEach((wp) => {
      const color =
        wp.category === 'clue'
          ? 0xd67e3a
          : wp.category === 'shrine'
          ? 0x5bd492
          : wp.category === 'passage'
          ? 0x62d6f0
          : wp.category === 'mission'
          ? 0x6ba7d6
          : 0xd9ad52;
      const mat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.75,
      });
      const ring = new THREE.Mesh(beaconGeo, mat);
      const wy = groundHeightAt(wp.position[0], wp.position[1]);
      ring.position.set(wp.position[0], wy + 1.85, wp.position[1]);
      ring.rotation.x = Math.PI / 2;
      scene.add(ring);
      pointBeacons.set(wp.id, ring);
    });

    // Rain, Mist & Fireflies
    const rainCount = 900;
    const rainPositions = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      rainPositions[i * 3] = (Math.random() - 0.5) * 44;
      rainPositions[i * 3 + 1] = Math.random() * 18;
      rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 44;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
    const rainMat = new THREE.PointsMaterial({
      color: 0xaec2b8,
      map: textures.fireflySprite,
      size: 0.12,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    const rainPoints = new THREE.Points(rainGeo, rainMat);
    rainPoints.frustumCulled = false;
    scene.add(rainPoints);

    const mistSprites: THREE.Sprite[] = [];
    for (let m = 0; m < 18; m++) {
      const spriteMat = new THREE.SpriteMaterial({
        map: textures.mistSprite,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(spriteMat);
      const mx = (Math.random() - 0.5) * 42;
      const mz = (Math.random() - 0.5) * 42;
      sprite.position.set(mx, groundHeightAt(mx, mz) + 1.25, mz);
      sprite.scale.set(9 + Math.random() * 6, 3.2 + Math.random() * 1.8, 1);
      sprite.userData = { baseX: mx, phase: Math.random() * Math.PI * 2 };
      scene.add(sprite);
      mistSprites.push(sprite);
    }

    const fireflyCount = 45;
    const fireflyPos = new Float32Array(fireflyCount * 3);
    for (let i = 0; i < fireflyCount; i++) {
      const fx = (Math.random() - 0.5) * 38;
      const fz = (Math.random() - 0.5) * 38;
      fireflyPos[i * 3] = fx;
      fireflyPos[i * 3 + 1] = groundHeightAt(fx, fz) + 0.8 + Math.random() * 2.4;
      fireflyPos[i * 3 + 2] = fz;
    }
    const fireflyGeo = new THREE.BufferGeometry();
    fireflyGeo.setAttribute('position', new THREE.BufferAttribute(fireflyPos, 3));
    const fireflyMat = new THREE.PointsMaterial({
      color: 0xe6e07c,
      map: textures.fireflySprite,
      size: 0.18,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const fireflies = new THREE.Points(fireflyGeo, fireflyMat);
    fireflies.frustumCulled = false;
    scene.add(fireflies);

    // Playable Skeletal Character Rig + 14-State AnimationController
    const playerRig = buildSkeletalCharacterRig(
      characterId,
      textures,
      renderer.capabilities.getMaxAnisotropy()
    );
    const animController = new CharacterAnimationController(
      playerRig.skeletonRoot,
      characterId === 'taina'
    );
    const playerPos = new THREE.Vector3(
      initialPosition[0],
      groundHeightAt(initialPosition[0], initialPosition[2]),
      initialPosition[2]
    );
    let playerYaw = initialYaw;
    playerRig.group.position.copy(playerPos);
    playerRig.group.rotation.y = playerYaw;
    scene.add(playerRig.group);

    // Mapinguari Creature Skeletal Rig + AI Controller
    const mapinguariRig = buildMapinguariModel(textures);
    const ai = new MapinguariAIController();
    ai.reset(encounterRef.current === 'dormant');
    mapinguariRig.group.position.set(ai.x, groundHeightAt(ai.x, ai.z), ai.z);
    scene.add(mapinguariRig.group);

    // Iara Ritual 3D FX Objects
    const smokeCloud = buildSmokeCloud(textures);
    smokeCloud.visible = false;
    scene.add(smokeCloud);

    const mysticBarrier = buildMysticBarrier();
    mysticBarrier.visible = false;
    scene.add(mysticBarrier);

    // Supernatural Vision Glow Beacon over Mapinguari
    const visionPulseRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.5, 0.08, 8, 24),
      new THREE.MeshBasicMaterial({
        color: 0xff7043,
        transparent: true,
        opacity: 0.85,
      })
    );
    visionPulseRing.rotation.x = Math.PI / 2;
    visionPulseRing.visible = false;
    scene.add(visionPulseRing);

    // Arrow Projectiles Pool
    const activeArrows: ActiveArrow[] = [];
    let recentNoise: NoiseEvent | null = null;
    let smokeTimer = 0;
    let barrierTimer = 0;
    let barrierCenterX = 0;
    let barrierCenterZ = 0;
    let visionTimer = 0;
    let dodgeTimer = 0;
    let dodgeDirX = 0;
    let dodgeDirZ = 0;
    let bowShotAnimTimer = 0;
    let isAimingKeyboard = false;
    let isAimingMouse = false;
    let isDefendingKey = false;
    let isCrouchingKey = false;
    let lastAimState = false;
    let playerVelY = 0;
    let isGrounded = true;
    let painExprTimer = 0;
    let reliefExprTimer = 0;
    let victoryExprTimer = 0;
    let deathFreezeTimer = 0;
    let prevEncounterPhase: EncounterPhase = encounterRef.current;
    let lastReportedExpr: FacialExpression = 'neutro';
    let lastReportedAnim: AnimationStateName = 'idle';

    // Camera & Loop State
    let camYaw = initialYaw;
    let camPitch = 0.42;
    let camDist = 6.8;
    let walkCycle = 0;
    let monsterWalkCycle = 0;
    let lastPlayerStepIdx = 0;
    let lastMonsterStepIdx = 0;
    let breathTimer = 0;
    let isDraggingCam = false;
    let dragDistance = 0;
    let lastPointerX = 0;
    let lastPointerY = 0;
    let activePointerId: number | null = null;
    let lastUiSyncTime = 0;

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const computePan = (tx: number, tz: number) => {
      const dx = tx - playerPos.x;
      const dz = tz - playerPos.z;
      const rightX = Math.cos(camYaw);
      const rightZ = -Math.sin(camYaw);
      const dist = Math.hypot(dx, dz) || 1;
      return Math.max(-1, Math.min(1, (dx * rightX + dz * rightZ) / dist));
    };

    const fireArrow = (): boolean => {
      if (characterId !== 'taina' || arrowCountRef.current <= 0 || bowShotAnimTimer > 0.1) {
        return false;
      }
      audioEngine.playBowShot();
      bowShotAnimTimer = 0.55;
      animController.triggerOneShot('bow_shoot', 0.08);
      callbacksRef.current.onArrowFired();

      camera.getWorldDirection(_aimDir);
      const spawnPos = playerPos.clone().add(new THREE.Vector3(0, 1.48, 0));
      spawnPos.addScaledVector(_aimDir, 0.55);

      const arrowMesh = buildArrowMesh();
      arrowMesh.position.copy(spawnPos);
      const vel = _aimDir.clone().multiplyScalar(28.0);
      vel.y += 1.4; // slight ballistic arc
      arrowMesh.lookAt(spawnPos.clone().add(vel));
      scene.add(arrowMesh);

      activeArrows.push({
        mesh: arrowMesh,
        pos: spawnPos,
        vel,
        life: 6.5,
        stuck: false,
      });

      if (activeArrows.length > 14) {
        const old = activeArrows.shift();
        if (old) scene.remove(old.mesh);
      }
      return true;
    };

    const triggerDodge = (): boolean => {
      if (characterId !== 'taina' || dodgeTimer > 0) return false;
      audioEngine.playDodge();
      dodgeTimer = 0.44;
      animController.triggerOneShot('dodge', 0.08);
      dodgeDirX = Math.cos(camYaw) * (Math.random() > 0.5 ? 1 : -1);
      dodgeDirZ = -Math.sin(camYaw) * (dodgeDirX > 0 ? 1 : -1);
      return true;
    };

    const triggerJump = (): boolean => {
      if (!isGrounded || dodgeTimer > 0) return false;
      isGrounded = false;
      playerVelY = 6.2;
      animController.triggerOneShot('jump', 0.08);
      return true;
    };

    const triggerSkill = () => {
      animController.triggerOneShot('skill', 0.12);
      reliefExprTimer = Math.max(reliefExprTimer, 1.6);
    };

    const triggerVictory = () => {
      animController.triggerOneShot('victory', 0.15);
      victoryExprTimer = 3.2;
    };

    bridgeRef.current = {
      fireArrow,
      triggerDodge,
      triggerJump,
      triggerSkill,
      triggerVictory,
      activateSmoke: () => {
        smokeTimer = 8.0;
        triggerSkill();
        audioEngine.playRitualSound('smoke');
      },
      activateBarrier: () => {
        barrierTimer = 6.5;
        barrierCenterX = playerPos.x;
        barrierCenterZ = playerPos.z;
        mysticBarrier.position.set(
          barrierCenterX,
          groundHeightAt(barrierCenterX, barrierCenterZ),
          barrierCenterZ
        );
        triggerSkill();
        audioEngine.playRitualSound('barrier');
      },
      activateVision: () => {
        visionTimer = 9.0;
        triggerSkill();
        audioEngine.playRitualSound('vision');
      },
      awakenMapinguari: (forceChase = false) => {
        if (forceChase) {
          ai.forceChase();
          audioEngine.playMapinguariGrowl(computePan(ai.x, ai.z), Math.hypot(ai.x - playerPos.x, ai.z - playerPos.z));
        } else if (ai.state === 'dormindo') {
          ai.state = 'farejando';
          ai.stateTimer = 0;
        }
      },
    };

    const keys: Record<string, boolean> = {};
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      keys[e.code] = true;
      if (pausedRef.current) return;
      if (e.code === 'KeyE') {
        if (nearbyPointRef.current) {
          callbacksRef.current.onInteractRequest(nearbyPointRef.current);
        }
      } else if (e.code === 'Space') {
        e.preventDefault();
        triggerJump();
      } else if (e.code === 'KeyZ' || e.code === 'ControlLeft') {
        isCrouchingKey = !isCrouchingKey;
      } else if (e.code === 'KeyV') {
        if (characterId === 'taina') isAimingKeyboard = !isAimingKeyboard;
      } else if (e.code === 'KeyF') {
        if (characterId === 'taina') fireArrow();
      } else if (e.code === 'KeyC') {
        if (characterId === 'taina') triggerDodge();
      } else if (e.code === 'KeyB') {
        if (characterId === 'taina') isDefendingKey = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
      if (e.code === 'KeyB') isDefendingKey = false;
    };
    const onWindowBlur = () => {
      Object.keys(keys).forEach((k) => {
        keys[k] = false;
      });
      isDefendingKey = false;
      isAimingMouse = false;
      isDraggingCam = false;
      activePointerId = null;
    };

    const onContextMenu = (e: MouseEvent) => e.preventDefault();

    const onPointerDown = (e: PointerEvent) => {
      audioEngine.unlock();
      if (pausedRef.current) return;
      if (e.button === 2 && characterId === 'taina') {
        isAimingMouse = true;
        return;
      }
      if (activePointerId === null) {
        activePointerId = e.pointerId;
        isDraggingCam = true;
        dragDistance = 0;
        lastPointerX = e.clientX;
        lastPointerY = e.clientY;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDraggingCam || e.pointerId !== activePointerId) return;
      const dx = e.clientX - lastPointerX;
      const dy = e.clientY - lastPointerY;
      dragDistance += Math.abs(dx) + Math.abs(dy);
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;

      const sens = 0.0055 * settingsRef.current.cameraSensitivity;
      camYaw -= dx * sens;
      camPitch = THREE.MathUtils.clamp(camPitch + dy * sens * 0.75, 0.18, 1.05);
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.button === 2) {
        isAimingMouse = false;
      }
      if (e.pointerId === activePointerId) {
        // Left-click while aiming fires an arrow
        if (
          e.button === 0 &&
          dragDistance < 6 &&
          characterId === 'taina' &&
          (isAimingMouse || isAimingKeyboard || virtualInputRef.current.aiming)
        ) {
          fireArrow();
        }
        isDraggingCam = false;
        activePointerId = null;
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (pausedRef.current) return;
      camDist = THREE.MathUtils.clamp(camDist + e.deltaY * 0.005, 4.0, 12.0);
    };

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.setPixelRatio(getTargetPixelRatio());
      renderer.render(scene, camera);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);
    window.addEventListener('resize', onResize);
    renderer.domElement.addEventListener('contextmenu', onContextMenu);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: true });

    callbacksRef.current.onSceneReady?.();

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    let renderedPausedFrame = false;

    function afterDraw(cb: () => void) {
      if (disposed) return;
      frameId = window.setTimeout(() => {
        if (!disposed) frameId = requestAnimationFrame(cb);
      }, 80);
    }

    function tick() {
      if (disposed) return;
      if (pausedRef.current) {
        if (!renderedPausedFrame) {
          renderer.render(scene, camera);
          renderedPausedFrame = true;
        }
        frameId = window.setTimeout(tick, 120);
        return;
      }
      renderedPausedFrame = false;
      const delta = Math.min(clock.getDelta(), 0.08);
      const elapsed = clock.getElapsedTime();

      const curSettings = settingsRef.current;
      const encPhase = encounterRef.current;
      const encounterFogBoost =
        encPhase === 'fog_thickening' || encPhase === 'stalking'
          ? 1.28
          : encPhase === 'revealed' || encPhase === 'chase'
          ? 1.42
          : 1.0;
      fog.density = baseFogDensity * curSettings.fogDensity * encounterFogBoost;

      const targetPR = getTargetPixelRatio();
      if (Math.abs(renderer.getPixelRatio() - targetPR) > 0.05) {
        renderer.setPixelRatio(targetPR);
      }

      // Rain
      rainPoints.visible = curSettings.rainEnabled;
      if (curSettings.rainEnabled) {
        const rPos = rainGeo.attributes.position as THREE.BufferAttribute;
        const arr = rPos.array as Float32Array;
        const activeCount =
          curSettings.graphicsQuality === 'low'
            ? 350
            : curSettings.graphicsQuality === 'medium'
            ? 650
            : rainCount;
        rainGeo.setDrawRange(0, activeCount);
        for (let i = 0; i < activeCount; i++) {
          arr[i * 3 + 1] -= delta * 15.5;
          if (arr[i * 3 + 1] < -1) {
            arr[i * 3] = playerPos.x + (Math.random() - 0.5) * 34;
            arr[i * 3 + 1] = 14 + Math.random() * 4;
            arr[i * 3 + 2] = playerPos.z + (Math.random() - 0.5) * 34;
          }
        }
        rPos.needsUpdate = true;
      }

      for (let m = 0; m < mistSprites.length; m++) {
        const sp = mistSprites[m];
        const { baseX, phase } = sp.userData as { baseX: number; phase: number };
        sp.position.x = baseX + Math.sin(elapsed * 0.2 + phase) * 2.1;
      }
      textures.waterMap.offset.y = (elapsed * 0.08) % 1;
      tapiri.fireLight.intensity =
        7.2 + Math.sin(elapsed * 8.5) * 0.8 + Math.cos(elapsed * 13) * 0.4;

      const lanternState = lanternRef.current;
      const lanternActive = lanternState.on && lanternState.oil > 0;
      if (playerRig.lanternLight && playerRig.lanternFlameMesh) {
        const baseIntensity = characterId === 'iara' ? 2.85 : 2.2;
        playerRig.lanternLight.intensity = lanternActive
          ? baseIntensity + Math.sin(elapsed * 10.2) * 0.28
          : 0;
        const flameMat = playerRig.lanternFlameMesh.material as THREE.MeshStandardMaterial;
        flameMat.emissiveIntensity = lanternActive ? 1.85 : 0;
      }

      const isAiming =
        characterId === 'taina' &&
        (isAimingMouse || isAimingKeyboard || virtualInputRef.current.aiming);
      if (isAiming !== lastAimState) {
        lastAimState = isAiming;
        callbacksRef.current.onAimStateChange(isAiming);
      }
      const isDefending =
        characterId === 'taina' && (isDefendingKey || virtualInputRef.current.defending);

      let isMoving = false;
      let isSprinting = false;

      if (!pausedRef.current) {
        // Cooldowns & Active FX Timers
        smokeTimer = Math.max(0, smokeTimer - delta);
        barrierTimer = Math.max(0, barrierTimer - delta);
        visionTimer = Math.max(0, visionTimer - delta);
        dodgeTimer = Math.max(0, dodgeTimer - delta);
        bowShotAnimTimer = Math.max(0, bowShotAnimTimer - delta);
        painExprTimer = Math.max(0, painExprTimer - delta);
        reliefExprTimer = Math.max(0, reliefExprTimer - delta);
        victoryExprTimer = Math.max(0, victoryExprTimer - delta);
        deathFreezeTimer = Math.max(0, deathFreezeTimer - delta);

        playerRig.setWetness(curSettings.rainEnabled);

        if (virtualInputRef.current.jumpRequested) {
          virtualInputRef.current.jumpRequested = false;
          triggerJump();
        }

        if (prevEncounterPhase !== encPhase) {
          if (encPhase === 'escaped') {
            reliefExprTimer = 3.0;
          }
          prevEncounterPhase = encPhase;
        }

        smokeCloud.visible = smokeTimer > 0;
        if (smokeCloud.visible) {
          smokeCloud.position.copy(playerPos);
          smokeCloud.rotation.y += delta * 0.6;
        }
        mysticBarrier.visible = barrierTimer > 0;
        if (mysticBarrier.visible) {
          mysticBarrier.rotation.y += delta * 1.1;
        }

        targetStates.forEach((ts) => {
          ts.cooldown = Math.max(0, ts.cooldown - delta);
          ts.mesh.visible = ts.cooldown <= 0;
        });

        // Player Movement & Jump/Crouch Locomotion
        const vInput = virtualInputRef.current;
        const isCrouching =
          !isAiming && !isDefending && (isCrouchingKey || Boolean(vInput.crouching));

        let inputX = 0;
        let inputZ = 0;
        if (keys['KeyW'] || keys['ArrowUp']) inputZ += 1;
        if (keys['KeyS'] || keys['ArrowDown']) inputZ -= 1;
        if (keys['KeyA'] || keys['ArrowLeft']) inputX -= 1;
        if (keys['KeyD'] || keys['ArrowRight']) inputX += 1;

        if (Math.abs(vInput.moveX) > 0.08 || Math.abs(vInput.moveY) > 0.08) {
          inputX += vInput.moveX;
          inputZ += vInput.moveY;
        }

        const inputLen = Math.hypot(inputX, inputZ);
        if (deathFreezeTimer > 0) {
          isMoving = false;
          isSprinting = false;
        } else if (dodgeTimer > 0) {
          isMoving = true;
          isSprinting = true;
          playerPos.x += dodgeDirX * 11.5 * delta;
          playerPos.z += dodgeDirZ * 11.5 * delta;
        } else if (inputLen > 0.05) {
          isMoving = true;
          const normX = inputX / Math.max(1, inputLen);
          const normZ = inputZ / Math.max(1, inputLen);

          isSprinting =
            !isAiming &&
            !isDefending &&
            !isCrouching &&
            Boolean(keys['ShiftLeft'] || keys['ShiftRight'] || vInput.sprinting);
          const speedMod =
            isAiming || isDefending
              ? 0.62
              : isCrouching
              ? 0.56
              : isSprinting
              ? 1.48
              : 1.0;
          const speed = moveSpeed * speedMod;

          const sinY = Math.sin(camYaw);
          const cosY = Math.cos(camYaw);
          _moveVec.set(
            normX * cosY - normZ * sinY,
            0,
            -normX * sinY - normZ * cosY
          );

          playerPos.x += _moveVec.x * speed * delta;
          playerPos.z += _moveVec.z * speed * delta;

          const targetYaw = isAiming
            ? camYaw + Math.PI
            : Math.atan2(_moveVec.x, _moveVec.z);
          let diff = targetYaw - playerYaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          playerYaw += diff * (1 - Math.exp(-10 * delta));

          if (isGrounded) {
            walkCycle += delta * (isSprinting ? 11.5 : isCrouching ? 5.2 : 7.8);
            const stepIndex = Math.floor(walkCycle / Math.PI);
            if (stepIndex !== lastPlayerStepIdx) {
              lastPlayerStepIdx = stepIndex;
              if (!isCrouching) audioEngine.playFootstep(playerPos.x > 12);
            }
          }
        } else if (isAiming) {
          const targetYaw = camYaw + Math.PI;
          let diff = targetYaw - playerYaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          playerYaw += diff * (1 - Math.exp(-12 * delta));
        }

        // Clamp player to perimeter & obstacles
        playerPos.x = Math.min(16.4, playerPos.x);
        const distFromCenter = Math.hypot(playerPos.x, playerPos.z);
        if (distFromCenter > 22.5) {
          const factor = 22.5 / distFromCenter;
          playerPos.x *= factor;
          playerPos.z *= factor;
        }
        for (let o = 0; o < obstacles.length; o++) {
          const obs = obstacles[o];
          const dx = playerPos.x - obs.x;
          const dz = playerPos.z - obs.z;
          const d = Math.hypot(dx, dz);
          if (d < obs.r && d > 0.001) {
            playerPos.x = obs.x + (dx / d) * obs.r;
            playerPos.z = obs.z + (dz / d) * obs.r;
          }
        }

        // Vertical Jump Physics + Grounded Landing Detection
        const groundY = groundHeightAt(playerPos.x, playerPos.z);
        if (!isGrounded) {
          playerVelY -= 18.0 * delta;
          playerPos.y += playerVelY * delta;
          if (playerPos.y <= groundY) {
            playerPos.y = groundY;
            playerVelY = 0;
            isGrounded = true;
            animController.triggerOneShot('land', 0.06);
            audioEngine.playFootstep(playerPos.x > 12);
          }
        } else {
          playerPos.y = groundY;
        }

        // Show drawn arrow during bow aim / shoot
        if (playerRig.drawnArrowMesh) {
          playerRig.drawnArrowMesh.visible =
            (isAiming || bowShotAnimTimer > 0.15) && arrowCountRef.current > 0;
        }

        // Drive 14-State Skeletal AnimationMixer
        const canInterruptOneShot =
          (animController.currentState === 'victory' || animController.currentState === 'land') &&
          (isMoving || isAiming || isDefending || isCrouching);
        const auditLock = Boolean((window as unknown as { __ENCANTE_AUDIT_LOCK__?: boolean }).__ENCANTE_AUDIT_LOCK__);
        if (!auditLock) {
          if (deathFreezeTimer > 0) {
            animController.transitionTo('death', 0.1);
          } else if (!isGrounded) {
            animController.transitionTo('jump', 0.1);
          } else if (!animController.isOneShotActive() || canInterruptOneShot) {
            if (isDefending) {
              animController.transitionTo('defend', 0.14);
            } else if (isAiming) {
              animController.transitionTo('bow_shoot', 0.14);
              animController.actions.bow_shoot.time = 0.16;
            } else if (isCrouching) {
              animController.transitionTo(isMoving ? 'stealth' : 'crouch', 0.18);
            } else if (isMoving) {
              animController.transitionTo(isSprinting ? 'run' : 'walk', 0.16);
            } else {
              animController.transitionTo('idle', 0.2);
            }
          }
          animController.update(delta);
        }

        playerRig.group.position.copy(playerPos);
        playerRig.group.rotation.y = playerYaw;
        playerRig.updateLOD(camera);

        // Arrow Physics & Environmental Hit Detection
        for (let a = activeArrows.length - 1; a >= 0; a--) {
          const arrow = activeArrows[a];
          arrow.life -= delta;
          if (arrow.life <= 0) {
            scene.remove(arrow.mesh);
            activeArrows.splice(a, 1);
            continue;
          }
          if (arrow.stuck) continue;

          arrow.vel.y -= 9.8 * delta;
          _arrowNext.copy(arrow.pos).addScaledVector(arrow.vel, delta);
          arrow.mesh.lookAt(_arrowNext);
          arrow.pos.copy(_arrowNext);
          arrow.mesh.position.copy(arrow.pos);

          // Check environmental tactical targets
          let hitHandled = false;
          for (let t = 0; t < targetStates.length; t++) {
            const ts = targetStates[t];
            if (ts.cooldown > 0) continue;
            if (arrow.pos.distanceTo(ts.worldPos) <= ts.def.radius + 0.45) {
              hitHandled = true;
              ts.cooldown = ts.def.kind === 'tin_cup' ? 4 : 18;
              if (ts.def.kind === 'tin_cup') {
                audioEngine.playArrowImpact('metal');
                recentNoise = {
                  x: ts.worldPos.x,
                  z: ts.worldPos.z,
                  radius: ts.def.effectRadius,
                  timestamp: elapsed,
                };
                callbacksRef.current.onEnvironmentalHit(ts.def.id, 'tin_cup', false);
              } else {
                audioEngine.playArrowImpact(ts.def.kind === 'hive' ? 'hive' : 'wood');
                const mDist = Math.hypot(ai.x - ts.worldPos.x, ai.z - ts.worldPos.z);
                const stunned = mDist <= ts.def.effectRadius;
                if (stunned) {
                  ai.stun(4.0);
                  audioEngine.playMapinguariGrowl(computePan(ai.x, ai.z), mDist);
                } else {
                  recentNoise = {
                    x: ts.worldPos.x,
                    z: ts.worldPos.z,
                    radius: 14,
                    timestamp: elapsed,
                  };
                }
                callbacksRef.current.onEnvironmentalHit(ts.def.id, ts.def.kind, stunned);
              }
              break;
            }
          }

          if (hitHandled) {
            scene.remove(arrow.mesh);
            activeArrows.splice(a, 1);
            continue;
          }

          // Hit Mapinguari body (alerts/staggers slightly, never kills)
          const mBodyDist = Math.hypot(arrow.pos.x - ai.x, arrow.pos.z - ai.z);
          if (mBodyDist < 1.35 && arrow.pos.y < groundHeightAt(ai.x, ai.z) + 3.2) {
            audioEngine.playArrowImpact('flesh');
            ai.alertToNoise(playerPos.x, playerPos.z, elapsed);
            scene.remove(arrow.mesh);
            activeArrows.splice(a, 1);
            continue;
          }

          // Ground hit
          const gy = groundHeightAt(arrow.pos.x, arrow.pos.z);
          if (arrow.pos.y <= gy) {
            arrow.pos.y = gy;
            arrow.mesh.position.y = gy;
            arrow.stuck = true;
            audioEngine.playArrowImpact('wood');
            recentNoise = {
              x: arrow.pos.x,
              z: arrow.pos.z,
              radius: 9.0,
              timestamp: elapsed,
            };
          }
        }

        // Update Mapinguari AI & Skeletal AnimationMixer
        const aiResult = ai.update({
          delta,
          elapsed,
          playerX: playerPos.x,
          playerZ: playerPos.z,
          playerMoving: isMoving,
          playerSprinting: isSprinting,
          playerCrouching: isCrouching,
          lanternOn: lanternActive,
          smokeActive: smokeTimer > 0,
          barrierActive: barrierTimer > 0,
          barrierCenterX,
          barrierCenterZ,
          barrierRadius: 3.4,
          obstacles,
          recentNoise,
          encounterAwakened: encPhase !== 'dormant' && encPhase !== 'silence',
        });

        const my = groundHeightAt(ai.x, ai.z);
        mapinguariRig.group.position.set(ai.x, my, ai.z);
        mapinguariRig.group.rotation.y = ai.yaw;
        mapinguariRig.updateAnimation(ai.state, aiResult.moved, elapsed, delta);

        if (aiResult.moved) {
          monsterWalkCycle += delta * (ai.state === 'perseguindo' ? 7.2 : 4.1);
          const mStepIdx = Math.floor(monsterWalkCycle / Math.PI);
          if (mStepIdx !== lastMonsterStepIdx) {
            lastMonsterStepIdx = mStepIdx;
            if (aiResult.distanceToPlayer < 26) {
              audioEngine.playMapinguariStep(
                computePan(ai.x, ai.z),
                aiResult.distanceToPlayer
              );
              if (Math.random() < 0.25) {
                audioEngine.playBranchSnap(
                  computePan(ai.x, ai.z),
                  aiResult.distanceToPlayer
                );
              }
            }
          }
        }

        // Positional heavy breathing & roars
        breathTimer += delta;
        if (breathTimer > 2.6 && aiResult.distanceToPlayer < 22 && ai.state !== 'dormindo') {
          breathTimer = 0;
          audioEngine.playMapinguariBreathing(
            computePan(ai.x, ai.z),
            aiResult.distanceToPlayer
          );
        }

        if (aiResult.roared) {
          audioEngine.playMapinguariGrowl(
            computePan(ai.x, ai.z),
            aiResult.distanceToPlayer
          );
        }

        if (aiResult.attackLanded) {
          const dodged = dodgeTimer > 0;
          const baseDmg = 28;
          const dmg = dodged ? 0 : isDefending ? Math.round(baseDmg * 0.3) : baseDmg;
          if (!dodged && dmg > 0) {
            painExprTimer = 1.6;
            if (vitalsRef.current.healthRatio <= 0.28) {
              deathFreezeTimer = 1.05;
              animController.triggerOneShot('death', 0.1);
            } else {
              animController.triggerOneShot('hit', 0.08);
            }
          }
          callbacksRef.current.onPlayerDamaged(dmg, isDefending, dodged);
        }

        // Dynamic Facial Expressions for Iara & Tainá
        let activeExpr: FacialExpression = 'neutro';
        if (painExprTimer > 0) {
          activeExpr = 'dor';
        } else if (victoryExprTimer > 0) {
          activeExpr = characterId === 'taina' ? 'vitoria' : 'alivio';
        } else if (reliefExprTimer > 0) {
          activeExpr = 'alivio';
        } else if (
          ai.state === 'perseguindo' ||
          ai.state === 'atacando' ||
          vitalsRef.current.sanityRatio < 0.35
        ) {
          activeExpr =
            characterId === 'taina' && (isDefending || isAiming)
              ? 'raiva'
              : 'medo';
        } else if (isAiming || isDefending || isCrouching || animController.currentState === 'skill') {
          activeExpr = 'concentracao';
        } else if (vitalsRef.current.staminaRatio < 0.25) {
          activeExpr = 'cansaco';
        } else if (ai.state === 'detectando' || ai.state === 'farejando') {
          activeExpr = characterId === 'taina' ? 'determinacao' : 'coragem';
        }

        playerRig.setExpression(activeExpr, elapsed, delta);
        if (
          activeExpr !== lastReportedExpr ||
          animController.currentState !== lastReportedAnim
        ) {
          lastReportedExpr = activeExpr;
          lastReportedAnim = animController.currentState;
          callbacksRef.current.onCharacterExpressionChange?.(activeExpr, lastReportedAnim);
        }

        // Dynamic Chase Music Intensity
        const chaseIntensity =
          ai.state === 'perseguindo' || ai.state === 'atacando'
            ? 0.9
            : ai.state === 'detectando'
            ? 0.52
            : ai.state === 'farejando' || ai.state === 'investigando_ruidos'
            ? 0.22
            : 0;
        audioEngine.setChaseIntensity(chaseIntensity);

        // Supernatural Vision Ring (Iara)
        visionPulseRing.visible = visionTimer > 0;
        if (visionPulseRing.visible) {
          visionPulseRing.position.set(ai.x, my + 0.25, ai.z);
          const pulseScale = 1 + Math.sin(elapsed * 5) * 0.25;
          visionPulseRing.scale.setScalar(pulseScale);
        }

        // Proximity detection for interactive world points
        let closest: WorldPoint | null = null;
        let closestDist = Infinity;
        for (let i = 0; i < WORLD_POINTS.length; i++) {
          const wp = WORLD_POINTS[i];
          const done = !wp.repeatable && interactedRef.current.has(wp.id);
          const beacon = pointBeacons.get(wp.id);
          if (beacon) {
            beacon.visible = !done || visionTimer > 0;
            if (beacon.visible) {
              beacon.rotation.z = elapsed * 1.4;
              beacon.position.y =
                groundHeightAt(wp.position[0], wp.position[1]) +
                1.8 +
                Math.sin(elapsed * 2.5 + i) * 0.14;
            }
          }
          if (done) continue;
          const d = Math.hypot(playerPos.x - wp.position[0], playerPos.z - wp.position[1]);
          if (d <= wp.radius && d < closestDist) {
            closest = wp;
            closestDist = d;
          }
        }

        if (closest?.id !== nearbyPointRef.current?.id) {
          nearbyPointRef.current = closest;
          callbacksRef.current.onNearbyPointChange(closest);
        }

        // Throttle React HUD sync (~10Hz)
        if (elapsed - lastUiSyncTime > 0.1) {
          lastUiSyncTime = elapsed;
          callbacksRef.current.onPlayerMove(
            [playerPos.x, playerPos.y, playerPos.z],
            playerYaw,
            isMoving,
            isSprinting
          );

          const dangerLevel: DangerLevel =
            ai.state === 'perseguindo' || ai.state === 'atacando'
              ? 'perseguicao'
              : ai.state === 'detectando' || aiResult.distanceToPlayer < 10
              ? 'perigo'
              : ai.state === 'farejando' ||
                ai.state === 'investigando_ruidos' ||
                encPhase === 'stalking'
              ? 'alerta'
              : 'seguro';

          // Distance is ONLY shown when narratively justified (visible threat, roaring chase, or Iara's supernatural vision!)
          const showDistance =
            visionTimer > 0 ||
            ai.state === 'perseguindo' ||
            ai.state === 'atacando' ||
            (aiResult.losClear && aiResult.distanceToPlayer < 17);

          callbacksRef.current.onThreatUpdate({
            state: ai.state,
            dangerLevel,
            distance: Math.round(aiResult.distanceToPlayer),
            showDistance,
            angleRad: Math.atan2(ai.x - playerPos.x, ai.z - playerPos.z) - camYaw,
          });
        }
      }

      // Smooth Camera Follow & Aim FOV Zoom (plus optional ?audit=1 inspection camera)
      const auditOverride = (window as unknown as {
        __ENCANTE_AUDIT_CAM__?: {
          camPos: [number, number, number];
          lookAt: [number, number, number];
          fov?: number;
        } | null;
      }).__ENCANTE_AUDIT_CAM__;

      if (auditOverride) {
        if (auditOverride.fov && Math.abs(camera.fov - auditOverride.fov) > 0.1) {
          camera.fov = auditOverride.fov;
          camera.updateProjectionMatrix();
        }
        camera.position.set(...auditOverride.camPos);
        camera.lookAt(...auditOverride.lookAt);
      } else {
        const targetFov = isAiming ? 42 : 54;
        if (Math.abs(camera.fov - targetFov) > 0.1) {
          camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 10, delta);
          camera.updateProjectionMatrix();
        }

        const activeDist = isAiming ? Math.min(camDist, 4.2) : camDist;
        const horizDist = Math.cos(camPitch) * activeDist;
        const vertDist = Math.sin(camPitch) * activeDist;
        const shoulderOffset = isAiming ? 0.65 : 0;

        _camGoal.set(
          playerPos.x + Math.sin(camYaw) * horizDist + Math.cos(camYaw) * shoulderOffset,
          playerPos.y + 1.45 + vertDist,
          playerPos.z + Math.cos(camYaw) * horizDist - Math.sin(camYaw) * shoulderOffset
        );
        const camTerrainY = groundHeightAt(_camGoal.x, _camGoal.z) + 0.9;
        if (_camGoal.y < camTerrainY) _camGoal.y = camTerrainY;

        if (elapsed < 0.05) {
          camera.position.copy(_camGoal);
        } else {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoal.x, 9, delta);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoal.y, 9, delta);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoal.z, 9, delta);
        }
        _lookTarget.set(
          playerPos.x + Math.cos(camYaw) * (isAiming ? 0.45 : 0),
          playerPos.y + (isAiming ? 1.55 : 1.35),
          playerPos.z - Math.sin(camYaw) * (isAiming ? 0.45 : 0)
        );
        camera.lookAt(_lookTarget);
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    if (typeof window !== 'undefined' && window.location.search.includes('audit=1')) {
      (window as unknown as Record<string, unknown>).__ENCANTE_AUDIT__ = {
        setCamera: (
          camPos: [number, number, number],
          lookAt: [number, number, number],
          fov = 40
        ) => {
          (window as unknown as Record<string, unknown>).__ENCANTE_AUDIT_CAM__ = {
            camPos,
            lookAt,
            fov,
          };
          camera.fov = fov;
          camera.updateProjectionMatrix();
          camera.position.set(...camPos);
          camera.lookAt(...lookAt);
          renderer.render(scene, camera);
        },
        clearCamera: () => {
          (window as unknown as Record<string, unknown>).__ENCANTE_AUDIT_CAM__ = null;
        },
        getPlayerInfo: () => ({
          x: playerPos.x,
          y: playerPos.y,
          z: playerPos.z,
          yaw: playerYaw,
          skinnedMeshes: playerRig.skinnedMeshes.length,
          boneCount: Object.keys(playerRig.bones).length,
          animState: animController.currentState,
        }),
        getMapinguariInfo: () => ({
          x: ai.x,
          y: groundHeightAt(ai.x, ai.z),
          z: ai.z,
          yaw: ai.yaw,
          state: ai.state,
          skinnedMeshes: mapinguariRig.skinnedMeshes.length,
          boneCount: Object.keys(mapinguariRig.bones).length,
        }),
        setMapinguariPose: (state: 'dormindo' | 'patrulhando' | 'perseguindo' | 'atacando' | 'atordoada') => {
          ai.state = state;
          mapinguariRig.updateAnimation(state, true, 1.2, 0.25);
          renderer.render(scene, camera);
        },
        setAnimState: (state: AnimationStateName, timeSec = 0.25) => {
          (window as unknown as { __ENCANTE_AUDIT_LOCK__?: boolean }).__ENCANTE_AUDIT_LOCK__ = true;
          Object.values(animController.actions).forEach((a) => a.stop());
          const act = animController.actions[state];
          act.reset();
          act.setEffectiveWeight(1);
          act.play();
          animController.currentState = state;
          animController.mixer.update(timeSec);
          if (playerRig.drawnArrowMesh) {
            playerRig.drawnArrowMesh.visible = state === 'bow_shoot' && characterId === 'taina';
          }
          renderer.render(scene, camera);
        },
        unlockAnim: () => {
          (window as unknown as { __ENCANTE_AUDIT_LOCK__?: boolean }).__ENCANTE_AUDIT_LOCK__ = false;
        },
        setExpression: (expr: FacialExpression) => {
          playerRig.setExpression(expr, 1.0, 0.016);
          renderer.render(scene, camera);
        },
      };
    }

    tick();

    return () => {
      if (typeof window !== 'undefined') {
        delete (window as unknown as Record<string, unknown>).__ENCANTE_AUDIT__;
        delete (window as unknown as Record<string, unknown>).__ENCANTE_AUDIT_CAM__;
        delete (window as unknown as Record<string, unknown>).__ENCANTE_AUDIT_LOCK__;
      }
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);

      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('contextmenu', onContextMenu);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      renderer.domElement.removeEventListener('wheel', onWheel);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) {
            m.material.forEach((mat) => mat.dispose());
          } else {
            m.material?.dispose();
          }
        }
      });

      rainGeo.dispose();
      rainMat.dispose();
      fireflyGeo.dispose();
      fireflyMat.dispose();
      beaconGeo.dispose();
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
  }, [characterId, moveSpeed]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#09120e]">
      <div
        ref={mountRef}
        className="w-full h-full touch-game-surface"
        aria-label="Cenário 3D explorável da floresta amazônica"
      />
      {webglError && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#09120e]/95 p-6 text-center">
          <div className="max-w-md border border-[#b58938]/30 bg-[#121915] p-6 rounded-xl">
            <h2 className="font-display text-xl text-[#e7e2d4] mb-2">
              Renderização 3D Indisponível
            </h2>
            <p className="text-sm text-[#a6a293] leading-relaxed">{webglError}</p>
          </div>
        </div>
      )}
    </div>
  );
};
