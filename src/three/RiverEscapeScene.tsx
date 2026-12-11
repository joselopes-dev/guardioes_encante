import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { audioEngine } from '../audio/ambientAudio';
import {
  CharacterId,
  EscapeDifficulty,
  EscapeSequenceConfig,
  GameSettings,
} from '../types/game';
import { buildWaterSpiritModel } from './chapter5Models';
import { buildMapinguariModel } from './models';
import { buildCanoeModel, buildCobraGrandeModel, buildNpcHumanoid } from './riverModels';
import { createProceduralTextures } from './textures';

export interface BoatEscapeTelemetry {
  distanceMeters: number;
  distanceGoal: number;
  hull: number;
  maxHull: number;
  speedKnots: number;
  checkpointReached: boolean;
  failed: boolean;
  bannerText: string | null;
}

export interface BoatEscapeControlRef {
  steer: number; // -1 left .. +1 right
  throttle: number; // -1 brake .. +1 boost
  repairRequested: boolean;
  restartFromCheckpoint: boolean;
}

interface RiverEscapeSceneProps {
  config: EscapeSequenceConfig;
  characterId: CharacterId;
  difficulty: EscapeDifficulty;
  settings: GameSettings;
  paused: boolean;
  controlRef: React.MutableRefObject<BoatEscapeControlRef>;
  onTelemetry: (t: BoatEscapeTelemetry) => void;
  onRepairConsumed: () => void;
  onEscapeComplete: () => void;
}

interface RiverObstacle {
  kind: 'log' | 'whirlpool' | 'current' | 'barrel' | 'rock';
  mesh: THREE.Object3D;
  x: number;
  z: number;
  radius: number;
  hitCooldown: number;
}

function buildCompositeBoat(
  vesselType: EscapeSequenceConfig['vesselType'],
  textures: ReturnType<typeof createProceduralTextures>,
  passengerCount: number
): THREE.Group {
  const g = new THREE.Group();

  if (vesselType === 'canoa') {
    const canoe = buildCanoeModel(textures);
    canoe.group.rotation.y = Math.PI; // orient prow toward -Z (forward river travel)
    g.add(canoe.group);
  } else {
    const hullMat = new THREE.MeshStandardMaterial({
      map: textures.barkMap,
      color: vesselType === 'barco_transporte' ? 0x513b29 : 0x67482d,
      roughness: 0.78,
    });
    const deckMat = new THREE.MeshStandardMaterial({
      map: textures.barkMap,
      color: 0x7a593a,
      roughness: 0.85,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: vesselType === 'barco_transporte' ? 0xc29349 : 0x9b7146,
      roughness: 0.72,
    });

    const width = vesselType === 'barco_transporte' ? 2.15 : 1.75;
    const length = vesselType === 'barco_transporte' ? 5.6 : 4.5;

    const hull = new THREE.Mesh(new THREE.BoxGeometry(width, 0.72, length), hullMat);
    hull.position.y = 0.25;
    hull.castShadow = true;
    g.add(hull);

    const prow = new THREE.Mesh(new THREE.ConeGeometry(width * 0.56, 1.5, 4), hullMat);
    prow.rotation.x = -Math.PI / 2;
    prow.rotation.y = Math.PI / 4;
    prow.scale.set(1.0, 1.0, 0.52);
    prow.position.set(0, 0.28, -length * 0.5 - 0.65);
    g.add(prow);

    const deck = new THREE.Mesh(new THREE.BoxGeometry(width * 0.88, 0.08, length * 0.92), deckMat);
    deck.position.y = 0.64;
    g.add(deck);

    // Gunwales
    [-1, 1].forEach((side) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, length * 0.95), trimMat);
      rail.position.set(side * (width * 0.45), 0.76, 0);
      g.add(rail);
    });

    if (vesselType === 'barco_transporte') {
      // Wheelhouse canopy frame
      const roof = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.1, 2.1), trimMat);
      roof.position.set(0, 2.05, 0.5);
      g.add(roof);
      [
        [-0.78, -0.45],
        [0.78, -0.45],
        [-0.78, 1.45],
        [0.78, 1.45],
      ].forEach(([px, pz]) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.4, 6), trimMat);
        post.position.set(px, 1.35, pz);
        g.add(post);
      });
    }

    const lantern = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 8, 8),
      new THREE.MeshStandardMaterial({
        color: 0xffd786,
        emissive: 0xffa638,
        emissiveIntensity: 2.0,
      })
    );
    lantern.position.set(0, 1.15, -length * 0.48);
    g.add(lantern);

    const bowLight = new THREE.PointLight(0xffb454, 2.2, 14, 1.6);
    bowLight.position.set(0, 1.3, -length * 0.52);
    g.add(bowLight);
  }

  // Seated passengers inside vessel
  const slots: [number, number][] =
    vesselType === 'canoa'
      ? [
          [0, -0.4],
          [0, 0.65],
        ]
      : [
          [-0.36, -0.7],
          [0.36, -0.6],
          [-0.38, 0.35],
          [0.38, 0.45],
        ];
  const count = Math.min(passengerCount, slots.length);
  for (let i = 0; i < count; i++) {
    const npc = buildNpcHumanoid(i === 0 ? 'maira' : i === 1 ? 'anselmo' : 'trabalhador');
    npc.group.scale.setScalar(0.78);
    npc.group.position.set(slots[i][0], vesselType === 'canoa' ? 0.25 : 0.42, slots[i][1]);
    npc.group.rotation.y = Math.PI; // face forward (-Z)
    npc.updateAnimation(false, i, true);
    g.add(npc.group);
  }

  return g;
}

export const RiverEscapeScene: React.FC<RiverEscapeSceneProps> = ({
  config,
  difficulty,
  settings,
  paused,
  controlRef,
  onTelemetry,
  onRepairConsumed,
  onEscapeComplete,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const difficultyRef = useRef(difficulty);
  difficultyRef.current = difficulty;
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const callbacksRef = useRef({
    onTelemetry,
    onRepairConsumed,
    onEscapeComplete,
  });
  callbacksRef.current = {
    onTelemetry,
    onRepairConsumed,
    onEscapeComplete,
  };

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
      setWebglError('Não foi possível inicializar a sequência de fuga fluvial 3D.');
      return;
    }

    const initialW = container.clientWidth || window.innerWidth;
    const initialH = container.clientHeight || window.innerHeight;
    renderer.setSize(initialW, initialH);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.6));
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const isSubterranean = config.threatKind === 'espiritos_e_rochas';
    const fogColor = new THREE.Color(
      isSubterranean
        ? 0x051015
        : config.threatKind === 'guardas_porto'
        ? 0x11171a
        : 0x0a1614
    );
    const scene = new THREE.Scene();
    scene.background = fogColor;
    scene.fog = new THREE.FogExp2(fogColor.getHex(), (isSubterranean ? 0.025 : 0.021) * settingsRef.current.fogDensity);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.36;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(58, initialW / initialH, 0.2, 180);
    const textures = createProceduralTextures(renderer.capabilities.getMaxAnisotropy());

    // Lights
    const hemi = new THREE.HemisphereLight(
      isSubterranean ? 0x45d0e8 : 0x5d8b85,
      0x141718,
      isSubterranean ? 0.72 : 0.85
    );
    scene.add(hemi);
    const dirLight = new THREE.DirectionalLight(isSubterranean ? 0x76ecf5 : 0xd2e4e0, isSubterranean ? 1.1 : 1.55);
    dirLight.position.set(14, 24, 16);
    scene.add(dirLight);

    // River Channel Water + Banks (moves relative to world Z)
    const riverHalfWidth = 9.5;
    const waterGeo = new THREE.PlaneGeometry(24, 140, 12, 24);
    waterGeo.rotateX(-Math.PI / 2);
    const waterMat = new THREE.MeshPhysicalMaterial({
      map: textures.waterMap,
      color: isSubterranean ? 0x165e6d : 0x17322e,
      emissive: isSubterranean ? 0x082a34 : 0x000000,
      emissiveIntensity: isSubterranean ? 0.55 : 0,
      roughness: 0.14,
      metalness: 0.16,
      clearcoat: 0.85,
    });
    const waterMesh = new THREE.Mesh(waterGeo, waterMat);
    waterMesh.position.set(0, 0, -45);
    scene.add(waterMesh);

    const bankGeo = new THREE.BoxGeometry(12, isSubterranean ? 6.5 : 2.2, 140);
    const bankMat = new THREE.MeshStandardMaterial({
      map: isSubterranean ? textures.barkMap : textures.groundMap,
      color: isSubterranean ? 0x1d262b : 0x263322,
      roughness: 0.92,
    });
    const leftBank = new THREE.Mesh(bankGeo, bankMat);
    leftBank.position.set(-riverHalfWidth - 6, isSubterranean ? 2.4 : 0.5, -45);
    const rightBank = new THREE.Mesh(bankGeo, bankMat);
    rightBank.position.set(riverHalfWidth + 6, isSubterranean ? 2.4 : 0.5, -45);
    scene.add(leftBank, rightBank);

    // Scrolling riverbank trees OR cave crystal/rock arches (InstancedMesh)
    const treeCount = 44;
    const treeTrunkGeo = isSubterranean
      ? new THREE.DodecahedronGeometry(1.15, 0)
      : new THREE.CylinderGeometry(0.28, 0.48, 8.5, 6);
    if (!isSubterranean) treeTrunkGeo.translate(0, 4.25, 0);
    else treeTrunkGeo.translate(0, 2.2, 0);
    const treeLeafGeo = isSubterranean
      ? new THREE.OctahedronGeometry(0.55, 0)
      : new THREE.DodecahedronGeometry(2.4, 1);
    if (!isSubterranean) treeLeafGeo.translate(0, 8.6, 0);
    else treeLeafGeo.translate(0, 4.6, 0);
    const treeTrunks = new THREE.InstancedMesh(
      treeTrunkGeo,
      new THREE.MeshStandardMaterial({
        map: textures.barkMap,
        color: isSubterranean ? 0x263038 : 0xffffff,
        roughness: 0.92,
      }),
      treeCount
    );
    const treeLeaves = new THREE.InstancedMesh(
      treeLeafGeo,
      new THREE.MeshStandardMaterial({
        map: isSubterranean ? undefined : textures.foliageMap,
        color: isSubterranean ? 0x62f5eb : 0x22412a,
        emissive: isSubterranean ? 0x1e8f9c : 0x000000,
        emissiveIntensity: isSubterranean ? 1.5 : 0,
        roughness: isSubterranean ? 0.25 : 0.88,
      }),
      treeCount
    );
    const treePositions: { x: number; z: number; s: number }[] = [];
    for (let i = 0; i < treeCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      treePositions.push({
        x: side * (riverHalfWidth + 1.8 + (i % 3) * 1.4),
        z: -105 + (i / treeCount) * 125,
        s: 0.85 + (i % 4) * 0.18,
      });
    }
    scene.add(treeTrunks, treeLeaves);

    // Cave Ceiling Arches for Subterranean Escape
    const caveRoofMat = new THREE.MeshStandardMaterial({
      color: 0x151e24,
      roughness: 0.94,
    });
    const caveRoofGeo = new THREE.BoxGeometry(26, 1.4, 7.5);
    if (isSubterranean) {
      for (let az = -10; az >= -100; az -= 18) {
        const arch = new THREE.Mesh(caveRoofGeo, caveRoofMat);
        arch.position.set(0, 7.2, az);
        scene.add(arch);
      }
    }

    // Player Vessel
    const boatGroup = buildCompositeBoat(
      config.vesselType,
      textures,
      config.passengerNames.length
    );
    scene.add(boatGroup);

    // Threat Actors (Mapinguari on bank / Cobra Grande in water / Pursuer Skiff / Water Spirits)
    const pursuerSkiff =
      config.threatKind === 'cobra_e_capatazes' || config.threatKind === 'guardas_porto'
        ? buildCompositeBoat('canoa', textures, 2)
        : null;
    if (pursuerSkiff) {
      pursuerSkiff.position.set(2.8, 0.04, 11.5);
      scene.add(pursuerSkiff);
    }

    const cobraRig =
      config.threatKind === 'cobra_e_capatazes' ? buildCobraGrandeModel() : null;
    if (cobraRig) {
      cobraRig.group.position.set(-5.8, -0.35, -18);
      scene.add(cobraRig.group);
    }

    const mapinguariRig =
      config.threatKind === 'mapinguari_margem' ? buildMapinguariModel(textures) : null;
    if (mapinguariRig) {
      mapinguariRig.group.position.set(-riverHalfWidth - 1.8, 1.5, -14);
      mapinguariRig.group.rotation.y = Math.PI * 0.5;
      scene.add(mapinguariRig.group);
    }

    const spiritRig = isSubterranean ? buildWaterSpiritModel() : null;
    if (spiritRig) {
      spiritRig.group.position.set(3.2, 0.35, -14);
      scene.add(spiritRig.group);
    }

    // Dynamic River Obstacles Pool
    const obstacles: RiverObstacle[] = [];
    const logGeo = new THREE.CylinderGeometry(0.36, 0.44, 3.6, 8);
    logGeo.rotateZ(Math.PI / 2);
    const logMat = new THREE.MeshStandardMaterial({
      map: textures.barkMap,
      color: 0x4b3421,
      roughness: 0.9,
    });
    const barrelGeo = new THREE.CylinderGeometry(0.48, 0.48, 1.05, 10);
    const barrelMat = new THREE.MeshStandardMaterial({
      color: 0x733224,
      roughness: 0.82,
    });
    const rockGeo = new THREE.DodecahedronGeometry(0.95, 0);
    const rockMat = new THREE.MeshStandardMaterial({
      map: textures.barkMap,
      color: 0x2b3b42,
      roughness: 0.9,
    });
    const whirlGeo = new THREE.RingGeometry(0.65, 1.55, 18);
    whirlGeo.rotateX(-Math.PI / 2);
    const whirlMat = new THREE.MeshBasicMaterial({
      color: 0x67b8be,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
    });
    const currentGeo = new THREE.PlaneGeometry(2.3, 6.2);
    currentGeo.rotateX(-Math.PI / 2);
    const currentMat = new THREE.MeshBasicMaterial({
      color: 0x62e6b8,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
    });

    const spawnObstacle = (idx: number, zPos: number) => {
      const roll = idx % 5;
      let kind: RiverObstacle['kind'] = isSubterranean ? 'rock' : 'log';
      if (roll === 1) kind = 'whirlpool';
      else if (roll === 2) kind = 'current';
      else if (roll === 3 && config.threatKind === 'guardas_porto') kind = 'barrel';

      let mesh: THREE.Object3D;
      let radius = 1.45;
      if (kind === 'whirlpool') {
        mesh = new THREE.Mesh(whirlGeo, whirlMat);
        mesh.position.y = 0.08;
        radius = 1.45;
      } else if (kind === 'current') {
        mesh = new THREE.Mesh(currentGeo, currentMat);
        mesh.position.y = 0.06;
        radius = 1.65;
      } else if (kind === 'barrel') {
        mesh = new THREE.Mesh(barrelGeo, barrelMat);
        mesh.position.y = 0.35;
        radius = 1.0;
      } else if (kind === 'rock') {
        mesh = new THREE.Mesh(rockGeo, rockMat);
        mesh.position.y = 0.35;
        radius = 1.3;
      } else {
        mesh = new THREE.Mesh(logGeo, logMat);
        mesh.position.y = 0.25;
        mesh.rotation.y = (idx % 3 - 1) * 0.25;
        radius = 1.6;
      }

      const xPos = (Math.sin(idx * 2.17 + 0.8) * 0.72) * (riverHalfWidth - 2.2);
      mesh.position.x = xPos;
      mesh.position.z = zPos;
      scene.add(mesh);
      obstacles.push({ kind, mesh, x: xPos, z: zPos, radius, hitCooldown: 0 });
    };

    for (let i = 0; i < 14; i++) {
      spawnObstacle(i, -20 - i * 9.5);
    }

    // Input Tracking
    const keys = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => {
      keys.add(e.code);
      if (e.code === 'KeyR' && !e.repeat) {
        controlRef.current.repairRequested = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.code);
    const onWindowBlur = () => keys.clear();
    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('Contexto WebGL perdido temporariamente. Tente reiniciar a travessia.');
    };
    const onContextRestored = () => {
      setWebglError(null);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);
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

    // Simulation State
    let boatX = 0;
    let boatVx = 0;
    let hull = 100;
    let distance = 0;
    let checkpointReached = false;
    let failed = false;
    let completed = false;
    let boostTimer = 0;
    let elapsed = 0;
    let hudTimer = 0;
    let bannerTimer = 3.6;
    let bannerText: string | null = config.subtitle;
    let lastTick = performance.now();
    let rafId = 0;
    let disposed = false;

    const dummy = new THREE.Object3D();

    const afterDraw = (cb: () => void) => {
      if (disposed) return;
      rafId = window.setTimeout(() => {
        if (!disposed) rafId = requestAnimationFrame(cb);
      }, 80) as unknown as number;
    };

    const animate = () => {
      if (disposed) return;
      const now = performance.now();
      const delta = Math.min(0.05, Math.max(0.001, (now - lastTick) / 1000));
      lastTick = now;

      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.density = (isSubterranean ? 0.025 : 0.021) * settingsRef.current.fogDensity;
      }

      if (!pausedRef.current && !completed) {
        elapsed += delta;
        const isHard = difficultyRef.current === 'desafiador';

        // Handle Checkpoint Restart
        if (controlRef.current.restartFromCheckpoint) {
          controlRef.current.restartFromCheckpoint = false;
          failed = false;
          hull = 100;
          boatX = 0;
          boatVx = 0;
          distance = checkpointReached ? config.distanceGoal * 0.5 : 0;
          bannerText = checkpointReached
            ? 'Retomando do ponto de apoio no meio do rio!'
            : 'Recomeçando a travessia!';
          bannerTimer = 2.6;
          obstacles.forEach((o, idx) => {
            o.z = -24 - idx * 9.5;
            o.hitCooldown = 0;
          });
        }

        if (!failed) {
          // Handle Repair Request
          if (controlRef.current.repairRequested) {
            controlRef.current.repairRequested = false;
            if (hull < 99) {
              hull = Math.min(100, hull + 32);
              audioEngine.playInteract();
              callbacksRef.current.onRepairConsumed();
              bannerText = 'Casco calafetado e reforçado (+32% Integridade)!';
              bannerTimer = 2.0;
            }
          }

          let steerInput = controlRef.current.steer;
          let throttleInput = controlRef.current.throttle;
          if (keys.has('KeyA') || keys.has('ArrowLeft')) steerInput -= 1;
          if (keys.has('KeyD') || keys.has('ArrowRight')) steerInput += 1;
          if (keys.has('KeyW') || keys.has('ArrowUp') || keys.has('Space')) throttleInput += 1;
          if (keys.has('KeyS') || keys.has('ArrowDown')) throttleInput -= 0.7;

          steerInput = Math.max(-1, Math.min(1, steerInput));
          throttleInput = Math.max(-0.6, Math.min(1, throttleInput));

          const baseSpeed = (isHard ? 19.5 : 15.2) + (boostTimer > 0 ? 7.5 : 0);
          const forwardSpeed = Math.max(7.5, baseSpeed + throttleInput * 5.2);
          boostTimer = Math.max(0, boostTimer - delta);

          const lateralAccel = isHard ? 26 : 22;
          boatVx += steerInput * lateralAccel * delta;
          boatVx *= Math.exp(-5.4 * delta);
          boatX += boatVx * delta;

          // Riverbank collision guard
          const maxBankX = riverHalfWidth - 1.35;
          if (Math.abs(boatX) > maxBankX) {
            boatX = Math.sign(boatX) * maxBankX;
            boatVx *= -0.35;
            hull = Math.max(0, hull - (isHard ? 14 : 9) * delta * 3);
          }

          distance += forwardSpeed * delta;
          if (!checkpointReached && distance >= config.distanceGoal * 0.5) {
            checkpointReached = true;
            audioEngine.playRescueBell();
            bannerText = 'Ponto de Apoio alcançado (50%)! Mantenham o leme firme!';
            bannerTimer = 3.0;
          }

          // Scroll water UV & riverbank trees
          textures.waterMap.offset.y -= forwardSpeed * delta * 0.04;
          for (let i = 0; i < treeCount; i++) {
            const tp = treePositions[i];
            tp.z += forwardSpeed * delta;
            if (tp.z > 18) tp.z -= 125;
            dummy.position.set(tp.x, 0.2, tp.z);
            dummy.rotation.y = i * 0.9;
            dummy.scale.setScalar(tp.s);
            dummy.updateMatrix();
            treeTrunks.setMatrixAt(i, dummy.matrix);
            treeLeaves.setMatrixAt(i, dummy.matrix);
          }
          treeTrunks.instanceMatrix.needsUpdate = true;
          treeLeaves.instanceMatrix.needsUpdate = true;

          // Scroll & collide Obstacles
          obstacles.forEach((obs, idx) => {
            obs.z += forwardSpeed * delta;
            obs.hitCooldown = Math.max(0, obs.hitCooldown - delta);

            if (obs.kind === 'whirlpool') {
              obs.mesh.rotation.z += delta * 2.8;
            }

            if (obs.z > 16) {
              obs.z = -115 - (idx % 3) * 4;
              obs.x =
                (Math.sin(elapsed * 2.1 + idx * 1.9) * 0.78) * (riverHalfWidth - 2.2);
              obs.mesh.position.x = obs.x;
            }
            obs.mesh.position.z = obs.z;

            const d = Math.hypot(boatX - obs.x, obs.z);
            if (d < obs.radius && obs.hitCooldown <= 0) {
              obs.hitCooldown = 1.1;
              if (obs.kind === 'current') {
                boostTimer = 2.2;
                audioEngine.playPaddleSplash();
                bannerText = 'Correnteza favorável! Velocidade aumentada!';
                bannerTimer = 1.6;
              } else if (obs.kind === 'whirlpool') {
                boatVx += (boatX < obs.x ? -1 : 1) * 7.5;
                hull = Math.max(0, hull - (isHard ? 14 : 9));
                audioEngine.playCobraRumble(0, 8);
                bannerText = 'Redemoinho! Corrija o leme!';
                bannerTimer = 1.6;
              } else {
                hull = Math.max(0, hull - (isHard ? 22 : 14));
                boatVx += (boatX < obs.x ? -1 : 1) * 5.2;
                audioEngine.playArrowImpact('wood');
                bannerText =
                  obs.kind === 'barrel'
                    ? 'Colisão com barrica de carga! (-Casco)'
                    : obs.kind === 'rock'
                    ? 'Rocha submersa raspou o casco na caverna! (-Casco)'
                    : 'Tronco submerso atingiu o casco!';
                bannerTimer = 1.7;
              }
            }
          });

          if (hull <= 0) {
            failed = true;
            audioEngine.setChaseIntensity(0.2);
          } else {
            audioEngine.setChaseIntensity(0.65);
          }

          if (distance >= config.distanceGoal && !completed) {
            completed = true;
            audioEngine.setChaseIntensity(0);
            audioEngine.playRescueBell();
            callbacksRef.current.onEscapeComplete();
          }

          // Animate Boat & Threats
          boatGroup.position.set(boatX, Math.sin(elapsed * 4.5) * 0.05, 0);
          boatGroup.rotation.z = -boatVx * 0.045 + Math.sin(elapsed * 2.8) * 0.03;
          boatGroup.rotation.y = -boatVx * 0.025;

          if (pursuerSkiff) {
            pursuerSkiff.position.x = THREE.MathUtils.lerp(
              pursuerSkiff.position.x,
              boatX * 0.72 + Math.sin(elapsed * 1.4) * 1.8,
              delta * 2.2
            );
            pursuerSkiff.position.z =
              (isHard ? 6.8 : 8.8) + Math.sin(elapsed * 2.4) * 1.2;
          }

          if (cobraRig) {
            const cx = Math.sin(elapsed * 1.1) * 4.5;
            const cz = -16 + Math.cos(elapsed * 0.7) * 5;
            cobraRig.group.position.set(cx, -0.35, cz);
            cobraRig.group.rotation.y = Math.atan2(boatX - cx, -cz);
            cobraRig.updateAnimation('agitada', 0.95, elapsed);
          }

          if (mapinguariRig) {
            mapinguariRig.group.position.z = -8 + Math.sin(elapsed * 1.3) * 4;
            mapinguariRig.updateAnimation('perseguindo', true, elapsed, delta);
          }

          if (spiritRig) {
            spiritRig.group.position.set(
              Math.sin(elapsed * 1.5) * 5.2,
              0.38,
              -12 + Math.cos(elapsed * 1.1) * 4
            );
            spiritRig.update(elapsed);
          }

          bannerTimer = Math.max(0, bannerTimer - delta);
          if (bannerTimer <= 0) bannerText = null;
        }
      }

      // Camera Chase Behind Vessel
      camera.position.set(boatX * 0.55, 4.6, 8.8);
      camera.lookAt(boatX * 0.35, 0.85, -14);

      hudTimer += delta;
      if (hudTimer >= 0.1) {
        hudTimer = 0;
        callbacksRef.current.onTelemetry({
          distanceMeters: Math.min(config.distanceGoal, Math.round(distance)),
          distanceGoal: config.distanceGoal,
          hull: Math.round(hull),
          maxHull: 100,
          speedKnots: Math.round((boostTimer > 0 ? 22 : 15) + controlRef.current.throttle * 4),
          checkpointReached,
          failed,
          bannerText,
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
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      if (mapinguariRig) mapinguariRig.mixer.stopAllAction();
      scene.traverse((obj) => {
        const m = obj as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        const mat = m.material;
        if (Array.isArray(mat)) mat.forEach((mm) => mm.dispose());
        else if (mat) mat.dispose();
      });
      textures.dispose();
      envTarget.dispose();
      waterGeo.dispose();
      waterMat.dispose();
      bankGeo.dispose();
      bankMat.dispose();
      logGeo.dispose();
      logMat.dispose();
      barrelGeo.dispose();
      barrelMat.dispose();
      rockGeo.dispose();
      rockMat.dispose();
      caveRoofGeo.dispose();
      caveRoofMat.dispose();
      whirlGeo.dispose();
      whirlMat.dispose();
      currentGeo.dispose();
      currentMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [config]);

  if (webglError) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-[#090d0b] text-[#e7e2d4] p-6">
        <p className="text-sm">{webglError}</p>
      </div>
    );
  }

  return <div ref={mountRef} className="w-full h-full relative" />;
};
